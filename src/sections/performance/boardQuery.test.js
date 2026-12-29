import test from "node:test";
import assert from "node:assert/strict";
import { boardProblem, boardQuery, boardSearch, boardYears } from "./boardQuery.js";

// 22:30 UTC on the last of March is April in Damascus.
const now = new Date("2027-03-31T22:30:00Z");
const from = (text) => {
  const s = new URLSearchParams(text);
  return (key) => s.get(key);
};

test("the board opens on the company's month", () => {
  assert.deepEqual(boardQuery(from(""), now), { month: "2027-04", department_id: "" });
  assert.equal(boardSearch({ month: "2027-04", department_id: "" }, now).toString(), "");
});

test("a month to come is not asked for", () => {
  assert.equal(boardQuery(from("month=2027-05"), now).month, "2027-05");
  assert.equal(boardProblem("2027-05", now), "لا تُعرض لوحة شهر لم يبدأ.");
  assert.equal(boardProblem("2027-04", now), null);
});

test("a month the board has no year for opens this one", () => {
  for (const month of ["2025-12", "2028-01", "2027-13", "2027-3", "x"]) {
    assert.equal(boardQuery(from(`month=${month}`), now).month, "2027-04", month);
  }
});

test("a chosen month and unit are kept in the address", () => {
  const query = { month: "2026-11", department_id: "7" };
  assert.deepEqual(boardQuery(from(boardSearch(query, now).toString()), now), query);
  assert.equal(boardQuery(from("department_id=-1"), now).department_id, "");
});

test("the years run from the server's first to this one", () => {
  assert.deepEqual(boardYears(now), ["2027", "2026"]);
});
