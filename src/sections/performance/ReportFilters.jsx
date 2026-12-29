import { Form } from "react-bootstrap";
import Select from "react-select";
import { optionMatches } from "./reportView";
import { quarterOptions, unitOptions, withYear, yearOptions } from "./reportQuery";

const optionLabel = ({ label, depth, dissolved }, { context }) => (
  <span style={context === "menu" ? { paddingInlineStart: `${depth * 1.25}rem` } : undefined}>
    {label}
    {dissolved && " (ملغاة)"}
  </span>
);

/** «الوحدة وما تحتها»: the reader's units as a tree. The board uses it too. */
export const UnitFilter = ({ units, department_id, onUnit }) => {
  const options = unitOptions(units, department_id);
  return (
    <div style={{ minWidth: "min(16rem, 100%)" }}>
      <Form.Label htmlFor="report-unit" className="small mb-1">
        الوحدة وما تحتها
      </Form.Label>
      <Select
        inputId="report-unit"
        classNamePrefix="Select2"
        options={options}
        value={options.find(({ value }) => value === department_id) ?? null}
        onChange={(option) => onUnit(option ? option.value : "")}
        formatOptionLabel={optionLabel}
        filterOption={optionMatches}
        isClearable
        isRtl
        placeholder="كل الوحدات"
        noOptionsMessage={() => "لا وحدات"}
        menuPosition="fixed"
      />
    </div>
  );
};

/** A report's period and, with `onUnit`, its unit: only what the server offered. */
const ReportFilters = ({ choices, period, department_id = "", onPeriod, onUnit = null, wholeYearOnly = false }) => (
  <div className="d-flex flex-wrap gap-2 align-items-end">
    <div>
      <Form.Label htmlFor="report-year" className="small mb-1">
        السنة
      </Form.Label>
      <Form.Select id="report-year" value={period.year} onChange={(e) => onPeriod(withYear(period, e.target.value, choices.quarters))}>
        {yearOptions(choices.quarters, period.year).map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </Form.Select>
    </div>
    {!wholeYearOnly && (
      <div>
        <Form.Label htmlFor="report-quarter" className="small mb-1">
          الفترة
        </Form.Label>
        <Form.Select id="report-quarter" value={period.quarter} onChange={(e) => onPeriod({ ...period, quarter: e.target.value })}>
          {quarterOptions(choices.quarters, period).map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Form.Select>
      </div>
    )}
    {onUnit && <UnitFilter units={choices.units} department_id={department_id} onUnit={onUnit} />}
  </div>
);

export default ReportFilters;
