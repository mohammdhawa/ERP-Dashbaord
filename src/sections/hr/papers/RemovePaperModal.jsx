import { useState } from "react";
import api from "../../../redux/api";
import { toastNotify } from "../../../utils";
import { parseApiError } from "../../../utils/apiHelpers";
import ActModal from "../../tasks/ActModal";
import ReasonField from "./ReasonField";
import { reasonProblem } from "./paperForm";

// Takes a paper off the record, with the reason (API doc §8.6). Its file stays
// on the server, and what it had replaced is current again.
const RemovePaperModal = ({ employeeId, row, onDone, onHide }) => {
  const [reason, setReason] = useState("");

  const submit = async () => {
    try {
      const response = await api.delete(`/hr/employees/${employeeId}/filed-documents/${row.id}`, { data: { reason: reason.trim() } });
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
      title="حذف الورقة من الملف"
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
            <bdi className="fw-medium">{row.title}</bdi>
          </p>
          <p className="small text-muted mb-0">
            لن تظهر الورقة في الملف ولا للموظف، ويبقى ملفها محفوظاً. وإن كانت قد حلّت محل ورقة أقدم عادت تلك حالية.
          </p>
          <ReasonField value={reason} onChange={setReason} error={errors.reason} disabled={saving} />
        </>
      )}
    </ActModal>
  );
};

export default RemovePaperModal;
