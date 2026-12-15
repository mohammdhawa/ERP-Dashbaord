import { useState } from "react";
import { Form, Spinner } from "react-bootstrap";
import api from "../../redux/api";
import { confirmDestructive } from "../../utils";
import { FieldError } from "./ActModal";
import CollaboratorPicker from "./CollaboratorPicker";
import { refusalText } from "./taskActs";
import { personName } from "./taskView";

// Who follows the task (§22.5). The assigner adds and removes while it is open
// (`can_manage_collaborators`); `act` is the page's, which redraws the task.
const TaskCollaborators = ({ task, act }) => {
  const [chosen, setChosen] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const manages = task.abilities.can_manage_collaborators === true;
  const people = task.collaborators ?? [];

  if (!manages && people.length === 0) return null;

  const run = async (request, options) => {
    setError(null);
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
    const done = await run(
      () => api.post(`/tasks/${task.id}/collaborators`, { employee_ids: chosen.map((p) => p.id) }),
      { inModal: true }
    );
    if (done) setChosen([]);
  };

  const remove = async (person) => {
    const ok = await confirmDestructive({
      action: "إزالة المتعاون",
      subject: person.full_name,
      text: "لن يطّلع على المهمة بعد الآن.",
      confirmButtonText: "إزالة",
    });
    if (ok) await run(() => api.delete(`/tasks/${task.id}/collaborators/${person.id}`));
  };

  return (
    <div>
      <h6 className="mb-2">المتعاونون</h6>
      {people.length === 0 && <p className="text-muted small mb-2">لا يوجد متعاونون.</p>}
      <ul className="list-unstyled d-flex flex-column gap-1 mb-2">
        {people.map((person) => (
          <li key={person.id} className="d-flex align-items-center gap-2">
            <span>{personName(person)}</span>
            {manages && (
              <button
                type="button"
                className="btn btn-link btn-sm p-0 ms-auto text-danger"
                aria-label={`إزالة: ${personName(person)}`}
                onClick={() => remove(person)}
                disabled={saving}
              >
                إزالة
              </button>
            )}
          </li>
        ))}
      </ul>
      {manages && (
        <div>
          <Form.Label htmlFor="task-collaborators" className="visually-hidden">
            إضافة متعاونين
          </Form.Label>
          <CollaboratorPicker
            inputId="task-collaborators"
            value={chosen}
            onChange={(next) => {
              setChosen(next);
              setError(null);
            }}
            isDisabled={saving}
            excludeIds={[task.assignee?.id, ...people.map((p) => p.id)].filter(Boolean)}
          />
          <FieldError>{error}</FieldError>
          {chosen.length > 0 && (
            <button type="button" className="btn btn-outline-primary btn-sm mt-2" onClick={add} disabled={saving}>
              {saving ? <Spinner animation="border" size="sm" /> : "إضافة"}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default TaskCollaborators;
