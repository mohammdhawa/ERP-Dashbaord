import { useState } from "react";
import api from "../../../redux/api";
import { toastNotify } from "../../../utils";
import { parseApiError } from "../../../utils/apiHelpers";
import ActModal from "../../tasks/ActModal";
import CopyFields from "./CopyFields";
import { copyBody, copyProblems, sendAs } from "./contractForm";

// The signed copy of a contract already recorded, or another in its place (API
// doc §8.9). The paper it had stays among the employee's papers.
const CopyModal = ({ employeeId, contract, copies, onDone, onHide }) => {
  const [form, setForm] = useState({ copy: "file", file: null, employee_document_id: "" });

  const submit = async () => {
    const body = copyBody(form);
    try {
      const response = await api.post(`/hr/employees/${employeeId}/contracts/${contract.id}/copy`, body, sendAs(body));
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
      title={contract.has_copy ? "تغيير النسخة الموقعة" : "إرفاق النسخة الموقعة"}
      submitLabel="إرفاق"
      problems={() => copyProblems(form)}
      onSubmit={submit}
      onHide={onHide}
    >
      {({ errors, saving }) => (
        <>
          <p className="mb-0">
            عقد {contract.kind.label} يبدأ في <bdi dir="ltr">{contract.starts_on}</bdi>
          </p>
          <CopyFields form={form} onChange={setForm} copies={copies} errors={errors} disabled={saving} />
          {contract.has_copy && <p className="small text-muted mb-0">تبقى النسخة الحالية ورقةً في ملف الموظف.</p>}
        </>
      )}
    </ActModal>
  );
};

export default CopyModal;
