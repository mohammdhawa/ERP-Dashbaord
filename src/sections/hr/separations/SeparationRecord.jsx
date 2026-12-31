import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Col, Row } from "react-bootstrap";
import { useSelector } from "react-redux";
import { Link, useParams } from "react-router-dom";
import { PageHeader } from "../../../components";
import StatePanel from "../../../components/StatePanel";
import { hasPermission } from "../../../data/permissionsCatalog";
import api from "../../../redux/api";
import { toastNotify } from "../../../utils";
import { parseApiError } from "../../../utils/apiHelpers";
import DecisionModal from "../../approvals/DecisionModal";
import { ReasonActModal } from "../../performance/RouteActModals";
import { useReport } from "../../performance/useReport";
import { formatAbsolute } from "../../system/auditFormat";
import EmployeeCell from "../papers/EmployeeCell";
import ChangeUnitModal from "./ChangeUnitModal";
import CorrectModal from "./CorrectModal";
import HandoverList from "./HandoverList";
import SeparationBadge from "./SeparationBadge";
import { historyOf, unitLine } from "./recordView";
import { lastDayText } from "./separationText";

const base = import.meta.env.BASE_URL;
const TITLE = "إنهاء خدمة";
const APPROVED = 2;
const CLOSED = 3;
const dash = <span className="text-muted">—</span>;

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

const Record = ({ record, refresh }) => {
  const { permissions } = useSelector((state) => state.auth);
  const [open, setOpen] = useState(null); // approve | reject | unit | correct | cancel
  const { id, employee, state, can, handover } = record;
  const close = () => setOpen(null);
  const done = () => {
    close();
    refresh();
  };

  // The approval's own endpoints (§15.4). Its step is read as it is pressed: it
  // may have been decided, or withdrawn, since this page was read.
  const decide = async (note) => {
    try {
      const { data } = await api.get(`/approvals/${record.approval_id}`);
      const step = data.data.current_step_id;
      if (step === null) {
        toastNotify("لم يعد هذا الطلب بانتظار قرارك.", "error");
      } else {
        const response = await api.post(`/approvals/${record.approval_id}/steps/${step}/${open}`, note ? { note } : {});
        toastNotify(response.data.message, "success");
      }
    } catch (err) {
      const parsed = parseApiError(err);
      if (parsed.errors?.note) throw parsed;
      toastNotify(parsed.message, "error");
      if (![403, 404, 409, 422].includes(parsed.status)) throw parsed;
    }
    done();
  };

  const cancel = async (body) => {
    try {
      const response = await api.post(`/hr/separations/${id}/cancel`, body);
      toastNotify(response.data.message, "success");
    } catch (err) {
      const parsed = parseApiError(err);
      if (![404, 409].includes(parsed.status)) throw parsed;
      toastNotify(parsed.message, "error");
    }
    done();
  };

  const acts = [
    can.decide && { key: "approve", label: "موافقة", variant: "success" },
    can.decide && { key: "reject", label: "رفض", variant: "danger" },
    can.change_unit && { key: "unit", label: "تغيير من يتسلّم الوحدة", variant: "secondary-light" },
    can.correct && { key: "correct", label: "تصحيح", variant: "secondary-light" },
    can.cancel && { key: "cancel", label: "إلغاء إنهاء الخدمة", variant: "danger-light" },
  ].filter(Boolean);
  const said = record.company ?? record.explanation;
  const unit = unitLine(record);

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
            <SeparationBadge state={state} />
          </div>
          {acts.length > 0 && (
            <div className="d-flex flex-wrap gap-2">
              {acts.map(({ key, label, variant }) => (
                <button key={key} type="button" className={`btn btn-${variant}`} onClick={() => setOpen(key)}>
                  {label}
                </button>
              ))}
            </div>
          )}
          <Row className="g-3">
            <Field label="السبب">
              <div>{record.reason.label}</div>
              {said && (
                <div className="small text-muted text-break" style={{ whiteSpace: "pre-line" }}>
                  {said}
                </div>
              )}
            </Field>
            <Field label="آخر يوم عمل">
              <bdi dir="ltr">{record.last_day}</bdi>
              {record.days_left !== null && <div className="small text-muted">{lastDayText(record.days_left)}</div>}
            </Field>
            <Field label="المسمى الوظيفي">{employee.job_title?.name ?? dash}</Field>
            {unit && <Field label="الوحدة التي يديرها">{unit}</Field>}
            {record.note && (
              <Col xs={12}>
                <div className="text-muted fs-12 mb-1">ملاحظة</div>
                <div className="text-break" style={{ whiteSpace: "pre-line" }}>
                  {record.note}
                </div>
              </Col>
            )}
          </Row>
        </Card.Body>
      </Card>

      {handover && (
        <Panel title={state.value === CLOSED ? "ما بقي مفتوحاً يوم الإغلاق" : "ما زال مفتوحاً"}>
          <HandoverList handover={handover} />
        </Panel>
      )}

      <Panel title="ما جرى">
        <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
          {historyOf(record).map(({ key, label, at, by, text }) => (
            <li key={key}>
              <span className="fw-medium">{label}</span>
              {at && (
                <>
                  {" "}
                  <bdi dir="ltr" className="text-muted">
                    {at.length > 10 ? formatAbsolute(at) : at}
                  </bdi>
                </>
              )}
              {by && <> — {by.full_name}</>}
              {text && (
                <div className="text-break" style={{ whiteSpace: "pre-line" }}>
                  {text}
                </div>
              )}
            </li>
          ))}
        </ul>
      </Panel>

      <DecisionModal
        show={can.decide && ["approve", "reject"].includes(open)}
        mode={open === "reject" ? "reject" : "approve"}
        noteRequired={open === "reject"}
        warning={open === "approve" && record.days_left < 0 ? "مضى آخر يوم عمل: تنتهي الخدمة فور موافقتك، ويُعطَّل حسابه." : null}
        onHide={close}
        onSubmit={decide}
      />
      {open === "unit" && <ChangeUnitModal record={record} onDone={done} onHide={close} />}
      {open === "correct" && <CorrectModal record={record} onDone={done} onHide={close} />}
      {open === "cancel" && (
        <ReasonActModal
          title="إلغاء إنهاء الخدمة"
          submitLabel="إلغاء إنهاء الخدمة"
          text={`يبقى الموظف على رأس عمله.${state.value === APPROVED ? " ويُبلَّغ المدير العام ومديره المباشر." : ""}`}
          label="سبب الإلغاء"
          limits={{ min: 3, max: 500 }}
          onSubmit={cancel}
          onHide={close}
        />
      )}
    </>
  );
};

// The end of one service (design §4, §13; API doc §8.10): what HR follows and
// what المدير العام reads before deciding. The server says who may read it, and
// `can` which buttons are the reader's.
const SeparationRecord = () => {
  const { id } = useParams();
  const { permissions } = useSelector((state) => state.auth);
  const { data: record, loading, error, onRetry, refresh } = useReport(`/hr/separations/${id}`, {});
  const manages = hasPermission(permissions, "hr.separations.manage");

  return (
    <>
      <Helmet>
        <title>{TITLE}</title>
      </Helmet>
      <PageHeader
        homepage={TITLE}
        activepage={manages ? "إنهاء الخدمة" : "الاعتمادات"}
        homepage_link={`${base}${manages ? "hr/separations" : "approvals"}`}
        page={TITLE}
      />
      <StatePanel loading={loading && !record} error={error} onRetry={onRetry}>
        {record && <Record key={record.id} record={record} refresh={refresh} />}
      </StatePanel>
    </>
  );
};

export default SeparationRecord;
