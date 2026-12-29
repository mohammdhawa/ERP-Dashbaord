# Performance evaluation — dashboard part 2a (entry): Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Managers enter their part of the evaluation from the dashboard with a «حفظ المسودة» button, keep dated notes, find what they have to enter; employees read their own results, acknowledge them and ask for a review; and the entry notifications open their pages.

**Architecture:** One additive backend task (the filters answer of part 1 takes `view=to_enter`). The rest extends `src/sections/performance/` from part 1: `.jsx` screens over pure `*.js` helpers tested with `node --test`. The manager's page holds a saved and an edited copy of the part, as HR's grid does per row, but saves only on the button. It reuses part 1's `reasonRequired`, `errorsByCriterion` and `attendanceNote` (`hrGrid.js`).

**Tech Stack:** Laravel 12, PHPUnit, Pint (backend). React 18, react-bootstrap, react-select, axios, `node --test` (dashboard). No new dependency.

**Spec:** `erp-dashboard/docs/superpowers/specs/2026-12-18-performance-dashboard-route-design.md` ("the design") §3, §4, §5.1–§5.4, §5.9 (entry's rows), §6 (filters), §7, §8. It argues from the evaluation spec `alraqi-erp-system/docs/superpowers/specs/2026-12-16-performance-evaluation-design.md`. The contract is `alraqi-erp-system/docs/API_DOCUMENTATION.md` §23.7–§23.10, §23.15 ("§n" below).

**Repositories:** Task 1 in `alraqi-erp-system` ("the backend"); Tasks 2–8 in `erp-dashboard`; Task 9 in both.

## Global Constraints

**Branches (prerequisite, cut only on the owner's yes).** Backend: `performance-dashboard-entry-api`, from `performance-dashboard-api` (`9de618f`). Dashboard: `performance-dashboard-entry`, from `performance-dashboard-setup` (`a01b87f`). If either base differs, stop and ask.

**Git.** Never stage, commit or push without the owner's explicit ask; this plan has no commit step. Re-check `git status` and re-read a file before editing: another agent may edit these trees. `docs/دراسة أتمتة الإدارة الهندسية.pdf` in the backend never goes into git.

**Copy.** Arabic. State from the server's labels; refusals show the server's `message` as it is; a 422 shows `errors[field][0]` under its field. Text people typed is drawn as text with `whiteSpace: "pre-wrap"`.

**Never fill a proposal silently** (§23.7): only «تأكيد» turns a proposal into a score.

**Never tell the employee more than §23.15:** no criterion, score, reason, name, or that their evaluation is being worked on again.

**Requests** through `api` with `parseApiError`; lists keep only the latest answer (part 1's `seq` guard). Uploads as `multipart/form-data` with tasks' `appendFiles` / `fileProblems` (`src/sections/tasks/taskActs.js`): 10 files, 20 MB each. Downloads through `downloadFile` (`src/utils/fileDownload.js`).

**Pure helpers** import nothing that touches `import.meta`, use `.js` extensions, and never share a name with a screen up to case or extension (the repo's own test).

**Lint:** files this plan writes or changes lint clean with `npx eslint --rule 'react/prop-types: off' <files>` (the house declares no PropTypes).

**Verification.** Backend: `php artisan test` alone, `vendor/bin/pint --test`. Dashboard: `npm test`, the lint above, `VITE_API_URL=https://api.example.invalid npm run build`. A walk on a throwaway SQLite database (`.env.walk`, `APP_ENV=walk`, `php -S` on 8010 from `public/`, Vite on 5180), never `raqi_erp`, moving inside the app; remove `.env.walk` and the walk configs after.

## Review Focus

1. **Unsaved edits on the entry page**: leaving by a sidebar link or closing the tab asks first; «رفع التقييم» saves what is unsaved before submitting, so the submit checks what is on screen. Tests: `submit saves first` and `dirty follows the edits` (Task 2).
2. **«صار المقترح (n)…» on submit**: the page re-reads, the new proposal shows, and that criterion is saved again even if the manager keeps the score (part 1's review finding I1). Test: `a refused criterion is sent again unchanged` (Task 2).
3. **A part that is not the reader's to enter** (submitted, passed up beyond them, returned to someone else, or an HR part): read only, never a form the server would refuse; a returned HR part reaches HR's grid. Tests: `read only unless can_enter` (Task 2), `a returned HR part goes to HR's grid` (Task 8).
4. **An employee's row while their evaluation is reopened or not issued**: only what §23.15 sends — «لم يصدر تقييم عن هذا الربع.», no hint it is worked on. Test: `a not-issued row says only that` (Task 7).
5. **A note dated outside this quarter or the one before, or after today**: refused by the server under the date; the form never sends without a date and text. Test: `a note needs a date and text` (Task 5).

---

### Task 1: The filters answer for «عليّ إدخالها» (backend)

**Files:**
- Modify: `app/Modules/Performance/Requests/EvaluationFiltersRequest.php`, `app/Modules/Performance/Services/EvaluationLists.php`, `app/Modules/Performance/Controllers/EvaluationController.php`
- Test: `tests/Feature/Performance/EvaluationListTest.php`
- Modify: `docs/API_DOCUMENTATION.md` §23.8; `postman/Alraqi-ERP.postman_collection.json` (one request, inserted as text so nothing else changes)

**Interfaces:**
- Produces: `GET /api/performance/evaluations/filters?view=to_enter[&cycle_id=]` → the same `{cycles, divisions}` as `hr_entry`, over `to_enter`'s two lists: what the caller may enter (open) and what they submitted.
- `EvaluationLists::hrFilters` becomes `filters(User $user, string $view, ?int $cycleId): array`, reading `[open, submitted]` builders from one private `reach(User, string $view): array` that `toEnter` and `hrEntry` use too.

- [ ] **Step 1: Write the failing test** in `EvaluationListTest`:

```php
public function test_a_managers_filters_hold_their_cycles_and_divisions(): void
{
    Sanctum::actingAs($this->accountOf($this->people['headA1']));
    $filters = $this->getJson('/api/performance/evaluations/filters?view=to_enter')->assertOk();
    $this->assertSame([$this->cycle->id], array_column($filters->json('data.cycles'), 'id'));
    $this->assertSame([$this->units['a']->id], array_column($filters->json('data.divisions'), 'id'));

    // What they submitted keeps its cycle.
    PerformanceEvaluation::query()->where('evaluator_id', $this->people['headA1']->id)
        ->update(['manager_submitted_by' => $this->people['headA1']->id, 'manager_submitted_at' => now()]);
    $this->assertSame([$this->cycle->id], array_column($this->getJson('/api/performance/evaluations/filters?view=to_enter')->json('data.cycles'), 'id'));

    Sanctum::actingAs($this->accountOf($this->people['staff']));
    $this->assertSame(['cycles' => [], 'divisions' => []], $this->getJson('/api/performance/evaluations/filters?view=to_enter')->json('data'));
    $this->getJson('/api/performance/evaluations/filters?view=unit')->assertUnprocessable()->assertJsonValidationErrors('view');
}
```

- [ ] **Step 2: Run** `php artisan test tests/Feature/Performance/EvaluationListTest.php` — Expected: the new test FAILS (422 on `view`).
- [ ] **Step 3: Implement** as the Interfaces say; `view` is `in:hr_entry,to_enter`.
- [ ] **Step 4: Run** `php artisan test tests/Feature/Performance` — Expected: PASS. `vendor/bin/pint --test` on the changed files passes.
- [ ] **Step 5: Docs.** §23.8's filters paragraph names `to_enter` too; Postman «Evaluation filters (to enter)».

---

### Task 2: The manager's part, as state (dashboard, pure)

**Files:**
- Create: `src/sections/performance/managerPart.js`, `src/sections/performance/managerPart.test.js`

**Interfaces:**
- Consumes: `reasonRequired`, `errorsByCriterion`, `attendanceNote` from `./hrGrid.js` (part 1).
- Produces:
  - `partState(part) -> State` — `{saved, edited, resend: {}, errors: {}}` where `saved`/`edited` are `{scores: {[c]: {score, not_available, reason}}, training_need}` from `part.criteria` and `part.training_need`.
  - `editScore(state, c, patch) -> State` — as part 1's `edit`: «غير متاح» empties the score, a score clears «غير متاح»; clears that criterion's error.
  - `confirm(state, c, proposed) -> State`.
  - `editTraining(state, text) -> State`.
  - `isDirty(state) -> boolean` — any criterion or the training need differs from `saved`, or `resend` is not empty.
  - `draftBody(state) -> object | null` — `{scores: {changed or resend criteria}, training_need?}` (training need only when changed; `""` sent as `null`); null when nothing to send.
  - `afterSave(state, part) -> State` — a fresh `partState(part)` that keeps `errors` and drops what was saved from `resend`.
  - `afterSubmitRefused(state, errors) -> State` — `errors` by criterion (`errorsByCriterion`); each criterion named there is put in `resend`.
  - `submitPlan(state) -> "save-then-submit" | "submit"`.
  - `criterionView(criterion) -> {mode: "field" | "system_na", note: string | null}` — `applicable: false` → `system_na` with «غير متاح: أقل من ثلاث مهام»; else `field`, with `attendanceNote` for 01.
  - `readOnly(part) -> boolean` — `!part.can_enter`.

- [ ] **Step 1: Write the failing tests** (`managerPart.test.js`), with a part of criteria 2, 3 (proposed 4, applicable), 4, 5, 7, 8 and `training_need: null`:
  - `a proposal becomes a score only by confirming` — `partState` leaves 3's score null; `confirm(state, 3, 4)` sets 4; `draftBody` is `{scores: {3: {score: 4, not_available: false, reason: null}}}`.
  - `dirty follows the edits` — edit then undo gives `isDirty === false`; editing the training need makes it true and `draftBody.training_need` the text; clearing it sends `null`.
  - `submit saves first` — `submitPlan` is `"save-then-submit"` while dirty, `"submit"` when clean.
  - `a refused criterion is sent again unchanged` — `afterSubmitRefused(clean, {"scores.3": ["صار المقترح (5) بعد حفظ المسودة. …"]})` → `isDirty` true, `draftBody.scores` has 3 as saved, `errors[3]` holds the message; `afterSave` with the part answered clears `resend` and keeps no stale dirtiness.
  - `the system's «غير متاح» has no field` — `criterionView({criterion: 3, applicable: false})` → `{mode: "system_na", note: "غير متاح: أقل من ثلاث مهام"}`.
  - `read only unless can_enter` — `readOnly({can_enter: false})` true, `readOnly({can_enter: true})` false.
- [ ] **Step 2: Run** `node --test src/sections/performance/managerPart.test.js` — Expected: FAIL (module missing).
- [ ] **Step 3: Implement** to these signatures. No React, no `api`.
- [ ] **Step 4: Run** `npm test` — Expected: PASS.

---

### Task 3: Evidence and the quarter's tasks, in words (dashboard, pure)

**Files:**
- Create: `src/sections/performance/evidenceView.js`, `src/sections/performance/evidenceView.test.js`

**Interfaces:**
- Produces:
  - `OUTCOME_LABELS` — `on_time` «في موعدها», `late` «متأخرة», `not_done` «لم تُنجز», `upcoming` «لم يحن موعدها», `cancelled` «ملغاة».
  - `evidenceSummary(criterion) -> string | null` — the one line beside a criterion: 03 «14 من 16 في موعدها» from `figures` (`on_time`, `counted`) plus «، 2 بانتظار المراجعة» when `pending_review`; 04 «مهام أُعيدت: n» (rows); 02/08 «إنذاران» / «إنذار واحد» / «n إنذارات» (rows); null when nothing.
  - `taskLine(row) -> {title, due, outcome, note}` — `due` is `counted_due`, `outcome` from `OUTCOME_LABELS`, `note` «بانتظار المراجعة» when `pending_review`, «أُعيدت n» when `returns > 0`.

- [ ] **Step 1: Write the failing tests:** `evidenceSummary({criterion: 3, figures: {counted: 16, on_time: 14, pending_review: 2}})` → «14 من 16 في موعدها، 2 بانتظار المراجعة»; `({criterion: 4, evidence: [{}, {}]})` → «مهام أُعيدت: 2»; `({criterion: 2, evidence: [{}, {}]})` → «إنذاران», one → «إنذار واحد», three → «3 إنذارات», none → null; `taskLine({title: "أ", counted_due: "2027-02-01", outcome: "late", pending_review: false, returns: 1})` → `{title: "أ", due: "2027-02-01", outcome: "متأخرة", note: "أُعيدت 1"}`.
- [ ] **Step 2: Run** — Expected: FAIL. **Step 3: Implement.** **Step 4: Run** `npm test` — Expected: PASS.

---

### Task 4: «عليّ إدخالها» (dashboard)

**Files:**
- Create: `src/sections/performance/ToEnterList.jsx`
- Modify: `src/data/Routingdata.jsx`, `src/data/Sidemenudata.jsx`

**Interfaces:**
- Consumes: the filters answer (Task 1); part 1's `TaskTable`-style list pattern (`src/sections/tasks/TaskTable.jsx`) or its own `seq`-guarded load.
- Produces: route `performance/to-enter` (no permission: the server lists what the reader has); menu item «عليّ إدخالها» with `requiresAbility: "creates_documents"`; a row opens `performance/entry/:id` with router state `{ passedUp: row.passed_up }`.

- [ ] **Step 1: Implement.** Tabs «مفتوح» / «مرفوع» (`state`); filters cycle and إدارة from `/performance/evaluations/filters?view=to_enter` (default: the cycle in entry, else the newest), search on Enter; 25 a page. A row: name, number, unit, `due_on`, «متأخر» (`late`), «انتقل إليّ» (`passed_up`), «مسودة» (`has_draft`); in «مرفوع», «رفعه …» and the date. Empty: «لا شيء لإدخاله.». For a reader holding `performance.evaluations.score`, a line above the list: «لديك أيضاً جزء الموارد البشرية» linking `performance/hr-entry` (the entry notifications open this page for scorers too).
- [ ] **Step 2: Run** `npm test`, the lint, the build — Expected: PASS.

---

### Task 5: Dated notes (dashboard)

**Files:**
- Create: `src/sections/performance/notePayload.js`, `src/sections/performance/notePayload.test.js`, `src/sections/performance/NoteFormModal.jsx`, `src/sections/performance/NoteList.jsx`, `src/sections/performance/PerformanceNotes.jsx`
- Modify: `src/data/Routingdata.jsx`, `src/data/Sidemenudata.jsx`

**Interfaces:**
- Consumes: `appendFiles`, `fileProblems` (`src/sections/tasks/taskActs.js`); `AssigneePicker` (`src/sections/tasks/AssigneePicker.jsx`, `/tasks/assignable`).
- Produces:
  - `noteProblems({body, noted_on, files}, today) -> {[field]: string}` — empty text «نص الملاحظة مطلوب.», over 2000 «لا يزيد النص على 2000 حرف.», no date «التاريخ مطلوب.», a date after `today` «لا تُكتب ملاحظة بتاريخ لم يأتِ.», files as `fileProblems`.
  - `toNoteForm({employee_id, body, noted_on, files}) -> FormData`.
  - `NoteFormModal` props `{employeeId, onHide, onSaved(note)}`; `NoteList` props `{notes}` — each note: date, author, text (`pre-wrap`), files downloaded from `/performance/notes/{note}/attachments/{id}` by `name`.
  - Route `performance/notes` (no permission); menu «ملاحظات الأداء» with `requiresAbility: "creates_documents"`.

- [ ] **Step 1: Write the failing tests** (`notePayload.test.js`): `a note needs a date and text` — `noteProblems({body: " ", noted_on: "", files: []}, "2027-03-10")` has both; a date `"2027-03-11"` with that today → «لا تُكتب ملاحظة بتاريخ لم يأتِ.»; 2001 characters → the length message; `toNoteForm` appends `employee_id`, `body` trimmed, `noted_on` and `attachments[0]`.
- [ ] **Step 2: Run** — Expected: FAIL. **Step 3: Implement** the helper, then the screen: the person picker; that person's notes (`GET /performance/notes?employee_id=`, newest first, 25 a page; the server's 403 «لا يمكنك الاطلاع على ملاحظات هذا الموظف.» as a `StatePanel`); «ملاحظة جديدة» opening `NoteFormModal`, whose 422s (the quarter rules, «رُفع تقييم هذا الربع…») show in the form.
- [ ] **Step 4: Run** `npm test`, the lint, the build — Expected: PASS.

---

### Task 6: The manager's entry page (dashboard)

**Files:**
- Create: `src/sections/performance/ManagerEntryPage.jsx`, `src/sections/performance/CriterionRow.jsx`, `src/sections/performance/CriterionEvidence.jsx`
- Modify: `src/data/Routingdata.jsx`

**Interfaces:**
- Consumes: Task 2's functions; Task 3's `evidenceSummary`, `taskLine`; Task 5's `NoteFormModal`, `NoteList`; part 1's `leavingLinkHref` (`src/sections/documents/leavingLink.js`).
- Produces: route `performance/entry/:id` (no permission), reading `GET /performance/evaluations/:id/parts/manager`.

- [ ] **Step 1: Implement.**
  - Heading: name, number, unit, quarter, `due_on` with «متأخر» when `late`, «انتقل إليّ» when the router state says `passedUp`.
  - A `CriterionRow` per criterion: code, label, weight (02 «(نصف المعيار)»); `criterionView` decides the field; the proposal and «تأكيد n» while the score differs; `evidenceSummary` with «الأدلة» expanding `CriterionEvidence` (tasks as `taskLine`, warnings, nothing for the rest); score select 1–5 and «غير متاح»; the reason box when `reasonRequired` or already filled (≤ 1000); the criterion's error.
  - Training need (≤ 1000) and the quarter's notes (`NoteList` of `part.notes`) with «+ ملاحظة» (`NoteFormModal` for this employee; the page re-reads after).
  - «حفظ المسودة» (disabled while clean) → `PUT` with `draftBody`, then `afterSave` with `response.data.data`; its toast is the server's message. «غير محفوظ» beside it while `isDirty`.
  - «رفع التقييم» asks «يُرفع تقييم {name}. لا يُعدَّل بعد رفعه.»; `submitPlan` saves first when needed, then `POST …/submit`; on success the page re-reads (read only now). A 422 → `afterSubmitRefused` with its `errors`; when one is «صار المقترح…» the page re-reads the part first and keeps the `resend` and the errors.
  - Leaving with `isDirty`: `beforeunload` and the in-app link guard, asking «لم تُحفظ التعديلات. هل تغادر؟».
  - Read only when `readOnly(part)`: the scores as entered, «رفعه …» and the date when submitted.
  - A 403 or 404 on load is a `StatePanel` with the server's message — except as Task 8 says.
- [ ] **Step 2: Run** `npm test`, the lint, the build — Expected: PASS.

---

### Task 7: «تقييماتي» (dashboard)

**Files:**
- Create: `src/sections/performance/myEvaluations.js`, `src/sections/performance/myEvaluations.test.js`, `src/sections/performance/MyEvaluations.jsx`
- Modify: `src/data/Routingdata.jsx`, `src/data/Sidemenudata.jsx`

**Interfaces:**
- Produces:
  - `myRowView(row) -> {quarter, issued, result, band, outDate, acknowledged, canAcknowledge, canRequest, requestUntil, reviewText}` — `issued: false` gives `result` = `row.message` and nothing else; `reviewText`: `open` «طلب المراجعة قيد النظر», `closed` with `changed` «أُغلق الطلب: تغيّرت النتيجة» or «أُغلق الطلب: لم تتغيّر النتيجة», else null.
  - `reviewProblems(reason) -> string | null` — under 10 «اكتب سبباً من 10 أحرف على الأقل.», over 2000 «لا يزيد السبب على 2000 حرف.».
  - Route `performance/mine` (no permission); menu «تقييماتي» with `requiresEmployee: true`.

- [ ] **Step 1: Write the failing tests:** `a not-issued row says only that` — `myRowView({issued: false, message: "لم يصدر تقييم عن هذا الربع.", result: null, band: null, review: null, …})` has `result` equal to the message, `canAcknowledge` false, `canRequest` false, `reviewText` null; an issued row with `acknowledged_at: null` has `canAcknowledge` true; `review: {can_request: true, until: "2027-05-02", state: null}` gives `canRequest` and `requestUntil`; the two closed texts; `reviewProblems("قصير")` gives the short message.
- [ ] **Step 2: Run** — Expected: FAIL. **Step 3: Implement** the helper and the screen: `GET /me/evaluations`; a row per quarter: the result and `band_label`, or the message; «صدر في …»; «اطّلعت» (`POST …/acknowledge`, asked first: «تسجيل اطلاعك لا يُسقط حقك في طلب المراجعة.») or «اطّلعت في …»; «طلب مراجعة» while `canRequest`, «حتى …», opening a reason box (`POST …/review-request`); `reviewText`. Each act redraws its row from the answer. Nothing else is shown.
- [ ] **Step 4: Run** `npm test`, the lint, the build — Expected: PASS.

---

### Task 8: What entry's notifications open (dashboard)

**Files:**
- Modify: `src/data/notificationDestinations.js`, `src/data/notificationDestinations.test.js`, `src/sections/performance/ManagerEntryPage.jsx`, `src/sections/performance/HrEntryGrid.jsx`

**Interfaces:**
- Produces, in the `byType` table:
  - `performance.entry_started`, `performance.entry_due_soon`, `performance.entry_passed_up` → `performance/to-enter`;
  - `performance.hr_entry_late` → `performance/cycles/{reference.id}` when the reference is a `performance_cycle`, else `performance/cycles`;
  - `performance.returned` → `performance/entry/{reference.id}` (a `performance_evaluation`);
  - `performance.published` → `performance/mine`.
  - `performance.review_decided`, `performance.review_requested`, `performance.awaiting_decision`, `performance.plan_opened` stay unmapped until part 2b (they fall to the full text).
- `ManagerEntryPage`: when `GET …/parts/manager` answers 403, it asks `GET …/parts/hr`; when that answers 200, it navigates to `performance/hr-entry?cycle_id={cycle.id}&search={employee_number}` (replace). `HrEntryGrid` takes `cycle_id` and `search` from the address as its first query.

- [ ] **Step 1: Write the failing tests** (`notificationDestinations.test.js`): each mapping above with its reference; `performance.review_decided` → null; and `a returned HR part goes to HR's grid` as a pure helper `hrGridAddress(part) -> string` in `managerPart.js` — `hrGridAddress({cycle: {id: 2}, employee: {employee_number: "700000004"}})` → `"performance/hr-entry?cycle_id=2&search=700000004"`.
- [ ] **Step 2: Run** — Expected: FAIL. **Step 3: Implement.** **Step 4: Run** `npm test`, the lint, the build — Expected: PASS.

---

### Task 9: Documents, whole checks, a walk, the review (both)

**Files:**
- Modify: `erp-dashboard/docs/MANUAL_DASHBOARD_TEST_SCENARIOS.md` (§18.5 «تقييم الأداء — الإدخال»); the evaluation spec §17 ("Dashboard part 2a, 2026-12-18": the design's calls 1–3, 5, 8 and this plan's rulings); `alraqi-erp-system/docs/START_HERE.md`.

- [ ] **Step 1: Scenarios**, one per screen and per Review Focus line, unexecuted until walked; the route inventory and the totals updated.
- [ ] **Step 2: Backend** `php artisan test` (alone) and `vendor/bin/pint --test` — Expected: exit 0.
- [ ] **Step 3: Dashboard** `npm test`, the lint, the build — Expected: PASS.
- [ ] **Step 4: Walk** on a throwaway database: as a manager, «عليّ إدخالها», open a person, confirm a proposal, give a score needing a reason, leave by the sidebar (asked), save, submit with an error, fix, submit; write a note with a file and download it; as the employee after publication (or with a published row set up on the throwaway database), «تقييماتي»: acknowledge, ask a review. Mark what was walked; name what was not.
- [ ] **Step 5: Final review** of both branches against this plan, the design and the Review Focus, as the execution skill says.
