import test from "node:test";
import assert from "node:assert/strict";
import { indentedUnits, letterheadFileProblem, stampFileProblem } from "./stampsView.js";

test("a stamp is a PNG or JPG up to 2 MB", () => {
  const copy = "الختم يجب أن يكون صورة PNG أو JPG لا يتجاوز حجمها 2 ميغابايت.";
  assert.equal(stampFileProblem({ type: "image/gif", size: 10 }), copy);
  assert.equal(stampFileProblem({ type: "image/png", size: 3 * 1024 * 1024 }), copy);
  assert.equal(stampFileProblem({ type: "image/jpeg", size: 1024 }), null);
});

test("a letterhead image follows the same rule, in its own words", () => {
  assert.equal(letterheadFileProblem({ type: "image/gif", size: 10 }), "الصورة يجب أن تكون PNG أو JPG لا يتجاوز حجمها 2 ميغابايت.");
  assert.equal(letterheadFileProblem({ type: "image/jpeg", size: 1024 * 1024 }), null);
});

test("the units read as a tree, root first, in the server's order", () => {
  const units = indentedUnits([
    { id: 1, name: "الإدارة العامة", parent_id: null },
    { id: 2, name: "إدارة المالية", parent_id: 1 },
    { id: 4, name: "إدارة الموارد", parent_id: 1 },
    { id: 3, name: "قسم الحسابات", parent_id: 2 },
  ]);
  assert.deepEqual(units.map((u) => [u.id, u.depth]), [
    [1, 0],
    [2, 1],
    [3, 2],
    [4, 1],
  ]);
});

test("a unit whose parent is not listed (filtered out) stays, at the top", () => {
  const units = indentedUnits([
    { id: 3, name: "قسم الحسابات", parent_id: 2 },
    { id: 5, name: "قسم آخر", parent_id: 2 },
  ]);
  assert.deepEqual(units.map((u) => [u.id, u.depth]), [
    [3, 0],
    [5, 0],
  ]);
});
