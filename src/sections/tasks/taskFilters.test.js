import test from "node:test";
import assert from "node:assert/strict";
import {
  TASK_VIEWS,
  columnParams,
  fromStateChoice,
  stateChoice,
  taskSearch,
  defaultTaskFilters,
  taskFiltersFromSearch,
  toTaskParams,
} from "./taskFilters.js";

const from = (query, view = "assigned") => {
  const params = new URLSearchParams(query);
  return taskFiltersFromSearch((k) => params.get(k), view);
};

test("the five views and what the server calls them", () => {
  assert.deepEqual(
    Object.entries(TASK_VIEWS).map(([slug, v]) => [slug, v.api, v.title]),
    [
      ["mine", "mine", "مهامي"],
      ["collaborating", "collaborating", "مشترك فيها"],
      ["assigned", "assigned_by_me", "المهام المسندة"],
      ["review", "to_review", "بانتظار مراجعتي"],
      ["unit", "unit", "مهام وحدتي"],
    ]
  );
});

test("a list opens on the open tasks", () => {
  assert.equal(defaultTaskFilters().state, "open");
  assert.equal(from("").state, "open");
  assert.deepEqual(toTaskParams("assigned", from(""), 1, 15), {
    view: "assigned_by_me",
    state: "open",
    page: 1,
    per_page: 15,
  });
});

test("state=all is every task: nothing is sent", () => {
  const filters = from("state=all");
  assert.equal(filters.state, "all");
  assert.equal("state" in toTaskParams("mine", filters, 1, 15), false);
});

test("a status carries the state it belongs to, so finished ones come newest first", () => {
  assert.equal(toTaskParams("unit", from("status=4", "unit"), 1, 15).state, "closed");
  assert.equal(toTaskParams("unit", from("status=5", "unit"), 1, 15).state, "closed");
  assert.equal(toTaskParams("unit", from("state=closed&status=3", "unit"), 1, 15).state, "open");
});

test("what the server would refuse is dropped", () => {
  assert.equal(from("status=9").status, "");
  assert.equal(from("state=late").state, "open");
  const backwards = from("due_from=2027-03-20&due_to=2027-03-10");
  assert.equal(backwards.due_from, "");
  assert.equal(backwards.due_to, "");
  assert.equal(from("due_from=2027-02-31").due_from, "");
  assert.equal(from("assignee_id=abc").assignee_id, "");
  assert.equal(from(`search=${"a".repeat(250)}`).search.length, 200);
});

test("the person and unit filters belong to the views that show them", () => {
  assert.equal(from("assignee_id=7", "assigned").assignee_id, "7");
  assert.equal(from("assignee_id=7", "mine").assignee_id, "");
  assert.equal(from("department_id=3", "unit").department_id, "3");
  assert.equal(from("department_id=3", "assigned").department_id, "");
});

test("the review queue is one thing: no state or status is sent", () => {
  const params = toTaskParams("review", { ...defaultTaskFilters(), status: "3", search: "تقرير" }, 2, 15);
  assert.deepEqual(params, { view: "to_review", search: "تقرير", page: 2, per_page: 15 });
});

test("the column view asks once per status, keeping the other filters", () => {
  const columns = columnParams("assigned", { ...defaultTaskFilters(), search: "تقرير", status: "2" });
  assert.deepEqual(columns.map((c) => c.status), [1, 2, 3, 4, 5]);
  assert.deepEqual(columns.map((c) => c.params.state), ["open", "open", "open", "closed", "closed"]);
  for (const { status, params } of columns) {
    assert.equal(params.status, status);
    assert.equal(params.search, "تقرير");
    assert.equal(params.view, "assigned_by_me");
    assert.equal(params.per_page, 20);
    assert.equal(params.page, 1);
  }
});

test("the address keeps what differs from the default, and reads back the same", () => {
  assert.equal(taskSearch("assigned", defaultTaskFilters(), 1, "list").toString(), "");
  const filters = { ...defaultTaskFilters(), state: "all", search: "تقرير", assignee_id: "7" };
  const search = taskSearch("assigned", filters, 3, "columns");
  assert.equal(search.get("page"), "3");
  assert.equal(search.get("layout"), "columns");
  assert.deepEqual(taskFiltersFromSearch((k) => search.get(k), "assigned"), filters);
});

test("one state box holds the three states and the five statuses", () => {
  assert.equal(stateChoice({ state: "open", status: "" }), "open");
  assert.equal(stateChoice({ state: "open", status: "4" }), "4");
  assert.deepEqual(fromStateChoice("closed"), { state: "closed", status: "" });
  assert.deepEqual(fromStateChoice("4"), { state: "open", status: "4" });
});
