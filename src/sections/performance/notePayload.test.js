import test from "node:test";
import assert from "node:assert/strict";
import { noteProblems, noteSpan, toNoteForm } from "./notePayload.js";

const today = "2027-03-10";

test("a note needs a date and text", () => {
  const problems = noteProblems({ body: " ", noted_on: "", files: [] }, today);
  assert.equal(problems.body, "نص الملاحظة مطلوب.");
  assert.equal(problems.noted_on, "التاريخ مطلوب.");
  assert.equal(noteProblems({ body: "أنجز التقرير", noted_on: "2027-03-11", files: [] }, today).noted_on, "لا تُكتب ملاحظة بتاريخ لم يأتِ.");
  assert.equal(noteProblems({ body: "أ".repeat(2001), noted_on: today, files: [] }, today).body, "لا يزيد النص على 2000 حرف.");
  assert.deepEqual(noteProblems({ body: "أنجز التقرير", noted_on: today, files: [] }, today), {});
});

test("the form carries the person, the text trimmed, the date and the files", () => {
  const file = new File(["x"], "محضر.pdf", { type: "application/pdf" });
  const form = toNoteForm({ employee_id: 14, body: "  أنجز التقرير  ", noted_on: today, files: [file] });
  assert.equal(form.get("employee_id"), "14");
  assert.equal(form.get("body"), "أنجز التقرير");
  assert.equal(form.get("noted_on"), today);
  assert.equal(form.get("attachments[0]").name, "محضر.pdf");
});

test("a note from the entry page belongs to the quarter evaluated", () => {
  // Entry starts after the quarter ends, so today is already in the next one.
  const span = noteSpan({ employed_from: "2027-01-01", employed_to: "2027-03-31", cycle: { label: "الربع الأول 2027" } });
  assert.deepEqual(span, { from: "2027-01-01", to: "2027-03-31", label: "الربع الأول 2027" });
  const on = (noted_on) => noteProblems({ body: "أنجز التقرير", noted_on, files: [] }, "2027-04-05", span).noted_on;
  assert.equal(on("2027-03-31"), undefined);
  assert.equal(on("2027-04-05"), "التاريخ خارج الفترة المُقيَّمة (2027-01-01 إلى 2027-03-31).");
  assert.equal(on("2026-12-31"), "التاريخ خارج الفترة المُقيَّمة (2027-01-01 إلى 2027-03-31).");
});
