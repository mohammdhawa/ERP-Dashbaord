# Performance evaluation — dashboard, part 3: the reports and the monthly board

Date: 2026-12-28. Status: approved by the owner, 2026-12-28.

Part 2 (entry and the route) is
`docs/superpowers/specs/2026-12-18-performance-dashboard-route-design.md`, built
on `performance-dashboard-route` (`61f3e6c`), with the backend on
`performance-dashboard-route-api` (`58be9ea`). The evaluation's design is
`alraqi-erp-system/docs/superpowers/specs/2026-12-16-performance-evaluation-design.md`
("the evaluation spec", §13); the contract is
`alraqi-erp-system/docs/API_DOCUMENTATION.md` §23.18–§23.19 ("§n" below means the
API doc).

## 1. Intent

The first two parts take a quarter from its opening to its published results.
This part lets people read what those results add up to: المدير العام and HR
judge a finished quarter, and managers see during the quarter what needs
attention before the next evaluation.

That reading of the purpose is the designer's; the owner was invited to correct
it on 2026-12-28 and has not.

**Success:** after a quarter closes, a reader opens one page, sees the total and
the units, and reaches any unit or person they may read in one or two clicks,
with that unit's or person's earlier quarters beside it. During a quarter, a
manager sees each person's absences, lateness and tasks for the month.

## 2. Goals, non-goals, anti-goals

**Goals.** The four screens of §5, covering all eight reports of §23.18 and the
board of §23.19; two small backend additions (§6).

**Non-goals.**
- Printing or exporting (evaluation spec §13 and R12).
- Any change to who reads whom, or to how a figure is worked out.
- A list of everyone's results in a unit: «تقييمات وحدتي» already is one.
- The employee app (piece 6): reports are the dashboard's only.

**Anti-goals** (a failure even if it works):
- **Numbers of one period or unit standing under another's filters**, even for
  the moment while the new ones load.
- **A choice the server would refuse or answer with nothing**: pickers offer only
  what the reader reaches.
- **An average or band worked out in the dashboard.** What the server does not
  send is not shown.
- **A board that reads like an evaluation**: no score, no band, no colour that
  judges a person.
- A reader surprised that a unit's average differs from a colleague's: the page
  says why (§5.1).

## 3. Approaches

**How the reports are arranged** — the owner's choice, 2026-12-28.

| | Approach | Trade-off |
|---|---|---|
| **1 — chosen** | **One «تقارير الأداء» page with tabs**, sharing the period and the unit; a unit or a person opens a page of its own | The period is chosen once; two reports sit one click deeper |
| 2 | A menu item for each report | Easy to find, but the period is chosen again each time, and «تقييم الأداء» already has 11 items |
| 3 | One long page with everything | A glance shows all, but it opens slowly, and names and training needs bury the averages |

In all three «لوحة الشهر» is its own menu item: it covers a month, not a quarter,
and shows no scores.

**How it is built — one sensible way:** the same module,
`src/sections/performance/`, `.jsx` screens over pure `*.js` helpers tested with
`node --test`. No chart library is added: the one picture (the spread of bands)
is a bar of proportional segments, always beside its numbers.

## 4. Who sees what in the menu

The «تقييم الأداء» group gains, after «خطط التحسين»:

| Item | Shown to |
|---|---|
| تقارير الأداء | whoever manages an active unit (`creates_documents`), or `performance.reports.view` |
| لوحة الشهر | the same |

`Menuloop.jsx` adds `views_reports` from that permission, as it adds
`views_evaluations`. The routes ask for no permission: the server decides, and
its 403 «لا يمكنك الاطلاع على تقارير الأداء.» is shown with no retry button.

## 5. Screens

### 5.1 «تقارير الأداء»

```
 تقارير الأداء                                  [ابحث عن موظف لفتح تقريره ▾]
 السنة [2027 ▾]  الفترة [الربع الأول ▾]  الوحدة وما تحتها [كل الوحدات ▾]
 الإجمالي | الوحدات | المتميزون | الحضور | المهام | الاحتياجات التدريبية
 ───────────────────────────────────────────────────────────────────────
 لا يدخل تقييمك في هذه الأرقام، فقد تختلف عمّا يراه غيرك.
```

- **Period.** Years and quarters that have evaluations this reader reaches, from
  the server (§6), and «السنة كاملة». It opens on the newest quarter with
  something closed; with none closed, on the newest.
- **Unit.** The reader's units as an indented tree, a dissolved one marked
  «ملغاة». Choosing one takes everything under it.
- **Tabs.** Each asks for its own report when opened, and again when a filter
  changes. Only the latest answer is drawn; while it is on its way the old
  numbers are gone.
- **The address** holds the tab, period and unit, so Back from a unit or person
  returns to the same view. A value in it that makes no sense is dropped. A valid
  period or unit that is not among the choices is still asked for, and shown in
  its picker by the name the answer gives or, failing that, its number.
- **The person search** lists those the reader reaches, by name and number, and
  opens the person's page. It is not a filter. Without it, someone with no issued
  result could not be reached, since no tab lists them.
- **The line about the reader's own evaluation** shows to every reader whose
  account is linked to an employee.
- **Nothing to read:** with no evaluations reached at all, the page says «لا
  تقييمات في نطاقك بعد.» in place of the filters and tabs.

**The tabs:**

| Tab | Report | Shows |
|---|---|---|
| الإجمالي | `company` | the average; how many are covered, issued, not issued and still on the way; the spread of bands; each criterion's average; why nothing was issued, with counts; a row for each إدارة |
| الوحدات | `units` | the table below |
| المتميزون | `top` | band ممتاز, best first: person, unit, result; for a year, also how many quarters it is of |
| الحضور | `attendance` | totals, then units, then people: working days, leave days, absences, late, early, missing check-outs |
| المهام | `tasks` | the same shape: counted, on time, late, not done, and the rate |
| الاحتياجات التدريبية | `training` | the needs as written, grouped by unit: person, quarter, text |

**«الوحدات»**

```
 [مع ما تحتها] [الوحدة وحدها]
 الوحدة            المشمولون  صدر  لم يصدر  قيد الإجراء  المتوسط  ممتاز  جيد جداً  جيد  مقبول  خطة تحسين
 إدارة A                  19   17       1            1     76.2      2        7    5      2           1
   قسم B                   8    8       0            0     79.0      2        3    2      1           0
```

- «مع ما تحتها» is the server's `subtree`, «الوحدة وحدها» its `own`. It opens on
  the first.
- Rows are in tree order, each under its parent. A second table under it, with
  the same rows, holds the average of each criterion.

**What the words must say**
- «لم يصدر» is `evaluated − issued − pending`; the reasons are the server's own.
- For a whole year, a line says the counts are of evaluations, a person counting
  once a quarter, while the average and the bands are of each person's annual
  result.
- «الحضور» and «المهام» say the figures are those kept with the approved result,
  of issued results scored on that criterion only, so they may differ from
  attendance and tasks today.
- A missing average or rate is «—», never 0.

**Clicks.** A unit's name opens §5.2 and a person's §5.3, carrying the period.
«بلا وحدة» is not a link.

**In the tables of people** (الحضور, المهام, and the board) a box narrows by name
or number and a heading sorts, both in the browser: the server sends these lists
whole. Totals stay those of the whole list, and say so when the box narrows it.

### 5.2 A unit's page

Its name and the period, with the same two period choices, then:

- the period's figures for the unit and what is under it, as in «الإجمالي» (from
  `company` with this `department_id`; not from `units`, whose tree may start
  below it);
- «عبر الفترات» (`periods`): each quarter with its issued, not issued and average;
  each year with its people and average of annual results;
- a link to «الوحدات» narrowed to this unit.

### 5.3 A person's page

```
 ليلى أحمد · 700000004                                     السنة [2027 ▾]
 النتيجة السنوية 82.5 · جيد جداً (من ربعين)

                         الربع الأول 2027    الربع الثاني 2027    الربع الثالث 2027
 النتيجة                 80.0 · جيد جداً     85.0 · جيد جداً      لم يصدر: أيام العمل أقل…
 الوحدة                  قسم B              قسم B                قسم B
 01 الالتزام بالدوام      4                  5                    —
 02 السلوك المهني        3.5                4                    —
 …
 الغياب / التأخر / …      2 / 0              0 / 1                —
 المهام في موعدها         4 من 4             9 من 10              —
 الاحتياج التدريبي        —                  دورة في الحصر        —
```

- The year's quarters stand side by side (`individual` for the whole year).
  A quarter still on its way is not in the answer; nothing hints at one. With no
  quarter to show: «لا نتائج في هذه السنة.»
- «النتيجة السنوية» always says how many quarters it is of.
- «عبر الفترات» under it, as on the unit's page.
- Reasons for scores are not here (R6).
- A person the reader does not reach: the server's refusal, with no retry.

**The years in «عبر الفترات»**, on both pages: up to five ending at the year
chosen (the server's most), and never before 2026. A later year in the picker
moves the window.

### 5.4 «لوحة الشهر»

```
 الشهر [مارس ▾] [2027]   الوحدة وما تحتها [كل الوحدات ▾]   [بحث بالاسم أو الرقم]
 الحضور حتى 2027-03-14، والمهام للشهر كله. أرقام فقط، وليست تقييماً.

                             الحضور                                   المهام
 الموظف      الوحدة   أيام العمل  إجازات  غياب  تأخر  خروج مبكر  بلا خروج  المحسوبة  في موعدها  متأخرة  غير منجزة  لم يحن موعدها
```

- It opens on the current month in the company's time. A month to come is not
  asked for; the page says «لا تُعرض لوحة شهر لم يبدأ.», as the server does. Years
  start at 2026, the server's first.
- Someone hired or gone during the month shows the days the row covers.
- A line explains that one missed guard duty counts as three absences.
- Totals stand in a last row. The month and the unit are kept in the address.
- Names are not links: someone on the board may have no evaluation to open.
- It reads attendance live for everyone reached, so it may take some seconds:
  the filters stay usable meanwhile and only the latest answer is drawn.

## 6. Backend additions (in `alraqi-erp-system`, additive)

A unit picker needs `departments.view` today, which most managers lack, and it
would offer units they reach nobody in. So each page gets its choices from the
reader's own reach (`ReportReach`), refused exactly as its report is.

| Path | Answers |
|---|---|
| `GET /api/performance/reports/filters` | `quarters: [{year, quarter, label, closed}]`, newest first, `closed` when at least one evaluation there is issued or not issued (as `ResultRows` reads it); `units: [{id, name, parent_id, dissolved}]`; `people: [{id, full_name, employee_number}]`, by name |
| `GET /api/performance/monthly/filters` | `units`, the same shape, by where each person is placed today |

- `units` are those with someone reached in them and those above, up to where they
  meet or the reader's own unit if that is above: the rule «الوحدات» already
  follows (R9), taken out so the three share it.
- The reader is never among `people`, and a unit holding only them is not there.
- Whoever may open the page but reaches nobody yet (a manager before the first
  cycle, say) gets empty lists, not a 403.
- No report's or the board's answer changes.

§23.18, §23.19 and Postman are updated.

## 7. Constraints

- **Branches**, cut only on the owner's yes: dashboard
  `performance-dashboard-reports` from `61f3e6c`; backend
  `performance-dashboard-reports-api` from `58be9ea`.
- **Git:** nothing staged, committed or pushed without the owner's ask. The PDF
  in the backend's `docs` never goes into git. Re-check `git status` before
  editing: another agent may edit these trees.
- **Copy:** Arabic, right to left; labels from the server where it sends them;
  refusals as the server words them.
- **Requests** through `api` with `parseApiError`; text people typed is drawn as
  text (`pre-wrap`), never as HTML.
- **Wide tables** scroll inside their card; the page itself does not.
- **Pure helpers** import nothing that touches `import.meta`, with `.js` imports,
  and are not named as a screen but for case.
- **Verification:** `npm test`, eslint with `react/prop-types` off, `npm run build`
  with a placeholder `VITE_API_URL`; the backend suite and Pint. A walk on a
  throwaway database, never the owner's, moving inside the app. New scenarios
  join `docs/MANUAL_DASHBOARD_TEST_SCENARIOS.md` after E2E-090.

## 8. Calls the designer made (for the owner to check)

1. The first tab is «الإجمالي», not «الشركة» as sketched: a manager reads only
   their own people there, and the company's name over them would be wrong.
2. The page opens on the newest quarter with something closed, not on the one in
   progress (§5.1).
3. A search opens any person's page, beside the clicks (§5.1).
4. The line saying the reader's own evaluation is not counted (§5.1).
5. Unit figures open «مع ما تحتها» (§5.1).
6. Searching and sorting the lists of people in the browser (§5.1).
7. A person's page always shows the whole year, even when opened from one
   quarter (§5.3).
8. «عبر الفترات» shows up to five years ending at the chosen one, with no
   pickers of its own (§5.3).
9. Names on the board are not links (§5.4).
10. Two new answers on the server for the choices, rather than giving managers
    `departments.view` (§6).

## 9. Left to the builder

Component and file names; card and table layout within the sketches; the order
of tasks; exact wording of labels not fixed above; how the band bar is drawn, as
long as each segment has its number and label and does not rely on colour alone.
