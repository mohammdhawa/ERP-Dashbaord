import { Form } from "react-bootstrap";
import { useSelector } from "react-redux";
import EmployeePicker from "../../../components/EmployeePicker";
import { hasPermission } from "../../../data/permissionsCatalog";
import { FieldError } from "../../tasks/ActModal";

// Who takes the unit of someone who leaves: the one thing that stops it (design
// §5). Whether the person named may take it is the server's to say.
const UnitChoice = ({ unit, form, onChange, error, disabled }) => {
  const { permissions } = useSelector((state) => state.auth);
  const canPick = hasPermission(permissions, "hr.employees.view");
  return (
    <div>
      <Form.Label htmlFor="separation-next-manager">
        يدير «<bdi>{unit.name}</bdi>». من يديرها بعده؟ *
      </Form.Label>
      {canPick ? (
        <EmployeePicker
          inputId="separation-next-manager"
          value={form.next_manager_id}
          onChange={(id) => onChange({ next_manager_id: id })}
          isDisabled={disabled || form.leave_vacant}
          placeholder="اختر المدير الجديد"
          activeOnly
        />
      ) : (
        <p className="small text-muted mb-0">اختيار مدير يحتاج صلاحية عرض الموظفين.</p>
      )}
      <Form.Check
        id="separation-leave-vacant"
        className="mt-2"
        label="تبقى شاغرة، وتصل طلباتها إلى المدير الأعلى"
        checked={form.leave_vacant}
        onChange={(e) => onChange({ leave_vacant: e.target.checked })}
        disabled={disabled}
      />
      <FieldError>{error}</FieldError>
    </div>
  );
};

export default UnitChoice;
