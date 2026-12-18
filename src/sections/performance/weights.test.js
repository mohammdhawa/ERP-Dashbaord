import test from "node:test";
import assert from "node:assert/strict";
import { weightTotal, weightsPayload, weightsReady } from "./weights.js";

const seeded = { 1: 15, 2: 10, 3: 30, 4: 15, 5: 10, 6: 5, 7: 5, 8: 10 };

test("the seeded weights total 100 and are ready", () => {
  assert.equal(weightTotal(seeded), 100);
  assert.equal(weightsReady(seeded), true);
});

test("a blank weight counts as 0 and is not ready", () => {
  const blank = { ...seeded, 3: "" };
  assert.equal(weightTotal(blank), 70);
  assert.equal(weightsReady({ ...seeded, 3: "", 4: 45 }), false);
});

test("whole numbers 0 to 100 only", () => {
  assert.equal(weightsReady({ ...seeded, 3: 30.5, 4: 14.5 }), false);
  assert.equal(weightsReady({ ...seeded, 3: -5, 4: 50 }), false);
  assert.equal(weightsReady({ ...seeded, 3: 0, 4: 45 }), true);
});

test("the payload is all eight, as numbers", () => {
  const typed = Object.fromEntries(Object.entries(seeded).map(([k, v]) => [k, String(v)]));
  assert.deepEqual(weightsPayload(typed), { 1: 15, 2: 10, 3: 30, 4: 15, 5: 10, 6: 5, 7: 5, 8: 10 });
  assert.deepEqual(Object.keys(weightsPayload({})), ["1", "2", "3", "4", "5", "6", "7", "8"]);
});
