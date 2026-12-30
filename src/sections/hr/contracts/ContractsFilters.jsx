import { useEffect, useRef, useState } from "react";
import { Form } from "react-bootstrap";
import { useSelector } from "react-redux";
import Select from "react-select";
import { hasPermission } from "../../../data/permissionsCatalog";
import { departmentToOption, useResourceOptions } from "../../departments/useResourceOptions";

// The unit and what is under it, the kind, those with no signed copy, a name or
// number. `kinds` is the server's list. The unit's picker needs the units'
// permission, as everywhere.
const ContractsFilters = ({ query, kinds, onChange }) => {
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
        <Form.Label htmlFor="contracts-search" className="small mb-1">
          الاسم أو الرقم
        </Form.Label>
        <Form.Control
          id="contracts-search"
          type="search"
          maxLength={100}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
      </div>
      {canPickUnit && (
        <div style={{ minWidth: "min(16rem, 100%)" }}>
          <Form.Label htmlFor="contracts-unit" className="small mb-1">
            الوحدة وما تحتها
          </Form.Label>
          <Select
            inputId="contracts-unit"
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
      {query.tab !== "missing" && (
        <>
          <div>
            <Form.Label htmlFor="contracts-kind" className="small mb-1">
              النوع
            </Form.Label>
            <Form.Select id="contracts-kind" value={query.kind} onChange={(e) => onChange({ kind: e.target.value })}>
              <option value="">كل الأنواع</option>
              {kinds.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Form.Select>
          </div>
          <Form.Check
            type="switch"
            id="contracts-without-copy"
            className="mb-2"
            label="بلا نسخة موقعة"
            checked={query.without_copy === "1"}
            onChange={(e) => onChange({ without_copy: e.target.checked ? "1" : "" })}
          />
        </>
      )}
    </div>
  );
};

export default ContractsFilters;
