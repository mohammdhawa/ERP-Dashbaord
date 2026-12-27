import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { STEP_LABELS } from "../../data/performanceEnums";
import EvaluationsList from "./EvaluationsList";
import { resultText } from "./listQuery";

const COLUMNS = [
  { title: "الوحدة", cell: (row) => row.unit?.name ?? "—" },
  { title: "الربع", cell: (row) => row.cycle?.label },
  { title: "المطلوب", cell: (row) => STEP_LABELS[row.step] ?? row.step },
  { title: "منذ", cell: (row) => <span dir="ltr" className="text-nowrap">{row.since?.slice(0, 10)}</span> },
  { title: "النتيجة", cell: resultText },
];

// بانتظار قراري (API doc §23.11, `view=awaiting_me`; design §5.5): every step
// that waits on the reader, the longest waiting first. المدير العام's batches
// are a page of their own.
const AwaitingList = () => {
  const approves = useSelector((state) => state.documentAbilities.data?.is_general_manager === true);
  return (
    <EvaluationsList
      view="awaiting_me"
      path="performance/awaiting"
      title="بانتظار قراري"
      empty="لا شيء بانتظار قرارك."
      columns={COLUMNS}
      header={
        approves && (
          <div className="alert alert-info py-2">
            دفعات الإدارات في صفحتها: <Link to={`${import.meta.env.BASE_URL}performance/batches`}>الدفعات</Link>
          </div>
        )
      }
    />
  );
};

export default AwaitingList;
