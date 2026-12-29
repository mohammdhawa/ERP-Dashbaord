import { Form, Table } from "react-bootstrap";
import SortableTh from "../../components/SortableTh";
import { narrowed, shown, sorted } from "./reportView";
import { Nothing, PersonCell } from "./ReportBits";

// The whole list of people with a figure a column, narrowed and sorted here:
// the server sends these lists whole. `columns` is `[{key, label, cell?}]` and
// `valueOf(row, key)` reads one. `view` is `{term, sort}`, held by the screen
// so it outlives a change of filters. `groups` heads runs of columns, `under`
// adds a line under a name, `footer` is the last row's figures by column.
const PeopleTable = ({ id, rows, columns, valueOf, view, onView, year = null, unitCell, groups = null, under = null, footer = null }) => {
  const read = (row, key) => {
    if (key === "name") return row.employee.full_name;
    return key === "unit" ? row.unit?.name : valueOf(row, key);
  };
  const people = sorted(narrowed(rows, view.term), view.sort, read);
  const heading = { sort: view.sort, onSortChange: (sort) => onView({ ...view, sort }) };

  return (
    <>
      <div className="d-flex flex-wrap gap-3 align-items-end mb-3">
        <div>
          <Form.Label htmlFor={`${id}-term`} className="small mb-1">
            بحث بالاسم أو الرقم
          </Form.Label>
          <Form.Control
            id={`${id}-term`}
            type="search"
            maxLength={100}
            value={view.term}
            onChange={(e) => onView({ ...view, term: e.target.value })}
          />
        </div>
        {view.term.trim() !== "" && <p className="small text-muted mb-1">المجاميع لكل القائمة، لا لنتائج البحث.</p>}
      </div>
      {people.length === 0 ? (
        <Nothing>لا موظف بهذا الاسم أو الرقم.</Nothing>
      ) : (
        <Table responsive hover className="align-middle mb-0">
          <thead>
            {groups && (
              <tr>
                <td colSpan={2} />
                {groups.map(({ label, span }) => (
                  <th key={label} colSpan={span} scope="colgroup" className="text-center border-start">
                    {label}
                  </th>
                ))}
              </tr>
            )}
            <tr>
              <SortableTh label="الموظف" sortKey="name" {...heading} />
              <SortableTh label="الوحدة" sortKey="unit" {...heading} />
              {columns.map(({ key, label }) => (
                <SortableTh key={key} label={label} sortKey={key} {...heading} />
              ))}
            </tr>
          </thead>
          <tbody>
            {people.map((row) => (
              <tr key={row.employee.id}>
                <td className="text-nowrap">
                  <PersonCell employee={row.employee} year={year} />
                  {under?.(row)}
                </td>
                <td>{unitCell(row.unit)}</td>
                {columns.map(({ key, cell }) => (
                  <td key={key}>{cell ? cell(row) : shown(valueOf(row, key))}</td>
                ))}
              </tr>
            ))}
          </tbody>
          {footer && (
            <tfoot>
              <tr className="fw-semibold">
                <td colSpan={2}>المجموع ({rows.length})</td>
                {columns.map(({ key }) => (
                  <td key={key}>{shown(footer[key])}</td>
                ))}
              </tr>
            </tfoot>
          )}
        </Table>
      )}
    </>
  );
};

export default PeopleTable;
