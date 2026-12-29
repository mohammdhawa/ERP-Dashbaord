import { Table } from "react-bootstrap";
import StatePanel from "../../components/StatePanel";
import { resultText } from "./listQuery";
import { periodParams } from "./reportQuery";
import { ofQuarters } from "./reportView";
import { Nothing, PersonCell, UnitLink } from "./ReportBits";
import { useReport } from "./useReport";

/** «المتميزون»: band ممتاز in the server's order, best first. */
const ReportTopTab = ({ period, department_id }) => {
  const { data, loading, error, onRetry } = useReport("/performance/reports/top", periodParams(period, department_id));
  const wholeYear = period.quarter === "";

  return (
    <StatePanel loading={loading} error={error} onRetry={onRetry}>
      {data && data.people.length === 0 && <Nothing>لا أحد في تقدير ممتاز في هذه الفترة.</Nothing>}
      {data && data.people.length > 0 && (
        <Table responsive hover className="align-middle mb-0">
          <thead>
            <tr>
              <th>الموظف</th>
              <th>الوحدة</th>
              <th>{wholeYear ? "النتيجة السنوية" : "النتيجة"}</th>
              {wholeYear && <th>الأرباع</th>}
            </tr>
          </thead>
          <tbody>
            {data.people.map((row) => (
              <tr key={row.employee.id}>
                <td>
                  <PersonCell employee={row.employee} year={period.year} />
                </td>
                <td>
                  <UnitLink unit={row.unit} period={period} />
                </td>
                <td>{resultText(row)}</td>
                {wholeYear && <td>{ofQuarters(row.quarters)}</td>}
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </StatePanel>
  );
};

export default ReportTopTab;
