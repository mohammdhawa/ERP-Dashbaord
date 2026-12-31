import { useState } from "react";
import { Modal } from "react-bootstrap";
import StatePanel from "../../../components/StatePanel";
import api from "../../../redux/api";
import { confirmDiscardChanges, toastNotify } from "../../../utils";
import { parseApiError } from "../../../utils/apiHelpers";
import { todayInDamascus } from "../../attendance/recordFilters";
import { useReport } from "../../performance/useReport";
import ActModal from "../../tasks/ActModal";
import ReasonFields from "./ReasonFields";
import { editForm, toCorrection } from "./recordView";
import { detailProblems } from "./separationForm";

const TITLE = "تصحيح السجل";

// Corrects what was said of a service that has ended (design §4.2): the
// approval, the status and the account stay as they are. The reasons come with
// the employee's own record.
const CorrectModal = ({ record, onDone, onHide }) => {
  const { data, error, onRetry } = useReport(`/hr/employees/${record.employee.id}/separations`, {});
  const [start] = useState(() => editForm(record));
  const [form, setForm] = useState(start);
  const today = todayInDamascus();

  if (!data) {
    return (
      <Modal show onHide={onHide} centered>
        <Modal.Header closeButton>
          <Modal.Title as="h6">{TITLE}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <StatePanel loading={!error} error={error} onRetry={onRetry} />
        </Modal.Body>
      </Modal>
    );
  }

  const { reasons } = data;
  const changes = () => toCorrection(form, start, reasons);
  const leave = async () => {
    if (Object.keys(changes()).length === 0 || (await confirmDiscardChanges())) onHide();
  };

  const submit = async () => {
    const body = changes();
    if (Object.keys(body).length === 0) {
      onHide();
      return;
    }
    try {
      const response = await api.patch(`/hr/separations/${record.id}`, body);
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
      title={TITLE}
      submitLabel="حفظ"
      problems={() => detailProblems(form, { reasons, hasLeft: true, today })}
      onSubmit={submit}
      onHide={leave}
    >
      {({ errors, saving }) => (
        <ReasonFields
          form={form}
          onChange={(patch) => setForm((now) => ({ ...now, ...patch }))}
          reasons={reasons}
          today={today}
          lastDayMax={today}
          errors={errors}
          disabled={saving}
        />
      )}
    </ActModal>
  );
};

export default CorrectModal;
