# Documents — piece 6, the dashboard's screens: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every documents and announcements screen the design gives the dashboard. That covers the boxes, a document's page with deciding, signing and refusing, creating a document by upload or from a template, HR's sending, the template page editor, numbers and سجل الصادر, stamps, signatures, the letterhead, the administrator's stuck documents, the statistics, announcements, and the notification taps.

**Architecture:**
- **Two small backend tasks first** (in `alraqi-erp-system`). They add what the screens cannot work without, and the owner approved all of it on 2026-11-30:
  - the caller's abilities;
  - the approvers list;
  - `approval_id` on a document;
  - the «جميع المستندات» filters;
  - the statistics.

  All of it is additive and stays in the Documents module and the Me route file. The approvals engine, `ManagementChain`, leave and scheduling are not touched.
- **The rest is the dashboard** (`erp-dashboard`), in two new modules: `src/sections/documents/` and `src/sections/announcements/`. They follow the dashboard's pattern: `.jsx` screens over pure `*.js` helpers tested with `node --test`, `api` with `parseApiError`, `DataTableServer`, `StatePanel`, `confirmDestructive` and react-bootstrap modals. The caller's abilities live in a new redux slice that the sidebar reads.
- **PDFs** are shown in the browser's own viewer: an `<iframe>` on a blob URL from `fetchBlobUrl`.
- **The signature pad** is a hand-written `<canvas>`.
- **The page editor** is TipTap, the one new dependency.

**Tech Stack:**
- Backend: Laravel 12, PHP 8.2, PHPUnit, Pint.
- Dashboard: React 18, react-bootstrap, react-select, axios, redux-thunk, `node --test`.
- New dependency: **TipTap v3** (`@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, `@tiptap/extension-text-align`, `@tiptap/extension-text-style`, `@tiptap/extension-table`).

**Spec:** `alraqi-erp-system/docs/superpowers/specs/2026-11-22-documents-design.md`. It matters most in these sections:
- §5 who may do what;
- §7–§10 the workflows, templates, numbers and signatures;
- §12 announcements;
- §15.2 the dashboard's screens;
- §16 the endpoints.

The contract is `alraqi-erp-system/docs/API_DOCUMENTATION.md`: §6 for notifications, §8.6, §15.5, §20.1–§20.17 and §21. Read both with this plan. "§n" below means the API doc unless "spec §n" is written.

**Repositories:**
- Tasks 1–2 are in `alraqi-erp-system`, called "the backend", with paths relative to it.
- Tasks 3–18 are in `erp-dashboard`, called "the dashboard", with paths relative to it.
- Task 19 touches both.

## Global Constraints

**Branches.** This is the plan's prerequisite:
- the dashboard: branch `documents-dashboard`, cut from `erp-dashboard`'s `main` (`a0d1185`);
- the backend: branch `documents-dashboard-api`, cut from `main` (`ce6f6d0`, which has pieces 1–5).

The owner cuts them, or tells the executor to. If either is missing or its base differs, stop and ask.

**Git.**
- **Never commit, stage, push or create branches without the owner's explicit go-ahead.** Leave changes in the working tree.
- Another agent may edit these repos at the same time. Run `git status` and re-read a file before editing it.

**Left alone** (spec §2 and the owner):
- How the approvals engine decides, `ManagementChain`, and the leave and shift swap workflows are not changed. Every existing backend test passes unchanged.
- The backend gains only the additions in Tasks 1–2.

**Copy and messages.**
- Every label on screen is Arabic, verbatim from the API doc or from the server's `message` and `*_label`.
- The only client-worded strings are the ones this plan spells out. They are listed for the owner under "Calls" 8–10.
- Show a server state through its label (`status.label`, `filing_type.label`, `audience.label`). The option lists in `src/data/documentEnums.js` exist only for form inputs and filters, as `src/data/hrEnums.js` says of its own.

**Pure helpers** import nothing that touches `import.meta` (`redux/api`, `fileDownload`'s `fetchBlobUrl`), so `node --test` can load them.

**Requests and errors.**
- Requests go through `api` (`src/redux/api.js`, base `/api`).
- Errors go through `parseApiError` (`src/utils/apiHelpers.js`):
  - a 422 shows inside the open modal or form, with `errors[field][0]` under the field and `message` otherwise;
  - a 403, 404 or 410 on a screen's load is a `StatePanel` with the server's message;
  - a network failure is `toastNotify(message, "error")`.
- Every successful write reloads from the server, or redraws from `response.data.data`.

**Files.**
- No file is ever reached by a link.
- Files are streamed through `fetchBlobUrl` and `downloadFile` (`src/utils/fileDownload.js`), and every object URL is revoked on unmount.
- A stamp or a letterhead is shown only from its `…/image` endpoint, to the people who may manage it.
- No route serves anyone's signature image to the dashboard, and none is added.

**Confirming.**
- On the dashboard every mark is confirmed with the account's password: `confirmed_by: 2` plus `password` (spec §10.3). The marks are an approval, a rejection, «قرأت ووافقت» and a refusal.
- A deletion and a close confirm first, with `confirmDestructive({ action, subject, text })`.

**Limits** (§20.1–§20.17, §21, copied):
- **Documents:**
  - a document file is PDF, JPG or PNG, ≤ 20 MB (20480 KB);
  - supporting attachments: up to 10, each `pdf,jpg,jpeg,png,doc,docx,xls,xlsx`, ≤ 20 MB;
  - title ≤ 255; description ≤ 2000;
  - وارد and صادر are integers 1–999999999;
  - approvers: 1–10;
  - note ≤ 500; comment ≤ 2000; a refusal's reason and a close's reason are 3–500.
- **Signatures, stamps and the letterhead:**
  - a signature is a PNG ≤ 512 KB;
  - a stamp is a PNG or JPG ≤ 2 MB;
  - a letterhead image is a PNG or JPG ≤ 2 MB.
- **Templates:**
  - name ≤ 150; description ≤ 1000;
  - prefix matches `^[A-Z]{2,10}$`;
  - 0–50 fields, each key matching `^[a-z][a-z0-9_]{0,49}$`, each label 1–100;
  - a select has 1–50 options, each ≤ 100;
  - a table has 1–10 columns;
  - the page is ≤ 200 KB (204800 bytes);
  - a category name is ≤ 100 and its sort is 0–65535.
- **Announcements:**
  - title ≤ 150; text ≤ 5000;
  - up to 10 attachments, each `pdf, jpg, jpeg, png, webp, gif, doc, docx, xls, xlsx, ppt, pptx, txt`, ≤ 20 MB.

**Who.**
- The three administrator-only acts are gated on `abilities.is_system_admin` from Task 1, never on a permission: stamps, deleting a signature, and the attention list with close and reassign.
- `documents.view` and `documents.templates.manage` are permissions.
- The server stays the check. The dashboard only hides what would be refused.

**In the browser.**
- Navigate inside the app. A full reload signs the owner out.
- After touching a file, confirm Vite served the new version before judging a screen.

**Verification.**
- The dashboard: `npm test`, `npm run lint`, `npm run build`.
- The backend: `php artisan test`, `vendor/bin/pint --test`.

## Review Focus

1. **`export_number` is sent only when the creator typed one.** It is never sent as the suggested `next`. A number sent as typed is refused if another manager took it, and one sent from the suggestion would silently claim a number the creator never chose (§20.16). The test is `exportNumberToSend` in Task 10.
2. **After a 428, exactly the same decision or answer is sent once more**, after the pad saves: same `decision`, `note`, `reason` and `password`. Cancelling the pad sends nothing. A second 428 is shown, not retried in a loop. The test is `sendWithSignature` in Task 4.
3. **`field_values` reaches the server as one object**, a table's rows as objects keyed by column key, through multipart when there are attachments. A flat or array-shaped encoding is read as «بيانات المستند غير صالحة.» or as a wrong table. The tests are `toFieldValues` and `appendFormData` in Task 9.
4. **A chip whose field was renamed or deleted** makes the save refuse the whole page. The editor names those chips before saving, so the administrator is not left with only the server's 422. The test is `unknownChips` in Task 12.
5. **A stale screen after another tab or person acted.** Examples: a decision already recorded, a document deleted or closed, a signature taken. Any 403, 404, 409, 410 or 422 on a write re-reads the document, so its buttons match the server. The test is `rereadAfter` in Task 7.

---

### Task 1 (backend): the caller's abilities and the approvers list

**Files:**
- Create: `app/Modules/Documents/Controllers/DocumentAbilitiesController.php`, `app/Modules/Documents/Controllers/ApproverController.php`, `app/Modules/Documents/Requests/ApproversIndexRequest.php`
- Modify: `app/Modules/Me/routes.php`, `app/Modules/Documents/routes.php` (declare `/approvers` with the other static paths, before `/{document}`)
- Test: `tests/Feature/Documents/DocumentAbilitiesTest.php`, `tests/Feature/Documents/ApproversListTest.php`
- Docs: `docs/API_DOCUMENTATION.md`: a new §20.18 «The dashboard's support» (abilities, approvers); §10 quick reference

**Interfaces:**
- Produces `GET /api/me/documents-abilities`. It is auth only and always answers 200:
  ```json
  { "data": {
      "creates_documents": true,
      "unit": { "id": 3, "name": "…" },
      "register": { "id": 2, "name": "إدارة المالية" },
      "reads_register": false,
      "sends_to_employees": false,
      "sends_announcements": false,
      "is_system_admin": false } }
  ```
  The fields:
  - `unit` is `UnitManagers::unitOf($employee)`.
  - `creates_documents` is `unit !== null`.
  - `register` is `UnitManagers::registerOf($unit)` when there is a unit, else null.
  - `reads_register` is `unit.id === register.id`: the إدارة's own manager, or المدير العام (§20.16's "who").
  - `sends_to_employees` is `HrSenders::isSender`.
  - `sends_announcements` is `Gate::allows('announcements.send')`.
  - `is_system_admin` is `$user->isSuperAdmin()`.

  An account with no employee gets `unit`, `register` null and the three employee abilities false.
- Produces `GET /api/documents/approvers?search=&page=&per_page=`. It lists the employees `DocumentCreation::checkApprovers` would accept for this caller:
  - not deleted;
  - `EmployeeStatus::Active`;
  - the manager of a non-deleted, **active** unit (the same rule as `UnitManagers::unitOf`; the root counts whatever its flag);
  - not the caller;
  - not `UnitManagers::generalManager()`.

  The list is ordered by `first_name`, then `id`, and paginated like every list. `search` (≤ 200) goes through `SearchTerm` over the name parts and `employee_number`. Each row is `{ "id", "full_name", "employee_number", "unit": { "id", "name" } }`.

  The refusals are the same as `GET /api/documents/numbers/next`:
  - an account with no employee: 403 «لا يوجد موظف مرتبط بهذا الحساب.»;
  - a caller who manages no active unit: 403 «لا يُنشئ المستندات إلا مدير وحدة تنظيمية.».

  The 422 is «نص البحث لا يزيد على 200 حرف.».

- [ ] **Step 1: Prerequisite.** `git -C . status`: on `documents-dashboard-api`, clean, `git merge-base HEAD main` is `ce6f6d0…`. If not, stop and ask.
- [ ] **Step 2: Write the failing tests.** Build the tree as `tests/Feature/Documents/UnitManagersTest.php` does.
  - `DocumentAbilitiesTest`:
    - `test_a_section_manager_creates_and_reads_no_register`: `creates_documents` true, `unit` the section, `register` the division, `reads_register` false.
    - `test_a_division_manager_reads_his_own_register`: `register.id === unit.id`, `reads_register` true.
    - `test_the_hr_units_manager_sends_to_employees_and_announcements`.
    - `test_a_manager_under_hr_sends_documents_not_announcements`.
    - `test_the_administrator_with_no_employee`: `is_system_admin` true, `sends_announcements` true, `creates_documents` false, `unit` null.
    - `test_a_manager_of_an_inactive_unit_creates_nothing`.
    - `test_a_plain_employee_has_no_ability`: everything false or null.
  - `ApproversListTest`:
    - `test_lists_managers_of_active_units_with_their_unit`;
    - `test_leaves_out_the_caller_and_the_general_manager`;
    - `test_leaves_out_an_inactive_units_manager`, `test_leaves_out_a_deleted_employee`, `test_leaves_out_a_manager_not_on_the_job` (status Terminated);
    - `test_search_by_name_part_or_number`;
    - `test_a_non_manager_is_refused`: 403 with the copy above;
    - `test_an_account_with_no_employee_is_refused`;
    - `test_the_list_matches_what_creation_accepts`: every listed id, sent as `approvers[]` to `POST /api/documents`, passes the route check. Use a fake upload as `CreateDocumentTest` does.
- [ ] **Step 3: Run them to see them fail.** `php artisan test --filter='DocumentAbilitiesTest|ApproversListTest'` gives FAIL with 404s.
- [ ] **Step 4: Implement** the two controllers, the request and the two routes as in Interfaces. The abilities controller is invokable. Reuse `UnitManagers`, `HrSenders` and the `announcements.send` gate; write no second copy of their rules.
- [ ] **Step 5: Run.** The filter gives PASS. Then `php artisan test` is all green with the count recorded, and `vendor/bin/pint --test` is clean.
- [ ] **Step 6: Docs.** Write §20.18 «The dashboard's support»: both endpoints with their shapes, refusals and the rule that the server stays the check. Add both to §10's quick reference.
- [ ] **Step 7: Stop.** Nothing staged; commit only with the owner's go-ahead.

---

### Task 2 (backend): `approval_id`, the «جميع المستندات» filters, the statistics

**Files:**
- Modify: `app/Modules/Documents/Resources/DocumentResource.php`, `app/Modules/Documents/Requests/DocumentsIndexRequest.php`, `app/Modules/Documents/Controllers/DocumentController.php` (`index`)
- Create: `app/Modules/Documents/Services/DocumentStatistics.php`, `app/Modules/Documents/Controllers/DocumentStatisticsController.php`
- Modify: `app/Modules/Documents/routes.php` (`GET /statistics`, before `/{document}`)
- Test: `tests/Feature/Documents/DocumentListsTest.php` (add), `tests/Feature/Documents/DocumentStatisticsTest.php`
- Docs: `docs/API_DOCUMENTATION.md` §20.7, §20.8, §20.18; `postman/Alraqi-ERP.postman_collection.json` (a folder "Documents - dashboard support" with the five requests of Tasks 1–2, TAB formatting kept)

**Interfaces:**
- **`approval_id`.** `DocumentResource` gains `'approval_id' => $this->approval?->id`, after `steps`. It is null for a document to an employee.
- **The filters.** `DocumentsIndexRequest` gains six filters, accepted on every box and meant for `all`:

  | Filter | Rule | 422 |
  |---|---|---|
  | `kind` | `1` or `2` | «نوع المستند غير صالح.» |
  | `unit_id` | integer ≥ 1; the creator's unit is that unit or any under it (`Department::subtreeIds`) | «الوحدة المختارة غير صالحة.» |
  | `creator_id` | integer ≥ 1 | «المنشئ المختار غير صالح.» |
  | `template_id` | integer ≥ 1 | «القالب المختار غير صالح.» |
  | `created_from`, `created_to` | `Y-m-d`; Damascus days, inclusive (`created_at` between the start of `from` and the end of `to` in `Asia/Damascus`) | «تاريخ البداية غير صالح.» · «تاريخ النهاية غير صالح.» · «تاريخ النهاية يجب أن يكون بعد تاريخ البداية أو مساوياً له.» |

  An unknown id narrows the list to nobody; it is not a 422. The request gains `filters(): array`, and `index` applies it after `status` and `search`.
- **The statistics.** `GET /api/documents/statistics` needs `documents.view`; without it the answer is 403 «لا تملك صلاحية عرض جميع المستندات.» (reuse `ViewAllDocumentsForbiddenException`).

  ```json
  { "data": {
      "total": 80,
      "by_status": [ { "value": 1, "label": "قيد الاعتماد", "count": 12 } ],
      "by_month": [ { "month": "2026-11", "created": 9 } ],
      "latest": [ "<document §20.8>" ] } }
  ```

  The fields:
  - `by_status` has all seven `DocumentStatus` cases in value order, zeros included.
  - `by_month` has the last 12 months of Damascus time, oldest first, the current month last, zero months included.
  - `latest` has the 10 newest documents, rendered with `DocumentResource::RELATIONS`.

  Deleted documents count nowhere. `DocumentStatistics::summary(CarbonImmutable $now): array` does the counting, with `$now` injected so the months test is fixed.

- [ ] **Step 1: Write the failing tests.**
  - In `DocumentListsTest`:
    - `test_a_document_carries_its_approval_id`: the shown document's `approval_id` equals `$document->approval->id`.
    - `test_a_document_to_an_employee_has_no_approval_id`.
    - `test_all_box_filters_by_kind`.
    - `test_all_box_filters_by_unit_and_its_sub_units`: a division A, a section A1 under it and a division B; `unit_id={A}` lists A's and A1's documents, not B's.
    - `test_all_box_filters_by_creator_and_template`.
    - `test_all_box_filters_by_damascus_day`: a document created at `2026-11-29T22:30:00Z` (already the 30th in Damascus) is listed for `created_from=2026-11-30&created_to=2026-11-30`, not for `created_to=2026-11-29`.
    - `test_an_inverted_window_is_refused`: the 422 copy above.
    - `test_an_unknown_unit_lists_nothing`.
  - `DocumentStatisticsTest`:
    - `test_counts_by_status_with_zeros`;
    - `test_a_deleted_document_counts_nowhere`;
    - `test_twelve_months_oldest_first_in_damascus_time`, with `$now` 2026-11-30 and a document at `2026-10-31T22:00:00Z` counted in `2026-11`;
    - `test_latest_is_the_ten_newest`;
    - `test_without_documents_view_is_refused`.
- [ ] **Step 2: Run them to see them fail.** `php artisan test --filter='DocumentListsTest|DocumentStatisticsTest'`.
- [ ] **Step 3: Implement** as in Interfaces.
- [ ] **Step 4: Run** the filter, then `php artisan test` (all green; the existing list tests unchanged) and `vendor/bin/pint --test`.
- [ ] **Step 5: Docs and Postman.**
  - §20.7: the six filters and their copy.
  - §20.8: `approval_id`, and what §15.5's reassign takes from it.
  - §20.18: the statistics.
  - Postman: the folder with the five requests. Validate the JSON (`python -m json.tool`).
- [ ] **Step 6: Stop.** Nothing staged.

---

### Task 3: groundwork — permissions, enums, the caller's abilities, menu gating

**Files:**
- Modify: `src/data/permissionsCatalog.js`, `src/data/permissionsCatalog.test.js`
- Create: `src/data/documentEnums.js`
- Create: `src/data/menuAbilities.js`, `src/data/menuAbilities.test.js`
- Create: `src/redux/actions/documentAbilitiesActions.jsx`, `src/redux/redurcers/documentAbilitiesReducer.jsx`
- Modify: `src/redux/Store.jsx` (`documentAbilities`), `src/redux/actions/authActions.jsx` (dispatch `loadDocumentAbilities()` right after each `LOGIN_SUCCESS` dispatch)
- Modify: `src/components/Menuloop.jsx`, `src/components/Sidebar.jsx` (filter children and links with `abilityAllows`)
- Modify: `src/data/Sidemenudata.jsx`: two groups, «المستندات» (icon `ri-file-text-line`) after «الاعتمادات», and «الإعلانات» (icon `ri-megaphone-line`) after it. Both have `requiredPermissions: []` and **no children yet**; each later task adds its own children. Menuloop already hides a group with no reachable child.

**Interfaces:**
- **The catalogue** gains a group `{ module: "المستندات", key: "documents", permissions: [ { name: "documents.view", label: "عرض جميع المستندات" }, { name: "documents.templates.manage", label: "إدارة قوالب المستندات" } ] }` (the seeder's labels). Neither is in `HONOURED_FROM_SCOPED_GRANT`.
- **`documentEnums.js`** (pure), for inputs only:
  - `DOCUMENT_STATUS_OPTIONS`: `1` قيد الاعتماد · `2` معتمد · `3` مرفوض · `4` بانتظار التوقيع · `5` موقّع · `6` مرفوض من الموظف · `7` لم يُستكمل.
  - `FILING_TYPE_OPTIONS`: `7` عقد العمل · `9` قرار تعيين · `10` قرار ترقية · `11` شهادة عمل · `12` إنذار · `8` أخرى.
  - `KIND_OPTIONS`: `1` «بين المدراء», `2` «إلى موظف».
  - `FIELD_TYPE_OPTIONS`: `text` «نص», `textarea` «نص طويل», `number` «رقم», `date` «تاريخ», `select` «قائمة اختيار», `table` «جدول».
  - `AUDIENCE_OPTIONS`: `1` الجميع · `2` المدراء · `3` وحدة.
  - `LAYOUT_OPTIONS`: `purchase_request` «طلب شراء».
  - `CONFIRMED_BY_PASSWORD = 2`, `DRAWN_ON_DASHBOARD = 2`, `MAX_UPLOAD_BYTES = 20 * 1024 * 1024`.
- **`menuAbilities.js`** (pure):
  - `abilityAllows(item, abilities) -> boolean`.
  - With no `requiresAbility` it is `true`.
  - `requiresAbility` is one key or a list. It passes when **any** key is true in `abilities`.
  - The special key `"documents.view"` is passed in as `abilities.views_all` by the caller, so the register menu can say "the register's own manager or `documents.view`".
  - `abilities` null (still loading) means `false`.
- **The slice.** State is `{ data: null | <abilities>, loading, error }`:
  - `DOCUMENT_ABILITIES_START`, `_SUCCESS`, `_FAILURE`;
  - reset on `LOGOUT_SUCCESS`.

  `loadDocumentAbilities()` makes `GET /me/documents-abilities`.

  Screens read `useSelector((s) => s.documentAbilities.data)`. A screen gated on an ability shows a `StatePanel` while it loads, then the server's own refusal if the user goes there anyway.

- [ ] **Step 1: Prerequisite.** In the dashboard: on `documents-dashboard` from `main` (`a0d1185`), clean. If not, stop and ask.
- [ ] **Step 2: Write the failing tests.**
  - `permissionsCatalog.test.js`:
    - `ALL_PERMISSION_NAMES` includes both new names;
    - `permissionLabel("documents.view") === "عرض جميع المستندات"`;
    - `companyOnlyPermissions(["documents.view"])` deep-equals `["documents.view"]`.
  - `menuAbilities.test.js`:
    - `abilityAllows({}, null) === true`;
    - `abilityAllows({requiresAbility:"is_system_admin"}, null) === false`;
    - `…, {is_system_admin:false}) === false`;
    - `…, {is_system_admin:true}) === true`;
    - `abilityAllows({requiresAbility:["reads_register","views_all"]}, {reads_register:false, views_all:true}) === true`.
- [ ] **Step 3: Run** `npm test` and expect FAIL.
- [ ] **Step 4: Implement** as in Interfaces.
  - Menuloop: a child shows when `hasPermission(...) && abilityAllows(child, menuAbilities)`, where `menuAbilities = { ...abilities, views_all: hasPermission(permissions, "documents.view") }`.
  - Sidebar applies the same to top-level links.
  - An item with `requiresEmployee` keeps `showsMyLeave(user)`.
- [ ] **Step 5: Run** `npm test`, `npm run lint`, `npm run build`, all passing.
- [ ] **Step 6: Check in the browser** with the backend of Tasks 1–2 running. Sign in as a section manager: the network tab shows one `GET /me/documents-abilities`. Sign out and in as another user: it is read again and the old one is gone.
- [ ] **Step 7: Stop.** Nothing staged.

---

### Task 4: the signing pieces — confirmation, the pad, the 428 retry, the PDF viewer

**Files:**
- Create: `src/sections/documents/signing.js`, `src/sections/documents/signing.test.js`
- Create: `src/sections/documents/ConfirmMarkModal.jsx`, `src/sections/documents/SignaturePadModal.jsx`, `src/sections/documents/PdfViewer.jsx`, `src/sections/documents/useSignatureRetry.js`

**Interfaces:**
- **`signing.js`** (pure):
  - **The bodies.**
    - `toDecisionBody({ decision, note, password }) -> { decision, note?, confirmed_by: 2, password }`: `note` is trimmed and the key is left out when empty.
    - `toSignBody({ password }) -> { confirmed_by: 2, password }`.
    - `toRefuseBody({ reason, password }) -> { reason: trimmed, confirmed_by: 2, password }`.
  - **Client checks** (refusals the server would give, in its words):
    - `markProblems(mode, { note, reason, password }) -> { [field]: [message] }`;
    - with no password: `password` «كلمة المرور مطلوبة للتأكيد.»;
    - in `refuse`, a reason outside 3–500: `reason` «سبب الرفض مطلوب، من 3 إلى 500 حرف.»;
    - in `approve` or `reject`, a note over 500: `note` «الملاحظة لا تزيد على 500 حرف.».
  - **`sendWithSignature(send, drawSignature) -> Promise<{ done: true, response } | { cancelled: true }>`:**
    - It calls `send()`.
    - If that rejects with a parsed error whose `status === 428`, it awaits `drawSignature()`. That resolves `true` when a signature was saved, `false` when the pad was cancelled.
    - On `true` it calls `send()` exactly once more and returns or throws its result. On `false` it returns `{ cancelled: true }`.
    - Any other error, or a second 428, is thrown as is. `send` rejects with `parseApiError(e)`-shaped objects.
  - **`signatureFileProblem({ type, size }) -> string | null`:**
    - not `image/png`, or `size > 512 * 1024`: «التوقيع يجب أن يكون صورة PNG لا يتجاوز حجمها 512 كيلوبايت.»;
    - `size === 0`: «ارسم توقيعك أولاً.».
- **`<ConfirmMarkModal show mode="approve"|"reject"|"sign"|"refuse" onHide onSubmit />`.**
  - Titles: «الموافقة على المستند», «رفض المستند», «قرأت ووافقت», «رفض المستند».
  - Fields: a note (optional, approve and reject), a reason (required, refuse), and the password (required, `type="password"`, `autoComplete="current-password"`).
  - Under the password field: «للتأكيد أدخل كلمة مرور حسابك.»
  - `onSubmit({ note, reason, password })` rejects with the parsed error. The modal shows `errors` under each field and `message` above the buttons, and keeps its input. Its shape follows `DecisionModal`.
- **`<SignaturePadModal show onHide onSaved />`.**
  - It holds a 600 × 200 transparent `<canvas>` drawn with pointer events (mouse, pen and touch; `touch-action: none`), and «مسح» / «حفظ التوقيع».
  - The text above it: «يُرسم التوقيع مرة واحدة ولا يمكن تغييره بعد حفظه. لحذفه راجع مدير النظام.»
  - Save: `canvas.toBlob(…, "image/png")`, then `signatureFileProblem`, then `POST /me/signature` as multipart with `signature` and `drawn_on: 2`.
  - On 201 it calls `onSaved()`.
  - On 409, a signature already exists: show the message and call `onSaved()`, since the resend will then pass.
  - It tracks "has ink" from the pointer strokes, not by reading pixels.
- **`useSignatureRetry() -> { run(request) -> Promise, padProps }`.** `run` passes `sendWithSignature` a `send = () => request().catch((e) => { throw parseApiError(e); })`, so a caller hands it the plain axios call. `drawSignature` opens the pad and resolves on `onSaved` (true) or `onHide` (false). Spread `padProps` onto `<SignaturePadModal />`.
- **`<PdfViewer path title />`.**
  - It calls `fetchBlobUrl(path)` on mount and on a `path` or `version` change.
  - It shows `<iframe title={title} src={url} style={{ width: "100%", height: "75vh", border: 0 }} />`, with a «تنزيل» button (`downloadFile(path, \`${title}.pdf\`)`).
  - A failure shows a `StatePanel` with the error and a retry. It revokes the URL on unmount.

- [ ] **Step 1: Write the failing tests** in `signing.test.js`:
  - **Bodies.**
    - `toDecisionBody({decision:"approve", note:"  ", password:"x"})` deep-equals `{decision:"approve", confirmed_by:2, password:"x"}`;
    - with `note:" تم "` the body carries `note:"تم"`;
    - `toRefuseBody({reason:" بيانات خاطئة ", password:"p"}).reason === "بيانات خاطئة"`.
  - **Checks.**
    - `markProblems("refuse", {reason:"ab", password:"p"})` has `reason`;
    - `markProblems("sign", {password:""})` has `password`;
    - `markProblems("approve", {note:"x".repeat(501), password:"p"})` has `note`.
  - **The retry.** `sendWithSignature`, with `send` as a counting fake:
    - it resolves first try: one call, `{done:true}`;
    - it rejects `{status:428}` then resolves, and `drawSignature` resolves `true`: two calls;
    - with `drawSignature` resolving `false`: one call, `{cancelled:true}`;
    - it rejects `{status:428}` twice: it throws the second error and `send` ran twice;
    - it rejects `{status:422}`: it throws and `drawSignature` never ran.
  - **The file.**
    - `signatureFileProblem({type:"image/png", size:600*1024})` gives the 512 KB copy;
    - `{type:"image/png", size:1000}` gives `null`.
- [ ] **Step 2: Run** `npm test` and expect FAIL.
- [ ] **Step 3: Implement** `signing.js`, then the three components and the hook as in Interfaces.
- [ ] **Step 4: Run** `npm test`, `npm run lint`, `npm run build`. The components are exercised in the browser in Task 7.
- [ ] **Step 5: Stop.** Nothing staged.

---

### Task 5: the boxes — الواردة, الصادرة, مستنداتي, جميع المستندات

**Files:**
- Create: `src/sections/documents/documentFilters.js`, `documentFilters.test.js`
- Create: `src/sections/documents/DocumentBoxes.jsx`, `src/sections/documents/DocumentFilterBar.jsx`
- Modify: `src/data/Routingdata.jsx`: route `documents/box/:box` with `requiredPermissions: []` (the screen refuses `all` without `documents.view` through the server's 403)
- Modify: `src/data/Sidemenudata.jsx`, children of «المستندات»:
  - «الواردة», «الصادرة», «مستنداتي» → `documents/box/incoming|outgoing|mine`, each with `requiresEmployee: true`;
  - «جميع المستندات» → `documents/box/all`, `["documents.view"]`.

**Interfaces:**
- **`documentFilters.js`** (pure):
  - `BOXES = ["incoming","outgoing","mine","all"]`; `BOX_TITLES = { incoming: "الواردة", outgoing: "الصادرة", mine: "مستنداتي", all: "جميع المستندات" }`.
  - `statusOptionsFor(box)`: the `DOCUMENT_STATUS_OPTIONS` values a box can hold:
    - incoming `[1,2,3,7]`;
    - mine `[4,5,6]`;
    - outgoing and all `[1..7]`.
  - `defaultDocumentFilters() -> { status: "", search: "", kind: "", unit_id: "", creator_id: "", template_id: "", created_from: "", created_to: "" }`.
  - `documentFiltersFromSearch(get, box)`:
    - `status` is kept only when in `statusOptionsFor(box)`;
    - `search` is cut at 200;
    - the five `all` filters are read only for `box === "all"`;
    - ids pass through `isPositiveId` (`src/utils/filterValues.js`);
    - `created_from` and `created_to` are kept together only when both are real dates and in order; one date alone is kept.
  - `toDocumentParams(box, f, page, perPage) -> object`: `box`, `page` and `per_page`, plus every non-empty filter.
- **`<DocumentBoxes />`** reads `:box`. An unknown box shows `StatePanel` «صندوق المستندات غير صالح.».
  - It calls `GET /documents` with `toDocumentParams`. Filters are kept in the URL (`useSearchParams`) and the list is a `DataTableServer`.
  - Columns:
    - «العنوان», with a «دورك» badge when `row.can.decide`, and on `mine` a «بانتظار توقيعك» badge when `row.can.answer`;
    - «الحالة» (`status.label`);
    - «من»: `creator.full_name` · `creator_unit.name`;
    - on `outgoing`, «إلى» for a `kind` 2 row: `recipient.full_name`;
    - «رقم الصادر», «المرجع», «رقم الوارد»;
    - «التاريخ» (`formatAbsolute(created_at)`).
  - A row opens `documents/{id}`.
- **`<DocumentFilterBar box filters onChange />`.**
  - Every box gets a status select and a search box. The search placeholder: «ابحث بالعنوان أو المرجع أو رقم الصادر أو الوارد».
  - On `all` it adds:
    - «النوع» (`KIND_OPTIONS`);
    - «الوحدة», from `useResourceOptions("/departments", …)` with `departments.view`; hidden without it;
    - «المنشئ» (`EmployeePicker`);
    - «القالب», from `GET /documents/templates?status=all&per_page=100` through `fetchAllPages`;
    - «من تاريخ» / «إلى تاريخ».

- [ ] **Step 1: Write the failing tests:**
  - `statusOptionsFor("mine")` deep-equals `[4,5,6]`;
  - `documentFiltersFromSearch` drops `status=1` on `mine`, keeps it on `incoming`, ignores `unit_id=5` on `incoming` and keeps it on `all`, drops `unit_id=0`, and cuts a 250-character search to 200;
  - `created_from=2026-11-30&created_to=2026-11-01` drops both;
  - `toDocumentParams("all", {...defaultDocumentFilters(), status:"7"}, 2, 15)` deep-equals `{box:"all", page:2, per_page:15, status:"7"}`.
- [ ] **Step 2: Run** `npm test` and expect FAIL.
- [ ] **Step 3: Implement** the helpers, the screen, the bar, the route and the menu.
- [ ] **Step 4: Run** `npm test`, `npm run lint`, `npm run build`.
- [ ] **Step 5: Check in the browser.**
  - As an approver with two pending documents, one at their turn: الواردة lists the one at their turn first, with «دورك».
  - The search `RE-2026` finds a template document by reference.
  - As a user without `documents.view`, «جميع المستندات» is not in the menu, and the typed URL shows «لا تملك صلاحية عرض جميع المستندات.».
  - As an administrator, «جميع المستندات» filtered by a division lists its sections' documents.
- [ ] **Step 6: Stop.** Nothing staged.

---

### Task 6: the statistics

**Files:**
- Create: `src/sections/documents/statisticsView.js`, `statisticsView.test.js`, `src/sections/documents/DocumentStatistics.jsx`
- Modify: `src/data/Routingdata.jsx` (`documents/statistics`, `["documents.view"]`), `src/data/Sidemenudata.jsx` (child «إحصاءات المستندات», `["documents.view"]`)

**Interfaces:**
- **`statisticsView.js`** (pure):
  - `monthLabel("2026-11") === "11/2026"`;
  - `barWidths(byMonth) -> number[]`: each `created` as a percentage of the largest, with `0` when all are zero and never `NaN`.
- **`<DocumentStatistics />`** calls `GET /documents/statistics`:
  - a row of counters: «المجموع», then one per `by_status` entry with `label` and `count`. Each counter links to `documents/box/all?status={value}`;
  - a table «النشاط الشهري»: «الشهر», «المستندات المنشأة», and a CSS bar (`barWidths`). No chart library;
  - «أحدث المستندات»: the `latest` rows in the boxes' columns, each opening the document.

- [ ] **Step 1: Write the failing tests:**
  - `barWidths([{created:0},{created:0}])` deep-equals `[0,0]`;
  - `barWidths([{created:5},{created:10}])` deep-equals `[50,100]`;
  - `monthLabel("2026-01") === "1/2026"`.
- [ ] **Step 2: Run** `npm test` and expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`, `npm run lint`, `npm run build`.
- [ ] **Step 5: Check in the browser:** the counters add up to «المجموع»; clicking «لم يُستكمل» opens the all box filtered to `7`.
- [ ] **Step 6: Stop.** Nothing staged.

---

### Task 7: a document's page

**Files:**
- Create: `src/sections/documents/documentView.js`, `documentView.test.js`
- Create: `src/sections/documents/DocumentPage.jsx`, `src/sections/documents/DocumentSteps.jsx`, `src/sections/documents/DocumentComments.jsx`, `src/sections/documents/DocumentDetails.jsx`
- Modify: `src/data/Routingdata.jsx` (`documents/:id`, `requiredPermissions: []`: admission is the server's)

**Interfaces:**
- **`documentView.js`** (pure):
  - `rereadAfter(status) -> boolean`: true for `403, 404, 409, 410, 422`; false for `0` (network) and `500`.
  - `pageActions(document, abilities) -> { decide, sign, refuse, delete, close, reassign, comment }`:
    - `decide` is `document.can.decide`;
    - `sign` and `refuse` are `document.can.answer`;
    - `delete` is `document.can.delete`;
    - `comment` is `document.can.comment`;
    - `close` is `abilities?.is_system_admin && document.status.value === 1`;
    - `reassign` is `abilities?.is_system_admin && document.status.value === 1 && document.approval_id != null && document.steps.some(pending)`.
  - `stepRows(document)`: `document.steps` sorted by `order`, each `{ id, order, approver: full_name | "—", status: status.label, decisive, note, acted_at }`. The decisive row is labelled «القرار الأخير — المدير العام».
  - `detailRows(document) -> [label, value][]`, leaving out null values and in this order:
    - «الحالة»;
    - «المنشئ» (name · unit);
    - «تاريخ الإنشاء»;
    - «رقم الوارد», «رقم الصادر», «المرجع»;
    - «القالب» (`name` (الإصدار `version`));
    - «المستلم», «نوع الحفظ» (`filing_type.label`);
    - «تاريخ الإرسال», «تاريخ التوقيع», «تاريخ الرفض», «سبب الرفض»;
    - «تاريخ القرار»;
    - «سبب الإغلاق» (`closed_reason`).

    Dates go through `formatAbsolute`.
- **`<DocumentPage />`** calls `GET /documents/{id}`. A 403, 404 or 410 shows a `StatePanel` with the server's message; a 410 reads «حُذف هذا المستند.».
  - Layout:
    - the title and status;
    - `<PdfViewer path={\`/documents/${id}/file\`} title={document.title} />`, keyed on the document's `status.value` plus `has_printed_copy`, so a new mark refetches it;
    - `DocumentDetails`;
    - the description;
    - `DocumentSteps` for `kind` 1. Its heading is «مسار الاعتماد», and a note says the stamp and signature cards are printed on the PDF;
    - the attachments («المرفقات»): `original_name` and size, «تنزيل» through `downloadFile(\`/documents/${id}/attachments/${a.id}\`, a.original_name)`;
    - `DocumentComments` when `pageActions.comment`.
  - Buttons from `pageActions`:
    - «موافقة» and «رفض»: `ConfirmMarkModal`, then `run(() => api.post(\`/documents/${id}/decision\`, toDecisionBody(...)))` through `useSignatureRetry`;
    - «قرأت ووافقت» and «رفض» (recipient): the same, to `/sign` and `/refuse`;
    - «حذف»: `confirmDestructive({ action: "حذف المستند", subject: document.title, text: "يُحذف المستند من جميع القوائم، ويبقى رقم الصادر محجوزاً." })`, then `DELETE`, then navigate to the box it came from (`location.state?.from` or `documents/box/outgoing`).
  - On success: toast `message`, redraw from `response.data.data`.
  - On an error: when `rereadAfter(status)`, re-read the document; the toast shows `message`, and a field error stays in the modal.
- **`<DocumentComments documentId />`** calls `GET /documents/{id}/comments`, oldest first, each with the author's `full_name` or «—» and `formatAbsolute(created_at)`. Under the list sit a textarea (≤ 2000) and «إضافة تعليق», then `POST`, then a re-read of the list.

- [ ] **Step 1: Write the failing tests:**
  - `rereadAfter(410) === true`, `rereadAfter(422) === true`, `rereadAfter(0) === false`, `rereadAfter(500) === false`;
  - `pageActions`:
    - a recipient's awaiting document (`can.answer` true) gives `sign` and `refuse` and no `comment`;
    - an administrator's pending document with `approval_id: 17` and one pending step gives `close` and `reassign`;
    - the same with `approval_id: null` gives `close` without `reassign`;
    - a closed document (`status.value` 7) gives neither;
  - `stepRows` orders `[{order:2},{order:1}]` ascending and labels the decisive row;
  - `detailRows` leaves out a null `reference`.
- [ ] **Step 2: Run** `npm test` and expect FAIL.
- [ ] **Step 3: Implement** the helpers, then the page and its parts.
- [ ] **Step 4: Run** `npm test`, `npm run lint`, `npm run build`.
- [ ] **Step 5: Check in the browser**, with a document seeded through the dashboard once Task 10 is done or through the API now:
  - **A first decision.** An approver with no drawn signature approves with their password. The pad opens; after «حفظ التوقيع» the decision goes through once. The PDF reloads with the card, and the step reads «موافقة».
  - **A second tab.** Approving again from a second tab shows «ليس دورك في اعتماد هذا الطلب.», and the buttons disappear after the re-read.
  - **A wrong password** shows «كلمة المرور غير صحيحة.» inside the modal.
  - **A missing stamp.** A manager whose unit has no stamp sees «لم يُرفع الختم الرسمي لوحدتك «…» بعد…».
  - **The recipient.** They sign «قرأت ووافقت»: the status reads «موقّع» and no comments section shows. A refusal with a two-letter reason is refused in the modal.
  - **Deleting.** The creator deletes before any decision. The page's old URL then shows «حُذف هذا المستند.».
- [ ] **Step 6: Stop.** Nothing staged.

---

### Task 8: stuck documents — the attention list, reassigning, closing

**Files:**
- Create: `src/sections/documents/attentionView.js`, `attentionView.test.js`
- Create: `src/sections/documents/DocumentsAttention.jsx`, `src/sections/documents/CloseDocumentModal.jsx`
- Modify: `src/sections/documents/DocumentPage.jsx` (the «إغلاق: لم يُستكمل» and «إعادة إسناد» buttons from `pageActions`)
- Modify: `src/data/Routingdata.jsx` (`documents/attention`, `[]`), `src/data/Sidemenudata.jsx` (child «مستندات تحتاج إلى تدخل», `requiresAbility: "is_system_admin"`)

**Interfaces:**
- **`attentionView.js`** (pure):
  - `ATTENTION_REASONS`:
    - `former_general_manager`: «خطوة القرار الأخير لدى من لم يعد المدير العام»;
    - `approver_manages_no_unit`: «صاحب الخطوة الحالية لا يدير وحدة تنظيمية نشطة».
  - `attentionReasonLabel(reason)` returns the label, or the raw `reason` for an unknown one.
  - `toReassignSteps(row) -> [{ id, step_order, resolver_label: null, approver }]` for `ReassignModal`. It is the attention step from `row.attention`, with its `order` read from `row.steps`.
  - `pendingReassignSteps(document)`: the document's pending steps in the same shape.
- **`<CloseDocumentModal show document onHide onClosed />`.**
  - The reason textarea is required, 3–500, with the client copy «سبب الإغلاق مطلوب، من 3 إلى 500 حرف.».
  - The text: «يُغلق المستند ويبقى بتواقيعه وأرقامه في السجل، ويُبلَّغ منشئه ليرسله من جديد.»
  - Submitting runs `POST /documents/{id}/close` `{ reason }`, then `onClosed(response.data.data)`.
- **`<DocumentsAttention />`** calls `GET /documents/attention`, paged:
  - columns: «المستند» (title, opens it), «المنشئ», «السبب» (`attentionReasonLabel`), «صاحب الخطوة» (`attention.approver?.full_name ?? "—"`);
  - per row: «إعادة إسناد» (`ReassignModal` with `toReassignSteps(row)`) and «إغلاق» (`CloseDocumentModal`). Each reloads the list.
  - Above the table, the procedure in four short lines, as in §20.14 «The procedure».
- **The reassign call** on both screens: `PATCH /approvals/{approval_id}/steps/{stepId}/assignee` `{ employee_id, reason }`. A 403 or 422 shows its message in the modal; nothing else is worded here.

- [ ] **Step 1: Write the failing tests:**
  - `attentionReasonLabel("x") === "x"`;
  - `toReassignSteps({ attention:{step_id:52, approver:{id:4, full_name:"س"}}, steps:[{id:52, order:3}] })` deep-equals `[{id:52, step_order:3, resolver_label:null, approver:{id:4, full_name:"س"}}]`;
  - `pendingReassignSteps` keeps only `status.value === 1`.
- [ ] **Step 2: Run** `npm test` and expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`, `npm run lint`, `npm run build`.
- [ ] **Step 5: Check in the browser** as the administrator:
  - Move المدير العام to another employee while a document waits. It is listed as the first reason. Reassigning its decisive step to the new المدير العام removes it from the list.
  - Reassigning to someone who manages no unit shows «لا يمكن الإسناد إلا إلى مدير وحدة تنظيمية.».
  - Closing another document makes it read «لم يُستكمل» with its reason, and its creator's bell has «لم يُستكمل مستندك».
  - As a non-administrator, the menu item is absent.
- [ ] **Step 6: Stop.** Nothing staged.

---

### Task 9: the template picker and the fields form (shared by creating and sending)

**Files:**
- Create: `src/sections/documents/fieldValues.js`, `fieldValues.test.js`
- Create: `src/sections/documents/TemplatePicker.jsx`, `src/sections/documents/TemplateFieldsForm.jsx`

**Interfaces:**
- **`fieldValues.js`** (pure):
  - `emptyValues(fields) -> object`: `""` for every scalar type and `[]` for a table.
  - `toFieldValues(fields, values) -> object`, keyed by field key:
    - scalars are trimmed strings;
    - a table is rows of objects keyed by **every** column key, a missing cell `""`, with rows whose cells are all empty dropped;
    - keys not in `fields` are dropped.
  - `fieldProblems(fields, values) -> { [key]: message }`, in the server's own words:
    - required and empty: «حقل «{label}» مطلوب.»;
    - a number that is not numeric: «حقل «{label}» يجب أن يكون رقماً.»;
    - text over 500 or textarea over 5000: «حقل «{label}» لا يزيد على {max} حرف.»;
    - a table over 100 rows: «جدول «{label}» لا يزيد على 100 صف.».
  - `appendFormData(fd, name, value)`, recursively:
    - a plain object goes to `name[key]`;
    - an array goes to `name[i]`;
    - `true`/`false` go to `"1"`/`"0"`;
    - `null` and `undefined` are skipped;
    - everything else goes through `String(value)`;
    - an empty object `{}` appends nothing.
- **`<TemplatePicker forEmployees value onChange />`.**
  - Category chips: `GET /documents/template-categories?for_employees=0|1`, each with `templates_count`, plus «الكل».
  - A search box, and the list `GET /documents/templates?for_employees=0|1&category_id&search`, paged.
  - Choosing a template loads `GET /documents/templates/{id}` and hands back the template with its `fields`.
  - `forEmployees` is `false` for the managers' form and `true` for HR's (§20.15 «The pickers»).
- **`<TemplateFieldsForm fields values errors onChange />`.** One input per field, with `*` on a required label:
  - `text` is an input (`maxLength` 500), `textarea` a textarea (5000), `number` an `inputMode="decimal"` input, `date` an `<input type="date">`, `select` a `Form.Select` of `options`;
  - `table` is a grid of its columns with «إضافة صف» and a «حذف» per row (≤ 100 rows).
  - The errors come from `fieldProblems` or from the server's `errors["field_values.{key}"]`.

- [ ] **Step 1: Write the failing tests:**
  - **Values.**
    - `toFieldValues([{key:"items",type:"table",columns:[{key:"name"},{key:"qty"}]}], {items:[{name:" ورق "},{name:"",qty:""}]})` deep-equals `{items:[{name:"ورق", qty:""}]}`;
    - an unknown key `{other:"x"}` is dropped.
  - **Problems.**
    - `fieldProblems([{key:"subject",label:"الموضوع",type:"text",required:true}], {subject:"  "})` deep-equals `{subject:"حقل «الموضوع» مطلوب."}`;
    - `"12a"` in a number gives «حقل «المبلغ» يجب أن يكون رقماً.».
  - **`appendFormData`** on a `new FormData()`:
    - `field_values` `{subject:"س", items:[{name:"ورق", qty:""}]}` yields the entries `field_values[subject]`, `field_values[items][0][name]` and `field_values[items][0][qty]` with the value `""`;
    - `{}` yields no entry;
    - `approvers` `[4,9]` yields `approvers[0]=4`, `approvers[1]=9` in that order.
- [ ] **Step 2: Run** `npm test` and expect FAIL.
- [ ] **Step 3: Implement** the helpers and the two components.
- [ ] **Step 4: Run** `npm test`, `npm run lint`. They are exercised in the browser in Tasks 10–11.
- [ ] **Step 5: Stop.** Nothing staged.

---

### Task 10: creating a document — by upload or from a template

**Files:**
- Create: `src/sections/documents/createDocument.js`, `createDocument.test.js`
- Create: `src/sections/documents/CreateDocument.jsx`, `src/sections/documents/ApproverList.jsx`, `src/sections/documents/ExportNumberField.jsx`, `src/sections/documents/AttachmentsInput.jsx`
- Modify: `src/data/Routingdata.jsx` (`documents/new`, `[]`), `src/data/Sidemenudata.jsx` (child «إنشاء مستند», `requiresAbility: "creates_documents"`, first in the group)

**Interfaces:**
- **`createDocument.js`** (pure):
  - **`exportNumberToSend({ suggested, typed, touched }) -> number | undefined`.**
    - It returns `undefined` unless `touched` and `typed.trim()` is non-empty.
    - When the creator typed exactly the suggested number it still returns that number: a typed number is the creator's choice.
    - Otherwise it returns `Number(typed)`.
  - **`exportNumberProblem(typed, firstRequired, touched) -> string | null`.**
    - With `firstRequired` and nothing typed: «هذا أول مستند صادر في الإدارة، يرجى إدخال رقم الصادر لتحديد نقطة البداية.».
    - Outside 1–999999999: «رقم الصادر يجب أن يكون بين 1 و 999999999.».
  - **`fileProblem(file) -> string | null`.** A type outside `application/pdf, image/jpeg, image/png`, or over 20 MB: «يُرجى رفع الملف بصيغة PDF أو صورة لا يتجاوز حجمه 20 ميغابايت.».
  - **`attachmentProblems(files) -> string | null`.** More than 10: «لا تزيد المرفقات على 10.». An extension outside the list, or over 20 MB: «المرفق يجب أن يكون PDF أو صورة أو ملف Word أو Excel لا يتجاوز 20 ميغابايت.».
  - **The approver list.** `moveApprover(list, index, delta) -> list` and `removeApprover(list, index) -> list` are pure and never mutate. `addApprover(list, person)` ignores a person already listed.
  - **`toCreateDocumentRequest(form, template) -> { body: FormData | object, multipart: boolean }`.**
    - An upload is multipart with `title`, `description?`, `import_number?`, `file`, `approvers[i]` in list order and `attachments[i]`.
    - A template without attachments is JSON with `template_id`, `field_values` (`toFieldValues`, left out when `{}`), `export_number` (only from `exportNumberToSend`) and `approvers`.
    - A template with attachments is the same through multipart, with `appendFormData`.
    - Empty optional fields are left out.
- **`<ApproverList value onChange />`.**
  - A react-select over `fetchAllPages(api, "/documents/approvers")`; each option label is `full_name — unit.name`.
  - The chosen people are a numbered list in signing order, with «أعلى» / «أسفل» / «حذف».
  - A fixed last row, not removable: «المدير العام — يُضاف تلقائياً في آخر المسار».
  - The limit of 10 reads «لا يزيد عدد المعتمدين على 10.».
- **`<ExportNumberField value onChange />`.**
  - It calls `GET /documents/numbers/next`.
  - With `first_required` it shows an empty required input and the cold-register copy above. Otherwise the input is prefilled with `next` and «الرقم المقترح، وقد يتغيّر إن سبقك غيرك.»
  - It reports `{ suggested, typed, touched, firstRequired }`. `touched` turns true on the first keystroke.
  - The register's name shows as «سجل {register.name}».
- **`<AttachmentsInput value onChange max={10} accept />`.** A file input with `multiple`; the chosen files are listed with «حذف».
- **`<CreateDocument />`.**
  - With `abilities.creates_documents` false it shows a `StatePanel` «لا يُنشئ المستندات إلا مدير وحدة تنظيمية.».
  - A radio picks «رفع ملف» or «من قالب»:
    - an upload takes the file (`accept=".pdf,.jpg,.jpeg,.png"`);
    - a template takes `TemplatePicker forEmployees={false}`, `TemplateFieldsForm` and `ExportNumberField`.
  - Both take the title (≤ 255), the description (≤ 2000), «رقم الوارد» (optional integer), `ApproverList` and `AttachmentsInput`.
  - Client checks run before sending: the file, the attachments, at least one approver («اختر معتمداً واحداً على الأقل.»), `fieldProblems` and `exportNumberProblem`.
  - Sending posts `POST /documents` with `toCreateDocumentRequest`.
  - On 201: toast `message` («تم إرسال المستند للاعتماد.»), then navigate to `documents/{data.id}`.
  - A 422 maps `errors` (`file`, `template_id`, `export_number`, `approvers`, `field_values.{key}`); a `message` without `errors` shows above the button. A taken صادر number keeps every input and focuses the number.

- [ ] **Step 1: Write the failing tests:**
  - **The صادر number.**
    - `exportNumberToSend({suggested:187, typed:"187", touched:false})` is `undefined`;
    - `{suggested:187, typed:"190", touched:true}` gives `190`;
    - `{suggested:187, typed:"", touched:true}` is `undefined`;
    - `exportNumberProblem("", true, false)` gives the cold-register copy;
    - `exportNumberProblem("0", false, true)` gives the range copy.
  - **The approver list.**
    - `moveApprover([a,b,c], 2, -1)` deep-equals `[a,c,b]` and the input is unchanged;
    - `addApprover([a], a)` has length 1.
  - **The request.**
    - `toCreateDocumentRequest` for an upload: `multipart` true and the FormData's `approvers[0]`, `approvers[1]` in list order;
    - for a template without attachments: `multipart` false, the body has `template_id` and no `export_number` when untouched;
    - for a template with one attachment: `multipart` true, with `field_values[subject]` present.
  - **The files.** `fileProblem({type:"application/msword", size:10})` gives the copy; `attachmentProblems` of 11 files gives «لا تزيد المرفقات على 10.».
- [ ] **Step 2: Run** `npm test` and expect FAIL.
- [ ] **Step 3: Implement** the helpers and the components.
- [ ] **Step 4: Run** `npm test`, `npm run lint`, `npm run build`.
- [ ] **Step 5: Check in the browser** as a section manager:
  - Upload a PDF to two approvers, reorder them, and send. The document page's steps are in that order, then المدير العام.
  - From a template whose register is cold: sending without a number shows the cold-register copy; typing 186 sends; the next form suggests 187.
  - Leaving the suggestion untouched sends no `export_number` (check the request body in the network tab).
  - Uploading a `.docx` as the document is refused before sending.
  - A user who manages nothing has no «إنشاء مستند» in the menu.
- [ ] **Step 6: Stop.** Nothing staged.

---

### Task 11: sending a document to an employee, and the employee page's filed documents

**Files:**
- Create: `src/sections/documents/sendDocument.js`, `sendDocument.test.js`, `src/sections/documents/SendToEmployee.jsx`
- Create: `src/sections/hr/EmployeeFiledDocuments.jsx`
- Modify: `src/sections/hr/EmployeeProfile.jsx`: a tab `{ key: "filed", title: "وثائق الموظف", show: true }` after «نظرة عامة». The page already needs `hr.employees.view`, and the server applies the scope and the salary rule. Add `<Tab.Pane eventKey="filed" mountOnEnter>`.
- Modify: `src/data/Routingdata.jsx` (`documents/send`, `[]`), `src/data/Sidemenudata.jsx` (child «إرسال مستند إلى موظف», `requiresAbility: "sends_to_employees"`)

**Interfaces:**
- **`sendDocument.js`** (pure). `toSendRequest(form, template) -> { body, multipart }`, the same rules as `toCreateDocumentRequest` with these differences:
  - `recipient_id` and `filing_type` are added;
  - there is never an `import_number`, `approvers` or `attachments`.
- **`<SendToEmployee />`.**
  - With `abilities.sends_to_employees` false it shows a `StatePanel` «لا يرسل المستندات إلى الموظفين إلا مديرو الموارد البشرية.».
  - Fields:
    - «الموظف المستلم» (`EmployeePicker`; without `hr.employees.view` a note: «يلزم صلاحية عرض الموظفين لاختيار المستلم.»);
    - «نوع الحفظ في ملف الموظف» (`FILING_TYPE_OPTIONS`);
    - the title and description;
    - «رفع ملف» or «من قالب» (`TemplatePicker forEmployees`, `TemplateFieldsForm`, `ExportNumberField`).
  - There is no approver section. The note: «يُرسل المستند إلى الموظف مباشرة، دون مسار اعتماد.»
  - `POST /documents/to-employee`, then toast «تم إرسال المستند إلى الموظف.», then open the document.
- **`<EmployeeFiledDocuments employee />`.**
  - `GET /hr/employees/{id}/filed-documents`, paged:
    - «النوع» (`type.label`);
    - «العنوان»;
    - «التاريخ» (`issued_at`);
    - «الحالة»: `refused_label` with `document.refusal_reason` under it, else `document?.status.label ?? "—"`.
  - Per row «عرض»: `fetchBlobUrl(\`/hr/employees/${id}/filed-documents/${row.id}/file\`)`, shown in a modal. A PDF goes in an iframe, an image in an `<img>`, anything else gets «تنزيل».
  - Rows with a `document` also link «فتح المستند» → `documents/{document.id}`. The server answers there by §20.8's rules.
  - The signature card of Task 15 mounts above this list.

- [ ] **Step 1: Write the failing tests:**
  - `toSendRequest` for an upload has `recipient_id`, `filing_type` and `file`, and no `approvers[0]`;
  - for a template it is JSON without `import_number`.
- [ ] **Step 2: Run** `npm test` and expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`, `npm run lint`, `npm run build`.
- [ ] **Step 5: Check in the browser.**
  - The HR manager sends a `for_employees` template to an employee as «قرار تعيين».
  - The employee signs on the dashboard (Task 7). The employee's page, opened by HR, lists it under «وثائق الموظف» with «موقّع».
  - Opened by an HR officer without `viewSalary`, the row is absent.
  - A refused one shows «مرفوض» and its reason.
  - A manager outside HR has no «إرسال مستند إلى موظف».
- [ ] **Step 6: Stop.** Nothing staged.

---

### Task 12: the page editor

**Files:**
- Modify: `package.json`, `package-lock.json`. Run `npm install @tiptap/react@^3 @tiptap/pm@^3 @tiptap/starter-kit@^3 @tiptap/extension-text-align@^3 @tiptap/extension-text-style@^3 @tiptap/extension-table@^3`.
- Create: `src/sections/documents/editor/pageChips.js`, `pageChips.test.js`
- Create: `src/sections/documents/editor/PageEditor.jsx`, `src/sections/documents/editor/EditorToolbar.jsx`, `src/sections/documents/editor/chipNode.js`, `src/sections/documents/editor/pageBreakNode.js`
- Modify: `src/index.scss` (the editor area: A4-like width, `dir="rtl"`, table borders, the chip's look, a dashed page-break line)

**Interfaces:**
- **`pageChips.js`** (pure):
  - **`placeholderCatalog(fields, forEmployees) -> [{ key, label, group }]`.**
    - Group «حقول القالب»: `field.{key}` labelled with the field's label.
    - Group «قيم النظام»:
      - `system.export_number` «رقم الصادر»;
      - `system.import_number` «رقم الوارد»;
      - `system.reference` «المرجع»;
      - `system.date` «التاريخ»;
      - `system.creator_name` «اسم المنشئ»;
      - `system.creator_unit` «وحدة المنشئ».
    - With `forEmployees`, group «بيانات الموظف»:
      - `recipient.name` «اسم الموظف»;
      - `recipient.job_title` «المسمى الوظيفي»;
      - `recipient.unit` «وحدة الموظف»;
      - `recipient.employee_number` «الرقم الوظيفي».
  - `chipKeys(html) -> string[]`: every `data-placeholder="…"` value in order, read with a regex, no DOM.
  - `unknownChips(html, catalog) -> string[]`: the distinct keys not in the catalogue.
  - `FONT_SIZES = ["8pt","10pt","11pt","12pt","14pt","16pt","18pt","20pt","24pt","28pt","32pt","36pt"]`.
  - `bodyBytes(html) -> number`: `new TextEncoder().encode(html).length`. `MAX_BODY_BYTES = 204800`.
- **`chipNode.js`.** A TipTap inline, atom node `chip` with attributes `key` and `label`.
  - `parseHTML`: `span[data-placeholder]`, with `key` from the attribute and `label` from its text.
  - `renderHTML`: `["span", { "data-placeholder": key }, label]`. Exactly that output: the server reads the attribute and ignores the text.
  - A command `insertChip({ key, label })`.
- **`pageBreakNode.js`.** A block atom node, parsed from `div.page-break` and rendered `["div", { class: "page-break" }]`. A command `insertPageBreak()`.
- **`<PageEditor value onChange catalog />`.** `useEditor` with:
  - `StarterKit.configure({ heading: { levels: [1,2,3,4] }, link: false, code: false, codeBlock: false, blockquote: false, strike: false })`. Bold, italic, underline, lists, the horizontal rule and hard breaks stay.
  - `TextAlign.configure({ types: ["heading","paragraph","tableCell","tableHeader"], alignments: ["right","center","left","justify"], defaultAlignment: "right" })`.
  - `TextStyle` with `FontSize`. If v3's `FontSize` export is missing, add a `fontSize` attribute to `textStyle` that renders `style="font-size: …"`.
  - `Table.configure({ resizable: false })`, with `TableRow`, `TableHeader` and `TableCell`.
  - `Chip` and `PageBreak`.

  It calls `onChange(editor.getHTML())` on update and sets `value` on load only, without re-setting while typing. It shows the byte count against 200 KB, red above `MAX_BODY_BYTES`.
- **`<EditorToolbar editor catalog />`.** Buttons with Arabic `title`s and `aria-label`s:
  - «عنوان 1–4» (a select), «غامق», «مائل», «تسطير»;
  - «محاذاة لليمين / للوسط / لليسار / ضبط»;
  - «قائمة نقطية», «قائمة مرقّمة»;
  - «حجم الخط» (a select of `FONT_SIZES`);
  - «إدراج جدول» (3 × 3 with a header row), «إضافة صف», «إضافة عمود», «حذف صف», «حذف عمود», «حذف الجدول»;
  - «خط فاصل», «فاصل صفحة»;
  - «إدراج حقل»: a dropdown of `catalog` by group, which inserts a chip.

- [ ] **Step 1: Install** the packages above. `npm ls @tiptap/react` shows one 3.x version. Record the exact versions in the work-order entry (Task 19).
- [ ] **Step 2: Write the failing tests** in `pageChips.test.js`:
  - `placeholderCatalog([{key:"subject",label:"الموضوع"}], false)` contains `{key:"field.subject", label:"الموضوع"}` and every `system.*` key, and no `recipient.*`;
  - with `true` it contains the four `recipient.*` keys;
  - `chipKeys('<p><span data-placeholder="field.a">أ</span> و <span data-placeholder="system.date">ت</span></p>')` deep-equals `["field.a","system.date"]`;
  - `unknownChips('<span data-placeholder="field.old">x</span>', placeholderCatalog([], false))` deep-equals `["field.old"]`;
  - `bodyBytes("ع") === 2`.
- [ ] **Step 3: Run** `npm test` and expect FAIL.
- [ ] **Step 4: Implement** the helpers, the two nodes, the editor and the toolbar.
- [ ] **Step 5: Run** `npm test`, `npm run lint`, `npm run build`. The build passes and the bundle gains a lazy chunk, since `PageEditor` is imported only by the template editor's lazy route.
- [ ] **Step 6: Stop.** Nothing staged. The editor is checked end to end with the server in Task 13.

---

### Task 13: templates and categories

**Files:**
- Create: `src/sections/documents/templatePayload.js`, `templatePayload.test.js`
- Create: `src/sections/documents/Templates.jsx`, `src/sections/documents/TemplateEditor.jsx`, `src/sections/documents/FieldsEditor.jsx`, `src/sections/documents/TemplateCategories.jsx`, `src/sections/documents/CategoryFormModal.jsx`
- Modify: `src/data/Routingdata.jsx`: `documents/templates`, `documents/templates/new`, `documents/templates/:id`, `documents/template-categories`, all `["documents.templates.manage"]`
- Modify: `src/data/Sidemenudata.jsx`: children «القوالب» and «تصنيفات القوالب», `["documents.templates.manage"]`

**Interfaces:**
- **`templatePayload.js`** (pure):
  - **`toTemplateBody(form) -> object`:**
    - `name`, `description` and `reference_prefix` are trimmed, and the prefix is upper-cased;
    - `category_id` is a Number;
    - `is_active`, `for_employees` and `show_letterhead` are booleans;
    - `fields` are each `{ key, label, type, required }`, plus `options` (trimmed, non-empty) only for `select` and `columns` (`{ key, label }`) only for `table`;
    - **exactly one** of `body` (`pageMode === "body"`) and `layout_key` (`"layout"`) is present.
  - **`fieldsProblems(fields) -> string[]`**, the server's words:
    - «لا تزيد حقول القالب على 50.»;
    - «مفتاح الحقل يبدأ بحرف إنجليزي صغير ويتكوّن من أحرف إنجليزية صغيرة وأرقام و _ فقط.»;
    - «مفتاح الحقل «{key}» مكرر.»;
    - «تسمية الحقل مطلوبة.»;
    - «حقل القائمة «{label}» يحتاج إلى خيار واحد على الأقل.»;
    - «حقل الجدول «{label}» يحتاج إلى عمود واحد على الأقل.».
  - `prefixProblem(p)`: «بادئة المرجع من 2 إلى 10 أحرف إنجليزية كبيرة.» unless it matches `^[A-Z]{2,10}$` after upper-casing.
  - `fromTemplate(template) -> form`: the reverse, with `pageMode` `"layout"` when `layout_key` is set.
- **`<Templates />`.**
  - `GET /documents/templates?status=&category_id=&search=`, paged:
    - «الاسم»;
    - «التصنيف»;
    - «النوع» («للموظفين» when `for_employees`, else «بين المدراء»);
    - «الحالة» («مفعّل» / «موقوف»);
    - «الإصدار»;
    - «مستخدم» (`in_use`).
  - Per row:
    - «تعديل»;
    - «إيقاف» or «تفعيل»: a `PUT` of the whole template (`toTemplateBody(fromTemplate(t))` with `is_active` flipped);
    - «حذف», only when `!in_use`: `confirmDestructive({ action: "حذف القالب", subject: name, text: "يُحذف القالب نهائياً من القوائم." })`.
  - A refusal shows its `message`.
- **`<TemplateEditor />`** (new or `:id`), in three sections:
  1. «البيانات»: the name, «التصنيف» (`GET /documents/template-categories`), the description, «بادئة المرجع» (a hint: «مثال: RE»), «مفعّل», «للموظفين» (with the hint «يظهر في شاشة الإرسال إلى الموظفين ويتيح بيانات الموظف في الصفحة.») and «إظهار الترويسة».
  2. «الحقول»: `FieldsEditor`.
  3. «الصفحة»: a radio «صفحة» / «تخطيط جاهز» (`LAYOUT_OPTIONS`). For «صفحة» it holds `PageEditor` with `catalog = placeholderCatalog(form.fields, form.for_employees)`. For «تخطيط جاهز» it shows a select and the note listing the `purchase_request` keys (§20.15's table, «المفاتيح التي يقرؤها التخطيط»).

  Buttons:
  - **«معاينة»** posts `POST /documents/templates/preview` with `toTemplateBody`, `responseType: "blob"`. The PDF opens in a modal iframe, and the object URL is revoked on close. A 422 blob is read back as JSON, as `fileDownload.js` does.
  - **«حفظ»**:
    1. client checks: `fieldsProblems`, `prefixProblem`, `bodyBytes ≤ MAX_BODY_BYTES` («صفحة القالب لا تزيد على 200 كيلوبايت.»);
    2. `unknownChips(body, catalog)`, which blocks with «العنصر «{key}» في صفحة القالب غير معرّف.» per key, as the server words it;
    3. `POST` or `PUT`.

    On success: toast and reload from `data`. The page shown is the **cleaned** page the server returns. When it differs from what was sent, show «نُظّفت الصفحة عند الحفظ: أُزيل ما لا تدعمه الطباعة.»
  - Leaving with unsaved changes uses `confirmDiscardChanges` (`src/utils/confirmDiscardChanges.js`).
- **`<FieldsEditor value onChange />`.** One row per field: «المفتاح», «التسمية», «النوع» (`FIELD_TYPE_OPTIONS`), «مطلوب», plus options (one per line) for a select or a column list (key, label) for a table, with «أعلى/أسفل/حذف» and «إضافة حقل». Editing a field's key warns that the page's chip for the old key must be replaced. The warning is `unknownChips` at save.
- **`<TemplateCategories />`.** A table «الاسم», «الترتيب», «القوالب» (`templates_count`), with add and edit (`CategoryFormModal`: `name` ≤ 100, `sort` 0–65535) and delete (`confirmDestructive`). A 422 «لا يُحذف تصنيف فيه قوالب.» shows as a toast.

- [ ] **Step 1: Write the failing tests:**
  - **`toTemplateBody`.**
    - With `pageMode:"layout"` it has `layout_key` and no `body` key;
    - a `text` field carrying stray `options` loses them;
    - `reference_prefix:" re "` becomes `"RE"`.
  - **`fieldsProblems`.**
    - `[{key:"Bad"}]` gives the key copy;
    - two `subject` keys give «مفتاح الحقل «subject» مكرر.»;
    - a select with no options gives its copy.
  - **The rest.** `prefixProblem("R")` gives the copy; `fromTemplate({layout_key:"purchase_request", body:null, …}).pageMode === "layout"`.
- [ ] **Step 2: Run** `npm test` and expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`, `npm run lint`, `npm run build`.
- [ ] **Step 5: Check in the browser** as a holder of `documents.templates.manage`:
  - Build «طلب صرف» with a heading, a 14pt line, a centred paragraph, a bordered table, a page break and three chips (`field.subject`, `system.export_number`, `system.date`).
  - «معاينة» shows the PDF with sample values (صادر 123) on two pages.
  - Save, then rename the field `subject` to `topic`. Saving names `field.subject` before any request.
  - Saving a body that pasted an image shows the "cleaned" note, and the image is gone.
  - Deactivate the template: it leaves the managers' picker (Task 10's form).
  - Deleting a used template shows «استُخدم هذا القالب في مستندات، فلا يُحذف…».
  - A category with templates cannot be deleted.
- [ ] **Step 6: Stop.** Nothing staged.

---

### Task 14: سجل الصادر

**Files:**
- Create: `src/sections/documents/registerView.js`, `registerView.test.js`, `src/sections/documents/ExportRegister.jsx`
- Modify: `src/data/Routingdata.jsx` (`documents/register`, `[]`), `src/data/Sidemenudata.jsx` (child «سجل الصادر», `requiresAbility: ["reads_register","views_all"]`)

**Interfaces:**
- **`registerView.js`** (pure). `registerToOpen({ abilities, canViewAll, picked }) -> number | null`:
  - a `picked` unit id, when `canViewAll`;
  - else `abilities.register.id`, when `abilities.reads_register`;
  - else `null`.
- **`<ExportRegister />`.**
  - With `documents.view`, a unit select of the root and the divisions: `useResourceOptions("/departments", …)` filtered to `level` 1 and 2, with the user's own register preselected. Without `departments.view` it falls back to the user's own register only.
  - `GET /documents/registers/{id}?search=`, paged, newest number first:
    - «رقم الصادر»;
    - «المرجع»;
    - «العنوان»;
    - «التاريخ»;
    - «المنشئ»;
    - «الحالة»: `deleted_label` («محذوف») when `deleted`, else `status.label`.
  - A row that is not deleted opens the document. A 403 or 422 is a `StatePanel` with the server's message.
  - The heading is «سجل الصادر — {name}».

- [ ] **Step 1: Write the failing tests:**
  - a division manager without `documents.view` opens their own register's id;
  - a section manager (`reads_register` false) without `documents.view` gets `null`;
  - a `documents.view` holder's pick wins.
- [ ] **Step 2: Run** `npm test` and expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`, `npm run lint`, `npm run build`.
- [ ] **Step 5: Check in the browser:**
  - A division manager sees their register with the deleted number marked «محذوف».
  - A section manager has no menu item.
  - A `documents.view` holder switches between two divisions.
- [ ] **Step 6: Stop.** Nothing staged.

---

### Task 15: the units' stamps and an employee's signature (the system administrator)

**Files:**
- Create: `src/sections/documents/stampsView.js`, `stampsView.test.js`, `src/sections/documents/UnitStamps.jsx`, `src/sections/documents/StampUploadModal.jsx`
- Create: `src/sections/hr/EmployeeSignatureCard.jsx`
- Modify: `src/sections/hr/EmployeeFiledDocuments.jsx` (mount `EmployeeSignatureCard` at its top when `abilities.is_system_admin`)
- Modify: `src/data/Routingdata.jsx` (`documents/stamps`, `[]`), `src/data/Sidemenudata.jsx` (child «أختام الوحدات», `requiresAbility: "is_system_admin"`)

**Interfaces:**
- **`stampsView.js`** (pure):
  - `stampFileProblem({ type, size })`: «الختم يجب أن يكون صورة PNG أو JPG لا يتجاوز حجمها 2 ميغابايت.» unless the type is `image/png` or `image/jpeg` and the size ≤ 2 MB.
  - `indentedUnits(units) -> [{ ...unit, depth }]`: the server's root-first list nested by `parent_id`, siblings in server order.
- **`<UnitStamps />`.**
  - `GET /documents/stamps` (`?missing=1` behind a «الوحدات التي بلا ختم فقط» switch, also read from the URL, so `documents/stamps?missing=1` opens filtered).
  - The table: «الوحدة» (indented by `depth`), «المستوى», «الختم» («مرفوع» with `formatAbsolute(stamp_uploaded_at)`, or «غير مرفوع» in red).
  - Per row: «عرض» (`/documents/stamps/{id}/image` through `fetchBlobUrl` in a modal) and «رفع» / «استبدال» (`StampUploadModal`).
  - The count of units without a stamp shows above the table.
- **`<StampUploadModal unit onHide onSaved />`.**
  - It previews the chosen file locally, with the hint «يُفضّل PNG بخلفية شفافة.».
  - `stampFileProblem` runs, then `POST /documents/stamps/{id}` with the multipart `stamp`.
  - The text for a replacement: «يحل الختم الجديد محل الحالي، وتبقى المستندات الموقّعة سابقاً بختمها القديم.»
- **`<EmployeeSignatureCard employee />`.**
  - `GET /hr/employees/{id}/signature`. The card «التوقيع» shows «محفوظ منذ {drawn_at}» (`drawn_on` 1 «التطبيق», 2 «لوحة التحكم»), or «لا يوجد توقيع محفوظ.», and the deleted versions with their dates and reasons. The image is never shown.
  - «حذف التوقيع»: a modal with the reason (3–500, «سبب الحذف مطلوب، من 3 إلى 500 حرف.»), then `confirmDestructive({ action: "حذف التوقيع", subject: employee.full_name, text: "يرسم الموظف توقيعاً جديداً عند توقيعه القادم، وتبقى المستندات الموقّعة كما هي." })`, then `DELETE` with `{ reason }`.

- [ ] **Step 1: Write the failing tests:**
  - `stampFileProblem({type:"image/gif", size:10})` gives the copy, and `{type:"image/png", size:3*1024*1024}` gives the copy;
  - `indentedUnits` of a root, a division and a section gives depths `[0,1,2]`.
- [ ] **Step 2: Run** `npm test` and expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`, `npm run lint`, `npm run build`.
- [ ] **Step 5: Check in the browser** as the administrator:
  - Upload a stamp to a unit without one: it leaves the «بلا ختم» list.
  - Replace it: the earlier signed document's PDF still shows the old stamp.
  - Delete an employee's signature with a reason. On their next sign, the pad opens (Task 7).
  - As HR with every permission but not super-admin, there is no stamps item and no signature card.
- [ ] **Step 6: Stop.** Nothing staged.

---

### Task 16: the letterhead

**Files:**
- Create: `src/sections/documents/Letterhead.jsx`
- Modify: `src/data/Routingdata.jsx` (`documents/letterhead`, `["documents.templates.manage"]`), `src/data/Sidemenudata.jsx` (child «الترويسة», same permission)

**Interfaces:**
- Consumes `stampFileProblem`'s rule. Add `letterheadFileProblem` to `stampsView.js`, with the copy «الصورة يجب أن تكون PNG أو JPG لا يتجاوز حجمها 2 ميغابايت.» and a test beside the stamp's.
- **`<Letterhead />`.**
  - `GET /documents/letterhead`. Two cards: «رأس الصفحة» (`header`) and «تذييل الصفحة» (`footer`).
  - Each card shows the image (`/documents/letterhead/{part}/image` through `fetchBlobUrl`) or «لم تُرفع هذه الصورة بعد.», its `uploaded_at`, «رفع» / «استبدال» (`POST …/{part}` multipart `image`) and «حذف» (`confirmDestructive({ action: "حذف الترويسة", subject: "رأس الصفحة"|"تذييل الصفحة", text: "تُطبع القوالب التي تُظهر الترويسة بدون هذه الصورة." })`).
  - A note gives the print sizes from §20.15: header ≤ 174 × 30 mm, footer ≤ 174 × 18 mm.

- [ ] **Step 1: Write the failing test** for `letterheadFileProblem` (a GIF is refused; a 1 MB JPEG passes).
- [ ] **Step 2: Run** `npm test` and expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`, `npm run lint`, `npm run build`.
- [ ] **Step 5: Check in the browser:** upload a header, preview a template that shows the letterhead (Task 13), and see the header on the PDF. Delete it: the preview has none.
- [ ] **Step 6: Stop.** Nothing staged.

---

### Task 17: announcements — sending, the sent list, the received list

**Files:**
- Create: `src/sections/announcements/announcementPayload.js`, `announcementPayload.test.js`
- Create: `src/sections/announcements/SendAnnouncement.jsx`, `src/sections/announcements/SentAnnouncements.jsx`, `src/sections/announcements/ReceivedAnnouncements.jsx`, `src/sections/announcements/AnnouncementView.jsx`
- Modify: `src/data/Routingdata.jsx`: `announcements/new`, `announcements/sent`, `announcements/sent/:id`, `announcements/received`, `announcements/received/:id`, all `[]`
- Modify: `src/data/Sidemenudata.jsx`, children of «الإعلانات»:
  - «إعلاناتي» (`requiresEmployee: true`);
  - «إرسال إعلان» and «الإعلانات المرسلة», each `requiresAbility: "sends_announcements"`.

**Interfaces:**
- **`announcementPayload.js`** (pure):
  - `toAnnouncementForm({ title, body, audience, unitId, files }) -> FormData`:
    - the title is trimmed;
    - the body is sent **as typed** except trimmed at its ends;
    - `audience` is a Number;
    - `unit_id` is present **only** when `audience === 3`;
    - `attachments[i]`.
  - `announcementProblems(form) -> { [field]: message }`, in the server's words:
    - the title: «عنوان الإعلان مطلوب.» and «عنوان الإعلان لا يزيد على 150 حرفاً.»;
    - the body: «نص الإعلان مطلوب.» and «نص الإعلان لا يزيد على 5000 حرف.»;
    - the audience: «الفئة المستهدفة مطلوبة.»;
    - audience 3 with no unit: «حدد الوحدة المستهدفة.»;
    - more than 10 files: «لا تزيد المرفقات على 10.»;
    - a file of another type or over 20 MB: «المرفق يجب أن يكون ملفاً أو صورة شائعة لا يتجاوز 20 ميغابايت.».
- **`<SendAnnouncement />`.**
  - Without `abilities.sends_announcements`: a `StatePanel` «لا يرسل الإعلانات إلا مدير النظام ومدير الموارد البشرية.».
  - The title, the text (a textarea with a live count `n / 5000`), «الفئة المستهدفة» (`AUDIENCE_OPTIONS`), and for `3` the unit (`useResourceOptions("/departments", …)` with the hint «تصل إلى الوحدة وكل الوحدات التابعة لها.»; without `departments.view` the note «يلزم صلاحية عرض الوحدات التنظيمية لاختيار وحدة.») plus `AttachmentsInput`.
  - Before sending: `confirmDestructive({ action: "إرسال الإعلان", subject: title, text: "لا يمكن تعديل الإعلان بعد إرساله.", confirmButtonText: "إرسال" })`.
  - Sending posts `POST /announcements`. On 201: toast «تم إرسال الإعلان.», then open `announcements/sent/{id}`. The 422 «لا يصل هذا الإعلان إلى أحد.» shows above the button.
- **`<SentAnnouncements />`.** `GET /announcements`, paged: «العنوان», «الفئة» (`audience.label` plus `unit.name`), «المستلمون» (`recipients_count`), «المرسل» (`sender.name`), «التاريخ». A row opens its page.
- **`<ReceivedAnnouncements />`.** `GET /me/announcements`, paged: «العنوان» (bold with a «جديد» badge while `read_at === null`), «المرسل», «التاريخ».
- **`<AnnouncementView side="sent"|"received" />`.**
  - `GET /announcements/{id}` or `/me/announcements/{id}`. A 403, 404 or 410 shows a `StatePanel` with the message («حُذف هذا الإعلان.»).
  - It shows the title, sender, date and audience, and the body in a `<div style={{ whiteSpace: "pre-wrap" }}>` as **text**, never HTML.
  - Attachments: an `is_image` file is shown inline (an `<img>` from `fetchBlobUrl`), the others as «تنزيل» (`downloadFile`). The file path is `…/{id}/attachments/{a.id}` on its side.
  - On the sent side, when `can.delete`: «حذف» (`confirmDestructive({ action: "حذف الإعلان", subject: title, text: "يختفي الإعلان من قوائم جميع المستلمين." })`), then `DELETE`, then back to the list.

- [ ] **Step 1: Write the failing tests:**
  - `toAnnouncementForm({audience:"1", unitId:"5", …})` has no `unit_id` entry, and `audience:"3"` has `unit_id=5`;
  - `announcementProblems({audience:"3", unitId:""})` has «حدد الوحدة المستهدفة.»;
  - a 5001-character body gives the length copy;
  - a body of `"<b>x</b>"` is sent unchanged.
- [ ] **Step 2: Run** `npm test` and expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`, `npm run lint`, `npm run build`.
- [ ] **Step 5: Check in the browser.**
  - The HR manager sends to a division with a PDF and a PNG. The sent list shows the recipient count.
  - A section employee in that division sees it in «إعلاناتي» marked «جديد», and opens it: the image shows and the PDF downloads. Back on the list, «جديد» is gone.
  - Typed `<b>` shows literally.
  - The sender deletes it. The recipient's old link shows «حُذف هذا الإعلان.».
  - A manager under HR has no «إرسال إعلان».
- [ ] **Step 6: Stop.** Nothing staged.

---

### Task 18: the notification taps, and documents in the approvals inbox

**Files:**
- Modify: `src/data/notificationDestinations.js`, `src/data/notificationDestinations.test.js`
- Modify: `src/sections/approvals/approvalView.js`, `approvalView.test.js` (`subjectPath`)
- Modify: `src/sections/approvals/ApprovalsInbox.jsx` (the status cell and a stamp badge for document rows)

**Interfaces:**
- **`subjectPath(subject, approvalId)`.** A `document` subject goes to `documents/{subject.id}`. The other subjects are unchanged.
- **`BY_TYPE`** gains these entries (§6's table, plus the two calls below):
  - `toDocument = ({ reference }) => reference?.type === "document" && reference.id ? \`documents/${reference.id}\` : null`, for `document.awaiting_signature`, `document.signed`, `document.refused`, `document.approved`, `document.rejected`, `document.rejected_by_manager` and `document.not_completed`.
  - `approval.step_pending` and `approval.step_assigned` try `toLeaveRequest`, then `toDocument`, then the `shift_swap` rule, in that order.
  - `document.stamp_missing` goes to `"documents/stamps?missing=1"`, whatever the reference.
  - `announcement.sent` goes to `({ reference }) => reference?.type === "announcement" && reference.id ? \`announcements/received/${reference.id}\` : null`.
- **`BY_REFERENCE`** is unchanged: a `document` reference is reached only through its type.
- **`ApprovalsInbox`.**
  - For `row.subject.type === "document"`, the status cell shows `row.details.document_status_label` instead of `approval_status_label` (§20.13).
  - When `row.details.stamp_missing`, a red badge reads «لم يُرفع ختم وحدتك».

- [ ] **Step 1: Write the failing tests:**
  - `destinationOf({type:"document.signed", reference:{type:"document", id:14}}) === "documents/14"`;
  - `{type:"approval.step_pending", reference:{type:"document", id:14}}` gives `"documents/14"`;
  - a `leave_request` reference still gives `leave/requests/{id}`;
  - `{type:"document.stamp_missing", reference:{type:"department", id:3}}` gives `"documents/stamps?missing=1"`;
  - `{type:"announcement.sent", reference:{type:"announcement", id:7}}` gives `"announcements/received/7"`;
  - `{type:"document.approved", reference:null}` gives `null`;
  - `subjectPath({type:"document", id:14}, 30) === "documents/14"`.
- [ ] **Step 2: Run** `npm test` and expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`, `npm run lint`, `npm run build`.
- [ ] **Step 5: Check in the browser.** Each of these opens from the bell:
  - «مستند جديد بانتظار موافقتك» opens the document with «موافقة»;
  - «تم رفض المستند من مدير» opens it for the creator;
  - «ختم وحدة غير مرفوع» opens the stamps filtered;
  - «إعلان» opens the received announcement.

  A notification of a deleted document opens «حُذف هذا المستند.». The inbox's document row reads «قيد الاعتماد» and, without a stamp, the badge.
- [ ] **Step 6: Stop.** Nothing staged.

---

### Task 19: docs and the whole-branch check

**Files:**
- Modify (backend):
  - `docs/API_DOCUMENTATION.md` §6 "What a tap opens": the Dashboard column for `document.stamp_missing` (the units' stamps, filtered to those without one) and for `announcement.sent` (the announcement, under «إعلاناتي»).
  - `docs/EMPLOYEE_APP_V1_WORK_ORDER.md` §8: a dated entry on piece 6. It covers what was built, the backend additions, the TipTap versions, the calls below, and the deploy notes: backend has no migration; dashboard runs `npm install`.
  - `docs/START_HERE.md`: piece 6's line.
- Modify (dashboard): `docs/MANUAL_DASHBOARD_TEST_SCENARIOS.md`, a section «18.2 المستندات والإعلانات» after §18.1. Each Task's Step 5 becomes a numbered scenario, and the route and permission inventories of §19 gain the new routes, `documents.view` and `documents.templates.manage`. The dashboard's own `API_DOCUMENTATION.md` stops at §17 and is not extended; the backend's is the contract.

- [ ] **Step 1: Write the docs** above.
- [ ] **Step 2: Whole-branch verification.**
  - Backend: `php artisan test`, all green, with the count recorded; `vendor/bin/pint --test`.
  - Dashboard: `npm test`, `npm run lint` and `npm run build`, all pass.

  Record the outputs in the work-order entry.
- [ ] **Step 3: Walk the spec's success list** (spec §1, "What success looks like") on the dashboard, end to end, once. The legacy import is piece 8 and is left out.
  1. A manager uploads a PDF to three managers in order. Each signs. المدير العام decides last, and the creator is told.
  2. A manager without a stamp is told so.
  3. HR sends a contract. The employee signs «قرأت ووافقت» and it shows on their record under «عقد العمل».
  4. No file opens from a copied link in a signed-out tab.
- [ ] **Step 4: Stop.** Report the state of both repos. Commit, push and open pull requests only with the owner's go-ahead.

---

## Calls made in this plan, for the owner to check

**Approved before writing (2026-11-30):**

1. **Four backend additions:**
   - the caller's abilities, `GET /api/me/documents-abilities`;
   - the approvers list, `GET /api/documents/approvers`;
   - `approval_id` on a document;
   - the statistics, `GET /api/documents/statistics`.

   They stay in the Documents module and the Me route file. Nothing in the engine or `ManagementChain` changes.
2. **The «جميع المستندات» filters** of spec §7.7 added to `GET /api/documents`: kind, unit with its sub-units, creator, template, and Damascus dates.
3. **The dashboard signs and refuses for the employee** («مستنداتي»), with the account password.

**Made here:**

4. **TipTap v3** is the page editor: the one new dashboard dependency. The PDF viewer is the browser's own, in an iframe, and the signature pad is a hand-written canvas, so neither adds a library.
5. **The statistics' "activity" is documents created per month**, over the last 12 months, beside counts by status and the 10 latest.
6. **Two notification taps differ from §6's Dashboard column**, which said "the full text":
   - `document.stamp_missing` opens the units' stamps filtered to those without one;
   - `announcement.sent` opens the announcement under «إعلاناتي».

   §6 is updated to match (Task 19).
7. **"Marks" are shown as the approval route's steps** (decision, note, date), beside the printed PDF. The API has no list of marks, and the cards themselves are on the PDF.
8. **Client-worded copy** (no server wording exists):
   - the attention reasons, «خطوة القرار الأخير لدى من لم يعد المدير العام» and «صاحب الخطوة الحالية لا يدير وحدة تنظيمية نشطة»;
   - the field-type, kind and chip labels;
   - the pad's blank refusal «ارسم توقيعك أولاً.»;
   - the notes on the create, send, close, stamp and letterhead screens;
   - the six new 422s of Task 2's filters.
9. **The pickers lean on existing permissions:**
   - choosing a recipient needs `hr.employees.view`;
   - choosing an announcement's unit, the «جميع المستندات» unit filter, and switching registers need `departments.view`.

   Without them the screen says so and offers what it can.
10. **Blank table rows are dropped** before sending a template's values.
11. **The administrator reassigns a stuck step from the attention list and from the document's page** (via `approval_id`), with the general reassign endpoint the server already guards.
12. **Sending an announcement asks for confirmation**, since it cannot be edited afterwards.
13. **No «توقيعي» page on the dashboard.** The pad draws the signature the first time it is needed; viewing your own stays in the app (spec §15.1). `GET /api/me/signature` is unused here.

