import StatePanel from "../../components/StatePanel";
import { ownDivisions, periodParams } from "./reportQuery";
import ReportSummary from "./ReportSummary";
import SummaryTable from "./SummaryTable";
import { UnitLink } from "./ReportBits";
import { useReport } from "./useReport";

/** «الإجمالي»: everyone the reader reaches, totalled, and each إدارة at closing. */
const ReportCompanyTab = ({ units, period, department_id }) => {
  const { data, loading, error, onRetry } = useReport("/performance/reports/company", periodParams(period, department_id));
  const divisions = ownDivisions(data?.divisions ?? [], units, department_id);

  return (
    <StatePanel loading={loading} error={error} onRetry={onRetry}>
      {data && (
        <>
          <ReportSummary summary={data.totals} reasons={data.reasons} wholeYear={period.quarter === ""} />
          {divisions.length > 0 && (
            <>
              <h2 className="fs-14 fw-semibold mt-4">الإدارات</h2>
              <SummaryTable
                title="الإدارة"
                rows={divisions.map(({ division, ...summary }) => ({
                  key: division?.id ?? "none",
                  heading: division ? <UnitLink unit={division} period={period} /> : <span className="text-muted">بلا إدارة</span>,
                  summary,
                }))}
              />
            </>
          )}
        </>
      )}
    </StatePanel>
  );
};

export default ReportCompanyTab;
