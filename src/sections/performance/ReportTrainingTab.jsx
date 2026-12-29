import { Card } from "react-bootstrap";
import StatePanel from "../../components/StatePanel";
import { periodParams } from "./reportQuery";
import { Nothing, PersonCell, UnitLink } from "./ReportBits";
import { useReport } from "./useReport";

/** «الاحتياجات التدريبية»: as they were written, by unit at closing. */
const ReportTrainingTab = ({ period, department_id }) => {
  const { data, loading, error, onRetry } = useReport("/performance/reports/training", periodParams(period, department_id));

  return (
    <StatePanel loading={loading} error={error} onRetry={onRetry}>
      {data && data.units.length === 0 && <Nothing>لا احتياجات تدريبية مكتوبة في هذه الفترة.</Nothing>}
      {data?.units.map(({ unit, people }) => (
        <Card key={unit?.id ?? "none"} className="border mb-3">
          <Card.Header className="fw-semibold">
            <UnitLink unit={unit} period={period} />
          </Card.Header>
          <ul className="list-group list-group-flush">
            {people.map((row) => (
              <li key={`${row.employee.id}-${row.quarter}`} className="list-group-item">
                <div className="d-flex flex-wrap justify-content-between gap-2">
                  <div>
                    <PersonCell employee={row.employee} year={period.year} />
                  </div>
                  {period.quarter === "" && <span className="small text-muted">{row.label}</span>}
                </div>
                <div className="mt-2" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                  {row.training_need}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </StatePanel>
  );
};

export default ReportTrainingTab;
