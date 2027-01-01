# Administrative requests (الطلبات الإدارية) — dashboard: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** HR follows every administrative request in its units and manages the types; whoever decides one reads all of it, the fields before and after and the files, and answers on its page.

**Architecture:** Screens in `src/sections/hr/requests/` over pure `*.js` helpers tested with `node --test`, as `src/sections/hr/separations/` is built. One request has one screen, `hr/requests/:id`, for HR, the approver and whoever sent it; its buttons are the server's. Deciding, withdrawing and reassigning use the approvals' windows and endpoints that exist.

**Tech Stack:** React 18, react-bootstrap, react-select, axios, `node --test`. No new dependency, and **no backend code**.

**Spec:** `alraqi-erp-system/docs/superpowers/specs/2026-12-31-administrative-requests-design.md`, §4, §5, §8–§10, §14 ("the design"): part 3 of §12, for what part 1 built. The contract is `alraqi-erp-system/docs/API_DOCUMENTATION.md` §24, §15.3–§15.7 and §6 ("§n" below).

**Repositories:** Tasks 1–4 in `erp-dashboard`; Task 5 also edits documents in `alraqi-erp-system`.

**Not here:** the certificate and the resignation, which the backend does not have yet (part 2): the template's choice on a type, the certificate's preview, confirming with a password, the next manager. They join these screens with part 2. Nor a form to send a request: employees ask from the app (design §10).

## Calls this plan makes (for the owner to check)

1. **This comes before part 2,** which waits for HR's wording of the certificate. The design's order was the reverse.
2. **Whoever sent a request may open it here too,** from the notification that it was approved or refused, and may withdraw it while nobody has decided, as with leave. The API document says today that the dashboard shows that notification's text alone (§6).
3. **When approving a data change is refused by the record,** the server's sentence stays on the page, not only in a passing message: the approver needs it to write the reason or to have the record corrected.
4. **A type that was used has no delete button.** It is switched off in its form; the server would do the same.
5. **The employee form stops the address at 255 characters,** as the server now does.

## Global Constraints

**Branch (prerequisite, cut only on the owner's yes).** `administrative-requests-dashboard`, from `origin/main` (`84f7786`), local. The documents of Task 5 go on a new local branch of the same name in `alraqi-erp-system`, from its `origin/main` (`903f7ff`). If either base differs, stop and ask.

**Git.** Never stage, commit or push without the owner's explicit ask; this plan has no commit step. Re-check `git status` and re-read a file before editing: another agent may edit these trees.

**Copy.** Arabic. States, labels and refusals as the server words them; a 422 beside its field. Names, texts, notes and file names are drawn as text, never as HTML. Phones, numbers and dates in `<bdi dir="ltr">`; a typed text keeps its line breaks.

**Buttons** on a request come from its `can` and its `approval`, never from a permission.

**`type.key` may be one this version does not know.** Draw what the request carries (`text`, `changes`, `attachments`), and never decide by the name.

**Requests** through `api` with `parseApiError`; no retry button on 403, 404 or 422.

**Pure helpers** import nothing that touches `import.meta`, use `.js` extensions, and never share a name with a screen up to case or extension.

**Verification** — "the dashboard checks" below: `npm test`; `npx eslint --rule 'react/prop-types: off' --ext .js,.jsx <files written or changed>`; `VITE_API_URL=https://api.example.invalid npm run build`. The three run at the same time.

## Review Focus

1. **HR changed the same field while the request waited,** or already set it to what was asked. The approver sees today's value and that it moved. Test: `what a change says` (Task 1).
2. **A field emptied, or a count of 0.** «فارغ» for nothing, and `0` drawn as a number, not as nothing. Test: `what a change says` (Task 1).
3. **A type whose unit was dissolved is renamed.** Only the name is sent, so the save is not refused over the unit. Test: `an edit sends what changed` (Task 3).
4. **The decision was taken elsewhere while the window was open.** The window closes, the server's words show, and the page is read again. Walked in Task 5.
5. **An approver hands their step to someone else and so may no longer read the request.** The page says so and does not break. Walked in Task 5.

---

### Task 1: One request, and its decision

**Files:**
- Create: `src/sections/hr/requests/requestView.js`, `requestView.test.js`, `RequestBadge.jsx`, `ChangesTable.jsx`, `RequestFiles.jsx`, `AdministrativeRequest.jsx`
- Modify: `src/data/Routingdata.jsx` (87, `hr/requests/:id`, no permission: the server decides who reads it), `src/sections/approvals/approvalView.js`, `src/redux/actions/approvalsParams.js` and `src/sections/approvals/ApprovalFilterBar.jsx` (`administrative_request` «طلب إداري»), `src/data/notificationDestinations.js`, `src/data/auditEvents.js`
- Test: `approvalView.test.js`, `approvalsParams.test.js`, `notificationDestinations.test.js`, `src/sections/system/auditFormat.test.js`

**Interfaces — Produces:**
- `changeLines(changes)` → `[{ field, label, from, to, now, ltr }]`: texts, «فارغ» for a `null` label; `now` only when `moved`, else `null`; `ltr` for the two phones. `[]` for `null`.
- `actsOf(request)` → a subset of `["approve", "reject", "reassign", "withdraw"]`, in that order: the first two by `can.decide`, `reassign` by `reassignableSteps(approval)`, `withdraw` by `can.withdraw`.
- `subjectPath({ type: "administrative_request", id })` → `hr/requests/{id}`; `refusalNeedsNote` is true for it.
- `RequestBadge({ state })`: 1 warning, 2 success, 3 danger, 4 secondary; the server's words.
- Notifications: `approval.step_pending`, `approval.step_assigned`, `request.approved` and `request.rejected` with an `administrative_request` reference → its page; without one, the full text.
- Audit: `administrative_request` «طلب إداري» → its page, its values name `hr.requests.view`; `administrative_request_type` «نوع طلب» → `hr/requests/types`, `auth.audit.view`.

- [ ] **Step 1: Write the failing tests:**

```js
const shown = (value, label = value === null ? null : String(value)) => ({ value, label });

test("what a change says", () => {
  const phone = { field: "phone", label: "الهاتف", from: shown("0933000111"), to: shown("0944000111"), now: shown("0955000111"), moved: true };
  const address = { field: "address", label: "العنوان", from: shown("دمشق"), to: shown(null), now: shown("دمشق"), moved: false };
  const wives = { field: "wives_count", label: "عدد الزوجات", from: shown(1), to: shown(0), now: null, moved: null };
  assert.deepEqual(changeLines([phone, address, wives]), [
    { field: "phone", label: "الهاتف", from: "0933000111", to: "0944000111", now: "0955000111", ltr: true },
    { field: "address", label: "العنوان", from: "دمشق", to: "فارغ", now: null, ltr: false },
    { field: "wives_count", label: "عدد الزوجات", from: "1", to: "0", now: null, ltr: false },
  ]);
  assert.equal(changeLines([{ ...phone, now: shown(null) }])[0].now, "فارغ");
  assert.deepEqual(changeLines(null), []);
});

test("what the reader may do", () => {
  const approval = { can_reassign: true, steps: [{ id: 1, status: 1 }] };
  assert.deepEqual(actsOf({ can: { decide: true, withdraw: false }, approval }), ["approve", "reject", "reassign"]);
  assert.deepEqual(actsOf({ can: { decide: false, withdraw: true }, approval: { can_reassign: false, steps: [] } }), ["withdraw"]);
  assert.deepEqual(actsOf({ can: { decide: false, withdraw: false }, approval: { can_reassign: true, steps: [{ id: 1, status: 2 }] } }), []);
  assert.deepEqual(actsOf({ can: { decide: false, withdraw: false }, approval: null }), []);
});
```

  and in the existing files: `subjectPath({ type: "administrative_request", id: 7 }, 88)` is `hr/requests/7`, and with no id `null`; `refusalNeedsNote` is true for it; the filter accepts it; the four notification types above, with and without a reference; the two audit aliases with their routes and permissions, and both in the pinned list of types.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL, the module does not exist.
- [ ] **Step 3: Implement**, on `useReport('/requests/{id}', {})`, after `SeparationRecord.jsx`.
  - At the top: the employee (`EmployeeCell`, a link to their file with `hr.employees.view`), `type.name`, the badge, «أُرسل في» and, once there is one, «قُرّر في». Title «طلب إداري». The way back is «الطلبات الإدارية» with `hr.requests.view`, else «الاعتمادات».
  - `ChangesTable`, headed «التغيير المطلوب», with the columns البيان، من، إلى. Under a line that moved, in the warning colour: «تغيّر منذ أُرسل الطلب، وهو اليوم: {now}». While `can.decide`: «الموافقة تكتب هذا في سجل الموظف.»
  - `text`, headed «نص الطلب», or «ملاحظة الموظف» when there are `changes`; left out when empty.
  - `RequestFiles`: each file's name and size; pressing one shows it in a window with `PaperFileView` at `/requests/{id}/attachments/{file}`, one window at a time. No files, no card.
  - `ApprovalChain`, headed «مسار الاعتماد»; no card for a `null` approval.
  - «موافقة» and «رفض» open `DecisionModal` (`noteRequired` for a refusal) and post to `approval.current_step_id`, the step on screen. «إعادة إسناد» is `ReassignModal`, whose refusals stay inside it. «سحب الطلب» confirms with `confirmDestructive` («تُغلق خطوات اعتماده، ويمكن إرسال طلب جديد.») and posts to §15.6.
  - After any act, and after a 403, 404, 409 or 422 on one, the request is read again. A 422 with `errors.note` stays in the window. Any other 422 on a decision closes it, and the server's sentence stands above the buttons in a `role="alert"` line until the next act.
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 2: The page «الطلبات الإدارية»

**Files:**
- Create: `src/sections/hr/requests/requestsQuery.js`, `requestsQuery.test.js`, `AdministrativeRequests.jsx`, `RequestsFilters.jsx`
- Modify: `src/data/Routingdata.jsx` (88, `hr/requests`, `hr.requests.view`), `src/data/Sidemenudata.jsx` («الطلبات الإدارية» after «إنهاء الخدمة», same permission), `src/data/permissionsCatalog.js` and its test

**Interfaces — Consumes:** `usePagedList` (its `extra.counts` and `extra.types`), `EmployeeCell`. No badge on the rows: the tab says the state. **Produces:**
- `REQUEST_TABS` = `pending` «قيد الاعتماد», `approved` «معتمدة», `rejected` «مرفوضة», `withdrawn` «مسحوبة», each with its `none`.
- `requestsQuery(get)` → `{ tab, type_id, department_id, search, page }`; `requestsSearch`, `requestsParams` (15 a page), `isFiltered`, `changed`, each as its namesake in `separationsQuery.js`.
- The catalogue: 63 names; module «الطلبات الإدارية» with `hr.requests.view` «عرض الطلبات الإدارية» and `hr.requests.types.manage` «إدارة أنواع الطلبات». The first is honoured from a scoped grant; the second is company-only.

- [ ] **Step 1: Write the failing tests:**

```js
const from = (search) => requestsQuery((key) => new URLSearchParams(search).get(key));

test("what the address may ask", () => {
  assert.equal(from("tab=cancelled").tab, "pending");
  assert.deepEqual(requestsParams(from("tab=approved&type_id=2&department_id=3&search= أحمد &page=2")),
    { state: "approved", type_id: "2", department_id: "3", search: "أحمد", page: 2, per_page: 15 });
  assert.deepEqual(requestsParams(from("type_id=x&department_id=-1&page=0")), { state: "pending", page: 1, per_page: 15 });
});

test("a tab changed keeps the filters and starts at the first page", () => {
  assert.equal(requestsSearch(changed(from("type_id=2&page=4"), { tab: "rejected" })).toString(), "tab=rejected&type_id=2");
  assert.equal(requestsSearch(from("")).toString(), "");
});

test("whether a filter may be why nothing shows", () => {
  assert.equal(isFiltered(from("tab=approved&page=2")), false);
  assert.equal(isFiltered(from("search=أحمد")), true);
});
```

  and in the catalogue's test: 63, the two labels, and `hr.requests.types.manage` alone of the two in the company-only list.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement** after `Separations.jsx` and `SeparationsFilters.jsx`.
  - Every tab shows its count: all the filters apply to all the tabs.
  - Columns: الموظف; النوع (`type.name`, as sent); التفصيل (`summary`, wrapped); «عند من» (`waiting_with` joined by «، », or «—») on «قيد الاعتماد», and «قُرّر في» on the others, «سُحب في» on «مسحوبة»; أُرسل. Dates with `formatAbsolute`.
  - Filters: الاسم أو الرقم; الوحدة وما تحتها with `departments.view`; النوع from `extra.types`.
  - A row and its «عرض» open `hr/requests/{id}`; Back returns to the same list.
  - Beside the title, «أنواع الطلبات» to `hr/requests/types` with `hr.requests.types.manage`.
  - Empty: «لا طلبات تنتظر قراراً.»، «لا طلبات معتمدة.»، «لا طلبات مرفوضة.»، «لا طلبات مسحوبة.», or with a filter «لا طلب يطابق هذا البحث.».
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 3: «أنواع الطلبات»

**Files:**
- Create: `src/sections/hr/requests/typeForm.js`, `typeForm.test.js`, `RequestTypes.jsx`, `RequestTypeFormModal.jsx`, `RouteEditor.jsx`
- Modify: `src/data/Routingdata.jsx` (89, `hr/requests/types`, `hr.requests.types.manage`; static, so it wins over `:id`), `src/data/Sidemenudata.jsx` («أنواع الطلبات» after «أنواع الإنذارات», same permission)

**Interfaces — Consumes:** `addApprover`, `moveApprover`, `removeApprover` of `documentPayload.js` (lists of `{ id, … }`). **Produces:**
- `startType(type)` → `{ name, description, route: [{ id, label }], attachment, is_active }`. An entry's `id` is `"manager"`, `"hr"` or `"unit:3"`, and its label the server's. With no type: empty strings, `[]`, `attachment: "1"`, `is_active: true`.
- `approverOptions(units)` → `[{ id, label }]`: «المدير المباشر», «مدير الموارد البشرية», then «مدير {الوحدة}» for each of `units`, the `{ value, label }` of `useResourceOptions`.
- `typeProblems(form, { builtIn })` → `{ field: message }`.
- `typeBody(form, start, { isEdit, builtIn })`: everything when adding; on an edit what changed alone, `{}` for nothing; only `description` and `is_active` for a built-in one. `route` in the short form (§24.6); an emptied explanation is `null`.
- `mayDelete(type)` → boolean: neither built in nor used.

- [ ] **Step 1: Write the failing tests:**

```js
const key = {
  id: 3, key: null, name: "طلب مفتاح", description: null,
  route: [{ kind: "unit", unit: { id: 3, name: "المشاريع" }, label: "مدير المشاريع" }, { kind: "hr", unit: null, label: "مدير الموارد البشرية" }],
  attachment: { value: 1, label: "بلا مرفقات" }, is_active: true, built_in: false, used: false, problem: null,
};
const edit = { isEdit: true, builtIn: false };

test("a new type, as it is sent", () => {
  const form = { ...startType(null), name: " طلب مفتاح ", route: [{ id: "manager" }, { id: "unit:3" }, { id: "hr" }], attachment: "2" };
  assert.deepEqual(typeBody(form, startType(null), { isEdit: false, builtIn: false }),
    { name: "طلب مفتاح", description: null, route: ["manager", { unit: 3 }, "hr"], attachment: 2, is_active: true });
});

test("an edit sends what changed", () => {
  const start = startType(key);
  assert.deepEqual(start.route.map((entry) => entry.id), ["unit:3", "hr"]);
  assert.deepEqual(typeBody(start, start, edit), {});
  // Its unit may be gone: the approvers are not sent for a new name.
  assert.deepEqual(typeBody({ ...start, name: "مفتاح" }, start, edit), { name: "مفتاح" });
  assert.deepEqual(typeBody({ ...start, route: [start.route[1], start.route[0]] }, start, edit), { route: ["hr", { unit: 3 }] });
  assert.deepEqual(typeBody({ ...start, description: "س" }, start, edit), { description: "س" });
});

test("of a built-in one, the explanation and whether it is on", () => {
  const start = startType({ ...key, key: "general", built_in: true, description: "قديم" });
  assert.deepEqual(typeBody({ ...start, name: "آخر", route: [], attachment: "3", description: " ", is_active: false }, start, { isEdit: true, builtIn: true }),
    { description: null, is_active: false });
  assert.deepEqual(typeProblems({ ...start, name: "", route: [] }, { builtIn: true }), {});
});

test("what is missing is said beside its field", () => {
  assert.deepEqual(typeProblems(startType(null), { builtIn: false }), { name: "اسم النوع مطلوب.", route: "اختر معتمداً واحداً على الأقل." });
});

test("whom a type may ask", () => {
  assert.deepEqual(approverOptions([{ value: 3, label: "المشاريع" }]).map(({ id, label }) => [id, label]),
    [["manager", "المدير المباشر"], ["hr", "مدير الموارد البشرية"], ["unit:3", "مدير المشاريع"]]);
});

test("what was used, or built in, is not deleted", () => {
  assert.deepEqual([key, { ...key, used: true }, { ...key, built_in: true }].map(mayDelete), [true, false, false]);
});
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement** after `LeaveTypes.jsx` and `LeaveTypeFormModal.jsx`.
  - The list, unpaged, in the server's order: الاسم with the explanation under it, and «أساسي» beside a built-in one; من يعتمد, numbered, with `problem` under it in the danger colour; المرفقات; الحالة «مفعَّل» or «موقوف». «تعديل» on every one, «حذف» by `mayDelete`, with the type's name in each `aria-label`. «إضافة نوع» beside the title.
  - The form: الاسم (100)، الشرح (500, «يقرؤه الموظف فوق النموذج.»)، من يعتمد، المرفقات (بلا مرفقات، اختياري، مطلوب)، مفعَّل («يظهر للموظفين في التطبيق»). For a built-in one the name, the approvers and the attachment are text, with «لا يتغيّر في الأنواع الأساسية إلا الشرح والتفعيل.»
  - `RouteEditor`: the ordered list with «أعلى», «أسفل» and «حذف», and a picker of whoever is not in it yet, disabled at three with «ثلاثة معتمدين على الأكثر.» Without `departments.view` it offers the first two alone, with «اختيار وحدة يحتاج صلاحية عرض الأقسام.» Under it: «من يعتمد طلبه بنفسه يُتخطى. وما أُرسل قبل الحفظ يبقى عند من أُرسل إليهم.»
  - Closing with something typed asks first. Nothing changed closes without a request. Refusals beside their fields; one with no field, at the foot. On success, the server's message and the list read again.
  - Deleting confirms, says the server's message whatever it did, and reads the list again; so does a refusal.
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 4: Two places that already exist

**Files:**
- Modify: `src/sections/hr/separations/separationText.js`, `separationText.test.js`, `src/sections/hr/EmployeeFormModal.jsx` (the address's `maxLength`, 1000 → 255)

**Interfaces:** `handoverLines` gains `requests` after `swaps`: «طلبات إدارية له بلا قرار», «تُغلق وحدها عند انتهاء الخدمة.», from `own_requests.requests` (§8.10). A handover list written before it has no such key, and no such line.

- [ ] **Step 1: Write the failing test:**

```js
test("administrative requests are in the handover list", () => {
  const lines = handoverLines({ ...none, own_requests: { leaves: 1, swaps: 0, requests: 2 } });
  assert.deepEqual(lines.map(({ key, value }) => [key, value]), [["leaves", "طلب واحد"], ["requests", "طلبان"]]);
  assert.deepEqual(handoverLines({ ...none, own_requests: { leaves: 0, swaps: 0 } }), []);
});
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL, one line instead of two.
- [ ] **Step 3: Implement.** A record whose address is longer than 255 opens whole; the server's words show if it is saved so.
- [ ] **Step 4: Run** the dashboard checks — Expected: PASS.

---

### Task 5: Documents, whole checks, a walk, the review

**Files:**
- Modify: `docs/MANUAL_DASHBOARD_TEST_SCENARIOS.md` (§18.11 «Administrative requests», from E2E-152; the coverage map, the three routes, the two permissions), and in `alraqi-erp-system`: `docs/API_DOCUMENTATION.md` (§6: what the dashboard opens for `request.approved` and `request.rejected`), `docs/superpowers/specs/2026-12-31-administrative-requests-design.md` (its status; §12's order; a new §15 «Settled while building the dashboard»: the calls above and the rulings), `docs/START_HERE.md`

- [ ] **Step 1: Scenarios**, one per screen and per Review Focus line, marked not executed until walked.
- [ ] **Step 2: The dashboard checks** — Expected: PASS. The backend's code is unchanged, so its suite is not run again; if the walk makes a change there, run it whole, in isolated parallel parts, with `vendor/bin/pint --test`.
- [ ] **Step 3: Walk** on a throwaway SQLite database (`.env.walk`, `APP_ENV=walk`, `php -S 127.0.0.1:8010` from `public/`, Vite on 5180), never `raqi_erp`, moving inside the app; remove `.env.walk` and the walk's settings after. Requests are sent through the API, as the app would. Accounts: HR over the company with both permissions; HR over one unit with `hr.requests.view` alone; the HR manager and a direct manager with no permission; المدير العام; an employee. Walk:
  - a general request with a PDF and an image, read by the direct manager from «الموافقات» and from the notification, approved, then refused by the HR manager without a reason and with one; the employee opens the answer;
  - a data change of every field, one of them emptied; HR changes the same phone meanwhile; approved, and the record read; one that the record now contradicts, its sentence, then refused;
  - the HR manager's own data change at المدير العام; reassigning HR's step to somebody else (refused in the window) and to المدير العام;
  - decided in another tab while the window is open; a step handed on by someone who then may not read the request; withdrawn by the employee, and withdrawn while the approver's window is open;
  - the page's four tabs, each filter and a name; a request outside the unit by address; the page with nothing in it;
  - a type added with three approvers, reordered, renamed, switched off, deleted unused; one that was used; the same name twice; one whose unit lost its manager and one whose unit was dissolved, then renamed; the two built-in ones; the form without `departments.view`;
  - names and texts with `<b>` in them; a type of a `key` this version does not know (the row edited in the database);
  - the handover list with administrative requests in it; an address of 255 characters; the audit log's two links; the role matrix with the two permissions, the second over one unit; each screen at a phone's width and in dark mode.

  Mark what was walked; name what was not.
- [ ] **Step 4: Final review** of the branch against this plan, the design and the Review Focus, by one independent reviewer, as the execution skill says.

---

## Left for later

Part 2, the certificate and the resignation, backend then these screens. The app (design §10), without which nobody can send a request. Going live waits for the owner: the backend may be deployed first, and these screens need it. Someone must then be given `hr.requests.view` and `hr.requests.types.manage`; with `departments.view` beside the second, or no unit can be chosen.
