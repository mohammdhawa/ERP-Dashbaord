import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Form, Table } from "react-bootstrap";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import TablePaginationServer from "../../components/TablePaginationServer";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { EVALUATION_STATUS_LABELS } from "../../data/performanceEnums";
import { changed, isFiltered, pageInstead, paramsOf, queryFromSearch, searchOf } from "./listQuery";

const BASE = import.meta.env.BASE_URL;

// A list of evaluations the reader opens (API doc §23.8): `awaiting_me` or
// `unit`. The server cuts it to what is theirs. The filters are the address,
// so Back from an evaluation returns to the same rows.
const EvaluationsList = ({ view, path, title, empty, columns, header = null }) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const address = searchParams.toString();
  const query = useMemo(() => {
    const search = new URLSearchParams(address);
    return queryFromSearch((key) => search.get(key), view);
  }, [address, view]);
  const [options, setOptions] = useState({ cycles: [], divisions: [] });
  const [searchText, setSearchText] = useState(query.search);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seq = useRef(0);

  useEffect(() => {
    let gone = false;
    api
      .get("/performance/evaluations/filters", { params: { view, cycle_id: query.cycle_id || undefined } })
      .then((response) => !gone && setOptions(response.data.data))
      // The list still answers without its filters; its own error is shown.
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [view, query.cycle_id]);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true);
    try {
      const response = await api.get("/performance/evaluations", { params: paramsOf(view, query) });
      if (mine !== seq.current) return;
      const found = response.data.data || [];
      const instead = pageInstead({ page: query.page, rows: found, meta: response.data.meta });
      if (instead) {
        // Still loading: the address asks for that page now.
        seq.current++;
        setSearchParams(searchOf({ ...query, page: instead }), { replace: true });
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
  }, [view, query, setSearchParams]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setSearchText(query.search);
  }, [query.search]);

  const go = (next) => setSearchParams(searchOf(next), { replace: true });
  const change = (patch) => go(changed(query, patch));
  const target = (row) => `${BASE}performance/evaluations/${row.id}`;
  const state = { from: `${path}${address ? `?${address}` : ""}` };
  // An address may hold a cycle or unit the reader has nothing in: say so
  // rather than show another's name.
  const known = (list, id) => id === "" || list.some((item) => String(item.id) === id);

  return (
    <>
      <Helmet>
        <title>{title}</title>
      </Helmet>
      <PageHeader homepage={title} activepage="تقييم الأداء" page={title} />
      {header}
      <Card className="custom-card">
        <Card.Body>
          <div className="d-flex flex-wrap gap-2 align-items-end mb-3">
            <div>
              <Form.Label htmlFor="ev-cycle" className="small mb-1">
                الدورة
              </Form.Label>
              <Form.Select id="ev-cycle" value={query.cycle_id} onChange={(e) => change({ cycle_id: e.target.value })}>
                <option value="">كل الدورات</option>
                {!known(options.cycles, query.cycle_id) && <option value={query.cycle_id}>دورة أخرى</option>}
                {options.cycles.map((cycle) => (
                  <option key={cycle.id} value={cycle.id}>
                    {cycle.label} — {cycle.status_label}
                  </option>
                ))}
              </Form.Select>
            </div>
            <div>
              <Form.Label htmlFor="ev-division" className="small mb-1">
                الإدارة
              </Form.Label>
              <Form.Select id="ev-division" value={query.division_id} onChange={(e) => change({ division_id: e.target.value })}>
                <option value="">كل الإدارات</option>
                {!known(options.divisions, query.division_id) && <option value={query.division_id}>إدارة أخرى</option>}
                {options.divisions.map((division) => (
                  <option key={division.id} value={division.id}>
                    {division.name}
                  </option>
                ))}
              </Form.Select>
            </div>
            {view === "unit" && (
              <div>
                <Form.Label htmlFor="ev-status" className="small mb-1">
                  الحالة
                </Form.Label>
                <Form.Select id="ev-status" value={query.status} onChange={(e) => change({ status: e.target.value })}>
                  <option value="">كل الحالات</option>
                  {Object.entries(EVALUATION_STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Form.Select>
              </div>
            )}
            <form
              className="d-flex gap-2 align-items-end"
              onSubmit={(e) => {
                e.preventDefault();
                change({ search: searchText.trim() });
              }}
            >
              <div>
                <Form.Label htmlFor="ev-search" className="small mb-1">
                  بحث بالاسم أو الرقم
                </Form.Label>
                <Form.Control id="ev-search" value={searchText} maxLength={100} onChange={(e) => setSearchText(e.target.value)} />
              </div>
              <button type="submit" className="btn btn-light">
                بحث
              </button>
            </form>
          </div>

          <StatePanel loading={loading && rows.length === 0} error={error} onRetry={load}>
            {rows.length === 0 ? (
              <p className="text-muted text-center py-4 mb-0">{isFiltered(query) ? "لا نتائج لهذه التصفية." : empty}</p>
            ) : (
              <Table responsive hover className="align-middle">
                <thead>
                  <tr>
                    <th>الموظف</th>
                    {columns.map((column) => (
                      <th key={column.title}>{column.title}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} role="button" onClick={() => navigate(target(row), { state })}>
                      <td>
                        <Link to={target(row)} state={state} onClick={(e) => e.stopPropagation()}>
                          {row.employee?.full_name}
                        </Link>
                        <div className="small text-muted" dir="ltr">
                          {row.employee?.employee_number}
                        </div>
                      </td>
                      {columns.map((column) => (
                        <td key={column.title}>{column.cell(row)}</td>
                      ))}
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
              onPageChange={(page) => go({ ...query, page })}
              showPageSizeSelector={false}
            />
          )}
        </Card.Body>
      </Card>
    </>
  );
};

export default EvaluationsList;
