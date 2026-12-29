import Select from "react-select";
import { Col, Form, Row } from "react-bootstrap";
import { useSelector } from "react-redux";
import { hasPermission } from "../../data/permissionsCatalog";
import { TASK_STATUS_OPTIONS } from "../../data/taskEnums";
import { departmentToOption, useResourceOptions } from "../departments/useResourceOptions";
import AssigneePicker from "./AssigneePicker";
import { MAX_TASK_SEARCH, TASK_VIEWS, fromStateChoice, stateChoice } from "./taskFilters";

// The lists' filters (§22.2). `showState` is false on the review queue, which
// holds one thing, and in the column view, whose columns are the statuses.
const TaskFilterBar = ({ view, filters, onChange, showState }) => {
  const { permissions } = useSelector((state) => state.auth);
  const offers = TASK_VIEWS[view];
  const canPickUnit = !!offers.unit && hasPermission(permissions, "departments.view");
  const units = useResourceOptions("/departments", departmentToOption, canPickUnit);
  const backwards = filters.due_from && filters.due_to && filters.due_from > filters.due_to;

  return (
    <Row className="g-3 mb-3 align-items-end">
      <Col md={3}>
        <Form.Label htmlFor="tasks-search">بحث</Form.Label>
        <Form.Control
          id="tasks-search"
          type="search"
          maxLength={MAX_TASK_SEARCH}
          placeholder="ابحث بعنوان المهمة"
          value={filters.search}
          onChange={(e) => onChange({ search: e.target.value })}
        />
      </Col>
      {showState && (
        <Col md={3}>
          <Form.Label htmlFor="tasks-state">الحالة</Form.Label>
          <Form.Select
            id="tasks-state"
            value={stateChoice(filters)}
            onChange={(e) => onChange(fromStateChoice(e.target.value))}
          >
            <option value="open">المفتوحة</option>
            <option value="closed">المنتهية</option>
            <option value="all">كل المهام</option>
            <optgroup label="حالة بعينها">
              {TASK_STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </optgroup>
          </Form.Select>
        </Col>
      )}
      {offers.assignee && (
        <Col md={3}>
          <Form.Label htmlFor="tasks-assignee">المنفّذ</Form.Label>
          <AssigneePicker
            inputId="tasks-assignee"
            value={filters.assignee_id}
            onChange={(id) => onChange({ assignee_id: id === "" ? "" : String(id) })}
            placeholder="كل المنفّذين"
          />
        </Col>
      )}
      {canPickUnit && (
        <Col md={3}>
          <Form.Label htmlFor="tasks-unit">الوحدة</Form.Label>
          <Select
            inputId="tasks-unit"
            classNamePrefix="Select2"
            options={units.options}
            isLoading={units.loading}
            value={units.options.find((o) => String(o.value) === filters.department_id) || null}
            onChange={(opt) => onChange({ department_id: opt ? String(opt.value) : "" })}
            isClearable
            placeholder="كل الوحدات"
          />
        </Col>
      )}
      <Col md={3}>
        <Form.Label htmlFor="tasks-due-from">الموعد من</Form.Label>
        <Form.Control
          id="tasks-due-from"
          type="date"
          value={filters.due_from}
          onChange={(e) => onChange({ due_from: e.target.value })}
        />
      </Col>
      <Col md={3}>
        <Form.Label htmlFor="tasks-due-to">الموعد إلى</Form.Label>
        <Form.Control
          id="tasks-due-to"
          type="date"
          value={filters.due_to}
          onChange={(e) => onChange({ due_to: e.target.value })}
          isInvalid={!!backwards}
        />
        {backwards && <div className="text-danger small mt-1">نهاية الفترة قبل بدايتها.</div>}
      </Col>
    </Row>
  );
};

export default TaskFilterBar;
