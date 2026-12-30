import test from "node:test";
import assert from "node:assert/strict";
import { answerProblems, startAnswer, splitRenewals, toAnswer } from "./renewalAnswer.js";

test("what waits stands apart from what was answered", () => {
  const rows = [
    { id: 1, opinion: null },
    { id: 2, opinion: { advice: { value: 1 }, by: { id: 7 } } },
    { id: 3, opinion: null },
    { id: 4, opinion: { advice: { value: 1 }, by: { id: 9 } } }, // the manager before's
    { id: 5, opinion: { advice: { value: 1 }, by: null } },
  ];
  const split = (readerId) => Object.values(splitRenewals(rows, readerId)).map((group) => group.map((r) => r.id));

  assert.deepEqual(split(7), [[1, 3, 4, 5], [2]]);
  // Whose an opinion is cannot be told without the reader.
  assert.deepEqual(split(undefined), [[1, 3], [2, 4, 5]]);
});

test("a reason is asked of one answer only", () => {
  assert.deepEqual(answerProblems({ advice: "", note: "" }), { advice: "اختر رأيك." });
  assert.deepEqual(answerProblems({ advice: "2", note: "  " }), { note: "اكتب لماذا لا تنصح بالتجديد." });
  assert.deepEqual(answerProblems({ advice: "1", note: "" }), {});
  assert.deepEqual(toAnswer({ advice: "1", note: "  " }), { advice: 1, note: null });
});

test("another manager's opinion is not offered as one's own", () => {
  const opinion = { advice: { value: 2 }, note: "سبب", by: { id: 7 } };
  assert.deepEqual(startAnswer(opinion, 7), { advice: "2", note: "سبب" });
  assert.deepEqual(startAnswer(opinion, 8), { advice: "", note: "" });
  assert.deepEqual(startAnswer({ ...opinion, by: null }, 8), { advice: "", note: "" });
  assert.deepEqual(startAnswer(null, 7), { advice: "", note: "" });
});
