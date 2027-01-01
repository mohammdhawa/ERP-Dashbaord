// What is said of the end of someone's service (API doc §8.10). Pure.
import { addDays, addMonths, counted, daysAfter, daysBetween, daysText } from "../contracts/contractDates.js";

const TASKS = ["مهمة واحدة", "مهمتان", "مهام", "مهمة", "مهمة"];
const APPROVALS = ["موافقة واحدة", "موافقتان", "موافقات", "موافقة", "موافقة"];
const DOCUMENTS = ["مستند واحد", "مستندان", "مستندات", "مستنداً", "مستند"];
const EVALUATIONS = ["تقييم واحد", "تقييمان", "تقييمات", "تقييماً", "تقييم"];
const REQUESTS = ["طلب واحد", "طلبان", "طلبات", "طلباً", "طلب"];

/** The last day by `days_left`: 0 on the day, negative once it is over. */
export const lastDayText = (days) => {
  if (days == null) return null;
  if (days === 0) return "اليوم";
  if (days === 1) return "غداً";
  if (days === -1) return "أمس";
  return days > 0 ? `بعد ${daysAfter(days)}` : `منذ ${daysAfter(-days)}`;
};

/** What somebody has to see to, in one line of the list. */
export const openText = (open) => {
  if (!open) return null;
  const said = [
    [open.tasks, TASKS],
    [open.approvals, APPROVALS],
    [open.documents, DOCUMENTS],
    [open.evaluations, EVALUATIONS],
  ].filter(([n]) => n > 0);
  return said.length ? said.map(([n, words]) => counted(n, words)).join("، ") : "لا شيء";
};

const REASSIGN = "يُعاد إسنادها إلى غيره.";
const CLOSES = "تُغلق وحدها عند انتهاء الخدمة.";

/** The handover list, line by line, without what is not there. */
export const handoverLines = ({ tasks, series, approvals, documents, evaluations, own_requests, leave_after, leave_left }) =>
  [
    { key: "tasks", n: tasks.count, words: TASKS, label: "مهام مفتوحة مسندة إليه", todo: "يلغيها مديره ويسندها إلى غيره.", titles: tasks.titles },
    { key: "approvals", n: approvals, words: APPROVALS, label: "موافقات تنتظر قراره", todo: REASSIGN },
    { key: "documents", n: documents, words: DOCUMENTS, label: "مستندات تنتظر توقيعه", todo: REASSIGN },
    {
      key: "evaluations",
      n: evaluations,
      words: EVALUATIONS,
      label: "تقييمات لم يُدخلها بعد",
      todo: "يُدخلها قبل آخر يوم، أو يُدخلها المدير الأعلى بعد الموعد.",
    },
    { key: "series", n: series, words: TASKS, label: "مهام متكررة مسندة إليه", todo: "تتوقف وحدها." },
    { key: "leaves", n: own_requests.leaves, words: REQUESTS, label: "طلبات إجازة له بلا قرار", todo: CLOSES },
    { key: "swaps", n: own_requests.swaps, words: REQUESTS, label: "طلبات تبديل له بلا قرار", todo: CLOSES },
    { key: "requests", n: own_requests.requests, words: REQUESTS, label: "طلبات إدارية له بلا قرار", todo: CLOSES },
    { key: "leave_after", n: leave_after.length, label: "إجازات معتمدة بعد آخر يوم", todo: "لا شيء مطلوب.", dates: leave_after },
    { key: "leave_left", n: leave_left, label: "بقي من إجازات السنة", todo: "تسوّيه الموارد البشرية." },
  ]
    .filter(({ n }) => n > 0)
    .map(({ n, words, ...line }) => ({
      ...line,
      value: line.key === "leave_left" ? daysText(n) : words ? counted(n, words) : null,
    }));

/**
 * Who has the unit since the service ended: `unit` as written at closing, and
 * `chosen` the manager the record names, who may not have been able to take it.
 */
export const unitText = (unit, chosen) => {
  if (!unit) return null;
  if (unit.manager_name) return `تسلّم «${unit.name}»: ${unit.manager_name}`;
  if (!unit.unavailable) return `بقيت «${unit.name}» شاغرة.`;
  return `«${unit.name}» بلا مدير${chosen ? `: تعذّر تسليمها إلى ${chosen.full_name}` : ""}.`;
};

const YEAR = ["سنة واحدة", "سنتان", "سنوات", "سنة", "سنة"];
const MONTH = ["شهر واحد", "شهران", "أشهر", "شهراً", "شهر"];
const DAY = ["يوم واحد", "يومان", "أيام", "يوماً", "يوم"];

/** How long a period of work was: its last day was worked, so it counts. */
export const workedText = (from, to) => {
  const after = addDays(to, 1);
  let months = 0;
  while (addMonths(from, months + 1) <= after) months += 1;
  const parts = [
    [Math.floor(months / 12), YEAR],
    [months % 12, MONTH],
    [daysBetween(addMonths(from, months), after), DAY],
  ];
  return parts
    .filter(([n]) => n > 0)
    .map(([n, forms]) => counted(n, forms))
    .join(" و");
};
