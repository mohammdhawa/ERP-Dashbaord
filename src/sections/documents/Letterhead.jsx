import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Col, Row, Spinner } from "react-bootstrap";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { confirmDestructive, toastNotify } from "../../utils";
import { fetchBlobUrl } from "../../utils/fileDownload";
import { formatAbsolute } from "../system/auditFormat";
import { letterheadFileProblem } from "./stampsView";

const PARTS = [
  { key: "header", title: "رأس الصفحة", size: "174 × 30 مم" },
  { key: "footer", title: "تذييل الصفحة", size: "174 × 18 مم" },
];

// الترويسة (§20.4): the company's header and footer images, framing every
// template page that shows the letterhead. documents.templates.manage.
const Letterhead = () => {
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get("/documents/letterhead");
      setState(response.data.data);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Fragment>
      <Helmet>
        <title>الراقي ERP | الترويسة</title>
      </Helmet>
      <PageHeader homepage="الترويسة" activepage="المستندات" page="الترويسة" />
      <StatePanel loading={loading} error={error} onRetry={load}>
        {state && (
          <Row>
            {PARTS.map((part) => (
              <Col xl={6} key={part.key}>
                <LetterheadPart part={part} info={state[part.key]} onChanged={load} />
              </Col>
            ))}
          </Row>
        )}
      </StatePanel>
    </Fragment>
  );
};

const LetterheadPart = ({ part, info, onChanged }) => {
  const input = useRef(null);
  const [url, setUrl] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!info) {
      setUrl(null);
      return undefined;
    }
    let alive = true;
    let objectUrl = null;
    fetchBlobUrl(`/documents/letterhead/${part.key}/image`)
      .then((result) => {
        objectUrl = result.url;
        if (alive) setUrl(objectUrl);
        else URL.revokeObjectURL(objectUrl);
      })
      .catch((err) => alive && setError(parseApiError(err).message));
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [info, part.key]);

  const upload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const problem = letterheadFileProblem(file);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError(null);
    const form = new FormData();
    form.append("image", file);
    try {
      const response = await api.post(`/documents/letterhead/${part.key}`, form, { headers: { "Content-Type": "multipart/form-data" } });
      toastNotify(response.data.message, "success");
      onChanged();
    } catch (err) {
      const parsed = parseApiError(err);
      setError(parsed.errors?.image?.[0] || parsed.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    const ok = await confirmDestructive({
      action: "حذف الترويسة",
      subject: part.title,
      text: "تُطبع القوالب التي تُظهر الترويسة بدون هذه الصورة.",
    });
    if (!ok) return;
    try {
      const response = await api.delete(`/documents/letterhead/${part.key}`);
      toastNotify(response.data.message, "success");
      onChanged();
    } catch (err) {
      toastNotify(parseApiError(err).message, "error");
    }
  };

  return (
    <Card className="custom-card">
      <Card.Header>
        <Card.Title>{part.title}</Card.Title>
      </Card.Header>
      <Card.Body className="d-flex flex-column gap-3">
        <div className="border rounded p-2 text-center bg-light" style={{ minHeight: "6rem" }}>
          {info ? (
            url ? <img src={url} alt={part.title} style={{ maxWidth: "100%", maxHeight: "10rem" }} /> : <Spinner animation="border" size="sm" />
          ) : (
            <span className="text-muted">لم تُرفع هذه الصورة بعد.</span>
          )}
        </div>
        {info && (
          <div className="small text-muted">
            رُفعت <span dir="ltr">{formatAbsolute(info.uploaded_at)}</span>
          </div>
        )}
        <div className="small text-muted">الحجم عند الطباعة حتى {part.size}. PNG أو JPG حتى 2 ميغابايت.</div>
        {error && <div className="text-danger small">{error}</div>}
        <input ref={input} type="file" accept=".png,.jpg,.jpeg" hidden onChange={upload} aria-label={part.title} />
        <div className="d-flex gap-2">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => input.current?.click()} disabled={saving}>
            {saving ? <Spinner animation="border" size="sm" /> : info ? "استبدال" : "رفع"}
          </button>
          {info && (
            <button type="button" className="btn btn-outline-danger btn-sm" onClick={remove} disabled={saving}>
              حذف
            </button>
          )}
        </div>
      </Card.Body>
    </Card>
  );
};

export default Letterhead;
