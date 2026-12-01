import { useCallback, useEffect, useState } from "react";
import { Card, Form, Modal, Spinner } from "react-bootstrap";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { confirmDestructive, toastNotify } from "../../utils";
import { formatAbsolute } from "../system/auditFormat";

const DRAWN_ON = { 1: "التطبيق", 2: "لوحة التحكم" };
const REASON_MIN = 3;
const REASON_MAX = 500;

// An employee's signature, for the system administrator alone (§20.2): its
// dates and where it was drawn, never the image, and its deletion with a
// reason. The employee then draws a new one at their next signing.
const EmployeeSignatureCard = ({ employee }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(`/hr/employees/${employee.id}/signature`);
      setData(response.data.data);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [employee.id]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Card className="custom-card mb-0">
      <Card.Header>
        <Card.Title>التوقيع</Card.Title>
      </Card.Header>
      <Card.Body>
        <StatePanel loading={loading} error={error} onRetry={load}>
          {data && (
            <>
              {data.current ? (
                <div className="d-flex align-items-center gap-3">
                  <span>
                    محفوظ منذ <span dir="ltr">{formatAbsolute(data.current.drawn_at)}</span>
                    {" · "}
                    {DRAWN_ON[data.current.drawn_on] || ""}
                  </span>
                  <button type="button" className="btn btn-sm btn-outline-danger ms-auto" onClick={() => setDeleting(true)}>
                    حذف التوقيع
                  </button>
                </div>
              ) : (
                <p className="mb-0 text-muted">لا يوجد توقيع محفوظ.</p>
              )}
              {data.deleted?.length > 0 && (
                <ul className="small text-muted mt-2 mb-0">
                  {data.deleted.map((d) => (
                    <li key={`${d.drawn_at}-${d.deleted_at}`}>
                      <span dir="ltr">{formatAbsolute(d.drawn_at)}</span> → حُذف{" "}
                      <span dir="ltr">{formatAbsolute(d.deleted_at)}</span>: {d.delete_reason}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </StatePanel>
      </Card.Body>
      <DeleteSignatureModal
        show={deleting}
        employee={employee}
        onHide={() => setDeleting(false)}
        onDeleted={() => {
          setDeleting(false);
          load();
        }}
      />
    </Card>
  );
};

const DeleteSignatureModal = ({ show, employee, onHide, onDeleted }) => {
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (show) {
      setReason("");
      setError(null);
    }
  }, [show]);

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    const length = reason.trim().length;
    if (length < REASON_MIN || length > REASON_MAX) {
      setError("سبب الحذف مطلوب، من 3 إلى 500 حرف.");
      return;
    }
    const ok = await confirmDestructive({
      action: "حذف التوقيع",
      subject: employee.full_name,
      text: "يرسم الموظف توقيعاً جديداً عند توقيعه القادم، وتبقى المستندات الموقّعة كما هي.",
    });
    if (!ok) return;
    setSaving(true);
    try {
      const response = await api.delete(`/hr/employees/${employee.id}/signature`, { data: { reason: reason.trim() } });
      toastNotify(response.data.message, "success");
      onDeleted();
    } catch (err) {
      const parsed = parseApiError(err);
      setError(parsed.errors?.reason?.[0] || parsed.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal show={show} onHide={saving ? undefined : onHide} centered backdrop="static">
      <Modal.Header closeButton={!saving}>
        <Modal.Title as="h6">حذف التوقيع</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <form onSubmit={submit} className="d-flex flex-column gap-3">
          <div>
            <Form.Label htmlFor="signature-reason">سبب الحذف *</Form.Label>
            <Form.Control
              id="signature-reason"
              as="textarea"
              maxLength={REASON_MAX}
              style={{ height: "5rem" }}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError(null);
              }}
              isInvalid={!!error}
              disabled={saving}
              autoFocus
            />
            {error && <div className="text-danger small mt-1">{error}</div>}
          </div>
          <div className="d-flex gap-2">
            <button type="submit" className="btn btn-danger" disabled={saving}>
              {saving ? <Spinner animation="border" size="sm" /> : "حذف التوقيع"}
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

export default EmployeeSignatureCard;
