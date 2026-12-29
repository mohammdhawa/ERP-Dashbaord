import { Helmet } from "react-helmet-async";
import { Badge, Card, Table } from "react-bootstrap";
import { Link, useLocation, useParams } from "react-router-dom";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import { useRecord } from "../tasks/useRecord";
import { OUTCOME_LABELS } from "./evidenceView";

const BASE = import.meta.env.BASE_URL;

// One improvement plan (API doc §23.14): who, until when, and its tasks —
// ordinary ones, opened only by whoever may open them (`can_open`).
const Plan = ({ id }) => {
  const location = useLocation();
  const { record: plan, loading, error, onRetry } = useRecord(`/performance/plans/${id}`, location.key);
  const title = plan?.employee?.full_name ? `خطة تحسين — ${plan.employee.full_name}` : "خطة تحسين";

  return (
    <>
      <Helmet>
        <title>{title}</title>
      </Helmet>
      <PageHeader homepage={title} activepage="خطط التحسين" page="الخطة" />
      <StatePanel loading={loading} error={error} onRetry={onRetry}>
        {plan && (
          <div className="d-flex flex-column gap-3">
            <Card className="custom-card mb-0">
              <Card.Body className="d-flex flex-wrap gap-4 align-items-center">
                <div>
                  <div className="fw-semibold fs-5">{plan.employee?.full_name}</div>
                  <div className="small text-muted">
                    <span dir="ltr">{plan.employee?.employee_number}</span> · {plan.unit?.name ?? "—"} · {plan.cycle?.label}
                  </div>
                </div>
                <div>
                  <div className="text-muted small">المدة</div>
                  من <span dir="ltr">{plan.opened_on}</span> حتى <span dir="ltr">{plan.ends_on}</span>
                </div>
                <Badge bg="primary-transparent" text="primary">
                  {plan.status?.label}
                </Badge>
                {plan.can_add_task && (
                  <Link to={`${BASE}performance/plans/${plan.id}/task`} className="btn btn-primary ms-auto">
                    إضافة مهمة
                  </Link>
                )}
              </Card.Body>
            </Card>
            <Card className="custom-card mb-0">
              <Card.Header>
                <Card.Title className="mb-0">المهام ({plan.tasks.length})</Card.Title>
              </Card.Header>
              <Card.Body>
                {plan.tasks.length === 0 ? (
                  <p className="text-muted text-center py-4 mb-0">لا مهام في هذه الخطة بعد.</p>
                ) : (
                  <Table responsive className="align-middle mb-0">
                    <thead>
                      <tr>
                        <th>المهمة</th>
                        <th>الموعد</th>
                        <th>الحالة</th>
                        <th>النتيجة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {plan.tasks.map((task) => (
                        <tr key={task.id}>
                          <td>{task.can_open ? <Link to={`${BASE}tasks/${task.id}`}>{task.title}</Link> : task.title}</td>
                          <td dir="ltr" className="text-nowrap">{task.due_date}</td>
                          <td>{task.status_label}</td>
                          <td>{OUTCOME_LABELS[task.outcome] ?? task.outcome}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </Card.Body>
            </Card>
          </div>
        )}
      </StatePanel>
    </>
  );
};

const PlanPage = () => {
  const { id } = useParams();
  return <Plan key={id} id={id} />;
};

export default PlanPage;
