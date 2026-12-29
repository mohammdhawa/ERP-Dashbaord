import { Link } from "react-router-dom";
import { personPath, unitPath } from "./reportQuery";

const BASE = import.meta.env.BASE_URL;

// What the reports' screens share: the links between them, and the lines more
// than one of them says.
export const UnitLink = ({ unit, period }) =>
  unit ? <Link to={`${BASE}${unitPath(unit.id, period)}`}>{unit.name}</Link> : <span className="text-muted">بلا وحدة</span>;

/** A person's name and number; a link to their page when `year` is given. */
export const PersonCell = ({ employee, year = null }) => (
  <>
    {year ? <Link to={`${BASE}${personPath(employee.id, year)}`}>{employee.full_name}</Link> : employee.full_name}
    <div className="small text-muted" dir="ltr">
      {employee.employee_number}
    </div>
  </>
);

export const Nothing = ({ children }) => <p className="text-muted text-center py-4 mb-0">{children}</p>;

/** What a whole year's counts are of, and what its averages are of. */
export const YearNote = () => (
  <p className="small text-muted">
    الأعداد ومتوسط كل معيار للتقييمات: يُعدّ الموظف مرة عن كل ربع. أما المتوسط والتقديرات فللنتيجة السنوية لكل موظف.
  </p>
);
