import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Badge, Spinner } from "react-bootstrap";
import { Link } from "react-router-dom";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { SETTLE_LISTS, WITHOUT_SCORER_ADVICE, fixLink, settlePerson, startConfirmText, vacancies } from "./settleLists";

const BASE = import.meta.env.BASE_URL;

// ما يجب تسويته (API doc §23.2), and the start button under it. A warning,
// never a gate: the button waits only for the quarter to end (`over`).
const SettleList = ({ list, entries, cycle }) => {
  const [open, setOpen] = useState(false);
  const people = (entries ?? []).map(settlePerson);
  if (people.length === 0) {
    return (
      <div className="d-flex align-items-center gap-2 py-1 small">
        <span>{list.label}</span>
        <span className="text-muted">— لا شيء</span>
      </div>
    );
  }
  return (
    <div className="py-1">
      <button type="button" className="btn btn-link p-0 small text-start" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <i className={`ri-arrow-${open ? "down" : "left"}-s-line`} /> {list.label}{" "}
        <Badge bg="warning-transparent" text="warning">
          {people.length}
        </Badge>
      </button>
      {open && (
        <ul className="list-unstyled ms-4 mt-1 mb-2 small">
          {list.key === "without_scorer" && (
            <li className="mb-1">
              <Link to={`${BASE}roles`}>{WITHOUT_SCORER_ADVICE}</Link>
            </li>
          )}
          {people.map(({ employee, count }) => {
            const href = fixLink(list.key, employee, BASE, cycle);
            const name = `${employee?.full_name ?? "—"}${employee?.employee_number ? ` — ${employee.employee_number}` : ""}`;
            return (
              <li key={employee?.id}>
                {href ? <Link to={href}>{name}</Link> : name}
                {count != null && <span className="text-muted"> ({count})</span>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

const Readiness = ({ cycle, onStart, starting }) => {
  const cycleId = cycle.id;
  const [readiness, setReadiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true);
    try {
      const response = await api.get(`/performance/cycles/${cycleId}/readiness`);
      if (mine !== seq.current) return;
      setReadiness(response.data.data);
      setError(null);
    } catch (err) {
      if (mine !== seq.current) return;
      setError(parseApiError(err).message);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [cycleId]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <StatePanel loading={loading} error={error} onRetry={load}>
      {readiness && (
        <>
          <h6 className="fw-semibold mb-1">ما يجب تسويته قبل البدء</h6>
          <p className="text-muted small mb-2">تنبيه لا يمنع البدء · يشمل {readiness.people} موظفاً</p>
          {SETTLE_LISTS.map((list) => (
            <SettleList key={list.key} list={list} entries={readiness.settle?.[list.key]} cycle={cycle} />
          ))}
          {vacancies(readiness.vacant).map((line) => (
            <Alert key={line} variant="warning" className="py-2 mt-2 mb-0 small">
              {line} — <Link to={`${BASE}departments`}>الوحدات التنظيمية</Link>
            </Alert>
          ))}
          <div className="d-flex flex-wrap align-items-center gap-3 mt-3">
            <button
              type="button"
              className="btn btn-primary"
              disabled={!readiness.over || starting}
              onClick={() => onStart(startConfirmText(readiness.people))}
            >
              {starting ? (
                <>
                  <Spinner animation="border" size="sm" /> يبدأ الإدخال…
                </>
              ) : (
                "بدء الإدخال"
              )}
            </button>
            {!readiness.over && <span className="text-muted small">لا يبدأ التقييم قبل انتهاء الربع.</span>}
            {starting && <span className="text-muted small">يقرأ دوام الربع للجميع، وقد يستغرق ثواني.</span>}
          </div>
        </>
      )}
    </StatePanel>
  );
};

export default Readiness;
