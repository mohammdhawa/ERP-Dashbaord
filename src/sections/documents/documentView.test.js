import test from "node:test";
import assert from "node:assert/strict";
import { afterRefusal, detailRows, pageActions, rereadAfter, stepRows } from "./documentView.js";

const doc = (overrides = {}) => ({
  id: 14,
  kind: 1,
  status: { value: 1, label: "قيد الاعتماد" },
  steps: [],
  approval_id: null,
  can: { decide: false, delete: false, comment: true, answer: false },
  ...overrides,
});

test("a refusal that may mean the document changed re-reads it", () => {
  for (const status of [403, 404, 409, 410, 422]) assert.equal(rereadAfter(status), true, String(status));
  assert.equal(rereadAfter(0), false);
  assert.equal(rereadAfter(500), false);
});

test("the recipient signs or refuses, and never comments", () => {
  const actions = pageActions(
    doc({ kind: 2, status: { value: 4 }, can: { decide: false, delete: false, comment: false, answer: true } }),
    { is_system_admin: false }
  );
  assert.equal(actions.sign, true);
  assert.equal(actions.refuse, true);
  assert.equal(actions.comment, false);
  assert.equal(actions.decide, false);
});

test("the administrator closes and reassigns a pending document with an approval", () => {
  const pending = doc({ approval_id: 17, steps: [{ id: 51, order: 1, status: { value: 1 } }] });
  const actions = pageActions(pending, { is_system_admin: true });
  assert.equal(actions.close, true);
  assert.equal(actions.reassign, true);

  const noApproval = pageActions({ ...pending, approval_id: null }, { is_system_admin: true });
  assert.equal(noApproval.close, true);
  assert.equal(noApproval.reassign, false);
});

test("a closed document offers neither close nor reassign", () => {
  const closed = doc({ status: { value: 7 }, approval_id: 17, steps: [{ id: 51, order: 1, status: { value: 4 } }] });
  const actions = pageActions(closed, { is_system_admin: true });
  assert.equal(actions.close, false);
  assert.equal(actions.reassign, false);
});

test("nobody but the administrator closes", () => {
  assert.equal(pageActions(doc(), { is_system_admin: false }).close, false);
  assert.equal(pageActions(doc(), null).close, false);
});

test("the steps are in signing order, the decider labelled", () => {
  const rows = stepRows(
    doc({
      steps: [
        { id: 2, order: 2, approver: { full_name: "المدير العام" }, status: { label: "بانتظار القرار" }, decisive: true },
        { id: 1, order: 1, approver: null, status: { label: "موافقة" }, decisive: false, note: "تم" },
      ],
    })
  );
  assert.deepEqual(rows.map((r) => r.id), [1, 2]);
  assert.equal(rows[0].approver, "—");
  assert.equal(rows[1].role, "القرار الأخير — المدير العام");
  assert.equal(rows[0].role, null);
});

test("the details leave out what the document does not have", () => {
  const rows = detailRows(
    doc({
      creator: { full_name: "أحمد" },
      creator_unit: { name: "قسم الحسابات" },
      reference: null,
      export_number: 186,
      template: { name: "طلب صرف", version: 3 },
    })
  );
  const labels = rows.map(([label]) => label);
  assert.ok(!labels.includes("المرجع"));
  assert.ok(labels.includes("رقم الصادر"));
  assert.deepEqual(rows.find(([l]) => l === "المنشئ"), ["المنشئ", "أحمد · قسم الحسابات"]);
  assert.deepEqual(rows.find(([l]) => l === "القالب"), ["القالب", "طلب صرف (الإصدار 3)"]);
});

test("a refused write on a document re-reads it when the document may have moved on", () => {
  const calls = [];
  const reread = () => calls.push("reread");
  assert.equal(afterRefusal({ status: 410, message: "حُذف هذا المستند." }, reread).keepOpen, false);
  assert.equal(afterRefusal({ status: 403 }, reread).keepOpen, false);
  assert.equal(afterRefusal({ status: 422, message: "لا يُغلق إلا مستند قيد الاعتماد." }, reread).keepOpen, true);
  assert.deepEqual(calls, ["reread", "reread", "reread"]);
  assert.equal(afterRefusal({ status: 0 }, reread).keepOpen, true);
  assert.equal(afterRefusal({ status: 500 }, reread).keepOpen, true);
  assert.deepEqual(calls, ["reread", "reread", "reread"]);
  assert.equal(afterRefusal({ status: 422 }, undefined).keepOpen, true);
});
