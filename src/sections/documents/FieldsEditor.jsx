import { Form } from "react-bootstrap";
import { FIELD_TYPE_OPTIONS } from "../../data/documentEnums";

const newField = () => ({ key: "", label: "", type: "text", required: false, options: [], columns: [] });

// A template's fields (§20.15 «The field schema»): key, label, type and
// required, with the options of a select (one per line) or the columns of a
// table. Renaming a key leaves the page's chip for the old key behind; the
// save names those chips (unknownChips) before it asks the server.
const FieldsEditor = ({ value, onChange, disabled = false }) => {
  const update = (i, patch) => onChange(value.map((f, j) => (j === i ? { ...f, ...patch } : f)));
  const move = (i, delta) => {
    const to = i + delta;
    if (to < 0 || to >= value.length) return;
    const next = [...value];
    [next[i], next[to]] = [next[to], next[i]];
    onChange(next);
  };

  return (
    <div className="d-flex flex-column gap-2">
      {value.length === 0 && <p className="text-muted small mb-0">لا حقول بعد.</p>}
      {value.map((field, i) => (
        <div key={i} className="border rounded p-2 d-flex flex-column gap-2">
          <div className="d-flex flex-wrap gap-2 align-items-end">
            <div style={{ minWidth: "9rem" }}>
              <Form.Label htmlFor={`field-key-${i}`} className="small mb-0">
                المفتاح
              </Form.Label>
              <Form.Control
                id={`field-key-${i}`}
                size="sm"
                dir="ltr"
                maxLength={50}
                value={field.key}
                onChange={(e) => update(i, { key: e.target.value })}
                disabled={disabled}
              />
            </div>
            <div className="flex-grow-1" style={{ minWidth: "10rem" }}>
              <Form.Label htmlFor={`field-label-${i}`} className="small mb-0">
                التسمية
              </Form.Label>
              <Form.Control
                id={`field-label-${i}`}
                size="sm"
                maxLength={100}
                value={field.label}
                onChange={(e) => update(i, { label: e.target.value })}
                disabled={disabled}
              />
            </div>
            <div>
              <Form.Label htmlFor={`field-type-${i}`} className="small mb-0">
                النوع
              </Form.Label>
              <Form.Select
                id={`field-type-${i}`}
                size="sm"
                value={field.type}
                onChange={(e) => update(i, { type: e.target.value })}
                disabled={disabled}
              >
                {FIELD_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Form.Select>
            </div>
            <Form.Check
              id={`field-required-${i}`}
              label="مطلوب"
              checked={field.required === true}
              onChange={(e) => update(i, { required: e.target.checked })}
              disabled={disabled}
            />
            <div className="d-flex gap-1 ms-auto">
              <button type="button" className="btn btn-sm btn-light" aria-label="أعلى" onClick={() => move(i, -1)} disabled={disabled || i === 0}>
                <i className="ri-arrow-up-line"></i>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-light"
                aria-label="أسفل"
                onClick={() => move(i, 1)}
                disabled={disabled || i === value.length - 1}
              >
                <i className="ri-arrow-down-line"></i>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-danger-light"
                aria-label="حذف"
                onClick={() => onChange(value.filter((_, j) => j !== i))}
                disabled={disabled}
              >
                <i className="ri-delete-bin-7-line"></i>
              </button>
            </div>
          </div>

          {field.type === "select" && (
            <div>
              <Form.Label htmlFor={`field-options-${i}`} className="small mb-0">
                الخيارات (خيار في كل سطر)
              </Form.Label>
              <Form.Control
                id={`field-options-${i}`}
                as="textarea"
                size="sm"
                style={{ height: "4.5rem" }}
                value={(field.options ?? []).join("\n")}
                onChange={(e) => update(i, { options: e.target.value.split("\n") })}
                disabled={disabled}
              />
            </div>
          )}

          {field.type === "table" && (
            <div className="d-flex flex-column gap-1">
              <div className="small">أعمدة الجدول</div>
              {(field.columns ?? []).map((column, c) => (
                <div key={c} className="d-flex gap-1">
                  <Form.Control
                    size="sm"
                    dir="ltr"
                    aria-label="مفتاح العمود"
                    placeholder="المفتاح"
                    value={column.key}
                    onChange={(e) =>
                      update(i, { columns: field.columns.map((col, k) => (k === c ? { ...col, key: e.target.value } : col)) })
                    }
                    disabled={disabled}
                  />
                  <Form.Control
                    size="sm"
                    aria-label="تسمية العمود"
                    placeholder="التسمية"
                    value={column.label}
                    onChange={(e) =>
                      update(i, { columns: field.columns.map((col, k) => (k === c ? { ...col, label: e.target.value } : col)) })
                    }
                    disabled={disabled}
                  />
                  <button
                    type="button"
                    className="btn btn-sm btn-light"
                    onClick={() => update(i, { columns: field.columns.filter((_, k) => k !== c) })}
                    disabled={disabled}
                  >
                    حذف
                  </button>
                </div>
              ))}
              <div>
                <button
                  type="button"
                  className="btn btn-sm btn-light"
                  onClick={() => update(i, { columns: [...(field.columns ?? []), { key: "", label: "" }] })}
                  disabled={disabled || (field.columns ?? []).length >= 10}
                >
                  إضافة عمود
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
      <div>
        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onChange([...value, newField()])} disabled={disabled || value.length >= 50}>
          إضافة حقل
        </button>
      </div>
    </div>
  );
};

export default FieldsEditor;
