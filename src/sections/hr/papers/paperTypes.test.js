import test from "node:test";
import assert from "node:assert/strict";
import { addableTypes, hiddenLabels, offeredTypes, readableTypes, withOffered } from "./paperTypes.js";

const TYPES = [
  { value: 1, label: "صورة الهوية - الوجه", hr_adds: true, needs: "hr.employees.viewIdentity" },
  { value: 5, label: "الصورة الشخصية", hr_adds: false, needs: null },
  { value: 6, label: "السيرة الذاتية", hr_adds: true, needs: null },
  { value: 8, label: "أخرى", hr_adds: true, needs: null },
];

test("a type the reader does not hold is neither offered nor silent", () => {
  const has = () => false;
  assert.deepEqual(readableTypes(TYPES, has).map((t) => t.value), [5, 6, 8]);
  assert.deepEqual(addableTypes(TYPES, has).map((t) => t.value), [6, 8]);
  assert.deepEqual(hiddenLabels(TYPES, has), ["صورة الهوية - الوجه"]);
});

test("a reader who holds the permission is offered all, and told nothing is hidden", () => {
  const has = (permission) => permission === "hr.employees.viewIdentity";
  assert.deepEqual(addableTypes(TYPES, has).map((t) => t.value), [1, 6, 8]);
  assert.deepEqual(hiddenLabels(TYPES, has), []);
});

test("a type chosen on one tab does not filter another that does not offer it", () => {
  const has = () => false;
  const asked = (tab, type) => withOffered({ tab, type, page: 1 }, offeredTypes(tab, TYPES, has)).type;
  assert.equal(asked("status", "5"), "5");
  assert.equal(asked("review", "5"), "");
  assert.equal(asked("review", "6"), "6");
  assert.equal(asked("status", "1"), "");
});
