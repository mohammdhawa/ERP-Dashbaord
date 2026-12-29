const ICONS = {
  present: "ri-checkbox-circle-line text-success",
  waiting: "ri-time-line text-warning",
  expired: "ri-error-warning-line text-danger",
  missing: "ri-close-circle-line text-danger",
};

// What HR requires of this employee, and where each stands (API doc §8.8).
const RequiredStrip = ({ papers }) => {
  if (papers.length === 0) return null;
  return (
    <div className="d-flex flex-wrap align-items-center gap-3">
      <span className="fw-medium">المطلوب:</span>
      {papers.map(({ type, state }) => (
        <span key={type.value} className="d-inline-flex align-items-center gap-1">
          <i className={ICONS[state.value]} aria-hidden="true"></i>
          {type.label}
          <span className="small text-muted">({state.label})</span>
        </span>
      ))}
    </div>
  );
};

export default RequiredStrip;
