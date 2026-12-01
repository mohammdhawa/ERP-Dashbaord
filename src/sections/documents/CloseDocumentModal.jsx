import React, { useEffect, useState } from "react";
import { Col, Form, Modal, Row, Spinner } from "react-bootstrap";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { toastNotify } from "../../utils";
import { afterRefusal } from "./documentView";

const REASON_MIN = 3;
const REASON_MAX = 500;

// «لم يُستكمل» (§20.14): the system administrator closes a pending document,
// with a reason. `onClosed(document)` gets the closed document; `onRefused()`
// re-reads when a refusal means the document moved on (closed, deleted).
const CloseDocumentModal = ({ show, document, onHide, onClosed, onRefused }) => {
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (show) {
      setReason("");
      setError(null);
    }
  }, [show]);

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    const length = reason.trim().length;
    if (length < REASON_MIN || length > REASON_MAX) {
      setError("سبب الإغلاق مطلوب، من 3 إلى 500 حرف.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const response = await api.post(`/documents/${document.id}/close`, { reason: reason.trim() });
      toastNotify(response.data.message, "success");
      onClosed(response.data.data);
    } catch (err) {
      const parsed = parseApiError(err);
      if (afterRefusal(parsed, onRefused).keepOpen) {
        setError(parsed.errors?.reason?.[0] || parsed.message);
      } else {
        toastNotify(parsed.message, "error");
        onHide();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal show={show} onHide={saving ? undefined : onHide} centered backdrop="static" keyboard={false}>
      <Modal.Header closeButton={!saving}>
        <Modal.Title as="h6">إغلاق المستند: لم يُستكمل</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <form onSubmit={submit} className="d-flex flex-column gap-3">
          <p className="mb-0 text-muted">
            يُغلق المستند ويبقى بتواقيعه وأرقامه في السجل، ويُبلَّغ منشئه ليرسله من جديد.
          </p>
          {document && <div className="fw-semibold">{document.title}</div>}
          <div>
            <Form.Label htmlFor="close-reason">سبب الإغلاق *</Form.Label>
            <Form.Control
              id="close-reason"
              as="textarea"
              maxLength={REASON_MAX}
              style={{ height: "6rem" }}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError(null);
              }}
              isInvalid={!!error}
              disabled={saving}
              autoFocus
            />
            {error && <div className="text-danger small mt-1">{error}</div>}
          </div>
          <Row className="g-2">
            <Col sm={12} md={6}>
              <button className="btn btn-danger fw-md w-100" type="submit" disabled={saving}>
                {saving ? <Spinner animation="border" size="sm" /> : "إغلاق المستند"}
              </button>
            </Col>
            <Col sm={12} md={6}>
              <button type="button" className="btn btn-light fw-md w-100" onClick={onHide} disabled={saving}>
                إلغاء
              </button>
            </Col>
          </Row>
        </form>
      </Modal.Body>
    </Modal>
  );
};

export default CloseDocumentModal;
