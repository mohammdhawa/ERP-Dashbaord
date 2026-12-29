import { Form } from "react-bootstrap";
import { CRITERIA, criterionCode } from "../../data/performanceEnums";
import { WEIGHT_KEYS, weightTotal } from "./weights";

// The eight weights with a live total that must read 100 (API doc §23.4).
const WeightsFields = ({ weights, onChange, error }) => {
  const total = weightTotal(weights);
  return (
    <div>
      <div className="row g-2">
        {WEIGHT_KEYS.map((key) => (
          <div className="col-sm-6 col-lg-3" key={key}>
            <Form.Label htmlFor={`w-${key}`} className="small mb-1">
              {criterionCode(key)} {CRITERIA[key]}
            </Form.Label>
            <Form.Control
              id={`w-${key}`}
              type="number"
              min={0}
              max={100}
              step={1}
              value={weights[key] ?? ""}
              onChange={(e) => onChange({ ...weights, [key]: e.target.value })}
            />
          </div>
        ))}
      </div>
      <div className={`mt-2 fw-semibold ${total === 100 ? "text-success" : "text-danger"}`}>المجموع: {total} من 100</div>
      <div className="text-muted small">الوزن 0 يُخرج المعيار من التقييم.</div>
      {error && <div className="text-danger small mt-1">{error}</div>}
    </div>
  );
};

/** The weights read only, in a line. */
export const WeightsLine = ({ weights = {} }) => (
  <div className="d-flex flex-wrap gap-3 small">
    {WEIGHT_KEYS.map((key) => (
      <span key={key}>
        <span className="text-muted">
          {criterionCode(key)} {CRITERIA[key]}:
        </span>{" "}
        <span className="fw-semibold">{weights[key] ?? 0}</span>
      </span>
    ))}
  </div>
);

export default WeightsFields;
