import test from "node:test";
import assert from "node:assert/strict";
import {
  apiPath,
  commentProblems,
  eventText,
  extensionProblems,
  fileProblems,
  fileSize,
  reasonProblem,
  refusalPlan,
  refusalText,
  reviewHint,
  submissionProblems,
  taskPatch,
  toCommentForm,
  toEditForm,
  toSubmissionForm,
} from "./taskActs.js";

const file = (name, size = 100) => new File([new Uint8Array(size)], name);
const keys = (form) => [...form.keys()];

test("a submission sends its files by index, and no empty note", () => {
  const form = toSubmissionForm({ note: "  ", files: [file("a.pdf"), file("b.png")] });
  assert.deepEqual(keys(form), ["attachments[0]", "attachments[1]"]);
  assert.equal(toSubmissionForm({ note: " أنجزت ", files: [] }).get("note"), "أنجزت");
});

test("a comment sends its text and files", () => {
  const form = toCommentForm({ body: " تم ", files: [file("a.pdf")] });
  assert.equal(form.get("body"), "تم");
  assert.deepEqual(keys(form), ["body", "attachments[0]"]);
  assert.equal(commentProblems({ body: "  ", files: [] }).body, "اكتب التعليق.");
  assert.equal(commentProblems({ body: "a".repeat(5001), files: [] }).body, "التعليق لا يزيد على 5000 حرف.");
  assert.deepEqual(commentProblems({ body: "تم", files: [] }), {});
});

test("files: ten at most, of the kinds and size the server takes", () => {
  assert.equal(fileProblems([file("a.PDF"), file("b.xlsx")]), null);
  assert.equal(fileProblems(Array.from({ length: 11 }, () => file("a.pdf"))), "لا تزيد المرفقات على 10.");
  const bad = "المرفق يجب أن يكون ملفاً أو صورة شائعة لا يتجاوز 20 ميغابايت.";
  assert.equal(fileProblems([file("a.exe")]), bad);
  assert.equal(fileProblems([{ name: "a.pdf", size: 20 * 1024 * 1024 + 1 }]), bad);
});

test("a task that needs a file is not submitted without one", () => {
  assert.equal(
    submissionProblems({ note: "", files: [], requiresAttachment: true }).attachments,
    "هذه المهمة تتطلب إرفاق ملف عند الرفع."
  );
  assert.deepEqual(submissionProblems({ note: "", files: [], requiresAttachment: false }), {});
  assert.equal(submissionProblems({ note: "a".repeat(5001), files: [] }).note, "الملاحظة لا تزيد على 5000 حرف.");
});

test("a reason is required, up to 1000", () => {
  assert.equal(reasonProblem("  "), "اكتب السبب.");
  assert.equal(reasonProblem("a".repeat(1001)), "السبب لا يزيد على 1000 حرف.");
  assert.equal(reasonProblem("تأخر المورد"), null);
});

test("an extension asks for a later date than the stored due date", () => {
  const ask = (date) => extensionProblems({ date, reason: "ضغط عمل", dueDate: "2027-03-18" });
  assert.equal(ask("").requested_due_date, "حدد الموعد المطلوب.");
  assert.equal(ask("2027-03-18").requested_due_date, "الموعد المطلوب يجب أن يكون بعد الموعد الحالي.");
  assert.deepEqual(ask("2027-03-19"), {});
  assert.equal(extensionProblems({ date: "2027-03-19", reason: "", dueDate: "2027-03-18" }).reason, "اكتب السبب.");
});

const task = {
  title: "تقرير",
  description: "وصف",
  priority: { value: 2, label: "عادية" },
  requires_attachment: true,
};

test("an edit sends only what changed", () => {
  assert.deepEqual(taskPatch(task, toEditForm(task)), {});
  assert.deepEqual(taskPatch(task, { ...toEditForm(task), title: " تقرير الربع " }), { title: "تقرير الربع" });
  assert.deepEqual(taskPatch(task, { ...toEditForm(task), priority: "4" }), { priority: 4 });
  assert.deepEqual(taskPatch(task, { ...toEditForm(task), requiresAttachment: false }), { requires_attachment: false });
  assert.deepEqual(taskPatch(task, { ...toEditForm(task), description: " " }), { description: null });
  assert.deepEqual(taskPatch({ ...task, description: null }, toEditForm({ ...task, description: null })), {});
});

test("the reviewer of a submitted task with a pending extension is told what comes first", () => {
  const waiting = { status: { value: 3 }, has_pending_extension: true, abilities: { can_decide_extension: true, can_review: false } };
  assert.equal(reviewHint(waiting), "قرّر طلب التمديد المعلّق أولاً.");
  assert.equal(reviewHint({ ...waiting, abilities: { can_decide_extension: false } }), null);
  assert.equal(reviewHint({ ...waiting, status: { value: 2 } }), null);
  assert.equal(reviewHint({ ...waiting, has_pending_extension: false, abilities: { can_review: true } }), null);
});

test("what a refused act does to the open form and the page", () => {
  assert.deepEqual(refusalPlan({ status: 422 }), { keepOpen: true, reread: true });
  assert.deepEqual(refusalPlan({ status: 403 }), { keepOpen: false, reread: true });
  assert.deepEqual(refusalPlan({ status: 404 }), { keepOpen: false, reread: true });
  assert.deepEqual(refusalPlan({ status: 0 }), { keepOpen: true, reread: false });
  assert.deepEqual(refusalPlan({ status: 500 }), { keepOpen: true, reread: false });
});

test("a refusal names the field's reason, not that validation failed", () => {
  const general = "فشل التحقق من البيانات المُدخلة.";
  assert.equal(
    refusalText({ status: 422, message: general, errors: { "attachments.0": ["المرفق يجب أن يكون ملفاً أو صورة شائعة."] } }),
    "المرفق يجب أن يكون ملفاً أو صورة شائعة."
  );
  assert.equal(refusalText({ status: 422, message: "لا يمكن بدء المهمة في حالتها الحالية.", errors: null }), "لا يمكن بدء المهمة في حالتها الحالية.");
  assert.equal(refusalText({ status: 422, message: general, errors: {} }), general);
});

test("the log says what was edited and why it was cancelled", () => {
  assert.deepEqual(eventText({ label: "أُلغيت", type: "cancelled", data: { reason: "لم تعد لازمة" } }), {
    label: "أُلغيت",
    detail: "لم تعد لازمة",
  });
  assert.deepEqual(
    eventText({ label: "عُدّلت", type: "edited", data: { changes: { title: ["أ", "ب"], priority: [2, 4] } } }),
    { label: "عُدّلت", detail: "العنوان، الأولوية" }
  );
  assert.deepEqual(eventText({ label: "أُنشئت المهمة", type: "created", data: null }), { label: "أُنشئت المهمة", detail: null });
});

test("a file's address is asked for through the api client", () => {
  assert.equal(apiPath("/api/tasks/31/attachments/90"), "/tasks/31/attachments/90");
  assert.equal(apiPath("/tasks/31/attachments/90"), "/tasks/31/attachments/90");
  assert.equal(fileSize(500), "1 KB");
  assert.equal(fileSize(3 * 1024 * 1024), "3.0 MB");
});
