# Performance evaluation — dashboard, part 2: entry and the route

Date: 2026-12-18. Status: draft for the owner's approval.

Part 1 (setup and HR's entry) is
`docs/superpowers/specs/2026-12-18-performance-dashboard-setup-design.md`, built
on branch `performance-dashboard-setup` (`a01b87f`), with the backend on
`performance-dashboard-api` (`9de618f`). The evaluation's design is
`alraqi-erp-system/docs/superpowers/specs/2026-12-16-performance-evaluation-design.md`
("the evaluation spec"); the contract is `alraqi-erp-system/docs/API_DOCUMENTATION.md`
§23.7–§23.17 ("§n" below means the API doc).

## 1. Intent

The release waits for the evaluation. Part 1 lets HR open a quarter and enter
its share. This part lets everyone else do theirs from the dashboard: managers
enter their part and keep dated notes, reviewers and HR's manager decide,
المدير العام approves by إدارة, managers follow improvement plans, and an
employee reads their own result, acknowledges it and asks for a review.

**Success:** a whole quarter goes from entry to publication, a review request
is asked, decided and confirmed, and a plan gets its tasks — with no step
needing anything outside the dashboard.

## 2. Goals, non-goals, anti-goals

**Goals.** The screens of §5; every notification of §23.10 and §23.17 opening
its page; two small backend additions (§6).

**Non-goals.** Reports and the monthly board (part 3). The employee app
(piece 6). Any change to who may do what: the server decides, as built.

**Anti-goals** (a failure even if it works):
- **A proposal filled in silently** (§23.7): only «تأكيد» turns it into a score.
- **A button the server would refuse**, or a missing one it would allow: the
  evaluation page's buttons come from `can` alone, the entry page's form from
  `can_enter` alone.
- **The employee told more than §23.15 allows**: no score, reason, name, or that
  their evaluation is being worked on again.
- **Typed reasons lost** by leaving the entry page unsaved without being asked.
- A batch approved other than as it was shown (the `stamp`).

## 3. Approaches

**How the manager's entry page saves** — the owner's choice, 2026-12-18.

| | Approach | Trade-off |
|---|---|---|
| A | Save each criterion as it is left, as HR's grid does | Nothing typed is lost; less like the approved sketch |
| **B — chosen** | **A «حفظ المسودة» button**, as in the evaluation spec's §14 sketch | The manager decides when; leaving with unsaved changes asks first |

**How it is built — one sensible way:** the same module, `src/sections/performance/`,
`.jsx` screens over pure `*.js` helpers tested with `node --test`, as part 1 and
the tasks screens. Two alternatives were dropped:

- The manager's entry as a grid like HR's: each person needs their evidence,
  notes, proposals and long reasons; a row cannot hold them.
- Working out buttons in the dashboard from who the user is: it would repeat the
  server's rules and drift from them. `can` and `can_enter` decide.

The work is one design and **two plans**, in this order (the designer's call):
**2a — entry** (§5.1–§5.3, §5.9 for their notifications) and **2b — the route**
(§5.4–§5.9).

## 4. Who sees what in the menu

The «تقييم الأداء» group of part 1 gains:

| Item | Shown to |
|---|---|
| عليّ إدخالها | whoever manages an active unit (`creates_documents` of `/me/documents-abilities`, the tasks screens' rule) |
| ملاحظات الأداء | the same |
| بانتظار قراري | the same |
| تقييمات وحدتي | the same, or `performance.evaluations.view` |
| خطط التحسين | the same, or `performance.evaluations.view` |
| الدفعات | المدير العام only (the new ability, §6) |
| تقييماتي | anyone with an employee record |

Someone who holds a step without managing an active unit (a reviewer by the
chain, HR's manager's stand-in) reaches it from its notification, as in tasks
(G2 of the tasks plan). The server stays the check on every page.

## 5. The screens

### 5.1 «عليّ إدخالها» (`view=to_enter`, §23.8)

Tabs «مفتوح» and «مرفوع»; filters: cycle and إدارة (from the filters answer,
§6), search by name or number; 25 a page. A row: name, number, unit, the
deadline, «متأخر» when `late`, «انتقل إليّ» when `passed_up`, «مسودة» when
`has_draft`; in «مرفوع», who submitted and when (`submitted_by`). A row opens
the entry page.

### 5.2 The manager's entry page (`GET|PUT …/parts/manager`, `…/submit`)

```
 ليلى أحمد · 700000004 · قسم الأداء · الربع الأول 2027      المهلة 2027-04-13
 ─────────────────────────────────────────────────────────────────────────
 03 المهام والإنتاج (30)  مقترح 4 · 14 من 16 في موعدها [الأدلة] [تأكيد 4] [— ▾]
 04 جودة العمل (15)       مهام أُعيدت: 2 [الأدلة]                    [— ▾]
 02 السلوك المهني (نصف)   إنذاران [الأدلة]                          [5 ▾] السبب (مطلوب)…
 05 · 07 · 08 …
 الاحتياج التدريبي: [……………]
 ملاحظات الربع (3) ▸                                      [+ ملاحظة]
 غير محفوظ                              [حفظ المسودة]   [رفع التقييم]
```

- **Each criterion** of `criteria`: code, label, weight; the proposal and the
  counts of its `figures` when there is one, with «تأكيد n» (only that makes it
  a score); a score 1–5 or «غير متاح»; the reason when the server will want it
  (part 1's `reasonRequired`, `hrGrid.js`); its evidence one click away (§23.7:
  02 and 08 warnings, 03 tasks — those awaiting a review first, 04 tasks
  returned). `applicable: false` (03 with fewer than three tasks) shows «غير
  متاح: أقل من ثلاث مهام» and no field. 02 says it is half the criterion.
- **Training need** (≤ 1000) and **the quarter's notes** (`notes`), with
  «+ ملاحظة» opening §5.3's form for this person.
- **«حفظ المسودة»** sends what changed since the last save (criteria and
  training need), and redraws from the answer. «غير محفوظ» shows while anything
  differs. Leaving the page with changes asks first (in-app links and the
  browser's close, as part 1).
- **«رفع التقييم»** saves first when anything is unsaved, then submits; it asks
  to confirm, since a submitted part is no longer edited. Its refusals show
  under each criterion (`errors["scores.N"]`). «صار المقترح (n)…» re-reads the
  page, so the new proposal shows, and marks that criterion to be saved again
  even unchanged (part 1's lesson, review finding I1).
- **Read only** when `can_enter` is false: the scores as submitted, «رفعه …»
  and the date, or the server's reason for refusing it.
- **The late deadline** reads «متأخر» beside the date when `late`. *(Designer's
  call)* «انتقل إليّ» shows when the page was opened from the list, which
  carries `passed_up`; the part itself does not say who its evaluator is, and a
  page opened from a notification goes without the mark rather than adding a
  backend field for it.

### 5.3 «ملاحظات الأداء» (`/performance/notes`, §23.9)

The manager picks someone from their people (the tasks screens' assignee
search, `/tasks/assignable`), then sees that person's notes newest first, by
quarter, with their files, and writes one: date (not after today; this quarter
or the one before), text ≤ 2000, files as a task's comment (10, 20 MB each).
The server's refusals («رُفع تقييم هذا الربع…», the date ones) show in the
form. The same form opens from the entry page, with the person fixed.

### 5.4 «تقييماتي» (`/api/me/evaluations`, §23.15)

A row per quarter, newest first: the result and its band, or «لم يصدر تقييم عن
هذا الربع.»; the date it came out; «اطّلعت» while `acknowledged_at` is empty
(«اطّلعت في …» after); «طلب مراجعة» while `review.can_request`, until
`review.until`, with a reason (10–2000); then the request's state, and once
closed whether the result changed. **Nothing else** — no criterion, score,
reason or name.

### 5.5 «بانتظار قراري» (`view=awaiting_me`, §23.11)

A row: name, unit, quarter, the step in words (`review` «مراجعة»,
`verification` «تحقق», `late_review` «مراجعة متأخرة»,
`review_request` «طلب مراجعة», `review_confirm` «تأكيد قرار المراجعة»), waiting
since, result and band. Oldest first, as the server sends. Filters: cycle,
إدارة, search. A row opens the evaluation page.

### 5.6 The evaluation page (`GET /performance/evaluations/{id}`, §23.12)

```
 ليلى أحمد · الربع الأول 2027 · تحقق الموارد البشرية          82.5 · جيد جداً
 المعيار               الوزن   المدير   الموارد البشرية   السبب            أدخله
 02 السلوك المهني       10      4          5              …               …
 …
 الاحتياج التدريبي · ملاحظات الربع · الأدلة · تغيّر المقترح منذ الإدخال (moved)
 السجل: أُعيد في 2027-04-15 — راجع درجة الجودة …
 [اعتماد الخطوة]  [إعادة…]  [إعادة فتح…]  [قرار طلب المراجعة…]
```

- **What shows** is what the server sent: `work` (on the route), `published`
  (the version that stands; both while reopened), «لم يصدر تقييم» with its
  reason, or `withheld` («يُدخَل الآن: …» which parts are in, nothing else). The
  criteria table shows each part's score, «غير متاح», reason and who entered it.
  `moved` lists the proposals of 01 and 03 that differ today (HR's manager).
- **Buttons, from `can` only:**
  - «اعتماد الخطوة» (`pass`); when `pass_needs_reason`, a reason (5–1000) is asked
    and sent, otherwise none is sent (§23.11).
  - «إعادة…» (`return`): which parts (المدير، الموارد البشرية، or both) and a
    reason (5–1000).
  - «إعادة فتح…» (`reopen`): a reason (5–1000).
  - «قرار طلب المراجعة…» (`decide_review`): change or not, a reason (5–2000), and
    when changing, new scores by part and criterion with a reason each, 1–5 on
    every criterion, «غير متاح» ones included (one may get a score, never the
    reverse). **What may not fall is the result, not each score** (evaluation
    spec §11.3; `ReviewRequests::decided`): one criterion may go down while
    another goes up. The form offers 1–5 and shows the server's refusal
    («طلب المراجعة لا يخفض النتيجة.», «لم تتغيّر أي درجة.») where it belongs. The request (`review_request`) shows above it: the employee's
    reason, when, and any note sent back.
  - «تأكيد القرار» and «إعادة الطلب…» (`confirm_review`): the decision shown,
    then confirm, or send back with a note (5–1000).
- **Every act** redraws from a fresh read: the acts answer with the status only
  (§23.11), so the page re-reads after each. A refusal shows the server's
  message; one that means the evaluation moved on («تغيّرت حالة هذا التقييم…»,
  403 «هذا التقييم لا ينتظر قرارك.») re-reads, as the tasks page does.
- **History** lists what happened, who and why; never a score.

### 5.7 «الدفعات» (المدير العام, §23.13)

- **List** (`GET /performance/batches`, `cycle_id` optional): a row per إدارة
  and cycle, the ready first: waiting, pending, supplementary, «جاهزة» or «بقي
  N».
- **A batch** (`GET /performance/cycles/{c}/batches/{d}`): its bands now beside
  the previous quarter's, as counts; a table of its evaluations: name, unit,
  result, band, previous result, «لن يصدر» for `will_be_issued: false`,
  «تكميلية» for `supplementary`. A row opens the evaluation page, where it can be
  returned to take it out.
- **«اعتماد الدفعة»** asks, naming how many will be published and how many
  closed as not issued, then sends the batch's `stamp`. «تغيّرت الدفعة منذ
  فتحتها…» re-reads the batch and asks again on the next press. The answer
  says how many were approved.

### 5.8 «خطط التحسين» (§23.14) and «تقييمات وحدتي» (`view=unit`)

- **Plans:** tabs «مفتوحة», «بلا مهام», «منتهية»; search. A plan: the person, the
  quarter it came from, its dates, status, its tasks (title, due date, status,
  each opening the task), and «إضافة مهمة» while `can_add_task`: the tasks
  screens' form without the assignee, its due date within the plan
  («الموعد يجب أن يكون ضمن مدة الخطة…» from the server otherwise).
- **تقييمات وحدتي:** filters cycle, إدارة, status (§23 enums), search; a row:
  name, unit, quarter, status, result and band as sent (the version that stands
  to whoever sees only that). A row opens the evaluation page.

### 5.9 Notifications

`src/data/notificationDestinations.js` (tasks' table) gains the ten types:

| Type | Opens |
|---|---|
| `performance.entry_started`, `performance.entry_due_soon` | «عليّ إدخالها», or HR's grid for a scorer (no `creates_documents`, holds `performance.evaluations.score`) |
| `performance.entry_passed_up` | «عليّ إدخالها» |
| `performance.hr_entry_late` | the cycle's page (`performance_cycle` reference) |
| `performance.returned` | the entry page of the part returned — the manager's, or HR's grid filtered to that person |
| `performance.awaiting_decision` | «بانتظار قراري»; المدير العام's «الدفعات» |
| `performance.published`, `performance.review_decided` (to the employee) | «تقييماتي» |
| `performance.review_requested`, `performance.review_decided` (to the manager) | the evaluation page |
| `performance.plan_opened` | the plan |

## 6. Backend additions (in `alraqi-erp-system`, additive)

- **Who is المدير العام:** `/me/documents-abilities` gains
  `is_general_manager` (the manager of the root, as `EvaluationSteps::generalManagerId`),
  so the menu can show «الدفعات». The designer's call: one more key on the
  answer the menu already reads, rather than a new endpoint.
- **The filters answer** of part 1 (`/performance/evaluations/filters`) takes
  `view=to_enter`, `awaiting_me` and `unit`, each listing the cycles and إدارات
  of that list's own reach, as `hr_entry` does.

API doc §20.18 (or wherever the abilities are documented) and §23.8 are
updated; Postman gains the views.

## 7. Constraints

- **Branches**, cut only on the owner's yes: dashboard from
  `performance-dashboard-setup` (`a01b87f`); backend from
  `performance-dashboard-api` (`9de618f`).
- **Git:** nothing staged, committed or pushed without the owner's ask. The PDF
  in the backend's `docs` never goes into git. Re-check `git status` before
  editing: another agent may edit these trees.
- **Copy:** Arabic; labels from the server; refusals as the server words them.
- **Requests** through `api` with `parseApiError`; lists keep only the latest
  answer; text people typed is drawn as text (`pre-wrap`), never as HTML.
- **Files** through `downloadFile` with `download_url` minus `/api`; uploads as
  multipart with the tasks screens' limits.
- **Pure helpers** import nothing that touches `import.meta`, with `.js` imports.
  Helper file names must not differ from a screen's only by case (the repo's
  test; part 1's lesson).
- **Lint:** the house never declares PropTypes; files this part writes lint
  clean with `react/prop-types` off.
- **Verification:** `npm test`, the lint above, `npm run build` (with a
  placeholder `VITE_API_URL`); backend `php artisan test` alone, Pint. A walk on
  a throwaway database, never the owner's, moving inside the app.

## 8. Calls the designer made (for the owner to check)

1. Two plans, entry first, then the route (§3).
2. «رفع التقييم» saves unsaved changes first and asks to confirm (§5.2).
3. A criterion refused because its proposal moved is saved again even
   unchanged (§5.2).
4. «الدفعات» shows by a new `is_general_manager` on the abilities the menu
   already reads (§6).
5. Notes pick their person from the tasks screens' assignee search (§5.3): the
   people under the manager today. A note about someone they managed earlier in
   the quarter is written from that person's entry page, where it is reached.
6. Every act on the evaluation page re-reads the page, since acts answer with
   the status only (§5.6).
7. A returned HR part opens HR's grid filtered to that person (§5.9).
8. «انتقل إليّ» on the entry page only when it was opened from the list (§5.2).

Answered from the evaluation spec after the builder check: a review decision may
lower one criterion while raising another; only the result may not fall (§5.6).

## 9. Left to the builder

Component and file names; modals or panels for the acts and evidence; the
order of tasks within each plan; exact wording of labels not fixed above.
