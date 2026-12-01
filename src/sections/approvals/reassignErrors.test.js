import test from "node:test";
import assert from "node:assert/strict";
import { reassignErrors } from "./reassignErrors.js";

test("a refusal with field errors is shown under those fields", () => {
  const parsed = { status: 422, message: "فشل التحقق.", errors: { reason: ["السبب قصير."] } };
  assert.deepEqual(reassignErrors(parsed), { reason: ["السبب قصير."] });
});

// Seen on the walk of 2026-12-01: the server's refusal of an employee who
// cannot sign in names no field, so it only ever reached a toast.
test("a refusal that names no field is shown at the top of the dialog", () => {
  const parsed = { status: 422, message: "لا يمكن الإسناد إلا إلى موظف نشط لديه حساب فعّال.", errors: null };
  assert.deepEqual(reassignErrors(parsed), { form: ["لا يمكن الإسناد إلا إلى موظف نشط لديه حساب فعّال."] });
});

test("an empty errors object counts as naming no field", () => {
  assert.deepEqual(reassignErrors({ status: 403, message: "ليس لديك صلاحية.", errors: {} }), { form: ["ليس لديك صلاحية."] });
});

test("a refusal without a message still says something", () => {
  assert.deepEqual(reassignErrors({ status: 0 }), { form: ["تعذّرت إعادة الإسناد. حاول مرة أخرى."] });
});
