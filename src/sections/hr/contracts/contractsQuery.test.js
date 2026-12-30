import test from "node:test";
import assert from "node:assert/strict";
import { changed, countOf, contractsParams, contractsQuery, contractsSearch, isFiltered } from "./contractsQuery.js";

const from = (search) => contractsQuery((key) => new URLSearchParams(search).get(key));

test("what the address may ask", () => {
  assert.equal(from("tab=x").tab, "ending");
  assert.deepEqual(contractsParams(from("department_id=3&kind=2&without_copy=1&search= أحمد &page=2")),
    { state: "ending", department_id: "3", kind: "2", without_copy: 1, search: "أحمد", page: 2, per_page: 15 });
  assert.deepEqual(contractsParams(from("tab=missing&kind=2&without_copy=1")), { state: "missing", page: 1, per_page: 15 });
  assert.deepEqual(contractsParams(from("tab=all&kind=0&without_copy=no")), { page: 1, per_page: 15 });
});

test("a tab changed keeps the unit and starts at the first page", () => {
  assert.equal(contractsSearch(changed(from("department_id=3&page=4"), { tab: "ended" })).toString(), "tab=ended&department_id=3");
});

test("only this tab's filters may be why nothing shows", () => {
  assert.equal(isFiltered(from("kind=2")), true);
  assert.equal(isFiltered(from("tab=missing&kind=2")), false);
  assert.equal(isFiltered(from("tab=missing&search=a")), true);
});

test("a filter that leaves out whoever has no contract does not count them as none", () => {
  const counts = { ending: 4, missing: 0 };
  assert.equal(countOf(counts, "missing", from("without_copy=1")), null);
  assert.equal(countOf(counts, "missing", from("kind=2")), null);
  assert.equal(countOf(counts, "ending", from("kind=2")), 4);
  assert.equal(countOf(counts, "missing", from("search=a")), 0);
  assert.equal(countOf(undefined, "ending", from("")), null);
});
