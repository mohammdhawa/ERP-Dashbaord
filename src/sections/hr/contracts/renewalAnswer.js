// The direct manager's opinion on a renewal (contracts design §7, API doc
// §17.7). The words of the refusals are the server's. Pure.
export const ADVICE = { RENEW: 1, DO_NOT_RENEW: 2 };

export const ADVICE_LABELS = { [ADVICE.RENEW]: "أنصح بالتجديد", [ADVICE.DO_NOT_RENEW]: "لا أنصح بالتجديد" };

/**
 * In the server's order, the soonest to end first. One only the manager before
 * answered waits for the reader, as the server counts it; with no reader known,
 * any opinion is taken as theirs.
 */
export const splitRenewals = (rows, readerId) => {
  const waits = ({ opinion }) => opinion === null || (readerId != null && opinion.by?.id !== readerId);
  return { waiting: rows.filter(waits), answered: rows.filter((row) => !waits(row)) };
};

/** What the form starts from: the reader's own answer, never another manager's. */
export const startAnswer = (opinion, readerId) =>
  opinion?.by?.id === readerId ? { advice: String(opinion.advice.value), note: opinion.note ?? "" } : { advice: "", note: "" };

export const answerProblems = ({ advice, note }) => {
  if (advice === "") return { advice: "اختر رأيك." };
  return Number(advice) === ADVICE.DO_NOT_RENEW && note.trim() === "" ? { note: "اكتب لماذا لا تنصح بالتجديد." } : {};
};

export const toAnswer = ({ advice, note }) => ({ advice: Number(advice), note: note.trim() || null });
