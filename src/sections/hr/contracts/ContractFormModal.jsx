import { useState } from "react";
import { Col, Form, Modal, Row } from "react-bootstrap";
import StatePanel from "../../../components/StatePanel";
import api from "../../../redux/api";
import { confirmDiscardChanges, toastNotify } from "../../../utils";
import { parseApiError } from "../../../utils/apiHelpers";
import { todayInDamascus } from "../../attendance/recordFilters";
import { useReport } from "../../performance/useReport";
import ActModal, { FieldError } from "../../tasks/ActModal";
import CopyFields from "./CopyFields";
import DatedText from "./DatedText";
import { LAST_DATE } from "./contractDates";
import { editForm, formHints, formProblems, kindOf, sameDetails, sendAs, startForm, toBody, toPatch, withDetails } from "./contractForm";

const ContractForm = ({ employee, record, contract, title, onDone, onHide, onSkip }) => {
  const path = `/hr/employees/${employee.id}/contracts`;
  const [start] = useState(() => (contract ? editForm(contract) : startForm(record)));
  const [form, setForm] = useState(start);
  // What the server asked a yes for, and the form it asked about.
  const [asked, setAsked] = useState(null);
  const asking = asked !== null && sameDetails(asked.form, form);
  const { kinds, copies } = record;
  const set = (patch) => setForm(withDetails(form, patch, kinds));
  const hints = formHints(form, record, { today: todayInDamascus(), id: contract?.id });
  const last = contract ? null : record.contracts[0];

  const leave = async (go) => {
    const dirty = Object.keys(start).some((key) => form[key] !== start[key]);
    if (!dirty || (await confirmDiscardChanges())) go();
  };

  const send = () => {
    if (contract) return api.patch(`${path}/${contract.id}`, toPatch(form, start, { confirmed: asking }));
    const body = toBody(form, { confirmed: asking });
    return api.post(path, body, sendAs(body));
  };

  const submit = async () => {
    if (contract && Object.keys(toPatch(form, start)).length === 0) {
      onHide();
      return;
    }
    try {
      const response = await send();
      toastNotify(response.data.message, "success");
    } catch (err) {
      const parsed = parseApiError(err);
      if (parsed.errors?.confirm_shortening) {
        setAsked({ form, sentences: parsed.errors.confirm_shortening });
        return;
      }
      if (![404, 409].includes(parsed.status)) throw parsed;
      toastNotify(parsed.message, "error");
    }
    // Waited for, so that nothing is sent twice while the next one is found.
    await onDone();
  };

  return (
    <ActModal
      title={title}
      submitLabel={asking ? "تأكيد وحفظ" : "حفظ"}
      variant={asking ? "warning" : "primary"}
      problems={() => formProblems(form, kinds)}
      onSubmit={submit}
      onHide={() => leave(onHide)}
    >
      {({ errors, saving }) => (
        <>
          {last && (
            <p className="small text-muted mb-0">
              آخر عقد مسجَّل: {last.kind.label}، من <bdi dir="ltr">{last.starts_on}</bdi>{" "}
              {last.ends_on ? (
                <>
                  إلى <bdi dir="ltr">{last.ends_on}</bdi>
                </>
              ) : (
                "بلا تاريخ نهاية"
              )}
            </p>
          )}
          <div>
            <Form.Label htmlFor="contract-kind">النوع *</Form.Label>
            <Form.Select
              id="contract-kind"
              value={form.kind}
              onChange={(e) => set({ kind: e.target.value })}
              disabled={saving}
              isInvalid={Boolean(errors.kind)}
            >
              <option value="">اختر</option>
              {kinds.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Form.Select>
            <FieldError>{errors.kind}</FieldError>
          </div>

          <div>
            <Row className="g-3">
              {[
                ["starts_on", "أول يوم *", true],
                ["ends_on", kindOf(kinds, form.kind)?.ends_on === "required" ? "آخر يوم *" : "آخر يوم", kindOf(kinds, form.kind)?.ends_on !== "none"],
              ].map(([key, label, shown]) => (
                <Col sm={6} key={key}>
                  {shown && (
                    <>
                      <Form.Label htmlFor={`contract-${key}`}>{label}</Form.Label>
                      <Form.Control
                        id={`contract-${key}`}
                        type="date"
                        max={LAST_DATE}
                        value={form[key]}
                        onChange={(e) => set({ [key]: e.target.value })}
                        disabled={saving}
                        isInvalid={Boolean(errors[key])}
                      />
                    </>
                  )}
                  <FieldError>{errors[key]}</FieldError>
                </Col>
              ))}
            </Row>
            {/* Said aloud too: nothing else catches a year typed too late. */}
            <div className="fw-medium mt-2" role="status">
              {hints.map((hint) => (
                <div key={hint}>
                  <DatedText>{hint}</DatedText>
                </div>
              ))}
            </div>
          </div>

          <div>
            <Form.Label htmlFor="contract-note">ملاحظة</Form.Label>
            <Form.Control
              id="contract-note"
              as="textarea"
              rows={2}
              maxLength={1000}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              disabled={saving}
              isInvalid={Boolean(errors.note)}
            />
            <Form.Text>للموارد البشرية وحدها، لا يراها الموظف.</Form.Text>
            <FieldError>{errors.note}</FieldError>
          </div>

          {!contract &&
            (copies ? (
              <CopyFields form={form} onChange={setForm} copies={copies} errors={errors} disabled={saving} optional />
            ) : (
              <p className="small text-muted mb-0">يرفق النسخة الموقعة من يملك صلاحية عرض الرواتب.</p>
            ))}

          {asking && (
            <div className="alert alert-warning text-default mb-0" role="alert">
              {asked.sentences.map((sentence) => (
                <div key={sentence}>
                  <DatedText>{sentence}</DatedText>
                </div>
              ))}
            </div>
          )}
          {onSkip && (
            <button type="button" className="btn btn-sm btn-link align-self-start p-0" onClick={() => leave(onSkip)} disabled={saving}>
              التالي دون حفظ
            </button>
          )}
        </>
      )}
    </ActModal>
  );
};

// Records, renews or corrects one contract (API doc §8.9), from the record as
// it is when the window opens: someone else may just have recorded this one.
// Mount it only while open. `onDone` comes after a save, and after the server
// said the contract is gone.
const ContractFormModal = ({ employee, contract = null, onDone, onHide, onSkip = null }) => {
  const { data: record, error, onRetry } = useReport(`/hr/employees/${employee.id}/contracts`, {});
  const found = contract && record?.contracts.find(({ id }) => id === contract.id);
  const gone = Boolean(contract && record && !found);
  const recording = record?.contracts.length ? "تجديد العقد" : "تسجيل عقد";
  const title = (
    <>
      {contract ? "تعديل العقد" : recording} — <bdi>{employee.full_name}</bdi>
    </>
  );

  if (record?.manageable && !gone) {
    return <ContractForm employee={employee} record={record} contract={found} title={title} onDone={onDone} onHide={onHide} onSkip={onSkip} />;
  }

  const refusal = record && (gone ? "أُزيل هذا العقد." : "لا يمكنك تسجيل عقود هذا الموظف.");
  return (
    <Modal show onHide={gone ? onDone : onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title as="h6">{record ? title : <bdi>{employee.full_name}</bdi>}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <StatePanel loading={!record && !error} error={refusal || error} onRetry={onRetry} />
      </Modal.Body>
    </Modal>
  );
};

export default ContractFormModal;
