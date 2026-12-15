import { formatAbsolute } from "../system/auditFormat";
import TaskFiles from "./TaskFiles";
import { eventText } from "./taskActs";
import { personName } from "./taskView";

const OUTCOME_BADGE = { 1: "bg-success-transparent", 2: "bg-warning-transparent" };
const EXTENSION_BADGE = {
  1: "bg-warning-transparent",
  2: "bg-success-transparent",
  3: "bg-danger-transparent",
  4: "bg-secondary-transparent",
};
const typed = { whiteSpace: "pre-wrap", overflowWrap: "anywhere" };

const Decision = ({ by, at }) =>
  at ? (
    <small className="text-muted">
      {by ? personName(by) : "النظام"} · <span dir="ltr">{formatAbsolute(at)}</span>
    </small>
  ) : null;

// Each time the work was handed in, the latest first.
export const TaskSubmissions = ({ submissions }) => {
  if (!submissions?.length) return null;
  return (
    <div>
      <h6 className="mb-2">مرات الرفع</h6>
      <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
        {[...submissions].reverse().map((s) => (
          <li key={s.id} className="border rounded p-2 d-flex flex-column gap-1">
            <div className="d-flex flex-wrap justify-content-between gap-2">
              <span dir="ltr" className="small text-muted">
                {formatAbsolute(s.submitted_at)}
              </span>
              <span className={`badge ${OUTCOME_BADGE[s.outcome?.value] || "bg-light text-muted"}`}>
                {s.outcome?.label ?? "بانتظار المراجعة"}
              </span>
            </div>
            {s.note && <div style={typed}>{s.note}</div>}
            <TaskFiles files={s.attachments} />
            {s.return_reason && (
              <div className="small" style={typed}>
                <span className="text-muted">سبب الإعادة: </span>
                {s.return_reason}
              </div>
            )}
            <Decision by={s.decided_by} at={s.decided_at} />
          </li>
        ))}
      </ul>
    </div>
  );
};

export const TaskExtensions = ({ extensions }) => {
  if (!extensions?.length) return null;
  return (
    <div>
      <h6 className="mb-2">طلبات التمديد</h6>
      <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
        {[...extensions].reverse().map((e) => (
          <li key={e.id} className="border rounded p-2 d-flex flex-column gap-1">
            <div className="d-flex flex-wrap justify-content-between gap-2">
              <span>
                من <span dir="ltr">{e.from_due_date}</span> إلى <span dir="ltr">{e.requested_due_date}</span>
              </span>
              <span className={`badge ${EXTENSION_BADGE[e.status?.value] || "bg-light text-muted"}`}>{e.status?.label}</span>
            </div>
            <div style={typed}>{e.reason}</div>
            {e.decision_note && (
              <div className="small" style={typed}>
                <span className="text-muted">ملاحظة القرار: </span>
                {e.decision_note}
              </div>
            )}
            <Decision by={e.decided_by} at={e.decided_at} />
          </li>
        ))}
      </ul>
    </div>
  );
};

// The task's log, oldest first as the server sends it. No actor: the system.
export const TaskTimeline = ({ events }) => {
  if (!events?.length) return null;
  return (
    <div>
      <h6 className="mb-2">السجل</h6>
      <ol className="list-unstyled d-flex flex-column gap-2 mb-0">
        {events.map((event, i) => {
          const { label, detail } = eventText(event);
          return (
            <li key={`${event.type}-${i}`} className="small">
              <div>
                <span className="fw-medium">{label}</span>
                {detail && <span style={typed}>: {detail}</span>}
              </div>
              <div className="text-muted">
                {event.actor ?? "النظام"} · <span dir="ltr">{formatAbsolute(event.created_at)}</span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
