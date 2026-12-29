import test from "node:test";
import assert from "node:assert/strict";
import { approvalQuestion, bandRows, canApprove, readyText } from "./batchView.js";

const holding = (issued, not) => ({
  evaluations: [
    ...Array.from({ length: issued }, () => ({ will_be_issued: true })),
    ...Array.from({ length: not }, () => ({ will_be_issued: false })),
  ],
});

test("the question counts what the batch holds now", () => {
  assert.equal(approvalQuestion(holding(12, 0)), "يُنشر 12 تقييماً.");
  assert.equal(approvalQuestion(holding(10, 2)), "يُنشر 10 تقييماً. ويُغلق 2 بلا إصدار نتيجة.");
  assert.equal(approvalQuestion(holding(0, 1)), "يُغلق 1 بلا إصدار نتيجة.");
});

test("a batch says what is left", () => {
  assert.equal(readyText({ ready: true, waiting: 3, pending: 0 }), "جاهزة");
  assert.equal(readyText({ ready: false, waiting: 3, pending: 2 }), "بقي 2");
  assert.equal(readyText({ ready: false, waiting: 0, pending: 0 }), "لا شيء بانتظار الاعتماد");
});

test("only a ready batch is approved", () => {
  assert.equal(canApprove({ ready: true }), true);
  assert.equal(canApprove({ ready: false }), false);
  assert.equal(canApprove(null), false);
});

test("bands stand beside last quarter's", () => {
  const rows = bandRows({ bands: { 1: 2, 5: 1 }, previous_bands: { 2: 7 } });
  assert.deepEqual(rows[0], { band: 1, label: "ممتاز", now: 2, before: 0 });
  assert.deepEqual(rows[1], { band: 2, label: "جيد جداً", now: 0, before: 7 });
  assert.equal(rows.length, 5);
});
