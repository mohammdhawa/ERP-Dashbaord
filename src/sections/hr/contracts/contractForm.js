// One contract as a form: recording, renewing and correcting (contracts design
// §4, API doc §8.9). `record` is the answer of the employee's contracts, newest
// first, and `kinds` its list: the server says what each kind asks. The words
// are the server's, so the two never differ. Pure.
import { fileProblem } from "../papers/paperForm.js";
import { addMonths, daysBetween, daysText, isDate, lengthText } from "./contractDates.js";

const DETAILS = ["kind", "starts_on", "ends_on"];

const empty = {
  kind: "",
  starts_on: "",
  ends_on: "",
  note: "",
  copy: "none", // or "file", "paper"
  file: null,
  employee_document_id: "",
  ends_typed: false,
  ends_kept: "",
};

export const kindOf = (kinds, value) => kinds.find((kind) => kind.value === Number(value || NaN));

/**
 * Changes the kind or a date. The last day follows the kind's usual length
 * until someone types one. A kind without one puts the typed one aside, and
 * the next kind that takes one gives it back.
 */
export const withDetails = (form, patch, kinds) => {
  const next = { ...form, ...patch };
  if ("ends_on" in patch) next.ends_typed = patch.ends_on !== "";
  const kind = kindOf(kinds, next.kind);
  if (kind?.ends_on === "none") {
    return { ...next, ends_on: "", ends_typed: false, ends_kept: next.ends_typed ? next.ends_on : next.ends_kept };
  }
  if (next.ends_kept) return { ...next, ends_on: next.ends_kept, ends_typed: true, ends_kept: "" };
  if (next.ends_typed || "ends_on" in patch) return next;
  return { ...next, ends_on: kind?.proposed_months && isDate(next.starts_on) ? addMonths(next.starts_on, kind.proposed_months) : "" };
};

/** The renewal of the last contract on the record, or an empty form where there is none. */
export const startForm = ({ contracts, kinds }) => {
  const last = contracts[0];
  return last ? withDetails(empty, { kind: String(last.kind.value), starts_on: last.ends_on ?? "" }, kinds) : empty;
};

export const editForm = (contract) => ({
  ...empty,
  kind: String(contract.kind.value),
  starts_on: contract.starts_on,
  ends_on: contract.ends_on ?? "",
  note: contract.note ?? "",
  ends_typed: contract.ends_on !== null,
});

export const copyProblems = (form) => {
  const file = form.copy === "file" ? fileProblem(form.file) : null;
  if (file) return { file };
  return form.copy === "paper" && form.employee_document_id === "" ? { employee_document_id: "اختر ورقة من ملف الموظف." } : {};
};

export const formProblems = (form, kinds) => {
  const problems = {};
  if (form.kind === "") problems.kind = "نوع العقد مطلوب.";
  if (form.starts_on === "") problems.starts_on = "أول يوم في العقد مطلوب.";
  else if (!isDate(form.starts_on)) problems.starts_on = "أول يوم في العقد غير صالح.";
  if (form.ends_on === "" && kindOf(kinds, form.kind)?.ends_on === "required") {
    problems.ends_on = "آخر يوم في العقد مطلوب لهذا النوع.";
  }
  if (form.ends_on && !isDate(form.ends_on)) problems.ends_on = "آخر يوم في العقد غير صالح.";
  else if (form.ends_on && form.starts_on && form.ends_on < form.starts_on) {
    problems.ends_on = "آخر يوم في العقد لا يمكن أن يسبق أوله.";
  }
  return { ...problems, ...copyProblems(form) };
};

const gap = (ends, starts, which) => {
  const days = ends ? daysBetween(ends, starts) - 1 : 0;
  return days > 0 ? [`بين هذا العقد والعقد ${which} ${daysText(days)} بلا عقد.`] : [];
};

/**
 * What the server lets through and someone may not have meant: a gap, a start
 * before the hire date, a first contract that has not begun, a length that a
 * mistyped year gives away. `id` is the contract being corrected.
 */
export const formHints = (form, { contracts, hire_date }, { today, id = null }) => {
  const { starts_on, ends_on } = form;
  if (!isDate(starts_on) || (ends_on && !isDate(ends_on))) return [];
  const others = contracts.filter((contract) => contract.id !== id);
  const before = others.find((contract) => contract.starts_on < starts_on);
  const after = others.filter((contract) => contract.starts_on > starts_on).pop();
  return [
    ...(hire_date && starts_on < hire_date ? [`يبدأ قبل تاريخ التعيين (${hire_date}).`] : []),
    ...(!before && starts_on > today ? [`لم يبدأ بعد: يبقى الموظف بلا عقد حتى ${starts_on}.`] : []),
    ...(before ? gap(before.ends_on, starts_on, "السابق") : []),
    ...(after ? gap(ends_on, after.starts_on, "التالي") : []),
    ...(ends_on >= starts_on ? [`المدة: ${lengthText(starts_on, ends_on)}`] : []),
  ];
};

/** Whether a yes to ending another contract sooner still covers this form. */
export const sameDetails = (a, b) => DETAILS.every((key) => a[key] === b[key]);

const details = ({ kind, starts_on, ends_on, note }) => ({
  kind: Number(kind),
  starts_on,
  ends_on: ends_on || null,
  note: note.trim() || null,
});

/** The client sends JSON unless told, and a file would arrive as nothing. */
export const sendAs = (body) => (body instanceof FormData ? { headers: { "Content-Type": "multipart/form-data" } } : undefined);

/** The scan or the paper chosen, as the server takes either. */
export const copyBody = (form) => {
  if (form.copy !== "file") return form.copy === "paper" ? { employee_document_id: Number(form.employee_document_id) } : {};
  const body = new FormData();
  body.append("file", form.file);
  return body;
};

export const toBody = (form, { confirmed = false } = {}) => {
  const body = copyBody(form);
  // In a form the server takes "1", not "true".
  if (!(body instanceof FormData)) return { ...details(form), ...body, ...(confirmed ? { confirm_shortening: true } : {}) };
  Object.entries(details(form)).forEach(([key, value]) => value !== null && body.append(key, value));
  if (confirmed) body.append("confirm_shortening", "1");
  return body;
};

/** Only what changed: two people correcting one contract do not undo each other. */
export const toPatch = (form, start, { confirmed = false } = {}) => {
  const was = details(start);
  const changed = Object.entries(details(form)).filter(([key, value]) => value !== was[key]);
  return changed.length ? { ...Object.fromEntries(changed), ...(confirmed ? { confirm_shortening: true } : {}) } : {};
};
