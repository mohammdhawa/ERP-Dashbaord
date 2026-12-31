import DatedText from "../contracts/DatedText";
import { counted } from "../contracts/contractDates";
import { handoverLines } from "./separationText";

const REST = ["واحدة غيرها", "اثنتان غيرها", "غيرها", "غيرها", "غيرها"];

// The titles come at most fifty at a time; the count is of them all.
const Titles = ({ titles, count }) => (
  <details>
    <summary className="small">العناوين</summary>
    <ul className="small mb-0 overflow-auto" style={{ maxHeight: "10rem" }}>
      {titles.map((title, i) => (
        <li key={i}>
          <bdi>{title}</bdi>
        </li>
      ))}
      {count > titles.length && <li className="text-muted">و{counted(count - titles.length, REST)}</li>}
    </ul>
  </details>
);

// What is still open for someone who leaves (design §7). It informs, and stops
// nothing: each line says who sees to it.
const HandoverList = ({ handover }) => {
  const lines = handoverLines(handover);
  if (lines.length === 0) return <p className="text-muted mb-0">لا شيء مفتوح.</p>;
  return (
    <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
      {lines.map(({ key, label, value, todo, titles, dates }) => (
        <li key={key}>
          <div>
            {label}
            {value && (
              <>
                : <span className="fw-medium">{value}</span>
              </>
            )}
          </div>
          {dates?.map(({ from, to }) => (
            <div key={from} className="fw-medium">
              <DatedText>{from === to ? from : `من ${from} إلى ${to}`}</DatedText>
            </div>
          ))}
          <div className="small text-muted">{todo}</div>
          {titles?.length > 0 && <Titles titles={titles} count={handover.tasks.count} />}
        </li>
      ))}
    </ul>
  );
};

export default HandoverList;
