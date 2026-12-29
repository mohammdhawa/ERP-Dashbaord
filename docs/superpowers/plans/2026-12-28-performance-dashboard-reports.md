# Performance evaluation — dashboard part 3 (the reports and the monthly board): Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** المدير العام, HR and managers read what the evaluations add up to, on one page of tabs with a page for each unit and person, and follow each month's attendance and tasks on a board without scores.

**Architecture:** One additive backend task: two answers listing what each reader may choose from, on the reach the reports already use. The rest extends `src/sections/performance/`: `.jsx` screens over pure `*.js` helpers tested with `node --test`, and one hook, `useReport`, that never shows an answer under filters it was not asked with.

**Tech Stack:** Laravel 12, PHPUnit, Pint (backend). React 18, react-bootstrap, react-select, axios, `node --test` (dashboard). No new dependency.

**Spec:** `docs/superpowers/specs/2026-12-28-performance-dashboard-reports-design.md` ("the design"). The contract is `alraqi-erp-system/docs/API_DOCUMENTATION.md` §23.18–§23.19 ("§n" below).

**Repositories:** Task 1 in `alraqi-erp-system` ("the backend"); Tasks 2–7 in `erp-dashboard`; Task 8 in both.

## Calls this plan makes (for the owner to check)

1. **A unit's page asks for two reports** (`company` narrowed to it, and `periods`), and each shows or fails in its own card: one failing does not hide the other.
2. **A unit or period in the address that is not among the reader's choices** shows in its picker as «وحدة #7» or by the period's own name, never as an empty picker over narrowed numbers. No report's answer gives the unit's name, so the number is all there is.
3. **A month outside 2026 to this year** in the board's address opens the current month. A later month of this year is kept, and says it has not begun.
4. **Sorting puts a missing figure last** in both directions.

## Global Constraints

**Branches (prerequisite, cut only on the owner's yes).** Backend: `performance-dashboard-reports-api`, from `performance-dashboard-route-api` (`58be9ea`). Dashboard: `performance-dashboard-reports`, from `performance-dashboard-route` (`61f3e6c`). If either base differs, stop and ask.

**Git.** Never stage, commit or push without the owner's explicit ask; this plan has no commit step. Re-check `git status` and re-read a file before editing: another agent may edit these trees. `docs/دراسة أتمتة الإدارة الهندسية.pdf` in the backend never goes into git.

**Figures.** Nothing is averaged, summed or banded in the dashboard but «لم يصدر» = `evaluated − issued − pending`. A missing average, rate or score is «—», never 0. The board shows no score, no band and no colour that judges a person.

**Copy.** Arabic. Labels from the server where it sends them; refusals as the server words them; a 422 shows its first `errors` message. Text people typed is drawn as text with `whiteSpace: "pre-wrap"`. Numbers with a sign or a slash are drawn `dir="ltr"`.

**Requests** through `api` with `parseApiError`; no retry button on 403, 404 or 422.

**Pure helpers** import nothing that touches `import.meta`, use `.js` extensions, and never share a name with a screen up to case or extension (the repo's own test).

**Wide tables** use `<Table responsive>`: they scroll inside their card, the page does not.

**Lint:** files this plan writes or changes lint clean with `npx eslint --rule 'react/prop-types: off' --ext .js,.jsx <files>`.

**Verification.** Backend: the whole suite (in isolated parallel parts, or `php artisan test` alone) and `vendor/bin/pint --test`. Dashboard: `npm test`, the lint above, `VITE_API_URL=https://api.example.invalid npm run build` — "the dashboard checks" below. A walk on a throwaway SQLite database (`.env.walk`, `APP_ENV=walk`, `php -S 127.0.0.1:8010` from `public/`, Vite on 5180), never `raqi_erp`, moving inside the app; remove `.env.walk` and the walk configs after.

## Review Focus

1. **Filters changed while an answer is on its way**: neither the old numbers nor the late answer may stand under the new filters. Test: `an answer shows only under the request it was asked with` (Task 3).
2. **A manager before the first cycle, or of an empty unit**: the page says «لا تقييمات في نطاقك بعد.», with no error and no empty pickers. Test: `test_a_reader_with_nobody_yet_is_offered_nothing` (Task 1), `no quarters means no default period` (Task 2).
3. **A unit whose parent is outside the reader's reach**: it still shows, at the top level; no row is dropped. Test: `a unit whose parent is not listed stands at the top` (Task 2).
4. **Everyone pending**: counts show, the average is «—», and no band has a share (no division by zero). Test: `no results, no shares` (Task 3).
5. **A person whose year has a gap** (issued, then not issued, with a criterion nobody scored): each quarter stays in its own column, with the reason in place of a result. Test: `a quarter not issued keeps its column` (Task 3).

---

### Task 1: What each reader may choose from (backend)

**Files:**
- Create: `app/Modules/Performance/Services/Reports/ReachedUnits.php`, `app/Modules/Performance/Services/Reports/ReportChoices.php`
- Modify: `app/Modules/Performance/Services/Reports/PerformanceReports.php` (`units()` uses `ReachedUnits`), `app/Modules/Performance/Controllers/ReportController.php`, `app/Modules/Performance/Controllers/MonthlyBoardController.php` (from `__invoke` to `show`, beside `filters`), `app/Modules/Performance/routes.php`
- Test: `tests/Feature/Performance/ReportChoicesTest.php`
- Modify: `docs/API_DOCUMENTATION.md` §23.18, §23.19; `postman/Alraqi-ERP.postman_collection.json` (two requests, inserted as text so nothing else changes)

**Interfaces:**
- Consumes: `ReportReach::assertAny(User)`, `evaluations(User)`, `employees(User)`; `ManagersToday::pathUp(Collection, ?int)`; `UnitManagers::unitOf(Employee)`, `unitsOfAll(Collection)`.
- Produces:
  - `ReachedUnits::listed(Collection $tree, array $unitIds, ?Employee $reader): list<int>` — `$tree` is every unit by id, dissolved ones too; the units given and those above them, up to where they meet or the reader's own unit if that is above (never the board); by depth, then name, then id. It is the tree of `units()`, moved, `meeting()` with it.
  - `ReachedUnits::described(Department $unit): array{id: int, name: string, parent_id: ?int, dissolved: bool}`, used by `units()` too.
  - `ReportChoices::reports(User): array{quarters: list<array{year: int, quarter: int, label: string, closed: bool}>, units: list<array>, people: list<array{id: int, full_name: string, employee_number: string}>}`. Quarters newest first. `closed`: some reached evaluation of it is what `ResultRows` reads as issued (`withStanding()`) or not issued (none standing, and status `NotIssued` or a `Reopened` event). People by first name, last name, id, departed ones too, as `EmployeeStub`.
  - `ReportChoices::monthly(User): array{units: list<array>}` — by where each of `ReportReach::employees()` is placed today (the unit they manage, else theirs).
  - `GET /api/performance/reports/filters` (`performance.reports.filters`), `GET /api/performance/monthly/filters` (`performance.monthly.filters`). Both call `assertAny` first. `filters` is not in `PerformanceReports::REPORTS`, so the two routes do not meet.

- [ ] **Step 1: Write the failing tests** in `ReportChoicesTest` (`RefreshDatabase`, `RouteFixtures`, `setUpRoute()`, as `ReportTest`), with `choices(string $as, string $of = 'reports'): TestResponse` getting `/api/performance/{$of}/filters`, and `ids(TestResponse, string $key): array` plucking `data.{$key}.*.id`:

```php
public function test_a_manager_is_offered_only_whom_they_reach(): void
{
    $response = $this->choices('headA')->assertOk()
        ->assertJsonPath('data.quarters', [['year' => 2027, 'quarter' => 1, 'label' => 'الربع الأول 2027', 'closed' => false]]);
    $this->assertSame([$this->units['a']->id, $this->units['a1']->id], $this->ids($response, 'units'));
    $this->assertEqualsCanonicalizing([$this->id('headA1'), $this->id('staff'), $this->id('staff2')], $this->ids($response, 'people'));

    $this->assertSame([$this->units['a1']->id], $this->ids($this->choices('headA1'), 'units'));
}

public function test_a_quarter_is_closed_once_something_in_it_is(): void
{
    $this->publish('staff');
    $this->secondQuarter([]);

    $this->assertSame([[2, false], [1, true]], array_map(static fn (array $q): array => [$q['quarter'], $q['closed']], $this->choices('headA1')->json('data.quarters')));
    // Closed for whoever reaches that result only.
    $this->assertSame([false, false], array_column($this->choices('headPerf')->json('data.quarters'), 'closed'));
}

public function test_the_units_offered_are_the_units_reported(): void
{
    $this->publish('staff');
    $this->units['a1']->delete();
    Sanctum::actingAs($this->user('gm'));
    $reported = array_column($this->getJson('/api/performance/reports/units?year=2027&quarter=1')->json('data.units'), 'unit');

    $this->assertSame($reported, $this->choices('gm')->json('data.units'));
    $this->assertContains(['id' => $this->units['a1']->id, 'name' => 'وحدة A1', 'parent_id' => $this->units['a']->id, 'dissolved' => true], $reported);
}

public function test_a_reader_with_nobody_yet_is_offered_nothing(): void
{
    $this->choices('headB')->assertOk()->assertJsonPath('data', ['quarters' => [], 'units' => [], 'people' => []]);
}

public function test_the_board_offers_todays_units(): void
{
    Employee::findOrFail($this->id('staff'))->update(['department_id' => $this->units['b']->id]);

    $this->assertSame([$this->units['b']->id], $this->ids($this->choices('headB', 'monthly')->assertOk(), 'units'));
    $this->assertSame([], $this->ids($this->choices('headB'), 'units'));
}

public function test_whoever_reads_no_report_is_offered_none(): void
{
    $this->choices('staff')->assertForbidden()->assertJsonPath('message', ReportReach::CANNOT);
    $this->choices('staff', 'monthly')->assertForbidden();
}
```

Also `test_a_quarter_closed_without_a_result_counts` (staff completed with every criterion «غير متاح» but one, carried until it closes as not issued → `closed` true), and `test_the_choices_cost_the_same_for_ten_and_for_sixteen`, counting queries as `MonthlyBoardTest::queries()` does.

- [ ] **Step 2: Run** `php artisan test tests/Feature/Performance/ReportChoicesTest.php` — Expected: FAIL, 404 on both paths.
- [ ] **Step 3: Implement** `ReachedUnits`, move `units()` onto it, then `ReportChoices`, the two actions and routes. Read ids with `toBase()` queries, not whole evaluations.
- [ ] **Step 4: Run** `php artisan test tests/Feature/Performance` — Expected: PASS, `ReportTest` and `MonthlyBoardTest` unchanged. `vendor/bin/pint --test` — Expected: clean.
- [ ] **Step 5: Document** both answers in §23.18 and §23.19 (⚙️ 2026-12-28), and add «Report choices» and «Board choices» to Postman beside their reports. Check the collection still parses and that its diff is additions only.

---

### Task 2: The address, the period and the tree (dashboard, pure)

**Files:**
- Create: `src/sections/performance/reportQuery.js`, `src/sections/performance/reportQuery.test.js`, `src/sections/performance/boardQuery.js`, `src/sections/performance/boardQuery.test.js`

**Interfaces — `reportQuery.js`:**
- `REPORT_TABS` — `[{key, label}]`: `company` «الإجمالي», `units` «الوحدات», `top` «المتميزون», `attendance` «الحضور», `tasks` «المهام», `training` «الاحتياجات التدريبية».
- `reportQuery(get) -> {tab, year, quarter, department_id}`, all strings; an unknown tab is `company`; a year outside 2026–2100 is "" and takes its quarter with it; a year with no valid quarter is the whole year.
- `reportSearch(query) -> URLSearchParams` — only what is set, `tab` only when not `company`.
- `defaultPeriod(quarters) -> {year, quarter} | null` — strings; the first `closed`, else the first.
- `periodOf(query, quarters) -> {year, quarter} | null` — the address's, else the default.
- `periodParams({year, quarter}, department_id = "")` — the request's `year`, and `quarter` and `department_id` when set.
- `yearOptions(quarters, year) -> string[]` — newest first, the current one added if missing.
- `quarterOptions(quarters, {year, quarter}) -> [{value, label}]` — «السنة كاملة» (value "") first, then that year's quarters in order, the current one added if missing; labels from `QUARTERS`.
- `withYear(period, year, quarters) -> {year, quarter}` — keeps the quarter if the new year has it, else the whole year.
- `yearsWindow(year) -> {from_year, to_year}` — numbers: five years ending at it, never before 2026.
- `treeRows(rows, unitOf = (row) => row) -> [{row, depth}]` — each unit under its parent, siblings in the order given; one whose parent is not listed starts at depth 0.
- `unitOptions(units, department_id) -> [{value, label, depth, dissolved}]` — from `treeRows`; a chosen unit not listed is added as «وحدة #7».

**Interfaces — `boardQuery.js`:**
- `boardQuery(get, now = new Date()) -> {month: "YYYY-MM", department_id}`; `boardSearch(query, now) -> URLSearchParams` (the current month left out); `boardProblem(month, now) -> string | null` («لا تُعرض لوحة شهر لم يبدأ.»); `boardYears(now) -> string[]`, 2026 to this year. The current month is `todayInDamascus`'s.

- [ ] **Step 1: Write the failing tests:**

```js
const Q = (year, quarter, closed) => ({ year, quarter, label: "", closed });
const from = (text) => { const s = new URLSearchParams(text); return (key) => s.get(key); };

test("the page opens on the newest quarter with something closed", () => {
  assert.deepEqual(defaultPeriod([Q(2027, 2, false), Q(2027, 1, true), Q(2026, 4, true)]), { year: "2027", quarter: "1" });
  assert.deepEqual(defaultPeriod([Q(2027, 2, false), Q(2027, 1, false)]), { year: "2027", quarter: "2" });
});

test("no quarters means no default period", () => {
  assert.equal(defaultPeriod([]), null);
  assert.equal(periodOf(reportQuery(from("")), []), null);
});

test("a year alone in the address is the whole year", () => {
  assert.deepEqual(periodOf(reportQuery(from("year=2027")), [Q(2027, 1, true)]), { year: "2027", quarter: "" });
});

test("what makes no sense in the address is dropped", () => {
  assert.deepEqual(reportQuery(from("tab=x&year=1999&quarter=2&department_id=-3")), { tab: "company", year: "", quarter: "", department_id: "" });
  assert.equal(reportQuery(from("year=2027&quarter=7")).quarter, "");
});

test("a period not among the choices still shows in its picker", () => {
  assert.deepEqual(yearOptions([Q(2027, 1, true)], "2026"), ["2027", "2026"]);
  assert.deepEqual(quarterOptions([Q(2027, 1, true)], { year: "2027", quarter: "3" }).map((o) => o.value), ["", "1", "3"]);
});

test("another year keeps the quarter only if it has it", () => {
  const quarters = [Q(2027, 1, true), Q(2026, 4, true)];
  assert.deepEqual(withYear({ year: "2027", quarter: "1" }, "2026", quarters), { year: "2026", quarter: "" });
});

test("five years at most, and none before 2026", () => {
  assert.deepEqual(yearsWindow("2027"), { from_year: 2026, to_year: 2027 });
  assert.deepEqual(yearsWindow("2033"), { from_year: 2029, to_year: 2033 });
});

test("each unit stands under its parent", () => {
  const units = [{ id: 1, parent_id: null }, { id: 2, parent_id: 1 }, { id: 3, parent_id: 1 }, { id: 4, parent_id: 2 }];
  assert.deepEqual(treeRows(units).map(({ row, depth }) => [row.id, depth]), [[1, 0], [2, 1], [4, 2], [3, 1]]);
});

test("a unit whose parent is not listed stands at the top", () => {
  assert.deepEqual(treeRows([{ id: 5, parent_id: 9 }]).map(({ row, depth }) => [row.id, depth]), [[5, 0]]);
});
```

Also: `the address and the query are each other's` (a round trip for a tab, year, quarter and unit); `an unknown unit is named by its number`; and for the board, with `now = new Date("2027-03-31T22:30:00Z")` (April in Damascus): `the board opens on the company's month` (`2027-04`), `a month to come is not asked for` (`2027-05` gives the message, `2027-04` null), `a month before the first year opens this one` (`2025-12`, `2028-01` and `2027-13` give `2027-04`).

- [ ] **Step 2: Run** `node --test "src/sections/performance/*Query.test.js"` — Expected: FAIL, modules not found. **Step 3: Implement. Step 4: Run** `npm test` — Expected: PASS.

---

### Task 3: The figures, as what to draw, and the hook (dashboard)

**Files:**
- Create: `src/sections/performance/reportView.js`, `src/sections/performance/reportView.test.js`, `src/sections/performance/useReport.js`

**Interfaces — `reportView.js`:**
- `shown(value) -> string | number` — «—» for null or undefined; 0 stays 0.
- `notIssued(summary) -> number` — `evaluated − issued − pending`.
- `bandSpread(bands) -> [{band, label, count, share}]` — the five in order from `BAND_LABELS`; `share` a percent of the whole for the bar's width only, 0 when there is none.
- `criteriaRows(criteria) -> [{criterion, code, label, average}]` — the eight, from `CRITERIA` and `criterionCode`.
- `ATTENDANCE_COLUMNS`, `TASK_COLUMNS`, `BOARD_TASK_COLUMNS` — `[{key, label}]`: أيام العمل، الإجازات، الغياب، التأخر، الخروج المبكر، بلا تسجيل خروج; المحسوبة، في موعدها، المتأخرة، غير المنجزة, plus «النسبة» (`on_time_rate`) in the reports and «لم يحن موعدها» (`upcoming`) on the board.
- `rateText(tasks) -> string` — the tasks screen's own, re-exported from `../tasks/statisticsFilters.js`.
- `narrowed(rows, term) -> rows` — by `employee.full_name` or `employee_number`, spaces and case aside.
- `sorted(rows, sort, valueOf) -> rows` — `sort` as `SortableTh` gives it (`key`, `-key`, ""); numbers as numbers, words by `localeCompare(…, "ar")`; a null last both ways; ties and "" keep the server's order; the input is not changed.
- `ofQuarters(n) -> string` — «من ربع واحد», «من ربعين», «من 3 أرباع», «من 4 أرباع».
- `personColumns(report) -> [{key, label, unit, issued, result, scores, attendance, tasks, training_need}]` — one per quarter; `result` is `resultText` (`listQuery.js`) or «لم يصدر: {reason}» («لم يصدر» with no reason); `scores` by criterion.
- `keptFor(answer, key)` — `answer.data` when `answer.key === key`, else null.

**`useReport(path, params, { enabled = true } = {}) -> {data, loading, error, onRetry}`** — `key` is `path` with its sorted params. `data` is `keptFor(answer, key)`, so it is null from the very render in which the filters change; `loading` is true whenever `enabled` and neither an answer nor an error is held for `key`. Only the latest request writes. `error` is the first of a 422's `errors`, else `message`; `onRetry` is undefined on 403, 404 and 422.

- [ ] **Step 1: Write the failing tests:**

```js
test("an answer shows only under the request it was asked with", () => {
  const answer = { key: "/a?year=2027", data: { n: 1 } };
  assert.deepEqual(keptFor(answer, "/a?year=2027"), { n: 1 });
  assert.equal(keptFor(answer, "/a?year=2026"), null);
  assert.equal(keptFor(null, "/a"), null);
});

test("no results, no shares", () => {
  assert.deepEqual(bandSpread({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }).map((b) => b.share), [0, 0, 0, 0, 0]);
  assert.equal(shown(null), "—");
  assert.equal(shown(0), 0);
});

test("the spread is each band's part of the whole", () => {
  assert.deepEqual(bandSpread({ 1: 1, 2: 3, 3: 0, 4: 0, 5: 0 }).map((b) => [b.label, b.count, b.share]).slice(0, 2), [["ممتاز", 1, 25], ["جيد جداً", 3, 75]]);
});

test("what was not issued is neither issued nor on its way", () => {
  assert.equal(notIssued({ evaluated: 9, issued: 2, pending: 6 }), 1);
});

test("a quarter not issued keeps its column", () => {
  const columns = personColumns({ quarters: [
    { year: 2027, quarter: 1, label: "الربع الأول 2027", state: "issued", result: "80.0", band: 2, unit: { id: 4, name: "قسم B" },
      criteria: [{ criterion: 1, score: 4 }, { criterion: 2, score: null }], attendance: null, tasks: null, training_need: null },
    { year: 2027, quarter: 2, label: "الربع الثاني 2027", state: "not_issued", result: null, band: null, unit: null,
      not_issued_reason: { value: 3, label: "أيام العمل أقل من الحد الأدنى" }, criteria: [], attendance: null, tasks: null, training_need: null },
  ] });
  assert.deepEqual(columns.map((c) => c.result), ["80.0 · جيد جداً", "لم يصدر: أيام العمل أقل من الحد الأدنى"]);
  assert.equal(columns[0].scores[2], null);
  assert.deepEqual(columns[1].scores, {});
});

test("sorting reads numbers as numbers and puts a missing one last", () => {
  const rows = [{ v: 9 }, { v: null }, { v: 10 }];
  const by = (sort) => sorted(rows, sort, (row) => row.v).map((row) => row.v);
  assert.deepEqual(by("v"), [9, 10, null]);
  assert.deepEqual(by("-v"), [10, 9, null]);
  assert.deepEqual(by(""), [9, null, 10]);
});
```

Also `the annual result says how many quarters it is of` (1 to 4) and `a name or a number narrows the people` (part of a name, a number, a blank term keeping all).

- [ ] **Step 2: Run** `node --test src/sections/performance/reportView.test.js` — Expected: FAIL. **Step 3: Implement** both files. **Step 4: Run** `npm test` and the lint — Expected: PASS.

---

### Task 4: «تقارير الأداء», with «الإجمالي» and «الوحدات» (dashboard)

**Files:**
- Create: `src/sections/performance/Reports.jsx`, `src/sections/performance/ReportFilters.jsx`, `src/sections/performance/ReportSummary.jsx`, `src/sections/performance/ReportUnitsTab.jsx`
- Modify: `src/components/Menuloop.jsx`, `src/data/menuAbilities.js` (its comment), `src/data/menuAbilities.test.js`, `src/data/Sidemenudata.jsx`, `src/data/Routingdata.jsx`

**Interfaces:**
- `ReportFilters({choices, period, department_id, onPeriod, onUnit})` — the year, the quarter and, when `onUnit` is given, the unit («الوحدة وما تحتها», a `react-select` indented by depth, a dissolved one «(ملغاة)», placeholder «كل الوحدات»).
- `ReportSummary({summary, reasons, wholeYear})` — the counts, the average, the band bar with its numbers, each criterion's average, the reasons. Task 6 reuses it.
- Route id 78 `performance/reports`, no permission; menu «تقارير الأداء» after «خطط التحسين», `requiresAbility: ["creates_documents", "views_reports"]`; `Menuloop` adds `views_reports: hasPermission(permissions, "performance.reports.view")`.

- [ ] **Step 1: Write the failing test** in `menuAbilities.test.js`: `a reports' reader who manages nothing sees the reports` — the list above passes with `{creates_documents: false, views_reports: true}` and fails with both false. It passes already, since `abilityAllows` is general: it pins the item's rule. The tests that drive this task are Tasks 2 and 3's.
- [ ] **Step 2: Implement:**
  - `Reports` asks `/performance/reports/filters` first. Refused: the `StatePanel` with the server's words. No `quarters`: «لا تقييمات في نطاقك بعد.» alone.
  - The person search: a `react-select` over `people` («الاسم — الرقم»), «ابحث عن موظف لفتح تقريره»; choosing goes to `performance/reports/people/{id}?year=`.
  - Tabs as `HrEntryGrid`'s `Nav`. Tab, period and unit are written to the address with `replace`, so Back leaves the page once and returns to the same view. A default period is not written until something is chosen.
  - Each tab is its own component calling `useReport`, mounted only while it is open.
  - Under the filters, when `showsMyLeave(user)`: «لا يدخل تقييمك في هذه الأرقام، فقد تختلف عمّا يراه غيرك.».
  - «الإجمالي»: `ReportSummary` over `totals` and `reasons`, then a row per `divisions` («بلا إدارة» for none) with المشمولون, صدر, لم يصدر, قيد الإجراء, المتوسط, the five bands. Nobody covered: «لا تقييمات في هذه الفترة.».
  - «الوحدات»: the two-way switch («مع ما تحتها» first), the table of the design's §5.1 through `treeRows`, and under it the criteria's averages for the same rows. A unit's name links to `performance/reports/units/{id}` with the period.
  - For a whole year, one line on both: «الأعداد للتقييمات: يُعدّ الموظف مرة عن كل ربع. أما المتوسط والتقديرات فللنتيجة السنوية لكل موظف.».
- [ ] **Step 3: Run** the dashboard checks — Expected: PASS.

---

### Task 5: The other four tabs (dashboard)

**Files:**
- Create: `src/sections/performance/ReportTopTab.jsx`, `src/sections/performance/ReportFiguresTab.jsx`, `src/sections/performance/ReportTrainingTab.jsx`, `src/sections/performance/PeopleTable.jsx`
- Modify: `src/sections/performance/Reports.jsx`

**Interfaces:**
- `PeopleTable({rows, columns, valueOf, personLink = null, footer = null, empty})` — the box that narrows, `SortableTh` headings sorting here, the person's name and number, their unit, the columns. `columns` is `[{key, label, cell?}]`. While narrowed, a line says «المجاميع لكل القائمة، لا لنتائج البحث.». Task 7 reuses it with no `personLink`.
- `ReportFiguresTab({kind, …})` — `attendance` or `tasks`.

- [ ] **Step 1: Implement** (the rules behind it are Task 3's tests: `narrowed`, `sorted`, the columns):
  - «المتميزون»: the person, unit and `resultText`, in the server's order; for a year `ofQuarters(quarters)` too. Empty: «لا أحد في تقدير ممتاز في هذه الفترة.».
  - «الحضور» and «المهام»: the totals, the units (their people and figures), then `PeopleTable`; for a year, a column «الأرباع». Above: «أرقام محفوظة مع النتائج المعتمدة التي احتُسب فيها هذا المعيار، فقد تختلف عن سجل الحضور اليوم.», and for tasks «… عن المهام اليوم.». Empty: «لا نتائج معتمدة في هذه الفترة.».
  - «الاحتياجات التدريبية»: a card per unit: the person, the quarter's `label` for a year, the text as written. Empty: «لا احتياجات تدريبية مكتوبة في هذه الفترة.».
  - A person links to `performance/reports/people/{id}?year=`, a unit to its page; «بلا وحدة» is plain text.
- [ ] **Step 2: Run** the dashboard checks — Expected: PASS.

---

### Task 6: A unit's page and a person's page (dashboard)

**Files:**
- Create: `src/sections/performance/ReportUnitPage.jsx`, `src/sections/performance/ReportPersonPage.jsx`, `src/sections/performance/ReportPeriods.jsx`
- Modify: `src/data/Routingdata.jsx`

**Interfaces:**
- Routes 79 `performance/reports/units/:id` and 80 `performance/reports/people/:id`, no permission. Both read `year` (and the unit's page `quarter`) from the address through `reportQuery` and `periodOf`, over the same `/performance/reports/filters`.
- `ReportPeriods({report})` — «عبر الفترات» from a `periods` answer: the quarters (label, صدر, لم يصدر, المتوسط) and the years (year, people, the average of annual results). On a person's page, `person` hides the counts and the people. Nothing closed: «لا نتائج في هذه السنوات.».

- [ ] **Step 1: Implement:**
  - Unit: the title from `periods`' `unit.name` («وحدة» until it comes). `company?department_id=` into `ReportSummary`; `periods?department_id=` with `yearsWindow(year)`; each its own `StatePanel` (call 1). A link «الوحدات تحتها» to `performance/reports?tab=units&department_id={id}` with the period.
  - Person: `individual?employee_id=&year=`, the whole year always; `personColumns` as the design's §5.3 table, criteria as rows from `CRITERIA`; attendance and tasks a row a figure; the training need `pre-wrap`; «النتيجة السنوية {result} · {band_label} ({ofQuarters})» when there is one. No quarter: «لا نتائج في هذه السنة.». Then `periods?employee_id=`. Refused: one `StatePanel` with the server's words, and `periods` not asked for.
  - Both key their inner component by `id`, so one page never shows another's numbers.
- [ ] **Step 2: Run** the dashboard checks — Expected: PASS.

---

### Task 7: «لوحة الشهر» (dashboard)

**Files:**
- Create: `src/sections/performance/MonthlyBoard.jsx`
- Modify: `src/data/Routingdata.jsx`, `src/data/Sidemenudata.jsx`

**Interfaces:** Route 81 `performance/monthly`, no permission; menu «لوحة الشهر» after «تقارير الأداء», with the same `requiresAbility`.

- [ ] **Step 1: Implement:**
  - `/performance/monthly/filters` for the units, then `/performance/monthly?month=&department_id=`, not asked for while `boardProblem` stands (its words show instead). The filters stay usable while it loads.
  - Two lines: «الحضور حتى {counted_to}، والمهام للشهر كله. أرقام فقط، وليست تقييماً.» and «مناوبة الحارس الفائتة تُحسب ثلاثة أيام غياب.».
  - `PeopleTable` with no links, its headings grouped under «الحضور» and «المهام», and the server's `totals` as the last row. When `from` or `to` is not the month's own first day or `counted_to`, the dates show under the name.
  - Nobody: «لا موظفين في نطاقك لهذا الشهر.».
- [ ] **Step 2: Run** the dashboard checks — Expected: PASS.

---

### Task 8: Documents, whole checks, a walk, the review (both)

**Files:**
- Modify: `docs/MANUAL_DASHBOARD_TEST_SCENARIOS.md` (§18.7 «Performance evaluation — the reports», from E2E-091; the route inventory and the total, 409 today); `alraqi-erp-system/docs/superpowers/specs/2026-12-16-performance-evaluation-design.md` §17 ("Dashboard part 3": the design's §8 calls, this plan's and its rulings); `alraqi-erp-system/docs/START_HERE.md`.

- [ ] **Step 1: Scenarios**, one per tab, per page and per Review Focus line, marked not executed until walked.
- [ ] **Step 2: Backend** whole suite and `vendor/bin/pint --test` — Expected: exit 0.
- [ ] **Step 3: Dashboard checks** — Expected: PASS.
- [ ] **Step 4: Walk** on a throwaway database with two published quarters (one result not issued, one person moved between units, one unit dissolved, a training need) and a third in entry. As المدير العام: every tab for a quarter and for the year, into a unit and a person and Back to the same view. As a manager: only their people, their unit's tree, their own name nowhere. As a holder of `performance.reports.view` over one unit who manages nothing: the menu item shows, and that unit alone. As a plain employee: no menu item, and the server's refusal by address. The board this month, a past month, a month to come, and with someone hired mid-month. Change filters quickly with the network slowed, and see no number of the old ones. Check each page at a phone's width. Mark what was walked; name what was not.
- [ ] **Step 5: Final review** of both branches against this plan, the design and the Review Focus, as the execution skill says.
