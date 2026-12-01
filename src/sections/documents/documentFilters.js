// The documents boxes' filters (backend API doc §20.7), kept in the URL.
// Pure, so `node --test` loads it.
import { isPositiveId, isRealDate } from "../../utils/filterValues.js";

export const BOXES = ["incoming", "outgoing", "mine", "all"];

export const BOX_TITLES = {
  incoming: "الواردة",
  outgoing: "الصادرة",
  mine: "مستنداتي",
  all: "جميع المستندات",
};

const ALL_STATUSES = [1, 2, 3, 4, 5, 6, 7];

// What a box can hold: the approvers' box holds documents between managers
// (1–3, and 7 once closed); «مستنداتي» holds what was sent to the caller (4–6).
export const statusOptionsFor = (box) => {
  if (box === "incoming") return [1, 2, 3, 7];
  if (box === "mine") return [4, 5, 6];
  return ALL_STATUSES;
};

export const MAX_DOCUMENT_SEARCH = 200;

// The filters only «جميع المستندات» offers (§20.7, 2026-11-30).
const ALL_ONLY = ["kind", "unit_id", "creator_id", "template_id", "created_from", "created_to"];

export const defaultDocumentFilters = () => ({
  status: "",
  search: "",
  kind: "",
  unit_id: "",
  creator_id: "",
  template_id: "",
  created_from: "",
  created_to: "",
});

// `get(key)` reads one query value (URLSearchParams#get). Anything the server
// would refuse with a 422 is dropped here, so the list always loads.
export const documentFiltersFromSearch = (get, box) => {
  const filters = defaultDocumentFilters();

  const status = get("status") ?? "";
  if (statusOptionsFor(box).map(String).includes(status)) filters.status = status;

  filters.search = String(get("search") ?? "").trim().slice(0, MAX_DOCUMENT_SEARCH);

  if (box !== "all") return filters;

  const kind = get("kind") ?? "";
  if (kind === "1" || kind === "2") filters.kind = kind;

  for (const key of ["unit_id", "creator_id", "template_id"]) {
    const id = get(key);
    if (isPositiveId(id)) filters[key] = String(id);
  }

  const createdFrom = isRealDate(get("created_from")) ? get("created_from") : "";
  const createdTo = isRealDate(get("created_to")) ? get("created_to") : "";
  if (!(createdFrom && createdTo && createdFrom > createdTo)) {
    filters.created_from = createdFrom;
    filters.created_to = createdTo;
  }

  return filters;
};

// GET /documents params: the box, the page, and every filter given.
export const toDocumentParams = (box, filters, page, perPage) => {
  const params = { box, page, per_page: perPage };
  const keys = box === "all" ? ["status", "search", ...ALL_ONLY] : ["status", "search"];
  for (const key of keys) {
    const value = filters[key];
    if (value !== "" && value != null) params[key] = value;
  }
  return params;
};
