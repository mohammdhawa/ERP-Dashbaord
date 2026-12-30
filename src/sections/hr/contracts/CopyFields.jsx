import { Form } from "react-bootstrap";
import { FieldError } from "../../tasks/ActModal";
import { ACCEPT } from "../papers/paperForm";

const CHOICES = [
  ["none", "بلا نسخة الآن"],
  ["file", "ملف جديد"],
  ["paper", "ورقة من ملف الموظف"],
];

// The signed copy: a new scan, or a contract already among the employee's
// papers. `optional` where a contract is being recorded, which may wait for it.
const CopyFields = ({ form, onChange, copies, errors, disabled, optional = false }) => {
  const set = (patch) => onChange({ ...form, ...patch });
  const choices = CHOICES.filter(([value]) => (value === "none" ? optional : value === "file" || copies.length > 0));

  return (
    <fieldset>
      <legend className="form-label fs-14 mb-1">النسخة الموقعة</legend>
      {choices.length > 1 && (
        <div className="d-flex flex-wrap gap-3 mb-2">
          {choices.map(([value, label]) => (
            <Form.Check
              key={value}
              type="radio"
              name="contract-copy"
              id={`contract-copy-${value}`}
              label={label}
              checked={form.copy === value}
              onChange={() => set({ copy: value, file: null, employee_document_id: "" })}
              disabled={disabled}
            />
          ))}
        </div>
      )}
      {form.copy === "file" && (
        <>
          <Form.Control
            type="file"
            aria-label="ملف النسخة الموقعة"
            accept={ACCEPT}
            onChange={(e) => set({ file: e.target.files[0] ?? null })}
            disabled={disabled}
            isInvalid={Boolean(errors.file)}
          />
          <Form.Text>PDF أو صورة (JPG أو PNG)، حتى 10 ميغابايت.</Form.Text>
        </>
      )}
      {form.copy === "paper" && (
        <Form.Select
          aria-label="الورقة من ملف الموظف"
          value={form.employee_document_id}
          onChange={(e) => set({ employee_document_id: e.target.value })}
          disabled={disabled}
          isInvalid={Boolean(errors.employee_document_id)}
        >
          <option value="">اختر ورقة</option>
          {copies.map(({ id, title, original_name, issued_at }) => (
            <option key={id} value={id}>
              {[title, original_name, issued_at].filter(Boolean).join(" — ")}
            </option>
          ))}
        </Form.Select>
      )}
      <FieldError>{errors.file}</FieldError>
      <FieldError>{errors.employee_document_id}</FieldError>
    </fieldset>
  );
};

export default CopyFields;
