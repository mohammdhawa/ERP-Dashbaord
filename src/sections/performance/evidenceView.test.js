import test from "node:test";
import assert from "node:assert/strict";
import { OUTCOME_LABELS, documentLine, evidenceRows, evidenceSummary, taskLine } from "./evidenceView.js";

test("03 says how many were on time, and how many wait for a review", () => {
  assert.equal(evidenceSummary({ criterion: 3, figures: { counted: 16, on_time: 14, pending_review: 2 } }), "14 من 16 في موعدها، 2 بانتظار المراجعة");
  assert.equal(evidenceSummary({ criterion: 3, figures: { counted: 16, on_time: 14, pending_review: 0 } }), "14 من 16 في موعدها");
  assert.equal(evidenceSummary({ criterion: 3, figures: null }), null);
  // No task counted: nothing to say beside it (the field already says «غير متاح»).
  assert.equal(evidenceSummary({ criterion: 3, figures: { counted: 0, on_time: 0, pending_review: 0 } }), null);
});

test("04 counts the tasks returned, 02 and 08 the warnings", () => {
  assert.equal(evidenceSummary({ criterion: 4, evidence: [{}, {}] }), "مهام أُعيدت: 2");
  assert.equal(evidenceSummary({ criterion: 4, evidence: [] }), null);
  assert.equal(evidenceSummary({ criterion: 2, evidence: [{}, {}] }), "إنذاران");
  assert.equal(evidenceSummary({ criterion: 8, evidence: [{}] }), "إنذار واحد");
  assert.equal(evidenceSummary({ criterion: 2, evidence: [{}, {}, {}] }), "3 إنذارات");
  assert.equal(evidenceSummary({ criterion: 2, evidence: [] }), null);
  assert.equal(evidenceSummary({ criterion: 5, evidence: [] }), null);
});

test("a task of the quarter in words", () => {
  assert.deepEqual(taskLine({ title: "أ", counted_due: "2027-02-01", outcome: "late", pending_review: false, returns: 1 }), {
    title: "أ",
    due: "2027-02-01",
    outcome: "متأخرة",
    note: "أُعيدت 1",
  });
  assert.equal(taskLine({ title: "ب", counted_due: "2027-02-02", outcome: "not_done", pending_review: true, returns: 0 }).note, "بانتظار المراجعة");
  assert.equal(OUTCOME_LABELS.upcoming, "لم يحن موعدها");
});

test("HR's manager's own part holds 01 and 06 too", () => {
  const figures = { absences: 1, late: 3, early: 0, missing_checkouts: 2, can_record: true, days: [{ date: "2027-01-04", kind: "absent", minutes: null }] };
  assert.equal(evidenceSummary({ criterion: 1, figures }), "غياب 1 · تأخر 3 · خروج مبكر 0 · بلا خروج 2");
  assert.equal(evidenceSummary({ criterion: 1, figures: { ...figures, can_record: false } }), null);
  assert.equal(evidenceRows({ criterion: 1, figures, evidence: [] }).length, 1);
  assert.equal(evidenceSummary({ criterion: 6, evidence: [{}, {}, {}] }), "مستندات: 3");
  assert.deepEqual(documentLine({ title: "تعهد", sent_at: "2027-02-03T09:00:00+03:00", status_label: "موقّع" }), { title: "تعهد", sent: "2027-02-03", status: "موقّع" });
});
