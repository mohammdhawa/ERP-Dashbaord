import { useCallback, useEffect, useState } from "react";
import { Modal } from "react-bootstrap";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import DataTableServer from "../../components/DataTableServer";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { toastNotify } from "../../utils";
import { downloadFile, fetchBlobUrl } from "../../utils/fileDownload";
import EmployeeSignatureCard from "./EmployeeSignatureCard";

const PER_PAGE = 15;
const base = import.meta.env.BASE_URL;
const dash = <span className="text-muted">—</span>;

// وثائق الموظف (§8.6): every file on the record, read-only, newest first.
// The server applies the record's scope and the salary rule (types hidden
// from a reader without hr.employees.viewSalary). The system administrator
// also sees the employee's signature card here (§20.2).
const EmployeeFiledDocuments = ({ employee }) => {
  const abilities = useSelector((state) => state.documentAbilities.data);
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(PER_PAGE);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [viewing, setViewing] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(`/hr/employees/${employee.id}/filed-documents`, {
        params: { page, per_page: itemsPerPage },
      });
      setRows(response.data.data || []);
      setMeta(response.data.meta || null);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [employee.id, page, itemsPerPage]);

  useEffect(() => {
    load();
  }, [load]);

  const columns = [
    { key: "type", label: "النوع", render: (type) => type?.label || dash },
    { key: "title", label: "العنوان", render: (title) => title || dash },
    { key: "issued_at", label: "التاريخ", nowrap: true, render: (v) => (v ? <span dir="ltr">{v}</span> : dash) },
    {
      key: "document",
      label: "الحالة",
      render: (document, row) =>
        row.refused_label ? (
          <>
            <span className="badge bg-danger-transparent">{row.refused_label}</span>
            {document?.refusal_reason && <div className="small text-muted">{document.refusal_reason}</div>}
          </>
        ) : (
          document?.status?.label || dash
        ),
    },
  ];

  return (
    <div className="d-flex flex-column gap-3">
      {abilities?.is_system_admin && <EmployeeSignatureCard employee={employee} />}

      <DataTableServer
        columns={columns}
        data={rows}
        loading={loading}
        error={error}
        onRetry={load}
        emptyMessage="لا توجد وثائق"
        currentPage={meta?.current_page || page}
        totalPages={meta?.last_page || 1}
        dataCount={meta?.total || 0}
        onPageChange={setPage}
        itemsPerPage={meta?.per_page ?? itemsPerPage}
        onItemsPerPageChange={setItemsPerPage}
        showActions
        renderActions={(row) => (
          <div className="d-flex gap-1">
            <button type="button" className="btn btn-sm btn-light" onClick={() => setViewing(row)}>
              عرض
            </button>
            {row.document && (
              <Link className="btn btn-sm btn-light" to={`${base}documents/${row.document.id}`}>
                فتح المستند
              </Link>
            )}
          </div>
        )}
      />

      <FiledFileModal employeeId={employee.id} row={viewing} onHide={() => setViewing(null)} />
    </div>
  );
};

// One filed file, inline: a PDF in the browser's viewer, an image as itself,
// anything else to download.
const FiledFileModal = ({ employeeId, row, onHide }) => {
  const [state, setState] = useState({ url: null, loading: false, error: null });
  const path = row ? `/hr/employees/${employeeId}/filed-documents/${row.id}/file` : null;

  useEffect(() => {
    if (!path) return undefined;
    let alive = true;
    let url = null;
    setState({ url: null, loading: true, error: null });
    fetchBlobUrl(path)
      .then((result) => {
        url = result.url;
        if (alive) setState({ url, loading: false, error: null });
        else URL.revokeObjectURL(url);
      })
      .catch((err) => alive && setState({ url: null, loading: false, error: parseApiError(err).message }));
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [path]);

  const mime = row?.mime_type || "";
  const download = async () => {
    try {
      await downloadFile(path, row.original_name || row.title);
    } catch (err) {
      toastNotify(parseApiError(err).message, "error");
    }
  };

  return (
    <Modal show={row !== null} onHide={onHide} size="xl" centered>
      <Modal.Header closeButton>
        <Modal.Title as="h6">{row?.title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <StatePanel loading={state.loading} error={state.error}>
          {state.url && mime === "application/pdf" && (
            <iframe title={row.title} src={state.url} style={{ width: "100%", height: "75vh", border: 0 }} />
          )}
          {state.url && mime.startsWith("image/") && (
            <img src={state.url} alt={row.title} style={{ maxWidth: "100%" }} />
          )}
          <div className="mt-2">
            <button type="button" className="btn btn-sm btn-light" onClick={download}>
              تنزيل
            </button>
          </div>
        </StatePanel>
      </Modal.Body>
    </Modal>
  );
};

export default EmployeeFiledDocuments;
