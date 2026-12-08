import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { MutatingDots } from "react-loader-spinner";

const ZOOM_MIN = 0.3;
const ZOOM_MAX = 1.5;
const ZOOM_STEP = 0.1;
const DRAG_THRESHOLD = 5; // px a press may move and still count as a click

const clamp = (z) =>
  Math.round(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)) * 100) / 100;

// THE ORGANISATION CHART, drawn top-down: الإدارة العامة at the top, its
// divisions in a row beneath it, and so on down — the shape people draw on a
// whiteboard. The indented tree (DepartmentTree) stays for reading and editing;
// this view is for SEEING the structure.
//
// Each box carries the unit's name, its manager, and ONE head count: everyone
// in the unit and in every unit under it — plus, when some of them sit on the
// unit itself rather than on a unit below, how many. It is summed client-side
// from the rows already loaded (the API counts each unit's own staff only).
//
// TWO LAYOUTS FOR CHILDREN, chosen per node:
//   - a ROW, joined by the classic org-chart bracket, when any child has
//     children of its own;
//   - a STACK hanging off a rail, when every child is a leaf. Offices under a
//     section, or a division whose units have nothing under them. Laying twenty
//     offices out side by side would make the chart many screens wide for no
//     gain — a leaf has nothing beneath it that needs the horizontal room.
//
// Clicking a box opens or closes its branch. The open/closed set is the same one
// the indented tree uses, so switching views keeps what you had open.
//
// Connectors are CSS borders with LOGICAL properties (see _department-org-chart
// .scss): the app is RTL, so the first child sits on the right.

const countLabel = (n) => {
  if (n === 0) return "لا موظفين";
  if (n === 1) return "موظف واحد";
  if (n === 2) return "موظفان";
  if (n >= 3 && n <= 10) return `${n} موظفين`;
  return `${n} موظفاً`;
};

const Box = ({ node, isOpen, hasChildren, childrenId, onToggle }) => {
  // One number: everyone in the unit and in every unit under it.
  const own = node.employees_count;
  const total =
    typeof node.employeesTotal === "number" ? node.employeesTotal : node.employees_count;
  const hasCount = typeof total === "number";

  const content = (
    <Fragment>
      <span className="org-chart__name">{node.name}</span>
      <span className="org-chart__level">{node.level_label}</span>
      <span className="org-chart__manager">
        <i className="ri-user-star-line" aria-hidden="true"></i>
        {node.manager
          ? node.manager.full_name
          : node.manager_id
            ? `موظف #${node.manager_id} — سجل غير متاح`
            : "بدون مدير"}
      </span>
      {hasCount && (
        <span className="org-chart__count">
          <i className="ri-group-line" aria-hidden="true"></i>
          {countLabel(total)}
          {/* Staff who sit on a unit that has units under it get no box of
              their own, so say how many of the total they are — otherwise
              adding up the boxes below never reaches the total. */}
          {hasChildren && own > 0 && own !== total && (
            <span className="org-chart__direct">({own} على الوحدة مباشرة)</span>
          )}
        </span>
      )}
      {hasChildren && (
        <span className="org-chart__toggle" aria-hidden="true">
          <i className={isOpen ? "ri-subtract-line" : "ri-add-line"}></i>
          {!isOpen && node.descendantCount}
        </span>
      )}
    </Fragment>
  );

  const className = `org-chart__box org-chart__box--l${node.level || 0}`;

  return hasChildren ? (
    <button
      type="button"
      className={className}
      aria-expanded={isOpen}
      aria-controls={childrenId}
      onClick={() => onToggle(node.id)}
      data-org-chart-id={node.id}
    >
      {content}
    </button>
  ) : (
    <div className={className} data-org-chart-id={node.id}>
      {content}
    </div>
  );
};

const ChartNode = ({ node, expanded, onToggle }) => {
  const childrenId = `org-chart-children-${useId()}`;
  const children = node.children || [];
  const hasChildren = children.length > 0;
  const isOpen = hasChildren && expanded.has(node.id);
  const stacked = hasChildren && children.every((c) => !(c.children || []).length);

  return (
    <li>
      <Box
        node={node}
        isOpen={isOpen}
        hasChildren={hasChildren}
        childrenId={childrenId}
        onToggle={onToggle}
      />
      {isOpen && (
        <ul
          id={childrenId}
          className={stacked ? "org-chart__stack" : "org-chart__row"}
        >
          {children.map((child) => (
            <ChartNode
              key={child.id}
              node={child}
              expanded={expanded}
              onToggle={onToggle}
            />
          ))}
        </ul>
      )}
    </li>
  );
};

const DepartmentOrgChart = ({
  roots,
  orphans,
  expanded,
  onToggle,
  onExpandAll,
  onCollapseAll,
  loading,
  error,
  onRetry,
  emptyMessage,
}) => {
  const frameRef = useRef(null);
  const scrollerRef = useRef(null);
  const centeredFor = useRef(null);
  const rootId = roots[0]?.id;

  const [zoom, setZoom] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);

  // Scroll positions to restore after the next layout. Opening a branch or
  // changing the zoom re-lays the whole chart out; without this the box you
  // just clicked, or the spot under the mouse, would jump away from you.
  const anchor = useRef(null);

  const boxOffset = (id) => {
    const scroller = scrollerRef.current;
    const box = scroller?.querySelector(`[data-org-chart-id="${id}"]`);
    if (!box) return null;
    const s = scroller.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    return { x: b.left - s.left, y: b.top - s.top };
  };

  const toggle = (id) => {
    const at = boxOffset(id);
    anchor.current = at ? { kind: "box", id, ...at } : null;
    onToggle(id);
  };

  // Zoom about a point of the viewport (px from the scroller's top-left).
  // The app is RTL, so scrollLeft runs from 0 at the right edge to negative
  // values; the content point is measured from the right edge to match.
  const zoomTo = (next, px, py) => {
    const scroller = scrollerRef.current;
    const z = clamp(next);
    if (!scroller || z === zoom) return;
    const x = px ?? scroller.clientWidth / 2;
    const y = py ?? scroller.clientHeight / 2;
    const fromRight = (scroller.clientWidth - x - scroller.scrollLeft) / zoom;
    const fromTop = (scroller.scrollTop + y) / zoom;
    anchor.current = {
      kind: "scroll",
      left: scroller.clientWidth - x - fromRight * z,
      top: fromTop * z - y,
    };
    setZoom(z);
  };

  // Zoom so the whole width fits the card (never above 100%).
  const fitWidth = () => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const natural = scroller.scrollWidth / zoom;
    const z = clamp(Math.min(1, (scroller.clientWidth - 16) / natural));
    anchor.current = { kind: "center" };
    setZoom(z);
  };

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    const a = anchor.current;
    if (!scroller || !a) return;
    anchor.current = null;
    if (a.kind === "box") {
      const now = boxOffset(a.id);
      if (!now) return;
      scroller.scrollLeft += now.x - a.x;
      scroller.scrollTop += now.y - a.y;
    } else if (a.kind === "scroll") {
      scroller.scrollLeft = a.left;
      scroller.scrollTop = a.top;
    } else {
      centeredFor.current = null; // let the centring effect below run again
    }
  });

  // Ctrl + wheel zooms about the mouse. A React onWheel handler is passive and
  // cannot stop the browser's own page zoom, hence the manual listener.
  const zoomRef = useRef(zoomTo);
  zoomRef.current = zoomTo;
  const zoomValue = useRef(zoom);
  zoomValue.current = zoom;
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return undefined;
    const onWheel = (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const s = scroller.getBoundingClientRect();
      const step = e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
      zoomRef.current(zoomValue.current + step, e.clientX - s.left, e.clientY - s.top);
    };
    scroller.addEventListener("wheel", onWheel, { passive: false });
    return () => scroller.removeEventListener("wheel", onWheel);
  }, [loading, error, roots.length]);

  // DRAG TO PAN, mouse only (touch already pans natively). A press that moves
  // less than a few pixels stays a click, so boxes still open and close; a real
  // drag swallows the click that follows it.
  const drag = useRef(null);
  const onPointerDown = (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const scroller = scrollerRef.current;
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      left: scroller.scrollLeft,
      top: scroller.scrollTop,
      moved: false,
    };
    const move = (ev) => {
      const d = drag.current;
      if (!d) return;
      const dx = ev.clientX - d.x;
      const dy = ev.clientY - d.y;
      if (!d.moved) {
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
        d.moved = true;
        scroller.classList.add("org-chart--dragging");
      }
      scroller.scrollLeft = d.left - dx;
      scroller.scrollTop = d.top - dy;
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      scroller.classList.remove("org-chart--dragging");
      if (drag.current?.moved) {
        // The click (if any) is dispatched before this timer runs.
        setTimeout(() => {
          drag.current = null;
        }, 0);
      } else {
        drag.current = null;
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const onClickCapture = (e) => {
    if (drag.current?.moved) {
      e.preventDefault();
      e.stopPropagation();
      drag.current = null;
    }
  };

  useEffect(() => {
    const onChange = () =>
      setFullscreen(document.fullscreenElement === frameRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      frameRef.current?.requestFullscreen?.();
    }
  };

  // The chart is wider than the card as soon as the divisions are open, and an
  // RTL scroller starts at its right edge — so the root, which sits in the
  // middle, would open off-screen. Centre it once per root. Re-checked on every
  // render until it takes, because on the first ones the chart may still be the
  // spinner, or the root still closed and nothing wider than the card yet.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || rootId == null || centeredFor.current === rootId) return;
    if (scroller.scrollWidth <= scroller.clientWidth) return;
    const box = scroller.querySelector(`[data-org-chart-id="${rootId}"]`);
    if (!box) return;
    const s = scroller.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    scroller.scrollLeft += b.left + b.width / 2 - (s.left + s.width / 2);
    centeredFor.current = rootId;
  });

  if (loading) {
    return (
      <div className="d-flex justify-content-center py-5">
        <MutatingDots
          visible
          height="100"
          width="100"
          color="var(--primary-color)"
          secondaryColor="var(--secondary-color)"
          radius="12.5"
          ariaLabel="mutating-dots-loading"
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-4" role="alert">
        <p className="text-danger mb-2">{error}</p>
        {onRetry && (
          <button
            type="button"
            className="btn btn-sm btn-primary-light"
            onClick={onRetry}
          >
            <i className="ri-refresh-line align-middle me-1"></i>
            إعادة المحاولة
          </button>
        )}
      </div>
    );
  }

  if (roots.length === 0 && orphans.length === 0) {
    return <div className="text-center py-4">{emptyMessage}</div>;
  }

  return (
    <Fragment>
      <div className="org-chart-frame" ref={frameRef}>
        <div className="dept-tree__toolbar">
          <button type="button" className="btn btn-sm btn-light" onClick={onExpandAll}>
            <i className="ri-node-tree align-middle me-1" aria-hidden="true"></i>
            توسيع الكل
          </button>
          <button type="button" className="btn btn-sm btn-light" onClick={onCollapseAll}>
            <i
              className="ri-contract-up-down-line align-middle me-1"
              aria-hidden="true"
            ></i>
            طي الكل
          </button>
          <span className="text-muted fs-12 align-self-center">
            اضغط على وحدة لفتحها أو طيّها، واسحب المخطط بالفأرة للتنقل. Ctrl +
            عجلة الفأرة للتكبير والتصغير.
          </span>

          <div className="org-chart__view ms-auto" role="group" aria-label="عرض المخطط">
            <button
              type="button"
              className="btn btn-sm btn-light"
              onClick={() => zoomTo(zoom - ZOOM_STEP)}
              disabled={zoom <= ZOOM_MIN}
              title="تصغير"
              aria-label="تصغير"
            >
              <i className="ri-zoom-out-line" aria-hidden="true"></i>
            </button>
            <button
              type="button"
              className="btn btn-sm btn-light org-chart__zoom-value"
              onClick={() => zoomTo(1)}
              title="الحجم الأصلي (100%)"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              className="btn btn-sm btn-light"
              onClick={() => zoomTo(zoom + ZOOM_STEP)}
              disabled={zoom >= ZOOM_MAX}
              title="تكبير"
              aria-label="تكبير"
            >
              <i className="ri-zoom-in-line" aria-hidden="true"></i>
            </button>
            <button
              type="button"
              className="btn btn-sm btn-light"
              onClick={fitWidth}
              title="ملاءمة العرض"
            >
              <i className="ri-aspect-ratio-line align-middle me-1" aria-hidden="true"></i>
              ملاءمة
            </button>
            <button
              type="button"
              className="btn btn-sm btn-light"
              onClick={toggleFullscreen}
              title={fullscreen ? "الخروج من ملء الشاشة" : "ملء الشاشة"}
              aria-label={fullscreen ? "الخروج من ملء الشاشة" : "ملء الشاشة"}
            >
              <i
                className={fullscreen ? "ri-fullscreen-exit-line" : "ri-fullscreen-line"}
                aria-hidden="true"
              ></i>
            </button>
          </div>
        </div>

        <div
          className="org-chart org-chart--pannable"
          ref={scrollerRef}
          tabIndex={0}
          onPointerDown={onPointerDown}
          onClickCapture={onClickCapture}
        >
          <ul
            className="org-chart__row org-chart__row--top"
            style={zoom === 1 ? undefined : { zoom }}
          >
            {roots.map((node) => (
              <ChartNode
                key={node.id}
                node={node}
                expanded={expanded}
                onToggle={toggle}
              />
            ))}
          </ul>
        </div>
      </div>

      {/* Same rule as the indented tree: a unit whose parent is not in the
          loaded set is shown, and shown as unplaced. */}
      {orphans.length > 0 && (
        <div className="dept-tree__orphans">
          <p className="text-muted fs-12 mb-2">
            <i
              className="ri-error-warning-line align-middle me-1"
              aria-hidden="true"
            ></i>
            وحدات لم يتم العثور على الوحدة الأعلى لها ضمن البيانات المحمّلة:
          </p>
          <div className="org-chart">
            <ul className="org-chart__row org-chart__row--top">
              {orphans.map((node) => (
                <ChartNode
                  key={node.id}
                  node={node}
                  expanded={expanded}
                  onToggle={onToggle}
                />
              ))}
            </ul>
          </div>
        </div>
      )}
    </Fragment>
  );
};

export default DepartmentOrgChart;
