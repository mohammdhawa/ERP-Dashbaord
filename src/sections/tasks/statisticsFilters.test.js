import test from "node:test";
import assert from "node:assert/strict";
import {
  defaultStatisticsFilters,
  rateText,
  statisticsFiltersFromSearch,
  statisticsSearch,
  toStatisticsParams,
} from "./statisticsFilters.js";

const now = new Date("2027-03-15T09:00:00+03:00");
const read = (query) => statisticsFiltersFromSearch((k) => new URLSearchParams(query).get(k), now);

test("it opens on this month, in Damascus", () => {
  assert.deepEqual(read(""), {
    mode: "month", month: "3", year: "2027", from: "", to: "", department_id: "", search: "",
  });
  assert.equal(statisticsFiltersFromSearch(() => null, new Date("2027-03-31T22:30:00Z")).month, "4");
});

test("a month asks by month, a range by its dates, never both", () => {
  const both = read("from=2027-01-01&to=2027-02-28");
  assert.deepEqual(toStatisticsParams(both), { month: "3", year: "2027" });
  assert.deepEqual(toStatisticsParams({ ...both, mode: "range" }), { from: "2027-01-01", to: "2027-02-28" });
});

test("the unit and the name narrow either", () => {
  assert.deepEqual(toStatisticsParams(read("department_id=7&search=محمد")), {
    month: "3", year: "2027", department_id: "7", search: "محمد",
  });
  assert.deepEqual(toStatisticsParams({ ...read(""), search: "  " }), { month: "3", year: "2027" });
});

test("a hand-edited address with nonsense in it falls back", () => {
  const filters = read("mode=week&month=13&from=yesterday&department_id=abc");
  assert.deepEqual(filters, defaultStatisticsFilters(now));
});

test("the address holds only what differs from the default", () => {
  const defaults = defaultStatisticsFilters(now);
  assert.equal(statisticsSearch(defaults, defaults).toString(), "");
  assert.equal(statisticsSearch({ ...defaults, month: "2", department_id: "7" }, defaults).toString(), "month=2&department_id=7");
});

test("the rate as the server counts it", () => {
  assert.equal(rateText({ on_time_rate: 62.5 }), "62.5%");
  assert.equal(rateText({ on_time_rate: 70 }), "70%");
  assert.equal(rateText({ on_time_rate: 0 }), "0%");
  assert.equal(rateText({ on_time_rate: null }), "—");
});
