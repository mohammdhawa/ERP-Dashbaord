import { useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Form, Nav, Spinner, Table } from "react-bootstrap";
import { useNavigate, useSearchParams } from "react-router-dom";
import Swal from "sweetalert2";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import TablePaginationServer from "../../components/TablePaginationServer";
import api from "../../redux/api";
import { toastNotify } from "../../utils";
import { parseApiError } from "../../utils/apiHelpers";
import { CRITERIA, CYCLE_STATUS, criterionCode } from "../../data/performanceEnums";
import { leavingLinkHref } from "../documents/leavingLink";
import EvidenceModal from "./EvidenceModal";
import GridRow, { HR_CRITERIA } from "./GridRow";
import { afterSubmit, unsafeToLeave } from "./hrGrid";
import { useGridRows } from "./useGridRows";

// إدخال الموارد البشرية (API doc §23.7, §23.8; design §5.5): one row per
// person, each saving itself when it is left. Before a page, filter or tab
// change, and before a submit, every row is saved first; a row that could not
// be saved stops it. Submitting answers per row: refused rows keep their tick
// and show their errors after the page is read again.
const PER_PAGE = 25;
const UNSAVED = "تعذّر حفظ بعض الأسطر. أعد حفظها أولاً.";

const askToLeave = async () =>
  (
    await Swal.fire({
      title: "لم تُحفظ بعض الأسطر. هل تغادر؟",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "مغادرة",
      cancelButtonText: "البقاء",
      reverseButtons: true,
      customClass: { confirmButton: "btn btn-danger me-2", cancelButton: "btn btn-light me-2" },
      buttonsStyling: false,
    })
  ).isConfirmed;

const HrEntryGrid = () => {
  const navigate = useNavigate();
  // A returned HR part opens the grid on its cycle and person (design §5.9).
  const [searchParams] = useSearchParams();
  const grid = useGridRows();
  const { rows, replace, flush } = grid;
  const [options, setOptions] = useState({ cycles: [], divisions: [] });
  const [optionsLoaded, setOptionsLoaded] = useState(false);
  const [query, setQuery] = useState(() => ({
    cycle_id: searchParams.get("cycle_id") ?? "",
    division_id: "",
    search: searchParams.get("search") ?? "",
    state: "open",
    page: 1,
  }));
  const [searchText, setSearchText] = useState(() => searchParams.get("search") ?? "");
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [ticked, setTicked] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [evidence, setEvidence] = useState(null);
  const refused = useRef({});
  const seq = useRef(0);
  const readOnly = query.state === "submitted";

  // The cycles and إدارات this scorer has parts in (never another unit's).
  useEffect(() => {
    let gone = false;
    api
      .get("/performance/evaluations/filters", { params: { view: "hr_entry" } })
      .then((response) => {
        if (gone) return;
        const data = response.data.data;
        setOptions(data);
        const chosen = data.cycles.find((c) => c.status === CYCLE_STATUS.ENTRY) ?? data.cycles[0];
        setQuery((q) => ({ ...q, cycle_id: q.cycle_id || (chosen ? String(chosen.id) : "") }));
        setOptionsLoaded(true);
      })
      .catch((err) => {
        if (gone) return;
        setError(parseApiError(err).message);
        setOptionsLoaded(true);
        setLoading(false);
      });
    return () => {
      gone = true;
    };
  }, []);

  // A cycle's own إدارات.
  useEffect(() => {
    if (!query.cycle_id) return undefined;
    let gone = false;
    api
      .get("/performance/evaluations/filters", { params: { view: "hr_entry", cycle_id: query.cycle_id } })
      .then((response) => !gone && setOptions((o) => ({ ...o, divisions: response.data.data.divisions })))
      .catch(() => {});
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
          view: "hr_entry",
          state: query.state,
          cycle_id: query.cycle_id,
          division_id: query.division_id || undefined,
          search: query.search || undefined,
          page: query.page,
          per_page: PER_PAGE,
        },
      });
      if (mine !== seq.current) return;
      replace(response.data.data || [], refused.current);
      setMeta(response.data.meta || null);
      setError(null);
    } catch (err) {
      if (mine !== seq.current) return;
      setError(parseApiError(err).message);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [query, replace]);

  useEffect(() => {
    load();
  }, [load]);

  // Every change of what is shown saves first, and stops if a row cannot be.
  const change = async (patch) => {
    if (!(await flush())) {
      toastNotify(UNSAVED, "error");
      return;
    }
    refused.current = {};
    setTicked([]);
    setQuery((q) => ({ ...q, page: 1, ...patch }));
  };

  const unsafe = unsafeToLeave(rows);
  useEffect(() => {
    if (!unsafe) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsafe]);

  // In-app links ask too, caught before the router's own handler.
  useEffect(() => {
    if (!unsafe) return undefined;
    const guard = (event) => {
      const href = leavingLinkHref(event, event.target?.closest?.("a"), window.location);
      if (!href) return;
      event.preventDefault();
      event.stopPropagation();
      askToLeave().then((ok) => ok && navigate(href));
    };
    document.addEventListener("click", guard, true);
    return () => document.removeEventListener("click", guard, true);
  }, [unsafe, navigate]);

  const submit = async (ids) => {
    if (ids.length === 0 || submitting) return;
    setSubmitting(true);
    try {
      if (!(await flush())) {
        toastNotify(UNSAVED, "error");
        return;
      }
      const response = await api.post("/performance/evaluations/submit-hr", { evaluation_ids: ids });
      const outcome = afterSubmit(response.data.data, ids);
      toastNotify(response.data.message, outcome.ticked.length ? "warning" : "success");
      refused.current = outcome.refused;
      setTicked(outcome.ticked);
      await load();
    } catch (err) {
      toastNotify(parseApiError(err).message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const tick = (id, on) => setTicked((list) => (on ? [...new Set([...list, id])] : list.filter((x) => x !== id)));
  const allTicked = rows.length > 0 && rows.every((row) => ticked.includes(row.id));

  return (
    <>
      <Helmet>
        <title>إدخال الموارد البشرية</title>
      </Helmet>
      <PageHeader homepage="إدخال الموارد البشرية" activepage="تقييم الأداء" page="إدخال الموارد البشرية" />
      <Card className="custom-card">
        <Card.Body>
          {optionsLoaded && options.cycles.length === 0 && !error ? (
            <p className="text-muted text-center py-4 mb-0">لا شيء لإدخاله.</p>
          ) : (
            <>
              <div className="d-flex flex-wrap gap-2 align-items-end mb-3">
                <div>
                  <Form.Label htmlFor="g-cycle" className="small mb-1">
                    الدورة
                  </Form.Label>
                  <Form.Select id="g-cycle" value={query.cycle_id} onChange={(e) => change({ cycle_id: e.target.value, division_id: "" })}>
                    {options.cycles.map((cycle) => (
                      <option key={cycle.id} value={cycle.id}>
                        {cycle.label} — {cycle.status_label}
                      </option>
                    ))}
                  </Form.Select>
                </div>
                <div>
                  <Form.Label htmlFor="g-division" className="small mb-1">
                    الإدارة
                  </Form.Label>
                  <Form.Select id="g-division" value={query.division_id} onChange={(e) => change({ division_id: e.target.value })}>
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
                    <Form.Label htmlFor="g-search" className="small mb-1">
                      بحث بالاسم أو الرقم
                    </Form.Label>
                    <Form.Control id="g-search" value={searchText} maxLength={100} onChange={(e) => setSearchText(e.target.value)} />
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
                  // Locked while the page is read again or submitted: an edit
                  // made there would be replaced by the rows that come back.
                  <fieldset disabled={loading || submitting} style={{ opacity: loading || submitting ? 0.6 : 1 }}>
                  <Table responsive className="align-top">
                    <thead>
                      <tr>
                        {!readOnly && (
                          <th>
                            <Form.Check
                              aria-label="تحديد الصفحة"
                              checked={allTicked}
                              onChange={(e) => setTicked(e.target.checked ? rows.map((row) => row.id) : [])}
                            />
                          </th>
                        )}
                        <th>الموظف</th>
                        {HR_CRITERIA.map((c) => (
                          <th key={c}>
                            {criterionCode(c)} {CRITERIA[c]}
                            {c === 2 && <div className="small text-muted fw-normal">نصيب الموارد البشرية</div>}
                          </th>
                        ))}
                        <th>{readOnly ? "الرفع" : "الحالة"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => (
                        <GridRow
                          key={row.id}
                          row={row}
                          readOnly={readOnly}
                          ticked={ticked.includes(row.id)}
                          onTick={tick}
                          onEdit={grid.edit}
                          onConfirm={grid.confirm}
                          onLeave={grid.saveRow}
                          onRetry={grid.saveRow}
                          onDiscard={grid.discard}
                          onEvidence={(id, name) => setEvidence({ id, name })}
                        />
                      ))}
                    </tbody>
                  </Table>
                  </fieldset>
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

              {!readOnly && rows.length > 0 && (
                <div className="d-flex flex-wrap gap-2 mt-3">
                  <button type="button" className="btn btn-primary" disabled={submitting || ticked.length === 0} onClick={() => submit(ticked)}>
                    {submitting ? <Spinner animation="border" size="sm" /> : `رفع المحدد (${ticked.length})`}
                  </button>
                  <button type="button" className="btn btn-outline-primary" disabled={submitting} onClick={() => submit(rows.map((row) => row.id))}>
                    رفع الصفحة
                  </button>
                </div>
              )}
            </>
          )}
        </Card.Body>
      </Card>
      {evidence && <EvidenceModal evaluationId={evidence.id} title={evidence.name} onHide={() => setEvidence(null)} />}
    </>
  );
};

export default HrEntryGrid;
