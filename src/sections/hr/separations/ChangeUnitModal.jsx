import { useState } from "react";
import api from "../../../redux/api";
import { toastNotify } from "../../../utils";
import { parseApiError } from "../../../utils/apiHelpers";
import ActModal from "../../tasks/ActModal";
import UnitChoice from "./UnitChoice";
import { unitBody, unitProblem } from "./separationForm";

// Who takes the unit, until the service has ended. The approval stands: it was
// about the leaving, not the unit (design §4.2).
const ChangeUnitModal = ({ record, onDone, onHide }) => {
  const { unit } = record;
  const [form, setForm] = useState({ next_manager_id: unit.next_manager?.id ?? "", leave_vacant: unit.leave_vacant === true });

  const submit = async () => {
    try {
      const response = await api.patch(`/hr/separations/${record.id}`, unitBody(form));
      toastNotify(response.data.message, "success");
    } catch (err) {
      const parsed = parseApiError(err);
      if (![404, 409].includes(parsed.status)) throw parsed;
      toastNotify(parsed.message, "error");
    }
    onDone();
  };

  return (
    <ActModal
      title="تغيير من يتسلّم الوحدة"
      submitLabel="حفظ"
      problems={() => {
        const problem = unitProblem(form);
        return problem ? { next_manager_id: problem } : {};
      }}
      onSubmit={submit}
      onHide={onHide}
    >
      {({ errors, saving }) => (
        <>
          <UnitChoice
            unit={unit}
            form={form}
            onChange={(patch) => setForm((now) => ({ ...now, ...patch }))}
            error={errors.next_manager_id ?? errors.leave_vacant}
            disabled={saving}
          />
          <p className="small text-muted mb-0">تنتقل الوحدة عند انتهاء الخدمة، لا قبله.</p>
        </>
      )}
    </ActModal>
  );
};

export default ChangeUnitModal;
