import { useState } from "react";
import { Modal } from "react-bootstrap";
import { fileSize } from "../../tasks/taskActs";
import PaperFileView from "../papers/PaperFileView";

// What was attached to a request, each opened in a window over it: the approver
// reads the paper without leaving the decision.
const RequestFiles = ({ requestId, files }) => {
  const [open, setOpen] = useState(null);
  const close = () => setOpen(null);

  return (
    <>
      <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
        {files.map((file) => (
          <li key={file.id}>
            <button type="button" className="btn btn-link p-0 text-start text-break" onClick={() => setOpen(file)}>
              <i className="ri-attachment-2 align-middle me-1" aria-hidden="true"></i>
              <bdi>{file.name}</bdi>
            </button>{" "}
            <bdi dir="ltr" className="small text-muted text-nowrap">
              {fileSize(file.size)}
            </bdi>
          </li>
        ))}
      </ul>
      <Modal show={open !== null} onHide={close} size="xl" centered scrollable>
        <Modal.Header closeButton>
          <Modal.Title as="h6" className="text-break">
            <bdi>{open?.name}</bdi>
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {open && <PaperFileView path={`/requests/${requestId}/attachments/${open.id}`} mime={open.mime_type} name={open.name} title={open.name} />}
        </Modal.Body>
      </Modal>
    </>
  );
};

export default RequestFiles;
