import React from "react";
import { Table } from "react-bootstrap";
import { stepRows } from "./documentView";

const BADGE = { 1: "bg-warning-transparent", 2: "bg-success-transparent", 3: "bg-danger-transparent", 4: "bg-light text-muted" };

// The approval route of a document between managers, in signing order (§20.8).
// Each decision is also printed on the PDF as a card with the unit's stamp and
// the manager's signature; this table is its record (plan call 7).
const DocumentSteps = ({ document }) => {
  const rows = stepRows(document);
  if (rows.length === 0) return null;

  return (
    <>
      <h6 className="mb-1">مسار الاعتماد</h6>
      <p className="text-muted small mb-2">تُطبع بطاقة كل قرار، بختم الوحدة وتوقيع المدير، على ملف المستند.</p>
      <Table size="sm" responsive className="mb-0">
        <thead>
          <tr>
            <th>#</th>
            <th>المعتمد</th>
            <th>الحالة</th>
            <th>الملاحظة</th>
            <th>التاريخ</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>{row.order}</td>
              <td>
                <div>{row.approver}</div>
                {row.role && <small className="text-primary">{row.role}</small>}
              </td>
              <td>
                {/* Wraps: a skipped step's label is its reason, up to «لا يوجد مدير أعلى من مقدِّم الطلب». */}
                <span className={`badge text-wrap text-start ${BADGE[row.statusValue] || "bg-light text-muted"}`} style={{ minWidth: "5rem" }}>
                  {row.status}
                </span>
              </td>
              <td style={{ whiteSpace: "pre-wrap" }}>{row.note || <span className="text-muted">—</span>}</td>
              <td dir="ltr" className="text-nowrap">
                {row.acted_at || <span className="text-muted">—</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
};

export default DocumentSteps;
