import React, { useCallback, useEffect, useState } from "react";
import StatePanel from "../../components/StatePanel";
import { downloadFile, fetchBlobUrl } from "../../utils/fileDownload";
import { parseApiError } from "../../utils/apiHelpers";
import { toastNotify } from "../../utils";

// A document's PDF in the browser's own viewer. The file is private (§20.8:
// streamed with the bearer token, never a link), so it is fetched as a blob
// and shown from an object URL, revoked when the viewer unmounts or reloads.
// `version` is any value that changes when the file does (a new mark).
const PdfViewer = ({ path, title, version }) => {
  const [state, setState] = useState({ url: null, loading: true, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    let url = null;
    setState({ url: null, loading: true, error: null });

    fetchBlobUrl(path)
      .then((result) => {
        url = result.url;
        if (alive) setState({ url, loading: false, error: null });
        else URL.revokeObjectURL(url);
      })
      .catch((error) => {
        if (alive) setState({ url: null, loading: false, error: parseApiError(error).message });
      });

    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [path, version, attempt]);

  const download = useCallback(async () => {
    try {
      await downloadFile(path, `${title}.pdf`);
    } catch (error) {
      toastNotify(parseApiError(error).message, "error");
    }
  }, [path, title]);

  return (
    <StatePanel loading={state.loading} error={state.error} onRetry={() => setAttempt((n) => n + 1)}>
      <div className="d-flex justify-content-end mb-2">
        <button type="button" className="btn btn-sm btn-light" onClick={download}>
          <i className="ri-download-2-line me-1"></i>
          تنزيل
        </button>
      </div>
      {state.url && (
        <iframe title={title} src={state.url} style={{ width: "100%", height: "75vh", border: 0 }} />
      )}
    </StatePanel>
  );
};

export default PdfViewer;
