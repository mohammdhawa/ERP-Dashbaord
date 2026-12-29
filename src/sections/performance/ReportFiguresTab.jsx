import { useState } from "react";
import { Table } from "react-bootstrap";
import StatePanel from "../../components/StatePanel";
import PeopleTable from "./PeopleTable";
import { periodParams } from "./reportQuery";
import { ATTENDANCE_COLUMNS, NO_VIEW, TASK_COLUMNS, rateText, shown } from "./reportView";
import { Nothing, UnitLink } from "./ReportBits";
import { useReport } from "./useReport";

const KINDS = {
  attendance: { columns: ATTENDANCE_COLUMNS, today: "سجل الحضور" },
  tasks: { columns: TASK_COLUMNS, today: "المهام" },
};

const figure = (figures, key) => (key === "on_time_rate" ? rateText(figures) : shown(figures[key]));

/** «الحضور» and «المهام»: as each approved result kept them, in total, by unit and by person. */
const ReportFiguresTab = ({ kind, period, department_id }) => {
  const { columns, today } = KINDS[kind];
  const [view, setView] = useState(NO_VIEW);
  const { data, loading, error, onRetry } = useReport(`/performance/reports/${kind}`, periodParams(period, department_id));
  const wholeYear = period.quarter === "";
  const people = [
    ...(wholeYear ? [{ key: "quarters", label: "الأرباع" }] : []),
    ...columns.map(({ key, label }) => ({ key, label, cell: (row) => figure(row[kind], key) })),
  ];

  return (
    <StatePanel loading={loading} error={error} onRetry={onRetry}>
      <p className="small text-muted">
        أرقام محفوظة مع النتائج المعتمدة التي احتُسب فيها هذا المعيار، فقد تختلف عن {today} اليوم.
      </p>
      {data && data.people.length === 0 && <Nothing>لا نتائج معتمدة في هذه الفترة.</Nothing>}
      {data && data.people.length > 0 && (
        <>
          <Table responsive hover className="align-middle mb-4">
            <thead>
              <tr>
                <th>الوحدة</th>
                <th>الموظفون</th>
                {columns.map(({ key, label }) => (
                  <th key={key}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.units.map((row) => (
                <tr key={row.unit?.id ?? "none"}>
                  <td>
                    <UnitLink unit={row.unit} period={period} />
                  </td>
                  <td>{row.people}</td>
                  {columns.map(({ key }) => (
                    <td key={key}>{figure(row[kind], key)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="fw-semibold">
                <td>المجموع</td>
                <td>{data.totals.people}</td>
                {columns.map(({ key }) => (
                  <td key={key}>{figure(data.totals, key)}</td>
                ))}
              </tr>
            </tfoot>
          </Table>

          <PeopleTable
            id={`report-${kind}`}
            rows={data.people}
            columns={people}
            valueOf={(row, key) => (key === "quarters" ? row.quarters : row[kind][key])}
            view={view}
            onView={setView}
            year={period.year}
            unitCell={(unit) => <UnitLink unit={unit} period={period} />}
          />
        </>
      )}
    </StatePanel>
  );
};

export const ReportAttendanceTab = (props) => <ReportFiguresTab kind="attendance" {...props} />;
export const ReportTasksTab = (props) => <ReportFiguresTab kind="tasks" {...props} />;
