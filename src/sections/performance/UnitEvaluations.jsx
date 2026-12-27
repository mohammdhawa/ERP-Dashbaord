import EvaluationsList from "./EvaluationsList";
import { resultText } from "./listQuery";

const COLUMNS = [
  { title: "الوحدة", cell: (row) => row.unit?.name ?? "—" },
  { title: "الربع", cell: (row) => row.cycle?.label },
  { title: "الحالة", cell: (row) => row.status_label },
  { title: "النتيجة", cell: resultText },
];

// تقييمات وحدتي (API doc §23.12, `view=unit`; design §5.8): what the reader
// may open, the newest quarter first, each with the result they may see.
const UnitEvaluations = () => (
  <EvaluationsList view="unit" path="performance/unit" title="تقييمات وحدتي" empty="لا تقييمات هنا بعد." columns={COLUMNS} />
);

export default UnitEvaluations;
