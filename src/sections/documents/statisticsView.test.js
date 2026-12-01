import test from "node:test";
import assert from "node:assert/strict";
import { barWidths, monthLabel } from "./statisticsView.js";

test("a month reads month/year", () => {
  assert.equal(monthLabel("2026-11"), "11/2026");
  assert.equal(monthLabel("2026-01"), "1/2026");
});

test("each bar is a share of the busiest month", () => {
  assert.deepEqual(barWidths([{ created: 5 }, { created: 10 }]), [50, 100]);
});

test("months with nothing are zero, never NaN", () => {
  assert.deepEqual(barWidths([{ created: 0 }, { created: 0 }]), [0, 0]);
  assert.deepEqual(barWidths([]), []);
});
