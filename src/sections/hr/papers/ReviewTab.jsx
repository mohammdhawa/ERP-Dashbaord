import { useState } from "react";
import DataTableServer from "../../../components/DataTableServer";
import api from "../../../redux/api";
import EmployeeCell from "./EmployeeCell";
import ReviewPaper from "./ReviewPaper";
import { isFiltered, papersParams } from "./papersQuery";
import { afterDecision, following } from "./reviewQueue";
import { usePagedList } from "./usePagedList";

const PATH = "/hr/paper-uploads";

const COLUMNS = [
  { key: "employee", label: "الموظف", render: (employee) => <EmployeeCell employee={employee} /> },
  { key: "type", label: "النوع", render: (type) => type.label },
  { key: "title", label: "العنوان" },
  { key: "sent_at", label: "أُرسلت", nowrap: true, render: (value) => <span dir="ltr">{String(value).slice(0, 10)}</span> },
];

// «تنتظر المراجعة» (API doc §8.7), oldest first. Once one is decided the next
// opens by itself, from the list read again: others review the same papers.
const ReviewTab = ({ query, types, onQuery, onDecided }) => {
  const { rows: read, meta, loading, error, onRetry, reload } = usePagedList(PATH, papersParams(query), (page) => onQuery({ page }));
  const [open, setOpen] = useState(null);
  // Decided here: gone at once, not when the list has been read again.
  const [done, setDone] = useState([]);
  const rows = read.filter(({ id }) => !done.includes(id));

  const show = (id) => setOpen(rows.find((row) => row.id === id) ?? null);

  // This page is done: whatever still waits starts at the first one.
  const openFirst = async () => {
    try {
      const { data } = await api.get(PATH, { params: { ...papersParams(query), page: 1 } });
      setOpen(data.data?.find(({ id }) => id !== open.id) ?? null);
    } catch {
      setOpen(null); // the list below says what went wrong
    }
  };

  const decided = async () => {
    setDone((ids) => [...ids, open.id]);
    onDecided();
    const fresh = (await reload({ quiet: true })) ?? [];
    const next = afterDecision(rows, open.id, fresh);
    if (next !== null) {
      setOpen(fresh.find((row) => row.id === next));
      return;
    }
    await openFirst();
    if (query.page !== 1) onQuery({ page: 1 });
  };

  const next = open && following(rows, open.id);

  return (
    <>
      <DataTableServer
        columns={COLUMNS}
        data={rows}
        loading={loading}
        error={error}
        onRetry={onRetry}
        emptyMessage={isFiltered(query) ? "لا أوراق تطابق هذا البحث." : "لا أوراق تنتظر المراجعة."}
        currentPage={meta?.current_page || query.page}
        totalPages={meta?.last_page || 1}
        dataCount={meta?.total || 0}
        onPageChange={(page) => onQuery({ page })}
        showPageSizeSelector={false}
        itemsPerPage={meta?.per_page}
        onRowClick={setOpen}
        showActions
        renderActions={(row) => (
          <button
            type="button"
            className="btn btn-sm btn-primary-light"
            onClick={() => setOpen(row)}
            aria-label={`مراجعة ${row.title} من ${row.employee.full_name}`}
          >
            مراجعة
          </button>
        )}
      />
      {open && (
        <ReviewPaper
          key={open.id}
          upload={open}
          types={types}
          onDecided={decided}
          onNext={next ? () => show(next) : null}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
};

export default ReviewTab;
