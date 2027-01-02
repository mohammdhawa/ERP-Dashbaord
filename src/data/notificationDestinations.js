// Where a notification opens — WHERE ITS RECIPIENT ACTS ON IT (project owner,
// 2026-10-14; backend API doc §6 "What a tap opens").
//
// Chosen by the notification's `type` FIRST and its `reference` SECOND — a
// lookup by reference alone cannot tell a request's notifications apart from
// those about an employee, which is what this replaced. For a leave request the
// approver's `approval.step_pending` and the requester's `leave.approved` both
// open the one leave request screen (project owner's decision): it shows the
// request's current state and carries the approve / reject buttons, gated per
// viewer.
//
// The server sends `type` + `reference`, never a URL — the Flutter app maps
// the same pair to its own screens.
//
// null = nowhere to go: the caller shows the notification's full text
// (NotificationDetailModal) instead. That is also what a type gets until its
// screen exists, so an entry is added HERE when its screen lands, not before —
// a route to a screen that does not exist yet is a 404 with extra steps.
//
// PURE, like auditEvents.js: paths are BASE_URL-relative, and
// referenceRoutes.js adds the base. That keeps this testable under `node --test`.

// Approval steps and the requester's leave notices all open the leave request
// screen (leave/requests/:id). Only a leave_request reference qualifies: a step
// on any other request has no screen yet, so it falls through to null.
//
// Left out on purpose, so they keep the full text: leave.excuse_* and
// leave.returned_to_work, and attendance.* — the contract's "Dashboard opens"
// column says "the full text" for all of them (their screens are the app's).
const toLeaveRequest = ({ reference }) =>
  reference?.type === "leave_request" && reference.id ? `leave/requests/${reference.id}` : null;

// A document's notifications, and an approval step on one, open the
// document (backend API doc §6, §20.13, §20.17): its page carries the buttons.
const toDocument = ({ reference }) =>
  reference?.type === "document" && reference.id ? `documents/${reference.id}` : null;

// The end of someone's service opens its record (backend API doc §8.10), which
// carries the decision. Whoever may not read it is sent no reference.
const toSeparation = ({ reference }) =>
  reference?.type === "employee_separation" && reference.id ? `hr/separations/${reference.id}` : null;

// An administrative request opens its page (backend API doc §24.4), for whoever
// decides it and whoever sent it.
const toAdministrativeRequest = ({ reference }) =>
  reference?.type === "administrative_request" && reference.id ? `hr/requests/${reference.id}` : null;

// An approval step on an exchange opens the inbox filtered to exchanges: the
// notification carries the exchange's id, not the approval's, so the approver
// picks the row from the list. A leave reference still opens its own screen.
const toApprovalTarget = (notification) =>
  toLeaveRequest(notification) ??
  toDocument(notification) ??
  toSeparation(notification) ??
  toAdministrativeRequest(notification) ??
  (notification.reference?.type === "shift_swap"
    ? "approvals?subject_type=shift_swap"
    : null);

// A task's notifications open the task (backend API doc §22.9): its page
// carries whatever the recipient may do.
const toTask = ({ reference }) => (reference?.type === "task" && reference.id ? `tasks/${reference.id}` : null);

// One about an evaluation opens it. `review_decided` goes to the employee and
// their manager alike: the page sends the employee on to «تقييماتي».
const toEvaluation = ({ reference }) =>
  reference?.type === "performance_evaluation" && reference.id ? `performance/evaluations/${reference.id}` : null;

// type -> ({ reference }, viewer) => path | null. See API_DOCUMENTATION.md §6 "What a tap opens".
const BY_TYPE = Object.freeze({
  "approval.step_pending": toApprovalTarget,
  "approval.step_assigned": toApprovalTarget,
  "leave.submitted": toLeaveRequest,
  "leave.approved": toLeaveRequest,
  "leave.rejected": toLeaveRequest,
  "leave.cancelled": toLeaveRequest,
  "document.awaiting_signature": toDocument,
  "document.signed": toDocument,
  "document.refused": toDocument,
  "document.approved": toDocument,
  "document.rejected": toDocument,
  "document.rejected_by_manager": toDocument,
  "document.not_completed": toDocument,
  // The reference is the unit, which the administrator acts on from the
  // stamps screen (plan call 6; §6 updated to match).
  "document.stamp_missing": () => "documents/stamps?missing=1",
  // The recipient's side of the announcement (plan call 6).
  "announcement.sent": ({ reference }) =>
    reference?.type === "announcement" && reference.id ? `announcements/received/${reference.id}` : null,
  "task.assigned": toTask,
  "task.collaborator_added": toTask,
  "task.cancelled": toTask,
  "task.submitted": toTask,
  "task.accepted": toTask,
  "task.returned": toTask,
  "task.extension_requested": toTask,
  "task.extension_decided": toTask,
  "task.commented": toTask,
  "task.due_tomorrow": toTask,
  "task.review_passed": toTask,
  // Says how many, and points at no task.
  "task.overdue_digest": () => "tasks/list/mine",
  "task.series_stopped": ({ reference }) =>
    reference?.type === "task_series" && reference.id ? `tasks/series/${reference.id}` : null,
  // The evaluation's entry (API doc §23.10, §23.17; design §5.9). The list
  // points HR's scorers on to their grid.
  "performance.entry_started": () => "performance/to-enter",
  "performance.entry_due_soon": () => "performance/to-enter",
  "performance.entry_passed_up": () => "performance/to-enter",
  "performance.hr_entry_late": ({ reference }) =>
    reference?.type === "performance_cycle" && reference.id ? `performance/cycles/${reference.id}` : "performance/cycles",
  // The page finds which part was returned: the manager's, or HR's grid.
  "performance.returned": ({ reference }) =>
    reference?.type === "performance_evaluation" && reference.id ? `performance/entry/${reference.id}` : null,
  "performance.published": () => "performance/mine",
  // The digest names nothing. المدير العام's counts the batches as well.
  "performance.awaiting_decision": (_, viewer) => (viewer?.isGeneralManager ? "performance/batches" : "performance/awaiting"),
  "performance.review_requested": toEvaluation,
  "performance.review_decided": toEvaluation,
  // The morning's counts for HR (API doc §8.8). The employee's own `paper.*`
  // stay as the full text: «أوراقي» is the app's.
  "papers.waiting": () => "hr/papers",
  "papers.expiring": () => "hr/papers?tab=status",
  // Contracts (API doc §8.9, §17.7). Likewise `contract.expiring` and
  // `contract.renewed`, the employee's: «عقدي» is the app's.
  "contracts.expiring": () => "hr/contracts",
  "contract.opinion_wanted": () => "hr/contract-renewals",
  // The end of a service. `separation.approved` and `unit.manager_assigned` tell
  // people who may not read the record: the full text.
  "separation.decided": toSeparation,
  "separation.cancelled": toSeparation,
  "separations.attention": toSeparation,
  "request.approved": toAdministrativeRequest,
  "request.rejected": toAdministrativeRequest,
  "performance.plan_opened": ({ reference }) =>
    reference?.type === "performance_improvement_plan" && reference.id ? `performance/plans/${reference.id}` : null,
});

// reference.type (the server's morph alias) -> (id) => path.
const BY_REFERENCE = Object.freeze({
  // The profile, not the list: the notification names one person. Same
  // `hr.employees.view` gate as the list (Routingdata), so the link opens
  // nothing the list would not.
  employee: (id) => (id ? `hr/employees/${id}` : "hr/employees"),
  department: () => "departments",
  user: () => "users",
  role: () => "roles",
});

/**
 * The resolution itself, with the tables passed in — so the precedence rule
 * is testable before any type has a screen. `viewer` is what the reader is,
 * `{ isGeneralManager }`, for the few that open by it.
 *
 * @returns {string|null} a BASE_URL-relative path, or null
 */
export const resolveDestination = (notification, { byType, byReference }, viewer = {}) => {
  if (!notification) return null;

  const fromType = byType[notification.type]?.(notification, viewer) ?? null;
  if (fromType) return fromType;

  const reference = notification.reference;
  const fromReference = byReference[String(reference?.type || "").toLowerCase()];

  return fromReference ? fromReference(reference.id) : null;
};

export const destinationOf = (notification, viewer = {}) =>
  resolveDestination(notification, { byType: BY_TYPE, byReference: BY_REFERENCE }, viewer);
