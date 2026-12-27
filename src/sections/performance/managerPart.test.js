import test from "node:test";
import assert from "node:assert/strict";
import {
  afterSave,
  afterSubmitRefused,
  confirm,
  criterionView,
  draftBody,
  editScore,
  editTraining,
  hrGridAddress,
  isDirty,
  partState,
  readOnly,
  refusalPlan,
  restoreDraft,
  submitPlan,
} from "./managerPart.js";

const criterion = (n, over = {}) => ({
  criterion: n,
  applicable: true,
  proposed: null,
  figures: null,
  score: null,
  not_available: false,
  reason: null,
  evidence: [],
  ...over,
});
const part = (over = {}) => ({
  id: 31,
  can_enter: true,
  training_need: null,
  criteria: [criterion(2), criterion(3, { proposed: 4 }), criterion(4), criterion(5), criterion(7), criterion(8)],
  ...over,
});

test("a proposal becomes a score only by confirming", () => {
  const state = partState(part());
  assert.equal(state.edited.scores[3].score, null);
  assert.equal(draftBody(state), null);

  const confirmed = confirm(state, 3, 4);
  assert.equal(confirmed.edited.scores[3].score, 4);
  assert.deepEqual(draftBody(confirmed), { scores: { 3: { score: 4, not_available: false, reason: null } } });
});

test("dirty follows the edits", () => {
  const state = partState(part());
  const edited = editScore(state, 5, { score: 2, reason: "تأخر في التسليم" });
  assert.equal(isDirty(edited), true);
  assert.equal(isDirty(editScore(edited, 5, { score: null, reason: null })), false);

  const trained = editTraining(state, "دورة في الحصر");
  assert.equal(isDirty(trained), true);
  assert.deepEqual(draftBody(trained), { scores: {}, training_need: "دورة في الحصر" });

  const had = partState(part({ training_need: "دورة" }));
  assert.equal(draftBody(editTraining(had, "")).training_need, null);
});

test("«غير متاح» empties the score, a score clears «غير متاح»", () => {
  const na = editScore(partState(part()), 8, { not_available: true, reason: "عمل مكتبي" });
  assert.deepEqual(na.edited.scores[8], { score: null, not_available: true, reason: "عمل مكتبي" });
  assert.equal(editScore(na, 8, { score: 3 }).edited.scores[8].not_available, false);
});

test("submit saves first", () => {
  const state = partState(part());
  assert.equal(submitPlan(state), "submit");
  assert.equal(submitPlan(editScore(state, 7, { score: 4 })), "save-then-submit");
});

test("a refused criterion is sent again unchanged", () => {
  const saved = partState(part({ criteria: [criterion(3, { proposed: 5, score: 4, reason: "تأخرت مهمتان" }), criterion(4)] }));
  const moved = "صار المقترح (5) بعد حفظ المسودة. راجع الدرجة ثم احفظها من جديد.";
  const refused = afterSubmitRefused(saved, { "scores.3": [moved] });
  assert.equal(isDirty(refused), true);
  assert.equal(refused.errors[3], moved);
  assert.deepEqual(draftBody(refused), { scores: { 3: { score: 4, not_available: false, reason: "تأخرت مهمتان" } } });
  assert.equal(submitPlan(refused), "save-then-submit");

  const answered = part({ criteria: [criterion(3, { proposed: 5, score: 4, reason: "تأخرت مهمتان" }), criterion(4)] });
  const after = afterSave(refused, answered);
  assert.equal(isDirty(after), false);
  assert.equal(after.errors[3], moved);
});

test("an ordinary refusal leaves nothing to send again", () => {
  // «أدخل درجة…» or «السبب مطلوب…» is cured by an edit; only a moved proposal needs a resend.
  const refused = afterSubmitRefused(partState(part()), { "scores.4": ["أدخل درجة هذا المعيار أو اختر «غير متاح»."] });
  assert.equal(refused.errors[4], "أدخل درجة هذا المعيار أو اختر «غير متاح».");
  assert.equal(isDirty(refused), false);
});

test("an edit clears its criterion's error", () => {
  const refused = afterSubmitRefused(partState(part()), { "scores.2": ["أ"], "scores.5": ["ب"] });
  assert.deepEqual(editScore(refused, 5, { score: 3 }).errors, { 2: "أ" });
});

test("the system's «غير متاح» has no field", () => {
  assert.deepEqual(criterionView({ criterion: 3, applicable: false }), { mode: "system_na", note: "غير متاح: أقل من ثلاث مهام" });
  assert.deepEqual(criterionView({ criterion: 4, applicable: true }), { mode: "field", note: null });
  assert.equal(criterionView({ criterion: 1, applicable: true, figures: { can_record: false } }).note, "لا يستطيع تسجيل حضوره: لا مقترح.");
});

test("read only unless can_enter", () => {
  assert.equal(readOnly({ can_enter: false }), true);
  assert.equal(readOnly({ can_enter: true }), false);
});

test("a returned HR part goes to HR's grid", () => {
  assert.equal(hrGridAddress({ cycle: { id: 2 }, employee: { employee_number: "700000004" } }), "performance/hr-entry?cycle_id=2&search=700000004");
});

test("a refusal shows its fields, re-reads a part that moved on, or keeps what is typed", () => {
  assert.equal(refusalPlan({ status: 422, errors: { "scores.3": ["الدرجة تخالف المقترح (5)، فالسبب مطلوب."] } }), "fields");
  assert.equal(refusalPlan({ status: 422, errors: { training_need: ["طويل"] } }), "fields");
  // Submitted by another, returned or taken over meanwhile: the form is no longer true.
  assert.equal(refusalPlan({ status: 422, errors: { evaluation: ["رُفع هذا الجزء، فلا يُعدَّل."] } }), "reread");
  assert.equal(refusalPlan({ status: 422, errors: null }), "reread");
  assert.equal(refusalPlan({ status: 403, errors: null }), "reread");
  assert.equal(refusalPlan({ status: 0, errors: null }), "keep");
  assert.equal(refusalPlan({ status: 500, errors: null }), "keep");
});

test("unsaved edits come back over the part as it is now", () => {
  const typed = editTraining(editScore(partState(part()), 5, { score: 2, reason: "تأخر في التسليم" }), "دورة");
  const kept = JSON.parse(JSON.stringify(draftBody(typed)));

  const back = restoreDraft(partState(part({ criteria: [criterion(4, { score: 3 }), criterion(5)] })), kept);
  assert.deepEqual(back.edited.scores[5], { score: 2, not_available: false, reason: "تأخر في التسليم" });
  assert.equal(back.edited.scores[4].score, 3);
  assert.equal(back.edited.training_need, "دورة");
  assert.equal(isDirty(back), true);
});

test("nothing is offered back when the server already holds it, or it is unreadable", () => {
  const holds = partState(part({ criteria: [criterion(5, { score: 2, reason: "أ" })] }));
  assert.equal(restoreDraft(holds, { scores: { 5: { score: 2, not_available: false, reason: "أ" } } }), null);
  // A criterion no longer in the part is not brought back.
  assert.equal(restoreDraft(holds, { scores: { 9: { score: 2, not_available: false, reason: null } } }), null);
  assert.equal(restoreDraft(holds, null), null);
  assert.equal(restoreDraft(holds, "x"), null);
});
