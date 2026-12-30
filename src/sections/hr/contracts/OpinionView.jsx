import { ADVICE } from "./renewalAnswer";

// What the direct manager thinks of renewing, whose opinion it is and when: the
// manager may have changed since. `earlier` for one the manager before gave,
// shown to whoever is to give theirs.
const OpinionView = ({ opinion: { advice, note, by, at }, earlier = false }) => (
  <div className="text-wrap">
    {earlier && <span className="small text-muted">رأي سابق: </span>}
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
