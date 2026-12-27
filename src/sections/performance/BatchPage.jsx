import { Helmet } from "react-helmet-async";
import { Badge, Card, Table } from "react-bootstrap";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { confirmDestructive } from "../../utils";
import { useRecord } from "../tasks/useRecord";
import { approvalQuestion, bandRows, canApprove, readyText } from "./batchView";
import { refusalOf } from "./evaluationView";
import { resultText } from "./listQuery";

const BASE = import.meta.env.BASE_URL;
// Approving empties the batch: the page leaves for the list either way.
const LEAVES = () => "leave";

// One إدارة's batch (API doc §23.13; design §5.7). It is approved as it was
// shown: the `stamp` goes with it, and a batch that changed meanwhile is read
// again and asked about anew.
const Batch = ({ cycle, division }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const url = `/performance/cycles/${cycle}/batches/${division}`;
  const { record: batch, loading, error, onRetry, busy, act } = useRecord(url, location.key, {
    rereads: LEAVES,
    refusal: refusalOf,
  });

  const approve = async () => {
    const ok = await confirmDestructive({
      action: "اعتماد الدفعة",
      subject: batch.division.name,
      text: approvalQuestion(batch),
      confirmButtonText: "اعتماد",
    });
    if (ok && (await act(() => api.post(`${url}/approve`, { stamp: batch.stamp })))) {
      navigate(`${BASE}performance/batches`, { replace: true });
    }
  };

  const title = batch ? `${batch.division.name} — ${batch.cycle.label}` : "الدفعة";
  const state = { from: `performance/batches/${cycle}/${division}` };
  const target = (row) => `${BASE}performance/evaluations/${row.id}`;

  return (
    <>
      <Helmet>
        <title>{title}</title>
      </Helmet>
      <PageHeader homepage={title} activepage="الدفعات" page="الدفعة" />
      <StatePanel loading={loading} error={error} onRetry={onRetry}>
        {batch && (
          <div className="d-flex flex-column gap-3">
            <Card className="custom-card mb-0">
              <Card.Body className="d-flex flex-wrap gap-3 align-items-center">
                <Badge bg={canApprove(batch) ? "success-transparent" : "light"} text={canApprove(batch) ? "success" : "dark"}>
                  {readyText(batch)}
                </Badge>
                <span>بانتظار الاعتماد: {batch.waiting}</span>
                {batch.supplementary > 0 && <span className="text-muted">منها تكميلية: {batch.supplementary}</span>}
                <button type="button" className="btn btn-success ms-auto" disabled={busy || !canApprove(batch)} onClick={approve}>
                  اعتماد الدفعة
                </button>
              </Card.Body>
            </Card>

            <Card className="custom-card mb-0">
              <Card.Header>
                <Card.Title className="mb-0">التقديرات</Card.Title>
              </Card.Header>
              <Card.Body>
                <Table size="sm" responsive className="mb-0" style={{ maxWidth: "30rem" }}>
                  <thead>
                    <tr>
                      <th>التقدير</th>
                      <th>هذا الربع</th>
                      <th>الربع السابق</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bandRows(batch).map((row) => (
                      <tr key={row.band}>
                        <td>{row.label}</td>
                        <td>{row.now}</td>
                        <td>{row.before}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>

            <Card className="custom-card mb-0">
              <Card.Body>
                {batch.evaluations.length === 0 ? (
                  <p className="text-muted text-center py-4 mb-0">لا تقييمات بانتظار الاعتماد في هذه الإدارة.</p>
                ) : (
                  <>
                    <p className="text-muted small">لإخراج تقييم من الدفعة: افتحه ثم أعِده، واعتمد الباقي.</p>
                    <Table responsive hover className="align-middle mb-0">
                      <thead>
                        <tr>
                          <th>الموظف</th>
                          <th>الوحدة</th>
                          <th>النتيجة</th>
                          <th>الربع السابق</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {batch.evaluations.map((row) => (
                          <tr key={row.id} role="button" onClick={() => navigate(target(row), { state })}>
                            <td>
                              <Link to={target(row)} state={state} onClick={(e) => e.stopPropagation()}>
                                {row.employee?.full_name}
                              </Link>
                              <div className="small text-muted" dir="ltr">
                                {row.employee?.employee_number}
                              </div>
                            </td>
                            <td>{row.unit?.name ?? "—"}</td>
                            <td>{resultText(row)}</td>
                            <td>{row.previous_result ?? "—"}</td>
                            <td>
                              <div className="d-flex gap-1 flex-wrap">
                                {!row.will_be_issued && <Badge bg="warning-transparent" text="warning">لن يصدر</Badge>}
                                {row.supplementary && <Badge bg="info-transparent" text="info">تكميلية</Badge>}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </>
                )}
              </Card.Body>
            </Card>
          </div>
        )}
      </StatePanel>
    </>
  );
};

const BatchPage = () => {
  const { cycle, division } = useParams();
  return <Batch key={`${cycle}-${division}`} cycle={cycle} division={division} />;
};

export default BatchPage;
