// What a criterion rests on, in words (API doc §23.7): the line beside it on
// the manager's entry page, and the quarter's tasks behind «الأدلة». Pure, so
// `node --test` loads it.

export const OUTCOME_LABELS = Object.freeze({
  on_time: "في موعدها",
  late: "متأخرة",
  not_done: "لم تُنجز",
  upcoming: "لم يحن موعدها",
  cancelled: "ملغاة",
});

const warnings = (n) => (n === 1 ? "إنذار واحد" : n === 2 ? "إنذاران" : `${n} إنذارات`);

/** 01's evidence is the days in its figures; the rest carry their own rows. */
export const evidenceRows = (criterion) =>
  (criterion?.criterion === 1 ? criterion.figures?.days : criterion?.evidence) ?? [];

// 01 and 06 reach this page only on HR's manager's own evaluation (§23.6).
export const evidenceSummary = (criterion) => {
  const rows = evidenceRows(criterion);
  switch (criterion?.criterion) {
    case 1: {
      const f = criterion.figures;
      if (!f || f.can_record === false) return null;
      return `غياب ${f.absences} · تأخر ${f.late} · خروج مبكر ${f.early} · بلا خروج ${f.missing_checkouts}`;
    }
    case 6:
      return rows.length ? `مستندات: ${rows.length}` : null;
    case 3: {
      const f = criterion.figures;
      if (!f || !f.counted) return null;
      const line = `${f.on_time} من ${f.counted} في موعدها`;
      return f.pending_review ? `${line}، ${f.pending_review} بانتظار المراجعة` : line;
    }
    case 4:
      return rows.length ? `مهام أُعيدت: ${rows.length}` : null;
    case 2:
    case 8:
      return rows.length ? warnings(rows.length) : null;
    default:
      return null;
  }
};

export const documentLine = (row) => ({ title: row.title, sent: row.sent_at?.slice(0, 10) ?? null, status: row.status_label });

export const taskLine = (row) => ({
  title: row.title,
  due: row.counted_due,
  outcome: OUTCOME_LABELS[row.outcome] ?? row.outcome,
  note: row.pending_review ? "بانتظار المراجعة" : row.returns > 0 ? `أُعيدت ${row.returns}` : null,
});
