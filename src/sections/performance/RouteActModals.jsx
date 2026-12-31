import { useState } from "react";
import { Form } from "react-bootstrap";
import ActModal, { FieldError } from "../tasks/ActModal";
import { reasonProblem, returnable } from "./evaluationView";

const LIMITS = { min: 5, max: 1000 };

const Reason = ({ label = "السبب", value, onChange, error, disabled, max = LIMITS.max }) => (
  <div>
    <Form.Label htmlFor="route-reason">{label} *</Form.Label>
    <Form.Control
      id="route-reason"
      as="textarea"
      rows={4}
      maxLength={max}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      isInvalid={!!error}
      disabled={disabled}
    />
    <FieldError>{error}</FieldError>
  </div>
);

// The windows of the evaluation's page. Each is mounted while open, and
// `onSubmit` is the page's act (ActModal). This one asks for a reason alone:
// an overdue review moved on, a reopening, a request sent back (`field="note"`).
// `limits` are the server's for that reason.
export const ReasonActModal = ({ title, submitLabel, text, label, field = "reason", limits = LIMITS, onSubmit, onHide }) => {
  const [reason, setReason] = useState("");
  return (
    <ActModal
      title={title}
      submitLabel={submitLabel}
      problems={() => {
        const problem = reasonProblem(reason, limits);
        return problem ? { [field]: problem } : {};
      }}
      onSubmit={() => onSubmit({ [field]: reason.trim() })}
      onHide={onHide}
    >
      {({ errors, saving }) => (
        <>
          {text && <p className="text-muted mb-0">{text}</p>}
          <Reason label={label} value={reason} onChange={setReason} error={errors[field]} disabled={saving} max={limits.max} />
        </>
      )}
    </ActModal>
  );
};

export const ReturnModal = ({ evaluation, onSubmit, onHide }) => {
  const [offered] = useState(() => returnable(evaluation));
  const [parts, setParts] = useState(() => (offered.length === 1 ? [offered[0].key] : []));
  const [reason, setReason] = useState("");
  const toggle = (key) => setParts((all) => (all.includes(key) ? all.filter((k) => k !== key) : [...all, key]));

  return (
    <ActModal
      title="إعادة التقييم"
      submitLabel="إعادة"
      problems={() => {
        const found = {};
        if (parts.length === 0) found.parts = "اختر الجزء الذي يُعاد.";
        const problem = reasonProblem(reason, LIMITS);
        if (problem) found.reason = problem;
        return found;
      }}
      onSubmit={() => onSubmit({ parts, reason: reason.trim() })}
      onHide={onHide}
    >
      {({ errors, saving }) => (
        <>
          <p className="text-muted mb-0">يُفتح الجزء المُعاد بدرجاته للتصحيح، ثم يمرّ التقييم بكل الخطوات من جديد.</p>
          <div>
            <div className="mb-1">الجزء المُعاد *</div>
            {offered.map(({ key, label }) => (
              <Form.Check
                key={key}
                id={`return-${key}`}
                type="checkbox"
                label={label}
                checked={parts.includes(key)}
                onChange={() => toggle(key)}
                disabled={saving}
              />
            ))}
            <FieldError>{errors.parts}</FieldError>
          </div>
          <Reason value={reason} onChange={setReason} error={errors.reason} disabled={saving} />
        </>
      )}
    </ActModal>
  );
};
