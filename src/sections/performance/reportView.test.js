import test from "node:test";
import assert from "node:assert/strict";
import {
  bandSpread,
  criteriaRows,
  keptFor,
  narrowed,
  notIssued,
  ofQuarters,
  optionMatches,
  personColumns,
  rateText,
  requestKey,
  shown,
  sorted,
} from "./reportView.js";

test("an answer shows only under the request it was asked with", () => {
  const answer = { key: "/a?year=2027", data: { n: 1 } };
  assert.deepEqual(keptFor(answer, "/a?year=2027"), { n: 1 });
  assert.equal(keptFor(answer, "/a?year=2026"), null);
  assert.equal(keptFor(null, "/a"), null);
});

test("the same request has one key, whatever the order", () => {
  assert.equal(requestKey("/a", { year: "2027", quarter: "1" }), "/a?quarter=1&year=2027");
  assert.equal(requestKey("/a", { quarter: "1", year: "2027" }), "/a?quarter=1&year=2027");
  assert.equal(requestKey("/a", {}), "/a");
});

test("no results, no shares", () => {
  assert.deepEqual(bandSpread({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }).map((b) => b.share), [0, 0, 0, 0, 0]);
  assert.equal(shown(null), "—");
  assert.equal(shown(undefined), "—");
  assert.equal(shown(0), 0);
});

test("the spread is each band's part of the whole", () => {
  assert.deepEqual(
    bandSpread({ 1: 1, 2: 3, 3: 0, 4: 0, 5: 0 }).map((b) => [b.label, b.count, b.share]).slice(0, 2),
    [["ممتاز", 1, 25], ["جيد جداً", 3, 75]]
  );
});

test("what was not issued is neither issued nor on its way", () => {
  assert.equal(notIssued({ evaluated: 9, issued: 2, pending: 6 }), 1);
});

test("the eight criteria, each with its average or none", () => {
  const rows = criteriaRows({ 1: "4.00", 2: null });
  assert.equal(rows.length, 8);
  assert.deepEqual(rows[0], { criterion: 1, code: "01", label: "الالتزام بالدوام", average: "4.00" });
  assert.equal(rows[1].average, null);
});

test("a quarter not issued keeps its column", () => {
  const columns = personColumns({
    quarters: [
      {
        year: 2027, quarter: 1, label: "الربع الأول 2027", state: "issued", result: "80.0", band: 2, unit: { id: 4, name: "قسم B" },
        criteria: [{ criterion: 1, score: 4 }, { criterion: 2, score: null }], attendance: null, tasks: null, training_need: null,
      },
      {
        year: 2027, quarter: 2, label: "الربع الثاني 2027", state: "not_issued", result: null, band: null, unit: null,
        not_issued_reason: { value: 3, label: "أيام العمل أقل من الحد الأدنى" }, criteria: [], attendance: null, tasks: null, training_need: null,
      },
      { year: 2027, quarter: 3, label: "الربع الثالث 2027", state: "not_issued", result: null, not_issued_reason: null, criteria: [] },
    ],
  });
  assert.deepEqual(
    columns.map((c) => c.result),
    ["80.0 · جيد جداً", "لم يصدر: أيام العمل أقل من الحد الأدنى", "لم يصدر"]
  );
  assert.deepEqual(columns.map((c) => [c.key, c.issued]), [["2027-1", true], ["2027-2", false], ["2027-3", false]]);
  assert.deepEqual(columns[0].scores, { 1: 4, 2: null });
  assert.deepEqual(columns[1].scores, {});
});

test("sorting reads numbers as numbers and puts a missing one last", () => {
  const rows = [{ v: 9 }, { v: null }, { v: 10 }];
  const by = (sort) => sorted(rows, sort, (row, key) => row[key]).map((row) => row.v);
  assert.deepEqual(by("v"), [9, 10, null]);
  assert.deepEqual(by("-v"), [10, 9, null]);
  assert.deepEqual(by(""), [9, null, 10]);
});

test("sorting reads words as words and keeps ties in the server's order", () => {
  const rows = [{ id: 1, v: "ياسر" }, { id: 2, v: "أحمد" }, { id: 3, v: "ياسر" }];
  assert.deepEqual(sorted(rows, "v", (row) => row.v).map((row) => row.id), [2, 1, 3]);
  assert.deepEqual(sorted(rows, "-v", (row) => row.v).map((row) => row.id), [1, 3, 2]);
});

test("a name is found however its أ, ة, ى and tatweel are typed", () => {
  const rows = [{ employee: { full_name: "أحمد فاطمة مصطفى", employee_number: "700000004" } }];
  for (const term of ["احمد", "إحمد", "فاطمه", "مصطفي", "أحـمد"]) {
    assert.deepEqual(narrowed(rows, term), rows, term);
  }
  assert.deepEqual(narrowed(rows, "محمود"), []);
});

test("a picker searches what it shows, never the id behind it", () => {
  const option = { value: "12", label: "أحمد علي — 700000004" };
  assert.equal(optionMatches(option, "احمد"), true);
  assert.equal(optionMatches(option, "0004"), true);
  assert.equal(optionMatches(option, ""), true);
  assert.equal(optionMatches(option, "12"), false);
});

test("a name or a number narrows the people", () => {
  const rows = [
    { employee: { full_name: "ليلى أحمد", employee_number: "700000004" } },
    { employee: { full_name: "Omar Saleh", employee_number: "E-12" } },
  ];
  assert.deepEqual(narrowed(rows, " ليلى  أحمد "), [rows[0]]);
  assert.deepEqual(narrowed(rows, "omar"), [rows[1]]);
  assert.deepEqual(narrowed(rows, "e-1"), [rows[1]]);
  assert.deepEqual(narrowed(rows, "  "), rows);
  assert.deepEqual(narrowed(rows, "لا أحد"), []);
});

test("the annual result says how many quarters it is of", () => {
  assert.deepEqual([1, 2, 3, 4].map(ofQuarters), ["من ربع واحد", "من ربعين", "من 3 أرباع", "من 4 أرباع"]);
});

test("a rate nothing was counted for is missing, not zero", () => {
  assert.equal(rateText({ on_time_rate: null }), "—");
  assert.equal(rateText({ on_time_rate: 0 }), "0%");
});
