// One record's own page (API doc §8.10): what has happened to it, and its
// correction once it is closed. Pure.
import { asksOf } from "./separationForm.js";
import { unitText } from "./separationText.js";

const CLOSED = 3;
const REFUSED = 4;
const CANCELLED = 5;

/**
 * Who takes the unit: chosen until the service has ended, then as it went; null
 * where nobody does. At closing it is the unit they had then, which they may
 * have come to manage after this was recorded.
 */
export const unitLine = ({ state, unit, handover }) => {
  if ([REFUSED, CANCELLED].includes(state.value)) return null;
  if (state.value === CLOSED) {
    // Completed for someone long gone: no list was written, the unit moved then.
    const gone = handover ? handover.unit : unit && { name: unit.name, manager_name: unit.next_manager?.full_name };
    return unitText(gone, unit?.next_manager) ?? (unit && `تغيّر مدير «${unit.name}» قبل انتهاء الخدمة.`);
  }
  if (!unit) return null;
  return unit.next_manager ? `«${unit.name}»: يتسلّمها ${unit.next_manager.full_name}` : `«${unit.name}»: تبقى شاغرة`;
};

/** Only what happened, in order. The page adds nothing of its own. */
export const historyOf = (record) => {
  const state = record.state.value;
  const entry = (key, label, { at = null, by = null, text = null } = {}) => ({ key, label, at, by, text });
  return [
    entry("recorded", "سُجّل", { at: record.recorded_at, by: record.recorded_by }),
    record.approved_at && entry("approved", "اعتُمد", { at: record.approved_at, by: record.decided_by }),
    state === REFUSED && entry("refused", "رُفض", { by: record.decided_by, text: record.refusal_note }),
    state === CANCELLED && entry("cancelled", "أُلغي", { by: record.cancelled_by, text: record.cancel_reason }),
    record.closed_at && entry("closed", "أُغلق", { at: record.closed_at }),
    record.returned_on && entry("returned", "عاد إلى العمل", { at: record.returned_on }),
  ].filter(Boolean);
};

export const editForm = (record) => ({
  reason: String(record.reason.value),
  company: record.company ?? "",
  explanation: record.explanation ?? "",
  last_day: record.last_day,
  note: record.note ?? "",
});

/** What changed, and what a new reason asks for; what is not sent stays. */
export const toCorrection = (form, start, reasons) => {
  const asks = asksOf(reasons, form.reason);
  const changed = (key) => form[key].trim() !== start[key].trim();
  return {
    ...(changed("reason") ? { reason: Number(form.reason) } : {}),
    ...(asks && (changed("reason") || changed(asks)) ? { [asks]: form[asks].trim() } : {}),
    ...(changed("last_day") ? { last_day: form.last_day } : {}),
    ...(changed("note") ? { note: form.note.trim() || null } : {}),
  };
};
