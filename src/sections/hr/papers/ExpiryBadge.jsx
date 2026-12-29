// When a paper ends, and whether that has come. `state` is the server's
// `expiry`: its day, not the browser's.
const STATES = {
  expired: { label: "منتهية", variant: "bg-danger-transparent" },
  expiring: { label: "تقترب من الانتهاء", variant: "bg-warning-transparent" },
};

const ExpiryBadge = ({ date, state }) => {
  if (!date) return <span className="text-muted">—</span>;
  const shown = STATES[state];
  return (
    <span className="d-inline-flex flex-wrap align-items-center gap-1">
      <bdi dir="ltr" className="text-nowrap">{date}</bdi>
      {shown && <span className={`badge ${shown.variant}`}>{shown.label}</span>}
    </span>
  );
};

export default ExpiryBadge;
