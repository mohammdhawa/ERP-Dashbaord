import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Badge, Card, Table } from "react-bootstrap";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Swal from "sweetalert2";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { confirmDestructive } from "../../utils";
import { confirmOptions } from "../../utils/confirmOptions";
import { CYCLE_STATUS } from "../../data/performanceEnums";
import { useRecord } from "../tasks/useRecord";
import CycleFormModal from "./CycleFormModal";
import CycleProgress from "./CycleProgress";
import ExtendModal from "./ExtendModal";
import Readiness from "./Readiness";
import { isChangeable, unitsText } from "./cycleView";

const BASE = import.meta.env.BASE_URL;

// A cycle's page (API doc §23.1–§23.3): while open, what to settle and the
// start; once entry has started, the deadline, progress by إدارة (counts
// only) and its extensions.
const CyclePage = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { record: cycle, loading, error, onRetry, busy, act, reread } = useRecord(`/performance/cycles/${id}`, location.key);
  const [editing, setEditing] = useState(false);
  const [extending, setExtending] = useState(false);
  const [starting, setStarting] = useState(false);

  const start = async (question) => {
    const answer = await Swal.fire(confirmOptions({ action: "بدء الإدخال", text: question, confirmButtonText: "ابدأ" }));
    if (!answer.isConfirmed) return;
    setStarting(true);
    await act(() => api.post(`/performance/cycles/${id}/start`));
    setStarting(false);
  };

  const remove = async () => {
    if (!(await confirmDestructive({ action: "حذف الدورة", subject: cycle.label, text: "يمكن فتح الربع من جديد بعد الحذف." }))) return;
    if (await act(() => api.delete(`/performance/cycles/${id}`))) navigate(`${BASE}performance/cycles`);
  };

  return (
    <>
      <Helmet>
        <title>{cycle?.label ?? "دورة التقييم"}</title>
      </Helmet>
      <PageHeader homepage={cycle?.label ?? "دورة التقييم"} activepage="الدورات" page={cycle?.label ?? "دورة التقييم"}>
        {cycle && isChangeable(cycle) && (
          <div className="d-flex gap-2">
            <button type="button" className="btn btn-light" onClick={() => setEditing(true)} disabled={busy}>
              تعديل الوحدات
            </button>
            <button type="button" className="btn btn-danger-light" onClick={remove} disabled={busy}>
              حذف
            </button>
          </div>
        )}
      </PageHeader>
      <StatePanel loading={loading} error={error} onRetry={onRetry}>
        {cycle && (
          <div className="d-flex flex-column gap-3">
            <Card className="custom-card mb-0">
              <Card.Body className="d-flex flex-wrap gap-4 align-items-center">
                <div>
                  <div className="text-muted small">الوحدات</div>
                  <div>{unitsText(cycle)}</div>
                </div>
                <div>
                  <div className="text-muted small">الربع</div>
                  <div dir="ltr">
                    {cycle.starts_on} — {cycle.ends_on}
                  </div>
                </div>
                <div>
                  <div className="text-muted small">الحالة</div>
                  <Badge bg="primary-transparent" text="primary">
                    {cycle.status_label}
                  </Badge>
                </div>
                {cycle.entry_due_on && (
                  <div>
                    <div className="text-muted small">مهلة الإدخال</div>
                    <div dir="ltr">{cycle.entry_due_on}</div>
                  </div>
                )}
              </Card.Body>
            </Card>

            {cycle.status === CYCLE_STATUS.OPEN && (
              <Card className="custom-card mb-0">
                <Card.Body>
                  <Readiness cycle={cycle} onStart={start} starting={starting} />
                </Card.Body>
              </Card>
            )}

            {cycle.progress && (
              <Card className="custom-card mb-0">
                <Card.Header className="d-flex align-items-center">
                  <Card.Title className="mb-0">سير الإدخال</Card.Title>
                  {cycle.status === CYCLE_STATUS.ENTRY && (
                    <button type="button" className="btn btn-sm btn-outline-primary ms-auto" onClick={() => setExtending(true)} disabled={busy}>
                      تمديد المهلة
                    </button>
                  )}
                </Card.Header>
                <Card.Body>
                  <CycleProgress progress={cycle.progress} />
                </Card.Body>
              </Card>
            )}

            {cycle.extensions?.length > 0 && (
              <Card className="custom-card mb-0">
                <Card.Header>
                  <Card.Title className="mb-0">التمديدات</Card.Title>
                </Card.Header>
                <Card.Body>
                  <Table size="sm" responsive className="align-middle mb-0">
                    <thead>
                      <tr>
                        <th>الإدارة</th>
                        <th>حتى</th>
                        <th>السبب</th>
                        <th>في</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cycle.extensions.map((extension) => (
                        <tr key={extension.id}>
                          <td>{extension.division?.name ?? "كل الإدارات"}</td>
                          <td dir="ltr">{extension.due_on}</td>
                          <td style={{ whiteSpace: "pre-wrap" }}>{extension.reason}</td>
                          <td dir="ltr">{extension.created_at?.slice(0, 10)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </Card.Body>
              </Card>
            )}
          </div>
        )}
      </StatePanel>
      <CycleFormModal
        show={editing}
        cycle={cycle}
        onClose={() => setEditing(false)}
        onSaved={() => {
          setEditing(false);
          reread();
        }}
      />
      {extending && cycle && <ExtendModal cycle={cycle} act={act} onHide={() => setExtending(false)} />}
    </>
  );
};

export default CyclePage;
