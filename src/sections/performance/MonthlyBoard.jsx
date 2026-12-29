import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Form } from "react-bootstrap";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import { MONTH_OPTIONS } from "../attendance/recordFilters";
import { boardProblem, boardQuery, boardSearch, boardYears } from "./boardQuery";
import PeopleTable from "./PeopleTable";
import { UnitFilter } from "./ReportFilters";
import { ATTENDANCE_COLUMNS, BOARD_TASK_COLUMNS, NO_VIEW } from "./reportView";
import { Nothing } from "./ReportBits";
import { useReport } from "./useReport";

const TITLE = "لوحة الشهر";
// The totals name the tasks' figures so: «late» is the attendance's.
const TASK = "tasks_";
const COLUMNS = [...ATTENDANCE_COLUMNS, ...BOARD_TASK_COLUMNS.map(({ key, label }) => ({ key: TASK + key, label }))];
const GROUPS = [
  { label: "الحضور", span: ATTENDANCE_COLUMNS.length },
  { label: "المهام", span: BOARD_TASK_COLUMNS.length },
];

const valueOf = (row, key) => (key.startsWith(TASK) ? row.tasks[key.slice(TASK.length)] : row.attendance[key]);

// لوحة الشهر (API doc §23.19; design §5.4): attendance and tasks for a month,
// read live. No score, no band and no colour that judges: it is no evaluation.
// Names are not links, since someone here may have no evaluation to open.
const MonthlyBoard = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [view, setView] = useState(NO_VIEW);
  const query = boardQuery((key) => searchParams.get(key));
  const [year, month] = query.month.split("-");
  const problem = boardProblem(query.month);
  const choices = useReport("/performance/monthly/filters");
  const { data, loading, error, onRetry } = useReport(
    "/performance/monthly",
    { month: query.month, ...(query.department_id ? { department_id: query.department_id } : {}) },
    { enabled: choices.data !== null && problem === null }
  );
  const go = (patch) => setSearchParams(boardSearch({ ...query, ...patch }), { replace: true });

  // The days a row covers, when they are not the whole of those counted.
  const days = ({ from, to }) =>
    from === `${data.month}-01` && to === data.counted_to ? null : (
      <div className="small text-muted">
        من <span dir="ltr">{from}</span> إلى <span dir="ltr">{to}</span>
      </div>
    );

  return (
    <>
      <Helmet>
        <title>{TITLE}</title>
      </Helmet>
      <PageHeader homepage={TITLE} activepage="تقييم الأداء" page={TITLE} />
      <Card className="custom-card">
        <Card.Body>
          <StatePanel loading={choices.loading} error={choices.error} onRetry={choices.onRetry}>
            {choices.data && (
              <div className="d-flex flex-wrap gap-2 align-items-end mb-3">
                <div>
                  <Form.Label htmlFor="board-month" className="small mb-1">
                    الشهر
                  </Form.Label>
                  <Form.Select
                    id="board-month"
                    value={String(Number(month))}
                    onChange={(e) => go({ month: `${year}-${e.target.value.padStart(2, "0")}` })}
                  >
                    {MONTH_OPTIONS.map(({ value, label }) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Form.Select>
                </div>
                <div>
                  <Form.Label htmlFor="board-year" className="small mb-1">
                    السنة
                  </Form.Label>
                  <Form.Select id="board-year" value={year} onChange={(e) => go({ month: `${e.target.value}-${month}` })}>
                    {boardYears().map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </Form.Select>
                </div>
                <UnitFilter units={choices.data.units} department_id={query.department_id} onUnit={(department_id) => go({ department_id })} />
              </div>
            )}
            <StatePanel loading={loading} error={problem ?? error} onRetry={problem ? undefined : onRetry}>
              {data && (
                <div className="small text-muted mb-3">
                  <div>
                    الحضور حتى <span dir="ltr">{data.counted_to}</span>، والمهام للشهر كله. أرقام فقط، وليست تقييماً.
                  </div>
                  <div>مناوبة الحارس الفائتة تُحسب ثلاثة أيام غياب.</div>
                </div>
              )}
              {data && data.people.length === 0 && <Nothing>لا موظفين في نطاقك لهذا الشهر.</Nothing>}
              {data && data.people.length > 0 && (
                <PeopleTable
                  id="board"
                  rows={data.people}
                  columns={COLUMNS}
                  groups={GROUPS}
                  valueOf={valueOf}
                  view={view}
                  onView={setView}
                  unitCell={(unit) => unit?.name ?? <span className="text-muted">بلا وحدة</span>}
                  under={days}
                  footer={data.totals}
                />
              )}
            </StatePanel>
          </StatePanel>
        </Card.Body>
      </Card>
    </>
  );
};

export default MonthlyBoard;
