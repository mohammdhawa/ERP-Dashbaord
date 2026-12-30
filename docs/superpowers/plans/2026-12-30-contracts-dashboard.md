# Contracts (العقود) — dashboard: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** HR sees whose contract ends, has ended or is missing, and records and renews from there or from the employee's record; a manager gives their opinion on a renewal; and the paper form stops sending a date the server now refuses.

**Architecture:** One small backend addition, so the dashboard keeps no list of the kinds. Then screens in `src/sections/hr/contracts/` over pure `*.js` helpers tested with `node --test`, as `src/sections/hr/papers/` is built. One form records, renews and corrects, wherever it is opened, and reads that employee's contracts afresh each time.

**Tech Stack:** React 18, react-bootstrap, react-select, axios, `node --test` (dashboard); Laravel 12, PHPUnit, Pint (Task 1). No new dependency.

**Spec:** `alraqi-erp-system/docs/superpowers/specs/2026-12-30-contracts-design.md`, §4, §5, §7, §8 and §11.1 ("the design"). The contract is `alraqi-erp-system/docs/API_DOCUMENTATION.md` §8.9 and §17.7 ("§n" below).

**Repositories:** Task 1 in `alraqi-erp-system`; Tasks 2–6 in `erp-dashboard`; Task 7 in both.

## Calls this plan makes (for the owner to check)

1. **«تجديد» and «تسجيل عقد» open one form,** and what is on the record decides which: with a contract already there it proposes the renewal, even when the list still showed none.
2. **The form proposes the last day until HR types one.** Changing the kind or the first day then leaves the typed date alone.
3. **The form always shows the length** («المدة: 3 أشهر»), and points out a gap or a start before the hire date. It never blocks on either: this is the only guard against a year typed too late.
4. **Shortening another contract:** the server's sentence shows in the form and the button becomes «تأكيد وحفظ». Changing the kind or a date withdraws that, and the server is asked again.
5. **On «بلا عقد» the next person opens after saving,** and «التالي دون حفظ» leaves one for later.
6. **The page's four tabs are the design's.** «الكل» also shows each person's state, and is where «سارٍ» and «لم يبدأ بعد» are found.
7. **«تجديد العقود» for managers sits under الموارد البشرية,** shown to whoever manages an active unit, as the tasks' and the evaluation's screens are.

## Global Constraints

**Branches (prerequisite, cut only on the owner's yes).** Backend: the existing `contracts` (`e7fa376`). Dashboard: `contracts-dashboard`, from `origin/main` (`5349d58`). If either base differs, stop and ask.

**Git.** Never stage, commit or push without the owner's explicit ask; this plan has no commit step. Re-check `git status` and re-read a file before editing: another agent may edit these trees.

**Copy.** Arabic. Kinds and states as the server labels them; refusals as the server words them; a 422 beside its field. Notes, names and reasons are drawn as text, never as HTML. Dates and file names in `<bdi dir="ltr">`.

**An absent key is not `null`.** `copy`, `copies`, `note` and `opinion` are left out for who may not read them: show nothing of them, and never «بلا».

**Requests** through `api` with `parseApiError`; no retry button on 403, 404 or 422. A 404 or 409 on an act closes the window, says why and reads again.

**Pure helpers** import nothing that touches `import.meta`, use `.js` extensions, and never share a name with a screen up to case or extension.

**Verification** — "the dashboard checks" below: `npm test`; `npx eslint --rule 'react/prop-types: off' --ext .js,.jsx <files written or changed>`; `VITE_API_URL=https://api.example.invalid npm run build`.

## Review Focus

1. **A renewal typed 2037 for 2027.** The server accepts it, so the form says it: the length and the gap stand in view before saving. Test: `a year typed too late is said` (Task 3).
2. **Two in HR go through «بلا عقد» together.** Whoever comes second sees the contract just recorded, not an empty form. Test: `the form starts from what is on the record` (Task 3), and the walk.
3. **A shortening confirmed, then the dates changed.** The new dates are asked about again; the earlier yes does not cover them, and the chosen scan is still sent. Test: `a yes covers only the dates it was given for` (Task 3).
4. **مفتوح chosen for someone متعاقد.** The last day's field is hidden, and the refusal is on that field: it still shows. Walked (Task 7).
5. **HR on their own row or record.** No button leads to a refusal, and nothing hints that an opinion exists. Test: `one's own row says nothing of an opinion` (Task 5).

---

### Task 1: The kinds beside the list, the hire date beside the contracts (backend)

**Files:**
- Modify: `app/Modules/HR/Controllers/ContractController.php`, `app/Modules/HR/Controllers/EmployeeContractController.php`, `app/Modules/HR/Enums/ContractKind.php`
- Test: `tests/Feature/HR/Contracts/ContractStatusTest.php`, `tests/Feature/HR/Contracts/RecordContractsTest.php`
- Modify: `docs/API_DOCUMENTATION.md` §8.9, `postman/Alraqi-ERP.postman_collection.json` (the «One contract» example; the `variable` block untouched and never printed)

**Interfaces — Produces:** `GET /api/hr/contracts` gains `kinds` beside `counts`: the same list the record serves, from one `ContractKind::describeAll(): array`. `GET /api/hr/employees/{employee}/contracts` gains `hire_date: ?string` in `data` (ungated there as on the record: both need `hr.employees.view`).

- [ ] **Step 1: Write the failing tests:**

```php
public function test_the_page_serves_the_kinds(): void   // ContractStatusTest
{
    $this->contractsUser();

    $this->getJson(self::URL)->assertOk()->assertJsonCount(4, 'kinds')
        ->assertJsonPath('kinds.0', ['value' => 1, 'label' => 'قصير', 'ends_on' => 'required', 'proposed_months' => 3]);
}

public function test_the_hire_date_comes_with_them(): void   // RecordContractsTest
{
    $this->contractsUser();
    $employee = $this->contracted(['hire_date' => '2024-03-01']);

    $this->getJson("/api/hr/employees/{$employee->id}/contracts")->assertOk()->assertJsonPath('data.hire_date', '2024-03-01');
}
```

- [ ] **Step 2: Run** `php vendor/bin/phpunit tests/Feature/HR/Contracts` — Expected: 2 FAIL (missing keys).
- [ ] **Step 3: Implement**, and add the two keys to §8.9's examples and text.
- [ ] **Step 4: Run** the same — Expected: PASS. `vendor/bin/pint --dirty`.

---

### Task 2: A type that takes no last day (dashboard)

**Files:**
- Modify: `src/sections/hr/papers/paperTypes.js`, `paperForm.js`, `PaperFields.jsx`, and both `.test.js`

**Interfaces — Produces:** `takesExpiry(types, value): boolean` in `paperTypes.js` — false only where the type says `has_expiry: false`, so a server that does not send the key yet changes nothing. `formFrom` and `withType` empty `expires_at` where it is false.

- [ ] **Step 1: Write the failing tests** (`paperForm.test.js`):

```js
const CONTRACT = { value: 7, label: "عقد العمل", needs_title: false, one_copy: false, has_expiry: false, hr_adds: true, needs: null };

test("عقد العمل carries no last day, stored or typed", () => {
  const types = [...TYPES, CONTRACT];
  const stored = formFrom({ type: CONTRACT, title: "عقد العمل", issuer: null, issued_at: "2026-01-01", expires_at: "2026-12-31" }, types);
  assert.deepEqual([stored.issued_at, stored.expires_at, toJson(stored).expires_at], ["2026-01-01", "", null]);
  assert.equal(withType({ ...emptyForm(6), expires_at: "2027-01-01" }, 7, types).expires_at, "");
  assert.equal(withType({ ...emptyForm(6), expires_at: "2027-01-01" }, 8, types).expires_at, "2027-01-01");
});
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement.** In `PaperFields`, where it is false the field gives way to «تاريخ نهاية العقد يُسجَّل في تبويب «العقود».», and `errors.expires_at` still shows. This covers adding, correcting, replacing and the review, which all use it.
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 3: Dates and the form (dashboard, pure)

**Files:**
- Create: `src/sections/hr/contracts/contractDates.js`, `src/sections/hr/contracts/contractForm.js`, and `.test.js` beside each
- Modify: `src/sections/hr/papers/paperForm.js` (export `fileProblem`)

**Interfaces — Produces** (dates are `YYYY-MM-DD` strings, worked in UTC, never through the browser's day):
- `contractDates.js`: `addMonths(date, n)`, to the month's last day where the day does not exist; `daysBetween(from, to)`; `lengthText(starts, ends)`; `daysLeftText(days)`.
- `contractForm.js`, over `record`, the answer of §8.9's first endpoint, whose `contracts` are newest first:
  - `startForm(record)` → `{kind, starts_on, ends_on, note, copy: "none", file: null, employee_document_id: "", ends_typed: false}`, texts as strings: empty with no contract, else the renewal of `contracts[0]` (its kind; its `ends_on` as the first day, or empty).
  - `editForm(contract)` → the same from a contract; `ends_typed` when it has a last day.
  - `withDetails(form, patch, kinds)` — changes `kind`, `starts_on` or `ends_on`, and proposes the last day by the kind unless typed; a kind of `ends_on: "none"` empties it. Any other key is an ordinary spread.
  - `formProblems(form, kinds)` → `{field: message}`, in `ContractRules::messages()`' words; the file's from `fileProblem`; with `copy: "paper"` and none chosen, «اختر ورقة من ملف الموظف.» on `employee_document_id`.
  - `formHints(form, record, id = null)` → sentences, `id` being the contract corrected.
  - `sameDetails(a, b)` — same kind and dates.
  - `toBody(form, {confirmed = false} = {})` → a `FormData` with a file, else an object; `confirm_shortening` only when confirmed, `true` or `"1"`.
  - `toPatch(form, start, {confirmed = false} = {})` → only what changed, `""` as `null`; `{}` when nothing did.

- [ ] **Step 1: Write the failing tests:**

```js
// contractDates.test.js
test("a month later, where the month is shorter", () => {
  assert.equal(addMonths("2027-02-11", 3), "2027-05-11");
  assert.equal(addMonths("2026-11-30", 3), "2027-02-28");
  assert.equal(addMonths("2027-01-01", 12), "2028-01-01");
});

test("the length, written either way HR writes a period", () => {
  assert.equal(lengthText("2027-02-11", "2027-05-11"), "3 أشهر");
  assert.equal(lengthText("2027-01-01", "2027-12-31"), "12 شهراً");
  assert.equal(lengthText("2027-02-11", "2027-05-16"), "3 أشهر و5 أيام");
  assert.equal(lengthText("2027-01-01", "2027-01-01"), "يوم واحد");
});

test("how long is left", () => {
  const said = [0, 1, 2, 3, 21, -1, -2, -30, null].map(daysLeftText);
  assert.deepEqual(said, ["ينتهي اليوم", "غداً", "بعد يومين", "بعد 3 أيام", "بعد 21 يوماً", "انتهى أمس", "انتهى منذ يومين", "انتهى منذ 30 يوماً", "بلا تاريخ نهاية"]);
});

// contractForm.test.js
const KINDS = [
  { value: 1, label: "قصير", ends_on: "required", proposed_months: 3 },
  { value: 2, label: "طويل", ends_on: "required", proposed_months: 12 },
  { value: 3, label: "نقل", ends_on: "optional", proposed_months: null },
  { value: 4, label: "مفتوح", ends_on: "none", proposed_months: null },
];
const last = { id: 9, kind: { value: 1, label: "قصير" }, starts_on: "2026-10-20", ends_on: "2027-01-20", counts_until: "2027-01-20", note: "سابق" };
const record = { contracts: [last], kinds: KINDS, hire_date: "2026-10-01" };

test("the form starts from what is on the record", () => {
  const renewal = startForm(record);
  assert.deepEqual([renewal.kind, renewal.starts_on, renewal.ends_on, renewal.note], ["1", "2027-01-20", "2027-04-20", ""]);
  const first = startForm({ ...record, contracts: [] });
  assert.deepEqual([first.kind, first.starts_on, first.ends_on], ["", "", ""]);
  assert.equal(startForm({ ...record, contracts: [{ ...last, ends_on: null }] }).starts_on, "");
});

test("the last day is proposed until it is typed", () => {
  let form = withDetails(startForm(record), { kind: "2" }, KINDS);
  assert.equal(form.ends_on, "2028-01-20");
  form = withDetails(form, { ends_on: "2027-12-31" }, KINDS);
  assert.equal(withDetails(form, { starts_on: "2027-02-01" }, KINDS).ends_on, "2027-12-31");
  const open = withDetails(form, { kind: "4" }, KINDS);
  assert.deepEqual([open.ends_on, open.ends_typed], ["", false]);
  assert.equal(withDetails(editForm(last), { starts_on: "2026-10-25" }, KINDS).ends_on, "2027-01-20");
});

test("what is missing, in the server's words", () => {
  const empty = startForm({ ...record, contracts: [] });
  assert.deepEqual(formProblems(empty, KINDS), { kind: "نوع العقد مطلوب.", starts_on: "أول يوم في العقد مطلوب." });
  const at = (patch) => formProblems({ ...startForm(record), ...patch }, KINDS);
  assert.equal(at({ ends_on: "" }).ends_on, "آخر يوم في العقد مطلوب لهذا النوع.");
  assert.equal(at({ ends_on: "2027-01-19" }).ends_on, "آخر يوم في العقد لا يمكن أن يسبق أوله.");
  assert.deepEqual(at({ kind: "3", ends_on: "" }), {});
  assert.equal(at({ copy: "file" }).file, "الملف مطلوب.");
  assert.equal(at({ copy: "paper" }).employee_document_id, "اختر ورقة من ملف الموظف.");
});

test("a year typed too late is said", () => {
  const form = withDetails(startForm(record), { starts_on: "2037-01-20" }, KINDS);
  assert.deepEqual(formHints(form, record), ["بين هذا العقد والعقد السابق 3652 يوماً بلا عقد.", "المدة: 3 أشهر"]);
  assert.deepEqual(formHints(startForm(record), record), ["المدة: 3 أشهر"]);
});

test("an older contract typed afterwards, and one before the hire date", () => {
  const older = { ...startForm(record), starts_on: "2026-07-01", ends_on: "2026-10-01" };
  assert.deepEqual(formHints(older, record), [
    "يبدأ قبل تاريخ التعيين (2026-10-01).",
    "بين هذا العقد والعقد التالي 18 يوماً بلا عقد.",
    "المدة: 3 أشهر",
  ]);
  assert.deepEqual(formHints(editForm(last), record, last.id), ["المدة: 3 أشهر"]);
});

test("a yes covers only the dates it was given for", () => {
  const asked = startForm(record);
  assert.ok(sameDetails(asked, { ...asked, note: "x" }));
  assert.ok(!sameDetails(asked, { ...asked, ends_on: "2027-04-21" }));
  assert.equal("confirm_shortening" in toBody(asked), false);
  assert.equal(toBody(asked, { confirmed: true }).confirm_shortening, true);
  const scan = new File(["%PDF"], "عقد.pdf", { type: "application/pdf" });
  const sent = toBody({ ...asked, copy: "file", file: scan }, { confirmed: true });
  assert.deepEqual([sent.get("confirm_shortening"), sent.get("file").name, sent.get("starts_on")], ["1", "عقد.pdf", "2027-01-20"]);
});

test("a correction sends what changed", () => {
  const start = editForm(last);
  assert.deepEqual(toPatch(start, start), {});
  assert.deepEqual(toPatch({ ...start, note: "" }, start), { note: null });
  assert.deepEqual(toPatch(withDetails(start, { kind: "4" }, KINDS), start), { kind: 4, ends_on: null });
});
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL (modules not found).
- [ ] **Step 3: Implement.** `lengthText` counts whole months from the first day to the last, or to the day after it where that makes them whole, then the days left over. Numbers agree as `approvals/approvalView.js` words them, months alike: شهر واحد، شهران، 3–10 أشهر، then شهراً. The gap is the days in between: `daysBetween(last day, next first day) - 1`; none is said for the ordinary renewal, nor beside a contract with no last day.
- [ ] **Step 4: Run** `npm test` — Expected: PASS.

---

### Task 4: The record's tab

**Files:**
- Create: `src/sections/hr/contracts/contractGroups.js`, `contractGroups.test.js`, `ContractFormModal.jsx`, `CopyFields.jsx`, `CopyModal.jsx`, `RemoveContractModal.jsx`, `ContractCard.jsx`, `OpinionView.jsx`, `StateBadge.jsx`
- Create: `src/sections/hr/EmployeeContracts.jsx`
- Modify: `src/sections/hr/EmployeeProfile.jsx`

**Interfaces:**
- Consumes: Tasks 1, 3; `ActModal`, `FieldError`, `useReport`, `PaperFileView`, `ReasonField`, `reasonProblem`, `ACCEPT`, `todayInDamascus`.
- Produces:
  - `contractGroups(contracts, today)` → `{current, upcoming, earlier}`: the one with `in_force` or `null`, those starting after today, the rest; each newest first.
  - `ContractFormModal({employee, contract = null, onDone, onHide, onSkip = null})` — `contract` to correct it, else recording. `onDone()` after a save, or once a 404 or 409 has been said. Task 5 passes `onSkip`.
  - `StateBadge({state, lacksEnd})` — by `state.value`: `active` green, `ending` amber, `ended` and `missing` red, `upcoming` blue; with `lacksEnd` the line «عقده بلا تاريخ نهاية ونوع توظيفه متعاقد». `null` draws nothing.
  - `OpinionView({opinion})` — the advice, the note, its author and date.

- [ ] **Step 1: Write the failing test** `the one in force, the ones to come, the earlier`: contracts starting 2027-02-01, 2026-10-20 (`in_force`) and 2026-07-20, on 2026-12-30 → `upcoming` the first, `current` the second, `earlier` the third; none `in_force` and all begun → `current` is `null` and all are `earlier`; an empty list → `{current: null, upcoming: [], earlier: []}`.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement:**
  - `EmployeeContracts({employee})` reads §8.9's first endpoint: the state, then «العقد الحالي», «لم يبدأ بعد», «العقود السابقة». None at all: «لا عقود مسجَّلة لهذا الموظف.»
  - `ContractCard`: the kind, both dates or «بلا تاريخ نهاية»; where `counts_until` is sooner than `ends_on`, «انتهى فعلياً في …» or «ينتهي فعلياً في …» «لبدء العقد التالي»; the copy («عرض النسخة», or «بلا نسخة موقعة» by `has_copy`); the note and the opinion where their keys are there.
  - With `manageable`: «تجديد», or «تسجيل عقد» where there is none; on each contract «تعديل»، «حذف», and with `copies` «إرفاق نسخة» or «تغيير النسخة». Without it, for a holder of `hr.contracts.manage` on their own record: «عقدك يسجّله شخص آخر.» For anyone else, nothing.
  - `ContractFormModal` reads the record when it opens and draws the fields once it has come (`StatePanel` until then): the kind, the first day, the last day (hidden for a kind of `none`, but `errors.ends_on` always shows), `formHints` under the dates, the note («للموارد البشرية وحدها، لا يراها الموظف.»), and when recording `CopyFields`. Title: «تسجيل عقد»، «تجديد العقد» or «تعديل العقد», with the employee's name.
  - Shortening: a 422 with `confirm_shortening` shows all its sentences in an amber box, and the button reads «تأكيد وحفظ». The next submit is confirmed only while `sameDetails` holds with the form that was asked about; the box goes with the first change to them.
  - `CopyFields`, with `copies`: «بلا نسخة الآن»، «ملف جديد»، «ورقة من ملف الموظف» (only when there is one; each by its file name and date). Without `copies`: «يرفق النسخة الموقعة من يملك صلاحية عرض الرواتب.» `CopyModal` asks the same without the first, and posts to `…/copy`.
  - `toPatch` giving `{}` closes without a request. Leaving with changes asks through `confirmDiscardChanges`.
  - Removing asks for a reason (5–1000 characters) and says «تبقى نسخته الموقعة في ملف الموظف، ويستعيد العقد السابق تاريخ نهايته.»
  - `EmployeeProfile`: «العقود» after «وثائق الموظف», shown always, opened by `?tab=contracts`. Both panes take `unmountOnExit`: a scan becomes a paper there, and a paper removed there leaves the contract without a copy.
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 5: The page «العقود»

**Files:**
- Create: `src/sections/hr/contracts/contractsQuery.js`, `contractsQuery.test.js`, `contractRow.js`, `contractRow.test.js`, `Contracts.jsx`, `ContractsFilters.jsx`
- Modify: `src/sections/hr/papers/usePagedList.js`; `src/data/Routingdata.jsx` (83, `hr/contracts`, `hr.contracts.manage`), `src/data/Sidemenudata.jsx` («العقود» after «أوراق الموظفين», same permission), `src/data/permissionsCatalog.js` and its test (60 names; module «عقود الموظفين»; «إدارة عقود الموظفين»; honoured from a scoped grant), `src/data/notificationDestinations.js` and its test, `src/data/auditEvents.js` and `src/sections/system/auditFormat.test.js`

**Interfaces — Produces:**
- `CONTRACT_TABS` = `ending` «تنتهي قريباً», `ended` «منتهية», `missing` «بلا عقد», `all` «الكل». `contractsQuery(get)` → `{tab, department_id, kind, without_copy, search, page}`; what the server would refuse is dropped, an unknown tab is `ending`, and `missing` has no kind or copy to filter by. `contractsSearch(query)`, `contractsParams(query)` (`state` but on `all`; `without_copy: 1`; 15 a page), `isFiltered(query)`, and `changed(query, patch)`, which goes back to page 1.
- `opinionOf(row)` → `{opinion}`, `{text}` or `null`.
- `usePagedList` also gives `extra`: the answer's keys beside `data` and `meta`, kept while the next page is read. Here `counts` and `kinds`.
- Notifications: `contracts.expiring` → `hr/contracts`; `contract.opinion_wanted` → `hr/contract-renewals` (Task 6); `contract.expiring` and `contract.renewed` keep the full text (§6).
- Audit: `employee_contract` «عقد عمل», no link; its values name `hr.employees.view` (§9.2).

- [ ] **Step 1: Write the failing tests:**

```js
const from = (search) => contractsQuery((key) => new URLSearchParams(search).get(key));

test("what the address may ask", () => {
  assert.equal(from("tab=x").tab, "ending");
  assert.deepEqual(contractsParams(from("department_id=3&kind=2&without_copy=1&search= أحمد &page=2")),
    { state: "ending", department_id: "3", kind: "2", without_copy: 1, search: "أحمد", page: 2, per_page: 15 });
  assert.deepEqual(contractsParams(from("tab=missing&kind=2&without_copy=1")), { state: "missing", page: 1, per_page: 15 });
  assert.deepEqual(contractsParams(from("tab=all&kind=0&without_copy=no")), { page: 1, per_page: 15 });
});

test("a tab changed keeps the unit and starts at the first page", () => {
  assert.equal(contractsSearch(changed(from("department_id=3&page=4"), { tab: "ended" })).toString(), "tab=ended&department_id=3");
});

const row = (patch) => ({ state: { value: "ending" }, days_left: 21, manager: { id: 1 }, contract: { opinion: null }, ...patch });

test("the manager's opinion, or why there is none", () => {
  const opinion = { advice: { value: 1, label: "أنصح بالتجديد" } };
  assert.deepEqual(opinionOf(row({ contract: { opinion } })), { opinion });
  assert.deepEqual(opinionOf(row({ contract: { opinion }, manager: null })), { opinion });
  assert.deepEqual(opinionOf(row({})), { text: "لم يُجب بعد" });
  assert.deepEqual(opinionOf(row({ days_left: 31 })), { text: "يُطلب قبل 30 يوماً" });
  assert.deepEqual(opinionOf(row({ manager: null })), { text: "لا مدير فوقه" });
  assert.equal(opinionOf(row({ state: { value: "active" }, days_left: 200 })), null);
  assert.equal(opinionOf(row({ state: { value: "missing" }, contract: null, days_left: null })), null);
});

test("one's own row says nothing of an opinion", () => {
  assert.equal(opinionOf(row({ contract: {} })), null);
});
```

  and in the existing files: 60 permissions with the new label, `companyOnlyPermissions(["hr.contracts.manage"])` is `[]`; the two destinations, and `contract.renewed` with an `employee_contract` reference is `null`; the audit types' list gains the alias.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement.** The tab and filters are the address (`replace: true`); the search waits for the typing to stop, as elsewhere.
  - Each tab shows its count from `extra.counts`. The unit's picker needs `departments.view`; the kinds come from `extra.kinds`.
  - Columns: الموظف (`EmployeeCell`)، الحالة (on «الكل», and `lacks_end` on «بلا عقد»)، النوع، ينتهي (`daysLeftText` over the date)، رأي المدير (`opinionOf`; its note under it)، النسخة («موقعة» or «بلا نسخة»). On «بلا عقد» the middle ones hold «—» for whoever has none.
  - A row opens `hr/employees/{id}?tab=contracts`. Its button «تجديد», or «تسجيل عقد» with no contract, opens `ContractFormModal`. Both for a holder of `hr.employees.view`, which the form's own request needs. On the reader's own row «عقدك يسجّله شخص آخر.» stands in the button's place.
  - After a save the list is read again. On «بلا عقد» the next opens, by `reviewQueue.js`' `afterDecision` over rows keyed by the employee's id, and `onSkip` goes by `following`. At the end of a page with more behind it, the first page is read and its first unskipped person opened; with nobody left the form closes.
  - Nothing to show: «لا عقود تنتهي قريباً.»، «لا عقود منتهية.»، «لكل موظف يحتاج عقداً عقد مسجَّل.»، «لا أحد هنا.», or with a filter «لا أحد يطابق هذا البحث.».
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 6: «تجديد العقود» for managers

**Files:**
- Create: `src/sections/hr/contracts/renewalAnswer.js`, `renewalAnswer.test.js`, `ContractRenewals.jsx`, `RenewalAnswerModal.jsx`
- Modify: `src/data/Routingdata.jsx` (84, `hr/contract-renewals`, no permission), `src/data/Sidemenudata.jsx` (last under الموارد البشرية, `requiresAbility: "creates_documents"`)

**Interfaces — Produces:** `ADVICE` = `1` «أنصح بالتجديد», `2` «لا أنصح بالتجديد»; `splitRenewals(rows)` → `{waiting, answered}` by `opinion`, in the server's order; `answerProblems({advice, note})`; `toAnswer({advice, note})` → `{advice: number, note: string | null}`.

- [ ] **Step 1: Write the failing tests:**

```js
test("what waits stands apart from what was answered", () => {
  const { waiting, answered } = splitRenewals([{ id: 1, opinion: null }, { id: 2, opinion: { advice: { value: 1 } } }, { id: 3, opinion: null }]);
  assert.deepEqual([waiting.map((r) => r.id), answered.map((r) => r.id)], [[1, 3], [2]]);
});

test("a reason is asked of one answer only", () => {
  assert.deepEqual(answerProblems({ advice: "", note: "" }), { advice: "اختر رأيك." });
  assert.deepEqual(answerProblems({ advice: "2", note: "  " }), { note: "اكتب لماذا لا تنصح بالتجديد." });
  assert.deepEqual(answerProblems({ advice: "1", note: "" }), {});
  assert.deepEqual(toAnswer({ advice: "1", note: "  " }), { advice: 1, note: null });
});
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement.** «تنتظر رأيك» then «أبديت رأيك فيها»: the employee, job title, unit, kind, both dates and `daysLeftText`; under an answered one `OpinionView`, whose author may be the manager before. «إبداء الرأي» or «تعديل الرأي» opens the answer: the two choices, the note (at most 1000), and «رأيك للموارد البشرية وحدها، ولا يراه الموظف. والقرار لها.» A 404 or 409 is said, and the list read again. Nothing: «لا عقود تنتظر رأيك.» An account with no employee gets the server's own words.
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 7: Documents, whole checks, a walk, the review (both)

**Files:**
- Modify: `docs/MANUAL_DASHBOARD_TEST_SCENARIOS.md` (§18.9 «Contracts», from E2E-118; the coverage map, the two routes, the permission), `alraqi-erp-system/docs/superpowers/specs/2026-12-30-contracts-design.md` (its status; §15 «What building the dashboard settled»: the calls above and the rulings), `alraqi-erp-system/docs/API_DOCUMENTATION.md` §6 («Dashboard opens» for `contract.opinion_wanted` and `contracts.expiring`), `alraqi-erp-system/docs/START_HERE.md`

- [ ] **Step 1: Scenarios**, one per screen and per Review Focus line, marked not executed until walked.
- [ ] **Step 2: Backend** whole suite in isolated parallel parts (a `TEST_TOKEN` each) and `vendor/bin/pint --test` — Expected: exit 0.
- [ ] **Step 3: The dashboard checks** — Expected: PASS.
- [ ] **Step 4: Walk** on a throwaway SQLite database (`.env.walk`, `APP_ENV=walk`, `php -S 127.0.0.1:8010` from `public/`, Vite on 5180), never `raqi_erp`, moving inside the app; remove `.env.walk` and the walk's settings after. Accounts: HR over the company with `hr.employees.viewSalary`; HR over one unit without it; a unit's manager with no permission; a plain `hr.employees.view`. Walk: the four tabs and filters; three people in a row on «بلا عقد», skipping one, and one recorded meanwhile from another window; a renewal with a scan that shortens another, its question answered after a date is changed; مفتوح for someone متعاقد; a copy linked, changed, then removed on the papers' side; removing a renewal; one's own row and record; a record outside the unit; the manager's two answers, and one renewed meanwhile; the paper form for عقد العمل, adding, correcting and in the review; both notifications; each screen at a phone's width and in dark mode. Mark what was walked; name what was not.
- [ ] **Step 5: Final review** of both branches against this plan, the design and the Review Focus, as the execution skill says.

---

## Left for later

The app's «العقد» and «تجديد العقود» have their own plan, after this. Going live waits for the owner: the backend with its migration and the seeder first, this dashboard right after it, then `hr.contracts.manage` with `hr.employees.view` to at least two people. Task 2 works with the server as it is today and as it will be; the other screens need the new one.
