import test from "node:test";
import assert from "node:assert/strict";
import { afterDecision, following } from "./reviewQueue.js";

const rows = [{ id: 1 }, { id: 2 }, { id: 3 }];

test("a paper decided elsewhere leaves the list and the next one opens", () => {
  assert.equal(afterDecision(rows, 2, [{ id: 1 }, { id: 3 }]), 3);
  assert.equal(afterDecision(rows, 3, [{ id: 1 }, { id: 2 }]), 1);
  assert.equal(afterDecision([{ id: 1 }], 1, []), null);
});

test("the next is one that still waits, not one another reviewer has decided since", () => {
  assert.equal(afterDecision(rows, 1, [{ id: 3 }]), 3);
  assert.equal(afterDecision(rows, 1, []), null);
  // Those come into the page since stand after the ones left behind.
  assert.equal(afterDecision(rows, 3, [{ id: 1 }, { id: 7 }]), 7);
  // A list read before the decision was stored may still hold it.
  assert.equal(afterDecision(rows, 3, [{ id: 3 }]), null);
});

test("leaving a paper for later goes on, and stops at the end", () => {
  assert.equal(following(rows, 1), 2);
  assert.equal(following(rows, 3), null);
});

test("an open paper gone from the list still leads to what waits", () => {
  assert.equal(following(rows, 9), 1);
  assert.equal(following([], 9), null);
});
