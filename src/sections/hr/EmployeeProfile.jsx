import {
  Fragment,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Helmet } from "react-helmet-async";
import { Alert, Card, Col, Nav, Row, Tab } from "react-bootstrap";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { MutatingDots } from "react-loader-spinner";
import { PageHeader, ModalFallback } from "../../components";
import ProtectedElement from "../../pages/layout/ProtectedElement";
import { hasPermission } from "../../data/permissionsCatalog";
import {
  fetchEmployee,
  clearEmployee,
} from "../../redux/actions/employeesActions";
import { useReport } from "../performance/useReport";
import EmployeeOverview from "./EmployeeOverview";
import EmployeeContracts from "./EmployeeContracts";
import EmployeeFiledDocuments from "./EmployeeFiledDocuments";
import EmployeeAssignments from "./EmployeeAssignments";
import EmployeeService from "./EmployeeService";
import EmployeeWarnings from "./EmployeeWarnings";
import ReturnToWorkModal from "./separations/ReturnToWorkModal";
import SeparationBadge from "./separations/SeparationBadge";
import SeparationFormModal from "./separations/SeparationFormModal";
import { lastDayText } from "./separations/separationText";
import { mayAsk, serviceActs, showsService } from "./separations/serviceAccess";
import AuditTrail from "../system/AuditTrail";
import EmployeeAttendance from "../attendance/EmployeeAttendance";
import EmployeeSchedule from "../scheduling/EmployeeSchedule";
import {
  initialTabFromQuery,
  windowFromQuery,
} from "../attendance/employeeGridFilters";

const EmployeeFormModal = lazy(() => import("./EmployeeFormModal"));

// Colour keyed on the status INT; the text is always the server's label.
const STATUS_VARIANTS = {
  1: "bg-success-transparent",
  2: "bg-warning-transparent",
  3: "bg-danger-transparent",
};

const EmployeeProfile = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { current, currentLoading, currentError } = useSelector(
    (state) => state.employees
  );
  const { permissions, user } = useSelector((state) => state.auth);

  // Each tab gates INDEPENDENTLY. A user without a tab's permission sees the
  // profile without that tab — not an error page, and not a tab that 403s when
  // clicked. The route itself only needs hr.employees.view.
  const canViewAssignments = hasPermission(permissions, "hr.assignments.view");
  const canViewWarnings = hasPermission(permissions, "hr.warnings.view");
  const canViewAudit = hasPermission(permissions, "auth.audit.view");
  const canViewAttendance = hasPermission(permissions, "attendance.records.view");
  const canViewScheduling = hasPermission(permissions, "scheduling.view");

  const [searchParams] = useSearchParams();
  const [editOpen, setEditOpen] = useState(false);
  // The end of their service and their return (§8.10): which window is open,
  // and how often one of them changed something the open tab shows.
  const [serviceOpen, setServiceOpen] = useState(null); // record | return
  const [acted, setActed] = useState(0);
  const asks = mayAsk({
    held: hasPermission(permissions, "hr.separations.manage"),
    ownEmployeeId: user?.employee_id ?? null,
    employeeId: Number(id),
  });
  const service = useReport(`/hr/employees/${id}/separations`, {}, { enabled: asks });
  const worked = useReport(`/hr/employees/${id}/periods`, {});
  const serviceTab = showsService({ periods: worked.data?.periods, record: service.data });
  const serviceKnown = !worked.loading && !service.loading;

  const load = useCallback(() => {
    dispatch(fetchEmployee(id)).catch(() => {
      // The error is already in state; the panel below renders it.
    });
  }, [dispatch, id]);

  useEffect(() => {
    load();
    return () => {
      // Drop the record on unmount so navigating to another employee cannot
      // flash the previous one while the new request is in flight.
      dispatch(clearEmployee());
    };
  }, [load, dispatch]);

  const tabs = useMemo(
    () =>
      [
        { key: "overview", title: "نظرة عامة", show: true },
        // The record's files (§8.6). The page already needs hr.employees.view;
        // the server applies the scope and the salary rule.
        { key: "filed", title: "وثائق الموظف", show: true },
        // §8.9, likewise. The contracts page links here.
        { key: "contracts", title: "العقود", show: true },
        { key: "service", title: "فترات العمل", show: serviceTab },
        {
          key: "assignments",
          title: "سجل التعيين",
          show: canViewAssignments,
        },
        { key: "warnings", title: "الإنذارات", show: canViewWarnings },
        { key: "attendance", title: "الحضور", show: canViewAttendance },
        { key: "schedule", title: "الجدول", show: canViewScheduling },
        {
          // Read-only history of this employee's record. Gated on
          // auth.audit.view like every other tab gates on its own permission:
          // a user without it sees the profile without the tab, not an error.
          key: "audit",
          title: "سجل التغييرات",
          show: canViewAudit,
        },
      ].filter((t) => t.show),
    [
      serviceTab,
      canViewAssignments,
      canViewWarnings,
      canViewAudit,
      canViewAttendance,
      canViewScheduling,
    ]
  );

  // `?tab=` (the monthly report links here with tab=attendance) picks the first
  // tab, read once on mount and only if this user has that tab.
  const [activeTab, setActiveTab] = useState(() =>
    initialTabFromQuery(
      searchParams.get("tab"),
      // Whether there is a «فترات العمل» is known only once it is read.
      [...tabs.map((t) => t.key), "service"]
    )
  );
  // The window of that link (`?from` / `?to`), or null when it is not usable.
  const attendanceWindow = useMemo(
    () => windowFromQuery(searchParams.get("from"), searchParams.get("to")),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // If the active tab disappears (permissions reloaded), fall back to overview
  // rather than rendering nothing.
  useEffect(() => {
    if (activeTab === "service" && !serviceKnown) return;
    if (!tabs.some((t) => t.key === activeTab)) setActiveTab("overview");
  }, [tabs, activeTab, serviceKnown]);

  const acts = serviceActs({ status: current?.status, record: service.data });
  const reread = () => {
    load();
    service.refresh();
    worked.refresh();
  };
  // A refusal is silent: most readers may not know. A failure is not.
  const unread = [service, worked].filter((report) => report.onRetry);
  const serviceDone = () => {
    setServiceOpen(null);
    setActed((n) => n + 1);
    reread();
  };

  const header = (
    <PageHeader
      homepage={current?.full_name || "ملف الموظف"}
      activepage="الموارد البشرية"
      page="ملف الموظف"
    >
      <div className="d-flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-light btn-wave"
          onClick={() => navigate(`${import.meta.env.BASE_URL}hr/employees`)}
        >
          <i className="ri-arrow-right-line align-middle me-1"></i> عودة للقائمة
        </button>
        {current && (
          <ProtectedElement
            element={
              <button
                type="button"
                className="btn btn-secondary btn-wave"
                onClick={() => setEditOpen(true)}
              >
                <i className="ri-pencil-line align-middle me-1"></i> تعديل
                البيانات
              </button>
            }
            requiredPermissions={["hr.employees.update"]}
          />
        )}
        {current && (acts.end || acts.complete) && (
          <button type="button" className="btn btn-danger-light btn-wave" onClick={() => setServiceOpen("record")}>
            {acts.complete ? "تسجيل سبب انتهاء الخدمة" : "إنهاء الخدمة"}
          </button>
        )}
        {current && acts.comeBack && (
          <button type="button" className="btn btn-success btn-wave" onClick={() => setServiceOpen("return")}>
            إعادة إلى العمل
          </button>
        )}
      </div>
    </PageHeader>
  );

  if (currentLoading && !current) {
    return (
      <Fragment>
        <Helmet>
          <title>الراقي ERP | ملف الموظف</title>
        </Helmet>
        {header}
        <Card className="custom-card">
          <Card.Body className="d-flex justify-content-center py-5">
            <MutatingDots
              visible
              height="100"
              width="100"
              color="var(--primary-color)"
              secondaryColor="var(--secondary-color)"
              radius="12.5"
              ariaLabel="mutating-dots-loading"
            />
          </Card.Body>
        </Card>
      </Fragment>
    );
  }

  if (currentError) {
    const denied = currentError.status === 403;
    return (
      <Fragment>
        <Helmet>
          <title>الراقي ERP | ملف الموظف</title>
        </Helmet>
        {header}
        <Card className="custom-card">
          <Card.Body className="text-center py-5">
            <p className="text-danger mb-3">{currentError.message}</p>
            {/* A 403 is not a transient failure: retrying it just produces the
                same 403, so no retry button is offered for one. */}
            {!denied && (
              <button
                type="button"
                className="btn btn-primary-light"
                onClick={load}
              >
                <i className="ri-refresh-line align-middle me-1"></i> إعادة
                المحاولة
              </button>
            )}
          </Card.Body>
        </Card>
      </Fragment>
    );
  }

  if (!current) return null;

  return (
    <Fragment>
      <Helmet>
        <title>
          {`الراقي ERP | ${current.full_name || "ملف الموظف"}`}
        </title>
      </Helmet>
      {header}

      {/* To whoever manages the end of service alone: the server answers no
          one else, and the employee is told by a person (design §8). */}
      {acts.open && (
        <div className="alert alert-warning text-default d-flex flex-wrap align-items-center gap-2">
          <SeparationBadge state={acts.open.state} />
          <span>
            إنهاء الخدمة: آخر يوم عمل <bdi dir="ltr">{acts.open.last_day}</bdi> ({lastDayText(acts.open.days_left)})
          </span>
          <Link className="link-primary" to={`${import.meta.env.BASE_URL}hr/separations/${acts.open.id}`}>عرض</Link>
        </div>
      )}

      {unread.length > 0 && (
        <div className="alert alert-light d-flex flex-wrap align-items-center gap-2">
          <span>تعذّرت قراءة فترات العمل وإنهاء الخدمة: {unread[0].error}</span>
          <button type="button" className="btn btn-sm btn-light" onClick={() => unread.forEach((report) => report.onRetry())}>
            إعادة المحاولة
          </button>
        </div>
      )}

      <Row>
        <Col xl={12}>
          <Card className="custom-card">
            <Card.Body>
              <Row className="g-3 align-items-center">
                <Col md={12} lg={6}>
                  <h5 className="mb-1">{current.full_name}</h5>
                  <div className="d-flex flex-wrap gap-2 align-items-center">
                    {current.status_label && (
                      <span
                        className={`badge ${
                          STATUS_VARIANTS[current.status] || "bg-light"
                        }`}
                      >
                        {current.status_label}
                      </span>
                    )}
                    {current.job_title?.name && (
                      <span className="badge bg-primary-transparent">
                        {current.job_title.name}
                      </span>
                    )}
                    {current.department?.name && (
                      <span className="badge bg-info-transparent">
                        {current.department.name}
                      </span>
                    )}
                  </div>
                </Col>
                <Col md={12} lg={6}>
                  {/* Same fix as the Field helper in EmployeeOverview: the
                      direction goes on an inline <bdi>, never on the value's
                      block. `dir="ltr"` on the <div> flipped its text-align from
                      right to left while the label above it stayed right, so all
                      three values sat across the column from the labels they
                      belong to. */}
                  <Row className="g-3">
                    <Col xs={6} md={4}>
                      <div className="text-muted fs-11">الرقم الوظيفي</div>
                      <div className="fw-medium">
                        <bdi dir="ltr">{current.employee_number || "—"}</bdi>
                      </div>
                    </Col>
                    <Col xs={6} md={4}>
                      <div className="text-muted fs-11">تاريخ التعيين</div>
                      <div className="fw-medium">
                        <bdi dir="ltr">{current.hire_date || "—"}</bdi>
                      </div>
                    </Col>
                    {/* Read-only and resolved by the server from the org tree
                        (2026-09-24) — there is nothing to edit here, and no
                        manager field on the form. Linked like the department
                        tree links a unit's head. The manager may sit outside
                        the reader's scope (a section head's own superior); the
                        server still names them, and following the link then
                        shows the server's 403 message rather than a broken
                        page. */}
                    <Col xs={12} md={4}>
                      <div className="text-muted fs-11">المدير المباشر</div>
                      <div className="fw-medium">
                        {current.manager ? (
                          <Link
                            to={`${import.meta.env.BASE_URL}hr/employees/${current.manager.id}`}
                            title={current.manager.employee_number || undefined}
                          >
                            {current.manager.full_name}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </div>
                    </Col>
                  </Row>
                </Col>
              </Row>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row>
        <Col xl={12}>
          <Card className="custom-card">
            <Card.Body>
              <Tab.Container
                activeKey={activeTab}
                onSelect={(k) => setActiveTab(k)}
              >
                <Nav variant="tabs" className="mb-3">
                  {tabs.map((tab) => (
                    <Nav.Item key={tab.key}>
                      <Nav.Link eventKey={tab.key}>{tab.title}</Nav.Link>
                    </Nav.Item>
                  ))}
                </Nav>
                {/* Drawn anew after an act: it moves postings and contracts too. */}
                <Tab.Content key={acted}>
                  <Tab.Pane eventKey="overview">
                    <EmployeeOverview employee={current} />
                  </Tab.Pane>
                  {/* Read again each time: a contract's signed copy is one of
                      the papers, so an act in either tab changes the other. */}
                  <Tab.Pane eventKey="filed" mountOnEnter unmountOnExit>
                    <EmployeeFiledDocuments employee={current} />
                  </Tab.Pane>
                  <Tab.Pane eventKey="contracts" mountOnEnter unmountOnExit>
                    <EmployeeContracts employee={current} />
                  </Tab.Pane>
                  {serviceTab && (
                    <Tab.Pane eventKey="service">
                      <EmployeeService
                        firstHiredOn={worked.data?.first_hired_on}
                        periods={worked.data?.periods ?? []}
                        records={service.data?.records ?? null}
                      />
                    </Tab.Pane>
                  )}
                  {canViewAssignments && (
                    // mountOnEnter so the nested list is not fetched until the
                    // tab is actually opened.
                    <Tab.Pane eventKey="assignments" mountOnEnter>
                      <EmployeeAssignments
                        employee={current}
                        onEmployeeChanged={load}
                      />
                    </Tab.Pane>
                  )}
                  {canViewWarnings && (
                    <Tab.Pane eventKey="warnings" mountOnEnter>
                      <EmployeeWarnings employee={current} />
                    </Tab.Pane>
                  )}
                  {canViewAttendance && (
                    <Tab.Pane eventKey="attendance" mountOnEnter>
                      <EmployeeAttendance
                        employee={current}
                        initialFrom={attendanceWindow?.from}
                        initialTo={attendanceWindow?.to}
                      />
                    </Tab.Pane>
                  )}
                  {canViewScheduling && (
                    <Tab.Pane eventKey="schedule" mountOnEnter>
                      <EmployeeSchedule employee={current} />
                    </Tab.Pane>
                  )}
                  {canViewAudit && (
                    // mountOnEnter: the audit list is not fetched until the tab
                    // is actually opened. That matters more here than on the
                    // other tabs — every fetch of this list appends a row to
                    // the table it reads.
                    <Tab.Pane eventKey="audit" mountOnEnter>
                      <AuditTrail
                        auditableType="employee"
                        auditableId={current.id}
                      />
                    </Tab.Pane>
                  )}
                </Tab.Content>
              </Tab.Container>

              {!canViewAssignments && !canViewWarnings && (
                <Alert variant="light" className="mt-3 mb-0 py-2 px-3 fs-12">
                  سجل التعيين والإنذارات غير متاحين بصلاحياتك الحالية.
                </Alert>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Fallback gated on the open flag, NOT unconditional: the lazy
          element below is always mounted so its chunk prefetches with the
          page, which means this boundary is suspended during ordinary page
          load too — an unconditional fallback would flash a modal shell on
          every visit. See ModalFallback. */}
      <Suspense fallback={editOpen ? <ModalFallback /> : null}>
        <EmployeeFormModal
          open={editOpen}
          close={() => setEditOpen(false)}
          employee={current}
          standalone
          leaving={acts.leaving}
          onSaved={reread}
        />
      </Suspense>
      {serviceOpen === "record" && (
        <SeparationFormModal
          employee={current}
          // The old form may have left one on someone still here: not theirs to start from.
          lastDay={acts.complete ? current.termination_date : ""}
          onDone={serviceDone}
          onHide={() => setServiceOpen(null)}
        />
      )}
      {serviceOpen === "return" && service.data?.return && (
        <ReturnToWorkModal employee={current} from={service.data.return} onDone={serviceDone} onHide={() => setServiceOpen(null)} />
      )}
    </Fragment>
  );
};

export default EmployeeProfile;
