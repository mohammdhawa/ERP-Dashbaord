import { useState } from "react";
import { Modal } from "react-bootstrap";
import { useSelector } from "react-redux";
import StatePanel from "../../components/StatePanel";
import { hasPermission } from "../../data/permissionsCatalog";
import { todayInDamascus } from "../attendance/recordFilters";
import { useReport } from "../performance/useReport";
import ContractCard from "./contracts/ContractCard";
import ContractFormModal from "./contracts/ContractFormModal";
import CopyModal from "./contracts/CopyModal";
import RemoveContractModal from "./contracts/RemoveContractModal";
import StateBadge from "./contracts/StateBadge";
import { contractGroups } from "./contracts/contractGroups";
import PaperFileView from "./papers/PaperFileView";

// «العقود» on the record (contracts design §11.1; API doc §8.9): the one in
// force, those to come, the earlier ones. Whoever manages this employee's
// contracts records, renews, corrects and removes here.
const EmployeeContracts = ({ employee }) => {
  const { permissions, user } = useSelector((state) => state.auth);
  const { data: record, loading, error, onRetry, refresh } = useReport(`/hr/employees/${employee.id}/contracts`, {});
  const [open, setOpen] = useState(null); // { act, contract }

  // What is shown stays while the record is read again after an act.
  if (!record) return <StatePanel loading={loading} error={error} onRetry={onRetry} />;

  const { contracts, state, lacks_end, manageable, copies } = record;
  const today = todayInDamascus();
  const { current, upcoming, earlier } = contractGroups(contracts, today);
  const own = user?.employee_id === employee.id && hasPermission(permissions, "hr.contracts.manage");
  const close = () => setOpen(null);
  const done = () => {
    close();
    refresh();
  };

  const group = (title, list) =>
    list.length > 0 && (
      <section className="d-flex flex-column gap-2">
        <h6 className="mb-0">{title}</h6>
        {list.map((contract) => (
          <ContractCard
            key={contract.id}
            contract={contract}
            today={today}
            onView={() => setOpen({ act: "view", contract })}
            onAct={manageable ? (act) => setOpen({ act, contract }) : null}
            canCopy={Boolean(copies)}
          />
        ))}
      </section>
    );

  return (
    <div className="d-flex flex-column gap-3">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <StateBadge state={state} lacksEnd={lacks_end} />
        </div>
        {manageable && (
          <button type="button" className="btn btn-secondary btn-wave" onClick={() => setOpen({ act: "record", contract: null })}>
            {contracts.length ? "تجديد" : "تسجيل عقد"}
          </button>
        )}
      </div>
      {own && !manageable && <p className="text-muted mb-0">عقدك يسجّله شخص آخر.</p>}

      {contracts.length === 0 && <p className="text-muted text-center py-4 mb-0">لا عقود مسجَّلة لهذا الموظف.</p>}
      {group("العقد الحالي", current ? [current] : [])}
      {group("لم يبدأ بعد", upcoming)}
      {group("العقود السابقة", earlier)}

      {["record", "edit"].includes(open?.act) && (
        <ContractFormModal employee={employee} contract={open.contract} onDone={done} onHide={close} />
      )}
      {open?.act === "copy" && (
        <CopyModal employeeId={employee.id} contract={open.contract} copies={copies} onDone={done} onHide={close} />
      )}
      {open?.act === "remove" && (
        <RemoveContractModal employeeId={employee.id} contract={open.contract} onDone={done} onHide={close} />
      )}
      {open?.act === "view" && (
        <Modal show onHide={close} size="xl" centered>
          <Modal.Header closeButton>
            <Modal.Title as="h6">
              النسخة الموقعة — عقد {open.contract.kind.label} <bdi dir="ltr">{open.contract.starts_on}</bdi>
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <PaperFileView
              path={`/hr/employees/${employee.id}/filed-documents/${open.contract.copy.id}/file`}
              mime={open.contract.copy.mime_type || ""}
              name={open.contract.copy.original_name}
              title="النسخة الموقعة"
            />
          </Modal.Body>
        </Modal>
      )}
    </div>
  );
};

export default EmployeeContracts;
