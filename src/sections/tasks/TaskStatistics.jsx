import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Col, Row, Table } from "react-bootstrap";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { monthlyProblem } from "../attendance/monthlyFilters";
import StatisticsFilterBar from "./StatisticsFilterBar";
import {
  defaultStatisticsFilters,
  rateText,
  statisticsFiltersFromSearch,
  statisticsSearch,
  toStatisticsParams,
} from "./statisticsFilters";

const COUNTS = [
  { key: "counted", label: "المحسوبة" },
  { key: "on_time", label: "في موعدها" },
  { key: "late", label: "متأخرة" },
  { key: "not_done", label: "غير منجزة" },
  { key: "pending_review", label: "بانتظار المراجعة" },
  { key: "upcoming", label: "لم يحن موعدها" },
  { key: "cancelled_excluded", label: "ملغاة" },
  { key: "returns", label: "الإعادات" },
  { key: "extensions_approved", label: "التمديدات" },
];

const CountsTable = ({ first, rows, head, emptyMessage }) => (
  <Table responsive hover className="mb-0 text-nowrap">
    <thead>
      <tr>
        {first.map((label) => (
          <th key={label}>{label}</th>
        ))}
        {COUNTS.map((c) => (
          <th key={c.key} className="text-center">
            {c.label}
          </th>
        ))}
        <th className="text-center">النسبة</th>
      </tr>
    </thead>
    <tbody>
      {rows.length === 0 && (
        <tr>
          <td colSpan={first.length + COUNTS.length + 1} className="text-center text-muted">
            {emptyMessage}
          </td>
        </tr>
      )}
      {rows.map((row) => (
        <tr key={row.employee?.id ?? `unit-${row.department?.id ?? "none"}`}>
          {head(row)}
          {COUNTS.map((c) => (
            <td key={c.key} className="text-center">
              {row[c.key]}
            </td>
          ))}
          <td className="text-center">
            <span dir="ltr">{rateText(row)}</span>
          </td>
        </tr>
      ))}
    </tbody>
  </Table>
);

// إحصائيات المهام (§22.12): HR's counts and rates for a period. Numbers only:
// no task is named here, and nothing leads to one (T16.3).
const TaskStatistics = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [defaults] = useState(() => defaultStatisticsFilters());
  const [filters, setFilters] = useState(() => statisticsFiltersFromSearch((k) => searchParams.get(k)));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState(null);

  const problem = monthlyProblem(filters);
  const address = useMemo(() => statisticsSearch(filters, defaults).toString(), [filters, defaults]);
  useEffect(() => {
    if (address !== searchParams.toString()) setSearchParams(address, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address]);

  const seq = useRef(0);
  const load = useCallback(async () => {
    const mine = ++seq.current;
    setError(null);
    if (problem) {
      // Numbers of another period must not stand under this one.
      setReport(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const response = await api.get("/tasks/statistics", { params: toStatisticsParams(filters) });
      if (mine === seq.current) setReport(response.data.data);
    } catch (err) {
      if (mine !== seq.current) return;
      const parsed = parseApiError(err);
      setReport(null);
      setError(parsed.message);
      setStatus(parsed.status);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [filters, problem]);

  useEffect(() => {
    load();
  }, [load]);

  const change = useCallback((patch) => setFilters((prev) => ({ ...prev, ...patch })), []);

  return (
    <Fragment>
      <Helmet>
        <title>الراقي ERP | إحصائيات المهام</title>
      </Helmet>
      <PageHeader homepage="إحصائيات المهام" activepage="المهام" page="إحصائيات المهام" />

      <Card className="custom-card">
        <Card.Body className="pb-2">
          <StatisticsFilterBar filters={filters} problem={problem} onChange={change} />
        </Card.Body>
      </Card>

      <StatePanel loading={loading} error={error} onRetry={status === 403 ? undefined : load}>
        {report && (
          <>
            <p className="text-muted">
              الفترة من <span dir="ltr">{report.from}</span> إلى <span dir="ltr">{report.to}</span>. النسبة = (في موعدها + نصف
              المتأخرة) ÷ المحسوبة. تُحسب المهمة في الفترة التي يقع فيها موعدها، ولا تُحسب قبل أن يحين.
            </p>
            <Row className="g-3 mb-3">
              <Col xs={6} md={3} xl={2}>
                <Card className="custom-card h-100 mb-0">
                  <Card.Body>
                    <div className="text-muted small">النسبة</div>
                    <div className="fs-3 fw-semibold text-end" dir="ltr">
                      {rateText(report.totals)}
                    </div>
                  </Card.Body>
                </Card>
              </Col>
              <Col xs={6} md={3} xl={2}>
                <Card className="custom-card h-100 mb-0">
                  <Card.Body>
                    <div className="text-muted small">الموظفون</div>
                    <div className="fs-3 fw-semibold">{report.totals.employees}</div>
                  </Card.Body>
                </Card>
              </Col>
              {COUNTS.map((c) => (
                <Col xs={6} md={3} xl={2} key={c.key}>
                  <Card className="custom-card h-100 mb-0">
                    <Card.Body>
                      <div className="text-muted small">{c.label}</div>
                      <div className="fs-3 fw-semibold">{report.totals[c.key]}</div>
                    </Card.Body>
                  </Card>
                </Col>
              ))}
            </Row>

            <Card className="custom-card">
              <Card.Header className="d-block">
                <Card.Title>الوحدات</Card.Title>
                <div className="text-muted small">كل صف يجمع موظفي الوحدة نفسها، دون الوحدات التي تحتها.</div>
              </Card.Header>
              <Card.Body>
                <CountsTable
                  first={["الوحدة", "الموظفون"]}
                  rows={report.units}
                  emptyMessage="لا توجد مهام في هذه الفترة"
                  head={(row) => (
                    <>
                      <td>{row.department?.name ?? "بلا وحدة"}</td>
                      <td>{row.employees}</td>
                    </>
                  )}
                />
              </Card.Body>
            </Card>

            <Card className="custom-card">
              <Card.Header className="d-block">
                <Card.Title>الموظفون</Card.Title>
                <div className="text-muted small">من كانت له ثلاث مهام محسوبة أو أكثر يُقيَّم بها.</div>
              </Card.Header>
              <Card.Body>
                <CountsTable
                  first={["الموظف", "الوحدة"]}
                  rows={report.employees}
                  emptyMessage="لا توجد مهام في هذه الفترة"
                  head={(row) => (
                    <>
                      <td>
                        <div>{row.employee.full_name}</div>
                        <small className="text-muted">{row.employee.employee_number}</small>
                        {!row.applicable && <span className="badge bg-light text-muted ms-2">غير متاح للتقييم</span>}
                      </td>
                      <td>{row.department?.name ?? "—"}</td>
                    </>
                  )}
                />
              </Card.Body>
            </Card>
          </>
        )}
      </StatePanel>
    </Fragment>
  );
};

export default TaskStatistics;
