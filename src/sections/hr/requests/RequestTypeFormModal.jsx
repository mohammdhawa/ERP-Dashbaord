import { useState } from "react";
import { Form } from "react-bootstrap";
import api from "../../../redux/api";
import { confirmDiscardChanges, toastNotify } from "../../../utils";
import { parseApiError } from "../../../utils/apiHelpers";
import ActModal, { FieldError } from "../../tasks/ActModal";
import RouteEditor from "./RouteEditor";
import { startType, typeBody, typeProblems } from "./typeForm";

const ATTACHMENTS = [
  ["1", "بلا مرفقات"],
  ["2", "اختياري"],
  ["3", "مطلوب"],
];

const AsText = ({ label, children }) => (
  <div>
    <div className="text-muted fs-12 mb-1">{label}</div>
    <div className="text-break">{children}</div>
  </div>
);

// Adding a type, or editing one (design §8). A built-in one's name, approvers
// and attachment are the owner's, and stand as text.
const RequestTypeFormModal = ({ type, onDone, onHide }) => {
  const [start] = useState(() => startType(type));
  const [form, setForm] = useState(start);
  const isEdit = type !== null;
  const builtIn = type?.built_in === true;
  const kind = { isEdit, builtIn };
  const set = (patch) => setForm((now) => ({ ...now, ...patch }));

  const submit = async () => {
    const body = typeBody(form, start, kind);
    if (Object.keys(body).length === 0) {
      onHide();
      return;
    }
    try {
      const response = isEdit ? await api.patch(`/requests/types/${type.id}`, body) : await api.post("/requests/types", body);
      toastNotify(response.data.message, "success");
    } catch (err) {
      const parsed = parseApiError(err);
      if (parsed.status !== 404) throw parsed;
      toastNotify(parsed.message, "error");
    }
    onDone();
  };

  const hide = async () => {
    const same = JSON.stringify(form) === JSON.stringify(start);
    if (same || (await confirmDiscardChanges())) onHide();
  };

  return (
    <ActModal
      title={isEdit ? `تعديل نوع الطلب: ${type.name}` : "إضافة نوع طلب"}
      submitLabel={isEdit ? "حفظ" : "إضافة"}
      problems={() => typeProblems(form, kind)}
      onSubmit={submit}
      onHide={hide}
    >
      {({ errors, saving }) => (
        <>
          {builtIn ? (
            <AsText label="الاسم">{type.name}</AsText>
          ) : (
            <div>
              <Form.Label htmlFor="request-type-name">الاسم *</Form.Label>
              <Form.Control
                id="request-type-name"
                maxLength={100}
                value={form.name}
                onChange={(e) => set({ name: e.target.value })}
                isInvalid={!!errors.name}
                disabled={saving}
                autoFocus
              />
              <FieldError>{errors.name}</FieldError>
            </div>
          )}
          <div>
            <Form.Label htmlFor="request-type-description">الشرح</Form.Label>
            <Form.Control
              id="request-type-description"
              as="textarea"
              rows={3}
              maxLength={500}
              value={form.description}
              onChange={(e) => set({ description: e.target.value })}
              isInvalid={!!errors.description}
              disabled={saving}
            />
            <div className="small text-muted mt-1">يقرؤه الموظف فوق النموذج.</div>
            <FieldError>{errors.description}</FieldError>
          </div>
          {builtIn ? (
            <>
              <AsText label="من يعتمد">{form.route.map(({ label }) => label).join("، ثم ")}</AsText>
              <AsText label="المرفقات">{type.attachment.label}</AsText>
              <div className="small text-muted">لا يتغيّر في الأنواع الأساسية إلا الشرح والتفعيل.</div>
            </>
          ) : (
            <>
              <div>
                <Form.Label htmlFor="request-type-route">من يعتمد، بالترتيب *</Form.Label>
                <RouteEditor inputId="request-type-route" value={form.route} onChange={(route) => set({ route })} disabled={saving} />
                <FieldError>{errors.route}</FieldError>
              </div>
              <div>
                <Form.Label htmlFor="request-type-attachment">المرفقات</Form.Label>
                <Form.Select
                  id="request-type-attachment"
                  value={form.attachment}
                  onChange={(e) => set({ attachment: e.target.value })}
                  isInvalid={!!errors.attachment}
                  disabled={saving}
                >
                  {ATTACHMENTS.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Form.Select>
                <FieldError>{errors.attachment}</FieldError>
              </div>
            </>
          )}
          <div>
            <Form.Check
              type="switch"
              id="request-type-active"
              label="مفعَّل"
              checked={form.is_active}
              onChange={(e) => set({ is_active: e.target.checked })}
              disabled={saving}
            />
            <div className="small text-muted mt-1">المفعَّل يظهر للموظفين في التطبيق. وما أُرسل منه قبل إيقافه يبقى كما هو.</div>
            <FieldError>{errors.is_active}</FieldError>
          </div>
        </>
      )}
    </ActModal>
  );
};

export default RequestTypeFormModal;
