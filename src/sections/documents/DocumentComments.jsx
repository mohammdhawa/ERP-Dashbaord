import React, { useCallback, useEffect, useState } from "react";
import { Form, Spinner } from "react-bootstrap";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { toastNotify } from "../../utils";
import { formatAbsolute } from "../system/auditFormat";
import { afterRefusal } from "./documentView";

const BODY_MAX = 2000;

// The parties' thread (§20.10): oldest first, not paged. Never shown to the
// recipient of a document sent to them (`can.comment` is false for them).
// `onRefused()` re-reads the document when a refusal means it moved on.
const DocumentComments = ({ documentId, onRefused }) => {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [fieldError, setFieldError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(`/documents/${documentId}/comments`);
      setComments(response.data.data || []);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    const text = body.trim();
    if (!text) {
      setFieldError("نص التعليق مطلوب.");
      return;
    }
    setSaving(true);
    setFieldError(null);
    try {
      const response = await api.post(`/documents/${documentId}/comments`, { body: text });
      toastNotify(response.data.message, "success");
      setBody("");
      load();
    } catch (err) {
      const parsed = parseApiError(err);
      if (parsed.errors?.body) {
        setFieldError(parsed.errors.body[0]);
      } else {
        toastNotify(parsed.message, "error");
        afterRefusal(parsed, onRefused);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <h6 className="mb-2">التعليقات</h6>
      <StatePanel loading={loading} error={error} onRetry={load}>
        {comments.length === 0 && <p className="text-muted small">لا توجد تعليقات.</p>}
        <ul className="list-unstyled d-flex flex-column gap-2 mb-3">
          {comments.map((comment) => (
            <li key={comment.id} className="border rounded p-2">
              <div className="d-flex justify-content-between small text-muted">
                <span>{comment.author?.full_name || "—"}</span>
                <span dir="ltr">{formatAbsolute(comment.created_at)}</span>
              </div>
              <div style={{ whiteSpace: "pre-wrap" }}>{comment.body}</div>
            </li>
          ))}
        </ul>
      </StatePanel>
      <form onSubmit={submit} className="d-flex flex-column gap-2">
        <Form.Label htmlFor="comment-body" className="visually-hidden">
          تعليق جديد
        </Form.Label>
        <Form.Control
          id="comment-body"
          as="textarea"
          maxLength={BODY_MAX}
          style={{ height: "5rem" }}
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            setFieldError(null);
          }}
          isInvalid={!!fieldError}
          disabled={saving}
          placeholder="اكتب تعليقاً"
        />
        {fieldError && <div className="text-danger small">{fieldError}</div>}
        <div>
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            {saving ? <Spinner animation="border" size="sm" /> : "إضافة تعليق"}
          </button>
        </div>
      </form>
    </>
  );
};

export default DocumentComments;
