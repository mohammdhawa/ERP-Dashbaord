import test from "node:test";
import assert from "node:assert/strict";
import { holidayDays, holidaySpanLabel, toHolidayBody } from "./holidaysView.js";

test("a holiday's days are counted inclusively", () => {
  assert.equal(holidayDays("2027-03-30", "2027-04-02"), 4);
  assert.equal(holidayDays("2027-04-01", "2027-04-01"), 1);
  assert.equal(holidayDays("2027-02-27", "2027-03-02"), 4);
  assert.equal(holidayDays("2026-12-31", "2027-01-01"), 2);
});

test("one day shows its date; a span shows from and to", () => {
  assert.equal(holidaySpanLabel({ starts_on: "2027-04-01", ends_on: "2027-04-01" }), "2027-04-01");
  assert.equal(
    holidaySpanLabel({ starts_on: "2027-03-30", ends_on: "2027-04-02" }),
    "من 2027-03-30 إلى 2027-04-02",
  );
});

test("the body trims the name and keeps the dates", () => {
  assert.deepEqual(toHolidayBody({ name: "  عيد الفطر ", starts_on: "2027-03-30", ends_on: "2027-04-02" }), {
    name: "عيد الفطر",
    starts_on: "2027-03-30",
    ends_on: "2027-04-02",
  });
});
