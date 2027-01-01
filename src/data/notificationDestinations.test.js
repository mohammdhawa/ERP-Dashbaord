import test from "node:test";
import assert from "node:assert/strict";
import { destinationOf, resolveDestination } from "./notificationDestinations.js";

const n = (type, reference = null) => ({ id: 1, title: "x", type, reference });

test("a referenced employee opens their profile, not the list", () => {
  assert.equal(destinationOf(n("anything", { type: "employee", id: 7 })), "hr/employees/7");
});

test("the other referenced records open their screens", () => {
  assert.equal(destinationOf(n(null, { type: "department", id: 3 })), "departments");
  assert.equal(destinationOf(n(null, { type: "user", id: 3 })), "users");
  assert.equal(destinationOf(n(null, { type: "role", id: 3 })), "roles");
});

test("no destination means null — the caller shows the full text instead", () => {
  assert.equal(destinationOf(n("announcement")), null);
  assert.equal(destinationOf(n("leave.approved", { type: "something_unknown", id: 1 })), null);
  assert.equal(destinationOf(null), null);
});

test("the type wins over the reference: same record, different screen per recipient", () => {
  const byType = {
    "approval.step_pending": ({ reference }) => `approvals/${reference.id}`,
  };
  const byReference = { leave_request: (id) => `leave-requests/${id}` };
  const leave = { type: "leave_request", id: 42 };

  assert.equal(resolveDestination(n("approval.step_pending", leave), { byType, byReference }), "approvals/42");
  assert.equal(resolveDestination(n("leave.approved", leave), { byType, byReference }), "leave-requests/42");
});

test("a type whose screen cannot be built for this row falls back to its reference", () => {
  const byType = { "approval.step_pending": () => null };
  const byReference = { employee: (id) => `hr/employees/${id}` };

  assert.equal(
    resolveDestination(n("approval.step_pending", { type: "employee", id: 5 }), { byType, byReference }),
    "hr/employees/5"
  );
});

test("reference types match case-insensitively, as the old lookup did", () => {
  assert.equal(destinationOf(n(null, { type: "Employee", id: 2 })), "hr/employees/2");
});

const leave = { type: "leave_request", id: 9 };

test("an approval step on a leave request opens that request", () => {
  assert.equal(destinationOf(n("approval.step_pending", leave)), "leave/requests/9");
  assert.equal(destinationOf(n("approval.step_assigned", leave)), "leave/requests/9");
});

test("an approval step on a shift exchange opens the inbox filtered to exchanges", () => {
  const swap = { type: "shift_swap", id: 5 };

  assert.equal(
    destinationOf(n("approval.step_pending", swap)),
    "approvals?subject_type=shift_swap"
  );
  assert.equal(
    destinationOf(n("approval.step_assigned", swap)),
    "approvals?subject_type=shift_swap"
  );
  assert.equal(destinationOf(n("shift_swap.approved", swap)), null);
});

test("an approval step on a document opens the document", () => {
  const document = { type: "document", id: 3 };

  assert.equal(destinationOf(n("approval.step_pending", document)), "documents/3");
  assert.equal(destinationOf(n("approval.step_assigned", document)), "documents/3");
});

test("an approval step on any other request has no screen yet, so the full text", () => {
  assert.equal(destinationOf(n("approval.step_pending", { type: "memo", id: 3 })), null);
});

test("every document notification opens its document", () => {
  const document = { type: "document", id: 14 };
  for (const type of [
    "document.awaiting_signature",
    "document.signed",
    "document.refused",
    "document.approved",
    "document.rejected",
    "document.rejected_by_manager",
    "document.not_completed",
  ])
    assert.equal(destinationOf(n(type, document)), "documents/14", type);
  assert.equal(destinationOf(n("document.approved", null)), null);
});

test("a missing stamp opens the units without one", () => {
  assert.equal(destinationOf(n("document.stamp_missing", { type: "department", id: 3 })), "documents/stamps?missing=1");
});

test("an announcement opens it on the recipient's side", () => {
  assert.equal(destinationOf(n("announcement.sent", { type: "announcement", id: 7 })), "announcements/received/7");
  assert.equal(destinationOf(n("announcement.sent", null)), null);
});

test("the requester's leave notifications open their own request", () => {
  assert.equal(destinationOf(n("leave.submitted", leave)), "leave/requests/9");
  assert.equal(destinationOf(n("leave.approved", leave)), "leave/requests/9");
  assert.equal(destinationOf(n("leave.rejected", leave)), "leave/requests/9");
  assert.equal(destinationOf(n("leave.cancelled", leave)), "leave/requests/9");
});

test("excuse, return-to-work and attendance types keep the full text", () => {
  assert.equal(destinationOf(n("leave.excuse_filed", leave)), null);
  assert.equal(destinationOf(n("leave.excuse_cancelled", leave)), null);
  assert.equal(destinationOf(n("leave.returned_to_work", leave)), null);
  assert.equal(destinationOf(n("attendance.record_rejected", { type: "attendance_record", id: 4 })), null);
  assert.equal(destinationOf(n("attendance.checkout_reminder")), null);
});

test("a leave type without a leave reference has nowhere to go", () => {
  assert.equal(destinationOf(n("leave.approved")), null);
  assert.equal(destinationOf(n("leave.approved", { type: "leave_request", id: null })), null);
});

test("every notification about a task opens the task", () => {
  const task = { type: "task", id: 31 };
  for (const type of [
    "task.assigned",
    "task.collaborator_added",
    "task.cancelled",
    "task.submitted",
    "task.accepted",
    "task.returned",
    "task.extension_requested",
    "task.extension_decided",
    "task.commented",
    "task.due_tomorrow",
    "task.review_passed",
  ]) {
    assert.equal(destinationOf(n(type, task)), "tasks/31", type);
    assert.equal(destinationOf(n(type, null)), null, type);
  }
});

test("the overdue digest names no task, so it opens one's own list", () => {
  assert.equal(destinationOf(n("task.overdue_digest", null)), "tasks/list/mine");
});

test("a recurring task that stopped opens it", () => {
  assert.equal(destinationOf(n("task.series_stopped", { type: "task_series", id: 4 })), "tasks/series/4");
  assert.equal(destinationOf(n("task.series_stopped", null)), null);
});

test("the evaluation's entry notifications open their pages", () => {
  const cycle = { type: "performance_cycle", id: 2 };
  const evaluation = { type: "performance_evaluation", id: 31 };
  for (const type of ["performance.entry_started", "performance.entry_due_soon", "performance.entry_passed_up"]) {
    assert.equal(destinationOf(n(type, cycle)), "performance/to-enter", type);
  }
  assert.equal(destinationOf(n("performance.hr_entry_late", cycle)), "performance/cycles/2");
  assert.equal(destinationOf(n("performance.hr_entry_late", null)), "performance/cycles");
  assert.equal(destinationOf(n("performance.returned", evaluation)), "performance/entry/31");
  assert.equal(destinationOf(n("performance.published", evaluation)), "performance/mine");
});

test("the evaluation's route notifications open their pages", () => {
  const evaluation = { type: "performance_evaluation", id: 31 };
  for (const type of ["performance.review_requested", "performance.review_decided"]) {
    assert.equal(destinationOf(n(type, evaluation)), "performance/evaluations/31", type);
    assert.equal(destinationOf(n(type, null)), null, type);
  }
  const plan = { type: "performance_improvement_plan", id: 4 };
  assert.equal(destinationOf(n("performance.plan_opened", plan)), "performance/plans/4");
  assert.equal(destinationOf(n("performance.plan_opened", evaluation)), null);
});

test("the decisions' digest opens the batches for the general manager alone", () => {
  const digest = n("performance.awaiting_decision", null);
  assert.equal(destinationOf(digest, { isGeneralManager: true }), "performance/batches");
  assert.equal(destinationOf(digest, { isGeneralManager: false }), "performance/awaiting");
  assert.equal(destinationOf(digest, {}), "performance/awaiting");
  assert.equal(destinationOf(digest), "performance/awaiting");
});

test("HR's papers open where they are acted on; the employee's are read in full", () => {
  assert.equal(destinationOf(n("papers.waiting")), "hr/papers");
  assert.equal(destinationOf(n("papers.expiring")), "hr/papers?tab=status");
  for (const type of ["paper.accepted", "paper.rejected", "paper.expiring", "paper.expired"]) {
    assert.equal(destinationOf(n(type, { type: "employee_paper_upload", id: 5 })), null, type);
    assert.equal(destinationOf(n(type, { type: "employee_document", id: 5 })), null, type);
  }
});

test("HR's contracts and a manager's renewals open their pages; the employee's are read in full", () => {
  assert.equal(destinationOf(n("contracts.expiring")), "hr/contracts");
  assert.equal(destinationOf(n("contract.opinion_wanted", { type: "employee_contract", id: 5 })), "hr/contract-renewals");
  for (const type of ["contract.expiring", "contract.renewed"]) {
    assert.equal(destinationOf(n(type, { type: "employee_contract", id: 5 })), null, type);
  }
});

test("the end of a service opens its record, for whoever may read it", () => {
  const record = { type: "employee_separation", id: 7 };
  for (const type of ["approval.step_pending", "approval.step_assigned", "separation.decided", "separation.cancelled", "separations.attention"]) {
    assert.equal(destinationOf(n(type, record)), "hr/separations/7", type);
  }
  // Told to someone who may not read it: no reference, the full text.
  assert.equal(destinationOf(n("separation.cancelled", null)), null);
  assert.equal(destinationOf(n("separation.approved", null)), null);
  assert.equal(destinationOf(n("unit.manager_assigned", null)), null);
});

test("an administrative request opens its page, for its approver and whoever sent it", () => {
  const request = { type: "administrative_request", id: 7 };
  for (const type of ["approval.step_pending", "approval.step_assigned", "request.approved", "request.rejected"]) {
    assert.equal(destinationOf(n(type, request)), "hr/requests/7", type);
    assert.equal(destinationOf(n(type, null)), null, type);
  }
});
