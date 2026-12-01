import { Fragment, useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Col, Row } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "../../components";
import DataTableServer from "../../components/DataTableServer";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { formatAbsolute } from "../system/auditFormat";

const PER_PAGE = 15;
const base = import.meta.env.BASE_URL;
const dash = <span className="text-muted">—</span>;

const SIDES = {
  // الإعلانات المرسلة (§21.2): what the caller sent; the administrator sees all.
  sent: {
    title: "الإعلانات المرسلة",
    path: "/announcements",
    columns: [
      { key: "title", label: "العنوان", render: (v) => <span className="fw-semibold">{v}</span> },
      {
        key: "audience",
        label: "الفئة",
        render: (audience, row) => [audience?.label, row.unit?.name].filter(Boolean).join(" · ") || dash,
      },
      { key: "recipients_count", label: "المستلمون" },
      { key: "sender", label: "المرسل", render: (sender) => sender?.name || dash },
      { key: "created_at", label: "التاريخ", nowrap: true, render: (v) => (v ? <span dir="ltr">{formatAbsolute(v)}</span> : dash) },
    ],
  },
  // إعلاناتي (§21.3): what the caller received, unread marked «جديد».
  received: {
    title: "إعلاناتي",
    path: "/me/announcements",
    columns: [
      {
        key: "title",
        label: "العنوان",
        render: (v, row) =>
          row.read_at === null ? (
            <>
              <span className="fw-bold">{v}</span> <span className="badge bg-primary ms-1">جديد</span>
            </>
          ) : (
            v
          ),
      },
      { key: "sender", label: "المرسل", render: (sender) => sender?.name || dash },
      { key: "created_at", label: "التاريخ", nowrap: true, render: (v) => (v ? <span dir="ltr">{formatAbsolute(v)}</span> : dash) },
    ],
  },
};

const AnnouncementList = ({ side }) => {
  const config = SIDES[side];
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(PER_PAGE);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [errorStatus, setErrorStatus] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(config.path, { params: { page, per_page: itemsPerPage } });
      setRows(response.data.data || []);
      setMeta(response.data.meta || null);
    } catch (err) {
      const parsed = parseApiError(err);
      setError(parsed.message);
      setErrorStatus(parsed.status);
    } finally {
      setLoading(false);
    }
  }, [config.path, page, itemsPerPage]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Fragment>
      <Helmet>
        <title>{`الراقي ERP | ${config.title}`}</title>
      </Helmet>
      <PageHeader homepage={config.title} activepage="الإعلانات" page={config.title} />
      <Row>
        <Col xl={12}>
          <Card className="custom-card">
            <Card.Body>
              <DataTableServer
                columns={config.columns}
                data={rows}
                loading={loading}
                error={error}
                onRetry={errorStatus === 403 ? undefined : load}
                emptyMessage="لا توجد إعلانات"
                currentPage={meta?.current_page || page}
                totalPages={meta?.last_page || 1}
                dataCount={meta?.total || 0}
                onPageChange={setPage}
                itemsPerPage={meta?.per_page ?? itemsPerPage}
                onItemsPerPageChange={setItemsPerPage}
                showActions={false}
                onRowClick={(row) => navigate(`${base}announcements/${side}/${row.id}`)}
              />
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Fragment>
  );
};

export default AnnouncementList;
