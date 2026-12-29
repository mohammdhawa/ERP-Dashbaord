import { Col, Form, Row } from "react-bootstrap";
import { FREQUENCY_OPTIONS, WEEKDAY_OPTIONS } from "../../data/taskEnums";
import { FieldError } from "./ActModal";

// When a recurring task falls due (§22.11). On editing, the start is shown and
// cannot change.
const ScheduleFields = ({ form, onChange, errors, disabled, editing = false }) => (
  <>
    <Row className="g-3">
      <Col md={6}>
        <Form.Label htmlFor="series-frequency">التكرار *</Form.Label>
        <Form.Select
          id="series-frequency"
          value={form.frequency}
          onChange={(e) => onChange({ frequency: e.target.value })}
          isInvalid={!!errors.frequency}
          disabled={disabled}
        >
          {FREQUENCY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Form.Select>
        <FieldError>{errors.frequency}</FieldError>
      </Col>
      {form.frequency === "1" ? (
        <Col md={6}>
          <Form.Label htmlFor="series-weekday">يوم الأسبوع *</Form.Label>
          <Form.Select
            id="series-weekday"
            value={form.weekday}
            onChange={(e) => onChange({ weekday: e.target.value })}
            isInvalid={!!errors.weekday}
            disabled={disabled}
          >
            <option value="">اختر…</option>
            {WEEKDAY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Form.Select>
          <FieldError>{errors.weekday}</FieldError>
        </Col>
      ) : (
        <Col md={6}>
          <Form.Label htmlFor="series-day">يوم الشهر *</Form.Label>
          <Form.Control
            id="series-day"
            type="number"
            min={1}
            max={31}
            value={form.dayOfMonth}
            onChange={(e) => onChange({ dayOfMonth: e.target.value })}
            isInvalid={!!errors.day_of_month}
            disabled={disabled}
          />
          <Form.Text>في الشهر الأقصر يكون الموعد آخر يوم فيه.</Form.Text>
          <FieldError>{errors.day_of_month}</FieldError>
        </Col>
      )}
      <Col md={6}>
        <Form.Label htmlFor="series-starts">تاريخ البدء{editing ? "" : " *"}</Form.Label>
        <Form.Control
          id="series-starts"
          type="date"
          value={form.startsOn}
          onChange={(e) => onChange({ startsOn: e.target.value })}
          isInvalid={!!errors.starts_on}
          disabled={disabled || editing}
        />
        <FieldError>{errors.starts_on}</FieldError>
      </Col>
      <Col md={6}>
        <Form.Label htmlFor="series-ends">تاريخ الانتهاء</Form.Label>
        <Form.Control
          id="series-ends"
          type="date"
          value={form.endsOn}
          onChange={(e) => onChange({ endsOn: e.target.value })}
          isInvalid={!!errors.ends_on}
          disabled={disabled}
        />
        <Form.Text>اتركه فارغاً لتكرار بلا نهاية.</Form.Text>
        <FieldError>{errors.ends_on}</FieldError>
      </Col>
    </Row>
    {editing && <p className="text-muted small mb-0">تغيير اليوم أو التكرار يسري من الأسبوع أو الشهر التالي.</p>}
  </>
);

export default ScheduleFields;
