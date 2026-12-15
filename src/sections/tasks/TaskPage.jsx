import { Fragment, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Col, Row } from "react-bootstrap";
import { useSelector } from "react-redux";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { confirmDestructive } from "../../utils";
import { formatAbsolute } from "../system/auditFormat";
import { DecideExtensionModal, EditTaskModal, ExtensionModal, ReasonModal, SubmitTaskModal } from "./TaskActModals";
import TaskCollaborators from "./TaskCollaborators";
import TaskComments from "./TaskComments";
import TaskFiles from "./TaskFiles";
import { TaskExtensions, TaskSubmissions, TaskTimeline } from "./TaskHistory";
import { reviewHint } from "./taskActs";
import { DueDate, PriorityBadge, StatusBadge, TimelinessBadge } from "./taskRowColumns";
import { personName } from "./taskView";
import { useRecord } from "./useRecord";

const base = import.meta.env.BASE_URL;
const MULTIPART = { headers: { "Content-Type": "multipart/form-data" } };
const PENDING = 1;

const Fact = ({ label, children }) => (
  <Col sm={6}>
    <div className="text-muted small">{label}</div>
    <div>{children}</div>
  </Col>
);

// A task's page (§22.4): its facts, files, submissions, extensions, people,
// thread and log, with exactly the buttons the server's `abilities` allow.
// Opening it as the assignee marks it seen, on the server.
const TaskScreen = ({ id }) => {
  const navigate = useNavigate();
  const location = useLocation();
  // A series is open to its assigner and the managers above; the assignee sees
  // its occurrences only, so for them it is a name, not a link.
  const managesUnit = useSelector((state) => state.documentAbilities.data?.creates_documents === true);

  const url = `/tasks/${id}`;
  const { record: task, loading, error, onRetry, busy, act, reread } = useRecord(url, location.key);
  const [open, setOpen] = useState(null);
  // The extension being decided, as it was when its window opened: a refusal
  // re-reads the task, which may no longer have it pending, and the window must
  // stay to say why.
  const [deciding, setDeciding] = useState(null);

  // From a window: closes it, unless the refusal is the user's to correct.
  const actInModal = async (request) => {
    await act(request, { inModal: true });
    setOpen(null);
  };

  const can = task?.abilities ?? {};
  const submission = task?.submissions?.at(-1);
  const extension = task?.extensions?.find((e) => e.status?.value === PENDING);
  const hint = reviewHint(task);
  const decide = (how) => {
    setDeciding(extension);
    setOpen(how);
  };

  const accept = async () => {
    const ok = await confirmDestructive({
      action: "قبول المهمة",
      subject: task.title,
      text: "لا تُفتح المهمة بعد اعتمادها.",
      confirmButtonText: "قبول",
    });
    if (ok) act(() => api.post(`${url}/submissions/${submission.id}/accept`));
  };

  const remove = async () => {
    const ok = await confirmDestructive({
      action: "حذف المهمة",
      subject: task.title,
      text: "لم يطّلع عليها المنفّذ بعد. لن تظهر في أي قائمة.",
    });
    if (ok && (await act(() => api.delete(url)))) {
      navigate(`${base}${location.state?.from || "tasks/list/assigned"}`, { replace: true });
    }
  };

  const title = task?.title || "المهمة";
  const hide = () => setOpen(null);

  return (
    <Fragment>
      <Helmet>
        <title>{`الراقي ERP | ${title}`}</title>
      </Helmet>
      <PageHeader homepage="المهام" activepage="المهام" page={title} />

      <StatePanel loading={loading} error={error} onRetry={onRetry}>
        {task && (
          <Row>
            <Col xl={7}>
              <Card className="custom-card">
                <Card.Body className="d-flex flex-column gap-3">
                  <div className="d-flex align-items-start justify-content-between gap-2">
                    <h5 className="mb-0 text-break">{task.title}</h5>
                    <StatusBadge status={task.status} />
                  </div>

                  {hint && <div className="alert alert-warning mb-0">{hint}</div>}
                  {task.locked_at && (
                    <div className="alert alert-secondary mb-0">اعتُمد تقييم فترة هذه المهمة: نتيجتها ثابتة.</div>
                  )}

                  <div className="d-flex flex-wrap gap-2">
                    {can.can_start && (
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={busy}
                        onClick={() => act(() => api.post(`${url}/start`))}
                      >
                        بدء
                      </button>
                    )}
                    {can.can_submit && (
                      <button type="button" className="btn btn-success" disabled={busy} onClick={() => setOpen("submit")}>
                        رفع للمراجعة
                      </button>
                    )}
                    {can.can_request_extension && (
                      <button
                        type="button"
                        className="btn btn-outline-primary"
                        disabled={busy}
                        onClick={() => setOpen("extension")}
                      >
                        طلب تمديد
                      </button>
                    )}
                    {can.can_review && submission && (
                      <>
                        <button type="button" className="btn btn-success" disabled={busy} onClick={accept}>
                          قبول
                        </button>
                        <button type="button" className="btn btn-warning" disabled={busy} onClick={() => setOpen("return")}>
                          إعادة
                        </button>
                      </>
                    )}
                    {can.can_decide_extension && extension && (
                      <>
                        <button type="button" className="btn btn-success" disabled={busy} onClick={() => decide("approve")}>
                          الموافقة على التمديد
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-danger"
                          disabled={busy}
                          onClick={() => decide("reject")}
                        >
                          رفض التمديد
                        </button>
                      </>
                    )}
                    {can.can_edit && (
                      <button type="button" className="btn btn-light" disabled={busy} onClick={() => setOpen("edit")}>
                        تعديل
                      </button>
                    )}
                    {can.can_cancel && (
                      <button
                        type="button"
                        className="btn btn-outline-danger"
                        disabled={busy}
                        onClick={() => setOpen("cancel")}
                      >
                        إلغاء المهمة
                      </button>
                    )}
                    {can.can_delete && (
                      <button type="button" className="btn btn-outline-danger" disabled={busy} onClick={remove}>
                        حذف
                      </button>
                    )}
                  </div>

                  <Row className="g-3">
                    <Fact label="الموعد">
                      <DueDate row={task} />
                      {task.original_due_date !== task.due_date && (
                        <small className="text-muted">
                          الموعد الأصلي: <span dir="ltr">{task.original_due_date}</span>
                        </small>
                      )}
                    </Fact>
                    <Fact label="التزام الموعد">
                      <TimelinessBadge value={task.timeliness} />
                    </Fact>
                    <Fact label="المنفّذ">{personName(task.assignee)}</Fact>
                    <Fact label="المُسند">{personName(task.assigner)}</Fact>
                    <Fact label="المراجِع">{personName(task.reviewer)}</Fact>
                    <Fact label="الوحدة">{task.department?.name ?? "—"}</Fact>
                    <Fact label="الأولوية">
                      <PriorityBadge priority={task.priority} always />
                    </Fact>
                    <Fact label="مرفق عند الرفع">{task.requires_attachment ? "مطلوب" : "غير مطلوب"}</Fact>
                    {task.series && (
                      <Fact label="من مهمة متكررة">
                        {managesUnit ? (
                          <Link to={`${base}tasks/series/${task.series.id}`}>{task.series.title}</Link>
                        ) : (
                          task.series.title
                        )}
                        <small className="text-muted"> ({task.series.frequency.label})</small>
                      </Fact>
                    )}
                    {task.done_on && (
                      <Fact label="أُنجزت في">
                        <span dir="ltr">{task.done_on}</span>
                      </Fact>
                    )}
                    {task.cancelled_at && (
                      <Fact label="أُلغيت في">
                        <span dir="ltr">{formatAbsolute(task.cancelled_at)}</span>
                        <div style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{task.cancellation_reason}</div>
                      </Fact>
                    )}
                  </Row>

                  {task.description && (
                    <div>
                      <h6 className="mb-2">الوصف</h6>
                      <p className="mb-0" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                        {task.description}
                      </p>
                    </div>
                  )}

                  {task.attachments?.length > 0 && (
                    <div>
                      <h6 className="mb-2">المرفقات</h6>
                      <TaskFiles files={task.attachments} />
                    </div>
                  )}

                  <TaskSubmissions submissions={task.submissions} />
                  <TaskExtensions extensions={task.extensions} />
                </Card.Body>
              </Card>
            </Col>
            <Col xl={5}>
              <Card className="custom-card">
                <Card.Body>
                  <TaskComments
                    taskId={id}
                    visit={location.key}
                    canComment={can.can_comment === true}
                    onRefused={reread}
                  />
                </Card.Body>
              </Card>
              <Card className="custom-card">
                <Card.Body className="d-flex flex-column gap-3">
                  <TaskCollaborators task={task} act={act} />
                  <TaskTimeline events={task.events} />
                </Card.Body>
              </Card>
            </Col>
          </Row>
        )}
      </StatePanel>

      {task && open === "submit" && (
        <SubmitTaskModal
          task={task}
          onHide={hide}
          onSubmit={(form) => actInModal(() => api.post(`${url}/submissions`, form, MULTIPART))}
        />
      )}
      {task && open === "extension" && (
        <ExtensionModal task={task} onHide={hide} onSubmit={(body) => actInModal(() => api.post(`${url}/extensions`, body))} />
      )}
      {task && open === "return" && submission && (
        <ReasonModal
          title="إعادة المهمة"
          text="تعود المهمة إلى المنفّذ ليكملها، ويقرأ السبب."
          submitLabel="إعادة"
          variant="warning"
          onHide={hide}
          onSubmit={(body) => actInModal(() => api.post(`${url}/submissions/${submission.id}/return`, body))}
        />
      )}
      {task && (open === "approve" || open === "reject") && deciding && (
        <DecideExtensionModal
          key={open}
          extension={deciding}
          approve={open === "approve"}
          onHide={hide}
          onSubmit={(body) => actInModal(() => api.post(`${url}/extensions/${deciding.id}/${open}`, body))}
        />
      )}
      {task && open === "edit" && (
        <EditTaskModal task={task} onHide={hide} onSubmit={(patch) => actInModal(() => api.patch(url, patch))} />
      )}
      {task && open === "cancel" && (
        <ReasonModal
          title="إلغاء المهمة"
          text="لا تُحتسب المهمة الملغاة على أحد، ويُبلَّغ المنفّذ والمتعاونون بالسبب."
          submitLabel="إلغاء المهمة"
          onHide={hide}
          onSubmit={(body) => actInModal(() => api.post(`${url}/cancel`, body))}
        />
      )}
    </Fragment>
  );
};

// Keyed by the task: following a notification from one task to another starts
// over, so no half-typed window or late answer crosses between them.
const TaskPage = () => {
  const { id } = useParams();
  return <TaskScreen key={id} id={id} />;
};

export default TaskPage;
