import { useEffect, useRef, useState } from "react";
import { Form } from "react-bootstrap";
import { useSelector } from "react-redux";
import Select from "react-select";
import { hasPermission } from "../../../data/permissionsCatalog";
import { departmentToOption, useResourceOptions } from "../../departments/useResourceOptions";

// A name or number, the unit and what is under it, the type, and among those
// that wait, the ones HR's manager has now. `types` is the
// server's list, those switched off too. The unit's picker needs the units'
// permission.
const RequestsFilters = ({ query, types, onChange }) => {
  const { permissions } = useSelector((state) => state.auth);
  const canPickUnit = hasPermission(permissions, "departments.view");
  const units = useResourceOptions("/departments", departmentToOption, canPickUnit);

  // The search waits for the typing to stop, then changes the filters as they
  // are by then.
  const [draft, setDraft] = useState(query.search);
  const change = useRef(onChange);
  change.current = onChange;
  useEffect(() => {
    setDraft((typed) => (typed.trim() === query.search ? typed : query.search));
  }, [query.search]);
  useEffect(() => {
    if (draft.trim() === query.search) return undefined;
    const timer = setTimeout(() => change.current({ search: draft.trim() }), 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  return (
    <div className="d-flex flex-wrap gap-2 align-items-end mb-3">
      <div>
        <Form.Label htmlFor="requests-search" className="small mb-1">
          الاسم أو الرقم
        </Form.Label>
        <Form.Control id="requests-search" type="search" maxLength={100} value={draft} onChange={(e) => setDraft(e.target.value)} />
      </div>
      {canPickUnit && (
        <div style={{ minWidth: "min(16rem, 100%)" }}>
          <Form.Label htmlFor="requests-unit" className="small mb-1">
            الوحدة وما تحتها
          </Form.Label>
          <Select
            inputId="requests-unit"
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
        <Form.Label htmlFor="requests-type" className="small mb-1">
          النوع
        </Form.Label>
        <Form.Select id="requests-type" value={query.type_id} onChange={(e) => onChange({ type_id: e.target.value })}>
          <option value="">كل الأنواع</option>
          {types.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Form.Select>
      </div>
      {query.tab === "pending" && (
        <Form.Check
          type="checkbox"
          id="requests-with-hr"
          className="mb-2"
          label="عند مدير الموارد البشرية"
          checked={query.with_hr === "1"}
          onChange={(e) => onChange({ with_hr: e.target.checked ? "1" : "" })}
        />
      )}
    </div>
  );
};

export default RequestsFilters;
