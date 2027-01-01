import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Alert, Card, Col, Row } from "react-bootstrap";
import { useSelector } from "react-redux";
import { Link, useLocation, useParams } from "react-router-dom";
import { PageHeader } from "../../../components";
import StatePanel from "../../../components/StatePanel";
import { hasPermission } from "../../../data/permissionsCatalog";
import api from "../../../redux/api";
import { confirmDestructive, toastNotify } from "../../../utils";
import { parseApiError } from "../../../utils/apiHelpers";
import ApprovalChain from "../../approvals/ApprovalChain";
import DecisionModal from "../../approvals/DecisionModal";
import ReassignModal from "../../approvals/ReassignModal";
import { reassignableSteps } from "../../approvals/approvalView";
import { useReport } from "../../performance/useReport";
import { formatAbsolute } from "../../system/auditFormat";
import EmployeeCell from "../papers/EmployeeCell";
import ChangesTable from "./ChangesTable";
import RequestBadge from "./RequestBadge";
import RequestFiles from "./RequestFiles";
import { actsOf, endLabel } from "./requestView";

const base = import.meta.env.BASE_URL;
const TITLE = "طلب إداري";
// The request is no longer as it was read: say so, and read it again.
const MOVED = [403, 404, 409, 422];

const ACTS = {
  approve: { label: "موافقة", variant: "success" },
  reject: { label: "رفض", variant: "danger" },
  reassign: { label: "إعادة إسناد", variant: "secondary-light" },
  withdraw: { label: "سحب الطلب", variant: "danger-light" },
};

const Field = ({ label, children }) => (
  <Col sm={12} md={6} lg={4}>
    <div className="text-muted fs-12 mb-1">{label}</div>
    <div>{children}</div>
  </Col>
);

const Panel = ({ title, children }) => (
  <Card className="custom-card">
    <Card.Header>
      <div className="card-title">{title}</div>
    </Card.Header>
    <Card.Body>{children}</Card.Body>
  </Card>
);

const time = (at) => <bdi dir="ltr">{formatAbsolute(at)}</bdi>;

const Request = ({ request, refresh }) => {
  const { permissions } = useSelector((state) => state.auth);
  const [open, setOpen] = useState(null); // approve | reject | reassign
  const [busy, setBusy] = useState(false); // withdrawing
  // Why the record itself refused a decision. It stays: the approver needs it
  // to write the reason, or to have the record corrected.
  const [refusal, setRefusal] = useState(null);
  // Why a reassignment was refused. Its window says it, unless the same refusal
  // leaves no step to reassign and so closes the window: then the page does.
  const [notReassigned, setNotReassigned] = useState(null);
  const { employee, approval, can, changes, attachments, text } = request;
  const acts = actsOf(request);
  const steps = reassignableSteps(approval);
  const close = () => setOpen(null);
  const said = refusal ?? (open === "reassign" && steps.length === 0 ? notReassigned : null);
  const done = () => {
    close();
    refresh();
  };

  // To the step on screen, not whichever a later reading brings (§15.4).
  const decide = async (note) => {
    try {
      const response = await api.post(`/approvals/${approval.id}/steps/${approval.current_step_id}/${open}`, note ? { note } : {});
      setRefusal(null);
      toastNotify(response.data.message, "success");
    } catch (err) {
      const parsed = parseApiError(err);
      if (parsed.errors?.note) throw parsed;
      if (parsed.status === 422) setRefusal(parsed.message);
      else toastNotify(parsed.message, "error");
      if (!MOVED.includes(parsed.status)) throw parsed;
    }
    done();
  };

  // A refusal stays in the window, beside the choice it was about.
  const reassign = async ({ stepId, employee_id, reason }) => {
    try {
      const response = await api.patch(`/approvals/${approval.id}/steps/${stepId}/assignee`, { employee_id, reason });
      toastNotify(response.data.message, "success");
    } catch (err) {
      const parsed = parseApiError(err);
      setNotReassigned(parsed.message);
      if (MOVED.includes(parsed.status)) refresh();
      throw parsed;
    }
    done();
  };

  const withdraw = async () => {
    const confirmed = await confirmDestructive({
      action: "سحب الطلب",
      subject: request.type.name,
      text: "تُغلق خطوات اعتماده، ويمكن إرسال طلب جديد.",
      confirmButtonText: "سحب الطلب",
    });
    if (!confirmed) return;
    setBusy(true);
    try {
      const response = await api.post(`/approvals/${approval.id}/withdraw`);
      toastNotify(response.data.message, "success");
    } catch (err) {
      toastNotify(parseApiError(err).message, "error");
    } finally {
      setBusy(false);
    }
    refresh();
  };

  const press = (act) => {
    setNotReassigned(null);
    if (act === "withdraw") withdraw();
    else setOpen(act);
  };

  return (
    <>
      <Card className="custom-card">
        <Card.Body className="d-flex flex-column gap-3">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
            {hasPermission(permissions, "hr.employees.view") ? (
              <Link className="link-primary" to={`${base}hr/employees/${employee.id}`}>
                <EmployeeCell employee={employee} />
              </Link>
            ) : (
              <div>
                <EmployeeCell employee={employee} />
              </div>
            )}
            <RequestBadge state={request.state} />
          </div>
          {said && (
            <Alert variant="danger" className="mb-0" role="alert">
              {said}
            </Alert>
          )}
          {acts.length > 0 && (
            <div className="d-flex flex-wrap gap-2">
              {acts.map((act) => (
                <button key={act} type="button" className={`btn btn-${ACTS[act].variant}`} onClick={() => press(act)} disabled={busy}>
                  {ACTS[act].label}
                </button>
              ))}
            </div>
          )}
          <Row className="g-3">
            <Field label="النوع">
              <span className="text-break">{request.type.name}</span>
            </Field>
            <Field label="أُرسل في">{time(request.sent_at)}</Field>
            {request.decided_at && <Field label={endLabel(request.state.value)}>{time(request.decided_at)}</Field>}
          </Row>
        </Card.Body>
      </Card>

      {changes && (
        <Panel title="التغيير المطلوب">
          <ChangesTable changes={changes} />
          {can.decide && <p className="small text-muted mt-2 mb-0">الموافقة تكتب هذا في سجل الموظف.</p>}
        </Panel>
      )}
      {text && (
        <Panel title={changes ? "ملاحظة الموظف" : "نص الطلب"}>
          <div className="text-break" style={{ whiteSpace: "pre-line" }}>
            {text}
          </div>
        </Panel>
      )}
      {attachments.length > 0 && (
        <Panel title="المرفقات">
          <RequestFiles requestId={request.id} files={attachments} />
        </Panel>
      )}
      {approval && (
        <Panel title="مسار الاعتماد">
          <ApprovalChain approval={approval} />
        </Panel>
      )}

      {/* Shown only while the act is still the reader's: a reading that takes it
          away takes its window with it. */}
      <DecisionModal
        show={["approve", "reject"].includes(open) && can.decide}
        mode={open === "reject" ? "reject" : "approve"}
        noteRequired={open === "reject"}
        onHide={close}
        onSubmit={decide}
      />
      <ReassignModal show={open === "reassign" && steps.length > 0} steps={steps} onHide={close} onSubmit={reassign} />
    </>
  );
};

// One administrative request (design §5, §10; API doc §24.4): what HR follows,
// what the approver reads before deciding, and what became of it for whoever
// sent it. The server says who may read it, and which buttons are the reader's.
const AdministrativeRequest = () => {
  const { id } = useParams();
  const { permissions } = useSelector((state) => state.auth);
  const { data: request, loading, error, onRetry, refresh } = useReport(`/requests/${id}`, {});
  const follows = hasPermission(permissions, "hr.requests.view");

  // A notification about the request already open leads to this same address:
  // read it again, or pressing it would seem to do nothing.
  const { key: visit } = useLocation();
  const seen = useRef(visit);
  useEffect(() => {
    if (seen.current === visit) return;
    seen.current = visit;
    refresh();
  }, [visit, refresh]);

  return (
    <>
      <Helmet>
        <title>{TITLE}</title>
      </Helmet>
      <PageHeader
        homepage={TITLE}
        activepage={follows ? "الطلبات الإدارية" : "الاعتمادات"}
        homepage_link={`${base}${follows ? "hr/requests" : "approvals"}`}
        page={TITLE}
      />
      <StatePanel loading={loading && !request} error={error} onRetry={onRetry}>
        {request && <Request key={request.id} request={request} refresh={refresh} />}
      </StatePanel>
    </>
  );
};

export default AdministrativeRequest;
