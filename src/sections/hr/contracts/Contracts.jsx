import { useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Nav } from "react-bootstrap";
import { useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PageHeader } from "../../../components";
import DataTableServer from "../../../components/DataTableServer";
import ExportButton from "../../../components/ExportButton";
import { hasPermission } from "../../../data/permissionsCatalog";
import api from "../../../redux/api";
import { canExport } from "../../../utils/listExport";
import EmployeeCell from "../papers/EmployeeCell";
import { afterDecision } from "../papers/reviewQueue";
import { usePagedList } from "../papers/usePagedList";
import ContractFormModal from "./ContractFormModal";
import ContractsFilters from "./ContractsFilters";
import OpinionView from "./OpinionView";
import StateBadge from "./StateBadge";
import { daysLeftText } from "./contractDates";
import { nextPages, opinionOf } from "./contractRow";
import { CONTRACT_TABS, changed, contractsParams, contractsQuery, contractsSearch, countOf, isFiltered } from "./contractsQuery";

const base = import.meta.env.BASE_URL;
const PATH = "/hr/contracts";
const TITLE = "العقود";
const dash = <span className="text-muted">—</span>;

const opinionCell = (row) => {
  const said = opinionOf(row);
  if (!said) return dash;
  return said.opinion ? <OpinionView opinion={said.opinion} /> : <span className="text-muted">{said.text}</span>;
};

const columnsOf = (tab) =>
  [
    { key: "employee", label: "الموظف", render: (employee) => <EmployeeCell employee={employee} /> },
    ["missing", "all"].includes(tab) && {
      key: "state",
      label: "الحالة",
      render: (state, { lacks_end }) => <StateBadge state={state} lacksEnd={lacks_end} />,
    },
    { key: "kind", label: "النوع", render: (_, { contract }) => contract?.kind.label ?? dash },
    {
      key: "ends",
      label: "ينتهي",
      render: (_, { contract, days_left }) =>
        contract ? (
          <>
            <div>{daysLeftText(days_left)}</div>
            {contract.ends_on && (
              <bdi dir="ltr" className="small text-muted text-nowrap">
                {contract.ends_on}
              </bdi>
            )}
          </>
        ) : (
          dash
        ),
    },
    // Nothing to say of either where there is no contract.
    tab !== "missing" && { key: "opinion", label: "رأي المدير", render: (_, row) => opinionCell(row) },
    tab !== "missing" && {
      key: "copy",
      label: "النسخة",
      render: (_, { contract }) => {
        if (!contract) return dash;
        return contract.has_copy ? "موقعة" : <span className="text-danger">بلا نسخة</span>;
      },
    },
  ].filter(Boolean);

const withId = (row) => ({ id: row.employee.id, ...row });

// «العقود» (contracts design §11.1; API doc §8.9): whose contract ends, has
// ended or is missing, recorded and renewed from here. On «بلا عقد» saving one
// opens the next, so that a whole company can be entered in one go.
const Contracts = () => {
  const navigate = useNavigate();
  const { permissions, user } = useSelector((state) => state.auth);
  const [searchParams, setSearchParams] = useSearchParams();
  const query = contractsQuery((key) => searchParams.get(key));
  const show = (next) => setSearchParams(contractsSearch(next), { replace: true });
  const go = (patch) => show(changed(query, patch));
  const { rows: read, meta, extra, loading, error, onRetry, reload } = usePagedList(PATH, contractsParams(query), (page) => go({ page }));
  const rows = read.map(withId);
  const [open, setOpen] = useState(null);
  // Left for later while going through «بلا عقد»: not offered again.
  const passed = useRef(new Set());
  // One search for the next person at a time; closing the window ends it.
  const search = useRef(0);

  const opens = hasPermission(permissions, "hr.employees.view");
  const isOwn = ({ employee }) => employee.id === user?.employee_id;
  const start = (row) => {
    passed.current = new Set();
    setOpen(row);
  };

  // The next with no contract: on this page as the list has it, else page by page.
  // What cannot be read ends it, and the list says why.
  const next = async (fresh) => {
    const mine = ++search.current;
    const waits = (row) => row.id !== open.id && !isOwn(row) && !passed.current.has(row.id);
    const here = fresh.filter(waits);
    const id = afterDecision(rows, open.id, here);
    if (id !== null) {
      setOpen(here.find((row) => row.id === id));
      return;
    }
    try {
      for (const page of nextPages(query.page, meta?.last_page ?? 1)) {
        const { data } = await api.get(PATH, { params: { ...contractsParams(query), page } });
        if (mine !== search.current) return;
        const found = data.data.map(withId).find(waits);
        if (found) {
          setOpen(found);
          go({ page });
          return;
        }
      }
    } catch {
      // the list below tells
    }
    if (mine === search.current) setOpen(null);
  };

  const close = () => {
    search.current += 1;
    setOpen(null);
  };

  const saved = async () => {
    if (query.tab !== "missing") {
      setOpen(null);
      reload({ quiet: true });
      return;
    }
    await next(((await reload({ quiet: true })) ?? []).map(withId));
  };

  const skip = async () => {
    passed.current.add(open.id);
    await next(rows);
  };

  const { none } = CONTRACT_TABS.find(({ key }) => key === query.tab);

  return (
    <>
      <Helmet>
        <title>{TITLE}</title>
      </Helmet>
      <PageHeader homepage={TITLE} activepage="الموارد البشرية" page={TITLE}>
        <ExportButton path={PATH} params={contractsParams(query)} title={TITLE} ready={canExport({ loading, error, total: meta?.total })} />
      </PageHeader>
      <Card className="custom-card">
        <Card.Body>
          <Nav variant="tabs" className="mb-3" activeKey={query.tab} onSelect={(tab) => tab !== query.tab && go({ tab })}>
            {CONTRACT_TABS.map(({ key, label }) => {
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
          <ContractsFilters query={query} kinds={extra?.kinds ?? []} onChange={go} />
          <DataTableServer
            columns={columnsOf(query.tab)}
            data={rows}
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
            onRowClick={opens ? ({ id }) => navigate(`${base}hr/employees/${id}?tab=contracts`) : undefined}
            showActions={opens}
            renderActions={(row) =>
              isOwn(row) ? (
                <span className="small text-muted text-wrap">عقدك يسجّله شخص آخر.</span>
              ) : (
                <button
                  type="button"
                  className="btn btn-sm btn-primary-light"
                  onClick={() => start(row)}
                  aria-label={`${row.contract ? "تجديد عقد" : "تسجيل عقد"} ${row.employee.full_name}`}
                >
                  {row.contract ? "تجديد" : "تسجيل عقد"}
                </button>
              )
            }
          />
        </Card.Body>
      </Card>
      {open && (
        <ContractFormModal
          key={open.id}
          employee={open.employee}
          onDone={saved}
          onHide={close}
          onSkip={query.tab === "missing" ? skip : null}
        />
      )}
    </>
  );
};

export default Contracts;
