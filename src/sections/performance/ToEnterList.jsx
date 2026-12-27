import { useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Badge, Card, Form, Nav, Table } from "react-bootstrap";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import TablePaginationServer from "../../components/TablePaginationServer";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { hasPermission } from "../../data/permissionsCatalog";
import { CYCLE_STATUS } from "../../data/performanceEnums";

const BASE = import.meta.env.BASE_URL;
const PER_PAGE = 25;

// «عليّ إدخالها» (API doc §23.8, `view=to_enter`; design §5.1): the manager's
// parts this reader may enter — those passed up to them included — or those
// they submitted. Open to any account: the server lists what the reader has.
// The entry notifications open it for HR's scorers too, who are pointed on.
const ToEnterList = () => {
  const navigate = useNavigate();
  const { permissions } = useSelector((state) => state.auth);
  const scores = hasPermission(permissions, "performance.evaluations.score");
  const [options, setOptions] = useState({ cycles: [], divisions: [] });
  const [query, setQuery] = useState({ cycle_id: "", division_id: "", search: "", state: "open", page: 1 });
  const [searchText, setSearchText] = useState("");
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seq = useRef(0);
  const submitted = query.state === "submitted";

  useEffect(() => {
    let gone = false;
    api
      .get("/performance/evaluations/filters", { params: { view: "to_enter", cycle_id: query.cycle_id || undefined } })
      .then((response) => {
        if (gone) return;
        const data = response.data.data;
        setOptions(data);
        if (!query.cycle_id) {
          const chosen = data.cycles.find((c) => c.status === CYCLE_STATUS.ENTRY) ?? data.cycles[0];
          if (chosen) setQuery((q) => ({ ...q, cycle_id: String(chosen.id) }));
          else setLoading(false);
        }
      })
      .catch((err) => {
        if (gone) return;
        setError(parseApiError(err).message);
        setLoading(false);
      });
    return () => {
      gone = true;
    };
  }, [query.cycle_id]);

  const load = useCallback(async () => {
    if (!query.cycle_id) return;
    const mine = ++seq.current;
    setLoading(true);
    try {
      const response = await api.get("/performance/evaluations", {
        params: {
          view: "to_enter",
          state: query.state,
          cycle_id: query.cycle_id,
          division_id: query.division_id || undefined,
          search: query.search || undefined,
          page: query.page,
          per_page: PER_PAGE,
        },
      });
      if (mine !== seq.current) return;
      setRows(response.data.data || []);
      setMeta(response.data.meta || null);
      setError(null);
    } catch (err) {
      if (mine !== seq.current) return;
      setError(parseApiError(err).message);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  const change = (patch) => setQuery((q) => ({ ...q, page: 1, ...patch }));
  const open = (row) => navigate(`${BASE}performance/entry/${row.id}`, { state: { passedUp: Boolean(row.passed_up) } });

  return (
    <>
      <Helmet>
        <title>عليّ إدخالها</title>
      </Helmet>
      <PageHeader homepage="عليّ إدخالها" activepage="تقييم الأداء" page="عليّ إدخالها" />
      {scores && (
        <div className="alert alert-info py-2">
          لديك أيضاً جزء الموارد البشرية: <Link to={`${BASE}performance/hr-entry`}>إدخال الموارد البشرية</Link>
        </div>
      )}
      <Card className="custom-card">
        <Card.Body>
          {!loading && options.cycles.length === 0 && !error ? (
            <p className="text-muted text-center py-4 mb-0">لا شيء لإدخاله.</p>
          ) : (
            <>
              <div className="d-flex flex-wrap gap-2 align-items-end mb-3">
                <div>
                  <Form.Label htmlFor="te-cycle" className="small mb-1">
                    الدورة
                  </Form.Label>
                  <Form.Select id="te-cycle" value={query.cycle_id} onChange={(e) => change({ cycle_id: e.target.value, division_id: "" })}>
                    {options.cycles.map((cycle) => (
                      <option key={cycle.id} value={cycle.id}>
                        {cycle.label} — {cycle.status_label}
                      </option>
                    ))}
                  </Form.Select>
                </div>
                <div>
                  <Form.Label htmlFor="te-division" className="small mb-1">
                    الإدارة
                  </Form.Label>
                  <Form.Select id="te-division" value={query.division_id} onChange={(e) => change({ division_id: e.target.value })}>
                    <option value="">كل الإدارات</option>
                    {options.divisions.map((division) => (
                      <option key={division.id} value={division.id}>
                        {division.name}
                      </option>
                    ))}
                  </Form.Select>
                </div>
                <form
                  className="d-flex gap-2 align-items-end"
                  onSubmit={(e) => {
                    e.preventDefault();
                    change({ search: searchText.trim() });
                  }}
                >
                  <div>
                    <Form.Label htmlFor="te-search" className="small mb-1">
                      بحث بالاسم أو الرقم
                    </Form.Label>
                    <Form.Control id="te-search" value={searchText} maxLength={100} onChange={(e) => setSearchText(e.target.value)} />
                  </div>
                  <button type="submit" className="btn btn-light">
                    بحث
                  </button>
                </form>
              </div>

              <Nav variant="tabs" className="mb-3" activeKey={query.state} onSelect={(key) => key !== query.state && change({ state: key })}>
                <Nav.Item>
                  <Nav.Link eventKey="open">مفتوح</Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link eventKey="submitted">مرفوع</Nav.Link>
                </Nav.Item>
              </Nav>

              <StatePanel loading={loading && rows.length === 0} error={error} onRetry={load}>
                {rows.length === 0 ? (
                  <p className="text-muted text-center py-4 mb-0">لا أحد في هذه التصفية.</p>
                ) : (
                  <Table responsive hover className="align-middle">
                    <thead>
                      <tr>
                        <th>الموظف</th>
                        <th>الوحدة</th>
                        <th>المهلة</th>
                        <th>{submitted ? "الرفع" : ""}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => (
                        <tr key={row.id} role="button" onClick={() => open(row)}>
                          <td>
                            <Link
                              to={`${BASE}performance/entry/${row.id}`}
                              state={{ passedUp: Boolean(row.passed_up) }}
                              onClick={(e) => e.stopPropagation()}
                            >
                              {row.employee?.full_name}
                            </Link>
                            <div className="small text-muted" dir="ltr">
                              {row.employee?.employee_number}
                            </div>
                          </td>
                          <td>{row.unit?.name ?? "—"}</td>
                          <td>
                            <span dir="ltr">{row.due_on}</span>
                            {row.late && (
                              <Badge bg="danger-transparent" text="danger" className="ms-2">
                                متأخر
                              </Badge>
                            )}
                          </td>
                          <td className="small">
                            {submitted ? (
                              <>
                                رفعه {row.submitted_by?.full_name ?? "—"}
                                <div dir="ltr" className="text-muted">
                                  {row.submitted_at?.slice(0, 10)}
                                </div>
                              </>
                            ) : (
                              <div className="d-flex gap-1 flex-wrap">
                                {row.passed_up && <Badge bg="warning-transparent" text="warning">انتقل إليّ</Badge>}
                                {row.has_draft && <Badge bg="info-transparent" text="info">مسودة</Badge>}
                              </div>
                            )}
                          </td>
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
                  onPageChange={(page) => setQuery((q) => ({ ...q, page }))}
                  showPageSizeSelector={false}
                />
              )}
            </>
          )}
        </Card.Body>
      </Card>
    </>
  );
};

export default ToEnterList;
