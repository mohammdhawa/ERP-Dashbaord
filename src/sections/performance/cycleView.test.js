import test from "node:test";
import assert from "node:assert/strict";
import { cyclePayload, isChangeable, unitsText } from "./cycleView.js";

test("a cycle's units read as the whole company or their names", () => {
  assert.equal(unitsText({ units: [] }), "الشركة كلها");
  assert.equal(unitsText({}), "الشركة كلها");
  assert.equal(unitsText({ units: [{ id: 1, name: "إدارة أ" }, { id: 2, name: "إدارة ب" }] }), "إدارة أ، إدارة ب");
});

test("a cycle changes only before entry starts", () => {
  assert.equal(isChangeable({ entry_started_at: null }), true);
  assert.equal(isChangeable({ entry_started_at: "2026-12-16T11:18:42+03:00" }), false);
});

test("opening sends the quarter and units; changing sends the units alone", () => {
  assert.deepEqual(cyclePayload({ year: "2027", quarter: "1", department_ids: [] }, { isEdit: false }), {
    year: 2027,
    quarter: 1,
    department_ids: [],
  });
  assert.deepEqual(cyclePayload({ year: "2027", quarter: "1", department_ids: [4, 7] }, { isEdit: true }), { department_ids: [4, 7] });
});
