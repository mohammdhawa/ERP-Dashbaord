import { useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Badge, Card, Form, Table } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { canApprove, readyText } from "./batchView";

const BASE = import.meta.env.BASE_URL;

// الدفعات (API doc §23.13; design §5.7): المدير العام's approvals, an إدارة at
// a time, the ready first. The daily digest opens this page and counts the
// review requests waiting on them too, which are in «بانتظار قراري».
const Batches = () => {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [waiting, setWaiting] = useState(0);
  const [cycle, setCycle] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true);
    try {
      const response = await api.get("/performance/batches");
      if (mine !== seq.current) return;
      setRows(response.data.data || []);
      setError(null);
    } catch (err) {
      if (mine !== seq.current) return;
      setError(parseApiError(err).message);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    let gone = false;
    api
      .get("/performance/evaluations", { params: { view: "awaiting_me", per_page: 1 } })
      .then((response) => !gone && setWaiting(response.data.meta?.total ?? 0))
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, []);

  const cycles = [...new Map(rows.map((row) => [row.cycle.id, row.cycle])).values()];
  const shown = cycle === "" ? rows : rows.filter((row) => String(row.cycle.id) === cycle);
  const target = (row) => `${BASE}performance/batches/${row.cycle.id}/${row.division.id}`;

  return (
    <>
      <Helmet>
        <title>الدفعات</title>
      </Helmet>
      <PageHeader homepage="الدفعات" activepage="تقييم الأداء" page="الدفعات" />
      {waiting > 0 && !error && (
        <div className="alert alert-info py-2">
          لديك أيضاً {waiting} بانتظار قرارك: <Link to={`${BASE}performance/awaiting`}>بانتظار قراري</Link>
        </div>
      )}
      <Card className="custom-card">
        <Card.Body>
          {cycles.length > 1 && (
            <div className="mb-3" style={{ maxWidth: "18rem" }}>
              <Form.Label htmlFor="bt-cycle" className="small mb-1">
                الدورة
              </Form.Label>
              <Form.Select id="bt-cycle" value={cycle} onChange={(e) => setCycle(e.target.value)}>
                <option value="">كل الدورات</option>
                {cycles.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </Form.Select>
            </div>
          )}
          <StatePanel loading={loading && rows.length === 0} error={error}>
            {shown.length === 0 ? (
              <p className="text-muted text-center py-4 mb-0">لا دفعات الآن.</p>
            ) : (
              <Table responsive hover className="align-middle">
                <thead>
                  <tr>
                    <th>الإدارة</th>
                    <th>الربع</th>
                    <th>بانتظار الاعتماد</th>
                    <th>منها تكميلية</th>
                    <th>الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((row) => (
                    <tr key={`${row.cycle.id}-${row.division.id}`} role="button" onClick={() => navigate(target(row))}>
                      <td>
                        <Link to={target(row)} onClick={(e) => e.stopPropagation()}>
                          {row.division.name}
                        </Link>
                      </td>
                      <td>{row.cycle.label}</td>
                      <td>{row.waiting}</td>
                      <td>{row.supplementary}</td>
                      <td>
                        <Badge bg={canApprove(row) ? "success-transparent" : "light"} text={canApprove(row) ? "success" : "dark"}>
                          {readyText(row)}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </StatePanel>
        </Card.Body>
      </Card>
    </>
  );
};

export default Batches;
