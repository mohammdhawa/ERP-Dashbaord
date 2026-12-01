import React from "react";
import { formatAbsolute } from "../system/auditFormat";

const dash = <span className="text-muted">—</span>;

// The status badge's colour by value (§20.5, §20.17); the text is the
// server's label.
export const STATUS_BADGE = {
  1: "bg-warning-transparent",
  2: "bg-success-transparent",
  3: "bg-danger-transparent",
  4: "bg-info-transparent",
  5: "bg-success-transparent",
  6: "bg-danger-transparent",
  7: "bg-secondary-transparent",
};

export const StatusBadge = ({ status }) =>
  status ? <span className={`badge ${STATUS_BADGE[status.value] || "bg-light text-muted"}`}>{status.label}</span> : dash;

const number = (value) => (value == null ? dash : <span dir="ltr">{value}</span>);

// The columns of a documents list (the boxes, the statistics' latest). `box`
// adds what that box needs: «إلى» on the outgoing box, the turn badges.
export const documentColumns = (box) => [
  {
    key: "title",
    label: "العنوان",
    render: (title, row) => (
      <>
        <span className="fw-semibold">{title}</span>
        {row.can?.decide && <span className="badge bg-primary ms-2">دورك</span>}
        {box === "mine" && row.can?.answer && <span className="badge bg-warning ms-2">بانتظار توقيعك</span>}
      </>
    ),
  },
  { key: "status", label: "الحالة", render: (status) => <StatusBadge status={status} /> },
  {
    key: "creator",
    label: "من",
    render: (creator, row) =>
      creator ? (
        <>
          <div>{creator.full_name}</div>
          {row.creator_unit && <small className="text-muted">{row.creator_unit.name}</small>}
        </>
      ) : (
        dash
      ),
  },
  ...(box === "outgoing"
    ? [{ key: "recipient", label: "إلى", render: (recipient) => (recipient ? recipient.full_name : dash) }]
    : []),
  { key: "export_number", label: "رقم الصادر", render: number },
  { key: "reference", label: "المرجع", render: number },
  { key: "import_number", label: "رقم الوارد", render: number },
  {
    key: "created_at",
    label: "التاريخ",
    nowrap: true,
    render: (value) => (value ? <span dir="ltr">{formatAbsolute(value)}</span> : dash),
  },
];
