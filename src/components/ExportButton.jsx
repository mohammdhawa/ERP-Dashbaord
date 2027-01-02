import { useRef, useState } from "react";
import { todayInDamascus } from "../sections/attendance/recordFilters";
import { toastNotify } from "../utils";
import { parseApiError } from "../utils/apiHelpers";
import { downloadFile } from "../utils/fileDownload";
import { exportPath } from "../utils/listExport";

// «تصدير إلى Excel» (HR's home design §6.1): what the page shows now, all pages
// of it. `path` and `params` are the list's own request, `ready` its canExport.
// `title` names the file only when the server's own name cannot be read.
const ExportButton = ({ path, params, title, ready }) => {
  const [busy, setBusy] = useState(false);
  // A second press can come before the disabled button is drawn.
  const making = useRef(false);

  const save = async () => {
    if (making.current) return;
    making.current = true;
    setBusy(true);
    try {
      await downloadFile(exportPath(path, params), `${title}-${todayInDamascus()}.xlsx`);
    } catch (err) {
      const { status, message, errors } = parseApiError(err);
      // api.js has already said a 429.
      if (status !== 429) toastNotify(Object.values(errors ?? {}).flat()[0] ?? message, "error");
    } finally {
      making.current = false;
      setBusy(false);
    }
  };

  return (
    <button type="button" className="btn btn-success-light btn-wave" onClick={save} disabled={!ready || busy} aria-busy={busy}>
      {busy ? (
        <span className="spinner-border spinner-border-sm align-middle me-1" aria-hidden="true"></span>
      ) : (
        <i className="ri-file-excel-2-line align-middle me-1" aria-hidden="true"></i>
      )}
      {busy ? "يُجهَّز الملف…" : "تصدير إلى Excel"}
    </button>
  );
};

export default ExportButton;
