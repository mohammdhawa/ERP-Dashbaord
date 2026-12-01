import React, { useEffect, useState } from "react";
import { Form } from "react-bootstrap";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";

// The صادر number of a template document (§20.16). The register's next number
// is offered, not reserved: it is sent only once the creator types in the box
// (exportNumberToSend). A cold register needs its first number typed.
// `value` and `onChange` carry { suggested, typed, touched, firstRequired }.
const ExportNumberField = ({ value, onChange, error, disabled = false }) => {
  const [register, setRegister] = useState(null);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    let alive = true;
    api
      .get("/documents/numbers/next")
      .then((response) => {
        if (!alive) return;
        const data = response.data.data;
        setRegister(data.register);
        onChange({
          suggested: data.next,
          typed: data.next == null ? "" : String(data.next),
          touched: false,
          firstRequired: data.first_required,
        });
      })
      .catch((err) => alive && setLoadError(parseApiError(err).message));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <Form.Label htmlFor="export-number">رقم الصادر{value.firstRequired && " *"}</Form.Label>
      {register && <div className="small text-muted mb-1">سجل {register.name}</div>}
      {value.firstRequired && (
        <div className="small text-warning mb-1">
          هذا أول مستند صادر في الإدارة، يرجى إدخال رقم الصادر لتحديد نقطة البداية.
        </div>
      )}
      <Form.Control
        id="export-number"
        inputMode="numeric"
        dir="ltr"
        value={value.typed}
        onChange={(e) => onChange({ ...value, typed: e.target.value.replace(/[^\d]/g, ""), touched: true })}
        isInvalid={!!error}
        disabled={disabled || (!register && !loadError)}
      />
      {!value.firstRequired && register && (
        <Form.Text>الرقم المقترح، وقد يتغيّر إن سبقك غيرك.</Form.Text>
      )}
      {(error || loadError) && <div className="text-danger small mt-1">{error || loadError}</div>}
    </div>
  );
};

export default ExportNumberField;
