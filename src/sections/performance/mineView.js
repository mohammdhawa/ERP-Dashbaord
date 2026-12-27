// The employee's own results (API doc §23.15). Only what the server sends:
// the result and its band, or that none was issued; when it came out; their
// acknowledgement; their review request. Never a criterion, a score, a reason,
// a name, or that it is being worked on again. Pure, so `node --test` loads it.

const day = (iso) => (iso ? String(iso).slice(0, 10) : null);

const REVIEW_TEXT = (review) => {
  if (review?.state === "open") return "طلب المراجعة قيد النظر";
  if (review?.state === "closed") return review.changed ? "أُغلق الطلب: تغيّرت النتيجة" : "أُغلق الطلب: لم تتغيّر النتيجة";
  return null;
};

export const myRowView = (row) => {
  if (!row?.issued) {
    return {
      id: row?.id,
      quarter: row?.cycle?.label ?? "",
      issued: false,
      result: row?.message ?? "لم يصدر تقييم عن هذا الربع.",
      band: null,
      outDate: null,
      acknowledged: null,
      canAcknowledge: false,
      canRequest: false,
      requestUntil: null,
      reviewText: null,
    };
  }
  return {
    id: row.id,
    quarter: row.cycle?.label ?? "",
    issued: true,
    result: row.result,
    band: row.band_label ?? null,
    outDate: day(row.published_at),
    acknowledged: day(row.acknowledged_at),
    canAcknowledge: !row.acknowledged_at,
    canRequest: Boolean(row.review?.can_request),
    requestUntil: row.review?.until ?? null,
    reviewText: REVIEW_TEXT(row.review),
  };
};

export const reviewProblems = (reason) => {
  const text = String(reason ?? "").trim();
  if (text.length < 10) return "اكتب سبباً من 10 أحرف على الأقل.";
  if (text.length > 2000) return "لا يزيد السبب على 2000 حرف.";
  return null;
};
