import test from "node:test";
import assert from "node:assert/strict";
import { actsOf, changeLines, endLabel } from "./requestView.js";

const shown = (value, label = value === null ? null : String(value)) => ({ value, label });

test("what a change says", () => {
  const phone = { field: "phone", label: "الهاتف", from: shown("0933000111"), to: shown("0944000111"), now: shown("0955000111"), moved: true };
  const address = { field: "address", label: "العنوان", from: shown("دمشق"), to: shown(null), now: shown("دمشق"), moved: false };
  // Decided: the server says nothing of today any more.
  const wives = { field: "wives_count", label: "عدد الزوجات", from: shown(1), to: shown(0), now: null, moved: null };
  assert.deepEqual(changeLines([phone, address, wives]), [
    { field: "phone", label: "الهاتف", from: "0933000111", to: "0944000111", now: "0955000111", ltr: true },
    { field: "address", label: "العنوان", from: "دمشق", to: "فارغ", now: null, ltr: false },
    { field: "wives_count", label: "عدد الزوجات", from: "1", to: "0", now: null, ltr: false },
  ]);
  assert.equal(changeLines([{ ...phone, now: shown(null) }])[0].now, "فارغ");
  assert.deepEqual(changeLines(null), []);
});

test("what the reader may do", () => {
  const approval = { can_reassign: true, steps: [{ id: 1, status: 1 }] };
  assert.deepEqual(actsOf({ can: { decide: true, withdraw: false }, approval }), ["approve", "reject", "reassign"]);
  assert.deepEqual(actsOf({ can: { decide: false, withdraw: true }, approval: { can_reassign: false, steps: [] } }), ["withdraw"]);
  assert.deepEqual(actsOf({ can: { decide: false, withdraw: false }, approval: { can_reassign: true, steps: [{ id: 1, status: 2 }] } }), []);
  assert.deepEqual(actsOf({ can: { decide: false, withdraw: false }, approval: null }), []);
});

test("a withdrawn request was not decided", () => {
  assert.deepEqual([2, 3, 4].map(endLabel), ["قُرّر في", "قُرّر في", "سُحب في"]);
});
