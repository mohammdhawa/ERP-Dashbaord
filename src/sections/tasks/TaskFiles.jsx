import { useState } from "react";
import { toastNotify } from "../../utils";
import { parseApiError } from "../../utils/apiHelpers";
import { downloadFile } from "../../utils/fileDownload";
import { apiPath, fileSize } from "./taskActs";

// Files as the server lists them (§22.4): downloaded through the api client,
// never by a link. `onRemove(file)`, when given, adds a delete button (a
// series' own files).
const TaskFiles = ({ files, onRemove, disabled = false }) => {
  const [busy, setBusy] = useState(null);
  if (!files?.length) return null;

  const download = async (file) => {
    setBusy(file.id);
    try {
      await downloadFile(apiPath(file.download_url), file.original_name);
    } catch (err) {
      toastNotify(parseApiError(err).message, "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <ul className="list-unstyled mb-0 d-flex flex-column gap-1">
      {files.map((file) => (
        <li key={file.id} className="d-flex align-items-center gap-2">
          <i className={file.is_image ? "ri-image-line" : "ri-attachment-2"} aria-hidden="true"></i>
          <span className="text-break">{file.original_name}</span>
          <small className="text-muted text-nowrap" dir="ltr">
            {fileSize(file.size)}
          </small>
          <button
            type="button"
            className="btn btn-link btn-sm p-0 ms-auto"
            aria-label={`تنزيل: ${file.original_name}`}
            onClick={() => download(file)}
            disabled={busy === file.id}
          >
            تنزيل
          </button>
          {onRemove && (
            <button
              type="button"
              className="btn btn-link btn-sm p-0 text-danger"
              aria-label={`حذف: ${file.original_name}`}
              onClick={() => onRemove(file)}
              disabled={disabled}
            >
              حذف
            </button>
          )}
        </li>
      ))}
    </ul>
  );
};

export default TaskFiles;
