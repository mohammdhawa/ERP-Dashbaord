import { Fragment, useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Col, Form, Modal, Row, Spinner, Table } from "react-bootstrap";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { confirmDestructive, toastNotify } from "../../utils";

// تصنيفات القوالب (§20.15): name and order, with how many active templates each
// holds. A category with templates is not deleted (the server's 422).
const TemplateCategories = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get("/documents/template-categories");
      setRows(response.data.data || []);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (category) => {
    const ok = await confirmDestructive({ action: "حذف التصنيف", subject: category.name, text: "يُحذف التصنيف من القوائم." });
    if (!ok) return;
    try {
      const response = await api.delete(`/documents/template-categories/${category.id}`);
      toastNotify(response.data.message, "success");
      load();
    } catch (err) {
      toastNotify(parseApiError(err).message, "error");
    }
  };

  return (
    <Fragment>
      <Helmet>
        <title>الراقي ERP | تصنيفات القوالب</title>
      </Helmet>
      <PageHeader homepage="تصنيفات القوالب" activepage="المستندات" page="تصنيفات القوالب" />
      <Row>
        <Col xl={8}>
          <Card className="custom-card">
            <Card.Body>
              <div className="d-flex justify-content-end mb-3">
                <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>
                  تصنيف جديد
                </button>
              </div>
              <StatePanel loading={loading} error={error} onRetry={load}>
                <Table hover className="mb-0">
                  <thead>
                    <tr>
                      <th>الاسم</th>
                      <th>الترتيب</th>
                      <th>القوالب</th>
                      <th aria-label="إجراءات"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length === 0 && (
                      <tr>
                        <td colSpan={4} className="text-center text-muted">
                          لا توجد تصنيفات
                        </td>
                      </tr>
                    )}
                    {rows.map((c) => (
                      <tr key={c.id}>
                        <td>{c.name}</td>
                        <td>{c.sort}</td>
                        <td>{c.templates_count}</td>
                        <td className="text-end">
                          <button type="button" className="btn btn-sm btn-light me-1" onClick={() => setEditing(c)}>
                            تعديل
                          </button>
                          <button type="button" className="btn btn-sm btn-danger-light" onClick={() => remove(c)}>
                            حذف
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </StatePanel>
            </Card.Body>
          </Card>
        </Col>
      </Row>
      <CategoryFormModal
        category={editing}
        onHide={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          load();
        }}
      />
    </Fragment>
  );
};

const CategoryFormModal = ({ category, onHide, onSaved }) => {
  const [name, setName] = useState("");
  const [sort, setSort] = useState("");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (category) {
      setName(category.name ?? "");
      setSort(category.sort == null ? "" : String(category.sort));
      setErrors({});
    }
  }, [category]);

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    if (!name.trim()) {
      setErrors({ name: "اسم التصنيف مطلوب." });
      return;
    }
    setSaving(true);
    setErrors({});
    const body = { name: name.trim(), ...(sort === "" ? {} : { sort: Number(sort) }) };
    try {
      const response = category.id
        ? await api.put(`/documents/template-categories/${category.id}`, body)
        : await api.post("/documents/template-categories", body);
      toastNotify(response.data.message, "success");
      onSaved();
    } catch (err) {
      const parsed = parseApiError(err);
      setErrors({ name: parsed.errors?.name?.[0], sort: parsed.errors?.sort?.[0], message: parsed.errors ? null : parsed.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal show={category !== null} onHide={saving ? undefined : onHide} centered>
      <Modal.Header closeButton={!saving}>
        <Modal.Title as="h6">{category?.id ? "تعديل التصنيف" : "تصنيف جديد"}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <form onSubmit={submit} className="d-flex flex-column gap-3">
          <div>
            <Form.Label htmlFor="category-name">اسم التصنيف *</Form.Label>
            <Form.Control id="category-name" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} isInvalid={!!errors.name} autoFocus />
            {errors.name && <div className="text-danger small mt-1">{errors.name}</div>}
          </div>
          <div>
            <Form.Label htmlFor="category-sort">الترتيب</Form.Label>
            <Form.Control
              id="category-sort"
              type="number"
              min={0}
              max={65535}
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              isInvalid={!!errors.sort}
            />
            {errors.sort && <div className="text-danger small mt-1">{errors.sort}</div>}
          </div>
          {errors.message && <div className="text-danger small">{errors.message}</div>}
          <div className="d-flex gap-2">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <Spinner animation="border" size="sm" /> : "حفظ"}
            </button>
            <button type="button" className="btn btn-light" onClick={onHide} disabled={saving}>
              إلغاء
            </button>
          </div>
        </form>
      </Modal.Body>
    </Modal>
  );
};

export default TemplateCategories;
