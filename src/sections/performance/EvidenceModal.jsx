import { useEffect, useState } from "react";
import { Modal, Table } from "react-bootstrap";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { CRITERIA, criterionCode } from "../../data/performanceEnums";

// What HR's criteria rest on, read from the part on open (API doc §23.7):
// 01's days, 02's warnings, 06's documents. The grid's rows carry none of it.
const KINDS = { absent: "غياب", late: "تأخر", early: "خروج مبكر", missing_checkout: "خروج غير مسجّل" };

export const Days = ({ days }) =>
  days?.length ? (
    <Table size="sm" className="mb-0">
      <thead>
        <tr>
          <th>اليوم</th>
          <th>ما حدث</th>
          <th>الدقائق</th>
        </tr>
      </thead>
      <tbody>
        {days.map((day, i) => (
          <tr key={`${day.date}-${day.kind}-${i}`}>
            <td dir="ltr">{day.date}</td>
            <td>{KINDS[day.kind] ?? day.kind}</td>
            <td>{day.minutes ?? "—"}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  ) : (
    <p className="text-muted small mb-0">لا أيام تُذكر.</p>
  );

const Evidence = ({ criterion }) => {
  const items = criterion.evidence ?? [];
  if (criterion.criterion === 1) return <Days days={criterion.figures?.days} />;
  if (items.length === 0) return <p className="text-muted small mb-0">لا شيء.</p>;
  return (
    <ul className="small mb-0">
      {items.map((item, i) =>
        criterion.criterion === 6 ? (
          <li key={i}>
            {item.title} — <span dir="ltr">{item.sent_at?.slice(0, 10)}</span> — {item.status_label}
          </li>
        ) : (
          <li key={i}>
            {item.type} — <span dir="ltr">{item.issued_on}</span>
            {item.number ? ` — ${item.number}` : ""}
          </li>
        )
      )}
    </ul>
  );
};

const EvidenceModal = ({ evaluationId, title, onHide }) => {
  const [part, setPart] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let gone = false;
    api
      .get(`/performance/evaluations/${evaluationId}/parts/hr`)
      .then((response) => !gone && setPart(response.data.data))
      .catch((err) => !gone && setError(parseApiError(err).message));
    return () => {
      gone = true;
    };
  }, [evaluationId]);

  return (
    <Modal show onHide={onHide} centered size="lg">
      <Modal.Header closeButton>
        <Modal.Title as="h6">الأدلة — {title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <StatePanel loading={!part && !error} error={error}>
          {part && (
            <div className="d-flex flex-column gap-3">
              {part.criteria.map((criterion) => (
                <div key={criterion.criterion}>
                  <h6 className="fw-semibold">
                    {criterionCode(criterion.criterion)} {criterion.label ?? CRITERIA[criterion.criterion]}
                  </h6>
                  <Evidence criterion={criterion} />
                </div>
              ))}
            </div>
          )}
        </StatePanel>
      </Modal.Body>
    </Modal>
  );
};

export default EvidenceModal;
