import { useRef, useState } from "react";
import { Col, Modal, Row, Spinner } from "react-bootstrap";
import api from "../../../redux/api";
import { confirmDiscardChanges, toastNotify } from "../../../utils";
import { parseApiError } from "../../../utils/apiHelpers";
import { todayInDamascus } from "../../attendance/recordFilters";
import { splitServerErrors } from "../../documents/documentPayload";
import { useReport } from "../../performance/useReport";
import EmployeeCell from "./EmployeeCell";
import PaperFields from "./PaperFields";
import PaperFileView from "./PaperFileView";
import ReasonField from "./ReasonField";
import { formFrom, formProblems, reasonProblem, toJson } from "./paperForm";

// One paper an employee sent, beside its details (API doc §8.7): HR corrects
// them if need be and accepts, or rejects with a reason. Mount it keyed by the
// upload, so each starts as it was sent. `onDecided` is called once the paper
// no longer waits, by this decision or by someone else's, and opens the next
// or closes: the buttons stay off until then, so a double click decides once.
const ReviewPaper = ({ upload, types, onDecided, onNext, onClose }) => {
  const [start] = useState(() => formFrom(upload, types));
  const [form, setForm] = useState(start);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false); // two clicks in one instant both see the old `busy`
  const current = useReport(`/hr/employees/${upload.employee.id}/filed-documents`, { per_page: 100 });
  const path = `/hr/paper-uploads/${upload.id}`;

  const decide = async (act, body, problems) => {
    if (sending.current) return;
    setErrors(problems);
    setMessage(null);
    if (Object.keys(problems).length > 0) return;
    sending.current = true;
    setBusy(true);
    try {
      const response = await api.post(`${path}/${act}`, body);
      toastNotify(response.data.message, "success");
      onDecided();
    } catch (err) {
      const parsed = parseApiError(err);
      if ([404, 409].includes(parsed.status)) {
        toastNotify(parsed.message, "error");
        onDecided();
        return;
      }
      if (parsed.errors) setErrors(splitServerErrors(parsed.errors).form);
      else setMessage(parsed.message);
      sending.current = false;
      setBusy(false);
    }
  };

  const accept = () => decide("accept", toJson(form), formProblems(form, types, { today: todayInDamascus() }));
  const reject = () => {
    const problem = reasonProblem(reason);
    decide("reject", { reason: reason.trim() }, problem ? { reason: problem } : {});
  };

  // What was typed here belongs to this paper: leaving it undecided loses it.
  const leave = async (go) => {
    const dirty = reason.trim() !== "" || Object.keys(start).some((key) => form[key] !== start[key]);
    if (!dirty || (await confirmDiscardChanges())) go();
  };

  return (
    <Modal show onHide={busy ? undefined : () => leave(onClose)} size="xl" fullscreen="lg-down" centered backdrop="static" keyboard={false}>
      <Modal.Header closeButton={!busy}>
        <Modal.Title as="div" className="fs-6 lh-base">
          <EmployeeCell employee={upload.employee} />
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Row className="g-3">
          <Col lg={7}>
            <PaperFileView path={`${path}/file`} mime={upload.mime_type || ""} name={upload.original_name} title={upload.title} />
          </Col>
          <Col lg={5}>
            <div className="d-flex flex-column gap-3">
              {rejecting ? (
                <>
                  <ReasonField value={reason} onChange={setReason} error={errors.reason} disabled={busy} hint="يقرؤه الموظف كما تكتبه." />
                  <div key="reject" className="d-flex gap-2">
                    <button type="button" className="btn btn-danger" onClick={reject} disabled={busy}>
                      {busy ? <Spinner animation="border" size="sm" /> : "تأكيد الرفض"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-light"
                      onClick={() => {
                        setRejecting(false);
                        setReason("");
                        setErrors({});
                        setMessage(null);
                      }}
                      disabled={busy}
                    >
                      تراجع
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <PaperFields form={form} onChange={setForm} types={types} errors={errors} replacing current={current.data} disabled={busy} />
                  <div key="accept" className="d-flex gap-2">
                    <button type="button" className="btn btn-success" onClick={accept} disabled={busy}>
                      {busy ? <Spinner animation="border" size="sm" /> : "قبول"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-light"
                      onClick={() => {
                        setRejecting(true);
                        setErrors({});
                        setMessage(null);
                      }}
                      disabled={busy}
                    >
                      رفض
                    </button>
                  </div>
                </>
              )}
              {message && (
                <div className="text-danger" role="alert">
                  {message}
                </div>
              )}
            </div>
          </Col>
        </Row>
      </Modal.Body>
      <Modal.Footer>
        <button type="button" className="btn btn-light" onClick={() => leave(onClose)} disabled={busy}>
          إغلاق
        </button>
        <button type="button" className="btn btn-primary-light" onClick={() => leave(onNext)} disabled={busy || !onNext}>
          التالي
        </button>
      </Modal.Footer>
    </Modal>
  );
};

export default ReviewPaper;
