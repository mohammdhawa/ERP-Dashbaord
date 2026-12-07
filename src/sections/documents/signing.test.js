import test from "node:test";
import assert from "node:assert/strict";
import {
  markProblems,
  sendWithSignature,
  staysInConfirmation,
  signatureFileProblem,
  toSignatureFields,
  toDecisionBody,
  toRefuseBody,
  toSignBody,
} from "./signing.js";

test("a decision confirms with the password and drops an empty note", () => {
  assert.deepEqual(toDecisionBody({ decision: "approve", note: "  ", password: "x" }), {
    decision: "approve",
    confirmed_by: 2,
    password: "x",
  });
  assert.equal(toDecisionBody({ decision: "reject", note: " تم ", password: "x" }).note, "تم");
});

test("signing and refusing confirm with the password", () => {
  assert.deepEqual(toSignBody({ password: "p" }), { confirmed_by: 2, password: "p" });
  assert.deepEqual(toRefuseBody({ reason: " بيانات خاطئة ", password: "p" }), {
    reason: "بيانات خاطئة",
    confirmed_by: 2,
    password: "p",
  });
});

test("the client refuses what the server would, in its words", () => {
  assert.deepEqual(markProblems("refuse", { reason: "ab", password: "p" }), {
    reason: ["سبب الرفض مطلوب، من 3 إلى 500 حرف."],
  });
  assert.deepEqual(markProblems("sign", { password: "" }), {
    password: ["كلمة المرور مطلوبة للتأكيد."],
  });
  assert.deepEqual(markProblems("approve", { note: "x".repeat(501), password: "p" }), {
    note: ["الملاحظة لا تزيد على 500 حرف."],
  });
  assert.deepEqual(markProblems("approve", { note: "", password: "p" }), {});
});

const counting = (...outcomes) => {
  const fn = async () => {
    const outcome = outcomes[Math.min(fn.calls, outcomes.length - 1)];
    fn.calls += 1;
    if (outcome instanceof Error || outcome?.status) throw outcome;
    return outcome;
  };
  fn.calls = 0;
  return fn;
};

test("a first success sends once", async () => {
  const send = counting({ data: 1 });
  const result = await sendWithSignature(send, async () => assert.fail("no pad"));
  assert.deepEqual(result, { done: true, response: { data: 1 } });
  assert.equal(send.calls, 1);
});

test("after a 428 and a saved signature the same request is sent once more", async () => {
  const send = counting({ status: 428 }, { data: 2 });
  let pads = 0;
  const result = await sendWithSignature(send, async () => {
    pads += 1;
    return true;
  });
  assert.deepEqual(result, { done: true, response: { data: 2 } });
  assert.equal(send.calls, 2);
  assert.equal(pads, 1);
});

test("a cancelled pad sends nothing more", async () => {
  const send = counting({ status: 428 });
  const result = await sendWithSignature(send, async () => false);
  assert.deepEqual(result, { cancelled: true });
  assert.equal(send.calls, 1);
});

test("a second 428 is thrown, not retried in a loop", async () => {
  const second = { status: 428, message: "لم ترسم توقيعك بعد. ارسمه ثم أعد المحاولة." };
  const send = counting({ status: 428 }, second);
  await assert.rejects(sendWithSignature(send, async () => true), (error) => error === second);
  assert.equal(send.calls, 2);
});

test("any other error is thrown without the pad", async () => {
  const send = counting({ status: 422, message: "كلمة المرور غير صحيحة." });
  let pads = 0;
  await assert.rejects(
    sendWithSignature(send, async () => {
      pads += 1;
      return true;
    }),
    (error) => error.status === 422
  );
  assert.equal(pads, 0);
});

test("a signature file is a PNG up to 512 KB with something drawn", () => {
  const tooBig = "التوقيع يجب أن يكون صورة PNG لا يتجاوز حجمها 512 كيلوبايت.";
  assert.equal(signatureFileProblem({ type: "image/png", size: 600 * 1024 }), tooBig);
  assert.equal(signatureFileProblem({ type: "image/jpeg", size: 100 }), tooBig);
  assert.equal(signatureFileProblem({ type: "image/png", size: 0 }), "ارسم توقيعك أولاً.");
  assert.equal(signatureFileProblem({ type: "image/png", size: 1000 }), null);
});

// Owner's ruling, 2026-12-01: storing a signature confirms the caller as
// signing does, with the password already typed for the mark.
test("a signature is stored with the dashboard's password confirmation", () => {
  assert.deepEqual(toSignatureFields("secret"), [
    ["drawn_on", "2"],
    ["confirmed_by", "2"],
    ["password", "secret"],
  ]);
});

// Signing first while sending (§20.6, 2026-12-03): only the confirmation's own
// refusals stay in the password modal; the rest show on the form.
test("only the password's refusals stay in the confirmation", () => {
  const wrong = { status: 422, message: "كلمة المرور غير صحيحة.", errors: { password: ["كلمة المرور غير صحيحة."] } };
  assert.equal(staysInConfirmation(wrong), true);
  assert.equal(staysInConfirmation({ status: 428, message: "لم ترسم توقيعك بعد." }), true);
  assert.equal(staysInConfirmation({ status: 422, message: "رقم الصادر 186 مستخدم في سجل هذه الإدارة." }), false);
  assert.equal(
    staysInConfirmation({ status: 422, message: "x", errors: { password: ["x"], approvers: ["y"] } }),
    false
  );
  assert.equal(staysInConfirmation({ status: 0, message: "تعذّر الاتصال" }), false);
  assert.equal(staysInConfirmation({ status: 503, message: "خطأ" }), false);
  assert.equal(staysInConfirmation({ status: 403, message: "لا يُنشئ المستندات إلا مدير وحدة تنظيمية." }), false);
});
