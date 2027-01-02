import { useEffect, useState } from "react";
import { Col, Form, Row } from "react-bootstrap";
import Select from "react-select";
import { useSelector } from "react-redux";
import { hasPermission } from "../../data/permissionsCatalog";
import { MAX_SEARCH } from "../../utils/filterValues";
import {
  ACTIVITY_TYPE_OPTIONS,
  EMPLOYMENT_TYPE_OPTIONS,
  STATUS_FILTER_OPTIONS,
} from "../../data/hrEnums";
import {
  departmentToOption,
  useResourceOptions,
} from "../departments/useResourceOptions";
import {
  EMPLOYEE_SORT_KEYS,
  EMPTY_EMPLOYEE_FILTERS,
} from "../../redux/actions/employeesParams";

// SERVER-SIDE filter toolbar. Every control here maps to a documented query
// parameter (employeesParams.js); nothing is filtered in the browser.

const jobTitleToOption = (t) => ({ value: t.id, label: t.name });

// Each sort key, ascending and descending. `full_name` is absent on purpose:
// it is a computed accessor the server cannot sort on, and asking for it is a
// 422 rather than a fallback to something sensible.
const SORT_LABELS = {
  employee_number: "الرقم الوظيفي",
  first_name: "الاسم الأول",
  last_name: "الكنية",
  hire_date: "تاريخ التعيين",
  created_at: "تاريخ الإضافة",
};
const SORT_OPTIONS = EMPLOYEE_SORT_KEYS.flatMap((key) => [
  { value: key, label: `${SORT_LABELS[key]} ↑` },
  { value: `-${key}`, label: `${SORT_LABELS[key]} ↓` },
]);

const EmployeeFilters = ({ filters, problem, onChange, onReset }) => {
  const { permissions } = useSelector((state) => state.auth);

  const canReadDepartments = hasPermission(permissions, "departments.view");
  const canReadJobTitles = hasPermission(permissions, "hr.job_titles.view");
  // activity_type is one of the classification axes gated by viewSalary. A
  // caller who cannot READ the axis has no business filtering on it either —
  // the result set would leak exactly the value the gate hides.
  const canViewSalary = hasPermission(permissions, "hr.employees.viewSalary");

  const departments = useResourceOptions(
    "/departments",
    departmentToOption,
    canReadDepartments
  );
  const jobTitles = useResourceOptions(
    "/hr/job-titles",
    jobTitleToOption,
    canReadJobTitles
  );

  // `search` is debounced locally so typing does not fire a request per
  // keystroke; every other control commits immediately.
  const [searchDraft, setSearchDraft] = useState(filters.search || "");
  useEffect(() => {
    setSearchDraft(filters.search || "");
  }, [filters.search]);

  useEffect(() => {
    const draft = searchDraft;
    if (draft === (filters.search || "")) return undefined;
    const timer = setTimeout(() => onChange({ search: draft }), 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchDraft]);

  const hasAnyFilter = Object.keys(EMPTY_EMPLOYEE_FILTERS).some(
    (key) => filters[key] !== ""
  );

  // As strings: an address holds strings, and «الحاليون» is a word.
  const pick = (options, value) =>
    options.find((o) => String(o.value) === String(value)) || null;
  // «وحدها» was said of the unit before.
  const chooseUnit = (department_id) => onChange({ department_id, unit_only: "" });

  const hiredInput = (key, label) => (
    <Col sm={6} md={3} lg={2}>
      <Form.Label htmlFor={`emp-f-${key}`} className="fs-12 mb-1">
        {label}
      </Form.Label>
      <Form.Control
        id={`emp-f-${key}`}
        type="date"
        value={filters[key]}
        onChange={(e) => onChange({ [key]: e.target.value })}
        isInvalid={Boolean(problem)}
      />
    </Col>
  );

  // COLUMN BUDGET (12 per row at each breakpoint). The lg widths used to sum to
  // 13 — 3+2+2+2+2+2 — so the sort control was pushed onto a line of its own at
  // exactly the width this toolbar was designed for. `activity_type` is
  // permission-gated, so the row has to add up both with and without it: the
  // search box takes the slack (3 when activity is hidden, 2 when it shows),
  // so the filters fill exactly 12 either way. What was added on 2027-01-02
  // stands in a row of its own, with the reset button. The first row aligns at
  // the top: the tick under the unit would push its picker off the line.
  return (
    <div className="mb-3">
      <Row className="g-2 mb-2 align-items-start">
        <Col sm={12} md={4} lg={canViewSalary ? 2 : 3}>
          <Form.Label htmlFor="emp-search" className="fs-12 mb-1">
            بحث
          </Form.Label>
          <Form.Control
            id="emp-search"
            type="search"
            placeholder="الاسم أو الرقم الوظيفي"
            value={searchDraft}
            maxLength={MAX_SEARCH}
            onChange={(e) => setSearchDraft(e.target.value)}
          />
        </Col>

        <Col sm={6} md={4} lg={2}>
          <Form.Label htmlFor="emp-f-status" className="fs-12 mb-1">
            الحالة
          </Form.Label>
          <Select
            inputId="emp-f-status"
            classNamePrefix="Select2"
            options={STATUS_FILTER_OPTIONS}
            value={pick(STATUS_FILTER_OPTIONS, filters.status)}
            onChange={(opt) => onChange({ status: opt ? opt.value : "" })}
            isClearable
            placeholder="الكل"
            menuPosition="fixed"
          />
        </Col>

        <Col sm={6} md={4} lg={2}>
          <Form.Label htmlFor="emp-f-dept" className="fs-12 mb-1">
            الوحدة وما تحتها
          </Form.Label>
          {canReadDepartments && !departments.error ? (
            <Select
              inputId="emp-f-dept"
              classNamePrefix="Select2"
              options={departments.options}
              value={pick(departments.options, filters.department_id)}
              onChange={(opt) => chooseUnit(opt ? opt.value : "")}
              isClearable
              isLoading={departments.loading}
              placeholder="الكل"
              noOptionsMessage={() => "لا توجد أقسام"}
              menuPosition="fixed"
            />
          ) : (
            <Form.Control
              id="emp-f-dept"
              type="number"
              min={1}
              placeholder="معرّف القسم"
              value={filters.department_id}
              onChange={(e) => chooseUnit(e.target.value)}
            />
          )}
          {filters.department_id !== "" && (
            <Form.Check
              type="checkbox"
              id="emp-f-unit-only"
              className="fs-12 mt-1"
              label="هذه الوحدة وحدها"
              checked={filters.unit_only === "1"}
              onChange={(e) => onChange({ unit_only: e.target.checked ? "1" : "" })}
            />
          )}
        </Col>

        <Col sm={6} md={4} lg={2}>
          <Form.Label htmlFor="emp-f-title" className="fs-12 mb-1">
            المسمى الوظيفي
          </Form.Label>
          {canReadJobTitles && !jobTitles.error ? (
            <Select
              inputId="emp-f-title"
              classNamePrefix="Select2"
              options={jobTitles.options}
              value={pick(jobTitles.options, filters.job_title_id)}
              onChange={(opt) => onChange({ job_title_id: opt ? opt.value : "" })}
              isClearable
              isLoading={jobTitles.loading}
              placeholder="الكل"
              noOptionsMessage={() => "لا توجد مسميات"}
              menuPosition="fixed"
            />
          ) : (
            // No hr.job_titles.view: say so rather than invent a lookup.
            <Form.Control
              id="emp-f-title"
              type="number"
              min={1}
              placeholder="معرّف المسمى"
              value={filters.job_title_id}
              onChange={(e) => onChange({ job_title_id: e.target.value })}
            />
          )}
        </Col>

        {canViewSalary && (
          <Col sm={6} md={4} lg={2}>
            <Form.Label htmlFor="emp-f-activity" className="fs-12 mb-1">
              نوع النشاط
            </Form.Label>
            <Select
              inputId="emp-f-activity"
              classNamePrefix="Select2"
              options={ACTIVITY_TYPE_OPTIONS}
              value={pick(ACTIVITY_TYPE_OPTIONS, filters.activity_type)}
              onChange={(opt) => onChange({ activity_type: opt ? opt.value : "" })}
              isClearable
              placeholder="الكل"
              menuPosition="fixed"
            />
          </Col>
        )}

        <Col sm={6} md={4} lg={2}>
          <Form.Label htmlFor="emp-f-sort" className="fs-12 mb-1">
            الترتيب
          </Form.Label>
          <Select
            inputId="emp-f-sort"
            classNamePrefix="Select2"
            options={SORT_OPTIONS}
            value={SORT_OPTIONS.find((o) => o.value === filters.sort) || null}
            onChange={(opt) => onChange({ sort: opt ? opt.value : "" })}
            isClearable
            placeholder="الافتراضي"
            menuPosition="fixed"
          />
        </Col>

      </Row>
      <Row className="g-2 align-items-end">
        <Col sm={6} md={4} lg={3}>
          <Form.Label htmlFor="emp-f-employment" className="fs-12 mb-1">
            نوع التوظيف
          </Form.Label>
          <Select
            inputId="emp-f-employment"
            classNamePrefix="Select2"
            options={EMPLOYMENT_TYPE_OPTIONS}
            value={pick(EMPLOYMENT_TYPE_OPTIONS, filters.employment_type)}
            onChange={(opt) => onChange({ employment_type: opt ? opt.value : "" })}
            isClearable
            placeholder="الكل"
            menuPosition="fixed"
          />
        </Col>

        {hiredInput("hired_from", "التعيين من")}
        {hiredInput("hired_to", "التعيين إلى")}

        {hasAnyFilter && (
          <Col xs="auto">
            <button
              type="button"
              className="btn btn-light btn-wave"
              onClick={onReset}
            >
              <i className="ri-filter-off-line align-middle me-1"></i>
              مسح الفلاتر
            </button>
          </Col>
        )}
      </Row>

      {problem && (
        <div className="text-danger fs-13 mt-2" role="alert">
          {problem}
        </div>
      )}
    </div>
  );
};

export default EmployeeFilters;
