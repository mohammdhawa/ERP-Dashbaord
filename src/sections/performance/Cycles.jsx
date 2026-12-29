import { useCallback, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader } from "../../components";
import TaskTable from "../tasks/TaskTable";
import CycleFormModal from "./CycleFormModal";
import { unitsText } from "./cycleView";

// دورات التقييم (API doc §23.1): one a quarter, newest first. A row opens the
// cycle's page, where readiness, starting entry and progress are.
const dash = <span className="text-muted">—</span>;

const Cycles = () => {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [opening, setOpening] = useState(false);
  const query = useCallback((p, perPage) => ({ page: p, per_page: perPage }), []);
  const rowPath = useCallback((row) => `performance/cycles/${row.id}`, []);

  const columns = useMemo(
    () => [
      {
        key: "label",
        label: "الربع",
        render: (label, row) => <Link to={`${import.meta.env.BASE_URL}performance/cycles/${row.id}`}>{label}</Link>,
      },
      { key: "units", label: "الوحدات", render: (_units, row) => unitsText(row) },
      { key: "status_label", label: "الحالة" },
      { key: "entry_due_on", label: "مهلة الإدخال", render: (date) => (date ? <span dir="ltr">{date}</span> : dash) },
    ],
    []
  );

  return (
    <>
      <Helmet>
        <title>دورات التقييم</title>
      </Helmet>
      <PageHeader homepage="الدورات" activepage="تقييم الأداء" page="الدورات">
        <button type="button" className="btn btn-primary" onClick={() => setOpening(true)}>
          فتح دورة
        </button>
      </PageHeader>
      <Card className="custom-card">
        <Card.Body>
          <TaskTable
            path="/performance/cycles"
            query={query}
            columns={columns}
            rowPath={rowPath}
            page={page}
            onPage={setPage}
            emptyMessage="لا دورات بعد."
          />
        </Card.Body>
      </Card>
      <CycleFormModal
        show={opening}
        onClose={() => setOpening(false)}
        onSaved={(cycle) => {
          setOpening(false);
          navigate(`${import.meta.env.BASE_URL}performance/cycles/${cycle.id}`);
        }}
      />
    </>
  );
};

export default Cycles;
