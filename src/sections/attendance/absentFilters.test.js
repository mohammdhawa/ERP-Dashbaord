import test from "node:test";
import assert from "node:assert/strict";
import { ABSENT_SORT_KEYS, buildAbsentParams } from "../../redux/actions/attendanceParams.js";
import { absentEmptyMessage, absentFiltersFromSearch, defaultAbsentFilters } from "./absentFilters.js";

const from = (search) => absentFiltersFromSearch((key) => new URLSearchParams(search).get(key), defaultAbsentFilters());

test("the absence page asks for one of two states", () => {
  assert.deepEqual(buildAbsentParams(1, 15, from("date=2027-01-02&state=not_yet")), {
    page: 1,
    per_page: 15,
    date: "2027-01-02",
    state: "not_yet",
  });
  assert.deepEqual(buildAbsentParams(1, 15, from("date=2027-01-02&state=absent")), { page: 1, per_page: 15, date: "2027-01-02" });
});

test("the absence page keeps its own sort words", () => {
  assert.equal(from(`sort=-${ABSENT_SORT_KEYS[1]}`).sort, "-employee_number");
  assert.equal(from("sort=work_hours").sort, "");
});

test("an empty page says no more than it knows", () => {
  const said = (search) => absentEmptyMessage(from(search), "2027-01-02");
  assert.equal(said("date=2027-01-02&state=not_yet"), "لا أحد بدأ دوامه ولم يسجّل حضوره ضمن الفلاتر المحددة.");
  assert.equal(said("date=2027-01-01&state=not_yet"), "انتهى دوام ذلك اليوم، ومن لم يحضر تجده في «غائبون».");
  assert.equal(said("date=2027-01-01"), "لا يوجد غائبون في هذا اليوم ضمن الفلاتر المحددة");
});
