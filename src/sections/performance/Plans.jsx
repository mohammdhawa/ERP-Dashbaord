import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Form, Nav, Table } from "react-bootstrap";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import TablePaginationServer from "../../components/TablePaginationServer";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { pageInstead } from "./listQuery";
import { PLAN_TABS, planQuery, planSearch } from "./planView";

const BASE = import.meta.env.BASE_URL;
const PER_PAGE = 25;

// خطط التحسين (API doc §23.14; design §5.8): the plans of the reader's people,
// those that end first on top. Its tab, search and page are the address.
const Plans = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const address = searchParams.toString();
  const query = useMemo(() => {
    const search = new URLSearchParams(address);
    return planQuery((key) => search.get(key));
  }, [address]);
  const [searchText, setSearchText] = useState(query.search);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true);
    try {
      const response = await api.get("/performance/plans", {
        params: { state: query.state, search: query.search || undefined, page: query.page, per_page: PER_PAGE },
      });
      if (mine !== seq.current) return;
      const found = response.data.data || [];
      const instead = pageInstead({ page: query.page, rows: found, meta: response.data.meta });
      if (instead) {
        // Still loading: the address asks for that page now.
        seq.current++;
        setSearchParams(planSearch({ ...query, page: instead }), { replace: true });
        return;
      }
      setRows(found);
      setMeta(response.data.meta || null);
      setError(null);
    } catch (err) {
      if (mine !== seq.current) return;
      setError(parseApiError(err).message);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [query, setSearchParams]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setSearchText(query.search);
  }, [query.search]);

  const change = (patch) => setSearchParams(planSearch({ ...query, page: 1, ...patch }), { replace: true });
  const target = (row) => `${BASE}performance/plans/${row.id}`;

  return (
    <>
      <Helmet>
        <title>خطط التحسين</title>
      </Helmet>
      <PageHeader homepage="خطط التحسين" activepage="تقييم الأداء" page="خطط التحسين" />
      <Card className="custom-card">
        <Card.Body>
          <form
            className="d-flex gap-2 align-items-end mb-3"
            onSubmit={(e) => {
              e.preventDefault();
              change({ search: searchText.trim() });
            }}
          >
            <div>
              <Form.Label htmlFor="pl-search" className="small mb-1">
                بحث بالاسم أو الرقم
              </Form.Label>
              <Form.Control id="pl-search" value={searchText} maxLength={100} onChange={(e) => setSearchText(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-light">
              بحث
            </button>
          </form>
          <Nav
            variant="tabs"
            className="mb-3"
            activeKey={query.state}
            onSelect={(key) => key !== query.state && change({ state: key })}
          >
            {PLAN_TABS.map((tab) => (
              <Nav.Item key={tab.key}>
                <Nav.Link eventKey={tab.key}>{tab.label}</Nav.Link>
              </Nav.Item>
            ))}
          </Nav>
          <StatePanel loading={loading && rows.length === 0} error={error} onRetry={load}>
            {rows.length === 0 ? (
              <p className="text-muted text-center py-4 mb-0">لا خطط هنا.</p>
            ) : (
              <Table responsive hover className="align-middle">
                <thead>
                  <tr>
                    <th>الموظف</th>
                    <th>الوحدة</th>
                    <th>عن الربع</th>
                    <th>من</th>
                    <th>حتى</th>
                    <th>الحالة</th>
                    <th>المهام</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} role="button" onClick={() => navigate(target(row))}>
                      <td>
                        <Link to={target(row)} onClick={(e) => e.stopPropagation()}>
                          {row.employee?.full_name}
                        </Link>
                        <div className="small text-muted" dir="ltr">
                          {row.employee?.employee_number}
                        </div>
                      </td>
                      <td>{row.unit?.name ?? "—"}</td>
                      <td>{row.cycle?.label}</td>
                      <td dir="ltr" className="text-nowrap">{row.opened_on}</td>
                      <td dir="ltr" className="text-nowrap">{row.ends_on}</td>
                      <td>{row.status?.label}</td>
                      <td>{row.tasks_count}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </StatePanel>
          {meta && meta.last_page > 1 && (
            <TablePaginationServer
              currentPage={meta.current_page}
              totalPages={meta.last_page}
              dataCount={meta.total}
              currentData={rows}
              itemsPerPage={meta.per_page}
              onPageChange={(page) => change({ page })}
              showPageSizeSelector={false}
            />
          )}
        </Card.Body>
      </Card>
    </>
  );
};

export default Plans;
