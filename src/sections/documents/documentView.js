// What a document's page shows and which buttons it draws (backend API doc
// §20.8). The buttons come from the server's `can` block; the
// administrator's close and reassign come from the caller's abilities
// (§20.18), since those are not on the document. Pure.
import { formatAbsolute } from "../system/auditFormat.js";

const PENDING = 1;

// After a refusal of a write, re-read the document when the refusal may mean
// it changed under the screen (decided elsewhere, deleted, closed, taken):
// its buttons must match the server again. A network failure or a 500 says
// nothing about the document.
export const rereadAfter = (status) => [403, 404, 409, 410, 422].includes(status);

export const pageActions = (document, abilities) => {
  const can = document?.can ?? {};
  const admin = abilities?.is_system_admin === true;
  const pending = document?.status?.value === PENDING;
  const hasPendingStep = (document?.steps ?? []).some((step) => step.status?.value === PENDING);

  return {
    decide: can.decide === true,
    sign: can.answer === true,
    refuse: can.answer === true,
    delete: can.delete === true,
    comment: can.comment === true,
    close: admin && pending,
    reassign: admin && pending && document?.approval_id != null && hasPendingStep,
  };
};

// The route in signing order; the last is المدير العام's deciding step.
export const stepRows = (document) =>
  [...(document?.steps ?? [])]
    .sort((a, b) => a.order - b.order)
    .map((step) => ({
      id: step.id,
      order: step.order,
      approver: step.approver?.full_name ?? "—",
      status: step.status?.label ?? "",
      statusValue: step.status?.value ?? null,
      role: step.decisive ? "القرار الأخير — المدير العام" : null,
      note: step.note ?? null,
      acted_at: step.acted_at ? formatAbsolute(step.acted_at) : null,
    }));

// The details, as [label, value] pairs, leaving out what the document lacks.
export const detailRows = (document) => {
  const d = document ?? {};
  const when = (value) => (value ? formatAbsolute(value) : null);
  const rows = [
    ["الحالة", d.status?.label],
    ["المنشئ", d.creator ? [d.creator.full_name, d.creator_unit?.name].filter(Boolean).join(" · ") : null],
    ["تاريخ الإنشاء", when(d.created_at)],
    ["رقم الوارد", d.import_number],
    ["رقم الصادر", d.export_number],
    ["المرجع", d.reference],
    ["القالب", d.template ? `${d.template.name} (الإصدار ${d.template.version})` : null],
    ["المستلم", d.recipient?.full_name],
    ["نوع الحفظ", d.filing_type?.label],
    ["تاريخ الإرسال", when(d.sent_at)],
    ["تاريخ التوقيع", when(d.signed_at)],
    ["تاريخ الرفض", when(d.refused_at)],
    ["سبب الرفض", d.refusal_reason],
    ["تاريخ القرار", when(d.decided_at)],
    ["سبب الإغلاق", d.closed_reason],
  ];
  return rows.filter(([, value]) => value !== null && value !== undefined && value !== "");
};

// Every refused write on a document (close, reassign, comment, a mark):
// re-read it when the refusal may mean it moved on, and say whether the open
// modal stays (a 422 is the user's to correct; a network error or 500 may be
// retried) or closes (403/404/409/410: the document is no longer as shown).
export const afterRefusal = (parsed, reread) => {
  const moved = rereadAfter(parsed?.status);
  if (moved) reread?.();
  return { keepOpen: !moved || parsed?.status === 422 };
};
