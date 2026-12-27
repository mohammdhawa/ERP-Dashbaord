// «بانتظار قراري» and «تقييمات وحدتي» (API doc §23.8): their filters, kept in
// the address so Back from an evaluation returns to the same list, and how a
// row's result reads. Pure, so `node --test` loads it.
import { isPositiveId } from "../../utils/filterValues.js";
import { BAND_LABELS, EVALUATION_STATUS_LABELS } from "../../data/performanceEnums.js";

const PER_PAGE = 25;
const MAX_SEARCH = 100;
const KEYS = ["cycle_id", "division_id", "status", "search"];

export const pageOf = (value) => Math.max(Math.trunc(Number(value)) || 1, 1);
export const termOf = (value) => String(value ?? "").trim().slice(0, MAX_SEARCH);

/** `get(key)` reads one query value. What the server would refuse is dropped. */
export const queryFromSearch = (get, view) => {
  const id = (key) => (isPositiveId(get(key)) ? String(get(key)) : "");
  const status = String(get("status") ?? "");
  return {
    cycle_id: id("cycle_id"),
    division_id: id("division_id"),
    status: view === "unit" && status in EVALUATION_STATUS_LABELS ? status : "",
    search: termOf(get("search")),
    page: pageOf(get("page")),
  };
};

const set = (query) => Object.fromEntries(KEYS.filter((key) => query[key] !== "").map((key) => [key, query[key]]));

export const searchOf = (query) => new URLSearchParams({ ...set(query), ...(query.page > 1 ? { page: String(query.page) } : {}) });

export const paramsOf = (view, query) => ({ view, ...set(query), page: query.page, per_page: PER_PAGE });

/** Whether a filter, and not the list itself, may be why nothing shows. */
export const isFiltered = (query) => KEYS.some((key) => query[key] !== "");

/**
 * The page to go to when an act emptied the one asked for: the list's last,
 * always an earlier one; null when the page stands.
 */
export const pageInstead = ({ page, rows, meta }) =>
  rows.length === 0 && page > 1 ? Math.max(1, Math.min(page - 1, meta?.last_page || 1)) : null;

export const changed = (query, patch) => ({
  ...query,
  page: 1,
  ...("cycle_id" in patch ? { division_id: "" } : {}),
  ...patch,
});

export const resultText = ({ result, band }) => (result == null ? "—" : [result, BAND_LABELS[band]].filter(Boolean).join(" · "));
