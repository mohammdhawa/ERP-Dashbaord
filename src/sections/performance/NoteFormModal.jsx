import { useState } from "react";
import { Form } from "react-bootstrap";
import ActModal, { FieldError } from "../tasks/ActModal";
import api from "../../redux/api";
import { toastNotify } from "../../utils";
import { parseApiError } from "../../utils/apiHelpers";
import { todayInDamascus } from "../attendance/recordFilters";
import { noteProblems, toNoteForm } from "./notePayload";

// ملاحظة مؤرخة (API doc §23.9). Mounted only while open, so it starts empty.
// The quarter rules are the server's: its 422 shows under the date.
// `span` (from an entry page) holds the date to the quarter evaluated, which
// has ended by then: today would file the note under the next one.
const NoteFormModal = ({ employeeId, span = null, onHide, onSaved }) => {
  const today = todayInDamascus();
  const [body, setBody] = useState("");
  const [notedOn, setNotedOn] = useState(span && span.to < today ? span.to : today);
  const [files, setFiles] = useState([]);

  return (
    <ActModal
      title="ملاحظة جديدة"
      submitLabel="حفظ الملاحظة"
      onHide={onHide}
      problems={() => noteProblems({ body, noted_on: notedOn, files }, today, span)}
      onSubmit={async () => {
        const response = await api
          .post("/performance/notes", toNoteForm({ employee_id: employeeId, body, noted_on: notedOn, files }), {
            headers: { "Content-Type": "multipart/form-data" },
          })
          .catch((err) => {
            // The window keeps what was typed and shows the refusal where it belongs.
            throw parseApiError(err);
          });
        toastNotify(response.data.message, "success");
        onSaved(response.data.data);
      }}
    >
      {({ errors }) => (
        <>
          <FieldError>{errors.employee_id}</FieldError>
          <div className="mb-3">
            <Form.Label htmlFor="note-date">التاريخ *</Form.Label>
            <Form.Control id="note-date" type="date" min={span?.from} max={span && span.to < today ? span.to : today} value={notedOn} onChange={(e) => setNotedOn(e.target.value)} />
            {span && <div className="text-muted small">الربع المُقيَّم: {span.label}.</div>}
            <FieldError>{errors.noted_on}</FieldError>
          </div>
          <div className="mb-3">
            <Form.Label htmlFor="note-body">الملاحظة *</Form.Label>
            <Form.Control id="note-body" as="textarea" rows={4} maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} />
            <div className="text-muted small">{body.length} / 2000 · لا يراها الموظف.</div>
            <FieldError>{errors.body}</FieldError>
          </div>
          <div>
            <Form.Label htmlFor="note-files">ملفات</Form.Label>
            <Form.Control id="note-files" type="file" multiple onChange={(e) => setFiles([...(e.target.files ?? [])])} />
            <FieldError>{errors.attachments}</FieldError>
          </div>
        </>
      )}
    </ActModal>
  );
};

export default NoteFormModal;
