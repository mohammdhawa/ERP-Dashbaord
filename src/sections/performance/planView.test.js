import test from "node:test";
import assert from "node:assert/strict";
import { planQuery, planSearch, planTaskProblems, toPlanTaskForm } from "./planView.js";
import { emptyTaskForm } from "../tasks/taskPayload.js";

const plan = { ends_on: "2027-06-30" };
const form = (dueDate) => ({ ...emptyTaskForm(), title: "أرشفة العقود", assigneeId: 14, dueDate });
const query = (text) => {
  const search = new URLSearchParams(text);
  return planQuery((key) => search.get(key));
};

test("a task stays inside the plan", () => {
  assert.equal(planTaskProblems(form("2027-07-01"), plan).due_date, "الموعد يجب أن يكون ضمن مدة الخطة (حتى 2027-06-30).");
  assert.deepEqual(planTaskProblems(form("2027-06-30"), plan), {});
  assert.equal(planTaskProblems(form(""), plan).due_date, "الموعد مطلوب.");
});

test("the plan's task names no assignee", () => {
  const data = toPlanTaskForm(form("2027-06-30"));
  assert.equal(data.has("assignee_id"), false);
  assert.deepEqual([data.get("title"), data.get("due_date")], ["أرشفة العقود", "2027-06-30"]);
});

test("an unknown tab opens the first", () => {
  assert.deepEqual(query("state=x&page=-2"), { state: "open", search: "", page: 1 });
  assert.deepEqual(query("state=ended&search=ليلى&page=2"), { state: "ended", search: "ليلى", page: 2 });
  assert.equal(query(planSearch({ state: "empty", search: "", page: 3 }).toString()).page, 3);
  assert.equal(planSearch({ state: "open", search: "", page: 1 }).toString(), "");
});
