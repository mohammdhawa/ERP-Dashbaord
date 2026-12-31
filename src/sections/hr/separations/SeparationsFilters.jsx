import { useEffect, useRef, useState } from "react";
import { Form } from "react-bootstrap";
import { useSelector } from "react-redux";
import Select from "react-select";
import { hasPermission } from "../../../data/permissionsCatalog";
import { departmentToOption, useResourceOptions } from "../../departments/useResourceOptions";
import { LAST_DATE, isDate } from "../contracts/contractDates";

// A date filters once it is whole: while its year is typed the field gives
// `0002-…`, and the address must not take the field back from under the typing.
const DateFilter = ({ id, label, value, min, onChange }) => {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <div>
      <Form.Label htmlFor={id} className="small mb-1">
        {label}
      </Form.Label>
      <Form.Control
        id={id}
        type="date"
        min={min || undefined}
        max={LAST_DATE}
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          if (e.target.value === "" || isDate(e.target.value)) onChange(e.target.value);
        }}
      />
    </div>
  );
};

// The unit and what is under it, the reason, the last day, a name or number.
// `reasons` is the server's list. The unit's picker needs the units' permission.
const SeparationsFilters = ({ query, reasons, onChange }) => {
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
        <Form.Label htmlFor="separations-search" className="small mb-1">
          الاسم أو الرقم
        </Form.Label>
        <Form.Control id="separations-search" type="search" maxLength={100} value={draft} onChange={(e) => setDraft(e.target.value)} />
      </div>
      {canPickUnit && (
        <div style={{ minWidth: "min(16rem, 100%)" }}>
          <Form.Label htmlFor="separations-unit" className="small mb-1">
            الوحدة وما تحتها
          </Form.Label>
          <Select
            inputId="separations-unit"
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
      {query.tab !== "unrecorded" && (
        <div>
          <Form.Label htmlFor="separations-reason" className="small mb-1">
            السبب
          </Form.Label>
          <Form.Select id="separations-reason" value={query.reason} onChange={(e) => onChange({ reason: e.target.value })}>
            <option value="">كل الأسباب</option>
            {reasons.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Form.Select>
        </div>
      )}
      <DateFilter id="separations-from" label="آخر يوم من" value={query.from} onChange={(from) => onChange({ from })} />
      <DateFilter id="separations-to" label="إلى" value={query.to} min={query.from} onChange={(to) => onChange({ to })} />
    </div>
  );
};

export default SeparationsFilters;
