import { Link } from "react-router-dom";
import { unitRows } from "./homeView";

const base = import.meta.env.BASE_URL;

const Count = ({ count, to }) => {
  const number = <bdi dir="ltr">{count}</bdi>;
  if (to) return <Link to={`${base}${to}`}>{number}</Link>;
  return count === 0 ? <span className="text-muted">{number}</span> : number;
};

// A row for each إدارة with what is under it, a column for each employment type.
const UnitsTable = ({ table }) => (
  <div className="table-responsive">
    <table className="table table-sm text-nowrap mb-0 mx-0">
      <thead>
        <tr>
          <th scope="col">الإدارة</th>
          {table.types.map(({ value, label }) => (
            <th key={value ?? "none"} scope="col" className="text-center">
              {label}
            </th>
          ))}
          <th scope="col" className="text-center">
            المجموع
          </th>
        </tr>
      </thead>
      <tbody>
        {unitRows(table).map(({ key, name, dissolved, to, total, cells }) => (
          <tr key={key}>
            <th scope="row" className="fw-normal">
              {to ? <Link to={`${base}${to}`} className="link-primary">{name}</Link> : name}
              {dissolved && <span className="text-muted fs-12 ms-1">وحدة محلولة</span>}
            </th>
            {cells.map((cell, i) => (
              <td key={table.types[i].value ?? "none"} className="text-center">
                <Count {...cell} />
              </td>
            ))}
            <td className="text-center fw-medium">
              <Count count={total} to={to} />
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="fw-semibold">
          <th scope="row">المجموع</th>
          {table.totals.counts.map((count, i) => (
            <td key={table.types[i].value ?? "none"} className="text-center">
              <Count count={count} />
            </td>
          ))}
          <td className="text-center">
            <Count count={table.totals.total} />
          </td>
        </tr>
      </tfoot>
    </table>
  </div>
);

export default UnitsTable;
