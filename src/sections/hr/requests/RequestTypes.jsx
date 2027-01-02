import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card } from "react-bootstrap";
import { useSelector } from "react-redux";
import { PageHeader } from "../../../components";
import DataTableServer from "../../../components/DataTableServer";
import { hasPermission } from "../../../data/permissionsCatalog";
import api from "../../../redux/api";
import { confirmDestructive, toastNotify } from "../../../utils";
import { parseApiError } from "../../../utils/apiHelpers";
import { useReport } from "../../performance/useReport";
import RequestTypeFormModal from "./RequestTypeFormModal";
import { mayDelete } from "./typeForm";

const base = import.meta.env.BASE_URL;
const TITLE = "أنواع الطلبات";

const COLUMNS = [
  {
    key: "name",
    label: "الاسم",
    render: (name, { description, built_in }) => (
      <>
        <div className="fw-medium text-wrap text-break">
          {name}
          {built_in && <span className="badge bg-light text-default ms-2">أساسي</span>}
        </div>
        {description && (
          <div className="small text-muted text-wrap text-break" style={{ whiteSpace: "pre-line" }}>
            {description}
          </div>
        )}
      </>
    ),
  },
  {
    key: "route",
    label: "من يعتمد",
    render: (route, { problem }) => (
      <>
        <ol className="mb-0 ps-3 text-wrap">
          {route.map(({ kind, unit, label }) => (
            <li key={unit ? unit.id : kind}>{label}</li>
          ))}
        </ol>
        {problem && <div className="small text-danger text-wrap">لا يمكن إرساله الآن: {problem}</div>}
      </>
    ),
  },
  { key: "attachment", label: "المرفقات", render: ({ label }) => label },
  {
    key: "is_active",
    label: "الحالة",
    render: (active) => <span className={`badge ${active ? "bg-success-transparent" : "bg-secondary-transparent"}`}>{active ? "مفعَّل" : "موقوف"}</span>,
  },
];

// «أنواع الطلبات» (design §8; API doc §24.6): what employees may ask for, and
// who answers. A few rows, so the list is not paged.
const RequestTypes = () => {
  const { permissions } = useSelector((state) => state.auth);
  const { data: types, loading, error, onRetry, refresh } = useReport("/requests/types", {});
  const [editing, setEditing] = useState(null); // { type } — null for a new one

  const remove = async (type) => {
    const confirmed = await confirmDestructive({
      action: "حذف نوع الطلب",
      subject: type.name,
      text: "إن كان قد أُرسل به طلب فسيُوقَف بدلاً من حذفه.",
    });
    if (!confirmed) return;
    try {
      const response = await api.delete(`/requests/types/${type.id}`);
      // It says whether the type was deleted or switched off instead.
      toastNotify(response.data.message, "success");
    } catch (err) {
      toastNotify(parseApiError(err).message, "error");
    }
    refresh();
  };

  return (
    <>
      <Helmet>
        <title>{TITLE}</title>
      </Helmet>
      <PageHeader
        homepage={TITLE}
        activepage="الطلبات الإدارية"
        homepage_link={hasPermission(permissions, "hr.requests.view") ? `${base}hr/requests` : undefined}
        page={TITLE}
      >
        <button type="button" className="btn btn-secondary btn-wave" onClick={() => setEditing({ type: null })}>
          <i className="ri-add-line align-middle me-1" aria-hidden="true"></i> إضافة نوع
        </button>
      </PageHeader>
      <Card className="custom-card">
        <Card.Body>
          <DataTableServer
            columns={COLUMNS}
            data={types ?? []}
            loading={loading && !types}
            error={error}
            onRetry={onRetry}
            dataCount={0}
            emptyMessage="لا أنواع بعد."
            showActions
            renderActions={(type) => (
              <>
                <button type="button" className="btn btn-sm btn-primary-light" onClick={() => setEditing({ type })} aria-label={`تعديل ${type.name}`}>
                  تعديل
                </button>
                {mayDelete(type) && (
                  <button type="button" className="btn btn-sm btn-danger-light" onClick={() => remove(type)} aria-label={`حذف ${type.name}`}>
                    حذف
                  </button>
                )}
              </>
            )}
          />
        </Card.Body>
      </Card>
      {editing && (
        <RequestTypeFormModal
          type={editing.type}
          onDone={() => {
            setEditing(null);
            refresh();
          }}
          onHide={() => setEditing(null)}
        />
      )}
    </>
  );
};

export default RequestTypes;
