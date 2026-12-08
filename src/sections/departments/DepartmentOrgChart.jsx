import { Fragment, useEffect, useId, useRef } from "react";
import { MutatingDots } from "react-loader-spinner";

// THE ORGANISATION CHART, drawn top-down: الإدارة العامة at the top, its
// divisions in a row beneath it, and so on down — the shape people draw on a
// whiteboard. The indented tree (DepartmentTree) stays for reading and editing;
// this view is for SEEING the structure.
//
// Each box carries the unit's name, its manager, and its head count: the staff
// assigned to the unit itself, plus — on a unit with units under it — the whole
// branch. The branch total is summed client-side from the rows already loaded
// (the API counts each unit's own staff only).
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
  const own = node.employees_count;
  const hasOwn = typeof own === "number";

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
      {hasOwn && (
        <span className="org-chart__count">
          <i className="ri-group-line" aria-hidden="true"></i>
          {countLabel(own)}
          {hasChildren && node.employeesTotal !== own && (
            <span className="org-chart__total">
              {" "}
              · {node.employeesTotal} في الفرع
            </span>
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
  const scrollerRef = useRef(null);
  const centeredFor = useRef(null);
  const rootId = roots[0]?.id;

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
          اضغط على أي وحدة لعرض الوحدات التابعة لها أو إخفائها.
        </span>
      </div>

      <div className="org-chart" ref={scrollerRef}>
        <ul className="org-chart__row org-chart__row--top">
          {roots.map((node) => (
            <ChartNode
              key={node.id}
              node={node}
              expanded={expanded}
              onToggle={onToggle}
            />
          ))}
        </ul>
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
