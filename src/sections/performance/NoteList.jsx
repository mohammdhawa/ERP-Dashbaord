import { downloadFile } from "../../utils/fileDownload";
import { toastNotify } from "../../utils";

// A person's dated notes (API doc §23.9): newest first, never shown to them.
// Files are at /performance/notes/{note}/attachments/{id}.
const NoteList = ({ notes = [], empty = "لا ملاحظات." }) => {
  if (notes.length === 0) return <p className="text-muted small mb-0">{empty}</p>;
  const download = async (note, file) => {
    try {
      await downloadFile(`/performance/notes/${note.id}/attachments/${file.id}`, file.name);
    } catch (err) {
      toastNotify(err?.message || "تعذّر تنزيل الملف.", "error");
    }
  };
  return (
    <ul className="list-unstyled mb-0 d-flex flex-column gap-3">
      {notes.map((note) => (
        <li key={note.id} className="border-bottom pb-2">
          <div className="small text-muted">
            <span dir="ltr">{note.noted_on}</span> · {note.author?.full_name ?? "—"}
          </div>
          <div style={{ whiteSpace: "pre-wrap" }}>{note.body}</div>
          {note.attachments?.length > 0 && (
            <div className="d-flex flex-wrap gap-2 mt-1">
              {note.attachments.map((file) => (
                <button key={file.id} type="button" className="btn btn-sm btn-light" onClick={() => download(note, file)}>
                  <i className="ri-attachment-2 me-1" />
                  {file.name}
                </button>
              ))}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
};

export default NoteList;
