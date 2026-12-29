# The employee file — dashboard: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** HR keeps each employee's papers from the record, reviews what employees send, sees who is missing what, and says which papers are required.

**Architecture:** One small backend addition, so the dashboard never keeps its own copy of who may read which type. Then the record's tab «وثائق الموظف» grows, and a page «أوراق الموظفين» of three tabs is added. Both are `.jsx` screens in `src/sections/hr/papers/` over pure `*.js` helpers tested with `node --test`.

**Tech Stack:** React 18, react-bootstrap, react-select, axios, `node --test` (dashboard); Laravel 12, PHPUnit, Pint (Task 1). No new dependency.

**Spec:** `alraqi-erp-system/docs/superpowers/specs/2026-12-29-employee-file-design.md`, §11.1 above all ("the design"). The contract is `alraqi-erp-system/docs/API_DOCUMENTATION.md` §8.6–§8.8 ("§n" below).

**Repositories:** Task 1 in `alraqi-erp-system`; Tasks 2–6 in `erp-dashboard`; Task 7 in both.

## Calls this plan makes (for the owner to check)

1. **Accepting says what it replaces.** For a type with one copy, the review says that the current paper will become a previous copy. For the others HR may choose the paper it renews, as when adding.
2. **After a decision the next waiting paper opens by itself,** and «إغلاق» ends the review. «التالي» leaves a paper for later.
3. **On their own record HR sees the papers but no buttons,** with the reason in one line; the server refuses in any case.
4. **A previous copy may be viewed and removed, not edited or replaced.**
5. **The required list is saved whole, with one button.** Leaving it with unsaved changes asks first.
6. **Types a reader does not hold are not offered in the paper's form and the filters,** and the page says which are hidden from them. The required list offers every type: it names no one's paper.

## Global Constraints

**Branches (prerequisite, cut only on the owner's yes).** Backend: the existing `employee-file`. Dashboard: `employee-file-dashboard`, from `main` (`3b868cc`). If the base differs, stop and ask.

**Git.** Never stage, commit or push without the owner's explicit ask; this plan has no commit step. Re-check `git status` and re-read a file before editing: another agent may edit these trees.

**Copy.** Arabic. Type and state labels from the server; refusals as the server words them; a 422 beside its field. Titles, issuers and reasons are drawn as text, never as HTML. Dates and file names `dir="ltr"` inside a `<bdi>` or `<span>`.

**Requests** through `api` with `parseApiError`; no retry button on 403, 404 or 422.

**Pure helpers** import nothing that touches `import.meta`, use `.js` extensions, and never share a name with a screen up to case or extension (the repo's own test).

**Files:** PDF, JPG or PNG, at most 10 MB, checked before sending. Shown through `fetchBlobUrl`, the object URL revoked on unmount.

**Verification** — "the dashboard checks" below: `npm test`; `npx eslint --rule 'react/prop-types: off' --ext .js,.jsx <files written or changed>`; `VITE_API_URL=https://api.example.invalid npm run build`.

## Review Focus

1. **Two reviewers on the same paper.** The second is told «سبق البت في هذه الورقة.» and moves on from a list read again; the paper is not offered to them twice. Test: `a paper decided elsewhere leaves the list and the next one opens` (Task 5), and the walk.
2. **A type corrected on a paper whose title was only the type's name.** The new type's name applies, or a title is asked for; the old name is never sent. Test: `a title that is only the type's name is shown as empty and sent as none` (Task 2).
3. **HR over one unit opens a record outside it, or their own.** Papers they may read show; no button leads to a refusal. Test: `who manages this record` (Task 3).
4. **A required line whose job titles were all deleted.** It shows as needing a title, and saving asks for one; it does not vanish from the list. Test: `a line left with no titles is a problem, not a line for nobody` (Task 6).
5. **Removing the only row of the last page, and a filter that matches nothing.** The list goes back a page; «لا أوراق تطابق هذا البحث.» is not said as «لا أوراق تنتظر المراجعة.». Test: `an emptied page gives the one before` is `pageInstead`'s own; the wording is walked.

---

### Task 1: What each type asks of HR (backend)

**Files:**
- Modify: `app/Modules/HR/Controllers/PaperRequirementController.php`, `app/Modules/HR/Enums/EmployeeDocumentType.php`
- Test: `tests/Feature/HR/Papers/RequiredPapersTest.php`
- Modify: `docs/API_DOCUMENTATION.md` §8.8

**Interfaces — Produces:** each entry of `types` in `GET` and `PUT /api/hr/paper-requirements` gains `hr_adds: bool` (`fromHr()` holds it) and `needs: ?string`, the permission that reads it: `hr.employees.viewSalary`, `hr.employees.viewIdentity` or `null`. `EmployeeDocumentType::describeForHr(): array` builds the entry; `describe()`, which the employee's app reads, does not change.

- [ ] **Step 1: Write the failing test:**

```php
public function test_the_types_say_what_hr_may_do_with_each(): void
{
    $this->papersUser();
    $types = collect($this->getJson(self::URL)->assertOk()->json('data.types'))->keyBy('value');

    $this->assertCount(15, $types);
    $this->assertSame([5], $types->where('hr_adds', false)->keys()->all());
    $this->assertSame([1, 2, 13], $types->where('needs', 'hr.employees.viewIdentity')->keys()->all());
    $this->assertSame([4, 7, 9, 10], $types->where('needs', 'hr.employees.viewSalary')->keys()->all());
    $this->assertSame(8, $types->whereNull('needs')->count());
}
```

- [ ] **Step 2: Run** `php vendor/bin/phpunit tests/Feature/HR/Papers/RequiredPapersTest.php` — Expected: FAIL (no key `hr_adds`).
- [ ] **Step 3: Implement**, from `readsThroughSalary()`, `readsThroughIdentity()` and `fromHr()`; no second list of types.
- [ ] **Step 4: Run** `tests/Feature/HR/Papers` and `tests/Unit/HR` — Expected: PASS. `vendor/bin/pint --dirty`. Add the two keys to §8.8's example and table.

---

### Task 2: Types and the paper's form (dashboard, pure)

**Files:**
- Create: `src/sections/hr/papers/paperTypes.js`, `src/sections/hr/papers/paperForm.js`, and `.test.js` beside each

**Interfaces — Produces** (`types` is §8.8's list; `has(permission): boolean`):
- `readableTypes(types, has)` — without those whose `needs` is not held; `addableTypes(types, has)` — of them, `hr_adds`; `hiddenLabels(types, has): string[]`.
- `emptyForm(type = "")` and `formFrom(row)` → `{type, title, issuer, issued_at, expires_at, file, replaces_id}`, all strings but `file` (a `File` or `null`).
- `withType(form, value)` — a changed type also clears `replaces_id`.
- `formProblems(form, types, {needsFile, today})` → `{field: message}`, in the server's own words (§8.6; the file's from `PaperRules::messages()`).
- `toJson(form)` — the five details, `""` as `null`, and `replaces_id` only when chosen; `toFormData(form)` — the same, empty ones left out, with the file.

- [ ] **Step 1: Write the failing tests:**

```js
const TYPES = [
  { value: 1, label: "صورة الهوية - الوجه", needs_title: false, one_copy: true, hr_adds: true, needs: "hr.employees.viewIdentity" },
  { value: 5, label: "الصورة الشخصية", needs_title: false, one_copy: true, hr_adds: false, needs: null },
  { value: 6, label: "السيرة الذاتية", needs_title: false, one_copy: true, hr_adds: true, needs: null },
  { value: 8, label: "أخرى", needs_title: true, one_copy: false, hr_adds: true, needs: null },
];

test("a type the reader does not hold is neither offered nor silent", () => {
  const has = () => false;
  assert.deepEqual(readableTypes(TYPES, has).map((t) => t.value), [5, 6, 8]);
  assert.deepEqual(addableTypes(TYPES, has).map((t) => t.value), [6, 8]);
  assert.deepEqual(hiddenLabels(TYPES, has), ["صورة الهوية - الوجه"]);
});

test("a title that is only the type's name is shown as empty and sent as none", () => {
  const form = formFrom({ type: TYPES[2], title: "السيرة الذاتية", issuer: null, issued_at: null, expires_at: "2027-01-01" });
  assert.equal(form.title, "");
  assert.equal(toJson(form).title, null);
  assert.equal(formProblems(withType(form, 8), TYPES, { today: "2026-12-29" }).title, "اكتب عنواناً يبيّن ما هي الورقة.");
});

test("dates: not issued tomorrow, not ending before it was issued, an old end is fine", () => {
  const at = (dates) => formProblems({ ...emptyForm(6), ...dates }, TYPES, { today: "2026-12-29" });
  assert.ok(at({ issued_at: "2026-12-30" }).issued_at);
  assert.ok(at({ issued_at: "2026-01-02", expires_at: "2026-01-01" }).expires_at);
  assert.deepEqual(at({ issued_at: "2020-01-01", expires_at: "2021-01-01" }), {});
});

test("the file: asked for, its kind, its size", () => {
  const at = (file) => formProblems({ ...emptyForm(6), file }, TYPES, { needsFile: true, today: "2026-12-29" }).file;
  assert.equal(at(null), "الملف مطلوب.");
  assert.equal(at({ name: "x.docx", size: 10 }), "الملف يجب أن يكون PDF أو صورة (JPG أو PNG).");
  assert.equal(at({ name: "x.PDF", size: 10 * 1024 * 1024 + 1 }), "حجم الملف يجب ألا يتجاوز 10 ميغابايت.");
  assert.equal(at({ name: "x.JPG", size: 10 }), undefined);
});

test("another type cannot renew the paper chosen for the first", () => {
  assert.equal(withType({ ...emptyForm(8), replaces_id: "7" }, 6).replaces_id, "");
  assert.equal("replaces_id" in toJson(emptyForm(8)), false);
});
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL (modules not found).
- [ ] **Step 3: Implement.** `today` comes from `todayInDamascus()` at the call.
- [ ] **Step 4: Run** `npm test` — Expected: PASS.

---

### Task 3: The record's tab

**Files:**
- Create: `src/sections/hr/papers/PaperFileView.jsx`, `PaperFields.jsx`, `PaperFormModal.jsx`, `RemovePaperModal.jsx`, `RequiredStrip.jsx`, `ExpiryBadge.jsx`, `recordAccess.js`, `recordAccess.test.js`
- Modify: `src/sections/hr/EmployeeFiledDocuments.jsx`

**Interfaces:**
- Consumes: Task 2; `ActModal`, `FieldError` (`tasks/ActModal`); `useReport` (`performance/useReport`); `pageInstead` (`performance/listQuery.js`); `initialTabFromQuery` already opens `?tab=filed`.
- Produces:
  - `recordAccess({held, ownEmployeeId, employeeId, required}): "none" | "own" | "manage"` — `required` is the `useReport` answer for `/hr/employees/{id}/required-papers`, asked for only with `hr.papers.manage`. Its 403 (another unit's record) gives `"none"`, silently; any other failure also gives `"none"`, with the message and «إعادة المحاولة» in the strip's place. The reader's own record gives `"own"`.
  - `PaperFileView({path, mime, name, title})` — the viewer and «تنزيل», moved out of `FiledFileModal`, which keeps using it.
  - `PaperFields({form, onChange, types, errors, lockType, current})` — the type, title (placeholder: the type's label; marked required when `needs_title`), «الجهة», the two dates, and for a type of several copies «تحلّ محل» over `current`.
  - `PaperFormModal({employeeId, mode, row, types, current, onDone, onHide})`, `mode` one of `add`, `edit`, `replace`.
  - `ExpiryBadge({date, state})` — the date, with «منتهية» in red or «تقترب من الانتهاء» in amber.

- [ ] **Step 1: Write the failing test** `who manages this record`: without the permission → `none`; `ownEmployeeId === employeeId` → `own` whatever else; a 403 → `none`; an answer → `manage`; still loading → `none`.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement:**
  - Columns: النوع، العنوان، الجهة، الصدور، الانتهاء (`ExpiryBadge`)، الحالة (as today).
  - With `manage`: `RequiredStrip` above («المطلوب:», each type with its state's label and an icon, `present` in green, `waiting` in amber, `missing` and `expired` in red; nothing when the list is empty), «إضافة ورقة», the switch «النسخ السابقة» (`previous=1`, back to page 1), and on a `manageable` row «تعديل»، «استبدال»، «حذف». A previous copy: «عرض»، «حذف» (call 4).
  - With `own`: «أوراقك ترسلها من تطبيق الموظف، ويراجعها شخص آخر.» and no buttons.
  - `add` and `replace` post `toFormData`; `replace` locks the type and sends `replaces_id` for a type of several copies. `edit` patches `toJson` and says «لتغيير الملف استبدل الورقة.» The form says «ستظهر هذه الورقة للموظف في التطبيق.» (design §8).
  - Removing asks for a reason (5–1000 characters) in an `ActModal`, and says that the file is kept and the paper it replaced becomes current again.
  - After any change: the list and the required strip are both read again; an emptied page gives the one before. A 409 closes the window and reads again.
  - `types` from `/hr/paper-requirements`, asked for only with `manage`.
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 4: The page, and who is missing what

**Files:**
- Create: `src/sections/hr/papers/papersQuery.js`, `papersQuery.test.js`, `EmployeePapers.jsx`, `PapersFilters.jsx`, `PaperStatusTab.jsx`, `HiddenTypes.jsx`
- Modify: `src/data/Routingdata.jsx` (82, `hr/papers`, `hr.papers.manage`), `src/data/Sidemenudata.jsx` («أوراق الموظفين» after «الموظفين», same permission), `src/data/permissionsCatalog.js` and its test (59 names; «إدارة أوراق الموظفين»; honoured from a scoped grant), `src/data/notificationDestinations.js` and its test, `src/data/auditEvents.js` and `src/sections/system/auditFormat.test.js`

**Interfaces — Produces:**
- `PAPER_TABS` = `review` «تنتظر المراجعة», `status` «ناقصة ومنتهية», `required` «الأوراق المطلوبة».
- `papersQuery(get)` → `{tab, department_id, type, employee_id, state, page}`; what the server would refuse is dropped, an unknown tab is `review`. `papersSearch(query)` → `URLSearchParams` without defaults. `papersParams(query)` → the request's params: `employee_id` only on `review`, `state` only on `status`. `changed(query, patch)` goes back to page 1; changing the tab keeps the unit and the type.
- Notifications: `papers.waiting` → `hr/papers`; `papers.expiring` → `hr/papers?tab=status`; `paper.*` keep the full text (§6).
- Audit: `employee_paper_upload` «ورقة مرسلة», `employee_paper_requirement` «ورقة مطلوبة», no link; the values of the first and of `employee_document` name `hr.employees.view`, `viewSalary` and `viewIdentity` (§9.2), of the second `auth.audit.view`.

- [ ] **Step 1: Write the failing tests:**

```js
const from = (search) => papersQuery((key) => new URLSearchParams(search).get(key));

test("what the address may ask", () => {
  assert.equal(from("tab=x").tab, "review");
  assert.deepEqual(papersParams(from("department_id=3&type=6&employee_id=9&state=missing&page=2")), { department_id: "3", type: "6", employee_id: "9", page: 2, per_page: 15 });
  assert.deepEqual(papersParams(from("tab=status&state=missing&employee_id=9")), { state: "missing", page: 1, per_page: 15 });
  assert.deepEqual(papersParams(from("tab=status&state=present&type=0&department_id=-1")), { page: 1, per_page: 15 });
});

test("a tab changed keeps the unit and the type, and starts at the first page", () => {
  assert.equal(papersSearch(changed(from("department_id=3&type=6&page=4"), { tab: "status" })).toString(), "tab=status&department_id=3&type=6");
});
```

  and in the existing files: 59 permissions with the new label, `companyOnlyPermissions(["hr.papers.manage"])` is `[]`; the two destinations, and `paper.rejected` with an `employee_paper_upload` reference is `null`; the audit types' list gains the two aliases.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement.** The tab and filters are the address (`replace: true`). `types`, `requirements` and `editable` are read once for the page. The count on «تنتظر المراجعة» is `meta.total` of an unfiltered `/hr/paper-uploads?per_page=1`, read on opening and after each decision. `HiddenTypes` shows `hiddenLabels` on the first two tabs: «لا تظهر لك هذه الأنواع، ويراجعها من يملك صلاحيتها: …». The unit's picker needs `departments.view`, as elsewhere.
  - `PaperStatusTab`: الموظف (name, number, unit)، الناقصة، قيد المراجعة، المنتهية، تقترب من الانتهاء; the last two with their dates. A row opens `hr/employees/{id}?tab=filed`, for a holder of `hr.employees.view`. Nothing: «لا شيء ناقص أو منتهٍ.», or with a filter «لا أوراق تطابق هذا البحث.».
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 5: The review

**Files:**
- Create: `src/sections/hr/papers/reviewQueue.js`, `reviewQueue.test.js`, `ReviewTab.jsx`, `ReviewPaper.jsx`

**Interfaces:**
- Consumes: Tasks 2–4; `PaperFileView`, `PaperFields`.
- Produces: `afterDecision(rows, id)` → `{rows, next}`: the rows without it, and the id of the one that followed it, else the first left, else `null`; `following(rows, id)` → the next id without deciding, or `null` at the end.

- [ ] **Step 1: Write the failing tests:**

```js
const rows = [{ id: 1 }, { id: 2 }, { id: 3 }];

test("a paper decided elsewhere leaves the list and the next one opens", () => {
  assert.deepEqual(afterDecision(rows, 2), { rows: [{ id: 1 }, { id: 3 }], next: 3 });
  assert.equal(afterDecision(rows, 3).next, 1);
  assert.deepEqual(afterDecision([{ id: 1 }], 1), { rows: [], next: null });
});

test("leaving a paper for later goes on, and stops at the end", () => {
  assert.equal(following(rows, 1), 2);
  assert.equal(following(rows, 3), null);
});
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement:**
  - `ReviewTab`: الموظف (name, number, unit)، النوع، العنوان، أُرسلت; oldest first, as the server sends. A row opens `ReviewPaper`. Nothing: «لا أوراق تنتظر المراجعة.», or with a filter «لا أوراق تطابق هذا البحث.».
  - `ReviewPaper`, a full-width `Modal` keyed by the upload's id: the file on one side and `PaperFields` on the other, stacked on a phone. «قبول» posts `toJson`. «رفض» asks for a reason in place (5–1000 characters: «يقرؤه الموظف كما تكتبه.»). «التالي» and «إغلاق».
  - Current papers of the employee (`filed-documents?per_page=100`) fill «تحلّ محل», or for a one-copy type say «ستصبح الورقة الحالية من هذا النوع نسخة سابقة.» Refused or failed, neither shows and the review goes on.
  - After accepting, rejecting or a 409: `afterDecision`, the count and the list read again, the next one opened. A 409 also shows the server's words. A 403 shows them and leaves the paper open. When the loaded page is finished and more wait, the first page is read and its first opened.
  - The buttons are off while a decision is on its way, so a double click decides once.
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 6: The required papers

**Files:**
- Create: `src/sections/hr/papers/requiredLines.js`, `requiredLines.test.js`, `RequiredTab.jsx`

**Interfaces — Produces:** `linesFrom(requirements)` → `[{type, for_everyone, job_titles: [{value, label}]}]`; `lineProblems(lines)` → `{index: message}`; `toPut(lines)` → the body of §8.8; `sameLines(a, b)`, whatever the order.

- [ ] **Step 1: Write the failing tests:**

```js
const driver = { value: 4, label: "سائق" };

test("a line left with no titles is a problem, not a line for nobody", () => {
  const [line] = linesFrom([{ type: { value: 8, label: "أخرى" }, for_everyone: false, job_titles: [] }]);
  assert.deepEqual(lineProblems([line]), { 0: "اختر مسمى وظيفياً واحداً على الأقل، أو اجعلها للجميع." });
});

test("a type stands once, and a new line needs one", () => {
  const cv = { type: 6, for_everyone: true, job_titles: [] };
  assert.deepEqual(lineProblems([cv, cv]), { 1: "كل نوع يرد مرة واحدة في القائمة." });
  assert.deepEqual(lineProblems([{ ...cv, type: "" }]), { 0: "نوع الورقة مطلوب." });
});

test("what is sent, and what counts as a change", () => {
  const lines = [{ type: 6, for_everyone: true, job_titles: [driver] }, { type: 8, for_everyone: false, job_titles: [driver] }];
  assert.deepEqual(toPut(lines), { requirements: [{ type: 6, for_everyone: true }, { type: 8, for_everyone: false, job_title_ids: [4] }] });
  assert.ok(sameLines(lines, [...lines].reverse()));
  assert.ok(!sameLines(lines, lines.slice(1)));
});
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement.** Each line: the type (all of `types`), «للجميع» or «لمسميات محددة» with a multi-select of titles, and «إزالة»; «إضافة سطر»; one «حفظ», off while nothing changed. The server's answer replaces the lines. Without `editable`: the same list as text, with «تعديل هذه القائمة يحتاج صلاحية على الشركة كلها.». Without `hr.job_titles.view` the titles show but cannot be chosen, and it says so. Changing the tab with unsaved lines asks through `confirmDiscardChanges`. Empty: «لا أوراق مطلوبة بعد. لن يظهر أحد في «ناقصة» حتى تحدّدها.».
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 7: Documents, whole checks, a walk, the review (both)

**Files:**
- Modify: `docs/MANUAL_DASHBOARD_TEST_SCENARIOS.md` (§18.8 «The employee file», from E2E-104; the route inventory and the total), `alraqi-erp-system/docs/superpowers/specs/2026-12-29-employee-file-design.md` (§15 «What building the dashboard settled»: the calls above and the rulings), `alraqi-erp-system/docs/API_DOCUMENTATION.md` §6 («Dashboard opens» for the two HR messages), `alraqi-erp-system/docs/START_HERE.md`

- [ ] **Step 1: Scenarios**, one per screen and per Review Focus line, marked not executed until walked.
- [ ] **Step 2: Backend** whole suite in isolated parallel parts (a `TEST_TOKEN` each) and `vendor/bin/pint --test` — Expected: exit 0.
- [ ] **Step 3: The dashboard checks** — Expected: PASS.
- [ ] **Step 4: Walk** on a throwaway SQLite database (`.env.walk`, `APP_ENV=walk`, `php -S 127.0.0.1:8010` from `public/`, Vite on 5180), never `raqi_erp`, moving inside the app; remove `.env.walk` and the walk's settings after. Accounts: HR over the company with both reaches; HR over one unit without them; a plain `hr.employees.view`. Walk: add, correct, replace and remove a paper, with a PDF and a photo; the previous copies; one's own record; a record outside the unit; review five papers in a row, correcting a type and rejecting one; two windows deciding the same paper; the status page and into a record; the required list with a deleted title; each tab at a phone's width and in dark mode. Mark what was walked; name what was not.
- [ ] **Step 5: Final review** of both branches against this plan, the design and the Review Focus, as the execution skill says.

---

## Left for later

The employee app's «أوراقي» has its own plan, after this. The migrations and the seeder on `raqi_erp`, and giving `hr.papers.manage` to at least two people, wait for the owner. A removed paper cannot be shown yet: the server has no endpoint for it, only the audit trail (deferred by the backend's review).
