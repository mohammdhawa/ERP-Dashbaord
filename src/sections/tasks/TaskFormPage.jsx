import { Fragment, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Col, Row, Spinner } from "react-bootstrap";
import { useSelector } from "react-redux";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import { toastNotify } from "../../utils";
import { parseApiError } from "../../utils/apiHelpers";
import { splitServerErrors } from "../documents/documentPayload";

// Whoever manages an active unit, which is what `creates_documents` says
// (plan G1). The server refuses anyone else.
export const ManagersOnly = ({ children }) => {
  const abilities = useSelector((state) => state.documentAbilities);
  if (!abilities.data) {
    return <StatePanel loading={abilities.loading || !abilities.error} error={abilities.error} />;
  }
  return abilities.data.creates_documents ? children : <StatePanel error="لا يسند المهام إلا مدير وحدة تنظيمية." />;
};

// The page around a task's or a series' form. `send(form)` gives the server's
// response, or undefined when there was nothing to send; `onDone(response)`
// leaves the page. `children({ form, onChange, errors, saving })` draws it.
const TaskFormPage = ({ title, page = title, section = "المهام", initial, problems, send, onDone, submitLabel, children }) => {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    const found = problems(form);
    setErrors(found);
    setMessage(null);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const response = await send(form);
      if (response) toastNotify(response.data.message, "success");
      onDone(response);
    } catch (err) {
      const parsed = parseApiError(err);
      if (parsed.errors) setErrors(splitServerErrors(parsed.errors).form);
      else setMessage(parsed.message);
      setSaving(false);
    }
  };

  return (
    <Fragment>
      <Helmet>
        <title>{`الراقي ERP | ${title}`}</title>
      </Helmet>
      <PageHeader homepage={title} activepage={section} page={page} />
      <Row>
        <Col xl={8}>
          <Card className="custom-card">
            <Card.Body>
              <form onSubmit={submit} className="d-flex flex-column gap-3" noValidate>
                {children({
                  form,
                  onChange: (patch) => setForm((prev) => ({ ...prev, ...patch })),
                  errors,
                  saving,
                })}
                {message && (
                  <div className="text-danger" role="alert">
                    {message}
                  </div>
                )}
                {Object.keys(errors).length > 0 && (
                  <div className="text-danger small" role="alert">
                    لم يُحفظ: راجع الحقول المشار إليها.
                  </div>
                )}
                <div>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? <Spinner animation="border" size="sm" /> : submitLabel}
                  </button>
                </div>
              </form>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Fragment>
  );
};

export default TaskFormPage;
