import { useState } from "react";
import { Form } from "react-bootstrap";
import api from "../../../redux/api";
import { confirmDiscardChanges, toastNotify } from "../../../utils";
import { parseApiError } from "../../../utils/apiHelpers";
import { todayInDamascus } from "../../attendance/recordFilters";
import { useReport } from "../../performance/useReport";
import ActModal, { FieldError } from "../../tasks/ActModal";
import PaperFields from "./PaperFields";
import { ACCEPT, emptyForm, formFrom, formProblems, toFormData, toJson } from "./paperForm";

// The client sends JSON unless told, and a file would arrive as nothing.
const MULTIPART = { headers: { "Content-Type": "multipart/form-data" } };

const MODES = {
  add: { title: "إضافة ورقة", submit: "إضافة" },
  edit: { title: "تعديل بيانات الورقة", submit: "حفظ" },
  replace: { title: "استبدال ورقة", submit: "استبدال" },
};

// The new copy keeps the name and the issuer; its dates are its own.
const startOf = (mode, row, types) => {
  if (mode === "add") return emptyForm();
  if (mode === "edit") return formFrom(row, types);
  return { ...formFrom({ ...row, issued_at: null, expires_at: null }, types), replaces_id: String(row.id) };
};

// Adds, corrects or replaces one paper on an employee's record (API doc §8.6).
// Mount it only while open. A replacement of a one-copy type is the server's
// own doing, and the id sent with it is ignored there.
const PaperFormModal = ({ employeeId, mode, row, types, onDone, onHide }) => {
  const [start] = useState(() => startOf(mode, row, types));
  const [form, setForm] = useState(start);
  const path = `/hr/employees/${employeeId}/filed-documents`;
  const current = useReport(path, { per_page: 100 }, { enabled: mode === "add" });
  const editing = mode === "edit";

  const close = async () => {
    const dirty = Object.keys(start).some((key) => form[key] !== start[key]);
    if (!dirty || (await confirmDiscardChanges())) onHide();
  };

  const submit = async () => {
    try {
      const response = editing ? await api.patch(`${path}/${row.id}`, toJson(form)) : await api.post(path, toFormData(form), MULTIPART);
      toastNotify(response.data.message, "success");
      onDone();
    } catch (err) {
      const parsed = parseApiError(err);
      // Removed meanwhile: there is nothing left here to correct.
      if (![404, 409].includes(parsed.status)) throw parsed;
      toastNotify(parsed.message, "error");
      onDone();
    }
  };

  return (
    <ActModal
      title={MODES[mode].title}
      submitLabel={MODES[mode].submit}
      problems={() => formProblems(form, types, { needsFile: !editing, today: todayInDamascus() })}
      onSubmit={submit}
      onHide={close}
    >
      {({ errors, saving }) => (
        <>
          {mode === "replace" && (
            <p className="small text-muted mb-0">ستصبح «{row.title}» نسخة سابقة، وتحلّ الجديدة محلها.</p>
          )}
          {!editing && (
            <div>
              <Form.Label htmlFor="paper-file">الملف *</Form.Label>
              <Form.Control
                id="paper-file"
                type="file"
                accept={ACCEPT}
                onChange={(e) => setForm({ ...form, file: e.target.files[0] ?? null })}
                disabled={saving}
                isInvalid={Boolean(errors.file)}
              />
              <Form.Text>PDF أو صورة (JPG أو PNG)، حتى 10 ميغابايت.</Form.Text>
              <FieldError>{errors.file}</FieldError>
            </div>
          )}
          <PaperFields
            form={form}
            onChange={setForm}
            types={types}
            errors={errors}
            lockType={mode === "replace"}
            replacing={mode === "add"}
            current={current.data}
            disabled={saving}
          />
          <p className="small text-muted mb-0">
            {editing ? "لتغيير الملف استبدل الورقة." : "ستظهر هذه الورقة للموظف في التطبيق."}
          </p>
        </>
      )}
    </ActModal>
  );
};

export default PaperFormModal;
