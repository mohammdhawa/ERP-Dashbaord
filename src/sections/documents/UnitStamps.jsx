import { Fragment, useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Col, Form, Modal, Row, Spinner, Table } from "react-bootstrap";
import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { toastNotify } from "../../utils";
import { fetchBlobUrl } from "../../utils/fileDownload";
import { formatAbsolute } from "../system/auditFormat";
import { indentedUnits, stampFileProblem } from "./stampsView";

// أختام الوحدات (§20.3): every unit's official stamp, for the system
// administrator alone. `?missing=1` lists the units still without one.
const UnitStamps = () => {
  const abilities = useSelector((state) => state.documentAbilities.data);
  const [searchParams, setSearchParams] = useSearchParams();
  const missing = searchParams.get("missing") === "1";
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [uploading, setUploading] = useState(null);
  const [viewing, setViewing] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get("/documents/stamps", { params: missing ? { missing: 1 } : {} });
      setUnits(response.data.data || []);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [missing]);

  useEffect(() => {
    load();
  }, [load]);

  if (abilities && !abilities.is_system_admin) {
    return <StatePanel error="ليس لديك صلاحية لتنفيذ هذا الإجراء." />;
  }

  const withoutStamp = units.filter((u) => !u.has_stamp).length;

  return (
    <Fragment>
      <Helmet>
        <title>الراقي ERP | أختام الوحدات</title>
      </Helmet>
      <PageHeader homepage="أختام الوحدات" activepage="المستندات" page="أختام الوحدات" />
      <Row>
        <Col xl={10}>
          <Card className="custom-card">
            <Card.Body>
              <div className="d-flex align-items-center gap-3 mb-3">
                <Form.Check
                  type="switch"
                  id="stamps-missing"
                  label="الوحدات التي بلا ختم فقط"
                  checked={missing}
                  onChange={(e) => setSearchParams(e.target.checked ? { missing: "1" } : {}, { replace: true })}
                />
                {!loading && <span className="text-muted small ms-auto">وحدات بلا ختم: {withoutStamp}</span>}
              </div>
              <StatePanel loading={loading} error={error} onRetry={load}>
                <Table hover responsive className="mb-0">
                  <thead>
                    <tr>
                      <th>الوحدة</th>
                      <th>الختم</th>
                      <th aria-label="إجراءات"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {units.length === 0 && (
                      <tr>
                        <td colSpan={3} className="text-center text-muted">
                          لا توجد وحدات
                        </td>
                      </tr>
                    )}
                    {indentedUnits(units).map((unit) => (
                      <tr key={unit.id}>
                        <td style={{ paddingInlineStart: `${0.75 + unit.depth * 1.25}rem` }}>{unit.name}</td>
                        <td>
                          {unit.has_stamp ? (
                            <>
                              مرفوع <small className="text-muted" dir="ltr">{formatAbsolute(unit.stamp_uploaded_at)}</small>
                            </>
                          ) : (
                            <span className="text-danger">غير مرفوع</span>
                          )}
                        </td>
                        <td className="text-end text-nowrap">
                          {unit.has_stamp && (
                            <button type="button" className="btn btn-sm btn-light me-1" onClick={() => setViewing(unit)}>
                              عرض
                            </button>
                          )}
                          <button type="button" className="btn btn-sm btn-primary-light" onClick={() => setUploading(unit)}>
                            {unit.has_stamp ? "استبدال" : "رفع"}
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

      <StampUploadModal
        unit={uploading}
        onHide={() => setUploading(null)}
        onSaved={() => {
          setUploading(null);
          load();
        }}
      />
      <StampImageModal unit={viewing} onHide={() => setViewing(null)} />
    </Fragment>
  );
};

const StampUploadModal = ({ unit, onHide, onSaved }) => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setFile(null);
    setError(null);
  }, [unit]);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    const problem = file ? stampFileProblem(file) : "الختم يجب أن يكون صورة PNG أو JPG لا يتجاوز حجمها 2 ميغابايت.";
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    const form = new FormData();
    form.append("stamp", file);
    try {
      const response = await api.post(`/documents/stamps/${unit.id}`, form, { headers: { "Content-Type": "multipart/form-data" } });
      toastNotify(response.data.message, "success");
      onSaved();
    } catch (err) {
      const parsed = parseApiError(err);
      setError(parsed.errors?.stamp?.[0] || parsed.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal show={unit !== null} onHide={saving ? undefined : onHide} centered>
      <Modal.Header closeButton={!saving}>
        <Modal.Title as="h6">ختم {unit?.name}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <form onSubmit={submit} className="d-flex flex-column gap-3">
          {unit?.has_stamp && (
            <p className="mb-0 text-muted">يحل الختم الجديد محل الحالي، وتبقى المستندات الموقّعة سابقاً بختمها القديم.</p>
          )}
          <div>
            <Form.Control
              type="file"
              aria-label="صورة الختم"
              accept=".png,.jpg,.jpeg"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setError(null);
              }}
              isInvalid={!!error}
              disabled={saving}
            />
            <Form.Text>يُفضّل PNG بخلفية شفافة.</Form.Text>
            {error && <div className="text-danger small mt-1">{error}</div>}
          </div>
          {preview && <img src={preview} alt="معاينة الختم" style={{ maxHeight: "10rem", objectFit: "contain" }} />}
          <div className="d-flex gap-2">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <Spinner animation="border" size="sm" /> : "حفظ الختم"}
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

const StampImageModal = ({ unit, onHide }) => {
  const [state, setState] = useState({ url: null, error: null });

  useEffect(() => {
    if (!unit) return undefined;
    let alive = true;
    let url = null;
    setState({ url: null, error: null });
    fetchBlobUrl(`/documents/stamps/${unit.id}/image`)
      .then((result) => {
        url = result.url;
        if (alive) setState({ url, error: null });
        else URL.revokeObjectURL(url);
      })
      .catch((err) => alive && setState({ url: null, error: parseApiError(err).message }));
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [unit]);

  return (
    <Modal show={unit !== null} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title as="h6">ختم {unit?.name}</Modal.Title>
      </Modal.Header>
      <Modal.Body className="text-center">
        <StatePanel loading={!state.url && !state.error} error={state.error}>
          {state.url && <img src={state.url} alt={`ختم ${unit?.name}`} style={{ maxWidth: "100%", maxHeight: "20rem" }} />}
        </StatePanel>
      </Modal.Body>
    </Modal>
  );
};

export default UnitStamps;
