import { useState } from "react";
import api from "../../../redux/api";
import { toastNotify } from "../../../utils";
import { parseApiError } from "../../../utils/apiHelpers";
import ActModal from "../../tasks/ActModal";
import ReasonField from "../papers/ReasonField";
import { reasonProblem } from "../papers/paperForm";

// Takes a contract recorded by mistake off the record, with the reason (API doc
// §8.9).
const RemoveContractModal = ({ employeeId, contract, onDone, onHide }) => {
  const [reason, setReason] = useState("");

  const submit = async () => {
    try {
      const response = await api.delete(`/hr/employees/${employeeId}/contracts/${contract.id}`, { data: { reason: reason.trim() } });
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
      title="حذف العقد"
      submitLabel="حذف"
      variant="danger"
      problems={() => {
        const problem = reasonProblem(reason);
        return problem ? { reason: problem } : {};
      }}
      onSubmit={submit}
      onHide={onHide}
    >
      {({ errors, saving }) => (
        <>
          <p className="mb-0">
            عقد {contract.kind.label} يبدأ في <bdi dir="ltr">{contract.starts_on}</bdi>
          </p>
          <p className="small text-muted mb-0">
            تبقى نسخته الموقعة في ملف الموظف. وإن كان قد أنهى عقداً قبله، عاد ذاك إلى تاريخ نهايته.
          </p>
          <ReasonField value={reason} onChange={setReason} error={errors.reason} disabled={saving} />
        </>
      )}
    </ActModal>
  );
};

export default RemoveContractModal;
