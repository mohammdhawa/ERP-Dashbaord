import test from "node:test";
import assert from "node:assert/strict";
import {
  addApprover,
  attachmentProblems,
  exportNumberProblem,
  exportNumberToSend,
  fileProblem,
  moveApprover,
  removeApprover,
  splitServerErrors,
  approversProblem,
  toCreateDocumentRequest,
} from "./documentPayload.js";

test("the suggested صادر number is never sent unless the creator typed one", () => {
  assert.equal(exportNumberToSend({ suggested: 187, typed: "187", touched: false }), undefined);
  assert.equal(exportNumberToSend({ suggested: 187, typed: "190", touched: true }), 190);
  assert.equal(exportNumberToSend({ suggested: 187, typed: "187", touched: true }), 187);
  assert.equal(exportNumberToSend({ suggested: 187, typed: "  ", touched: true }), undefined);
});

test("a cold register needs the first number typed; the range is the server's", () => {
  assert.equal(
    exportNumberProblem("", true, false),
    "هذا أول مستند صادر في الإدارة، يرجى إدخال رقم الصادر لتحديد نقطة البداية."
  );
  assert.equal(exportNumberProblem("0", false, true), "رقم الصادر يجب أن يكون بين 1 و 999999999.");
  assert.equal(exportNumberProblem("1000000000", false, true), "رقم الصادر يجب أن يكون بين 1 و 999999999.");
  assert.equal(exportNumberProblem("186", true, true), null);
  assert.equal(exportNumberProblem("", false, false), null);
});

const a = { id: 1, full_name: "أ" };
const b = { id: 2, full_name: "ب" };
const c = { id: 3, full_name: "ج" };

test("the approver list keeps signing order and never mutates", () => {
  const list = [a, b, c];
  assert.deepEqual(moveApprover(list, 2, -1), [a, c, b]);
  assert.deepEqual(moveApprover(list, 0, -1), [a, b, c]);
  assert.deepEqual(list, [a, b, c]);
  assert.deepEqual(removeApprover(list, 1), [a, c]);
  assert.equal(addApprover([a], a).length, 1);
  assert.deepEqual(addApprover([a], b), [a, b]);
});

const pdf = { name: "letter.pdf", type: "application/pdf", size: 1000 };

test("an upload is multipart with the approvers in signing order", () => {
  const { body, multipart } = toCreateDocumentRequest({
    mode: "upload",
    title: " طلب ",
    description: "",
    importNumber: "15",
    file: pdf,
    approvers: [b, a],
    attachments: [],
  });
  assert.equal(multipart, true);
  assert.equal(body.get("title"), "طلب");
  assert.equal(body.get("import_number"), "15");
  assert.equal(body.get("approvers[0]"), "2");
  assert.equal(body.get("approvers[1]"), "1");
  assert.equal(body.has("description"), false);
  assert.equal(body.has("export_number"), false);
});

const template = { id: 4, fields: [{ key: "subject", type: "text" }] };

test("a template without attachments is JSON, with no صادر number left untouched", () => {
  const { body, multipart } = toCreateDocumentRequest(
    {
      mode: "template",
      title: "طلب صرف",
      values: { subject: "س" },
      exportNumber: { suggested: 187, typed: "187", touched: false },
      approvers: [a],
      attachments: [],
    },
    template
  );
  assert.equal(multipart, false);
  assert.deepEqual(body, { title: "طلب صرف", template_id: 4, field_values: { subject: "س" }, approvers: [1] });
});

test("a template with an attachment goes as multipart, the values bracketed", () => {
  const { body, multipart } = toCreateDocumentRequest(
    {
      mode: "template",
      title: "طلب صرف",
      values: { subject: "س" },
      exportNumber: { suggested: null, typed: "186", touched: true },
      approvers: [a],
      attachments: [pdf],
    },
    template
  );
  assert.equal(multipart, true);
  assert.equal(body.get("field_values[subject]"), "س");
  assert.equal(body.get("export_number"), "186");
  assert.equal(body.has("attachments[0]"), true);
});

test("the files are checked before sending", () => {
  assert.equal(
    fileProblem({ name: "a.doc", type: "application/msword", size: 10 }),
    "يُرجى رفع الملف بصيغة PDF أو صورة لا يتجاوز حجمه 20 ميغابايت."
  );
  assert.equal(fileProblem({ name: "a.png", type: "image/png", size: 21 * 1024 * 1024 }), "يُرجى رفع الملف بصيغة PDF أو صورة لا يتجاوز حجمه 20 ميغابايت.");
  assert.equal(fileProblem(pdf), null);
  assert.equal(attachmentProblems(Array.from({ length: 11 }, () => pdf)), "لا تزيد المرفقات على 10.");
  assert.equal(
    attachmentProblems([{ name: "a.exe", type: "application/octet-stream", size: 10 }]),
    "المرفق يجب أن يكون PDF أو صورة أو ملف Word أو Excel لا يتجاوز 20 ميغابايت."
  );
  assert.equal(attachmentProblems([{ name: "a.DOCX", type: "", size: 10 }]), null);
});

test("the server's 422 bag splits into the form's fields and the template's", () => {
  assert.deepEqual(
    splitServerErrors({
      title: ["عنوان المستند مطلوب."],
      "approvers.1": ["لا يمكن تكرار المعتمد نفسه."],
      "field_values.subject": ["حقل «الموضوع» مطلوب."],
      "attachments.0": ["المرفق يجب أن يكون PDF أو صورة أو ملف Word أو Excel لا يتجاوز 20 ميغابايت."],
    }),
    {
      form: {
        title: "عنوان المستند مطلوب.",
        approvers: "لا يمكن تكرار المعتمد نفسه.",
        attachments: "المرفق يجب أن يكون PDF أو صورة أو ملف Word أو Excel لا يتجاوز 20 ميغابايت.",
      },
      fields: { subject: "حقل «الموضوع» مطلوب." },
    }
  );
  assert.deepEqual(splitServerErrors(null), { form: {}, fields: {} });
});

// The creator signs first while sending (backend API doc §20.6, 2026-12-03).
test("signing first sends the switch and the password, with the others only", () => {
  const { body, multipart } = toCreateDocumentRequest(
    { mode: "upload", title: "طلب", file: pdf, approvers: [a], attachments: [], signFirst: true },
    null,
    { password: "secret" }
  );
  assert.equal(multipart, true);
  assert.equal(body.get("sign_first"), "1");
  assert.equal(body.get("confirmed_by"), "2");
  assert.equal(body.get("password"), "secret");
  assert.equal(body.get("approvers[0]"), "1");
  assert.equal(body.has("approvers[1]"), false);
});

test("signing first alone sends no approver", () => {
  const { body } = toCreateDocumentRequest(
    { mode: "upload", title: "طلب", file: pdf, approvers: [], attachments: [], signFirst: true },
    null,
    { password: "secret" }
  );
  assert.equal(body.has("approvers[0]"), false);
  assert.equal(body.get("sign_first"), "1");
});

test("a template signed first goes as JSON with the confirmation", () => {
  const { body, multipart } = toCreateDocumentRequest(
    { mode: "template", title: "طلب صرف", values: { subject: "س" }, approvers: [], attachments: [], signFirst: true },
    template,
    { password: "secret" }
  );
  assert.equal(multipart, false);
  assert.deepEqual(body, {
    title: "طلب صرف",
    template_id: 4,
    field_values: { subject: "س" },
    approvers: [],
    sign_first: true,
    confirmed_by: 2,
    password: "secret",
  });
});

test("without signing first nothing of it is sent", () => {
  const { body } = toCreateDocumentRequest({ mode: "upload", title: "طلب", file: pdf, approvers: [a], attachments: [] });
  assert.equal(body.has("sign_first"), false);
  assert.equal(body.has("confirmed_by"), false);
  assert.equal(body.has("password"), false);
});

test("no approver is allowed only when signing first", () => {
  assert.equal(approversProblem([], false), "اختر معتمداً واحداً على الأقل.");
  assert.equal(approversProblem([], true), null);
  assert.equal(approversProblem([a], false), null);
});
