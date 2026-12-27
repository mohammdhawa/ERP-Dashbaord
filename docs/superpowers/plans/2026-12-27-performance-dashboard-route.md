# Performance evaluation — dashboard part 2b (the route): Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reviewers, HR's manager and المدير العام take every decision on an evaluation from the dashboard: pass, return, reopen, decide and confirm a review request, approve an إدارة's batch; managers follow improvement plans and read their unit's evaluations; and the remaining notifications open their pages.

**Architecture:** One additive backend task (`is_general_manager` on the menu's abilities, two more views on the lists' filters, `can_open` on a plan's tasks). The rest extends `src/sections/performance/`: `.jsx` screens over pure `*.js` helpers tested with `node --test`. The evaluation page draws its buttons from the server's `can` alone, and reuses the tasks screens' `useRecord` and `ActModal`, and part 2a's evidence and notes components.

**Tech Stack:** Laravel 12, PHPUnit, Pint (backend). React 18, react-bootstrap, axios, sweetalert2, `node --test` (dashboard). No new dependency.

**Spec:** `docs/superpowers/specs/2026-12-18-performance-dashboard-route-design.md` ("the design") §4, §5.5–§5.9, §6, §7, §8. The contract is `alraqi-erp-system/docs/API_DOCUMENTATION.md` §23.8, §23.11–§23.17 and §20.18 ("§n" below).

**Repositories:** Task 1 in `alraqi-erp-system` ("the backend"); Tasks 2–9 in `erp-dashboard`; Task 10 in both.

## Calls this plan makes (for the owner to check)

1. **After an act, the reader may lose the page.** A reviewer who passes or returns an evaluation can no longer open it (§23.12; the backend's `test_who_opens_it_at_each_status`). The design says every act re-reads the page (§5.6); when that re-read is refused, the act still succeeded, so the page shows the server's success message and goes to «بانتظار قراري» instead of an error.
2. **The digest opens «الدفعات» for المدير العام and «بانتظار قراري» for everyone else** (§5.9). Its number counts both kinds for المدير العام, who may also hold review requests, so «الدفعات» shows a line linking to those when there are any, and «بانتظار قراري» links المدير العام back to «الدفعات».
3. **`performance.review_decided` cannot say who is reading it**: the employee and their evaluator get the same type and reference. It opens the evaluation page; when that is refused and the evaluation is the reader's own (`GET /me/evaluations/{id}` answers), it goes to «تقييماتي».
4. **`can_open` on a plan's tasks** is one backend key beyond the design's §6. HR's manager reads a plan but may not open its tasks, so without it the page would offer links the server refuses.
5. **03 marked «غير متاح»** (fewer than three tasks) takes no new score in a review decision: the server refuses it («لا درجة لهذا المعيار: المهام أقل من الحد.»). The form offers no field for it, though the design says «غير متاح» criteria may get a score; every other one may.
6. **«بانتظار قراري» and «تقييمات وحدتي» keep their filters in the address**, so Back from an evaluation returns to the same list. Both open on all cycles.
7. **A request sent back opens with the earlier decision filled in**, so its scores and reasons are corrected, not typed again.

## Global Constraints

**Branches (prerequisite, cut only on the owner's yes).** Backend: `performance-dashboard-route-api`, from `performance-dashboard-entry-api` (`e7a4ac9`). Dashboard: `performance-dashboard-route`, from `performance-dashboard-entry` (`c6b13c1`). If either base differs, stop and ask.

**Git.** Never stage, commit or push without the owner's explicit ask; this plan has no commit step. Re-check `git status` and re-read a file before editing: another agent may edit these trees. `docs/دراسة أتمتة الإدارة الهندسية.pdf` in the backend never goes into git.

**Copy.** Arabic. State from the server's labels; refusals show the server's `message` as it is; a 422 shows `errors[field][0]` under its field. Text people typed is drawn as text with `whiteSpace: "pre-wrap"`.

**Buttons** on the evaluation page come from `can` alone, on a plan from `can_add_task` alone. Never from who the reader is or the status.

**Requests** through `api` with `parseApiError`; lists keep only the latest answer (the `seq` guard).

**Pure helpers** import nothing that touches `import.meta`, use `.js` extensions, and never share a name with a screen up to case or extension (the repo's own test).

**Lint:** files this plan writes or changes lint clean with `npx eslint --rule 'react/prop-types: off' <files>`.

**Verification.** Backend: `php artisan test` alone (never two runs at once), `vendor/bin/pint --test`. Dashboard: `npm test`, the lint above, `VITE_API_URL=https://api.example.invalid npm run build` — "the dashboard checks" below. A walk on a throwaway SQLite database (`.env.walk`, `APP_ENV=walk`, `php -S 127.0.0.1:8010` from `public/`, Vite on 5180), never `raqi_erp`, moving inside the app; remove `.env.walk` and the walk configs after.

## Review Focus

1. **An act that ends the reader's access** (a reviewer passes or returns): success, then «بانتظار قراري»; never «لا يمكنك…» after something that worked. Test: `an act whose re-read is refused is done, not failed` (Task 3).
2. **A batch that changed since it was opened**: the stale stamp is refused, the batch is read again, and nothing is approved until the next press, with the new numbers in the question. Test: `the question counts what the batch holds now` (Task 7).
3. **A review decision refused under one criterion** (`errors["scores.manager.4.reason"]`): the message shows under that criterion of that part, and nothing typed is lost. Test: `a refusal lands on its part and criterion` (Task 5).
4. **An evaluation with one part only** (HR's manager's own has no HR part): returning offers the asked part alone, never one the server refuses. Test: `only the parts asked may be returned` (Task 3).
5. **A published evaluation being worked on again**: both the work and the approved version show, each named, to whoever sees both; everyone else sees only the approved one. Test: `both while reopened, one otherwise` (Task 3).

---

### Task 1: What the route's screens need (backend)

**Files:**
- Modify: `app/Modules/Documents/Controllers/DocumentAbilitiesController.php`; `app/Modules/Performance/Requests/EvaluationFiltersRequest.php`; `app/Modules/Performance/Services/EvaluationLists.php`; `app/Modules/Performance/Services/ImprovementPlans.php`
- Test: `tests/Feature/Documents/DocumentAbilitiesTest.php`, `tests/Feature/Performance/EvaluationReadTest.php`, `tests/Feature/Performance/EvaluationListTest.php`, `tests/Feature/Performance/ImprovementPlanTest.php`
- Modify: `docs/API_DOCUMENTATION.md` §20.18, §23.8, §23.14; `postman/Alraqi-ERP.postman_collection.json` (two requests, inserted as text so nothing else changes)

**Interfaces:**
- `GET /api/me/documents-abilities` gains `is_general_manager: bool`, last: the caller's employee is `UnitManagers::generalManager()` (what `EvaluationSteps::generalManagerId` reads).
- `GET /api/performance/evaluations/filters` takes `view` = `hr_entry`, `to_enter`, `awaiting_me` or `unit`. The last two have no open/submitted halves: `filters()` reads `PerformanceEvaluation` in `EvaluationSteps::awaiting($user)`'s ids, or `EvaluationReaders::openable($user)`, the queries `awaiting()` and `unit()` use.
- `GET /api/performance/plans/{plan}`: each of `tasks` gains `can_open: bool`, from one `TaskPeople::visibleTo($user)` query over the plan's task ids.

- [ ] **Step 1: Write the failing tests.**

`DocumentAbilitiesTest` — add `'is_general_manager' => false` last in `test_a_plain_employee_has_no_ability`, and:

```php
public function test_only_the_roots_manager_is_the_general_manager(): void
{
    $this->assertTrue($this->abilities($this->managerOf($this->root))['is_general_manager']);
    $this->assertFalse($this->abilities($this->managerOf($this->finance))['is_general_manager']);
}
```

`EvaluationReadTest`:

```php
public function test_the_routes_filters_hold_what_each_list_holds(): void
{
    $filters = function (string $as, string $view): array {
        Sanctum::actingAs($this->user($as));
        $data = $this->getJson("/api/performance/evaluations/filters?view={$view}")->assertOk()->json('data');

        return [array_column($data['cycles'], 'id'), array_column($data['divisions'], 'id')];
    };
    $theirs = [[$this->cycle->id], [$this->units['a']->id]];

    $this->complete('staff');
    $this->assertSame($theirs, $filters('headA', 'awaiting_me'));
    $this->assertSame($theirs, $filters('headA', 'unit'));
    $this->assertSame([[], []], $filters('headA1', 'awaiting_me'));
    $this->assertSame([[], []], $filters('headA1', 'unit'));

    $this->publish('staff');
    $this->assertSame([[], []], $filters('headA', 'awaiting_me'));
    $this->assertSame($theirs, $filters('headA1', 'unit'));
    $this->assertSame([[], []], $filters('staff', 'unit'));
}
```

`EvaluationListTest::test_a_managers_filters_hold_their_cycles_and_divisions` — its last line asserts that `view=unit` is refused, which this task ends: change it to `view=other`.

`ImprovementPlanTest::test_a_manager_adds_a_task` — the exact task expected for `headA1` gains `'can_open' => true` last; where `hrHead` opens the plan, assert `data.tasks.0.can_open` is `false`.

- [ ] **Step 2: Run** `php artisan test tests/Feature/Documents/DocumentAbilitiesTest.php tests/Feature/Performance/EvaluationReadTest.php tests/Feature/Performance/ImprovementPlanTest.php` — Expected: the new assertions FAIL (missing keys; 422 on `view`).
- [ ] **Step 3: Implement** as the Interfaces say.
- [ ] **Step 4: Run** `php artisan test tests/Feature/Performance tests/Feature/Documents` — Expected: PASS. `vendor/bin/pint --test` on the changed files passes.
- [ ] **Step 5: Docs.** §20.18's example and table, §23.8's filters paragraph (four views), §23.14's example; Postman «Waiting on me filters» and «Evaluations I may open filters».

---

### Task 2: The two lists' address and rows (dashboard, pure)

**Files:**
- Modify: `src/data/performanceEnums.js`
- Create: `src/sections/performance/listQuery.js`, `src/sections/performance/listQuery.test.js`

**Interfaces:**
- `performanceEnums.js` gains `BAND_LABELS` — 1 «ممتاز», 2 «جيد جداً», 3 «جيد», 4 «مقبول», 5 «خطة تحسين» — and `STEP_LABELS` — `review` «مراجعة», `verification` «تحقق», `late_review` «مراجعة متأخرة», `review_request` «طلب مراجعة», `review_confirm` «تأكيد قرار المراجعة».
- `queryFromSearch(get, view: "awaiting_me" | "unit") -> {cycle_id, division_id, status, search, page}` — strings, `""` when absent, `page` a number from 1. Ids only when `isPositiveId` (`src/utils/filterValues.js`); `status` only for `unit` and only a key of `EVALUATION_STATUS_LABELS`; `search` trimmed to 100 characters.
- `searchOf(query) -> URLSearchParams` — only what is set, `page` only above 1.
- `paramsOf(view, query) -> object` — `{view, page, per_page: 25}` and what is set.
- `changed(query, patch) -> query` — back to page 1; a new `cycle_id` clears `division_id`.
- `resultText({result, band}) -> string` — «82.5 · جيد جداً», or «—» without a result.

- [ ] **Step 1: Write the failing tests:** `the address survives a round trip` (`queryFromSearch` of `searchOf(q)` equals `q` for `unit` with every filter and page 3); `what the server would refuse is dropped` (`cycle_id=abc`, `status=9`, `page=0` → defaults; `status=3` under `awaiting_me` → `""`); `a new cycle clears the إدارة and the page`; `an unscored one shows a dash` (`resultText({result: null, band: null})` → «—»; `{result: "82.5", band: 2}` → «82.5 · جيد جداً»).
- [ ] **Step 2: Run** `node --test src/sections/performance/listQuery.test.js` — Expected: FAIL (module missing). **Step 3: Implement.** **Step 4: Run** `npm test` — Expected: PASS.

---

### Task 3: One evaluation, as what to draw (dashboard, pure)

**Files:**
- Create: `src/sections/performance/evaluationView.js`, `src/sections/performance/evaluationView.test.js`

**Interfaces:**
- Consumes: `evidenceRows`, `evidenceSummary` (`./evidenceView.js`).
- Produces:
  - `sectionsOf(evaluation) -> [{key: "work" | "published", title, detail}]` — `work` titled «قيد العمل», `published` titled «النتيجة المعتمدة» with its `detail`; none when both are null.
  - `sideText(side) -> string` — null → «—»; `not_available` → «غير متاح»; else the score as text.
  - `partLines(evaluation) -> [{key, label, text}]` for the parts `asked` — labels «المدير», «الموارد البشرية»; text «لم يُرفع» or «رفعه {name} في {date}».
  - `returnable(evaluation) -> [{key, label}]` — the parts `asked`.
  - `movedLines(evaluation) -> [{criterion, was, now, summary}]` — from `moved`; `was` is the stored `proposed` in `work.criteria`, `summary` from `evidenceSummary`; null proposals read «لا مقترح».
  - `evidenceOf(evaluation) -> criterion[]` — `{criterion, code, label, figures, evidence}` for every criterion of `work ?? published.detail` with `evidenceRows`; `figures` from the HR side, else the manager's; `evidence` from `evaluation.evidence[criterion]`. `evaluation.evidence` may arrive as `[]` when empty.
  - `passQuestion(evaluation) -> {text, confirmButtonText: "اعتماد"}` — status 3, `work.result` null and no `published`: «الأوزان المُقيَّمة أقل من الحد: يُغلق التقييم بلا إصدار نتيجة.»; else «ينتقل التقييم إلى الخطوة التالية.».
  - `reasonProblem(text, {min, max}) -> string | null` — trimmed; empty «السبب مطلوب.», short «اكتب {min} أحرف على الأقل.», long «لا يزيد على {max} حرف.».
  - `afterAct(status: number | null) -> "stay" | "leave"` — the status of the refused re-read after a successful act, null when it answered: 403 and 404 → `"leave"`, else `"stay"`.
  - `refusalOf(parsed) -> {reread: boolean, keepOpen: boolean}` — 403, 404: re-read, close; 422 without `errors`: re-read, keep the window open to say why; 422 with `errors`: keep, no re-read; anything else: keep, no re-read.

- [ ] **Step 1: Write the failing tests:**
  - `both while reopened, one otherwise` — `work` and `published` set → both keys in that order; `work: null` → `["published"]`; both null → `[]`.
  - `only the parts asked may be returned` — `parts: {manager: {asked: true}, hr: {asked: false}}` → `[{key: "manager", label: "المدير"}]`.
  - `an act whose re-read is refused is done, not failed` — `afterAct(403)` and `afterAct(404)` → `"leave"`; `afterAct(null)` and `afterAct(500)` → `"stay"`.
  - `a side reads as entered` — null → «—», `{not_available: true, score: null}` → «غير متاح», `{score: 4}` → «4».
  - `what moved says from and to` — stored 4, `moved: [{criterion: 3, proposed: 5, figures: {counted: 16, on_time: 16}}]` → `{criterion: 3, was: "4", now: "5", summary: "16 من 16 في موعدها"}`.
  - `verifying one with too little says it ends` — the closing text for status 3 with a null result; the ordinary one when `published` is set, and at status 2.
  - `a refusal under a field keeps the page`, `one that means it moved on re-reads` — the four `refusalOf` cases.
  - `evidence comes from either part` — 01's `figures.days` from the HR side, 03's rows from `evidence["3"]`, and `evidence: []` gives only what figures hold.
- [ ] **Step 2: Run** — Expected: FAIL. **Step 3: Implement.** **Step 4: Run** `npm test` — Expected: PASS.

---

### Task 4: «بانتظار قراري» and «تقييمات وحدتي» (dashboard)

**Files:**
- Create: `src/sections/performance/EvaluationsList.jsx`, `src/sections/performance/AwaitingList.jsx`, `src/sections/performance/UnitEvaluations.jsx`
- Modify: `src/data/Routingdata.jsx`, `src/data/Sidemenudata.jsx`, `src/components/Menuloop.jsx`, `src/data/menuAbilities.js` (its comment), `src/data/menuAbilities.test.js`

**Interfaces:**
- Consumes: Task 1's filters; Task 2's functions, `BAND_LABELS`, `STEP_LABELS`.
- Produces:
  - `EvaluationsList` props `{view, title, empty, columns, header}` — the filters, the table and the pages, its query in the address (`useSearchParams`, replaced on change), loads with the `seq` guard. `columns` is `[{title, cell(row)}]` after the name column. A row opens `performance/evaluations/:id` with router state `{from}`, the list's path and search.
  - Routes `performance/awaiting`, `performance/unit` (no permission: the server lists what the reader has).
  - Menu «بانتظار قراري» with `requiresAbility: "creates_documents"`; «تقييمات وحدتي» with `requiresAbility: ["creates_documents", "views_evaluations"]`. `Menuloop` adds `views_evaluations` from `hasPermission(permissions, "performance.evaluations.view")`, as it adds `views_all`.

- [ ] **Step 1: Write the failing test** in `menuAbilities.test.js`: `an evaluations' reader who manages nothing sees the unit's list` — `abilityAllows({requiresAbility: ["creates_documents", "views_evaluations"]}, {creates_documents: false, views_evaluations: true})` is true, and false with both false. (It passes at once: `abilityAllows` already takes lists. It pins the menu's rule.)
- [ ] **Step 2: Implement.**
  - Awaiting: unit, quarter, the step (`STEP_LABELS`), «منذ» (`since`), `resultText`; oldest first, as sent. Empty: «لا شيء بانتظار قرارك.». When `is_general_manager`, a line above: «دفعات الإدارات في صفحتها: الدفعات», linked.
  - Unit: unit, quarter, `status_label`, `resultText`; a status filter from `EVALUATION_STATUS_LABELS`. Empty: «لا تقييمات في هذه التصفية.».
- [ ] **Step 3: Run** the dashboard checks — Expected: PASS.

---

### Task 5: A review decision, as a form (dashboard, pure)

**Files:**
- Create: `src/sections/performance/reviewDecision.js`, `src/sections/performance/reviewDecision.test.js`

**Interfaces:**
- Produces:
  - `decisionForm(evaluation) -> {change: null | boolean, reason: "", rows: [{part, criterion, code, label, was, score, reason, locked}]}` — a row per side present in `published.detail.criteria`, manager's first; `was` the side's score or null; `score` starts at `was`; `locked` for 03 with `not_available`. When `review_request.sent_back_note` is set, `change`, `reason` and the rows of `decided_scores` start from the earlier decision.
  - `editRow(form, part, criterion, patch) -> form`.
  - `decisionProblems(form) -> {change?, reason?, scores?, rows: {"manager.4": text}}` — `change` null «اختر القرار.»; `reason` through `reasonProblem` (5–2000); when changing: no row differs → `scores` «لم تتغيّر أي درجة.»; a differing row with an empty reason → «سبب الدرجة مطلوب.», over 1000 → «لا يزيد على 1000 حرف.».
  - `toDecision(form) -> {change, reason, scores?}` — `scores: {manager: {4: {score, reason}}}`, only rows that differ and only when changing.
  - `decisionErrors(errors) -> the shape of decisionProblems` — `scores.manager.4`, `scores.manager.4.score` and `scores.manager.4.reason` all under `rows["manager.4"]`, first message wins.
  - `decidedLines(evaluation) -> [{part, code, label, was, score, reason}]` from `review_request.decided_scores`, `was: null` reading «غير متاح».
- Consumes: `reasonProblem` (Task 3).

- [ ] **Step 1: Write the failing tests:** `only what differs is sent` (one of three rows changed → one criterion in `toDecision`; upholding sends no `scores` even with rows edited); `one may fall while another rises` (4→3 and 3→5 give no problems: only the server weighs the result); `a refusal lands on its part and criterion` (`{"scores.manager.4.reason": ["سبب الدرجة مطلوب."], "scores.hr.2": ["هذا المعيار ليس في هذا الجزء."]}` → both rows by key); `a short 03 takes no score` (`locked` true for 03 `not_available`, false for 08 `not_available`, whose `was` is null and which may be given 4); `one sent back starts from the earlier decision`; `undecided is refused` (`change: null`).
- [ ] **Step 2: Run** — Expected: FAIL. **Step 3: Implement.** **Step 4: Run** `npm test` — Expected: PASS.

---

### Task 6: The evaluation page (dashboard)

**Files:**
- Create: `src/sections/performance/EvaluationPage.jsx`, `src/sections/performance/EvaluationDetail.jsx`, `src/sections/performance/RouteActModals.jsx`, `src/sections/performance/DecideReviewModal.jsx`
- Modify: `src/sections/tasks/useRecord.js`, `src/sections/tasks/ActModal.jsx`, `src/data/Routingdata.jsx`

**Interfaces:**
- Consumes: Tasks 3 and 5; `CriterionEvidence` (`./CriterionRow`), `NoteList`; `confirmDestructive`.
- `useRecord(path, visit, options = {})` — with `options.rereads`, for acts that answer with a status and not the record: a success shows its toast, leaves `record` as it is, then reads again; `act` resolves `"left"` when `afterAct` of that read says `"leave"` (the record and error untouched, so nothing flashes), else `true`. `options.refusal`, default the tasks' `refusalPlan`, decides re-reading and keeping a window open. Without options, nothing changes for tasks, series and cycles.
- `ActModal` gains `size` (Modal's) and `splitErrors`, default `(errors) => splitServerErrors(errors).form`.
- `EvaluationDetail` props `{title, detail, approvedAt?}` — result and band, unit, the days and leave, evaluator, the criteria table, the training need.
- Route `performance/evaluations/:id` (no permission).

- [ ] **Step 1: Extend `useRecord` and `ActModal`** as above. Run `npm test` and the lint — Expected: PASS.
- [ ] **Step 2: Implement the page**, `GET /performance/evaluations/:id`:
  - Heading: name, number, quarter, `status_label`; `not_issued_reason.label` when set.
  - `withheld`: «يُدخَل الآن» with `partLines`, then the approved section if there is one, and nothing else.
  - Otherwise each of `sectionsOf` as an `EvaluationDetail`: code and label, weight, المدير, الموارد البشرية (`sideText`), each side's reason and who entered it; `movedLines` under «تغيّر المقترح منذ الإدخال»; `evidenceOf` with `CriterionEvidence`, collapsed; `NoteList` of `notes`; the review request (the employee's reason and date, `state_label`, `sent_back_note`, the decision with `decidedLines` once decided); the history: label, who, when, reason.
  - Buttons from `can`: «اعتماد الخطوة» (`pass`) — asks with `passQuestion` and sends no body, or with `pass_needs_reason` opens a window for the reason and sends `{reason}`; «إعادة…» (`return`) — `returnable` as checkboxes, ticked when it is the only one, and a reason 5–1000; «إعادة فتح…» (`reopen`) — a reason 5–1000, saying «تبقى النتيجة المعتمدة حتى تصدر الجديدة.» when `published`; «قرار طلب المراجعة…» (`decide_review`) — `DecideReviewModal`, size `lg`; «تأكيد القرار» and «إعادة الطلب…» (`confirm_review`) — confirm asks, naming the result decided; sending back takes `note` 5–1000.
  - `DecideReviewModal`: the employee's reason and `sent_back_note` above; «تأييد النتيجة» or «تغيير الدرجات»; when changing, the rows by part with 1–5 and a reason once a score differs; `splitErrors` is `decisionErrors`. Its form is made once, when it opens: a refusal that re-reads the page behind it («طلب المراجعة لا يخفض النتيجة.») changes nothing typed.
  - `act` resolving `"left"` goes to `location.state.from`, else `performance/awaiting` (replace).
  - A 403 on the first load asks `GET /me/evaluations/:id`; when that answers, goes to `performance/mine` (replace); otherwise a `StatePanel` with the first refusal's message.
- [ ] **Step 3: Run** the dashboard checks — Expected: PASS.

---

### Task 7: «الدفعات» (dashboard)

**Files:**
- Create: `src/sections/performance/batchView.js`, `src/sections/performance/batchView.test.js`, `src/sections/performance/Batches.jsx`, `src/sections/performance/BatchPage.jsx`
- Modify: `src/data/Routingdata.jsx`, `src/data/Sidemenudata.jsx`

**Interfaces:**
- Produces:
  - `readyText(batch) -> string` — «جاهزة»; pending → «بقي {pending}»; else «لا شيء بانتظار الاعتماد».
  - `bandRows(batch) -> [{band, label, now, before}]` — 1 to 5 from `bands` and `previous_bands`.
  - `approvalQuestion(batch) -> string` — from `evaluations`: «يُنشر {n} تقييماً.», and when any has `will_be_issued: false`, «ويُغلق {m} بلا إصدار نتيجة.» after it.
  - `canApprove(batch) -> boolean` — `ready`.
  - Routes `performance/batches`, `performance/batches/:cycle/:division` (no permission; the server refuses everyone but المدير العام); menu «الدفعات» with `requiresAbility: "is_general_manager"`.

- [ ] **Step 1: Write the failing tests:** `the question counts what the batch holds now` (twelve issued → «يُنشر 12 تقييماً.»; ten and two not → «يُنشر 10 تقييماً. ويُغلق 2 بلا إصدار نتيجة.»); `a batch says what is left` (the three `readyText` cases); `bands stand beside last quarter's` (missing keys count 0); `only a ready batch is approved`.
- [ ] **Step 2: Run** — Expected: FAIL. **Step 3: Implement** the helper and the screens:
  - List: `GET /performance/batches`; a row per إدارة and quarter in the server's order: waiting, supplementary, `readyText`; a cycle filter over the rows when they hold more than one. Above it, when `GET /performance/evaluations?view=awaiting_me&per_page=1` has a `meta.total` above 0: «لديك أيضاً {n} بانتظار قرارك», linking `performance/awaiting`. Empty: «لا دفعات الآن.».
  - Batch: `bandRows` as counts; the table: name, unit, result and band, previous result, «لن يصدر», «تكميلية»; a row opens the evaluation page with `{from}` this batch. «اعتماد الدفعة», disabled with `readyText` beside it unless `canApprove`, asks with `approvalQuestion`, then posts `{stamp}`. Success: the server's message, then the list (replace). A 422 shows the message and reads the batch again; nothing is sent until the next press. A 403 is a `StatePanel`.
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 8: «خطط التحسين» (dashboard)

**Files:**
- Create: `src/sections/performance/planView.js`, `src/sections/performance/planView.test.js`, `src/sections/performance/Plans.jsx`, `src/sections/performance/PlanPage.jsx`, `src/sections/performance/PlanTask.jsx`
- Modify: `src/sections/tasks/TaskFields.jsx`, `src/sections/tasks/TaskFormPage.jsx`, `src/data/Routingdata.jsx`, `src/data/Sidemenudata.jsx`

**Interfaces:**
- `planView.js`: `PLAN_TABS` — `open` «مفتوحة», `empty` «بلا مهام», `ended` «منتهية»; `planQuery(get) -> {state, search, page}` (default `open`); `planTaskProblems(form, plan) -> object` — `taskProblems` and, for a `due_date` after `plan.ends_on`, «الموعد يجب أن يكون ضمن مدة الخطة (حتى {ends_on}).»; `toPlanTaskForm(form) -> FormData` — `toTaskForm` without `assignee_id`.
- `TaskFields` gains `fixedAssignee` — a person shown in a disabled box, with the attachments still offered (unlike `lockedAssignee`).
- `TaskFormPage` gains `section`, default «المهام», for the header's group.
- Routes `performance/plans`, `performance/plans/:id`, `performance/plans/:id/task` (no permission); menu «خطط التحسين» with `requiresAbility: ["creates_documents", "views_evaluations"]`.

- [ ] **Step 1: Write the failing tests:** `a task stays inside the plan` (`2027-07-01` with `ends_on: "2027-06-30"` → the message; `2027-06-30` → none); `the plan's task names no assignee` (`toPlanTaskForm(form).has("assignee_id")` false, the title and `due_date` kept); `an unknown tab opens the first`.
- [ ] **Step 2: Run** — Expected: FAIL. **Step 3: Implement:**
  - List: tabs, search, 25 a page, both in the address: name, unit, quarter, the dates, status, tasks. Empty: «لا خطط هنا.».
  - Plan: the person, the quarter, dates, status; its tasks: title, due date, `status_label`, `OUTCOME_LABELS` (`evidenceView.js`), a link only when `can_open`; «إضافة مهمة» when `can_add_task`.
  - `PlanTask`: loads the plan; without `can_add_task`, a `StatePanel` «لا يمكنك إضافة مهمة إلى هذه الخطة.»; else `TaskFormPage` with `fixedAssignee`, `assigneeId` the employee's (so they are not offered as a collaborator), the due date's `max` the plan's end; posts to `/performance/plans/:id/tasks`, then returns to the plan (replace).
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 9: What the route's notifications open (dashboard)

**Files:**
- Modify: `src/data/notificationDestinations.js`, `src/data/notificationDestinations.test.js`, `src/data/referenceRoutes.js`, `src/components/Header.jsx`, `src/sections/notifications/Notifications.jsx`

**Interfaces:**
- `destinationOf(notification, viewer = {})` and `notificationLink(notification, viewer = {})`; `resolveDestination` passes `viewer` to the type's function as its second argument. `viewer` is `{isGeneralManager}`, which both callers read from `state.documentAbilities.data?.is_general_manager`.
- In the table: `performance.awaiting_decision` → `performance/batches` when `isGeneralManager`, else `performance/awaiting`; `performance.review_requested` and `performance.review_decided` → `performance/evaluations/{id}` for a `performance_evaluation`; `performance.plan_opened` → `performance/plans/{id}` for a `performance_improvement_plan`.

- [ ] **Step 1: Write the failing tests:** each mapping with its reference, and null without one; the digest for `{isGeneralManager: true}`, `{}` and no viewer. Replace the two part 2a assertions that expect null.
- [ ] **Step 2: Run** — Expected: FAIL. **Step 3: Implement**, and remove the table's comment that these pages do not exist yet. **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 10: Documents, whole checks, a walk, the review (both)

**Files:**
- Modify: `docs/MANUAL_DASHBOARD_TEST_SCENARIOS.md` (§18.6 «Performance evaluation — the route», from E2E-076); `alraqi-erp-system/docs/superpowers/specs/2026-12-16-performance-evaluation-design.md` §17 ("Dashboard part 2b": the calls above and this plan's rulings); `alraqi-erp-system/docs/START_HERE.md`.

- [ ] **Step 1: Scenarios**, one per screen, per act and per Review Focus line, marked not executed until walked; the route inventory and the total updated.
- [ ] **Step 2: Backend** `php artisan test` (alone) and `vendor/bin/pint --test` — Expected: exit 0.
- [ ] **Step 3: Dashboard checks** — Expected: PASS.
- [ ] **Step 4: Walk** on a throwaway database, one quarter end to end: a reviewer returns a part, its manager corrects it, the reviewer passes it (and lands on «بانتظار قراري»); HR's manager verifies; المدير العام opens the batch, returns one from it, approves the rest; the employee asks for a review; the reviewer changes a score, HR's manager sends it back, it is decided again and confirmed; a result under 50 opens a plan, which gets a task; HR's manager reopens one. Click each notification on the way, and walk what part 2a left: a part passed up, «تقييماتي» with a published result, the entry notifications, HR's manager's own evaluation, a proposal that moves, a note with a file. Mark what was walked; name what was not.
- [ ] **Step 5: Final review** of both branches against this plan, the design and the Review Focus, as the execution skill says.
