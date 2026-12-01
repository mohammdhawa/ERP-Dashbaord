import React, { Fragment, useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Col, Row } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "../../components";
import DataTableServer from "../../components/DataTableServer";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { toastNotify } from "../../utils";
import ReassignModal from "../approvals/ReassignModal";
import CloseDocumentModal from "./CloseDocumentModal";
import { attentionReasonLabel, toReassignSteps } from "./attentionView";
import { afterRefusal } from "./documentView";
import { reassignDocumentStep } from "./reassignStep";

const PER_PAGE = 15;
const base = import.meta.env.BASE_URL;
const dash = <span className="text-muted">—</span>;

// مستندات تحتاج إلى تدخل (§20.14): the pending documents nobody can move as
// they stand, for the system administrator to reassign a step or close.
const DocumentsAttention = () => {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(PER_PAGE);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [errorStatus, setErrorStatus] = useState(null);
  const [closing, setClosing] = useState(null);
  const [reassigning, setReassigning] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get("/documents/attention", { params: { page, per_page: itemsPerPage } });
      const data = response.data.data || [];
      const nextMeta = response.data.meta || null;
      if (data.length === 0 && page > 1) {
        setPage(Math.max(1, Math.min(page - 1, nextMeta?.last_page || 1)));
        return;
      }
      setRows(data);
      setMeta(nextMeta);
    } catch (err) {
      const parsed = parseApiError(err);
      if (parsed.status === 0) toastNotify(parsed.message, "error");
      setError(parsed.message);
      setErrorStatus(parsed.status);
    } finally {
      setLoading(false);
    }
  }, [page, itemsPerPage]);

  useEffect(() => {
    load();
  }, [load]);

  const columns = [
    {
      key: "title",
      label: "المستند",
      render: (title, row) => (
        <button
          type="button"
          className="btn btn-link p-0 text-decoration-none fw-semibold text-start"
          onClick={() => navigate(`${base}documents/${row.id}`, { state: { from: "documents/attention" } })}
        >
          {title}
        </button>
      ),
    },
    { key: "creator", label: "المنشئ", render: (creator) => creator?.full_name || dash },
    { key: "attention", label: "السبب", render: (attention) => attentionReasonLabel(attention?.reason) },
    { key: "attention_approver", label: "صاحب الخطوة", render: (_v, row) => row.attention?.approver?.full_name || dash },
  ];

  return (
    <Fragment>
      <Helmet>
        <title>الراقي ERP | مستندات تحتاج إلى تدخل</title>
      </Helmet>
      <PageHeader homepage="مستندات تحتاج إلى تدخل" activepage="المستندات" page="مستندات تحتاج إلى تدخل" />

      <Row>
        <Col xl={12}>
          <Card className="custom-card">
            <Card.Body>
              <ol className="small text-muted mb-3">
                <li>المدير العام الجديد ليس على المستند: أسند إليه خطوة القرار الأخير.</li>
                <li>يحمل خطوة لم يوقّعها بعد: أسندها أولاً إلى المدير الجديد لوحدته السابقة، ثم أسند إليه خطوة القرار الأخير.</li>
                <li>وقّع خطوة سابقة أو أنشأ المستند: أغلق المستند «لم يُستكمل».</li>
                <li>خطوة بانتظار مدير وحدة أُوقفت: أسندها إلى مدير وحدة فعّالة، أو أغلق المستند.</li>
              </ol>
              <DataTableServer
                columns={columns}
                data={rows}
                loading={loading}
                error={error}
                onRetry={errorStatus === 403 ? undefined : load}
                emptyMessage="لا توجد مستندات تحتاج إلى تدخل"
                currentPage={meta?.current_page || page}
                totalPages={meta?.last_page || 1}
                dataCount={meta?.total || 0}
                onPageChange={setPage}
                itemsPerPage={meta?.per_page ?? itemsPerPage}
                onItemsPerPageChange={setItemsPerPage}
                showActions
                renderActions={(row) => (
                  <div className="d-flex gap-1">
                    <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setReassigning(row)}>
                      إعادة إسناد
                    </button>
                    <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setClosing(row)}>
                      إغلاق
                    </button>
                  </div>
                )}
              />
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <CloseDocumentModal
        show={closing !== null}
        document={closing}
        onHide={() => setClosing(null)}
        onRefused={load}
        onClosed={() => {
          setClosing(null);
          load();
        }}
      />
      <ReassignModal
        show={reassigning !== null}
        steps={reassigning ? toReassignSteps(reassigning) : []}
        onHide={() => setReassigning(null)}
        onSubmit={async (input) => {
          try {
            await reassignDocumentStep(reassigning.approval_id, input);
          } catch (parsed) {
            // A 422 stays in the modal, which shows it; anything that moved the
            // document on closes the modal, and is said in a toast instead.
            if (!afterRefusal(parsed, load).keepOpen) {
              toastNotify(parsed.message, "error");
              setReassigning(null);
            }
            throw parsed;
          }
          setReassigning(null);
          load();
        }}
      />
    </Fragment>
  );
};

export default DocumentsAttention;
