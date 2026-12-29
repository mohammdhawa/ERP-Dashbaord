// The manager's part of one evaluation, as the entry page holds it (API doc
// §23.7). A saved and an edited copy, as HR's grid keeps per row, but saved
// only on «حفظ المسودة» (the owner's choice, design §3). A proposal becomes a
// score only by «تأكيد». A criterion a submit refused because its proposal
// moved is sent again even unchanged: only a new save clears that (part 1,
// review finding I1). Pure, so `node --test` loads it.
import { attendanceNote, errorsByCriterion } from "./hrGrid.js";

const entryOf = (row) => ({
  score: row?.score ?? null,
  not_available: Boolean(row?.not_available),
  reason: row?.reason === "" || row?.reason == null ? null : row.reason,
});

const sameEntry = (a, b) =>
  (a?.score ?? null) === (b?.score ?? null) &&
  Boolean(a?.not_available) === Boolean(b?.not_available) &&
  (a?.reason || null) === (b?.reason || null);

const textOf = (value) => (value == null ? "" : String(value));

const valuesOf = (part) => ({
  scores: Object.fromEntries((part?.criteria ?? []).map((row) => [row.criterion, entryOf(row)])),
  training_need: textOf(part?.training_need),
});

export const partState = (part) => {
  const saved = valuesOf(part);
  return { saved, edited: { scores: { ...saved.scores }, training_need: saved.training_need }, resend: {}, errors: {} };
};

export const editScore = (state, criterion, patch) => {
  const next = { ...(state.edited.scores[criterion] ?? entryOf(null)), ...patch };
  if (patch.not_available === true) next.score = null;
  if (patch.score != null) next.not_available = false;
  const errors = { ...state.errors };
  delete errors[criterion];
  return { ...state, edited: { ...state.edited, scores: { ...state.edited.scores, [criterion]: entryOf(next) } }, errors };
};

export const confirm = (state, criterion, proposed) => editScore(state, criterion, { score: proposed, not_available: false });

export const editTraining = (state, text) => ({ ...state, edited: { ...state.edited, training_need: textOf(text) } });

const changedScores = (state) =>
  Object.fromEntries(
    Object.entries(state.edited.scores)
      .filter(([key, entry]) => !sameEntry(entry, state.saved.scores[key]) || state.resend[key])
      .map(([key, entry]) => [key, entryOf(entry)])
  );

const trainingChanged = (state) => state.edited.training_need.trim() !== state.saved.training_need.trim();

export const isDirty = (state) => Object.keys(changedScores(state)).length > 0 || trainingChanged(state);

/** The draft's body: what changed, and what must be sent again; null when nothing. */
export const draftBody = (state) => {
  if (!isDirty(state)) return null;
  const body = { scores: changedScores(state) };
  if (trainingChanged(state)) body.training_need = state.edited.training_need.trim() || null;
  return body;
};

/** The part as the server answered a save. Errors stay until their criterion is edited. */
export const afterSave = (state, part) => ({ ...partState(part), errors: state.errors });

const MOVED = "صار المقترح";

/**
 * A refused submit: each criterion it names shows its message. One refused
 * because its proposal moved is to be saved again even unchanged; the others
 * are cured by an edit.
 */
export const afterSubmitRefused = (state, errors) => {
  const byCriterion = errorsByCriterion(errors);
  const resend = { ...state.resend };
  for (const [key, message] of Object.entries(byCriterion)) {
    if (key in state.edited.scores && String(message).startsWith(MOVED)) resend[key] = true;
  }
  return { ...state, errors: byCriterion, resend };
};

/**
 * What a refusal asks of the page. "fields": it names what was entered, so it
 * shows there. "reread": the part moved on meanwhile (submitted, returned,
 * taken over), so the form on screen is no longer true. "keep": it never
 * reached a decision (the network, a fault), so everything stays as typed.
 */
export const refusalPlan = (parsed) => {
  if ([403, 404].includes(parsed?.status)) return "reread";
  if (parsed?.status !== 422) return "keep";
  return Object.keys(parsed.errors ?? {}).some((key) => /^(scores|training_need)(\.|$)/.test(key)) ? "fields" : "reread";
};

/**
 * Edits left unsaved on an earlier visit (a `draftBody`), put back over the
 * part as it is now. Null when there is nothing to bring back.
 */
export const restoreDraft = (state, kept) => {
  if (!kept || typeof kept !== "object") return null;
  const scores = { ...state.edited.scores };
  for (const [key, entry] of Object.entries(kept.scores ?? {})) if (key in scores) scores[key] = entryOf(entry);
  const training_need = "training_need" in kept ? textOf(kept.training_need) : state.edited.training_need;
  const next = { ...state, edited: { scores, training_need } };
  return isDirty(next) ? next : null;
};

export const submitPlan = (state) => (isDirty(state) ? "save-then-submit" : "submit");

export const criterionView = (criterion) =>
  criterion?.applicable === false
    ? { mode: "system_na", note: "غير متاح: أقل من ثلاث مهام" }
    : { mode: "field", note: attendanceNote(criterion) };

export const readOnly = (part) => !part?.can_enter;

/** Where a returned HR part is entered: HR's grid, narrowed to that person. */
export const hrGridAddress = (part) =>
  `performance/hr-entry?cycle_id=${part.cycle.id}&search=${encodeURIComponent(part.employee.employee_number)}`;
