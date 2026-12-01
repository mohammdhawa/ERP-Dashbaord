import { Fragment, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Col, Form, Row, Spinner } from "react-bootstrap";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { toastNotify } from "../../utils";
import ApproverList from "./ApproverList";
import AttachmentsInput from "./AttachmentsInput";
import ExportNumberField from "./ExportNumberField";
import TemplateFieldsForm from "./TemplateFieldsForm";
import TemplatePicker from "./TemplatePicker";
import {
  attachmentProblems,
  exportNumberProblem,
  fileProblem,
  splitServerErrors,
  toCreateDocumentRequest,
} from "./documentPayload";
import { emptyValues, fieldProblems } from "./fieldValues";

const base = import.meta.env.BASE_URL;
const NO_NUMBER = { suggested: null, typed: "", touched: false, firstRequired: false };

// إنشاء مستند (§20.6): a unit's manager sends a PDF or photo, or fills a
// template, to the managers who sign it in order; المدير العام decides last.
const CreateDocument = () => {
  const navigate = useNavigate();
  const abilities = useSelector((state) => state.documentAbilities);

  const [mode, setMode] = useState("upload");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [importNumber, setImportNumber] = useState("");
  const [file, setFile] = useState(null);
  const [template, setTemplate] = useState(null);
  const [values, setValues] = useState({});
  const [exportNumber, setExportNumber] = useState(NO_NUMBER);
  const [approvers, setApprovers] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({ form: {}, fields: {} });
  const [message, setMessage] = useState(null);

  if (!abilities.data) {
    return <StatePanel loading={abilities.loading || !abilities.error} error={abilities.error} />;
  }
  if (!abilities.data.creates_documents) {
    return <StatePanel error="لا يُنشئ المستندات إلا مدير وحدة تنظيمية." />;
  }

  const chooseTemplate = (next) => {
    setTemplate(next);
    setValues(next ? emptyValues(next.fields) : {});
    if (next && !title.trim()) setTitle(next.name);
  };

  const check = () => {
    const form = {};
    if (!title.trim()) form.title = "عنوان المستند مطلوب.";
    if (mode === "upload") {
      const problem = fileProblem(file);
      if (problem) form.file = problem;
    } else if (!template) {
      form.template_id = "اختر قالباً.";
    }
    if (approvers.length === 0) form.approvers = "اختر معتمداً واحداً على الأقل.";
    const attachmentsProblem = attachmentProblems(attachments);
    if (attachmentsProblem) form.attachments = attachmentsProblem;
    if (importNumber && !/^[1-9]\d{0,8}$/.test(importNumber)) form.import_number = "رقم الوارد يجب أن يكون بين 1 و 999999999.";
    let fields = {};
    if (mode === "template" && template) {
      fields = fieldProblems(template.fields, values);
      const numberProblem = exportNumberProblem(exportNumber.typed, exportNumber.firstRequired, exportNumber.touched);
      if (numberProblem) form.export_number = numberProblem;
    }
    return { form, fields };
  };

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    const problems = check();
    setErrors(problems);
    setMessage(null);
    if (Object.keys(problems.form).length || Object.keys(problems.fields).length) return;

    const { body, multipart } = toCreateDocumentRequest(
      { mode, title, description, importNumber, file, values, exportNumber, approvers, attachments },
      template
    );

    setSaving(true);
    try {
      const response = await api.post("/documents", body, multipart ? { headers: { "Content-Type": "multipart/form-data" } } : undefined);
      toastNotify(response.data.message, "success");
      navigate(`${base}documents/${response.data.data.id}`, { state: { from: "documents/box/outgoing" } });
    } catch (err) {
      const parsed = parseApiError(err);
      if (parsed.errors) setErrors(splitServerErrors(parsed.errors));
      else setMessage(parsed.message);
      if (parsed.status === 0) toastNotify(parsed.message, "error");
      if (/رقم الصادر/.test(parsed.message || "")) {
        setErrors((prev) => ({ ...prev, form: { ...prev.form, export_number: parsed.message } }));
        document.getElementById("export-number")?.focus();
      }
    } finally {
      setSaving(false);
    }
  };

  const formError = (key) => errors.form[key];

  return (
    <Fragment>
      <Helmet>
        <title>الراقي ERP | إنشاء مستند</title>
      </Helmet>
      <PageHeader homepage="إنشاء مستند" activepage="المستندات" page="إنشاء مستند" />

      <form onSubmit={submit}>
        <Row>
          <Col xl={7}>
            <Card className="custom-card">
              <Card.Body className="d-flex flex-column gap-3">
                <div className="d-flex gap-3" role="radiogroup" aria-label="مصدر المستند">
                  <Form.Check type="radio" id="mode-upload" label="رفع ملف" checked={mode === "upload"} onChange={() => setMode("upload")} />
                  <Form.Check type="radio" id="mode-template" label="من قالب" checked={mode === "template"} onChange={() => setMode("template")} />
                </div>

                {mode === "upload" ? (
                  <div>
                    <Form.Label htmlFor="document-file">الملف *</Form.Label>
                    <Form.Control
                      id="document-file"
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                      isInvalid={!!formError("file")}
                      disabled={saving}
                    />
                    <Form.Text>PDF أو صورة JPG/PNG، حتى 20 ميغابايت.</Form.Text>
                    {formError("file") && <div className="text-danger small mt-1">{formError("file")}</div>}
                  </div>
                ) : (
                  <>
                    <div>
                      <Form.Label>القالب *</Form.Label>
                      <TemplatePicker forEmployees={false} value={template} onChange={chooseTemplate} />
                      {formError("template_id") && <div className="text-danger small mt-1">{formError("template_id")}</div>}
                    </div>
                    {template && (
                      <>
                        <TemplateFieldsForm fields={template.fields} values={values} errors={errors.fields} onChange={setValues} disabled={saving} />
                        <ExportNumberField value={exportNumber} onChange={setExportNumber} error={formError("export_number")} disabled={saving} />
                      </>
                    )}
                  </>
                )}
              </Card.Body>
            </Card>
          </Col>

          <Col xl={5}>
            <Card className="custom-card">
              <Card.Body className="d-flex flex-column gap-3">
                <div>
                  <Form.Label htmlFor="document-title">عنوان المستند *</Form.Label>
                  <Form.Control
                    id="document-title"
                    maxLength={255}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    isInvalid={!!formError("title")}
                    disabled={saving}
                  />
                  {formError("title") && <div className="text-danger small mt-1">{formError("title")}</div>}
                </div>
                <div>
                  <Form.Label htmlFor="document-description">الوصف</Form.Label>
                  <Form.Control
                    id="document-description"
                    as="textarea"
                    maxLength={2000}
                    style={{ height: "5rem" }}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    isInvalid={!!formError("description")}
                    disabled={saving}
                  />
                  {formError("description") && <div className="text-danger small mt-1">{formError("description")}</div>}
                </div>
                <div>
                  <Form.Label htmlFor="document-import">رقم الوارد</Form.Label>
                  <Form.Control
                    id="document-import"
                    inputMode="numeric"
                    dir="ltr"
                    value={importNumber}
                    onChange={(e) => setImportNumber(e.target.value.replace(/[^\d]/g, ""))}
                    isInvalid={!!formError("import_number")}
                    disabled={saving}
                  />
                  {formError("import_number") && <div className="text-danger small mt-1">{formError("import_number")}</div>}
                </div>
                <div>
                  <Form.Label htmlFor="document-approvers">المعتمدون، بترتيب التوقيع *</Form.Label>
                  <ApproverList inputId="document-approvers" value={approvers} onChange={setApprovers} disabled={saving} />
                  {formError("approvers") && <div className="text-danger small mt-1">{formError("approvers")}</div>}
                </div>
                <div>
                  <Form.Label htmlFor="document-attachments">المرفقات الداعمة</Form.Label>
                  <AttachmentsInput
                    id="document-attachments"
                    value={attachments}
                    onChange={setAttachments}
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx"
                    error={formError("attachments")}
                    disabled={saving}
                  />
                </div>
                {message && (
                  <div className="text-danger" role="alert">
                    {message}
                  </div>
                )}
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? <Spinner animation="border" size="sm" /> : "إرسال للاعتماد"}
                </button>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </form>
    </Fragment>
  );
};

export default CreateDocument;
