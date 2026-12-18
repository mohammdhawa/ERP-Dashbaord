import test from "node:test";
import assert from "node:assert/strict";
import { RULE_SCORES, rulesPayload, rulesToForm } from "./rulesForm.js";

const seeded = {
  absences: { 5: 0, 4: 1, 3: 2, 2: 4 },
  lateness: { 5: 2, 4: 5, 3: 9, 2: 15 },
  tasks: { 5: 95, 4: 85, 3: 70, 2: 50 },
  min_day_share: 60,
  min_weight_share: 60,
  entry_days: 10,
  review_days: 5,
  review_request_days: 7,
};

test("the rules go to the form and back whole", () => {
  assert.deepEqual(RULE_SCORES, [5, 4, 3, 2]);
  assert.deepEqual(rulesPayload(rulesToForm(seeded)), seeded);
});

test("the form holds text and the payload numbers", () => {
  const form = rulesToForm(seeded);
  assert.equal(form.absences[4], "1");
  form.entry_days = "7";
  form.lateness[3] = "8";
  const payload = rulesPayload(form);
  assert.equal(payload.entry_days, 7);
  assert.equal(payload.lateness[3], 8);
  assert.deepEqual(Object.keys(payload.tasks), ["2", "3", "4", "5"]);
});
