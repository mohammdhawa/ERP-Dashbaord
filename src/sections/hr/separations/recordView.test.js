import test from "node:test";
import assert from "node:assert/strict";
import { editForm, historyOf, unitLine, toCorrection } from "./recordView.js";

const reasons = [
  { value: 1, label: "استقالة", asks: null, needs_approval: true },
  { value: 4, label: "نقل إلى شركة شقيقة", asks: "company", needs_approval: false },
  { value: 7, label: "أخرى", asks: "explanation", needs_approval: true },
];

const closed = { reason: { value: 1 }, company: null, explanation: null, last_day: "2027-01-31", note: "ن" };

test("a correction sends what changed, and what a new reason asks", () => {
  const start = editForm(closed);
  assert.deepEqual(toCorrection(start, start, reasons), {});
  assert.deepEqual(toCorrection({ ...start, last_day: "2027-01-30" }, start, reasons), { last_day: "2027-01-30" });
  assert.deepEqual(toCorrection({ ...start, reason: "4", company: "أصل" }, start, reasons), { reason: 4, company: "أصل" });
  assert.deepEqual(toCorrection({ ...start, note: " " }, start, reasons), { note: null });
});

test("what has happened to it, in order", () => {
  const by = { id: 5, full_name: "سعاد" };
  const base = { recorded_at: "2026-12-31T10:00:00+03:00", recorded_by: by, decided_by: null, approved_at: null, refusal_note: null, cancelled_by: null, cancel_reason: null, closed_at: null, returned_on: null, state: { value: 1 } };
  assert.deepEqual(historyOf(base).map((e) => e.key), ["recorded"]);
  const refused = historyOf({ ...base, state: { value: 4 }, decided_by: by, refusal_note: "ليس الآن" });
  assert.deepEqual(refused.map((e) => [e.key, e.text]), [["recorded", null], ["refused", "ليس الآن"]]);
  const over = { ...base, state: { value: 3 }, approved_at: "2027-01-01T09:00:00+03:00", closed_at: "2027-02-01T00:10:00+03:00", returned_on: "2027-06-01" };
  assert.deepEqual(historyOf(over).map((e) => e.key), ["recorded", "approved", "closed", "returned"]);
});

test("someone who left before this was never approved", () => {
  // Completed: closed as it was recorded, with no approval.
  const completed = { state: { value: 3 }, recorded_at: "2026-12-31T10:00:00+03:00", recorded_by: null, approved_at: null, decided_by: null, closed_at: "2026-12-31T10:00:00+03:00", returned_on: null };
  assert.deepEqual(historyOf(completed).map((e) => e.key), ["recorded", "closed"]);
});

test("who takes the unit: chosen, then as it went", () => {
  const unit = { id: 3, name: "المشاريع", next_manager: { full_name: "سعاد" } };
  const went = { name: "المشاريع", manager_name: null, unavailable: true };
  const line = (state, more) => unitLine({ state: { value: state }, unit, handover: null, ...more });
  assert.equal(line(1), "«المشاريع»: يتسلّمها سعاد");
  assert.equal(line(2, { unit: { ...unit, next_manager: null } }), "«المشاريع»: تبقى شاغرة");
  assert.equal(line(3), "تسلّم «المشاريع»: سعاد");
  assert.equal(line(3, { handover: { unit: went } }), "«المشاريع» بلا مدير: تعذّر تسليمها إلى سعاد.");
  assert.equal(line(3, { handover: { unit: null } }), "تغيّر مدير «المشاريع» قبل انتهاء الخدمة.");
  // Refused or cancelled: nobody takes it.
  assert.equal(line(4), null);
  assert.equal(line(5), null);
  // A unit they came to manage after this was recorded.
  assert.equal(line(3, { unit: null, handover: { unit: went } }), "«المشاريع» بلا مدير.");
  assert.equal(line(2, { unit: null, handover: {} }), null);
  assert.equal(line(3, { unit: null }), null);
});
