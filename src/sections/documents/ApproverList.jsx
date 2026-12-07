import { useEffect, useMemo, useState } from "react";
import Select from "react-select";
import api from "../../redux/api";
import { fetchAllPages, parseApiError } from "../../utils/apiHelpers";
import { addApprover, moveApprover, removeApprover } from "./documentPayload";

const MAX_APPROVERS = 10;

// The managers who sign, in the order they sign (§20.6). المدير العام is added
// last by the server and shown here as a fixed row. The choices come from
// GET /documents/approvers (§20.18): exactly those sending accepts.
// `value` is a list of { id, full_name, unit }. With `signFirst`, the creator
// is shown as the fixed first row: they sign while sending (2026-12-03).
const ApproverList = ({ value, onChange, inputId, disabled = false, signFirst = false }) => {
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    fetchAllPages(api, "/documents/approvers")
      .then((rows) => alive && setPeople(rows))
      .catch((err) => alive && setError(parseApiError(err).message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [attempt]);

  const options = useMemo(
    () =>
      people
        .filter((p) => !value.some((v) => v.id === p.id))
        .map((p) => ({ value: p.id, label: `${p.full_name} — ${p.unit?.name ?? ""}`, person: p })),
    [people, value]
  );

  const full = value.length >= MAX_APPROVERS;

  return (
    <div className="d-flex flex-column gap-2">
      {error ? (
        <div role="alert">
          <div className="text-danger small">{error}</div>
          <button type="button" className="btn btn-link btn-sm p-0" onClick={() => setAttempt((n) => n + 1)}>
            إعادة المحاولة
          </button>
        </div>
      ) : (
        <Select
          inputId={inputId}
          classNamePrefix="Select2"
          options={options}
          isLoading={loading}
          value={null}
          onChange={(opt) => opt && onChange(addApprover(value, opt.person))}
          isDisabled={disabled || full}
          placeholder={full ? "لا يزيد عدد المعتمدين على 10." : "أضف معتمداً"}
          noOptionsMessage={() => "لا يوجد مدراء آخرون"}
        />
      )}

      <ol className="list-group list-group-numbered mb-0">
        {signFirst && <li className="list-group-item fw-medium">أنت — توقيعك عند الإرسال</li>}
        {value.map((person, i) => (
          <li key={person.id} className="list-group-item d-flex align-items-center gap-2">
            <div className="flex-grow-1">
              <div>{person.full_name}</div>
              {person.unit && <small className="text-muted">{person.unit.name}</small>}
            </div>
            <button
              type="button"
              className="btn btn-sm btn-light"
              aria-label={`أعلى: ${person.full_name}`}
              onClick={() => onChange(moveApprover(value, i, -1))}
              disabled={disabled || i === 0}
            >
              <i className="ri-arrow-up-line"></i>
            </button>
            <button
              type="button"
              className="btn btn-sm btn-light"
              aria-label={`أسفل: ${person.full_name}`}
              onClick={() => onChange(moveApprover(value, i, 1))}
              disabled={disabled || i === value.length - 1}
            >
              <i className="ri-arrow-down-line"></i>
            </button>
            <button
              type="button"
              className="btn btn-sm btn-danger-light"
              aria-label={`حذف: ${person.full_name}`}
              onClick={() => onChange(removeApprover(value, i))}
              disabled={disabled}
            >
              <i className="ri-delete-bin-7-line"></i>
            </button>
          </li>
        ))}
        <li className="list-group-item text-muted">المدير العام — يُضاف تلقائياً في آخر المسار</li>
      </ol>
    </div>
  );
};

export default ApproverList;
