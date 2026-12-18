import { useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Alert, Form, Modal, Spinner, Table } from "react-bootstrap";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { confirmDestructive, toastNotify } from "../../utils";
import { parseApiError } from "../../utils/apiHelpers";
import VersionList, { QuarterFields, errorUnder } from "./VersionList";
import { versionLabel } from "./quarterVersions";
import { RULE_SCORES, rulesPayload, rulesToForm } from "./rulesForm";

// حدود الدرجات والمهل (API doc §23.5): one set for the company, by quarter,
// always sent whole. The server checks that each lower score allows more
// (or needs less) than the one above; its message shows under the row.

const TABLES = [
  { key: "absences", label: "أيام الغياب (أكثر حد)" },
  { key: "lateness", label: "أيام التأخر (أكثر حد)" },
  { key: "tasks", label: "المهام في موعدها % (أقل حد)" },
];

const NUMBERS = [
  { key: "min_day_share", label: "أقل نسبة من أيام العمل لإصدار التقييم %" },
  { key: "min_weight_share", label: "أقل نسبة من الأوزان يجب تقييمها %" },
  { key: "entry_days", label: "مهلة الإدخال (يوماً)" },
  { key: "review_days", label: "مهلة المراجعة (يوماً)" },
  { key: "review_request_days", label: "مهلة طلب المراجعة (يوماً)" },
];

const RulesTable = ({ form, onChange, errors = {}, readOnly = false }) => (
  <>
    <Table size="sm" className="align-middle mb-2" style={{ maxWidth: "40rem" }}>
      <thead>
        <tr>
          <th></th>
          {RULE_SCORES.map((score) => (
            <th key={score} className="text-center">
              درجة {score}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {TABLES.map((table) => (
          <tr key={table.key}>
            <td className="small">
              {table.label}
              {errorUnder(errors, table.key) && <div className="text-danger small">{errorUnder(errors, table.key)}</div>}
            </td>
            {RULE_SCORES.map((score) => (
              <td key={score} className="text-center">
                {readOnly ? (
                  form[table.key][score]
                ) : (
                  <Form.Control
                    size="sm"
                    type="number"
                    min={0}
                    aria-label={`${table.label} — درجة ${score}`}
                    value={form[table.key][score]}
                    onChange={(e) => onChange({ ...form, [table.key]: { ...form[table.key], [score]: e.target.value } })}
                    style={{ width: "5rem", margin: "0 auto" }}
                  />
                )}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </Table>
    <div className="text-muted small mb-3">ما بعد حد درجة 2 يأخذ درجة 1.</div>
    <div className="row g-2">
      {NUMBERS.map((n) => (
        <div className="col-md-6 col-lg-4" key={n.key}>
          {readOnly ? (
            <div className="small">
              <span className="text-muted">{n.label}: </span>
              <span className="fw-semibold">{form[n.key]}</span>
            </div>
          ) : (
            <>
              <Form.Label htmlFor={`r-${n.key}`} className="small mb-1">
                {n.label}
              </Form.Label>
              <Form.Control
                id={`r-${n.key}`}
                type="number"
                min={1}
                value={form[n.key]}
                onChange={(e) => onChange({ ...form, [n.key]: e.target.value })}
                isInvalid={Boolean(errorUnder(errors, `rules.${n.key}`))}
              />
              {errorUnder(errors, `rules.${n.key}`) && <div className="text-danger small mt-1">{errorUnder(errors, `rules.${n.key}`)}</div>}
            </>
          )}
        </div>
      ))}
    </div>
  </>
);

const RulesModal = ({ mode, version, latest, onClose, onSaved }) => {
  const [form, setForm] = useState(rulesToForm());
  const [quarter, setQuarter] = useState({ year: "", quarter: "" });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(rulesToForm((version ?? latest)?.rules));
    setQuarter({ year: "", quarter: "" });
    setErrors({});
  }, [mode, version, latest]);

  const save = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const response =
        mode === "add"
          ? await api.post("/performance/rules", { year: Number(quarter.year), quarter: Number(quarter.quarter), rules: rulesPayload(form) })
          : await api.patch(`/performance/rules/${version.id}`, { rules: rulesPayload(form) });
      toastNotify(response.data.message, "success");
      onSaved();
    } catch (err) {
      const parsed = parseApiError(err);
      setErrors(parsed.errors || { _general: [parsed.message] });
    } finally {
      setSaving(false);
    }
  };

  // The server names a table's fault under `rules.absences…`; the table reads it by its own key.
  const tableErrors = Object.fromEntries(Object.entries(errors).map(([key, value]) => [key.replace(/^rules\./, ""), value]));

  return (
    <Modal show={Boolean(mode)} onHide={onClose} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title as="h6">{mode === "add" ? "قواعد من ربع لاحق" : `تعديل القواعد — ${version ? versionLabel(version) : ""}`}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <form onSubmit={save} className="d-flex flex-column gap-3">
          {mode === "add" && <QuarterFields year={quarter.year} quarter={quarter.quarter} onChange={(patch) => setQuarter((q) => ({ ...q, ...patch }))} errors={errors} />}
          <RulesTable form={form} onChange={setForm} errors={{ ...errors, ...tableErrors }} />
          {errors._general && <Alert variant="danger" className="mb-0 py-2">{errors._general[0]}</Alert>}
          <div className="d-flex gap-2">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <Spinner animation="border" size="sm" /> : "حفظ"}
            </button>
            <button type="button" className="btn btn-light" onClick={onClose} disabled={saving}>
              إلغاء
            </button>
          </div>
        </form>
      </Modal.Body>
    </Modal>
  );
};

const Rules = () => {
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [errorStatus, setErrorStatus] = useState(null);
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true);
    try {
      const response = await api.get("/performance/rules");
      if (mine !== seq.current) return;
      setVersions(response.data.data || []);
      setError(null);
    } catch (err) {
      if (mine !== seq.current) return;
      const parsed = parseApiError(err);
      setError(parsed.message);
      setErrorStatus(parsed.status);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (version) => {
    if (!(await confirmDestructive({ action: "حذف القواعد", subject: versionLabel(version) }))) return;
    setBusy(true);
    try {
      const response = await api.delete(`/performance/rules/${version.id}`);
      toastNotify(response.data.message, "success");
      await load();
    } catch (err) {
      toastNotify(parseApiError(err).message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>قواعد التقييم</title>
      </Helmet>
      <PageHeader homepage="القواعد" activepage="تقييم الأداء" page="القواعد">
        <button type="button" className="btn btn-primary" onClick={() => setOpen({ mode: "add" })}>
          قواعد من ربع لاحق
        </button>
      </PageHeader>
      <div className="card custom-card">
        <div className="card-body">
          <StatePanel loading={loading} error={error} onRetry={[403, 404].includes(errorStatus) ? undefined : load}>
            <VersionList
              versions={versions}
              busy={busy}
              renderValues={(version) => <RulesTable form={rulesToForm(version.rules)} readOnly />}
              onAdd={() => setOpen({ mode: "add" })}
              onEdit={(version) => setOpen({ mode: "edit", version })}
              onDelete={remove}
            />
          </StatePanel>
        </div>
      </div>
      <RulesModal
        mode={open?.mode}
        version={open?.version}
        latest={versions[0]}
        onClose={() => setOpen(null)}
        onSaved={() => {
          setOpen(null);
          load();
        }}
      />
    </>
  );
};

export default Rules;
