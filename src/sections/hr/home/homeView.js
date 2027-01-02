// HR's home (API doc §8.11) as cards, lines and the addresses they open. An
// address holds the keys its page reads, so the list behind a number is the
// one that was counted; homeView.test.js reads each with that page's own
// reader. A number that is absent is one the reader may not see: it is left
// out, never drawn as 0. Pure; addresses are relative to BASE_URL.
import { EMPLOYED } from "../../../data/hrEnums.js";
import { hasPermission } from "../../../data/permissionsCatalog.js";
import { NOT_YET_STATE } from "../../../redux/actions/attendanceParams.js";
import { WEEKDAY_NAMES } from "../../attendance/employeeGridFilters.js";

const VACANT = "منصب مدير الموارد البشرية شاغر.";
const NOT_REQUIRED = "لم تُحدَّد الأوراق المطلوبة بعد.";

const address = (path, query) => `${path}?${new URLSearchParams(query)}`;
const line = (key, label, count, to) => ({ key, label, count, to, text: null });
const said = (key, label, text, to) => ({ key, label, count: null, to, text });

export const dayText = (date) => `${WEEKDAY_NAMES[new Date(`${date}T00:00:00Z`).getUTCDay()]} ${date}`;

// Each gives a line for every number it was sent, in the order they are drawn.
const LINES = {
  employees: ({ total, suspended, joined, left, left_unrecorded }, { date, month_from }) => [
    total !== undefined && line("total", "الحاليون", total, address("hr/employees", { status: EMPLOYED })),
    suspended !== undefined && line("suspended", "موقوفون", suspended, address("hr/employees", { status: 2 })),
    joined !== undefined &&
      line("joined", "التحق هذا الشهر", joined, address("hr/employees", { hired_from: month_from, hired_to: date })),
    left !== undefined &&
      line("left", "غادر هذا الشهر", left, address("hr/separations", { tab: "closed", from: month_from, to: date })),
    left_unrecorded > 0 &&
      line("left_unrecorded", "غادر بلا سبب مسجَّل", left_unrecorded, address("hr/separations", { tab: "unrecorded", from: month_from, to: date })),
  ],
  attendance: ({ present, not_yet, on_leave, absent, last_working_day: last }, { date }) => [
    line("present", "حضروا", present, address("attendance/daily", { date })),
    line("not_yet", "لم يسجّلوا بعد", not_yet, address("attendance/absent-today", { date, state: NOT_YET_STATE })),
    line("on_leave", "في إجازة", on_leave, address("attendance/on-leave", { date })),
    line("absent", "غائبون", absent, address("attendance/absent-today", { date })),
    last && line("last_day", `غابوا ${dayText(last.date)}`, last.absent, address("attendance/absent-today", { date: last.date })),
  ],
  contracts: ({ ending, ended, missing }) => [
    line("ending", "تنتهي قريباً", ending, address("hr/contracts", { tab: "ending" })),
    line("ended", "منتهية", ended, address("hr/contracts", { tab: "ended" })),
    line("missing", "بلا عقد", missing, address("hr/contracts", { tab: "missing" })),
  ],
  papers: ({ required_set, missing, expired, expiring }) => [
    required_set
      ? line("missing", "ناقصة", missing, address("hr/papers", { tab: "status", state: "missing" }))
      : said("missing", "ناقصة", NOT_REQUIRED, address("hr/papers", { tab: "required" })),
    line("expired", "منتهية", expired, address("hr/papers", { tab: "status", state: "expired" })),
    line("expiring", "تنتهي قريباً", expiring, address("hr/papers", { tab: "status", state: "expiring" })),
  ],
  waiting: ({ papers, hr_manager, requests, leave }) => [
    papers !== undefined && line("papers", "أوراق للمراجعة", papers, address("hr/papers", { tab: "review" })),
    ...[
      ["requests", "طلبات إدارية", requests, address("hr/requests", { with_hr: 1 })],
      ["leave", "طلبات إجازة", leave, address("approvals/all", { subject_type: "leave_request", with_hr: 1 })],
    ].map(([key, label, count, to]) => count !== undefined && (hr_manager ? line(key, label, count, to) : said(key, label, VACANT, null))),
  ],
};

const TITLES = {
  employees: "الموظفون",
  attendance: "اليوم",
  contracts: "العقود",
  papers: "الأوراق",
  waiting: "ينتظر الموارد البشرية",
};

/** `partial`: it counts some units alone, and says so. */
export const homeCards = (home) =>
  Object.entries(TITLES)
    .filter(([key]) => home[key])
    .map(([key, title]) => ({
      key,
      title,
      partial: home[key].whole_company === false,
      lines: LINES[key](home[key], home).filter(Boolean),
    }))
    .filter(({ lines }) => lines.length > 0);

/**
 * The employees' table. A row opens its unit as it was counted: a إدارة with
 * what is under it, الإدارة العامة alone. Nothing opens a unit that is gone or
 * none, a 0, or the column of those whose type nobody recorded.
 */
export const unitRows = ({ types, rows }) =>
  rows.map(({ unit, with_sub_units, linked, counts, total }) => {
    const asked = linked && unit && { status: EMPLOYED, department_id: unit.id, ...(with_sub_units ? {} : { unit_only: 1 }) };
    return {
      key: unit?.id ?? "none",
      name: unit ? `${unit.name}${with_sub_units ? "" : " مباشرةً"}` : "بلا وحدة",
      dissolved: Boolean(unit) && !linked,
      to: asked ? address("hr/employees", asked) : null,
      total,
      cells: counts.map((count, i) => ({
        count,
        to: asked && count > 0 && types[i].value !== null ? address("hr/employees", { ...asked, employment_type: types[i].value }) : null,
      })),
    };
  });

const EXPORTS = [
  { key: "employees", label: "الموظفون", to: "hr/employees", permission: "hr.employees.view" },
  { key: "monthly", label: "الدوام الشهري", to: "attendance/monthly", permission: "attendance.records.view" },
  { key: "leave", label: "الإجازات", to: "leave/register", permission: "leave.requests.view" },
  { key: "contracts", label: "العقود", to: "hr/contracts", permission: "hr.contracts.manage" },
  { key: "leavers", label: "المغادرون", to: "hr/separations?tab=closed", permission: "hr.separations.manage" },
];

/** The five lists with «تصدير إلى Excel», those this reader may open. */
export const exportLinks = (permissions) => EXPORTS.filter(({ permission }) => hasPermission(permissions, permission));
