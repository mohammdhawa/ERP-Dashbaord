import test from "node:test";
import assert from "node:assert/strict";
import {
  defaultPeriod,
  ownDivisions,
  periodOf,
  periodParams,
  personPath,
  quarterOptions,
  reportQuery,
  reportSearch,
  treeRows,
  unitOptions,
  unitPath,
  withYear,
  withinUnit,
  yearOptions,
  yearsWindow,
} from "./reportQuery.js";

const Q = (year, quarter, closed) => ({ year, quarter, label: "", closed });
const from = (text) => {
  const s = new URLSearchParams(text);
  return (key) => s.get(key);
};

test("the page opens on the newest quarter with something closed", () => {
  assert.deepEqual(defaultPeriod([Q(2027, 2, false), Q(2027, 1, true), Q(2026, 4, true)]), { year: "2027", quarter: "1" });
  assert.deepEqual(defaultPeriod([Q(2027, 2, false), Q(2027, 1, false)]), { year: "2027", quarter: "2" });
});

test("no quarters means no default period", () => {
  assert.equal(defaultPeriod([]), null);
  assert.equal(periodOf(reportQuery(from("")), []), null);
});

test("a year alone in the address is the whole year", () => {
  assert.deepEqual(periodOf(reportQuery(from("year=2027")), [Q(2027, 1, true)]), { year: "2027", quarter: "" });
});

test("what makes no sense in the address is dropped", () => {
  assert.deepEqual(reportQuery(from("tab=x&year=1999&quarter=2&department_id=-3")), {
    tab: "company",
    year: "",
    quarter: "",
    department_id: "",
  });
  assert.equal(reportQuery(from("year=2027&quarter=7")).quarter, "");
});

test("the address and the query are each other's", () => {
  const query = { tab: "tasks", year: "2027", quarter: "2", department_id: "7" };
  assert.deepEqual(reportQuery(from(reportSearch(query).toString())), query);
  assert.equal(reportSearch({ tab: "company", year: "", quarter: "", department_id: "" }).toString(), "");
});

test("a request asks for a quarter and a unit only when they are chosen", () => {
  assert.deepEqual(periodParams({ year: "2027", quarter: "" }), { year: "2027" });
  assert.deepEqual(periodParams({ year: "2027", quarter: "1" }, "7"), { year: "2027", quarter: "1", department_id: "7" });
});

test("a unit's page opens on the period it was left on, a person's on the year", () => {
  assert.equal(unitPath(7, { year: "2027", quarter: "1" }), "performance/reports/units/7?year=2027&quarter=1");
  assert.equal(unitPath(7, { year: "2027", quarter: "" }), "performance/reports/units/7?year=2027");
  assert.equal(personPath(12, "2027"), "performance/reports/people/12?year=2027");
});

test("a period not among the choices still shows in its picker", () => {
  assert.deepEqual(yearOptions([Q(2027, 1, true)], "2026"), ["2027", "2026"]);
  const options = quarterOptions([Q(2027, 3, true), Q(2027, 1, true)], { year: "2027", quarter: "4" });
  assert.deepEqual(options.map((o) => o.value), ["", "1", "3", "4"]);
  assert.deepEqual(options.slice(0, 2).map((o) => o.label), ["السنة كاملة", "الربع الأول"]);
});

test("another year keeps the quarter only if it has it", () => {
  const quarters = [Q(2027, 1, true), Q(2026, 4, true), Q(2026, 1, true)];
  assert.deepEqual(withYear({ year: "2027", quarter: "1" }, "2026", quarters), { year: "2026", quarter: "1" });
  assert.deepEqual(withYear({ year: "2026", quarter: "4" }, "2027", quarters), { year: "2027", quarter: "" });
});

test("five years at most, and none before 2026", () => {
  assert.deepEqual(yearsWindow("2027"), { from_year: 2026, to_year: 2027 });
  assert.deepEqual(yearsWindow("2033"), { from_year: 2029, to_year: 2033 });
});

test("each unit stands under its parent", () => {
  const units = [
    { id: 1, parent_id: null },
    { id: 2, parent_id: 1 },
    { id: 3, parent_id: 1 },
    { id: 4, parent_id: 2 },
  ];
  assert.deepEqual(treeRows(units).map(({ row, depth }) => [row.id, depth]), [[1, 0], [2, 1], [4, 2], [3, 1]]);
});

test("a unit whose parent is not listed stands at the top", () => {
  assert.deepEqual(treeRows([{ id: 5, parent_id: 9 }]).map(({ row, depth }) => [row.id, depth]), [[5, 0]]);
});

test("a report's rows are ordered by the unit inside them", () => {
  const rows = [{ unit: { id: 1, parent_id: null } }, { unit: { id: 2, parent_id: 1 } }];
  assert.deepEqual(treeRows(rows, (row) => row.unit).map(({ row, depth }) => [row.unit.id, depth]), [[1, 0], [2, 1]]);
});

// Narrowed to one unit, the server still lists those above it, holding that
// unit's numbers under another's name.
test("with a unit chosen, no unit above it is shown", () => {
  const units = [
    { id: 1, parent_id: null },
    { id: 2, parent_id: 1 },
    { id: 3, parent_id: 1 },
    { id: 4, parent_id: 2 },
  ];
  const ids = (department_id) => withinUnit(units, department_id).map(({ id }) => id);
  assert.deepEqual(ids("2"), [2, 4]);
  assert.deepEqual(ids(""), [1, 2, 3, 4]);
  // The tree starts below the chosen unit: all of it is under it.
  assert.deepEqual(ids("9"), [1, 2, 3, 4]);
});

// An إدارة's row holds only the people read: a part of it is not its numbers.
test("an إدارة is shown only when its row is its own numbers", () => {
  const units = [{ id: 1, parent_id: null }, { id: 2, parent_id: 1 }];
  // 7 is where some were at closing, and holds nobody in today's tree.
  const divisions = [{ division: { id: 2 } }, { division: { id: 7 } }, { division: null }];
  assert.deepEqual(ownDivisions(divisions, units, ""), divisions);
  assert.deepEqual(ownDivisions(divisions, units, "1"), divisions);
  assert.deepEqual(ownDivisions(divisions, units, "2"), []);
  assert.deepEqual(ownDivisions(divisions, units, "9"), []);
});

test("a section's reader is shown no إدارة, and an إدارة's reader their own", () => {
  const divisions = [{ division: { id: 2 } }, { division: null }];
  assert.deepEqual(ownDivisions(divisions, [{ id: 5, parent_id: 2 }], ""), [{ division: null }]);
  assert.deepEqual(ownDivisions(divisions, [{ id: 2, parent_id: 1 }, { id: 5, parent_id: 2 }], ""), divisions);
});

test("an unknown unit is named by its number", () => {
  const units = [{ id: 4, name: "قسم B", parent_id: null, dissolved: true }];
  const known = { value: "4", label: "قسم B", depth: 0, dissolved: true };
  assert.deepEqual(unitOptions(units, "4"), [known]);
  assert.deepEqual(unitOptions(units, ""), [known]);
  assert.deepEqual(unitOptions(units, "7"), [{ value: "7", label: "وحدة #7", depth: 0, dissolved: false }, known]);
});
