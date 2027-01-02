// The employees list's filters and its query (API doc §8.1), kept apart from
// the screen and the action so that what an address may ask is testable under
// plain Node. An unknown value or sort is a 422, so neither is ever sent.
import {
  ACTIVITY_TYPE_OPTIONS,
  EMPLOYED,
  EMPLOYMENT_TYPE_OPTIONS,
  STATUS_FILTER_OPTIONS,
} from "../../data/hrEnums.js";
import { capSearch, isPositiveId, isRealDate } from "../../utils/filterValues.js";

// Sort keys the server accepts, each optionally prefixed with `-` for
// descending. `full_name` is NOT here: it is a computed accessor with no
// column to sort on, and sending it is a 422.
export const EMPLOYEE_SORT_KEYS = Object.freeze([
  "employee_number",
  "first_name",
  "last_name",
  "hire_date",
  "created_at",
]);

export const isValidEmployeeSort = (sort) => {
  if (!sort) return false;
  return EMPLOYEE_SORT_KEYS.includes(
    sort.startsWith("-") ? sort.slice(1) : sort
  );
};

// `unit_only` leaves out what is under the chosen unit, which the list takes in
// otherwise, as every other list does.
export const EMPTY_EMPLOYEE_FILTERS = Object.freeze({
  status: "",
  department_id: "",
  unit_only: "",
  job_title_id: "",
  employment_type: "",
  activity_type: "",
  hired_from: "",
  hired_to: "",
  search: "",
  sort: "",
});

const oneOf = (options) => (value) => options.some((o) => String(o.value) === value);

/**
 * Filters from the address, `get(key)` reading one value. What the server would
 * refuse is dropped; `activity_type` too, for whoever may not see pay (`salary`).
 */
export const employeeFiltersFromSearch = (get, { salary = false } = {}) => {
  const out = { ...EMPTY_EMPLOYEE_FILTERS };
  const pick = (key, ok) => {
    const value = get(key);
    if (value != null && value !== "" && ok(value)) out[key] = value;
  };
  pick("status", oneOf(STATUS_FILTER_OPTIONS));
  pick("department_id", isPositiveId);
  pick("unit_only", (value) => value === "1" && out.department_id !== "");
  pick("job_title_id", isPositiveId);
  pick("employment_type", oneOf(EMPLOYMENT_TYPE_OPTIONS));
  pick("activity_type", (value) => salary && oneOf(ACTIVITY_TYPE_OPTIONS)(value));
  pick("hired_from", isRealDate);
  pick("hired_to", isRealDate);
  pick("search", () => true);
  pick("sort", isValidEmployeeSort);
  return out;
};

/** Why the filters cannot be asked for, or null. */
export const employeeFiltersProblem = ({ hired_from, hired_to }) =>
  hired_from && hired_to && hired_to < hired_from
    ? "تاريخ التعيين (إلى) يجب أن يكون بعد (من) أو مساوياً له."
    : null;

/** GET /hr/employees. An empty filter is left out, never sent blank. */
export const buildEmployeesParams = (page, perPage, filters = {}) => {
  const params = { page, per_page: perPage };
  const { status, hired_from, hired_to, sort } = filters;

  if (status === EMPLOYED) params.employed = 1;
  else if (status !== "" && status != null) params.status = Number(status);
  if (isPositiveId(filters.department_id)) {
    params.department_id = Number(filters.department_id);
    if (!filters.unit_only) params.with_sub_units = 1;
  }
  if (isPositiveId(filters.job_title_id)) params.job_title_id = Number(filters.job_title_id);
  for (const key of ["employment_type", "activity_type"]) {
    if (filters[key] !== "" && filters[key] != null) params[key] = Number(filters[key]);
  }
  if (isRealDate(hired_from)) params.hired_from = hired_from;
  if (isRealDate(hired_to)) params.hired_to = hired_to;
  const search = capSearch(filters.search);
  if (search !== "") params.search = search;
  if (isValidEmployeeSort(sort)) params.sort = sort;

  return params;
};
