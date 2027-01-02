# HR's home and the Excel files — dashboard: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** HR starts the day on one page whose every number opens the list behind it, and saves any of five lists as an Excel file.

**Architecture:** One `ExportButton` stands on five pages and sends the list's own query. The pages the numbers open gain the filters the backend already takes. HR's home is a thin screen over a pure `homeView.js`, which turns the server's answer into cards, lines and addresses.

**Tech Stack:** React 18, react-bootstrap, react-select, axios, `node --test`. No new dependency.

**Spec:** `alraqi-erp-system/docs/superpowers/specs/2027-01-02-hr-home-and-exports-design.md`, §4, §5, §6.1, §8, §9, §10 ("the design"). The contract is `alraqi-erp-system/docs/API_DOCUMENTATION.md` §8.11, §8.12, §9.5, §14.4, §15.7, §24.5 ("§8.11" and the like below).

**Repositories:** Tasks 1–4 in `erp-dashboard`. Task 1 also adds one settings file and its test in `alraqi-erp-system`; Task 5 edits documents there.

## Calls this plan makes (for the owner to check)

1. **One small backend change: the browser may read a file's name.** Today it cannot, so the dashboard would have to repeat the five naming rules. With `config/cors.php` the names stay in one place. Every other download then saves under the server's name too, as it already does where both run on one address.
2. **The employees page gets a tick, «هذه الوحدة وحدها»,** shown once a unit is chosen. Choosing a unit now takes in what is under it (design §5). Without the tick, the home's row for those directly in الإدارة العامة would open the whole company.
3. **Dates on the home are as everywhere in the dashboard:** «السبت 2027-01-02 · 10:04», not «2 كانون الثاني» as the design's sketch has it. The dashboard names that month «يناير» elsewhere.
4. **«عند مدير الموارد البشرية» is offered on «قيد الاعتماد» alone** on the requests page: on the other tabs it could only find nothing.
5. **While no required paper is set, ناقصة opens «الأوراق المطلوبة»,** where they are set.

## Global Constraints

**Branch (prerequisite, cut only on the owner's yes).** `hr-home-and-exports-dashboard`, from `origin/main` (`d4c6204`), local. The backend's file and documents go on its branch `hr-home-reports` (`749ecca`). If either base differs, stop and ask.

**Git.** Never stage, commit or push without the owner's explicit ask; this plan has no commit step. Re-check `git status` and re-read a file before editing: another agent may edit these trees. The untracked PDF in the backend's `docs` never goes in.

**Copy.** Arabic. Names are drawn as text, never as HTML. Numbers, dates and times in `<bdi dir="ltr">`.

**A number that is absent is a number the reader may not see.** It is left out, never drawn as 0. A 0 is drawn, in grey.

**Every address opens the list that gives the same number.** An address is made of the page's own keys, and the page reads it with its own reader.

**Requests** through `api` with `parseApiError`; no retry button on 403, 404 or 422.

**Pure helpers** import nothing that touches `import.meta`, use `.js` extensions, and never share a name with a screen up to case or extension.

**Verification** — "the dashboard checks" below: `npm test`; `npx eslint --rule 'react/prop-types: off' --ext .js,.jsx <files written or changed>`; `VITE_API_URL=https://api.example.invalid npm run build`. The three run at the same time.

## Review Focus

1. **The row of those directly in الإدارة العامة is pressed.** The list shows them alone, with the same total. Test: `a row opens its own people` (Task 4).
2. **A reader with one permission, or over one unit.** They see their lines alone and «ضمن وحداتك», and no 0 for what they may not see. Test: `what a reader with one permission sees` (Task 4).
3. **The home is left open past midnight, then a number is pressed.** The list is of the day the number was for. Test: `each number opens the list it counted` (Task 4), by the `date` in the address.
4. **An old or hand-edited address of the employees page.** What the server would refuse is dropped, `activity_type` for someone without the pay permission included. Test: `what the address may ask` (Task 2).
5. **The server refuses a file, or the filters change while it is made.** The server's sentence shows and nothing is saved; the file is of the filters as they were when pressed. Walked in Task 5.

---

### Task 1: «تصدير إلى Excel», on four pages

**Files:**
- Create: `src/components/ExportButton.jsx`, `src/utils/listExport.js`, `src/utils/listExport.test.js`; in `alraqi-erp-system`: `config/cors.php`
- Modify: `src/sections/hr/contracts/Contracts.jsx`, `src/sections/hr/separations/Separations.jsx`, `src/sections/attendance/AttendanceMonthly.jsx`, `src/sections/leave/LeaveRegister.jsx`, `src/data/auditEvents.js`, `src/sections/leave/LeaveRequest.jsx` (its comment on the header is no longer true)
- Test: `src/sections/system/auditFormat.test.js`; in `alraqi-erp-system`: `tests/Feature/Exports/ExportDownloadTest.php`

**Interfaces — Produces:**
- `exportPath(path, params)` → `{path}/export?…` with every param but `page` and `per_page`; no `?` when none is left.
- `canExport({ loading, error, total, problem })` → boolean.
- `<ExportButton path params title ready />`: `title` is the page's, and names the file as `{title}-{todayInDamascus()}.xlsx` only when the server's name cannot be read.
- `EVENT_META.hr_report_exported` = `M("hr", "info")`, in words «تصدير تقرير إلى Excel».

- [ ] **Step 1: Write the failing tests:**

```js
const read = (search) => (key) => new URLSearchParams(search).get(key);

test("an export asks what its list asks, without the page", () => {
  const params = { state: "missing", search: "أحمد علي", page: 3, per_page: 15 };
  assert.equal(exportPath("/hr/contracts", params), `/hr/contracts/export?${new URLSearchParams({ state: "missing", search: "أحمد علي" })}`);
  assert.equal(exportPath("/hr/employees", { page: 1, per_page: 10 }), "/hr/employees/export");
});

test("each page's tab, filters and order reach its file", () => {
  const sent = (params) => Object.fromEntries(new URLSearchParams(exportPath("/x", params).split("?")[1]));
  assert.deepEqual(sent(contractsParams(contractsQuery(read("tab=ended&department_id=3&without_copy=1&page=2")))),
    { state: "ended", department_id: "3", without_copy: "1" });
  assert.deepEqual(sent(separationsParams(separationsQuery(read("tab=closed&from=2027-01-01&to=2027-01-02")))),
    { state: "closed", from: "2027-01-01", to: "2027-01-02" });
  const month = monthlyFiltersFromSearch(read("month=12&year=2026&has_absences=1&sort=-absent_days"), defaultMonthlyFilters());
  assert.deepEqual(sent(buildMonthlyParams(toMonthlyQuery(month))),
    { month: "12", year: "2026", has_absences: "1", sort: "-absent_days" });
  const leaves = registerFiltersFromSearch(read("mode=range&from=2026-12-01&to=2026-12-31&statuses=1,2&sort=end_date"), defaultRegisterFilters());
  assert.deepEqual(sent(buildRegisterParams(4, 15, toQueryFilters(leaves))),
    { from: "2026-12-01", to: "2026-12-31", statuses: "1,2", sort: "end_date" });
});

test("when a list may be exported", () => {
  const ready = { loading: false, error: null, total: 3, problem: null };
  assert.equal(canExport(ready), true);
  for (const why of [{ loading: true }, { error: "تعذر" }, { total: 0 }, { total: undefined }, { problem: "حدّد اليوم." }]) {
    assert.equal(canExport({ ...ready, ...why }), false);
  }
});
```

  in `auditFormat.test.js`: the event is known, in the group `hr`, with that label. In PHP, `test_a_browser_on_another_origin_may_read_the_files_name`: an export asked with `Origin: https://dashboard.example` answers `Access-Control-Expose-Headers: Content-Disposition`.
- [ ] **Step 2: Run** `npm test`, and `php artisan test tests/Feature/Exports/ExportDownloadTest.php` — Expected: FAIL: no module, no event, no header.
- [ ] **Step 3: Implement.**
  - `config/cors.php` returns `exposed_headers` alone; the framework merges the rest of its own.
  - The button: `btn btn-success-light btn-wave`, a file icon, «تصدير إلى Excel»; while the file is made, a spinner and «يُجهَّز الملف…», disabled. It calls `downloadFile(exportPath(path, params), …)`. A failure is a toast: the first of `errors`, else `message`; none on 429, which `api.js` already says.
  - It stands in `PageHeader`'s children, before the page's other buttons, where it wraps on a narrow screen. `ready` is `canExport(…)`: contracts and end of service by `meta.total`; the monthly report by `report.rows.length`, off while `refreshing` too; leave by `meta.total` once `settled`. `problem` is the page's own.
- [ ] **Step 4: Run** the dashboard checks; the PHP test; `vendor/bin/pint --test config/cors.php tests/Feature/Exports` — Expected: PASS.

---

### Task 2: The employees page

**Files:**
- Create: `src/redux/actions/employeesParams.js`, `employeesParams.test.js`
- Modify: `src/redux/actions/employeesActions.jsx` (its sort keys and `buildListParams` move out), `src/sections/hr/Employees.jsx`, `src/sections/hr/EmployeeFilters.jsx`, `src/data/hrEnums.js` (`STATUS_FILTER_OPTIONS`: `{ value: "employed", label: "الحاليون" }` before the three)

**Interfaces — Consumes:** `ExportButton`, `canExport`. **Produces:**
- `EMPTY_EMPLOYEE_FILTERS`: `status, department_id, unit_only, job_title_id, employment_type, activity_type, hired_from, hired_to, search, sort`, all `""`.
- `employeeFiltersFromSearch(get, { salary })` → the same shape. `activity_type` only with `salary`. What the server would refuse is dropped, and `unit_only` without a unit.
- `employeeFiltersProblem(filters)` → «تاريخ التعيين (إلى) يجب أن يكون بعد (من) أو مساوياً له.» or `null`.
- `buildEmployeesParams(page, perPage, filters)`: `status: "employed"` is sent as `employed: 1`; a unit with `with_sub_units: 1`, unless `unit_only`.
- `EMPLOYEE_SORT_KEYS`, `isValidEmployeeSort`, unchanged.

- [ ] **Step 1: Write the failing tests:**

```js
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
});

test("what the address may ask", () => {
  assert.deepEqual(ask("employment_type=4&hired_from=2027-01-01&hired_to=2027-01-02&job_title_id=7&search= أحمد &sort=-hire_date"),
    { ...page, employment_type: 4, hired_from: "2027-01-01", hired_to: "2027-01-02", job_title_id: 7, search: "أحمد", sort: "-hire_date" });
  assert.deepEqual(ask("status=9&department_id=x&employment_type=5&hired_from=2026-02-31&sort=full_name&activity_type=1"), page);
  assert.deepEqual(ask("activity_type=1", true), { ...page, activity_type: 1 });
});

test("dates the wrong way round are not asked", () => {
  assert.equal(employeeFiltersProblem(from("hired_from=2027-01-02&hired_to=2027-01-01")), "تاريخ التعيين (إلى) يجب أن يكون بعد (من) أو مساوياً له.");
  assert.equal(employeeFiltersProblem(from("hired_from=2027-01-02")), null);
});
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The filters stand in two rows: the six that exist, then نوع التوظيف (`EMPLOYMENT_TYPE_OPTIONS`), «التعيين من», «التعيين إلى» and «مسح الفلاتر». The status value is now a word or a number: compare as strings.
  - The unit's label becomes «الوحدة وما تحتها». Under it, while a unit is chosen, the tick «هذه الوحدة وحدها»; choosing another unit clears it.
  - While there is a problem it shows under the filters, and the list is neither asked for nor drawn.
  - The button before «إضافة موظف», for whoever can open the page.
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 3: The absence switch, and «عند مدير الموارد البشرية»

**Files:**
- Create: `src/sections/attendance/absentFilters.js`, `absentFilters.test.js`
- Modify: `src/redux/actions/attendanceParams.js`, `src/sections/attendance/AbsentToday.jsx`; `src/sections/hr/requests/requestsQuery.js`, `RequestsFilters.jsx`, `AdministrativeRequests.jsx`; `src/sections/approvals/approvalFilters.js`, `ApprovalFilterBar.jsx`, `src/redux/actions/approvalsParams.js`
- Test: `requestsQuery.test.js`, `approvalFilters.test.js`, `approvalsParams.test.js`

**Interfaces — Produces:**
- `defaultAbsentFilters(now)`, `absentFiltersFromSearch(get, defaults)`: the daily ones with `state`, `""` or `"not_yet"`. `buildAbsentParams` sends `state` when it is `"not_yet"`.
- `requestsQuery` gains `with_hr`, `""` or `"1"`, kept on `pending` alone; `requestsParams` sends it as `1`. `countOf(counts, tab, query)` → `null` for the other tabs while it is on.
- `defaultListFilters()` gains `with_hr: ""`, the inbox's filters do not; `buildApprovalListParams` sends `with_hr: 1`.

- [ ] **Step 1: Write the failing tests:**

```js
// absentFilters.test.js
const from = (search) => absentFiltersFromSearch((key) => new URLSearchParams(search).get(key), defaultAbsentFilters());

test("the absence page asks for one of two states", () => {
  assert.deepEqual(buildAbsentParams(1, 15, from("date=2027-01-02&state=not_yet")), { page: 1, per_page: 15, date: "2027-01-02", state: "not_yet" });
  assert.deepEqual(buildAbsentParams(1, 15, from("date=2027-01-02&state=absent")), { page: 1, per_page: 15, date: "2027-01-02" });
});

// requestsQuery.test.js
test("with HR's manager, among those nobody has decided", () => {
  assert.equal(requestsParams(from("with_hr=1")).with_hr, 1);
  assert.equal("with_hr" in requestsParams(from("with_hr=1&tab=approved")), false);
  assert.equal("with_hr" in requestsParams(from("with_hr=yes")), false);
  assert.equal(isFiltered(from("with_hr=1")), true);
  const counts = { pending: 2, approved: 0, rejected: 0, withdrawn: 0 };
  assert.deepEqual([countOf(counts, "pending", from("with_hr=1")), countOf(counts, "approved", from("with_hr=1")), countOf(counts, "approved", from(""))], [2, null, 0]);
});
```

  in the approvals' tests: the list reads `with_hr=1` and sends `1`; the inbox reads and sends none.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The switch is two buttons above the filters, «غائبون | لم يسجّلوا بعد», in a labelled `role="group"` with `aria-pressed`. «مسح الفلاتر» leaves it as it is. On the second, the line «من بدأ دوامهم ولم ينتهِ، ولم يسجّلوا حضوراً بعد.» and, with nobody, «لا أحد بدأ دوامه ولم يسجّل حضوره.» «تسجيل عذر» is on both.
  - The tick «عند مدير الموارد البشرية» is beside النوع on the requests page, and beside نوع الطلب on «كل الطلبات».
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 4: HR's home

**Files:**
- Create: `src/sections/hr/home/homeView.js`, `homeView.test.js`, `HrHome.jsx`, `UnitsTable.jsx`
- Modify: `src/data/permissionsCatalog.js` (`HR_HOME_PERMISSIONS`), `src/data/Routingdata.jsx` (90, `hr/home`), `src/data/Sidemenudata.jsx` (first under «الموارد البشرية»), `src/sections/dashboard/Dashboard.jsx` (a tile after «الموظفين»), `src/sections/performance/useReport.js` (`refreshing`)

**Interfaces — Consumes:** the readers and builders of Tasks 1–3 (in the test), `contractsSearch`, `separationsSearch`, `papersSearch`, `requestsSearch`, `WEEKDAY_NAMES`. **Produces:**
- `HR_HOME_PERMISSIONS` = `hr.employees.view`, `hr.papers.manage`, `hr.contracts.manage`, `hr.separations.manage`, `hr.requests.view`; the route, the menu and the tile ask for any of them.
- `homeCards(home)` → `[{ key, title, partial, lines: [{ key, label, count, to, text }] }]`, in the order `employees, attendance, contracts, papers, waiting`. `to` is relative to the base. `text` is said instead of a `null` count, else `null`. A card with no lines is left out; `partial` is `whole_company === false`.
- `unitRows(table)` → `[{ key, name, dissolved, to, total, cells: [{ count, to }] }]`. `to` is `null` with no link; a cell's also at 0 and under «غير محدد».
- `exportLinks(permissions)` → `[{ key, label, to }]`.
- `dayText(date)` → `"الخميس 2026-12-31"`.
- `useReport` also gives `refreshing`, true from `refresh()` until its answer.

- [ ] **Step 1: Write the failing tests** (`HOME` is the example of §8.11, with a second row `{ unit: { id: 1, name: "الإدارة العامة" }, with_sub_units: false, linked: true, counts: [1, 0, 0, 2], total: 3 }`):

```js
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
// The page an address opens, and what that page then asks the server.
const opened = (to) => {
  const [path, search] = to.split("?");
  const { page, per_page, ...asked } = PAGES[path]((key) => new URLSearchParams(search).get(key));
  return [path, asked];
};
const linesOf = (home) => homeCards(home).flatMap(({ lines }) => lines);

test("each number opens the list it counted", () => {
  const month = { from: "2027-01-01", to: "2027-01-02" };
  const today = { date: "2027-01-02" };
  const home = { ...HOME, employees: { ...HOME.employees, left_unrecorded: 1 } };
  assert.deepEqual(linesOf(home).map(({ key, count, to }) => [key, count, ...opened(to)]), [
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
  ]);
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
  const types = [{ value: 1, label: "متعاقد" }, { value: null, label: "غير محدد" }];
  const rows = unitRows({ types, rows: [
    { unit: { id: 5, name: "إدارة قديمة" }, with_sub_units: true, linked: false, counts: [1, 0], total: 1 },
    { unit: null, with_sub_units: false, linked: false, counts: [0, 2], total: 2 },
    { unit: { id: 2, name: "إدارة المشاريع" }, with_sub_units: true, linked: true, counts: [0, 4], total: 4 },
  ] });
  assert.deepEqual(rows.map(({ name, dissolved, to }) => [name, dissolved, to === null]),
    [["إدارة قديمة", true, true], ["بلا وحدة", false, true], ["إدارة المشاريع", false, false]]);
  assert.equal(rows[2].cells[1].to, null);
});

test("what a reader with one permission sees", () => {
  const leavers = homeCards({ date: HOME.date, month_from: HOME.month_from, employees: { whole_company: false, left: 0, left_unrecorded: 0 } });
  assert.deepEqual(leavers.map(({ key, partial, lines }) => [key, partial, lines.map((line) => [line.key, line.count])]), [["employees", true, [["left", 0]]]]);
  assert.deepEqual(homeCards({ date: HOME.date, month_from: HOME.month_from }), []);
});

test("what cannot be counted is said", () => {
  const lines = linesOf({ ...HOME, papers: { ...HOME.papers, required_set: false, missing: null }, waiting: { whole_company: true, hr_manager: false, requests: null, leave: null } });
  const missing = lines.find(({ text }) => text === "لم تُحدَّد الأوراق المطلوبة بعد.");
  assert.equal(missing.to, "hr/papers?tab=required");
  assert.deepEqual(lines.slice(-2).map(({ text, to }) => [text, to]), Array(2).fill(["منصب مدير الموارد البشرية شاغر.", null]));
  assert.equal(linesOf({ ...HOME, attendance: { ...HOME.attendance, last_working_day: null } }).some(({ key }) => key === "last_day"), false);
  assert.equal(linesOf(HOME).find(({ key }) => key === "last_day").label, "غابوا الخميس 2026-12-31");
});

test("the files a reader may make", () => {
  assert.deepEqual(exportLinks(["attendance.records.view", "hr.separations.manage"]).map(({ label, to }) => [label, to]),
    [["الدوام الشهري", "attendance/monthly"], ["المغادرون", "hr/separations?tab=closed"]]);
  assert.deepEqual(exportLinks([]), []);
});
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement** `HrHome.jsx` on `useReport("/hr/home", {})`.
  - Title «لوحة الموارد البشرية». Beside it `dayText(date)` and the time of `as_of`, and ⟳ with the label «تحديث», off while `refreshing`; the numbers stay until the new ones come.
  - Cards as the design's sketch: الموظفون, العقود, الأوراق on the wide side; اليوم, «ينتظر الموارد البشرية», «ملفات Excel» on the narrow one; one column below `xl`. «ضمن وحداتك» beside a partial card's title.
  - Labels: الحاليون (large)، موقوفون، التحق هذا الشهر، غادر هذا الشهر، غادر بلا سبب مسجَّل (only above 0)؛ حضروا، لم يسجّلوا بعد، في إجازة، غائبون، غابوا {day}؛ تنتهي قريباً، منتهية، بلا عقد؛ ناقصة، منتهية، تنتهي قريباً, with «عدد الموظفين» under that title؛ أوراق للمراجعة، طلبات إدارية، طلبات إجازة.
  - A line is one `Link` over its label and its number, 0 in `text-muted`. `text` stands where the number would.
  - `UnitsTable`: الإدارة, the server's types, المجموع, and the row المجموع; a dissolved one says «وحدة محلولة» beside its name. It scrolls sideways inside its card.
  - «ملفات Excel»: الموظفون، الدوام الشهري، الإجازات، العقود، المغادرون, each by the permission of its page, and «التصدير من أعلى كل صفحة، بما فيها من فلاتر.» The card is there while the numbers load, and when they fail: `StatePanel` is around the other cards only.
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 5: Documents, whole checks, a walk, the review

**Files:**
- Modify: `docs/MANUAL_DASHBOARD_TEST_SCENARIOS.md` (§18.12 «HR's home and the Excel files», from E2E-171; the coverage map and the route), and in `alraqi-erp-system`: `docs/API_DOCUMENTATION.md` (§8.12 on the file's name; a changelog line), the design (its status, and in §13 the calls above and the rulings), `docs/START_HERE.md`

- [ ] **Step 1: Scenarios**, one per screen and per Review Focus line, marked not executed until walked.
- [ ] **Step 2: The dashboard checks, and the backend's whole suite** in parallel parts with `vendor/bin/pint --test` — Expected: PASS; 3,116 passing and 1 skipped in the backend.
- [ ] **Step 3: Walk** on a throwaway SQLite database (`.env.walk`, `APP_ENV=walk`, `php -S 127.0.0.1:8010` from `public/`, Vite on 5180), never `raqi_erp`, moving inside the app; remove `.env.walk` and the walk's settings after. Accounts: HR over the company with every permission; a manager of one unit with `hr.employees.view` and `attendance.records.view`; one with `hr.separations.manage` alone; a manager with attendance alone; an employee. People as the backend's tests have them: in sub-units, directly in الإدارة العامة, in no unit, in a dissolved one, suspended, returned, departed, with no type. Walk:
  - every line of the home, and a row and a cell of the table: the list's total is the number pressed;
  - the home as each account: cards, «ضمن وحداتك», the menu item, the tile, the address by someone with no permission;
  - no paper required yet; HR's post vacant; the server stopped, then «إعادة المحاولة» and a link of «ملفات Excel»; ⟳ twice quickly;
  - each page's file, under a tab, a filter and an order: the name on the disk, the rows and the summary against the screen; the button while the list is empty, while the file is made, with dates the wrong way round;
  - a 422 and a 403 of an export, by changing the request; filters changed while a file is made; the session ended before pressing;
  - the employees page: الحاليون, a unit with and without what is under it, both dates, the type; the absence switch before and after a shift's end, and an excuse from each side; the tick on both pages;
  - two downloads that existed before, a paper and a document: their names, now the server's;
  - the audit log filtered on the new event; each screen at a phone's width and in dark mode.

  The five files are then opened in Excel once more, as the browser saved them. Mark what was walked; name what was not.
- [ ] **Step 4: Final review** of both branches against this plan, the design and the Review Focus, by one independent reviewer, as the execution skill says.

---

## Left for later

Committing, pushing and merging, each on the owner's word; the backend first or together, since these screens need it. No migration. The home shows HR the employees and attendance and little else until someone is given `hr.contracts.manage`, `hr.separations.manage`, `hr.papers.manage` and `hr.requests.view` (design §11).
