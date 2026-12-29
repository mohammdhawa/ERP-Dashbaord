import test from "node:test";
import assert from "node:assert/strict";
import {
  CRITERIA,
  CYCLE_STATUS,
  EVALUATION_STATUS_LABELS,
  QUARTERS,
  WARNING_CRITERIA,
  criterionCode,
  quarterLabel,
} from "./performanceEnums.js";

test("the eight criteria by number, with their two-digit codes", () => {
  assert.equal(Object.keys(CRITERIA).length, 8);
  assert.equal(CRITERIA[3], "المهام والإنتاج");
  assert.equal(CRITERIA[6], "تقييم الموارد البشرية");
  assert.equal(criterionCode(3), "03");
  assert.equal(criterionCode("8"), "08");
});

test("a quarter is named as the server names it", () => {
  assert.equal(quarterLabel(2027, 1), "الربع الأول 2027");
  assert.equal(quarterLabel(2026, 4), "الربع الرابع 2026");
  assert.deepEqual(QUARTERS.map((q) => q.value), [1, 2, 3, 4]);
});

test("statuses and the warning type's criteria", () => {
  assert.deepEqual(CYCLE_STATUS, { OPEN: 1, ENTRY: 2, COMPLETE: 3 });
  assert.equal(EVALUATION_STATUS_LABELS[6], "لم يصدر تقييم");
  assert.deepEqual(WARNING_CRITERIA.map((c) => c.label), ["الدوام", "السلوك", "السلامة"]);
});
