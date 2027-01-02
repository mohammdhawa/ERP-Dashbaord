# ERP Dashboard — Complete Manual Test Scenarios

**Baseline:** `phase_1` at `291cce0` on 2026-09-28

**Test surface:** the browser dashboard only. Do not call, replay, or modify API requests. Browser DevTools may be used only to observe requests, console errors, storage, focus, and responsive layout.

**Purpose:** a release-regression pack for every user-reachable route, permission gate, action, form rule, empty/error state, responsive state, and cross-module workflow currently represented in the dashboard source.

> “Complete” here means complete coverage of the current reachable dashboard behavior and its documented data states. It does not mean every mathematical permutation of every field. Re-run the inventory whenever routes, permissions, fields, or backend rules change.

## 1. How to run this pack

Run against a non-production environment. Record each scenario as **Pass**, **Fail**, **Blocked**, or **Not applicable**. A scenario passes only when every expected result is observed. For failures, capture the route, account, time, entered values, screenshot/video, visible message, console error, and the observed request status if DevTools was already open.

Do not manufacture results with Postman, cURL, Swagger, the browser console, direct database edits, or DevTools request replay. Test-data states that cannot be created through the dashboard must be prepared by the environment owner before execution; the tester still verifies them only through the dashboard.

Recommended run order:

1. Prepare accounts and data in section 2.
2. Run global, authentication, and authorization scenarios first.
3. Run master-data modules before employee workflows.
4. Run notifications and audit last so earlier actions produce evidence.
5. Finish with cross-browser, responsive, accessibility, and end-to-end regression journeys.

## 2. Required test matrix

### 2.1 Accounts

| Account ID | Required state |
|---|---|
| `A-SUPER` | Active `super_admin`; company scope; all permissions. |
| `A-FULL` | Active non-system administrator with every non-super-admin permission at company scope. |
| `A-VIEW` | Active account with view permissions only for all modules and no create/update/delete/assign/value permissions. |
| `A-HR-UNIT` | Employee-linked account with employee/assignment/warning permissions scoped to one unit subtree. |
| `A-HR-MANAGED` | Employee-linked manager with HR permissions at managed-units scope and at least one managed department. |
| `A-AUDIT-BASIC` | `auth.audit.view` only. |
| `A-AUDIT-VALUES` | Audit view/value permissions plus company-wide view permissions needed to reveal audited module values; include salary permission for salary-value checks. |
| `A-NOROLE` | Active account with no role grants. |
| `A-MUSTCHANGE` | Active account whose temporary/admin-reset password requires a password change. |
| `A-DISABLED` | Disabled account with known credentials. |
| `A-LIMITED-GRANTER` | Role assignment permission plus a deliberately limited set of permissions it actually holds. |

Keep two ordinary active accounts available for cross-tab and “do not disable/delete yourself” tests. Never use the sole recoverable administrator for destructive scenarios.

### 2.2 Data

Prepare through the dashboard wherever possible:

- A four-level department hierarchy: root, division, section, and office; a second branch outside the scoped accounts; active and inactive records; managers; one parent with children; and enough rows for two pages.
- Active, inactive, described, undescribed, referenced, and unreferenced job titles; at least one title with default activity/grade suggestions.
- Employees inside and outside each scoped account’s reach; active, suspended, and terminated employees; linked managers; records with and without optional values; engineering and industrial classifications; at least 11 employees for pagination.
- Users linked to employees, one unlinked user, active and disabled users, multiple scoped grants, and enough users for pagination.
- Editable custom roles, an unused deletable role, a used role, and system roles.
- Current, historical, open-ended, embedded, and legacy assignment examples; warnings with and without an issuer.
- Read and unread notifications, supported and unsupported reference types, and more than one notification page.
- Audit entries for create/update/delete/auth/request/security events, null/empty/absent values, foreign keys, enums, booleans, JSON, and salary fields.

Ask the environment owner to pre-seed these otherwise hard-to-create UI states: a soft-deleted related employee/user, a deleted manager or issuer reference, an orphan department, a legacy/orphaned role grant, a legacy imported assignment, an unknown audit event, an unknown audit actor/target, a redacted audit value, and an account with no managed units. Label those records clearly as QA fixtures.

### 2.3 Result record

| Field | Record |
|---|---|
| Build/commit | |
| Environment URL | |
| Browser and version | |
| Viewport/zoom | |
| Account ID | |
| Scenario ID | |
| Result | Pass / Fail / Blocked / N/A |
| Actual result | |
| Evidence | Screenshot/video/log reference |
| Defect ID | |

## 3. Authentication, session, and account state

| ID | Scenario and steps | Expected result |
|---|---|---|
| AUTH-001 | Open a protected deep link while signed out. | The sign-in page appears; protected content does not flash. After a successful sign-in, navigation reaches an authorized destination. |
| AUTH-002 | Sign in once using an employee number and once using an email. | Both accepted identifiers authenticate the same eligible account and land on the dashboard. |
| AUTH-003 | Submit with both sign-in fields empty, then each field empty separately. | Required feedback is visible and submission is blocked or safely rejected without leaving the page. |
| AUTH-004 | Enter a syntactically unusual login value and a wrong password. | The UI does not pretend to validate an email-only format; it shows the generic invalid-credentials state and exposes no account-existence detail. |
| AUTH-005 | Use a valid login with a wrong password. | A 401 is represented by a clear generic error; password is not cleared or exposed unexpectedly; protected content is not shown. |
| AUTH-006 | Trigger server-side validation with an invalid submitted combination. | Any 422 field messages appear beside the corresponding fields; focus/error association is understandable. |
| AUTH-007 | Make five failed attempts within the configured minute, then try again during the lockout and after its countdown. | The 429/rate-limit state shows a retry countdown, disables retry while required, then permits a new attempt when the wait ends. |
| AUTH-008 | Sign in as `A-DISABLED`. | A dedicated disabled-account page/state appears rather than the generic credential error; no authenticated navigation is available. |
| AUTH-009 | Toggle password visibility twice before sign-in. | The input alternates between masked and visible without changing the value or moving focus unexpectedly. |
| AUTH-010 | Toggle light/dark mode on the sign-in screen, refresh, and sign in. | Theme changes immediately and persists across refresh and into the authenticated shell. |
| AUTH-011 | Sign in as `A-MUSTCHANGE`. Try browser Back, direct dashboard URL, and another protected URL before changing the password. | The standalone change-password screen is enforced; normal authenticated pages and their data cannot be used. |
| AUTH-012 | On required password change, test missing current password, new passwords of 7 and 129 characters, same-as-current password, and mismatched confirmation. | Each invalid case is rejected with specific field feedback; no password is changed. |
| AUTH-013 | Enter the wrong current password on the change-password page. | The current-password field receives the authentication error; the new password remains masked and no success state is shown. |
| AUTH-014 | Complete a valid required password change, then try the old password in another browser. | The new credentials work, the old password fails, other sessions are revoked, and fresh authenticated navigation works. |
| AUTH-015 | From the profile menu, perform a voluntary valid password change. | The same validation applies, success is clearly confirmed, and other sessions are invalidated as designed. |
| AUTH-016 | Refresh an authenticated protected page. | The session bootstraps without a false sign-in redirect or protected-data flash; the same route is restored when authorized. |
| AUTH-017 | Leave the app idle until the access token needs renewal, then perform a normal dashboard action. | Silent renewal keeps the session usable without duplicate errors or a visible token prompt. |
| AUTH-018 | Open the app in two tabs under the same account and let both become eligible for token renewal. | Tabs remain consistent; renewal does not create a request storm, repeated logout, or corrupt session. |
| AUTH-019 | Log out in tab 1 while tab 2 is open. | Both tabs lose authenticated access promptly; Back/refresh cannot reveal protected content. |
| AUTH-020 | Arrange an invalid/expired refresh session, then refresh or perform an action. | The user reaches `/session-expired`, receives an understandable explanation/action, and cannot keep using stale protected data. |
| AUTH-021 | While authenticated, navigate directly to `/signin`. | The app redirects to the authenticated home instead of offering a second login. |
| AUTH-022 | Sign out from the profile menu, then use Back and reload. | Tokens/session state are cleared, the sign-in page remains authoritative, and cached protected screens are not usable. |
| AUTH-023 | Disconnect the browser network while signed in, then reconnect. | A clear offline banner/state appears; the shell does not crash; recovery removes the banner and subsequent UI actions work. |
| AUTH-024 | Inspect local browser storage before login, after login, after refresh, and after logout. | Only the intended refresh/session coordination and preferences are persisted; the access token is not left in local storage; logout removes authentication artifacts. |

## 4. Routing, shell, navigation, and dashboard home

| ID | Scenario and steps | Expected result |
|---|---|---|
| NAV-001 | Visit each route from the sidebar and by direct URL. | Dashboard `/`, Departments `/departments`, Employees `/hr/employees`, Job Titles `/hr/job-titles`, Users `/users`, Roles `/roles`, Audit `/audit-log`, and Notifications `/notifications` render their correct pages when authorized. |
| NAV-002 | Visit `/hr/employees/{valid-id}` directly and from an employee row. | The same employee profile loads in both paths; Back returns predictably. |
| NAV-003 | Visit an unknown URL. | A branded 404 state appears with a safe way back; no unrelated page or stack trace is exposed. |
| NAV-004 | As `A-NOROLE`, try permission-gated URLs directly. | Each route resolves to `/no_access` or the access-denied page; data does not flash and browser Back cannot bypass the gate. |
| NAV-005 | As a user lacking one module permission, inspect the sidebar and dashboard tiles, then type that module URL. | Its sidebar item/tile is absent and the direct route is denied. Auth-only Notifications and Dashboard remain available. |
| NAV-006 | Expand and collapse the HR and System sidebar groups; navigate among their children. | Group state and active-child highlighting are coherent, only one intended target opens, and labels/icons remain aligned in RTL. |
| NAV-007 | Collapse the desktop sidebar, hover it, navigate, and expand it again. | The collapsed form remains usable, hover behavior does not cover essential controls incorrectly, and the chosen state is visually clear. |
| NAV-008 | At 991 px and below, open the sidebar, use the backdrop, select an item, and press Escape if supported. Repeat at 992 px. | Mobile overlay/backdrop behavior works below the breakpoint, closes after navigation, and transitions to the desktop layout at 992 px without trapped overlays. |
| NAV-009 | Use the header sidebar control repeatedly during navigation and loading. | No duplicate overlay, layout jump, or unreachable content occurs. |
| NAV-010 | Open the profile dropdown, notification dropdown, and another header control; click inside and outside them. | Dropdowns do not close on legitimate internal interaction, close on intended outside/navigation actions, and do not overlap incorrectly. |
| NAV-011 | Use the keyboard from the top of a page and activate the skip link. | Focus moves to the main landmark; the focused target is visible and screen content is not obscured. |
| NAV-012 | Navigate all shell controls using Tab, Shift+Tab, Enter, Space, and Escape. | Focus order is logical, visible focus is never suppressed, controls have useful accessible names, and overlays do not trap focus after closing. |
| NAV-013 | Navigate through every route and inspect the browser/tab title. | The title reflects the current screen and does not remain stale after client-side navigation. |
| NAV-014 | Switch light/dark theme from the authenticated header, reload, sign out, and sign back in. | Theme is applied consistently to shell, tables, forms, modals, errors, and sign-in; preference persists. |
| NAV-015 | On Arabic data, inspect headings, inputs, icons, badges, dates, numbers, and mixed Latin identifiers. | RTL flow is correct while codes, email addresses, IDs, and numeric content remain readable. |
| NAV-016 | Sign in as an account with no module-view permission. | Dashboard shows its no-module-access guidance instead of empty/broken protected tiles; Notifications remains reachable. |
| HOME-001 | Sign in as `A-FULL`. | Greeting uses the current account/employee name; role labels are accurate; all authorized module tiles are visible. |
| HOME-002 | Sign in as `A-NOROLE`. | A clear no-role/no-module state appears; the page does not invent roles. |
| HOME-003 | Compare Dashboard tiles for view-only, scoped, and full accounts. | Departments, Employees, Users, and Roles tiles appear strictly by their view permissions; tile navigation respects the same guards. |
| HOME-004 | Create/read notifications, then click the unread summary/link on Dashboard. | The unread value is current enough for the UI design and the link opens Notifications. No unsupported “live statistics” are implied. |

## 5. Permission and scope enforcement from the UI

| ID | Scenario and steps | Expected result |
|---|---|---|
| ACL-001 | For every permission-gated route, compare `A-VIEW`, a user without view access, and `A-FULL`. | View access controls both navigation visibility and direct-route rendering; unauthorized data never flashes. |
| ACL-002 | For Departments, Employees, Job Titles, Users, Roles, Assignments, and Warnings, compare accounts missing create/update/delete permission. | The corresponding buttons/actions are absent or disabled with a meaningful reason; row clicks do not become a hidden mutation path. |
| ACL-003 | Sign in as `A-HR-UNIT`; compare employees in the selected unit, its descendants, a sibling branch, and a parent branch. | Unit scope includes the selected subtree only. Out-of-scope records/actions/fields follow the designed denial or redaction state. |
| ACL-004 | Sign in as `A-HR-MANAGED`; add/remove a department managed by its linked employee, then reload. | Managed-units reach follows current managed departments and their allowed descendants; it is not treated as permanent company scope. |
| ACL-005 | Use a managed-scope account that is unlinked, linked to a deleted employee, or has no managed unit. | The dashboard shows an empty/limited result with useful explanation and does not silently grant company access. |
| ACL-006 | Give a field permission (`viewSalary`, `viewIdentity`, or `viewValues`) without the underlying record/module view permission. | The field permission alone reveals nothing and does not add an unauthorized route/action. |
| ACL-007 | Give a scoped grant to a permission documented as company-only/inert under scope. | The UI warns that the scope will not make that permission effective and does not misrepresent effective access. |
| ACL-008 | Change the current user's own effective roles/permissions from an authorized second account; then navigate or refresh in the first account. | Menu, routes, buttons, and field visibility refresh to the new effective permissions without requiring unsafe stale access. |
| ACL-009 | Attempt the same disallowed action via direct URL, row click, keyboard activation, and stale open modal after permission removal. | Every path fails safely; UI hiding is not the only protection, and the user receives a coherent denial/recovery state. |
| ACL-010 | Use two tabs, remove a permission in one administrative session, then retry an already-open action in the affected user's tab. | The stale tab cannot complete the unauthorized mutation; after refresh/auth update, its UI gates match reality. |
| ACL-011 | Compare an out-of-scope record with a deleted/missing record by opening known URLs. | The UI does not leak sensitive existence details beyond the designed 403/404 behavior. |
| ACL-012 | Review all disabled controls and hover/focus them. | Disabled reasons are available where the restriction is not obvious; disabled actions cannot be triggered by keyboard or rapid clicks. |

## 6. Shared lists, tables, forms, and feedback

Run these checks on at least Departments, Employees, Job Titles, Users, Roles, Notifications, and Audit where the capability exists.

| ID | Scenario and steps | Expected result |
|---|---|---|
| UI-001 | Load a populated list normally. | A loading state appears only while needed, headers/rows align, and the final row count/pagination is coherent. |
| UI-002 | Use a fixture/filter that returns zero rows. | A specific empty/no-results state appears rather than a blank body; reset/create guidance is appropriate to permissions. |
| UI-003 | Cause or use a prepared list-load failure, then choose Retry. | An error state is distinguishable from empty, Retry repeats the load once, and stale rows are not presented as current. |
| UI-004 | Change rows per page among 10, 50, and 100. | Page size, range/count, and available rows update consistently and the current page is corrected if necessary. |
| UI-005 | Navigate with next/previous, direct page selection, and ±10-page controls on a large fixture. | Each control lands on the indicated page, boundary controls disable correctly, and duplicate fetches/rows do not appear. |
| UI-006 | Sort a supported column three times. | State cycles ascending → descending → default; indicator/`aria-sort`, row order, and URL state where supported agree. |
| UI-007 | Apply a filter/search while on a later page. | Results reset to page 1 and do not show an invalid empty page caused only by the former page number. |
| UI-008 | Click a row after selecting text inside it; then click links, checkboxes, switches, menus, and action buttons inside the row. | Text selection and inner controls do not trigger the row-level detail navigation. |
| UI-009 | Trigger detail, edit, and delete controls using mouse and keyboard. | Each control has a precise accessible name containing the target context and triggers only its intended action. |
| UI-010 | Open a create/edit form, change a value, and attempt close via X, Cancel, backdrop, Escape, route navigation, and browser Back. | Dirty-state protection appears for supported exits; choosing Stay preserves edits and choosing Discard exits without saving. |
| UI-011 | Open an edit form and save without changing anything. | The UI closes or reports no change without sending a misleading mutation/success state. |
| UI-012 | Double-click Save and press Enter repeatedly during a slow save. | Only one logical mutation occurs; the button shows progress and prevents duplicate submission. |
| UI-013 | Enter server-invalid or duplicate data after client validation passes. | Field/server errors are retained and displayed near the correct input; entered data is not unnecessarily lost. |
| UI-014 | Cancel a destructive confirmation, then repeat and confirm it. | Cancel makes no change; Confirm performs one mutation, reports success/failure, and refreshes the affected list. |
| UI-015 | Delete the only row on the last page. | The list moves to the previous valid page rather than remaining on an impossible page. |
| UI-016 | Observe success, validation, access-denied, conflict, and unexpected-error feedback. | Messages are readable, do not expose raw stack traces, and remain long enough or persistent enough to act on; repeated actions do not create a toast flood. |
| UI-017 | Enter `<script>alert(1)</script>`, quotes, Arabic/Latin mixed text, and leading/trailing spaces in safe text fields. | Values render as text, never execute, and trimming/preservation follows the field contract without breaking layout. |
| UI-018 | At 200% zoom and narrow width, inspect long codes, email, names, descriptions, badges, and action groups. | Important values remain readable via wrapping/scrolling; controls do not overlap, disappear, or become unreachable. |

## 7. Departments

| ID | Scenario and steps | Expected result |
|---|---|---|
| DEP-001 | Open Departments with a populated hierarchy. | Both list and full-tree capabilities load; codes, names, parent, level, sector, status, manager, and creation date display correctly. |
| DEP-002 | Compare root and child rows. | Root shows the designed root label; children resolve the correct parent; unavailable/deleted relations use an explicit fallback rather than a false name. |
| DEP-003 | Inspect a division with its own sector and descendants inheriting that sector. | The division shows its sector; descendants show the inherited sector state/indicator accurately. |
| DEP-004 | Inspect managers with and without `hr.employees.view`, including the deleted-manager fixture. | Authorized live managers link to employee profiles; without employee view the value is non-linking; a deleted relation is explicitly identified. |
| DEP-005 | Switch between list and tree during a normal load. | The selected view renders the same underlying records, keeps coherent state, and does not duplicate loading/errors. |
| DEP-006 | Search by name, code, level label, and sector label, including a descendant whose ancestors do not match. | Matching records are found and the necessary ancestors remain visible for context; matching branches auto-expand. |
| DEP-007 | While search is active, try the list/tree toggle and then clear search. | The toggle follows its documented disabled state during search; clearing restores normal view controls and hierarchy state. |
| DEP-008 | In tree view use Expand all and Collapse all, then manually toggle one branch. | All valid branches respond, leaves do not show false expanders, and manual state remains coherent. |
| DEP-009 | Inspect tree depth, connectors, descendant counts, inactive nodes, and the orphan fixture. | Visual hierarchy and counts are accurate; inactive state is identifiable; orphan records appear in an explicit orphan grouping rather than disappearing. |
| DEP-010 | Force/use a prepared tree-load error and retry it. | Tree error/retry is distinct from a legitimate empty hierarchy; retry restores the tree without corrupting list state. |
| DEP-011 | Open Create and submit missing name, a name over 255 characters, code over 50, invalid/missing level, and description over 1000. | Each boundary is rejected at the relevant field; no department is created. |
| DEP-012 | Create a valid root department with blank optional code, parent, manager, and description. | Creation succeeds; blank optionals remain blank; the new root appears in list/tree and audit where permitted. |
| DEP-013 | Create each child level and inspect available parent options. | Only valid previous-level parents are offered; the resulting hierarchy is correct. A manual-ID fallback is available when full pickers are not authorized/complete. |
| DEP-014 | Create/edit a level-2 division and choose each sector value. Then inspect non-level-2 records. | Level 2 offers Administrative Offices and Administrative Bodies; other levels do not accept their own sector and instead show inheritance where applicable. |
| DEP-015 | Change a division to another level after choosing a sector. | The no-longer-applicable sector is cleared/omitted and does not remain as hidden stale data. |
| DEP-016 | Assign/change/clear a manager using the picker; repeat under an account lacking employee-list permission using the manual-ID path. | Valid choices save and resolve correctly; clear removes the relation; fallback validates IDs and does not expose the full employee directory. |
| DEP-017 | Open a department whose current parent/manager is outside the currently loaded picker page or scope. | The current value remains represented and is not silently cleared; partial-picker warnings explain limitations. |
| DEP-018 | Edit name, code, level/parent, description, active state, and manager one at a time. | Each saved field persists after reload, updates both list/tree, and produces consistent related displays. |
| DEP-019 | Try to create a circular/invalid hierarchy or choose an invalid parent through available UI paths. | Invalid choices are unavailable or rejected with a useful message; the existing hierarchy remains intact. |
| DEP-020 | Toggle a department inactive and inspect it in list/tree and employee/role pickers. | Inactive status is visible and picker behavior/labels do not mislead the tester into treating it as active. |
| DEP-021 | Attempt to delete a parent with children from list and tree. | Delete is disabled or blocked with an explicit child-dependency reason; no descendants are lost. |
| DEP-022 | Delete an unreferenced leaf, first canceling and then confirming. | Cancel preserves it; confirm removes it from both views, adjusts pagination if needed, and reports success. |
| DEP-023 | Attempt to delete a department referenced by employees/other records. | The conflict is understandable and persistent enough to read; the department remains present and usable. |
| DEP-024 | Create/edit/delete a department while the tree has cached expanded branches, then switch views and reload. | Tree invalidation is correct: no stale node, duplicate node, wrong count, or missing parent remains. |

## 8. Employees — list, filters, and profile

| ID | Scenario and steps | Expected result |
|---|---|---|
| EMP-001 | Open Employees with no filters, then reload and use browser Back/Forward after visiting a profile. | The list loads with stable default ordering; route/history returns to the prior list state without stale profile data. |
| EMP-002 | Search separately by employee number, first/middle/last/full name, Arabic text, and a no-match value. | Search is debounced, matching rows are correct, no-result state is explicit, and old requests do not overwrite newer search text. |
| EMP-003 | Filter status by Active, Suspended, and Terminated. | Each option returns only its intended status and the badge/label matches the stored value. |
| EMP-004 | Filter by department and job title, including inactive choices already used by employees. | Results match the selected relation; retained inactive values are clearly labeled rather than disappearing. |
| EMP-005 | As a salary-authorized user, filter by activity; repeat as a user without salary permission. | Authorized filtering returns the chosen activity. Without salary access, the filter and any inferred salary-classification data are absent. |
| EMP-006 | Combine search, status, department, job title, and activity, then use Reset. | Filters combine rather than replace one another; Reset returns to defaults and page 1. |
| EMP-007 | Sort employee number, first/full name, last name where exposed, hire date, and creation date through all sort states. | Server order, sort indicator, and current URL query agree; the third activation restores default order. |
| EMP-008 | Configure filters, sort, page, and page size; copy the URL into a second tab. | The second tab reproduces the same shareable list state; invalid/stale query values recover safely. |
| EMP-009 | Inspect columns under `A-FULL`, `A-VIEW`, and scoped/field-limited accounts. | Employee number, name, title, department, phone, hire date, and status are accurate. National ID appears only with identity permission and uses the designed lock/redaction state when record scope blocks it. |
| EMP-010 | Select text in a row, activate the row with mouse/keyboard, and use its detail/edit/delete actions. | Text selection does not navigate; row/detail opens the profile; edit/delete appear strictly by permission and act on the correct employee. |
| EMP-011 | Delete an unreferenced QA employee, first canceling, then confirming; repeat on the last row of a page. | Confirmation identifies the employee; cancel is inert; confirmed deletion refreshes the list and corrects the page. |
| EMP-012 | Attempt to delete an employee with protected dependencies. | A useful conflict/error is shown and the employee remains unchanged; the UI does not optimistically remove the row permanently. |
| EMP-013 | Open a valid profile, rapidly switch to another profile, then open a missing/forbidden ID. | The correct current employee is shown; previous profile data is cleared during transition; forbidden shows non-retry access denial, while other load errors offer Retry. |
| EMP-014 | On the profile header inspect name, number, status, hire date, job title/department, and manager link. | Values match the list/form; manager links only when permitted and target exists; missing/deleted values have explicit fallbacks. |
| EMP-015 | Open Overview and inspect Identity, Personal, Contact, Military, Education, Work, and Salary sections plus fill counts. | Each section shows saved values and accurate completion/fill counts; empty, false, zero, and unknown are not conflated. Salary is visible only when authorized for that record. |
| EMP-016 | With salary permission but no record scope, open a known out-of-reach profile. | The designed out-of-reach explanation/redaction appears; salary data and other protected values never flash. |
| EMP-017 | Compare profile tabs for accounts with assignment, warning, audit, and update permissions present or absent. | Overview is available when the profile is viewable; Assignments, Warnings, Audit, and Edit surface only under their respective gates. |

## 9. Employees — create and edit form

### 9.1 Form shell and identity

| ID | Scenario and steps | Expected result |
|---|---|---|
| EFORM-001 | Open Create Employee and inspect tabs as users with and without salary access. | Identity, Personal, Contact, Military, Education, and Work are present; Classification appears only with salary permission. Fixed footer/save controls remain reachable. |
| EFORM-002 | Attempt to save with all fields blank. | Required identity/work feedback appears, the first invalid tab is selected, its tab is marked, and focus moves to the first actionable error. |
| EFORM-003 | Fill first, middle, and last names and each gender option; test missing required names/gender and overlong server-bound text. | Required and length rules are enforced; saved full name is assembled correctly and remains readable in RTL. |
| EFORM-004 | Leave employee number blank on create, then save a valid employee. | A unique number is generated and displayed after creation. It is not silently reused from another employee. |
| EFORM-005 | Enter a valid custom employee number, a duplicate, and leading/trailing spaces. On edit, try to clear the number. | Valid unique input persists; duplicate is rejected clearly; normalization is consistent; the existing number cannot be cleared in edit. |
| EFORM-006 | As an identity-authorized user, set/change/clear national ID and test over 50 characters; repeat without identity permission. | Authorized values obey the limit and persist. Without permission the field/value is absent and not submitted or overwritten. |
| EFORM-007 | Fill and clear mother’s name and other optional identity values. | Optional values can be left blank/cleared and do not reappear after reload. |
| EFORM-008 | Change data, attempt every close/navigation method, choose Stay once and Discard once. | Stay preserves all tab values and current tab; Discard exits without partial creation/update. |
| EFORM-009 | Submit while a lookup is loading or partially unavailable. | Save cannot bind the wrong lookup value; clear loading/partial/fallback guidance is visible and manual-ID behavior follows permissions. |

### 9.2 Personal, contact, military, and education

| ID | Scenario and steps | Expected result |
|---|---|---|
| EFORM-010 | Set birth date to yesterday, today, and a future date. | Only a date before today is accepted; invalid dates identify the Personal tab and field. |
| EFORM-011 | Set birth place, each available origin/residence governorate, nationality, second nationality, then clear optionals. | The 14 governorates are selectable as designed; defaults are not falsely stored when untouched; clearable optionals stay cleared. |
| EFORM-012 | Cycle marital status through Single, Married, Divorced, and Widowed. Set wives to 0/4/5 and switch away from Married. | Wives is enabled only for Married, accepts at most 4, and is cleared/sent as 0 when not applicable. |
| EFORM-013 | Set sons/daughters to 0, 50, 51, negative, and non-integer values. | Only valid integer boundaries are accepted; derived children total is read-only and equals sons plus daughters. |
| EFORM-014 | Enter primary/secondary phone, valid/invalid email, and an address at/over 1000 characters; clear them on edit. | Email and length errors are specific; optional contact values save and can be cleared without stale display. |
| EFORM-015 | Cycle military service through unset, Yes, and No; add/remove a discharge date. | Tri-state is preserved distinctly. Dependent date behavior is coherent and cleared values do not return. |
| EFORM-016 | Select every education level option, qualification, specialization, graduation tri-state, and graduation date; then clear optionals. | All 13 levels are represented correctly; unknown/yes/no remain distinct; saved and cleared values match Overview. |

### 9.3 Work placement and automatic assignment behavior

| ID | Scenario and steps | Expected result |
|---|---|---|
| EFORM-017 | Choose a department and job title from pickers, then use manual-ID fallbacks under restricted lookup permissions. | Valid relations resolve after save; fallback does not expose unauthorized directory data and invalid IDs produce clear errors. |
| EFORM-018 | Select active and retained inactive job titles/departments. | Active choices are prioritized; inactive current/legacy values are labeled and not silently replaced. |
| EFORM-019 | Choose a department with a manager, save, and inspect the employee profile/current assignment. | Manager/organizational context is derived consistently and links only when permitted. |
| EFORM-020 | On create, choose a title with default activity and grade while those fields are blank. Then override both. | Defaults are suggestions only: they populate when eligible, are visually identifiable as suggestions, and remain user-overridable. |
| EFORM-021 | Enter activity/grade first, then choose a title with defaults. | Explicit user values are not overwritten by later title selection. |
| EFORM-022 | Under a scoped salary account, choose a title whose suggested classification is not writable. | The form handles the suggestion safely; if the server rejects untouched suggestions, it retries/recovers as designed without losing the employee or inventing authorization. |
| EFORM-023 | Select each employment type and status value, set workplace, and clear optional work fields. | Values map to their correct labels and persist without enum drift. |
| EFORM-024 | Test hire date with blank/valid values. The last day is no longer the form's (2026-12-31): see E2E-144. | A blank or valid hire date follows the contract; no last day can be typed. |
| EFORM-025 | Edit only department, only title, and only organizational grade on separate employees. | Each effective organizational change automatically records an internal-transfer assignment dated today, without duplicate assignment entries. |
| EFORM-026 | Edit non-organizational fields only. | No spurious assignment is created. |

### 9.4 Salary/classification fields

| ID | Scenario and steps | Expected result |
|---|---|---|
| EFORM-027 | As `A-FULL`, cycle activity, organizational grade 1–5, experience grade 1–5, and distinction boundary 0/255/256/negative. | Valid values persist with correct labels; out-of-range distinction is rejected. |
| EFORM-028 | Choose Engineering, set engineering rank, then switch to a non-engineering activity. | Engineering rank is available only for Engineering and is cleared/omitted when activity changes. |
| EFORM-029 | Choose Industrial, set industrial years, then switch to a non-industrial activity. | Industrial years is available only for Industrial and is cleared/omitted when no longer applicable. |
| EFORM-030 | Cycle each tri-state pay/classification flag through unset, Yes, and No. | All three states save distinctly and render accurately in profile/audit. |
| EFORM-031 | Choose System salary mode after entering an agreed salary. | Agreed salary is disabled and cleared/omitted for System mode. |
| EFORM-032 | Choose Agreement salary mode and test blank, zero, negative, valid integer, valid two-decimal, and three-decimal salary. | Agreement requires a positive salary with at most two decimal places; only valid values save. |
| EFORM-033 | Test Sham Cash with 15 digits, exactly 16 digits, 17 digits, spaces, and letters. | Only exactly 16 digits is accepted; the value is displayed safely and is not reformatted destructively. |
| EFORM-034 | As a user without salary permission, edit several non-salary fields on an employee that has salary data. | All 12 gated salary/classification fields remain hidden and are not cleared or changed by the save. |
| EFORM-035 | As an authorized user, change one gated salary field only. | Only the intended change is reflected; unchanged gated fields retain their existing values. |

### 9.5 Submission, recovery, and consistency

| ID | Scenario and steps | Expected result |
|---|---|---|
| EFORM-036 | Create one minimal valid employee and one fully populated employee. | Both save successfully; minimal optional fields stay empty and every full value matches list/profile after reload. |
| EFORM-037 | Cause validation errors on multiple tabs and submit. Fix them one at a time. | Invalid tabs remain marked until resolved; each submit focuses the earliest remaining error and never loses valid data on other tabs. |
| EFORM-038 | Trigger a general server error not tied to one field. | A focusable error banner explains failure; the form remains editable and no duplicate employee/update is created. |
| EFORM-039 | Save while clicking twice and navigating in another tab. | One logical record/update is produced; pending state prevents accidental duplication and final navigation is coherent. |
| EFORM-040 | Edit a record, save, reopen, and compare every visible field with Overview and Audit. | Form, profile, list, and audit representations agree, including blank versus zero versus No versus unknown. |

## 10. Employee assignments

| ID | Scenario and steps | Expected result |
|---|---|---|
| ASN-001 | Open Assignments on a profile with history. | Entries are newest first; the current entry is identified; open-ended dates show an “ongoing” equivalent; page count is coherent. |
| ASN-002 | Compare embedded modern relations, legacy imported text, deleted relations, and missing values. | Each is represented honestly; legacy data is not falsely linked and soft-deleted/missing relations do not break the table. |
| ASN-003 | Inspect assignment capabilities under view-only, create, update/delete-only, and no-view permissions. | The module supports view/create only: no edit/delete action is invented; Add appears only with create permission. |
| ASN-004 | Open Add Assignment and submit without date or reason; test a future date and each available reason. | Date and reason are required, future dates are rejected, and all six reasons save with correct labels. |
| ASN-005 | For department, job title, and grade, test Keep, Set, and Clear modes independently. | Keep copies current value, Set uses the selected/manual value, Clear stores an explicit removal; controls match the chosen mode. |
| ASN-006 | Use picker and manual-ID paths for assignment relations. | Valid IDs resolve; invalid IDs fail clearly; restricted accounts do not gain directory browsing through the modal. |
| ASN-007 | Add a later-dated assignment with changed department/title/grade and notes. | The previous assignment closes on the preceding day, the new one becomes current, and employee work details update consistently. |
| ASN-008 | Add a later assignment that keeps all three organizational values. | The historical event is recorded with the chosen reason/notes without corrupting current placement. |
| ASN-009 | Add a date equal to or before the current assignment start. | The warning explains that the current entry will be amended rather than appended; confirming produces the documented amendment with no impossible overlapping range. |
| ASN-010 | Enter notes at 2000 and 2001 characters. | The maximum is accepted and the overflow is rejected without truncating silently. |
| ASN-011 | Modify the modal and close it through all supported exits. | Dirty confirmation protects changes; discard does not create or amend an assignment. |
| ASN-012 | Paginate assignment history, add a new current assignment, and reload. | Current/newest entry remains visible and correctly marked; pagination/counts update without duplicate history. |

## 11. Employee warnings

| ID | Scenario and steps | Expected result |
|---|---|---|
| WRN-001 | Open Warnings on a profile with multiple records. | Sequence, type, book number, issue date, issuer, and notes display correctly in server order. |
| WRN-002 | Compare warning buttons under view/create/update/delete permission combinations. | Add/Edit/Withdraw surfaces strictly follow the respective permissions. |
| WRN-003 | Create with missing type/date, future issue date, type over 255, book number over 50, and notes over 5000. | Each invalid boundary is rejected at its field; sequence is never user-editable. |
| WRN-004 | Create minimal and fully populated valid warnings. | Both save; the server assigns/renumbers sequence; optional values remain truly empty when omitted. |
| WRN-005 | Choose/change/clear an issuer through picker and manual-ID paths. | Valid issuer resolves, clearing works, invalid IDs fail safely, and lookup access is not broadened. |
| WRN-006 | Inspect a warning whose issuer was soft-deleted. | The historical issuer relationship remains understandable and does not link to an inaccessible/broken profile. |
| WRN-007 | Edit each mutable warning field and reload. | Changes persist, sequence remains server-controlled, and audit/history remains coherent where visible. |
| WRN-008 | Try to leave a dirty create/edit modal, choosing Stay and Discard. | Dirty guard works; discard does not create a partial warning. |
| WRN-009 | Cancel the delete confirmation, then confirm it. | Language makes clear this is a soft withdrawal; cancel is inert; confirm removes it from active view while preserving auditable history. |
| WRN-010 | Withdraw a warning from the middle and from the last page. | Remaining warnings are renumbered as designed and pagination returns to a valid page. |

## 12. Job titles

| ID | Scenario and steps | Expected result |
|---|---|---|
| JOB-001 | Open Job Titles with populated data. | Name, default organizational grade, default activity, description status, active state, and permitted actions are accurate. |
| JOB-002 | Search by full/partial name, rapidly change the query, and enter a no-match value. | Search is debounced; the newest query wins; no-results is distinct from load failure. |
| JOB-003 | Filter Described = Yes and No, Active = Yes and No, and combine filters. | Each filter returns only matching records and combinations intersect correctly. |
| JOB-004 | Sort by name and creation time ascending/descending; use the name header through its third/default state. | Row order, controls, and sort indicator agree; default order is restored on the third state. |
| JOB-005 | Open the “awaiting description” worklist/count, then describe one item. | Only undescribed titles appear; count decreases after a successful description and survives reload. |
| JOB-006 | Apply all filter types while on a later page, then Reset. | Every change returns to page 1; Reset restores defaults and removes stale count/query state. |
| JOB-007 | Create with blank name, name over 255, duplicate name, and description over 10,000 characters. | Invalid submissions are rejected with field-specific feedback and no duplicate record is created. |
| JOB-008 | Create a minimal active title and a fully populated title with grade 1–5, each activity 1–5, described state, and description. | Valid values save with the correct Arabic/business labels; optional defaults stay optional. |
| JOB-009 | Toggle Described without a description, then add/remove description text. | The switch is stored as an explicit workflow flag and does not silently fabricate/remove text unless the UI clearly says so. Character count is accurate. |
| JOB-010 | Mark a title inactive and inspect employee create/edit pickers plus an employee already using it. | Inactive status is visible; it is not presented as a normal new active choice, while retained usage remains labeled and intact. |
| JOB-011 | Edit name, grade, activity, description, described state, and active state one at a time. | Each field persists after reload and feeds employee suggestion/display behavior correctly. |
| JOB-012 | Choose the employee-list action for a job title. | It opens `/hr/employees?job_title_id=…` with the correct filter and results; Back returns to the job-title state. |
| JOB-013 | Create/edit a title, change data, and attempt every modal exit. | Dirty guard protects changes; choosing Discard leaves the stored title unchanged. |
| JOB-014 | Delete an unreferenced title, cancel first, then confirm. | Cancel preserves it; confirm removes it and corrects the current page/count. |
| JOB-015 | Delete a title referenced by a current employee. | A 409/conflict explanation remains visible until dismissed; the title and employee relation remain unchanged. |
| JOB-016 | Delete a title referenced only by employee history. | Historical use still blocks deletion and is explained rather than orphaning history. |
| JOB-017 | Compare module behavior for view-only, create-only-without-view if constructible, update, and delete permissions. | The screen and actions reflect effective permissions consistently; mutation permission does not create an unintended browse surface. |

## 13. Users

| ID | Scenario and steps | Expected result |
|---|---|---|
| USR-001 | Open Users and paginate with 10/50/100 rows. | Name, email, linked employee, role grants/scopes, active state, and actions are correct across pages. |
| USR-002 | Search for a user located on a later server page by account name, email, employee full name, and employee number. | Whole-directory search lazily scans as designed and finds the account, not just the currently loaded page. |
| USR-003 | Change the search quickly, clear it mid-load, and test no match. | Search progress/status/count is understandable; stale page loads do not overwrite the newest query; clearing restores normal server pagination. |
| USR-004 | Use a prepared directory-search failure and choose Retry. | Failure is explicit, Retry resumes safely, and partial results are not mislabeled as the full directory. |
| USR-005 | Inspect live-linked, unlinked, and soft-deleted employee relations. | Each state is distinct; links appear only when authorized and valid. |
| USR-006 | Inspect users with company, unit, and managed-unit grants. | Grant chips identify role and scope clearly enough to distinguish multiple grants. |
| USR-007 | Create with missing employee/password, invalid email, password under 8, and an employee already linked to another user. | Validation is field-specific; uniqueness/conflict does not create a second account. |
| USR-008 | Create a valid user with picker-selected employee, blank email, 8+ character temporary password, and active state. | User is created, blank email remains null/empty, and first sign-in requires the intended password-change flow. |
| USR-009 | Create under an account without employee directory view using manual employee ID. | Valid ID works without exposing the picker directory; invalid/duplicate ID fails clearly. |
| USR-010 | Edit account name/employee link where supported, change/clear email, and relink/clear employee. | Nullable fields really clear; valid relinking updates displays; uniqueness prevents invalid linkage. |
| USR-011 | Edit while leaving password blank. | Existing password remains valid and the account is not forced into password change. |
| USR-012 | Set a new valid password from Edit. | Save succeeds, the user is required to change the temporary/admin-reset password, and old sessions/credentials behave as designed. |
| USR-013 | Inspect role information in the user form. | Roles are read-only there and direct the tester to the role-assignment workflow; they cannot be silently edited from the wrong screen. |
| USR-014 | Change a create/edit field and test close/route exits. | Dirty confirmation works and no partial account update occurs after discard. |
| USR-015 | As an updater, disable another active user and cancel/confirm the prompt. | Disabling requires explicit confirmation; cancel is inert; confirm updates the row and prevents future sign-in. |
| USR-016 | Re-enable a disabled user. | The intended no-extra-confirmation flow completes once, row state updates, and sign-in becomes eligible again. |
| USR-017 | Rapidly toggle different users and double-click one toggle. | Per-row pending state prevents overlap/duplicates; one row’s spinner does not block or mislabel another row. |
| USR-018 | Try to disable the current account. | Self-disable is unavailable with a clear reason; keyboard/mouse cannot bypass it. |
| USR-019 | Try to delete the current account; delete another unused QA account with cancel/confirm. | Self-delete is disabled; cancel preserves the other user; confirm deletes only the selected account and adjusts pagination. |
| USR-020 | Attempt to delete an account with protected grants/history. | Conflict/failure is clear and the row is restored/retained; related history is not corrupted. |

## 14. Roles, permission matrix, and scoped grants

### 14.1 Role records and permission matrix

| ID | Scenario and steps | Expected result |
|---|---|---|
| ROLE-001 | Open Roles and paginate. | Arabic label, machine name, system badge, description, permission badges, and actions are accurate. |
| ROLE-002 | Open Create Role and inspect every permission group. | All 31 current permissions are represented, grouped by module; field-level permissions are labeled/explained and counts are correct. |
| ROLE-003 | Toggle an entire group, individual children, and then some children. | Parent checkbox selects/clears all children and shows an indeterminate state for a partial selection; counts update immediately. |
| ROLE-004 | Create with blank/over-255/duplicate name, over-255 label/description, then valid minimal input. | Invalid values are rejected specifically; valid unique machine name creates one custom role. |
| ROLE-005 | Create a role with an empty permission matrix. | A clear warning requires deliberate confirmation or correction; the saved result exactly matches the user’s confirmed choice. |
| ROLE-006 | Create a role with selected view, mutation, and field permissions. | Creation synchronizes the exact selected set; no unselected permission is added. |
| ROLE-007 | Edit role metadata without touching the permission matrix. | Metadata changes save while the existing permission set remains unchanged. |
| ROLE-008 | Edit the permission matrix, adding and removing several permissions. | Only the final selected set remains after reload; current-user access refreshes promptly if its own role changed. |
| ROLE-009 | As `A-LIMITED-GRANTER`, open/create/edit a role containing permissions the caller does not hold. | Missing-caller-permission danger is visible; the dashboard/server refuses unauthorized grant escalation rather than merely hiding the warning. |
| ROLE-010 | Select `auth.roles.assign` without `auth.roles.view`, or other dependency-sensitive combinations. | The UI warns about the ineffective/awkward combination and never implies broader access than will exist. |
| ROLE-011 | Change role values and test X, Cancel, backdrop, Escape, route change, and browser Back. | Dirty guard covers supported exits; Stay preserves selections and Discard restores stored data. |
| ROLE-012 | Inspect a system role. | Edit and delete are disabled with a reason; assignment remains possible only when authorized. |
| ROLE-013 | Delete an unused custom role with cancel/confirm. | The confirmation explains impact; cancel is inert; confirm deletes only the intended role and corrects pagination. |
| ROLE-014 | Attempt to delete a role that still has grants or is protected. | A clear conflict/protection state appears and no grant/user is silently orphaned. |
| ROLE-015 | Rename/edit/delete a role affecting the current user from another admin. | The current user’s role labels, sidebar, route access, and actions refresh to effective permissions; stale UI cannot perform removed actions. |

### 14.2 Assign and revoke role grants

| ID | Scenario and steps | Expected result |
|---|---|---|
| GRANT-001 | Open the assignment card with and without `auth.roles.assign`. | Only authorized users can see/use assignment/revocation controls; role viewing alone is read-only. |
| GRANT-002 | Load role and user pickers when records span multiple pages. | Full picker aggregation includes all eligible records once; progress/partial failure is explained and does not mislabel an incomplete set as complete. |
| GRANT-003 | Under no user-view permission, assign using a manual user ID. | The fallback permits the targeted action without exposing the whole user directory; invalid IDs fail safely. |
| GRANT-004 | Assign a normal role at Company scope. | One grant chip appears with Company scope; the user receives the role’s effective company-wide permissions after refresh. |
| GRANT-005 | Assign at Unit scope using picker and manual unit ID. | Unit is required, identified on the chip, and access applies to that unit plus its permitted subtree—not siblings or ancestors. |
| GRANT-006 | Choose Unit scope without a unit or with an invalid/inactive unit. | Submission is blocked/rejected with a useful unit error and creates no partial grant. |
| GRANT-007 | Assign at Managed Units scope to a linked manager with managed departments. | Chip identifies managed scope and resulting access follows currently managed units. |
| GRANT-008 | Assign Managed Units to an unlinked user, deleted employee link, or employee with no managed departments. | A strong warning/empty-effective-scope state appears; it never falls back to company access. |
| GRANT-009 | Assign the same role with multiple distinct scopes to one user. | Each grant is separately visible and effective reach is the union of valid scopes without duplicate chips. |
| GRANT-010 | Attempt an exact duplicate grant. | The duplicate is prevented or handled idempotently with a clear message; no indistinguishable duplicate grant is created. |
| GRANT-011 | Assign a scoped role containing only company-only/inert permissions. | The UI refuses a wholly ineffective scoped grant or makes its ineffectiveness unmistakable. |
| GRANT-012 | Assign a scoped role mixing scoped-effective and company-only permissions. | Warning lists/explains ineffective portions; only valid scoped permissions become effective. |
| GRANT-013 | As `A-LIMITED-GRANTER`, attempt to grant a role/permission not held by the caller, change an existing grant to broaden it, and revoke a permission/grant beyond the caller’s rights. | GAP-16 enforcement is consistent: grant, broaden/change, and revoke operations are limited to permissions the caller holds; no privilege escalation succeeds. |
| GRANT-014 | As a non-super-admin, attempt to grant or revoke `super_admin`. | The action is unavailable or rejected; only a current super-admin may manage it. |
| GRANT-015 | As `A-SUPER`, assign `super_admin` and inspect available scopes. | Only Company scope is allowed; unit/managed variants cannot be produced. |
| GRANT-016 | Revoke one exact grant from a user with multiple grants, cancel first, then confirm. | Confirmation identifies exact role/scope; cancel is inert; confirm removes only that grant. |
| GRANT-017 | Revoke all grants from a normal user, cancel first, then confirm. | Warning explains full access impact; confirmed action removes all grants and affected navigation/access updates. |
| GRANT-018 | Attempt to revoke the current user’s own exact/all grants. | A prominent self-impact warning appears; resulting behavior is safe and current effective access refreshes immediately if confirmed by an authorized account. |
| GRANT-019 | Inspect the legacy/orphaned grant fixture and try exact revoke, then revoke-all if permitted. | Exact revoke is disabled/explained when its identity cannot be represented; revoke-all offers the supported cleanup route without corrupting other users. |
| GRANT-020 | Modify department management after a managed-scope grant exists. | Effective access follows the new management graph after refresh and does not retain stale departments indefinitely. |

## 15. Notifications

| ID | Scenario and steps | Expected result |
|---|---|---|
| NOTIF-001 | Open Notifications with mixed read/unread data and paginate 10/50/100. | Newest items appear first; read/unread styling, total/unread count, page controls, and empty state are correct. |
| NOTIF-002 | Inspect the header badge at 0, 1, 99, and more than 99 unread notifications using fixtures. | Badge hides/reads correctly at zero and caps as `+99` above 99 without layout breakage. |
| NOTIF-003 | Open the header dropdown with more than six notifications. | It shows the latest six only, correctly marks unread items, and provides a working View all action. |
| NOTIF-004 | Click an unread notification with a supported employee reference. | It is marked read once, unread counts decrement, and navigation reaches the permitted employee destination/list behavior. |
| NOTIF-005 | Click supported Department, User, and Role references. | Each resolves to the correct dashboard module/destination; the dropdown closes after navigation. |
| NOTIF-006 | Click a reference whose target module is not permitted. | Read handling remains coherent, navigation is denied safely, and protected data does not flash. |
| NOTIF-007 | Click an unsupported reference type, a missing target, and an item without a reference. | Item is non-actionable or fails gracefully; it never navigates to a misleading unrelated record. |
| NOTIF-008 | Click an already-read notification. | It does not decrement the count again or generate duplicate read behavior; valid navigation still works. |
| NOTIF-009 | Rapidly click one unread item twice and open it from two tabs. | Count never becomes negative and the item reaches one consistent read state. |
| NOTIF-010 | Use a prepared mark-read failure. | Failure is reported safely, optimistic count is corrected/re-synced, and the item can be retried. |
| NOTIF-011 | Keep the tab visible for longer than one polling interval, then generate a notification elsewhere. | Header count refreshes on the intended ~60-second visible-tab cadence without a request flood. |
| NOTIF-012 | Hide/background the tab across an interval, generate a notification, then return. | Polling pauses while hidden and refreshes when visible again; count becomes current promptly. |
| NOTIF-013 | Open dropdown, click inside/scroll, click outside, and navigate with keyboard. | Legitimate internal interaction does not close it prematurely; outside/navigation closes it; focus returns logically. |
| NOTIF-014 | Compare two different users. | Notifications are owner-scoped: neither account can see the other’s items or infer their content. |

## 16. Audit log

### 16.1 List, filters, and URL state

| ID | Scenario and steps | Expected result |
|---|---|---|
| AUD-001 | Open Audit as `A-AUDIT-BASIC`; repeat without `auth.audit.view`. | Authorized account sees the read-only log; unauthorized route/sidebar access is denied with no data flash. No create/edit/delete controls exist. |
| AUD-002 | Load the default view and inspect the filter summary. | Newest-first ordering is active; `api_request` events are excluded by default and a visible chip/message explains that exclusion. |
| AUD-003 | Enable “include request events,” then disable it. | Request events appear/disappear consistently; counts/pages reset as needed and the control reflects the actual filter. |
| AUD-004 | Search the primary description field, change it rapidly, and clear it. | Debounce prevents stale overwrites; matching descriptions return; clearing restores the unfiltered default. |
| AUD-005 | Filter actor type by User and System. | User returns user-attributed rows; System returns system rows and clears/disables incompatible user selection. |
| AUD-006 | Select a user through the picker; repeat with manual user ID under restricted user-view permission. | Results match the actor; manual fallback does not expose the directory and invalid IDs fail clearly. |
| AUD-007 | Select individual and grouped model, authentication, and request events. | Multi-select groups produce the intended event union; parent/group control and selected chips/count stay synchronized. |
| AUD-008 | Set From and To dates individually, equal, reversed, and across day boundaries. | Dates are inclusive; a reversed range is rejected or clearly corrected; displayed Damascus timestamps fall into the expected local dates. |
| AUD-009 | Open Advanced filters, then filter auditable type and auditable ID. | Advanced active-count updates; ID is usable only with a type; target results match both. |
| AUD-010 | Filter by IP address and request ID, including exact copied values from a row/detail. | Exact related operations are returned and empty/invalid filters do not crash or expose raw query errors. |
| AUD-011 | Switch newest/oldest ordering and paginate. | Chronology is correct and stable across pages; no row is duplicated or skipped due only to sorting. |
| AUD-012 | Apply basic and advanced filters, copy the URL to another tab, reload, then use browser Back/Forward. | Filter disclosure, values, chips, sort, and page restore from URL; active advanced filters auto-open their section. |
| AUD-013 | Change any filter while on a later page, then Reset all. | Page resets to 1; Reset removes every basic/advanced filter and restores default request-event exclusion/newest order. |
| AUD-014 | Choose a request event or request-operation drilldown while request events were excluded. | The include-request control is forced on/disabled as needed so the selected data is not hidden by a contradictory filter. |
| AUD-015 | Compare empty states for “no audit exists,” “filters match nothing,” and default exclusion hiding only request events. | Each state explains the real condition and offers the appropriate reset/include action. |
| AUD-016 | Use a prepared 403 and a non-403 load failure. | 403 is an access-denied state without a misleading Retry; transient/other failures provide Retry. |
| AUD-017 | Leave Audit open while another action creates an audit event. | No hidden live polling is implied; the row appears only after explicit Refresh or a deliberate reload/filter action. |
| AUD-018 | Click Refresh with active filters and URL state. | Data refreshes once while the current intentional filters remain intact. |

### 16.2 Rows, detail, drilldown, and value visibility

| ID | Scenario and steps | Expected result |
|---|---|---|
| AUD-019 | Inspect row time display and activate its timestamp/detail control. | Absolute and relative Damascus time agree and update/render without timezone confusion. |
| AUD-020 | Inspect live user, soft-deleted user, system, and unknown actor fixtures. | Four actor states are distinguishable; deleted/unknown actors are not falsely linked to a live user. |
| AUD-021 | Inspect model/auth/request/security/unknown event rows. | Known events have correct readable labels/group badges; security-sensitive events are conspicuous; unknown event remains readable without crashing. |
| AUD-022 | Inspect live, deleted, missing, and unknown target types. | Live targets link only when both supported and permitted; other states use honest fallbacks and reveal no unauthorized values. |
| AUD-023 | Inspect Changed fields for 0, 1–3, and more than 3 fields. | Summary shows the first three and a correct `+n` count; zero-change events do not invent changed fields. |
| AUD-024 | Open a row by row click and by keyboard; also select text/click an inner link. | Detail opens accessibly from the row, while text selection and inner controls do not trigger duplicate navigation. |
| AUD-025 | In detail, inspect event/time, security alert, actor, target, IP, request ID, user agent, and description. Use every copy control. | Summary matches the row; copy controls place the exact intended text on clipboard and report success/failure accessibly. |
| AUD-026 | Start a request-ID drilldown, navigate its rows/pages, then restore prior filters. | Drilldown shows all audit rows from the operation, identifies the active request, and restores the exact pre-drilldown filter state. |
| AUD-027 | From an employee profile, open its Audit tab/trail and compare with the global audit result for that employee. | Relevant events agree; profile trail remains contextual and does not expose the global request-drilldown capability if it is not designed there. |
| AUD-028 | As `A-AUDIT-BASIC`, inspect create/update/delete details with changed values. | Field names may be visible as designed, but protected old/new values remain redacted/absent because `auth.audit.view_values` is missing. |
| AUD-029 | As `A-AUDIT-VALUES`, inspect values for a module where it has company-wide module view. | Permitted old/new values are revealed, with null, empty string, absent/not-recorded, and redacted represented as distinct states. |
| AUD-030 | Give value permission but only scoped/no underlying module view, then inspect the same event. | Values remain protected; audit-value permission never bypasses company-wide module authorization. |
| AUD-031 | Inspect employee salary changes with audit value/module view but without salary permission, then with salary permission. | Salary values remain redacted until every required permission is present; non-salary permitted values behave independently. |
| AUD-032 | Inspect create, update, and delete events. | Create shows new value only, delete old value only, and update clear before/after values without manufacturing the missing side. |
| AUD-033 | Inspect boolean, enum, JSON/object, blank, null, absent, and multiline values. | Booleans are human-readable; enums show raw and readable label where supported; JSON/multiline is safe and legible; state distinctions survive. |
| AUD-034 | Inspect department/user/employee/job-title foreign-key changes. | Authorized values resolve/link where supported; unresolved/deleted IDs remain identifiable without misleading live links. |
| AUD-035 | Enter malicious-looking text through a normal dashboard field, create its audit event, and inspect row/detail. | The value is escaped as text in both places and cannot execute markup/script. |
| AUD-036 | Perform ordinary audit reading, filtering, opening detail, copying, and refreshing; then refresh the audit list again. | Read-only interactions do not generate recursive audit-write noise. |

## 17. Responsive layout, accessibility, resilience, and browser safety

Run each route’s representative populated, empty, error, and modal state at 390, 768, 991, 992, and 1440 CSS pixels, then repeat the critical routes at 200% browser zoom.

| ID | Scenario and steps | Expected result |
|---|---|---|
| QUAL-001 | At each target width, inspect shell, page heading/actions, filters, cards, tables, pagination, and modals. | No content is cut off or overlapped; intended wrapping/horizontal scroll is available; primary actions remain reachable. |
| QUAL-002 | At 991 and 992 px, verify sidebar and backdrop transition on every top-level route. | Breakpoint behavior is consistent and no invisible backdrop blocks the desktop page. |
| QUAL-003 | At 390 px, open the longest employee form and role-permission form; scroll every tab/modal to its footer. | Header/body/footer remain usable, current field stays visible when focused, and Save/Cancel do not cover content. |
| QUAL-004 | At 200% zoom, use filters and tables with long Arabic names, emails, IDs, badges, and descriptions. | Text reflows or scrolls without loss of meaning; no action is available only by precise pointer positioning. |
| QUAL-005 | Complete sign-in, navigation, table operations, create/edit modal, confirm dialog, profile tabs, and logout using keyboard only. | Every operation is reachable; focus indicator is visible; order is logical; Enter/Space semantics are correct. |
| QUAL-006 | Open and close every modal/dropdown with keyboard while noting focused element before open. | Focus moves into the surface, stays within true modal dialogs, closes with supported Escape, and returns to the invoking control. |
| QUAL-007 | Inspect labels, descriptions, errors, required state, switches, checkboxes, tabs, sortable headers, pagination, and icon-only buttons with browser accessibility tools. | Programmatic names/roles/states are present, error relationships are meaningful, and `aria-sort`/selected/expanded states match visuals. |
| QUAL-008 | Trigger asynchronous loading, success, failure, form error, and notification-count changes while using a screen reader if available. | Important status changes are announced appropriately without repeated/noisy announcements. |
| QUAL-009 | Check light/dark contrast for text, focus rings, placeholder, disabled state, badges, status colors, errors, links, and selected rows. | Meaning does not depend only on color and content remains legible in both themes. |
| QUAL-010 | Resize/zoom while a sidebar, dropdown, modal, tooltip, or confirmation is open. | The surface repositions or closes safely; focus and backdrop are not stranded. |
| QUAL-011 | Simulate slow network during list load, search, save, delete, picker load, and notification read. | Clear pending state prevents duplicate actions; prior data is not falsely presented as a confirmed new state. |
| QUAL-012 | Disconnect during a mutation, reconnect, and use the UI’s retry/reload path without replaying requests manually. | The user can determine whether the action succeeded; retry does not silently duplicate a record. |
| QUAL-013 | Cause a session expiry while a clean page is open and while a dirty modal is open. | Protected action is blocked and session-expired flow is clear; unsaved-data behavior is honest and no stale mutation succeeds. |
| QUAL-014 | Open two tabs editing the same record; save different changes sequentially. | The second save either detects/confirms conflict or produces a deterministic last-write result with refreshed truth; it never displays a false saved state. |
| QUAL-015 | Paste very long Unicode, Arabic diacritics, emoji, bidirectional text, HTML, and formula-like strings into allowed text fields. | Length validation is stable, display remains contained, and no HTML/script/formula execution occurs. |
| QUAL-016 | Review browser console during one clean pass of every route and core workflow. | No uncaught exception, infinite render loop, repeated key warning, sensitive-token log, or avoidable accessibility/runtime error appears. |
| QUAL-017 | Observe Network only while navigating and filtering normally; do not replay/edit requests. | No obvious uncontrolled request loop, duplicate mutation, token in URL, or cross-user cached response is visible. |
| QUAL-018 | Use refresh, Back/Forward, duplicate tab, and direct bookmarked URLs throughout the app. | Route state restores safely, unauthorized state is rechecked, and no blank screen or stale-account data appears. |
| QUAL-019 | Sign out user A, sign in user B in the same browser profile, and revisit cached/back URLs. | User B never sees user A’s protected records, form values, notifications, or permission-derived menu state. |
| QUAL-020 | Print or invoke browser page find/copy where relevant. | Sensitive content is not unexpectedly expanded from hidden/redacted areas; copied visible text matches what the user is authorized to see. |

## 18. End-to-end dashboard journeys

These journeys are the final release gate. They intentionally cross modules and verify that related screens converge on the same state.

| ID | Journey and steps | Expected result |
|---|---|---|
| E2E-001 | As `A-FULL`, create a division/section, create a job title with activity/grade defaults, create an employee in them, and open the profile. | Relations, inherited sector, title suggestions, manager, current assignment, list filters, and profile values all agree. |
| E2E-002 | Move that employee to another department/title/grade from Edit, then inspect Assignments and Audit. | Work values update, exactly one appropriate internal-transfer history entry exists, prior range closes correctly, and audit reflects only actual changes. |
| E2E-003 | Add a warning, edit it, withdraw it, and inspect Audit after each step. | Sequence/display is correct; withdrawal is soft; create/update/delete history remains understandable and authorized values obey redaction. |
| E2E-004 | Create a user linked to the employee with a temporary password; sign in as that user, change the password, sign out, and sign in again. | Required-change gate works, old credentials/sessions are revoked, and the final session uses the new password with correct identity. |
| E2E-005 | Create a view-only HR role, assign it at Unit scope, sign in as the recipient, and compare in-subtree/out-of-subtree employees. | Sidebar/actions/fields match view-only access and only the unit subtree is reachable; sibling/parent/company records are not leaked. |
| E2E-006 | Change the same grant to Managed Units, change which department the recipient manages, and recheck access. | Effective employee reach follows managed departments after refresh; stale unit access disappears and unrelated company access never appears. |
| E2E-007 | As `A-LIMITED-GRANTER`, attempt to create/modify/assign a role containing a permission it lacks. | Warnings are visible and every escalation path is refused; audit/security evidence is produced where designed. |
| E2E-008 | As `A-SUPER`, grant a normal custom role, grant/revoke super-admin within allowed rules, then revoke the normal exact grant. | Company-only super-admin rule holds; exact revocation leaves unrelated grants intact; both users’ effective UI updates safely. |
| E2E-009 | Generate more than six notifications through normal dashboard activity, inspect header dropdown, open Notifications, and follow permitted and denied references. | Badge/dropdown/page stay consistent; read count updates once per item; allowed links work and denied links reveal no data. |
| E2E-010 | Perform create/update/delete actions across Department, Job Title, Employee, User, and Role, then filter Audit by actor, date, event, target, and request ID. | Every expected event can be found with accurate actor/time/target; detail diffs and permission-based redaction match the originating UI action. |
| E2E-011 | Start with an authorized page open in two tabs; remove the user’s role in an admin session and retry navigation/mutation in both tabs. | Both tabs converge on revoked access, no stale mutation completes, and logout/session coordination remains stable. |
| E2E-012 | Run E2E-001 through E2E-004 on desktop light theme, then recheck key views at 390 px dark theme using keyboard only. | The same business outcomes remain possible and readable across theme, viewport, and input method. |

### 18.1 Work shifts and schedules (added 2026-11-10)

Accounts for these: an HR account holding `scheduling.view` and `scheduling.manage` (call it `A-SHIFTS`); a guards' direct manager whose guards are on a cycle schedule (`A-GUARD-MANAGER`); and a view-only account with `scheduling.view` only. Data: at least three active guards under that manager (and a few office staff), one active shift `GUARD` (08:00, 1440 minutes), and one approved exchange that has not started and one that has, prepared by the environment owner.

| ID | Journey and steps | Expected result |
|---|---|---|
| E2E-013 | As `A-SHIFTS`, open «الورديات والجداول» → الورديات and create `GUARD` (08:00, 1440 minutes). Open الجداول and create a cycle schedule of 6 days: day 1 `GUARD`, day 2 `GUARD`, day 3 `GUARD`, days 4–6 «راحة». Open التقويم, filter the guards' unit, tick the guards (or choose everyone in the filtered unit), press «إسناد جدول», choose the schedule, a `from_date` of today or later and a cycle start date, and submit. | Both modals close or end on a result table; the bulk table lists each person as assigned or refused with the server's reason; the calendar reloads and shows the guards on `GUARD` for three days then «راحة». A weekly schedule would show no cycle start date field. The schedule's editor refuses a fourth back-to-back shift with the server's message. |
| E2E-014 | As `A-SHIFTS` on التقويم, click a future day of one guard, choose a shift (or «يوم راحة»), enter a reason, and save. Then shift-click a second day in the same row and change the range. Then click a past day of a guard who has a check-in and change it. Then open «تعديل الوردية» and press save without choosing a shift. | The future day turns amber (a change) with the new shift or «راحة»; the range changes all its days or none (a 422 shows in the modal and nothing is written); a second row, or a range over 31 days, is refused with a message before any request. The past-day dialog says the check-ins will be matched again and the employee is not told; after saving, the guard's attendance record follows the new shift. The page reloads from the server each time. With no shift chosen the save button stays disabled (the select shows «اختر الوردية…», never «يوم راحة»). |
| E2E-015 | As `A-SHIFTS`, open a day that has an HR change (calendar cell or the profile's «الجدول» tab) and press «إزالة»; confirm. Then open a day that comes from an exchange. | The change is removed after the confirmation and the day falls back to the schedule's shift; if removing would leave a run of more than six shifts, the server's refusal shows as it comes. The exchange's day opens read-only with a link to `scheduling/swaps?swap=…` and no remove button. |
| E2E-016 | As `A-SHIFTS`, open الورديات والجداول → التبديلات, filter by status, employee and dates, open the approved exchange that has not started, press «إلغاء التبديل», enter a reason, and confirm. Try the same on the one that has started. | The not-started exchange is cancelled: its status label changes, why and when it was cancelled show in its detail, and both guards' days return to their schedules. The started one offers no cancel button (or the server's refusal shows). A view-only account sees no cancel button. |
| E2E-017 | A guard files an exchange in the app (or the environment owner prepares a pending one). As `A-GUARD-MANAGER`, follow the bell notification, which opens the inbox filtered to exchanges; open the row; read both names and duties; press «موافقة». Repeat with another pending exchange using the reject and reassign actions. | The notification opens `approvals?subject_type=shift_swap`; the row opens `approvals/:id` showing the subject's title and summary, the chain and the status; approval redraws the screen from the server's answer and the exchange appears approved in `A-SHIFTS`' list and on the calendar as a swap (blue) for both guards. There is no withdraw button on this screen. A refusal at approval (a rule that no longer holds) shows the server's message. |
| E2E-018 | As `A-SHIFTS`, try to: change a day inside a recorded duty; change a shift's time while a schedule uses it; delete a shift in use; edit the default schedule's days; end or delete a schedule span the server will not accept. | Each shows the server's own Arabic message inside the open modal (or as a toast on a network failure), the modal keeps what was typed, nothing is written, and the screen reloads unchanged. A 403 on any of these screens for a user without the permission is the usual refusal panel, and write buttons are absent without `scheduling.manage`. |
| E2E-019 | Per-shift rules (2026-11-11). As `A-SHIFTS`, add a shift with start 22:00 and end 06:00, late grace 5, overtime on with a minimum of 30, required hours 7 h. Open an existing shift, add «قواعد جديدة من تاريخ» from tomorrow with late grace 0, then delete it again before it starts. | The form shows «المدة: 8 س · ينتهي في اليوم التالي»; the new shift lists with an «عمل إضافي» badge; its rules list reads «منذ إنشاء الوردية» with the given values. The version from tomorrow appears first in the list with «حذف»; the one in force has none; deleting it leaves the old rules. A version dated before today is refused with «لا يمكن أن تبدأ القواعد قبل اليوم.». |
| E2E-020 | With overtime on (minimum 30) and required hours 400 on the office shift, a person checks in 09:20 and out 16:40 on one day, and in 09:30 and out 16:10 on the next. Open the daily board, the monthly report and the person's days. | Day one: «عمل إضافي 40 د», no shortage. Day two: no overtime (10 minutes is below the minimum), «نقص ساعات 10 د». The monthly row and totals count 1 overtime day / 40 minutes and 1 short day / 10 minutes. Days before the rules' version date are judged by the earlier rules, unchanged. |
| E2E-036 | Official holidays (2026-12-14). As an account holding `holidays.manage`, open «الورديات والجداول» → «العطل الرسمية», press «إضافة عطلة», name it, pick one date (the end follows the start) and save. Add a second holiday sharing that date. Then edit the first and delete it. | The list shows the holiday under its year with its span and «يوم واحد». The overlap is refused inside the form under «تاريخ البدء» with «تتداخل هذه العطلة مع عطلة «…».» and nothing is written. Deleting asks first, says the days count again as working days, and the list empties. Without `holidays.manage` the menu item is absent. |
| E2E-037 | With a holiday on a weekday, open التقويم for its week and an office employee's «الحضور» tab over that week; also look at a guard on a cycle schedule. | Office staff (and any weekly schedule) show «عطلة» on the holiday in the legend's «عطلة رسمية» colour, the cell's title naming it; the grid's status reads «عطلة رسمية: {name}», never absent, and the summary does not count it as expected. A guard keeps his duty that day (no holiday mark). A Friday stays plain «عطلة». |
| E2E-038 | As `A-SHIFTS`, open الجداول → OFFICE and switch «تُطبَّق عليه العطل الرسمية» off, save, reopen, switch it back on and save. Open «إضافة جدول» and change the type between weekly and cyclic. | Each save says «تم تعديل الجدول.» and reopening shows the saved value (the default schedule may change it). A new schedule's switch is on for weekly and off for cyclic, until the user sets it by hand. |

### 18.2 Documents and announcements (added 2026-11-30)

Accounts for these: three unit managers on one chain (a section's `A-SEC`, its division's `A-DIV`, and another division's `A-DIV2`), المدير العام `A-GM`, the HR unit's own manager `A-HR`, a manager of a section under HR `A-HR-SEC`, an employee with no unit `A-EMP`, a holder of `documents.view` (`A-VIEW`), a holder of `documents.templates.manage` (`A-TPL`), and the system administrator `A-ADMIN` (no employee). Data: a stamp on every unit except one (`U-NOSTAMP`, managed by `A-DIV2`), one active template between managers with a text, a table and a select field, and one `for_employees` template, prepared by the environment owner. `A-SEC` and `A-DIV` have never drawn a signature.

| ID | Journey and steps | Expected result |
|---|---|---|
| E2E-021 | Sign in as each account in turn and open the sidebar. | «المستندات» shows «إنشاء مستند» only to the unit managers; «إرسال مستند إلى موظف» to `A-HR` and `A-HR-SEC`; «جميع المستندات» and «إحصاءات المستندات» to `A-VIEW` and `A-ADMIN`; «سجل الصادر» to `A-DIV`, `A-DIV2`, `A-GM` and `A-VIEW`, not to `A-SEC`; «مستندات تحتاج إلى تدخل» and «أختام الوحدات» to `A-ADMIN` alone; «القوالب», «تصنيفات القوالب» and «الترويسة» to `A-TPL`. «الإعلانات» → «إرسال إعلان» shows to `A-HR` and `A-ADMIN`, not to `A-HR-SEC`. `A-ADMIN` (no employee) sees no «الواردة», «الصادرة», «مستنداتي» or «إعلاناتي». |
| E2E-022 | As `A-SEC`, «إنشاء مستند» → «رفع ملف», a PDF, a title, approvers `A-DIV2` then `A-DIV`, reorder them, attach a Word file, and send. Then try a `.docx` as the document itself. | The approvers list offers only unit managers (never `A-SEC` or `A-GM`) with their units; the last row reads «المدير العام — يُضاف تلقائياً في آخر المسار». The document opens with its steps in the chosen order, then المدير العام. The `.docx` document is refused before any request with «يُرجى رفع الملف بصيغة PDF أو صورة لا يتجاوز حجمه 20 ميغابايت.». |
| E2E-023 | As `A-DIV` (no signature yet), open the document from «الواردة» (it carries «دورك»), press «موافقة», enter the account password. | The pad opens; after «حفظ التوقيع» the decision goes through once, the PDF reloads with the card, the step reads «موافقة». A wrong password shows «كلمة المرور غير صحيحة.» inside the modal, which keeps the note. Approving again from a second tab shows «ليس دورك في اعتماد هذا الطلب.» and the buttons disappear. |
| E2E-024 | As `A-DIV2` (unit `U-NOSTAMP`), approve a document waiting on them. | «لم يُرفع الختم الرسمي لوحدتك «…» بعد، ولا يمكن التوقيع قبل رفعه. تم إبلاغ مدير النظام.» shows in the modal; the step stays pending. The inbox row of that document shows «لم يُرفع ختم وحدتك». `A-ADMIN`'s bell has «ختم وحدة غير مرفوع», which opens «أختام الوحدات» filtered to the units without one. |
| E2E-025 | As `A-SEC`, create from the template: «من قالب», pick the category, search, choose it, fill the fields (two table rows, one left blank), and send with the صادر number untouched. Repeat on a register that has no counter yet. | The network tab shows no `export_number` in the first request; the document has the next number and a reference. The blank table row is not sent. On the cold register, sending without typing a number shows «هذا أول مستند صادر في الإدارة، يرجى إدخال رقم الصادر لتحديد نقطة البداية.» before any request; typing 186 sends; the next form suggests 187. |
| E2E-026 | As `A-HR`, «إرسال مستند إلى موظف» to `A-EMP` from the `for_employees` template, filed as «قرار تعيين». As `A-EMP`, open it from the bell («مستند جديد بانتظار توقيعك») and press «قرأت ووافقت». Send a second one and refuse it with a two-letter reason, then with a real one. | No approvers section is offered. `A-EMP` sees no comments; signing opens the pad the first time and then reads «موقّع». The short reason is refused in the modal («سبب الرفض مطلوب، من 3 إلى 500 حرف.»); the real one reads «مرفوض من الموظف». `A-HR`'s bell has «وقّع … على المستند» and «رفض … المستند», each opening the document. |
| E2E-027 | As `A-HR` with `hr.employees.viewSalary`, open `A-EMP`'s page → «وثائق الموظف»; open the signed one. Repeat as an HR officer without `viewSalary`. | The signed «قرار تعيين» lists with «موقّع» and opens inline; the refused one shows «مرفوض» and its reason. Without `viewSalary` the «قرار تعيين» row is absent. As `A-ADMIN`, the tab also shows «التوقيع» with its date; «حذف التوقيع» asks for a reason and confirms, and `A-EMP` draws a new one at the next signing. |
| E2E-028 | As `A-SEC`, delete a document before anyone decided; then open its old link. As `A-SEC`, try to delete one already approved by a manager. | The first is deleted after the confirmation and its link shows «حُذف هذا المستند.». The second offers no «حذف» button. |
| E2E-029 | Move المدير العام to another employee while a document waits on the old one. As `A-ADMIN`, open «مستندات تحتاج إلى تدخل»; reassign the decisive step to the new المدير العام; then reassign another document's step to an employee who manages nothing; then close a third with a reason. | The first lists with «خطوة القرار الأخير لدى من لم يعد المدير العام» and leaves the list after the reassign. The second shows «لا يمكن الإسناد إلا إلى مدير وحدة تنظيمية.» in the modal. The third reads «لم يُستكمل» with its reason on its page; its creator's bell has «لم يُستكمل مستندك». The same two buttons show on a pending document's page for `A-ADMIN` only. |
| E2E-030 | As `A-VIEW`, open «جميع المستندات»; filter by kind, by a division (its sections' documents included), by creator, by template, and by a one-day window; search by a reference. Open «إحصاءات المستندات» and click a status counter. | Each filter narrows the list and stays in the URL; an inverted window is never sent. The statistics' counters add up to «المجموع», the month table covers twelve months, and a counter opens the all box filtered to that status. A user without `documents.view` typing either URL sees «لا تملك صلاحية عرض جميع المستندات.». |
| E2E-031 | As `A-TPL`, «قالب جديد»: a heading, a 14pt line, a centred paragraph, a bordered table, a page break and three chips (a field, «رقم الصادر», «التاريخ»); «معاينة»; save. Rename the field's key and save again. Paste a paragraph with an image and save. | The preview opens a PDF with sample values on two pages. The renamed key's old chip is named («العنصر «field.…» في صفحة القالب غير معرّف.») before any request. After the image paste, the save shows «نُظّفت الصفحة عند الحفظ: أُزيل ما لا تدعمه الطباعة.» and the image is gone. «إيقاف» removes it from the managers' picker; «حذف» is offered only while it is unused; a category with templates cannot be deleted. |
| E2E-032 | As `A-TPL`, «الترويسة»: upload a header PNG, preview a template that shows the letterhead, then delete the header and preview again. Try a GIF. | The header frames the preview's pages, then is gone. The GIF is refused before any request with «الصورة يجب أن تكون PNG أو JPG لا يتجاوز حجمها 2 ميغابايت.». |
| E2E-033 | As `A-ADMIN`, «أختام الوحدات»: switch «الوحدات التي بلا ختم فقط», upload a stamp to `U-NOSTAMP`, view it, then replace it. As `A-DIV2`, approve the waiting document. | `U-NOSTAMP` leaves the filtered list. The earlier signed documents keep their old stamp on the PDF; `A-DIV2`'s new card carries the new one. |
| E2E-034 | As `A-DIV`, «سجل الصادر»; as `A-VIEW`, switch between two divisions; search a number. | The register lists newest number first, a deleted document marked «محذوف», a closed one «لم يُستكمل». `A-VIEW` switches registers; `A-SEC` has no menu item and the typed URL says who may read registers. |
| E2E-035 | As `A-HR`, «إرسال إعلان» to «وحدة» (a division) with a PDF and a PNG, typing `<b>x</b>` in the text; confirm. As an employee of a section in that division, open «إعلاناتي» and the announcement; go back. As `A-HR`, delete it; the employee opens the old link. | The confirmation says it cannot be edited. «الإعلانات المرسلة» shows the recipient count. The employee's row reads «جديد» until opened; the image shows, the PDF downloads, `<b>x</b>` shows literally. After the delete the link shows «حُذف هذا الإعلان.». The bell's «إعلان» opens the announcement under «إعلاناتي». |

### 18.3 Tasks (added 2026-12-15)

Accounts for these: المدير العام `T-GM`; a division's manager `T-DIV`; the manager of a section under it `T-SEC`; two employees of that section `T-EMP` and `T-EMP2`; another division's manager `T-DIV2`; and an HR account `T-HR` that manages no unit and holds `tasks.statistics.view` and `departments.view` company-wide. Data: one official holiday on a coming working day, entered from «العطل الرسمية». The daily steps (reminders, occurrences, a review that passes) run on the server at 08:00.

| ID | Journey and steps | Expected result |
|---|---|---|
| E2E-039 | Sign in as each account and open «المهام» in the sidebar; then open `/tasks/new` by its address as `T-EMP`, and `/tasks/list/x`. | Every employee has «مهامي» and «مشترك فيها». «المهام المسندة», «بانتظار مراجعتي», «مهام وحدتي», «إسناد مهمة» and «المهام المتكررة» show to the unit managers only; «إحصائيات المهام» to `T-HR` only. The address shows `T-EMP` «لا يسند المهام إلا مدير وحدة تنظيمية.»; the unknown list, «طريقة العرض غير صالحة.». |
| E2E-040 | As `T-SEC`, «إسناد مهمة»: press «إسناد المهمة» on the empty form; then fill it for `T-EMP`, with `T-DIV2` found by name as a collaborator, a PDF, «يتطلب إرفاق ملف عند الرفع» on, and yesterday as the date; then a coming date. | The empty form marks the title, the assignee and the date. The picker of the assignee offers only people under `T-SEC`; the collaborators' search answers from two letters and reaches `T-DIV2`. Yesterday is refused under the date, «لا يمكن أن يكون الموعد قبل اليوم.», and nothing typed is lost. The second sends, says «تم إسناد المهمة.» and opens the task with the file and the collaborator. |
| E2E-041 | As `T-EMP`, open it from the bell; «بدء»; «رفع للمراجعة» with no file, then with one. As `T-SEC`, «إعادة» with no reason, then with one. `T-EMP` submits again; `T-SEC` presses «قبول». | The log gains «اطّلع المنفّذ» on opening. With no file the window says «هذه المهمة تتطلب إرفاق ملف عند الرفع.» and sends nothing. The return asks for its reason, which `T-EMP` reads beside that submission. The acceptance asks to confirm («لا تُفتح المهمة بعد اعتمادها.»); then the task is «منجزة» with its date and «في موعدها», and offers no act but comments. |
| E2E-042 | As `T-EMP`, «طلب تمديد» to the same date, then to a later one with a reason, and submit while it waits. As `T-SEC`, open the task; approve the extension; accept. | The same date is refused, «الموعد المطلوب يجب أن يكون بعد الموعد الحالي.». `T-SEC` sees «قرّر طلب التمديد المعلّق أولاً.» and no «قبول» until the extension is decided. Once approved, the new date shows with «الموعد الأصلي» beneath. |
| E2E-043 | As `T-SEC`, give `T-EMP` a task due on the official holiday. | Under the date, on the list, in the columns and on the page: «يُقبل حتى {the next working day} (عطلة رسمية: {its name})», the date written year first. |
| E2E-044 | As `T-EMP`, open a new task and leave it open. As `T-SEC`, in another browser, cancel it with a reason. `T-EMP` presses «بدء». Repeat with another task, `T-EMP` having the «طلب تمديد» window open and filled. | The press says «لا يمكن بدء المهمة في حالتها الحالية.» and the page redraws as «ملغاة» with the reason. The window stays open with what was typed and says why it was refused; behind it the page is already «ملغاة». The same holds for `T-SEC` deciding an extension of a task `T-GM` has just cancelled: «تم البت في طلب التمديد من قبل.» stays in the window. |
| E2E-045 | As `T-DIV`, open a task of `T-SEC`'s from «مهام وحدتي». As `T-GM`, open the same. As `T-DIV2`, open the one they collaborate on from «مشترك فيها». | `T-DIV` reads everything, downloads the files, and has no button and no comment box. `T-GM` has «إلغاء المهمة» only. `T-DIV2` comments, with a file, and has no other act. |
| E2E-046 | Move `T-SEC`'s post to another employee while a submitted task waits on them; after the next 08:00 run, sign in as the new manager. | The new manager's bell has «انتقلت إليك مراجعة مهمة», which opens the task; it is in their «بانتظار مراجعتي», and they can accept or return it. The old manager no longer can. |
| E2E-047 | As `T-SEC`, «المهام المتكررة» → «مهمة متكررة جديدة», weekly on الأحد for `T-EMP` from today; add a file on its page; open the task it made. Edit the day to الخميس. Then «إيقاف». Set up a monthly one on day 31. | The series' page says «كل أحد», its next date, and the task already made when one is due within six days. The file shows on that task, and the task names its series; `T-EMP` sees the name with no link. The edit shows the assignee and the start disabled; the task already made keeps its date. Stopping asks to confirm, then shows who stopped it and when, and the task it made stays. The monthly one reads «يوم 31 من كل شهر (أو آخر يوم فيه)». |
| E2E-048 | As `T-SEC` with more than twenty new tasks given, «المهام المسندة» → «أعمدة». Try to drag a card. Block the request of one status in the browser's developer tools and reload the view. Press «عرض الكل». | Five columns by status, twenty cards at most in each with the true total above. Nothing drags; a card opens its task. The blocked column alone shows its error and «إعادة المحاولة»; the rest are readable. «عرض الكل» opens the list on that status. |
| E2E-049 | On «المهام المسندة», search part of a title typed quickly, pick an assignee and dates, switch to «المنتهية», go to page 2, open a task and press the browser's back. Reload. Set «الموعد إلى» before «الموعد من». | The list follows the last thing typed. The address carries the filters, and back or a reload returns the same list. The finished ones come latest first. The reversed dates say «نهاية الفترة قبل بدايتها.». |
| E2E-050 | As `T-HR`, «إحصائيات المهام»: this month; another month; «فترة» over a year; a unit; a name. | Totals, a row per unit and a row per employee who has tasks; whoever has fewer than three counted ones carries «غير متاح للتقييم». The long period says «الفترة لا يجب أن تتجاوز 92 يوماً.» and shows no numbers. No title, file or comment of any task appears, and nothing on the page leads to one. |
| E2E-051 | Click every notification about tasks: assigned, added as a collaborator, cancelled, submitted, accepted, returned, extension asked and decided, comment, due tomorrow, review passed; the daily «مهام متأخرة»; «توقفت مهمة متكررة». | Each opens its task; the daily one opens «مهامي»; the last opens the series. Clicked while its task is already open, it brings the page up to date and keeps a comment being typed. |

### 18.4 Performance evaluation — setup and HR's entry (added 2026-12-18)

Accounts: `P-HR`, who holds `performance.cycles.manage`, `performance.templates.manage`, `hr.warning_types.manage` and the warnings permissions company-wide; `P-SC1`, holding `performance.evaluations.score` company-wide and managing no unit; `P-SC2`, holding it over one إدارة only; `P-EMP`, an employee with no permission. Data: a quarter that has ended, with attendance, and one warning issued before 2026-12-18 with free text. Each row is **not executed** until walked; the walk notes its date beside the ID.

| ID | Journey and steps | Expected result |
|---|---|---|
| E2E-052 | As `P-HR`, «أنواع الإنذارات»: add «تأخر متكرر» on «الدوام»; add it again; stop it; start it; delete one never used, then one used. | The second add says «يوجد نوع إنذار بهذا الاسم.». Stopping shows «موقوف». The unused one goes; the used one stays «موقوف» with «نوع الإنذار مستخدم، فتم إيقافه بدلاً من حذفه.». |
| E2E-053 | As `P-HR`, an employee's «الإنذارات» → «إصدار إنذار» with no type; then with «تأخر متكرر». Edit the old free-text warning: change only its notes; then pick a type. Edit a warning whose type was stopped. | No type: «نوع الإنذار مطلوب.» and nothing sent. The list shows the old warning as «<its text> (غير مصنّف)»; its edit shows «النوع المكتوب سابقاً: …» and saves the notes without a type, then classifies it, keeping its text. The stopped type shows «(موقوف)» and saves unchanged. |
| E2E-054 | As `P-HR`, «الأوزان»: open «القالب العام»; edit its current version to total 99; to 100. Add a template with two job titles; add a version from a later quarter. | 99 shows the total in red and is refused before sending; 100 saves. The new template lists its titles and its versions newest first, «سارية الآن» on the one in force. A version used by a started cycle is read only, says why, and offers «نسخة من ربع لاحق». |
| E2E-055 | As `P-HR`, «القواعد»: edit the current set so that درجة 3's absences are below درجة 4's; then fix it. | The server's «كل درجة أدنى تحتاج حداً أعلى من التي فوقها.» shows under the absences row; the fixed set saves whole. |
| E2E-056 | As `P-HR`, «الدورات» → «فتح دورة» for the ended quarter with no units; again for the same quarter. | The cycle opens on its page, «الشركة كلها». The second says «توجد دورة لهذا الربع.» under the quarter. |
| E2E-057 | On the cycle's page, open each readiness list and follow one link of each kind. Open a cycle of a quarter not ended. | Each list shows its count and its people; the links lead to the attendance records filtered to that person, their warnings tab, their profile, or the roles screen with the advice on scorers. The unended quarter's «بدء الإدخال» is disabled with «لا يبدأ التقييم قبل انتهاء الربع.». |
| E2E-058 | «بدء الإدخال» on the ended quarter; confirm. Then «تمديد المهلة» for one إدارة to a past date; to a later date with a reason. | The question names how many will be evaluated. The button waits, then the page shows the deadline and progress: totals by status, each part's «رُفع X من Y», and a row per إدارة — counts only, no name. The past date is refused in the window; the later one adds a row under «التمديدات». |
| E2E-059 | As `P-SC1`, «إدخال الموارد البشرية». Choose a score for one person's 02 and 06, then click into the next row. Close the tab while another row says «غير محفوظ». | The cycle in entry is chosen; the إدارات are the cycle's. 01 shows «مقترح n» and the counts, and is empty until «تأكيد n». Leaving the row shows «يُحفظ…» then «محفوظ». Closing asks first. |
| E2E-060 | Type a score in a row and, before «محفوظ» shows, change it again; stop the network for one save and move on; then try the next page. | The second value is the one saved («محفوظ» after both). The failed row says «تعذّر الحفظ» with the reason and «إعادة»; the page does not change and says «تعذّر حفظ بعض الأسطر. أعد حفظها أولاً.» until it is saved. |
| E2E-061 | Give 01 a score other than the proposal with no reason, 06 a 5 with no reason, and submit the ticked rows; add the reasons and submit again. | Each reason box appears as soon as it is needed. The first submit says «رُفع X من Y»; the refused rows stay ticked with the server's message under each criterion. The second submit moves them to «مرفوع», which shows the scores, «رفعه <name>» and the date. |
| E2E-062 | As `P-SC1`, save a draft; then add attendance that moves that person's proposal; submit. | «صار المقترح (n)…» shows under 01 of that row, and the row now shows the new proposal. |
| E2E-063 | As `P-SC2`, open the grid. As `P-EMP`, open `/performance/hr-entry` by its address. | `P-SC2`'s إدارة list holds their one إدارة and nobody outside it appears. `P-EMP` has no «تقييم الأداء» group; the address leads to «لا صلاحية». |
| E2E-064 | As `P-HR`, «الأدوار»: open a role and find «تقييم الأداء». Assign that role over one unit. | The five evaluation permissions and «إدارة أنواع الإنذارات» show with the server's labels. The assign card warns that the cycles, templates and warning types do nothing over a unit. |

**Walked 2026-12-18** on a throwaway database (the seeded development tree, Q3 2026, two test accounts), at the branch `performance-dashboard-setup`, in part:
E2E-052 (add, the duplicate refused under the name, stop and start; delete not walked) ·
E2E-053 (no type refused; issued with a type; the old free-text warning shown «(غير مصنّف)», its notes saved without a type; classifying and a stopped type not walked) ·
E2E-054 (99 refused before sending, 100 saved; a new template not walked) · E2E-055 (all) ·
E2E-056 (opened, «الشركة كلها»; the second opening not walked) ·
E2E-057 (both non-empty lists and their links; an unended quarter not walked) · E2E-058 (all) ·
E2E-059 (a row saves when left: «غير محفوظ» → «يُحفظ…» → «محفوظ»; no proposal in this data, so «تأكيد» and closing the tab not walked) ·
E2E-060 (a change typed during the save is saved after it — this found and fixed a fault; a failed save not walked) ·
E2E-061 (refused with both errors and the tick kept; then submitted, and «مرفوع» shows the scores, the reason, «رفعه …» and the date).
Not walked: E2E-062, E2E-063, E2E-064.
After the final review, walked again: «تأكيد 1» saves the row at once («محفوظ», though focus falls to the page); a row a colleague had already submitted fails with «رُفع هذا الجزء، فلا يُعدَّل.», blocks moving on, and «تجاهل التعديل» frees the screen.

### 18.5 Performance evaluation — entry (added 2026-12-18)

Accounts: `P-MGR`, an evaluator managing a unit with two people in entry; `P-MGR2`, the manager above them; `P-SC1` from §18.4; `P-EMP`, one of `P-MGR`'s people, with a published result. Each row is **not executed** until walked.

| ID | Journey and steps | Expected result |
|---|---|---|
| E2E-065 | As `P-MGR`, «عليّ إدخالها»; switch to «مرفوع»; as `P-EMP`, look for the item. | The cycle in entry is chosen; rows show the deadline, «متأخر», «مسودة»; «مرفوع» shows who submitted and when. `P-EMP` has no such item. |
| E2E-066 | Open a person. Change no score and press «حفظ المسودة». Confirm 03's proposal; give 05 a 5 with no reason. | «حفظ المسودة» is disabled while nothing changed. «تأكيد 4» puts 4 in the field; the 5 opens a required reason box. «غير محفوظ» shows. |
| E2E-067 | With changes unsaved, click a sidebar link; then close the tab. Then press the browser's Back and open the person again. | The link asks «لم تُحفظ التعديلات. هل تغادر؟»; the browser asks in its own words. After Back, the page offers «استعادتها», which brings the score and the reason back as unsaved. |
| E2E-068 | «رفع التقييم» with 07 empty; fill it; «رفع التقييم» again. | It asks to confirm; saves first; the refusal shows under 07 and nothing else is lost; the second submit makes the page read only with «رفعه … في …». |
| E2E-069 | Save a draft; change the person's attendance or tasks so 03's proposal moves; submit. | «صار المقترح (n)…» under 03; the page shows the new proposal and «غير محفوظ»; saving and submitting then passes. |
| E2E-070 | 03 for someone with fewer than three tasks; 01 is not on this page. | 03 reads «غير متاح: أقل من ثلاث مهام» with no field. |
| E2E-071 | «الأدلة» of 03, 04 and 02. | 03 lists the quarter's tasks, those awaiting a review first, with their outcome; 04 the tasks returned; 02 the warnings by type and date. |
| E2E-072 | «+ ملاحظة» with no text; then with text, a date and a PDF. «ملاحظات الأداء»: pick the same person, download the file; write one dated tomorrow. | The empty one is refused in the window. The note appears under «ملاحظات الربع» without losing unsaved scores; the file downloads; tomorrow is refused under the date. |
| E2E-073 | As `P-MGR2` after the deadline passed, open «عليّ إدخالها». | The person shows with «انتقل إليّ», and the page opened from it says so. |
| E2E-074 | As `P-EMP`, «تقييماتي»: «اطّلعت»; «طلب مراجعة» with a short reason, then a proper one. A quarter not issued. | The row shows only the result and band and the date. «اطّلعت» asks first and then shows its date. The short reason is refused in the window; the request then reads «طلب المراجعة قيد النظر». The other quarter reads «لم يصدر تقييم عن هذا الربع.» and nothing else. |
| E2E-075 | Click the entry notifications: started, due soon, passed up, HR late, returned (manager's part, and an HR part as `P-SC1`), published. | Each opens its page; the returned HR part opens HR's grid on that person. |

**Walked 2026-12-18** on a throwaway database (the seeded development tree, Q3 2026, a manager with two people, one without an account), at the branch `performance-dashboard-entry`, in part: E2E-065, E2E-066, E2E-067 (the sidebar link; closing the tab not tried), E2E-068, E2E-070, E2E-072 (without a file). The walk found and fixed: 03's note shown twice with «0 من 0»; «غير محفوظ» after an ordinary refusal; the notes' picker missing people without an account (now `/performance/notes/people`). Not walked: E2E-069, E2E-071, E2E-073, E2E-074 (no published result in this data), E2E-075.
**Walked again 2026-12-22**, after the final review: Back and «استعادتها» (E2E-067); the fields locked while saving; a note from the page dated in the quarter, and its count going up (E2E-072); a refused submit re-reading the part; a part someone else submitted meanwhile turning read only with «رُفع هذا الجزء، فلا يُعدَّل.».

### 18.6 Performance evaluation — the route (added 2026-12-27)

Accounts: `P-MGR`, `P-MGR2`, `P-EMP` from §18.5; `P-HRM`, HR's manager; `P-GM`, المدير العام. Each row is **not executed** until walked.

| ID | Journey and steps | Expected result |
|---|---|---|
| E2E-076 | As `P-MGR2`, «بانتظار قراري»: filter by cycle, إدارة and name; open a row; press Back. | Every step waiting on them, the longest waiting first, each with «المطلوب». Back returns to the same filters. An empty list says «لا شيء بانتظار قرارك.». |
| E2E-077 | As `P-MGR2`, open an evaluation in review and «إعادة…» with no part or reason, then with both. | Only the parts it has are offered. Both are asked for in the window. After it, the reader is back on the list and the row is gone; the manager finds the part open with its scores. |
| E2E-078 | The same, corrected and submitted: «اعتماد الخطوة». | It asks once, passes, and returns to «بانتظار قراري» with no error, though the page may no longer be opened. |
| E2E-079 | As HR's manager (`P-HRM`), pass a review past its deadline. | «اعتماد الخطوة» asks for a reason and moves it to verification. |
| E2E-080 | As `P-HRM`, verify one; another with too few weights scored. | The first waits in its إدارة's batch. For the second the question says it closes with no result, and its page reads «لم يصدر». |
| E2E-081 | As المدير العام (`P-GM`), «الدفعات»; a batch with one still on its way; a ready one. | The ready come first. «اعتماد الدفعة» is disabled while «بقي n» shows. Bands stand beside the previous quarter's. |
| E2E-082 | As `P-GM`, open one evaluation from the batch, return it, then approve the rest. | After returning, its page says who enters what; Back leads to the batch without it. The question counts what is published and what closes without a result. Approved, the batch leaves the list. |
| E2E-083 | Two windows on one batch: change it in one, approve in the other. | It is refused with the server's words, read again, and approving asks anew with the new counts. |
| E2E-084 | As `P-MGR2`, «قرار طلب المراجعة…»: «تغيير الدرجات» with no change; one score with no reason; a set that lowers the result; a sound one. | The first two are refused in the window, the reason under its own row. The third shows the server's refusal and keeps everything typed. The fourth is recorded. |
| E2E-085 | As `P-HRM`, «إعادة الطلب…» with a note; decided again; «تأكيد القرار». | The decision window opens holding the earlier decision and the note. Confirming names the result, and the employee sees it. |
| E2E-086 | As `P-HRM`, «إعادة فتح…» on a published evaluation. | The page shows «قيد العمل» and «النتيجة المعتمدة» together; the employee still sees the published one. |
| E2E-087 | «تقييمات وحدتي» as `P-MGR`, then as a holder of `performance.evaluations.view` who manages nothing. | `P-MGR` sees their people, newest quarter first, never their own. The other sees what their grant reaches. An evaluation still being entered shows only which parts were submitted. |
| E2E-088 | «خطط التحسين»: the three tabs, the search, a plan, «إضافة مهمة» due after the plan ends, then within it. | The tab and search stay in the address. The employee is fixed. The late date is refused under the field; the task then shows in the plan, as a link only for whoever may open it. |
| E2E-089 | Click «طلب مراجعة», «قرار المراجعة» (as the manager and as the employee), «خطة تحسين» and the daily digest (as `P-MGR2` and as `P-GM`). | Each opens its page; the employee lands on «تقييماتي»; the digest opens «بانتظار قراري», and «الدفعات» for المدير العام. |
| E2E-090 | By address: `/performance/batches` as `P-MGR`; one's own evaluation; one of another إدارة; `/performance/evaluations/abc`. | The server's refusal is shown, with no data; one's own leads to «تقييماتي». |

**Walked 2026-12-27** on a throwaway database (a test company of 18 people, Q2 2026 published and Q3 in entry), at the branch `performance-dashboard-route`: E2E-076–E2E-090, all. The walk found and fixed: a filter that matched nothing said nothing was waiting; an evaluation closed without a result was titled «قيد العمل»; «أُعيد للقرار» stayed an alert after the request closed.
Walked with it, from §18.5: E2E-069; E2E-071 for 03 only; E2E-072's file (its download not tried); E2E-073; E2E-074; E2E-075 for returned (both parts), passed up and published.

### 18.7 Performance evaluation — the reports (added 2026-12-28)

Accounts: as §18.6. At least two quarters published (one result not issued, one person moved between units, one unit dissolved, one training need) and a third in entry. Each row is **not executed** until walked.

| ID | Journey and steps | Expected result |
|---|---|---|
| E2E-091 | As المدير العام (`P-GM`), «تقارير الأداء». | It opens on the newest quarter with something closed, not on the one in entry. «الإجمالي» shows the average, the four counts (covered = issued + not issued + on the way), the reasons nothing was issued, the five bands with their numbers, the criteria and the إدارات. The line about one's own evaluation shows. |
| E2E-092 | Choose «السنة كاملة», then another unit, on each tab. | The line on what a year counts shows on «الإجمالي» and «الوحدات». Each tab answers for the year; «المتميزون» says how many quarters each result is of. |
| E2E-093 | «الوحدات»: «مع ما تحتها» and «الوحدة وحدها»; choose one unit. | Each unit stands under its parent, a dissolved one marked «(ملغاة)». Narrowed to a unit, only it and those under it show, never a unit above holding its numbers. |
| E2E-094 | «الحضور» and «المهام»: narrow by name and by number, sort a heading up, down and off. | The totals stay the whole list's and say so. Numbers sort as numbers, a missing rate last both ways. Off gives the server's order. |
| E2E-095 | «الاحتياجات التدريبية» with a need of several lines holding `<b>`. | It shows as it was typed, by unit, with the quarter for a year. |
| E2E-096 | Open a unit, then a person, each from a tab; press Back. | The same tab, period and unit return. |
| E2E-097 | A unit's page; «الوحدات تحتها». | The period's figures and «عبر الفترات» below, no more than five years and none before 2026. The link opens «الوحدات» narrowed to it. |
| E2E-098 | A person with one quarter not issued; one who moved between units; one with no quarter in the year. | The quarters stand side by side; the one not issued says why in place of a result. Each quarter names its own unit. The year's result says how many quarters it is of. With none: «لا نتائج في هذه السنة.». |
| E2E-099 | «تقرير موظف»: search by name (once with «احمد» for «أحمد») and by number, choose one. | Their page opens on the chosen year. Oneself is not in the list, and a number finds employee numbers only. |
| E2E-100 | With the network slowed, change the period twice quickly; then load with the server stopped, and retry. | The old numbers go at once and never show under the new period; the late answer is not drawn. The failure offers «إعادة المحاولة». |
| E2E-101 | «لوحة الشهر»: this month, a past one, a unit; someone hired within the month; a month to come. | Figures only, no score or colour. «الحضور حتى» gives today or the month's end. The one hired shows their own days. The month to come says «لا تُعرض لوحة شهر لم يبدأ.». Changing the month keeps the name typed. |
| E2E-102 | As `P-MGR`; as a holder of `performance.reports.view` over one unit who manages nothing; as a manager with nobody evaluated yet. | `P-MGR` finds only their people, and never themselves; if they manage a section, «الإجمالي» lists no إدارة. The second sees both menu items and that unit alone. The third reads «لا تقييمات في نطاقك بعد.», with no error. |
| E2E-103 | As a plain employee, look for the menu items; then open `/performance/reports`, `/performance/monthly` by address. As a manager, a person of another إدارة by address. | No menu items. The server's refusal shows, with no data and no retry button. |

**Walked 2026-12-28** on a throwaway database (a test company of 19 people, Q1 and Q2 2026 published and Q3 in entry), at the branch `performance-dashboard-reports`: E2E-091–E2E-103. The month to come of E2E-101 was walked with the browser's clock set to November, since the day itself was in December. The walk found and fixed: with a unit chosen, the units above it, and its إدارة, showed its numbers as their own. The review after it found, and a second walk that day confirmed fixed: a section head's «الإجمالي» listed the إدارة above them with the section's numbers; the searches missed «أحمد» typed «احمد».

### 18.8 The employee file (added 2026-12-29)

Accounts: HR over the whole company with `hr.papers.manage`, `hr.employees.viewSalary` and `hr.employees.viewIdentity` (`F-HR`); one who reads every record and manages papers for one unit only, without the last two (`F-UNIT`); one with `hr.employees.view` alone (`F-READ`). Data: papers expired and within 30 days of it, two papers of one type, more than one page waiting for review, a required line whose job title was deleted. Each row is **not executed** until walked.

| ID | Journey and steps | Expected result |
|---|---|---|
| E2E-104 | As `F-HR`, open a record on «وثائق الموظف». | The required papers stand above with their states. Each paper HR manages has «عرض»، «تعديل»، «استبدال»، «حذف»; the personal photo and what the documents module filed have «عرض» alone. A title holding `<b>` shows as typed. |
| E2E-105 | «إضافة ورقة»: send it empty; choose a `.docx`; an issue date of tomorrow; then a PDF that «تحلّ محل» an older paper of its type. | Each problem stands beside its field. The paper is added, the older one leaves the list and is under «النسخ السابقة», with «عرض» and «حذف» alone. |
| E2E-106 | «استبدال» a passport with a photo; «تعديل» a paper that has a previous copy: another type, then an empty title, then the issuer. | The type is locked when replacing. The server's refusal of the type stands beside it; the title is asked for; the rest is saved. |
| E2E-107 | «حذف» a paper that replaced another, first with no reason. | The reason is asked for. The paper goes, and the one it had replaced is current again. |
| E2E-108 | As `F-HR`, open one's own record. | «أوراقك ترسلها من تطبيق الموظف، ويراجعها شخص آخر.», and «عرض» alone. |
| E2E-109 | «أوراق الموظفين», «تنتظر المراجعة»: accept one (double click), correct the type of the next, reject the third. | The tab's count is of all that wait, without one's own. The file is beside the details. One decision a paper; a type that needs a title asks for it; the reason is asked for. The next opens by itself, and the last closes the review. |
| E2E-110 | While `F-HR` has a paper open, decide it and the one after it from another account, then accept it. | «سبق البت في هذه الورقة.», and the next that still waits opens. |
| E2E-111 | Decide the only paper on page 2; type a reason, then «التالي». | The first of page 1 opens. What was typed is not lost without asking. |
| E2E-112 | «ناقصة ومنتهية»: filter by unit, type and state; click a row. | One row an employee, with dates on what expired or will. The record opens on its papers. With a filter that matches nothing: «لا أوراق تطابق هذا البحث.». |
| E2E-113 | «الأوراق المطلوبة»: open it with a line whose title was deleted, then save with the line whose title was deleted, and a type twice; leave with unsaved lines; put them right and save. | Each problem stands under its line. Leaving asks. The saved list comes back as saved, and the status tab follows it. |
| E2E-114 | As `F-UNIT`: the page, its three tabs, a record inside the unit and one outside. | The hidden types are named and not offered. The required list is read-only and says why. Inside, the buttons show; outside, the papers they may read and no buttons. |
| E2E-115 | As `F-READ`: the menu, a record, then `/hr/papers` by address. | No menu item, no buttons, and the page is refused. |
| E2E-116 | Each tab and the review at a phone's width, and in dark mode. | Readable, with no sideways page scroll. |
| E2E-117 | Click «papers.waiting» and «papers.expiring» in the notifications; load the page with the server stopped, and retry. | They open the review and the status tab. The failure offers «إعادة المحاولة». |

**Walked 2026-12-29** on a throwaway database (23 people, 23 papers sent), at the branch `employee-file-dashboard`: E2E-104–E2E-111 and E2E-113–E2E-115; E2E-112 but for the unit and state filters; E2E-116 at a phone's width for the review and the status tab, in the dark for the review and the record. **Not walked:** a paper the documents module filed (E2E-104), the rest of E2E-112 and E2E-116, and E2E-117, whose destinations are tested by `npm test`. The walk found and fixed: a file was sent as JSON, so adding and replacing always failed; a double click sent a decision twice; one's own record showed the buttons; the buttons of a row were out of sight at a laptop's width; «تأكيد الرفض» was green for a moment. The review after it found, and the walk was repeated for: a paper another reviewer had decided could open next; a line whose titles were deleted said nothing until something else changed; a type chosen on one tab hid the papers of another; a title spelled as its type was asked for again; an old required list could undo a colleague's change.

### 18.9 Contracts (added 2026-12-30)

Accounts: HR over the whole company with `hr.contracts.manage`, `hr.papers.manage` and `hr.employees.viewSalary`, whose own contract ends soon (`C-HR`); a second in HR with the first and `hr.employees.view` (`C-HR2`); one over one unit without `hr.employees.viewSalary` (`C-UNIT`); that unit's manager, with no permission (`C-MGR`); one with `hr.employees.view` alone (`C-READ`). Data: contracts ending within 30 days and within 60, one ended with an opinion against renewing, an open one for someone متعاقد, more people without a contract than fit one page. Each row is **not executed** until walked.

| ID | Journey and steps | Expected result |
|---|---|---|
| E2E-118 | As `C-HR`, «العقود»: each tab, with the unit, the kind, «بلا نسخة موقعة» and a name. | The counts follow every filter; «بلا عقد» shows none while a kind or «بلا نسخة موقعة» is chosen. The opinion reads «أنصح بالتجديد», «لم يُجب بعد», «يُطلب قبل 30 يوماً» or «لا مدير فوقه». One's own row says «عقدك يسجّله شخص آخر.» and nothing of an opinion. |
| E2E-119 | «تجديد»: change the kind, then type 2037 for 2027. | It starts from the last contract: its kind, its last day as the first. The last day follows the kind until one is typed. The length and «بين هذا العقد والعقد السابق … بلا عقد.» stand in view. |
| E2E-120 | Choose a scan, set a first day before the current contract ends, save; change the first day, save, confirm. | The server's sentence and «تأكيد وحفظ». Changing the date withdraws it, and it is asked again for the new one. The scan is still sent. |
| E2E-121 | «بلا عقد»: save one, skip one with «التالي دون حفظ», while `C-HR2` records the one after, and another further on. | The next person opens each time. Whoever was recorded meanwhile shows «آخر عقد مسجَّل» and is not an empty form. Nobody is left out; at the end the form closes. |
| E2E-122 | A first contract that starts after today; a first day before the hire date; an empty form; a kind of «مفتوح» for someone متعاقد. | «لم يبدأ بعد: يبقى الموظف بلا عقد حتى …»; «يبدأ قبل تاريخ التعيين»; each problem beside its field; «الموظف متعاقد، فلعقده تاريخ نهاية.» shows though the last day's field is hidden. |
| E2E-123 | The record's «العقود»: view a copy, attach a file, change it for a paper of the record, then remove that paper on «وثائق الموظف». | The contract in force, those to come, the earlier ones. After the removal it says «بلا نسخة موقعة». A note holding `<b>` shows as typed. |
| E2E-124 | «تعديل» with nothing changed, then with a change and «تراجع»; «حذف» a renewal that had shortened the one before. | Closes without a request; asks before losing the change. The reason is asked for, and the one before goes back to its last day. |
| E2E-125 | A paper of type عقد العمل: add, correct, replace, and accept one sent with an expiry date. | «تاريخ نهاية العقد يُسجَّل في تبويب «العقود».» in place of the date, and it is accepted. |
| E2E-126 | As `C-UNIT`: the page, a record inside the unit and one outside. | Only the unit's people. Inside, no copy is offered, and the form says who attaches it. Outside, the server's refusal. |
| E2E-127 | As `C-READ`: the menu, a record, then `/hr/contracts` by address. | No menu item; the contracts with no buttons, note or opinion; the page is refused. |
| E2E-128 | As `C-MGR`, «تجديد العقود»: answer with nothing chosen, against with no reason, then for; answer one HR renews meanwhile. | Each refusal beside its field. The answered one moves below, with «تعديل الرأي»; one only the manager before answered stays under «تنتظر رأيك», with «رأي سابق:», «إبداء الرأي» and an empty form. «جُدّد هذا العقد.», and it leaves the list. |
| E2E-129 | Click «contracts.expiring» and «contract.opinion_wanted» in the notifications. | They open «العقود» and «تجديد العقود». |
| E2E-130 | Each screen and the form at a phone's width, and in dark mode. | Readable, with no sideways page scroll. |

**Walked 2026-12-30** on a throwaway database (30 people, 10 contracts), at the branch `contracts-dashboard`: E2E-118–E2E-130. **Not walked:** pressing «تراجع» while «التالي دون حفظ» is still looking through other pages; a browser other than Chromium. The walk found and fixed: someone who moved up a page because a colleague recorded another was never offered; the button on «بلا عقد» was off the screen beside two empty columns; the shortening sentence was faint and its dates read back to front. **Later the same day,** on the branch `contracts-new-manager`, E2E-128's row for a new manager was moved to «تنتظر رأيك» and looked at with made-up answers from the server, not walked against a real one.

### 18.10 End of service (added 2026-12-31)

Accounts: HR over the whole company with `hr.separations.manage`, `hr.employees.viewSalary`, the employees' and the accounts' permissions (`S-HR`); one with `hr.separations.manage` and `hr.employees.view` over one unit (`S-UNIT`); المدير العام with no permission (`S-GM`); one with `hr.employees.view` alone (`S-READ`); the system administrator (`S-ADM`). Data: two managers of units; someone with an open task, a series, a request waiting for them, an evaluation, their own leave and exchange undecided, and leave approved for later; three people منتهي الخدمة with no record, one with no last day, one with no account, one whose unit was dissolved; someone at work with a last day left by the old form. Each row is **not executed** until walked.

| ID | Journey and steps | Expected result |
|---|---|---|
| E2E-131 | As `S-HR`, a record, «إنهاء الخدمة»: save it empty; try each reason, with a last day to come and one gone. | Each problem beside its field. «نقل إلى شركة شقيقة» asks for the company and «أخرى» for an explanation. Before saving it says what will happen: sent to المدير العام, approved at once, or ended now, with «إنهاء الخدمة الآن» and that the account goes. |
| E2E-132 | Answer the company, then change the reason, and save. | Only what is on screen is sent. The file says the state and the last day at its top; the button is gone. |
| E2E-133 | As `S-GM`, open it from «الموافقات», then from the notification; refuse with no reason, then with one. | The record, with what is still open. «اكتب سبب الرفض.»; then «مرفوض» with the reason, and `S-HR`'s notification opens it. HR may record it again. |
| E2E-134 | Approve one whose last day has passed. | The window says the service ends at once and the account is disabled; so it does. |
| E2E-135 | Approve one to come, let its day pass and run `hr:separations-close`. | «مغلق», with what was open on that day. The account is disabled. |
| E2E-136 | A unit's manager: save with nobody chosen; name the next one; «تغيير من يتسلّم الوحدة» to «تبقى شاغرة» before the last day. | It asks. The unit moves only when the service ends, to whom was chosen last; the page says who took it, or that it is empty. |
| E2E-137 | Cancel one that waits, and one approved, with a reason of one letter and then a whole one. | «اكتب 3 أحرف على الأقل.»; then «ملغى» with the reason and by whom. |
| E2E-138 | Open the cancel window; `S-GM` refuses meanwhile; confirm. | «لم يعد إنهاء الخدمة مفتوحاً: مرفوض.», and the page shows the refusal. |
| E2E-139 | «تصحيح» on a closed one: a reason that asks for more, a day to come, then a day gone. | Asks for the explanation; refuses the day to come; then the record and the employee's last day change, and nothing else. |
| E2E-140 | «إنهاء الخدمة»: each tab, then from «بلا سبب مسجَّل» straight to «مغلق»; the unit, the reason, the dates and a name. | The page stays up. The counts follow the filters. Back from a record returns to the same list. |
| E2E-141 | «تسجيل السبب» for someone with a last day and someone without. | The day is there, or asked for. It says that the reason alone is recorded. They leave the tab. |
| E2E-142 | «إعادة إلى العمل»: with no date, one too early, today; then someone with no account, and one whose unit was dissolved. | It starts from what they left. For a day gone it says the days count as absence. The window then says the account is still disabled, with a link to that one account, or that there is none. A dissolved unit is asked for. |
| E2E-143 | «فترات العمل» after a return, as `S-HR` and as `S-READ`. | The first hiring and both periods, the last day counted. The reason and the records are for `S-HR` alone. Someone with one period and no record has no such tab. |
| E2E-144 | The employee form: add someone منتهي الخدمة; edit someone who left; clear a last day left on someone at work. | Adding says to record the reason after saving. Editing offers no منتهي الخدمة; whoever left shows the state as text. The leftover day can only be cleared. |
| E2E-145 | Open the form, change the phone; another in HR ends the service; save. | The phone is saved, the service stays ended, and the file offers «إعادة إلى العمل». |
| E2E-146 | Someone who is leaving: make them a unit's manager, name them as the next one, delete their record. | The server's sentence each time. |
| E2E-147 | As `S-HR` and `S-ADM`, one's own file and one's own record by address. | No button, no line, no tab; «العنصر المطلوب غير موجود.» |
| E2E-148 | As `S-UNIT`: the page, a record outside the unit, a return. As `S-READ`: the menu and `/hr/separations` by address. | Only the unit's people; refused outside. The return shows the unit and title as text, and no grade. No menu item, and the page is refused. |
| E2E-149 | Someone with everything open; change the last day past the approved leave. | A line for each with what happens to it, titles as typed (`<b>` shows). The leave line goes. |
| E2E-150 | The audit log's row for a record; the notifications «موظف لديك تنتهي خدمته» and «أصبحت مديراً لوحدة». | The first opens the record. The other two open their text, not a record. |
| E2E-151 | Each screen and window at a phone's width, and in dark mode. | Readable, with no sideways page scroll. |

**Walked 2026-12-31** on a throwaway database (21 people), at the branch `end-of-service-dashboard`: E2E-131–E2E-151, except as follows. E2E-146 was asked of the server, not pressed in the screens. In E2E-149 a document waiting for a signature was not made. No browser other than Chromium. The walk found and fixed: going from «بلا سبب مسجَّل» to another tab emptied the whole page; a period's length was a day short; links looked like plain text; after E2E-145 the file did not offer the return. **After the review, the same day,** these were added and looked at again: the employee form no longer offers to clear an approved last day; a decision on a request HR has just cancelled says so; a file whose end of service could not be read says so, with «إعادة المحاولة»; a refused or cancelled record names nobody for the unit. Not looked at: the sentence shown while it is not known whether the reader is المدير العام; the account's state behind «فتح الحساب» after the users had been searched; a refusal about the unit for someone made a manager while the form was open.

### 18.11 Administrative requests (added 2026-12-31)

Accounts: HR's manager with `hr.requests.view`, `hr.requests.types.manage`, `departments.view` and the employees' permissions over the company (`R-HR`); one with `hr.requests.view` alone over one unit (`R-UNIT`); a unit's manager with no permission (`R-DM`); المدير العام with none (`R-GM`); one with `hr.employees.view` alone (`R-READ`); an employee. The dashboard has no form for sending a request: send them from the app, or as the test environment allows. Each row is **not executed** until walked.

| ID | Journey and steps | Expected result |
|---|---|---|
| E2E-152 | As `R-DM`, open a طلب عام with a PDF and an image from «الموافقات», then from the notification; open each file; approve. | The page: who, the type, the text with its line breaks, the files, the steps. A file opens in a window over the page. The step moves to HR's manager and `R-DM`'s buttons go. |
| E2E-153 | As `R-HR`, refuse it with no reason, then with one; the employee opens the notification. | «اكتب سبب الرفض.» in the window; then «مرفوض» with the reason. The employee sees the same page, with no button. |
| E2E-154 | The employee opens a request nobody has decided: «سحب الطلب». Do it again while the approver has the window open, who then approves. | It asks first; then «مسحوب». The approver's window closes, the server's sentence shows, and the page is «مسحوب». |
| E2E-155 | A تعديل بيانات of every field, one emptied and one a count of 0; `R-HR` approves. | «من» and «إلى» for each, «فارغ» for nothing and 0 as a number; phones read left to right. The page says that approving writes the record, and so it does. |
| E2E-156 | The same, after HR changed one of those phones in the employee's file. | Under that line: «تغيّر منذ أُرسل الطلب، وهو اليوم: …». After the decision the line goes. |
| E2E-157 | One the record no longer allows (wives, for someone HR has since made single): approve, then refuse. | The window closes and the record's sentence stays above the buttons, until a decision is taken. Nothing is decided; the refusal then is. |
| E2E-158 | The request of HR's manager: as `R-GM`. Then «إعادة إسناد» of HR's step on another, to somebody else and to المدير العام. | `R-GM` decides it. Somebody else is refused in the window with the server's sentence; المدير العام is accepted. |
| E2E-159 | A request decided in another tab while «موافقة» is open; a step handed to a colleague by an approver who then may not read the request. | The window closes, the server's words show and the page is as it stands now. The page says that it may not be read, and offers no button. |
| E2E-160 | «الطلبات الإدارية» as `R-HR`: each tab, each filter, a name and a number, a filter that finds nothing; open one and go back. | The counts follow the filters. «عند من» on the first tab, the date on the others. «لا طلب يطابق هذا البحث.» Back returns to the same list. |
| E2E-161 | As `R-UNIT`: the page, a request outside the unit by address. As `R-READ`: the menu and `/hr/requests` by address. | Only the unit's people, and no «أنواع الطلبات»; «هذا الطلب لموظف خارج نطاق صلاحياتك.» No menu item, and the page is refused. |
| E2E-162 | «أنواع الطلبات»: save an empty one; add one with three approvers; move them; the same name twice. | Each problem beside its field. No fourth can be added. The server's «يوجد نوع طلب بهذا الاسم.» beside the name. |
| E2E-163 | Rename it, switch it off, close the form with something typed, save with nothing changed. | Only what changed is sent. It asks before discarding. Nothing changed closes with no request. |
| E2E-164 | Delete one never used, and look for «حذف» on one that was used and on the two built-in ones. Edit a built-in one. | The first goes, after asking. The others have no «حذف». A built-in one offers the explanation and the switch; the rest is text. |
| E2E-165 | A type whose unit lost its manager, and one whose unit was dissolved; rename the second. | «لا يمكن إرساله الآن: …» under its approvers. The new name is saved. |
| E2E-166 | The form as someone with `hr.requests.types.manage` and no `departments.view`. | المدير المباشر and مدير الموارد البشرية alone, with why. |
| E2E-167 | Names, texts and explanations with `<b>` in them; a request of a kind this version does not know. | The tags show as typed. The request opens with what it carries. |
| E2E-168 | The end of service of someone with administrative requests undecided; an address of 255 letters in the employee form; the audit log's rows for a request and a type; the role matrix. | A line for them in the handover list. The form stops at 255. The rows open the request and the types. Two permissions under «الطلبات الإدارية», the second refused over one unit. |
| E2E-169 | Each screen and window at a phone's width, and in dark mode. | Readable, with no sideways page scroll. |
| E2E-170 | With a request open, press the notification about that same request; then open «إعادة إسناد» while its sender withdraws it, and confirm. | The page is read again and shows the new state and buttons. The window closes and the server's sentence stands on the page. |

**Walked 2026-12-31 and 2027-01-01** on a throwaway database (13 people), at the branch `administrative-requests-dashboard`: E2E-152–E2E-170, except as follows. In E2E-167 the request of a kind this version does not know was made by changing the server's answer in the browser, and in E2E-168 a role with «إدارة أنواع الطلبات» was not offered over one unit. Requests were sent through the API, not the app. No browser other than Chromium. The walk found and fixed: a withdrawn request said «قُرّر في»; «التفصيل» in the list was a few letters wide; the record's sentence went away when the refusal's window opened, where it is needed; phone numbers broke in two at a phone's width. The review then found E2E-170's two cases, fixed and walked. **Known:** someone with `approvals.reassign` and `hr.requests.view` over some units alone is offered «إعادة إسناد», and the server refuses it in the window.

### 18.12 HR's home and the Excel files (added 2027-01-02)

Accounts: one with every permission over the company, who manages the unit coded as HR (`X-HR`); a unit's manager with `hr.employees.view` and `attendance.records.view` over that unit (`X-UNIT`); one with `hr.separations.manage` alone (`X-SEP`); a manager with `attendance.records.view` and `approvals.view` alone (`X-ATT`); an employee. People: in units and the units under them, directly in الإدارة العامة, in none, in a dissolved one, suspended, returned, departed, with no employment type. Each row is **not executed** until walked.

| ID | Journey and steps | Expected result |
|---|---|---|
| E2E-171 | As `X-HR`, press each line of «لوحة الموارد البشرية», then the name, a number and the total of a row in its table. | Each opens a list whose total is the number pressed, with that page's filters set to match. |
| E2E-172 | The row «الإدارة العامة مباشرةً»; «وحدة محلولة»; «بلا وحدة»; a 0; the column «غير محدد». | The first opens the people directly in it alone («هذه الوحدة وحدها» ticked). The others open nothing. |
| E2E-173 | The home as `X-UNIT`, `X-SEP`, `X-ATT` and an employee: the menu, the tile, and `/hr/home` by address. | `X-UNIT`: its unit's people and attendance, «ضمن وحداتك» on both. `X-SEP`: who left, and one Excel link; no 0 for the rest. The last two have neither menu item nor tile, and the address says they have no permission. |
| E2E-174 | No required paper set; then HR's post vacant. | «لم تُحدَّد الأوراق المطلوبة بعد.» opens «الأوراق المطلوبة». «منصب مدير الموارد البشرية شاغر.» stands in place of both numbers and opens nothing. |
| E2E-175 | ⟳ pressed twice quickly; then with the server stopped, «إعادة المحاولة» and a link of «ملفات Excel». | One request; the numbers stay, dimmed, until the new ones come. With no server the sentence and the button show, and the Excel links still work. |
| E2E-176 | Leave the home open past midnight, then press a line of «اليوم». | The list is of the day the number was for. |
| E2E-177 | «تصدير إلى Excel» on the employees, the contracts, those who left, the monthly attendance and the leave register, each under a tab, a filter and an order. | The button says «يُجهَّز الملف…» and cannot be pressed again. The file has the server's Arabic name, and the rows, the order and the filters of the screen. |
| E2E-178 | The button while the list is empty, is loading or failed, or the dates are the wrong way round. | It cannot be pressed. |
| E2E-179 | Change a filter while a file is made. | The list changes; the file is of the filters as they were when pressed. |
| E2E-180 | An export the server refuses (422, 403), and one after the session has ended. | The server's sentence, and nothing is saved; the button works again. An ended session goes to the sign-in page. |
| E2E-181 | On the employees page: «الحاليون»; a unit, then «هذه الوحدة وحدها»; «نوع التوظيف»; «التعيين من» and «إلى», then reversed; «مسح الفلاتر». | «الحاليون» is نشط and موقوف. A unit takes in what is under it unless ticked. Reversed dates are said, and no list is asked for. The address keeps the filters. |
| E2E-182 | On «الغائبون اليوم», switch between «غائبون» and «لم يسجّلوا بعد»; record an excuse from each. | The second is of those whose shift is running, and says so. The person leaves the list, and the switch stays where it was. |
| E2E-183 | «عند مدير الموارد البشرية» on the administrative requests and on «كل الطلبات»; then another tab of the first. | Only what waits for HR's manager now; the tab's count follows. The tick is on «قيد الاعتماد» alone. |
| E2E-184 | Save a document, a paper and a task's file; then the audit log filtered on «تصدير تقرير إلى Excel». | Each is saved under its own title or name, never «original.pdf». One audit row for each Excel file made. |
| E2E-185 | With the hire dates reversed on the employees page, «إضافة موظف» and save. Then open «لم يسجّلوا بعد» of a past day with nobody in it. | The employee is saved and no error follows. The empty page says that day's shifts are over, and where its absent are. |

**Walked 2027-01-02** on a throwaway database (49 people), at the branch `hr-home-and-exports-dashboard`: E2E-171–E2E-185, except as follows. E2E-176 was not walked; the day is in each address, which a test checks. In E2E-180 the refusals were made by changing the request in the browser. In E2E-184 a task's file was not saved. The browser's save dialog was not answered: the name and the size were read in the page, and the five files opened in Excel were fetched with the same queries. The home and the employees page were seen at a phone's width and the home in both colours; the other pages in one. No browser other than Chromium. The walk found and fixed: a document would have been saved as «original.pdf», now that the browser can read the server's name for it; the table had a scroll bar of one pixel. The review then found E2E-185's two cases, fixed and walked. **Known, and older than this:** attendance does not know the hire date, so the monthly report and the absence lists count the working days before someone was hired.

## 19. Release completion and traceability

A release candidate is not manually approved until:

- Every scenario has a recorded result; no blank result is treated as Pass.
- All Critical/High defects are fixed and the affected scenario plus neighboring regression scenarios are rerun.
- Any Blocked/N/A item names the missing account, fixture, environment capability, or intentional product decision.
- Authentication, authorization, scope, salary/identity/audit redaction, destructive actions, and cross-user isolation have direct evidence.
- At least one Chromium browser and the team’s supported secondary browser complete the E2E gate.
- The tested commit/build and environment are recorded; results from another commit are not reused.

### Coverage map

| Surface | Scenario ranges |
|---|---|
| Authentication/session/password/account state | AUTH-001–AUTH-024 |
| Routes, shell, responsive sidebar, theme, home | NAV-001–NAV-016, HOME-001–HOME-004 |
| Permissions and scope | ACL-001–ACL-012, GRANT-001–GRANT-020 |
| Shared tables/forms/feedback | UI-001–UI-018 |
| Departments | DEP-001–DEP-024 |
| Employee list/profile/form | EMP-001–EMP-017, EFORM-001–EFORM-040 |
| Assignments and warnings | ASN-001–ASN-012, WRN-001–WRN-010 |
| Job titles | JOB-001–JOB-017 |
| Users | USR-001–USR-020 |
| Roles and permission matrix | ROLE-001–ROLE-015 |
| Notifications | NOTIF-001–NOTIF-014 |
| Audit | AUD-001–AUD-036 |
| Accessibility/resilience/browser safety | QUAL-001–QUAL-020 |
| Cross-module release journeys | E2E-001–E2E-012 |
| Work shifts and schedules | E2E-013–E2E-020 |
| Documents and announcements | E2E-021–E2E-035 |
| Tasks | E2E-039–E2E-051 |
| The employee file | E2E-104–E2E-117 |
| Contracts | E2E-118–E2E-130 |
| End of service | E2E-131–E2E-151 |
| Administrative requests | E2E-152–E2E-170 |
| HR's home and the Excel files | E2E-171–E2E-185 |

### Exact route inventory

| Route | Access rule | Primary scenario coverage |
|---|---|---|
| `/` | Authenticated | NAV-001, HOME-001–HOME-004 |
| `/departments` | `departments.view` | DEP-001–DEP-024 |
| `/hr/employees` | `hr.employees.view` | EMP-001–EMP-012 |
| `/hr/employees/:id` | `hr.employees.view` | EMP-013–EMP-017, ASN, WRN, profile Audit |
| `/hr/home` | Any of `hr.employees.view`, `hr.papers.manage`, `hr.contracts.manage`, `hr.separations.manage`, `hr.requests.view` | E2E-171–E2E-176 |
| `/hr/job-titles` | `hr.job_titles.view` | JOB-001–JOB-017 |
| `/users` | `auth.users.view` | USR-001–USR-020 |
| `/roles` | `auth.roles.view` | ROLE-001–ROLE-015, GRANT-001–GRANT-020 |
| `/audit-log` | `auth.audit.view` | AUD-001–AUD-036 |
| `/notifications` | Authenticated; owner-scoped | NOTIF-001–NOTIF-014 |
| `/scheduling/calendar` | `scheduling.view` (writes: `scheduling.manage`) | E2E-013–E2E-015, E2E-018 |
| `/scheduling/shifts` | `scheduling.view` (writes: `scheduling.manage`) | E2E-013, E2E-018, E2E-019 |
| `/scheduling/schedules` | `scheduling.view` (writes: `scheduling.manage`) | E2E-013, E2E-018, E2E-038 |
| `/scheduling/swaps` | `scheduling.view` (cancel: `scheduling.manage`) | E2E-016 |
| `/scheduling/holidays` | `holidays.manage` (the list itself is open to anyone signed in on the API) | E2E-036 |
| `/approvals/:id` | Authenticated; the server decides who may read it (on the chain, or `approvals.view`) and the approval's `can_*` flags decide the actions | E2E-017 |
| `/documents/new` | Authenticated; a unit's manager (`creates_documents`) | E2E-021, E2E-022, E2E-025 |
| `/documents/send` | Authenticated; HR's managers (`sends_to_employees`) | E2E-026 |
| `/documents/box/:box` | Authenticated; `all` needs `documents.view` | E2E-022, E2E-023, E2E-030 |
| `/documents/:id` | Authenticated; the server decides who may read it, and its `can` block the buttons | E2E-023–E2E-029 |
| `/documents/statistics` | `documents.view` | E2E-030 |
| `/documents/attention` | The system administrator (`is_system_admin`) | E2E-029 |
| `/documents/register` | The register's own manager or `documents.view` | E2E-034 |
| `/documents/templates`, `/documents/templates/:id`, `/documents/template-categories` | `documents.templates.manage` | E2E-031 |
| `/documents/letterhead` | `documents.templates.manage` | E2E-032 |
| `/documents/stamps` | The system administrator (`is_system_admin`) | E2E-024, E2E-033 |
| `/announcements/new`, `/announcements/sent`, `/announcements/sent/:id` | The system administrator or the HR unit's manager (`sends_announcements`) | E2E-035 |
| `/announcements/received`, `/announcements/received/:id` | Authenticated; recipients only | E2E-035 |
| `/tasks/list/:view` | Authenticated; the server lists what the viewer may see | E2E-039, E2E-045, E2E-048, E2E-049 |
| `/tasks/:id` | Authenticated; the server decides who may read it, and its `abilities` decide the buttons | E2E-041–E2E-046 |
| `/tasks/new` | Authenticated; a unit's manager (`creates_documents`) | E2E-039, E2E-040 |
| `/tasks/series`, `/tasks/series/:id` | Authenticated; the assigner and the managers above | E2E-047 |
| `/tasks/series/new`, `/tasks/series/:id/edit` | A unit's manager; the series' assigner | E2E-047 |
| `/tasks/statistics` | `tasks.statistics.view` | E2E-050 |
| `/hr/warning-types` | `hr.warning_types.manage` | E2E-052 |
| `/performance/templates`, `/performance/rules` | `performance.templates.manage` | E2E-054, E2E-055 |
| `/performance/cycles`, `/performance/cycles/:id` | `performance.cycles.manage` | E2E-056–E2E-058 |
| `/performance/hr-entry` | `performance.evaluations.score` | E2E-059–E2E-063, E2E-075 |
| `/performance/to-enter`, `/performance/entry/:id` | Authenticated; the server lists and opens what the reader may enter (by position) | E2E-065–E2E-071, E2E-073 |
| `/performance/notes` | Authenticated; a manager over the person | E2E-072 |
| `/performance/mine` | Authenticated; the employee's own | E2E-074 |
| `/performance/awaiting` | Authenticated; the server lists what waits on the reader (by position) | E2E-076–E2E-079, E2E-084 |
| `/performance/evaluations/:id` | Authenticated; the server decides who may read it, and its `can` decides the buttons | E2E-077–E2E-080, E2E-084–E2E-086, E2E-090 |
| `/performance/batches`, `/performance/batches/:cycle/:division` | المدير العام alone | E2E-081–E2E-083, E2E-090 |
| `/performance/unit` | Authenticated; a unit's manager, or `performance.evaluations.view` | E2E-087 |
| `/performance/plans`, `/performance/plans/:id`, `/performance/plans/:id/task` | Authenticated; a manager over the person, or `performance.evaluations.view`; the server says who may add a task | E2E-088 |
| `/performance/reports`, `/performance/reports/units/:id`, `/performance/reports/people/:id` | Authenticated; the server decides whose results each reader reads (by position, or `performance.reports.view`) | E2E-091–E2E-100, E2E-102, E2E-103 |
| `/performance/monthly` | The same | E2E-101–E2E-103 |
| `/hr/papers` | `hr.papers.manage` | E2E-109–E2E-117 |
| `/hr/contracts` | `hr.contracts.manage` | E2E-118–E2E-122, E2E-126–E2E-130 |
| `/hr/contract-renewals` | Authenticated; the server lists whose direct manager the reader is | E2E-128–E2E-130 |
| `/hr/separations` | `hr.separations.manage` | E2E-140, E2E-141, E2E-148 |
| `/hr/separations/:id` | Authenticated; the server decides: HR over the person, or whoever decides the request; never one's own | E2E-133–E2E-139, E2E-147, E2E-148 |
| `/hr/requests` | `hr.requests.view` | E2E-160, E2E-161 |
| `/hr/requests/:id` | Authenticated; the server decides: HR over the person, whoever decides it, or whoever sent it | E2E-152–E2E-159, E2E-161, E2E-167, E2E-170 |
| `/hr/requests/types` | `hr.requests.types.manage` | E2E-162–E2E-166 |

### Exact permission catalogue checklist

For each row, verify the role matrix label, whether the user can see the related UI surface, whether the action succeeds when permitted, and whether every mouse/keyboard/direct-route path fails safely when not permitted.

| Module | Permission keys |
|---|---|
| Departments | `departments.view`, `departments.create`, `departments.update`, `departments.delete` |
| Employees | `hr.employees.view`, `hr.employees.create`, `hr.employees.update`, `hr.employees.delete` |
| Employee fields | `hr.employees.viewSalary`, `hr.employees.viewIdentity` |
| Job titles | `hr.job_titles.view`, `hr.job_titles.create`, `hr.job_titles.update`, `hr.job_titles.delete` |
| Employee papers | `hr.papers.manage` |
| Employee contracts | `hr.contracts.manage` |
| End of service | `hr.separations.manage` |
| Administrative requests | `hr.requests.view`, `hr.requests.types.manage` (deciding is not a permission: the chain decides) |
| Assignments | `hr.assignments.view`, `hr.assignments.create` |
| Warnings | `hr.warnings.view`, `hr.warnings.create`, `hr.warnings.update`, `hr.warnings.delete`, `hr.warning_types.manage` |
| Users | `auth.users.view`, `auth.users.create`, `auth.users.update`, `auth.users.delete` |
| Roles | `auth.roles.view`, `auth.roles.create`, `auth.roles.update`, `auth.roles.delete`, `auth.roles.assign` |
| Audit | `auth.audit.view`, `auth.audit.viewValues` |
| Scheduling | `scheduling.view`, `scheduling.manage`, `holidays.manage` |
| Documents | `documents.view`, `documents.templates.manage` (the system administrator's stamps, signature deletion and stuck documents are not permissions) |
| Tasks | `tasks.statistics.view` (giving, doing and reviewing tasks are not permissions: the org tree decides) |
| Performance | `performance.cycles.manage`, `performance.templates.manage`, `performance.evaluations.score`, `performance.evaluations.view`, `performance.reports.view` (the manager's entry, review and approval follow position) |

**Total:** 504 unique executable manual scenarios, all initiated and judged through the dashboard UI.
<!-- End of manual test pack. -->
