import { useEffect, useState } from "react";
import { Col, Form, Row } from "react-bootstrap";
import Select from "react-select";
import { useSelector } from "react-redux";
import { hasPermission } from "../../data/permissionsCatalog";
import { MAX_SEARCH } from "../../utils/filterValues";
import { MONTHLY_MODES } from "../attendance/monthlyFilters";
import { MAX_YEAR, MIN_YEAR, MONTH_OPTIONS, isValidYear } from "../attendance/recordFilters";
import { departmentToOption, useResourceOptions } from "../departments/useResourceOptions";
import { FieldError } from "./ActModal";

const SEARCH_DELAY_MS = 300;

// The period, the unit and the name. `problem` is monthlyProblem()'s verdict on
// the period; nothing is asked of the server while it stands.
const StatisticsFilterBar = ({ filters, problem, onChange }) => {
  const { permissions } = useSelector((state) => state.auth);
  const canPickUnit = hasPermission(permissions, "departments.view");
  const units = useResourceOptions("/departments", departmentToOption, canPickUnit);

  // The name waits for a pause in typing; the year, until it is a whole one.
  const [search, setSearch] = useState(filters.search);
  const [year, setYear] = useState(filters.year);
  useEffect(() => {
    if (search.trim() === filters.search) return undefined;
    const timer = setTimeout(() => onChange({ search: search.trim() }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search, filters.search, onChange]);

  const typeYear = (value) => {
    setYear(value);
    if (isValidYear(value)) onChange({ year: String(Number(value)) });
  };

  return (
    <Row className="g-3 mb-3 align-items-end">
      <Col xs="auto">
        <div className="btn-group" role="group" aria-label="الفترة">
          {MONTHLY_MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              className={`btn ${filters.mode === m.value ? "btn-primary" : "btn-outline-primary"}`}
              aria-pressed={filters.mode === m.value}
              onClick={() => {
                setYear(filters.year);
                onChange({ mode: m.value });
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
      </Col>
      {filters.mode === "range" ? (
        <>
          <Col sm={6} md={2}>
            <Form.Label htmlFor="statistics-from">من تاريخ</Form.Label>
            <Form.Control
              id="statistics-from"
              type="date"
              value={filters.from}
              onChange={(e) => onChange({ from: e.target.value })}
              isInvalid={!!problem}
            />
          </Col>
          <Col sm={6} md={2}>
            <Form.Label htmlFor="statistics-to">إلى تاريخ</Form.Label>
            <Form.Control
              id="statistics-to"
              type="date"
              value={filters.to}
              onChange={(e) => onChange({ to: e.target.value })}
              isInvalid={!!problem}
            />
          </Col>
        </>
      ) : (
        <>
          <Col sm={6} md={2}>
            <Form.Label htmlFor="statistics-month">الشهر</Form.Label>
            <Form.Select id="statistics-month" value={filters.month} onChange={(e) => onChange({ month: e.target.value })}>
              {MONTH_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Form.Select>
          </Col>
          <Col sm={6} md={2}>
            <Form.Label htmlFor="statistics-year">السنة</Form.Label>
            <Form.Control
              id="statistics-year"
              type="number"
              min={MIN_YEAR}
              max={MAX_YEAR}
              value={year}
              onChange={(e) => typeYear(e.target.value)}
              isInvalid={!isValidYear(year)}
            />
          </Col>
        </>
      )}
      {canPickUnit && (
        <Col md={3}>
          <Form.Label htmlFor="statistics-unit">الوحدة وما تحتها</Form.Label>
          <Select
            inputId="statistics-unit"
            classNamePrefix="Select2"
            options={units.options}
            isLoading={units.loading}
            value={units.options.find((o) => String(o.value) === String(filters.department_id)) || null}
            onChange={(opt) => onChange({ department_id: opt ? String(opt.value) : "" })}
            isClearable
            isRtl
            placeholder="كل الوحدات"
            menuPosition="fixed"
          />
        </Col>
      )}
      <Col md={3}>
        <Form.Label htmlFor="statistics-search">بحث</Form.Label>
        <Form.Control
          id="statistics-search"
          type="search"
          maxLength={MAX_SEARCH}
          placeholder="الاسم أو الرقم الوظيفي"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </Col>
      {(problem || (filters.mode === "month" && !isValidYear(year))) && (
        <Col xs={12}>
          <FieldError>{problem || `السنة يجب أن تكون بين ${MIN_YEAR} و${MAX_YEAR}.`}</FieldError>
        </Col>
      )}
    </Row>
  );
};

export default StatisticsFilterBar;
