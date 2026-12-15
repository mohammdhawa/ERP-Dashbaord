import test from "node:test";
import assert from "node:assert/strict";
import { emptyTaskForm, taskProblems, toTaskForm, withAssignee } from "./taskPayload.js";

const person = (id) => ({ id, full_name: `موظف ${id}` });
const filled = (patch = {}) => ({
  ...emptyTaskForm(),
  title: " تقرير الربع ",
  assigneeId: 12,
  dueDate: "2027-03-18",
  ...patch,
});

test("an empty form names each missing field in the server's words", () => {
  assert.deepEqual(taskProblems(emptyTaskForm()), {
    title: "عنوان المهمة مطلوب.",
    assignee_id: "حدد المنفّذ.",
    due_date: "الموعد مطلوب.",
  });
  assert.deepEqual(taskProblems(filled()), {});
});

test("too long a title, a description or a wrong file is refused", () => {
  assert.equal(taskProblems(filled({ title: "أ".repeat(201) })).title, "عنوان المهمة لا يزيد على 200 حرف.");
  assert.equal(taskProblems(filled({ description: "أ".repeat(5001) })).description, "الوصف لا يزيد على 5000 حرف.");
  assert.equal(
    taskProblems(filled({ files: [{ name: "a.exe", size: 10 }] })).attachments,
    "المرفق يجب أن يكون ملفاً أو صورة شائعة لا يتجاوز 20 ميغابايت."
  );
});

// "Today" is the company's day, which only the server knows (plan G5).
test("a past date is the server's to refuse", () => {
  assert.deepEqual(taskProblems(filled({ dueDate: "2001-01-01" })), {});
});

test("the request carries what was filled, and booleans as 1 or 0", () => {
  const form = toTaskForm(
    filled({ priority: "4", collaborators: [person(5), person(7)], files: [new File(["x"], "a.pdf")] })
  );
  assert.equal(form.get("title"), "تقرير الربع");
  assert.equal(form.get("priority"), "4");
  assert.equal(form.get("assignee_id"), "12");
  assert.equal(form.get("due_date"), "2027-03-18");
  assert.equal(form.get("requires_attachment"), "0");
  assert.equal(form.get("collaborator_ids[0]"), "5");
  assert.equal(form.get("collaborator_ids[1]"), "7");
  assert.equal(form.get("attachments[0]").name, "a.pdf");
  assert.equal(form.has("description"), false);
  assert.equal(toTaskForm(filled({ requiresAttachment: true })).get("requires_attachment"), "1");
});

test("choosing a collaborator as the assignee takes them off the collaborators", () => {
  const form = { ...filled(), collaborators: [person(5), person(7)] };
  assert.deepEqual(withAssignee(form, 7), { assigneeId: 7, collaborators: [person(5)] });
  assert.deepEqual(withAssignee(form, ""), { assigneeId: "", collaborators: [person(5), person(7)] });
});
