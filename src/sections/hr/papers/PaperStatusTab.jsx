import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import DataTableServer from "../../../components/DataTableServer";
import { hasPermission } from "../../../data/permissionsCatalog";
import EmployeeCell from "./EmployeeCell";
import { isFiltered, papersParams } from "./papersQuery";
import { usePagedList } from "./usePagedList";

const base = import.meta.env.BASE_URL;
const dash = <span className="text-muted">—</span>;

const names = (types) => (types.length ? types.map(({ label }) => label).join("، ") : dash);

// Two papers of one type are told apart by their titles.
const dated = (papers) =>
  papers.length
    ? papers.map(({ id, type, title, expires_at }) => (
        <div key={id}>
          {title === type.label ? title : `${type.label}: ${title}`} <bdi dir="ltr" className="small text-muted text-nowrap">{expires_at}</bdi>
        </div>
      ))
    : dash;

const COLUMNS = [
  { key: "employee", label: "الموظف", render: (employee) => <EmployeeCell employee={employee} /> },
  { key: "missing", label: "الناقصة", render: names },
  { key: "waiting", label: "قيد المراجعة", render: names },
  { key: "expired", label: "المنتهية", render: dated },
  { key: "expiring", label: "تقترب من الانتهاء", render: dated },
];

// «ناقصة ومنتهية» (API doc §8.8): one row an employee with something to do,
// opening their record on its papers.
const PaperStatusTab = ({ query, onQuery }) => {
  const navigate = useNavigate();
  const { permissions } = useSelector((state) => state.auth);
  const { rows, meta, loading, error, onRetry } = usePagedList("/hr/paper-status", papersParams(query), (page) => onQuery({ page }));
  const open = ({ employee }) => navigate(`${base}hr/employees/${employee.id}?tab=filed`);
  const opens = hasPermission(permissions, "hr.employees.view");

  return (
    <DataTableServer
      columns={COLUMNS}
      data={rows.map((row) => ({ id: row.employee.id, ...row }))}
      loading={loading}
      error={error}
      onRetry={onRetry}
      emptyMessage={isFiltered(query) ? "لا أوراق تطابق هذا البحث." : "لا شيء ناقص أو منتهٍ."}
      currentPage={meta?.current_page || query.page}
      totalPages={meta?.last_page || 1}
      dataCount={meta?.total || 0}
      onPageChange={(page) => onQuery({ page })}
      showPageSizeSelector={false}
      itemsPerPage={meta?.per_page}
      showActions={opens}
      onRowClick={opens ? open : undefined}
      functions={{ handleDetail: open, detailLabel: ({ employee }) => `عرض أوراق ${employee.full_name}` }}
    />
  );
};

export default PaperStatusTab;
