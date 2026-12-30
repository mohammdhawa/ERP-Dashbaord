// Where someone stands with their contract (API doc §8.9). The colour goes by
// the value; the words are the server's.
const VARIANTS = {
  active: "bg-success-transparent",
  ending: "bg-warning-transparent",
  ended: "bg-danger-transparent",
  missing: "bg-danger-transparent",
  upcoming: "bg-info-transparent",
};

const StateBadge = ({ state, lacksEnd = false }) => (
  <>
    {state && <span className={`badge ${VARIANTS[state.value] ?? "bg-light text-default"}`}>{state.label}</span>}
    {lacksEnd && <div className="small text-danger text-wrap" style={{ minWidth: "9rem" }}>عقده بلا تاريخ نهاية ونوع توظيفه متعاقد</div>}
  </>
);

export default StateBadge;
