import { Table } from "react-bootstrap";
import { shown } from "./reportView";
import { Nothing } from "./ReportBits";

// «عبر الفترات» (`periods`, §23.18): one unit's or one person's quarters and
// years. A person's have no counts: a result, or that none was issued.
const ReportPeriods = ({ report, person = false }) => {
  if (report.quarters.length === 0) return <Nothing>لا نتائج في هذه السنوات.</Nothing>;

  return (
    <div className="d-flex flex-wrap gap-4 align-items-start">
      <Table responsive className="align-middle mb-0" style={{ maxWidth: "34rem" }}>
        <thead>
          <tr>
            <th>الربع</th>
            {!person && <th>صدر</th>}
            {!person && <th>لم يصدر</th>}
            <th>{person ? "النتيجة" : "المتوسط"}</th>
          </tr>
        </thead>
        <tbody>
          {report.quarters.map((row) => (
            <tr key={`${row.year}-${row.quarter}`}>
              <td>{row.label}</td>
              {!person && <td>{row.issued}</td>}
              {!person && <td>{row.not_issued}</td>}
              <td>{person && row.issued === 0 ? "لم يصدر" : shown(row.average)}</td>
            </tr>
          ))}
        </tbody>
      </Table>
      {report.years.length > 0 && (
        <Table responsive className="align-middle mb-0" style={{ maxWidth: "26rem" }}>
          <thead>
            <tr>
              <th>السنة</th>
              {!person && <th>الموظفون</th>}
              <th>{person ? "النتيجة السنوية" : "متوسط النتائج السنوية"}</th>
            </tr>
          </thead>
          <tbody>
            {report.years.map((row) => (
              <tr key={row.year}>
                <td>{row.year}</td>
                {!person && <td>{row.people}</td>}
                <td>{shown(row.average)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
};

export default ReportPeriods;
