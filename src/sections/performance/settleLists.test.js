import test from "node:test";
import assert from "node:assert/strict";
import { SETTLE_LISTS, fixLink, settlePerson, startConfirmText, vacancies } from "./settleLists.js";

test("every list of §23.2 has its words, in the server's order", () => {
  assert.deepEqual(
    SETTLE_LISTS.map((list) => list.key),
    ["missing_checkouts", "unclassified_warnings", "without_manager", "under_the_board", "without_scorer", "undated_departures", "departed_but_active"]
  );
  assert.equal(SETTLE_LISTS[1].label, "إنذارات غير مصنّفة");
});

test("a list's entry is a person with a count, or the person alone", () => {
  const employee = { id: 14, full_name: "ليلى أحمد", employee_number: "700000004" };
  assert.deepEqual(settlePerson({ employee, count: 1 }), { employee, count: 1 });
  assert.deepEqual(settlePerson(employee), { employee, count: null });
});

test("each person links to where it is fixed", () => {
  const e = { id: 14 };
  const cycle = { starts_on: "2026-07-01", ends_on: "2026-09-30" };
  // The quarter's own records with no check-out, not today's.
  assert.equal(
    fixLink("missing_checkouts", e, "/", cycle),
    "/attendance/records?mode=range&from=2026-07-01&to=2026-09-30&missing_checkout=1&employee_id=14"
  );
  assert.equal(fixLink("unclassified_warnings", e, "/"), "/hr/employees/14?tab=warnings");
  for (const key of ["without_manager", "under_the_board", "undated_departures", "departed_but_active"]) {
    assert.equal(fixLink(key, e, "/"), "/hr/employees/14");
  }
  assert.equal(fixLink("without_scorer", e, "/"), null);
});

test("vacant posts, and what starting will do", () => {
  assert.deepEqual(vacancies({ general_manager: true, hr_manager: false }), ["منصب المدير العام شاغر"]);
  assert.deepEqual(vacancies({ general_manager: false, hr_manager: true }), ["منصب مدير الموارد البشرية شاغر"]);
  assert.deepEqual(vacancies(undefined), []);
  assert.match(startConfirmText(214), /214/);
});
