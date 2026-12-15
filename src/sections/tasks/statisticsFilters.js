// HR's task statistics: the period, the unit and the name, as the screen holds
// them, its address and the request (backend API doc §22.12). The period's
// rules are the monthly attendance report's (`monthlyProblem`). Pure.
import { capSearch, isPositiveId } from "../../utils/filterValues.js";
import { defaultMonthlyFilters, monthlyFiltersFromSearch } from "../attendance/monthlyFilters.js";

const KEYS = ["mode", "month", "year", "from", "to", "department_id", "search"];
const own = (filters) => Object.fromEntries(KEYS.map((key) => [key, filters[key]]));

export const defaultStatisticsFilters = (now = new Date()) => own(defaultMonthlyFilters(now));

export const statisticsFiltersFromSearch = (get, now = new Date()) =>
  own(monthlyFiltersFromSearch(get, defaultMonthlyFilters(now)));

// The active mode's dates only: the server lets a range win over a month.
export const toStatisticsParams = (filters) => {
  const params =
    filters.mode === "range"
      ? { from: filters.from, to: filters.to }
      : { month: filters.month, year: filters.year };
  if (isPositiveId(filters.department_id)) params.department_id = String(filters.department_id);
  const search = capSearch(filters.search);
  if (search) params.search = search;
  return params;
};

export const statisticsSearch = (filters, defaults) => {
  const search = new URLSearchParams();
  for (const key of KEYS) if (filters[key] !== defaults[key]) search.set(key, filters[key]);
  return search;
};

// One decimal at most, as the server rounds it; null when nothing is counted.
export const rateText = (row) => (row?.on_time_rate == null ? "—" : `${row.on_time_rate}%`);
