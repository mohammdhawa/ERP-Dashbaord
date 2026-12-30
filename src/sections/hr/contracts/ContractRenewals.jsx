import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card } from "react-bootstrap";
import { useSelector } from "react-redux";
import { PageHeader } from "../../../components";
import StatePanel from "../../../components/StatePanel";
import { useReport } from "../../performance/useReport";
import EmployeeCell from "../papers/EmployeeCell";
import OpinionView from "./OpinionView";
import RenewalAnswerModal from "./RenewalAnswerModal";
import { daysLeftText } from "./contractDates";
import { splitRenewals } from "./renewalAnswer";

const TITLE = "تجديد العقود";

// «تجديد العقود» (contracts design §7, §11.1; API doc §17.7): the contracts of
// the reader's people that end soon, those they have not answered first. Open
// to any account: the server lists whose manager they are.
const ContractRenewals = () => {
  const { data, loading, error, onRetry, refresh } = useReport("/me/contract-renewals", {});
  const [open, setOpen] = useState(null);
  const readerId = useSelector((state) => state.auth.user?.employee_id);
  const { waiting, answered } = splitRenewals(data ?? [], readerId);

  const group = (title, rows, waits) =>
    rows.length > 0 && (
      <Card className="custom-card">
        <Card.Header>
          <Card.Title as="h6" className="mb-0">
            {title}
          </Card.Title>
        </Card.Header>
        <Card.Body className="d-flex flex-column gap-3">
          {rows.map((row) => {
            // One the manager before answered may still get this one's opinion.
            const act = row.opinion?.by?.id === readerId ? "تعديل الرأي" : "إبداء الرأي";
            return (
              <div key={row.id} className="border rounded p-3 d-flex flex-wrap justify-content-between gap-3">
                <div>
                  <EmployeeCell employee={row.employee} />
                  {row.employee.job_title && <div className="small text-muted">{row.employee.job_title.name}</div>}
                </div>
                <div>
                  <div className="fw-medium">{daysLeftText(row.days_left)}</div>
                  <div className="small text-muted">
                    {row.kind.label}: من <bdi dir="ltr">{row.starts_on}</bdi> إلى <bdi dir="ltr">{row.ends_on}</bdi>
                  </div>
                </div>
                {row.opinion && <OpinionView opinion={row.opinion} earlier={waits} />}
                <div>
                  <button
                    type="button"
                    className={`btn btn-sm ${waits ? "btn-primary" : "btn-light"}`}
                    onClick={() => setOpen(row)}
                    aria-label={`${act} في تجديد عقد ${row.employee.full_name}`}
                  >
                    {act}
                  </button>
                </div>
              </div>
            );
          })}
        </Card.Body>
      </Card>
    );

  return (
    <>
      <Helmet>
        <title>{TITLE}</title>
      </Helmet>
      <PageHeader homepage={TITLE} activepage="الموارد البشرية" page={TITLE} />
      <StatePanel loading={loading && !data} error={error} onRetry={onRetry}>
        {waiting.length === 0 && (
          <Card className="custom-card">
            <Card.Body className="text-muted text-center py-4">لا عقود تنتظر رأيك.</Card.Body>
          </Card>
        )}
        {group("تنتظر رأيك", waiting, true)}
        {group("أُبدي الرأي فيها", answered, false)}
      </StatePanel>
      {open && (
        <RenewalAnswerModal
          key={open.id}
          row={open}
          readerId={readerId}
          onDone={() => {
            setOpen(null);
            refresh();
          }}
          onHide={() => setOpen(null)}
        />
      )}
    </>
  );
};

export default ContractRenewals;
