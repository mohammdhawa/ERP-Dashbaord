# End of service (إنهاء الخدمة) — dashboard: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** HR ends someone's service, follows it until it closes, and returns someone to work; المدير العام reads the whole record before deciding; and the employee form no longer does any of it.

**Architecture:** Screens in `src/sections/hr/separations/` over pure `*.js` helpers tested with `node --test`, as `src/sections/hr/contracts/` is built. One record has one screen, `hr/separations/:id`, which HR and المدير العام both open and whose buttons are the server's `can`. One form records an end of service and completes an old one, wherever it is opened.

**Tech Stack:** React 18, react-bootstrap, react-select, axios, `node --test`. No new dependency, and **no backend code**: the endpoints of parts 1 and 2 are enough.

**Spec:** `alraqi-erp-system/docs/superpowers/specs/2026-12-31-end-of-service-design.md`, §4–§13, §15, §16 ("the design"). The contract is `alraqi-erp-system/docs/API_DOCUMENTATION.md` §8.10, §8.1 and §15.4 ("§n" below).

**Repositories:** Tasks 1–6 in `erp-dashboard`; Task 7 also edits documents in `alraqi-erp-system`.

## Calls this plan makes (for the owner to check)

1. **A record has a page of its own,** `hr/separations/:id`. The design has المدير العام open «the record»; the employee's file needs `hr.employees.view`, which they may not hold. The approval, the notifications, the audit log and HR's list all open this one page.
2. **«فترات العمل» is one tab, holding the periods and the records.** It shows once there is a second period, as designed, and also to HR once there is any record: that is where a refused or cancelled one is read.
3. **The form says what saving will do, before it is saved:** sent to المدير العام, approved at once, or the service ends now. In the last case the button reads «إنهاء الخدمة الآن».
4. **HR has one way to stop it, «إلغاء إنهاء الخدمة», with a reason,** while it waits and after it is approved. The recorder's own «سحب» is not drawn beside it: it would do the same thing.
5. **The employee form keeps «منتهي الخدمة» only when adding someone,** for a former employee entered as already gone (§11). Editing offers نشط and موقوف. A last day left there by the old form can be cleared, and nothing else done to it.
6. **After a return, the window stays open** to say that the account is still disabled, with a link to that account for whoever may enable it.

## Global Constraints

**Branch (prerequisite, cut only on the owner's yes).** `end-of-service-dashboard`, from `origin/main` (`cd309b6`), local. The backend is read from its branch `end-of-service` (`7425817`). If either base differs, stop and ask.

**Git.** Never stage, commit or push without the owner's explicit ask; this plan has no commit step. Re-check `git status` and re-read a file before editing: another agent may edit these trees.

**Copy.** Arabic. Reasons, states and refusals as the server words them; a 422 beside its field. Notes, names and reasons are drawn as text, never as HTML. Dates in `<bdi dir="ltr">`.

**One's own.** The server answers 404 about one's own end of service. Ask nothing about it, draw no button for it, and say nothing that hints one exists.

**An absent key is not `null`.** `separation_id` and `reason` of a period, and `organizational_grade` of a return, are left out for who may not read them: draw nothing in their place.

**Buttons** on a record come from its `can`, never from the permission.

**Requests** through `api` with `parseApiError`; no retry button on 403, 404 or 422. A 404 or 409 on an act closes the window, says why and reads again.

**Pure helpers** import nothing that touches `import.meta`, use `.js` extensions, and never share a name with a screen up to case or extension.

**Verification** — "the dashboard checks" below: `npm test`; `npx eslint --rule 'react/prop-types: off' --ext .js,.jsx <files written or changed>`; `VITE_API_URL=https://api.example.invalid npm run build`.

## Review Focus

1. **A last day typed in the past by mistake,** for a death, a transfer, or by المدير العام: the service closes on saving and the account goes. The form says so first. Test: `what saving will do` (Task 2).
2. **A service that closes while its employee's form is open.** Saving a phone number must not send نشط back and be refused. Test: `an edit sends the status only when it was changed` (Task 6).
3. **The reason changed after its question was answered,** or the new manager chosen and then «تبقى شاغرة»: only what is on screen is sent. Test: `only what is asked is sent` (Task 2).
4. **HR on their own file, or outside their units.** No button, line or tab, and no request about their own. Test: `what the file offers` (Task 5).
5. **Someone whose unit was dissolved is returned.** The form starts with no unit and asks for one. Test: `a return starts from what they left` (Task 5).

---

### Task 1: What is said of a record

**Files:**
- Create: `src/sections/hr/separations/separationText.js`, `separationText.test.js`, `SeparationBadge.jsx`, `HandoverList.jsx`
- Modify: `src/sections/hr/contracts/contractDates.js` (export `counted` and `daysAfter`, unchanged)

**Interfaces — Produces:**
- `lastDayText(days_left)` → «اليوم», «غداً», «بعد 31 يوماً», «أمس», «منذ 3 أيام»; `null` for `null`.
- `openText(open)` → «4 مهام، موافقتان», or «لا شيء»; `null` for `null`. In the order tasks, approvals, documents, evaluations; `to_settle` is not said twice.
- `handoverLines(handover)` → `[{ key, label, value, todo, titles?, dates? }]`, without the lines that are zero or empty.
- `unitText(unit, chosen)` → a sentence, or `null`: a closed handover's `unit`, and the `next_manager` the record names. When that person could no longer take it, `unit.manager_name` is `null`.
- Values are counted words: `leaves` and `swaps` «طلب واحد», «طلبان», «3 طلبات»; `series` as `tasks`; `leave_after` has `dates` and a `null` value.
- `SeparationBadge({ state })`: colour by `state.value` (1 warning, 2 info, 3 secondary, 4 danger, 5 light), words the server's. `HandoverList({ handover })` draws the lines, and «لا شيء مفتوح.» for none.

| key | label | todo |
|---|---|---|
| `tasks` | مهام مفتوحة مسندة إليه | يلغيها مديره ويسندها إلى غيره. |
| `approvals` | موافقات تنتظر قراره | يُعاد إسنادها إلى غيره. |
| `documents` | مستندات تنتظر توقيعه | يُعاد إسنادها إلى غيره. |
| `evaluations` | تقييمات لم يُدخلها بعد | يُدخلها قبل آخر يوم، أو يُدخلها المدير الأعلى بعد الموعد. |
| `series` | مهام متكررة مسندة إليه | تتوقف وحدها. |
| `leaves`, `swaps` | طلبات إجازة له بلا قرار · طلبات تبديل له بلا قرار | تُغلق وحدها عند انتهاء الخدمة. |
| `leave_after` | إجازات معتمدة بعد آخر يوم | لا شيء مطلوب. |
| `leave_left` | بقي من إجازات السنة | تسوّيه الموارد البشرية. |

- [ ] **Step 1: Write the failing tests:**

```js
test("the last day, from today", () => {
  assert.deepEqual([0, 1, 2, 31, -1, -3].map(lastDayText), ["اليوم", "غداً", "بعد يومين", "بعد 31 يوماً", "أمس", "منذ 3 أيام"]);
  assert.equal(lastDayText(null), null);
});

test("what is still open, in words", () => {
  assert.equal(openText({ tasks: 4, approvals: 2, documents: 0, evaluations: 0, to_settle: 6 }), "4 مهام، موافقتان");
  assert.equal(openText({ tasks: 1, approvals: 0, documents: 11, evaluations: 1, to_settle: 13 }), "مهمة واحدة، 11 مستنداً، تقييم واحد");
  assert.equal(openText({ tasks: 0, approvals: 0, documents: 0, evaluations: 0, to_settle: 0 }), "لا شيء");
  assert.equal(openText(null), null);
});

const none = { tasks: { count: 0, titles: [] }, series: 0, approvals: 0, documents: 0, evaluations: 0, own_requests: { leaves: 0, swaps: 0 }, leave_after: [], leave_left: 0, to_settle: 0 };

test("the handover list leaves out what is not there", () => {
  assert.deepEqual(handoverLines(none), []);
  const lines = handoverLines({ ...none, tasks: { count: 60, titles: ["جرد"] }, own_requests: { leaves: 1, swaps: 0 }, leave_after: [{ from: "2027-02-03", to: "2027-02-05" }], leave_left: 9 });
  assert.deepEqual(lines.map((line) => line.key), ["tasks", "leaves", "leave_after", "leave_left"]);
  assert.deepEqual([lines[0].value, lines[0].titles], ["60 مهمة", ["جرد"]]);
  assert.deepEqual(lines[2].dates, [{ from: "2027-02-03", to: "2027-02-05" }]);
  assert.equal(lines[3].value, "9 أيام");
});

test("who has the unit since", () => {
  const unit = { id: 3, name: "المشاريع", manager_id: 9, manager_name: "سعاد", vacant: false, unavailable: false };
  const empty = { ...unit, manager_id: null, manager_name: null, vacant: true };
  assert.equal(unitText(unit, { full_name: "سعاد" }), "تسلّم «المشاريع»: سعاد");
  assert.equal(unitText(empty, null), "بقيت «المشاريع» شاغرة.");
  assert.equal(unitText({ ...empty, unavailable: true }, { full_name: "سعاد" }), "«المشاريع» بلا مدير: تعذّر تسليمها إلى سعاد.");
  assert.equal(unitText({ ...empty, unavailable: true }, null), "«المشاريع» بلا مدير.");
  assert.equal(unitText(null, null), null);
});
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL, the module does not exist.
- [ ] **Step 3: Implement.** When more titles exist than were sent, the list ends with «و10 غيرها».
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 2: The form that records it

**Files:**
- Create: `src/sections/hr/separations/separationForm.js`, `separationForm.test.js`, `SeparationFormModal.jsx`, `ReasonFields.jsx`, `UnitChoice.jsx`
- Modify: `src/data/employeeOption.js` (`employeesPath({ accountsOnly, activeOnly })`: `activeOnly` adds `status=1`), `src/components/EmployeePicker.jsx` (passes `activeOnly`)
- Test: `src/data/employeesPath.test.js`

**Interfaces — Consumes:** `HandoverList`. **Produces:**
- `startForm({ last_day = "" })` → `{ reason, company, explanation, last_day, note, next_manager_id, leave_vacant }`, empty strings and `leave_vacant: false`.
- `asksOf(reasons, reason)` → `"company" | "explanation" | null`.
- `formProblems(form, { reasons, unit, completes, today })` → `{ field: message }`, in the server's words; the unit's under `next_manager_id`.
- `toBody(form, { reasons, unit })`.
- `outcomeOf(form, { reasons, completes, today, isGeneralManager })` → `"completes" | "asks" | "asks_late" | "approved" | "ends_now"`, or `null` until the reason and a whole date are there.
- `unitBody({ next_manager_id, leave_vacant })` and `unitProblem(form)`, shared with Task 3.
- `SeparationFormModal({ employee: { id, full_name }, lastDay, onDone, onHide })`. `ReasonFields` (reason, company, explanation, last day, note) is shared with the correction; `UnitChoice` with changing the unit.

- [ ] **Step 1: Write the failing tests:**

```js
const reasons = [
  { value: 1, label: "استقالة", asks: null, needs_approval: true },
  { value: 4, label: "نقل إلى شركة شقيقة", asks: "company", needs_approval: false },
  { value: 7, label: "أخرى", asks: "explanation", needs_approval: true },
];
const today = "2026-12-31";
const unit = { id: 3, name: "المشاريع" };
const form = (patch) => ({ ...startForm({}), reason: "1", last_day: "2027-01-31", ...patch });

test("what is missing is said beside its field", () => {
  const rules = { reasons, unit, completes: false, today };
  assert.deepEqual(formProblems(startForm({}), rules), {
    reason: "سبب إنهاء الخدمة مطلوب.",
    last_day: "آخر يوم عمل مطلوب.",
    next_manager_id: "اختر المدير الجديد، أو أن تبقى الوحدة شاغرة.",
  });
  assert.equal(formProblems(form({ reason: "4", company: "  " }), rules).company, "اسم الشركة التي يُنقل إليها مطلوب.");
  assert.equal(formProblems(form({ reason: "7" }), rules).explanation, "اكتب السبب.");
  assert.equal(formProblems(form({ last_day: "0202-01-31" }), rules).last_day, "آخر يوم عمل غير صالح.");
  assert.deepEqual(formProblems(form({}), { ...rules, unit: null }), {});
  assert.deepEqual(formProblems(form({}), { ...rules, unit: null, completes: true }), { last_day: "انتهت الخدمة، فلا يكون آخر يوم عمل في المستقبل." });
});

test("only what is asked is sent", () => {
  const typed = form({ reason: "1", company: "أصل", explanation: "س", note: "  ", next_manager_id: 9, leave_vacant: true });
  assert.deepEqual(toBody(typed, { reasons, unit }), { reason: 1, last_day: "2027-01-31", leave_vacant: true });
  assert.deepEqual(toBody({ ...typed, reason: "4", note: " ن ", leave_vacant: false }, { reasons, unit }), { reason: 4, company: "أصل", last_day: "2027-01-31", note: "ن", next_manager_id: 9 });
  assert.deepEqual(toBody(typed, { reasons, unit: null }), { reason: 1, last_day: "2027-01-31" });
});

test("what saving will do", () => {
  const ask = (patch, more = {}) => outcomeOf(form(patch), { reasons, completes: false, today, isGeneralManager: false, ...more });
  assert.equal(ask({}), "asks");
  assert.equal(ask({ last_day: "2026-12-30" }), "asks_late");
  assert.equal(ask({ reason: "4" }), "approved");
  assert.equal(ask({ reason: "4", last_day: today }), "approved");
  assert.equal(ask({ reason: "4", last_day: "2026-12-30" }), "ends_now");
  assert.equal(ask({ last_day: "2026-12-30" }, { isGeneralManager: true }), "ends_now");
  assert.equal(ask({ last_day: "2026-12-30" }, { completes: true }), "completes");
  assert.equal(ask({ reason: "" }), null);
  assert.equal(ask({ last_day: "0002-01-01" }), null);
});
```

  and in `employeesPath.test.js`: `{ activeOnly: true }` is `/hr/employees?status=1`; both `/hr/employees?has_account=1&status=1`.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement.** The window reads `/hr/employees/{id}/separations` afresh when it opens (`useReport`), and shows a refusal or a record already open (`current`) in place of the form, with a link to that record.
  - Title «إنهاء خدمة — {الاسم}», or «سبب انتهاء الخدمة — {الاسم}» when `completes`. Fields in order: السبب، الشركة or التوضيح when asked، آخر يوم عمل with the days from today beside it، the unit when there is one، ملاحظة («تراها الموارد البشرية والمدير العام، ولا يراها الموظف.»), then the handover list. The list is left out when `completes`: nothing of it is written on such a record.
  - `UnitChoice`: «يدير «…». من يديرها بعده؟», `EmployeePicker` with `activeOnly`, and the checkbox «تبقى شاغرة، وتصل طلباتها إلى المدير الأعلى». Ticking it disables the picker. Without `hr.employees.view` only the checkbox stands, with «اختيار مدير يحتاج صلاحية عرض الموظفين.»
  - When the last day becomes a whole date, the list is read again with `?last_day=`; the one shown stays until the answer comes, and if it fails, with «تعذّر تحديث القائمة لهذا التاريخ.»
  - Above the buttons, in a `role="status"` line, by `outcomeOf`: `asks` «يُرسل إلى المدير العام، ولا يتغيّر شيء قبل موافقته.»; `asks_late` the same and «مضى آخر يوم عمل، فتنتهي الخدمة فور الموافقة.»; `approved` «يُعتمد فور حفظه، وتنتهي الخدمة بعد آخر يوم عمل.»; `ends_now` «مضى آخر يوم عمل: تنتهي الخدمة عند الحفظ، ويُعطَّل حسابه ويخرج من كل جهاز.»; `completes` «يُسجَّل السبب وحده، ولا يتغيّر حسابه ولا حالته.», and with a unit «وتنتقل الوحدة عند الحفظ.» The button is «إرسال للاعتماد», «حفظ», «إنهاء الخدمة الآن» (danger) or «حفظ».
  - `isGeneralManager` is `state.documentAbilities.data?.is_general_manager === true`. «تراجع» asks before losing what was typed. On success the server's message, then `onDone()`.
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 3: The record, and المدير العام's decision

**Files:**
- Create: `src/sections/hr/separations/recordView.js`, `recordView.test.js`, `SeparationRecord.jsx`, `CorrectModal.jsx`, `ChangeUnitModal.jsx`
- Modify: `src/data/Routingdata.jsx` (85, `hr/separations/:id`, no permission: the server decides who reads it), `src/sections/approvals/approvalView.js`, `src/sections/approvals/DecisionModal.jsx`, `src/sections/approvals/ApprovalRequest.jsx`, `src/redux/actions/approvalsParams.js` and `src/sections/approvals/ApprovalFilterBar.jsx` (`employee_separation` «إنهاء خدمة»), `src/data/notificationDestinations.js`, `src/data/auditEvents.js`, `src/sections/performance/RouteActModals.jsx` (`ReasonActModal` takes `limits`, by default its own 5–1000)
- Test: `approvalView.test.js`, `approvalsParams.test.js`, `notificationDestinations.test.js`, `src/sections/system/auditFormat.test.js`

**Interfaces — Consumes:** `ReasonFields`, `UnitChoice`, `asksOf`, `unitBody`, `unitProblem`, `HandoverList`, `unitText`, `lastDayText`. **Produces:**
- `historyOf(record)` → `[{ key, label, at, by, text }]`: recorded, approved or refused (with `refusal_note`), cancelled (with `cancel_reason`), closed, returned; only what happened, in that order.
- `editForm(record)`, `toCorrection(form, start, reasons)` → the changed keys alone, and the field a new reason asks for even if unchanged; `{}` when nothing changed. A cleared note is `null`.
- `subjectPath({ type: "employee_separation", id })` → `hr/separations/{id}`. `refusalNeedsNote(subject)` → boolean.
- `DecisionModal` gains `noteRequired` (default `false`) and `warning` (a line above the note).
- Notifications: `approval.step_pending`, `approval.step_assigned`, `separation.decided`, `separation.cancelled` and `separations.attention` with an `employee_separation` reference → its record; without one, the full text. `separation.approved` and `unit.manager_assigned` keep the full text (§6).
- Audit: `employee_separation` «إنهاء خدمة» → its record; its values name `hr.separations.manage`.

- [ ] **Step 1: Write the failing tests** (`reasons` as in Task 2's):

```js
const closed = { reason: { value: 1 }, company: null, explanation: null, last_day: "2027-01-31", note: "ن" };

test("a correction sends what changed, and what a new reason asks", () => {
  const start = editForm(closed);
  assert.deepEqual(toCorrection(start, start, reasons), {});
  assert.deepEqual(toCorrection({ ...start, last_day: "2027-01-30" }, start, reasons), { last_day: "2027-01-30" });
  assert.deepEqual(toCorrection({ ...start, reason: "4", company: "أصل" }, start, reasons), { reason: 4, company: "أصل" });
  assert.deepEqual(toCorrection({ ...start, note: " " }, start, reasons), { note: null });
});

test("what has happened to it, in order", () => {
  const by = { id: 5, full_name: "سعاد" };
  const base = { recorded_at: "2026-12-31T10:00:00+03:00", recorded_by: by, decided_by: null, approved_at: null, refusal_note: null, cancelled_by: null, cancel_reason: null, closed_at: null, returned_on: null, state: { value: 1 } };
  assert.deepEqual(historyOf(base).map((e) => e.key), ["recorded"]);
  const refused = historyOf({ ...base, state: { value: 4 }, decided_by: by, refusal_note: "ليس الآن" });
  assert.deepEqual(refused.map((e) => [e.key, e.text]), [["recorded", null], ["refused", "ليس الآن"]]);
  const over = { ...base, state: { value: 3 }, approved_at: "2027-01-01T09:00:00+03:00", closed_at: "2027-02-01T00:10:00+03:00", returned_on: "2027-06-01" };
  assert.deepEqual(historyOf(over).map((e) => e.key), ["recorded", "approved", "closed", "returned"]);
});

test("someone who left before this was never approved", () => {
  // Completed: closed as it was recorded, with no approval.
  const completed = { state: { value: 3 }, recorded_at: "2026-12-31T10:00:00+03:00", recorded_by: null, approved_at: null, decided_by: null, closed_at: "2026-12-31T10:00:00+03:00", returned_on: null };
  assert.deepEqual(historyOf(completed).map((e) => e.key), ["recorded", "closed"]);
});
```

  and in the existing files: `subjectPath({ type: "employee_separation", id: 7 }, 88)` is `hr/separations/7`, and with no id `null`; `refusalNeedsNote` is true for it and false for `leave_request`, `shift_swap` and `null`; the filter accepts `employee_separation`; the seven notification types above; the audit alias, its route `hr/separations/7` and its permission.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The page: the employee (`EmployeeCell`, a link to their file with `hr.employees.view`), the badge, السبب with the company or explanation, آخر يوم عمل with `lastDayText`, ملاحظة; their unit and who takes it, or `unitText` once closed; the handover list, headed «ما زال مفتوحاً» while it is open and «ما بقي مفتوحاً يوم الإغلاق» after; then the history. `handover: null` draws no list, and the unit then reads from the record's own `unit`.
  - `can.decide`: «موافقة» and «رفض». The step is `current_step_id` of `GET /approvals/{approval_id}`, read when one of them is pressed; both post to §15.4. Refusing needs a reason: «سبب الرفض *», «اكتب سبب الرفض.» With a last day already past, approving warns «مضى آخر يوم عمل: تنتهي الخدمة فور موافقتك، ويُعطَّل حسابه.»
  - `can.change_unit`: «تغيير من يتسلّم الوحدة», `PATCH` with `unitBody`. `can.correct`: «تصحيح», the reasons from the employee's form endpoint; nothing changed closes it without a request. `can.cancel`: «إلغاء إنهاء الخدمة», `ReasonActModal` with `limits={{ min: 3, max: 500 }}`, and «يبقى الموظف على رأس عمله.», with «ويُبلَّغ المدير العام ومديره المباشر.» when it was approved.
  - After any act, and after a 403, 404, 409 or 422 on a decision, the record is read again.
  - `ApprovalRequest` passes `noteRequired={refusalNeedsNote(approval.subject)}`, in case the general screen is opened by address.
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 4: The page «إنهاء الخدمة»

**Files:**
- Create: `src/sections/hr/separations/separationsQuery.js`, `separationsQuery.test.js`, `Separations.jsx`, `SeparationsFilters.jsx`
- Modify: `src/data/Routingdata.jsx` (86, `hr/separations`, `hr.separations.manage`), `src/data/Sidemenudata.jsx` («إنهاء الخدمة» after «العقود», same permission), `src/data/permissionsCatalog.js` and its test (61 names; module «إنهاء الخدمة»; «إدارة إنهاء الخدمة»; honoured from a scoped grant)

**Interfaces — Consumes:** `SeparationFormModal`, `openText`, `lastDayText`, `usePagedList` (its `extra.counts` and `extra.reasons`). **Produces:** `SEPARATION_TABS` = `pending` «بانتظار الاعتماد», `approved` «معتمد», `closed` «مغلق», `unrecorded` «بلا سبب مسجَّل»; `separationsQuery(get)` → `{ tab, reason, department_id, from, to, search, page }`; `separationsSearch`, `separationsParams` (15 a page), `countOf`, `isFiltered`, `changed`, each as its namesake in `contractsQuery.js`.

- [ ] **Step 1: Write the failing tests:**

```js
const from = (search) => separationsQuery((key) => new URLSearchParams(search).get(key));

test("what the address may ask", () => {
  assert.equal(from("tab=rejected").tab, "pending");
  assert.deepEqual(separationsParams(from("tab=closed&reason=1&department_id=3&from=2027-01-01&to=2027-01-31&search= أحمد &page=2")),
    { state: "closed", reason: "1", department_id: "3", from: "2027-01-01", to: "2027-01-31", search: "أحمد", page: 2, per_page: 15 });
  assert.deepEqual(separationsParams(from("reason=x&from=0202-01-01&to=soon&page=-1")), { state: "pending", page: 1, per_page: 15 });
});

test("whoever has no reason on record is not looked for by one", () => {
  const query = from("tab=unrecorded&reason=1&department_id=3");
  assert.deepEqual(separationsParams(query), { state: "unrecorded", department_id: "3", page: 1, per_page: 15 });
  assert.equal(countOf({ pending: 1, unrecorded: 0 }, "unrecorded", from("reason=1")), null);
  assert.equal(countOf({ pending: 1, unrecorded: 6 }, "unrecorded", from("department_id=3")), 6);
});

test("a tab changed keeps the filters and starts at the first page", () => {
  assert.equal(separationsSearch(changed(from("department_id=3&page=4"), { tab: "closed" })).toString(), "tab=closed&department_id=3");
});
```

  and in the catalogue's test: 61, the label, `companyOnlyPermissions(["hr.separations.manage"])` is `[]`.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement** after `Contracts.jsx` and `ContractsFilters.jsx`.
  - Columns: الموظف; السبب, with the company under it; آخر يوم, the date with `lastDayText` under it, and on «مغلق» «عاد في …» when `returned_on`; «ما زال مفتوحاً», or «بقي مفتوحاً» on «مغلق» (`openText`). «بلا سبب مسجَّل» has the employee and the last day alone.
  - A row and its «عرض» open `hr/separations/{id}`. On «بلا سبب مسجَّل» the button is «تسجيل السبب», which opens the form on that row's `last_day`; the row opens the employee's file with `hr.employees.view`.
  - Under «بانتظار الاعتماد», a last day already past reads «مضى دون قرار، وما زال حسابه يعمل» in the danger colour.
  - Empty: «لا طلبات تنتظر الاعتماد.»، «لا أحد يقترب آخر يوم عمل له.»، «لم تُغلق خدمة أحد بعد.»، «لكل من ترك العمل سبب مسجَّل.», or with a filter «لا أحد يطابق هذا البحث.».
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 5: On the employee's file: ending, returning, «فترات العمل»

**Files:**
- Create: `src/sections/hr/separations/serviceAccess.js`, `serviceAccess.test.js`, `returnForm.js`, `returnForm.test.js`, `ReturnToWorkModal.jsx`, `src/sections/hr/EmployeeService.jsx`
- Modify: `src/sections/hr/EmployeeProfile.jsx`, `src/sections/hr/EmployeeOverview.jsx` («تاريخ انتهاء العمل» becomes «آخر يوم عمل»), `src/sections/accounts/Users.jsx` (its search starts from `?search=`)

**Interfaces — Consumes:** `SeparationFormModal`, `SeparationBadge`, `lastDayText`. **Produces:**
- `mayAsk({ held, ownEmployeeId, employeeId })` → whether to read `/hr/employees/{id}/separations` at all.
- `serviceActs({ status, record })` → `{ end, complete, comeBack, open }`: booleans, and the open record or `null`; all off for a `record` of `null`.
- `showsService({ periods, record })` → boolean.
- `startReturn(from)`, `returnProblems(form, { earliest, today })`, `toReturn(form, start)`: `returns_on` and `department_id` always, the rest only when changed; the grade only when `from` carries the key.

- [ ] **Step 1: Write the failing tests:**

```js
test("what the file offers", () => {
  assert.equal(mayAsk({ held: true, ownEmployeeId: 42, employeeId: 42 }), false);
  assert.equal(mayAsk({ held: false, ownEmployeeId: 1, employeeId: 42 }), false);
  assert.equal(mayAsk({ held: true, ownEmployeeId: null, employeeId: 42 }), true);

  const record = { current: null, completes: false, return: null, records: [] };
  const off = { end: false, complete: false, comeBack: false, open: null };
  assert.deepEqual(serviceActs({ status: 1, record: null }), off);
  assert.deepEqual(serviceActs({ status: 2, record }), { ...off, end: true });
  assert.deepEqual(serviceActs({ status: 1, record: { ...record, current: { id: 7 } } }), { ...off, open: { id: 7 } });
  assert.deepEqual(serviceActs({ status: 3, record: { ...record, completes: true } }), { ...off, complete: true });
  assert.deepEqual(serviceActs({ status: 3, record: { ...record, return: {} } }), { ...off, comeBack: true });
});

test("the tab shows for a second period, or for a record its reader may see", () => {
  assert.equal(showsService({ periods: [{}], record: null }), false);
  assert.equal(showsService({ periods: [{}, {}], record: null }), true);
  assert.equal(showsService({ periods: [{}], record: { records: [{ id: 7 }] } }), true);
  assert.equal(showsService({ periods: null, record: null }), false);
});

const left = { earliest: "2026-04-01", department: { id: 3, name: "المشاريع" }, job_title: { id: 7, name: "مهندس" }, employment_type: 4, organizational_grade: 3, schedule: null, account: null };

test("a return starts from what they left", () => {
  const start = startReturn(left);
  assert.deepEqual(toReturn({ ...start, returns_on: "2026-05-10" }, start), { returns_on: "2026-05-10", department_id: 3 });
  assert.deepEqual(toReturn({ ...start, returns_on: "2026-05-10", job_title_id: "", organizational_grade: "4" }, start), { returns_on: "2026-05-10", department_id: 3, job_title_id: null, organizational_grade: 4 });
  const dissolved = startReturn({ ...left, department: null });
  assert.equal(returnProblems({ ...dissolved, returns_on: "2026-05-10" }, { earliest: "2026-04-01", today: "2026-12-31" }).department_id, "الوحدة التنظيمية مطلوبة.");
});

test("a grade that may not be read is neither shown nor sent", () => {
  const { organizational_grade, ...unread } = left;
  const start = startReturn(unread);
  assert.equal("organizational_grade" in start, false);
  assert.equal("organizational_grade" in toReturn({ ...start, returns_on: "2026-05-10" }, start), false);
});

test("the day of a return", () => {
  const says = (returns_on) => returnProblems({ ...startReturn(left), returns_on }, { earliest: "2026-04-01", today: "2026-12-31" }).returns_on;
  assert.equal(says(""), "تاريخ العودة مطلوب.");
  assert.equal(says("2026-03-31"), "تاريخ العودة يجب أن يكون بعد 2026-03-31.");
  assert.equal(says("2027-01-01"), "تاريخ العودة لا يكون في المستقبل.");
  assert.equal(says("2026-04-01"), undefined);
});
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `EmployeeProfile` reads the separations when `mayAsk`, and `/hr/employees/{id}/periods` always. A refusal of the first (403 outside the reader's units) draws nothing. After any act, the employee, both of these and the open tab are read again.
  - In the header: «إنهاء الخدمة», «تسجيل سبب انتهاء الخدمة» (the form on `termination_date`) or «إعادة إلى العمل». While one is open, a line over the file: the badge, «آخر يوم عمل 2027-01-31 (بعد 31 يوماً)» and «عرض», which opens the record.
  - The tab «فترات العمل» (`?tab=service`): «أول تعيين …» once there are two; each period with من، إلى or «حتى الآن»، its length, and its reason linked to its record where the keys came; «غير معروف» where a date is null. Then «سجلات إنهاء الخدمة», every record with its badge, reason, last day, and the refusal's or cancellation's reason, each opening its page. A `?tab=service` link holds until the two answers have come.
  - `ReturnToWorkModal`: تاريخ العودة (min `earliest`, max today)، الوحدة، المسمى الوظيفي، الدرجة التنظيمية only with its key، نوع التوظيف. Without `departments.view` or `hr.job_titles.view` the picker gives way to what they had, as text. It says «يعود إلى دوامه: دوام الحراسة», or «دوام الشركة المعتاد» for `null`; and with a day before today «كل يوم عمل منذ ذلك اليوم بلا حضور يُحسب غياباً حتى يُعذر.»
  - Saved, the window says «أُعيد إلى العمل من …» and «حسابه ما زال معطّلاً حتى يُفعَّل.», with «فتح الحساب» to `users?search={employee_number}` for `auth.users.view` with `auth.users.update`; «لا حساب له.» for a `null` account. Closing it by any way is done.
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 6: The old way leaves the employee form

**Files:**
- Modify: `src/sections/hr/employeePayload.js`, `src/sections/hr/employeePayload.test.js`, `src/sections/hr/EmployeeFormModal.jsx`, `src/data/hrEnums.js` (the comment on 3 alone: the filters still need it)

**Interfaces — Produces:** `buildEmployeePayload` sends `status` on an edit only when it differs from `original`'s, and `termination_date` only as `null`, on an edit, when `values.clear_termination_date` is true. `statusChoices({ isEdit })` → `STATUS_OPTIONS` when adding, without 3 when editing. The form's values lose `termination_date` and gain `clear_termination_date: false`.

- [ ] **Step 1: Write the failing tests:**

```js
test("an edit sends the status only when it was changed", () => {
  const record = { ...fullRecord(), status: 1 };
  assert.equal("status" in editPayload(record), false);
  assert.equal(editPayload(record, { status: 2 }).status, 2);
  assert.equal("status" in editPayload({ ...record, status: 3 }, { phone: "0991" }), false);
});

test("the last day is never written, only cleared where the old form left one", () => {
  const record = { ...fullRecord(), status: 1, termination_date: "2026-01-31" };
  assert.equal("termination_date" in editPayload(record), false);
  assert.equal(editPayload(record, { clear_termination_date: true }).termination_date, null);
  const added = buildEmployeePayload({ ...emptyEmployeeForm, status: 3, clear_termination_date: true }, { isEdit: false });
  assert.equal(added.status, 3);
  assert.equal("termination_date" in added, false);
});

test("a service is not ended from the form", () => {
  assert.deepEqual(statusChoices({ isEdit: true }).map((o) => o.value), [1, 2]);
  assert.deepEqual(statusChoices({ isEdit: false }).map((o) => o.value), [1, 2, 3]);
});
```

  Any existing test that sends `termination_date` or an unchanged status changes with the rule it tests; name each in the ledger.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement.** Without `original`, an edit sends the status as it does today.
  - The date's field goes. For someone منتهي الخدمة the status is text: «منتهي الخدمة. يُعاد إلى العمل من سجله.» For anyone else on an edit, «لإنهاء الخدمة: «إنهاء الخدمة» في سجل الموظف.» stands under it.
  - Adding with 3 chosen: «بعد الحفظ، سجّل سبب انتهاء خدمته وآخر يوم عمل من سجله.»
  - Still employed with a `termination_date`: «آخر يوم عمل مسجَّل: … » with the checkbox «مسحه: بقي من تعديل قديم». The server refuses it while a leaving is approved; its words show there.
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 7: Documents, whole checks, a walk, the review

**Files:**
- Modify: `docs/MANUAL_DASHBOARD_TEST_SCENARIOS.md` (§18.10 «End of service», from E2E-131; EFORM-024 loses the last day; the coverage map, the two routes, the permission), `alraqi-erp-system/docs/superpowers/specs/2026-12-31-end-of-service-design.md` (its status; §17 «What building the dashboard settled»: the calls above and the rulings), `alraqi-erp-system/docs/START_HERE.md`

- [ ] **Step 1: Scenarios**, one per screen and per Review Focus line, marked not executed until walked.
- [ ] **Step 2: The dashboard checks** — Expected: PASS. The backend's code is unchanged, so its suite is not run again; if the walk makes a change there, run it whole, in isolated parallel parts, with `vendor/bin/pint --test`.
- [ ] **Step 3: Walk** on a throwaway SQLite database (`.env.walk`, `APP_ENV=walk`, `php -S 127.0.0.1:8010` from `public/`, Vite on 5180), never `raqi_erp`, moving inside the app; remove `.env.walk` and the walk's settings after. Accounts: HR over the company with `hr.employees.viewSalary` and the accounts' permissions; HR over one unit with neither; المدير العام with no permission; a plain `hr.employees.view`; the administrator, on their own file. Walk:
  - a resignation sent, read by المدير العام from «الموافقات» and from the notification, refused without a reason, refused with one, recorded again, approved; its last day passed and `hr:separations-close` run by hand;
  - a transfer dated yesterday; a manager's record, by naming the next one and by leaving the post empty, the choice changed before closing; every handover line at once, and none;
  - cancelled while waiting, and after approval; decided by المدير العام while HR's cancel window is open;
  - a correction after closing; someone old completed from the page; a return with a disabled account, one with none, one whose unit was dissolved; «فترات العمل» after it; the return's unit outside the reader's;
  - the employee form: adding someone already gone, editing someone who left, a phone number saved after the service closed behind the form, the leftover last day cleared;
  - whoever is leaving, made a unit's manager and named as the next one, and their employee record deleted: the server's words each time;
  - one's own file and record by address; a record outside the unit; the page's four tabs and filters; the audit log's link; the three notifications that open the record and the two that do not; each screen at a phone's width and in dark mode.

  Mark what was walked; name what was not.
- [ ] **Step 4: Final review** of the branch against this plan, the design and the Review Focus, as the execution skill says.

---

## Left for later

The app needs nothing (design §13). Going live waits for the owner, and the backend and this dashboard go together: the old form's date and «منتهي الخدمة» are refused by the new server, and these screens need it. Before that, the migration and the seeder, then `hr.separations.manage` with `hr.employees.view` to at least two people, since nobody records their own.
