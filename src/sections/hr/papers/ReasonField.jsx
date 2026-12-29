import { Form } from "react-bootstrap";
import { FieldError } from "../../tasks/ActModal";
import { REASON_MAX } from "./paperForm";

// Why a paper was removed, or not accepted.
const ReasonField = ({ value, onChange, error, disabled, hint }) => (
  <div>
    <Form.Label htmlFor="paper-reason">السبب *</Form.Label>
    <Form.Control
      id="paper-reason"
      as="textarea"
      rows={3}
      maxLength={REASON_MAX}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      isInvalid={Boolean(error)}
      autoFocus
    />
    {hint && <Form.Text>{hint}</Form.Text>}
    <FieldError>{error}</FieldError>
  </div>
);

export default ReasonField;
