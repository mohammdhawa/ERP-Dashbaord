import { Form } from "react-bootstrap";
import { STATE_LABELS, attendanceNote, reasonRequired, savesOnLeave } from "./hrGrid";

// One person in HR's grid. A row saves itself when focus leaves it; the
// proposal for 01 is shown and becomes a score only by «تأكيد» (§23.7).
export const HR_CRITERIA = [1, 2, 6];

const SCORES = [1, 2, 3, 4, 5];
const NA = "na";

const STATE_CLASS = { dirty: "text-warning", saving: "text-muted", saved: "text-success", failed: "text-danger" };

const counts = (figures) =>
  figures
    ? [
        ["غياب", figures.absences],
        ["تأخر", figures.late],
        ["خروج مبكر", figures.early],
        ["بلا خروج", figures.missing_checkouts],
      ]
        .filter(([, n]) => n != null)
        .map(([label, n]) => `${label} ${n}`)
        .join(" · ")
    : null;

const selectValue = (entry) => (entry?.not_available ? NA : entry?.score ?? "");

const shownScore = (entry) => (entry?.not_available ? "غير متاح" : entry?.score ?? "—");

const Cell = ({ row, criterion, readOnly, onEdit, onConfirm }) => {
  const meta = row.criteria.find((c) => c.criterion === criterion);
  if (!meta) return <td className="text-muted">—</td>;
  const entry = row.edited[criterion];
  const error = row.errors?.[criterion];
  const proposed = meta.proposed ?? null;
  const needsReason = reasonRequired(meta, entry);

  if (readOnly) {
    return (
      <td>
        <div className="fw-semibold">{shownScore(entry)}</div>
        {entry?.reason && <div className="small text-muted" style={{ whiteSpace: "pre-wrap" }}>{entry.reason}</div>}
      </td>
    );
  }

  return (
    <td style={{ minWidth: "10rem" }}>
      {attendanceNote(meta) && <div className="small text-muted mb-1">{attendanceNote(meta)}</div>}
      {proposed !== null && (
        <div className="small mb-1">
          <span className="text-muted">مقترح {proposed}</span>
          {criterion === 1 && counts(meta.figures) && <span className="text-muted"> · {counts(meta.figures)}</span>}
          {entry?.score !== proposed && (
            <button type="button" className="btn btn-sm btn-outline-primary py-0 ms-2" onClick={() => onConfirm(criterion, proposed)}>
              تأكيد {proposed}
            </button>
          )}
        </div>
      )}
      <Form.Select
        size="sm"
        aria-label={`درجة المعيار ${criterion}`}
        value={selectValue(entry)}
        onChange={(e) => {
          const value = e.target.value;
          if (value === NA) onEdit(criterion, { not_available: true });
          else onEdit(criterion, { score: value === "" ? null : Number(value), not_available: false });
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
      {(needsReason || entry?.reason) && (
        <Form.Control
          as="textarea"
          size="sm"
          rows={1}
          maxLength={1000}
          className="mt-1"
          placeholder={needsReason ? (proposed !== null && entry?.score !== null ? "السبب مطلوب: تخالف المقترح" : "السبب مطلوب") : "السبب"}
          aria-label={`سبب المعيار ${criterion}`}
          value={entry?.reason ?? ""}
          onChange={(e) => onEdit(criterion, { reason: e.target.value })}
        />
      )}
      {error && <div className="text-danger small mt-1">{error}</div>}
    </td>
  );
};

const GridRow = ({ row, readOnly, ticked, onTick, onEdit, onConfirm, onLeave, onRetry, onDiscard, onEvidence }) => {
  const server = row.server;
  return (
    <tr
      onBlur={(event) => {
        if (readOnly) return;
        if (event.currentTarget.contains(event.relatedTarget)) return;
        if (savesOnLeave(row)) onLeave(row.id);
      }}
    >
      {!readOnly && (
        <td>
          <Form.Check aria-label={`تحديد ${server.employee?.full_name ?? ""}`} checked={ticked} onChange={(e) => onTick(row.id, e.target.checked)} />
        </td>
      )}
      <td style={{ minWidth: "11rem" }}>
        <div className="fw-semibold">{server.employee?.full_name}</div>
        <div className="small text-muted">
          <span dir="ltr">{server.employee?.employee_number}</span> · {server.unit?.name ?? "—"}
        </div>
        <button type="button" className="btn btn-link btn-sm p-0" onClick={() => onEvidence(row.id, server.employee?.full_name)}>
          الأدلة
        </button>
        {row.errors?.evaluation && <div className="text-danger small">{row.errors.evaluation}</div>}
      </td>
      {HR_CRITERIA.map((criterion) => (
        <Cell
          key={criterion}
          row={row}
          criterion={criterion}
          readOnly={readOnly}
          onEdit={(c, patch) => onEdit(row.id, c, patch)}
          onConfirm={(c, proposed) => onConfirm(row.id, c, proposed)}
        />
      ))}
      <td className="small">
        {readOnly ? (
          <>
            رفعه {server.submitted_by?.full_name ?? "—"}
            <div dir="ltr" className="text-muted">
              {server.submitted_at?.slice(0, 10)}
            </div>
          </>
        ) : (
          <>
            <span className={STATE_CLASS[row.state] ?? ""}>{STATE_LABELS[row.state]}</span>
            {row.state === "failed" && (
              <>
                <div className="text-danger">{row.error}</div>
                <div className="d-flex gap-1 mt-1">
                  <button type="button" className="btn btn-sm btn-light py-0" onClick={() => onRetry(row.id)}>
                    إعادة
                  </button>
                  <button type="button" className="btn btn-sm btn-light py-0" onClick={() => onDiscard(row.id)}>
                    تجاهل التعديل
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </td>
    </tr>
  );
};

export default GridRow;
