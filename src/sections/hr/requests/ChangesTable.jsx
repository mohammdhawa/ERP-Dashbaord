import { Fragment } from "react";
import { Table } from "react-bootstrap";
import { changeLines } from "./requestView";

const Value = ({ text, ltr }) => (
  <bdi dir={ltr ? "ltr" : undefined} className={ltr ? "text-nowrap" : "text-break"} style={ltr ? undefined : { whiteSpace: "pre-line" }}>
    {text}
  </bdi>
);

// The fields before and after (design §5). One that HR changed while the
// request waited says what it is today, under its line.
const ChangesTable = ({ changes }) => (
  <Table responsive="sm" className="mb-0">
    <thead>
      <tr>
        <th scope="col">البيان</th>
        <th scope="col">من</th>
        <th scope="col">إلى</th>
      </tr>
    </thead>
    <tbody>
      {changeLines(changes).map(({ field, label, from, to, now, ltr }) => (
        <Fragment key={field}>
          <tr>
            <th scope="row" className="fw-medium">
              {label}
            </th>
            <td>
              <Value text={from} ltr={ltr} />
            </td>
            <td className="fw-medium">
              <Value text={to} ltr={ltr} />
            </td>
          </tr>
          {now !== null && (
            <tr>
              <td colSpan={3} className="text-warning small">
                تغيّر منذ أُرسل الطلب، وهو اليوم: <Value text={now} ltr={ltr} />
              </td>
            </tr>
          )}
        </Fragment>
      ))}
    </tbody>
  </Table>
);

export default ChangesTable;
