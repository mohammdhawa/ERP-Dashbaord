import { Form } from "react-bootstrap";
import { useSelector } from "react-redux";
import Select from "react-select";
import EmployeePicker from "../../../components/EmployeePicker";
import { hasPermission } from "../../../data/permissionsCatalog";
import { departmentToOption, useResourceOptions } from "../../departments/useResourceOptions";
import { PAPER_STATES } from "./papersQuery";

// The filters of the first two tabs: the unit and what is under it, the type,
// then the employee (review) or what is wrong (status). Each picker needs its
// own list's permission, as everywhere.
const PapersFilters = ({ query, types, onChange }) => {
  const { permissions } = useSelector((state) => state.auth);
  const canPickUnit = hasPermission(permissions, "departments.view");
  const canPickEmployee = query.tab === "review" && hasPermission(permissions, "hr.employees.view");
  const units = useResourceOptions("/departments", departmentToOption, canPickUnit);

  return (
    <div className="d-flex flex-wrap gap-2 align-items-end mb-3">
      {canPickUnit && (
        <div style={{ minWidth: "min(16rem, 100%)" }}>
          <Form.Label htmlFor="papers-unit" className="small mb-1">
            الوحدة وما تحتها
          </Form.Label>
          <Select
            inputId="papers-unit"
            classNamePrefix="Select2"
            options={units.options}
            value={units.options.find(({ value }) => value === Number(query.department_id)) ?? null}
            onChange={(option) => onChange({ department_id: option ? String(option.value) : "" })}
            isLoading={units.loading}
            isClearable
            isRtl
            placeholder="كل الوحدات"
            noOptionsMessage={() => units.error || "لا وحدات"}
            menuPosition="fixed"
          />
        </div>
      )}
      <div>
        <Form.Label htmlFor="papers-type" className="small mb-1">
          النوع
        </Form.Label>
        <Form.Select id="papers-type" value={query.type} onChange={(e) => onChange({ type: e.target.value })}>
          <option value="">كل الأنواع</option>
          {types.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Form.Select>
      </div>
      {query.tab === "status" && (
        <div>
          <Form.Label htmlFor="papers-state" className="small mb-1">
            الحالة
          </Form.Label>
          <Form.Select id="papers-state" value={query.state} onChange={(e) => onChange({ state: e.target.value })}>
            <option value="">كل الحالات</option>
            {PAPER_STATES.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Form.Select>
        </div>
      )}
      {canPickEmployee && (
        <div style={{ minWidth: "min(16rem, 100%)" }}>
          <Form.Label htmlFor="papers-employee" className="small mb-1">
            الموظف
          </Form.Label>
          <EmployeePicker
            inputId="papers-employee"
            value={query.employee_id}
            onChange={(id) => onChange({ employee_id: String(id) })}
            placeholder="كل الموظفين"
          />
        </div>
      )}
    </div>
  );
};

export default PapersFilters;
