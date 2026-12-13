import { useEffect, useState } from "react";
import { Alert, Col, Form, Modal, Row, Spinner } from "react-bootstrap";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { confirmDiscardChanges, toastNotify } from "../../utils";
import { toHolidayBody } from "./holidaysView";

// Add / edit one official holiday (API doc §19.9). The server checks the
// order of the dates, the 31-day cap and overlaps; its message shows here.

const emptyForm = { name: "", starts_on: "", ends_on: "" };

const formFromHoliday = (holiday) =>
  holiday
    ? { name: holiday.name || "", starts_on: holiday.starts_on || "", ends_on: holiday.ends_on || "" }
    : emptyForm;

const isSame = (a, b) => a.name === b.name && a.starts_on === b.starts_on && a.ends_on === b.ends_on;

const HolidayFormModal = ({ show, holiday = null, onHide, onSaved }) => {
  const isEdit = Boolean(holiday);

  const [form, setForm] = useState(emptyForm);
  const [initialForm, setInitialForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (show) {
      const values = formFromHoliday(holiday);
      setForm(values);
      setInitialForm(values);
      setErrors({});
      setMessage(null);
    }
  }, [show, holiday]);

  const handleCancel = async () => {
    if (saving) return;
    if (isSame(form, initialForm)) {
      onHide();
      return;
    }
    if (await confirmDiscardChanges()) onHide();
  };

  const setField = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      // A one-day holiday is the usual case: the end follows the start until set.
      if (field === "starts_on" && (prev.ends_on === "" || prev.ends_on === prev.starts_on)) {
        next.ends_on = value;
      }
      return next;
    });
    setErrors((prev) => ({ ...prev, [field]: null }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    setErrors({});
    setMessage(null);
    try {
      const body = toHolidayBody(form);
      const response = isEdit
        ? await api.patch(`/scheduling/holidays/${holiday.id}`, body)
        : await api.post("/scheduling/holidays", body);
      toastNotify(response.data.message, "success");
      onSaved?.(response.data.data);
    } catch (err) {
      const parsed = parseApiError(err);
      if (parsed.status === 0) {
        toastNotify(parsed.message, "error");
      } else {
        setMessage(parsed.message);
        setErrors(parsed.errors || {});
      }
    } finally {
      setSaving(false);
    }
  };

  const fieldError = (field) => errors?.[field]?.[0];
  const errorLine = (field) =>
    fieldError(field) && <div className="text-danger small mt-1">{fieldError(field)}</div>;

  return (
    <Modal show={show} onHide={handleCancel} keyboard={false} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title as="h6">{isEdit ? `تعديل العطلة: ${holiday?.name}` : "إضافة عطلة رسمية"}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
          {message && (
            <Alert variant="danger" className="mb-0 py-2 px-3">
              {message}
            </Alert>
          )}
          <div>
            <Form.Label htmlFor="hd-name">اسم العطلة *</Form.Label>
            <Form.Control
              id="hd-name"
              type="text"
              maxLength={100}
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
              isInvalid={!!fieldError("name")}
              autoFocus
            />
            {errorLine("name")}
          </div>
          <Row className="g-3">
            <Col sm={12} md={6}>
              <Form.Label htmlFor="hd-starts">تاريخ البدء *</Form.Label>
              <Form.Control
                id="hd-starts"
                type="date"
                value={form.starts_on}
                onChange={(e) => setField("starts_on", e.target.value)}
                isInvalid={!!fieldError("starts_on")}
              />
              {errorLine("starts_on")}
            </Col>
            <Col sm={12} md={6}>
              <Form.Label htmlFor="hd-ends">تاريخ الانتهاء *</Form.Label>
              <Form.Control
                id="hd-ends"
                type="date"
                value={form.ends_on}
                min={form.starts_on || undefined}
                onChange={(e) => setField("ends_on", e.target.value)}
                isInvalid={!!fieldError("ends_on")}
              />
              {errorLine("ends_on")}
            </Col>
          </Row>
          <div className="text-muted small">
            لا يُحتسب يوم العطلة يومَ عمل لمن يُطبَّق على جدوله العطل الرسمية، ولا يُخصم من إجازاتهم. يبقى
            الحرّاس على دورتهم.
          </div>
          <Row className="g-2">
            <Col sm={12} md={6}>
              <button
                className="btn btn-secondary fw-md w-100"
                type="submit"
                disabled={saving || form.name.trim() === "" || form.starts_on === "" || form.ends_on === ""}
              >
                {saving ? <Spinner animation="border" size="sm" /> : isEdit ? "حفظ التعديلات" : "إضافة"}
              </button>
            </Col>
            <Col sm={12} md={6}>
              <button type="button" className="btn btn-light fw-md w-100" onClick={handleCancel} disabled={saving}>
                إلغاء
              </button>
            </Col>
          </Row>
        </form>
      </Modal.Body>
    </Modal>
  );
};

export default HolidayFormModal;
