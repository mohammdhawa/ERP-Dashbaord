import { useEffect, useState } from "react";
import { Form, Spinner } from "react-bootstrap";
import { useSelector } from "react-redux";
import Select from "react-select";
import StatePanel from "../../../components/StatePanel";
import { hasPermission } from "../../../data/permissionsCatalog";
import api from "../../../redux/api";
import { toastNotify } from "../../../utils";
import { parseApiError } from "../../../utils/apiHelpers";
import { useResourceOptions } from "../../departments/useResourceOptions";
import { useReport } from "../../performance/useReport";
import { FieldError } from "../../tasks/ActModal";
import { lineProblems, linesFrom, newLine, sameLines, serverProblems, toPut } from "./requiredLines";

const EMPTY = "لا أوراق مطلوبة بعد. لن يظهر أحد في «ناقصة» حتى تحدّدها.";
const titleToOption = ({ id, name }) => ({ value: id, label: name || `مسمى #${id}` });

const ReadOnly = ({ requirements }) => (
  <>
    <p className="small text-muted">تعديل هذه القائمة يحتاج صلاحية على الشركة كلها.</p>
    {requirements.length === 0 && <p className="mb-0">{EMPTY}</p>}
    <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
      {requirements.map(({ type, for_everyone, job_titles }) => (
        <li key={type.value}>
          <span className="fw-medium">{type.label}</span>:{" "}
          {for_everyone ? "للجميع" : job_titles.map(({ name }) => name).join("، ") || "لا مسمى (حُذفت مسمياتها)"}
        </li>
      ))}
    </ul>
  </>
);

// «الأوراق المطلوبة» (API doc §8.8), saved whole. Every type is offered: a
// line names no one's paper. A line that asks for nothing says so from the
// start: nobody has to change another to be told. `onDirty` tells the page
// there is something to lose.
const RequiredLines = ({ requirements, types, editable, onDirty }) => {
  const { permissions } = useSelector((state) => state.auth);
  const canReadTitles = hasPermission(permissions, "hr.job_titles.view");
  const titles = useResourceOptions("/hr/job-titles", titleToOption, editable && canReadTitles);
  const [saved, setSaved] = useState(() => linesFrom(requirements));
  const [lines, setLines] = useState(saved);
  const [problems, setProblems] = useState(() => lineProblems(saved));
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);
  const dirty = !sameLines(saved, lines);

  useEffect(() => {
    onDirty(dirty);
    if (!dirty) return undefined;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      onDirty(false);
    };
  }, [dirty, onDirty]);

  if (!editable) return <ReadOnly requirements={requirements} />;

  const change = (next) => {
    setLines(next);
    setProblems({});
    setMessage(null);
  };
  const set = (index, patch) => change(lines.map((line, at) => (at === index ? { ...line, ...patch } : line)));

  const save = async (event) => {
    event.preventDefault();
    if (saving) return;
    const found = lineProblems(lines);
    setProblems(found);
    setMessage(null);
    if (Object.keys(found).length > 0) return;
    setSaving(true);
    try {
      const { data } = await api.put("/hr/paper-requirements", toPut(lines));
      const stored = linesFrom(data.data.requirements);
      setSaved(stored);
      setLines(stored);
      setProblems(lineProblems(stored));
      toastNotify(data.message, "success");
    } catch (err) {
      const parsed = parseApiError(err);
      const beside = serverProblems(parsed.errors);
      setProblems(beside);
      if (Object.keys(beside).length === 0) setMessage(parsed.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="d-flex flex-column gap-3" noValidate>
      {lines.length === 0 && <p className="mb-0">{EMPTY}</p>}
      {!canReadTitles && <p className="small text-muted mb-0">اختيار المسميات يحتاج صلاحية «عرض المسميات الوظيفية».</p>}
      {titles.error && (
        <div role="alert">
          <span className="text-danger small">{titles.error}</span>{" "}
          <button type="button" className="btn btn-link btn-sm p-0" onClick={titles.reload}>
            إعادة المحاولة
          </button>
        </div>
      )}
      {lines.map((line, index) => (
        <div key={index} className="border rounded p-3">
          <div className="d-flex flex-wrap gap-3 align-items-end">
            <div>
              <Form.Label htmlFor={`required-type-${index}`}>النوع *</Form.Label>
              <Form.Select
                id={`required-type-${index}`}
                value={line.type}
                onChange={(e) => set(index, { type: e.target.value === "" ? "" : Number(e.target.value) })}
                disabled={saving}
              >
                <option value="">اختر</option>
                {types.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Form.Select>
            </div>
            <div>
              <Form.Label htmlFor={`required-from-${index}`}>مطلوبة</Form.Label>
              <Form.Select
                id={`required-from-${index}`}
                value={line.for_everyone ? "all" : "titles"}
                onChange={(e) => set(index, { for_everyone: e.target.value === "all" })}
                disabled={saving}
              >
                <option value="all">للجميع</option>
                <option value="titles">لمسميات محددة</option>
              </Form.Select>
            </div>
            {!line.for_everyone && (
              <div className="flex-grow-1" style={{ minWidth: "min(18rem, 100%)" }}>
                <Form.Label htmlFor={`required-titles-${index}`}>المسميات *</Form.Label>
                <Select
                  inputId={`required-titles-${index}`}
                  classNamePrefix="Select2"
                  options={titles.options}
                  value={line.job_titles}
                  onChange={(options) => set(index, { job_titles: options.map(({ value, label }) => ({ value, label })) })}
                  isMulti
                  isRtl
                  isLoading={titles.loading}
                  isDisabled={saving || !canReadTitles}
                  placeholder="اختر المسميات"
                  noOptionsMessage={() => "لا مسميات"}
                  menuPosition="fixed"
                />
              </div>
            )}
            <button
              type="button"
              className="btn btn-danger-light ms-auto"
              onClick={() => change(lines.filter((_, at) => at !== index))}
              disabled={saving}
              aria-label={`إزالة السطر ${index + 1}`}
            >
              إزالة
            </button>
          </div>
          <FieldError>{problems[index]}</FieldError>
        </div>
      ))}
      {message && (
        <div className="text-danger" role="alert">
          {message}
        </div>
      )}
      <div className="d-flex gap-2">
        <button type="submit" className="btn btn-primary" disabled={saving || !dirty}>
          {saving ? <Spinner animation="border" size="sm" /> : "حفظ"}
        </button>
        <button type="button" className="btn btn-light" onClick={() => change([...lines, newLine()])} disabled={saving}>
          إضافة سطر
        </button>
      </div>
    </form>
  );
};

// Read when the tab opens, not when the page did: the list is saved whole, and
// an old one would undo what a colleague has added since.
const RequiredTab = ({ onDirty }) => {
  const { data, loading, error, onRetry } = useReport("/hr/paper-requirements");
  return (
    <StatePanel loading={loading} error={error} onRetry={onRetry}>
      {data && <RequiredLines requirements={data.requirements} types={data.types} editable={data.editable} onDirty={onDirty} />}
    </StatePanel>
  );
};

export default RequiredTab;
