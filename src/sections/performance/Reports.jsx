import { Helmet } from "react-helmet-async";
import { Card, Form, Nav } from "react-bootstrap";
import { useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import Select from "react-select";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import { showsMyLeave } from "../leave/myLeaveGate";
import { REPORT_TABS, periodOf, personPath, reportQuery, reportSearch } from "./reportQuery";
import ReportCompanyTab from "./ReportCompanyTab";
import { ReportAttendanceTab, ReportTasksTab } from "./ReportFiguresTab";
import ReportFilters from "./ReportFilters";
import ReportTopTab from "./ReportTopTab";
import ReportTrainingTab from "./ReportTrainingTab";
import ReportUnitsTab from "./ReportUnitsTab";
import { Nothing } from "./ReportBits";
import { optionMatches } from "./reportView";
import { useReport } from "./useReport";

const BASE = import.meta.env.BASE_URL;
const TITLE = "تقارير الأداء";
const TABS = {
  company: ReportCompanyTab,
  units: ReportUnitsTab,
  top: ReportTopTab,
  attendance: ReportAttendanceTab,
  tasks: ReportTasksTab,
  training: ReportTrainingTab,
};

// Opens a person's page. Not a filter: someone with no issued result is on no
// tab, and this is how they are reached.
const PersonSearch = ({ people, year }) => {
  const navigate = useNavigate();
  return (
    <div style={{ minWidth: "min(20rem, 100%)" }}>
      <Form.Label htmlFor="report-person" className="small mb-1">
        تقرير موظف
      </Form.Label>
      <Select
        inputId="report-person"
        classNamePrefix="Select2"
        options={people.map(({ id, full_name, employee_number }) => ({ value: id, label: `${full_name} — ${employee_number}` }))}
        value={null}
        filterOption={optionMatches}
        onChange={(option) => option && navigate(`${BASE}${personPath(option.value, year)}`)}
        isRtl
        placeholder="ابحث بالاسم أو الرقم لفتح تقريره"
        noOptionsMessage={() => "لا موظف بهذا الاسم أو الرقم"}
        menuPosition="fixed"
      />
    </div>
  );
};

// تقارير الأداء (API doc §23.18; design §5.1). The tab, period and unit are the
// address, so Back from a unit or a person returns to the same view. Each tab
// asks for its own report, only while it is open.
const Reports = () => {
  const { user } = useSelector((state) => state.auth);
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: choices, loading, error, onRetry } = useReport("/performance/reports/filters");
  const query = reportQuery((key) => searchParams.get(key));
  const period = choices && periodOf(query, choices.quarters);
  const go = (patch) => setSearchParams(reportSearch({ ...query, ...patch }), { replace: true });
  const Tab = TABS[query.tab];
  const readable = choices && choices.quarters.length > 0;

  return (
    <>
      <Helmet>
        <title>{TITLE}</title>
      </Helmet>
      <PageHeader homepage={TITLE} activepage="تقييم الأداء" page={TITLE} />
      <Card className="custom-card">
        <Card.Body>
          <StatePanel loading={loading} error={error} onRetry={onRetry}>
            {choices && !readable && <Nothing>لا تقييمات في نطاقك بعد.</Nothing>}
            {readable && (
              <>
                <div className="d-flex flex-wrap justify-content-between align-items-end gap-2">
                  <ReportFilters
                    choices={choices}
                    period={period}
                    department_id={query.department_id}
                    onPeriod={go}
                    onUnit={(department_id) => go({ department_id })}
                  />
                  <PersonSearch people={choices.people} year={period.year} />
                </div>
                {showsMyLeave(user) && (
                  <p className="small text-muted mt-2 mb-0">لا يدخل تقييمك في هذه الأرقام، فقد تختلف عمّا يراه غيرك.</p>
                )}
                <Nav variant="tabs" className="my-3" activeKey={query.tab} onSelect={(tab) => tab !== query.tab && go({ tab })}>
                  {REPORT_TABS.map(({ key, label }) => (
                    <Nav.Item key={key}>
                      <Nav.Link eventKey={key}>{label}</Nav.Link>
                    </Nav.Item>
                  ))}
                </Nav>
                <Tab units={choices.units} period={period} department_id={query.department_id} />
              </>
            )}
          </StatePanel>
        </Card.Body>
      </Card>
    </>
  );
};

export default Reports;
