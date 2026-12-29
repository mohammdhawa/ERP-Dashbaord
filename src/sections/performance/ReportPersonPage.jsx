import { Fragment } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Table } from "react-bootstrap";
import { useParams, useSearchParams } from "react-router-dom";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import { periodOf, reportQuery, reportSearch, yearsWindow } from "./reportQuery";
import ReportFilters from "./ReportFilters";
import ReportPeriods from "./ReportPeriods";
import { ATTENDANCE_COLUMNS, TASK_COLUMNS, criteriaRows, ofQuarters, personColumns, rateText, shown } from "./reportView";
import { Nothing, UnitLink } from "./ReportBits";
import { useReport } from "./useReport";

const REPORTS = `${import.meta.env.BASE_URL}performance/reports`;

// What a quarter's column says, a row a figure.
const SECTIONS = [
  {
    title: "المعايير",
    rows: criteriaRows({}).map(({ criterion, code, label }) => ({
      key: `c${criterion}`,
      label: `${code} ${label}`,
      cell: (column) => shown(column.scores[criterion]),
    })),
  },
  {
    title: "الحضور",
    rows: ATTENDANCE_COLUMNS.map(({ key, label }) => ({ key: `a-${key}`, label, cell: (column) => shown(column.attendance?.[key]) })),
  },
  {
    title: "المهام",
    rows: TASK_COLUMNS.map(({ key, label }) => ({
      key: `t-${key}`,
      label,
      cell: (column) => (key === "on_time_rate" ? rateText(column.tasks) : shown(column.tasks?.[key])),
    })),
  },
];

const QuartersTable = ({ report, year }) => {
  const columns = personColumns(report);
  return (
    <Table responsive bordered className="align-middle mb-0">
      <thead>
        <tr>
          <td />
          {columns.map(({ key, label }) => (
            <th key={key} scope="col" className="text-nowrap">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">النتيجة</th>
          {columns.map((column) => (
            <td key={column.key} className={column.issued ? "fw-semibold" : "text-muted"}>
              {column.result}
            </td>
          ))}
        </tr>
        <tr>
          <th scope="row">الوحدة</th>
          {columns.map(({ key, unit }) => (
            <td key={key}>
              <UnitLink unit={unit} period={{ year, quarter: key.split("-")[1] }} />
            </td>
          ))}
        </tr>
        {SECTIONS.map(({ title, rows }) => (
          <Fragment key={title}>
            <tr>
              <th colSpan={columns.length + 1} className="text-muted small">
                {title}
              </th>
            </tr>
            {rows.map(({ key, label, cell }) => (
              <tr key={key}>
                <th scope="row" className="fw-normal text-nowrap">
                  {label}
                </th>
                {columns.map((column) => (
                  <td key={column.key}>{cell(column)}</td>
                ))}
              </tr>
            ))}
          </Fragment>
        ))}
        <tr>
          <th scope="row">الاحتياج التدريبي</th>
          {columns.map(({ key, training_need }) => (
            <td key={key} style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
              {training_need || "—"}
            </td>
          ))}
        </tr>
      </tbody>
    </Table>
  );
};

// One person (design §5.3): the year's quarters side by side, always the whole
// year, and the years before. Refused, the server's words stand alone.
const PersonReports = ({ id, choices, year, onPeriod }) => {
  const { data, loading, error, onRetry } = useReport("/performance/reports/individual", { employee_id: id, year });
  const periods = useReport("/performance/reports/periods", { employee_id: id, ...yearsWindow(year) }, { enabled: data !== null });
  const known = choices.people.find((person) => String(person.id) === id);
  const employee = data?.employee ?? known ?? null;
  const title = employee?.full_name ?? "تقرير موظف";

  return (
    <>
      <Helmet>
        <title>{title}</title>
      </Helmet>
      <PageHeader homepage={title} activepage="تقارير الأداء" homepage_link={REPORTS} page="الموظف" />
      <Card className="custom-card">
        <Card.Body>
          <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
            <ReportFilters choices={choices} period={{ year, quarter: "" }} onPeriod={onPeriod} wholeYearOnly />
            {employee && (
              <span className="text-muted" dir="ltr">
                {employee.employee_number}
              </span>
            )}
          </div>
          <StatePanel loading={loading} error={error} onRetry={onRetry}>
            {data?.annual && (
              <p className="fs-15">
                النتيجة السنوية{" "}
                <strong>
                  {data.annual.result} · {data.annual.band_label}
                </strong>{" "}
                ({ofQuarters(data.annual.quarters)})
              </p>
            )}
            {data && data.quarters.length === 0 && <Nothing>لا نتائج في هذه السنة.</Nothing>}
            {data && data.quarters.length > 0 && <QuartersTable report={data} year={year} />}
          </StatePanel>
        </Card.Body>
      </Card>
      {data && (
        <Card className="custom-card">
          <Card.Header>
            <Card.Title className="mb-0">عبر الفترات</Card.Title>
          </Card.Header>
          <Card.Body>
            <StatePanel loading={periods.loading} error={periods.error} onRetry={periods.onRetry}>
              {periods.data && <ReportPeriods report={periods.data} person />}
            </StatePanel>
          </Card.Body>
        </Card>
      )}
    </>
  );
};

const ReportPersonPage = () => {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: choices, loading, error, onRetry } = useReport("/performance/reports/filters");
  const period = choices && periodOf(reportQuery((key) => searchParams.get(key)), choices.quarters);
  const onPeriod = ({ year }) =>
    setSearchParams(reportSearch({ tab: "company", year, quarter: "", department_id: "" }), { replace: true });

  return (
    <StatePanel loading={loading} error={error} onRetry={onRetry}>
      {choices && !period && <Nothing>لا تقييمات في نطاقك بعد.</Nothing>}
      {period && <PersonReports key={id} id={id} choices={choices} year={period.year} onPeriod={onPeriod} />}
    </StatePanel>
  );
};

export default ReportPersonPage;
