import { Fragment, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Col, Form, Row, Spinner } from "react-bootstrap";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "../../components";
import EmployeePicker from "../../components/EmployeePicker";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { hasPermission } from "../../data/permissionsCatalog";
import { FILING_TYPE_OPTIONS } from "../../data/documentEnums";
import { parseApiError } from "../../utils/apiHelpers";
import { toastNotify } from "../../utils";
import ExportNumberField from "./ExportNumberField";
import TemplateFieldsForm from "./TemplateFieldsForm";
import TemplatePicker from "./TemplatePicker";
import { exportNumberProblem, fileProblem, splitServerErrors } from "./documentPayload";
import { emptyValues, fieldProblems } from "./fieldValues";
import { toSendRequest } from "./sendDocument";

const base = import.meta.env.BASE_URL;
const NO_NUMBER = { suggested: null, typed: "", touched: false, firstRequired: false };

// إرسال مستند إلى موظف (§20.17): one of HR's managers sends a file or a
// for-employees template straight to one employee, who signs or refuses it.
// There is no approval route.
const SendToEmployee = () => {
  const navigate = useNavigate();
  const abilities = useSelector((state) => state.documentAbilities);
  const { permissions } = useSelector((state) => state.auth);
  const canPickEmployee = hasPermission(permissions, "hr.employees.view");

  const [mode, setMode] = useState("upload");
  const [recipientId, setRecipientId] = useState("");
  const [filingType, setFilingType] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null);
  const [template, setTemplate] = useState(null);
  const [values, setValues] = useState({});
  const [exportNumber, setExportNumber] = useState(NO_NUMBER);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({ form: {}, fields: {} });
  const [message, setMessage] = useState(null);

  if (!abilities.data) {
    return <StatePanel loading={abilities.loading || !abilities.error} error={abilities.error} />;
  }
  if (!abilities.data.sends_to_employees) {
    return <StatePanel error="لا يرسل المستندات إلى الموظفين إلا مديرو الموارد البشرية." />;
  }

  const chooseTemplate = (next) => {
    setTemplate(next);
    setValues(next ? emptyValues(next.fields) : {});
    if (next && !title.trim()) setTitle(next.name);
  };

  const check = () => {
    const form = {};
    if (!recipientId) form.recipient_id = "الموظف المستلم مطلوب.";
    if (!filingType) form.filing_type = "نوع الحفظ في ملف الموظف مطلوب.";
    if (!title.trim()) form.title = "عنوان المستند مطلوب.";
    let fields = {};
    if (mode === "upload") {
      const problem = fileProblem(file);
      if (problem) form.file = problem;
    } else if (!template) {
      form.template_id = "اختر قالباً.";
    } else {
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

    const { body, multipart } = toSendRequest(
      { mode, title, description, recipientId, filingType, file, values, exportNumber },
      template
    );

    setSaving(true);
    try {
      const response = await api.post(
        "/documents/to-employee",
        body,
        multipart ? { headers: { "Content-Type": "multipart/form-data" } } : undefined
      );
      toastNotify(response.data.message, "success");
      navigate(`${base}documents/${response.data.data.id}`, { state: { from: "documents/box/outgoing" } });
    } catch (err) {
      const parsed = parseApiError(err);
      if (parsed.errors) setErrors(splitServerErrors(parsed.errors));
      else setMessage(parsed.message);
      if (parsed.status === 0) toastNotify(parsed.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const formError = (key) => errors.form[key];

  return (
    <Fragment>
      <Helmet>
        <title>الراقي ERP | إرسال مستند إلى موظف</title>
      </Helmet>
      <PageHeader homepage="إرسال مستند إلى موظف" activepage="المستندات" page="إرسال مستند إلى موظف" />

      <form onSubmit={submit}>
        <Row>
          <Col xl={7}>
            <Card className="custom-card">
              <Card.Body className="d-flex flex-column gap-3">
                <p className="mb-0 text-muted">يُرسل المستند إلى الموظف مباشرة، دون مسار اعتماد.</p>
                <div className="d-flex gap-3" role="radiogroup" aria-label="مصدر المستند">
                  <Form.Check type="radio" id="send-upload" label="رفع ملف" checked={mode === "upload"} onChange={() => setMode("upload")} />
                  <Form.Check type="radio" id="send-template" label="من قالب" checked={mode === "template"} onChange={() => setMode("template")} />
                </div>
                {mode === "upload" ? (
                  <div>
                    <Form.Label htmlFor="send-file">الملف *</Form.Label>
                    <Form.Control
                      id="send-file"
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
                      <TemplatePicker forEmployees value={template} onChange={chooseTemplate} />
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
                  <Form.Label htmlFor="send-recipient">الموظف المستلم *</Form.Label>
                  {canPickEmployee ? (
                    <EmployeePicker inputId="send-recipient" accountsOnly value={recipientId} onChange={(id) => setRecipientId(id === "" ? "" : String(id))} isDisabled={saving} />
                  ) : (
                    <div className="text-muted small">يلزم صلاحية عرض الموظفين لاختيار المستلم.</div>
                  )}
                  {formError("recipient_id") && <div className="text-danger small mt-1">{formError("recipient_id")}</div>}
                </div>
                <div>
                  <Form.Label htmlFor="send-filing">نوع الحفظ في ملف الموظف *</Form.Label>
                  <Form.Select
                    id="send-filing"
                    value={filingType}
                    onChange={(e) => setFilingType(e.target.value)}
                    isInvalid={!!formError("filing_type")}
                    disabled={saving}
                  >
                    <option value="">اختر…</option>
                    {FILING_TYPE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </Form.Select>
                  {formError("filing_type") && <div className="text-danger small mt-1">{formError("filing_type")}</div>}
                </div>
                <div>
                  <Form.Label htmlFor="send-title">عنوان المستند *</Form.Label>
                  <Form.Control
                    id="send-title"
                    maxLength={255}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    isInvalid={!!formError("title")}
                    disabled={saving}
                  />
                  {formError("title") && <div className="text-danger small mt-1">{formError("title")}</div>}
                </div>
                <div>
                  <Form.Label htmlFor="send-description">الوصف</Form.Label>
                  <Form.Control
                    id="send-description"
                    as="textarea"
                    maxLength={2000}
                    style={{ height: "5rem" }}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={saving}
                  />
                </div>
                {message && (
                  <div className="text-danger" role="alert">
                    {message}
                  </div>
                )}
                <button type="submit" className="btn btn-primary" disabled={saving || !canPickEmployee}>
                  {saving ? <Spinner animation="border" size="sm" /> : "إرسال إلى الموظف"}
                </button>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </form>
    </Fragment>
  );
};

export default SendToEmployee;
