// One evaluation as its page draws it (API doc §23.12): only what the server
// sent, and what each act asks and leaves behind. Which buttons show is `can`'s
// to say, never worked out here. Pure, so `node --test` loads it.
import { evidenceRows, evidenceSummary } from "./evidenceView.js";
import { criterionCode } from "../../data/performanceEnums.js";

const PARTS = ["manager", "hr"];
export const PART_LABELS = Object.freeze({ manager: "المدير", hr: "الموارد البشرية" });
const VERIFICATION = 3;

const day = (iso) => (iso ? String(iso).slice(0, 10) : null);

/** The work on the route and the version that stands: both while a published one is reopened. */
export const sectionsOf = ({ work, published, not_issued_reason: closed }) => [
  ...(work ? [{ key: "work", title: closed ? "الدرجات المُدخلة" : "قيد العمل", detail: work }] : []),
  ...(published
    ? [{ key: "published", title: "النتيجة المعتمدة", detail: published.detail, approvedAt: day(published.approved_at) }]
    : []),
];

export const sideText = (side) => {
  if (!side) return "—";
  return side.not_available ? "غير متاح" : String(side.score ?? "—");
};

/** The parts this evaluation has: HR's manager's own has one only. */
export const returnable = ({ parts }) =>
  PARTS.filter((key) => parts?.[key]?.asked).map((key) => ({ key, label: PART_LABELS[key] }));

export const partLines = ({ parts }) =>
  returnable({ parts }).map(({ key, label }) => {
    const part = parts[key];
    return {
      key,
      label,
      text: part.submitted ? `رفعه ${part.submitted_by?.full_name ?? "—"} في ${day(part.submitted_at) ?? "—"}` : "لم يُرفع",
    };
  });

const proposal = (value) => (value == null ? "لا مقترح" : String(value));

export const movedLines = ({ work, moved }) =>
  (moved ?? []).map((row) => {
    const stored = work?.criteria?.find((c) => c.criterion === row.criterion);
    return {
      criterion: row.criterion,
      code: criterionCode(row.criterion),
      label: stored?.label ?? "",
      was: proposal((stored?.manager ?? stored?.hr)?.proposed),
      now: proposal(row.proposed),
      summary: evidenceSummary({ criterion: row.criterion, figures: row.figures }),
    };
  });

/** Every criterion with something to show for it. PHP sends no evidence as `[]`. */
export const evidenceOf = ({ work, published, evidence }) =>
  ((work ?? published?.detail)?.criteria ?? [])
    .map(({ criterion, code, label, manager, hr }) => ({
      criterion,
      code,
      label,
      figures: hr?.figures ?? manager?.figures ?? null,
      evidence: evidence?.[criterion] ?? [],
    }))
    .filter((row) => evidenceRows(row).length > 0);

/** Too few weights scored, and nothing published before: verifying it is its end (§23.11). */
export const passQuestion = ({ status, work, published }) => ({
  text:
    status === VERIFICATION && work && work.result == null && !published
      ? "الأوزان المُقيَّمة أقل من الحد: يُغلق التقييم بلا إصدار نتيجة."
      : "ينتقل التقييم إلى الخطوة التالية.",
  confirmButtonText: "اعتماد",
});

export const reasonProblem = (text, { min, max }) => {
  const length = String(text ?? "").trim().length;
  if (length === 0) return "السبب مطلوب.";
  if (length < min) return `اكتب ${min} أحرف على الأقل.`;
  return length > max ? `لا يزيد على ${max} حرف.` : null;
};

/**
 * Where an act that worked leaves its reader. A reviewer who passed or
 * returned one may not open it any more (§23.12): the re-read's refusal is
 * then no failure of the act. `status` is that refusal's, null when it read.
 */
export const afterAct = (status) => ([403, 404].includes(status) ? "leave" : "stay");

/** A refusal under a field is the reader's to correct; any other 422, and a 403, mean it moved on. */
export const refusalOf = (parsed) => {
  const status = parsed?.status;
  if (status === 403 || status === 404) return { reread: true, keepOpen: false };
  return { reread: status === 422 && !parsed?.errors, keepOpen: true };
};
