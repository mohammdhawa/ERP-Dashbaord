import { useMemo } from "react";
import Select from "react-select";
import { useResourceOptions } from "../departments/useResourceOptions";

const toOption = (person) => ({
  value: person.id,
  label: [person.full_name, person.employee_number, person.department?.name].filter(Boolean).join(" — "),
});

// Whom the caller may give a task to (§22.2): the people of their unit and the
// units under it. `value` is an employee id or "", and `onChange` hands back
// the same shape.
// `path` lets the evaluation's notes reuse it over their own people, who need
// no account (design 2026-12-18 §5.3).
const AssigneePicker = ({ value, onChange, inputId, isDisabled = false, placeholder = "اختر المنفّذ", path = "/tasks/assignable" }) => {
  const { options, loading, loaded, error, incomplete, reload } = useResourceOptions(path, toOption);

  const selected = useMemo(() => {
    if (value === "" || value == null) return null;
    const id = Number(value);
    const found = options.find((o) => o.value === id);
    if (found) return found;
    // Someone no longer assignable (moved, left) may still be in the address.
    return loaded ? { value: id, label: `موظف #${id}` } : null;
  }, [options, value, loaded]);

  if (error) {
    return (
      <div role="alert">
        <div className="text-danger small">{error}</div>
        <button type="button" className="btn btn-link btn-sm p-0" onClick={reload}>
          إعادة المحاولة
        </button>
      </div>
    );
  }

  return (
    <>
      <Select
        inputId={inputId}
        classNamePrefix="Select2"
        options={options}
        value={selected}
        onChange={(opt) => onChange(opt ? opt.value : "")}
        isClearable
        isRtl
        isLoading={loading}
        isDisabled={isDisabled}
        placeholder={placeholder}
        noOptionsMessage={() => "لا يوجد موظفون"}
        loadingMessage={() => "جارٍ التحميل..."}
        menuPosition="fixed"
      />
      {incomplete && <div className="text-warning small mt-1">تعذّر تحميل قائمة الموظفين كاملة؛ قد لا يظهر بعضهم.</div>}
    </>
  );
};

export default AssigneePicker;
