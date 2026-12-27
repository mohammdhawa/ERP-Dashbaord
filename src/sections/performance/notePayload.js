// A dated note about an employee (API doc §23.9): text up to 2000, a date not
// after today, files as a task's comment. The server holds the quarter rules
// (this quarter or the one before; none once the part is submitted). Pure, so
// `node --test` loads it.
import { appendFiles, fileProblems } from "../tasks/taskActs.js";

/** The days of the part a note is written from: entry starts after its quarter ends. */
export const noteSpan = (part) => ({ from: part.employed_from, to: part.employed_to, label: part.cycle?.label ?? "" });

export const noteProblems = ({ body, noted_on, files }, today, span = null) => {
  const problems = {};
  const text = String(body ?? "").trim();
  if (!text) problems.body = "نص الملاحظة مطلوب.";
  else if (text.length > 2000) problems.body = "لا يزيد النص على 2000 حرف.";
  if (!noted_on) problems.noted_on = "التاريخ مطلوب.";
  else if (span && (noted_on < span.from || noted_on > span.to)) {
    problems.noted_on = `التاريخ خارج الفترة المُقيَّمة (${span.from} إلى ${span.to}).`;
  } else if (noted_on > today) problems.noted_on = "لا تُكتب ملاحظة بتاريخ لم يأتِ.";
  const wrong = fileProblems(files);
  if (wrong) problems.attachments = wrong;
  return problems;
};

export const toNoteForm = ({ employee_id, body, noted_on, files }) => {
  const form = new FormData();
  form.append("employee_id", String(employee_id));
  form.append("body", String(body ?? "").trim());
  form.append("noted_on", noted_on);
  return appendFiles(form, files);
};
