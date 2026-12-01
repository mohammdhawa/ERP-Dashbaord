import test from "node:test";
import assert from "node:assert/strict";
import { employeesPath } from "./employeeOption.js";

test("the employee pickers walk the whole list by default", () => {
  assert.equal(employeesPath(), "/hr/employees");
  assert.equal(employeesPath({ accountsOnly: false }), "/hr/employees");
});

test("a picker for people who must act asks for those who can sign in", () => {
  assert.equal(employeesPath({ accountsOnly: true }), "/hr/employees?has_account=1");
});
