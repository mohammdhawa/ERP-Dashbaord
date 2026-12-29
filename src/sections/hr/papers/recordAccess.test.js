import test from "node:test";
import assert from "node:assert/strict";
import { recordAccess, renewable } from "./recordAccess.js";

const answered = { data: [], loading: false, error: null };
const refused = { data: null, loading: false, error: "هذا الموظف خارج نطاق صلاحياتك." };
const at = (over) => recordAccess({ held: true, ownEmployeeId: 1, employeeId: 2, required: answered, ...over });

test("who manages this record", () => {
  assert.equal(at({}), "manage");
  assert.equal(at({ held: false }), "none");
  assert.equal(at({ required: refused }), "none");
  assert.equal(at({ required: { data: null, loading: true, error: null } }), "none");
});

test("one's own record is read, whatever else is held", () => {
  assert.equal(at({ employeeId: 1 }), "own");
  assert.equal(at({ employeeId: 1, required: refused }), "own");
  assert.equal(at({ employeeId: 1, held: false }), "none");
  // An account with no employee owns no record.
  assert.equal(at({ ownEmployeeId: null }), "manage");
});

test("a paper renews a current one of its type that HR manages", () => {
  const rows = [
    { id: 1, type: { value: 8 }, manageable: true },
    { id: 2, type: { value: 8 }, manageable: false },
    { id: 3, type: { value: 14 }, manageable: true },
  ];
  assert.deepEqual(renewable(rows, "8").map(({ id }) => id), [1]);
  assert.deepEqual(renewable(rows, ""), []);
  assert.deepEqual(renewable(null, "8"), []);
});
