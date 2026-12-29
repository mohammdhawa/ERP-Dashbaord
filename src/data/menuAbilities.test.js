import test from "node:test";
import assert from "node:assert/strict";
import { abilityAllows } from "./menuAbilities.js";

test("an item without requiresAbility is always allowed", () => {
  assert.equal(abilityAllows({}, null), true);
  assert.equal(abilityAllows({ title: "x" }, { is_system_admin: false }), true);
});

test("an ability item is hidden while the abilities are still loading", () => {
  assert.equal(abilityAllows({ requiresAbility: "is_system_admin" }, null), false);
});

test("one ability key must be true", () => {
  assert.equal(abilityAllows({ requiresAbility: "is_system_admin" }, { is_system_admin: false }), false);
  assert.equal(abilityAllows({ requiresAbility: "is_system_admin" }, { is_system_admin: true }), true);
});

test("a list of keys passes when any is true", () => {
  assert.equal(
    abilityAllows({ requiresAbility: ["reads_register", "views_all"] }, { reads_register: false, views_all: true }),
    true
  );
  assert.equal(
    abilityAllows({ requiresAbility: ["reads_register", "views_all"] }, { reads_register: false, views_all: false }),
    false
  );
});

test("an evaluations' reader who manages nothing sees the unit's list", () => {
  const item = { requiresAbility: ["creates_documents", "views_evaluations"] };
  assert.equal(abilityAllows(item, { creates_documents: false, views_evaluations: true }), true);
  assert.equal(abilityAllows(item, { creates_documents: false, views_evaluations: false }), false);
});

test("a reports' reader who manages nothing sees the reports", () => {
  const item = { requiresAbility: ["creates_documents", "views_reports"] };
  assert.equal(abilityAllows(item, { creates_documents: false, views_reports: true }), true);
  assert.equal(abilityAllows(item, { creates_documents: false, views_reports: false }), false);
});
