import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Col, Form, Row } from "react-bootstrap";
import { useSelector } from "react-redux";
import { Link, useSearchParams } from "react-router-dom";
import { PageHeader } from "../../components";
import { SERIES_STATE_OPTIONS } from "../../data/taskEnums";
import AssigneePicker from "./AssigneePicker";
import { SeriesState } from "./SeriesPage";
import TaskTable from "./TaskTable";
import { SERIES_VIEWS, scheduleText, seriesFiltersFromSearch, seriesSearch, toSeriesParams } from "./seriesPayload";
import { personName } from "./taskView";

const COLUMNS = [
  { key: "title", label: "العنوان", render: (title) => <span className="fw-semibold text-break">{title}</span> },
  {
    key: "assignee",
    label: "المنفّذ",
    render: (assignee, row) => (
      <>
        <div>{personName(assignee)}</div>
        <small className="text-muted">المُسند: {personName(row.assigner)}</small>
      </>
    ),
  },
  { key: "frequency", label: "التكرار", render: (_, row) => scheduleText(row) },
  { key: "next_due", label: "الموعد القادم", render: (date) => (date ? <span dir="ltr">{date}</span> : "—") },
  { key: "state", label: "الحالة", render: (state) => <SeriesState state={state} /> },
  { key: "occurrences_count", label: "المهام المُنشأة", center: true },
];
const rowPath = (row) => `tasks/series/${row.id}`;

// المهام المتكررة (§22.11), newest first; the filters and page in the address.
const SeriesList = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const managesUnit = useSelector((state) => state.documentAbilities.data?.creates_documents === true);
  const [filters, setFilters] = useState(() => seriesFiltersFromSearch((k) => searchParams.get(k)));
  const [page, setPage] = useState(() => Math.max(Math.trunc(Number(searchParams.get("page"))) || 1, 1));

  const address = useMemo(() => seriesSearch(filters, page).toString(), [filters, page]);
  useEffect(() => {
    if (address !== searchParams.toString()) setSearchParams(address, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address]);

  const query = useCallback((p, perPage) => toSeriesParams(filters, p, perPage), [filters]);
  const change = (patch) => {
    setPage(1);
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  return (
    <Fragment>
      <Helmet>
        <title>الراقي ERP | المهام المتكررة</title>
      </Helmet>
      <PageHeader homepage="المهام المتكررة" activepage="المهام" page="المهام المتكررة">
        {managesUnit && (
          <Link to={`${import.meta.env.BASE_URL}tasks/series/new`} className="btn btn-primary">
            مهمة متكررة جديدة
          </Link>
        )}
      </PageHeader>
      <Row>
        <Col xl={12}>
          <Card className="custom-card">
            <Card.Body>
              <Row className="g-3 mb-3 align-items-end">
                <Col md={3}>
                  <Form.Label htmlFor="series-view">العرض</Form.Label>
                  <Form.Select id="series-view" value={filters.view} onChange={(e) => change({ view: e.target.value })}>
                    {SERIES_VIEWS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </Form.Select>
                </Col>
                <Col md={3}>
                  <Form.Label htmlFor="series-state">الحالة</Form.Label>
                  <Form.Select id="series-state" value={filters.state} onChange={(e) => change({ state: e.target.value })}>
                    <option value="">كل الحالات</option>
                    {SERIES_STATE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </Form.Select>
                </Col>
                <Col md={3}>
                  <Form.Label htmlFor="series-assignee">المنفّذ</Form.Label>
                  <AssigneePicker
                    inputId="series-assignee"
                    value={filters.assignee_id}
                    onChange={(id) => change({ assignee_id: id === "" ? "" : String(id) })}
                    placeholder="كل المنفّذين"
                  />
                </Col>
              </Row>
              <TaskTable
                path="/tasks/series"
                query={query}
                columns={COLUMNS}
                rowPath={rowPath}
                page={page}
                onPage={setPage}
                emptyMessage="لا توجد مهام متكررة"
              />
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Fragment>
  );
};

export default SeriesList;
