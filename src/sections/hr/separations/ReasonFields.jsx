import { Form } from "react-bootstrap";
import { FieldError } from "../../tasks/ActModal";
import DatedText from "../contracts/DatedText";
import { LAST_DATE, daysBetween, isDate } from "../contracts/contractDates";
import { asksOf } from "./separationForm";
import { lastDayText } from "./separationText";

// What is said of someone's leaving: recorded, completed or corrected. The
// reasons, and what each asks for, are the server's. `children` stand before
// the note.
const ReasonFields = ({ form, onChange, reasons, today, lastDayMax = LAST_DATE, errors, disabled, children }) => {
  const asks = asksOf(reasons, form.reason);
  const text = (key, props) => ({
    id: `separation-${key}`,
    value: form[key],
    onChange: (e) => onChange({ [key]: e.target.value }),
    disabled,
    isInvalid: Boolean(errors[key]),
    ...props,
  });

  return (
    <>
      <div>
        <Form.Label htmlFor="separation-reason">السبب *</Form.Label>
        <Form.Select {...text("reason")}>
          <option value="">اختر</option>
          {reasons.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Form.Select>
        <FieldError>{errors.reason}</FieldError>
      </div>
      {asks === "company" && (
        <div>
          <Form.Label htmlFor="separation-company">الشركة التي يُنقل إليها *</Form.Label>
          <Form.Control {...text("company", { maxLength: 150 })} />
          <FieldError>{errors.company}</FieldError>
        </div>
      )}
      {asks === "explanation" && (
        <div>
          <Form.Label htmlFor="separation-explanation">التوضيح *</Form.Label>
          <Form.Control {...text("explanation", { as: "textarea", rows: 2, maxLength: 500 })} />
          <FieldError>{errors.explanation}</FieldError>
        </div>
      )}
      <div>
        <Form.Label htmlFor="separation-last_day">آخر يوم عمل *</Form.Label>
        <Form.Control {...text("last_day", { type: "date", max: lastDayMax })} />
        {/* Said aloud too: nothing else catches a year typed wrong. */}
        <div className="small fw-medium mt-1" role="status">
          {isDate(form.last_day) && <DatedText>{lastDayText(daysBetween(today, form.last_day))}</DatedText>}
        </div>
        <FieldError>{errors.last_day && <DatedText>{errors.last_day}</DatedText>}</FieldError>
      </div>
      {children}
      <div>
        <Form.Label htmlFor="separation-note">ملاحظة</Form.Label>
        <Form.Control {...text("note", { as: "textarea", rows: 2, maxLength: 1000 })} />
        <Form.Text>تراها الموارد البشرية والمدير العام، ولا يراها الموظف.</Form.Text>
        <FieldError>{errors.note}</FieldError>
      </div>
    </>
  );
};

export default ReasonFields;
