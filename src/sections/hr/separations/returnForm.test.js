import test from "node:test";
import assert from "node:assert/strict";
import { returnProblems, startReturn, toReturn } from "./returnForm.js";

const left = { earliest: "2026-04-01", department: { id: 3, name: "المشاريع" }, job_title: { id: 7, name: "مهندس" }, employment_type: 4, organizational_grade: 3, schedule: null, account: null };

test("a return starts from what they left", () => {
  const start = startReturn(left);
  assert.deepEqual(toReturn({ ...start, returns_on: "2026-05-10" }, start), { returns_on: "2026-05-10", department_id: 3 });
  assert.deepEqual(toReturn({ ...start, returns_on: "2026-05-10", job_title_id: "", organizational_grade: "4" }, start), { returns_on: "2026-05-10", department_id: 3, job_title_id: null, organizational_grade: 4 });
  const dissolved = startReturn({ ...left, department: null });
  assert.equal(returnProblems({ ...dissolved, returns_on: "2026-05-10" }, { earliest: "2026-04-01", today: "2026-12-31" }).department_id, "الوحدة التنظيمية مطلوبة.");
});

test("a grade that may not be read is neither shown nor sent", () => {
  const unread = { ...left };
  delete unread.organizational_grade;
  const start = startReturn(unread);
  assert.equal("organizational_grade" in start, false);
  assert.equal("organizational_grade" in toReturn({ ...start, returns_on: "2026-05-10" }, start), false);
});

test("the day of a return", () => {
  const says = (returns_on) => returnProblems({ ...startReturn(left), returns_on }, { earliest: "2026-04-01", today: "2026-12-31" }).returns_on;
  assert.equal(says(""), "تاريخ العودة مطلوب.");
  assert.equal(says("2026-03-31"), "تاريخ العودة يجب أن يكون بعد 2026-03-31.");
  assert.equal(says("2027-01-01"), "تاريخ العودة لا يكون في المستقبل.");
  assert.equal(says("2026-04-01"), undefined);
});
