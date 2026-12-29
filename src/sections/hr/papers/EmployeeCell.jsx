// Whose paper it is: two people may share a name, never a number.
const EmployeeCell = ({ employee }) => (
  <>
    <div className="fw-medium">{employee.full_name}</div>
    <div className="small text-muted">
      <bdi>{employee.employee_number}</bdi>
      {employee.department && ` · ${employee.department.name}`}
    </div>
  </>
);

export default EmployeeCell;
