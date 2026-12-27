import { useState } from "react";
import { Form, Table } from "react-bootstrap";
import ActModal, { FieldError } from "../tasks/ActModal";
import { PART_LABELS } from "./evaluationView";
import { decisionErrors, decisionForm, decisionProblems, editRow, hasProblems, isChanged, toDecision } from "./reviewDecision";

const SCORES = [1, 2, 3, 4, 5];

// قرار طلب المراجعة (API doc §23.15): uphold the result, or give scores their
// reasons. The form is made once, on opening: a refusal that re-reads the page
// behind it changes nothing typed.
const DecideReviewModal = ({ evaluation, onSubmit, onHide }) => {
  const [form, setForm] = useState(() => decisionForm(evaluation));
  const request = evaluation.review_request;

  return (
    <ActModal
      title="قرار طلب المراجعة"
      submitLabel="تسجيل القرار"
      size="lg"
      splitErrors={decisionErrors}
      problems={() => {
        const found = decisionProblems(form);
        return hasProblems(found) ? found : {};
      }}
      onSubmit={() => onSubmit(toDecision(form))}
      onHide={onHide}
    >
      {({ errors, saving }) => (
        <>
          <div>
            <div className="text-muted small">سبب الموظف</div>
            <div style={{ whiteSpace: "pre-wrap" }}>{request?.reason}</div>
          </div>
          {request?.sent_back_note && (
            <div className="alert alert-warning mb-0" style={{ whiteSpace: "pre-wrap" }}>
              أُعيد إليك: {request.sent_back_note}
            </div>
          )}
          <div>
            {[
              { value: false, label: "تأييد النتيجة" },
              { value: true, label: "تغيير الدرجات" },
            ].map((choice) => (
              <Form.Check
                key={choice.label}
                inline
                type="radio"
                name="review-change"
                id={`review-${choice.value}`}
                label={choice.label}
                checked={form.change === choice.value}
                onChange={() => setForm((f) => ({ ...f, change: choice.value }))}
                disabled={saving}
              />
            ))}
            <FieldError>{errors.change}</FieldError>
          </div>

          {form.change && (
            <div>
              <p className="text-muted small mb-2">قد تنخفض درجة وترتفع أخرى، ولا تنخفض النتيجة.</p>
              <Table size="sm" responsive className="align-top mb-0">
                <thead>
                  <tr>
                    <th>المعيار</th>
                    <th>الجزء</th>
                    <th>كانت</th>
                    <th style={{ width: "7rem" }}>الدرجة</th>
                    <th style={{ width: "45%" }}>سبب التغيير</th>
                  </tr>
                </thead>
                <tbody>
                  {form.rows.map((row) => {
                    const key = `${row.part}.${row.criterion}`;
                    const error = errors.rows?.[key];
                    const edit = (patch) => setForm((f) => editRow(f, row.part, row.criterion, patch));
                    const name = `${row.code} ${row.label} — ${PART_LABELS[row.part]}`;
                    return (
                      <tr key={key}>
                        <td>
                          {row.code} {row.label}
                        </td>
                        <td>{PART_LABELS[row.part]}</td>
                        <td>{row.was ?? "غير متاح"}</td>
                        {row.locked ? (
                          <td colSpan={2} className="text-muted small">
                            لا درجة له: المهام أقل من الحد.
                          </td>
                        ) : (
                          <>
                            <td>
                              <Form.Select
                                size="sm"
                                aria-label={`درجة ${name}`}
                                value={row.score ?? ""}
                                onChange={(e) => edit({ score: e.target.value === "" ? null : Number(e.target.value) })}
                                isInvalid={!!error}
                                disabled={saving}
                              >
                                {row.was === null && <option value="">غير متاح</option>}
                                {SCORES.map((score) => (
                                  <option key={score} value={score}>
                                    {score}
                                  </option>
                                ))}
                              </Form.Select>
                            </td>
                            <td>
                              {isChanged(row) && (
                                <Form.Control
                                  as="textarea"
                                  size="sm"
                                  rows={2}
                                  maxLength={1000}
                                  aria-label={`سبب تغيير ${name}`}
                                  value={row.reason}
                                  onChange={(e) => edit({ reason: e.target.value })}
                                  isInvalid={!!error}
                                  disabled={saving}
                                />
                              )}
                              <FieldError>{error}</FieldError>
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
              <FieldError>{errors.scores}</FieldError>
            </div>
          )}

          <div>
            <Form.Label htmlFor="review-reason">سبب القرار *</Form.Label>
            <Form.Control
              id="review-reason"
              as="textarea"
              rows={3}
              maxLength={2000}
              value={form.reason}
              onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
              isInvalid={!!errors.reason}
              disabled={saving}
            />
            <FieldError>{errors.reason}</FieldError>
          </div>
        </>
      )}
    </ActModal>
  );
};

export default DecideReviewModal;
