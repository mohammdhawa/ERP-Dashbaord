import test from "node:test";
import assert from "node:assert/strict";
import { formProblems, outcomeOf, startForm, toBody } from "./separationForm.js";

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
  // Whether they are المدير العام could not be read: neither is promised.
  assert.equal(ask({}, { isGeneralManager: null }), "unsure");
  assert.equal(ask({ last_day: "2026-12-30" }, { isGeneralManager: null }), "unsure_late");
  assert.equal(ask({ reason: "4", last_day: "2026-12-30" }, { isGeneralManager: null }), "ends_now");
  assert.equal(ask({ last_day: "0002-01-01" }), null);
});
