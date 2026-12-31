// The form that records the end of a service, or the reason of someone who left
// before this (API doc §8.10). Pure.
import { isDate } from "../contracts/contractDates.js";

export const startForm = ({ last_day = "" }) => ({
  reason: "",
  company: "",
  explanation: "",
  last_day: last_day ?? "",
  note: "",
  next_manager_id: "",
  leave_vacant: false,
});

const reasonOf = (reasons, reason) => reasons.find(({ value }) => String(value) === String(reason));

/** The field a reason cannot do without. */
export const asksOf = (reasons, reason) => reasonOf(reasons, reason)?.asks ?? null;

export const unitProblem = ({ next_manager_id, leave_vacant }) =>
  next_manager_id || leave_vacant ? null : "اختر المدير الجديد، أو أن تبقى الوحدة شاغرة.";

/** One or the other, never both. */
export const unitBody = ({ next_manager_id, leave_vacant }) =>
  leave_vacant ? { leave_vacant: true } : { next_manager_id: Number(next_manager_id) };

const dayProblem = (day, { hasLeft, today }) => {
  if (!day) return "آخر يوم عمل مطلوب.";
  if (!isDate(day)) return "آخر يوم عمل غير صالح.";
  return hasLeft && day > today ? "انتهت الخدمة، فلا يكون آخر يوم عمل في المستقبل." : null;
};

const kept = (problems) => Object.fromEntries(Object.entries(problems).filter(([, message]) => message));

/** What is said of a leaving, whether recorded or corrected. */
export const detailProblems = (form, { reasons, hasLeft, today }) => {
  const asks = asksOf(reasons, form.reason);
  return kept({
    reason: form.reason === "" && "سبب إنهاء الخدمة مطلوب.",
    company: asks === "company" && !form.company.trim() && "اسم الشركة التي يُنقل إليها مطلوب.",
    explanation: asks === "explanation" && !form.explanation.trim() && "اكتب السبب.",
    last_day: dayProblem(form.last_day, { hasLeft, today }),
  });
};

export const formProblems = (form, { reasons, unit, completes, today }) => ({
  ...detailProblems(form, { reasons, hasLeft: completes, today }),
  ...kept({ next_manager_id: unit && unitProblem(form) }),
});

/** What is on the screen, and nothing typed for a question no longer asked. */
export const toBody = (form, { reasons, unit }) => {
  const asks = asksOf(reasons, form.reason);
  const note = form.note.trim();
  return {
    reason: Number(form.reason),
    ...(asks ? { [asks]: form[asks].trim() } : {}),
    last_day: form.last_day,
    ...(note ? { note } : {}),
    ...(unit ? unitBody(form) : {}),
  };
};

/**
 * What saving will do, said before it is done: a service whose last day is
 * over, and which nobody has to approve, ends there and then. `isGeneralManager`
 * is null when it could not be read: then neither is promised.
 */
export const outcomeOf = (form, { reasons, completes, today, isGeneralManager }) => {
  const reason = reasonOf(reasons, form.reason);
  if (!reason || !isDate(form.last_day)) return null;
  if (completes) return "completes";
  const over = form.last_day < today;
  if (reason.needs_approval && isGeneralManager === null) return over ? "unsure_late" : "unsure";
  if (reason.needs_approval && !isGeneralManager) return over ? "asks_late" : "asks";
  return over ? "ends_now" : "approved";
};
