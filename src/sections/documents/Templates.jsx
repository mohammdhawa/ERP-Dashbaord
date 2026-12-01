import { Fragment, useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Col, Form, Row } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader } from "../../components";
import DataTableServer from "../../components/DataTableServer";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { confirmDestructive, toastNotify } from "../../utils";
import { fromTemplate, toTemplateBody } from "./templatePayload";

const PER_PAGE = 15;
const base = import.meta.env.BASE_URL;
const SEARCH_DELAY_MS = 300;

// القوالب (§20.15), for documents.templates.manage: every template, active or
// not, with editing, switching on and off, and deleting one never used.
const Templates = () => {
  const navigate = useNavigate();
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(PER_PAGE);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setQuery(search.trim());
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { status, page, per_page: itemsPerPage };
      if (query) params.search = query;
      const response = await api.get("/documents/templates", { params });
      setRows(response.data.data || []);
      setMeta(response.data.meta || null);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [status, query, page, itemsPerPage]);

  useEffect(() => {
    load();
  }, [load]);

  // Switching on or off is a PUT of the whole template (§20.15).
  const toggle = async (template) => {
    try {
      const response = await api.put(`/documents/templates/${template.id}`, {
        ...toTemplateBody(fromTemplate(template)),
        is_active: !template.is_active,
      });
      toastNotify(response.data.message, "success");
      load();
    } catch (err) {
      toastNotify(parseApiError(err).message, "error");
    }
  };

  const remove = async (template) => {
    const ok = await confirmDestructive({
      action: "حذف القالب",
      subject: template.name,
      text: "يُحذف القالب نهائياً من القوائم.",
    });
    if (!ok) return;
    try {
      const response = await api.delete(`/documents/templates/${template.id}`);
      toastNotify(response.data.message, "success");
      load();
    } catch (err) {
      toastNotify(parseApiError(err).message, "error");
    }
  };

  const columns = [
    { key: "name", label: "الاسم", render: (name) => <span className="fw-semibold">{name}</span> },
    { key: "category", label: "التصنيف", render: (category) => category?.name || "—" },
    { key: "for_employees", label: "النوع", render: (v) => (v ? "للموظفين" : "بين المدراء") },
    {
      key: "is_active",
      label: "الحالة",
      render: (v) => <span className={`badge ${v ? "bg-success-transparent" : "bg-secondary-transparent"}`}>{v ? "مفعّل" : "موقوف"}</span>,
    },
    { key: "version", label: "الإصدار" },
    { key: "in_use", label: "مستخدم", render: (v) => (v ? "نعم" : "لا") },
  ];

  return (
    <Fragment>
      <Helmet>
        <title>الراقي ERP | القوالب</title>
      </Helmet>
      <PageHeader homepage="القوالب" activepage="المستندات" page="القوالب" />
      <Row>
        <Col xl={12}>
          <Card className="custom-card">
            <Card.Body>
              <Row className="g-3 mb-3 align-items-end">
                <Col md={4}>
                  <Form.Label htmlFor="templates-search">بحث</Form.Label>
                  <Form.Control
                    id="templates-search"
                    type="search"
                    maxLength={200}
                    placeholder="ابحث باسم القالب"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </Col>
                <Col md={3}>
                  <Form.Label htmlFor="templates-status">الحالة</Form.Label>
                  <Form.Select
                    id="templates-status"
                    value={status}
                    onChange={(e) => {
                      setPage(1);
                      setStatus(e.target.value);
                    }}
                  >
                    <option value="all">الكل</option>
                    <option value="active">مفعّل</option>
                    <option value="inactive">موقوف</option>
                  </Form.Select>
                </Col>
                <Col md="auto" className="ms-auto d-flex gap-2">
                  <Link className="btn btn-light" to={`${base}documents/template-categories`}>
                    التصنيفات
                  </Link>
                  <Link className="btn btn-primary" to={`${base}documents/templates/new`}>
                    قالب جديد
                  </Link>
                </Col>
              </Row>
              <DataTableServer
                columns={columns}
                data={rows}
                loading={loading}
                error={error}
                onRetry={load}
                emptyMessage="لا توجد قوالب"
                currentPage={meta?.current_page || page}
                totalPages={meta?.last_page || 1}
                dataCount={meta?.total || 0}
                onPageChange={setPage}
                itemsPerPage={meta?.per_page ?? itemsPerPage}
                onItemsPerPageChange={setItemsPerPage}
                showActions
                onRowClick={(row) => navigate(`${base}documents/templates/${row.id}`)}
                renderActions={(row) => (
                  <div className="d-flex gap-1">
                    <Link className="btn btn-sm btn-light" to={`${base}documents/templates/${row.id}`}>
                      تعديل
                    </Link>
                    <button type="button" className="btn btn-sm btn-light" onClick={() => toggle(row)}>
                      {row.is_active ? "إيقاف" : "تفعيل"}
                    </button>
                    {!row.in_use && (
                      <button type="button" className="btn btn-sm btn-danger-light" onClick={() => remove(row)}>
                        حذف
                      </button>
                    )}
                  </div>
                )}
              />
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Fragment>
  );
};

export default Templates;
