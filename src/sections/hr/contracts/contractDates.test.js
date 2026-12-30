import test from "node:test";
import assert from "node:assert/strict";
import { addMonths, daysBetween, daysLeftText, lengthText } from "./contractDates.js";

test("a month later, where the month is shorter", () => {
  assert.equal(addMonths("2027-02-11", 3), "2027-05-11");
  assert.equal(addMonths("2026-11-30", 3), "2027-02-28");
  assert.equal(addMonths("2027-01-01", 12), "2028-01-01");
});

test("the length, written either way HR writes a period", () => {
  assert.equal(lengthText("2027-02-11", "2027-05-11"), "3 أشهر");
  assert.equal(lengthText("2027-01-01", "2027-12-31"), "12 شهراً");
  assert.equal(lengthText("2027-02-11", "2027-05-16"), "3 أشهر و5 أيام");
  assert.equal(lengthText("2027-01-01", "2027-01-01"), "يوم واحد");
});

test("how long is left", () => {
  const said = [0, 1, 2, 3, 21, -1, -2, -30, null].map(daysLeftText);
  assert.deepEqual(said, ["ينتهي اليوم", "غداً", "بعد يومين", "بعد 3 أيام", "بعد 21 يوماً", "انتهى أمس", "انتهى منذ يومين", "انتهى منذ 30 يوماً", "بلا تاريخ نهاية"]);
});

test("days between are calendar days, whatever the clocks do", () => {
  assert.equal(daysBetween("2027-01-01", "2028-01-01"), 365);
  assert.equal(daysBetween("2027-03-01", "2027-02-28"), -1);
  assert.equal(daysLeftText(100), "بعد 100 يوم");
  assert.equal(daysLeftText(103), "بعد 103 أيام");
});
