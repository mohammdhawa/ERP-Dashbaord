import test from "node:test";
import assert from "node:assert/strict";
import { appendFormData, emptyValues, fieldProblems, toFieldValues } from "./fieldValues.js";

const items = { key: "items", label: "البنود", type: "table", columns: [{ key: "name", label: "الصنف" }, { key: "qty", label: "الكمية" }] };

test("an empty form has an empty string per scalar and no rows per table", () => {
  assert.deepEqual(emptyValues([{ key: "subject", type: "text" }, items]), { subject: "", items: [] });
});

test("values are trimmed, table rows keyed by every column, blank rows dropped", () => {
  assert.deepEqual(toFieldValues([items], { items: [{ name: " ورق " }, { name: "", qty: "" }] }), {
    items: [{ name: "ورق", qty: "" }],
  });
});

test("a key the template does not have is dropped", () => {
  assert.deepEqual(toFieldValues([{ key: "subject", type: "text" }], { subject: "س", other: "x" }), { subject: "س" });
});

test("the server's refusals, in its words", () => {
  assert.deepEqual(fieldProblems([{ key: "subject", label: "الموضوع", type: "text", required: true }], { subject: "  " }), {
    subject: "حقل «الموضوع» مطلوب.",
  });
  assert.deepEqual(fieldProblems([{ key: "amount", label: "المبلغ", type: "number" }], { amount: "12a" }), {
    amount: "حقل «المبلغ» يجب أن يكون رقماً.",
  });
  assert.deepEqual(fieldProblems([{ key: "amount", label: "المبلغ", type: "number" }], { amount: "1250.50" }), {});
  assert.deepEqual(fieldProblems([{ key: "t", label: "النص", type: "text" }], { t: "x".repeat(501) }), {
    t: "حقل «النص» لا يزيد على 500 حرف.",
  });
  assert.deepEqual(fieldProblems([{ ...items, required: true }], { items: [{ name: "", qty: "" }] }), {
    items: "حقل «البنود» مطلوب.",
  });
  const many = Array.from({ length: 101 }, () => ({ name: "x" }));
  assert.deepEqual(fieldProblems([items], { items: many }), { items: "جدول «البنود» لا يزيد على 100 صف." });
});

test("nested values go into multipart as bracketed keys", () => {
  const fd = new FormData();
  appendFormData(fd, "field_values", { subject: "س", items: [{ name: "ورق", qty: "" }] });
  assert.deepEqual([...fd.entries()], [
    ["field_values[subject]", "س"],
    ["field_values[items][0][name]", "ورق"],
    ["field_values[items][0][qty]", ""],
  ]);
});

test("an empty object adds nothing; a list keeps its order; booleans are 1 and 0", () => {
  const fd = new FormData();
  appendFormData(fd, "field_values", {});
  appendFormData(fd, "approvers", [4, 9]);
  appendFormData(fd, "flag", true);
  appendFormData(fd, "skip", null);
  assert.deepEqual([...fd.entries()], [
    ["approvers[0]", "4"],
    ["approvers[1]", "9"],
    ["flag", "1"],
  ]);
});
