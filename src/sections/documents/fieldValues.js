// A template's fields as a form, and the values as the server reads them
// (backend API doc §20.6, §20.15 «Field values»). Pure.

const MAX_LENGTH = { text: 500, textarea: 5000 };
const MAX_TABLE_ROWS = 100;
const NUMERIC = /^-?\d+(\.\d+)?$/;

// The form's starting state: "" for every scalar, no rows for a table.
export const emptyValues = (fields) =>
  Object.fromEntries((fields ?? []).map((f) => [f.key, f.type === "table" ? [] : ""]));

const trimmed = (value) => String(value ?? "").trim();

// A table's rows keyed by every column (a missing cell is ""), rows whose
// cells are all empty dropped (plan call 10).
const tableRows = (field, rows) =>
  (Array.isArray(rows) ? rows : [])
    .map((row) => Object.fromEntries((field.columns ?? []).map((c) => [c.key, trimmed(row?.[c.key])])))
    .filter((row) => Object.values(row).some((cell) => cell !== ""));

// `field_values`: one object keyed by field key; keys the template lacks are
// dropped. An empty optional value goes as "", which the server stores null.
export const toFieldValues = (fields, values) =>
  Object.fromEntries(
    (fields ?? []).map((field) => [
      field.key,
      field.type === "table" ? tableRows(field, values?.[field.key]) : trimmed(values?.[field.key]),
    ])
  );

// What the server would refuse, field by field, in its words.
export const fieldProblems = (fields, values) => {
  const normal = toFieldValues(fields, values);
  const problems = {};

  for (const field of fields ?? []) {
    const value = normal[field.key];
    const label = field.label;

    if (field.type === "table") {
      if (field.required && value.length === 0) problems[field.key] = `حقل «${label}» مطلوب.`;
      else if (value.length > MAX_TABLE_ROWS) problems[field.key] = `جدول «${label}» لا يزيد على 100 صف.`;
      continue;
    }

    if (value === "") {
      if (field.required) problems[field.key] = `حقل «${label}» مطلوب.`;
      continue;
    }

    if (field.type === "number" && !NUMERIC.test(value)) {
      problems[field.key] = `حقل «${label}» يجب أن يكون رقماً.`;
    } else if (MAX_LENGTH[field.type] && value.length > MAX_LENGTH[field.type]) {
      problems[field.key] = `حقل «${label}» لا يزيد على ${MAX_LENGTH[field.type]} حرف.`;
    }
  }

  return problems;
};

// One value into multipart the way Laravel reads it back: an object as
// `name[key]`, a list as `name[i]`, a boolean as 1/0; null and undefined are
// left out; a File or Blob goes as itself.
export const appendFormData = (fd, name, value) => {
  if (value === null || value === undefined) return;
  if (typeof Blob !== "undefined" && value instanceof Blob) {
    fd.append(name, value);
  } else if (Array.isArray(value)) {
    value.forEach((item, i) => appendFormData(fd, `${name}[${i}]`, item));
  } else if (typeof value === "object") {
    Object.entries(value).forEach(([key, item]) => appendFormData(fd, `${name}[${key}]`, item));
  } else if (typeof value === "boolean") {
    fd.append(name, value ? "1" : "0");
  } else {
    fd.append(name, String(value));
  }
};
