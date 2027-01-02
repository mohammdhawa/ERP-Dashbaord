import test from "node:test";
import assert from "node:assert/strict";
import { dayText, exportLinks, homeCards, unitRows } from "./homeView.js";
import { HR_HOME_PERMISSIONS, hasPermission } from "../../../data/permissionsCatalog.js";
import { LIST_SORT_KEYS, buildApprovalListParams } from "../../../redux/actions/approvalsParams.js";
import { buildAbsentParams, buildDailyParams } from "../../../redux/actions/attendanceParams.js";
import { buildEmployeesParams, employeeFiltersFromSearch } from "../../../redux/actions/employeesParams.js";
import { buildOnLeaveParams } from "../../../redux/actions/leaveParams.js";
import { approvalFiltersFromSearch, defaultListFilters } from "../../approvals/approvalFilters.js";
import { absentFiltersFromSearch, defaultAbsentFilters } from "../../attendance/absentFilters.js";
import { dailyFiltersFromSearch, defaultDailyFilters, toDailyQuery } from "../../attendance/dailyFilters.js";
import { defaultOnLeaveFilters, onLeaveFiltersFromSearch } from "../../attendance/onLeaveFilters.js";
import { contractsParams, contractsQuery } from "../contracts/contractsQuery.js";
import { papersParams, papersQuery } from "../papers/papersQuery.js";
import { requestsParams, requestsQuery } from "../requests/requestsQuery.js";
import { separationsParams, separationsQuery } from "../separations/separationsQuery.js";

// The answer of API doc §8.11, with those directly in الإدارة العامة beside it.
const HOME = {
  as_of: "2027-01-02T10:04:11+03:00",
  date: "2027-01-02",
  month_from: "2027-01-01",
  employees: {
    whole_company: true,
    total: 246,
    suspended: 3,
    joined: 4,
    table: {
      types: [
        { value: 1, label: "متعاقد" },
        { value: 2, label: "يحتاج تثبيت" },
        { value: 3, label: "جماعة" },
        { value: 4, label: "مثبت" },
      ],
      rows: [
        { unit: { id: 2, name: "إدارة المشاريع" }, with_sub_units: true, linked: true, counts: [30, 4, 0, 12], total: 46 },
        { unit: { id: 1, name: "الإدارة العامة" }, with_sub_units: false, linked: true, counts: [1, 0, 0, 2], total: 3 },
      ],
      totals: { counts: [31, 4, 0, 14], total: 49 },
    },
    left: 1,
    left_unrecorded: 0,
  },
  attendance: {
    whole_company: true,
    present: 188,
    not_yet: 21,
    on_leave: 9,
    absent: 0,
    last_working_day: { date: "2026-12-31", absent: 7 },
  },
  contracts: { whole_company: true, ending: 5, ended: 2, missing: 11 },
  papers: { whole_company: true, required_set: true, missing: 34, expired: 2, expiring: 6 },
  waiting: { whole_company: true, papers: 3, hr_manager: true, requests: 2, leave: 1 },
};

// Each page's own reader of its address, and what it then asks the server.
const PAGES = {
  "hr/employees": (get) => buildEmployeesParams(1, 15, employeeFiltersFromSearch(get, { salary: false })),
  "hr/separations": (get) => separationsParams(separationsQuery(get)),
  "attendance/daily": (get) => buildDailyParams(toDailyQuery(dailyFiltersFromSearch(get, defaultDailyFilters()))),
  "attendance/absent-today": (get) => buildAbsentParams(1, 15, toDailyQuery(absentFiltersFromSearch(get, defaultAbsentFilters()))),
  "attendance/on-leave": (get) => buildOnLeaveParams(1, 15, onLeaveFiltersFromSearch(get, defaultOnLeaveFilters())),
  "hr/contracts": (get) => contractsParams(contractsQuery(get)),
  "hr/papers": (get) => papersParams(papersQuery(get)),
  "hr/requests": (get) => requestsParams(requestsQuery(get)),
  "approvals/all": (get) => buildApprovalListParams(1, 15, approvalFiltersFromSearch(get, defaultListFilters(), LIST_SORT_KEYS)),
};
const opened = (to) => {
  const [path, search] = to.split("?");
  const asked = PAGES[path]((key) => new URLSearchParams(search).get(key));
  delete asked.page;
  delete asked.per_page;
  return [path, asked];
};
const linesOf = (home) => homeCards(home).flatMap(({ lines }) => lines);

test("each number opens the list it counted", () => {
  const month = { from: "2027-01-01", to: "2027-01-02" };
  const today = { date: "2027-01-02" };
  const home = { ...HOME, employees: { ...HOME.employees, left_unrecorded: 1 } };
  assert.deepEqual(
    linesOf(home).map(({ key, count, to }) => [key, count, ...opened(to)]),
    [
      ["total", 246, "hr/employees", { employed: 1 }],
      ["suspended", 3, "hr/employees", { status: 2 }],
      ["joined", 4, "hr/employees", { hired_from: month.from, hired_to: month.to }],
      ["left", 1, "hr/separations", { state: "closed", ...month }],
      ["left_unrecorded", 1, "hr/separations", { state: "unrecorded", ...month }],
      ["present", 188, "attendance/daily", today],
      ["not_yet", 21, "attendance/absent-today", { ...today, state: "not_yet" }],
      ["on_leave", 9, "attendance/on-leave", today],
      ["absent", 0, "attendance/absent-today", today],
      ["last_day", 7, "attendance/absent-today", { date: "2026-12-31" }],
      ["ending", 5, "hr/contracts", { state: "ending" }],
      ["ended", 2, "hr/contracts", { state: "ended" }],
      ["missing", 11, "hr/contracts", { state: "missing" }],
      ["missing", 34, "hr/papers", { state: "missing" }],
      ["expired", 2, "hr/papers", { state: "expired" }],
      ["expiring", 6, "hr/papers", { state: "expiring" }],
      ["papers", 3, "hr/papers", {}],
      ["requests", 2, "hr/requests", { state: "pending", with_hr: 1 }],
      ["leave", 1, "approvals/all", { subject_type: "leave_request", with_hr: 1 }],
    ]
  );
});

test("the cards, in their order, and nobody left without a reason", () => {
  assert.deepEqual(
    homeCards(HOME).map(({ title, partial }) => [title, partial]),
    [
      ["الموظفون", false],
      ["اليوم", false],
      ["العقود", false],
      ["الأوراق", false],
      ["ينتظر الموارد البشرية", false],
    ]
  );
  assert.equal(linesOf(HOME).some(({ key }) => key === "left_unrecorded"), false);
});

test("a row opens its own people", () => {
  const [projects, top] = unitRows(HOME.employees.table);
  assert.deepEqual(opened(projects.to)[1], { employed: 1, department_id: 2, with_sub_units: 1 });
  assert.deepEqual(opened(projects.cells[3].to)[1], { employed: 1, department_id: 2, with_sub_units: 1, employment_type: 4 });
  assert.equal(projects.cells[2].to, null); // 0
  assert.equal(top.name, "الإدارة العامة مباشرةً");
  assert.deepEqual(opened(top.to)[1], { employed: 1, department_id: 1 });
});

test("rows and columns that open nothing", () => {
  const types = [
    { value: 1, label: "متعاقد" },
    { value: null, label: "غير محدد" },
  ];
  const rows = unitRows({
    types,
    rows: [
      { unit: { id: 5, name: "إدارة قديمة" }, with_sub_units: true, linked: false, counts: [1, 0], total: 1 },
      { unit: null, with_sub_units: false, linked: false, counts: [0, 2], total: 2 },
      { unit: { id: 2, name: "إدارة المشاريع" }, with_sub_units: true, linked: true, counts: [0, 4], total: 4 },
    ],
  });
  assert.deepEqual(
    rows.map(({ name, dissolved, to }) => [name, dissolved, to === null]),
    [
      ["إدارة قديمة", true, true],
      ["بلا وحدة", false, true],
      ["إدارة المشاريع", false, false],
    ]
  );
  assert.equal(rows[0].cells[0].to, null);
  assert.equal(rows[2].cells[1].to, null);
  assert.equal(new Set(rows.map(({ key }) => key)).size, 3);
});

test("what a reader with one permission sees", () => {
  const { date, month_from } = HOME;
  const leavers = homeCards({ date, month_from, employees: { whole_company: false, left: 0, left_unrecorded: 0 } });
  assert.deepEqual(
    leavers.map(({ key, partial, lines }) => [key, partial, lines.map((line) => [line.key, line.count])]),
    [["employees", true, [["left", 0]]]]
  );
  assert.deepEqual(homeCards({ date, month_from }), []);
  const reviewer = homeCards({ date, month_from, waiting: { whole_company: true, hr_manager: true, leave: 0 } });
  assert.deepEqual(reviewer.map(({ lines }) => lines.map(({ key }) => key)), [["leave"]]);
});

test("what cannot be counted is said", () => {
  const lines = linesOf({
    ...HOME,
    papers: { ...HOME.papers, required_set: false, missing: null },
    waiting: { whole_company: true, hr_manager: false, requests: null, leave: null },
  });
  const missing = lines.find(({ text }) => text === "لم تُحدَّد الأوراق المطلوبة بعد.");
  assert.equal(missing.to, "hr/papers?tab=required");
  assert.deepEqual(
    lines.slice(-2).map(({ text, to }) => [text, to]),
    Array(2).fill(["منصب مدير الموارد البشرية شاغر.", null])
  );
  assert.equal(
    linesOf({ ...HOME, attendance: { ...HOME.attendance, last_working_day: null } }).some(({ key }) => key === "last_day"),
    false
  );
});

test("a day is named with its date", () => {
  assert.equal(dayText("2027-01-02"), "السبت 2027-01-02");
  assert.equal(linesOf(HOME).find(({ key }) => key === "last_day").label, "غابوا الخميس 2026-12-31");
});

test("the files a reader may make", () => {
  assert.deepEqual(
    exportLinks(["attendance.records.view", "hr.separations.manage"]).map(({ label, to }) => [label, to]),
    [
      ["الدوام الشهري", "attendance/monthly"],
      ["المغادرون", "hr/separations?tab=closed"],
    ]
  );
  assert.equal(exportLinks(["hr.employees.view", "leave.requests.view", "hr.contracts.manage"]).length, 3);
  assert.deepEqual(exportLinks([]), []);
});

test("whom the home opens for", () => {
  assert.equal(HR_HOME_PERMISSIONS.length, 5);
  for (const one of HR_HOME_PERMISSIONS) assert.equal(hasPermission([one], HR_HOME_PERMISSIONS), true);
  assert.equal(hasPermission(["attendance.records.view", "approvals.view", "leave.requests.view"], HR_HOME_PERMISSIONS), false);
});
