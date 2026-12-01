import test from "node:test";
import assert from "node:assert/strict";
import {
  BOXES,
  BOX_TITLES,
  defaultDocumentFilters,
  documentFiltersFromSearch,
  statusOptionsFor,
  toDocumentParams,
} from "./documentFilters.js";

const from = (query) => {
  const params = new URLSearchParams(query);
  return (key) => params.get(key);
};

test("the four boxes and their titles", () => {
  assert.deepEqual(BOXES, ["incoming", "outgoing", "mine", "all"]);
  assert.equal(BOX_TITLES.mine, "مستنداتي");
});

test("each box offers only the statuses it can hold", () => {
  assert.deepEqual(statusOptionsFor("mine"), [4, 5, 6]);
  assert.deepEqual(statusOptionsFor("incoming"), [1, 2, 3, 7]);
  assert.deepEqual(statusOptionsFor("all"), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(statusOptionsFor("outgoing"), [1, 2, 3, 4, 5, 6, 7]);
});

test("a status is read back only when its box can hold it", () => {
  assert.equal(documentFiltersFromSearch(from("status=1"), "mine").status, "");
  assert.equal(documentFiltersFromSearch(from("status=1"), "incoming").status, "1");
  assert.equal(documentFiltersFromSearch(from("status=9"), "all").status, "");
});

test("the all-box filters are read only on the all box, and ids are checked", () => {
  assert.equal(documentFiltersFromSearch(from("unit_id=5"), "incoming").unit_id, "");
  assert.equal(documentFiltersFromSearch(from("unit_id=5"), "all").unit_id, "5");
  assert.equal(documentFiltersFromSearch(from("unit_id=0"), "all").unit_id, "");
  assert.equal(documentFiltersFromSearch(from("kind=2"), "all").kind, "2");
  assert.equal(documentFiltersFromSearch(from("kind=3"), "all").kind, "");
});

test("a search is cut at 200", () => {
  assert.equal(documentFiltersFromSearch(from(`search=${"أ".repeat(250)}`), "outgoing").search.length, 200);
});

test("an inverted date window drops both ends; one date alone is kept", () => {
  const inverted = documentFiltersFromSearch(from("created_from=2026-11-30&created_to=2026-11-01"), "all");
  assert.equal(inverted.created_from, "");
  assert.equal(inverted.created_to, "");
  assert.equal(documentFiltersFromSearch(from("created_from=2026-11-01"), "all").created_from, "2026-11-01");
  assert.equal(documentFiltersFromSearch(from("created_to=2026-02-30"), "all").created_to, "");
});

test("the params carry the box, the page and only the filters given", () => {
  assert.deepEqual(toDocumentParams("all", { ...defaultDocumentFilters(), status: "7" }, 2, 15), {
    box: "all",
    page: 2,
    per_page: 15,
    status: "7",
  });
});
