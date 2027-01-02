import test from "node:test";
import assert from "node:assert/strict";
import { approverOptions, mayDelete, startType, typeBody, typeProblems } from "./typeForm.js";

const key = {
  id: 3,
  key: null,
  name: "طلب مفتاح",
  description: null,
  route: [
    { kind: "unit", unit: { id: 3, name: "المشاريع" }, label: "مدير المشاريع" },
    { kind: "hr", unit: null, label: "مدير الموارد البشرية" },
  ],
  attachment: { value: 1, label: "بلا مرفقات" },
  is_active: true,
  built_in: false,
  used: false,
  problem: null,
};
const edit = { isEdit: true, builtIn: false };

test("a new type, as it is sent", () => {
  const form = { ...startType(null), name: " طلب مفتاح ", route: [{ id: "manager" }, { id: "unit:3" }, { id: "hr" }], attachment: "2" };
  assert.deepEqual(typeBody(form, startType(null), { isEdit: false, builtIn: false }), {
    name: "طلب مفتاح",
    description: null,
    route: ["manager", { unit: 3 }, "hr"],
    attachment: 2,
    is_active: true,
  });
});

test("an edit sends what changed", () => {
  const start = startType(key);
  assert.deepEqual(start.route, [
    { id: "unit:3", label: "مدير المشاريع" },
    { id: "hr", label: "مدير الموارد البشرية" },
  ]);
  assert.deepEqual(typeBody(start, start, edit), {});
  // Its unit may be gone: the approvers are not sent for a new name.
  assert.deepEqual(typeBody({ ...start, name: "مفتاح" }, start, edit), { name: "مفتاح" });
  assert.deepEqual(typeBody({ ...start, route: [start.route[1], start.route[0]] }, start, edit), { route: ["hr", { unit: 3 }] });
  assert.deepEqual(typeBody({ ...start, description: "س" }, start, edit), { description: "س" });
});

test("of a built-in one, the explanation and whether it is on", () => {
  const start = startType({ ...key, key: "general", built_in: true, description: "قديم" });
  assert.deepEqual(
    typeBody({ ...start, name: "آخر", route: [], attachment: "3", description: " ", is_active: false }, start, { isEdit: true, builtIn: true }),
    { description: null, is_active: false }
  );
  assert.deepEqual(typeProblems({ ...start, name: "", route: [] }, { builtIn: true }), {});
});

test("what is missing is said beside its field", () => {
  assert.deepEqual(typeProblems(startType(null), { builtIn: false }), { name: "اسم النوع مطلوب.", route: "اختر معتمداً واحداً على الأقل." });
});

test("whom a type may ask", () => {
  assert.deepEqual(approverOptions([{ value: 3, label: "المشاريع" }]), [
    { id: "manager", label: "المدير المباشر" },
    { id: "hr", label: "مدير الموارد البشرية" },
    { id: "unit:3", label: "مدير المشاريع" },
  ]);
});

test("what was used, or built in, is not deleted", () => {
  assert.deepEqual([key, { ...key, used: true }, { ...key, built_in: true }].map(mayDelete), [true, false, false]);
});
