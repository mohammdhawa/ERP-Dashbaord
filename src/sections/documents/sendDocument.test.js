import test from "node:test";
import assert from "node:assert/strict";
import { toSendRequest } from "./sendDocument.js";

const pdf = { name: "contract.pdf", type: "application/pdf", size: 1000 };

test("an upload to an employee carries the recipient and the filing type, never approvers", () => {
  const { body, multipart } = toSendRequest({
    mode: "upload",
    title: "عقد العمل",
    recipientId: "31",
    filingType: "7",
    file: pdf,
  });
  assert.equal(multipart, true);
  assert.equal(body.get("recipient_id"), "31");
  assert.equal(body.get("filing_type"), "7");
  assert.equal(body.has("file"), true);
  assert.equal(body.has("approvers[0]"), false);
  assert.equal(body.has("import_number"), false);
});

test("a template to an employee is JSON, without a وارد number", () => {
  const { body, multipart } = toSendRequest(
    {
      mode: "template",
      title: "قرار تعيين",
      recipientId: "31",
      filingType: "9",
      values: { subject: "س" },
      exportNumber: { typed: "", touched: false },
      importNumber: "15",
    },
    { id: 4, fields: [{ key: "subject", type: "text" }] }
  );
  assert.equal(multipart, false);
  assert.deepEqual(body, { title: "قرار تعيين", recipient_id: 31, filing_type: 9, template_id: 4, field_values: { subject: "س" } });
});
