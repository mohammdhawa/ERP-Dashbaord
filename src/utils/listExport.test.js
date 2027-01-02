import test from "node:test";
import assert from "node:assert/strict";
import { canExport, exportPath } from "./listExport.js";
import { contractsParams, contractsQuery } from "../sections/hr/contracts/contractsQuery.js";
import { separationsParams, separationsQuery } from "../sections/hr/separations/separationsQuery.js";
import { defaultMonthlyFilters, monthlyFiltersFromSearch, toMonthlyQuery } from "../sections/attendance/monthlyFilters.js";
import { buildMonthlyParams } from "../redux/actions/attendanceParams.js";
import { defaultRegisterFilters, registerFiltersFromSearch, toQueryFilters } from "../sections/leave/registerFilters.js";
import { buildRegisterParams } from "../redux/actions/leaveParams.js";

const read = (search) => (key) => new URLSearchParams(search).get(key);

test("an export asks what its list asks, without the page", () => {
  const params = { state: "missing", search: "أحمد علي", page: 3, per_page: 15 };
  assert.equal(
    exportPath("/hr/contracts", params),
    `/hr/contracts/export?${new URLSearchParams({ state: "missing", search: "أحمد علي" })}`
  );
  assert.equal(exportPath("/hr/employees", { page: 1, per_page: 10 }), "/hr/employees/export");
});

test("each page's tab, filters and order reach its file", () => {
  const sent = (params) => Object.fromEntries(new URLSearchParams(exportPath("/x", params).split("?")[1]));
  assert.deepEqual(sent(contractsParams(contractsQuery(read("tab=ended&department_id=3&without_copy=1&page=2")))), {
    state: "ended",
    department_id: "3",
    without_copy: "1",
  });
  assert.deepEqual(sent(separationsParams(separationsQuery(read("tab=closed&from=2027-01-01&to=2027-01-02")))), {
    state: "closed",
    from: "2027-01-01",
    to: "2027-01-02",
  });
  const month = monthlyFiltersFromSearch(read("month=12&year=2026&has_absences=1&sort=-absent_days"), defaultMonthlyFilters());
  assert.deepEqual(sent(buildMonthlyParams(toMonthlyQuery(month))), {
    month: "12",
    year: "2026",
    has_absences: "1",
    sort: "-absent_days",
  });
  const leaves = registerFiltersFromSearch(
    read("mode=range&from=2026-12-01&to=2026-12-31&statuses=1,2&sort=end_date"),
    defaultRegisterFilters()
  );
  assert.deepEqual(sent(buildRegisterParams(4, 15, toQueryFilters(leaves))), {
    from: "2026-12-01",
    to: "2026-12-31",
    statuses: "1,2",
    sort: "end_date",
  });
});

test("when a list may be exported", () => {
  const ready = { loading: false, error: null, total: 3, problem: null };
  assert.equal(canExport(ready), true);
  for (const why of [{ loading: true }, { error: "تعذر" }, { total: 0 }, { total: undefined }, { problem: "حدّد اليوم." }]) {
    assert.equal(canExport({ ...ready, ...why }), false);
  }
});
