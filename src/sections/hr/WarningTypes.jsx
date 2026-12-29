import { useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Alert, Card, Form, Modal, Spinner, Table } from "react-bootstrap";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { confirmDestructive, toastNotify } from "../../utils";
import { parseApiError } from "../../utils/apiHelpers";
import { WARNING_CRITERIA } from "../../data/performanceEnums";

// أنواع الإنذارات (API doc §8.4): HR's list, each type tied to the one
// evaluation criterion it is evidence for. A new warning must take one. A
// type already used cannot be deleted: the server retires it instead and says
// so, and its message is shown as it comes.

const emptyForm = { name: "", criterion: "" };

const TypeModal = ({ type, onClose, onSaved }) => {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(type?.id ? { name: type.name, criterion: type.criterion } : emptyForm);
    setErrors({});
  }, [type]);

  const save = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const body = { name: form.name.trim(), criterion: form.criterion === "" ? null : Number(form.criterion) };
      const response = type?.id
        ? await api.patch(`/hr/warning-types/${type.id}`, body)
        : await api.post("/hr/warning-types", body);
      toastNotify(response.data.message, "success");
      onSaved();
    } catch (err) {
      const parsed = parseApiError(err);
      setErrors(parsed.errors || { _general: [parsed.message] });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal show={Boolean(type)} onHide={onClose} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title as="h6">{type?.id ? "تعديل نوع الإنذار" : "نوع إنذار جديد"}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <form onSubmit={save} className="d-flex flex-column gap-3">
          <div>
            <Form.Label htmlFor="wt-name">الاسم *</Form.Label>
            <Form.Control
              id="wt-name"
              maxLength={100}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              isInvalid={Boolean(errors.name)}
              autoFocus
            />
            {errors.name && <div className="text-danger small mt-1">{errors.name[0]}</div>}
          </div>
          <div>
            <Form.Label htmlFor="wt-criterion">يُحسب على معيار *</Form.Label>
            <Form.Select
              id="wt-criterion"
              value={form.criterion}
              onChange={(e) => setForm((f) => ({ ...f, criterion: e.target.value }))}
              isInvalid={Boolean(errors.criterion)}
            >
              <option value="">اختر</option>
              {WARNING_CRITERIA.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Form.Select>
            {errors.criterion && <div className="text-danger small mt-1">{errors.criterion[0]}</div>}
          </div>
          {errors._general && <Alert variant="danger" className="mb-0 py-2">{errors._general[0]}</Alert>}
          <div className="d-flex gap-2">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <Spinner animation="border" size="sm" /> : "حفظ"}
            </button>
            <button type="button" className="btn btn-light" onClick={onClose} disabled={saving}>
              إلغاء
            </button>
          </div>
        </form>
      </Modal.Body>
    </Modal>
  );
};

const WarningTypes = () => {
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(null);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true);
    try {
      const response = await api.get("/hr/warning-types");
      if (mine !== seq.current) return;
      setTypes(response.data.data || []);
      setError(null);
    } catch (err) {
      if (mine !== seq.current) return;
      setError(parseApiError(err).message);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (type, request) => {
    setBusy(type.id);
    try {
      const response = await request();
      toastNotify(response.data.message, "success");
      await load();
    } catch (err) {
      toastNotify(parseApiError(err).message, "error");
    } finally {
      setBusy(null);
    }
  };

  const toggle = (type) => act(type, () => api.patch(`/hr/warning-types/${type.id}`, { is_active: !type.is_active }));

  const remove = async (type) => {
    const sure = await confirmDestructive({
      action: "حذف نوع الإنذار",
      subject: type.name,
      text: "إن كان النوع قد استُعمل في إنذار فسيُوقف بدلاً من حذفه.",
    });
    if (sure) act(type, () => api.delete(`/hr/warning-types/${type.id}`));
  };

  return (
    <>
      <Helmet>
        <title>أنواع الإنذارات</title>
      </Helmet>
      <PageHeader homepage="أنواع الإنذارات" activepage="الموارد البشرية" page="أنواع الإنذارات">
        <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>
          نوع جديد
        </button>
      </PageHeader>
      <Card className="custom-card">
        <Card.Body>
          <p className="text-muted small">
            كل إنذار جديد يأخذ نوعاً من هذه القائمة، ويُحسب دليلاً على المعيار المرتبط به في تقييم الأداء.
          </p>
          <StatePanel loading={loading} error={error} onRetry={load}>
            {types.length === 0 ? (
              <p className="text-muted text-center py-4 mb-0">لا أنواع بعد.</p>
            ) : (
              <Table responsive className="text-nowrap align-middle">
                <thead>
                  <tr>
                    <th>الاسم</th>
                    <th>المعيار</th>
                    <th>الحالة</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {types.map((type) => (
                    <tr key={type.id}>
                      <td>{type.name}</td>
                      <td>{type.criterion_label}</td>
                      <td>
                        {type.is_active ? (
                          <span className="badge bg-success-transparent">نشط</span>
                        ) : (
                          <span className="badge bg-secondary-transparent">موقوف</span>
                        )}
                      </td>
                      <td className="d-flex gap-2 justify-content-end">
                        <button type="button" className="btn btn-sm btn-light" onClick={() => setEditing(type)} disabled={busy === type.id}>
                          تعديل
                        </button>
                        <button type="button" className="btn btn-sm btn-light" onClick={() => toggle(type)} disabled={busy === type.id}>
                          {type.is_active ? "إيقاف" : "تفعيل"}
                        </button>
                        <button type="button" className="btn btn-sm btn-danger-light" onClick={() => remove(type)} disabled={busy === type.id}>
                          حذف
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </StatePanel>
        </Card.Body>
      </Card>
      <TypeModal
        type={editing}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          load();
        }}
      />
    </>
  );
};

export default WarningTypes;
