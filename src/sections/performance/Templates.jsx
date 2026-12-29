import { useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Alert, Badge, Card, Form, Modal, Spinner } from "react-bootstrap";
import Select from "react-select";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { confirmDestructive, toastNotify } from "../../utils";
import { parseApiError } from "../../utils/apiHelpers";
import { useResourceOptions } from "../departments/useResourceOptions";
import VersionList, { QuarterFields, errorUnder } from "./VersionList";
import WeightsFields, { WeightsLine } from "./WeightsFields";
import { versionLabel } from "./quarterVersions";
import { weightsPayload, weightsReady } from "./weights";

// أوزان المعايير (API doc §23.4): a template is a name, the job titles it is
// for, and its weights by quarter. «القالب العام» is for every title without a
// template, so it takes no titles. Every write answers with the whole template.

const jobTitleOption = (t) => ({ value: t.id, label: t.name || `مسمى #${t.id}` });

const asForm = (weights = {}) => Object.fromEntries(Object.entries(weights).map(([k, v]) => [k, String(v)]));

// One window for every write: what it shows depends on `mode`.
//   new      — name, job titles, the first version's weights
//   rename   — name, job titles
//   version  — a quarter and its weights (`template`)
//   weights  — a version's weights (`template`, `version`)
const TemplateModal = ({ mode, template, version, onClose, onSaved }) => {
  const [name, setName] = useState("");
  const [titles, setTitles] = useState([]);
  const [weights, setWeights] = useState({});
  const [quarter, setQuarter] = useState({ year: "", quarter: "" });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const jobTitles = useResourceOptions("/hr/job-titles", jobTitleOption, mode === "new" || mode === "rename");
  const isDefault = Boolean(template?.is_default);

  useEffect(() => {
    setName(template?.name ?? "");
    setTitles((template?.job_titles ?? []).map((t) => t.id));
    setWeights(asForm(version?.weights ?? template?.versions?.[0]?.weights ?? {}));
    setQuarter({ year: "", quarter: "" });
    setErrors({});
  }, [mode, template, version]);

  const withWeights = mode === "new" || mode === "version" || mode === "weights";

  const save = async (event) => {
    event.preventDefault();
    if (saving) return;
    if (withWeights && !weightsReady(weights)) {
      setErrors({ weights: ["مجموع الأوزان يجب أن يساوي 100، وكل وزن عدد صحيح من 0 إلى 100."] });
      return;
    }
    setSaving(true);
    try {
      let response;
      if (mode === "new") {
        response = await api.post("/performance/templates", { name: name.trim(), job_title_ids: titles, weights: weightsPayload(weights) });
      } else if (mode === "rename") {
        const body = { name: name.trim() };
        if (!isDefault) body.job_title_ids = titles;
        response = await api.patch(`/performance/templates/${template.id}`, body);
      } else if (mode === "version") {
        response = await api.post(`/performance/templates/${template.id}/versions`, {
          year: Number(quarter.year),
          quarter: Number(quarter.quarter),
          weights: weightsPayload(weights),
        });
      } else {
        response = await api.patch(`/performance/templates/${template.id}/versions/${version.id}`, { weights: weightsPayload(weights) });
      }
      toastNotify(response.data.message, "success");
      onSaved(response.data.data);
    } catch (err) {
      const parsed = parseApiError(err);
      setErrors(parsed.errors || { _general: [parsed.message] });
    } finally {
      setSaving(false);
    }
  };

  const titles_ = {
    new: "قالب جديد",
    rename: "تعديل القالب",
    version: "نسخة أوزان من ربع لاحق",
    weights: `تعديل الأوزان — ${version ? versionLabel(version) : ""}`,
  };

  return (
    <Modal show={Boolean(mode)} onHide={onClose} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title as="h6">{titles_[mode]}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <form onSubmit={save} className="d-flex flex-column gap-3">
          {(mode === "new" || mode === "rename") && (
            <>
              <div>
                <Form.Label htmlFor="tpl-name">الاسم *</Form.Label>
                <Form.Control id="tpl-name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} isInvalid={Boolean(errors.name)} autoFocus />
                {errors.name && <div className="text-danger small mt-1">{errors.name[0]}</div>}
              </div>
              {isDefault ? (
                <div className="text-muted small">القالب العام لكل مسمى ليس له قالب، فلا تُحدَّد له مسميات.</div>
              ) : (
                <div>
                  <Form.Label htmlFor="tpl-titles">المسميات الوظيفية</Form.Label>
                  <Select
                    inputId="tpl-titles"
                    classNamePrefix="Select2"
                    isMulti
                    options={jobTitles.options}
                    value={jobTitles.options.filter((o) => titles.includes(o.value))}
                    onChange={(chosen) => setTitles((chosen || []).map((o) => o.value))}
                    isLoading={jobTitles.loading}
                    placeholder="اختر المسميات"
                    noOptionsMessage={() => "لا مسميات"}
                    menuPosition="fixed"
                  />
                  {jobTitles.error && <div className="text-danger small mt-1">{jobTitles.error}</div>}
                  {errorUnder(errors, "job_title_ids") && <div className="text-danger small mt-1">{errorUnder(errors, "job_title_ids")}</div>}
                </div>
              )}
            </>
          )}
          {mode === "version" && <QuarterFields year={quarter.year} quarter={quarter.quarter} onChange={(patch) => setQuarter((q) => ({ ...q, ...patch }))} errors={errors} />}
          {withWeights && <WeightsFields weights={weights} onChange={setWeights} error={errorUnder(errors, "weights")} />}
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

const Templates = () => {
  const [templates, setTemplates] = useState([]);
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
      const response = await api.get("/performance/templates");
      if (mine !== seq.current) return;
      setTemplates(response.data.data || []);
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

  const replace = (template) =>
    setTemplates((all) => (all.some((t) => t.id === template.id) ? all.map((t) => (t.id === template.id ? template : t)) : [...all, template]));

  const remove = async (what, subject, request, after) => {
    if (!(await confirmDestructive({ action: what, subject }))) return;
    setBusy(true);
    try {
      const response = await request();
      toastNotify(response.data.message, "success");
      after(response.data.data);
    } catch (err) {
      toastNotify(parseApiError(err).message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>أوزان المعايير</title>
      </Helmet>
      <PageHeader homepage="الأوزان" activepage="تقييم الأداء" page="الأوزان">
        <button type="button" className="btn btn-primary" onClick={() => setOpen({ mode: "new" })}>
          قالب جديد
        </button>
      </PageHeader>
      <StatePanel loading={loading} error={error} onRetry={[403, 404].includes(errorStatus) ? undefined : load}>
        <div className="d-flex flex-column gap-3">
          {templates.map((template) => (
            <Card className="custom-card mb-0" key={template.id}>
              <Card.Header className="d-flex flex-wrap align-items-center gap-2">
                <Card.Title className="mb-0">{template.name}</Card.Title>
                {template.is_default && <Badge bg="primary-transparent" text="primary">القالب العام</Badge>}
                <div className="ms-auto d-flex gap-2">
                  <button type="button" className="btn btn-sm btn-light" onClick={() => setOpen({ mode: "rename", template })} disabled={busy}>
                    تعديل
                  </button>
                  <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setOpen({ mode: "version", template })} disabled={busy}>
                    نسخة من ربع لاحق
                  </button>
                  {!template.is_default && (
                    <button
                      type="button"
                      className="btn btn-sm btn-danger-light"
                      disabled={busy}
                      onClick={() =>
                        remove("حذف القالب", template.name, () => api.delete(`/performance/templates/${template.id}`), () =>
                          setTemplates((all) => all.filter((t) => t.id !== template.id))
                        )
                      }
                    >
                      حذف
                    </button>
                  )}
                </div>
              </Card.Header>
              <Card.Body>
                <div className="mb-3 small">
                  <span className="text-muted">المسميات: </span>
                  {template.is_default
                    ? "لكل مسمى ليس له قالب"
                    : template.job_titles?.length
                      ? template.job_titles.map((t) => t.name).join("، ")
                      : "لا مسميات بعد"}
                </div>
                <VersionList
                  versions={template.versions}
                  busy={busy}
                  renderValues={(version) => <WeightsLine weights={version.weights} />}
                  onAdd={() => setOpen({ mode: "version", template })}
                  onEdit={(version) => setOpen({ mode: "weights", template, version })}
                  onDelete={(version) =>
                    remove("حذف النسخة", versionLabel(version), () => api.delete(`/performance/templates/${template.id}/versions/${version.id}`), (data) =>
                      data?.id ? replace(data) : load()
                    )
                  }
                />
              </Card.Body>
            </Card>
          ))}
        </div>
      </StatePanel>
      <TemplateModal
        mode={open?.mode}
        template={open?.template}
        version={open?.version}
        onClose={() => setOpen(null)}
        onSaved={(template) => {
          setOpen(null);
          replace(template);
        }}
      />
    </>
  );
};

export default Templates;
