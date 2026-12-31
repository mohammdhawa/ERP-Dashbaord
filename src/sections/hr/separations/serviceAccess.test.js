import test from "node:test";
import assert from "node:assert/strict";
import { mayAsk, serviceActs, showsService } from "./serviceAccess.js";

test("what the file offers", () => {
  assert.equal(mayAsk({ held: true, ownEmployeeId: 42, employeeId: 42 }), false);
  assert.equal(mayAsk({ held: false, ownEmployeeId: 1, employeeId: 42 }), false);
  assert.equal(mayAsk({ held: true, ownEmployeeId: null, employeeId: 42 }), true);

  const record = { current: null, completes: false, return: null, records: [] };
  const off = { end: false, complete: false, comeBack: false, open: null, leaving: false };
  assert.deepEqual(serviceActs({ status: 1, record: null }), off);
  assert.deepEqual(serviceActs({ status: 2, record }), { ...off, end: true });
  assert.deepEqual(serviceActs({ status: 1, record: { ...record, current: { id: 7 } } }), { ...off, open: { id: 7 } });
  assert.deepEqual(serviceActs({ status: 3, record: { ...record, completes: true } }), { ...off, complete: true });
  assert.deepEqual(serviceActs({ status: 3, record: { ...record, return: {} } }), { ...off, comeBack: true });
});

test("the tab shows for a second period, or for a record its reader may see", () => {
  assert.equal(showsService({ periods: [{}], record: null }), false);
  assert.equal(showsService({ periods: [{}, {}], record: null }), true);
  assert.equal(showsService({ periods: [{}], record: { records: [{ id: 7 }] } }), true);
  assert.equal(showsService({ periods: null, record: null }), false);
});

test("a last day that was approved is not a leftover", () => {
  const leaving = (value) => serviceActs({ status: 1, record: { current: { state: { value } }, records: [] } }).leaving;
  assert.equal(leaving(1), false);
  assert.equal(leaving(2), true);
  assert.equal(serviceActs({ status: 1, record: null }).leaving, false);
});
