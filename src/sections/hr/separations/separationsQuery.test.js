import test from "node:test";
import assert from "node:assert/strict";
import { changed, countOf, rowsOf, separationsParams, separationsQuery, separationsSearch } from "./separationsQuery.js";

const from = (search) => separationsQuery((key) => new URLSearchParams(search).get(key));

test("what the address may ask", () => {
  assert.equal(from("tab=rejected").tab, "pending");
  assert.deepEqual(separationsParams(from("tab=closed&reason=1&department_id=3&from=2027-01-01&to=2027-01-31&search= أحمد &page=2")),
    { state: "closed", reason: "1", department_id: "3", from: "2027-01-01", to: "2027-01-31", search: "أحمد", page: 2, per_page: 15 });
  assert.deepEqual(separationsParams(from("reason=x&from=0202-01-01&to=soon&page=-1")), { state: "pending", page: 1, per_page: 15 });
  assert.equal(from("from=2027-02-31").from, "");
});

test("whoever has no reason on record is not looked for by one", () => {
  const query = from("tab=unrecorded&reason=1&department_id=3");
  assert.deepEqual(separationsParams(query), { state: "unrecorded", department_id: "3", page: 1, per_page: 15 });
  assert.equal(countOf({ pending: 1, unrecorded: 0 }, "unrecorded", from("reason=1")), null);
  assert.equal(countOf({ pending: 1, unrecorded: 6 }, "unrecorded", from("department_id=3")), 6);
});

test("a tab changed keeps the filters and starts at the first page", () => {
  assert.equal(separationsSearch(changed(from("department_id=3&page=4"), { tab: "closed" })).toString(), "tab=closed&department_id=3");
});

test("rows still held from another tab are not drawn in this one's columns", () => {
  const recorded = { id: 4, employee: { id: 9 }, reason: { value: 1 } };
  const unrecorded = { id: null, employee: { id: 7 }, reason: null };
  assert.deepEqual(rowsOf([recorded], "closed"), [recorded]);
  assert.deepEqual(rowsOf([unrecorded], "closed"), []);
  assert.deepEqual(rowsOf([recorded], "unrecorded"), []);
  assert.deepEqual(rowsOf([unrecorded], "unrecorded"), [{ ...unrecorded, id: "employee-7" }]);
});
