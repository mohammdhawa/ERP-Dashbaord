// The task lists' views and filters (backend API doc §22.2), kept in the URL.
// Pure, so `node --test` loads it.
import { isPositiveId, isRealDate } from "../../utils/filterValues.js";

// The address's word for each view → the server's, and its title. `assignee`
// and `unit` say which person and unit filters the view offers (plan G4).
export const TASK_VIEWS = {
  mine: { api: "mine", title: "مهامي" },
  collaborating: { api: "collaborating", title: "مشترك فيها" },
  assigned: { api: "assigned_by_me", title: "المهام المسندة", assignee: true },
  review: { api: "to_review", title: "بانتظار مراجعتي" },
  unit: { api: "unit", title: "مهام وحدتي", assignee: true, unit: true },
};

export const MAX_TASK_SEARCH = 200;
export const COLUMN_SIZE = 20;

const OPEN = [1, 2, 3];
const STATUSES = [1, 2, 3, 4, 5];
const STATES = ["open", "closed", "all"];

// A list opens on what is still worked or reviewed (Q19).
export const defaultTaskFilters = () => ({
  state: "open",
  status: "",
  search: "",
  due_from: "",
  due_to: "",
  department_id: "",
  assignee_id: "",
});

// `get(key)` reads one query value (URLSearchParams#get). Anything the server
// would refuse with a 422, or the view does not offer, is dropped here.
export const taskFiltersFromSearch = (get, view) => {
  const filters = defaultTaskFilters();
  const offers = TASK_VIEWS[view] ?? {};

  if (STATES.includes(get("state"))) filters.state = get("state");
  if (STATUSES.map(String).includes(get("status") ?? "")) filters.status = get("status");

  filters.search = String(get("search") ?? "").trim().slice(0, MAX_TASK_SEARCH);

  const dueFrom = isRealDate(get("due_from")) ? get("due_from") : "";
  const dueTo = isRealDate(get("due_to")) ? get("due_to") : "";
  if (!(dueFrom && dueTo && dueFrom > dueTo)) {
    filters.due_from = dueFrom;
    filters.due_to = dueTo;
  }

  if (offers.assignee && isPositiveId(get("assignee_id"))) filters.assignee_id = String(get("assignee_id"));
  if (offers.unit && isPositiveId(get("department_id"))) filters.department_id = String(get("department_id"));

  return filters;
};

// The state a status belongs to: the server sorts finished tasks newest first
// only when told they are closed.
const stateOf = (status) => (OPEN.includes(Number(status)) ? "open" : "closed");

// GET /tasks params. The review queue holds one thing, what waits on the
// caller, so it takes no state and no status. A range typed backwards is not
// sent: the server would refuse the whole list.
export const toTaskParams = (view, filters, page, perPage) => {
  const params = { view: TASK_VIEWS[view]?.api, page, per_page: perPage };

  if (view !== "review") {
    if (filters.status !== "") {
      params.status = Number(filters.status);
      params.state = stateOf(filters.status);
    } else if (filters.state !== "all") {
      params.state = filters.state;
    }
  }

  if (filters.search) params.search = filters.search;

  const backwards = filters.due_from && filters.due_to && filters.due_from > filters.due_to;
  if (!backwards) {
    if (filters.due_from) params.due_from = filters.due_from;
    if (filters.due_to) params.due_to = filters.due_to;
  }

  if (filters.department_id) params.department_id = filters.department_id;
  if (filters.assignee_id) params.assignee_id = filters.assignee_id;

  return params;
};

// The column view (plan G6): one request per status, the other filters kept.
export const columnParams = (view, filters) =>
  STATUSES.map((status) => ({
    status,
    params: toTaskParams(view, { ...filters, status: String(status) }, 1, COLUMN_SIZE),
  }));

// What the address holds: only what differs from the default.
export const taskSearch = (view, filters, page, layout) => {
  const search = new URLSearchParams();
  const defaults = defaultTaskFilters();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== "" && value != null && value !== defaults[key]) search.set(key, String(value));
  }
  if (layout === "columns") search.set("layout", "columns");
  if (page > 1) search.set("page", String(page));
  return search;
};

// The one «الحالة» box: the three states, then the five statuses.
export const stateChoice = (filters) => filters.status || filters.state;
export const fromStateChoice = (choice) =>
  STATES.includes(choice) ? { state: choice, status: "" } : { state: "open", status: choice };
