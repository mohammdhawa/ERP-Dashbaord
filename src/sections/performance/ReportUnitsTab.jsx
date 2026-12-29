import { useState } from "react";
import { ButtonGroup, Table, ToggleButton } from "react-bootstrap";
import StatePanel from "../../components/StatePanel";
import { periodParams, treeRows, withinUnit } from "./reportQuery";
import { NO_EVALUATIONS, criteriaRows, shown } from "./reportView";
import SummaryTable from "./SummaryTable";
import { Nothing, UnitLink, YearNote } from "./ReportBits";
import { useReport } from "./useReport";

const SIDES = [
  { key: "subtree", label: "مع ما تحتها" },
  { key: "own", label: "الوحدة وحدها" },
];

const unitOf = (row) => row.unit;

/** «الوحدات»: each unit under its parent, with what is under it or alone. */
const ReportUnitsTab = ({ period, department_id }) => {
  const [side, setSide] = useState("subtree");
  const { data, loading, error, onRetry } = useReport("/performance/reports/units", periodParams(period, department_id));
  const rows = treeRows(withinUnit(data?.units ?? [], department_id, unitOf), unitOf).map(({ row, depth }) => ({
    key: row.unit.id,
    heading: (
      <span style={{ paddingInlineStart: `${depth * 1.25}rem` }}>
        <UnitLink unit={row.unit} period={period} />
        {row.unit.dissolved && <span className="text-muted"> (ملغاة)</span>}
      </span>
    ),
    summary: row[side],
  }));

  return (
    <StatePanel loading={loading} error={error} onRetry={onRetry}>
      {rows.length === 0 ? (
        <Nothing>{NO_EVALUATIONS}</Nothing>
      ) : (
        <>
          <ButtonGroup className="mb-3" aria-label="أرقام كل وحدة">
            {SIDES.map(({ key, label }) => (
              <ToggleButton
                key={key}
                id={`side-${key}`}
                type="radio"
                name="side"
                size="sm"
                variant="outline-primary"
                value={key}
                checked={side === key}
                onChange={() => setSide(key)}
              >
                {label}
              </ToggleButton>
            ))}
          </ButtonGroup>
          {period.quarter === "" && <YearNote />}
          <SummaryTable title="الوحدة" rows={rows} />

          <h2 className="fs-14 fw-semibold mt-4">متوسط كل معيار</h2>
          <Table responsive hover className="align-middle mb-0">
            <thead>
              <tr>
                <th>الوحدة</th>
                {criteriaRows({}).map(({ criterion, code, label }) => (
                  <th key={criterion}>
                    {code} {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ key, heading, summary }) => (
                <tr key={key}>
                  <td className="text-nowrap">{heading}</td>
                  {criteriaRows(summary.criteria).map(({ criterion, average }) => (
                    <td key={criterion}>{shown(average)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </Table>
        </>
      )}
    </StatePanel>
  );
};

export default ReportUnitsTab;
