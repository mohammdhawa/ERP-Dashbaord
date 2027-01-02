// Where an administrative request stands (API doc §24). The colour goes by the
// value; the words are the server's.
const VARIANTS = {
  1: "bg-warning-transparent",
  2: "bg-success-transparent",
  3: "bg-danger-transparent",
  4: "bg-secondary-transparent",
};

const RequestBadge = ({ state }) => <span className={`badge ${VARIANTS[state.value] ?? "bg-light text-default"}`}>{state.label}</span>;

export default RequestBadge;
