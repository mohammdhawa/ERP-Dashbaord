// «إعادة إلى العمل» (API doc §8.10), from what they left. Pure.
import { addDays, isDate } from "../contracts/contractDates.js";

const KEPT = ["job_title_id", "employment_type", "organizational_grade"];

/** The grade is there only for whoever may read it. */
export const startReturn = (from) => ({
  returns_on: "",
  department_id: from.department?.id ?? "",
  job_title_id: from.job_title?.id ?? "",
  employment_type: from.employment_type ?? "",
  ...("organizational_grade" in from ? { organizational_grade: from.organizational_grade ?? "" } : {}),
});

const dayProblem = (day, { earliest, today }) => {
  if (!day) return "تاريخ العودة مطلوب.";
  if (!isDate(day)) return "تاريخ العودة غير صالح.";
  if (day < earliest) return `تاريخ العودة يجب أن يكون بعد ${addDays(earliest, -1)}.`;
  return day > today ? "تاريخ العودة لا يكون في المستقبل." : null;
};

export const returnProblems = (form, { earliest, today }) => {
  const day = dayProblem(form.returns_on, { earliest, today });
  return {
    ...(day ? { returns_on: day } : {}),
    ...(form.department_id === "" ? { department_id: "الوحدة التنظيمية مطلوبة." } : {}),
  };
};

/** What is left out stays as it was. */
export const toReturn = (form, start) => ({
  returns_on: form.returns_on,
  department_id: Number(form.department_id),
  ...Object.fromEntries(
    KEPT.filter((key) => key in start && String(form[key]) !== String(start[key])).map((key) => [key, form[key] === "" ? null : Number(form[key])])
  ),
});
