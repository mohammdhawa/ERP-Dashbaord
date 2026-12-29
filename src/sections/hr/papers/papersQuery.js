// «أوراق الموظفين» (API doc §8.7, §8.8): its tab and filters, kept in the
// address so Back from a record returns to the same list. Pure.
import { isPositiveId } from "../../../utils/filterValues.js";
import { pageOf } from "../../performance/listQuery.js";

export const PER_PAGE = 15;

export const PAPER_TABS = [
  { key: "review", label: "تنتظر المراجعة" },
  { key: "status", label: "ناقصة ومنتهية" },
  { key: "required", label: "الأوراق المطلوبة" },
];

/** What a row of «ناقصة ومنتهية» may hold, as the server names it. */
export const PAPER_STATES = [
  { value: "missing", label: "ناقصة" },
  { value: "waiting", label: "قيد المراجعة" },
  { value: "expired", label: "منتهية" },
  { value: "expiring", label: "تقترب من الانتهاء" },
];

const FILTERS = {
  review: ["department_id", "type", "employee_id"],
  status: ["department_id", "type", "state"],
  required: [],
};
const KEYS = ["department_id", "type", "employee_id", "state"];

/** `get(key)` reads one query value. What the server would refuse is dropped. */
export const papersQuery = (get) => {
  const id = (key) => (isPositiveId(get(key)) ? String(get(key)) : "");
  return {
    tab: PAPER_TABS.some(({ key }) => key === get("tab")) ? get("tab") : "review",
    department_id: id("department_id"),
    type: id("type"),
    employee_id: id("employee_id"),
    state: PAPER_STATES.some(({ value }) => value === get("state")) ? get("state") : "",
    page: pageOf(get("page")),
  };
};

const pick = (query, keys) => Object.fromEntries(keys.filter((key) => query[key] !== "").map((key) => [key, query[key]]));

export const papersSearch = (query) =>
  new URLSearchParams({
    ...(query.tab === "review" ? {} : { tab: query.tab }),
    ...pick(query, KEYS),
    ...(query.page > 1 ? { page: String(query.page) } : {}),
  });

export const papersParams = (query) => ({ ...pick(query, FILTERS[query.tab]), page: query.page, per_page: PER_PAGE });

/** Whether a filter, and not the list itself, may be why nothing shows. */
export const isFiltered = (query) => FILTERS[query.tab].some((key) => query[key] !== "");

export const changed = (query, patch) => ({ ...query, page: 1, ...patch });
