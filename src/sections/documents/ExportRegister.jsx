import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import Select from "react-select";
import { Card, Col, Form, Row } from "react-bootstrap";
import { useSelector } from "react-redux";
import { PageHeader } from "../../components";
import DataTableServer from "../../components/DataTableServer";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { hasPermission } from "../../data/permissionsCatalog";
import { parseApiError } from "../../utils/apiHelpers";
import { formatAbsolute } from "../system/auditFormat";
import { useResourceOptions } from "../departments/useResourceOptions";
import { StatusBadge } from "./documentColumns";
import { registerToOpen } from "./registerView";

const PER_PAGE = 15;
const SEARCH_DELAY_MS = 300;
const dash = <span className="text-muted">—</span>;

// Only the root and the divisions keep a register (§20.16).
const registerUnit = (d) => (d.level === 1 || d.level === 2 ? { value: d.id, label: d.name } : null);

// سجل الصادر (§20.16): every صادر number of one إدارة's register, newest first,
// deleted documents marked «محذوف». Its own manager reads it; documents.view
// reads every register.
const ExportRegister = () => {
  const abilities = useSelector((state) => state.documentAbilities.data);
  const { permissions } = useSelector((state) => state.auth);
  const canViewAll = hasPermission(permissions, "documents.view");
  const canPickUnit = canViewAll && hasPermission(permissions, "departments.view");
  const units = useResourceOptions("/departments", (d) => registerUnit(d) ?? { value: null }, canPickUnit);
  const registerOptions = useMemo(() => units.options.filter((o) => o.value !== null), [units.options]);

  const [picked, setPicked] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(PER_PAGE);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const registerId = registerToOpen({ abilities, canViewAll, picked });
  const name =
    registerOptions.find((o) => o.value === registerId)?.label ??
    (abilities?.register?.id === registerId ? abilities.register.name : "");

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setQuery(search.trim());
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    if (registerId === null) return;
    setLoading(true);
    setError(null);
    try {
      const params = { page, per_page: itemsPerPage };
      if (query) params.search = query;
      const response = await api.get(`/documents/registers/${registerId}`, { params });
      setRows(response.data.data || []);
      setMeta(response.data.meta || null);
    } catch (err) {
      setError(parseApiError(err).message);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [registerId, query, page, itemsPerPage]);

  useEffect(() => {
    load();
  }, [load]);

  const columns = [
    { key: "export_number", label: "رقم الصادر", render: (v) => <span dir="ltr">{v}</span> },
    { key: "reference", label: "المرجع", render: (v) => (v ? <span dir="ltr">{v}</span> : dash) },
    { key: "title", label: "العنوان" },
    { key: "created_at", label: "التاريخ", nowrap: true, render: (v) => (v ? <span dir="ltr">{formatAbsolute(v)}</span> : dash) },
    { key: "creator", label: "المنشئ", render: (creator) => creator?.full_name || dash },
    {
      key: "status",
      label: "الحالة",
      render: (status, row) =>
        row.deleted ? <span className="badge bg-dark-transparent">{row.deleted_label}</span> : <StatusBadge status={status} />,
    },
  ];

  const title = name ? `سجل الصادر — ${name}` : "سجل الصادر";

  return (
    <Fragment>
      <Helmet>
        <title>الراقي ERP | سجل الصادر</title>
      </Helmet>
      <PageHeader homepage={title} activepage="المستندات" page="سجل الصادر" />
      <Row>
        <Col xl={12}>
          <Card className="custom-card">
            <Card.Body>
              {!abilities && !canViewAll ? (
                <StatePanel loading />
              ) : registerId === null && !canPickUnit ? (
                <StatePanel error="لا يطّلع على سجل الصادر إلا مدير الإدارة أو من يملك صلاحية عرض المستندات." />
              ) : (
                <>
                  <Row className="g-3 mb-3 align-items-end">
                    {canPickUnit && (
                      <Col md={4}>
                        <Form.Label htmlFor="register-unit">الإدارة</Form.Label>
                        <Select
                          inputId="register-unit"
                          classNamePrefix="Select2"
                          options={registerOptions}
                          isLoading={units.loading}
                          value={registerOptions.find((o) => o.value === registerId) || null}
                          onChange={(opt) => {
                            setPage(1);
                            setPicked(opt ? String(opt.value) : "");
                          }}
                          placeholder="اختر الإدارة"
                        />
                      </Col>
                    )}
                    <Col md={4}>
                      <Form.Label htmlFor="register-search">بحث</Form.Label>
                      <Form.Control
                        id="register-search"
                        type="search"
                        maxLength={200}
                        placeholder="ابحث بالعنوان أو المرجع أو الرقم"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                      />
                    </Col>
                  </Row>
                  {registerId === null ? (
                    <p className="text-muted">اختر الإدارة لعرض سجلها.</p>
                  ) : (
                    <DataTableServer
                      columns={columns}
                      data={rows}
                      loading={loading}
                      error={error}
                      onRetry={load}
                      emptyMessage="لا توجد أرقام صادر في هذا السجل"
                      currentPage={meta?.current_page || page}
                      totalPages={meta?.last_page || 1}
                      dataCount={meta?.total || 0}
                      onPageChange={setPage}
                      itemsPerPage={meta?.per_page ?? itemsPerPage}
                      onItemsPerPageChange={setItemsPerPage}
                      showActions={false}
                    />
                  )}
                </>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Fragment>
  );
};

export default ExportRegister;
