// Giving a task: what the form holds, refuses and sends (backend API doc
// §22.3). Problems are keyed by the server's field names, in its words, so its
// own refusals land in the same places. Pure.
import { appendFiles, fileProblems } from "./taskActs.js";

const clean = (text) => String(text ?? "").trim();

// What a task and a recurring one have in common.
export const emptyContent = () => ({
  title: "",
  description: "",
  priority: "2",
  assigneeId: "",
  requiresAttachment: false,
  collaborators: [],
  files: [],
});

export const emptyTaskForm = () => ({ ...emptyContent(), dueDate: "" });

export const contentProblems = (form) => {
  const problems = {};
  if (!clean(form.title)) problems.title = "عنوان المهمة مطلوب.";
  else if (clean(form.title).length > 200) problems.title = "عنوان المهمة لا يزيد على 200 حرف.";
  if (clean(form.description).length > 5000) problems.description = "الوصف لا يزيد على 5000 حرف.";
  if (form.assigneeId === "" || form.assigneeId == null) problems.assignee_id = "حدد المنفّذ.";
  const files = fileProblems(form.files);
  if (files) problems.attachments = files;
  return problems;
};

export const toContentForm = (form) => {
  const data = new FormData();
  data.append("title", clean(form.title));
  if (clean(form.description)) data.append("description", clean(form.description));
  data.append("priority", String(form.priority));
  data.append("assignee_id", String(form.assigneeId));
  data.append("requires_attachment", form.requiresAttachment ? "1" : "0");
  form.collaborators.forEach((person, i) => data.append(`collaborator_ids[${i}]`, String(person.id)));
  return appendFiles(data, form.files);
};

// A past date is not refused here: "today" is the company's day, which the
// server knows (plan G5).
export const taskProblems = (form) => {
  const problems = contentProblems(form);
  if (!form.dueDate) problems.due_date = "الموعد مطلوب.";
  return problems;
};

export const toTaskForm = (form) => {
  const data = toContentForm(form);
  data.append("due_date", form.dueDate);
  return data;
};

// The assignee is never a collaborator of their own task.
export const withAssignee = (form, id) => ({
  assigneeId: id,
  collaborators: id === "" ? form.collaborators : form.collaborators.filter((p) => p.id !== Number(id)),
});
