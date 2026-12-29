import { Card, Table } from "react-bootstrap";
import { sideText } from "./evaluationView";
import { resultText } from "./listQuery";

const Side = ({ side }) => (
  <>
    <div className="fw-semibold">{sideText(side)}</div>
    {side?.reason && (
      <div className="small" style={{ whiteSpace: "pre-wrap" }}>
        {side.reason}
      </div>
    )}
    {side?.entered_by && <div className="small text-muted">أدخله {side.entered_by.full_name}</div>}
  </>
);

const Fact = ({ label, children }) => (
  <div>
    <div className="text-muted small">{label}</div>
    <div>{children}</div>
  </div>
);

// An evaluation in full (API doc §23.12): the work on the route, or a version
// as it was approved — the same shape. What a part has not submitted is «—».
const EvaluationDetail = ({ title, detail, approvedAt = null }) => (
  <Card className="custom-card mb-0">
    <Card.Header>
      <Card.Title className="mb-0">{title}</Card.Title>
    </Card.Header>
    <Card.Body className="d-flex flex-column gap-3">
      <div className="d-flex flex-wrap gap-4">
        <Fact label="النتيجة">
          <span className="fw-semibold">{resultText(detail)}</span>
        </Fact>
        {approvedAt && (
          <Fact label="اعتُمدت في">
            <span dir="ltr">{approvedAt}</span>
          </Fact>
        )}
        <Fact label="الوحدة">{detail.unit?.name ?? "—"}</Fact>
        <Fact label="المسمى الوظيفي">{detail.job_title?.name ?? "—"}</Fact>
        <Fact label="المقيّم">{detail.evaluator?.full_name ?? "—"}</Fact>
        <Fact label="أيام الدوام المقررة">{detail.scheduled_days ?? "—"}</Fact>
        <Fact label="أيام الإجازة">{detail.leave_days ?? "—"}</Fact>
      </div>
      <Table responsive className="align-top mb-0">
        <thead>
          <tr>
            <th>المعيار</th>
            <th>الوزن</th>
            <th>المدير</th>
            <th>الموارد البشرية</th>
          </tr>
        </thead>
        <tbody>
          {(detail.criteria ?? []).map((row) => (
            <tr key={row.criterion}>
              <td>
                {row.code} {row.label}
              </td>
              <td>{row.weight}</td>
              <td>
                <Side side={row.manager} />
              </td>
              <td>
                <Side side={row.hr} />
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
      {detail.training_need && (
        <Fact label="الاحتياج التدريبي">
          <span style={{ whiteSpace: "pre-wrap" }}>{detail.training_need}</span>
        </Fact>
      )}
    </Card.Body>
  </Card>
);

export default EvaluationDetail;
