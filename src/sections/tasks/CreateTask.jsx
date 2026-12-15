import { Form } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import api from "../../redux/api";
import { FieldError } from "./ActModal";
import TaskFields from "./TaskFields";
import TaskFormPage, { ManagersOnly } from "./TaskFormPage";
import { emptyTaskForm, taskProblems, toTaskForm } from "./taskPayload";

// إسناد مهمة (§22.3): a unit's manager gives a task to someone of it.
const CreateTask = () => {
  const navigate = useNavigate();

  return (
    <ManagersOnly>
      <TaskFormPage
        title="إسناد مهمة"
        initial={emptyTaskForm}
        problems={taskProblems}
        send={(form) =>
          api.post("/tasks", toTaskForm(form), { headers: { "Content-Type": "multipart/form-data" } })
        }
        onDone={(response) => navigate(`${import.meta.env.BASE_URL}tasks/${response.data.data.id}`, { replace: true })}
        submitLabel="إسناد المهمة"
      >
        {({ form, onChange, errors, saving }) => (
          <>
            <TaskFields form={form} onChange={onChange} errors={errors} disabled={saving} />
            <div>
              <Form.Label htmlFor="task-due">الموعد *</Form.Label>
              <Form.Control
                id="task-due"
                type="date"
                value={form.dueDate}
                onChange={(e) => onChange({ dueDate: e.target.value })}
                isInvalid={!!errors.due_date}
                disabled={saving}
              />
              <Form.Text>إن وافق عطلة أو إجازة للمنفّذ قُبل الرفع حتى أول يوم عمل بعده.</Form.Text>
              <FieldError>{errors.due_date}</FieldError>
            </div>
          </>
        )}
      </TaskFormPage>
    </ManagersOnly>
  );
};

export default CreateTask;
