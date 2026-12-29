import test from "node:test";
import assert from "node:assert/strict";
import { TIMELINESS, dueText, personName } from "./taskView.js";

const row = (effective_due) => ({ due_date: "2027-03-18", effective_due });

// Isolated: inside Arabic text a bare date would be drawn day first.
const DAY = "\u20662027-03-20\u2069";

test("a date that did not move has no note", () => {
  assert.deepEqual(dueText(row({ date: "2027-03-18", moved: false, reason: null, holiday: null })), {
    date: "2027-03-18",
    note: null,
  });
  assert.deepEqual(dueText(null), { date: null, note: null });
});

test("a moved date says until when, and why", () => {
  const note = (reason, holiday = null) => dueText(row({ date: "2027-03-20", moved: true, reason, holiday })).note;
  assert.equal(note("holiday", "عيد الفطر"), `يُقبل حتى ${DAY} (عطلة رسمية: عيد الفطر)`);
  assert.equal(note("leave"), `يُقبل حتى ${DAY} (إجازة)`);
  assert.equal(note("day_off"), `يُقبل حتى ${DAY} (يوم راحة)`);
  assert.equal(note(null), `يُقبل حتى ${DAY}`);
});

test("every timeliness the server sends has its words", () => {
  assert.equal(TIMELINESS.on_time.label, "في موعدها");
  assert.equal(TIMELINESS.late.label, "متأخرة");
  assert.equal(TIMELINESS.overdue.label, "فات موعدها");
});

test("a person is named, or a dash", () => {
  assert.equal(personName({ full_name: "سليم" }), "سليم");
  assert.equal(personName(null), "—");
});
