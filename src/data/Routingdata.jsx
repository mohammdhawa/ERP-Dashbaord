import { lazy } from "react";
import { HR_HOME_PERMISSIONS } from "./permissionsCatalog";

// ROUTES ARE CODE-SPLIT, ONE CHUNK PER SCREEN.
//
// These used to come from the `../sections` barrel, which is a plain
// re-export: naming one route pulled all eight into the entry chunk, and with
// them react-select, moment, sweetalert2, every form modal and every profile
// tab. Signing in therefore downloaded the employee form, the RBAC matrix and
// the notifications list before rendering a login box — a 1.16 MB main script
// (329 KB gzipped) for an app whose first screen needs two inputs.
//
// Each entry is now its own dynamic import, so a route's code arrives when the
// route does. The <Suspense> that catches the gap is in pages/App.jsx, around
// the <Outlet>; sign-in and the error pages stay eager because they are the
// shell, not a destination.
//
// ⚠️ Import the MODULE, not the barrel. `lazy(() => import("../sections"))`
// would split nothing — it would just move all eight behind one chunk.
const Dashboard = lazy(() => import("../sections/dashboard/Dashboard"));
const Departments = lazy(() => import("../sections/departments/Departments"));
const Employees = lazy(() => import("../sections/hr/Employees"));
const EmployeeProfile = lazy(() => import("../sections/hr/EmployeeProfile"));
const JobTitles = lazy(() => import("../sections/hr/JobTitles"));
const WarningTypes = lazy(() => import("../sections/hr/WarningTypes"));
const EmployeePapers = lazy(() => import("../sections/hr/papers/EmployeePapers"));
const HrHome = lazy(() => import("../sections/hr/home/HrHome"));
const Contracts = lazy(() => import("../sections/hr/contracts/Contracts"));
const ContractRenewals = lazy(() => import("../sections/hr/contracts/ContractRenewals"));
const Separations = lazy(() => import("../sections/hr/separations/Separations"));
const SeparationRecord = lazy(() => import("../sections/hr/separations/SeparationRecord"));
const AdministrativeRequests = lazy(() => import("../sections/hr/requests/AdministrativeRequests"));
const RequestTypes = lazy(() => import("../sections/hr/requests/RequestTypes"));
const AdministrativeRequest = lazy(() => import("../sections/hr/requests/AdministrativeRequest"));
const PerformanceTemplates = lazy(() => import("../sections/performance/Templates"));
const PerformanceRules = lazy(() => import("../sections/performance/Rules"));
const PerformanceCycles = lazy(() => import("../sections/performance/Cycles"));
const PerformanceCyclePage = lazy(() => import("../sections/performance/CyclePage"));
const PerformanceHrEntry = lazy(() => import("../sections/performance/HrEntryGrid"));
const PerformanceToEnter = lazy(() => import("../sections/performance/ToEnterList"));
const PerformanceNotes = lazy(() => import("../sections/performance/PerformanceNotes"));
const PerformanceManagerEntry = lazy(() => import("../sections/performance/ManagerEntryPage"));
const PerformanceMine = lazy(() => import("../sections/performance/MyEvaluations"));
const PerformanceAwaiting = lazy(() => import("../sections/performance/AwaitingList"));
const PerformanceUnit = lazy(() => import("../sections/performance/UnitEvaluations"));
const PerformanceEvaluation = lazy(() => import("../sections/performance/EvaluationPage"));
const PerformanceBatches = lazy(() => import("../sections/performance/Batches"));
const PerformanceBatch = lazy(() => import("../sections/performance/BatchPage"));
const PerformancePlans = lazy(() => import("../sections/performance/Plans"));
const PerformancePlan = lazy(() => import("../sections/performance/PlanPage"));
const PerformancePlanTask = lazy(() => import("../sections/performance/PlanTask"));
const PerformanceReports = lazy(() => import("../sections/performance/Reports"));
const PerformanceReportUnit = lazy(() => import("../sections/performance/ReportUnitPage"));
const PerformanceReportPerson = lazy(() => import("../sections/performance/ReportPersonPage"));
const PerformanceMonthly = lazy(() => import("../sections/performance/MonthlyBoard"));
const EmployeeImport = lazy(() =>
  import("../sections/hr/import/EmployeeImport")
);
const Users = lazy(() => import("../sections/accounts/Users"));
const Roles = lazy(() => import("../sections/rbac/Roles"));
const AuditLog = lazy(() => import("../sections/system/AuditLog"));
const Notifications = lazy(() =>
  import("../sections/notifications/Notifications")
);
const Sessions = lazy(() => import("../sections/account/Sessions"));
const ApprovalsInbox = lazy(() =>
  import("../sections/approvals/ApprovalsInbox")
);
const ApprovalsList = lazy(() => import("../sections/approvals/ApprovalsList"));
const LeaveRequest = lazy(() => import("../sections/leave/LeaveRequest"));
const ApprovalRequest = lazy(() =>
  import("../sections/approvals/ApprovalRequest")
);
const LeaveTypes = lazy(() => import("../sections/leave/LeaveTypes"));
const LeaveBalances = lazy(() => import("../sections/leave/LeaveBalances"));
const LeaveRegister = lazy(() => import("../sections/leave/LeaveRegister"));
const MyLeave = lazy(() => import("../sections/leave/MyLeave"));
const AttendanceRecords = lazy(() =>
  import("../sections/attendance/AttendanceRecords")
);
const AttendanceDaily = lazy(() =>
  import("../sections/attendance/AttendanceDaily")
);
const AttendanceMonthly = lazy(() =>
  import("../sections/attendance/AttendanceMonthly")
);
const AbsentToday = lazy(() => import("../sections/attendance/AbsentToday"));
const OnLeaveToday = lazy(() => import("../sections/attendance/OnLeaveToday"));
const Shifts = lazy(() => import("../sections/scheduling/Shifts"));
const Schedules = lazy(() => import("../sections/scheduling/Schedules"));
const ScheduleCalendar = lazy(() =>
  import("../sections/scheduling/ScheduleCalendar")
);
const ShiftSwaps = lazy(() => import("../sections/scheduling/ShiftSwaps"));
const Holidays = lazy(() => import("../sections/scheduling/Holidays"));
const DocumentBoxes = lazy(() => import("../sections/documents/DocumentBoxes"));
const DocumentStatistics = lazy(() => import("../sections/documents/DocumentStatistics"));
const DocumentPage = lazy(() => import("../sections/documents/DocumentPage"));
const DocumentsAttention = lazy(() => import("../sections/documents/DocumentsAttention"));
const CreateDocument = lazy(() => import("../sections/documents/CreateDocument"));
const SendToEmployee = lazy(() => import("../sections/documents/SendToEmployee"));
const Templates = lazy(() => import("../sections/documents/Templates"));
const TemplateEditor = lazy(() => import("../sections/documents/TemplateEditor"));
const TemplateCategories = lazy(() => import("../sections/documents/TemplateCategories"));
const ExportRegister = lazy(() => import("../sections/documents/ExportRegister"));
const UnitStamps = lazy(() => import("../sections/documents/UnitStamps"));
const Letterhead = lazy(() => import("../sections/documents/Letterhead"));
const SendAnnouncement = lazy(() => import("../sections/announcements/SendAnnouncement"));
const SentAnnouncements = lazy(() => import("../sections/announcements/SentAnnouncements"));
const SentAnnouncementView = lazy(() => import("../sections/announcements/SentAnnouncementView"));
const ReceivedAnnouncements = lazy(() => import("../sections/announcements/ReceivedAnnouncements"));
const ReceivedAnnouncementView = lazy(() => import("../sections/announcements/ReceivedAnnouncementView"));
const TaskLists = lazy(() => import("../sections/tasks/TaskLists"));
const TaskPage = lazy(() => import("../sections/tasks/TaskPage"));
const CreateTask = lazy(() => import("../sections/tasks/CreateTask"));
const TaskStatistics = lazy(() => import("../sections/tasks/TaskStatistics"));
const SeriesList = lazy(() => import("../sections/tasks/SeriesList"));
const SeriesPage = lazy(() => import("../sections/tasks/SeriesPage"));
const CreateSeries = lazy(() => import("../sections/tasks/SeriesForm").then((m) => ({ default: m.CreateSeries })));
const EditSeries = lazy(() => import("../sections/tasks/SeriesForm").then((m) => ({ default: m.EditSeries })));

// Route-level gating uses the permission strings from the catalogue;
// ProtectedRoute passes when ANY of the listed permissions is held
// (empty = auth only).
export const RouteData = [
  {
    id: 1,
    path: `${import.meta.env.BASE_URL}`,
    element: <Dashboard />,
    requiredPermissions: [],
  },
  {
    id: 2,
    path: `${import.meta.env.BASE_URL}departments`,
    element: <Departments />,
    requiredPermissions: ["departments.view"],
  },
  {
    id: 3,
    path: `${import.meta.env.BASE_URL}hr/employees`,
    element: <Employees />,
    requiredPermissions: ["hr.employees.view"],
  },
  {
    // Profile route only — deliberately NOT in the sidebar: it is reached by
    // opening a row in the employees list, never from a standing menu entry.
    id: 4,
    path: `${import.meta.env.BASE_URL}hr/employees/:id`,
    element: <EmployeeProfile />,
    requiredPermissions: ["hr.employees.view"],
  },
  {
    id: 5,
    path: `${import.meta.env.BASE_URL}hr/job-titles`,
    element: <JobTitles />,
    requiredPermissions: ["hr.job_titles.view"],
  },
  {
    id: 60,
    path: `${import.meta.env.BASE_URL}hr/warning-types`,
    element: <WarningTypes />,
    requiredPermissions: ["hr.warning_types.manage"],
  },
  {
    id: 6,
    path: `${import.meta.env.BASE_URL}users`,
    element: <Users />,
    requiredPermissions: ["auth.users.view"],
  },
  {
    id: 7,
    path: `${import.meta.env.BASE_URL}roles`,
    element: <Roles />,
    requiredPermissions: ["auth.roles.view"],
  },
  {
    id: 8,
    path: `${import.meta.env.BASE_URL}audit-log`,
    element: <AuditLog />,
    requiredPermissions: ["auth.audit.view"],
  },
  {
    id: 9,
    path: `${import.meta.env.BASE_URL}notifications`,
    element: <Notifications />,
    requiredPermissions: [], // owner-scoped, auth only
  },
  {
    id: 10,
    path: `${import.meta.env.BASE_URL}sessions`,
    element: <Sessions />,
    requiredPermissions: [], // self-scoped: the caller's own sessions
  },
  {
    id: 11,
    path: `${import.meta.env.BASE_URL}approvals`,
    element: <ApprovalsInbox />,
    requiredPermissions: [], // self-scoped: the caller's own approval steps
  },
  {
    id: 12,
    path: `${import.meta.env.BASE_URL}leave/requests/:id`,
    element: <LeaveRequest />,
    // The server decides who may read it (the employee, anyone on its chain,
    // leave.requests.view within reach); a refusal renders in the screen.
    requiredPermissions: [],
  },
  {
    id: 13,
    path: `${import.meta.env.BASE_URL}leave/types`,
    element: <LeaveTypes />,
    // Reading the catalogue is open to every account (the pickers use it); this
    // screen is the management view, so it needs one of the write permissions.
    requiredPermissions: [
      "leave.types.create",
      "leave.types.update",
      "leave.types.delete",
    ],
  },
  {
    id: 14,
    path: `${import.meta.env.BASE_URL}leave/balances`,
    element: <LeaveBalances />,
    requiredPermissions: ["leave.balances.view"],
  },
  {
    id: 15,
    path: `${import.meta.env.BASE_URL}leave/register`,
    element: <LeaveRegister />,
    requiredPermissions: ["leave.requests.view"],
  },
  {
    id: 16,
    path: `${import.meta.env.BASE_URL}my-leave`,
    element: <MyLeave />,
    // Self-scoped. An account with no employee link gets 403 from the reads
    // and the screen says so; the sidebar hides the link for it.
    requiredPermissions: [],
  },
  {
    id: 17,
    path: `${import.meta.env.BASE_URL}attendance/records`,
    element: <AttendanceRecords />,
    requiredPermissions: ["attendance.records.view"],
  },
  {
    id: 18,
    path: `${import.meta.env.BASE_URL}attendance/daily`,
    element: <AttendanceDaily />,
    requiredPermissions: ["attendance.records.view"],
  },
  {
    id: 19,
    path: `${import.meta.env.BASE_URL}attendance/monthly`,
    element: <AttendanceMonthly />,
    requiredPermissions: ["attendance.records.view"],
  },
  {
    id: 20,
    path: `${import.meta.env.BASE_URL}attendance/absent-today`,
    element: <AbsentToday />,
    requiredPermissions: ["attendance.records.view"],
  },
  {
    id: 21,
    path: `${import.meta.env.BASE_URL}approvals/all`,
    element: <ApprovalsList />,
    requiredPermissions: ["approvals.view"],
  },
  {
    id: 22,
    path: `${import.meta.env.BASE_URL}attendance/on-leave`,
    element: <OnLeaveToday />,
    // An attendance roster: the server gates it on attendance's grant (§16.9).
    requiredPermissions: ["attendance.records.view"],
  },
  {
    // The upload import (API doc §18). The server also wants viewSalary and
    // viewIdentity company-wide; a user without them sees its 403 message.
    // A static segment, so it wins over hr/employees/:id.
    id: 23,
    path: `${import.meta.env.BASE_URL}hr/employees/import`,
    element: <EmployeeImport />,
    requiredPermissions: ["hr.employees.import"],
  },
  {
    id: 24,
    path: `${import.meta.env.BASE_URL}scheduling/shifts`,
    element: <Shifts />,
    requiredPermissions: ["scheduling.view"],
  },
  {
    id: 25,
    path: `${import.meta.env.BASE_URL}scheduling/schedules`,
    element: <Schedules />,
    requiredPermissions: ["scheduling.view"],
  },
  {
    id: 26,
    path: `${import.meta.env.BASE_URL}scheduling/calendar`,
    element: <ScheduleCalendar />,
    requiredPermissions: ["scheduling.view"],
  },
  {
    id: 27,
    path: `${import.meta.env.BASE_URL}scheduling/swaps`,
    element: <ShiftSwaps />,
    requiredPermissions: ["scheduling.view"],
  },
  {
    id: 46,
    path: `${import.meta.env.BASE_URL}scheduling/holidays`,
    element: <Holidays />,
    requiredPermissions: ["holidays.manage"],
  },
  {
    id: 28,
    // `approvals/all` stays its own static route: react-router ranks it above
    // this dynamic one.
    path: `${import.meta.env.BASE_URL}approvals/:id`,
    element: <ApprovalRequest />,
    // The server decides who may read it (on the chain, or approvals.view).
    requiredPermissions: [],
  },
  // Documents (documents design §15.2). Most screens take no permission: who
  // may use them is who the caller is (a unit's manager, HR's managers, the
  // system administrator), which the server decides and answers in its words.
  {
    id: 29,
    path: `${import.meta.env.BASE_URL}documents/box/:box`,
    element: <DocumentBoxes />,
    requiredPermissions: [],
  },
  {
    id: 30,
    path: `${import.meta.env.BASE_URL}documents/statistics`,
    element: <DocumentStatistics />,
    requiredPermissions: ["documents.view"],
  },
  {
    id: 31,
    path: `${import.meta.env.BASE_URL}documents/:id`,
    element: <DocumentPage />,
    requiredPermissions: [],
  },
  {
    id: 32,
    path: `${import.meta.env.BASE_URL}documents/attention`,
    element: <DocumentsAttention />,
    requiredPermissions: [],
  },
  {
    id: 33,
    path: `${import.meta.env.BASE_URL}documents/new`,
    element: <CreateDocument />,
    requiredPermissions: [],
  },
  {
    id: 34,
    path: `${import.meta.env.BASE_URL}documents/send`,
    element: <SendToEmployee />,
    requiredPermissions: [],
  },
  {
    id: 35,
    path: `${import.meta.env.BASE_URL}documents/templates`,
    element: <Templates />,
    requiredPermissions: ["documents.templates.manage"],
  },
  {
    id: 36,
    path: `${import.meta.env.BASE_URL}documents/templates/:id`,
    element: <TemplateEditor />,
    requiredPermissions: ["documents.templates.manage"],
  },
  {
    id: 37,
    path: `${import.meta.env.BASE_URL}documents/template-categories`,
    element: <TemplateCategories />,
    requiredPermissions: ["documents.templates.manage"],
  },
  {
    id: 38,
    path: `${import.meta.env.BASE_URL}documents/register`,
    element: <ExportRegister />,
    requiredPermissions: [],
  },
  {
    id: 39,
    path: `${import.meta.env.BASE_URL}documents/stamps`,
    element: <UnitStamps />,
    requiredPermissions: [],
  },
  {
    id: 40,
    path: `${import.meta.env.BASE_URL}documents/letterhead`,
    element: <Letterhead />,
    requiredPermissions: ["documents.templates.manage"],
  },
  {
    id: 41,
    path: `${import.meta.env.BASE_URL}announcements/new`,
    element: <SendAnnouncement />,
    requiredPermissions: [],
  },
  {
    id: 42,
    path: `${import.meta.env.BASE_URL}announcements/sent`,
    element: <SentAnnouncements />,
    requiredPermissions: [],
  },
  {
    id: 43,
    path: `${import.meta.env.BASE_URL}announcements/sent/:id`,
    element: <SentAnnouncementView />,
    requiredPermissions: [],
  },
  {
    id: 44,
    path: `${import.meta.env.BASE_URL}announcements/received`,
    element: <ReceivedAnnouncements />,
    requiredPermissions: [],
  },
  {
    id: 45,
    path: `${import.meta.env.BASE_URL}announcements/received/:id`,
    element: <ReceivedAnnouncementView />,
    requiredPermissions: [],
  },
  // Tasks (tasks design §12.2). No permission but HR's statistics: who may see
  // or do what follows the org tree, which the server decides.
  {
    id: 47,
    path: `${import.meta.env.BASE_URL}tasks/list/:view`,
    element: <TaskLists />,
    requiredPermissions: [],
  },
  {
    // The static tasks/new, tasks/series and tasks/statistics outrank this.
    id: 48,
    path: `${import.meta.env.BASE_URL}tasks/:id`,
    element: <TaskPage />,
    requiredPermissions: [],
  },
  {
    id: 49,
    path: `${import.meta.env.BASE_URL}tasks/new`,
    element: <CreateTask />,
    requiredPermissions: [],
  },
  {
    id: 50,
    path: `${import.meta.env.BASE_URL}tasks/series`,
    element: <SeriesList />,
    requiredPermissions: [],
  },
  {
    id: 51,
    path: `${import.meta.env.BASE_URL}tasks/series/new`,
    element: <CreateSeries />,
    requiredPermissions: [],
  },
  {
    id: 52,
    path: `${import.meta.env.BASE_URL}tasks/series/:id`,
    element: <SeriesPage />,
    requiredPermissions: [],
  },
  {
    id: 53,
    path: `${import.meta.env.BASE_URL}tasks/series/:id/edit`,
    element: <EditSeries />,
    requiredPermissions: [],
  },
  {
    id: 54,
    path: `${import.meta.env.BASE_URL}tasks/statistics`,
    element: <TaskStatistics />,
    requiredPermissions: ["tasks.statistics.view"],
  },
  // The evaluation, part 1 (design 2026-12-18): setup and HR's entry.
  {
    id: 61,
    path: `${import.meta.env.BASE_URL}performance/templates`,
    element: <PerformanceTemplates />,
    requiredPermissions: ["performance.templates.manage"],
  },
  {
    id: 62,
    path: `${import.meta.env.BASE_URL}performance/rules`,
    element: <PerformanceRules />,
    requiredPermissions: ["performance.templates.manage"],
  },
  {
    id: 63,
    path: `${import.meta.env.BASE_URL}performance/cycles`,
    element: <PerformanceCycles />,
    requiredPermissions: ["performance.cycles.manage"],
  },
  {
    id: 64,
    path: `${import.meta.env.BASE_URL}performance/cycles/:id`,
    element: <PerformanceCyclePage />,
    requiredPermissions: ["performance.cycles.manage"],
  },
  {
    id: 65,
    path: `${import.meta.env.BASE_URL}performance/hr-entry`,
    element: <PerformanceHrEntry />,
    requiredPermissions: ["performance.evaluations.score"],
  },
  // Part 2a (design 2026-12-18): no permission — the server lists what the
  // reader has, by position.
  {
    id: 66,
    path: `${import.meta.env.BASE_URL}performance/to-enter`,
    element: <PerformanceToEnter />,
    requiredPermissions: [],
  },
  {
    id: 67,
    path: `${import.meta.env.BASE_URL}performance/notes`,
    element: <PerformanceNotes />,
    requiredPermissions: [],
  },
  {
    // The part's own answer says whether the reader may enter it.
    id: 68,
    path: `${import.meta.env.BASE_URL}performance/entry/:id`,
    element: <PerformanceManagerEntry />,
    requiredPermissions: [],
  },
  {
    id: 69,
    path: `${import.meta.env.BASE_URL}performance/mine`,
    element: <PerformanceMine />,
    requiredPermissions: [],
  },
  // Part 2b, the route: by position too. Each page shows the server's refusal.
  {
    id: 70,
    path: `${import.meta.env.BASE_URL}performance/awaiting`,
    element: <PerformanceAwaiting />,
    requiredPermissions: [],
  },
  {
    id: 71,
    path: `${import.meta.env.BASE_URL}performance/unit`,
    element: <PerformanceUnit />,
    requiredPermissions: [],
  },
  {
    id: 72,
    path: `${import.meta.env.BASE_URL}performance/evaluations/:id`,
    element: <PerformanceEvaluation />,
    requiredPermissions: [],
  },
  {
    id: 73,
    path: `${import.meta.env.BASE_URL}performance/batches`,
    element: <PerformanceBatches />,
    requiredPermissions: [],
  },
  {
    id: 74,
    path: `${import.meta.env.BASE_URL}performance/batches/:cycle/:division`,
    element: <PerformanceBatch />,
    requiredPermissions: [],
  },
  {
    id: 75,
    path: `${import.meta.env.BASE_URL}performance/plans`,
    element: <PerformancePlans />,
    requiredPermissions: [],
  },
  {
    id: 76,
    path: `${import.meta.env.BASE_URL}performance/plans/:id`,
    element: <PerformancePlan />,
    requiredPermissions: [],
  },
  {
    id: 77,
    path: `${import.meta.env.BASE_URL}performance/plans/:id/task`,
    element: <PerformancePlanTask />,
    requiredPermissions: [],
  },
  {
    // The reports and the monthly board answer by position (§23.18, §23.19):
    // the server refuses whoever reads none.
    id: 78,
    path: `${import.meta.env.BASE_URL}performance/reports`,
    element: <PerformanceReports />,
    requiredPermissions: [],
  },
  {
    id: 79,
    path: `${import.meta.env.BASE_URL}performance/reports/units/:id`,
    element: <PerformanceReportUnit />,
    requiredPermissions: [],
  },
  {
    id: 80,
    path: `${import.meta.env.BASE_URL}performance/reports/people/:id`,
    element: <PerformanceReportPerson />,
    requiredPermissions: [],
  },
  {
    id: 81,
    path: `${import.meta.env.BASE_URL}performance/monthly`,
    element: <PerformanceMonthly />,
    requiredPermissions: [],
  },
  {
    id: 82,
    path: `${import.meta.env.BASE_URL}hr/papers`,
    element: <EmployeePapers />,
    requiredPermissions: ["hr.papers.manage"],
  },
  {
    id: 83,
    path: `${import.meta.env.BASE_URL}hr/contracts`,
    element: <Contracts />,
    requiredPermissions: ["hr.contracts.manage"],
  },
  {
    // The direct manager's (§17.7): the server lists whose manager the reader is.
    id: 84,
    path: `${import.meta.env.BASE_URL}hr/contract-renewals`,
    element: <ContractRenewals />,
    requiredPermissions: [],
  },
  {
    // HR's and المدير العام's alike (§8.10): the server says who may read it.
    id: 85,
    path: `${import.meta.env.BASE_URL}hr/separations/:id`,
    element: <SeparationRecord />,
    requiredPermissions: [],
  },
  {
    id: 86,
    path: `${import.meta.env.BASE_URL}hr/separations`,
    element: <Separations />,
    requiredPermissions: ["hr.separations.manage"],
  },
  {
    // HR's, the approver's and the sender's alike (§24): the server says who may read it.
    id: 87,
    path: `${import.meta.env.BASE_URL}hr/requests/:id`,
    element: <AdministrativeRequest />,
    requiredPermissions: [],
  },
  {
    id: 88,
    path: `${import.meta.env.BASE_URL}hr/requests`,
    element: <AdministrativeRequests />,
    requiredPermissions: ["hr.requests.view"],
  },
  {
    // A static segment, so it wins over hr/requests/:id.
    id: 89,
    path: `${import.meta.env.BASE_URL}hr/requests/types`,
    element: <RequestTypes />,
    requiredPermissions: ["hr.requests.types.manage"],
  },
  {
    id: 90,
    path: `${import.meta.env.BASE_URL}hr/home`,
    element: <HrHome />,
    requiredPermissions: HR_HOME_PERMISSIONS,
  },
];
