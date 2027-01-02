import test from "node:test";
import assert from "node:assert/strict";
import { handoverLines, lastDayText, openText, unitText, workedText } from "./separationText.js";

test("the last day, from today", () => {
  assert.deepEqual([0, 1, 2, 31, -1, -3].map(lastDayText), ["اليوم", "غداً", "بعد يومين", "بعد 31 يوماً", "أمس", "منذ 3 أيام"]);
  assert.equal(lastDayText(null), null);
});

test("what is still open, in words", () => {
  assert.equal(openText({ tasks: 4, approvals: 2, documents: 0, evaluations: 0, to_settle: 6 }), "4 مهام، موافقتان");
  assert.equal(openText({ tasks: 1, approvals: 0, documents: 11, evaluations: 1, to_settle: 13 }), "مهمة واحدة، 11 مستنداً، تقييم واحد");
  assert.equal(openText({ tasks: 0, approvals: 0, documents: 0, evaluations: 0, to_settle: 0 }), "لا شيء");
  assert.equal(openText(null), null);
});

const none = { tasks: { count: 0, titles: [] }, series: 0, approvals: 0, documents: 0, evaluations: 0, own_requests: { leaves: 0, swaps: 0 }, leave_after: [], leave_left: 0, to_settle: 0 };

test("the handover list leaves out what is not there", () => {
  assert.deepEqual(handoverLines(none), []);
  const lines = handoverLines({ ...none, tasks: { count: 60, titles: ["جرد"] }, own_requests: { leaves: 1, swaps: 0 }, leave_after: [{ from: "2027-02-03", to: "2027-02-05" }], leave_left: 9 });
  assert.deepEqual(lines.map((line) => line.key), ["tasks", "leaves", "leave_after", "leave_left"]);
  assert.deepEqual([lines[0].value, lines[0].titles], ["60 مهمة", ["جرد"]]);
  assert.deepEqual(lines[2].dates, [{ from: "2027-02-03", to: "2027-02-05" }]);
  assert.equal(lines[3].value, "9 أيام");
});

test("who has the unit since", () => {
  const unit = { id: 3, name: "المشاريع", manager_id: 9, manager_name: "سعاد", vacant: false, unavailable: false };
  const empty = { ...unit, manager_id: null, manager_name: null, vacant: true };
  assert.equal(unitText(unit, { full_name: "سعاد" }), "تسلّم «المشاريع»: سعاد");
  assert.equal(unitText(empty, null), "بقيت «المشاريع» شاغرة.");
  assert.equal(unitText({ ...empty, unavailable: true }, { full_name: "سعاد" }), "«المشاريع» بلا مدير: تعذّر تسليمها إلى سعاد.");
  assert.equal(unitText({ ...empty, unavailable: true }, null), "«المشاريع» بلا مدير.");
  assert.equal(unitText(null, null), null);
});

test("a period of work counts its last day, in years, months and days", () => {
  assert.equal(workedText("2024-01-15", "2026-12-30"), "سنتان و11 شهراً و16 يوماً");
  assert.equal(workedText("2024-01-15", "2026-01-14"), "سنتان");
  assert.equal(workedText("2025-01-01", "2025-03-31"), "3 أشهر");
  assert.equal(workedText("2025-01-15", "2025-02-14"), "شهر واحد");
  assert.equal(workedText("2025-01-01", "2025-01-01"), "يوم واحد");
});

test("administrative requests are in the handover list", () => {
  const lines = handoverLines({ ...none, own_requests: { leaves: 1, swaps: 0, requests: 2 } });
  assert.deepEqual(lines.map(({ key, value }) => [key, value]), [["leaves", "طلب واحد"], ["requests", "طلبان"]]);
  // A list written at closing, before there were any.
  assert.deepEqual(handoverLines({ ...none, own_requests: { leaves: 0, swaps: 0 } }), []);
});
