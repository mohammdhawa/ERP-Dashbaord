// HR's entry grid, one row's state (API doc §23.7, §23.8). Each row saves
// itself when it is left; a save sends only the criteria changed, since the
// draft is shared by whoever may enter it and the last save stands. A change
// typed while the row is saving is kept and saved after. Nothing here touches
// React or the network. Pure, so `node --test` loads it.
//
// A row: { id, server, criteria, saved, edited, state, error, errors, again, sent, everSaved, resend }
//   criteria — the server's per-criterion rows (proposal, figures, label)
//   saved    — what the server holds, by criterion: { score, not_available, reason }
//   edited   — what the screen shows
//   state    — "clean" | "dirty" | "saving" | "saved" | "failed"
//   resend   — criteria to send again unchanged: a submit refused them because
//              the proposal moved, and only a new save clears that (§23.7)

export const STATE_LABELS = Object.freeze({
  clean: "",
  dirty: "غير محفوظ",
  saving: "يُحفظ…",
  saved: "محفوظ",
  failed: "تعذّر الحفظ",
});

const entryOf = (row) => ({
  score: row?.score ?? null,
  not_available: Boolean(row?.not_available),
  reason: row?.reason === "" || row?.reason == null ? null : row.reason,
});

const sameEntry = (a, b) =>
  (a?.score ?? null) === (b?.score ?? null) &&
  Boolean(a?.not_available) === Boolean(b?.not_available) &&
  (a?.reason || null) === (b?.reason || null);

const byCriterion = (rows = []) => Object.fromEntries(rows.map((row) => [row.criterion, entryOf(row)]));

const allSame = (edited, saved) => Object.keys(edited).every((key) => sameEntry(edited[key], saved[key]));

export const rowFromServer = (serverRow) => {
  const saved = byCriterion(serverRow.scores);
  return {
    id: serverRow.id,
    server: serverRow,
    criteria: serverRow.scores ?? [],
    saved,
    edited: { ...saved },
    state: "clean",
    error: null,
    errors: {},
    again: false,
    sent: null,
    everSaved: false,
    resend: {},
  };
};

const pendingResend = (row) => Object.keys(row.resend ?? {}).length > 0;

const settle = (row) =>
  allSame(row.edited, row.saved) && !pendingResend(row) ? (row.everSaved ? "saved" : "clean") : "dirty";

export const edit = (row, criterion, patch) => {
  const before = row.edited[criterion] ?? entryOf(null);
  const next = { ...before, ...patch };
  if (patch.not_available === true) next.score = null;
  if (patch.score != null) next.not_available = false;
  const edited = { ...row.edited, [criterion]: entryOf(next) };
  const errors = { ...row.errors };
  delete errors[criterion];
  const changed = { ...row, edited, errors };
  return { ...changed, state: row.state === "saving" ? "saving" : settle(changed) };
};

export const confirmProposal = (row, criterion, proposed) => edit(row, criterion, { score: proposed, not_available: false });

/** The criteria whose shown values differ from the saved ones; emptied fields as null. */
export const changes = (row) =>
  Object.fromEntries(
    Object.entries(row.edited)
      .filter(([key, entry]) => !sameEntry(entry, row.saved[key]) || row.resend?.[key])
      .map(([key, entry]) => [key, entryOf(entry)])
  );

/** 01 for someone who cannot record attendance: no proposal, and why (§8.1, G4). */
export const attendanceNote = (meta) =>
  meta?.criterion === 1 && meta.figures?.can_record === false
    ? "لا يستطيع تسجيل حضوره: لا مقترح."
    : null;

/** When the server will refuse a submit without a reason (§23.7). */
export const reasonRequired = (serverCriterion, entry) => {
  if (entry?.not_available) return true;
  const score = entry?.score ?? null;
  if (score === null) return false;
  const proposed = serverCriterion?.proposed ?? null;
  return proposed === null ? [1, 2, 5].includes(score) : score !== proposed;
};

/**
 * Begin a save. A row already saving is marked to save again after; a row
 * with nothing changed is left as it is. `body` is the PUT's, or null.
 */
export const saveStarted = (row) => {
  if (row.state === "saving") return { row: { ...row, again: true }, body: null };
  const sent = changes(row);
  if (Object.keys(sent).length === 0) return { row, body: null };
  return { row: { ...row, state: "saving", again: false, sent, error: null }, body: { scores: sent } };
};

/**
 * The server's answer to a save: the part's criteria as it now holds them.
 * What was sent takes the server's values; a criterion typed since keeps
 * what was typed. `again` tells the caller to save once more.
 */
export const saveDone = (row, partCriteria = []) => {
  const answer = byCriterion(partCriteria);
  const saved = { ...row.saved };
  const edited = { ...row.edited };
  for (const key of Object.keys(row.sent ?? {})) {
    if (!(key in answer)) continue;
    saved[key] = answer[key];
    // Untouched since it was sent: show what the server kept.
    if (sameEntry(edited[key], row.sent[key])) edited[key] = answer[key];
  }
  const proposals = Object.fromEntries(partCriteria.map((c) => [c.criterion, c.proposed ?? null]));
  const criteria = row.criteria.map((c) => (c.criterion in proposals ? { ...c, proposed: proposals[c.criterion] } : c));
  const resend = { ...(row.resend ?? {}) };
  for (const key of Object.keys(row.sent ?? {})) delete resend[key];
  const next = { ...row, saved, edited, criteria, resend, sent: null, error: null, everSaved: true };
  return { ...next, state: allSame(edited, saved) && Object.keys(resend).length === 0 ? "saved" : "dirty" };
};

/** Drops a row's unsaved changes: what the server holds is shown again. */
export const discard = (row) => ({
  ...row,
  edited: { ...row.saved },
  resend: {},
  error: null,
  again: false,
  state: row.everSaved ? "saved" : "clean",
});

/**
 * Whether leaving the row saves it: when it holds unsaved changes, and when it
 * is saving already — a change typed meanwhile is then saved after (`again`).
 * A failed row waits for «إعادة» or a new change.
 */
export const savesOnLeave = (row) => row.state === "dirty" || row.state === "saving";

export const saveFailed = (row, message) => ({ ...row, state: "failed", error: message, sent: null, again: false });

const UNSAFE = new Set(["dirty", "saving", "failed"]);

export const unsafeToLeave = (rows = []) => rows.some((row) => UNSAFE.has(row.state));

/** A flush is over: nothing unsaved, saving or failed. */
export const settled = (rows = []) => !unsafeToLeave(rows);

/** Before a page, filter or tab change or a submit: the rows to save, and whether a failed one stops it. */
export const flushPlan = (rows = []) => ({
  save: rows.filter((row) => row.state === "dirty").map((row) => row.id),
  blocked: rows.some((row) => row.state === "failed"),
});

/** `scores.6` and `scores.6.reason` → 6; `evaluation` stays. The first message of each. */
export const errorsByCriterion = (errors) => {
  const out = {};
  for (const [key, messages] of Object.entries(errors ?? {})) {
    const match = /^scores\.(\d+)/.exec(key);
    const name = match ? match[1] : key;
    if (!(name in out)) out[name] = Array.isArray(messages) ? messages[0] : messages;
  }
  return out;
};

/** A submit's answer: refused rows keep their tick and their errors. */
export const afterSubmit = (answer, ticked = []) => {
  const refused = Object.fromEntries((answer?.refused ?? []).map((r) => [r.id, errorsByCriterion(r.errors)]));
  return { refused, ticked: ticked.filter((id) => id in refused) };
};

/**
 * After the page is read again, each refused row shows its errors once more,
 * and its refused criteria are to be saved again even unchanged: a refusal
 * because the proposal moved clears only with a new save (§23.7).
 */
export const withRefusals = (rows, refused = {}) =>
  rows.map((row) => {
    const errors = refused[row.id];
    if (!errors) return row;
    const resend = Object.fromEntries(Object.keys(errors).filter((key) => key in row.edited).map((key) => [key, true]));
    const next = { ...row, errors, resend };
    return { ...next, state: settle(next) };
  });
