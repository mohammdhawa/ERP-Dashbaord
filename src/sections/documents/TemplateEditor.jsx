import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Alert, Card, Col, Form, Modal, Row, Spinner } from "react-bootstrap";
import { useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { LAYOUT_OPTIONS } from "../../data/documentEnums";
import { parseApiError } from "../../utils/apiHelpers";
import { confirmDiscardChanges, toastNotify } from "../../utils";
import FieldsEditor from "./FieldsEditor";
import PageEditor from "./editor/PageEditor";
import { leavingLinkHref } from "./leavingLink";
import { MAX_BODY_BYTES, bodyBytes, placeholderCatalog, unknownChips } from "./editor/pageChips";
import {
  emptyTemplateForm,
  fieldsProblems,
  fromTemplate,
  pageWasCleaned,
  prefixProblem,
  toTemplateBody,
} from "./templatePayload";

const base = import.meta.env.BASE_URL;

// The keys the ready-made «طلب شراء» layout reads (§20.15).
const PURCHASE_KEYS = ["vendor_name", "total_amount", "currency", "delivery_date", "items", "justification"];

// A 422 on a blob request arrives as a Blob; read it back as the envelope.
const blobError = async (err) => {
  const data = err?.response?.data;
  if (typeof Blob !== "undefined" && data instanceof Blob) {
    try {
      err.response.data = JSON.parse(await data.text());
    } catch {
      err.response.data = null;
    }
  }
  return parseApiError(err);
};

const firstErrors = (errors) => Object.values(errors ?? {}).flat();

// قالب جديد / تعديل القالب (§20.15): the template's facts, its fields and its
// page (written in the editor, or a ready-made layout), with a preview printed
// by the server and a save that may return a cleaned page.
const TemplateEditor = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const editing = id !== undefined && id !== "new";

  const [form, setForm] = useState(emptyTemplateForm);
  const [saved, setSaved] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(editing);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [problems, setProblems] = useState([]);
  const [cleaned, setCleaned] = useState(false);
  const [preview, setPreview] = useState(null);
  const [previewing, setPreviewing] = useState(false);

  useEffect(() => {
    api
      .get("/documents/template-categories")
      .then((response) => setCategories(response.data.data || []))
      .catch((err) => toastNotify(parseApiError(err).message, "error"));
  }, []);

  useEffect(() => {
    if (!editing) return;
    setLoading(true);
    api
      .get(`/documents/templates/${id}`)
      .then((response) => {
        const next = fromTemplate(response.data.data);
        setForm(next);
        setSaved(next);
      })
      .catch((err) => setLoadError(parseApiError(err).message))
      .finally(() => setLoading(false));
  }, [editing, id]);

  const dirty = useMemo(
    () => JSON.stringify(toTemplateBody(form)) !== JSON.stringify(toTemplateBody(saved ?? emptyTemplateForm())),
    [form, saved]
  );

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Any in-app link (sidebar, breadcrumbs, header) asks too while the page is
  // unsaved: caught on the document in the capture phase, before the router's
  // own handler, since BrowserRouter offers no blocker.
  useEffect(() => {
    if (!dirty) return undefined;
    const guard = (event) => {
      const href = leavingLinkHref(event, event.target?.closest?.("a"), window.location);
      if (!href) return;
      event.preventDefault();
      event.stopPropagation();
      confirmDiscardChanges().then((ok) => {
        if (ok) navigate(href);
      });
    };
    document.addEventListener("click", guard, true);
    return () => document.removeEventListener("click", guard, true);
  }, [dirty, navigate]);

  // Revoke the preview's object URL when it closes or changes.
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const catalog = useMemo(() => placeholderCatalog(form.fields, form.forEmployees), [form.fields, form.forEmployees]);
  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }));

  const check = () => {
    const list = [...fieldsProblems(form.fields)];
    const prefix = prefixProblem(form.referencePrefix);
    if (prefix) list.push(prefix);
    if (!form.name.trim()) list.push("اسم القالب مطلوب.");
    if (!form.categoryId) list.push("التصنيف مطلوب.");
    if (form.pageMode === "body") {
      if (bodyBytes(form.body) > MAX_BODY_BYTES) list.push("صفحة القالب لا تزيد على 200 كيلوبايت.");
      unknownChips(form.body, catalog).forEach((key) => list.push(`العنصر «${key}» في صفحة القالب غير معرّف.`));
    } else if (!form.layoutKey) {
      list.push("اكتب صفحة القالب أو اختر تخطيطاً جاهزاً.");
    }
    return list;
  };

  const save = async () => {
    if (saving) return;
    const list = check();
    setProblems(list);
    setCleaned(false);
    if (list.length) return;

    setSaving(true);
    const body = toTemplateBody(form);
    try {
      const response = editing
        ? await api.put(`/documents/templates/${id}`, body)
        : await api.post("/documents/templates", body);
      toastNotify(response.data.message, "success");
      const next = fromTemplate(response.data.data);
      setCleaned(form.pageMode === "body" && pageWasCleaned(form.body, next.body));
      setForm(next);
      setSaved(next);
      if (!editing) navigate(`${base}documents/templates/${response.data.data.id}`, { replace: true });
    } catch (err) {
      const parsed = parseApiError(err);
      setProblems(parsed.errors ? firstErrors(parsed.errors) : [parsed.message]);
    } finally {
      setSaving(false);
    }
  };

  const showPreview = async () => {
    if (previewing) return;
    setPreviewing(true);
    setProblems([]);
    try {
      const response = await api.post("/documents/templates/preview", toTemplateBody(form), { responseType: "blob" });
      setPreview(URL.createObjectURL(response.data));
    } catch (err) {
      const parsed = await blobError(err);
      setProblems(parsed.errors ? firstErrors(parsed.errors) : [parsed.message]);
    } finally {
      setPreviewing(false);
    }
  };

  const back = useCallback(async () => {
    if (dirty && !(await confirmDiscardChanges())) return;
    navigate(`${base}documents/templates`);
  }, [dirty, navigate]);

  const title = editing ? "تعديل القالب" : "قالب جديد";

  return (
    <Fragment>
      <Helmet>
        <title>{`الراقي ERP | ${title}`}</title>
      </Helmet>
      <PageHeader homepage={title} activepage="القوالب" page={title} />

      <StatePanel loading={loading} error={loadError}>
        <Row>
          <Col xl={4}>
            <Card className="custom-card">
              <Card.Header>
                <Card.Title>البيانات</Card.Title>
              </Card.Header>
              <Card.Body className="d-flex flex-column gap-3">
                <div>
                  <Form.Label htmlFor="template-name">اسم القالب *</Form.Label>
                  <Form.Control id="template-name" maxLength={150} value={form.name} onChange={(e) => set({ name: e.target.value })} />
                </div>
                <div>
                  <Form.Label htmlFor="template-category">التصنيف *</Form.Label>
                  <Form.Select id="template-category" value={form.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
                    <option value="">اختر…</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Form.Select>
                </div>
                <div>
                  <Form.Label htmlFor="template-description">الوصف</Form.Label>
                  <Form.Control
                    id="template-description"
                    as="textarea"
                    maxLength={1000}
                    style={{ height: "4.5rem" }}
                    value={form.description}
                    onChange={(e) => set({ description: e.target.value })}
                  />
                </div>
                <div>
                  <Form.Label htmlFor="template-prefix">بادئة المرجع *</Form.Label>
                  <Form.Control
                    id="template-prefix"
                    dir="ltr"
                    maxLength={10}
                    value={form.referencePrefix}
                    onChange={(e) => set({ referencePrefix: e.target.value.toUpperCase() })}
                  />
                  <Form.Text>مثال: RE</Form.Text>
                </div>
                <Form.Check id="template-active" label="مفعّل" checked={form.isActive} onChange={(e) => set({ isActive: e.target.checked })} />
                <div>
                  <Form.Check
                    id="template-employees"
                    label="للموظفين"
                    checked={form.forEmployees}
                    onChange={(e) => set({ forEmployees: e.target.checked })}
                  />
                  <Form.Text>يظهر في شاشة الإرسال إلى الموظفين ويتيح بيانات الموظف في الصفحة.</Form.Text>
                </div>
                <Form.Check
                  id="template-letterhead"
                  label="إظهار الترويسة"
                  checked={form.showLetterhead}
                  onChange={(e) => set({ showLetterhead: e.target.checked })}
                />
              </Card.Body>
            </Card>

            <Card className="custom-card">
              <Card.Header>
                <Card.Title>الحقول</Card.Title>
              </Card.Header>
              <Card.Body>
                <FieldsEditor value={form.fields} onChange={(fields) => set({ fields })} />
              </Card.Body>
            </Card>
          </Col>

          <Col xl={8}>
            <Card className="custom-card">
              <Card.Header className="d-flex align-items-center gap-3">
                <Card.Title className="mb-0">الصفحة</Card.Title>
                <Form.Check inline type="radio" id="page-body" label="صفحة" checked={form.pageMode === "body"} onChange={() => set({ pageMode: "body" })} />
                <Form.Check
                  inline
                  type="radio"
                  id="page-layout"
                  label="تخطيط جاهز"
                  checked={form.pageMode === "layout"}
                  onChange={() => set({ pageMode: "layout" })}
                />
              </Card.Header>
              <Card.Body className="d-flex flex-column gap-3">
                {form.pageMode === "body" ? (
                  <PageEditor value={form.body} onChange={(body) => set({ body })} catalog={catalog} />
                ) : (
                  <>
                    <Form.Select aria-label="التخطيط" value={form.layoutKey} onChange={(e) => set({ layoutKey: e.target.value })}>
                      <option value="">اختر…</option>
                      {LAYOUT_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </Form.Select>
                    {form.layoutKey === "purchase_request" && (
                      <div className="small text-muted">
                        المفاتيح التي يقرؤها التخطيط: <span dir="ltr">{PURCHASE_KEYS.join("، ")}</span>
                      </div>
                    )}
                  </>
                )}

                {cleaned && <Alert variant="info" className="mb-0">نُظّفت الصفحة عند الحفظ: أُزيل ما لا تدعمه الطباعة.</Alert>}
                {problems.length > 0 && (
                  <Alert variant="danger" className="mb-0">
                    <ul className="mb-0">
                      {problems.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  </Alert>
                )}

                <div className="d-flex gap-2">
                  <button type="button" className="btn btn-primary" onClick={save} disabled={saving}>
                    {saving ? <Spinner animation="border" size="sm" /> : "حفظ"}
                  </button>
                  <button type="button" className="btn btn-outline-primary" onClick={showPreview} disabled={previewing}>
                    {previewing ? <Spinner animation="border" size="sm" /> : "معاينة"}
                  </button>
                  <button type="button" className="btn btn-light ms-auto" onClick={back}>
                    رجوع إلى القوالب
                  </button>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </StatePanel>

      <Modal show={preview !== null} onHide={() => setPreview(null)} size="xl" centered>
        <Modal.Header closeButton>
          <Modal.Title as="h6">معاينة القالب</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {preview && <iframe title="معاينة القالب" src={preview} style={{ width: "100%", height: "75vh", border: 0 }} />}
        </Modal.Body>
      </Modal>
    </Fragment>
  );
};

export default TemplateEditor;
