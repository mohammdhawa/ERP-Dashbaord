import { Fragment, useState } from "react";
import { Helmet } from "react-helmet-async";
import Select from "react-select";
import { Card, Col, Form, Row, Spinner } from "react-bootstrap";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { AUDIENCE_OPTIONS } from "../../data/documentEnums";
import { hasPermission } from "../../data/permissionsCatalog";
import { parseApiError } from "../../utils/apiHelpers";
import { confirmDestructive, toastNotify } from "../../utils";
import { departmentToOption, useResourceOptions } from "../departments/useResourceOptions";
import AttachmentsInput from "../documents/AttachmentsInput";
import { splitServerErrors } from "../documents/documentPayload";
import { announcementProblems, toAnnouncementForm } from "./announcementPayload";

const base = import.meta.env.BASE_URL;
const ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.gif,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt";

// إرسال إعلان (§21.1): the system administrator or the HR manager sends a
// title, a text and files to everyone, the managers, or one unit with every
// unit under it. The recipients are fixed when it is sent; it cannot be edited.
const SendAnnouncement = () => {
  const navigate = useNavigate();
  const abilities = useSelector((state) => state.documentAbilities);
  const { permissions } = useSelector((state) => state.auth);
  const canPickUnit = hasPermission(permissions, "departments.view");
  const units = useResourceOptions("/departments", departmentToOption, canPickUnit);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState("");
  const [unitId, setUnitId] = useState("");
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);

  if (!abilities.data) {
    return <StatePanel loading={abilities.loading || !abilities.error} error={abilities.error} />;
  }
  if (!abilities.data.sends_announcements) {
    return <StatePanel error="لا يرسل الإعلانات إلا مدير النظام ومدير الموارد البشرية." />;
  }

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    const form = { title, body, audience, unitId, files };
    const problems = announcementProblems(form);
    setErrors(problems);
    setMessage(null);
    if (Object.keys(problems).length) return;

    const ok = await confirmDestructive({
      action: "إرسال الإعلان",
      subject: title.trim(),
      text: "لا يمكن تعديل الإعلان بعد إرساله.",
      confirmButtonText: "إرسال",
    });
    if (!ok) return;

    setSaving(true);
    try {
      const response = await api.post("/announcements", toAnnouncementForm(form), {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toastNotify(response.data.message, "success");
      navigate(`${base}announcements/sent/${response.data.data.id}`);
    } catch (err) {
      const parsed = parseApiError(err);
      if (parsed.errors) setErrors(splitServerErrors(parsed.errors).form);
      else setMessage(parsed.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Fragment>
      <Helmet>
        <title>الراقي ERP | إرسال إعلان</title>
      </Helmet>
      <PageHeader homepage="إرسال إعلان" activepage="الإعلانات" page="إرسال إعلان" />
      <Row>
        <Col xl={8}>
          <Card className="custom-card">
            <Card.Body>
              <form onSubmit={submit} className="d-flex flex-column gap-3">
                <div>
                  <Form.Label htmlFor="announcement-title">عنوان الإعلان *</Form.Label>
                  <Form.Control
                    id="announcement-title"
                    maxLength={150}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    isInvalid={!!errors.title}
                    disabled={saving}
                  />
                  {errors.title && <div className="text-danger small mt-1">{errors.title}</div>}
                </div>
                <div>
                  <Form.Label htmlFor="announcement-body">نص الإعلان *</Form.Label>
                  <Form.Control
                    id="announcement-body"
                    as="textarea"
                    maxLength={5000}
                    style={{ height: "10rem" }}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    isInvalid={!!errors.body}
                    disabled={saving}
                  />
                  <Form.Text>{body.length} / 5000</Form.Text>
                  {errors.body && <div className="text-danger small mt-1">{errors.body}</div>}
                </div>
                <div>
                  <Form.Label htmlFor="announcement-audience">الفئة المستهدفة *</Form.Label>
                  <Form.Select
                    id="announcement-audience"
                    value={audience}
                    onChange={(e) => setAudience(e.target.value)}
                    isInvalid={!!errors.audience}
                    disabled={saving}
                  >
                    <option value="">اختر…</option>
                    {AUDIENCE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </Form.Select>
                  {errors.audience && <div className="text-danger small mt-1">{errors.audience}</div>}
                </div>
                {audience === "3" && (
                  <div>
                    <Form.Label htmlFor="announcement-unit">الوحدة *</Form.Label>
                    {canPickUnit ? (
                      <Select
                        inputId="announcement-unit"
                        classNamePrefix="Select2"
                        options={units.options}
                        isLoading={units.loading}
                        value={units.options.find((o) => String(o.value) === String(unitId)) || null}
                        onChange={(opt) => setUnitId(opt ? String(opt.value) : "")}
                        isDisabled={saving}
                        placeholder="اختر الوحدة"
                      />
                    ) : (
                      <div className="text-muted small">يلزم صلاحية عرض الوحدات التنظيمية لاختيار وحدة.</div>
                    )}
                    <Form.Text>تصل إلى الوحدة وكل الوحدات التابعة لها.</Form.Text>
                    {errors.unit_id && <div className="text-danger small mt-1">{errors.unit_id}</div>}
                  </div>
                )}
                <div>
                  <Form.Label htmlFor="announcement-files">الملفات والصور</Form.Label>
                  <AttachmentsInput id="announcement-files" value={files} onChange={setFiles} accept={ACCEPT} error={errors.attachments} disabled={saving} />
                </div>
                {message && (
                  <div className="text-danger" role="alert">
                    {message}
                  </div>
                )}
                <div>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? <Spinner animation="border" size="sm" /> : "إرسال الإعلان"}
                  </button>
                </div>
              </form>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Fragment>
  );
};

export default SendAnnouncement;
