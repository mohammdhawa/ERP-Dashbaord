import { Fragment, Suspense, lazy, useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Col, Form, Row, Table } from "react-bootstrap";
import { useSelector } from "react-redux";
import { PageHeader, ModalFallback } from "../../components";
import StatePanel from "../../components/StatePanel";
import { hasPermission } from "../../data/permissionsCatalog";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { confirmDestructive, toastNotify } from "../../utils";
import { todayInDamascus } from "../attendance/recordFilters.js";
import { daysText } from "./shiftDisplay";
import { holidaySpanLabel } from "./holidaysView";

const HolidayFormModal = lazy(() => import("./HolidayFormModal"));

// العطل الرسمية — the official holiday calendar (API doc §19.9), one year at a
// time. Anyone signed in may read it; the route needs `holidays.manage`.

const Holidays = () => {
  const { permissions } = useSelector((state) => state.auth);
  const canManage = hasPermission(permissions, "holidays.manage");

  const thisYear = Number(todayInDamascus(new Date()).slice(0, 4));
  const [year, setYear] = useState(thisYear);
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get("/scheduling/holidays", {
        params: { from: `${year}-01-01`, to: `${year}-12-31`, per_page: 100 },
      });
      setHolidays(response.data.data);
    } catch (err) {
      const parsed = parseApiError(err);
      setError({ message: parsed.message, status: parsed.status });
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };
  const openEdit = (holiday) => {
    setEditing(holiday);
    setModalOpen(true);
  };
  const handleSaved = () => {
    setModalOpen(false);
    load();
  };

  const handleDelete = async (holiday) => {
    const confirmed = await confirmDestructive({
      action: "حذف العطلة",
      subject: holiday.name,
      text: "تعود أيامها أيامَ عمل في التقارير لمن يُطبَّق على جدوله العطل الرسمية.",
    });
    if (!confirmed) return;

    try {
      const response = await api.delete(`/scheduling/holidays/${holiday.id}`);
      toastNotify(response.data.message, "success");
    } catch (err) {
      toastNotify(parseApiError(err).message, "error");
    }
    load();
  };

  const years = [thisYear - 1, thisYear, thisYear + 1, thisYear + 2];

  return (
    <Fragment>
      <Helmet>
        <title>الراقي ERP | العطل الرسمية</title>
      </Helmet>
      <PageHeader homepage="العطل الرسمية" activepage="الورديات والجداول" page="العطل الرسمية">
        {canManage && (
          <button onClick={openCreate} className="btn btn-secondary btn-wave">
            <i className="ri-add-line align-middle me-1"></i> إضافة عطلة
          </button>
        )}
      </PageHeader>

      <Row>
        <Col xl={12}>
          <Card className="custom-card">
            <Card.Header className="d-flex align-items-center gap-2">
              <Form.Label htmlFor="hd-year" className="mb-0">
                السنة
              </Form.Label>
              <Form.Select
                id="hd-year"
                className="w-auto"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
              >
                {years.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Form.Select>
            </Card.Header>
            <Card.Body>
              <StatePanel loading={loading} error={error?.message} onRetry={error?.status === 403 ? undefined : load}>
                <div className="table-responsive">
                  <Table className="text-nowrap align-middle mb-0">
                    <thead>
                      <tr>
                        <th>العطلة</th>
                        <th>التاريخ</th>
                        <th>المدة</th>
                        {canManage && <th></th>}
                      </tr>
                    </thead>
                    <tbody>
                      {holidays.length === 0 ? (
                        <tr>
                          <td colSpan={canManage ? 4 : 3} className="text-center text-muted">
                            لا توجد عطل رسمية في هذه السنة
                          </td>
                        </tr>
                      ) : (
                        holidays.map((holiday) => (
                          <tr key={holiday.id}>
                            <td>{holiday.name}</td>
                            <td dir="ltr" className="text-end">
                              {holidaySpanLabel(holiday)}
                            </td>
                            <td>{daysText(holiday.days)}</td>
                            {canManage && (
                              <td className="text-end">
                                <button
                                  type="button"
                                  className="btn btn-sm btn-primary-light me-1"
                                  onClick={() => openEdit(holiday)}
                                >
                                  تعديل
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-danger-light"
                                  onClick={() => handleDelete(holiday)}
                                >
                                  حذف
                                </button>
                              </td>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </Table>
                </div>
              </StatePanel>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Suspense fallback={modalOpen ? <ModalFallback /> : null}>
        <HolidayFormModal show={modalOpen} holiday={editing} onHide={() => setModalOpen(false)} onSaved={handleSaved} />
      </Suspense>
    </Fragment>
  );
};

export default Holidays;
