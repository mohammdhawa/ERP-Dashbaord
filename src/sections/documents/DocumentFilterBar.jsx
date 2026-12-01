import React from "react";
import Select from "react-select";
import { Col, Form, Row } from "react-bootstrap";
import { useSelector } from "react-redux";
import EmployeePicker from "../../components/EmployeePicker";
import { hasPermission } from "../../data/permissionsCatalog";
import { DOCUMENT_STATUS_OPTIONS, KIND_OPTIONS } from "../../data/documentEnums";
import { departmentToOption, useResourceOptions } from "../departments/useResourceOptions";
import { MAX_DOCUMENT_SEARCH, statusOptionsFor } from "./documentFilters";

const templateToOption = (t) => ({ value: t.id, label: t.name });

// The boxes' filters (§20.7). Every box searches and filters by status; «جميع
// المستندات» also filters by kind, unit, creator, template and dates. The unit
// and creator pickers need departments.view and hr.employees.view, and are
// left out without them.
const DocumentFilterBar = ({ box, filters, onChange }) => {
  const { permissions } = useSelector((state) => state.auth);
  const isAll = box === "all";
  const canPickUnit = isAll && hasPermission(permissions, "departments.view");
  const units = useResourceOptions("/departments", departmentToOption, canPickUnit);
  const templates = useResourceOptions("/documents/templates?status=all", templateToOption, isAll);

  const statuses = DOCUMENT_STATUS_OPTIONS.filter((o) => statusOptionsFor(box).includes(o.value));
  const pick = (options, value) => options.find((o) => String(o.value) === String(value)) || null;

  return (
    <Row className="g-3 mb-3 align-items-end">
      <Col md={isAll ? 3 : 4}>
        <Form.Label htmlFor="documents-search">بحث</Form.Label>
        <Form.Control
          id="documents-search"
          type="search"
          maxLength={MAX_DOCUMENT_SEARCH}
          placeholder="ابحث بالعنوان أو المرجع أو رقم الصادر أو الوارد"
          value={filters.search}
          onChange={(e) => onChange({ search: e.target.value })}
        />
      </Col>
      <Col md={isAll ? 3 : 4}>
        <Form.Label htmlFor="documents-status">الحالة</Form.Label>
        <Form.Select
          id="documents-status"
          value={filters.status}
          onChange={(e) => onChange({ status: e.target.value })}
        >
          <option value="">كل الحالات</option>
          {statuses.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Form.Select>
      </Col>

      {isAll && (
        <>
          <Col md={3}>
            <Form.Label htmlFor="documents-kind">النوع</Form.Label>
            <Form.Select id="documents-kind" value={filters.kind} onChange={(e) => onChange({ kind: e.target.value })}>
              <option value="">الكل</option>
              {KIND_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Form.Select>
          </Col>
          <Col md={3}>
            <Form.Label htmlFor="documents-template">القالب</Form.Label>
            <Select
              inputId="documents-template"
              classNamePrefix="Select2"
              options={templates.options}
              isLoading={templates.loading}
              value={pick(templates.options, filters.template_id)}
              onChange={(opt) => onChange({ template_id: opt ? String(opt.value) : "" })}
              isClearable
              placeholder="كل القوالب"
            />
          </Col>
          {canPickUnit && (
            <Col md={3}>
              <Form.Label htmlFor="documents-unit">الوحدة</Form.Label>
              <Select
                inputId="documents-unit"
                classNamePrefix="Select2"
                options={units.options}
                isLoading={units.loading}
                value={pick(units.options, filters.unit_id)}
                onChange={(opt) => onChange({ unit_id: opt ? String(opt.value) : "" })}
                isClearable
                placeholder="كل الوحدات"
              />
            </Col>
          )}
          <Col md={3}>
            <Form.Label htmlFor="documents-creator">المنشئ</Form.Label>
            <EmployeePicker
              inputId="documents-creator"
              value={filters.creator_id}
              onChange={(id) => onChange({ creator_id: id === "" ? "" : String(id) })}
              placeholder="كل المنشئين"
            />
          </Col>
          <Col md={3}>
            <Form.Label htmlFor="documents-from">من تاريخ</Form.Label>
            <Form.Control
              id="documents-from"
              type="date"
              value={filters.created_from}
              onChange={(e) => onChange({ created_from: e.target.value })}
            />
          </Col>
          <Col md={3}>
            <Form.Label htmlFor="documents-to">إلى تاريخ</Form.Label>
            <Form.Control
              id="documents-to"
              type="date"
              value={filters.created_to}
              onChange={(e) => onChange({ created_to: e.target.value })}
            />
          </Col>
        </>
      )}
    </Row>
  );
};

export default DocumentFilterBar;
