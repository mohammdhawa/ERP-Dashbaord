import { useEffect, useRef, useState } from "react";
import { Modal } from "react-bootstrap";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import StatePanel from "../../../components/StatePanel";
import { loadDocumentAbilities } from "../../../redux/actions/documentAbilitiesActions";
import api from "../../../redux/api";
import { confirmDiscardChanges, toastNotify } from "../../../utils";
import { parseApiError } from "../../../utils/apiHelpers";
import { todayInDamascus } from "../../attendance/recordFilters";
import { useReport } from "../../performance/useReport";
import ActModal, { FieldError } from "../../tasks/ActModal";
import { isDate } from "../contracts/contractDates";
import HandoverList from "./HandoverList";
import ReasonFields from "./ReasonFields";
import UnitChoice from "./UnitChoice";
import { formProblems, outcomeOf, startForm, toBody } from "./separationForm";

const base = import.meta.env.BASE_URL;
const pathOf = (employee) => `/hr/employees/${employee.id}/separations`;

const OUTCOMES = {
  asks: ["يُرسل إلى المدير العام، ولا يتغيّر شيء قبل موافقته."],
  asks_late: ["يُرسل إلى المدير العام، ولا يتغيّر شيء قبل موافقته.", "مضى آخر يوم عمل، فتنتهي الخدمة فور الموافقة."],
  unsure: ["يُرسل إلى المدير العام، أو يُعتمد فور حفظه إن كنت المدير العام."],
  unsure_late: ["مضى آخر يوم عمل: إن كنت المدير العام تنتهي الخدمة عند الحفظ ويُعطَّل حسابه، وإلا يُرسل إليه وتنتهي فور موافقته."],
  approved: ["يُعتمد فور حفظه، وتنتهي الخدمة بعد آخر يوم عمل."],
  ends_now: ["مضى آخر يوم عمل: تنتهي الخدمة عند الحفظ، ويُعطَّل حسابه ويخرج من كل جهاز."],
  completes: ["يُسجَّل السبب وحده، ولا يتغيّر حسابه ولا حالته."],
};

const ENDS = ["ends_now", "unsure_late"];

const BUTTONS = {
  asks: "إرسال للاعتماد",
  asks_late: "إرسال للاعتماد",
  ends_now: "إنهاء الخدمة الآن",
};

// The list goes by the last day: the leave after it, and what is left of that
// year's. The one shown stays until the answer comes.
const HandoverPreview = ({ employee, lastDay, first }) => {
  const { data, error } = useReport(pathOf(employee), { last_day: lastDay }, { enabled: isDate(lastDay) });
  const shown = useRef(first);
  if (data) shown.current = data.handover;
  return (
    <section>
      <h6>ما زال مفتوحاً</h6>
      <HandoverList handover={shown.current} />
      {error && <p className="small text-danger mb-0">تعذّر تحديث القائمة لهذا التاريخ.</p>}
    </section>
  );
};

const SeparationForm = ({ employee, record, lastDay, title, onDone, onHide }) => {
  const isGeneralManager = useSelector((state) => state.documentAbilities.data?.is_general_manager ?? null);
  const dispatch = useDispatch();
  // Read at sign-in, and what saving does turns on it.
  useEffect(() => {
    dispatch(loadDocumentAbilities());
  }, [dispatch]);
  const { reasons, unit, completes } = record;
  const [start] = useState(() => startForm({ last_day: lastDay }));
  const [form, setForm] = useState(start);
  const set = (patch) => setForm((now) => ({ ...now, ...patch }));
  const today = todayInDamascus();
  const outcome = outcomeOf(form, { reasons, completes, today, isGeneralManager });
  const said = [...(OUTCOMES[outcome] ?? []), ...(outcome === "completes" && unit ? ["وتنتقل الوحدة عند الحفظ."] : [])];

  const leave = async () => {
    const dirty = Object.keys(start).some((key) => form[key] !== start[key]);
    if (!dirty || (await confirmDiscardChanges())) onHide();
  };

  const submit = async () => {
    try {
      const response = await api.post(pathOf(employee), toBody(form, { reasons, unit }));
      toastNotify(response.data.message, "success");
    } catch (err) {
      const parsed = parseApiError(err);
      if (![404, 409].includes(parsed.status)) throw parsed;
      toastNotify(parsed.message, "error");
    }
    onDone();
  };

  return (
    <ActModal
      title={title}
      submitLabel={BUTTONS[outcome] ?? "حفظ"}
      variant={ENDS.includes(outcome) ? "danger" : "primary"}
      problems={() => formProblems(form, { reasons, unit, completes, today })}
      onSubmit={submit}
      onHide={leave}
    >
      {({ errors, saving }) => (
        <>
          <ReasonFields form={form} onChange={set} reasons={reasons} today={today} lastDayMax={completes ? today : undefined} errors={errors} disabled={saving}>
            {unit && <UnitChoice unit={unit} form={form} onChange={set} error={errors.next_manager_id ?? errors.leave_vacant} disabled={saving} />}
            {/* Made a manager since the window opened. */}
            {!unit && <FieldError>{errors.next_manager_id}</FieldError>}
          </ReasonFields>
          {!completes && <HandoverPreview employee={employee} lastDay={form.last_day} first={record.handover} />}
          <div className={ENDS.includes(outcome) ? "alert alert-danger text-default mb-0" : "fw-medium"} role="status">
            {said.map((sentence) => (
              <div key={sentence}>{sentence}</div>
            ))}
          </div>
        </>
      )}
    </ActModal>
  );
};

// Records the end of someone's service, or the reason of someone who left before
// this (API doc §8.10), from what the server says when the window opens: someone
// else may just have recorded it. Mount it only while open. `onDone` comes after
// a save, and after the server said it can no longer be recorded.
const SeparationFormModal = ({ employee, lastDay, onDone, onHide }) => {
  const { data: record, error, onRetry } = useReport(pathOf(employee), {});
  const open = record?.current;
  const refusal = open ? "لهذا الموظف إنهاء خدمة مفتوح." : record?.return ? "انتهت خدمة هذا الموظف." : null;
  const title = (
    <>
      {record?.completes ? "سبب انتهاء الخدمة" : "إنهاء خدمة"} — <bdi>{employee.full_name}</bdi>
    </>
  );

  if (record && !refusal) {
    return <SeparationForm employee={employee} record={record} lastDay={lastDay} title={title} onDone={onDone} onHide={onHide} />;
  }

  return (
    <Modal show onHide={refusal ? onDone : onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title as="h6">{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <StatePanel loading={!record && !error} error={refusal || error} onRetry={onRetry} />
        {open && (
          <div className="text-center">
            <Link className="link-primary" to={`${base}hr/separations/${open.id}`}>فتح السجل</Link>
          </div>
        )}
      </Modal.Body>
    </Modal>
  );
};

export default SeparationFormModal;
