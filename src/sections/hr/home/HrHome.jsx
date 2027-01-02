import { Helmet } from "react-helmet-async";
import { Card, Col, Row } from "react-bootstrap";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { PageHeader } from "../../../components";
import StatePanel from "../../../components/StatePanel";
import { useReport } from "../../performance/useReport";
import { parseServerTimestamp } from "../../system/auditFormat";
import UnitsTable from "./UnitsTable";
import { dayText, exportLinks, homeCards } from "./homeView";

const base = import.meta.env.BASE_URL;
const TITLE = "لوحة الموارد البشرية";
const WIDE = ["employees", "contracts", "papers"];

// A label and its number, pressed as one. What cannot be counted says why.
const Line = ({ line: { key, label, count, to, text }, across }) => {
  const shape = across ? "d-inline-block" : "d-flex justify-content-between align-items-center gap-3";
  const body = (
    <>
      <span className="text-wrap">{label}</span>
      {text ? (
        <span className={`text-muted fs-13 text-wrap${across ? " d-block" : ""}`}>{text}</span>
      ) : (
        <bdi
          dir="ltr"
          className={`fw-semibold${across ? " d-block" : ""} ${key === "total" ? "fs-24" : "fs-18"}${count === 0 ? " text-muted" : ""}`}
        >
          {count}
        </bdi>
      )}
    </>
  );
  return to ? (
    <Link to={`${base}${to}`} className={`${shape} text-default`}>
      {body}
    </Link>
  ) : (
    <div className={shape}>{body}</div>
  );
};

const HomeCard = ({ card, children }) => {
  const across = WIDE.includes(card.key);
  return (
    <Card className="custom-card">
      <Card.Header className="d-flex flex-wrap gap-2 align-items-baseline">
        <Card.Title as="h2" className="fs-15 mb-0">
          {card.title}
        </Card.Title>
        {card.key === "papers" && <span className="text-muted fs-12">عدد الموظفين</span>}
        {card.partial && <span className="badge bg-light text-default">ضمن وحداتك</span>}
      </Card.Header>
      <Card.Body>
        <ul className={`list-unstyled mb-0 ${across ? "d-flex flex-wrap column-gap-5 row-gap-3 align-items-end" : "d-flex flex-column gap-2"}`}>
          {card.lines.map((line) => (
            <li key={line.key}>
              <Line line={line} across={across} />
            </li>
          ))}
        </ul>
        {children}
      </Card.Body>
    </Card>
  );
};

// «لوحة الموارد البشرية» (design §4; API doc §8.11): what HR starts the day
// from, each number opening the list it counts. Read on opening and by ⟳.
const HrHome = () => {
  const { permissions } = useSelector((state) => state.auth);
  const { data: home, loading, error, onRetry, refresh, refreshing } = useReport("/hr/home");

  const cards = home ? homeCards(home) : [];
  const table = home?.employees?.table;
  const files = exportLinks(permissions);
  const draw = (wide) =>
    cards
      .filter(({ key }) => WIDE.includes(key) === wide)
      .map((card) => (
        <HomeCard key={card.key} card={card}>
          {card.key === "employees" && table?.rows.length > 0 && (
            <div className="mt-3">
              <UnitsTable table={table} />
            </div>
          )}
        </HomeCard>
      ));
  const wide = draw(true);

  return (
    <>
      <Helmet>
        <title>{TITLE}</title>
      </Helmet>
      <PageHeader homepage={TITLE} activepage="الموارد البشرية" page={TITLE}>
        {home && (
          <span className="text-muted me-2" aria-live="polite">
            {dayText(home.date)} · <bdi dir="ltr">{parseServerTimestamp(home.as_of)?.time.slice(0, 5)}</bdi>
          </span>
        )}
        <button
          type="button"
          className="btn btn-light btn-wave btn-icon"
          onClick={refresh}
          disabled={loading || refreshing}
          aria-label="تحديث"
          title="تحديث"
        >
          <i className="ri-refresh-line" aria-hidden="true"></i>
        </button>
      </PageHeader>

      <Row className={refreshing ? "opacity-50" : undefined} aria-busy={refreshing}>
        {(!home || wide.length > 0) && (
          <Col xl={8}>
            <StatePanel loading={loading} error={error} onRetry={onRetry}>
              {wide}
            </StatePanel>
          </Col>
        )}
        <Col xl={4}>
          {draw(false)}
          {/* Apart from the numbers: these work when the numbers do not come. */}
          {files.length > 0 && (
            <Card className="custom-card">
              <Card.Header>
                <Card.Title as="h2" className="fs-15 mb-0">
                  ملفات Excel
                </Card.Title>
              </Card.Header>
              <Card.Body>
                <div className="d-flex flex-wrap column-gap-4 row-gap-2">
                  {files.map(({ key, label, to }) => (
                    <Link key={key} to={`${base}${to}`} className="link-primary">
                      {label}
                    </Link>
                  ))}
                </div>
                <p className="text-muted fs-13 mt-2 mb-0">التصدير من أعلى كل صفحة، بما فيها من فلاتر.</p>
              </Card.Body>
            </Card>
          )}
        </Col>
      </Row>
    </>
  );
};

export default HrHome;
