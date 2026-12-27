import { useState } from "react";
import { Col, Modal, Row, Spinner } from "react-bootstrap";
import { splitServerErrors } from "../documents/documentPayload";

export const FieldError = ({ children }) => (children ? <div className="text-danger small mt-1">{children}</div> : null);

// The shell of every window that asks for something before an act: checks what
// was typed, sends it, and shows the server's refusal where it belongs. Mount
// it only while open, so it always starts empty.
//
// `problems()` gives { field: message }; `onSubmit()` rejects with the parsed
// error when the window should stay open and show it. `children({ errors,
// saving })` draws the fields. `splitErrors` turns the server's 422 keys into
// the fields' names, by default the first segment of each.
const ActModal = ({
  title,
  submitLabel,
  variant = "primary",
  size,
  problems,
  onSubmit,
  onHide,
  splitErrors = (errors) => splitServerErrors(errors).form,
  children,
}) => {
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    const found = problems?.() ?? {};
    setErrors(found);
    setMessage(null);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await onSubmit();
    } catch (parsed) {
      if (parsed.errors) setErrors(splitErrors(parsed.errors));
      else setMessage(parsed.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal show size={size} onHide={saving ? undefined : onHide} centered backdrop="static" keyboard={false}>
      <Modal.Header closeButton={!saving}>
        <Modal.Title as="h6">{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <form onSubmit={submit} className="d-flex flex-column gap-3" noValidate>
          {children({ errors, saving })}
          {message && (
            <div className="text-danger" role="alert">
              {message}
            </div>
          )}
          <Row className="g-2">
            <Col sm={12} md={6}>
              <button className={`btn btn-${variant} fw-md w-100`} type="submit" disabled={saving}>
                {saving ? <Spinner animation="border" size="sm" /> : submitLabel}
              </button>
            </Col>
            <Col sm={12} md={6}>
              <button type="button" className="btn btn-light fw-md w-100" onClick={onHide} disabled={saving}>
                تراجع
              </button>
            </Col>
          </Row>
        </form>
      </Modal.Body>
    </Modal>
  );
};

export default ActModal;
