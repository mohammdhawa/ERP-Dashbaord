// What the task page's acts send and refuse (backend API doc §22.5–§22.8).
// The words are the server's own, so a problem reads the same wherever it is
// caught. Pure.
import { MAX_UPLOAD_BYTES } from "../../data/documentEnums.js";
import { MAX_TASK_FILES, TASK_FILE_EXTENSIONS } from "../../data/taskEnums.js";
import { rereadAfter } from "../documents/documentView.js";

const clean = (text) => String(text ?? "").trim();
const extensionOf = (name) => String(name ?? "").split(".").pop().toLowerCase();

export const appendFiles = (form, files) => {
  (files ?? []).forEach((file, i) => form.append(`attachments[${i}]`, file));
  return form;
};

// Ten files at most, each a common file or image up to 20 MB (§22.3).
export const fileProblems = (files) => {
  const list = files ?? [];
  if (list.length > MAX_TASK_FILES) return "لا تزيد المرفقات على 10.";
  return list.some((f) => !TASK_FILE_EXTENSIONS.includes(extensionOf(f.name)) || f.size > MAX_UPLOAD_BYTES)
    ? "المرفق يجب أن يكون ملفاً أو صورة شائعة لا يتجاوز 20 ميغابايت."
    : null;
};

export const submissionProblems = ({ note, files, requiresAttachment }) => {
  const problems = {};
  if (clean(note).length > 5000) problems.note = "الملاحظة لا تزيد على 5000 حرف.";
  const wrong = fileProblems(files);
  if (wrong) problems.attachments = wrong;
  else if (requiresAttachment && (files ?? []).length === 0)
    problems.attachments = "هذه المهمة تتطلب إرفاق ملف عند الرفع.";
  return problems;
};

export const toSubmissionForm = ({ note, files }) => {
  const form = new FormData();
  if (clean(note)) form.append("note", clean(note));
  return appendFiles(form, files);
};

export const commentProblems = ({ body, files }) => {
  const problems = {};
  if (!clean(body)) problems.body = "اكتب التعليق.";
  else if (clean(body).length > 5000) problems.body = "التعليق لا يزيد على 5000 حرف.";
  const wrong = fileProblems(files);
  if (wrong) problems.attachments = wrong;
  return problems;
};

export const toCommentForm = ({ body, files }) => {
  const form = new FormData();
  form.append("body", clean(body));
  return appendFiles(form, files);
};

export const reasonProblem = (text) => {
  if (!clean(text)) return "اكتب السبب.";
  return clean(text).length > 1000 ? "السبب لا يزيد على 1000 حرف." : null;
};

// Against the stored due date, not the effective one: that is the date the
// server compares with.
export const extensionProblems = ({ date, reason, dueDate }) => {
  const problems = {};
  if (!date) problems.requested_due_date = "حدد الموعد المطلوب.";
  else if (date <= dueDate) problems.requested_due_date = "الموعد المطلوب يجب أن يكون بعد الموعد الحالي.";
  const why = reasonProblem(reason);
  if (why) problems.reason = why;
  return problems;
};

export const toEditForm = (task) => ({
  title: task.title ?? "",
  description: task.description ?? "",
  priority: String(task.priority?.value ?? 2),
  requiresAttachment: task.requires_attachment === true,
});

// PATCH /tasks/{task}: only what changed (plan G7). A cleared description is
// null.
export const taskPatch = (task, form) => {
  const before = toEditForm(task);
  const patch = {};
  if (clean(form.title) !== clean(before.title)) patch.title = clean(form.title);
  if (clean(form.description) !== clean(before.description)) patch.description = clean(form.description) || null;
  if (String(form.priority) !== before.priority) patch.priority = Number(form.priority);
  if (form.requiresAttachment !== before.requiresAttachment) patch.requires_attachment = form.requiresAttachment;
  return patch;
};

// Accepting and returning are refused while an extension waits (§22.6, D3), so
// the reviewer sees neither button; say why. `can_decide_extension` is true for
// the reviewer alone.
export const reviewHint = (task) =>
  task?.status?.value === 3 && task.has_pending_extension && task.abilities?.can_decide_extension === true
    ? "قرّر طلب التمديد المعلّق أولاً."
    : null;

// A refused act: a 422 is the user's to correct, with the task re-read in case
// it moved on; a 403 or 404 means it is no longer as shown; a network failure
// or a 500 says nothing about it and may be tried again.
export const refusalPlan = (parsed) => {
  const reread = rereadAfter(parsed?.status);
  return { keepOpen: !reread || parsed?.status === 422, reread };
};

// What a refusal says in one line: a field's own reason where there is one,
// since `message` is then only that validation failed.
export const refusalText = (parsed) => {
  const first = Object.values(parsed?.errors ?? {})[0];
  return (Array.isArray(first) ? first[0] : first) || parsed?.message;
};

const FIELD_NAMES = {
  title: "العنوان",
  description: "الوصف",
  priority: "الأولوية",
  requires_attachment: "اشتراط المرفق",
};

export const eventText = (event) => {
  let detail = null;
  if (event.type === "cancelled") detail = event.data?.reason ?? null;
  if (event.type === "edited")
    detail = Object.keys(event.data?.changes ?? {}).map((key) => FIELD_NAMES[key] ?? key).join("، ") || null;
  return { label: event.label, detail };
};

// `download_url` is a server path; `api` already carries `/api`.
export const apiPath = (url) => String(url ?? "").replace(/^\/api(?=\/)/, "");

export const fileSize = (bytes) =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
