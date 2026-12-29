import { useEffect, useState } from "react";
import { Alert, Form, Modal, Spinner } from "react-bootstrap";
import Select from "react-select";
import api from "../../redux/api";
import { toastNotify } from "../../utils";
import { parseApiError } from "../../utils/apiHelpers";
import { departmentToOption, useResourceOptions } from "../departments/useResourceOptions";
import { QuarterFields } from "./VersionList";
import { cyclePayload } from "./cycleView";

// Opening a quarter's cycle, or changing its units before entry starts
// (API doc §23.1). No units = the whole company; a unit brings those under it.
// `cycle` given = change its units. Answers with the cycle as the server has it.
const CycleFormModal = ({ show, cycle, onClose, onSaved }) => {
  const isEdit = Boolean(cycle);
  const [form, setForm] = useState({ year: "", quarter: "", department_ids: [] });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const units = useResourceOptions("/departments", departmentToOption, show);

  useEffect(() => {
    if (!show) return;
    setForm({ year: cycle?.year ?? "", quarter: cycle?.quarter ?? "", department_ids: (cycle?.units ?? []).map((u) => u.id) });
    setErrors({});
  }, [show, cycle]);

  const save = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const body = cyclePayload(form, { isEdit });
      const response = isEdit ? await api.patch(`/performance/cycles/${cycle.id}`, body) : await api.post("/performance/cycles", body);
      toastNotify(response.data.message, "success");
      onSaved(response.data.data);
    } catch (err) {
      const parsed = parseApiError(err);
      setErrors(parsed.errors || { _general: [parsed.message] });
    } finally {
      setSaving(false);
    }
  };

  const unitError = Object.entries(errors).find(([key]) => key.startsWith("department_ids"))?.[1]?.[0];

  return (
    <Modal show={show} onHide={onClose} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title as="h6">{isEdit ? "تعديل وحدات الدورة" : "فتح دورة"}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <form onSubmit={save} className="d-flex flex-column gap-3">
          {!isEdit && (
            <QuarterFields
              year={form.year}
              quarter={form.quarter}
              onChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
              errors={errors}
            />
          )}
          <div>
            <Form.Label htmlFor="cy-units">الوحدات</Form.Label>
            <Select
              inputId="cy-units"
              classNamePrefix="Select2"
              isMulti
              options={units.options}
              value={units.options.filter((o) => form.department_ids.includes(o.value))}
              onChange={(chosen) => setForm((f) => ({ ...f, department_ids: (chosen || []).map((o) => o.value) }))}
              isLoading={units.loading}
              placeholder="الشركة كلها"
              noOptionsMessage={() => "لا وحدات"}
              menuPosition="fixed"
            />
            <div className="text-muted small mt-1">اختيار وحدة يشمل ما تحتها؛ بلا اختيار = الشركة كلها.</div>
            {units.error && <div className="text-danger small mt-1">{units.error}</div>}
            {unitError && <div className="text-danger small mt-1">{unitError}</div>}
          </div>
          {errors._general && <Alert variant="danger" className="mb-0 py-2">{errors._general[0]}</Alert>}
          <div className="d-flex gap-2">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <Spinner animation="border" size="sm" /> : isEdit ? "حفظ" : "فتح الدورة"}
            </button>
            <button type="button" className="btn btn-light" onClick={onClose} disabled={saving}>
              إلغاء
            </button>
          </div>
        </form>
      </Modal.Body>
    </Modal>
  );
};

export default CycleFormModal;
