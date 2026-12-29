import { useCallback, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Nav } from "react-bootstrap";
import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "../../../components";
import StatePanel from "../../../components/StatePanel";
import { hasPermission } from "../../../data/permissionsCatalog";
import { confirmDiscardChanges } from "../../../utils";
import { useReport } from "../../performance/useReport";
import HiddenTypes from "./HiddenTypes";
import PapersFilters from "./PapersFilters";
import PaperStatusTab from "./PaperStatusTab";
import { PAPER_TABS, changed, papersQuery, papersSearch } from "./papersQuery";
import { addableTypes, hiddenLabels, offeredTypes, withOffered } from "./paperTypes";
import RequiredTab from "./RequiredTab";
import ReviewTab from "./ReviewTab";
import { usePagedList } from "./usePagedList";

const TITLE = "أوراق الموظفين";
const COUNT = { page: 1, per_page: 1 };

// أوراق الموظفين (design §11.1): what waits for review, who is missing what,
// and what is required. The tab and its filters are the address.
const EmployeePapers = () => {
  const { permissions } = useSelector((state) => state.auth);
  const [searchParams, setSearchParams] = useSearchParams();
  const rules = useReport("/hr/paper-requirements");
  // The tab's count is of everything that waits, whatever the filters.
  const waiting = usePagedList("/hr/paper-uploads", COUNT, () => {});

  const has = (permission) => hasPermission(permissions, permission);
  const types = rules.data?.types ?? [];
  const asked = papersQuery((key) => searchParams.get(key));
  // A link, or the tab before, may name a type this one does not offer.
  const offered = offeredTypes(asked.tab, types, has);
  const query = withOffered(asked, offered);
  const go = (patch) => setSearchParams(papersSearch(changed(query, patch)), { replace: true });

  const unsaved = useRef(false);
  const onDirty = useCallback((dirty) => {
    unsaved.current = dirty;
  }, []);
  const openTab = async (tab) => {
    if (tab === query.tab) return;
    if (!unsaved.current || (await confirmDiscardChanges())) go({ tab });
  };

  return (
    <>
      <Helmet>
        <title>{TITLE}</title>
      </Helmet>
      <PageHeader homepage={TITLE} activepage="الموارد البشرية" page={TITLE} />
      <Card className="custom-card">
        <Card.Body>
          <StatePanel loading={rules.loading} error={rules.error} onRetry={rules.onRetry}>
            <Nav variant="tabs" className="mb-3" activeKey={query.tab} onSelect={openTab}>
              {PAPER_TABS.map(({ key, label }) => (
                <Nav.Item key={key}>
                  <Nav.Link eventKey={key}>
                    {label}
                    {key === "review" && waiting.meta?.total > 0 && (
                      <span className="badge bg-primary ms-2">{waiting.meta.total}</span>
                    )}
                  </Nav.Link>
                </Nav.Item>
              ))}
            </Nav>
            {query.tab !== "required" && (
              <>
                <HiddenTypes labels={hiddenLabels(types, has)} />
                <PapersFilters query={query} types={offered} onChange={go} />
              </>
            )}
            {query.tab === "review" && (
              <ReviewTab query={query} types={addableTypes(types, has)} onQuery={go} onDecided={() => waiting.reload({ quiet: true })} />
            )}
            {query.tab === "status" && <PaperStatusTab query={query} onQuery={go} />}
            {query.tab === "required" && <RequiredTab onDirty={onDirty} />}
          </StatePanel>
        </Card.Body>
      </Card>
    </>
  );
};

export default EmployeePapers;
