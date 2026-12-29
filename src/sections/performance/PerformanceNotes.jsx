import { useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Form } from "react-bootstrap";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import TablePaginationServer from "../../components/TablePaginationServer";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import AssigneePicker from "../tasks/AssigneePicker";
import NoteFormModal from "./NoteFormModal";
import NoteList from "./NoteList";

const PER_PAGE = 25;

// ملاحظات الأداء (API doc §23.9; design §5.3): a manager picks someone of
// their people today (`/performance/notes/people`: with or without an
// account — the tasks list needs one, and a guard may have none), reads their
// notes and writes one. The employee never sees them. Someone the
// manager had earlier in the quarter is reached from their entry page.
const PerformanceNotes = () => {
  const [employeeId, setEmployeeId] = useState("");
  const [notes, setNotes] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [errorStatus, setErrorStatus] = useState(null);
  const [writing, setWriting] = useState(false);
  const seq = useRef(0);

  const load = useCallback(async () => {
    if (!employeeId) return;
    const mine = ++seq.current;
    setLoading(true);
    try {
      const response = await api.get("/performance/notes", { params: { employee_id: employeeId, page, per_page: PER_PAGE } });
      if (mine !== seq.current) return;
      setNotes(response.data.data || []);
      setMeta(response.data.meta || null);
      setError(null);
    } catch (err) {
      if (mine !== seq.current) return;
      const parsed = parseApiError(err);
      setError(parsed.message);
      setErrorStatus(parsed.status);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [employeeId, page]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <Helmet>
        <title>ملاحظات الأداء</title>
      </Helmet>
      <PageHeader homepage="ملاحظات الأداء" activepage="تقييم الأداء" page="ملاحظات الأداء">
        {employeeId && (
          <button type="button" className="btn btn-primary" onClick={() => setWriting(true)}>
            ملاحظة جديدة
          </button>
        )}
      </PageHeader>
      <Card className="custom-card">
        <Card.Body>
          <p className="text-muted small">ما تكتبه هنا يقرؤه من يُقيّم الموظف في ربعه، ولا يراه الموظف.</p>
          <div className="mb-3" style={{ maxWidth: "28rem" }}>
            <Form.Label htmlFor="notes-person">الموظف</Form.Label>
            <AssigneePicker
              inputId="notes-person"
              value={employeeId}
              onChange={(id) => {
                setEmployeeId(id);
                setPage(1);
                setNotes([]);
              }}
              placeholder="ابحث في فريقك"
              path="/performance/notes/people"
            />
          </div>
          {employeeId && (
            <StatePanel loading={loading && notes.length === 0} error={error} onRetry={[403, 404].includes(errorStatus) ? undefined : load}>
              <NoteList notes={notes} empty="لا ملاحظات عنه بعد." />
              {meta && meta.last_page > 1 && (
                <TablePaginationServer
                  currentPage={meta.current_page}
                  totalPages={meta.last_page}
                  dataCount={meta.total}
                  currentData={notes}
                  itemsPerPage={meta.per_page}
                  onPageChange={setPage}
                  showPageSizeSelector={false}
                />
              )}
            </StatePanel>
          )}
        </Card.Body>
      </Card>
      {writing && (
        <NoteFormModal
          employeeId={employeeId}
          onHide={() => setWriting(false)}
          onSaved={() => {
            setWriting(false);
            setPage(1);
            load();
          }}
        />
      )}
    </>
  );
};

export default PerformanceNotes;
