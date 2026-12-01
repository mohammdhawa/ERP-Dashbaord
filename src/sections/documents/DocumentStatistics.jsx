import React, { Fragment, useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Col, Row, Table } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { documentColumns } from "./documentColumns";
import { barWidths, monthLabel } from "./statisticsView";

const base = import.meta.env.BASE_URL;

// إحصاءات المستندات (round I.8, §20.18): the counts by status, the documents
// created per month over a year, and the latest. documents.view.
const DocumentStatistics = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get("/documents/statistics");
      setData(response.data.data);
    } catch (err) {
      const parsed = parseApiError(err);
      setError(parsed.message);
      setStatus(parsed.status);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const widths = barWidths(data?.by_month);
  const columns = documentColumns("all");

  return (
    <Fragment>
      <Helmet>
        <title>الراقي ERP | إحصاءات المستندات</title>
      </Helmet>
      <PageHeader homepage="إحصاءات المستندات" activepage="المستندات" page="إحصاءات المستندات" />

      <StatePanel loading={loading} error={error} onRetry={status === 403 ? undefined : load}>
        {data && (
          <>
            <Row className="g-3 mb-3">
              <Col xs={6} md={3} xl>
                <Card className="custom-card h-100">
                  <Card.Body>
                    <div className="text-muted small">المجموع</div>
                    <div className="fs-3 fw-semibold">{data.total}</div>
                  </Card.Body>
                </Card>
              </Col>
              {data.by_status.map((s) => (
                <Col xs={6} md={3} xl key={s.value}>
                  <Link className="text-reset" to={`${base}documents/box/all?status=${s.value}`}>
                    <Card className="custom-card h-100">
                      <Card.Body>
                        <div className="text-muted small">{s.label}</div>
                        <div className="fs-3 fw-semibold">{s.count}</div>
                      </Card.Body>
                    </Card>
                  </Link>
                </Col>
              ))}
            </Row>

            <Card className="custom-card">
              <Card.Header>
                <Card.Title>النشاط الشهري</Card.Title>
              </Card.Header>
              <Card.Body>
                <Table className="mb-0" size="sm">
                  <thead>
                    <tr>
                      <th style={{ width: "8rem" }}>الشهر</th>
                      <th style={{ width: "10rem" }}>المستندات المنشأة</th>
                      <th aria-hidden="true"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.by_month.map((m, i) => (
                      <tr key={m.month}>
                        <td dir="ltr" className="text-end">
                          {monthLabel(m.month)}
                        </td>
                        <td>{m.created}</td>
                        <td aria-hidden="true">
                          <div className="bg-primary rounded" style={{ height: "0.75rem", width: `${widths[i]}%` }} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>

            <Card className="custom-card">
              <Card.Header>
                <Card.Title>أحدث المستندات</Card.Title>
              </Card.Header>
              <Card.Body>
                <Table hover responsive className="mb-0">
                  <thead>
                    <tr>
                      {columns.map((c) => (
                        <th key={c.key}>{c.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.latest.length === 0 && (
                      <tr>
                        <td colSpan={columns.length} className="text-center text-muted">
                          لا توجد مستندات
                        </td>
                      </tr>
                    )}
                    {data.latest.map((row) => (
                      <tr
                        key={row.id}
                        style={{ cursor: "pointer" }}
                        onClick={() => navigate(`${base}documents/${row.id}`, { state: { from: "documents/statistics" } })}
                      >
                        {columns.map((c) => (
                          <td key={c.key}>{c.render ? c.render(row[c.key], row) : row[c.key]}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>
          </>
        )}
      </StatePanel>
    </Fragment>
  );
};

export default DocumentStatistics;
