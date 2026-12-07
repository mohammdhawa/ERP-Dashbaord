// Creating a document between managers (backend API doc §20.6, §20.16).
// Pure, so `node --test` loads it.
import { CONFIRMED_BY_PASSWORD, MAX_UPLOAD_BYTES } from "../../data/documentEnums.js";
import { appendFormData, toFieldValues } from "./fieldValues.js";

const NUMBER_MAX = 999999999;

// `GET /documents/numbers/next` is a suggestion only (§20.16): the number is
// sent only when the creator typed one. Left alone, the register gives
// whatever is next at sending.
export const exportNumberToSend = ({ typed, touched }) => {
  const text = String(typed ?? "").trim();
  if (!touched || text === "") return undefined;
  return Number(text);
};

export const exportNumberProblem = (typed, firstRequired, touched) => {
  const text = String(typed ?? "").trim();
  if (firstRequired && (!touched || text === ""))
    return "هذا أول مستند صادر في الإدارة، يرجى إدخال رقم الصادر لتحديد نقطة البداية.";
  if (!touched || text === "") return null;
  const n = Number(text);
  if (!/^\d+$/.test(text) || n < 1 || n > NUMBER_MAX) return "رقم الصادر يجب أن يكون بين 1 و 999999999.";
  return null;
};

const DOCUMENT_TYPES = ["application/pdf", "image/jpeg", "image/png"];

// The document itself: a PDF or a photo, up to 20 MB.
export const fileProblem = (file) => {
  if (!file) return "الملف مطلوب.";
  if (!DOCUMENT_TYPES.includes(file.type) || file.size > MAX_UPLOAD_BYTES)
    return "يُرجى رفع الملف بصيغة PDF أو صورة لا يتجاوز حجمه 20 ميغابايت.";
  return null;
};

const ATTACHMENT_EXTENSIONS = ["pdf", "jpg", "jpeg", "png", "doc", "docx", "xls", "xlsx"];
const extensionOf = (name) => String(name ?? "").split(".").pop().toLowerCase();

export const attachmentProblems = (files) => {
  if ((files ?? []).length > 10) return "لا تزيد المرفقات على 10.";
  const bad = (files ?? []).some((f) => !ATTACHMENT_EXTENSIONS.includes(extensionOf(f.name)) || f.size > MAX_UPLOAD_BYTES);
  return bad ? "المرفق يجب أن يكون PDF أو صورة أو ملف Word أو Excel لا يتجاوز 20 ميغابايت." : null;
};

// The approvers, in signing order (§20.6). Never mutates.
export const moveApprover = (list, index, delta) => {
  const to = index + delta;
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
};

export const removeApprover = (list, index) => list.filter((_, i) => i !== index);

export const addApprover = (list, person) => (list.some((p) => p.id === person.id) ? list : [...list, person]);

// The other approvers: one at least, unless the creator signs first
// (2026-12-03). المدير العام signing first still names one; the server says so.
export const approversProblem = (list, signFirst) =>
  (list ?? []).length === 0 && !signFirst ? "اختر معتمداً واحداً على الأقل." : null;

// The common fields of both document requests, without empty optionals.
export const baseFields = (form) => {
  const fields = { title: String(form.title ?? "").trim() };
  const description = String(form.description ?? "").trim();
  if (description) fields.description = description;
  return fields;
};

// POST /documents: multipart for an upload or whenever files go; JSON for a
// template without attachments. `template` is the template read in full.
// With `form.signFirst`, the creator signs first while sending (§20.6,
// 2026-12-03), confirmed by `confirmation.password`.
export const toCreateDocumentRequest = (form, template = null, confirmation = null) => {
  const fields = baseFields(form);
  const importNumber = String(form.importNumber ?? "").trim();
  if (importNumber) fields.import_number = importNumber;

  const approvers = (form.approvers ?? []).map((p) => p.id);
  const attachments = form.attachments ?? [];

  if (form.mode === "template" && template) {
    fields.template_id = template.id;
    const values = toFieldValues(template.fields, form.values);
    if (Object.keys(values).length > 0) fields.field_values = values;
    const exportNumber = exportNumberToSend(form.exportNumber ?? {});
    if (exportNumber !== undefined) fields.export_number = exportNumber;
  }

  const signing = form.signFirst
    ? { sign_first: true, confirmed_by: CONFIRMED_BY_PASSWORD, password: confirmation?.password ?? "" }
    : {};

  if (form.mode === "template" && attachments.length === 0) {
    return { body: { ...fields, approvers, ...signing }, multipart: false };
  }

  const body = new FormData();
  Object.entries(fields).forEach(([key, value]) => appendFormData(body, key, value));
  if (form.mode !== "template") body.append("file", form.file);
  approvers.forEach((id, i) => body.append(`approvers[${i}]`, String(id)));
  attachments.forEach((file, i) => body.append(`attachments[${i}]`, file));
  if (form.signFirst) {
    body.append("sign_first", "1");
    body.append("confirmed_by", String(signing.confirmed_by));
    body.append("password", signing.password);
  }
  return { body, multipart: true };
};

// A 422's `errors` bag (Laravel's dotted keys) split for the form: the
// template's values under `fields` by key, everything else under `form` by
// its first segment (`approvers.1` → `approvers`). First message wins.
export const splitServerErrors = (errors) => {
  const form = {};
  const fields = {};
  for (const [key, messages] of Object.entries(errors ?? {})) {
    const message = Array.isArray(messages) ? messages[0] : messages;
    const [head, second] = key.split(".");
    if (head === "field_values" && second) fields[second] ??= message;
    else form[head] ??= message;
  }
  return { form, fields };
};
