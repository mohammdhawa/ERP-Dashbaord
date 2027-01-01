import test from "node:test";
import assert from "node:assert/strict";
import {
  approverBalanceView,
  cancellationView,
  leaveActions,
  leaveStatusText,
  skipNote,
  reassignableSteps,
  refusalNeedsNote,
  refreshAfterRefusal,
  requesterRoleLine,
  stagesOf,
  subjectPath,
} from "./approvalView.js";

const NONE = {
  act: false,
  reassign: false,
  withdraw: false,
  returnToWork: false,
  undoExcuse: false,
};
const ALL_PERMS = ["leave.requests.returnToWork", "leave.excuses.delete"];

test("subjectPath maps a leave request and a document, and nothing else", () => {
  assert.equal(subjectPath({ type: "leave_request", id: 9 }), "leave/requests/9");
  assert.equal(subjectPath({ type: "document", id: 14 }, 30), "documents/14");
  assert.equal(subjectPath({ type: "memo", id: 9 }), null);
  assert.equal(subjectPath(null), null);
});

test("subjectPath opens a shift exchange by its approval id", () => {
  assert.equal(subjectPath({ type: "shift_swap", id: 5 }, 17), "approvals/17");
  assert.equal(subjectPath({ type: "shift_swap", id: 5 }), null);
  assert.equal(
    subjectPath({ type: "leave_request", id: 9 }, 17),
    "leave/requests/9"
  );
});

test("stagesOf groups by step_order ascending; parallel steps share a stage", () => {
  const stages = stagesOf([
    { id: "a", step_order: 2 },
    { id: "b", step_order: 1 },
    { id: "c", step_order: 2 },
  ]);
  assert.equal(stages.length, 2);
  assert.deepEqual(
    stages.map((s) => s.order),
    [1, 2]
  );
  assert.equal(stages[0].steps.length, 1);
  assert.deepEqual(
    stages[1].steps.map((s) => s.id),
    ["a", "c"]
  );
});

test("reassignableSteps: pending steps only, and only when can_reassign", () => {
  const steps = [
    { id: 1, status: 1 },
    { id: 2, status: 2 },
    { id: 3, status: 1 },
  ];
  assert.deepEqual(
    reassignableSteps({ can_reassign: true, steps }).map((s) => s.id),
    [1, 3]
  );
  assert.deepEqual(reassignableSteps({ can_reassign: false, steps }), []);
  assert.deepEqual(reassignableSteps(null), []);
});

test("a pending request the viewer can act on offers act only", () => {
  const leave = { status: 1, origin: 1, approval: { can_act: true, steps: [] } };
  assert.deepEqual(leaveActions(leave, []), { ...NONE, act: true });
});

test("an approved excuse offers undoExcuse only with leave.excuses.delete", () => {
  const leave = { status: 2, origin: 2, approval: null };
  assert.deepEqual(leaveActions(leave, ["leave.excuses.delete"]), {
    ...NONE,
    undoExcuse: true,
  });
  assert.deepEqual(leaveActions(leave, []), NONE);
});

test("an approved request offers returnToWork only with its permission", () => {
  const leave = { status: 2, origin: 1, approval: { can_act: false, steps: [] } };
  assert.deepEqual(leaveActions(leave, ["leave.requests.returnToWork"]), {
    ...NONE,
    returnToWork: true,
  });
  assert.deepEqual(leaveActions(leave, []), NONE);
});

test("withdraw and reassign follow the approval flags", () => {
  const leave = {
    status: 1,
    origin: 1,
    approval: {
      can_act: false,
      can_withdraw: true,
      can_reassign: true,
      steps: [{ id: 1, status: 1 }],
    },
  };
  assert.deepEqual(leaveActions(leave, []), { ...NONE, withdraw: true, reassign: true });
});

test("a cancelled leave offers nothing, even with every permission", () => {
  const leave = { status: 4, origin: 1, approval: null };
  assert.deepEqual(leaveActions(leave, ALL_PERMS), NONE);
  assert.deepEqual(leaveActions({ ...leave, origin: 2 }, ALL_PERMS), NONE);
});

test("refreshAfterRefusal: 403/404/422 re-read, anything else does not", () => {
  assert.equal(refreshAfterRefusal(422), true);
  assert.equal(refreshAfterRefusal(403), true);
  assert.equal(refreshAfterRefusal(404), true);
  assert.equal(refreshAfterRefusal(0), false);
  assert.equal(refreshAfterRefusal(500), false);
});

test("skipNote explains only the top-of-tree skip", () => {
  assert.match(skipNote({ skip_reason: 5 }), /رأس الهيكل/);
  for (const reason of [1, 2, 3, 4, null]) {
    assert.equal(skipNote({ skip_reason: reason }), null);
  }
  assert.equal(skipNote(null), null);
});

test("cancellationView: a withdrawal reads «مسحوب», HR's cancellation does not", () => {
  const withdrawn = cancellationView({
    status: 4,
    status_label: "ملغاة",
    approval: { status: 4, status_label: "مسحوب" },
  });
  assert.deepEqual(withdrawn, {
    withdrawn: true,
    badge: "مسحوب",
    atLabel: "سُحب في",
    byLabel: "سحبه",
  });
  // An excuse undone (no approval) or a leave cancelled by a return to work
  // (its approval approved) is HR's act.
  for (const approval of [null, { status: 2, status_label: "موافق عليه" }]) {
    const view = cancellationView({ status: 4, status_label: "ملغاة", approval });
    assert.equal(view.withdrawn, false);
    assert.equal(view.badge, "ملغاة");
    assert.equal(view.byLabel, "أُلغيت بواسطة");
  }
  assert.equal(cancellationView({ status: 2, approval: null }), null);
  assert.equal(cancellationView(null), null);
});

test("leaveStatusText: the lists name a withdrawal «مسحوب»", () => {
  assert.equal(
    leaveStatusText({
      status: 4,
      status_label: "ملغاة",
      approval: { status: 4, status_label: "مسحوب" },
    }),
    "مسحوب"
  );
  assert.equal(
    leaveStatusText({ status: 4, status_label: "ملغاة", approval: null }),
    "ملغاة"
  );
  assert.equal(
    leaveStatusText({ status: 2, status_label: "معتمدة", approval: null }),
    "معتمدة"
  );
});

// approver_view (API doc §16.4): only someone on the chain receives it.
const view = (over) => ({
  job_title: { id: 4, name: "مصمم واجهات" },
  department: { id: 120, name: "قسم تطوير البرمجيات" },
  balance: null,
  ...over,
});

test("requesterRoleLine joins the job and the unit, whichever there is", () => {
  assert.equal(requesterRoleLine(view()), "مصمم واجهات · قسم تطوير البرمجيات");
  assert.equal(requesterRoleLine(view({ department: null })), "مصمم واجهات");
  assert.equal(requesterRoleLine(view({ job_title: null })), "قسم تطوير البرمجيات");
  assert.equal(requesterRoleLine(view({ job_title: null, department: null })), null);
});

test("requesterRoleLine is nothing for a reader off the chain", () => {
  assert.equal(requesterRoleLine(undefined), null);
  assert.equal(requesterRoleLine(null), null);
});

test("approverBalanceView reads what is left after the request", () => {
  const b = approverBalanceView(
    view({ balance: { year: 2026, remaining_days: 15, after_request: 12 } })
  );
  assert.deepEqual(b, { text: "15 يوماً ← يتبقى 12", over: false });
});

test("approverBalanceView says by how much a request passes the balance", () => {
  const b = approverBalanceView(
    view({ balance: { year: 2026, remaining_days: 12, after_request: -3 } })
  );
  assert.deepEqual(b, { text: "12 يوماً ← يتجاوز الرصيد بـ 3 أيام", over: true });
});

test("approverBalanceView: a balance used up exactly is not over it", () => {
  const b = approverBalanceView(
    view({ balance: { year: 2026, remaining_days: 3, after_request: 0 } })
  );
  assert.deepEqual(b, { text: "3 أيام ← يتبقى 0", over: false });
});

test("approverBalanceView words one and two days", () => {
  assert.equal(
    approverBalanceView(view({ balance: { year: 2026, remaining_days: 1, after_request: 0 } })).text,
    "يوم واحد ← يتبقى 0"
  );
  assert.equal(
    approverBalanceView(view({ balance: { year: 2026, remaining_days: 2, after_request: -1 } })).text,
    "يومان ← يتجاوز الرصيد بـ يوم واحد"
  );
});

test("approverBalanceView is nothing without a balance or a view", () => {
  assert.equal(approverBalanceView(view()), null);
  assert.equal(approverBalanceView(undefined), null);
});

test("subjectPath opens the end of a service on its own record", () => {
  assert.equal(subjectPath({ type: "employee_separation", id: 7 }, 88), "hr/separations/7");
  assert.equal(subjectPath({ type: "employee_separation" }, 88), null);
});

test("the end of a service and an administrative request are refused with a reason", () => {
  assert.equal(refusalNeedsNote({ type: "employee_separation", id: 7 }), true);
  assert.equal(refusalNeedsNote({ type: "administrative_request", id: 7 }), true);
  assert.equal(refusalNeedsNote({ type: "leave_request", id: 7 }), false);
  assert.equal(refusalNeedsNote({ type: "shift_swap", id: 7 }), false);
  assert.equal(refusalNeedsNote(null), false);
});

test("subjectPath opens an administrative request on its own page", () => {
  assert.equal(subjectPath({ type: "administrative_request", id: 7 }, 88), "hr/requests/7");
  assert.equal(subjectPath({ type: "administrative_request" }, 88), null);
});
