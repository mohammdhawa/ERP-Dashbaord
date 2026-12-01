// Stuck documents (backend API doc §20.14): the attention list's reasons and
// the steps the reassign modal offers. Pure.
//
// The server sends the reason as a code with no Arabic wording; these two
// labels are the dashboard's (plan call 8).
export const ATTENTION_REASONS = {
  former_general_manager: "خطوة القرار الأخير لدى من لم يعد المدير العام",
  approver_manages_no_unit: "صاحب الخطوة الحالية لا يدير وحدة تنظيمية نشطة",
};

export const attentionReasonLabel = (reason) => ATTENTION_REASONS[reason] ?? reason;

// The shape ReassignModal (src/sections/approvals) labels a step by.
const asStep = (id, order, approver) => ({ id, step_order: order, resolver_label: null, approver });

// An attention row's step: `attention.step_id`, its order read from the route.
export const toReassignSteps = (row) => {
  const id = row?.attention?.step_id;
  if (id == null) return [];
  const step = (row.steps ?? []).find((s) => s.id === id);
  return [asStep(id, step?.order ?? null, row.attention.approver ?? null)];
};

// Every pending step of a document, for the administrator on its page.
export const pendingReassignSteps = (document) =>
  (document?.steps ?? [])
    .filter((step) => step.status?.value === 1)
    .map((step) => asStep(step.id, step.order, step.approver ?? null));
