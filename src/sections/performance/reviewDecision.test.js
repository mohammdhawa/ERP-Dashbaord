import test from "node:test";
import assert from "node:assert/strict";
import { decidedLines, decisionErrors, decisionForm, decisionProblems, editRow, toDecision } from "./reviewDecision.js";

const side = (score, more = {}) => ({ score, not_available: score === null, reason: null, ...more });
const evaluation = (review_request = {}) => ({
  published: {
    detail: {
      criteria: [
        { criterion: 2, code: "02", label: "السلوك المهني", manager: side(4), hr: side(5) },
        { criterion: 3, code: "03", label: "المهام والإنتاج", manager: side(null), hr: null },
        { criterion: 4, code: "04", label: "جودة العمل", manager: side(3), hr: null },
        { criterion: 8, code: "08", label: "السلامة", manager: side(null), hr: null },
      ],
    },
  },
  review_request: { state: 1, sent_back_note: null, decided_scores: [], ...review_request },
});
const deciding = (form) => ({ ...form, change: true, reason: "الدليل مقنع" });

test("the rows are both parts', the manager's first", () => {
  const { rows } = decisionForm(evaluation());
  assert.deepEqual(rows.map((r) => `${r.part}.${r.criterion}`), ["manager.2", "manager.3", "manager.4", "manager.8", "hr.2"]);
  assert.deepEqual([rows[2].was, rows[2].score, rows[2].reason], [3, 3, ""]);
});

test("only what differs is sent", () => {
  const form = editRow(deciding(decisionForm(evaluation())), "manager", 4, { score: 5, reason: " محضر التسليم " });
  assert.deepEqual(decisionProblems(form), { rows: {} });
  assert.deepEqual(toDecision(form), {
    change: true,
    reason: "الدليل مقنع",
    scores: { manager: { 4: { score: 5, reason: "محضر التسليم" } } },
  });
  assert.deepEqual(toDecision({ ...form, change: false }), { change: false, reason: "الدليل مقنع" });
  assert.deepEqual(decisionProblems({ ...form, change: false }), { rows: {} });
});

test("one may fall while another rises", () => {
  let form = editRow(deciding(decisionForm(evaluation())), "manager", 2, { score: 3, reason: "س" });
  form = editRow(form, "manager", 4, { score: 5, reason: "ص" });
  assert.deepEqual(decisionProblems(form), { rows: {} });
});

test("undecided, unreasoned or unchanged is refused", () => {
  const form = decisionForm(evaluation());
  assert.deepEqual(decisionProblems(form), { change: "اختر القرار.", reason: "السبب مطلوب.", rows: {} });
  assert.equal(decisionProblems(deciding(form)).scores, "لم تتغيّر أي درجة.");
  const changed = editRow(deciding(form), "hr", 2, { score: 4 });
  assert.deepEqual(decisionProblems(changed), { rows: { "hr.2": "سبب الدرجة مطلوب." } });
  assert.deepEqual(decisionProblems(editRow(changed, "hr", 2, { reason: "ا".repeat(1001) })).rows, { "hr.2": "لا يزيد على 1000 حرف." });
});

test("a short 03 takes no score, another «غير متاح» does", () => {
  const form = decisionForm(evaluation());
  const row = (n) => form.rows.find((r) => r.criterion === n);
  assert.equal(row(3).locked, true);
  assert.deepEqual([row(8).locked, row(8).was], [false, null]);
  assert.deepEqual(toDecision(editRow(deciding(form), "manager", 8, { score: 4, reason: "س" })).scores, {
    manager: { 8: { score: 4, reason: "س" } },
  });
});

test("a refusal lands on its part and criterion", () => {
  assert.deepEqual(
    decisionErrors({
      "scores.manager.4.reason": ["سبب الدرجة مطلوب."],
      "scores.manager.4.score": ["أخرى"],
      "scores.hr.2": ["هذا المعيار ليس في هذا الجزء."],
      reason: ["السبب مطلوب."],
    }),
    { reason: "السبب مطلوب.", rows: { "manager.4": "سبب الدرجة مطلوب.", "hr.2": "هذا المعيار ليس في هذا الجزء." } }
  );
});

test("one sent back starts from the earlier decision", () => {
  const form = decisionForm(
    evaluation({
      sent_back_note: "وضّح السبب",
      changed: true,
      decision_reason: "الدليل مقنع",
      decided_scores: [{ part: "manager", criterion: 4, was: 3, score: 5, reason: "محضر" }],
    })
  );
  assert.deepEqual([form.change, form.reason], [true, "الدليل مقنع"]);
  const row = form.rows.find((r) => r.criterion === 4);
  assert.deepEqual([row.was, row.score, row.reason], [3, 5, "محضر"]);
  assert.equal(decisionForm(evaluation()).change, null);
});

test("what was decided, in words", () => {
  const lines = decidedLines(
    evaluation({ decided_scores: [{ part: "manager", criterion: 8, was: null, score: 4, reason: "س" }] })
  );
  assert.deepEqual(lines, [{ key: "manager.8", part: "المدير", code: "08", label: "السلامة", was: "غير متاح", score: 4, reason: "س" }]);
  assert.deepEqual(decidedLines({ published: null, review_request: null }), []);
});
