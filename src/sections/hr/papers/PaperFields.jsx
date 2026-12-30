import { Col, Form, Row } from "react-bootstrap";
import { FieldError } from "../../tasks/ActModal";
import { withType } from "./paperForm";
import { takesExpiry, typeOf } from "./paperTypes";
import { renewable } from "./recordAccess";

// A paper's details, wherever HR writes them: adding, correcting, replacing,
// and accepting what an employee sent. `current` is the employee's current
// papers, to say what the new one renews; without it nothing is said.
// `replacing` is off where the paper stays the same one (a correction).
const PaperFields = ({ form, onChange, types, errors, lockType = false, replacing = false, current = null, disabled = false }) => {
  const set = (patch) => onChange({ ...form, ...patch });
  const type = typeOf(types, form.type);
  const older = replacing ? renewable(current, form.type) : [];

  return (
    <>
      <div>
        <Form.Label htmlFor="paper-type">النوع *</Form.Label>
        <Form.Select
          id="paper-type"
          value={form.type}
          onChange={(e) => onChange(withType(form, e.target.value, types))}
          disabled={disabled || lockType}
          isInvalid={Boolean(errors.type)}
        >
          <option value="">اختر</option>
          {types.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Form.Select>
        <FieldError>{errors.type}</FieldError>
      </div>

      <div>
        <Form.Label htmlFor="paper-title">العنوان{type?.needs_title && " *"}</Form.Label>
        <Form.Control
          id="paper-title"
          maxLength={255}
          value={form.title}
          onChange={(e) => set({ title: e.target.value })}
          placeholder={type && !type.needs_title ? type.label : "ما هي الورقة؟"}
          disabled={disabled}
          isInvalid={Boolean(errors.title)}
        />
        <FieldError>{errors.title}</FieldError>
      </div>

      <div>
        <Form.Label htmlFor="paper-issuer">الجهة المُصدِرة</Form.Label>
        <Form.Control
          id="paper-issuer"
          maxLength={255}
          value={form.issuer}
          onChange={(e) => set({ issuer: e.target.value })}
          disabled={disabled}
          isInvalid={Boolean(errors.issuer)}
        />
        <FieldError>{errors.issuer}</FieldError>
      </div>

      <Row className="g-3">
        {[
          ["issued_at", "تاريخ الإصدار"],
          ["expires_at", "تاريخ الانتهاء"],
        ].map(([key, label]) => (
          <Col sm={6} key={key}>
            {key === "expires_at" && !takesExpiry(types, form.type) ? (
              <p className="small text-muted mb-0">تاريخ نهاية العقد يُسجَّل في تبويب «العقود».</p>
            ) : (
              <>
                <Form.Label htmlFor={`paper-${key}`}>{label}</Form.Label>
                <Form.Control
                  id={`paper-${key}`}
                  type="date"
                  value={form[key]}
                  onChange={(e) => set({ [key]: e.target.value })}
                  disabled={disabled}
                  isInvalid={Boolean(errors[key])}
                />
              </>
            )}
            <FieldError>{errors[key]}</FieldError>
          </Col>
        ))}
      </Row>

      {older.length > 0 && type?.one_copy && (
        <p className="small text-muted mb-0">ستصبح الورقة الحالية من هذا النوع نسخة سابقة.</p>
      )}
      {older.length > 0 && !type?.one_copy && !lockType && (
        <div>
          <Form.Label htmlFor="paper-replaces">تحلّ محل</Form.Label>
          <Form.Select
            id="paper-replaces"
            value={form.replaces_id}
            onChange={(e) => set({ replaces_id: e.target.value })}
            disabled={disabled}
            isInvalid={Boolean(errors.replaces_id)}
          >
            <option value="">لا شيء، ورقة إضافية</option>
            {older.map(({ id, title, issued_at }) => (
              <option key={id} value={id}>
                {[title, issued_at].filter(Boolean).join(" — ")}
              </option>
            ))}
          </Form.Select>
        </div>
      )}
      <FieldError>{errors.replaces_id}</FieldError>
    </>
  );
};

export default PaperFields;
