import test from "node:test";
import assert from "node:assert/strict";
import { announcementProblems, toAnnouncementForm } from "./announcementPayload.js";

const base = { title: " اجتماع ", body: "يعقد اجتماع.", audience: "1", unitId: "", files: [] };

test("a unit is sent only for a unit audience", () => {
  assert.equal(toAnnouncementForm({ ...base, unitId: "5" }).has("unit_id"), false);
  const unit = toAnnouncementForm({ ...base, audience: "3", unitId: "5" });
  assert.equal(unit.get("unit_id"), "5");
  assert.equal(unit.get("audience"), "3");
  assert.equal(unit.get("title"), "اجتماع");
});

test("the text goes as typed, markup included", () => {
  assert.equal(toAnnouncementForm({ ...base, body: "<b>x</b>\nسطر" }).get("body"), "<b>x</b>\nسطر");
});

test("the files go as attachments in order", () => {
  const files = [new Blob(["x"], { type: "application/pdf" }), new Blob(["y"], { type: "image/png" })];
  const form = toAnnouncementForm({ ...base, files });
  assert.equal(form.getAll("attachments[0]").length, 1);
  assert.equal(form.getAll("attachments[1]").length, 1);
});

test("the server's refusals, in its words", () => {
  assert.equal(announcementProblems({ ...base, audience: "3", unitId: "" }).unit_id, "حدد الوحدة المستهدفة.");
  assert.equal(announcementProblems({ ...base, body: "x".repeat(5001) }).body, "نص الإعلان لا يزيد على 5000 حرف.");
  assert.equal(announcementProblems({ ...base, body: " " }).body, "نص الإعلان مطلوب.");
  assert.equal(announcementProblems({ ...base, title: "" }).title, "عنوان الإعلان مطلوب.");
  assert.equal(announcementProblems({ ...base, title: "x".repeat(151) }).title, "عنوان الإعلان لا يزيد على 150 حرفاً.");
  assert.equal(announcementProblems({ ...base, audience: "" }).audience, "الفئة المستهدفة مطلوبة.");
  assert.equal(
    announcementProblems({ ...base, files: Array.from({ length: 11 }, () => ({ name: "a.pdf", size: 1 })) }).attachments,
    "لا تزيد المرفقات على 10."
  );
  assert.equal(
    announcementProblems({ ...base, files: [{ name: "a.exe", size: 1 }] }).attachments,
    "المرفق يجب أن يكون ملفاً أو صورة شائعة لا يتجاوز 20 ميغابايت."
  );
  assert.deepEqual(announcementProblems(base), {});
});
