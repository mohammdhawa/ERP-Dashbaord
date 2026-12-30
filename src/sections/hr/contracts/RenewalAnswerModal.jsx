import { useState } from "react";
import { Form } from "react-bootstrap";
import api from "../../../redux/api";
import { confirmDiscardChanges, toastNotify } from "../../../utils";
import { parseApiError } from "../../../utils/apiHelpers";
import ActModal, { FieldError } from "../../tasks/ActModal";
import { ADVICE, ADVICE_LABELS, answerProblems, startAnswer, toAnswer } from "./renewalAnswer";

// The manager's opinion on one renewal (API doc §17.7), given or changed.
const RenewalAnswerModal = ({ row, readerId, onDone, onHide }) => {
  const [start] = useState(() => startAnswer(row.opinion, readerId));
  const [form, setForm] = useState(start);

  const close = async () => {
    const dirty = form.advice !== start.advice || form.note !== start.note;
    if (!dirty || (await confirmDiscardChanges())) onHide();
  };

  const submit = async () => {
    try {
      const response = await api.put(`/me/contract-renewals/${row.id}`, toAnswer(form));
      toastNotify(response.data.message, "success");
    } catch (err) {
      const parsed = parseApiError(err);
      if (![404, 409].includes(parsed.status)) throw parsed;
      toastNotify(parsed.message, "error");
    }
    onDone();
  };

  return (
    <ActModal
      title={
        <>
          تجديد عقد <bdi>{row.employee.full_name}</bdi>
        </>
      }
      submitLabel="حفظ الرأي"
      problems={() => answerProblems(form)}
      onSubmit={submit}
      onHide={close}
    >
      {({ errors, saving }) => (
        <>
          <fieldset>
            <legend className="visually-hidden">رأيك في التجديد</legend>
            {[ADVICE.RENEW, ADVICE.DO_NOT_RENEW].map((value) => (
              <Form.Check
                key={value}
                type="radio"
                name="advice"
                id={`advice-${value}`}
                label={ADVICE_LABELS[value]}
                checked={form.advice === String(value)}
                onChange={() => setForm({ ...form, advice: String(value) })}
                disabled={saving}
              />
            ))}
            <FieldError>{errors.advice}</FieldError>
          </fieldset>
          <div>
            <Form.Label htmlFor="advice-note">ملاحظة{form.advice === String(ADVICE.DO_NOT_RENEW) && " *"}</Form.Label>
            <Form.Control
              id="advice-note"
              as="textarea"
              rows={3}
              maxLength={1000}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              disabled={saving}
              isInvalid={Boolean(errors.note)}
            />
            <FieldError>{errors.note}</FieldError>
          </div>
          <p className="small text-muted mb-0">رأيك للموارد البشرية وحدها، ولا يراه الموظف. والقرار لها.</p>
        </>
      )}
    </ActModal>
  );
};

export default RenewalAnswerModal;
