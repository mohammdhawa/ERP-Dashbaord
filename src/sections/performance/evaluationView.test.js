import test from "node:test";
import assert from "node:assert/strict";
import {
  afterAct,
  evidenceOf,
  movedLines,
  partLines,
  passQuestion,
  reasonProblem,
  refusalOf,
  returnable,
  sectionsOf,
  sideText,
} from "./evaluationView.js";

const criterion = (n, manager, hr) => ({ criterion: n, code: `0${n}`, label: `م${n}`, weight: 10, manager, hr });

test("both while reopened, one otherwise", () => {
  const work = { result: null };
  const published = { number: 1, approved_at: "2027-04-25T10:00:00+03:00", detail: { result: "82.5" } };
  assert.deepEqual(sectionsOf({ work, published }).map((s) => s.key), ["work", "published"]);
  assert.deepEqual(sectionsOf({ work: null, published }), [
    { key: "published", title: "النتيجة المعتمدة", detail: published.detail, approvedAt: "2027-04-25" },
  ]);
  assert.deepEqual(sectionsOf({ work: null, published: null }), []);
});

test("a side reads as entered", () => {
  assert.equal(sideText(null), "—");
  assert.equal(sideText({ not_available: true, score: null }), "غير متاح");
  assert.equal(sideText({ not_available: false, score: 4 }), "4");
});

test("only the parts asked may be returned", () => {
  assert.deepEqual(returnable({ parts: { manager: { asked: true }, hr: { asked: false } } }), [{ key: "manager", label: "المدير" }]);
  assert.equal(returnable({ parts: { manager: { asked: true }, hr: { asked: true } } }).length, 2);
});

test("which parts are in, and nothing of them", () => {
  const parts = {
    manager: { asked: true, submitted: true, submitted_at: "2027-04-05T09:00:00+03:00", submitted_by: { full_name: "سامر حسن" } },
    hr: { asked: true, submitted: false, submitted_at: null, submitted_by: null },
  };
  assert.deepEqual(partLines({ parts }), [
    { key: "manager", label: "المدير", text: "رفعه سامر حسن في 2027-04-05" },
    { key: "hr", label: "الموارد البشرية", text: "لم يُرفع" },
  ]);
});

test("what moved says from and to", () => {
  const evaluation = {
    work: { criteria: [criterion(1, null, { proposed: null }), criterion(3, { proposed: 4 }, null)] },
    moved: [
      { criterion: 3, proposed: 5, figures: { counted: 16, on_time: 16 } },
      { criterion: 1, proposed: 5, figures: { absences: 0, late: 0, early: 0, missing_checkouts: 0 } },
    ],
  };
  const [tasks, attendance] = movedLines(evaluation);
  assert.deepEqual(tasks, { criterion: 3, code: "03", label: "م3", was: "4", now: "5", summary: "16 من 16 في موعدها" });
  assert.equal(attendance.was, "لا مقترح");
  assert.deepEqual(movedLines({ work: null, moved: [] }), []);
});

test("evidence comes from either part", () => {
  const days = [{ date: "2027-01-05", kind: "late", minutes: 20 }];
  const work = {
    criteria: [
      criterion(1, null, { figures: { days } }),
      criterion(3, { figures: { counted: 4, on_time: 4 } }, null),
      criterion(5, { figures: null }, null),
    ],
  };
  const found = evidenceOf({ work, published: null, evidence: { 3: [{ id: 9 }] } });
  assert.deepEqual(found.map((c) => c.criterion), [1, 3]);
  assert.deepEqual(found[1].evidence, [{ id: 9 }]);
  assert.deepEqual(evidenceOf({ work, published: null, evidence: [] }).map((c) => c.criterion), [1]);
  assert.deepEqual(evidenceOf({ work: null, published: { detail: work }, evidence: [] }).map((c) => c.criterion), [1]);
  assert.deepEqual(evidenceOf({ work: null, published: null, evidence: [] }), []);
});

test("verifying one with too little says it ends", () => {
  const ends = "الأوزان المُقيَّمة أقل من الحد: يُغلق التقييم بلا إصدار نتيجة.";
  const goesOn = "ينتقل التقييم إلى الخطوة التالية.";
  assert.equal(passQuestion({ status: 3, work: { result: null }, published: null }).text, ends);
  assert.equal(passQuestion({ status: 3, work: { result: null }, published: { number: 1 } }).text, goesOn);
  assert.equal(passQuestion({ status: 3, work: { result: "82.5" }, published: null }).text, goesOn);
  assert.equal(passQuestion({ status: 2, work: { result: null }, published: null }).text, goesOn);
});

test("a reason has its length", () => {
  const limits = { min: 5, max: 1000 };
  assert.equal(reasonProblem("  ", limits), "السبب مطلوب.");
  assert.equal(reasonProblem(" abc ", limits), "اكتب 5 أحرف على الأقل.");
  assert.equal(reasonProblem("ا".repeat(1001), limits), "لا يزيد على 1000 حرف.");
  assert.equal(reasonProblem("راجع الجودة", limits), null);
});

test("an act whose re-read is refused is done, not failed", () => {
  assert.equal(afterAct(403), "leave");
  assert.equal(afterAct(404), "leave");
  assert.equal(afterAct(null), "stay");
  assert.equal(afterAct(500), "stay");
});

test("a refusal under a field keeps the page, one that means it moved on re-reads", () => {
  assert.deepEqual(refusalOf({ status: 422, errors: { reason: ["…"] } }), { reread: false, keepOpen: true });
  assert.deepEqual(refusalOf({ status: 422, errors: null }), { reread: true, keepOpen: true });
  assert.deepEqual(refusalOf({ status: 403 }), { reread: true, keepOpen: false });
  assert.deepEqual(refusalOf({ status: 500 }), { reread: false, keepOpen: true });
});

test("one closed with no result is not called work in progress", () => {
  const work = { criteria: [] };
  assert.equal(sectionsOf({ work, published: null, not_issued_reason: { value: 2, label: "…" } })[0].title, "الدرجات المُدخلة");
  assert.equal(sectionsOf({ work, published: null, not_issued_reason: null })[0].title, "قيد العمل");
});
