import test from "node:test";
import assert from "node:assert/strict";
import { editForm, formHints, formProblems, sameDetails, startForm, toBody, toPatch, withDetails } from "./contractForm.js";

const KINDS = [
  { value: 1, label: "قصير", ends_on: "required", proposed_months: 3 },
  { value: 2, label: "طويل", ends_on: "required", proposed_months: 12 },
  { value: 3, label: "نقل", ends_on: "optional", proposed_months: null },
  { value: 4, label: "مفتوح", ends_on: "none", proposed_months: null },
];
const last = { id: 9, kind: { value: 1, label: "قصير" }, starts_on: "2026-10-20", ends_on: "2027-01-20", counts_until: "2027-01-20", note: "سابق" };
const today = "2026-12-30";
const record = { contracts: [last], kinds: KINDS, hire_date: "2026-10-01" };

test("the form starts from what is on the record", () => {
  const renewal = startForm(record);
  assert.deepEqual([renewal.kind, renewal.starts_on, renewal.ends_on, renewal.note], ["1", "2027-01-20", "2027-04-20", ""]);
  const first = startForm({ ...record, contracts: [] });
  assert.deepEqual([first.kind, first.starts_on, first.ends_on], ["", "", ""]);
  assert.equal(startForm({ ...record, contracts: [{ ...last, ends_on: null }] }).starts_on, "");
});

test("the last day is proposed until it is typed", () => {
  let form = withDetails(startForm(record), { kind: "2" }, KINDS);
  assert.equal(form.ends_on, "2028-01-20");
  form = withDetails(form, { ends_on: "2027-12-31" }, KINDS);
  assert.equal(withDetails(form, { starts_on: "2027-02-01" }, KINDS).ends_on, "2027-12-31");
  const open = withDetails(form, { kind: "4" }, KINDS);
  assert.deepEqual([open.ends_on, open.ends_typed], ["", false]);
  assert.equal(withDetails(editForm(last), { starts_on: "2026-10-25" }, KINDS).ends_on, "2027-01-20");
});

test("what is missing, in the server's words", () => {
  const empty = startForm({ ...record, contracts: [] });
  assert.deepEqual(formProblems(empty, KINDS), { kind: "نوع العقد مطلوب.", starts_on: "أول يوم في العقد مطلوب." });
  const at = (patch) => formProblems({ ...startForm(record), ...patch }, KINDS);
  assert.equal(at({ ends_on: "" }).ends_on, "آخر يوم في العقد مطلوب لهذا النوع.");
  assert.equal(at({ ends_on: "2027-01-19" }).ends_on, "آخر يوم في العقد لا يمكن أن يسبق أوله.");
  assert.deepEqual(at({ kind: "3", ends_on: "" }), {});
  assert.equal(at({ copy: "file" }).file, "الملف مطلوب.");
  assert.equal(at({ copy: "paper" }).employee_document_id, "اختر ورقة من ملف الموظف.");
});

test("a year typed too late is said", () => {
  const form = withDetails(startForm(record), { starts_on: "2037-01-20" }, KINDS);
  assert.deepEqual(formHints(form, record, { today }), ["بين هذا العقد والعقد السابق 3652 يوماً بلا عقد.", "المدة: 3 أشهر"]);
  assert.deepEqual(formHints(startForm(record), record, { today }), ["المدة: 3 أشهر"]);
});

test("an older contract typed afterwards, and one before the hire date", () => {
  const older = { ...startForm(record), starts_on: "2026-07-01", ends_on: "2026-10-01" };
  assert.deepEqual(formHints(older, record, { today }), [
    "يبدأ قبل تاريخ التعيين (2026-10-01).",
    "بين هذا العقد والعقد التالي 18 يوماً بلا عقد.",
    "المدة: 3 أشهر",
  ]);
  assert.deepEqual(formHints(editForm(last), record, { today, id: last.id }), ["المدة: 3 أشهر"]);
});

test("a yes covers only the dates it was given for", () => {
  const asked = startForm(record);
  assert.ok(sameDetails(asked, { ...asked, note: "x" }));
  assert.ok(!sameDetails(asked, { ...asked, ends_on: "2027-04-21" }));
  assert.equal("confirm_shortening" in toBody(asked), false);
  assert.equal(toBody(asked, { confirmed: true }).confirm_shortening, true);
  const scan = new File(["%PDF"], "عقد.pdf", { type: "application/pdf" });
  const sent = toBody({ ...asked, copy: "file", file: scan }, { confirmed: true });
  assert.deepEqual([sent.get("confirm_shortening"), sent.get("file").name, sent.get("starts_on")], ["1", "عقد.pdf", "2027-01-20"]);
});

test("a correction sends what changed", () => {
  const start = editForm(last);
  assert.deepEqual(toPatch(start, start), {});
  assert.deepEqual(toPatch({ ...start, note: "" }, start), { note: null });
  assert.deepEqual(toPatch(withDetails(start, { kind: "4" }, KINDS), start), { kind: 4, ends_on: null });
});

test("a year half typed, or with a digit too many, breaks nothing", () => {
  for (const starts_on of ["0002-01-20", "20277-01-20"]) {
    const form = withDetails(startForm(record), { starts_on }, KINDS);
    assert.equal(form.ends_on, "", starts_on);
    assert.deepEqual(formHints(form, record, { today }), []);
    assert.equal(formProblems(form, KINDS).starts_on, "أول يوم في العقد غير صالح.");
  }
  const form = withDetails(startForm(record), { ends_on: "20277-04-20" }, KINDS);
  assert.equal(formProblems(form, KINDS).ends_on, "آخر يوم في العقد غير صالح.");
  assert.deepEqual(formHints(form, record, { today }), []);
});

test("a first contract that has not begun is said, a renewal's is not", () => {
  const none = { ...record, contracts: [] };
  const form = withDetails(startForm(none), { kind: "2", starts_on: "2027-02-01" }, KINDS);
  assert.deepEqual(formHints(form, none, { today }), ["لم يبدأ بعد: يبقى الموظف بلا عقد حتى 2027-02-01.", "المدة: 12 شهراً"]);
  assert.deepEqual(formHints({ ...form, starts_on: today }, none, { today }), ["المدة: 13 شهراً ويومان"]);
  const only = { ...record, contracts: [{ ...last, starts_on: "2027-10-20", ends_on: "2028-01-20" }] };
  assert.match(formHints(editForm(only.contracts[0]), only, { today, id: last.id })[0], /^لم يبدأ بعد/);
});

test("passing through a kind with no last day gives back the one that was there", () => {
  const start = { ...editForm(last), ends_on: "2027-06-30" };
  const open = withDetails(start, { kind: "4" }, KINDS);
  assert.equal(open.ends_on, "");
  const back = withDetails(open, { kind: "1" }, KINDS);
  assert.equal(back.ends_on, "2027-06-30");
  assert.deepEqual(back, start);
});

test("the last day of the calendar breaks nothing", () => {
  const form = { ...startForm(record), ends_on: "9999-12-31" };
  assert.deepEqual(formHints(form, record, { today }), []);
  assert.equal(formProblems(form, KINDS).ends_on, "آخر يوم في العقد غير صالح.");
});
