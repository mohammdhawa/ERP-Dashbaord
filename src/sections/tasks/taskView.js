// What a task's row and page show beyond the server's labels (backend API doc
// §22.1). Pure.

const MOVED_BY = { leave: "إجازة", day_off: "يوم راحة" };

// The due date, and until when it is still on time when that day is not a
// working one for the assignee: «يُقبل حتى … (عطلة رسمية: …)».
export const dueText = (row) => {
  const date = row?.due_date ?? null;
  const due = row?.effective_due;
  if (!due?.moved) return { date, note: null };

  const why =
    due.reason === "holiday" ? ["عطلة رسمية", due.holiday].filter(Boolean).join(": ") : MOVED_BY[due.reason];

  // The marks isolate the date: after Arabic letters it would be drawn day first.
  return { date, note: `يُقبل حتى \u2066${due.date}\u2069${why ? ` (${why})` : ""}` };
};

// `timeliness` has no server label.
export const TIMELINESS = {
  on_time: { label: "في موعدها", badge: "bg-success-transparent" },
  late: { label: "متأخرة", badge: "bg-warning-transparent" },
  overdue: { label: "فات موعدها", badge: "bg-danger-transparent" },
};

export const TASK_STATUS_BADGE = {
  1: "bg-info-transparent",
  2: "bg-primary-transparent",
  3: "bg-warning-transparent",
  4: "bg-success-transparent",
  5: "bg-secondary-transparent",
};

export const PRIORITY_BADGE = {
  1: "bg-light text-muted",
  2: "bg-light text-muted",
  3: "bg-warning-transparent",
  4: "bg-danger-transparent",
};

export const personName = (person) => person?.full_name || "—";
