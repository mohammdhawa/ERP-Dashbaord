import { Form } from "react-bootstrap";
import { useNavigate, useParams } from "react-router-dom";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { FieldError } from "../tasks/ActModal";
import TaskFields from "../tasks/TaskFields";
import TaskFormPage from "../tasks/TaskFormPage";
import { emptyTaskForm } from "../tasks/taskPayload";
import { useRecord } from "../tasks/useRecord";
import { planTaskProblems, toPlanTaskForm } from "./planView";

const PlanTaskForm = ({ plan }) => {
  const navigate = useNavigate();
  const url = `/performance/plans/${plan.id}`;
  return (
    <TaskFormPage
      title="إضافة مهمة إلى الخطة"
      section="خطط التحسين"
      // Whom it is for keeps them out of its own collaborators; it is not sent.
      initial={() => ({ ...emptyTaskForm(), assigneeId: plan.employee.id })}
      problems={(form) => planTaskProblems(form, plan)}
      send={(form) => api.post(`${url}/tasks`, toPlanTaskForm(form), { headers: { "Content-Type": "multipart/form-data" } })}
      onDone={() => navigate(`${import.meta.env.BASE_URL}performance/plans/${plan.id}`, { replace: true })}
      submitLabel="إسناد المهمة"
    >
      {({ form, onChange, errors, saving }) => (
        <>
          <TaskFields form={form} onChange={onChange} errors={errors} disabled={saving} fixedAssignee={plan.employee} />
          <div>
            <Form.Label htmlFor="task-due">الموعد *</Form.Label>
            <Form.Control
              id="task-due"
              type="date"
              max={plan.ends_on}
              value={form.dueDate}
              onChange={(e) => onChange({ dueDate: e.target.value })}
              isInvalid={!!errors.due_date}
              disabled={saving}
            />
            <Form.Text>
              ضمن مدة الخطة: حتى <span dir="ltr">{plan.ends_on}</span>.
            </Form.Text>
            <FieldError>{errors.due_date}</FieldError>
          </div>
        </>
      )}
    </TaskFormPage>
  );
};

// A plan's task (API doc §23.14): the tasks screens' form, for the plan's
// employee, due before the plan ends. The plan says who may add one.
const PlanTask = () => {
  const { id } = useParams();
  const { record: plan, loading, error, onRetry } = useRecord(`/performance/plans/${id}`);
  if (!plan) return <StatePanel loading={loading} error={error} onRetry={onRetry} />;
  return plan.can_add_task ? <PlanTaskForm plan={plan} /> : <StatePanel error="لا يمكنك إضافة مهمة إلى هذه الخطة." />;
};

export default PlanTask;
