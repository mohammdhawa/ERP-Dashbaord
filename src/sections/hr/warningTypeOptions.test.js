import test from "node:test";
import assert from "node:assert/strict";
import { typeOptions, typeText, validateWarning, warningPayload } from "./warningTypeOptions.js";

const active = [{ id: 1, name: "تأخر", is_active: true }];
const form = (over = {}) => ({ warning_type_id: "", issued_on: "2026-04-01", number: "", issued_by: "", notes: "", ...over });

test("typeOptions keeps the warning's own retired type", () => {
  // The warning embeds its type without `is_active`: retired is "not in the active list".
  assert.deepEqual(typeOptions(active, { id: 2, name: "قديم" }), [
    { value: 1, label: "تأخر" },
    { value: 2, label: "قديم (موقوف)" },
  ]);
  assert.deepEqual(typeOptions(active, null), [{ value: 1, label: "تأخر" }]);
  // Its own active type is already in the list, once.
  assert.equal(typeOptions(active, { id: 1, name: "تأخر", is_active: true }).length, 1);
});

test("a new warning needs a type and a date", () => {
  const errors = validateWarning(form(), { isEdit: false, today: "2026-04-02" });
  assert.deepEqual(errors.warning_type_id, ["نوع الإنذار مطلوب."]);
  assert.deepEqual(validateWarning(form({ issued_on: "" }), { isEdit: false, today: "2026-04-02" }).issued_on, ["تاريخ الإصدار مطلوب."]);
  assert.deepEqual(validateWarning(form({ warning_type_id: 1, issued_on: "2026-04-03" }), { isEdit: false, today: "2026-04-02" }).issued_on, [
    "لا يمكن أن يكون تاريخ الإصدار في المستقبل.",
  ]);
});

test("an unclassified warning may be saved without a type", () => {
  assert.deepEqual(validateWarning(form(), { isEdit: true, today: "2026-04-02" }), {});
  const original = form({ notes: "قديم" });
  const payload = warningPayload(form({ notes: "تصحيح" }), { isEdit: true, original });
  assert.deepEqual(payload, { notes: "تصحيح" });
});

test("a new warning never sends free text", () => {
  const payload = warningPayload(form({ warning_type_id: 1, number: " W-1 ", issued_by: "9" }), { isEdit: false });
  assert.deepEqual(payload, { warning_type_id: 1, issued_on: "2026-04-01", number: "W-1", issued_by: 9, notes: null });
  assert.equal("type" in payload, false);
});

test("an edit sends what changed, the type only when picked or changed", () => {
  const original = form({ warning_type_id: 1 });
  assert.deepEqual(warningPayload(form({ warning_type_id: 1 }), { isEdit: true, original }), {});
  assert.deepEqual(warningPayload(form({ warning_type_id: 3 }), { isEdit: true, original }), { warning_type_id: 3 });
  assert.deepEqual(warningPayload(form({ warning_type_id: 1, number: "" }), { isEdit: true, original: form({ warning_type_id: 1, number: "W-1" }) }), { number: null });
});

test("typeText keeps the words it was issued with, and names an unclassified one", () => {
  assert.equal(typeText({ type: "نص", warning_type: null }), "نص (غير مصنّف)");
  // HR renamed the type since: the warning keeps its name of that day (spec F1).
  assert.equal(typeText({ type: "تأخر", warning_type: { id: 1, name: "تأخر متكرر" } }), "تأخر");
});
