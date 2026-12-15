# Tasks — piece 5, the dashboard's screens: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every tasks screen the design gives the dashboard: the lists (with a by-status column view), giving a task, a task's page with all its acts, recurring tasks, HR's statistics, and the notification taps.

**Architecture:** Two small additive backend tasks first (an open/closed filter with a title search, and a collaborator search). The rest is one new dashboard module, `src/sections/tasks/`, following `src/sections/documents/`: `.jsx` screens over pure `*.js` helpers tested with `node --test`. A task's buttons come only from the server's `abilities`; menu items use the existing `/me/documents-abilities` slice.

**Tech Stack:** Laravel 12, PHPUnit, Pint (backend). React 18, react-bootstrap, react-select (`react-select/async`), axios, `node --test` (dashboard). No new dependency.

**Spec:** `alraqi-erp-system/docs/superpowers/specs/2026-12-13-tasks-design.md` (§4, §6, §7, §8, §9.4, §12.2). The contract is `alraqi-erp-system/docs/API_DOCUMENTATION.md` §22. "§n" below means the API doc.

**Repositories:** Tasks 1–2 are in `alraqi-erp-system` ("the backend"); Tasks 3–9 in `erp-dashboard` ("the dashboard"); Task 10 in both. Paths are relative to the task's repository.

## The owner's answers (2026-12-15)

| Q | Answer |
|---|---|
| Q17 | «مهامي» and «مشترك فيها» are on the dashboard **for every employee**, with start, submit and the extension request — not only the manager's screens |
| Q18 | A manager picks collaborators by **searching** a name or number, two characters at least; a hit shows name, number and unit, nothing else. Managers of a unit only |
| Q19 | The lists open on **open tasks**, oldest due date first; finished and cancelled ones newest first; and they search by title. Additive on the backend |
| Q20 | The column view is **for reading only**: a click opens the task, nothing is dragged |

## Decisions of this plan

| # | Decision |
|---|---|
| G1 | Manager screens are gated on `creates_documents` of `/me/documents-abilities`. It is `UnitManagers::unitOf() !== null`, the very rule `TaskPeople::unitOf` uses. No second abilities endpoint |
| G2 | «بانتظار مراجعتي» takes the same gate. Someone who reviews without managing an active unit (an inactive unit's manager, by the chain) has no menu item, but reaches the task from its notification |
| G3 | Addresses: `tasks/list/:view` with `view` ∈ `mine`, `collaborating`, `assigned`, `review`, `unit`; `tasks/new`; `tasks/:id`; `tasks/series`, `tasks/series/new`, `tasks/series/:id`, `tasks/series/:id/edit`; `tasks/statistics` |
| G4 | The assignee filter offers `/tasks/assignable` and shows on `assigned` and `unit` only. The unit filter shows on `unit` only, and only with `departments.view` |
| G5 | The browser never refuses a date for being before today: the server's clock decides (company date, `DevClock` in testing). It refuses only an empty date |
| G6 | The column view is five requests, one per status, 20 cards each, each column with its own loading, error and «عرض الكل» (the list filtered to that status). It is not on `review`, which holds one thing: what waits |
| G7 | An edit sends **only what changed**. An unchanged collaborator list is never re-sent: one who has since left would refuse the whole save |
| G8 | A former manager may still remove collaborators from a task they gave, but the search answers them 403; the server's message shows in the picker |

## Global Constraints

**Branches (prerequisite).**
- Backend: `tasks-dashboard-api`, cut from `task-performance` (`07ecadd`).
- Dashboard: `tasks-dashboard`, cut from `holiday-calendar` (`a6e5e08`), which `main` does not have yet.
- If either base differs, stop and ask.

**Git.** Never commit, stage or push without the owner's explicit ask; a plan's commit step does not count, so this plan has none. Another agent may edit the same trees: run `git status` and re-read a file before editing it. `docs/دراسة أتمتة الإدارة الهندسية.pdf` in the backend never goes into git.

**Copy.** Arabic everywhere. State is shown by the server's `label`; option lists in `src/data/taskEnums.js` are for inputs and filters only. Refusals show the server's `message` as it is.

**Pure helpers** import nothing that touches `import.meta`, and use `.js` extensions in imports, so `node --test` loads them.

**Requests.** Through `api` with `parseApiError`. A 422 shows in the open form, `errors[field][0]` under its field. A 403/404 on load is a `StatePanel` without retry. A refused act re-reads the task when `rereadAfter(status)` says so (`src/sections/documents/documentView.js`). Every task act redraws from `response.data.data`.

**Multipart booleans** go as `"1"` / `"0"`. `"true"` fails Laravel's `boolean` rule.

**Files.** Reached only through `downloadFile` (`src/utils/fileDownload.js`) with `download_url` minus its `/api` prefix. Limits: 10 files, 20 MB each, `pdf, jpg, jpeg, png, webp, gif, doc, docx, xls, xlsx, ppt, pptx, txt`.

**Limits.** Title ≤ 200; description, submission note and comment ≤ 5000; a reason ≤ 1000; an extension decision's note ≤ 1000; collaborators ≤ 50.

**Text people typed** is rendered as text with `whiteSpace: "pre-wrap"`, never as HTML.

**Verification.** Backend: `php artisan test` (alone, never beside another run), `vendor/bin/pint --test`. Dashboard: `npm test`, `npm run lint`, `npm run build`. In the browser: move inside the app; a reload signs the owner out. No destructive database command; never `migrate:fresh`.

## Review Focus

1. **The task moved on while its page was open** (cancelled, decided elsewhere, extension withdrawn). A refused act shows the server's message and the page re-reads, so its buttons match again. Test: `refusalPlan` (Task 5).
2. **An out-of-order answer** — a fast typist in the collaborator search, or switching views while a list loads — must never show the earlier answer's rows. Lists use the `seq` guard of `DocumentBoxes.jsx`; the picker uses `latestOnly` (test in Task 4).
3. **A submitted task with a pending extension**: accept and return are refused until the extension is decided. The page says «قرّر طلب التمديد المعلّق أولاً.» to its reviewer rather than showing no button and no reason. Test: `reviewHint` (Task 5).
4. **A moved due date**: someone due on a holiday must see both dates and why, or «متأخرة» looks wrong. Test: `dueText` (Task 3).
5. **One column failing** leaves the other four readable, with its own retry. Test: `columnParams` covers the requests (Task 3); the browser walk covers the failure (Task 10).

---

### Task 1 (backend): open and closed lists, and the title search

**Files:**
- Modify: `app/Modules/Tasks/Requests/TasksIndexRequest.php`, `app/Modules/Tasks/Services/TaskQueries.php`
- Test: `tests/Feature/Tasks/TaskListFiltersTest.php` (new, uses `TaskFixtures`)
- Docs: `docs/API_DOCUMENTATION.md` §22.2

**Interfaces — produces:** `GET /api/tasks` also takes
- `state`: `open` (status 1, 2, 3) or `closed` (4, 5). «الحالة غير صالحة.» It combines with `status` and every `view`.
- `search`: ≤ 200, matched in the title through `SearchTerm::where`. «نص البحث لا يزيد على 200 حرف.»
- Order: with `state=closed`, `due_date` **descending** then `id` descending; otherwise as today.

- [ ] **Step 1: Write the failing tests:**
  - `test_open_lists_new_in_progress_and_submitted_oldest_due_first`
  - `test_closed_lists_done_and_cancelled_newest_due_first`
  - `test_closed_combines_with_a_status`: `state=closed&status=4` gives done ones only, newest first
  - `test_search_matches_the_title_and_takes_percent_literally`: titles `خصم 50%` and `خصم 500`; `search=50%` gives only the first
  - `test_search_never_widens_what_the_caller_sees`: an outsider's search for the exact title gives nothing
  - `test_the_order_without_state_is_unchanged`: ascending, statuses mixed
  - `test_a_bad_state_or_a_long_search_is_refused`: 422 with the messages above
- [ ] **Step 2:** `php artisan test --filter=TaskListFiltersTest`. Expected: FAIL; `test_the_order_without_state_is_unchanged` and the visibility test may pass, being guards on today's behaviour.
- [ ] **Step 3: Implement** the two rules and the `where`s. An empty `search` is no filter.
- [ ] **Step 4:** `php artisan test --filter=Tasks`. Expected: PASS.
- [ ] **Step 5: Docs.** Add the two rows to §22.2's filter table, and the order to its first sentence.

### Task 2 (backend): finding a collaborator

**Files:**
- Modify: `app/Modules/Tasks/Controllers/TaskController.php`, `app/Modules/Tasks/Services/TaskPeople.php`, `app/Modules/Tasks/routes.php` (beside `/assignable`, before `/{task}`)
- Create: `app/Modules/Tasks/Requests/CollaboratorSearchRequest.php`
- Test: `tests/Feature/Tasks/CollaboratorSearchTest.php`
- Docs: `docs/API_DOCUMENTATION.md` §22.2 and the quick reference; `postman/Alraqi-ERP.postman_collection.json`

**Interfaces — produces:** `GET /api/tasks/collaborators/search?search=&page=&per_page=`
- `search` is required, 2–100 characters after trimming. «اكتب حرفين على الأقل للبحث.» · «نص البحث لا يزيد على 100 حرف.»
- Who: an employee who manages a unit (`TaskPeople::unitOf`). Anyone else: **403** «لا تملك صلاحية هذا الإجراء على هذه المهمة.» (`TaskException::forbidden()`).
- Rows: exactly `TaskPeople::assignable`'s row (`id`, `full_name`, `employee_number`, `department {id, name}`), for every employee `canCollaborate` accepts in **any** unit, except the caller. By first name then id, 20 a page.
- Every word typed must match some name part or the number, so «محمد العلي» finds محمد … العلي: one `matchingPeople(['search' => $word])` per word.
- `TaskPeople::collaborators(Employee $by): Builder<Employee>` is the query.

- [ ] **Step 1: Write the failing tests:**
  - `test_a_manager_finds_someone_in_another_unit`, asserting the row's exact keys
  - `test_two_words_match_two_name_parts`
  - `test_the_number_matches`
  - `test_leaves_out_the_caller_the_suspended_and_those_without_an_active_account`
  - `test_one_character_or_spaces_is_refused`: 422
  - `test_someone_who_manages_no_unit_is_refused` and `test_an_account_with_no_employee_is_refused`: 403
  - `test_everyone_found_is_accepted_as_a_collaborator`: each found id, sent to `POST /api/tasks/{task}/collaborators`, answers 200
- [ ] **Step 2:** `php artisan test --filter=CollaboratorSearchTest`. Expected: FAIL with 404 or 405.
- [ ] **Step 3: Implement.** Share `assignable()`'s row mapping and pagination in one private method of the controller.
- [ ] **Step 4:** `php artisan test` alone, recording the count. Expected: PASS but for the known `DocumentPrinterTest` flakes, which are then run alone. `vendor/bin/pint --test`: clean.
- [ ] **Step 5: Docs.** §22.2 gets the endpoint after `/assignable`; the quick reference a row; Postman a request beside «assignable».

### Task 3 (dashboard): enums, filters, the menu and the pure view helpers

**Files:**
- Create: `src/data/taskEnums.js`, `src/sections/tasks/taskFilters.js`, `src/sections/tasks/taskView.js`, with `taskFilters.test.js` and `taskView.test.js`
- Modify: `src/data/permissionsCatalog.js` and its test, `src/data/Sidemenudata.jsx`, `src/data/menuAbilities.js` (its comment only: tasks use `creates_documents` too)

**Interfaces — produces:**
- `taskEnums.js`: `TASK_STATUS_OPTIONS` (1–5), `TASK_PRIORITY_OPTIONS` (1–4), `FREQUENCY_OPTIONS` (1 أسبوعية, 2 شهرية), `WEEKDAY_OPTIONS` (0 الأحد … 6 السبت), `SERIES_STATE_OPTIONS` (`active` سارية, `stopped` متوقفة, `ended` منتهية), `TASK_FILE_ACCEPT`.
- `taskFilters.js`:
  - `TASK_VIEWS`: slug → `{ api, title }` — `mine`→`mine` «مهامي», `collaborating`→`collaborating` «مشترك فيها», `assigned`→`assigned_by_me` «المهام المسندة», `review`→`to_review` «بانتظار مراجعتي», `unit`→`unit` «مهام وحدتي».
  - `defaultTaskFilters() → { state: "open", status: "", search: "", due_from: "", due_to: "", department_id: "", assignee_id: "" }`.
  - `taskFiltersFromSearch(get, view)`, dropping whatever the server would refuse. `state=all` means no state filter.
  - `toTaskParams(view, filters, page, perPage)`. `status` given → `state` is derived from it (1–3 `open`, 4–5 `closed`). On `review`, neither is sent.
  - `columnParams(view, filters) → [{ status, params }]`, five entries, `per_page: 20`, ignoring the filters' own `state` and `status`.
- `taskView.js`:
  - `dueText(row) → { date, note }`, `note` null unless `effective_due.moved`: «يُقبل حتى 2027-03-20 (عطلة رسمية: عيد الفطر)», «… (إجازة)», «… (يوم راحة)».
  - `TIMELINESS`: `on_time` «في موعدها», `late` «متأخرة», `overdue` «فات موعدها», each with a badge class.
  - `TASK_STATUS_BADGE`, `PRIORITY_BADGE` by value.

Menu: a group «المهام» (`ri-task-line`) after «المستندات», its children in this order:

| Title | Path | Gate |
|---|---|---|
| مهامي | `tasks/list/mine` | `requiresEmployee` |
| مشترك فيها | `tasks/list/collaborating` | `requiresEmployee` |
| إسناد مهمة | `tasks/new` | `creates_documents` |
| المهام المسندة | `tasks/list/assigned` | `creates_documents` |
| بانتظار مراجعتي | `tasks/list/review` | `creates_documents` |
| مهام وحدتي | `tasks/list/unit` | `creates_documents` |
| المهام المتكررة | `tasks/series` | `creates_documents` |
| إحصائيات المهام | `tasks/statistics` | permission `tasks.statistics.view` |

Each menu entry is added only together with its route, in the task that builds the screen.

- [ ] **Step 1: Write the failing tests.** In `taskFilters.test.js`: defaults open; `status=4` gives `state: "closed"`; `status=9`, a `due_to` before `due_from`, and `assignee_id=abc` are dropped; `review` sends no `state` or `status`; `assigned` sends `view: "assigned_by_me"`; `columnParams` gives statuses 1–5 in order with the search kept. In `taskView.test.js`: `dueText` for a date that did not move and for each of the three reasons. In `permissionsCatalog.test.js`: the total is 52, the label is «عرض إحصائيات المهام», and `tasks.statistics.view` is **not** company-only.
- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement.** `tasks.statistics.view` goes in a group «المهام» of the catalogue and in `HONOURED_FROM_SCOPED_GRANT` (the server row-scopes it); the catalogue's header count becomes 52.
- [ ] **Step 4:** `npm test` and `npm run lint`. Expected: PASS, clean.

### Task 4 (dashboard): the lists, the column view, and the people pickers

**Files:**
- Create in `src/sections/tasks/`: `TaskLists.jsx`, `TaskFilterBar.jsx`, `TaskColumns.jsx`, `taskColumns.jsx`, `AssigneePicker.jsx`, `CollaboratorPicker.jsx`, `latestOnly.js`, `latestOnly.test.js`
- Modify: `src/data/Routingdata.jsx`, `src/data/Sidemenudata.jsx` (the five list items)

**Interfaces — produces:**
- `AssigneePicker({ value, onChange, inputId, disabled, placeholder })`: `/tasks/assignable` through `useResourceOptions`; `value` is an id or `""`; label `الاسم — الرقم — الوحدة`.
- `CollaboratorPicker({ value, onChange, inputId, disabled, excludeIds })`: `value` is a list of `{ id, full_name, employee_number, department }`. `react-select/async`, 300 ms after typing stops, two characters at least («اكتب حرفين على الأقل للبحث.»). Those in `excludeIds` or already chosen are left out. A refusal shows its message under the field.
- `latestOnly(fn)`: wraps an async function so that a call overtaken by a later one resolves to `undefined`.
- `taskRowColumns(view)`: العنوان (with priority, a «متكررة» badge when `series_id`, «طلب تمديد» when `has_pending_extension`), الحالة, the person («المنفّذ», or «المُسند» on `mine`), الموعد (`dueText`, the note beneath), التزام الموعد (`TIMELINESS`), الإعادات (`returns_count`).

`TaskLists` follows `DocumentBoxes.jsx`: filters and page in the URL, `seq` guard, stepping back when a page empties, starting over when the view changes. A switch «قائمة / أعمدة» keeps `layout=columns` in the URL (G6). An unknown view is a `StatePanel` «طريقة العرض غير صالحة.». Empty: «لا توجد مهام».

- [ ] **Step 1: Write the failing test** for `latestOnly`: two overlapping calls, the first resolving last → the first gives `undefined`, the second its value; a rejected overtaken call also gives `undefined`; a lone rejection is thrown.
- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement** the screens, the route `tasks/list/:view` and the menu items.
- [ ] **Step 4:** `npm test`, `npm run lint`, `npm run build`. Expected: PASS, clean, built.

### Task 5 (dashboard): a task's page and its acts

**Files:**
- Create in `src/sections/tasks/`: `TaskPage.jsx`, `TaskTimeline.jsx`, `TaskSubmissions.jsx`, `TaskExtensions.jsx`, `TaskCollaborators.jsx`, `TaskComments.jsx`, `TaskFiles.jsx`, `SubmitTaskModal.jsx`, `ExtensionModal.jsx`, `ReasonModal.jsx`, `DecideExtensionModal.jsx`, `EditTaskModal.jsx`, `taskActs.js`, `taskActs.test.js`
- Modify: `src/data/Routingdata.jsx` (`tasks/:id`)

**Interfaces — produces (`taskActs.js`):**
- `toSubmissionForm({ note, files })`, `toCommentForm({ body, files })` → `FormData`, keys `attachments[0]`…; an empty note is left out.
- `fileProblems(files) → string | null`, the two messages of §22.3.
- `submissionProblems({ files, requiresAttachment })`: «هذه المهمة تتطلب إرفاق ملف عند الرفع.»
- `reasonProblem(text)`: «اكتب السبب.» · «السبب لا يزيد على 1000 حرف.»
- `extensionProblems({ date, reason, dueDate })`: «حدد الموعد المطلوب.» · «الموعد المطلوب يجب أن يكون بعد الموعد الحالي.» (against the **stored** `due_date`) · the reason's
- `taskPatch(task, form)`: only the changed ones of `title`, `description`, `priority`, `requires_attachment`; `{}` when nothing changed. A cleared description goes as `null`.
- `reviewHint(task, myEmployeeId)`: «قرّر طلب التمديد المعلّق أولاً.» when the task is submitted, `has_pending_extension`, and `reviewer.id` is mine; else null.
- `refusalPlan(parsed) → { keepOpen, reread }`: 422 → both true; 403, 404 → `keepOpen` false, `reread` true; 0 or 5xx → `keepOpen` true, `reread` false.
- `eventText(event) → { label, detail }`: the server's `label`; `detail` is the reason for `cancelled`, the changed fields' Arabic names for `edited`, else null.

**The page:** the title, status, priority and timeliness; the two dates with `dueText`, and the original date when it moved; assigner, assignee, reviewer, unit; the series' link when there is one **and** the viewer manages a unit (the assignee may not open it: plain text for them); the description; files; submissions newest first; extensions; collaborators; comments (50 a page, oldest first, opening on the last page, «تعليقات أقدم» loads the previous); the log.

| Button | Ability | Asks for |
|---|---|---|
| بدء | `can_start` | — |
| رفع للمراجعة | `can_submit` | note, files |
| طلب تمديد | `can_request_extension` | date, reason |
| قبول | `can_review` | `confirmDestructive`, «لا تُفتح المهمة بعد اعتمادها.», button «قبول» |
| إعادة | `can_review` | reason |
| الموافقة على التمديد / رفض التمديد | `can_decide_extension` | note, optional |
| تعديل | `can_edit` | the four fields |
| إلغاء المهمة | `can_cancel` | reason |
| حذف | `can_delete` | `confirmDestructive`; then back to `location.state.from` or `tasks/list/assigned` |

Accept and return name the **last** submission. A decision names the extension whose `status.value` is 1. Every act disables its button while it runs. When the task is locked, a line says «اعتُمد تقييم فترة هذه المهمة: نتيجتها ثابتة.».

- [ ] **Step 1: Write the failing tests** in `taskActs.test.js`, one per function and branch above. `taskPatch` also checks that a form equal to the task gives `{}`, and that `requires_attachment` `false` is sent as `false`, not dropped.
- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement** the helpers, then the page and its modals.
- [ ] **Step 4:** `npm test`, `npm run lint`, `npm run build`. Expected: PASS, clean, built.

### Task 6 (dashboard): giving a task

**Files:**
- Create in `src/sections/tasks/`: `CreateTask.jsx`, `TaskFields.jsx`, `taskPayload.js`, `taskPayload.test.js`
- Modify: `src/data/Routingdata.jsx` (`tasks/new`), `src/data/Sidemenudata.jsx`

**Interfaces — produces:**
- `TaskFields({ form, onChange, errors, disabled, lockAssignee })`: title, description, priority, assignee, «يتطلب إرفاق ملف عند الرفع», collaborators (excluding the assignee), files. Tasks 6 and 7 share it.
- `taskPayload.js`: `emptyTaskForm()`, `taskProblems(form)`, `toTaskForm(form) → FormData` with `collaborator_ids[0]`…, `requires_attachment` as `"1"`/`"0"`, and no key for an empty description. `serverErrors(errors)` maps dotted keys (`collaborator_ids.1` → `collaborator_ids`) to the first message.

Choosing an assignee who is among the collaborators removes them from the collaborators. Someone who manages no unit sees «لا يسند المهام إلا مدير وحدة تنظيمية.». After «تم إسناد المهمة.» it opens the task.

- [ ] **Step 1: Write the failing tests:** each missing field's message (§22.3's words); a past date raises **no** client problem (G5); `requires_attachment` false goes as `"0"`; `serverErrors({"collaborator_ids.1": ["المتعاون غير موجود."]})`.
- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** `npm test`, `npm run lint`, `npm run build`. Expected: PASS, clean, built.

### Task 7 (dashboard): recurring tasks

**Files:**
- Create in `src/sections/tasks/`: `SeriesList.jsx`, `SeriesPage.jsx`, `SeriesForm.jsx`, `ScheduleFields.jsx`, `seriesPayload.js`, `seriesPayload.test.js`
- Modify: `src/data/Routingdata.jsx` (the four `tasks/series…` routes), `src/data/Sidemenudata.jsx`

**Interfaces — produces (`seriesPayload.js`):**
- `seriesProblems(form, { editing })`: §22.11's messages for the schedule, `taskPayload`'s for the rest; `ends_on` before `starts_on` refused here.
- `toSeriesForm(form) → FormData`: weekly sends `weekday` only, monthly `day_of_month` only; no `due_date`.
- `seriesPatch(series, form)`: only what changed. A schedule change sends `frequency` **with** its day. `ends_on` cleared → `null`. `collaborator_ids` only when the set changed. Never `assignee_id` or `starts_on`.
- `scheduleText(series)`: «كل خميس» · «يوم 15 من كل شهر» · for 29–31 «يوم 31 من كل شهر (أو آخر يوم فيه)».

**Screens:** the list (`view` «ما أسندتُه» / «كل ما في وحدتي», `state`, `assignee_id`), newest first, with the schedule, the next date and the state. The page: the facts, why and when it stopped, its files (add and remove under `can_edit`), «تعديل» (`can_edit`), «إيقاف» (`can_stop`, confirmed: «لن تُنشأ مهام جديدة، وتبقى المهام المُنشأة كما هي.»), and its occurrences (`GET /tasks?series_id=`, with Task 4's columns). The edit form is `SeriesForm` with the assignee and the start date shown and disabled, no file input, and the line «تغيير اليوم أو التكرار يسري من الأسبوع أو الشهر التالي.».

- [ ] **Step 1: Write the failing tests:** the branches above; `weekday` 0 (الأحد) is sent and is not «missing»; an unchanged form gives `{}`; a reordered collaborator list is unchanged; switching weekly → monthly sends no `weekday`.
- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement.** The static `tasks/series…` and `tasks/new` routes outrank `tasks/:id` in react-router, as `documents/new` does.
- [ ] **Step 4:** `npm test`, `npm run lint`, `npm run build`. Expected: PASS, clean, built.

### Task 8 (dashboard): إحصائيات المهام

**Files:**
- Create in `src/sections/tasks/`: `TaskStatistics.jsx`, `StatisticsFilterBar.jsx`, `statisticsFilters.js`, `statisticsFilters.test.js`
- Modify: `src/data/Routingdata.jsx` (`tasks/statistics`, `tasks.statistics.view`), `src/data/Sidemenudata.jsx`

**Interfaces — consumes:** from `src/sections/attendance/monthlyFilters.js`: `MONTHLY_MODES`, `monthlyProblem`. **Produces:** `statisticsFiltersFromSearch(get, now)`, `toStatisticsParams(filters)` (the active mode's dates only, plus `department_id` and `search`), `rateText(row)`: «62.5%», «—» when null.

The screen: the period (this month, or a range of at most 92 days), the unit (with `departments.view`) and the name. Then the totals as cards, the units table, and the employees table, its columns: المحسوبة, في موعدها, متأخرة, غير منجزة, بانتظار المراجعة, لم يحن موعدها, ملغاة, الإعادات, التمديدات, النسبة. An employee under three counted tasks carries «غير متاح للتقييم». A line explains the rate: «في موعدها + نصف المتأخرة ÷ المحسوبة». The units table says each row counts the unit itself, without those under it. **No link leads to any task** (T16.3).

- [ ] **Step 1: Write the failing tests:** month mode sends no `from`/`to` and range mode no `month`/`year`; `rateText` of `70`, `62.5` and `null`; a bad `department_id` is dropped.
- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement.** No request while `monthlyProblem` is set.
- [ ] **Step 4:** `npm test`, `npm run lint`, `npm run build`. Expected: PASS, clean, built.

### Task 9 (dashboard): what a notification opens

**Files:** Modify `src/data/notificationDestinations.js` and its test.

- `task.assigned`, `task.collaborator_added`, `task.cancelled`, `task.submitted`, `task.accepted`, `task.returned`, `task.extension_requested`, `task.extension_decided`, `task.commented`, `task.due_tomorrow`, `task.review_passed` → `tasks/{id}` when the reference is a `task`.
- `task.overdue_digest` → `tasks/list/mine` (it has no reference).
- `task.series_stopped` → `tasks/series/{id}` when the reference is a `task_series`.

- [ ] **Step 1: Write the failing tests:** all thirteen types, and a `task.*` type whose reference is missing → null (but for the digest).
- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** `npm test`. Expected: PASS.

### Task 10 (both): the walk and the documents

**Files:**
- Dashboard: `docs/MANUAL_DASHBOARD_TEST_SCENARIOS.md` — a new §18.3 «Tasks», E2E-039 onward, with the coverage map, the route inventory and the permission checklist
- Backend: the spec (§12.2, §15 rows Q17–Q20), `docs/START_HERE.md`, `docs/EMPLOYEE_APP_V1_WORK_ORDER.md`

- [ ] **Step 1: The scenarios**, one each for: a manager gives a task with a file and a collaborator from another unit; the employee starts, submits without the required file (refused), then with it; return, then accept; an extension asked, then approved; a due date on a holiday; a cancel while the assignee's page is open; a former assigner's review passing; a manager above who sees and cannot act; a weekly series, its edit and its stop; the column view with one column's request blocked; HR's statistics, with no way to a task; every notification's tap.
- [ ] **Step 2: The browser walk.** It needs the owner's MySQL, the backend with this branch's migrations (`php artisan migrate`), and the owner signed in. Walk what the signed-in account allows, at desktop and phone width, reading the console after each screen. Record what was walked and what was not; the rest stays with the owner's manual run.
- [ ] **Step 3: The documents**, with the test counts as they came out and everything that was not checked.
- [ ] **Step 4: Last runs.** Dashboard: `npm test`, `npm run lint`, `npm run build`. Backend: `php artisan test` alone, `vendor/bin/pint --test`. Record the output.
