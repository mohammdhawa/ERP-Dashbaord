import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { toastNotify } from "../../utils";

// §15.5's reassign, for a document step: the system administrator's alone
// (§20.13). `approvalId` is the document's `approval_id` (§20.8). Resolves the
// server's message; rejects with the parsed error, NOT toasted: ReassignModal
// shows a refusal it stays open on, and the caller toasts one that closes it.
export const reassignDocumentStep = async (approvalId, { stepId, employee_id, reason }) => {
  try {
    const response = await api.patch(`/approvals/${approvalId}/steps/${stepId}/assignee`, { employee_id, reason });
    toastNotify(response.data.message, "success");
    return response.data.message;
  } catch (err) {
    throw parseApiError(err);
  }
};
