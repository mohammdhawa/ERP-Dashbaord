import test from "node:test";
import assert from "node:assert/strict";
import { changed, isFiltered, requestsParams, requestsQuery, requestsSearch } from "./requestsQuery.js";

const from = (search) => requestsQuery((key) => new URLSearchParams(search).get(key));

test("what the address may ask", () => {
  assert.equal(from("tab=cancelled").tab, "pending");
  assert.deepEqual(requestsParams(from("tab=approved&type_id=2&department_id=3&search= أحمد &page=2")), {
    state: "approved",
    type_id: "2",
    department_id: "3",
    search: "أحمد",
    page: 2,
    per_page: 15,
  });
  assert.deepEqual(requestsParams(from("type_id=x&department_id=-1&page=0")), { state: "pending", page: 1, per_page: 15 });
});

test("a tab changed keeps the filters and starts at the first page", () => {
  assert.equal(requestsSearch(changed(from("type_id=2&page=4"), { tab: "rejected" })).toString(), "tab=rejected&type_id=2");
  assert.equal(requestsSearch(from("")).toString(), "");
});

test("whether a filter may be why nothing shows", () => {
  assert.equal(isFiltered(from("tab=approved&page=2")), false);
  assert.equal(isFiltered(from("search=أحمد")), true);
});
