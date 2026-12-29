import { Table } from "react-bootstrap";
import { bandSpread, notIssued, shown } from "./reportView";

// Summaries of §23.18 side by side, a row each: `rows` is
// `[{key, heading, summary}]`.
const SummaryTable = ({ title, rows }) => (
  <Table responsive hover className="align-middle text-nowrap mb-0">
    <thead>
      <tr>
        <th>{title}</th>
        <th>المشمولون</th>
        <th>صدر</th>
        <th>لم يصدر</th>
        <th>قيد الإجراء</th>
        <th>المتوسط</th>
        {bandSpread({}).map(({ band, label }) => (
          <th key={band}>{label}</th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.map(({ key, heading, summary }) => (
        <tr key={key}>
          <td>{heading}</td>
          <td>{summary.evaluated}</td>
          <td>{summary.issued}</td>
          <td>{notIssued(summary)}</td>
          <td>{summary.pending}</td>
          <td>{shown(summary.average)}</td>
          {bandSpread(summary.bands).map(({ band, count }) => (
            <td key={band}>{count}</td>
          ))}
        </tr>
      ))}
    </tbody>
  </Table>
);

export default SummaryTable;
