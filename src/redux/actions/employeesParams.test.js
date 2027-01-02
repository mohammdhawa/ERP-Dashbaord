import test from "node:test";
import assert from "node:assert/strict";
import { MAX_SEARCH } from "../../utils/filterValues.js";
import { buildEmployeesParams, employeeFiltersFromSearch, employeeFiltersProblem } from "./employeesParams.js";

const from = (search, salary = false) => employeeFiltersFromSearch((key) => new URLSearchParams(search).get(key), { salary });
const ask = (search, salary) => buildEmployeesParams(1, 10, from(search, salary));
const page = { page: 1, per_page: 10 };

test("الحاليون, and one status", () => {
  assert.deepEqual(ask("status=employed"), { ...page, employed: 1 });
  assert.deepEqual(ask("status=2"), { ...page, status: 2 });
});

test("a unit takes in what is under it, unless asked for alone", () => {
  assert.deepEqual(ask("department_id=3"), { ...page, department_id: 3, with_sub_units: 1 });
  assert.deepEqual(ask("department_id=3&unit_only=1"), { ...page, department_id: 3 });
  assert.deepEqual(ask("unit_only=1"), page);
  assert.equal(from("unit_only=1").unit_only, "");
});

test("what the address may ask", () => {
  assert.deepEqual(
    ask("employment_type=4&hired_from=2027-01-01&hired_to=2027-01-02&job_title_id=7&search= أحمد &sort=-hire_date"),
    {
      ...page,
      employment_type: 4,
      hired_from: "2027-01-01",
      hired_to: "2027-01-02",
      job_title_id: 7,
      search: "أحمد",
      sort: "-hire_date",
    }
  );
  assert.deepEqual(
    ask("status=9&department_id=x&employment_type=5&hired_from=2026-02-31&sort=full_name&activity_type=1"),
    page
  );
  assert.deepEqual(ask("activity_type=1", true), { ...page, activity_type: 1 });
  assert.deepEqual(ask("activity_type=6", true), page);
});

test("an id typed by hand that the server would refuse is not sent", () => {
  assert.deepEqual(buildEmployeesParams(2, 10, { ...from(""), department_id: "-1", job_title_id: "1.5" }), { page: 2, per_page: 10 });
});

test("dates the wrong way round are not asked", () => {
  assert.equal(
    employeeFiltersProblem(from("hired_from=2027-01-02&hired_to=2027-01-01")),
    "تاريخ التعيين (إلى) يجب أن يكون بعد (من) أو مساوياً له."
  );
  assert.equal(employeeFiltersProblem(from("hired_from=2027-01-02")), null);
  assert.equal(employeeFiltersProblem(from("hired_from=2027-01-02&hired_to=2027-01-02")), null);
});

test("a search longer than the server takes is cut", () => {
  assert.equal(ask(`search=${"س".repeat(300)}`).search.length, MAX_SEARCH);
});
