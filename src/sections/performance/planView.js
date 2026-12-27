// Improvement plans (API doc §23.14): the list's tabs and address, and the
// task a plan is given — the tasks screens' form without whom it is for. Pure,
// so `node --test` loads it.
import { taskProblems, toTaskForm } from "../tasks/taskPayload.js";
import { pageOf, termOf } from "./listQuery.js";

export const PLAN_TABS = Object.freeze([
  { key: "open", label: "مفتوحة" },
  { key: "empty", label: "بلا مهام" },
  { key: "ended", label: "منتهية" },
]);

const FIRST = PLAN_TABS[0].key;

export const planQuery = (get) => ({
  state: PLAN_TABS.some((tab) => tab.key === get("state")) ? get("state") : FIRST,
  search: termOf(get("search")),
  page: pageOf(get("page")),
});

export const planSearch = ({ state, search, page }) =>
  new URLSearchParams({
    ...(state !== FIRST ? { state } : {}),
    ...(search ? { search } : {}),
    ...(page > 1 ? { page: String(page) } : {}),
  });

export const planTaskProblems = (form, plan) => {
  const problems = taskProblems(form);
  if (form.dueDate && form.dueDate > plan.ends_on) {
    problems.due_date = `الموعد يجب أن يكون ضمن مدة الخطة (حتى ${plan.ends_on}).`;
  }
  return problems;
};

export const toPlanTaskForm = (form) => {
  const data = toTaskForm(form);
  data.delete("assignee_id");
  return data;
};
