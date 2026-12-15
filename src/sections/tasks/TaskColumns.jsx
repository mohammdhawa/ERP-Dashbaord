import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Spinner } from "react-bootstrap";
import { Link } from "react-router-dom";
import api from "../../redux/api";
import { TASK_STATUS_OPTIONS } from "../../data/taskEnums";
import { parseApiError } from "../../utils/apiHelpers";
import { COLUMN_SIZE, columnParams } from "./taskFilters";
import { DueDate, PriorityBadge, TaskFlags, TimelinessBadge } from "./taskRowColumns";
import { personName } from "./taskView";

const base = import.meta.env.BASE_URL;

// One status: its own request, its own failure, so one that fails leaves the
// other four readable.
const Column = ({ view, status, params, from, onShowAll }) => {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const response = await api.get("/tasks", { params });
      if (mine !== seq.current) return;
      setRows(response.data.data || []);
      setTotal(response.data.meta?.total ?? 0);
    } catch (err) {
      if (mine === seq.current) setError(parseApiError(err).message);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    load();
  }, [load]);

  const label = TASK_STATUS_OPTIONS.find((o) => o.value === status).label;

  return (
    <section className="border rounded p-2 flex-shrink-0 flex-grow-1" style={{ width: "16rem" }} aria-label={label}>
      <div className="d-flex align-items-center justify-content-between mb-2">
        <h6 className="mb-0">{label}</h6>
        {!loading && !error && <span className="badge bg-light text-muted">{total}</span>}
      </div>

      {loading && (
        <div className="text-center py-3">
          <Spinner animation="border" size="sm" />
        </div>
      )}
      {error && (
        <div role="alert">
          <div className="text-danger small">{error}</div>
          <button type="button" className="btn btn-link btn-sm p-0" onClick={load}>
            إعادة المحاولة
          </button>
        </div>
      )}
      {!loading && !error && rows.length === 0 && <p className="text-muted small mb-0">لا توجد مهام</p>}
      {!loading && !error && (
        <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
          {rows.map((row) => (
            <li key={row.id}>
              <Link to={`${base}tasks/${row.id}`} state={{ from }} className="d-block border rounded p-2 text-reset">
                <div className="fw-semibold text-break">{row.title}</div>
                <div className="small text-muted">{personName(view === "mine" ? row.assigner : row.assignee)}</div>
                <DueDate row={row} />
                <div className="d-flex flex-wrap gap-1 mt-1">
                  <PriorityBadge priority={row.priority} />
                  {row.timeliness && <TimelinessBadge value={row.timeliness} />}
                  <TaskFlags row={row} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {!loading && !error && total > COLUMN_SIZE && (
        <button type="button" className="btn btn-link btn-sm p-0 mt-2" onClick={() => onShowAll(status)}>
          عرض الكل ({total})
        </button>
      )}
    </section>
  );
};

// The by-status view (§12.2, Q20): for reading only. A card opens its task;
// nothing is dragged, since every move has a condition met on the task's page.
const TaskColumns = ({ view, filters, from, onShowAll }) => {
  const columns = useMemo(() => columnParams(view, filters), [view, filters]);

  return (
    <div className="d-flex gap-2 overflow-auto pb-2 align-items-start">
      {columns.map(({ status, params }) => (
        <Column key={status} view={view} status={status} params={params} from={from} onShowAll={onShowAll} />
      ))}
    </div>
  );
};

export default TaskColumns;
