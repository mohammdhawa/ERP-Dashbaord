import { useSelector } from "react-redux";
import Select from "react-select";
import { hasPermission } from "../../../data/permissionsCatalog";
import { departmentToOption, useResourceOptions } from "../../departments/useResourceOptions";
import { addApprover, moveApprover, removeApprover } from "../../documents/documentPayload";
import { MOST_APPROVERS, approverOptions } from "./typeForm";

// Who approves a type, in the order they are asked: the direct manager, HR's
// manager, or the manager of a chosen unit (design §8). `value` is a list of
// `{ id, label }`.
const RouteEditor = ({ inputId, value, onChange, disabled }) => {
  const { permissions } = useSelector((state) => state.auth);
  const canPickUnit = hasPermission(permissions, "departments.view");
  const units = useResourceOptions("/departments", departmentToOption, canPickUnit);
  const options = approverOptions(units.options).filter(({ id }) => !value.some((entry) => entry.id === id));
  const full = value.length >= MOST_APPROVERS;

  return (
    <div className="d-flex flex-column gap-2">
      {value.length > 0 && (
        <ol className="list-group list-group-numbered mb-0">
          {value.map(({ id, label }, i) => (
            <li key={id} className="list-group-item d-flex align-items-center gap-2">
              <span className="flex-grow-1 text-break">{label}</span>
              <button
                type="button"
                className="btn btn-sm btn-light"
                aria-label={`أعلى: ${label}`}
                onClick={() => onChange(moveApprover(value, i, -1))}
                disabled={disabled || i === 0}
              >
                <i className="ri-arrow-up-line" aria-hidden="true"></i>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-light"
                aria-label={`أسفل: ${label}`}
                onClick={() => onChange(moveApprover(value, i, 1))}
                disabled={disabled || i === value.length - 1}
              >
                <i className="ri-arrow-down-line" aria-hidden="true"></i>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-danger-light"
                aria-label={`حذف: ${label}`}
                onClick={() => onChange(removeApprover(value, i))}
                disabled={disabled}
              >
                <i className="ri-delete-bin-7-line" aria-hidden="true"></i>
              </button>
            </li>
          ))}
        </ol>
      )}
      <Select
        inputId={inputId}
        classNamePrefix="Select2"
        options={options}
        getOptionValue={({ id }) => id}
        value={null}
        onChange={(option) => option && onChange(addApprover(value, option))}
        isLoading={units.loading}
        isDisabled={disabled || full}
        isRtl
        placeholder={full ? "ثلاثة معتمدين على الأكثر." : "أضف معتمداً"}
        noOptionsMessage={() => "لا أحد بهذا الاسم"}
        menuPosition="fixed"
      />
      {!canPickUnit && <div className="small text-muted">اختيار وحدة يحتاج صلاحية عرض الأقسام.</div>}
      {units.error && <div className="small text-danger">{units.error}</div>}
      <div className="small text-muted">من يعتمد طلبه بنفسه يُتخطى. وما أُرسل قبل الحفظ يبقى عند من أُرسل إليهم.</div>
    </div>
  );
};

export default RouteEditor;
