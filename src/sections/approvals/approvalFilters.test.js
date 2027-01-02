import test from "node:test";
import assert from "node:assert/strict";
import {
  approvalFiltersFromSearch,
  approvalFiltersProblem,
  defaultApprovalFilters,
  defaultListFilters,
  hasAnyApprovalFilter,
} from "./approvalFilters.js";
import { LIST_SORT_KEYS } from "../../redux/actions/approvalsParams.js";

const from = (query) => (key) => new URLSearchParams(query).get(key);

test("the HR list starts on every status, the inbox has no status at all", () => {
  assert.equal(defaultListFilters().statuses, "");
  assert.equal("statuses" in defaultApprovalFilters(), false);
});

test("subject_type is read back only when valid", () => {
  const d = defaultApprovalFilters();
  assert.equal(d.subject_type, "");
  assert.equal(
    approvalFiltersFromSearch(from("subject_type=shift_swap"), d).subject_type,
    "shift_swap"
  );
  assert.equal(
    approvalFiltersFromSearch(from("subject_type=memo"), d).subject_type,
    ""
  );
});

test("a good link is read back whole", () => {
  const f = approvalFiltersFromSearch(
    from(
      "search=5829746&department_id=3&leave_type_ids=2,5&date_from=2026-06-01&date_to=2026-06-30&submitted_from=2026-05-01&submitted_to=2026-05-31&sort=-employee_name&subject_type=shift_swap"
    ),
    defaultApprovalFilters()
  );
  assert.deepEqual(f, {
    search: "5829746",
    department_id: "3",
    subject_type: "shift_swap",
    leave_type_ids: "2,5",
    date_from: "2026-06-01",
    date_to: "2026-06-30",
    submitted_from: "2026-05-01",
    submitted_to: "2026-05-31",
    sort: "-employee_name",
  });
});

test("a hand-edited link falls back field by field", () => {
  const f = approvalFiltersFromSearch(
    from(
      "department_id=0&leave_type_ids=x,4&date_from=2026-02-31&sort=decided_at&statuses=1"
    ),
    defaultApprovalFilters()
  );
  // decided_at is not the inbox's sort; statuses is not the inbox's filter.
  assert.deepEqual(f, { ...defaultApprovalFilters(), leave_type_ids: "4" });
});

test("the HR list reads its statuses and its own sort", () => {
  const f = approvalFiltersFromSearch(
    from("statuses=1,4,7&sort=-decided_at"),
    defaultListFilters(),
    LIST_SORT_KEYS
  );
  assert.equal(f.statuses, "1,4");
  assert.equal(f.sort, "-decided_at");
});

test("an inverted range is a problem; one end alone is not", () => {
  const base = defaultApprovalFilters();
  assert.equal(approvalFiltersProblem(base), null);
  assert.equal(
    approvalFiltersProblem({ ...base, date_to: "2026-06-01" }),
    null
  );
  assert.match(
    approvalFiltersProblem({
      ...base,
      date_from: "2026-06-02",
      date_to: "2026-06-01",
    }),
    /نهاية الإجازة/
  );
  assert.match(
    approvalFiltersProblem({
      ...base,
      submitted_from: "2026-06-02",
      submitted_to: "2026-06-01",
    }),
    /تاريخ التقديم/
  );
});

test("any changed field counts as a filter", () => {
  const d = defaultListFilters();
  assert.equal(hasAnyApprovalFilter(d, d), false);
  assert.equal(hasAnyApprovalFilter({ ...d, statuses: "1" }, d), true);
});

test("what waits for HR's manager is the HR list's to ask, not the inbox's", () => {
  assert.equal(approvalFiltersFromSearch(from("with_hr=1"), defaultListFilters(), LIST_SORT_KEYS).with_hr, "1");
  assert.equal(approvalFiltersFromSearch(from("with_hr=2"), defaultListFilters(), LIST_SORT_KEYS).with_hr, "");
  assert.equal("with_hr" in approvalFiltersFromSearch(from("with_hr=1"), defaultApprovalFilters()), false);
  assert.equal(hasAnyApprovalFilter({ ...defaultListFilters(), with_hr: "1" }, defaultListFilters()), true);
});
