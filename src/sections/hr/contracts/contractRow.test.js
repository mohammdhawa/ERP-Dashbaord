import test from "node:test";
import assert from "node:assert/strict";
import { nextPages, opinionOf } from "./contractRow.js";

const row = (patch) => ({ state: { value: "ending" }, days_left: 21, manager: { id: 1 }, contract: { opinion: null }, ...patch });

test("the manager's opinion, or why there is none", () => {
  const opinion = { advice: { value: 1, label: "أنصح بالتجديد" } };
  assert.deepEqual(opinionOf(row({ contract: { opinion } })), { opinion });
  assert.deepEqual(opinionOf(row({ contract: { opinion }, manager: null })), { opinion });
  assert.deepEqual(opinionOf(row({})), { text: "لم يُجب بعد" });
  assert.deepEqual(opinionOf(row({ days_left: 31 })), { text: "يُطلب قبل 30 يوماً" });
  assert.deepEqual(opinionOf(row({ manager: null })), { text: "لا مدير فوقه" });
  assert.equal(opinionOf(row({ state: { value: "active" }, days_left: 200 })), null);
  assert.equal(opinionOf(row({ state: { value: "missing" }, contract: null, days_left: null })), null);
});

test("one's own row says nothing of an opinion", () => {
  assert.equal(opinionOf(row({ contract: {} })), null);
});

test("where to look once a page is done: itself again, for whoever slid onto it, those after, those before", () => {
  assert.deepEqual(nextPages(2, 4), [2, 3, 4, 1]);
  assert.deepEqual(nextPages(1, 1), [1]);
});
