import { useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Badge, Card, Form } from "react-bootstrap";
import Swal from "sweetalert2";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { toastNotify } from "../../utils";
import { parseApiError } from "../../utils/apiHelpers";
import ActModal, { FieldError } from "../tasks/ActModal";
import { myRowView, reviewProblems } from "./mineView";

// «تقييماتي» (API doc §23.15; design §5.4): the employee's own results, and
// nothing else about them. Each act redraws its row from the answer.
const ReviewModal = ({ row, onHide, onDone }) => {
  const [reason, setReason] = useState("");
  return (
    <ActModal
      title={`طلب مراجعة — ${row.quarter}`}
      submitLabel="إرسال الطلب"
      onHide={onHide}
      problems={() => {
        const problem = reviewProblems(reason);
        return problem ? { reason: problem } : {};
      }}
      onSubmit={async () => {
        const response = await api.post(`/me/evaluations/${row.id}/review-request`, { reason: reason.trim() }).catch((err) => {
          throw parseApiError(err);
        });
        toastNotify(response.data.message, "success");
        onDone(response.data.data);
      }}
    >
      {({ errors }) => (
        <>
          <p className="small text-muted">مرة واحدة لكل تقييم، حتى {row.requestUntil}.</p>
          <Form.Label htmlFor="rv-reason">السبب *</Form.Label>
          <Form.Control id="rv-reason" as="textarea" rows={4} maxLength={2000} value={reason} onChange={(e) => setReason(e.target.value)} />
          <FieldError>{errors.reason}</FieldError>
        </>
      )}
    </ActModal>
  );
};

const MyEvaluations = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(null);
  const [asking, setAsking] = useState(null);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true);
    try {
      const response = await api.get("/me/evaluations");
      if (mine !== seq.current) return;
      setRows(response.data.data || []);
      setError(null);
    } catch (err) {
      if (mine !== seq.current) return;
      setError(parseApiError(err).message);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const replace = (row) => setRows((all) => all.map((r) => (r.id === row.id ? row : r)));

  const acknowledge = async (view) => {
    const answer = await Swal.fire({
      title: "تسجيل اطلاعك؟",
      text: "تسجيل اطلاعك لا يُسقط حقك في طلب المراجعة.",
      showCancelButton: true,
      confirmButtonText: "اطّلعت",
      cancelButtonText: "تراجع",
      reverseButtons: true,
      customClass: { confirmButton: "btn btn-primary me-2", cancelButton: "btn btn-light me-2" },
      buttonsStyling: false,
    });
    if (!answer.isConfirmed) return;
    setBusy(view.id);
    try {
      const response = await api.post(`/me/evaluations/${view.id}/acknowledge`);
      toastNotify(response.data.message, "success");
      replace(response.data.data);
    } catch (err) {
      toastNotify(parseApiError(err).message, "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <Helmet>
        <title>تقييماتي</title>
      </Helmet>
      <PageHeader homepage="تقييماتي" activepage="تقييم الأداء" page="تقييماتي" />
      <StatePanel loading={loading} error={error} onRetry={load}>
        {rows.length === 0 ? (
          <Card className="custom-card">
            <Card.Body>
              <p className="text-muted text-center py-4 mb-0">لا تقييمات بعد.</p>
            </Card.Body>
          </Card>
        ) : (
          <div className="d-flex flex-column gap-3">
            {rows.map((row) => {
              const view = myRowView(row);
              return (
                <Card className="custom-card mb-0" key={row.id}>
                  <Card.Body className="d-flex flex-wrap align-items-center gap-3">
                    <div style={{ minWidth: "12rem" }}>
                      <div className="fw-semibold">{view.quarter}</div>
                      {view.outDate && (
                        <div className="small text-muted">
                          صدر في <span dir="ltr">{view.outDate}</span>
                        </div>
                      )}
                    </div>
                    <div style={{ minWidth: "10rem" }}>
                      {view.issued ? (
                        <>
                          <span className="fs-4 fw-semibold">{view.result}</span>
                          {view.band && <Badge bg="primary-transparent" text="primary" className="ms-2">{view.band}</Badge>}
                        </>
                      ) : (
                        <span className="text-muted">{view.result}</span>
                      )}
                    </div>
                    <div className="ms-auto d-flex flex-wrap align-items-center gap-2">
                      {view.reviewText && <span className="small text-muted">{view.reviewText}</span>}
                      {view.acknowledged && (
                        <span className="small text-muted">
                          اطّلعت في <span dir="ltr">{view.acknowledged}</span>
                        </span>
                      )}
                      {view.canAcknowledge && (
                        <button type="button" className="btn btn-sm btn-primary" disabled={busy === row.id} onClick={() => acknowledge(view)}>
                          اطّلعت
                        </button>
                      )}
                      {view.canRequest && (
                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setAsking(view)}>
                          طلب مراجعة <span className="small">(حتى <span dir="ltr">{view.requestUntil}</span>)</span>
                        </button>
                      )}
                    </div>
                  </Card.Body>
                </Card>
              );
            })}
          </div>
        )}
      </StatePanel>
      {asking && (
        <ReviewModal
          row={asking}
          onHide={() => setAsking(null)}
          onDone={(row) => {
            setAsking(null);
            replace(row);
          }}
        />
      )}
    </>
  );
};

export default MyEvaluations;
