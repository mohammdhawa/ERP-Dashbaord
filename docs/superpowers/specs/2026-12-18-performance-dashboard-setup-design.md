# Performance evaluation — dashboard, part 1: setup and HR's entry

Date: 2026-12-18. Status: draft for the owner's approval.

The evaluation's design is `alraqi-erp-system/docs/superpowers/specs/2026-12-16-performance-evaluation-design.md`
("the evaluation spec"); its piece 5 is the dashboard. The contract is
`alraqi-erp-system/docs/API_DOCUMENTATION.md` §23 and §8.4 ("§n" below means the
API doc). Backend pieces 1–4 are built and committed (branch `performance-reports`,
`0da18db`).

## 1. Intent

The release waits for the evaluation (owner ruling 2026-11-21). Before a pilot,
HR must be able to run a real quarter from the dashboard. Piece 5 is split in
three, agreed with the owner 2026-12-18, each with its own design and plan, in
the order the work depends on:

1. **Setup and HR's entry** — this document.
2. Entry and the route: the manager's entry and notes, «بانتظار قراري», an
   evaluation's page with its steps, المدير العام's batches, review requests,
   improvement plans, «تقييماتي».
3. Reports and the monthly board.

This part is what HR needs to open a quarter and enter its own share: warning
types and a warning form that takes one, weights and rules by quarter, cycles
(what to settle first, starting entry, extending it, progress by إدارة), and
HR's entry grid.

**Success:** HR, with only the dashboard, sets the weights and rules, opens the
quarter, settles what readiness lists, starts entry, follows the إدارات'
progress, extends a deadline, and enters and submits HR's part for everyone,
without losing what they typed.

## 2. Goals, non-goals, anti-goals

**Goals.** The screens below, gated by the permissions the server already
checks; the permissions grantable from the roles screen; the warning type made
compulsory (spec §17 F1).

**Non-goals.** Everything of parts 2 and 3. The employee app (piece 6). Any
change to how the server scores, routes or reports.

**Anti-goals** (a failure even if it works):
- **Typed scores lost** — a closed tab, a page change, a filter change or a
  failed save that is not shown.
- **A proposal filled in silently.** The system's score for 01 is shown and
  confirmed by a click; it is never sent as a score nobody chose (§23.7).
- **Names in progress.** A cycle's progress is counts only (§23.1).
- Readiness presented as a gate. It is a warning; starting ignores it (§23.2).

## 3. Approaches

**How the grid saves** — the owner's choice, 2026-12-18.

| | Approach | Trade-off |
|---|---|---|
| **A — chosen** | **Each row saves itself** when it is left, with its state beside it | Nothing typed is lost if the page closes; one request per changed row |
| B | One «حفظ المسودة» button for the page | The scorer decides when; forgetting it before closing loses up to 50 rows |

**The rest is the house style, one sensible way:** a new module
`src/sections/performance/`, following `src/sections/tasks/` and
`src/sections/documents/`: `.jsx` screens over pure `*.js` helpers tested with
`node --test`; requests through `api` with `parseApiError`; no new dependency.
A second option (one generic CRUD screen driven by config for types, templates
and rules) was dropped: the three differ in exactly the parts that matter
(versions by quarter, locked versions, weights summing to 100).

## 4. Who sees what

All of this part is behind permissions; nothing goes by position, so no new
abilities endpoint is needed. The server stays the check. HR's scorers are meant
to be other people than those who manage cycles (readiness advises two holders
of `performance.evaluations.score` who manage nobody), and their grant may cover
some units only: the grid must not need `performance.cycles.manage` (§5.5).

| Menu | Item | Permission |
|---|---|---|
| الموارد البشرية | أنواع الإنذارات | `hr.warning_types.manage` |
| تقييم الأداء (new group) | الدورات | `performance.cycles.manage` |
| | إدخال الموارد البشرية | `performance.evaluations.score` |
| | الأوزان | `performance.templates.manage` |
| | القواعد | `performance.templates.manage` |

**The roles screen** gets the six permissions in `src/data/permissionsCatalog.js`
with the seeder's labels: `hr.warning_types.manage` «إدارة أنواع الإنذارات»;
`performance.cycles.manage` «إدارة دورات التقييم»; `performance.templates.manage`
«إدارة قوالب التقييم وقواعده»; `performance.evaluations.score` «إدخال تقييم
الموارد البشرية»; `performance.evaluations.view` «الاطلاع على تقييمات الأداء»;
`performance.reports.view` «الاطلاع على تقارير الأداء». The last three join
`HONOURED_FROM_SCOPED_GRANT` (the server's `PermissionReach`); the first three are
company-only. All six, though parts 2 and 3 use the last two, so that HR can grant
them once.

## 5. The screens

### 5.1 Warning types and the warning form (§8.4)

**Warning types.** A table: name, the criterion it counts toward
(`criterion_label`), active or retired. Add and edit in a modal: name (≤ 100),
criterion: `1` الدوام · `2` السلوك · `3` السلامة (the warning type's own codes,
not the evaluation's criterion numbers). Retire and re-activate by `is_active`.
Delete asks first; the server may answer that it retired the type instead, and
that message is shown as it is.

**The warning form** (`src/sections/hr/WarningFormModal.jsx`). The free-text
«نوع الإنذار» becomes a select of `GET /hr/warning-types?active=1`, compulsory.
- On edit, a warning with a retired type shows that type as chosen, marked
  «(موقوف)», and may be saved unchanged.
- On edit, an **unclassified** warning (`warning_type` null) shows its old text
  under the select, «النوع المكتوب سابقاً: …», and the select is empty with
  «اختر نوعاً لتصنيفه»: HR picks a type to classify it (the server keeps the
  text). Classifying is how readiness's `unclassified_warnings` are cleared.
  *(Designer's call)* Picking one is **not** forced on edit: fixing a typo in an
  old warning's notes should not wait on classifying it, and the server allows it.
  The select is compulsory on create only.
- The employee's warnings list shows the type's name, and «غير مصنّف» for an
  unclassified one.

**Backend, additive, in `alraqi-erp-system`:** on create, `warning_type_id` is
required and `type` is no longer accepted alone (`EmployeeWarningRequest`): the
type's name fills `type`, as today. Update is unchanged: an old warning may be
edited without a type, and gains one when HR picks it. The employee app issues
no warnings. API doc §8.4 and the spec's F1 are updated to "compulsory since
piece 5".

### 5.2 Weights — templates (§23.4)

A list of templates, «القالب العام» first, each showing its job titles and its
versions newest first, the one in force marked «سارية الآن».
- **Template:** add (name, job titles, the first version's weights), rename,
  change its job titles, delete. «القالب العام» takes no job titles: its field
  says it is for every title without a template.
- **Version:** add one from a quarter (year, quarter, weights); edit its weights
  while `editable`; delete while `editable` and not the first. A locked version
  is read-only with the server's reason in words: «بدأ إدخال دورة تعتمد هذه
  القيم» and a button «نسخة من ربع لاحق».
- **Weights:** eight whole-number inputs by criterion, labelled with the
  criterion's name, and a live total that must read 100 before saving; 0 means
  left out, said under the inputs.

### 5.3 Rules (§23.5)

The versions newest first, the one in force marked, with the same locked,
add-from-a-quarter and delete behaviour as weights. The form, always sent whole:

```
                        درجة 5   درجة 4   درجة 3   درجة 2    (ما بعدها = 1)
 أيام الغياب (أكثر حد)    [0]      [1]      [2]      [4]
 أيام التأخر (أكثر حد)    [2]      [5]      [9]      [15]
 المهام في موعدها % (أقل حد) [95]  [85]     [70]     [50]

 أقل نسبة من أيام العمل لإصدار التقييم %  [60]
 أقل نسبة من الأوزان يجب تقييمها %        [60]
 مهلة الإدخال [10] يوماً · مهلة المراجعة [5] · مهلة طلب المراجعة [7]
```

The server's ordering rules («كل درجة أدنى تحتاج…») show under their row.

### 5.4 Cycles (§23.1–§23.3)

**List:** quarter, units («الشركة كلها» or the names), status, entry deadline.
«فتح دورة»: year, quarter, and units (none = the whole company; a chosen unit
brings those under it, said beside the picker). Before entry has started a
cycle's units can be changed and the cycle deleted (asked first).

**A cycle's page:**

```
 الربع الأول 2027 · الشركة كلها · مفتوحة                         [تعديل الوحدات] [حذف]
 ─────────────────────────────────────────────────────────────────────────────
 ما يجب تسويته قبل البدء (تنبيه، لا يمنع البدء) · يشمل 214 موظفاً
   خروج غير مسجّل (3) ▸   إنذارات غير مصنّفة (5) ▸   بلا مدير (0)   …
   منصب المدير العام شاغر ✕
 [بدء الإدخال]  ← معطّل حتى ينتهي الربع: «لا يبدأ التقييم قبل انتهاء الربع.»
```

- **Readiness** shows while the cycle is open. Each list has its count and opens
  to its people (name, number); each person links to where it is fixed:
  missing check-outs → the attendance records filtered to them; unclassified
  warnings → their profile's warnings; without manager, under the board,
  undated departures, departed but active → their profile; without scorer →
  the roles screen, with the server's advice (two holders who manage nobody).
  Vacant posts → the units screen. Empty lists collapse to «لا شيء».
- **Start** is enabled only when `over`. It asks first, naming the count and
  that it cannot be undone, then waits (several seconds) with the button
  disabled. Its answer replaces the page, including «لا أحد يُقيَّم في هذه الدورة،
  فاكتملت.».
- **After start:** the deadline, then progress — totals by status (labels from
  §23 enums), each part's «رُفع X من Y», and a table by إدارة: its deadline,
  count, by status, parts. Counts only. «تمديد المهلة»: one إدارة or all, the
  new date, a reason (≤ 500); the extensions listed under it.

### 5.5 HR's entry grid (§23.7, §23.8)

`view=hr_entry`. Filters: the cycle (default: the one in entry, else the
newest), إدارة, search by name or number. Tabs «مفتوح» and «مرفوع». 25 a page.

*(Designer's call)* The cycle and إدارة filters cannot come from
`GET /performance/cycles`, which needs `performance.cycles.manage`. **Backend,
additive:** a filter-options answer for the lists, readable by anyone, holding
only what the caller has in that view: for `hr_entry`, the cycles with an HR part
they may enter or have submitted (`{id, label, status}`) and those cycles'
إدارات (`{id, name}`), within their grant's scope. The exact path is the
builder's; it follows `EvaluationLists`' own reach so it never names a cycle or
unit the caller has nothing in. Parts 2 and 3 reuse it for `to_enter`,
`awaiting_me` and `unit`.

```
 ☐ الموظف            01 الدوام                          02 السلوك        06 تقييم م.ب       الحالة
 ☐ ليلى أحمد 7004    مقترح 4 · غياب 1 تأخر 3 [الأرقام]    [5 ▾]            [4 ▾]              محفوظ ✓
   قسم الأداء        [تأكيد 4] أو [— ▾]                  إنذاران [عرض]     3 مستندات [عرض]
                    سبب: [مطلوب: تخالف المقترح…]
 ☐ …
 [رفع المحدد (3)]  [رفع الصفحة]
```

- **A row per person.** For each of HR's criteria (`scores`: 01, the HR half of
  02, 06; fewer when a weight is 0):
  - **01** shows the proposal and the figures' counts. «تأكيد» sends the
    proposal as the score; a different score opens the reason, required
    («الدرجة تخالف المقترح…»). No proposal: a plain score. «الأرقام» opens
    the days (`figures.days`, read from the part, §23.7).
  - **02, 06**: a score 1–5 or «غير متاح». The reason opens when the server will
    want it: «غير متاح», or 1, 2 or 5. Evidence one click away: 02's warnings,
    06's documents. *(Designer's call)* The row carries no counts: the list
    rows have no evidence, and reading 25 parts per page is not worth it. A
    plain «الأدلة» opens the part (`GET …/parts/hr`) with the figures' days, 02's
    warnings and 06's documents, read on that click.
- **Saving (approach A).** A row saves when focus leaves it, and before a
  submit, a page change, a filter or tab change. It sends **only the criteria
  changed** in that row (a draft is shared by whoever may enter it, and the last
  save stands per criterion). Its state shows beside it: «غير محفوظ» · «يُحفظ…» ·
  «محفوظ» · «تعذّر الحفظ — إعادة» with the server's message. Leaving the screen
  with a row unsaved or failed asks first. A row being saved is not saved twice
  at once; a change during a save saves again after it.
- **Submit** the ticked rows or the whole page (`submit-hr`, ≤ 50): rows are
  saved first. «رُفع X من Y.»; submitted rows leave «مفتوح»; refused rows stay
  ticked with each error under its criterion, and `errors.evaluation` under the
  row. «صار المقترح (n)…» re-reads that row, so the new proposal shows.
- **«مرفوع»** is read-only: what was submitted, by whom, when. **Backend,
  additive:** the `hr_entry` rows gain `submitted_by` (`{id, full_name,
  employee_number}`), as the part already has it; there may be two scorers.
- **HR's manager's own evaluation** has no HR part and never appears here.

## 6. Constraints

- **Branches**, cut only when the owner says so: dashboard from `tasks-dashboard`
  (`8dc4b02`, which has the tasks screens and the permission catalog changes,
  not yet on `main`); backend from `performance-reports` (`0da18db`).
- **Git:** nothing staged, committed or pushed without the owner's ask.
  `docs/دراسة أتمتة الإدارة الهندسية.pdf` never goes into git. Another agent may
  edit these trees: re-check `git status` and re-read before editing.
- **Copy:** Arabic. State from the server's labels; refusals show the server's
  `message` as it is; a 422 shows `errors[field][0]` under its field.
- **Requests** through `api` with `parseApiError`; lists guard against an
  out-of-order answer (the `seq` guard of `DocumentBoxes.jsx`).
- **Pure helpers** import nothing that touches `import.meta`, and use `.js`
  extensions, so `node --test` loads them. The grid's row state (dirty, what to
  send, which reason is required, what a submit answer does to each row) lives
  in such helpers, tested.
- **Verification:** dashboard `npm test`, `npm run lint`, `npm run build`;
  backend `php artisan test` (alone) and `vendor/bin/pint --test`. In the browser,
  move inside the app: a reload signs the owner out. No destructive database
  command; the owner's database is not touched.

## 7. Calls the designer made (for the owner to check)

1. An unclassified warning may be edited without classifying it; the type is
   compulsory on create (§5.1).
2. A small backend answer gives the grid its cycle and إدارة filters, so a scorer
   needs no cycle permission (§5.5).
3. The grid's rows carry no evidence counts; «الأدلة» loads them on a click
   (§5.5).
4. «مرفوع» says who submitted, from a field added to the list rows (§5.5).
5. Readiness shows only while the cycle is open (§5.4).
6. All six permissions go into the roles screen now, the two of parts 2–3
   included (§4).

## 8. Left to the builder

Component and file names; how the figures and evidence open (modal or drawer);
the job-title picker's source (the existing job titles endpoint); the units
picker (the existing departments options); exact copy of labels not fixed
above; the order of tasks in the plan.
