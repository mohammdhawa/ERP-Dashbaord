import { PRIORITY_BADGE, TASK_STATUS_BADGE, TIMELINESS, dueText, personName } from "./taskView";

const dash = <span className="text-muted">—</span>;

export const StatusBadge = ({ status }) =>
  status ? <span className={`badge ${TASK_STATUS_BADGE[status.value] || "bg-light text-muted"}`}>{status.label}</span> : dash;

// Only a priority above the ordinary is worth a badge on a row; the task's
// page shows every one.
export const PriorityBadge = ({ priority, always = false }) =>
  priority && (always || priority.value > 2) ? (
    <span className={`badge ${PRIORITY_BADGE[priority.value] || "bg-light text-muted"}`}>{priority.label}</span>
  ) : null;

export const TimelinessBadge = ({ value }) => {
  const shown = TIMELINESS[value];
  return shown ? <span className={`badge ${shown.badge}`}>{shown.label}</span> : dash;
};

export const DueDate = ({ row }) => {
  const { date, note } = dueText(row);
  if (!date) return dash;
  return (
    <>
      <div dir="ltr" className="text-end">{date}</div>
      {note && <small className="text-muted">{note}</small>}
    </>
  );
};

export const TaskFlags = ({ row }) => (
  <>
    {row.series_id != null && <span className="badge bg-light text-muted">متكررة</span>}
    {row.has_pending_extension && <span className="badge bg-warning-transparent">طلب تمديد</span>}
  </>
);

// A tasks list's columns. «مهامي» shows who gave the task; every other list
// shows whose it is, and who gave it beneath.
export const taskRowColumns = (view) => [
  {
    key: "title",
    label: "العنوان",
    render: (title, row) => (
      <div className="d-flex flex-wrap align-items-center gap-2">
        <span className="fw-semibold text-break">{title}</span>
        <PriorityBadge priority={row.priority} />
        <TaskFlags row={row} />
      </div>
    ),
  },
  { key: "status", label: "الحالة", render: (status) => <StatusBadge status={status} /> },
  view === "mine"
    ? { key: "assigner", label: "المُسند", render: personName }
    : {
        key: "assignee",
        label: "المنفّذ",
        render: (assignee, row) => (
          <>
            <div>{personName(assignee)}</div>
            <small className="text-muted">
              {view === "assigned" ? row.department?.name : `المُسند: ${personName(row.assigner)}`}
            </small>
          </>
        ),
      },
  { key: "due_date", label: "الموعد", render: (_, row) => <DueDate row={row} /> },
  { key: "timeliness", label: "التزام الموعد", render: (value) => <TimelinessBadge value={value} /> },
  { key: "returns_count", label: "الإعادات", center: true, render: (count) => (count > 0 ? count : dash) },
];
