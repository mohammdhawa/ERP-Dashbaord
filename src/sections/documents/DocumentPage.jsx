import React, { Fragment, useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Col, Row } from "react-bootstrap";
import { useSelector } from "react-redux";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { confirmDestructive, toastNotify } from "../../utils";
import { downloadFile } from "../../utils/fileDownload";
import ConfirmMarkModal from "./ConfirmMarkModal";
import DocumentComments from "./DocumentComments";
import DocumentDetails from "./DocumentDetails";
import DocumentSteps from "./DocumentSteps";
import PdfViewer from "./PdfViewer";
import SignaturePadModal from "./SignaturePadModal";
import { StatusBadge } from "./documentColumns";
import { pageActions, rereadAfter } from "./documentView";
import { toDecisionBody, toRefuseBody, toSignBody } from "./signing";
import useSignatureRetry from "./useSignatureRetry";
import StuckDocumentActions from "./StuckDocumentActions";

const base = import.meta.env.BASE_URL;

const formatSize = (bytes) =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

// What each confirmed mark sends (§20.9, §20.17).
const MARKS = {
  approve: (id, input) => api.post(`/documents/${id}/decision`, toDecisionBody({ decision: "approve", ...input })),
  reject: (id, input) => api.post(`/documents/${id}/decision`, toDecisionBody({ decision: "reject", ...input })),
  sign: (id, input) => api.post(`/documents/${id}/sign`, toSignBody(input)),
  refuse: (id, input) => api.post(`/documents/${id}/refuse`, toRefuseBody(input)),
};

// A document's page (§20.8): its PDF, its facts, its route, its supporting
// files and its thread, with the buttons the server says the caller has.
// A deleted document answers 410 «حُذف هذا المستند.», shown as it is.
const DocumentPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const abilities = useSelector((state) => state.documentAbilities.data);

  const [document, setDocument] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [errorStatus, setErrorStatus] = useState(null);
  const [mark, setMark] = useState(null);
  const { run, padProps } = useSignatureRetry();

  const load = useCallback(
    async ({ quiet = false } = {}) => {
      if (!quiet) setLoading(true);
      try {
        const response = await api.get(`/documents/${id}`);
        setDocument(response.data.data);
        setError(null);
      } catch (err) {
        const parsed = parseApiError(err);
        if (quiet && parsed.status === 0) {
          toastNotify(parsed.message, "error");
        } else {
          setDocument(null);
          setError(parsed.message);
          setErrorStatus(parsed.status);
        }
      } finally {
        if (!quiet) setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    load();
  }, [load]);

  const actions = pageActions(document, abilities);

  // A refusal on a write: a 422 stays in the modal (a wrong password, a field)
  // while the document is re-read; a 403/404/409/410 means the document moved
  // on, so the modal closes. Rethrown so the modal can show it.
  const refused = (parsed) => {
    if (!rereadAfter(parsed.status)) throw parsed; // network, 500: stays in the modal
    load({ quiet: true });
    if (parsed.status === 422) throw parsed;
    toastNotify(parsed.message, "error");
    setMark(null);
  };

  const submitMark = async (input) => {
    const send = MARKS[mark];
    try {
      const result = await run(() => send(id, input), { password: input.password });
      if (result.cancelled) return;
      toastNotify(result.response.data.message, "success");
      setDocument(result.response.data.data);
      setMark(null);
    } catch (parsed) {
      refused(parsed);
    }
  };

  const remove = async () => {
    const ok = await confirmDestructive({
      action: "حذف المستند",
      subject: document.title,
      text: "يُحذف المستند من جميع القوائم، ويبقى رقم الصادر محجوزاً.",
    });
    if (!ok) return;
    try {
      const response = await api.delete(`/documents/${id}`);
      toastNotify(response.data.message, "success");
      navigate(`${base}${location.state?.from || "documents/box/outgoing"}`);
    } catch (err) {
      const parsed = parseApiError(err);
      toastNotify(parsed.message, "error");
      if (rereadAfter(parsed.status)) load({ quiet: true });
    }
  };

  const downloadAttachment = async (attachment) => {
    try {
      await downloadFile(`/documents/${id}/attachments/${attachment.id}`, attachment.original_name);
    } catch (err) {
      toastNotify(parseApiError(err).message, "error");
    }
  };

  const title = document?.title || "المستند";

  return (
    <Fragment>
      <Helmet>
        <title>{`الراقي ERP | ${title}`}</title>
      </Helmet>
      <PageHeader homepage="المستندات" activepage="المستندات" page={title} />

      <StatePanel loading={loading} error={error} onRetry={[403, 404, 410].includes(errorStatus) ? undefined : load}>
        {document && (
          <Row>
            <Col xl={7}>
              <Card className="custom-card">
                <Card.Body>
                  <PdfViewer
                    path={`/documents/${id}/file`}
                    title={document.title}
                    version={`${document.status?.value}-${document.has_printed_copy}-${document.signed_at ?? ""}-${
                      document.steps?.filter((s) => s.acted_at).length ?? 0
                    }`}
                  />
                </Card.Body>
              </Card>
            </Col>
            <Col xl={5}>
              <Card className="custom-card">
                <Card.Body className="d-flex flex-column gap-3">
                  <div className="d-flex align-items-start justify-content-between gap-2">
                    <h5 className="mb-0">{document.title}</h5>
                    <StatusBadge status={document.status} />
                  </div>

                  <div className="d-flex flex-wrap gap-2">
                    {actions.decide && (
                      <>
                        <button type="button" className="btn btn-success" onClick={() => setMark("approve")}>
                          موافقة
                        </button>
                        <button type="button" className="btn btn-danger" onClick={() => setMark("reject")}>
                          رفض
                        </button>
                      </>
                    )}
                    {actions.sign && (
                      <button type="button" className="btn btn-success" onClick={() => setMark("sign")}>
                        قرأت ووافقت
                      </button>
                    )}
                    {actions.refuse && (
                      <button type="button" className="btn btn-danger" onClick={() => setMark("refuse")}>
                        رفض
                      </button>
                    )}
                    {actions.delete && (
                      <button type="button" className="btn btn-outline-danger" onClick={remove}>
                        حذف
                      </button>
                    )}
                    <StuckDocumentActions
                      document={document}
                      actions={actions}
                      onChanged={(next) => (next ? setDocument(next) : load({ quiet: true }))}
                    />
                  </div>

                  <DocumentDetails document={document} />

                  {document.description && <p className="mb-0" style={{ whiteSpace: "pre-wrap" }}>{document.description}</p>}

                  <DocumentSteps document={document} />

                  {document.attachments?.length > 0 && (
                    <div>
                      <h6 className="mb-2">المرفقات</h6>
                      <ul className="list-unstyled mb-0 d-flex flex-column gap-1">
                        {document.attachments.map((a) => (
                          <li key={a.id} className="d-flex align-items-center gap-2">
                            <i className="ri-attachment-2"></i>
                            <span className="text-break">{a.original_name}</span>
                            <small className="text-muted" dir="ltr">
                              {formatSize(a.size)}
                            </small>
                            <button type="button" className="btn btn-link btn-sm p-0 ms-auto" onClick={() => downloadAttachment(a)}>
                              تنزيل
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </Card.Body>
              </Card>

              {actions.comment && (
                <Card className="custom-card">
                  <Card.Body>
                    <DocumentComments documentId={id} onRefused={() => load({ quiet: true })} />
                  </Card.Body>
                </Card>
              )}
            </Col>
          </Row>
        )}
      </StatePanel>

      <ConfirmMarkModal show={mark !== null} mode={mark || "approve"} onHide={() => setMark(null)} onSubmit={submitMark} />
      <SignaturePadModal {...padProps} />
    </Fragment>
  );
};

export default DocumentPage;
