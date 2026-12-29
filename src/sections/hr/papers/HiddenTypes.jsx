// Which kinds this reader is not shown, so an empty list is not read as
// «nothing waits» (design §8).
const HiddenTypes = ({ labels }) =>
  labels.length > 0 && (
    <p className="small text-muted">
      <i className="ri-eye-off-line align-middle me-1" aria-hidden="true"></i>
      لا تظهر لك هذه الأنواع، ويراجعها من يملك صلاحيتها: {labels.join("، ")}.
    </p>
  );

export default HiddenTypes;
