import { Helmet } from "react-helmet-async";
import { Card } from "react-bootstrap";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import { periodOf, periodParams, reportQuery, reportSearch, yearsWindow } from "./reportQuery";
import ReportFilters from "./ReportFilters";
import ReportPeriods from "./ReportPeriods";
import ReportSummary from "./ReportSummary";
import { Nothing } from "./ReportBits";
import { useReport } from "./useReport";

const REPORTS = `${import.meta.env.BASE_URL}performance/reports`;

// One unit and what is under it (design §5.2): the period's figures, and the
// years before. Two reports, each failing in its own card.
const UnitReports = ({ id, choices, period, onPeriod }) => {
  const summary = useReport("/performance/reports/company", periodParams(period, id));
  const periods = useReport("/performance/reports/periods", { department_id: id, ...yearsWindow(period.year) });
  const name = periods.data?.unit?.name ?? choices.units.find((unit) => String(unit.id) === id)?.name ?? "وحدة";

  return (
    <>
      <Helmet>
        <title>{name}</title>
      </Helmet>
      <PageHeader homepage={name} activepage="تقارير الأداء" homepage_link={REPORTS} page="الوحدة" />
      <Card className="custom-card">
        <Card.Body>
          <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
            <ReportFilters choices={choices} period={period} onPeriod={onPeriod} />
            <Link to={`${REPORTS}?${reportSearch({ tab: "units", ...period, department_id: id })}`}>الوحدات تحتها</Link>
          </div>
          <StatePanel loading={summary.loading} error={summary.error} onRetry={summary.onRetry}>
            {summary.data && (
              <ReportSummary summary={summary.data.totals} reasons={summary.data.reasons} wholeYear={period.quarter === ""} />
            )}
          </StatePanel>
        </Card.Body>
      </Card>
      <Card className="custom-card">
        <Card.Header>
          <Card.Title className="mb-0">عبر الفترات</Card.Title>
        </Card.Header>
        <Card.Body>
          <StatePanel loading={periods.loading} error={periods.error} onRetry={periods.onRetry}>
            {periods.data && <ReportPeriods report={periods.data} />}
          </StatePanel>
        </Card.Body>
      </Card>
    </>
  );
};

const ReportUnitPage = () => {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: choices, loading, error, onRetry } = useReport("/performance/reports/filters");
  const period = choices && periodOf(reportQuery((key) => searchParams.get(key)), choices.quarters);
  const onPeriod = (next) =>
    setSearchParams(reportSearch({ tab: "company", department_id: "", ...next }), { replace: true });

  return (
    <StatePanel loading={loading} error={error} onRetry={onRetry}>
      {choices && !period && <Nothing>لا تقييمات في نطاقك بعد.</Nothing>}
      {period && <UnitReports key={id} id={id} choices={choices} period={period} onPeriod={onPeriod} />}
    </StatePanel>
  );
};

export default ReportUnitPage;
