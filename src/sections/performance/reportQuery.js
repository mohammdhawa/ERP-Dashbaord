// «تقارير الأداء» (API doc §23.18): its tab, period and unit as the address
// holds them, what its pickers offer, and units as a tree. Pure, so
// `node --test` loads it.
import { isPositiveId } from "../../utils/filterValues.js";
import { QUARTERS } from "../../data/performanceEnums.js";

export const FIRST_YEAR = 2026;
const LAST_YEAR = 2100;
const MOST_YEARS = 5;

export const REPORT_TABS = Object.freeze([
  { key: "company", label: "الإجمالي" },
  { key: "units", label: "الوحدات" },
  { key: "top", label: "المتميزون" },
  { key: "attendance", label: "الحضور" },
  { key: "tasks", label: "المهام" },
  { key: "training", label: "الاحتياجات التدريبية" },
]);

const isYear = (value) => /^\d{4}$/.test(value) && Number(value) >= FIRST_YEAR && Number(value) <= LAST_YEAR;

/** `get(key)` reads one address value. What the server would refuse is dropped. */
export const reportQuery = (get) => {
  const read = (key) => String(get(key) ?? "");
  const year = isYear(read("year")) ? read("year") : "";
  return {
    tab: REPORT_TABS.some(({ key }) => key === read("tab")) ? read("tab") : "company",
    year,
    quarter: year && /^[1-4]$/.test(read("quarter")) ? read("quarter") : "",
    department_id: isPositiveId(read("department_id")) ? read("department_id") : "",
  };
};

const chosen = (values) => Object.fromEntries(Object.entries(values).filter(([, value]) => value !== ""));

export const reportSearch = ({ tab, year, quarter, department_id }) =>
  new URLSearchParams(chosen({ tab: tab === "company" ? "" : tab, year, quarter, department_id }));

/** A unit's page and a person's, under the app's base. */
export const unitPath = (id, { year, quarter }) =>
  `performance/reports/units/${id}?${reportSearch({ tab: "company", year, quarter, department_id: "" })}`;

export const personPath = (id, year) => `performance/reports/people/${id}?year=${year}`;

/** The newest quarter with something closed; with none closed, the newest. */
export const defaultPeriod = (quarters) => {
  const first = quarters.find(({ closed }) => closed) ?? quarters[0];
  return first ? { year: String(first.year), quarter: String(first.quarter) } : null;
};

/** The address's period, else the default. A year with no quarter is the whole of it. */
export const periodOf = ({ year, quarter }, quarters) => (year ? { year, quarter } : defaultPeriod(quarters));

export const periodParams = ({ year, quarter }, department_id = "") => chosen({ year, quarter, department_id });

export const yearOptions = (quarters, year) =>
  [...new Set([...quarters.map((q) => String(q.year)), year])].filter(Boolean).sort((a, b) => b - a);

const quartersOf = (quarters, year) => quarters.filter((q) => String(q.year) === year).map((q) => String(q.quarter));

export const quarterOptions = (quarters, { year, quarter }) => [
  { value: "", label: "السنة كاملة" },
  ...[...new Set([...quartersOf(quarters, year), quarter])]
    .filter(Boolean)
    .sort()
    .map((value) => ({ value, label: QUARTERS[Number(value) - 1].label })),
];

export const withYear = ({ quarter }, year, quarters) => ({
  year,
  quarter: quartersOf(quarters, year).includes(quarter) ? quarter : "",
});

/** «عبر الفترات»: the server's most, ending at this year. */
export const yearsWindow = (year) => ({
  from_year: Math.max(FIRST_YEAR, Number(year) - MOST_YEARS + 1),
  to_year: Number(year),
});

/** Each unit under its parent, siblings as given; one whose parent is not listed, at the top. */
export const treeRows = (rows, unitOf = (row) => row) => {
  const listed = new Set(rows.map((row) => unitOf(row).id));
  const under = new Map();
  for (const row of rows) {
    const { parent_id: parent } = unitOf(row);
    const key = listed.has(parent) ? parent : null;
    under.set(key, [...(under.get(key) ?? []), row]);
  }
  const walk = (parent, depth) =>
    (under.get(parent) ?? []).flatMap((row) => [{ row, depth }, ...walk(unitOf(row).id, depth + 1)]);
  return walk(null, 0);
};

/**
 * With a unit chosen, it and those under it. The report still lists the units
 * above, whose rows hold the chosen one's numbers and not their own.
 */
export const withinUnit = (rows, department_id, unitOf = (row) => row) => {
  const chosenId = Number(department_id);
  if (department_id === "" || !rows.some((row) => unitOf(row).id === chosenId)) return rows;
  const parents = new Map(rows.map((row) => [unitOf(row).id, unitOf(row).parent_id]));
  const isUnder = (id) => id === chosenId || (parents.has(id) && isUnder(parents.get(id)));
  return rows.filter((row) => isUnder(unitOf(row).id));
};

/**
 * The إدارات whose row is their own numbers: all of them for whoever reads from
 * the company's root down, even one that holds nobody today; else those among
 * the reader's units, and none once one unit is chosen.
 */
export const ownDivisions = (divisions, units, department_id) => {
  const isRead = ({ id }) => department_id === "" || String(id) === department_id;
  if (units.some((unit) => unit.parent_id === null && isRead(unit))) return divisions;
  if (department_id !== "") return [];
  const listed = new Set(units.map(({ id }) => id));
  return divisions.filter(({ division }) => !division || listed.has(division.id));
};

/** The unit picker's options. A chosen unit that is not the reader's to pick shows by its number. */
export const unitOptions = (units, department_id) => {
  const options = treeRows(units).map(({ row, depth }) => ({
    value: String(row.id),
    label: row.name,
    depth,
    dissolved: row.dissolved === true,
  }));
  return department_id === "" || options.some(({ value }) => value === department_id)
    ? options
    : [{ value: department_id, label: `وحدة #${department_id}`, depth: 0, dissolved: false }, ...options];
};
