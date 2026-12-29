// «لوحة الشهر» (API doc §23.19): its month and unit as the address holds them.
// Pure, so `node --test` loads it.
import { isPositiveId } from "../../utils/filterValues.js";
import { todayInDamascus } from "../attendance/recordFilters.js";
import { FIRST_YEAR } from "./reportQuery.js";

// As the server words it.
const NOT_STARTED = "لا تُعرض لوحة شهر لم يبدأ.";

const thisMonth = (now) => todayInDamascus(now).slice(0, 7);

const isMonth = (value, now) => {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return false;
  const year = value.slice(0, 4);
  return year >= String(FIRST_YEAR) && year <= thisMonth(now).slice(0, 4);
};

export const boardQuery = (get, now = new Date()) => {
  const month = String(get("month") ?? "");
  const unit = String(get("department_id") ?? "");
  return {
    month: isMonth(month, now) ? month : thisMonth(now),
    department_id: isPositiveId(unit) ? unit : "",
  };
};

export const boardSearch = ({ month, department_id }, now = new Date()) =>
  new URLSearchParams({
    ...(month === thisMonth(now) ? {} : { month }),
    ...(department_id ? { department_id } : {}),
  });

/** Why this month is not asked for, or null. */
export const boardProblem = (month, now = new Date()) => (month > thisMonth(now) ? NOT_STARTED : null);

export const boardYears = (now = new Date()) => {
  const last = Number(thisMonth(now).slice(0, 4));
  return Array.from({ length: Math.max(last - FIRST_YEAR + 1, 1) }, (_, i) => String(last - i));
};
