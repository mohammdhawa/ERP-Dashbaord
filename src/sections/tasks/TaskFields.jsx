import { Form } from "react-bootstrap";
import { TASK_FILE_ACCEPT, TASK_PRIORITY_OPTIONS } from "../../data/taskEnums";
import AttachmentsInput from "../documents/AttachmentsInput";
import { FieldError } from "./ActModal";
import AssigneePicker from "./AssigneePicker";
import CollaboratorPicker from "./CollaboratorPicker";
import { withAssignee } from "./taskPayload";
import { personName } from "./taskView";

// What a task and a recurring one are made of. `onChange(patch)` merges into
// the form; `errors` is keyed by the server's field names. `lockedAssignee`,
// on editing a series, shows who does it and takes no files: the assignee
// never changes, and the files have their own place on the series' page.
// `fixedAssignee` only says whom the task is for (an improvement plan's).
const TaskFields = ({ form, onChange, errors, disabled, lockedAssignee = null, fixedAssignee = null }) => (
  <>
    <div>
      <Form.Label htmlFor="task-title">العنوان *</Form.Label>
      <Form.Control
        id="task-title"
        maxLength={200}
        value={form.title}
        onChange={(e) => onChange({ title: e.target.value })}
        isInvalid={!!errors.title}
        disabled={disabled}
      />
      <FieldError>{errors.title}</FieldError>
    </div>
    <div>
      <Form.Label htmlFor="task-description">الوصف</Form.Label>
      <Form.Control
        id="task-description"
        as="textarea"
        maxLength={5000}
        style={{ height: "8rem" }}
        value={form.description}
        onChange={(e) => onChange({ description: e.target.value })}
        isInvalid={!!errors.description}
        disabled={disabled}
      />
      <FieldError>{errors.description}</FieldError>
    </div>
    <div>
      <Form.Label htmlFor="task-assignee">المنفّذ{lockedAssignee || fixedAssignee ? "" : " *"}</Form.Label>
      {fixedAssignee ? (
        <Form.Control id="task-assignee" value={personName(fixedAssignee)} disabled readOnly />
      ) : lockedAssignee ? (
        <>
          <Form.Control id="task-assignee" value={personName(lockedAssignee)} disabled readOnly />
          <Form.Text>لا يتغير المنفّذ؛ أوقف التكرار وأنشئ غيره.</Form.Text>
        </>
      ) : (
        <AssigneePicker
          inputId="task-assignee"
          value={form.assigneeId}
          onChange={(id) => onChange(withAssignee(form, id))}
          isDisabled={disabled}
        />
      )}
      <FieldError>{errors.assignee_id}</FieldError>
    </div>
    <div>
      <Form.Label htmlFor="task-priority">الأولوية</Form.Label>
      <Form.Select
        id="task-priority"
        value={form.priority}
        onChange={(e) => onChange({ priority: e.target.value })}
        isInvalid={!!errors.priority}
        disabled={disabled}
      >
        {TASK_PRIORITY_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Form.Select>
      <FieldError>{errors.priority}</FieldError>
    </div>
    <div>
      <Form.Label htmlFor="task-collaborators">المتعاونون</Form.Label>
      <CollaboratorPicker
        inputId="task-collaborators"
        value={form.collaborators}
        onChange={(collaborators) => onChange({ collaborators })}
        excludeIds={form.assigneeId === "" ? [] : [form.assigneeId]}
        isDisabled={disabled}
      />
      <Form.Text>يطّلعون على المهمة ويعلّقون عليها.</Form.Text>
      <FieldError>{errors.collaborator_ids}</FieldError>
    </div>
    <Form.Check
      type="switch"
      id="task-requires"
      label="يتطلب إرفاق ملف عند الرفع"
      checked={form.requiresAttachment}
      onChange={(e) => onChange({ requiresAttachment: e.target.checked })}
      disabled={disabled}
    />
    {!lockedAssignee && (
      <div>
        <Form.Label htmlFor="task-files">المرفقات</Form.Label>
        <AttachmentsInput
          id="task-files"
          value={form.files}
          onChange={(files) => onChange({ files })}
          accept={TASK_FILE_ACCEPT}
          error={errors.attachments}
          disabled={disabled}
        />
      </div>
    )}
  </>
);

export default TaskFields;
