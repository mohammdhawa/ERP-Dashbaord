import { Helmet } from "react-helmet-async";
import { Card, Nav } from "react-bootstrap";
import { useSelector } from "react-redux";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { PageHeader } from "../../../components";
import DataTableServer from "../../../components/DataTableServer";
import { hasPermission } from "../../../data/permissionsCatalog";
import { formatAbsolute } from "../../system/auditFormat";
import EmployeeCell from "../papers/EmployeeCell";
import { usePagedList } from "../papers/usePagedList";
import RequestsFilters from "./RequestsFilters";
import { REQUEST_TABS, changed, countOf, isFiltered, requestsParams, requestsQuery, requestsSearch } from "./requestsQuery";

const base = import.meta.env.BASE_URL;
const TITLE = "الطلبات الإدارية";
const dash = <span className="text-muted">—</span>;

const time = (at) =>
  at ? (
    <bdi dir="ltr" className="text-nowrap">
      {formatAbsolute(at)}
    </bdi>
  ) : (
    dash
  );

// Whose turn it is while one waits; when it ended, after.
const columnsOf = (tab) => [
  { key: "employee", label: "الموظف", render: (employee) => <EmployeeCell employee={employee} /> },
  { key: "type", label: "النوع", render: (type) => <span className="text-wrap">{type.name}</span> },
  { key: "summary", label: "التفصيل", render: (summary) => (summary ? <div className="text-wrap text-break" style={{ minWidth: "14rem" }}>{summary}</div> : dash) },
  tab === "pending"
    ? { key: "waiting_with", label: "عند من", render: (names) => names.join("، ") || dash }
    : { key: "decided_at", label: tab === "withdrawn" ? "سُحب في" : "قُرّر في", render: time },
  { key: "sent_at", label: "أُرسل", render: time },
];

// «الطلبات الإدارية» (design §10; API doc §24.5): what the employees of the
// reader's units have asked for, and with whom it is.
const AdministrativeRequests = () => {
  const navigate = useNavigate();
  const { permissions } = useSelector((state) => state.auth);
  const [searchParams, setSearchParams] = useSearchParams();
  const query = requestsQuery((key) => searchParams.get(key));
  const go = (patch) => setSearchParams(requestsSearch(changed(query, patch)), { replace: true });
  const { rows, meta, extra, loading, error, onRetry } = usePagedList("/requests", requestsParams(query), (page) => go({ page }));
  const openRow = (row) => navigate(`${base}hr/requests/${row.id}`);
  const { none } = REQUEST_TABS.find(({ key }) => key === query.tab);

  return (
    <>
      <Helmet>
        <title>{TITLE}</title>
      </Helmet>
      <PageHeader homepage={TITLE} activepage="الموارد البشرية" page={TITLE}>
        {hasPermission(permissions, "hr.requests.types.manage") && (
          <Link className="btn btn-secondary-light" to={`${base}hr/requests/types`}>
            أنواع الطلبات
          </Link>
        )}
      </PageHeader>
      <Card className="custom-card">
        <Card.Body>
          <Nav variant="tabs" className="mb-3" activeKey={query.tab} onSelect={(tab) => tab !== query.tab && go({ tab })}>
            {REQUEST_TABS.map(({ key, label }) => {
              const count = countOf(extra?.counts, key, query);
              return (
                <Nav.Item key={key}>
                  <Nav.Link eventKey={key}>
                    {label}
                    {count !== null && <span className="badge bg-light text-default ms-2">{count}</span>}
                  </Nav.Link>
                </Nav.Item>
              );
            })}
          </Nav>
          <RequestsFilters query={query} types={extra?.types ?? []} onChange={go} />
          <DataTableServer
            columns={columnsOf(query.tab)}
            data={rows}
            loading={loading}
            error={error}
            onRetry={onRetry}
            emptyMessage={isFiltered(query) ? "لا طلب يطابق هذا البحث." : none}
            currentPage={meta?.current_page || query.page}
            totalPages={meta?.last_page || 1}
            dataCount={meta?.total || 0}
            onPageChange={(page) => go({ page })}
            showPageSizeSelector={false}
            itemsPerPage={meta?.per_page}
            onRowClick={openRow}
            showActions
            renderActions={(row) => (
              <button
                type="button"
                className="btn btn-sm btn-primary-light"
                onClick={() => openRow(row)}
                aria-label={`عرض طلب ${row.employee.full_name}: ${row.type.name}`}
              >
                عرض
              </button>
            )}
          />
        </Card.Body>
      </Card>
    </>
  );
};

export default AdministrativeRequests;
