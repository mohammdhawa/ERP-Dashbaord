import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Badge, Card } from "react-bootstrap";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { confirmDestructive } from "../../utils";
import { useRecord } from "../tasks/useRecord";
import { CriterionEvidence } from "./CriterionRow";
import DecideReviewModal from "./DecideReviewModal";
import EvaluationDetail from "./EvaluationDetail";
import NoteList from "./NoteList";
import { ReasonActModal, ReturnModal } from "./RouteActModals";
import { afterAct, evidenceOf, movedLines, partLines, passQuestion, refusalOf, sectionsOf } from "./evaluationView";
import { resultText } from "./listQuery";
import { decidedLines } from "./reviewDecision";

const BASE = import.meta.env.BASE_URL;
const DECIDING = 1;
const day = (iso) => iso?.slice(0, 10) ?? "—";

const Section = ({ title, children }) => (
  <Card className="custom-card mb-0">
    <Card.Header>
      <Card.Title className="mb-0">{title}</Card.Title>
    </Card.Header>
    <Card.Body>{children}</Card.Body>
  </Card>
);

const Evidence = ({ criterion }) => {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" className="btn btn-link btn-sm p-0" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        {criterion.code} {criterion.label}
      </button>
      {open && <CriterionEvidence criterion={criterion} />}
    </div>
  );
};

const ReviewRequest = ({ evaluation }) => {
  const request = evaluation.review_request;
  const lines = decidedLines(evaluation);
  const deciding = request.state === DECIDING;
  return (
    <Section title={`طلب المراجعة — ${request.state_label}`}>
      <div className="small text-muted">
        طلبه الموظف في <span dir="ltr">{day(request.requested_at)}</span>
      </div>
      <div style={{ whiteSpace: "pre-wrap" }}>{request.reason}</div>
      {request.sent_back_note && (
        <div className={deciding ? "alert alert-warning mt-3 mb-0" : "small text-muted mt-3"} style={{ whiteSpace: "pre-wrap" }}>
          أُعيد للقرار: {request.sent_back_note}
        </div>
      )}
      {request.decided_at && (
        <div className="mt-3">
          <div className="fw-semibold">
            {deciding ? "القرار السابق: " : "القرار: "}
            {request.changed ? "تغيير الدرجات" : "تأييد النتيجة"} — {resultText(request)}
          </div>
          <div className="small text-muted">
            {request.decided_by?.full_name ?? "—"} · <span dir="ltr">{day(request.decided_at)}</span>
          </div>
          <div style={{ whiteSpace: "pre-wrap" }}>{request.decision_reason}</div>
          {lines.length > 0 && (
            <ul className="small mt-2 mb-0">
              {lines.map((line) => (
                <li key={line.key}>
                  {line.code} {line.label} ({line.part}): من {line.was} إلى {line.score} —{" "}
                  <span style={{ whiteSpace: "pre-wrap" }}>{line.reason}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Section>
  );
};

// One evaluation (API doc §23.12; design §5.6), cut by the server to its
// reader. Its buttons come from `can` and nothing else. Acts answer with a
// status, so the page reads again after each; when that is refused, the act
// ended the reader's access (a reviewer who passed it on), and they go back to
// where they came from.
const Evaluation = ({ id }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const url = `/performance/evaluations/${id}`;
  const { record: evaluation, loading, error, errorStatus, onRetry, busy, act } = useRecord(url, location.key, {
    rereads: afterAct,
    refusal: refusalOf,
  });
  const [open, setOpen] = useState(null);
  const [own, setOwn] = useState("asking");

  // One's own is refused here whatever one holds: it is read in «تقييماتي».
  // `review_decided` goes to the employee and their manager alike.
  useEffect(() => {
    if (errorStatus !== 403) return undefined;
    let gone = false;
    api
      .get(`/me/evaluations/${id}`)
      .then(() => !gone && navigate(`${BASE}performance/mine`, { replace: true }))
      .catch(() => !gone && setOwn("no"));
    return () => {
      gone = true;
    };
  }, [errorStatus, id, navigate]);

  const run = async (request, options) => {
    const done = await act(request, options);
    setOpen(null);
    if (done === "left") navigate(`${BASE}${location.state?.from || "performance/awaiting"}`, { replace: true });
  };
  const post = (path) => (body) => run(() => api.post(`${url}/${path}`, body), { inModal: true });

  const name = evaluation?.employee?.full_name ?? "";
  const can = evaluation?.can ?? {};
  const hide = () => setOpen(null);

  const pass = async () => {
    if (can.pass_needs_reason) {
      setOpen("pass");
      return;
    }
    if (await confirmDestructive({ action: "اعتماد الخطوة", subject: name, ...passQuestion(evaluation) })) {
      run(() => api.post(`${url}/pass`));
    }
  };

  const confirmReview = async () => {
    const request = evaluation.review_request;
    const text = request.changed
      ? `تصبح النتيجة ${resultText(request)} وتُبلَّغ للموظف.`
      : `تبقى النتيجة ${resultText(request)} ويُبلَّغ الموظف بإغلاق طلبه.`;
    if (await confirmDestructive({ action: "تأكيد القرار", subject: name, text, confirmButtonText: "تأكيد" })) {
      run(() => api.post(`${url}/review-request/confirm`));
    }
  };

  const moved = evaluation ? movedLines(evaluation) : [];
  const evidence = evaluation ? evidenceOf(evaluation) : [];
  const sections = evaluation ? sectionsOf(evaluation) : [];
  const title = name || "التقييم";
  const checking = errorStatus === 403 && own === "asking";

  return (
    <>
      <Helmet>
        <title>{title}</title>
      </Helmet>
      <PageHeader homepage={title} activepage="تقييم الأداء" page="التقييم" />
      <StatePanel loading={loading || checking} error={error} onRetry={onRetry}>
        {evaluation && (
          <div className="d-flex flex-column gap-3">
            <Card className="custom-card mb-0">
              <Card.Body className="d-flex flex-wrap gap-3 align-items-center">
                <div>
                  <div className="fw-semibold fs-5">{name}</div>
                  <div className="small text-muted">
                    <span dir="ltr">{evaluation.employee?.employee_number}</span> · {evaluation.cycle?.label}
                  </div>
                </div>
                <Badge bg="primary-transparent" text="primary">
                  {evaluation.status_label}
                </Badge>
                {evaluation.not_issued_reason && <span className="text-muted">{evaluation.not_issued_reason.label}</span>}
                <div className="d-flex flex-wrap gap-2 ms-auto">
                  {can.pass && (
                    <button type="button" className="btn btn-success" disabled={busy} onClick={pass}>
                      اعتماد الخطوة
                    </button>
                  )}
                  {can.return && (
                    <button type="button" className="btn btn-outline-danger" disabled={busy} onClick={() => setOpen("return")}>
                      إعادة…
                    </button>
                  )}
                  {can.decide_review && (
                    <button type="button" className="btn btn-primary" disabled={busy} onClick={() => setOpen("decide")}>
                      قرار طلب المراجعة…
                    </button>
                  )}
                  {can.confirm_review && (
                    <>
                      <button type="button" className="btn btn-success" disabled={busy} onClick={confirmReview}>
                        تأكيد القرار
                      </button>
                      <button type="button" className="btn btn-outline-danger" disabled={busy} onClick={() => setOpen("send-back")}>
                        إعادة الطلب…
                      </button>
                    </>
                  )}
                  {can.reopen && (
                    <button type="button" className="btn btn-outline-primary" disabled={busy} onClick={() => setOpen("reopen")}>
                      إعادة فتح…
                    </button>
                  )}
                </div>
              </Card.Body>
            </Card>

            {evaluation.withheld && (
              <Section title="يُدخَل الآن">
                <ul className="mb-0">
                  {partLines(evaluation).map((part) => (
                    <li key={part.key}>
                      {part.label}: {part.text}
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {evaluation.review_request && <ReviewRequest evaluation={evaluation} />}

            {moved.length > 0 && (
              <Section title="تغيّر المقترح منذ الإدخال">
                <ul className="mb-0">
                  {moved.map((row) => (
                    <li key={row.criterion}>
                      {row.code} {row.label}: كان {row.was}، وهو اليوم {row.now}
                      {row.summary && <span className="text-muted"> ({row.summary})</span>}
                    </li>
                  ))}
                </ul>
                <div className="small text-muted mt-2">تبقى الدرجات كما أُدخلت ما لم يُعَد الجزء.</div>
              </Section>
            )}

            {sections.map((section) => (
              <EvaluationDetail key={section.key} title={section.title} detail={section.detail} approvedAt={section.approvedAt} />
            ))}

            {!evaluation.withheld && (
              <>
                {evidence.length > 0 && (
                  <Section title="الأدلة">
                    <div className="d-flex flex-column gap-2">
                      {evidence.map((criterion) => (
                        <Evidence key={criterion.criterion} criterion={criterion} />
                      ))}
                    </div>
                  </Section>
                )}
                <Section title={`ملاحظات الربع (${evaluation.notes?.length ?? 0})`}>
                  <NoteList notes={evaluation.notes ?? []} />
                </Section>
                <Section title="السجل">
                  {evaluation.history?.length ? (
                    <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
                      {evaluation.history.map((event, i) => (
                        <li key={i}>
                          <span className="fw-semibold">{event.label}</span>
                          <span className="small text-muted">
                            {" "}
                            · {event.by?.full_name ?? "النظام"} · <span dir="ltr">{day(event.at)}</span>
                          </span>
                          {event.reason && <div style={{ whiteSpace: "pre-wrap" }}>{event.reason}</div>}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted small mb-0">لا شيء بعد.</p>
                  )}
                </Section>
              </>
            )}
          </div>
        )}
      </StatePanel>

      {evaluation && open === "pass" && (
        <ReasonActModal
          title="تمرير مراجعة متأخرة"
          submitLabel="تمرير"
          text="تأخرت مراجعة المدير الأعلى. ينتقل التقييم إلى تحقق الموارد البشرية."
          onSubmit={post("pass")}
          onHide={hide}
        />
      )}
      {evaluation && open === "return" && <ReturnModal evaluation={evaluation} onSubmit={post("return")} onHide={hide} />}
      {evaluation && open === "reopen" && (
        <ReasonActModal
          title="إعادة فتح التقييم"
          submitLabel="إعادة الفتح"
          text={
            evaluation.published
              ? "يمرّ التقييم بكل الخطوات من جديد. تبقى النتيجة المعتمدة حتى تصدر الجديدة."
              : "يمرّ التقييم بكل الخطوات من جديد."
          }
          onSubmit={post("reopen")}
          onHide={hide}
        />
      )}
      {evaluation && open === "decide" && (
        <DecideReviewModal evaluation={evaluation} onSubmit={post("review-request/decide")} onHide={hide} />
      )}
      {evaluation && open === "send-back" && (
        <ReasonActModal
          title="إعادة الطلب للقرار"
          submitLabel="إعادة الطلب"
          label="الملاحظة"
          field="note"
          onSubmit={post("review-request/send-back")}
          onHide={hide}
        />
      )}
    </>
  );
};

// Another evaluation is another page.
const EvaluationPage = () => {
  const { id } = useParams();
  return <Evaluation key={id} id={id} />;
};

export default EvaluationPage;
