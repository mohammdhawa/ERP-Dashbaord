import test from "node:test";
import assert from "node:assert/strict";
import { changed, isFiltered, papersParams, papersQuery, papersSearch } from "./papersQuery.js";

const from = (search) => papersQuery((key) => new URLSearchParams(search).get(key));

test("what the address may ask", () => {
  assert.equal(from("tab=x").tab, "review");
  assert.deepEqual(papersParams(from("department_id=3&type=6&employee_id=9&state=missing&page=2")), {
    department_id: "3",
    type: "6",
    employee_id: "9",
    page: 2,
    per_page: 15,
  });
  assert.deepEqual(papersParams(from("tab=status&state=missing&employee_id=9")), { state: "missing", page: 1, per_page: 15 });
  assert.deepEqual(papersParams(from("tab=status&state=present&type=0&department_id=-1")), { page: 1, per_page: 15 });
});

test("a tab changed keeps the unit and the type, and starts at the first page", () => {
  assert.equal(papersSearch(changed(from("department_id=3&type=6&page=4"), { tab: "status" })).toString(), "tab=status&department_id=3&type=6");
});

test("a filter of another tab is not why this one is empty", () => {
  assert.equal(isFiltered(from("state=missing")), false);
  assert.equal(isFiltered(from("tab=status&state=missing")), true);
  assert.equal(isFiltered(from("type=6")), true);
});
