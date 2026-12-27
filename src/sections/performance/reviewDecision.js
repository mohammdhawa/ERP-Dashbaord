// The decision on a review request (API doc §23.15), as its window holds it.
// A score may fall while another rises: only the server weighs the result,
// which may not. Pure, so `node --test` loads it.
import { PART_LABELS, reasonProblem } from "./evaluationView.js";

const TASKS = 3;
const REASON = { min: 5, max: 2000 };
const MAX_SCORE_REASON = 1000;

const keyOf = (row) => `${row.part}.${row.criterion}`;
const clean = (text) => String(text ?? "").trim();
const differs = (row) => !row.locked && row.score !== row.was;

/** A row per score the published version holds. One sent back starts from the earlier decision. */
export const decisionForm = ({ published, review_request: request }) => {
  const again = Boolean(request?.sent_back_note);
  const before = again ? request.decided_scores ?? [] : [];
  const rows = Object.keys(PART_LABELS).flatMap((part) =>
    (published?.detail?.criteria ?? [])
      .filter((criterion) => criterion[part])
      .map((criterion) => {
        const side = criterion[part];
        const was = side.not_available ? null : side.score ?? null;
        const earlier = before.find((d) => d.part === part && d.criterion === criterion.criterion);
        return {
          part,
          criterion: criterion.criterion,
          code: criterion.code,
          label: criterion.label,
          was,
          score: earlier?.score ?? was,
          reason: earlier?.reason ?? "",
          // Too few tasks for a score: the server refuses one.
          locked: criterion.criterion === TASKS && Boolean(side.not_available),
        };
      })
  );
  return { change: again ? Boolean(request.changed) : null, reason: again ? request.decision_reason ?? "" : "", rows };
};

export const editRow = (form, part, criterion, patch) => ({
  ...form,
  rows: form.rows.map((row) => (row.part === part && row.criterion === criterion ? { ...row, ...patch } : row)),
});

export const isChanged = differs;

export const decisionProblems = (form) => {
  const problems = { rows: {} };
  if (form.change === null) problems.change = "اختر القرار.";
  const reason = reasonProblem(form.reason, REASON);
  if (reason) problems.reason = reason;
  if (form.change) {
    const given = form.rows.filter(differs);
    if (given.length === 0) problems.scores = "لم تتغيّر أي درجة.";
    for (const row of given) {
      const length = clean(row.reason).length;
      if (length === 0) problems.rows[keyOf(row)] = "سبب الدرجة مطلوب.";
      else if (length > MAX_SCORE_REASON) problems.rows[keyOf(row)] = `لا يزيد على ${MAX_SCORE_REASON} حرف.`;
    }
  }
  return problems;
};

export const hasProblems = ({ rows, ...rest }) => Object.keys(rest).length > 0 || Object.keys(rows).length > 0;

export const toDecision = (form) => {
  const decision = { change: form.change, reason: clean(form.reason) };
  if (!form.change) return decision;
  const scores = {};
  for (const row of form.rows.filter(differs)) {
    (scores[row.part] ??= {})[row.criterion] = { score: row.score, reason: clean(row.reason) };
  }
  return { ...decision, scores };
};

/** The server's dotted keys, each under its part and criterion; the first message wins. */
export const decisionErrors = (errors) => {
  const found = { rows: {} };
  for (const [key, messages] of Object.entries(errors ?? {})) {
    const message = Array.isArray(messages) ? messages[0] : messages;
    const row = /^scores\.(manager|hr)\.(\d+)/.exec(key);
    if (row) found.rows[`${row[1]}.${row[2]}`] ??= message;
    else found[key.split(".")[0]] ??= message;
  }
  return found;
};

export const decidedLines = ({ work, published, review_request: request }) =>
  (request?.decided_scores ?? []).map((given) => {
    const criterion = (published?.detail ?? work)?.criteria?.find((c) => c.criterion === given.criterion);
    return {
      key: keyOf(given),
      part: PART_LABELS[given.part],
      code: criterion?.code ?? String(given.criterion),
      label: criterion?.label ?? "",
      was: given.was ?? "غير متاح",
      score: given.score,
      reason: given.reason,
    };
  });
