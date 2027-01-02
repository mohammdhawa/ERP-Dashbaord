// «الطلبات الإدارية» (API doc §24.5): its tab and filters, kept in the address
// so Back from a request returns to the same list. Pure.
import { isPositiveId } from "../../../utils/filterValues.js";
import { pageOf, termOf } from "../../performance/listQuery.js";

export const PER_PAGE = 15;

export const REQUEST_TABS = [
  { key: "pending", label: "قيد الاعتماد", none: "لا طلبات تنتظر قراراً." },
  { key: "approved", label: "معتمدة", none: "لا طلبات معتمدة." },
  { key: "rejected", label: "مرفوضة", none: "لا طلبات مرفوضة." },
  { key: "withdrawn", label: "مسحوبة", none: "لا طلبات مسحوبة." },
];

const FIRST = REQUEST_TABS[0].key;
const KEYS = ["type_id", "department_id", "with_hr", "search"];

/** What was decided is with nobody: only those waiting are looked for with HR's manager. */
const filtersOf = (tab) => (tab === FIRST ? KEYS : KEYS.filter((key) => key !== "with_hr"));

/** `get(key)` reads one query value. What the server would refuse is dropped. */
export const requestsQuery = (get) => {
  const id = (key) => (isPositiveId(get(key)) ? String(get(key)) : "");
  const tab = REQUEST_TABS.some(({ key }) => key === get("tab")) ? get("tab") : FIRST;
  return {
    tab,
    type_id: id("type_id"),
    department_id: id("department_id"),
    with_hr: get("with_hr") === "1" && filtersOf(tab).includes("with_hr") ? "1" : "",
    search: termOf(get("search")),
    page: pageOf(get("page")),
  };
};

const set = (query) => Object.fromEntries(filtersOf(query.tab).filter((key) => query[key] !== "").map((key) => [key, query[key]]));

export const requestsSearch = (query) =>
  new URLSearchParams({
    ...(query.tab === FIRST ? {} : { tab: query.tab }),
    ...set(query),
    ...(query.page > 1 ? { page: String(query.page) } : {}),
  });

export const requestsParams = (query) => ({
  state: query.tab,
  ...set(query),
  ...(query.with_hr ? { with_hr: 1 } : {}),
  page: query.page,
  per_page: PER_PAGE,
});

/** A tab's count, or null where it would mislead: the other tabs drop `with_hr`. */
export const countOf = (counts, tab, query) => (!counts || (query.with_hr && tab !== FIRST) ? null : counts[tab]);

/** Whether a filter, and not the list itself, may be why nothing shows. */
export const isFiltered = (query) => Object.keys(set(query)).length > 0;

export const changed = (query, patch) => ({ ...query, page: 1, ...patch });
