import test from "node:test";
import assert from "node:assert/strict";
import {
  ALL_PERMISSION_NAMES,
  HONOURED_FROM_SCOPED_GRANT,
  companyOnlyPermissions,
  permissionLabel,
} from "./permissionsCatalog.js";

test("auth.roles.assign is in the catalogue with the server's label", () => {
  // Split out of auth.roles.update on 2026-09-26 (GAP-15). Without the row the
  // role matrix could not grant it, and the assign card would be unreachable.
  assert.ok(ALL_PERMISSION_NAMES.includes("auth.roles.assign"));
  assert.equal(permissionLabel("auth.roles.assign"), "إسناد الأدوار للمستخدمين");
  assert.equal(ALL_PERMISSION_NAMES.length, 63);
  assert.equal(permissionLabel("scheduling.view"), "عرض الورديات والجداول");
  assert.equal(permissionLabel("scheduling.manage"), "إدارة الورديات والجداول");
  assert.equal(permissionLabel("holidays.manage"), "إدارة العطل الرسمية");
});

test("the attendance, approvals and leave permissions are in the catalogue with their labels", () => {
  // Labels are the backend seeder's (PermissionSeeder lines 160-173). The role
  // matrix shows them verbatim, so a drifted label is a visible wrong word.
  const expected = {
    "attendance.records.view": "عرض سجلات الحضور",
    "attendance.records.correct": "تصحيح انصراف منسي",
    "attendance.records.reject": "رفض سجل حضور",
    "approvals.view": "عرض مسارات الاعتماد",
    "approvals.reassign": "إعادة إسناد خطوة اعتماد",
    "leave.types.create": "إضافة نوع إجازة",
    "leave.types.update": "تعديل نوع إجازة",
    "leave.types.delete": "حذف نوع إجازة",
    "leave.balances.view": "عرض أرصدة الإجازات",
    "leave.balances.update": "تعديل أرصدة الإجازات",
    "leave.requests.view": "عرض طلبات الإجازات",
    "leave.excuses.create": "تسجيل عذر غياب",
    "leave.excuses.delete": "التراجع عن عذر غياب",
    "leave.requests.returnToWork": "تسجيل العودة إلى العمل",
  };
  for (const [name, label] of Object.entries(expected)) {
    assert.ok(ALL_PERMISSION_NAMES.includes(name), `${name} is missing`);
    assert.equal(permissionLabel(name), label, name);
  }
});

test("every permission a scoped grant confers is a real permission", () => {
  // A typo here would make the warning claim a working permission is inert.
  assert.deepEqual(
    HONOURED_FROM_SCOPED_GRANT.filter((name) => !ALL_PERMISSION_NAMES.includes(name)),
    []
  );
});

test("the company-only set matches the server's, written out in full", () => {
  // Mirrors PermissionReachTest on the backend. If the two lists stop
  // agreeing, the assign card's warning is wrong — never the access, which the
  // server decides and /auth/me reports.
  const companyOnly = companyOnlyPermissions(ALL_PERMISSION_NAMES).sort();
  assert.deepEqual(companyOnly, [
    "auth.audit.view",
    "auth.audit.viewValues",
    "auth.roles.create",
    "auth.roles.delete",
    "auth.roles.update",
    "auth.users.create",
    "auth.users.delete",
    "auth.users.update",
    "auth.users.view",
    "departments.create",
    "departments.delete",
    "departments.update",
    "documents.templates.manage",
    "documents.view",
    "holidays.manage",
    "hr.employees.import",
    "hr.job_titles.create",
    "hr.job_titles.delete",
    "hr.job_titles.update",
    "hr.requests.types.manage",
    "hr.warning_types.manage",
    "leave.types.create",
    "leave.types.delete",
    "leave.types.update",
    "performance.cycles.manage",
    "performance.templates.manage",
    "scheduling.manage",
    "scheduling.view",
  ]);
});

test("a role's inert permissions are the company-only ones it carries", () => {
  assert.deepEqual(
    companyOnlyPermissions(["hr.employees.view", "departments.update", "auth.roles.view"]),
    ["departments.update"]
  );
  assert.deepEqual(companyOnlyPermissions([]), []);
  assert.deepEqual(companyOnlyPermissions(), []);
});

test("the papers permission has the seeder's label and works over a unit", () => {
  assert.equal(permissionLabel("hr.papers.manage"), "إدارة أوراق الموظفين");
  assert.deepEqual(companyOnlyPermissions(["hr.papers.manage"]), []);
});

test("the contracts permission has the seeder's label and works over a unit", () => {
  assert.equal(permissionLabel("hr.contracts.manage"), "إدارة عقود الموظفين");
  assert.deepEqual(companyOnlyPermissions(["hr.contracts.manage"]), []);
});

test("the end of service's permission has the seeder's label and works over a unit", () => {
  assert.equal(permissionLabel("hr.separations.manage"), "إدارة إنهاء الخدمة");
  assert.deepEqual(companyOnlyPermissions(["hr.separations.manage"]), []);
});

test("the documents permissions are in the catalogue with the seeder's labels", () => {
  assert.ok(ALL_PERMISSION_NAMES.includes("documents.view"));
  assert.ok(ALL_PERMISSION_NAMES.includes("documents.templates.manage"));
  assert.equal(permissionLabel("documents.view"), "عرض جميع المستندات");
  assert.equal(permissionLabel("documents.templates.manage"), "إدارة قوالب المستندات");
  // Company-wide, as the server reads them (not on PermissionReach's allow-list).
  assert.deepEqual(companyOnlyPermissions(["documents.view"]), ["documents.view"]);
});

test("the tasks statistics permission has the seeder's label and works over a unit", () => {
  assert.equal(permissionLabel("tasks.statistics.view"), "عرض إحصائيات المهام");
  // PermissionReach::ROW_SCOPED carries it: a unit grant sees its subtree.
  assert.deepEqual(companyOnlyPermissions(["tasks.statistics.view"]), []);
});

test("the evaluation's permissions and warning types, with the server's labels", () => {
  // PermissionSeeder's labels; the role matrix shows them verbatim.
  const expected = {
    "hr.warning_types.manage": "إدارة أنواع الإنذارات",
    "performance.cycles.manage": "إدارة دورات التقييم",
    "performance.templates.manage": "إدارة قوالب التقييم وقواعده",
    "performance.evaluations.score": "إدخال تقييم الموارد البشرية",
    "performance.evaluations.view": "الاطلاع على تقييمات الأداء",
    "performance.reports.view": "الاطلاع على تقارير الأداء",
  };
  for (const [name, label] of Object.entries(expected)) {
    assert.ok(ALL_PERMISSION_NAMES.includes(name), name);
    assert.equal(permissionLabel(name), label);
  }
  // The server's PermissionReach: the last three take a scope, the first three are company-only.
  for (const name of ["performance.evaluations.score", "performance.evaluations.view", "performance.reports.view"]) {
    assert.ok(HONOURED_FROM_SCOPED_GRANT.includes(name), name);
  }
  assert.deepEqual(
    companyOnlyPermissions(["hr.warning_types.manage", "performance.cycles.manage", "performance.templates.manage"]),
    ["hr.warning_types.manage", "performance.cycles.manage", "performance.templates.manage"]
  );
});

test("the administrative requests: read by unit, their types company-wide", () => {
  assert.equal(permissionLabel("hr.requests.view"), "عرض الطلبات الإدارية");
  assert.equal(permissionLabel("hr.requests.types.manage"), "إدارة أنواع الطلبات");
  assert.deepEqual(companyOnlyPermissions(["hr.requests.view", "hr.requests.types.manage"]), ["hr.requests.types.manage"]);
});
