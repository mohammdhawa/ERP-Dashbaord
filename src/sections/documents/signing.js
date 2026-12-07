// Confirming a mark on the dashboard: an approval, a rejection, «قرأت ووافقت»
// or a refusal (documents design §10.3). The dashboard always confirms with
// the account's password (`confirmed_by: 2`); the server checks it.
//
// Pure (no api import), so `node --test` loads it.
import { CONFIRMED_BY_PASSWORD, DRAWN_ON_DASHBOARD } from "../../data/documentEnums.js";

const NOTE_MAX = 500;
const REASON_MIN = 3;
const REASON_MAX = 500;
const SIGNATURE_MAX_BYTES = 512 * 1024;

// POST /documents/{id}/decision (§20.9). An empty note is left out.
export const toDecisionBody = ({ decision, note, password }) => {
  const trimmed = (note ?? "").trim();
  return {
    decision,
    ...(trimmed === "" ? {} : { note: trimmed }),
    confirmed_by: CONFIRMED_BY_PASSWORD,
    password,
  };
};

// POST /documents/{id}/sign (§20.17).
export const toSignBody = ({ password }) => ({ confirmed_by: CONFIRMED_BY_PASSWORD, password });

// POST /documents/{id}/refuse (§20.17).
export const toRefuseBody = ({ reason, password }) => ({
  reason: (reason ?? "").trim(),
  confirmed_by: CONFIRMED_BY_PASSWORD,
  password,
});

// What the server would refuse, in its own words, before anything is sent.
// `mode`: "approve" | "reject" | "sign" | "refuse".
export const markProblems = (mode, { note = "", reason = "", password = "" } = {}) => {
  const problems = {};
  if (!password) problems.password = ["كلمة المرور مطلوبة للتأكيد."];
  if (mode === "refuse") {
    const length = reason.trim().length;
    if (length < REASON_MIN || length > REASON_MAX)
      problems.reason = ["سبب الرفض مطلوب، من 3 إلى 500 حرف."];
  }
  if ((mode === "approve" || mode === "reject") && note.trim().length > NOTE_MAX)
    problems.note = ["الملاحظة لا تزيد على 500 حرف."];
  return problems;
};

// The 428 flow (§20.9, §20.17): a caller with no drawn signature gets 428 and
// nothing is recorded; the pad draws it, then the SAME request goes once more.
//
// `send()` rejects with parseApiError-shaped objects ({ status, message }).
// `drawSignature()` resolves true when a signature was saved, false when the
// pad was cancelled. A second 428 is thrown, never retried in a loop.
export const sendWithSignature = async (send, drawSignature) => {
  try {
    return { done: true, response: await send() };
  } catch (error) {
    if (error?.status !== 428) throw error;
  }

  const drawn = await drawSignature();
  if (!drawn) return { cancelled: true };

  return { done: true, response: await send() };
};

// Signing first while sending (§20.6, 2026-12-03): whether a refusal belongs
// to the password modal (the password, as a field there, or a second 428), or
// to the form behind it (anything else: the route, the صادر number, the
// unit's stamp, the connection). Routed by field and status, never by text.
const CONFIRMATION_FIELDS = ["password", "confirmed_by"];

export const staysInConfirmation = (parsed) => {
  if (parsed?.status === 428) return true;
  const keys = Object.keys(parsed?.errors ?? {});
  return parsed?.status === 422 && keys.length > 0 && keys.every((k) => CONFIRMATION_FIELDS.includes(k));
};

// POST /me/signature's fields beside the PNG (§20.1). Storing a signature
// confirms the caller as signing does (owner's ruling, 2026-12-01): the pad
// sends the password already typed for the mark that asked for it.
export const toSignatureFields = (password) => [
  ["drawn_on", String(DRAWN_ON_DASHBOARD)],
  ["confirmed_by", String(CONFIRMED_BY_PASSWORD)],
  ["password", password ?? ""],
];

// A signature drawn on the pad (§20.1): a PNG up to 512 KB, with ink in it.
export const signatureFileProblem = ({ type, size }) => {
  if (type !== "image/png" || size > SIGNATURE_MAX_BYTES)
    return "التوقيع يجب أن يكون صورة PNG لا يتجاوز حجمها 512 كيلوبايت.";
  if (!size) return "ارسم توقيعك أولاً.";
  return null;
};
