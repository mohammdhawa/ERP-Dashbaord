// Recurring tasks: the form, its edits, the schedule in words and the list's
// address (backend API doc §22.11). Pure.
import { SERIES_STATE_OPTIONS, WEEKDAY_OPTIONS } from "../../data/taskEnums.js";
import { isPositiveId } from "../../utils/filterValues.js";
import { taskPatch } from "./taskActs.js";
import { contentProblems, emptyContent, toContentForm } from "./taskPayload.js";

const WEEKLY = 1;

export const emptySeriesForm = () => ({
  ...emptyContent(),
  frequency: String(WEEKLY),
  weekday: "",
  dayOfMonth: "",
  startsOn: "",
  endsOn: "",
});

export const fromSeries = (series) => ({
  title: series.title ?? "",
  description: series.description ?? "",
  priority: String(series.priority.value),
  assigneeId: series.assignee?.id ?? "",
  requiresAttachment: series.requires_attachment === true,
  collaborators: series.collaborators ?? [],
  files: [],
  frequency: String(series.frequency.value),
  weekday: series.weekday == null ? "" : String(series.weekday),
  dayOfMonth: series.day_of_month == null ? "" : String(series.day_of_month),
  startsOn: series.starts_on,
  endsOn: series.ends_on ?? "",
});

const isWeekly = (form) => Number(form.frequency) === WEEKLY;

// The day goes with the frequency it fits; the other is refused by the server.
const schedule = (form) =>
  isWeekly(form)
    ? { frequency: Number(form.frequency), weekday: Number(form.weekday) }
    : { frequency: Number(form.frequency), day_of_month: Number(form.dayOfMonth) };

export const seriesProblems = (form) => {
  const problems = contentProblems(form);
  if (isWeekly(form)) {
    if (form.weekday === "") problems.weekday = "حدد يوم الأسبوع.";
  } else if (form.dayOfMonth === "") {
    problems.day_of_month = "حدد يوم الشهر.";
  } else {
    const day = Number(form.dayOfMonth);
    if (!Number.isInteger(day) || day < 1 || day > 31) problems.day_of_month = "يوم الشهر بين 1 و31.";
  }
  if (!form.startsOn) problems.starts_on = "تاريخ البدء مطلوب.";
  else if (form.endsOn && form.endsOn < form.startsOn) problems.ends_on = "تاريخ الانتهاء قبل تاريخ البدء.";
  return problems;
};

export const toSeriesForm = (form) => {
  const data = toContentForm(form);
  for (const [key, value] of Object.entries(schedule(form))) data.append(key, String(value));
  data.append("starts_on", form.startsOn);
  if (form.endsOn) data.append("ends_on", form.endsOn);
  return data;
};

const ids = (people) => (people ?? []).map((p) => p.id).sort((a, b) => a - b);

// PATCH: only what changed. The assignee and the start never change (Q10), and
// a schedule change is sent whole: the frequency with its day.
export const seriesPatch = (series, form) => {
  const before = fromSeries(series);
  const patch = taskPatch(series, form);
  if (JSON.stringify(schedule(form)) !== JSON.stringify(schedule(before))) Object.assign(patch, schedule(form));
  if (form.endsOn !== before.endsOn) patch.ends_on = form.endsOn || null;
  if (ids(form.collaborators).join() !== ids(series.collaborators).join())
    patch.collaborator_ids = form.collaborators.map((p) => p.id);
  return patch;
};

// «كل خميس»: the day's name without its article.
export const scheduleText = (series) => {
  if (series.frequency.value === WEEKLY) {
    const day = WEEKDAY_OPTIONS.find((o) => o.value === series.weekday);
    return day ? `كل ${day.label.replace(/^ال/, "")}` : "—";
  }
  const day = series.day_of_month;
  return `يوم ${day} من كل شهر${day > 28 ? " (أو آخر يوم فيه)" : ""}`;
};

export const SERIES_VIEWS = [
  { value: "assigned_by_me", label: "ما أسندتُه" },
  { value: "unit", label: "كل ما في وحدتي" },
];

const known = (options, value, fallback) => (options.some((o) => o.value === value) ? value : fallback);

export const seriesFiltersFromSearch = (get) => ({
  view: known(SERIES_VIEWS, get("view"), SERIES_VIEWS[0].value),
  state: known(SERIES_STATE_OPTIONS, get("state"), ""),
  assignee_id: isPositiveId(get("assignee_id")) ? get("assignee_id") : "",
});

export const toSeriesParams = (filters, page, perPage) => ({
  view: filters.view,
  ...(filters.state && { state: filters.state }),
  ...(filters.assignee_id && { assignee_id: filters.assignee_id }),
  page,
  per_page: perPage,
});

export const seriesSearch = (filters, page) => {
  const search = new URLSearchParams();
  if (filters.view !== SERIES_VIEWS[0].value) search.set("view", filters.view);
  if (filters.state) search.set("state", filters.state);
  if (filters.assignee_id) search.set("assignee_id", filters.assignee_id);
  if (page > 1) search.set("page", String(page));
  return search;
};
