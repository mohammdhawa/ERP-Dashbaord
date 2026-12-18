import test from "node:test";
import assert from "node:assert/strict";
import {
  STATE_LABELS,
  afterSubmit,
  attendanceNote,
  changes,
  confirmProposal,
  discard,
  edit,
  errorsByCriterion,
  flushPlan,
  reasonRequired,
  rowFromServer,
  saveDone,
  saveFailed,
  saveStarted,
  savesOnLeave,
  settled,
  unsafeToLeave,
  withRefusals,
} from "./hrGrid.js";

const criterion = (n, over = {}) => ({ criterion: n, proposed: null, score: null, not_available: false, reason: null, ...over });
const server = (id = 31, scores = [criterion(1, { proposed: 4 }), criterion(2), criterion(6)]) => ({ id, employee: { id: 14 }, scores });
const part = (entries) => entries.map(([n, over]) => criterion(n, over));

test("a confirmed proposal is the only way it becomes a score", () => {
  const row = rowFromServer(server());
  assert.equal(row.edited[1].score, null);
  assert.equal(row.state, "clean");
  assert.deepEqual(changes(row), {});

  const confirmed = confirmProposal(row, 1, 4);
  assert.equal(confirmed.edited[1].score, 4);
  assert.equal(confirmed.state, "dirty");
  assert.deepEqual(changes(confirmed), { 1: { score: 4, not_available: false, reason: null } });
});

test("only changed criteria are sent", () => {
  const row = edit(rowFromServer(server()), 6, { score: 3 });
  assert.deepEqual(changes(row), { 6: { score: 3, not_available: false, reason: null } });
  // Back to what was saved: nothing to send, and nothing unsaved.
  const undone = edit(row, 6, { score: null });
  assert.deepEqual(changes(undone), {});
  assert.equal(undone.state, "clean");
});

test("«غير متاح» empties the score, a score clears «غير متاح»", () => {
  const na = edit(rowFromServer(server()), 2, { not_available: true });
  assert.deepEqual([na.edited[2].score, na.edited[2].not_available], [null, true]);
  const scored = edit(na, 2, { score: 4 });
  assert.equal(scored.edited[2].not_available, false);
});

test("the reason is asked when the server will ask it", () => {
  assert.equal(reasonRequired({ proposed: 4 }, { score: 3 }), true);
  assert.equal(reasonRequired({ proposed: 4 }, { score: 4 }), false);
  assert.equal(reasonRequired({ proposed: null }, { score: 5 }), true);
  assert.equal(reasonRequired({ proposed: null }, { score: 1 }), true);
  assert.equal(reasonRequired({ proposed: null }, { score: 3 }), false);
  assert.equal(reasonRequired({ proposed: null }, { score: null, not_available: true }), true);
  assert.equal(reasonRequired({ proposed: 4 }, { score: null }), false);
});

test("a save sends the changes and takes the server's answer", () => {
  const dirty = edit(rowFromServer(server()), 6, { score: 3 });
  const { row: saving, body } = saveStarted(dirty);
  assert.deepEqual(body, { scores: { 6: { score: 3, not_available: false, reason: null } } });
  assert.equal(saving.state, "saving");

  const done = saveDone(saving, part([[1, { proposed: 5 }], [2, {}], [6, { score: 3 }]]));
  assert.equal(done.state, "saved");
  assert.equal(done.saved[6].score, 3);
  assert.deepEqual(changes(done), {});
  // The proposal moved meanwhile: the row shows the new one.
  assert.equal(done.criteria.find((c) => c.criterion === 1).proposed, 5);
  assert.equal(STATE_LABELS[done.state], "محفوظ");
});

test("an edit during a save is saved after it", () => {
  const dirty = edit(rowFromServer(server()), 6, { score: 3 });
  const first = saveStarted(dirty);
  const typed = edit(first.row, 6, { score: 2, reason: "تأخر في الملف" });
  assert.equal(typed.state, "saving");
  const second = saveStarted(typed);
  assert.equal(second.body, null);
  assert.equal(second.row.again, true);

  // The first save's answer carries the 3 it was sent; the 2 typed since stays.
  const done = saveDone(second.row, part([[1, { proposed: 4 }], [2, {}], [6, { score: 3 }]]));
  assert.equal(done.edited[6].score, 2);
  assert.equal(done.saved[6].score, 3);
  assert.equal(done.state, "dirty");
  assert.equal(done.again, true);

  const third = saveStarted(done);
  assert.deepEqual(third.body, { scores: { 6: { score: 2, not_available: false, reason: "تأخر في الملف" } } });
  assert.equal(third.row.again, false);
});

test("leaving a row saves it when unsaved, and queues another save when it is saving", () => {
  const clean = rowFromServer(server());
  const dirty = edit(clean, 6, { score: 3 });
  const saving = saveStarted(dirty).row;
  // Typed again before the answer, then left: the save must be queued, not dropped.
  const typedDuring = edit(saving, 6, { score: 4 });
  assert.equal(savesOnLeave(clean), false);
  assert.equal(savesOnLeave(dirty), true);
  assert.equal(savesOnLeave(typedDuring), true);
  assert.equal(savesOnLeave(saveFailed(saving, "x")), false);
});

test("someone who cannot record attendance is said to have no proposal", () => {
  // §8.1, G4: no active account and no check-in — nothing is proposed, HR decides.
  assert.equal(
    attendanceNote({ criterion: 1, proposed: null, figures: { absences: 79, can_record: false } }),
    "لا يستطيع تسجيل حضوره: لا مقترح."
  );
  assert.equal(attendanceNote({ criterion: 1, proposed: 4, figures: { absences: 1, can_record: true } }), null);
  assert.equal(attendanceNote({ criterion: 6, proposed: null, figures: null }), null);
});

test("a row with nothing changed does not save", () => {
  const row = rowFromServer(server());
  const { row: same, body } = saveStarted(row);
  assert.equal(body, null);
  assert.equal(same, row);
});

test("a failed row blocks the flush and makes leaving unsafe", () => {
  const clean = rowFromServer(server(1));
  const dirty = edit(rowFromServer(server(2)), 6, { score: 3 });
  const failed = saveFailed(saveStarted(edit(rowFromServer(server(3)), 2, { score: 4 })).row, "تعذّر الاتصال.");
  assert.equal(failed.state, "failed");
  assert.equal(failed.error, "تعذّر الاتصال.");
  assert.equal(failed.edited[2].score, 4);
  assert.equal(STATE_LABELS.failed, "تعذّر الحفظ");

  assert.equal(unsafeToLeave([clean]), false);
  assert.equal(unsafeToLeave([clean, dirty]), true);
  assert.deepEqual(flushPlan([clean, dirty]), { save: [2], blocked: false });
  assert.deepEqual(flushPlan([clean, dirty, failed]), { save: [2], blocked: true });
  assert.equal(unsafeToLeave([failed]), true);
});

test("errorsByCriterion reads the server's keys", () => {
  assert.deepEqual(
    errorsByCriterion({ "scores.6": ["أدخل درجة هذا المعيار أو اختر «غير متاح»."], "scores.2.reason": ["السبب مطلوب."], evaluation: ["هذا التقييم ليس في مرحلة الإدخال."] }),
    { 6: "أدخل درجة هذا المعيار أو اختر «غير متاح».", 2: "السبب مطلوب.", evaluation: "هذا التقييم ليس في مرحلة الإدخال." }
  );
  assert.deepEqual(errorsByCriterion(undefined), {});
});

test("refusals survive the re-read", () => {
  const moved = "صار المقترح (5) بعد حفظ المسودة. راجع الدرجة ثم احفظها من جديد.";
  const { refused, ticked } = afterSubmit({ submitted: [31], refused: [{ id: 32, errors: { "scores.1": [moved] } }] }, [31, 32]);
  assert.deepEqual(ticked, [32]);
  assert.deepEqual(refused, { 32: { 1: moved } });

  const reread = [rowFromServer(server(32, [criterion(1, { proposed: 5 }), criterion(2), criterion(6)])), rowFromServer(server(33))];
  const shown = withRefusals(reread, refused);
  assert.equal(shown[0].errors[1], moved);
  assert.equal(shown[0].criteria[0].proposed, 5);
  assert.deepEqual(shown[1].errors, {});
});

test("a refused criterion is sent again even when HR keeps its value", () => {
  // «صار المقترح …»: the server clears it only when the criterion is saved again.
  const kept = criterion(1, { proposed: 5, score: 3, reason: "تأخر متكرر" });
  const row = withRefusals([rowFromServer(server(32, [kept, criterion(2), criterion(6)]))], { 32: { 1: "صار المقترح (5) …", evaluation: "x" } })[0];
  assert.equal(row.state, "dirty");
  const { body } = saveStarted(row);
  assert.deepEqual(body, { scores: { 1: { score: 3, not_available: false, reason: "تأخر متكرر" } } });

  const done = saveDone(saveStarted(row).row, part([[1, { proposed: 5, score: 3, reason: "تأخر متكرر" }], [2, {}], [6, {}]]));
  assert.equal(done.state, "saved");
  assert.deepEqual(changes(done), {});
});

test("a failed row can drop its changes and stops blocking", () => {
  const failed = saveFailed(saveStarted(edit(rowFromServer(server(3)), 2, { score: 4 })).row, "رُفع هذا الجزء، فلا يُعدَّل.");
  const dropped = discard(failed);
  assert.equal(dropped.state, "clean");
  assert.equal(dropped.error, null);
  assert.equal(dropped.edited[2].score, null);
  assert.deepEqual(flushPlan([dropped]), { save: [], blocked: false });
  assert.equal(unsafeToLeave([dropped]), false);
});

test("a flush is over only when no row is unsaved, saving or failed", () => {
  const clean = rowFromServer(server(1));
  const saving = saveStarted(edit(rowFromServer(server(2)), 6, { score: 3 })).row;
  assert.equal(settled([clean]), true);
  assert.equal(settled([clean, saving]), false);
  assert.equal(settled([edit(clean, 6, { score: 2 })]), false);
});

test("an edit clears that criterion's error only", () => {
  const row = withRefusals([rowFromServer(server(32))], { 32: { 1: "أ", 6: "ب" } })[0];
  const edited = edit(row, 6, { score: 4 });
  assert.deepEqual(edited.errors, { 1: "أ" });
});
