import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Col, Row } from "react-bootstrap";
import { useParams, useSearchParams } from "react-router-dom";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import TaskColumns from "./TaskColumns";
import TaskFilterBar from "./TaskFilterBar";
import TaskTable from "./TaskTable";
import { TASK_VIEWS, taskFiltersFromSearch, taskSearch, toTaskParams } from "./taskFilters";
import { taskRowColumns } from "./taskRowColumns";

const SEARCH_DELAY_MS = 300;
const LAYOUTS = [
  { value: "list", label: "قائمة", icon: "ri-list-check" },
  { value: "columns", label: "أعمدة", icon: "ri-layout-column-line" },
];

const rowPath = (row) => `tasks/${row.id}`;

const TaskListScreen = ({ view }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => taskFiltersFromSearch((k) => searchParams.get(k), view));
  const [search, setSearch] = useState(filters.search);
  const [page, setPage] = useState(() => Math.max(Math.trunc(Number(searchParams.get("page"))) || 1, 1));
  // The review queue is one status' worth of work: no column view (plan G6).
  const offersColumns = view !== "review";
  const [layout, setLayout] = useState(() =>
    offersColumns && searchParams.get("layout") === "columns" ? "columns" : "list"
  );

  // The search box waits for a pause in typing before it asks the server.
  useEffect(() => {
    if (search.trim() === filters.search) return undefined;
    const timer = setTimeout(() => {
      setPage(1);
      setFilters((prev) => ({ ...prev, search: search.trim() }));
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search, filters.search]);

  const query = useCallback((p, perPage) => toTaskParams(view, filters, p, perPage), [view, filters]);
  const columns = useMemo(() => taskRowColumns(view), [view]);
  const address = useMemo(() => taskSearch(view, filters, page, layout).toString(), [view, filters, page, layout]);

  useEffect(() => {
    if (address !== searchParams.toString()) setSearchParams(address, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address]);

  const change = (patch) => {
    if ("search" in patch) {
      setSearch(patch.search);
      return;
    }
    setPage(1);
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const title = TASK_VIEWS[view].title;
  const from = `tasks/list/${view}${address ? `?${address}` : ""}`;

  return (
    <Fragment>
      <Helmet>
        <title>{`الراقي ERP | ${title}`}</title>
      </Helmet>
      <PageHeader homepage={title} activepage="المهام" page={title} />
      <Row>
        <Col xl={12}>
          <Card className="custom-card">
            <Card.Body>
              {offersColumns && (
                <div className="btn-group mb-3" role="group" aria-label="طريقة العرض">
                  {LAYOUTS.map((l) => (
                    <button
                      key={l.value}
                      type="button"
                      className={`btn btn-sm ${layout === l.value ? "btn-primary" : "btn-outline-primary"}`}
                      aria-pressed={layout === l.value}
                      onClick={() => {
                        setPage(1);
                        setLayout(l.value);
                      }}
                    >
                      <i className={`${l.icon} me-1`} aria-hidden="true"></i>
                      {l.label}
                    </button>
                  ))}
                </div>
              )}
              <TaskFilterBar
                view={view}
                filters={{ ...filters, search }}
                onChange={change}
                showState={offersColumns && layout === "list"}
              />
              {layout === "columns" ? (
                <TaskColumns
                  view={view}
                  filters={filters}
                  from={from}
                  onShowAll={(status) => {
                    change({ status: String(status) });
                    setLayout("list");
                  }}
                />
              ) : (
                <TaskTable query={query} columns={columns} rowPath={rowPath} page={page} onPage={setPage} from={from} />
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Fragment>
  );
};

// مهامي · مشترك فيها · المهام المسندة · بانتظار مراجعتي · مهام وحدتي (§22.2).
// The view is in the path, its filters, page and layout in the query. Keyed by
// the view: moving between them from the menu starts over from the new address.
const TaskLists = () => {
  const { view } = useParams();
  if (!Object.hasOwn(TASK_VIEWS, view)) return <StatePanel error="طريقة العرض غير صالحة." />;
  return <TaskListScreen key={view} view={view} />;
};

export default TaskLists;
