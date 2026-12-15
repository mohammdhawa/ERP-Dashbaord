import { useCallback, useEffect, useRef, useState } from "react";
import { Form, Spinner } from "react-bootstrap";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { TASK_FILE_ACCEPT } from "../../data/taskEnums";
import { toastNotify } from "../../utils";
import { parseApiError } from "../../utils/apiHelpers";
import AttachmentsInput from "../documents/AttachmentsInput";
import { splitServerErrors } from "../documents/documentPayload";
import { formatAbsolute } from "../system/auditFormat";
import { FieldError } from "./ActModal";
import TaskFiles from "./TaskFiles";
import { commentProblems, refusalPlan, toCommentForm } from "./taskActs";
import { personName } from "./taskView";

// The task's thread (§22.8), oldest first, 50 a page. It opens on the last
// page: the newest are what one came for; «تعليقات أقدم» brings the page before.
// A new `visit` to the task already open reads it again (see useRecord).
const TaskComments = ({ taskId, visit, canComment, onRefused }) => {
  const [comments, setComments] = useState([]);
  const [firstPage, setFirstPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [error, setError] = useState(null);
  const [body, setBody] = useState("");
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const seq = useRef(0);

  const read = useCallback((page) => api.get(`/tasks/${taskId}/comments`, { params: { page } }), [taskId]);

  const load = useCallback(
    async ({ quiet = false } = {}) => {
      const mine = ++seq.current;
      if (!quiet) setLoading(true);
      setError(null);
      try {
        let response = await read(1);
        const last = response.data.meta?.last_page || 1;
        if (last > 1) response = await read(last);
        if (mine !== seq.current) return;
        setComments(response.data.data || []);
        setFirstPage(last);
      } catch (err) {
        if (mine === seq.current) setError(parseApiError(err).message);
      } finally {
        if (mine === seq.current) setLoading(false);
      }
    },
    [read]
  );

  useEffect(() => {
    load();
  }, [load]);

  const visited = useRef(visit);
  useEffect(() => {
    if (visited.current === visit) return;
    visited.current = visit;
    load({ quiet: true });
  }, [visit, load]);

  const older = async () => {
    const mine = seq.current;
    setLoadingOlder(true);
    try {
      const response = await read(firstPage - 1);
      if (mine !== seq.current) return; // the thread was read afresh meanwhile
      const rows = response.data.data || [];
      setComments((prev) => [...rows.filter((r) => !prev.some((p) => p.id === r.id)), ...prev]);
      setFirstPage(firstPage - 1);
    } catch (err) {
      toastNotify(parseApiError(err).message, "error");
    } finally {
      setLoadingOlder(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    const problems = commentProblems({ body, files });
    setErrors(problems);
    if (Object.keys(problems).length > 0) return;

    setSaving(true);
    try {
      const response = await api.post(`/tasks/${taskId}/comments`, toCommentForm({ body, files }), {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toastNotify(response.data.message, "success");
      setBody("");
      setFiles([]);
      load({ quiet: true });
    } catch (err) {
      const parsed = parseApiError(err);
      if (parsed.errors) {
        setErrors(splitServerErrors(parsed.errors).form);
      } else {
        toastNotify(parsed.message, "error");
        if (refusalPlan(parsed).reread) onRefused();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <h6 className="mb-2">التعليقات</h6>
      <StatePanel loading={loading} error={error} onRetry={() => load()}>
        {firstPage > 1 && (
          <button type="button" className="btn btn-link btn-sm p-0 mb-2" onClick={older} disabled={loadingOlder}>
            {loadingOlder ? <Spinner animation="border" size="sm" /> : "تعليقات أقدم"}
          </button>
        )}
        {comments.length === 0 && <p className="text-muted small">لا توجد تعليقات.</p>}
        <ul className="list-unstyled d-flex flex-column gap-2 mb-3">
          {comments.map((comment) => (
            <li key={comment.id} className="border rounded p-2 d-flex flex-column gap-1">
              <div className="d-flex flex-wrap justify-content-between small text-muted">
                <span>{personName(comment.author)}</span>
                <span dir="ltr">{formatAbsolute(comment.created_at)}</span>
              </div>
              <div style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{comment.body}</div>
              <TaskFiles files={comment.attachments} />
            </li>
          ))}
        </ul>
      </StatePanel>
      {canComment && (
        <form onSubmit={submit} className="d-flex flex-column gap-2" noValidate>
          <div>
            <Form.Label htmlFor="comment-body" className="visually-hidden">
              تعليق جديد
            </Form.Label>
            <Form.Control
              id="comment-body"
              as="textarea"
              maxLength={5000}
              style={{ height: "5rem" }}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              isInvalid={!!errors.body}
              disabled={saving}
              placeholder="اكتب تعليقاً"
            />
            <FieldError>{errors.body}</FieldError>
          </div>
          <div>
            <Form.Label htmlFor="comment-files" className="visually-hidden">
              ملفات التعليق
            </Form.Label>
            <AttachmentsInput
              id="comment-files"
              value={files}
              onChange={setFiles}
              accept={TASK_FILE_ACCEPT}
              error={errors.attachments}
              disabled={saving}
            />
          </div>
          <div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              {saving ? <Spinner animation="border" size="sm" /> : "إضافة تعليق"}
            </button>
          </div>
        </form>
      )}
    </>
  );
};

export default TaskComments;
