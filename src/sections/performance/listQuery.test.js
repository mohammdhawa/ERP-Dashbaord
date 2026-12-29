import test from "node:test";
import assert from "node:assert/strict";
import { isFiltered, pageInstead, changed, paramsOf, queryFromSearch, resultText, searchOf } from "./listQuery.js";

const from = (text, view) => {
  const search = new URLSearchParams(text);
  return queryFromSearch((key) => search.get(key), view);
};
const empty = { cycle_id: "", division_id: "", status: "", search: "", page: 1 };

test("the address survives a round trip", () => {
  const query = { cycle_id: "2", division_id: "17", status: "5", search: "ليلى", page: 3 };
  assert.deepEqual(from(searchOf(query).toString(), "unit"), query);
  assert.equal(searchOf(empty).toString(), "");
});

test("what the server would refuse is dropped", () => {
  assert.deepEqual(from("cycle_id=abc&division_id=-1&status=9&page=0", "unit"), empty);
  assert.equal(from("status=3", "awaiting_me").status, "");
  assert.equal(from("status=3", "unit").status, "3");
  assert.equal(from(`search=${"س".repeat(150)}`, "unit").search.length, 100);
});

test("only what is set is asked", () => {
  assert.deepEqual(paramsOf("awaiting_me", empty), { view: "awaiting_me", page: 1, per_page: 25 });
  assert.deepEqual(paramsOf("unit", { ...empty, status: "5", page: 2 }), { view: "unit", status: "5", page: 2, per_page: 25 });
});

test("a new cycle clears the division and the page", () => {
  const query = { ...empty, cycle_id: "2", division_id: "17", search: "أ", page: 3 };
  assert.deepEqual(changed(query, { cycle_id: "3" }), { ...empty, cycle_id: "3", search: "أ" });
  assert.deepEqual(changed(query, { status: "5" }), { ...query, status: "5", page: 1 });
});

test("an unscored one shows a dash", () => {
  assert.equal(resultText({ result: null, band: null }), "—");
  assert.equal(resultText({ result: "82.5", band: 2 }), "82.5 · جيد جداً");
});

test("an empty list says whether a filter emptied it", () => {
  const none = { cycle_id: "", division_id: "", status: "", search: "", page: 1 };
  assert.equal(isFiltered(none), false);
  assert.equal(isFiltered({ ...none, page: 3 }), false);
  assert.equal(isFiltered({ ...none, search: "علي" }), true);
  assert.equal(isFiltered({ ...none, cycle_id: "2" }), true);
});

test("a page the list no longer reaches gives way to its last one", () => {
  // The only row of page 2 was passed: 25 are left, on page 1.
  assert.equal(pageInstead({ page: 2, rows: [], meta: { last_page: 1 } }), 1);
  assert.equal(pageInstead({ page: 9, rows: [], meta: { last_page: 3 } }), 3);
  assert.equal(pageInstead({ page: 2, rows: [], meta: null }), 1);
  // Always an earlier page, so it cannot go round for ever.
  assert.equal(pageInstead({ page: 3, rows: [], meta: { last_page: 5 } }), 2);
  assert.equal(pageInstead({ page: 2, rows: [{}], meta: { last_page: 2 } }), null);
  assert.equal(pageInstead({ page: 1, rows: [], meta: { last_page: 1 } }), null);
});
