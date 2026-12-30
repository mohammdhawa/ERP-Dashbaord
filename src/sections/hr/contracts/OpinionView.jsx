import { ADVICE } from "./renewalAnswer";

// What the direct manager thinks of renewing, whose opinion it is and when: the
// manager may have changed since.
const OpinionView = ({ opinion: { advice, note, by, at } }) => (
  <div className="text-wrap">
    <span className={`badge ${advice.value === ADVICE.RENEW ? "bg-success-transparent" : "bg-danger-transparent"}`}>{advice.label}</span>
    {note && <div style={{ whiteSpace: "pre-line" }}>{note}</div>}
    <div className="small text-muted">
      {by && <bdi>{by.full_name}</bdi>}
      {by && at && " · "}
      {at && <bdi dir="ltr">{at.slice(0, 10)}</bdi>}
    </div>
  </div>
);

export default OpinionView;
