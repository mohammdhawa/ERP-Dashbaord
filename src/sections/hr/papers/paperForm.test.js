import test from "node:test";
import assert from "node:assert/strict";
import { emptyForm, formFrom, formProblems, toFormData, toJson, withType } from "./paperForm.js";

const TYPES = [
  { value: 6, label: "السيرة الذاتية", needs_title: false, one_copy: true },
  { value: 8, label: "أخرى", needs_title: true, one_copy: false },
];
const today = "2026-12-29";

test("a title that is only the type's name is shown as empty and sent as none", () => {
  const form = formFrom({ type: TYPES[0], title: "السيرة الذاتية", issuer: null, issued_at: null, expires_at: "2027-01-01" }, TYPES);
  assert.equal(form.title, "");
  assert.equal(toJson(form).title, null);
  assert.equal(formProblems(withType(form, 8, TYPES), TYPES, { today }).title, "اكتب عنواناً يبيّن ما هي الورقة.");
});

test("a title of its own stays when the type is corrected", () => {
  const form = formFrom({ type: TYPES[0], title: "سيرة 2026", issuer: "—", issued_at: "2026-01-01", expires_at: null }, TYPES);
  assert.deepEqual(toJson(withType(form, 8, TYPES)), { type: 8, title: "سيرة 2026", issuer: "—", issued_at: "2026-01-01", expires_at: null });
});

test("a type that asks for a title keeps one spelled as its name, until the type changes", () => {
  const form = formFrom({ type: TYPES[1], title: "أخرى", issuer: null, issued_at: null, expires_at: null }, TYPES);
  assert.equal(form.title, "أخرى");
  assert.deepEqual(formProblems(form, TYPES, { today }), {});
  assert.equal(withType(form, 6, TYPES).title, "");
});

test("dates: not issued tomorrow, not ending before it was issued, an old end is fine", () => {
  const at = (dates) => formProblems({ ...emptyForm(6), ...dates }, TYPES, { today });
  assert.equal(at({ issued_at: "2026-12-30" }).issued_at, "تاريخ الإصدار لا يمكن أن يكون في المستقبل.");
  assert.equal(at({ issued_at: "2026-01-02", expires_at: "2026-01-01" }).expires_at, "تاريخ الانتهاء لا يمكن أن يسبق تاريخ الإصدار.");
  assert.deepEqual(at({ issued_at: today }), {});
  assert.deepEqual(at({ issued_at: "2020-01-01", expires_at: "2021-01-01" }), {});
});

test("the type is asked for", () => {
  assert.equal(formProblems(emptyForm(), TYPES, { today }).type, "نوع الورقة مطلوب.");
});

test("the file: asked for, its kind, its size", () => {
  const at = (file) => formProblems({ ...emptyForm(6), file }, TYPES, { needsFile: true, today }).file;
  assert.equal(at(null), "الملف مطلوب.");
  assert.equal(at({ name: "x.docx", size: 10 }), "الملف يجب أن يكون PDF أو صورة (JPG أو PNG).");
  assert.equal(at({ name: "x.PDF", size: 10 * 1024 * 1024 + 1 }), "حجم الملف يجب ألا يتجاوز 10 ميغابايت.");
  assert.equal(at({ name: "x.JPG", size: 10 }), undefined);
});

test("another type cannot renew the paper chosen for the first", () => {
  assert.equal(withType({ ...emptyForm(8), replaces_id: "7" }, 6, TYPES).replaces_id, "");
  assert.equal("replaces_id" in toJson(emptyForm(8)), false);
  assert.equal(toJson({ ...emptyForm(8), replaces_id: "7" }).replaces_id, 7);
});

test("a sent file carries only what was filled in", () => {
  const body = toFormData({ ...emptyForm(8), title: " رخصة ", file: new Blob(["x"]) });
  assert.deepEqual([...body.keys()], ["type", "title", "file"]);
  assert.equal(body.get("title"), "رخصة");
});

const CONTRACT = { value: 7, label: "عقد العمل", needs_title: false, one_copy: false, has_expiry: false, hr_adds: true, needs: null };

test("عقد العمل carries no last day, stored or typed", () => {
  const types = [...TYPES, CONTRACT];
  const stored = formFrom({ type: CONTRACT, title: "عقد العمل", issuer: null, issued_at: "2026-01-01", expires_at: "2026-12-31" }, types);
  assert.deepEqual([stored.issued_at, stored.expires_at, toJson(stored).expires_at], ["2026-01-01", "", null]);
  assert.equal(withType({ ...emptyForm(6), expires_at: "2027-01-01" }, 7, types).expires_at, "");
  assert.equal(withType({ ...emptyForm(6), expires_at: "2027-01-01" }, 8, types).expires_at, "2027-01-01");
});
