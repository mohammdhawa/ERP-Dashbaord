import React, { useRef } from "react";
import { Form } from "react-bootstrap";

// Supporting files (§20.6) or an announcement's files (§21.1): picked, listed,
// removable. `value` is a list of File; `accept` the extensions offered.
const AttachmentsInput = ({ id, value, onChange, max = 10, accept, error, disabled = false }) => {
  const input = useRef(null);

  const add = (event) => {
    const picked = Array.from(event.target.files || []);
    onChange([...value, ...picked]);
    event.target.value = "";
  };

  return (
    <div>
      <Form.Control
        ref={input}
        id={id}
        type="file"
        multiple
        accept={accept}
        onChange={add}
        disabled={disabled || value.length >= max}
        isInvalid={!!error}
      />
      <Form.Text>حتى {max} ملفات، كل منها حتى 20 ميغابايت.</Form.Text>
      {value.length > 0 && (
        <ul className="list-unstyled mt-2 mb-0 d-flex flex-column gap-1">
          {value.map((file, i) => (
            <li key={`${file.name}-${i}`} className="d-flex align-items-center gap-2">
              <i className="ri-attachment-2"></i>
              <span className="text-break">{file.name}</span>
              <button
                type="button"
                className="btn btn-link btn-sm p-0 ms-auto text-danger"
                onClick={() => onChange(value.filter((_, j) => j !== i))}
                disabled={disabled}
              >
                حذف
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <div className="text-danger small mt-1">{error}</div>}
    </div>
  );
};

export default AttachmentsInput;
