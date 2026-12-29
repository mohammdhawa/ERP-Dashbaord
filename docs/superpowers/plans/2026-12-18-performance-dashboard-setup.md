# Performance evaluation — dashboard part 1 (setup and HR's entry): Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** HR can set weights and rules, open a quarter, settle what readiness lists, start entry, follow and extend it, and enter and submit HR's part in a grid that saves each row itself — all from the dashboard; warning types are managed there and a new warning must take one.

**Architecture:** Two additive backend tasks first (the warning type made compulsory on create; filter options for the lists plus `submitted_by` on their rows). The rest is one new dashboard module, `src/sections/performance/`, following `src/sections/tasks/`: `.jsx` screens over pure `*.js` helpers tested with `node --test`. The grid's row state is a pure reducer; the screen only dispatches.

**Tech Stack:** Laravel 12, PHPUnit, Pint (backend). React 18, react-bootstrap, react-select, axios, `node --test` (dashboard). No new dependency.

**Spec:** `erp-dashboard/docs/superpowers/specs/2026-12-18-performance-dashboard-setup-design.md` ("the design"). It argues from the evaluation spec `alraqi-erp-system/docs/superpowers/specs/2026-12-16-performance-evaluation-design.md`. The contract is `alraqi-erp-system/docs/API_DOCUMENTATION.md` §8.4 and §23.1–§23.8 ("§n" below).

**Repositories:** Tasks 1–2 in `alraqi-erp-system` ("the backend"); Tasks 3–10 in `erp-dashboard` ("the dashboard"); Task 11 in both. Paths are relative to the task's repository.

## Global Constraints

**Branches (prerequisite, cut only on the owner's yes).**
- Backend: `performance-dashboard-api`, from `performance-reports` (`0da18db`).
- Dashboard: `performance-dashboard-setup`, from `tasks-dashboard` (`8dc4b02`), which `main` does not have yet.
- If either base differs, stop and ask.

**Git.** Never stage, commit or push without the owner's explicit ask; a plan's commit step does not count, so this plan has none. Another agent may edit the same trees: run `git status` and re-read a file before editing it. `docs/دراسة أتمتة الإدارة الهندسية.pdf` in the backend never goes into git.

**Copy.** Arabic everywhere. State comes from the server's `label`s (`status_label`, `criterion_label`); `src/data/performanceEnums.js` is for inputs, filters and headings only. Refusals show the server's `message` as it is; a 422 shows `errors[field][0]` under its field.

**Requests.** Through `api` (`src/redux/api`) with `parseApiError` (`src/utils/apiHelpers`). Lists keep only the latest answer (the `seq` guard of `useRecord.js`). A 403/404 on load is a `StatePanel` without retry.

**Pure helpers** import nothing that touches `import.meta`, and use `.js` extensions in imports, so `node --test` loads them.

**Never fill a proposal silently** (§23.7): the system's score is shown and sent only when «تأكيد» is clicked.

**Progress is counts only** (§23.1): no name is drawn from `progress`.

**Verification.** Backend: `php artisan test` (alone, never beside another run), `vendor/bin/pint --test`. Dashboard: `npm test`, `npm run lint`, `npm run build`. In the browser: move inside the app; a reload signs the owner out. No destructive database command; never `migrate:fresh`; the owner's database (`raqi_erp`) is not touched.

## Review Focus

1. **An edit made while that row's save is in flight** must be saved after it, and the save's answer must not overwrite it. Test: `an edit during a save is saved after it` (Task 9).
2. **A row whose save failed** must not be submitted as if saved, and leaving the screen with it asks first. Test: `a failed row blocks the flush and makes leaving unsafe` (Task 9).
3. **The proposal moved since the draft** («صار المقترح (n)…»): after the refused submit the page re-reads, the new proposal shows, and the row keeps its error and its tick. Test: `refusals survive the re-read` (Task 9).
4. **A scorer whose grant covers some units only** gets the grid's cycles and إدارات of those units, never a 403 and never another unit's name. Test: `test_a_scoped_scorer_gets_only_their_units` (Task 2).
5. **A warning carrying a retired type**, or none, edited: the retired type stays chosen and saves unchanged; an unclassified one saves without a type. Test: `typeOptions keeps the warning's own retired type` and `an unclassified warning may be saved without a type` (Task 4).

---

### Task 1: The warning type is compulsory on create (backend)

**Files:**
- Modify: `app/Modules/HR/Requests/EmployeeWarningRequest.php`
- Modify: `tests/Feature/HR/WarningTypeTest.php`, `tests/Feature/HR/EmployeeWarningTest.php`, `tests/Feature/HR/EmployeeScopeTest.php` (every POST that sends `type` alone)
- Modify: `docs/API_DOCUMENTATION.md` §8.4; the evaluation spec §17 F1

**Interfaces:**
- Produces: `POST /api/hr/employees/{employee}/warnings` requires `warning_type_id`; `type` sent on create is **422** «يُختار نوع الإنذار من القائمة.». `PATCH` unchanged.

- [ ] **Step 1: Write the failing tests** in `WarningTypeTest`. Replace `test_free_text_is_still_accepted_and_is_unclassified` with:

```php
public function test_a_new_warning_must_take_a_type_from_the_list(): void
{
    // as the existing tests sign in with hr.warnings.create
    $this->postJson("/api/hr/employees/{$employee->id}/warnings", ['issued_on' => '2026-04-01'])
        ->assertUnprocessable()->assertJsonValidationErrors(['warning_type_id' => 'نوع الإنذار مطلوب.']);
    $this->postJson("/api/hr/employees/{$employee->id}/warnings", ['type' => 'تأخر', 'issued_on' => '2026-04-01'])
        ->assertUnprocessable()->assertJsonValidationErrors(['type' => 'يُختار نوع الإنذار من القائمة.']);
    $this->postJson("/api/hr/employees/{$employee->id}/warnings", ['warning_type_id' => $type->id, 'type' => 'نص', 'issued_on' => '2026-04-01'])
        ->assertUnprocessable()->assertJsonValidationErrors('type');
}

public function test_an_old_unclassified_warning_is_still_edited_without_a_type(): void
{
    $old = EmployeeWarning::query()->create([...]); // employee, type 'نص قديم', issued_on, no warning_type_id
    $this->patchJson("/api/hr/warnings/{$old->id}", ['notes' => 'تصحيح'])->assertOk()
        ->assertJsonPath('data.warning_type', null)->assertJsonPath('data.type', 'نص قديم');
}
```

`test_an_old_warning_is_classified_and_keeps_its_text` creates its old warning through the model instead of a POST with `type`.

- [ ] **Step 2: Run** `php artisan test tests/Feature/HR/WarningTypeTest.php` — Expected: the first new test FAILS (free text is still accepted); the second passes (it pins existing behaviour).

- [ ] **Step 3: Implement.** On POST: `warning_type_id` → `required`; `type` → `prohibited`, message `type.prohibited` «يُختار نوع الإنذار من القائمة.». On PATCH both stay `sometimes` as today. Replace the comment that says "free text until the dashboard's form has the list" with the ruling (F1, compulsory since dashboard part 1). Every other test that POSTs `type` alone sends a type instead (create one with `WarningType::query()->create(['name' => …, 'criterion' => 1])` or the tests' existing helper).

- [ ] **Step 4: Run** `php artisan test tests/Feature/HR` — Expected: PASS.

- [ ] **Step 5: Docs.** §8.4: the field table says `warning_type_id` **required on create**, `type` refused on create and kept as the type's name; the "With `type` alone…" bullet and the ⚠️ line become "Before 2026-12-18 a warning could be issued with free text; those stay unclassified until HR picks a type (PATCH)". Spec §17 F1 gains: "Compulsory since dashboard part 1 (2026-12-18)."

---

### Task 2: Filter options for the lists, and who submitted (backend)

**Files:**
- Create: `app/Modules/Performance/Requests/EvaluationFiltersRequest.php`
- Modify: `app/Modules/Performance/Services/EvaluationLists.php`, `app/Modules/Performance/Controllers/EvaluationController.php`, `app/Modules/Performance/routes.php`
- Test: `tests/Feature/Performance/EvaluationListTest.php`
- Modify: `docs/API_DOCUMENTATION.md` §23.8; `postman/Alraqi-ERP.postman_collection.json` (one request in the evaluation entry folder)

**Interfaces:**
- Produces: `GET /api/performance/evaluations/filters?view=hr_entry[&cycle_id=]`, open to any account (as the lists are), **200**:
  `{ "cycles": [{id, label, status, status_label}], "divisions": [{id, name}] }`. Cycles: those holding an HR part the caller may enter (open) or could have entered and is submitted — exactly the two `hrEntry` queries, unpaginated — newest quarter first. Divisions: the non-null `division_id`s of those evaluations, of `cycle_id` when given, by name; a dissolved one keeps its name (`withTrashed`). `view` is `in:hr_entry` for now (parts 2–3 add theirs).
- Produces: every `to_enter` and `hr_entry` row gains `submitted_by`: `{id, full_name, employee_number}` (`EmployeeStub`) or null — one query per page for all of them.
- Route: `Route::get('/filters', …)->name('filters')` placed **before** `/{evaluation}`.

- [ ] **Step 1: Write the failing tests** in `EvaluationListTest`:

```php
public function test_hrs_filters_hold_their_cycles_and_divisions(): void
{
    // a second cycle with nobody in it: open 2027 Q2 as a holder of performance.cycles.manage
    Sanctum::actingAs($this->accountOf($this->people['clerk1']));
    $filters = $this->getJson('/api/performance/evaluations/filters?view=hr_entry')->assertOk();
    $this->assertSame([$this->cycle->id], array_column($filters->json('data.cycles'), 'id'));
    $this->assertSame([2, 'إدخال التقييمات'], [$filters->json('data.cycles.0.status'), $filters->json('data.cycles.0.status_label')]);
    $this->assertEqualsCanonicalizing([$this->units['a']->id, $this->units['b']->id, $this->units['hr']->id], array_column($filters->json('data.divisions'), 'id'));
    $this->getJson('/api/performance/evaluations/filters?view=hr_entry&cycle_id=999')->assertOk()->assertJsonPath('data.divisions', []);
    $this->getJson('/api/performance/evaluations/filters')->assertUnprocessable()->assertJsonValidationErrors('view');
}

public function test_a_scoped_scorer_gets_only_their_units(): void
{
    // clerk2 holds performance.evaluations.score over the HR unit only (the fixtures' grant helper)
    $filters = /* GET …/filters?view=hr_entry as clerk2 */;
    $this->assertSame([$this->units['hr']->id], array_column($filters->json('data.divisions'), 'id'));
    // someone with nothing to enter: an empty answer, not a 403
    $this->assertSame(['cycles' => [], 'divisions' => []], /* as staff */ ->json('data'));
}

public function test_rows_say_who_submitted(): void
{
    $this->evaluationOf('staff')->update(['hr_submitted_by' => $this->people['clerk2']->id, 'hr_submitted_at' => now()]);
    $row = $this->list('clerk1', 'hr_entry', '&state=submitted')->json('data.0');
    $this->assertSame($this->people['clerk2']->id, $row['submitted_by']['id']);
    $this->assertNull($this->list('clerk1', 'hr_entry')->json('data.0.submitted_by'));
}
```

`test_the_grid_costs_a_fixed_number_of_queries` also runs with `&state=submitted` after marking every row submitted by clerk2 (still `count(3) + 3 >= count(7)`).

- [ ] **Step 2: Run** `php artisan test tests/Feature/Performance/EvaluationListTest.php` — Expected: the three new tests FAIL (404 on `/filters`; no `submitted_by`).

- [ ] **Step 3: Implement** `EvaluationLists::hrFilters(User $user, ?int $cycleId): array` beside `hrEntry`, reusing its two queries (`enterable(…)->whereNull('hr_submitted_at')` and `readable(…)->whereNotNull('hr_submitted_at')`), plucking distinct `cycle_id` / `division_id` — no row is loaded whole. `row()` takes the page's submitters, read once per page with `Employee::withTrashed()->findMany(...)`. `EvaluationController::filters(EvaluationFiltersRequest)` answers `$this->success(...)`.

- [ ] **Step 4: Run** `php artisan test tests/Feature/Performance` — Expected: PASS.

- [ ] **Step 5: Docs.** §23.8: the `/filters` path, its answer and what it holds; `submitted_by` in the row list. Postman: «Evaluation filters (HR's grid)» GET with `view=hr_entry`. `vendor/bin/pint --test` on the changed files passes.

---

### Task 3: Permissions, enums and the menu group (dashboard)

**Files:**
- Create: `src/data/performanceEnums.js`, `src/data/performanceEnums.test.js`
- Modify: `src/data/permissionsCatalog.js`, `src/data/permissionsCatalog.test.js`, `src/data/Sidemenudata.jsx`

**Interfaces:**
- Produces (`performanceEnums.js`):
  - `CRITERIA`: `{1: "الالتزام بالدوام", 2: "السلوك المهني", 3: "المهام والإنتاج", 4: "جودة العمل", 5: "الكفاءات الشخصية", 6: "تقييم الموارد البشرية", 7: "التعاون", 8: "السلامة"}`
  - `criterionCode(n) -> "01"…"08"`
  - `CYCLE_STATUS = {OPEN: 1, ENTRY: 2, COMPLETE: 3}`
  - `EVALUATION_STATUS_LABELS`: `{1: "إدخال الدرجات", 2: "مراجعة المدير الأعلى", 3: "تحقق الموارد البشرية", 4: "اعتماد المدير العام", 5: "منشور", 6: "لم يصدر تقييم"}`
  - `WARNING_CRITERIA`: `[{value: 1, label: "الدوام"}, {value: 2, label: "السلوك"}, {value: 3, label: "السلامة"}]`
  - `quarterLabel(year, quarter) -> "الربع الأول 2027"` (الأول، الثاني، الثالث، الرابع)
  - `QUARTERS`: `[{value: 1, label: "الربع الأول"}, …]`
- Produces: the menu group «تقييم الأداء» (icon `ri-bar-chart-box-line`), empty of children until Tasks 5–10 add theirs; a group with no visible child is hidden (as the sidebar does today).

- [ ] **Step 1: Write the failing tests.** `performanceEnums.test.js`: `criterionCode(3) === "03"`; `quarterLabel(2027, 1) === "الربع الأول 2027"` and `quarterLabel(2026, 4) === "الربع الرابع 2026"`; `Object.keys(CRITERIA).length === 8`. `permissionsCatalog.test.js`: `ALL_PERMISSION_NAMES.length` is **58**; the six labels exactly as the seeder (`hr.warning_types.manage` «إدارة أنواع الإنذارات», `performance.cycles.manage` «إدارة دورات التقييم», `performance.templates.manage` «إدارة قوالب التقييم وقواعده», `performance.evaluations.score` «إدخال تقييم الموارد البشرية», `performance.evaluations.view` «الاطلاع على تقييمات الأداء», `performance.reports.view` «الاطلاع على تقارير الأداء»); `HONOURED_FROM_SCOPED_GRANT` includes the last three and not the first three.

- [ ] **Step 2: Run** `npm test` — Expected: the new assertions FAIL.

- [ ] **Step 3: Implement.** `hr.warning_types.manage` joins the warnings module of the catalog; a new module «تقييم الأداء» (`key: "performance"`) holds the other five. The header comment's count becomes 58. Add the group to `Sidemenudata.jsx` after «المهام».

- [ ] **Step 4: Run** `npm test && npm run lint` — Expected: PASS.

---

### Task 4: Warning types, and the warning form's list (dashboard)

**Files:**
- Create: `src/sections/hr/WarningTypes.jsx`, `src/sections/hr/warningTypeOptions.js`, `src/sections/hr/warningTypeOptions.test.js`
- Modify: `src/sections/hr/WarningFormModal.jsx`, `src/sections/hr/EmployeeWarnings.jsx`, `src/data/Routingdata.jsx`, `src/data/Sidemenudata.jsx`

**Interfaces:**
- Produces (`warningTypeOptions.js`):
  - `typeOptions(activeTypes, current) -> [{value, label}]` — the active types; when `current` (the warning's `warning_type`) is retired and absent, it is added with label `"<name> (موقوف)"`.
  - `warningPayload(form, {isEdit, original}) -> object` — create: `{warning_type_id, issued_on, number, issued_by, notes}` (never `type`); edit: only changed fields, `warning_type_id` only when chosen or changed.
  - `validateWarning(form, {isEdit, today}) -> {field: [message]}` — create needs a type («نوع الإنذار مطلوب.») and a date; edit needs a date only; a date after `today` «لا يمكن أن يكون تاريخ الإصدار في المستقبل.».
  - `typeText(warning) -> string` — `warning.warning_type?.name ?? warning.type`, and «غير مصنّف» appended `"<type> (غير مصنّف)"` when `warning_type` is null.
- Route `hr/warning-types` (`hr.warning_types.manage`); menu item «أنواع الإنذارات» in the HR group.

- [ ] **Step 1: Write the failing tests** (`warningTypeOptions.test.js`):
  - `typeOptions keeps the warning's own retired type` — `typeOptions([{id:1,name:"تأخر",is_active:true}], {id:2,name:"قديم",is_active:false})` → two options, the second `{value: 2, label: "قديم (موقوف)"}`; with `current` null → one option.
  - `a new warning needs a type` — `validateWarning({warning_type_id:"", issued_on:"2026-04-01"}, {isEdit:false, today:"2026-04-02"})` has `warning_type_id`.
  - `an unclassified warning may be saved without a type` — same form with `isEdit: true` → `{}`; and its `warningPayload` has no `warning_type_id`.
  - `a new warning never sends free text` — `warningPayload` on create has no `type` key.
  - `typeText` — `{type:"نص", warning_type:null}` → `"نص (غير مصنّف)"`; with a type → its name.

- [ ] **Step 2: Run** `npm test` — Expected: FAIL (module missing).

- [ ] **Step 3: Implement.** `WarningTypes.jsx`: a table (name, `criterion_label`, «نشط»/«موقوف») with add/edit in a modal (name ≤ 100, criterion from `WARNING_CRITERIA`), «إيقاف»/«تفعيل» by `PATCH is_active`, and delete asked first with `confirmDiscardChanges`-style SweetAlert; the server's answer message is toasted as it is (it may say the type was retired). `WarningFormModal`: the text input becomes a `Select` over `GET /hr/warning-types?active=1` through `typeOptions`; an unclassified warning shows «النوع المكتوب سابقاً: <type>» under it and the placeholder «اختر نوعاً لتصنيفه». `EmployeeWarnings` shows `typeText(warning)` in its type column.

- [ ] **Step 4: Run** `npm test && npm run lint` — Expected: PASS.

---

### Task 5: Weights — templates and their versions (dashboard)

**Files:**
- Create: `src/sections/performance/Templates.jsx`, `src/sections/performance/WeightsFields.jsx`, `src/sections/performance/VersionList.jsx`, `src/sections/performance/weights.js`, `src/sections/performance/weights.test.js`, `src/sections/performance/quarterVersions.js`, `src/sections/performance/quarterVersions.test.js`
- Modify: `src/data/Routingdata.jsx`, `src/data/Sidemenudata.jsx`

**Interfaces:**
- Consumes: `CRITERIA`, `criterionCode`, `QUARTERS`, `quarterLabel` (Task 3).
- Produces (`weights.js`): `weightTotal(weights) -> number` (blank counts 0); `weightsReady(weights) -> boolean` (all eight whole numbers 0–100, total 100); `weightsPayload(weights) -> {"1": int, …, "8": int}`.
- Produces (`quarterVersions.js`), used by Task 6 too:
  - `versionLabel(version) -> string` — `effective_from` "2000-01-01" → «منذ البداية»; else `"من " + quarterLabel(...)` of that date.
  - `versionActions(version, {isFirst}) -> {edit: boolean, remove: boolean, locked: string|null}` — `edit = editable`; `remove = editable && !isFirst`; `locked` = «بدأ إدخال دورة تعتمد هذه القيم، فلا تُعدَّل.» when not editable.
  - `VersionList.jsx` props: `{versions, renderValues(version), onAdd({year, quarter}), onEdit(version), onDelete(version)}` — newest first, «سارية الآن» on `current`, «نسخة من ربع لاحق» on a locked one opens add.
- Route `performance/templates` (`performance.templates.manage`); menu «الأوزان».

- [ ] **Step 1: Write the failing tests.** `weights.test.js`: the seeded `{1:15,2:10,3:30,4:15,5:10,6:5,7:5,8:10}` totals 100 and is ready; a blank weight totals as 0 and is not ready; `{…, 3: 30.5}` is not ready; `weightsPayload` turns `"15"` into `15` for all eight keys. `quarterVersions.test.js`: `versionLabel({effective_from:"2000-01-01"}) === "منذ البداية"`; `versionLabel({effective_from:"2027-04-01"}) === "من الربع الثاني 2027"`; `versionActions({editable:false}, {isFirst:false})` → `{edit:false, remove:false, locked:"بدأ إدخال دورة تعتمد هذه القيم، فلا تُعدَّل."}`; `versionActions({editable:true}, {isFirst:true}).remove === false`.

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.

- [ ] **Step 3: Implement** `Templates.jsx` over `GET /performance/templates`: each template a card — name, «القالب العام» marked, job titles (or «لكل مسمى ليس له قالب» for the default), its `VersionList` with the eight weights. Add/rename/job titles/delete in modals; job titles through `useResourceOptions("/hr/job-titles", …)`; the default takes no job titles field. `WeightsFields` shows eight number inputs labelled `"03 المهام والإنتاج"` style, a live total «المجموع: n من 100» (red unless 100), and «الوزن 0 يُخرج المعيار من التقييم». Every write redraws the template from `response.data.data`.

- [ ] **Step 4: Run** `npm test && npm run lint` — Expected: PASS.

---

### Task 6: Rules (dashboard)

**Files:**
- Create: `src/sections/performance/Rules.jsx`, `src/sections/performance/rulesForm.js`, `src/sections/performance/rulesForm.test.js`
- Modify: `src/data/Routingdata.jsx`, `src/data/Sidemenudata.jsx`

**Interfaces:**
- Consumes: `VersionList`, `versionLabel`, `versionActions` (Task 5).
- Produces (`rulesForm.js`): `RULE_SCORES = [5, 4, 3, 2]`; `rulesToForm(rules) -> form` (strings for inputs); `rulesPayload(form) -> rules` — the **whole** object, every value an int: `absences`, `lateness`, `tasks` keyed `"5"…"2"`, `min_day_share`, `min_weight_share`, `entry_days`, `review_days`, `review_request_days`.
- Route `performance/rules` (`performance.templates.manage`); menu «القواعد».

- [ ] **Step 1: Write the failing test:** `rulesPayload(rulesToForm(seeded))` deep-equals the seeded rules of §23.5; a field typed `"7"` is sent as `7`.

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.

- [ ] **Step 3: Implement** `Rules.jsx` over `GET /performance/rules` with `VersionList`; the form as the design's §5.3 sketch, with the headings «أيام الغياب (أكثر حد)», «أيام التأخر (أكثر حد)», «المهام في موعدها % (أقل حد)», the note «ما بعد درجة 2 = 1», and the server's 422 under its row (`rules.absences`, …).

- [ ] **Step 4: Run** `npm test && npm run lint` — Expected: PASS.

---

### Task 7: Cycles — list, open, change, delete (dashboard)

**Files:**
- Create: `src/sections/performance/Cycles.jsx`, `src/sections/performance/CycleFormModal.jsx`, `src/sections/performance/cycleView.js`, `src/sections/performance/cycleView.test.js`
- Modify: `src/data/Routingdata.jsx`, `src/data/Sidemenudata.jsx`

**Interfaces:**
- Produces (`cycleView.js`), used by Task 8:
  - `unitsText(cycle) -> string` — «الشركة كلها» when `units` is empty, else the names joined by «، ».
  - `isChangeable(cycle) -> boolean` — `entry_started_at === null`.
  - `cyclePayload(form, {isEdit}) -> object` — create `{year, quarter, department_ids}`; edit `{department_ids}` (`[]` = the whole company).
- Routes `performance/cycles` and (Task 8) `performance/cycles/:id`, both `performance.cycles.manage`; menu «الدورات».

- [ ] **Step 1: Write the failing tests:** `unitsText({units: []}) === "الشركة كلها"`; two units joined; `isChangeable({entry_started_at: "2026-12-16T11:18:42+03:00"}) === false`; `cyclePayload({year:"2027", quarter:"1", department_ids: []}, {isEdit:false})` → `{year: 2027, quarter: 1, department_ids: []}`; on edit only `department_ids`.

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.

- [ ] **Step 3: Implement** `Cycles.jsx`: the paginated list (quarter `label`, `unitsText`, `status_label`, `entry_due_on`), a row opens the cycle's page. «فتح دورة» opens `CycleFormModal`: year, quarter, units through the existing departments options with the hint «اختيار وحدة يشمل ما تحتها؛ بلا اختيار = الشركة كلها». 422 «توجد دورة لهذا الربع.» shows under `quarter`.

- [ ] **Step 4: Run** `npm test && npm run lint` — Expected: PASS.

---

### Task 8: A cycle's page — readiness, start, progress, extensions (dashboard)

**Files:**
- Create: `src/sections/performance/CyclePage.jsx`, `src/sections/performance/Readiness.jsx`, `src/sections/performance/CycleProgress.jsx`, `src/sections/performance/ExtendModal.jsx`, `src/sections/performance/readiness.js`, `src/sections/performance/readiness.test.js`

**Interfaces:**
- Consumes: `useRecord` (`src/sections/tasks/useRecord.js`) for `GET /performance/cycles/:id`; `unitsText`, `isChangeable` (Task 7).
- Produces (`readiness.js`):
  - `SETTLE_LISTS`: ordered `[{key, label, fix}]` for the seven keys of §23.2 — `missing_checkouts` «خروج غير مسجّل», `unclassified_warnings` «إنذارات غير مصنّفة», `without_manager` «بلا مدير — لن يُقيَّموا», `under_the_board` «تحت مجلس الإدارة دون إدارة وحدة — يقيّمهم المدير العام», `without_scorer` «لا أحد يُدخل جزء الموارد البشرية لهم», `undated_departures` «منتهية خدمتهم بلا آخر يوم عمل — خارج كل دورة», `departed_but_active` «نشطون وقد مضى آخر يوم عملهم».
  - `settlePerson(entry) -> {employee, count}` — `entry.employee ?? entry`, `count` = `entry.count ?? null`.
  - `fixLink(key, employee, base) -> string|null` — `missing_checkouts` → `${base}attendance/records?employee_id=${id}`; `unclassified_warnings` → `${base}hr/employees/${id}?tab=warnings`; `without_manager`, `under_the_board`, `undated_departures`, `departed_but_active` → `${base}hr/employees/${id}`; `without_scorer` → null (the list links once to `${base}roles` with «امنح صلاحية «إدخال تقييم الموارد البشرية» لشخصين على الأقل لا يديران أحداً.»).
  - `vacancies(vacant) -> [string]` — «منصب المدير العام شاغر»، «منصب مدير الموارد البشرية شاغر» for the true ones.
  - `startConfirmText(people) -> string` — «سيُنشأ تقييم لكل من عمل في الربع (${people} موظفاً). لا يُتراجع عن البدء.»

- [ ] **Step 1: Write the failing tests:** every key of §23.2's `settle` has an entry in `SETTLE_LISTS`, in that order; `settlePerson({employee:{id:14}, count:1})` and `settlePerson({id:14})` both give employee id 14; each `fixLink` above with `base = "/"`; `vacancies({general_manager:true, hr_manager:false})` → one line; `startConfirmText(214)` contains «214».

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.

- [ ] **Step 3: Implement** `CyclePage.jsx`: the heading (label, `unitsText`, `status_label`), «تعديل الوحدات» and «حذف» while `isChangeable` (delete asked first, then back to the list). While status is OPEN, `Readiness` (`GET …/readiness`): «يشمل n موظفاً»; each list with its count, collapsed to «لا شيء» when empty, opening to name, number and its fix link; the vacancies; «بدء الإدخال» disabled unless `over`, with «لا يبدأ التقييم قبل انتهاء الربع.» beside it; clicking asks `startConfirmText`, then posts with the button disabled and a spinner, and draws the answer (its message toasted, including «لا أحد يُقيَّم في هذه الدورة، فاكتملت.»). After start: the deadline; `CycleProgress` — totals by status (labels from `EVALUATION_STATUS_LABELS`), «جزء المدير: رُفع X من Y», «جزء الموارد البشرية: رُفع X من Y», and the divisions table (name or «بلا إدارة», `due_on`, total, by status, parts); `ExtendModal` (إدارة or «الكل», date, reason ≤ 500) with the extensions listed. Every write redraws from `response.data.data`.

- [ ] **Step 4: Run** `npm test && npm run lint` — Expected: PASS.

---

### Task 9: The grid's row state (dashboard, pure)

**Files:**
- Create: `src/sections/performance/hrGrid.js`, `src/sections/performance/hrGrid.test.js`

**Interfaces:**
- Produces, all pure:
  - `rowFromServer(serverRow) -> Row` — `{id, saved, edited, state: "clean", error: null, again: false, errors: {}}` where `saved` and `edited` are `{[criterion]: {score, not_available, reason}}` from `scores`.
  - `edit(row, criterion, patch) -> Row` — merges into `edited`; `state` becomes `"dirty"` unless `edited` equals `saved` (then `"clean"` or `"saved"` as before); clears that criterion's error.
  - `confirmProposal(row, criterion, proposed) -> Row` — `edit` with `{score: proposed, not_available: false}`.
  - `changes(row) -> {[criterion]: {score, not_available, reason}}` — only criteria whose `edited` differs from `saved`; emptied fields as `null`. `{scores: changes(row)}` is the PUT body.
  - `reasonRequired(serverCriterion, entry) -> boolean` — `not_available` true; or `proposed !== null` and `score !== null` and `score !== proposed`; or `proposed === null` and `score` in `[1, 2, 5]`.
  - `saveStarted(row) -> {row, body}` — when already `"saving"`, `{row: {...row, again: true}, body: null}`; else `state: "saving"`, `again: false` and the body; `sent` remembers what was sent. A row with nothing changed gives `body: null` and stays as it is.
  - `saveDone(row, partCriteria) -> Row` — `saved` takes the server's values for the **sent** criteria; `edited` keeps any change made since (Review Focus 1); state `"saved"` if `edited` equals `saved`, else `"dirty"`; `again` → the caller saves again.
  - `saveFailed(row, message) -> Row` — `state: "failed"`, `error: message`; `edited` untouched.
  - `STATE_LABELS`: `dirty` «غير محفوظ», `saving` «يُحفظ…», `saved` «محفوظ», `failed` «تعذّر الحفظ».
  - `unsafeToLeave(rows) -> boolean` — any row `dirty`, `saving` or `failed`.
  - `flushPlan(rows) -> {save: [id], blocked: boolean}` — the `dirty` rows to save first; `blocked` when any is `failed` (Review Focus 2).
  - `errorsByCriterion(errors) -> {[criterion | "evaluation"]: string}` — `scores.6` → `6`, `evaluation` stays.
  - `afterSubmit(answer, ticked) -> {refused: {[id]: errors}, ticked: [id]}` — refused ids stay ticked with their `errorsByCriterion`; submitted ones are dropped.
  - `withRefusals(rows, refused) -> rows` — after the page is re-read, puts each refused id's errors back on its new row (Review Focus 3).

- [ ] **Step 1: Write the failing tests** (`hrGrid.test.js`), one per behaviour:
  - `a confirmed proposal is the only way it becomes a score` — `rowFromServer` with `proposed: 4, score: null` has `edited[1].score === null`; after `confirmProposal(row, 1, 4)` it is 4 and `changes` is `{1: {score: 4, not_available: false, reason: null}}`.
  - `only changed criteria are sent`.
  - `the reason is asked when the server will ask it` — `reasonRequired({proposed:4}, {score:3})` true, `({proposed:4}, {score:4})` false, `({proposed:null}, {score:5})` true, `({proposed:null}, {score:3})` false, `({proposed:null}, {not_available:true})` true.
  - `an edit during a save is saved after it` — `saveStarted` → `edit` criterion 6 → `saveStarted` gives `body: null, again: true` → `saveDone` keeps the newer `edited[6]`, state `"dirty"`, `again` true.
  - `a failed row blocks the flush and makes leaving unsafe`.
  - `errorsByCriterion` with `{"scores.6": ["…"], evaluation: ["…"]}`.
  - `refusals survive the re-read` — `afterSubmit({submitted:[31], refused:[{id:32, errors:{"scores.1":["صار المقترح (5) بعد حفظ المسودة. …"]}}]}, [31, 32])` → `ticked [32]`; `withRefusals([rowFromServer({id:32,…})], refused)` puts the message on criterion 1.

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.

- [ ] **Step 3: Implement** `hrGrid.js` to these signatures. No React, no `api`.

- [ ] **Step 4: Run** `npm test` — Expected: PASS.

---

### Task 10: HR's entry grid (dashboard)

**Files:**
- Create: `src/sections/performance/HrEntryGrid.jsx`, `src/sections/performance/GridRow.jsx`, `src/sections/performance/EvidenceModal.jsx`, `src/sections/performance/useGridRows.js`
- Modify: `src/data/Routingdata.jsx`, `src/data/Sidemenudata.jsx`

**Interfaces:**
- Consumes: Task 9's functions; `GET /performance/evaluations/filters?view=hr_entry` and `submitted_by` (Task 2); `leavingLinkHref` (`src/sections/documents/leavingLink.js`).
- `useGridRows` holds the rows in a `useReducer` over Task 9's functions and exposes `edit`, `confirm`, `saveRow(id)`, `flush() -> Promise<boolean>`, `submit(ids)`. `saveRow` sends `PUT /performance/evaluations/:id/parts/hr` with `saveStarted`'s body; on success `saveDone` with `response.data.data.criteria`, and saves again when `again`; on failure `saveFailed` with `parseApiError(err).message`.
- Route `performance/hr-entry` (`performance.evaluations.score`); menu «إدخال الموارد البشرية».

- [ ] **Step 1: Implement the screen.** Filters: the cycle select from `/filters` (default: the first with status ENTRY, else the first), the إدارة select reloaded with `cycle_id`, search; tabs «مفتوح» / «مرفوع» (`state`); 25 a page with `TablePaginationServer`; the list call keeps only the latest answer.
  - A row (`GridRow`): tick box; name, number, unit; for each of `scores` a cell — criterion 1 shows «مقترح n» and the counts (absences, late, early, missing_checkouts) with «تأكيد n» and a score select (1–5, «غير متاح»); 2 and 6 a score select; the reason input shows when `reasonRequired`; the criterion's error under it; the row's `STATE_LABELS` state and «إعادة» on `failed`; «الأدلة» opens `EvidenceModal`, which reads `GET …/parts/hr` on open and shows `figures.days` (date, kind, minutes), 02's warnings and 06's documents.
  - Saving: the `<tr>`'s `onBlur` saves when focus moved outside the row (`relatedTarget` not inside it) and the row is `dirty`. Before a page, filter or tab change, and before a submit, `flush()`; when it answers false (a failed row), the change does not happen and a toast says «تعذّر حفظ بعض الأسطر. أعد حفظها أولاً.».
  - Leaving: `beforeunload` and a capture click listener on links using `leavingLinkHref`, as `TemplateEditor.jsx` does, asking «لم تُحفظ بعض الأسطر. هل تغادر؟» while `unsafeToLeave`.
  - Submit: «رفع المحدد (n)» and «رفع الصفحة» → `flush()`, then `POST /performance/evaluations/submit-hr` with `evaluation_ids`; toast the answer's message («رُفع X من Y»); re-read the page; `afterSubmit` and `withRefusals` keep refused rows ticked with their errors.
  - «مرفوع» is read-only: scores as entered, «رفعه <name> في <date>».
  - Empty states: no cycle in `/filters` → «لا شيء لإدخاله.»; an empty page → «لا أحد في هذه التصفية.».

- [ ] **Step 2: Run** `npm test && npm run lint && npm run build` — Expected: PASS.

---

### Task 11: Documents, whole checks, and a walk (both)

**Files:**
- Modify: `erp-dashboard/docs/MANUAL_DASHBOARD_TEST_SCENARIOS.md` (a section «تقييم الأداء — الإعداد وإدخال الموارد البشرية»)
- Modify: the evaluation spec §17: a "Dashboard part 1, 2026-12-18" block with the design's calls (its §7) and this plan's rulings; `alraqi-erp-system/docs/START_HERE.md` (what is built, what is next: part 2)

- [ ] **Step 1: Scenarios.** One row per screen and per Review Focus line, each marked unexecuted until walked.
- [ ] **Step 2: Backend whole suite** `php artisan test` (alone) and `vendor/bin/pint --test` — Expected: exit 0.
- [ ] **Step 3: Dashboard** `npm test && npm run lint && npm run build` — Expected: PASS.
- [ ] **Step 4: Browser walk** on a throwaway database, never `raqi_erp`, moving inside the app: a type added and a warning issued with it; weights saved at 100 and refused at 99; a cycle opened; readiness lists with their links; start refused before the quarter ends (or on a past quarter, started); the grid: edit two rows, move between them and see «محفوظ», reload-free page change, submit one with a wrong reason and see the error kept. Each scenario row walked is marked so; the rest stay unexecuted and are named in the report.
- [ ] **Step 5: Final review** of both branches against this plan, the design and the Review Focus, as the execution skill says.
