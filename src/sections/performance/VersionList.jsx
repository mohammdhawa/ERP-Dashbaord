import { Badge, Form } from "react-bootstrap";
import { QUARTERS } from "../../data/performanceEnums";
import { versionActions, versionLabel } from "./quarterVersions";

// A record's versions by quarter, newest first (API doc §23.4, §23.5). The one
// in force today is marked; a locked one says why and offers a version from a
// later quarter instead. `renderValues(version)` draws its contents.
const VersionList = ({ versions = [], renderValues, onAdd, onEdit, onDelete, busy = false }) => (
  <div className="d-flex flex-column gap-3">
    {versions.map((version, index) => {
      const actions = versionActions(version, { isFirst: index === versions.length - 1 });
      return (
        <div key={version.id} className="border rounded p-3">
          <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
            <span className="fw-semibold">{versionLabel(version)}</span>
            {version.current && <Badge bg="success-transparent" text="success">سارية الآن</Badge>}
            <div className="ms-auto d-flex gap-2">
              {actions.edit && (
                <button type="button" className="btn btn-sm btn-light" onClick={() => onEdit(version)} disabled={busy}>
                  تعديل
                </button>
              )}
              {actions.remove && (
                <button type="button" className="btn btn-sm btn-danger-light" onClick={() => onDelete(version)} disabled={busy}>
                  حذف
                </button>
              )}
              {actions.locked && (
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onAdd()} disabled={busy}>
                  نسخة من ربع لاحق
                </button>
              )}
            </div>
          </div>
          {actions.locked && <div className="text-muted small mb-2">{actions.locked}</div>}
          {renderValues(version)}
        </div>
      );
    })}
  </div>
);

/** The quarter a new version holds from. */
export const QuarterFields = ({ year, quarter, onChange, errors = {} }) => (
  <div className="d-flex flex-wrap gap-3">
    <div>
      <Form.Label htmlFor="v-year">السنة *</Form.Label>
      <Form.Control
        id="v-year"
        type="number"
        min={2026}
        max={2100}
        value={year}
        onChange={(e) => onChange({ year: e.target.value })}
        isInvalid={Boolean(errors.year)}
        style={{ width: "8rem" }}
      />
      {errors.year && <div className="text-danger small mt-1">{errors.year[0]}</div>}
    </div>
    <div>
      <Form.Label htmlFor="v-quarter">الربع *</Form.Label>
      <Form.Select id="v-quarter" value={quarter} onChange={(e) => onChange({ quarter: e.target.value })} isInvalid={Boolean(errors.quarter)}>
        <option value="">اختر</option>
        {QUARTERS.map((q) => (
          <option key={q.value} value={q.value}>
            {q.label}
          </option>
        ))}
      </Form.Select>
      {errors.quarter && <div className="text-danger small mt-1">{errors.quarter[0]}</div>}
    </div>
  </div>
);

/** The first message under a key or any of its children (`weights`, `weights.3`). */
export const errorUnder = (errors, key) => {
  const found = Object.entries(errors || {}).find(([name]) => name === key || name.startsWith(`${key}.`));
  return found ? found[1][0] : null;
};

export default VersionList;
