// «العقود» (API doc §8.9): its tab and filters, kept in the address so Back
// from a record returns to the same list. Pure.
import { isPositiveId } from "../../../utils/filterValues.js";
import { pageOf, termOf } from "../../performance/listQuery.js";

export const PER_PAGE = 15;

export const CONTRACT_TABS = [
  { key: "ending", label: "تنتهي قريباً", none: "لا عقود تنتهي قريباً." },
  { key: "ended", label: "منتهية", none: "لا عقود منتهية." },
  { key: "missing", label: "بلا عقد", none: "لكل موظف يحتاج عقداً عقد مسجَّل." },
  { key: "all", label: "الكل", none: "لا أحد هنا." },
];

const FIRST = CONTRACT_TABS[0].key;
const KEYS = ["department_id", "kind", "without_copy", "search"];

/** Whoever has no contract has no kind and no copy to go by. */
const filtersOf = (tab) => (tab === "missing" ? ["department_id", "search"] : KEYS);

/** `get(key)` reads one query value. What the server would refuse is dropped. */
export const contractsQuery = (get) => {
  const tab = CONTRACT_TABS.some(({ key }) => key === get("tab")) ? get("tab") : FIRST;
  const id = (key) => (isPositiveId(get(key)) ? String(get(key)) : "");
  const asked = {
    department_id: id("department_id"),
    kind: id("kind"),
    without_copy: get("without_copy") === "1" ? "1" : "",
    search: termOf(get("search")),
  };
  const kept = filtersOf(tab);
  return { tab, ...Object.fromEntries(KEYS.map((key) => [key, kept.includes(key) ? asked[key] : ""])), page: pageOf(get("page")) };
};

const set = (query) => Object.fromEntries(filtersOf(query.tab).filter((key) => query[key] !== "").map((key) => [key, query[key]]));

export const contractsSearch = (query) =>
  new URLSearchParams({
    ...(query.tab === FIRST ? {} : { tab: query.tab }),
    ...set(query),
    ...(query.page > 1 ? { page: String(query.page) } : {}),
  });

export const contractsParams = (query) => ({
  ...(query.tab === "all" ? {} : { state: query.tab }),
  ...set(query),
  ...(query.without_copy ? { without_copy: 1 } : {}),
  page: query.page,
  per_page: PER_PAGE,
});

/**
 * A tab's count, or null where it would mislead: a kind or a missing copy
 * leaves out whoever has no contract, and «بلا عقد» itself drops both.
 */
export const countOf = (counts, tab, query) =>
  !counts || (tab === "missing" && (query.kind || query.without_copy)) ? null : counts[tab];

/** Whether a filter, and not the list itself, may be why nothing shows. */
export const isFiltered = (query) => Object.keys(set(query)).length > 0;

export const changed = (query, patch) => ({ ...query, page: 1, ...patch });
