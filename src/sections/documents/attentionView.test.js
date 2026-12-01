import test from "node:test";
import assert from "node:assert/strict";
import { ATTENTION_REASONS, attentionReasonLabel, pendingReassignSteps, toReassignSteps } from "./attentionView.js";

test("the two reasons read in Arabic; an unknown one shows as sent", () => {
  assert.equal(attentionReasonLabel("former_general_manager"), ATTENTION_REASONS.former_general_manager);
  assert.equal(attentionReasonLabel("approver_manages_no_unit"), "صاحب الخطوة الحالية لا يدير وحدة تنظيمية نشطة");
  assert.equal(attentionReasonLabel("x"), "x");
});

test("an attention row becomes the reassign modal's one step", () => {
  assert.deepEqual(
    toReassignSteps({
      attention: { step_id: 52, approver: { id: 4, full_name: "س" } },
      steps: [
        { id: 51, order: 1 },
        { id: 52, order: 3 },
      ],
    }),
    [{ id: 52, step_order: 3, resolver_label: null, approver: { id: 4, full_name: "س" } }]
  );
});

test("a document's reassignable steps are its pending ones", () => {
  const steps = pendingReassignSteps({
    steps: [
      { id: 1, order: 1, status: { value: 2 }, approver: { full_name: "أ" } },
      { id: 2, order: 2, status: { value: 1 }, approver: { full_name: "ب" } },
      { id: 3, order: 3, status: { value: 1 }, approver: null },
    ],
  });
  assert.deepEqual(steps.map((s) => s.id), [2, 3]);
  assert.equal(steps[0].step_order, 2);
  assert.equal(steps[0].resolver_label, null);
});
