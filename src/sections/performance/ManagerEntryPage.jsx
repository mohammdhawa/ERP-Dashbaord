import { useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Alert, Badge, Card, Form, Spinner } from "react-bootstrap";
import { useSelector } from "react-redux";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Swal from "sweetalert2";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { toastNotify } from "../../utils";
import { parseApiError } from "../../utils/apiHelpers";
import { leavingLinkHref } from "../documents/leavingLink";
import CriterionRow from "./CriterionRow";
import NoteFormModal from "./NoteFormModal";
import NoteList from "./NoteList";
import { noteSpan } from "./notePayload";
import { refusalText } from "../tasks/taskActs";
import {
  hrGridAddress,
  afterSave,
  afterSubmitRefused,
  confirm,
  draftBody,
  editScore,
  editTraining,
  isDirty,
  partState,
  readOnly,
  refusalPlan,
  restoreDraft,
  submitPlan,
} from "./managerPart";

const BASE = import.meta.env.BASE_URL;

// What is typed and not saved, kept in this tab for this account: Back, a
// header notification or a reload leave without passing the page's question.
// Nothing is sent: only «حفظ المسودة» saves. Storage may be off; then nothing is kept.
const unsaved = {
  read: (key) => {
    try {
      return JSON.parse(window.sessionStorage.getItem(key));
    } catch {
      return null;
    }
  },
  write: (key, body) => {
    try {
      window.sessionStorage.setItem(key, JSON.stringify(body));
    } catch {
      // Full or off.
    }
  },
  drop: (key) => {
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      // Off.
    }
  },
};

const ask = async (title, text, confirmButtonText) =>
  (
    await Swal.fire({
      title,
      text,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText,
      cancelButtonText: "تراجع",
      reverseButtons: true,
      customClass: { confirmButton: "btn btn-primary me-2", cancelButton: "btn btn-light me-2" },
      buttonsStyling: false,
    })
  ).isConfirmed;

// إدخال المدير (API doc §23.7; design §5.2): one person's manager part. Saved
// only on «حفظ المسودة» (the owner's choice); «رفع التقييم» saves first. The
// form shows only when the server says the reader may enter it.
const EntryPage = ({ id }) => {
  const { user } = useSelector((s) => s.auth);
  const keep = `performance.entry.${user?.id ?? "-"}.${id}`;
  const location = useLocation();
  const navigate = useNavigate();
  const passedUp = Boolean(location.state?.passedUp);
  const [part, setPart] = useState(null);
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [noting, setNoting] = useState(false);
  const [offered, setOffered] = useState(null);
  const kept = useRef(false);
  const seq = useRef(0);
  const path = `/performance/evaluations/${id}/parts/manager`;

  const read = useCallback(async () => {
    const response = await api.get(path);
    return response.data.data;
  }, [path]);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true);
    try {
      const fresh = await read();
      if (mine !== seq.current) return;
      setPart(fresh);
      setState(partState(fresh));
      setOffered(readOnly(fresh) ? null : restoreDraft(partState(fresh), unsaved.read(keep)));
      setError(null);
    } catch (err) {
      if (mine !== seq.current) return;
      const parsed = parseApiError(err);
      // Not the reader's manager part: a returned HR part is entered on HR's grid.
      if (parsed.status === 403) {
        const hr = await api.get(`/performance/evaluations/${id}/parts/hr`).then((r) => r.data.data).catch(() => null);
        if (mine !== seq.current) return;
        if (hr) {
          navigate(`${BASE}${hrGridAddress(hr)}`, { replace: true });
          return;
        }
      }
      setError(parsed.message);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [read, id, navigate, keep]);

  useEffect(() => {
    load();
  }, [load]);

  const dirty = state ? isDirty(state) : false;

  useEffect(() => {
    if (dirty) {
      unsaved.write(keep, draftBody(state));
      kept.current = true;
    } else if (kept.current) {
      unsaved.drop(keep);
      kept.current = false;
    }
  }, [dirty, state, keep]);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    if (!dirty) return undefined;
    const guard = (event) => {
      const href = leavingLinkHref(event, event.target?.closest?.("a"), window.location);
      if (!href) return;
      event.preventDefault();
      event.stopPropagation();
      ask("لم تُحفظ التعديلات. هل تغادر؟", "ما لم يُحفظ يضيع.", "مغادرة").then((ok) => {
        if (!ok) return;
        unsaved.drop(keep);
        navigate(href);
      });
    };
    document.addEventListener("click", guard, true);
    return () => document.removeEventListener("click", guard, true);
  }, [dirty, navigate, keep]);

  // The part moved on: draw it as it is now. What was typed stays kept in the
  // tab, and is offered again if the part comes back.
  const reread = async (parsed) => {
    toastNotify(refusalText(parsed), "error");
    kept.current = false;
    await load();
  };

  // Sends what changed; true when nothing is left unsaved.
  const save = async () => {
    const body = draftBody(state);
    if (!body) return true;
    try {
      const response = await api.put(path, body);
      setPart(response.data.data);
      setState((current) => afterSave(current, response.data.data));
      toastNotify(response.data.message, "success");
      return true;
    } catch (err) {
      const parsed = parseApiError(err);
      const plan = refusalPlan(parsed);
      if (plan === "reread") {
        await reread(parsed);
        return false;
      }
      if (plan === "fields") setState((current) => afterSubmitRefused(current, parsed.errors));
      toastNotify(parsed.message, "error");
      return false;
    }
  };

  const onSave = async () => {
    setBusy(true);
    await save();
    setBusy(false);
  };

  const onSubmit = async () => {
    const name = part.employee?.full_name ?? "";
    if (!(await ask("رفع التقييم؟", `يُرفع تقييم ${name}. لا يُعدَّل بعد رفعه.`, "رفع"))) return;
    setBusy(true);
    try {
      if (submitPlan(state) === "save-then-submit" && !(await save())) return;
      const response = await api.post(`${path}/submit`);
      toastNotify(response.data.message, "success");
      await load();
    } catch (err) {
      const parsed = parseApiError(err);
      const plan = refusalPlan(parsed);
      if (plan === "reread") {
        await reread(parsed);
        return;
      }
      toastNotify(parsed.message, "error");
      if (plan === "keep") return;
      // Everything was saved just before, so a re-read loses nothing, and the
      // proposals may have moved since the draft: any refusal may rest on one.
      const fresh = await read().catch(() => null);
      if (fresh) setPart(fresh);
      setState((current) => afterSubmitRefused(fresh ? partState(fresh) : current, parsed.errors));
    } finally {
      setBusy(false);
    }
  };

  const locked = part ? readOnly(part) : true;
  // 02 is whole when the part holds HR's criteria too (HR's manager's own, §23.6).
  const whole = part?.criteria.some((c) => c.criterion === 1 || c.criterion === 6);

  return (
    <>
      <Helmet>
        <title>{part?.employee?.full_name ?? "إدخال التقييم"}</title>
      </Helmet>
      <PageHeader homepage={part?.employee?.full_name ?? "إدخال التقييم"} activepage="عليّ إدخالها" page="إدخال التقييم" />
      <StatePanel loading={loading && !part} error={error} onRetry={undefined}>
        {part && state && (
          <div className="d-flex flex-column gap-3">
            <Card className="custom-card mb-0">
              <Card.Body className="d-flex flex-wrap gap-4 align-items-center">
                <div>
                  <div className="fw-semibold fs-5">{part.employee?.full_name}</div>
                  <div className="small text-muted">
                    <span dir="ltr">{part.employee?.employee_number}</span> · {part.unit?.name ?? "—"} · {part.cycle?.label}
                  </div>
                </div>
                <div>
                  <div className="text-muted small">المهلة</div>
                  <span dir="ltr">{part.due_on}</span>
                  {part.late && (
                    <Badge bg="danger-transparent" text="danger" className="ms-2">
                      متأخر
                    </Badge>
                  )}
                </div>
                {passedUp && <Badge bg="warning-transparent" text="warning">انتقل إليّ</Badge>}
                {part.submitted && (
                  <div className="small">
                    رفعه {part.submitted_by?.full_name ?? "—"} في <span dir="ltr">{part.submitted_at?.slice(0, 10)}</span>
                  </div>
                )}
              </Card.Body>
            </Card>

            {offered && !locked && (
              <Alert variant="warning" className="mb-0 d-flex flex-wrap align-items-center gap-2">
                <span>لديك تعديلات لم تُحفظ من زيارة سابقة لهذه الصفحة.</span>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  disabled={busy}
                  onClick={() => {
                    setState(offered);
                    setOffered(null);
                  }}
                >
                  استعادتها
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-light"
                  onClick={() => {
                    if (!dirty) unsaved.drop(keep);
                    setOffered(null);
                  }}
                >
                  تجاهلها
                </button>
              </Alert>
            )}

            {/* Locked while a save or a submit runs: the answer redraws the form. */}
            <fieldset disabled={busy} className="d-flex flex-column gap-3">
            <Card className="custom-card mb-0">
              <Card.Body className="py-0">
                {part.criteria.map((criterion) => (
                  <CriterionRow
                    key={criterion.criterion}
                    criterion={criterion}
                    entry={state.edited.scores[criterion.criterion]}
                    error={state.errors[criterion.criterion]}
                    readOnly={locked}
                    half={criterion.criterion === 2 && !whole}
                    onEdit={(n, patch) => setState((s) => editScore(s, n, patch))}
                    onConfirm={(n, proposed) => setState((s) => confirm(s, n, proposed))}
                  />
                ))}
              </Card.Body>
            </Card>

            <Card className="custom-card mb-0">
              <Card.Body>
                <Form.Label htmlFor="me-training" className="fw-semibold">
                  الاحتياج التدريبي
                </Form.Label>
                {locked ? (
                  <div style={{ whiteSpace: "pre-wrap" }}>{state.edited.training_need || "—"}</div>
                ) : (
                  <Form.Control
                    id="me-training"
                    as="textarea"
                    rows={2}
                    maxLength={1000}
                    value={state.edited.training_need}
                    onChange={(e) => setState((s) => editTraining(s, e.target.value))}
                  />
                )}
              </Card.Body>
            </Card>
            </fieldset>

            <Card className="custom-card mb-0">
              <Card.Header className="d-flex align-items-center">
                <Card.Title className="mb-0">ملاحظات الربع ({part.notes?.length ?? 0})</Card.Title>
                {!locked && (
                  <button type="button" className="btn btn-sm btn-outline-primary ms-auto" onClick={() => setNoting(true)}>
                    + ملاحظة
                  </button>
                )}
              </Card.Header>
              <Card.Body>
                <NoteList notes={part.notes ?? []} />
              </Card.Body>
            </Card>

            {!locked && (
              <div className="d-flex flex-wrap align-items-center gap-2">
                {dirty && <span className="text-warning me-2">غير محفوظ</span>}
                <button type="button" className="btn btn-light" disabled={busy || !dirty} onClick={onSave}>
                  حفظ المسودة
                </button>
                <button type="button" className="btn btn-primary" disabled={busy} onClick={onSubmit}>
                  {busy ? <Spinner animation="border" size="sm" /> : "رفع التقييم"}
                </button>
              </div>
            )}
          </div>
        )}
      </StatePanel>
      {noting && part && (
        <NoteFormModal
          employeeId={part.employee.id}
          span={noteSpan(part)}
          onHide={() => setNoting(false)}
          onSaved={async () => {
            setNoting(false);
            // Only the notes are refreshed: what is typed above stays.
            const fresh = await read().catch(() => null);
            if (fresh) setPart((p) => ({ ...p, notes: fresh.notes }));
          }}
        />
      )}
    </>
  );
};

// Another evaluation is another page: nothing of the one before is carried over.
const ManagerEntryPage = () => {
  const { id } = useParams();
  return <EntryPage key={id} id={id} />;
};

export default ManagerEntryPage;
