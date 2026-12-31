import { useState } from "react";
import { Form, Modal } from "react-bootstrap";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import Select from "react-select";
import { EMPLOYMENT_TYPE_OPTIONS, GRADE_OPTIONS } from "../../../data/hrEnums";
import { hasPermission } from "../../../data/permissionsCatalog";
import { invalidateUsersDirectory } from "../../../redux/actions/usersActions";
import api from "../../../redux/api";
import { confirmDiscardChanges, toastNotify } from "../../../utils";
import { parseApiError } from "../../../utils/apiHelpers";
import { todayInDamascus } from "../../attendance/recordFilters";
import { departmentToOption, useResourceOptions } from "../../departments/useResourceOptions";
import ActModal, { FieldError } from "../../tasks/ActModal";
import DatedText from "../contracts/DatedText";
import { returnProblems, startReturn, toReturn } from "./returnForm";

const base = import.meta.env.BASE_URL;
const jobTitleToOption = ({ id, name }) => ({ value: id, label: name });

// A list to choose from for whoever may read it; what they had, as text, for
// whoever may not.
const Choice = ({ id, label, list, value, was, onChange, isClearable, error, disabled }) => {
  const own = was && { value: was.id, label: was.name };
  return (
    <div>
      <Form.Label htmlFor={id}>{label}</Form.Label>
      {list ? (
        <Select
          inputId={id}
          classNamePrefix="Select2"
          options={list.options}
          value={value === "" ? null : list.options.find((option) => option.value === value) ?? (own?.value === value ? own : null)}
          onChange={(option) => onChange(option ? option.value : "")}
          isLoading={list.loading}
          isClearable={isClearable}
          isDisabled={disabled}
          isRtl
          placeholder="اختر"
          noOptionsMessage={() => list.error || "لا شيء"}
          menuPosition="fixed"
        />
      ) : (
        <Form.Control id={id} plaintext readOnly value={was?.name ?? "—"} />
      )}
      <FieldError>{error}</FieldError>
    </div>
  );
};

const Saved = ({ employee, returned, onHide }) => {
  const { permissions } = useSelector((state) => state.auth);
  const { account, hire_date } = returned;
  const enables = ["auth.users.view", "auth.users.update"].every((name) => hasPermission(permissions, name));
  return (
    <Modal show onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title as="h6">
          إعادة إلى العمل — <bdi>{employee.full_name}</bdi>
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="d-flex flex-column gap-3">
        <p className="mb-0">
          <DatedText>{`أُعيد إلى العمل من ${hire_date}.`}</DatedText>
        </p>
        {!account && <p className="mb-0">لا حساب له.</p>}
        {account && !account.is_active && (
          <div className="alert alert-warning text-default mb-0">
            حسابه ما زال معطّلاً حتى يُفعَّل.{" "}
            {enables ? <Link className="link-primary" to={`${base}users?search=${encodeURIComponent(employee.employee_number)}`}>فتح الحساب</Link> : "يفعّله من يدير الحسابات."}
          </div>
        )}
        <button type="button" className="btn btn-light" onClick={onHide}>
          إغلاق
        </button>
      </Modal.Body>
    </Modal>
  );
};

// Someone who left is back (design §10; API doc §8.10): the same record, with a
// second period of work. `from` is what they left. `onDone` comes once the
// window closes after a return, and after the server said there is none to make.
const ReturnToWorkModal = ({ employee, from, onDone, onHide }) => {
  const dispatch = useDispatch();
  const { permissions } = useSelector((state) => state.auth);
  const canReadUnits = hasPermission(permissions, "departments.view");
  const canReadTitles = hasPermission(permissions, "hr.job_titles.view");
  const units = useResourceOptions("/departments", departmentToOption, canReadUnits);
  const titles = useResourceOptions("/hr/job-titles", jobTitleToOption, canReadTitles);
  const [start] = useState(() => startReturn(from));
  const [form, setForm] = useState(start);
  const [returned, setReturned] = useState(null);
  const today = todayInDamascus();
  const set = (patch) => setForm((now) => ({ ...now, ...patch }));

  if (returned) return <Saved employee={employee} returned={returned} onHide={onDone} />;

  const leave = async () => {
    const dirty = Object.keys(start).some((key) => String(form[key]) !== String(start[key]));
    if (!dirty || (await confirmDiscardChanges())) onHide();
  };

  const submit = async () => {
    try {
      const response = await api.post(`/hr/employees/${employee.id}/return`, toReturn(form, start));
      toastNotify(response.data.message, "success");
      // «فتح الحساب» searches it: the account was disabled since it was read.
      dispatch(invalidateUsersDirectory());
      setReturned(response.data.data);
    } catch (err) {
      const parsed = parseApiError(err);
      if (![404, 409].includes(parsed.status)) throw parsed;
      toastNotify(parsed.message, "error");
      onDone();
    }
  };

  const plain = (key, options, label, error, disabled) => (
    <div>
      <Form.Label htmlFor={`return-${key}`}>{label}</Form.Label>
      <Form.Select id={`return-${key}`} value={form[key]} onChange={(e) => set({ [key]: e.target.value })} disabled={disabled} isInvalid={Boolean(error)}>
        <option value="">—</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Form.Select>
      <FieldError>{error}</FieldError>
    </div>
  );

  return (
    <ActModal
      title={
        <>
          إعادة إلى العمل — <bdi>{employee.full_name}</bdi>
        </>
      }
      submitLabel="إعادة إلى العمل"
      problems={() => returnProblems(form, { earliest: from.earliest, today })}
      onSubmit={submit}
      onHide={leave}
    >
      {({ errors, saving }) => (
        <>
          <div>
            <Form.Label htmlFor="return-returns_on">تاريخ العودة *</Form.Label>
            <Form.Control
              id="return-returns_on"
              type="date"
              min={from.earliest}
              max={today}
              value={form.returns_on}
              onChange={(e) => set({ returns_on: e.target.value })}
              disabled={saving}
              isInvalid={Boolean(errors.returns_on)}
            />
            <FieldError>{errors.returns_on && <DatedText>{errors.returns_on}</DatedText>}</FieldError>
            <div className="small fw-medium mt-1" role="status">
              {form.returns_on >= from.earliest && form.returns_on < today && "كل يوم عمل منذ ذلك اليوم بلا حضور يُحسب غياباً حتى يُعذر."}
            </div>
          </div>
          <Choice
            id="return-unit"
            label="الوحدة *"
            list={canReadUnits ? units : null}
            value={form.department_id}
            was={from.department}
            onChange={(department_id) => set({ department_id })}
            error={errors.department_id}
            disabled={saving}
          />
          <Choice
            id="return-title"
            label="المسمى الوظيفي"
            list={canReadTitles ? titles : null}
            value={form.job_title_id}
            was={from.job_title}
            onChange={(job_title_id) => set({ job_title_id })}
            isClearable
            error={errors.job_title_id}
            disabled={saving}
          />
          {"organizational_grade" in start && plain("organizational_grade", GRADE_OPTIONS, "الدرجة التنظيمية", errors.organizational_grade, saving)}
          {plain("employment_type", EMPLOYMENT_TYPE_OPTIONS, "نوع التوظيف", errors.employment_type, saving)}
          {/* Refused for a grade whose field is not shown. */}
          {!("organizational_grade" in start) && <FieldError>{errors.organizational_grade}</FieldError>}
          <p className="small text-muted mb-0">
            {from.schedule ? `يعود إلى دوامه: ${from.schedule.name}.` : "يعود إلى دوام الشركة المعتاد."} ولا تعود إليه وحدة كان يديرها.
            {from.account && " ويبقى حسابه معطّلاً حتى يُفعَّل."}
          </p>
        </>
      )}
    </ActModal>
  );
};

export default ReturnToWorkModal;
