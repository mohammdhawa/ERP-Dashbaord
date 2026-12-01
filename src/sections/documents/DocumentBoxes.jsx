import React, { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Col, Row } from "react-bootstrap";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { PageHeader } from "../../components";
import DataTableServer from "../../components/DataTableServer";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { toastNotify } from "../../utils";
import DocumentFilterBar from "./DocumentFilterBar";
import { documentColumns } from "./documentColumns";
import { BOXES, BOX_TITLES, documentFiltersFromSearch, toDocumentParams } from "./documentFilters";

const PER_PAGE = 15;
const SEARCH_DELAY_MS = 300;

// الواردة · الصادرة · مستنداتي · جميع المستندات (§20.7). The box is in the path,
// its filters and page in the query. `all` without documents.view answers the
// server's 403, shown as it is.
const DocumentBoxes = () => {
  const { box } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const known = BOXES.includes(box);

  const [filters, setFilters] = useState(() => documentFiltersFromSearch((k) => searchParams.get(k), box));
  const [page, setPage] = useState(() => Number(searchParams.get("page")) || 1);
  const [itemsPerPage, setItemsPerPage] = useState(PER_PAGE);
  const [search, setSearch] = useState(filters.search);

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // A 403 (the all box without documents.view) is final: no retry button.
  const [errorStatus, setErrorStatus] = useState(null);

  // Moving between boxes from the menu reuses this screen: start over from
  // the new URL.
  const lastBox = useRef(box);
  useEffect(() => {
    if (lastBox.current === box) return;
    lastBox.current = box;
    const next = documentFiltersFromSearch((k) => searchParams.get(k), box);
    setFilters(next);
    setSearch(next.search);
    setPage(Number(searchParams.get("page")) || 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [box]);

  // The search box waits for a pause in typing before it asks the server.
  useEffect(() => {
    if (search === filters.search) return undefined;
    const timer = setTimeout(() => {
      setPage(1);
      setFilters((prev) => ({ ...prev, search }));
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search, filters.search]);

  const params = useMemo(() => toDocumentParams(box, filters, page, itemsPerPage), [box, filters, page, itemsPerPage]);

  // The URL mirrors the filters and the page.
  useEffect(() => {
    if (!known) return;
    const next = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (key === "box" || key === "per_page" || (key === "page" && value === 1)) return;
      next.set(key, String(value));
    });
    if (next.toString() !== searchParams.toString()) setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, known]);

  const seq = useRef(0);
  const load = useCallback(async () => {
    if (!known) return;
    const mine = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const response = await api.get("/documents", { params });
      if (mine !== seq.current) return;
      const data = response.data.data || [];
      const nextMeta = response.data.meta || null;
      if (data.length === 0 && params.page > 1) {
        setPage(Math.min(params.page - 1, Math.max(nextMeta?.last_page || 1, 1)));
        return;
      }
      setRows(data);
      setMeta(nextMeta);
    } catch (err) {
      if (mine !== seq.current) return;
      const parsed = parseApiError(err);
      if (parsed.status === 0) toastNotify(parsed.message, "error");
      setError(parsed.message);
      setErrorStatus(parsed.status);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [params, known]);

  useEffect(() => {
    load();
  }, [load]);

  const change = (patch) => {
    if ("search" in patch) {
      setSearch(patch.search);
      return;
    }
    setPage(1);
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const title = BOX_TITLES[box] || "المستندات";

  return (
    <Fragment>
      <Helmet>
        <title>{`الراقي ERP | ${title}`}</title>
      </Helmet>
      <PageHeader homepage={title} activepage="المستندات" page={title} />

      <Row>
        <Col xl={12}>
          <Card className="custom-card">
            <Card.Body>
              {!known ? (
                <StatePanel error="صندوق المستندات غير صالح." />
              ) : (
                <>
                  <DocumentFilterBar box={box} filters={{ ...filters, search }} onChange={change} />
                  <DataTableServer
                    columns={documentColumns(box)}
                    data={rows}
                    loading={loading}
                    error={error}
                    onRetry={errorStatus === 403 ? undefined : load}
                    emptyMessage="لا توجد مستندات"
                    currentPage={meta?.current_page || page}
                    totalPages={meta?.last_page || 1}
                    dataCount={meta?.total || 0}
                    onPageChange={setPage}
                    itemsPerPage={meta?.per_page ?? itemsPerPage}
                    onItemsPerPageChange={setItemsPerPage}
                    showActions={false}
                    onRowClick={(row) =>
                      navigate(`${import.meta.env.BASE_URL}documents/${row.id}`, {
                        state: { from: `documents/box/${box}` },
                      })
                    }
                  />
                </>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Fragment>
  );
};

export default DocumentBoxes;
