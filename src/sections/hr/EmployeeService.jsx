import { Link } from "react-router-dom";
import SeparationBadge from "./separations/SeparationBadge";
import { workedText } from "./separations/separationText";

const base = import.meta.env.BASE_URL;
const CLOSED = 3;

const Day = ({ children }) =>
  children ? (
    <bdi dir="ltr" className="text-nowrap">
      {children}
    </bdi>
  ) : (
    <span className="text-muted">غير معروف</span>
  );

const recordLink = (id) => `${base}hr/separations/${id}`;

// «فترات العمل» (design §10, §13; API doc §8.10): when they worked here, and
// for whoever manages the end of service, every record of it, the refused and
// the cancelled included. `records` is null for anyone else.
const EmployeeService = ({ firstHiredOn, periods, records }) => (
  <div className="d-flex flex-column gap-4">
    <section>
      {periods.length > 1 && firstHiredOn && (
        <p className="mb-2">
          أول تعيين: <Day>{firstHiredOn}</Day>
        </p>
      )}
      <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
        {periods.map(({ from, to, current, separation_id, reason }, i) => (
          <li key={i} className="border rounded p-3">
            <div className="fw-medium">
              من <Day>{from}</Day> {current && !to ? "حتى الآن" : <>إلى <Day>{to}</Day></>}
            </div>
            {from && to && <div className="small text-muted">{workedText(from, to)}</div>}
            {/* Both are left out for who may not read them. */}
            {reason && separation_id && (
              <div className="small">
                <Link className="link-primary" to={recordLink(separation_id)}>{reason.label}</Link>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
    {records?.length > 0 && (
      <section>
        <h6>سجلات إنهاء الخدمة</h6>
        <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
          {records.map((record) => {
            const why = record.refusal_note ?? record.cancel_reason;
            return (
              <li key={record.id} className="border rounded p-3">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div>
                    <span className="fw-medium">{record.reason.label}</span> · آخر يوم <Day>{record.last_day}</Day>
                  </div>
                  <SeparationBadge state={record.state} />
                </div>
                {why && record.state.value !== CLOSED && (
                  <div className="small text-break mt-1" style={{ whiteSpace: "pre-line" }}>
                    {why}
                  </div>
                )}
                <Link className="small link-primary" to={recordLink(record.id)}>
                  عرض
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    )}
  </div>
);

export default EmployeeService;
