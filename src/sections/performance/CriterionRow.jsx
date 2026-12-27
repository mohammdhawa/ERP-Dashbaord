import { useState } from "react";
import { Form } from "react-bootstrap";
import { CRITERIA, criterionCode } from "../../data/performanceEnums";
import { reasonRequired } from "./hrGrid";
import { criterionView } from "./managerPart";
import { Days } from "./EvidenceModal";
import { documentLine, evidenceRows, evidenceSummary, taskLine } from "./evidenceView";

const SCORES = [1, 2, 3, 4, 5];
const NA = "na";

// What a criterion rests on (API doc §23.7): 03 the quarter's tasks, those
// awaiting a review first; 04 the tasks returned; 02 and 08 the warnings; on HR's
// manager's own part, 01 the days and 06 the documents.
export const CriterionEvidence = ({ criterion }) => {
  const rows = evidenceRows(criterion);
  if (rows.length === 0) return <p className="text-muted small mb-0">لا شيء.</p>;
  if (criterion.criterion === 1) return <Days days={rows} />;
  if (criterion.criterion === 6) {
    return (
      <ul className="small mb-0">
        {rows.map(documentLine).map((line, i) => (
          <li key={i}>
            {line.title} — <span dir="ltr">{line.sent ?? "—"}</span> — {line.status}
          </li>
        ))}
      </ul>
    );
  }
  if (criterion.criterion === 3 || criterion.criterion === 4) {
    return (
      <ul className="small mb-0">
        {rows.map((row) => {
          const line = taskLine(row);
          return (
            <li key={row.id}>
              {line.title} — <span dir="ltr">{line.due}</span> — {line.outcome}
              {line.note && <span className="text-muted"> ({line.note})</span>}
            </li>
          );
        })}
      </ul>
    );
  }
  return (
    <ul className="small mb-0">
      {rows.map((row, i) => (
        <li key={i}>
          {row.type} — <span dir="ltr">{row.issued_on}</span>
          {row.number ? ` — ${row.number}` : ""}
        </li>
      ))}
    </ul>
  );
};

const shown = (entry) => (entry?.not_available ? "غير متاح" : entry?.score ?? "—");

// One criterion of the manager's part. The proposal becomes a score only by
// «تأكيد»; the reason opens when the server will want it.
// `half`: 02 is half entered here, but whole on HR's manager's own part.
const CriterionRow = ({ criterion, entry, error, readOnly, half = false, onEdit, onConfirm }) => {
  const [open, setOpen] = useState(false);
  const view = criterionView(criterion);
  const proposed = criterion.proposed ?? null;
  const summary = evidenceSummary(criterion);
  const needsReason = reasonRequired(criterion, entry);
  const n = criterion.criterion;

  return (
    <div className="border-bottom py-3">
      <div className="d-flex flex-wrap align-items-start gap-3">
        <div style={{ minWidth: "14rem", flex: "1 1 14rem" }}>
          <div className="fw-semibold">
            {criterionCode(n)} {criterion.label ?? CRITERIA[n]} <span className="text-muted fw-normal">({criterion.weight})</span>
            {half && <span className="text-muted fw-normal small"> — نصف المعيار</span>}
          </div>
          <div className="small text-muted">
            {proposed !== null && <span>مقترح {proposed}</span>}
            {proposed !== null && summary && <span> · </span>}
            {summary && <span>{summary}</span>}
            {view.mode === "field" && view.note && <div>{view.note}</div>}
          </div>
          {evidenceRows(criterion).length > 0 && (
            <button type="button" className="btn btn-link btn-sm p-0" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
              {open ? "إخفاء الأدلة" : "الأدلة"}
            </button>
          )}
          {open && (
            <div className="mt-1">
              <CriterionEvidence criterion={criterion} />
            </div>
          )}
        </div>

        <div style={{ minWidth: "16rem", flex: "1 1 16rem" }}>
          {view.mode === "system_na" ? (
            <span className="text-muted">{view.note}</span>
          ) : readOnly ? (
            <>
              <div className="fw-semibold">{shown(entry)}</div>
              {entry?.reason && <div className="small text-muted" style={{ whiteSpace: "pre-wrap" }}>{entry.reason}</div>}
            </>
          ) : (
            <>
              <div className="d-flex gap-2 align-items-center">
                {proposed !== null && entry?.score !== proposed && (
                  <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onConfirm(n, proposed)}>
                    تأكيد {proposed}
                  </button>
                )}
                <Form.Select
                  size="sm"
                  style={{ width: "8rem" }}
                  aria-label={`درجة المعيار ${n}`}
                  value={entry?.not_available ? NA : entry?.score ?? ""}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === NA) onEdit(n, { not_available: true });
                    else onEdit(n, { score: value === "" ? null : Number(value), not_available: false });
                  }}
                  isInvalid={Boolean(error)}
                >
                  <option value="">—</option>
                  {SCORES.map((score) => (
                    <option key={score} value={score}>
                      {score}
                    </option>
                  ))}
                  <option value={NA}>غير متاح</option>
                </Form.Select>
              </div>
              {(needsReason || entry?.reason) && (
                <Form.Control
                  as="textarea"
                  size="sm"
                  rows={2}
                  maxLength={1000}
                  className="mt-2"
                  aria-label={`سبب المعيار ${n}`}
                  placeholder={needsReason ? "السبب مطلوب" : "السبب"}
                  value={entry?.reason ?? ""}
                  onChange={(e) => onEdit(n, { reason: e.target.value })}
                />
              )}
              {error && <div className="text-danger small mt-1">{error}</div>}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default CriterionRow;
