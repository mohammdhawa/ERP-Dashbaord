import test from "node:test";
import assert from "node:assert/strict";
import {
  emptySeriesForm,
  fromSeries,
  scheduleText,
  seriesFiltersFromSearch,
  seriesPatch,
  seriesProblems,
  seriesSearch,
  toSeriesForm,
  toSeriesParams,
} from "./seriesPayload.js";

const person = (id) => ({ id, full_name: `موظف ${id}` });
const filled = (patch = {}) => ({
  ...emptySeriesForm(),
  title: "تقرير أسبوعي",
  assigneeId: 12,
  frequency: "1",
  weekday: "0",
  startsOn: "2027-03-15",
  ...patch,
});

const series = {
  title: "تقرير أسبوعي",
  description: null,
  priority: { value: 2 },
  requires_attachment: false,
  assignee: person(12),
  collaborators: [person(5), person(7)],
  frequency: { value: 1 },
  weekday: 4,
  day_of_month: null,
  starts_on: "2027-03-15",
  ends_on: "2027-12-31",
};

test("an empty form names each missing field", () => {
  assert.deepEqual(seriesProblems(emptySeriesForm()), {
    title: "عنوان المهمة مطلوب.",
    assignee_id: "حدد المنفّذ.",
    weekday: "حدد يوم الأسبوع.",
    starts_on: "تاريخ البدء مطلوب.",
  });
});

test("الأحد is day 0, and is a day like any other", () => {
  assert.deepEqual(seriesProblems(filled()), {});
  assert.equal(toSeriesForm(filled()).get("weekday"), "0");
});

test("a monthly series takes a day from 1 to 31", () => {
  const monthly = (dayOfMonth) => seriesProblems(filled({ frequency: "2", dayOfMonth })).day_of_month;
  assert.equal(monthly(""), "حدد يوم الشهر.");
  for (const bad of ["0", "32", "1.5"]) assert.equal(monthly(bad), "يوم الشهر بين 1 و31.");
  assert.equal(monthly("31"), undefined);
});

test("an end before the start is refused", () => {
  assert.equal(seriesProblems(filled({ endsOn: "2027-03-14" })).ends_on, "تاريخ الانتهاء قبل تاريخ البدء.");
  assert.deepEqual(seriesProblems(filled({ endsOn: "2027-03-15" })), {});
});

test("only the day that fits the frequency is sent, and no due date", () => {
  const weekly = toSeriesForm(filled({ dayOfMonth: "15" }));
  assert.equal(weekly.get("frequency"), "1");
  assert.equal(weekly.has("day_of_month"), false);
  assert.equal(weekly.has("due_date"), false);
  assert.equal(weekly.has("ends_on"), false);
  const monthly = toSeriesForm(filled({ frequency: "2", dayOfMonth: "15", endsOn: "2027-12-31" }));
  assert.equal(monthly.get("day_of_month"), "15");
  assert.equal(monthly.has("weekday"), false);
  assert.equal(monthly.get("ends_on"), "2027-12-31");
});

test("an unchanged series sends nothing", () => {
  assert.deepEqual(seriesPatch(series, fromSeries(series)), {});
  const reordered = { ...fromSeries(series), collaborators: [person(7), person(5)] };
  assert.deepEqual(seriesPatch(series, reordered), {});
});

test("an edit sends what changed, and a schedule change whole", () => {
  const edit = (patch) => seriesPatch(series, { ...fromSeries(series), ...patch });
  assert.deepEqual(edit({ title: "جديد" }), { title: "جديد" });
  assert.deepEqual(edit({ weekday: "0" }), { frequency: 1, weekday: 0 });
  assert.deepEqual(edit({ frequency: "2", dayOfMonth: "31" }), { frequency: 2, day_of_month: 31 });
  assert.deepEqual(edit({ endsOn: "" }), { ends_on: null });
  assert.deepEqual(edit({ collaborators: [person(5)] }), { collaborator_ids: [5] });
  assert.deepEqual(edit({ collaborators: [] }), { collaborator_ids: [] });
});

test("who does it and when it began are never sent on edit", () => {
  assert.deepEqual(seriesPatch(series, { ...fromSeries(series), assigneeId: 99, startsOn: "2030-01-01" }), {});
});

test("the schedule in words", () => {
  assert.equal(scheduleText(series), "كل خميس");
  assert.equal(scheduleText({ ...series, weekday: 0 }), "كل أحد");
  const monthly = (day) => scheduleText({ frequency: { value: 2 }, day_of_month: day });
  assert.equal(monthly(15), "يوم 15 من كل شهر");
  assert.equal(monthly(28), "يوم 28 من كل شهر");
  assert.equal(monthly(29), "يوم 29 من كل شهر (أو آخر يوم فيه)");
  assert.equal(monthly(31), "يوم 31 من كل شهر (أو آخر يوم فيه)");
});

test("the list's address keeps its filters and drops what it does not know", () => {
  const read = (query) => seriesFiltersFromSearch((k) => new URLSearchParams(query).get(k));
  assert.deepEqual(read(""), { view: "assigned_by_me", state: "", assignee_id: "" });
  assert.deepEqual(read("view=unit&state=ended&assignee_id=12"), { view: "unit", state: "ended", assignee_id: "12" });
  assert.deepEqual(read("view=x&state=x&assignee_id=x"), { view: "assigned_by_me", state: "", assignee_id: "" });

  const filters = { view: "unit", state: "active", assignee_id: "" };
  assert.deepEqual(toSeriesParams(filters, 2, 15), { view: "unit", state: "active", page: 2, per_page: 15 });
  assert.equal(seriesSearch(filters, 1).toString(), "view=unit&state=active");
  assert.equal(seriesSearch(read(""), 3).toString(), "page=3");
});
