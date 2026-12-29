import { Table } from "react-bootstrap";
import { NO_EVALUATIONS, bandSpread, criteriaRows, notIssued, shown } from "./reportView";
import { Nothing, YearNote } from "./ReportBits";

const Figure = ({ label, value }) => (
  <div className="border rounded px-3 py-2">
    <div className="text-muted small">{label}</div>
    <div className="fs-5 fw-semibold">{value}</div>
  </div>
);

// One summary of §23.18: the counts, the average, the spread of the bands and
// each criterion's average. Its numbers are the server's; the bar only sizes
// the counts written under it.
const ReportSummary = ({ summary, reasons, wholeYear }) => {
  if (summary.evaluated === 0) return <Nothing>{NO_EVALUATIONS}</Nothing>;
  const bands = bandSpread(summary.bands);

  return (
    <>
      <div className="d-flex flex-wrap gap-3 mb-3">
        <Figure label="المتوسط" value={shown(summary.average)} />
        <Figure label="المشمولون" value={summary.evaluated} />
        <Figure label="صدر" value={summary.issued} />
        <Figure label="لم يصدر" value={notIssued(summary)} />
        <Figure label="قيد الإجراء" value={summary.pending} />
      </div>
      {wholeYear && <YearNote />}
      {reasons.length > 0 && (
        <p className="small mb-3">
          أسباب عدم الإصدار: {reasons.map(({ label, count }) => `${label} (${count})`).join("، ")}
        </p>
      )}

      <h2 className="fs-14 fw-semibold">التقديرات</h2>
      {bands.some(({ count }) => count > 0) && (
        <div className="band-bar mb-2" aria-hidden="true">
          {bands
            .filter(({ count }) => count > 0)
            .map(({ band, label, count, share }) => (
              <div key={band} title={`${label}: ${count}`} style={{ flex: `${share} 0 0`, background: `var(--band-${band})` }} />
            ))}
        </div>
      )}
      <ul className="list-unstyled d-flex flex-wrap gap-3 mb-4">
        {bands.map(({ band, label, count }) => (
          <li key={band}>
            <span className="band-swatch me-1" style={{ background: `var(--band-${band})` }} aria-hidden="true" /> {label}:{" "}
            <strong>{count}</strong>
          </li>
        ))}
      </ul>

      <h2 className="fs-14 fw-semibold">متوسط كل معيار</h2>
      <Table size="sm" responsive className="mb-0" style={{ maxWidth: "26rem" }}>
        <tbody>
          {criteriaRows(summary.criteria).map(({ criterion, code, label, average }) => (
            <tr key={criterion}>
              <th scope="row" className="fw-normal">
                {code} {label}
              </th>
              <td>{shown(average)}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
};

export default ReportSummary;
