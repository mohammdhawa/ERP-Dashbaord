import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Nav } from "react-bootstrap";
import { useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PageHeader } from "../../../components";
import DataTableServer from "../../../components/DataTableServer";
import ExportButton from "../../../components/ExportButton";
import { hasPermission } from "../../../data/permissionsCatalog";
import { canExport } from "../../../utils/listExport";
import EmployeeCell from "../papers/EmployeeCell";
import { usePagedList } from "../papers/usePagedList";
import SeparationFormModal from "./SeparationFormModal";
import SeparationsFilters from "./SeparationsFilters";
import { lastDayText, openText } from "./separationText";
import { SEPARATION_TABS, changed, countOf, isFiltered, rowsOf, separationsParams, separationsQuery, separationsSearch } from "./separationsQuery";

const base = import.meta.env.BASE_URL;
const TITLE = "إنهاء الخدمة";
const dash = <span className="text-muted">—</span>;

const day = (date) => (
  <bdi dir="ltr" className="text-nowrap">
    {date}
  </bdi>
);

// Under the date: how far it is, or that it passed with nobody deciding, or
// that they came back since.
const aboutDay = (tab, { days_left, returned_on }) => {
  if (tab === "pending" && days_left < 0) return <div className="small text-danger text-wrap">مضى دون قرار، وما زال حسابه يعمل</div>;
  if (days_left !== null) return <div className="small text-muted">{lastDayText(days_left)}</div>;
  return returned_on && <div className="small text-muted">عاد في {day(returned_on)}</div>;
};

const columnsOf = (tab) =>
  [
    { key: "employee", label: "الموظف", render: (employee) => <EmployeeCell employee={employee} /> },
    tab !== "unrecorded" && {
      key: "reason",
      label: "السبب",
      render: (reason, { company }) => (
        <>
          <div>{reason.label}</div>
          {company && <div className="small text-muted text-wrap">{company}</div>}
        </>
      ),
    },
    {
      key: "last_day",
      label: "آخر يوم",
      render: (date, row) => (
        <>
          <div>{date ? day(date) : dash}</div>
          {aboutDay(tab, row)}
        </>
      ),
    },
    tab !== "unrecorded" && {
      key: "open",
      label: tab === "closed" ? "بقي مفتوحاً" : "ما زال مفتوحاً",
      render: (open) => openText(open) ?? dash,
    },
  ].filter(Boolean);

// «إنهاء الخدمة» (design §13; API doc §8.10): who is leaving and what is still
// open for them, and who left with no reason on record.
const Separations = () => {
  const navigate = useNavigate();
  const { permissions } = useSelector((state) => state.auth);
  const [searchParams, setSearchParams] = useSearchParams();
  const query = separationsQuery((key) => searchParams.get(key));
  const go = (patch) => setSearchParams(separationsSearch(changed(query, patch)), { replace: true });
  const { rows, meta, extra, loading, error, onRetry, reload } = usePagedList("/hr/separations", separationsParams(query), (page) => go({ page }));
  const [completing, setCompleting] = useState(null);

  const unrecorded = query.tab === "unrecorded";
  const opensFile = hasPermission(permissions, "hr.employees.view");
  const openRow = (row) => navigate(`${base}${unrecorded ? `hr/employees/${row.employee.id}` : `hr/separations/${row.id}`}`);
  const { none } = SEPARATION_TABS.find(({ key }) => key === query.tab);

  return (
    <>
      <Helmet>
        <title>{TITLE}</title>
      </Helmet>
      <PageHeader homepage={TITLE} activepage="الموارد البشرية" page={TITLE}>
        <ExportButton path="/hr/separations" params={separationsParams(query)} title={TITLE} ready={canExport({ loading, error, total: meta?.total })} />
      </PageHeader>
      <Card className="custom-card">
        <Card.Body>
          <Nav variant="tabs" className="mb-3" activeKey={query.tab} onSelect={(tab) => tab !== query.tab && go({ tab })}>
            {SEPARATION_TABS.map(({ key, label }) => {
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
          <SeparationsFilters query={query} reasons={extra?.reasons ?? []} onChange={go} />
          <DataTableServer
            columns={columnsOf(query.tab)}
            data={rowsOf(rows, query.tab)}
            loading={loading}
            error={error}
            onRetry={onRetry}
            emptyMessage={isFiltered(query) ? "لا أحد يطابق هذا البحث." : none}
            currentPage={meta?.current_page || query.page}
            totalPages={meta?.last_page || 1}
            dataCount={meta?.total || 0}
            onPageChange={(page) => go({ page })}
            showPageSizeSelector={false}
            itemsPerPage={meta?.per_page}
            onRowClick={unrecorded && !opensFile ? undefined : openRow}
            showActions
            renderActions={(row) =>
              unrecorded ? (
                <button
                  type="button"
                  className="btn btn-sm btn-primary-light"
                  onClick={() => setCompleting(row)}
                  aria-label={`تسجيل سبب انتهاء خدمة ${row.employee.full_name}`}
                >
                  تسجيل السبب
                </button>
              ) : (
                <button type="button" className="btn btn-sm btn-primary-light" onClick={() => openRow(row)} aria-label={`عرض إنهاء خدمة ${row.employee.full_name}`}>
                  عرض
                </button>
              )
            }
          />
        </Card.Body>
      </Card>
      {completing && (
        <SeparationFormModal
          employee={completing.employee}
          lastDay={completing.last_day}
          onDone={() => {
            setCompleting(null);
            reload({ quiet: true });
          }}
          onHide={() => setCompleting(null)}
        />
      )}
    </>
  );
};

export default Separations;
