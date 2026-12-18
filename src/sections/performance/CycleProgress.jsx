import { Table } from "react-bootstrap";
import { EVALUATION_STATUS_LABELS } from "../../data/performanceEnums";

// A cycle's progress (API doc §23.1): counts only, never a name.
const STATUSES = Object.keys(EVALUATION_STATUS_LABELS);

const partText = (part) => (part ? `${part.submitted} من ${part.total}` : "—");

const CycleProgress = ({ progress }) => {
  if (!progress) return null;
  return (
    <div className="d-flex flex-column gap-3">
      <div className="d-flex flex-wrap gap-3">
        <div className="border rounded px-3 py-2">
          <div className="text-muted small">المشمولون</div>
          <div className="fs-5 fw-semibold">{progress.total}</div>
        </div>
        {STATUSES.map((status) => (
          <div key={status} className="border rounded px-3 py-2">
            <div className="text-muted small">{EVALUATION_STATUS_LABELS[status]}</div>
            <div className="fs-5 fw-semibold">{progress.by_status?.[status] ?? 0}</div>
          </div>
        ))}
      </div>
      <div className="small">
        <span className="me-3">جزء المدير: رُفع {partText(progress.parts?.manager)}</span>
        <span>جزء الموارد البشرية: رُفع {partText(progress.parts?.hr)}</span>
      </div>
      <Table responsive size="sm" className="text-nowrap align-middle">
        <thead>
          <tr>
            <th>الإدارة</th>
            <th>المهلة</th>
            <th>العدد</th>
            {STATUSES.map((status) => (
              <th key={status}>{EVALUATION_STATUS_LABELS[status]}</th>
            ))}
            <th>جزء المدير</th>
            <th>جزء م.ب</th>
          </tr>
        </thead>
        <tbody>
          {(progress.divisions ?? []).map((division) => (
            <tr key={division.id ?? "none"}>
              <td>{division.name ?? "بلا إدارة"}</td>
              <td dir="ltr">{division.due_on ?? "—"}</td>
              <td>{division.total}</td>
              {STATUSES.map((status) => (
                <td key={status}>{division.by_status?.[status] ?? 0}</td>
              ))}
              <td>{partText(division.parts?.manager)}</td>
              <td>{partText(division.parts?.hr)}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
};

export default CycleProgress;
