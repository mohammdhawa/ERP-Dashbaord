import React, { useEffect, useState } from "react";
import { Col, Form, Modal, Row, Spinner } from "react-bootstrap";
import { markProblems } from "./signing";

const COPY = {
  approve: { title: "الموافقة على المستند", submit: "موافقة", variant: "btn-success" },
  reject: { title: "رفض المستند", submit: "رفض", variant: "btn-danger" },
  sign: { title: "قرأت ووافقت", submit: "قرأت ووافقت", variant: "btn-success" },
  refuse: { title: "رفض المستند", submit: "رفض", variant: "btn-danger" },
  // The creator signing first while sending (§20.6, 2026-12-03).
  sendSigned: { title: "التوقيع والإرسال", submit: "توقيع وإرسال", variant: "btn-primary" },
};

// Every mark on the dashboard is confirmed with the account's password
// (documents design §10.3). The parent performs the call and decides when to
// close; `onSubmit({ note, reason, password })` rejects with the parsed API
// error, which this modal shows under its fields (or above the buttons) while
// keeping what was typed.
const ConfirmMarkModal = ({ show, mode, onHide, onSubmit }) => {
  const copy = COPY[mode] || COPY.approve;
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (show) {
      setNote("");
      setReason("");
      setPassword("");
      setErrors({});
      setMessage(null);
    }
  }, [show, mode]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    const problems = markProblems(mode, { note, reason, password });
    if (Object.keys(problems).length > 0) {
      setErrors(problems);
      return;
    }

    setSaving(true);
    setErrors({});
    setMessage(null);
    try {
      await onSubmit({ note, reason, password });
    } catch (parsed) {
      if (parsed?.errors) setErrors(parsed.errors);
      else if (parsed?.message) setMessage(parsed.message);
    } finally {
      setSaving(false);
    }
  };

  const fieldError = (field) => errors?.[field]?.[0];
  const withNote = mode === "approve" || mode === "reject";

  return (
    <Modal show={show} onHide={saving ? undefined : onHide} centered backdrop="static" keyboard={false}>
      <Modal.Header closeButton={!saving}>
        <Modal.Title as="h6">{copy.title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
          {withNote && (
            <div>
              <Form.Label htmlFor="mark-note">ملاحظة (اختياري)</Form.Label>
              <Form.Control
                id="mark-note"
                as="textarea"
                maxLength={500}
                style={{ height: "6rem" }}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                isInvalid={!!fieldError("note")}
                disabled={saving}
              />
              {fieldError("note") && <div className="text-danger small mt-1">{fieldError("note")}</div>}
            </div>
          )}

          {mode === "refuse" && (
            <div>
              <Form.Label htmlFor="mark-reason">سبب الرفض *</Form.Label>
              <Form.Control
                id="mark-reason"
                as="textarea"
                maxLength={500}
                style={{ height: "6rem" }}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                isInvalid={!!fieldError("reason")}
                disabled={saving}
              />
              {fieldError("reason") && <div className="text-danger small mt-1">{fieldError("reason")}</div>}
            </div>
          )}

          <div>
            <Form.Label htmlFor="mark-password">كلمة المرور *</Form.Label>
            <Form.Control
              id="mark-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              isInvalid={!!fieldError("password")}
              disabled={saving}
              autoFocus
            />
            <Form.Text>للتأكيد أدخل كلمة مرور حسابك.</Form.Text>
            {fieldError("password") && <div className="text-danger small mt-1">{fieldError("password")}</div>}
          </div>

          {message && (
            <div className="text-danger small" role="alert">
              {message}
            </div>
          )}

          <Row className="g-2">
            <Col sm={12} md={6}>
              <button className={`btn ${copy.variant} fw-md w-100`} type="submit" disabled={saving}>
                {saving ? <Spinner animation="border" size="sm" /> : copy.submit}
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

export default ConfirmMarkModal;
