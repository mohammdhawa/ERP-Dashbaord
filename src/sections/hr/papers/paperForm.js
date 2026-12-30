// One paper's details as a form, whichever screen asks for them: adding,
// correcting, replacing, and accepting what an employee sent (API doc §8.6,
// §8.7). The words are the server's, so the two never differ. Pure.
import { takesExpiry, typeOf } from "./paperTypes.js";

export const MAX_BYTES = 10 * 1024 * 1024;
export const ACCEPT = ".pdf,.jpg,.jpeg,.png";
export const REASON_MIN = 5;
export const REASON_MAX = 1000;

const DETAILS = ["title", "issuer", "issued_at", "expires_at"];

export const emptyForm = (type = "") => ({
  type: String(type),
  title: "",
  issuer: "",
  issued_at: "",
  expires_at: "",
  file: null,
  replaces_id: "",
});

/**
 * A paper with no title of its own answers with its type's name. Shown as
 * empty, so that correcting the type does not carry the old one's name. Where
 * the type asks for a title, that name is what someone wrote, and stays.
 */
export const formFrom = ({ type, title, issuer, issued_at, expires_at }, types) => ({
  ...emptyForm(type.value),
  title: title === type.label && !typeOf(types, type.value)?.needs_title ? "" : title ?? "",
  issuer: issuer ?? "",
  issued_at: issued_at ?? "",
  expires_at: takesExpiry(types, type.value) ? expires_at ?? "" : "",
});

/** Another type forgets the paper to renew, which is of the first, a title that was only the first's name, and a last day it does not take. */
export const withType = (form, value, types) => ({
  ...form,
  type: String(value),
  title: form.title === typeOf(types, form.type)?.label ? "" : form.title,
  expires_at: takesExpiry(types, value) ? form.expires_at : "",
  replaces_id: "",
});

export const fileProblem = (file) => {
  if (!file) return "الملف مطلوب.";
  if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) return "الملف يجب أن يكون PDF أو صورة (JPG أو PNG).";
  if (file.size > MAX_BYTES) return "حجم الملف يجب ألا يتجاوز 10 ميغابايت.";
  return null;
};

export const formProblems = (form, types, { needsFile = false, today }) => {
  const problems = {};
  if (form.type === "") problems.type = "نوع الورقة مطلوب.";
  if (typeOf(types, form.type)?.needs_title && form.title.trim() === "") problems.title = "اكتب عنواناً يبيّن ما هي الورقة.";
  if (form.issued_at > today) problems.issued_at = "تاريخ الإصدار لا يمكن أن يكون في المستقبل.";
  if (form.expires_at && form.issued_at && form.expires_at < form.issued_at) {
    problems.expires_at = "تاريخ الانتهاء لا يمكن أن يسبق تاريخ الإصدار.";
  }
  const file = needsFile ? fileProblem(form.file) : null;
  if (file) problems.file = file;
  return problems;
};

export const toJson = (form) => ({
  type: Number(form.type),
  ...Object.fromEntries(DETAILS.map((key) => [key, form[key].trim() || null])),
  ...(form.replaces_id === "" ? {} : { replaces_id: Number(form.replaces_id) }),
});

export const toFormData = (form) => {
  const body = new FormData();
  Object.entries(toJson(form)).forEach(([key, value]) => value !== null && body.append(key, value));
  body.append("file", form.file);
  return body;
};

export const reasonProblem = (reason) => {
  const length = reason.trim().length;
  if (length === 0) return "السبب مطلوب.";
  return length < REASON_MIN ? "اكتب السبب بوضوح." : null;
};
