// Where the end of a service stands (API doc §8.10). The colour goes by the
// value; the words are the server's.
const VARIANTS = {
  1: "bg-warning-transparent",
  2: "bg-info-transparent",
  3: "bg-secondary-transparent",
  4: "bg-danger-transparent",
};

const SeparationBadge = ({ state }) => <span className={`badge ${VARIANTS[state.value] ?? "bg-light text-default"}`}>{state.label}</span>;

export default SeparationBadge;
