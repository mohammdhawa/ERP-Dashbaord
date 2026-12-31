// «إنهاء الخدمة» (API doc §8.10): its tab and filters, kept in the address so
// Back from a record returns to the same list. Pure.
import { isPositiveId, isRealDate } from "../../../utils/filterValues.js";
import { pageOf, termOf } from "../../performance/listQuery.js";
import { isDate } from "../contracts/contractDates.js";

export const PER_PAGE = 15;

// Refused and cancelled ones are read on the employee's file (design §13).
export const SEPARATION_TABS = [
  { key: "pending", label: "بانتظار الاعتماد", none: "لا طلبات تنتظر الاعتماد." },
  { key: "approved", label: "معتمد", none: "لا أحد يقترب آخر يوم عمل له." },
  { key: "closed", label: "مغلق", none: "لم تُغلق خدمة أحد بعد." },
  { key: "unrecorded", label: "بلا سبب مسجَّل", none: "لكل من ترك العمل سبب مسجَّل." },
];

const FIRST = SEPARATION_TABS[0].key;
const KEYS = ["reason", "department_id", "from", "to", "search"];

/** Whoever has no reason on record is not looked for by one. */
const filtersOf = (tab) => (tab === "unrecorded" ? KEYS.filter((key) => key !== "reason") : KEYS);

/** `get(key)` reads one query value. What the server would refuse is dropped. */
export const separationsQuery = (get) => {
  const tab = SEPARATION_TABS.some(({ key }) => key === get("tab")) ? get("tab") : FIRST;
  const id = (key) => (isPositiveId(get(key)) ? String(get(key)) : "");
  const day = (key) => (isDate(get(key)) && isRealDate(get(key)) ? get(key) : "");
  const asked = { reason: id("reason"), department_id: id("department_id"), from: day("from"), to: day("to"), search: termOf(get("search")) };
  const kept = filtersOf(tab);
  return { tab, ...Object.fromEntries(KEYS.map((key) => [key, kept.includes(key) ? asked[key] : ""])), page: pageOf(get("page")) };
};

const set = (query) => Object.fromEntries(filtersOf(query.tab).filter((key) => query[key] !== "").map((key) => [key, query[key]]));

export const separationsSearch = (query) =>
  new URLSearchParams({
    ...(query.tab === FIRST ? {} : { tab: query.tab }),
    ...set(query),
    ...(query.page > 1 ? { page: String(query.page) } : {}),
  });

export const separationsParams = (query) => ({ state: query.tab, ...set(query), page: query.page, per_page: PER_PAGE });

/** A tab's count, or null where it would mislead: under a reason, nobody has none. */
export const countOf = (counts, tab, query) => (!counts || (tab === "unrecorded" && query.reason) ? null : counts[tab]);

/** Whether a filter, and not the list itself, may be why nothing shows. */
export const isFiltered = (query) => Object.keys(set(query)).length > 0;

export const changed = (query, patch) => ({ ...query, page: 1, ...patch });

/**
 * The rows of this tab, each with a key of its own: someone who left with no
 * reason on record has no record to go by. A change of tab is drawn once
 * before its rows are asked for, with the last tab's still held.
 */
export const rowsOf = (rows, tab) =>
  rows
    .filter(({ id }) => (id === null) === (tab === "unrecorded"))
    .map((row) => ({ ...row, id: row.id ?? `employee-${row.employee.id}` }));
