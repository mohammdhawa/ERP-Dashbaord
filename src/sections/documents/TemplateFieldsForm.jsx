import React from "react";
import { Form, Table } from "react-bootstrap";

const MAX_ROWS = 100;

// The form drawn from a template's fields (§20.15 «The field schema»).
// `values` is emptyValues()'s shape; `errors` is { [key]: message }, from
// fieldProblems() or the server's `errors["field_values.{key}"]`.
const TemplateFieldsForm = ({ fields, values, errors = {}, onChange, disabled = false }) => {
  if (!fields?.length) return <p className="text-muted small mb-0">لا حقول لهذا القالب.</p>;

  const set = (key, value) => onChange({ ...values, [key]: value });

  return (
    <div className="d-flex flex-column gap-3">
      {fields.map((field) => {
        const id = `field-${field.key}`;
        const error = errors[field.key];
        const label = (
          <Form.Label htmlFor={id}>
            {field.label}
            {field.required && " *"}
          </Form.Label>
        );
        const value = values?.[field.key];

        if (field.type === "table") {
          const rows = Array.isArray(value) ? value : [];
          const setCell = (i, col, cell) => set(field.key, rows.map((row, j) => (j === i ? { ...row, [col]: cell } : row)));
          return (
            <div key={field.key}>
              {label}
              <Table size="sm" bordered responsive className="mb-1" id={id}>
                <thead>
                  <tr>
                    <th style={{ width: "2.5rem" }}>#</th>
                    {field.columns.map((c) => (
                      <th key={c.key}>{c.label}</th>
                    ))}
                    <th style={{ width: "4rem" }} aria-label="إجراءات"></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      {field.columns.map((c) => (
                        <td key={c.key}>
                          <Form.Control
                            size="sm"
                            aria-label={`${c.label} — الصف ${i + 1}`}
                            maxLength={500}
                            value={row?.[c.key] ?? ""}
                            onChange={(e) => setCell(i, c.key, e.target.value)}
                            disabled={disabled}
                          />
                        </td>
                      ))}
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm btn-light"
                          onClick={() => set(field.key, rows.filter((_, j) => j !== i))}
                          disabled={disabled}
                        >
                          حذف
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <button
                type="button"
                className="btn btn-sm btn-light"
                onClick={() => set(field.key, [...rows, {}])}
                disabled={disabled || rows.length >= MAX_ROWS}
              >
                إضافة صف
              </button>
              {error && <div className="text-danger small mt-1">{error}</div>}
            </div>
          );
        }

        const common = {
          id,
          value: value ?? "",
          onChange: (e) => set(field.key, e.target.value),
          isInvalid: !!error,
          disabled,
        };

        return (
          <div key={field.key}>
            {label}
            {field.type === "textarea" ? (
              <Form.Control {...common} as="textarea" maxLength={5000} style={{ height: "6rem" }} />
            ) : field.type === "select" ? (
              <Form.Select {...common}>
                <option value="">اختر…</option>
                {(field.options ?? []).map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Form.Select>
            ) : field.type === "date" ? (
              <Form.Control {...common} type="date" />
            ) : field.type === "number" ? (
              <Form.Control {...common} inputMode="decimal" dir="ltr" />
            ) : (
              <Form.Control {...common} maxLength={500} />
            )}
            {error && <div className="text-danger small mt-1">{error}</div>}
          </div>
        );
      })}
    </div>
  );
};

export default TemplateFieldsForm;
