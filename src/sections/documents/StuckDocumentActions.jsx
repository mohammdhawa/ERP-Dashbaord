import React, { useState } from "react";
import ReassignModal from "../approvals/ReassignModal";
import CloseDocumentModal from "./CloseDocumentModal";
import { pendingReassignSteps } from "./attentionView";
import { afterRefusal } from "./documentView";
import { reassignDocumentStep } from "./reassignStep";
import { toastNotify } from "../../utils";

// The system administrator's two moves on a pending document's page
// (§20.14): hand a waiting step to someone else, or close it «لم يُستكمل».
// `actions` is pageActions(); `onChanged(document?)` redraws the page, from the
// closed document or by re-reading.
const StuckDocumentActions = ({ document, actions, onChanged }) => {
  const [closing, setClosing] = useState(false);
  const [reassigning, setReassigning] = useState(false);

  if (!actions.close && !actions.reassign) return null;

  return (
    <>
      {actions.reassign && (
        <button type="button" className="btn btn-outline-primary" onClick={() => setReassigning(true)}>
          إعادة إسناد
        </button>
      )}
      {actions.close && (
        <button type="button" className="btn btn-outline-secondary" onClick={() => setClosing(true)}>
          إغلاق: لم يُستكمل
        </button>
      )}

      <CloseDocumentModal
        show={closing}
        document={document}
        onHide={() => setClosing(false)}
        onRefused={() => onChanged(null)}
        onClosed={(closed) => {
          setClosing(false);
          onChanged(closed);
        }}
      />
      <ReassignModal
        show={reassigning}
        steps={pendingReassignSteps(document)}
        onHide={() => setReassigning(false)}
        onSubmit={async (input) => {
          try {
            await reassignDocumentStep(document.approval_id, input);
          } catch (parsed) {
            // A 422 stays in the modal, which shows it; anything that moved the
            // document on closes the modal, and is said in a toast instead.
            if (!afterRefusal(parsed, () => onChanged(null)).keepOpen) {
              toastNotify(parsed.message, "error");
              setReassigning(false);
            }
            throw parsed;
          }
          setReassigning(false);
          onChanged(null);
        }}
      />
    </>
  );
};

export default StuckDocumentActions;
