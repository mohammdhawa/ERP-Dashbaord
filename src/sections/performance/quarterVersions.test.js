import test from "node:test";
import assert from "node:assert/strict";
import { versionActions, versionLabel } from "./quarterVersions.js";

test("a version is named by the quarter it holds from", () => {
  assert.equal(versionLabel({ effective_from: "2000-01-01" }), "منذ البداية");
  assert.equal(versionLabel({ effective_from: "2027-04-01" }), "من الربع الثاني 2027");
  assert.equal(versionLabel({ effective_from: "2026-10-01" }), "من الربع الرابع 2026");
});

test("a locked version says why and offers nothing", () => {
  assert.deepEqual(versionActions({ editable: false }, { isFirst: false }), {
    edit: false,
    remove: false,
    locked: "بدأ إدخال دورة تعتمد هذه القيم، فلا تُعدَّل.",
  });
});

test("the first version is edited but never deleted", () => {
  assert.deepEqual(versionActions({ editable: true }, { isFirst: true }), { edit: true, remove: false, locked: null });
  assert.deepEqual(versionActions({ editable: true }, { isFirst: false }), { edit: true, remove: true, locked: null });
});
