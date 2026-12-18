import { useState } from "react";
import { Form } from "react-bootstrap";
import ActModal, { FieldError } from "../tasks/ActModal";
import api from "../../redux/api";

// تمديد المهلة (API doc §23.3): one إدارة or all, a later date, a reason.
// Mounted only while open, so it starts empty.
const ExtendModal = ({ cycle, act, onHide }) => {
  const [division, setDivision] = useState("");
  const [dueOn, setDueOn] = useState("");
  const [reason, setReason] = useState("");
  const divisions = (cycle?.progress?.divisions ?? []).filter((d) => d.id != null);

  return (
    <ActModal
      title="تمديد مهلة الإدخال"
      submitLabel="تمديد"
      onHide={onHide}
      problems={() => ({
        ...(dueOn ? {} : { due_on: "التاريخ مطلوب." }),
        ...(reason.trim() ? {} : { reason: "السبب مطلوب." }),
      })}
      onSubmit={async () => {
        const done = await act(
          () =>
            api.post(`/performance/cycles/${cycle.id}/extensions`, {
              department_id: division === "" ? null : Number(division),
              due_on: dueOn,
              reason: reason.trim(),
            }),
          { inModal: true }
        );
        if (done) onHide();
      }}
    >
      {({ errors }) => (
        <>
          <div className="mb-3">
            <Form.Label htmlFor="ex-division">الإدارة</Form.Label>
            <Form.Select id="ex-division" value={division} onChange={(e) => setDivision(e.target.value)}>
              <option value="">كل الإدارات</option>
              {divisions.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} (المهلة {d.due_on})
                </option>
              ))}
            </Form.Select>
            <FieldError>{errors.department_id}</FieldError>
          </div>
          <div className="mb-3">
            <Form.Label htmlFor="ex-due">المهلة الجديدة *</Form.Label>
            <Form.Control id="ex-due" type="date" value={dueOn} onChange={(e) => setDueOn(e.target.value)} />
            <FieldError>{errors.due_on}</FieldError>
          </div>
          <div>
            <Form.Label htmlFor="ex-reason">السبب *</Form.Label>
            <Form.Control id="ex-reason" as="textarea" rows={2} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
            <FieldError>{errors.reason}</FieldError>
          </div>
        </>
      )}
    </ActModal>
  );
};

export default ExtendModal;
