import test from "node:test";
import assert from "node:assert/strict";
import { registerToOpen } from "./registerView.js";

const division = { reads_register: true, register: { id: 2, name: "إدارة المالية" } };
const section = { reads_register: false, register: { id: 2, name: "إدارة المالية" } };

test("a division's manager opens their own register", () => {
  assert.equal(registerToOpen({ abilities: division, canViewAll: false, picked: "" }), 2);
});

test("a section's manager has no register to open", () => {
  assert.equal(registerToOpen({ abilities: section, canViewAll: false, picked: "" }), null);
});

test("a documents.view holder's pick wins, else their own register", () => {
  assert.equal(registerToOpen({ abilities: division, canViewAll: true, picked: "7" }), 7);
  assert.equal(registerToOpen({ abilities: division, canViewAll: true, picked: "" }), 2);
  assert.equal(registerToOpen({ abilities: null, canViewAll: true, picked: "" }), null);
});

test("a pick without documents.view is ignored", () => {
  assert.equal(registerToOpen({ abilities: division, canViewAll: false, picked: "7" }), 2);
});
