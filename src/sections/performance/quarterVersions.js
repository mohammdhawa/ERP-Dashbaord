// Versions by quarter, shared by weights and rules (API doc §23.4, §23.5): one
// holds from a quarter's first day until the next; once a cycle that may use
// it has started entry it is locked. Pure, so `node --test` loads it.
import { quarterLabel } from "../../data/performanceEnums.js";

export const LOCKED = "بدأ إدخال دورة تعتمد هذه القيم، فلا تُعدَّل.";

export const versionLabel = (version) => {
  const from = version?.effective_from ?? "";
  if (from.startsWith("2000-01-01")) return "منذ البداية";
  const [year, month] = from.split("-").map(Number);
  return `من ${quarterLabel(year, Math.floor((month - 1) / 3) + 1)}`;
};

/** What may be done to a version; the first one (oldest) is never deleted. */
export const versionActions = (version, { isFirst } = {}) => ({
  edit: Boolean(version?.editable),
  remove: Boolean(version?.editable) && !isFirst,
  locked: version?.editable ? null : LOCKED,
});
