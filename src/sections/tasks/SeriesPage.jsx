import { Fragment, useCallback, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Col, Row, Spinner } from "react-bootstrap";
import { Link, useParams } from "react-router-dom";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { MAX_TASK_FILES, SERIES_STATE_OPTIONS, TASK_FILE_ACCEPT } from "../../data/taskEnums";
import { confirmDestructive } from "../../utils";
import AttachmentsInput from "../documents/AttachmentsInput";
import { formatAbsolute } from "../system/auditFormat";
import TaskFiles from "./TaskFiles";
import TaskTable from "./TaskTable";
import { scheduleText } from "./seriesPayload";
import { appendFiles, fileProblems, refusalText } from "./taskActs";
import { PriorityBadge, taskRowColumns } from "./taskRowColumns";
import { personName } from "./taskView";
import { useRecord } from "./useRecord";

const base = import.meta.env.BASE_URL;
const STATE_BADGE = {
  active: "bg-success-transparent",
  stopped: "bg-danger-transparent",
  ended: "bg-secondary-transparent",
};
const typed = { whiteSpace: "pre-wrap", overflowWrap: "anywhere" };
const OCCURRENCES = [
  { value: "open", label: "المفتوحة" },
  { value: "closed", label: "المنتهية" },
];
const occurrenceColumns = taskRowColumns("assigned");
const occurrencePath = (row) => `tasks/${row.id}`;

export const SeriesState = ({ state }) => (
  <span className={`badge ${STATE_BADGE[state] || "bg-light text-muted"}`}>
    {SERIES_STATE_OPTIONS.find((o) => o.value === state)?.label ?? state}
  </span>
);

const Fact = ({ label, children }) => (
  <Col sm={6} lg={4}>
    <div className="text-muted small">{label}</div>
    <div>{children}</div>
  </Col>
);

// Files on the series are shown on every occurrence, so removing one takes it
// from those already made.
const SeriesFiles = ({ series, act }) => {
  const [files, setFiles] = useState([]);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const canEdit = series.abilities.can_edit === true;
  const existing = series.attachments ?? [];

  if (!canEdit && existing.length === 0) return null;

  const run = async (request, options) => {
    setSaving(true);
    try {
      return await act(request, options);
    } catch (refused) {
      setError(refusalText(refused));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const add = async () => {
    const wrong = fileProblems(files) || (existing.length + files.length > MAX_TASK_FILES ? "لا تزيد المرفقات على 10." : null);
    setError(wrong);
    if (wrong) return;
    const done = await run(
      () =>
        api.post(`/tasks/series/${series.id}/attachments`, appendFiles(new FormData(), files), {
          headers: { "Content-Type": "multipart/form-data" },
        }),
      { inModal: true }
    );
    if (done) setFiles([]);
  };

  const remove = async (file) => {
    const ok = await confirmDestructive({
      action: "حذف المرفق",
      subject: file.original_name,
      text: "يُزال من كل مهام هذا التكرار، ومنها المُنشأة.",
    });
    if (ok) await run(() => api.delete(`/tasks/series/${series.id}/attachments/${file.id}`));
  };

  return (
    <div>
      <h6 className="mb-2">المرفقات</h6>
      <TaskFiles files={existing} onRemove={canEdit ? remove : undefined} disabled={saving} />
      {canEdit && existing.length < MAX_TASK_FILES && (
        <div className="mt-2">
          <label htmlFor="series-files" className="visually-hidden">
            إضافة مرفقات
          </label>
          <AttachmentsInput
            id="series-files"
            value={files}
            onChange={(next) => {
              setFiles(next);
              setError(null);
            }}
            max={MAX_TASK_FILES - existing.length}
            accept={TASK_FILE_ACCEPT}
            error={error}
            disabled={saving}
          />
          {files.length > 0 && (
            <button type="button" className="btn btn-outline-primary btn-sm mt-2" onClick={add} disabled={saving}>
              {saving ? <Spinner animation="border" size="sm" /> : "رفع المرفقات"}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

// The tasks it has made: the open ones by due date, the finished ones latest
// first, as the server orders them (§22.2).
const Occurrences = ({ seriesId }) => {
  const [state, setState] = useState("open");
  const [page, setPage] = useState(1);
  const query = useCallback((p, perPage) => ({ series_id: seriesId, state, page: p, per_page: perPage }), [seriesId, state]);

  return (
    <Card className="custom-card">
      <Card.Body>
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h6 className="mb-0">المهام المُنشأة</h6>
          <div className="btn-group" role="group" aria-label="المهام المُنشأة">
            {OCCURRENCES.map((o) => (
              <button
                key={o.value}
                type="button"
                className={`btn btn-sm ${state === o.value ? "btn-primary" : "btn-outline-primary"}`}
                aria-pressed={state === o.value}
                onClick={() => {
                  setPage(1);
                  setState(o.value);
                }}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
        <TaskTable
          query={query}
          columns={occurrenceColumns}
          rowPath={occurrencePath}
          page={page}
          onPage={setPage}
          from={`tasks/series/${seriesId}`}
        />
      </Card.Body>
    </Card>
  );
};

const SeriesScreen = ({ id }) => {
  const { record: series, loading, error, onRetry, busy, act } = useRecord(`/tasks/series/${id}`);
  const title = series?.title || "مهمة متكررة";

  const stop = async () => {
    const ok = await confirmDestructive({
      action: "إيقاف المهمة المتكررة",
      subject: series.title,
      text: "لن تُنشأ مهام جديدة، وتبقى المهام المُنشأة كما هي.",
      confirmButtonText: "إيقاف",
    });
    if (ok) act(() => api.post(`/tasks/series/${id}/stop`));
  };

  return (
    <Fragment>
      <Helmet>
        <title>{`الراقي ERP | ${title}`}</title>
      </Helmet>
      <PageHeader homepage="المهام المتكررة" activepage="المهام المتكررة" homepage_link={`${base}tasks/series`} page={title} />

      <StatePanel loading={loading} error={error} onRetry={onRetry}>
        {series && (
          <>
            <Card className="custom-card">
              <Card.Body className="d-flex flex-column gap-3">
                <div className="d-flex align-items-start justify-content-between gap-2">
                  <h5 className="mb-0 text-break">{series.title}</h5>
                  <SeriesState state={series.state} />
                </div>

                {series.state === "stopped" && (
                  <div className="alert alert-secondary mb-0">
                    توقف التكرار في <span dir="ltr">{formatAbsolute(series.stopped_at)}</span>
                    {series.stop_reason && `: ${series.stop_reason.label}`}
                    {!series.stop_reason && series.stopped_by && `، أوقفه ${personName(series.stopped_by)}`}
                  </div>
                )}

                {(series.abilities.can_edit || series.abilities.can_stop) && (
                  <div className="d-flex flex-wrap gap-2">
                    {series.abilities.can_edit && (
                      <Link to={`${base}tasks/series/${id}/edit`} className="btn btn-light">
                        تعديل
                      </Link>
                    )}
                    {series.abilities.can_stop && (
                      <button type="button" className="btn btn-outline-danger" disabled={busy} onClick={stop}>
                        إيقاف
                      </button>
                    )}
                  </div>
                )}

                <Row className="g-3">
                  <Fact label="التكرار">{scheduleText(series)}</Fact>
                  <Fact label="الموعد القادم">{series.next_due ? <span dir="ltr">{series.next_due}</span> : "—"}</Fact>
                  <Fact label="المدة">
                    من <span dir="ltr">{series.starts_on}</span>{" "}
                    {series.ends_on ? (
                      <>
                        إلى <span dir="ltr">{series.ends_on}</span>
                      </>
                    ) : (
                      "بلا نهاية"
                    )}
                  </Fact>
                  <Fact label="المنفّذ">{personName(series.assignee)}</Fact>
                  <Fact label="المُسند">{personName(series.assigner)}</Fact>
                  <Fact label="الوحدة">{series.department?.name ?? "—"}</Fact>
                  <Fact label="الأولوية">
                    <PriorityBadge priority={series.priority} always />
                  </Fact>
                  <Fact label="مرفق عند الرفع">{series.requires_attachment ? "مطلوب" : "غير مطلوب"}</Fact>
                  <Fact label="المتعاونون">
                    {series.collaborators?.length ? series.collaborators.map(personName).join("، ") : "—"}
                  </Fact>
                </Row>

                {series.description && (
                  <div>
                    <h6 className="mb-2">الوصف</h6>
                    <p className="mb-0" style={typed}>
                      {series.description}
                    </p>
                  </div>
                )}

                <SeriesFiles series={series} act={act} />
              </Card.Body>
            </Card>
            <Occurrences seriesId={series.id} />
          </>
        )}
      </StatePanel>
    </Fragment>
  );
};

const SeriesPage = () => {
  const { id } = useParams();
  return <SeriesScreen key={id} id={id} />;
};

export default SeriesPage;
