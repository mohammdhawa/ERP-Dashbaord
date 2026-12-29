import { useState } from "react";
import { Form } from "react-bootstrap";
import { TASK_FILE_ACCEPT, TASK_PRIORITY_OPTIONS } from "../../data/taskEnums";
import AttachmentsInput from "../documents/AttachmentsInput";
import ActModal, { FieldError } from "./ActModal";
import { extensionProblems, reasonProblem, submissionProblems, taskPatch, toEditForm, toSubmissionForm } from "./taskActs";

// The windows of a task's page. Each is mounted while open; `onSubmit` is the
// page's act, which rejects when the window should stay open (ActModal).

const ReasonField = ({ id, value, onChange, error, disabled }) => (
  <div>
    <Form.Label htmlFor={id}>السبب *</Form.Label>
    <Form.Control
      id={id}
      as="textarea"
      maxLength={1000}
      style={{ height: "6rem" }}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      isInvalid={!!error}
      disabled={disabled}
    />
    <FieldError>{error}</FieldError>
  </div>
);

export const SubmitTaskModal = ({ task, onSubmit, onHide }) => {
  const [note, setNote] = useState("");
  const [files, setFiles] = useState([]);

  return (
    <ActModal
      title="رفع المهمة للمراجعة"
      submitLabel="رفع للمراجعة"
      problems={() => submissionProblems({ note, files, requiresAttachment: task.requires_attachment })}
      onSubmit={() => onSubmit(toSubmissionForm({ note, files }))}
      onHide={onHide}
    >
      {({ errors, saving }) => (
        <>
          <div>
            <Form.Label htmlFor="submit-note">ملاحظة</Form.Label>
            <Form.Control
              id="submit-note"
              as="textarea"
              maxLength={5000}
              style={{ height: "6rem" }}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              isInvalid={!!errors.note}
              disabled={saving}
            />
            <FieldError>{errors.note}</FieldError>
          </div>
          <div>
            <Form.Label htmlFor="submit-files">الملفات{task.requires_attachment ? " *" : ""}</Form.Label>
            <AttachmentsInput
              id="submit-files"
              value={files}
              onChange={setFiles}
              accept={TASK_FILE_ACCEPT}
              error={errors.attachments}
              disabled={saving}
            />
          </div>
        </>
      )}
    </ActModal>
  );
};

export const ExtensionModal = ({ task, onSubmit, onHide }) => {
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");

  return (
    <ActModal
      title="طلب تمديد الموعد"
      submitLabel="إرسال الطلب"
      problems={() => extensionProblems({ date, reason, dueDate: task.due_date })}
      onSubmit={() => onSubmit({ requested_due_date: date, reason: reason.trim() })}
      onHide={onHide}
    >
      {({ errors, saving }) => (
        <>
          <div>
            <Form.Label htmlFor="extension-date">الموعد المطلوب *</Form.Label>
            <Form.Control
              id="extension-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              isInvalid={!!errors.requested_due_date}
              disabled={saving}
            />
            <Form.Text>
              الموعد الحالي: <span dir="ltr">{task.due_date}</span>
            </Form.Text>
            <FieldError>{errors.requested_due_date}</FieldError>
          </div>
          <ReasonField id="extension-reason" value={reason} onChange={setReason} error={errors.reason} disabled={saving} />
        </>
      )}
    </ActModal>
  );
};

// Cancelling a task and returning a submission: a reason, which the other side
// reads.
export const ReasonModal = ({ title, text, submitLabel, variant = "danger", onSubmit, onHide }) => {
  const [reason, setReason] = useState("");

  return (
    <ActModal
      title={title}
      submitLabel={submitLabel}
      variant={variant}
      problems={() => {
        const problem = reasonProblem(reason);
        return problem ? { reason: problem } : {};
      }}
      onSubmit={() => onSubmit({ reason: reason.trim() })}
      onHide={onHide}
    >
      {({ errors, saving }) => (
        <>
          {text && <p className="mb-0 text-muted">{text}</p>}
          <ReasonField id="act-reason" value={reason} onChange={setReason} error={errors.reason} disabled={saving} />
        </>
      )}
    </ActModal>
  );
};

export const DecideExtensionModal = ({ extension, approve, onSubmit, onHide }) => {
  const [note, setNote] = useState("");

  return (
    <ActModal
      title={approve ? "الموافقة على التمديد" : "رفض التمديد"}
      submitLabel={approve ? "موافقة" : "رفض"}
      variant={approve ? "success" : "danger"}
      onSubmit={() => onSubmit(note.trim() ? { note: note.trim() } : {})}
      onHide={onHide}
    >
      {({ errors, saving }) => (
        <>
          <p className="mb-0">
            من <span dir="ltr">{extension.from_due_date}</span> إلى{" "}
            <span dir="ltr" className="fw-semibold">
              {extension.requested_due_date}
            </span>
          </p>
          <p className="mb-0 text-muted" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            {extension.reason}
          </p>
          <div>
            <Form.Label htmlFor="decide-note">ملاحظة</Form.Label>
            <Form.Control
              id="decide-note"
              as="textarea"
              maxLength={1000}
              style={{ height: "5rem" }}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              isInvalid={!!errors.note}
              disabled={saving}
            />
            <FieldError>{errors.note}</FieldError>
          </div>
        </>
      )}
    </ActModal>
  );
};

// Title, description, priority and the file requirement; the date moves only
// by an extension the assignee asks for (T10).
export const EditTaskModal = ({ task, onSubmit, onHide }) => {
  // The task as it was when the window opened: a page re-read behind it must
  // not turn someone else's edit into a change of this user's.
  const [opened] = useState(task);
  const [form, setForm] = useState(() => toEditForm(task));
  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }));

  return (
    <ActModal
      title="تعديل المهمة"
      submitLabel="حفظ"
      problems={() => (form.title.trim() ? {} : { title: "عنوان المهمة مطلوب." })}
      onSubmit={async () => {
        const patch = taskPatch(opened, form);
        if (Object.keys(patch).length === 0) onHide();
        else await onSubmit(patch);
      }}
      onHide={onHide}
    >
      {({ errors, saving }) => (
        <>
          <div>
            <Form.Label htmlFor="edit-title">العنوان *</Form.Label>
            <Form.Control
              id="edit-title"
              maxLength={200}
              value={form.title}
              onChange={(e) => set({ title: e.target.value })}
              isInvalid={!!errors.title}
              disabled={saving}
            />
            <FieldError>{errors.title}</FieldError>
          </div>
          <div>
            <Form.Label htmlFor="edit-description">الوصف</Form.Label>
            <Form.Control
              id="edit-description"
              as="textarea"
              maxLength={5000}
              style={{ height: "8rem" }}
              value={form.description}
              onChange={(e) => set({ description: e.target.value })}
              isInvalid={!!errors.description}
              disabled={saving}
            />
            <FieldError>{errors.description}</FieldError>
          </div>
          <div>
            <Form.Label htmlFor="edit-priority">الأولوية</Form.Label>
            <Form.Select
              id="edit-priority"
              value={form.priority}
              onChange={(e) => set({ priority: e.target.value })}
              isInvalid={!!errors.priority}
              disabled={saving}
            >
              {TASK_PRIORITY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Form.Select>
            <FieldError>{errors.priority}</FieldError>
          </div>
          <Form.Check
            type="switch"
            id="edit-requires"
            label="يتطلب إرفاق ملف عند الرفع"
            checked={form.requiresAttachment}
            onChange={(e) => set({ requiresAttachment: e.target.checked })}
            disabled={saving}
          />
        </>
      )}
    </ActModal>
  );
};
