// المدير العام's batches in words (API doc §23.13). Pure, so `node --test`
// loads it.
import { BAND_LABELS } from "../../data/performanceEnums.js";

export const canApprove = (batch) => batch?.ready === true;

export const readyText = (batch) => {
  if (canApprove(batch)) return "جاهزة";
  return batch.pending > 0 ? `بقي ${batch.pending}` : "لا شيء بانتظار الاعتماد";
};

export const bandRows = ({ bands, previous_bands: previous }) =>
  Object.entries(BAND_LABELS).map(([band, label]) => ({
    band: Number(band),
    label,
    now: bands?.[band] ?? 0,
    before: previous?.[band] ?? 0,
  }));

/** What the approval will do, counted from the batch as it is shown. */
export const approvalQuestion = ({ evaluations }) => {
  const issued = evaluations.filter((row) => row.will_be_issued).length;
  const closed = evaluations.length - issued;
  return [
    issued > 0 && `يُنشر ${issued} تقييماً.`,
    closed > 0 && `${issued > 0 ? "و" : ""}يُغلق ${closed} بلا إصدار نتيجة.`,
  ]
    .filter(Boolean)
    .join(" ");
};
