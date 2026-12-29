import { useNavigate, useParams } from "react-router-dom";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import ScheduleFields from "./ScheduleFields";
import TaskFields from "./TaskFields";
import TaskFormPage, { ManagersOnly } from "./TaskFormPage";
import { emptySeriesForm, fromSeries, seriesPatch, seriesProblems, toSeriesForm } from "./seriesPayload";
import { useRecord } from "./useRecord";

const base = import.meta.env.BASE_URL;

// A recurring task set up (§22.11).
export const CreateSeries = () => {
  const navigate = useNavigate();

  return (
    <ManagersOnly>
      <TaskFormPage
        title="مهمة متكررة جديدة"
        initial={emptySeriesForm}
        problems={seriesProblems}
        send={(form) =>
          api.post("/tasks/series", toSeriesForm(form), { headers: { "Content-Type": "multipart/form-data" } })
        }
        onDone={(response) => navigate(`${base}tasks/series/${response.data.data.id}`, { replace: true })}
        submitLabel="إنشاء المهمة المتكررة"
      >
        {({ form, onChange, errors, saving }) => (
          <>
            <TaskFields form={form} onChange={onChange} errors={errors} disabled={saving} />
            <ScheduleFields form={form} onChange={onChange} errors={errors} disabled={saving} />
          </>
        )}
      </TaskFormPage>
    </ManagersOnly>
  );
};

const EditScreen = ({ id }) => {
  const navigate = useNavigate();
  const { record: series, loading, error, onRetry } = useRecord(`/tasks/series/${id}`);

  if (!series) return <StatePanel loading={loading} error={error} onRetry={onRetry} />;
  if (!series.abilities.can_edit) {
    return <StatePanel error={series.state === "stopped" ? "هذا التكرار متوقف." : "لا يعدّل المهمة المتكررة إلا من أسندها."} />;
  }

  return (
    <TaskFormPage
      title="تعديل المهمة المتكررة"
      initial={() => fromSeries(series)}
      problems={seriesProblems}
      send={async (form) => {
        const patch = seriesPatch(series, form);
        return Object.keys(patch).length > 0 ? api.patch(`/tasks/series/${id}`, patch) : undefined;
      }}
      onDone={() => navigate(`${base}tasks/series/${id}`, { replace: true })}
      submitLabel="حفظ"
    >
      {({ form, onChange, errors, saving }) => (
        <>
          <p className="text-muted mb-0">يسري التعديل على المهام التي لم تُنشأ بعد، وتبقى المُنشأة كما هي.</p>
          <TaskFields form={form} onChange={onChange} errors={errors} disabled={saving} lockedAssignee={series.assignee} />
          <ScheduleFields form={form} onChange={onChange} errors={errors} disabled={saving} editing />
        </>
      )}
    </TaskFormPage>
  );
};

export const EditSeries = () => {
  const { id } = useParams();
  return <EditScreen key={id} id={id} />;
};
