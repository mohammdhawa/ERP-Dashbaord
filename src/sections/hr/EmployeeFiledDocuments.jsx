import { useCallback, useEffect, useRef, useState } from "react";
import { Form, Modal } from "react-bootstrap";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import DataTableServer from "../../components/DataTableServer";
import StatePanel from "../../components/StatePanel";
import { hasPermission } from "../../data/permissionsCatalog";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { pageInstead } from "../performance/listQuery";
import { useReport } from "../performance/useReport";
import EmployeeSignatureCard from "./EmployeeSignatureCard";
import ExpiryBadge from "./papers/ExpiryBadge";
import PaperFileView from "./papers/PaperFileView";
import PaperFormModal from "./papers/PaperFormModal";
import RemovePaperModal from "./papers/RemovePaperModal";
import RequiredStrip from "./papers/RequiredStrip";
import { addableTypes } from "./papers/paperTypes";
import { recordAccess } from "./papers/recordAccess";

const PER_PAGE = 15;
const FINAL = [403, 404, 422];
const base = import.meta.env.BASE_URL;
const dash = <span className="text-muted">—</span>;

// وثائق الموظف (§8.6): the papers on the record, newest first. The server
// applies the record's scope and hides the types the reader does not hold.
// Whoever manages this employee's papers also sees what is required of them,
// and adds, corrects, replaces and removes here. The system administrator also
// sees the employee's signature card (§20.2).
const EmployeeFiledDocuments = ({ employee }) => {
  const abilities = useSelector((state) => state.documentAbilities.data);
  const { permissions, user } = useSelector((state) => state.auth);
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(PER_PAGE);
  const [previous, setPrevious] = useState(false);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(null); // { mode, row }

  const held = hasPermission(permissions, "hr.papers.manage");
  const ownEmployeeId = user?.employee_id ?? null;
  const own = ownEmployeeId === employee.id;
  const required = useReport(`/hr/employees/${employee.id}/required-papers`, {}, { enabled: held && !own });
  const access = recordAccess({ held, ownEmployeeId, employeeId: employee.id, required });
  const manages = access === "manage";
  const rules = useReport("/hr/paper-requirements", {}, { enabled: manages });
  const types = rules.data ? addableTypes(rules.data.types, (permission) => hasPermission(permissions, permission)) : null;

  // Only the latest answer draws: the switch and the pages may be pressed fast.
  const seq = useRef(0);
  const load = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(`/hr/employees/${employee.id}/filed-documents`, {
        params: { page, per_page: itemsPerPage, ...(previous ? { previous: 1 } : {}) },
      });
      if (mine !== seq.current) return;
      const got = response.data.data || [];
      const instead = pageInstead({ page, rows: got, meta: response.data.meta });
      if (instead !== null) {
        setPage(instead);
        return;
      }
      setRows(got);
      setMeta(response.data.meta || null);
    } catch (err) {
      if (mine !== seq.current) return;
      const { message, status } = parseApiError(err);
      setError({ message, final: FINAL.includes(status) });
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [employee.id, page, itemsPerPage, previous]);

  useEffect(() => {
    load();
  }, [load]);

  const changed = () => {
    setOpen(null);
    load();
    required.refresh();
  };

  const showPrevious = (on) => {
    setPrevious(on);
    setPage(1);
  };

  const columns = [
    { key: "type", label: "النوع", render: (type) => type?.label || dash },
    {
      key: "title",
      label: "العنوان",
      // A document sent to the employee also says how they answered it.
      render: (title, { document, refused_label }) => (
        <div className="text-wrap" style={{ minWidth: "9rem" }}>
          {title || dash}
          {refused_label ? (
            <div className="small text-muted">
              <span className="badge bg-danger-transparent">{refused_label}</span> {document?.refusal_reason}
            </div>
          ) : (
            document?.status?.label && <div className="small text-muted">{document.status.label}</div>
          )}
        </div>
      ),
    },
    { key: "issuer", label: "الجهة", render: (issuer) => issuer || dash },
    { key: "issued_at", label: "الصدور", nowrap: true, render: (v) => (v ? <span dir="ltr">{v}</span> : dash) },
    { key: "expires_at", label: "الانتهاء", render: (v, row) => <ExpiryBadge date={v} state={row.expiry} /> },
  ];

  const button = (mode, label, row, variant = "light") => (
    <button
      type="button"
      className={`btn btn-sm btn-${variant}`}
      onClick={() => setOpen({ mode, row })}
      aria-label={`${label} ${row.title}`}
    >
      {label}
    </button>
  );

  return (
    <div className="d-flex flex-column gap-3">
      {abilities?.is_system_admin && <EmployeeSignatureCard employee={employee} />}

      {access === "own" && <p className="text-muted mb-0">أوراقك ترسلها من تطبيق الموظف، ويراجعها شخص آخر.</p>}
      {required.onRetry && <StatePanel error={required.error} onRetry={required.onRetry} />}
      {manages && (
        <>
          <RequiredStrip papers={required.data} />
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <Form.Check
              type="switch"
              id="papers-previous"
              label="النسخ السابقة"
              checked={previous}
              onChange={(e) => showPrevious(e.target.checked)}
            />
            {types && (
              <button type="button" className="btn btn-secondary btn-wave" onClick={() => setOpen({ mode: "add", row: null })}>
                <i className="ri-file-add-line align-middle me-1"></i> إضافة ورقة
              </button>
            )}
          </div>
          {rules.error && <StatePanel error={rules.error} onRetry={rules.onRetry} />}
        </>
      )}

      <DataTableServer
        columns={columns}
        data={rows}
        loading={loading}
        error={error?.message}
        onRetry={error?.final ? undefined : load}
        emptyMessage={previous ? "لا توجد نسخ سابقة" : "لا توجد وثائق"}
        currentPage={meta?.current_page || page}
        totalPages={meta?.last_page || 1}
        dataCount={meta?.total || 0}
        onPageChange={setPage}
        itemsPerPage={meta?.per_page ?? itemsPerPage}
        onItemsPerPageChange={setItemsPerPage}
        showActions
        renderActions={(row) => (
          <div className="d-flex flex-wrap gap-1" style={{ width: "9.5rem" }}>
            {button("view", "عرض", row)}
            {row.document && (
              <Link className="btn btn-sm btn-light" to={`${base}documents/${row.document.id}`}>
                فتح المستند
              </Link>
            )}
            {manages && types && row.manageable && (
              <>
                {!row.previous && button("edit", "تعديل", row)}
                {!row.previous && button("replace", "استبدال", row)}
                {button("remove", "حذف", row, "danger-light")}
              </>
            )}
          </div>
        )}
      />

      {open?.mode === "view" && (
        <Modal show onHide={() => setOpen(null)} size="xl" centered>
          <Modal.Header closeButton>
            <Modal.Title as="h6">{open.row.title}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <PaperFileView
              path={`/hr/employees/${employee.id}/filed-documents/${open.row.id}/file`}
              mime={open.row.mime_type || ""}
              name={open.row.original_name}
              title={open.row.title}
            />
          </Modal.Body>
        </Modal>
      )}
      {["add", "edit", "replace"].includes(open?.mode) && types && (
        <PaperFormModal
          employeeId={employee.id}
          mode={open.mode}
          row={open.row}
          types={types}
          onDone={changed}
          onHide={() => setOpen(null)}
        />
      )}
      {open?.mode === "remove" && (
        <RemovePaperModal employeeId={employee.id} row={open.row} onDone={changed} onHide={() => setOpen(null)} />
      )}
    </div>
  );
};

export default EmployeeFiledDocuments;
