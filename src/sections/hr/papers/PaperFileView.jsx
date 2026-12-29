import { useEffect, useState } from "react";
import StatePanel from "../../../components/StatePanel";
import { toastNotify } from "../../../utils";
import { parseApiError } from "../../../utils/apiHelpers";
import { downloadFile, fetchBlobUrl } from "../../../utils/fileDownload";

const FINAL = [403, 404, 409];

// One paper's file: a PDF in the browser's viewer, an image as itself, anything
// else to download. The file is private, so it is fetched as a blob and shown
// from an object URL, revoked when the viewer goes.
const PaperFileView = ({ path, mime = "", name, title }) => {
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
      .catch((err) => {
        if (!alive) return;
        const { status, message } = parseApiError(err);
        setState({ url: null, loading: false, error: message, final: FINAL.includes(status) });
      });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [path, attempt]);

  const download = async () => {
    try {
      await downloadFile(path, name || title);
    } catch (err) {
      toastNotify(parseApiError(err).message, "error");
    }
  };

  return (
    <StatePanel loading={state.loading} error={state.error} onRetry={state.final ? undefined : () => setAttempt((n) => n + 1)}>
      {state.url && mime === "application/pdf" && (
        <iframe title={title} src={state.url} style={{ width: "100%", height: "75vh", border: 0 }} />
      )}
      {state.url && mime.startsWith("image/") && <img src={state.url} alt={title} style={{ maxWidth: "100%" }} />}
      <div className="mt-2">
        <button type="button" className="btn btn-sm btn-light" onClick={download}>
          <i className="ri-download-2-line me-1"></i>
          تنزيل
        </button>
      </div>
    </StatePanel>
  );
};

export default PaperFileView;
