// Sending an announcement (backend API doc §21.1). The text is plain text,
// sent as typed: the recipients' screens show it as text, never as HTML. Pure.
import { MAX_UPLOAD_BYTES } from "../../data/documentEnums.js";

const EXTENSIONS = ["pdf", "jpg", "jpeg", "png", "webp", "gif", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt"];
const extensionOf = (name) => String(name ?? "").split(".").pop().toLowerCase();

export const toAnnouncementForm = ({ title, body, audience, unitId, files }) => {
  const form = new FormData();
  form.append("title", String(title ?? "").trim());
  form.append("body", String(body ?? "").trim());
  form.append("audience", String(Number(audience)));
  if (Number(audience) === 3) form.append("unit_id", String(unitId));
  (files ?? []).forEach((file, i) => form.append(`attachments[${i}]`, file));
  return form;
};

export const announcementProblems = ({ title, body, audience, unitId, files }) => {
  const problems = {};
  const t = String(title ?? "").trim();
  const b = String(body ?? "").trim();
  if (!t) problems.title = "عنوان الإعلان مطلوب.";
  else if (t.length > 150) problems.title = "عنوان الإعلان لا يزيد على 150 حرفاً.";
  if (!b) problems.body = "نص الإعلان مطلوب.";
  else if (b.length > 5000) problems.body = "نص الإعلان لا يزيد على 5000 حرف.";
  if (!["1", "2", "3"].includes(String(audience ?? ""))) problems.audience = "الفئة المستهدفة مطلوبة.";
  else if (String(audience) === "3" && !unitId) problems.unit_id = "حدد الوحدة المستهدفة.";
  const list = files ?? [];
  if (list.length > 10) problems.attachments = "لا تزيد المرفقات على 10.";
  else if (list.some((f) => !EXTENSIONS.includes(extensionOf(f.name)) || f.size > MAX_UPLOAD_BYTES))
    problems.attachments = "المرفق يجب أن يكون ملفاً أو صورة شائعة لا يتجاوز 20 ميغابايت.";
  return problems;
};
