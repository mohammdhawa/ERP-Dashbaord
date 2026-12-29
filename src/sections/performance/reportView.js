// The reports' and the board's figures as what to draw (API doc §23.18,
// §23.19). Nothing is averaged or banded here: only what the server sent is
// shown, and «—» for what it did not. Pure, so `node --test` loads it.
import { BAND_LABELS, CRITERIA, criterionCode } from "../../data/performanceEnums.js";
import { resultText } from "./listQuery.js";

export { rateText } from "../tasks/statisticsFilters.js";

export const ATTENDANCE_COLUMNS = Object.freeze([
  { key: "scheduled_days", label: "أيام العمل" },
  { key: "leave_days", label: "الإجازات" },
  { key: "absences", label: "الغياب" },
  { key: "late", label: "التأخر" },
  { key: "early", label: "الخروج المبكر" },
  { key: "missing_checkouts", label: "بلا تسجيل خروج" },
]);

const COUNTED = [
  { key: "counted", label: "المحسوبة" },
  { key: "on_time", label: "في موعدها" },
  { key: "late", label: "المتأخرة" },
  { key: "not_done", label: "غير المنجزة" },
];

export const TASK_COLUMNS = Object.freeze([...COUNTED, { key: "on_time_rate", label: "النسبة" }]);
export const BOARD_TASK_COLUMNS = Object.freeze([...COUNTED, { key: "upcoming", label: "لم يحن موعدها" }]);

export const NO_EVALUATIONS = "لا تقييمات في هذه الفترة.";

/** How a list of people opens: not narrowed, in the server's order. */
export const NO_VIEW = Object.freeze({ term: "", sort: "" });

export const shown = (value) => value ?? "—";

export const notIssued = ({ evaluated, issued, pending }) => evaluated - issued - pending;

/** The five bands; `share` only sizes the bar. */
export const bandSpread = (bands) => {
  const rows = Object.entries(BAND_LABELS).map(([band, label]) => ({ band: Number(band), label, count: bands?.[band] ?? 0 }));
  const all = rows.reduce((sum, { count }) => sum + count, 0);
  return rows.map((row) => ({ ...row, share: all === 0 ? 0 : (row.count / all) * 100 }));
};

export const criteriaRows = (criteria) =>
  Object.entries(CRITERIA).map(([criterion, label]) => ({
    criterion: Number(criterion),
    code: criterionCode(criterion),
    label,
    average: criteria?.[criterion] ?? null,
  }));

/** As HR's import compares names: أ إ آ, ة and ى are typed both ways. */
const plain = (text) =>
  String(text ?? "")
    .replace(/\u0640/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");

/** react-select's filter: by the label shown, not by the id behind it. */
export const optionMatches = ({ label }, term) => plain(label).includes(plain(term));

export const narrowed = (rows, term) => {
  const wanted = plain(term);
  return wanted === ""
    ? rows
    : rows.filter(({ employee }) => [employee?.full_name, employee?.employee_number].some((text) => plain(text).includes(wanted)));
};

const compare = (a, b) => (typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), "ar"));

/** `sort` as `SortableTh` gives it. What is missing comes last either way; ties keep the order given. */
export const sorted = (rows, sort, valueOf) => {
  if (!sort) return rows;
  const down = sort.startsWith("-");
  const key = down ? sort.slice(1) : sort;
  return [...rows].sort((a, b) => {
    const [x, y] = [valueOf(a, key), valueOf(b, key)];
    if (x == null || y == null) return (x == null) - (y == null);
    return down ? compare(y, x) : compare(x, y);
  });
};

export const ofQuarters = (n) => ({ 1: "من ربع واحد", 2: "من ربعين" }[n] ?? `من ${n} أرباع`);

const outcome = (quarter) => {
  if (quarter.state === "issued") return resultText(quarter);
  return ["لم يصدر", quarter.not_issued_reason?.label].filter(Boolean).join(": ");
};

/** A person's year, a column a quarter: one not issued keeps its own, with why. */
export const personColumns = ({ quarters }) =>
  quarters.map((quarter) => ({
    key: `${quarter.year}-${quarter.quarter}`,
    label: quarter.label,
    unit: quarter.unit,
    issued: quarter.state === "issued",
    result: outcome(quarter),
    scores: Object.fromEntries(quarter.criteria.map(({ criterion, score }) => [criterion, score])),
    attendance: quarter.attendance,
    tasks: quarter.tasks,
    training_need: quarter.training_need,
  }));

/** One request, whatever the order of its params. */
export const requestKey = (path, params = {}) => {
  const query = new URLSearchParams(Object.entries(params).sort(([a], [b]) => a.localeCompare(b))).toString();
  return query ? `${path}?${query}` : path;
};

/** An answer stands only under the request it was asked with. */
export const keptFor = (answer, key) => (answer?.key === key ? answer.data ?? null : null);
