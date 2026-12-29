import test from "node:test";
import assert from "node:assert/strict";
import { myRowView, reviewProblems } from "./mineView.js";

const issued = (over = {}) => ({
  id: 31,
  cycle: { id: 2, label: "الربع الأول 2027" },
  issued: true,
  message: null,
  result: "82.5",
  band: 2,
  band_label: "جيد جداً",
  published_at: "2027-04-25T10:00:00+03:00",
  acknowledged_at: null,
  review: { can_request: true, until: "2027-05-02", state: null, changed: null },
  ...over,
});

test("a not-issued row says only that", () => {
  const view = myRowView({ id: 32, cycle: { id: 3, label: "الربع الثاني 2027" }, issued: false, message: "لم يصدر تقييم عن هذا الربع.", result: null, band: null, band_label: null, published_at: null, acknowledged_at: null, review: null });
  assert.equal(view.issued, false);
  assert.equal(view.result, "لم يصدر تقييم عن هذا الربع.");
  assert.equal(view.band, null);
  assert.equal(view.canAcknowledge, false);
  assert.equal(view.canRequest, false);
  assert.equal(view.reviewText, null);
});

test("an issued row: result, band, the date, and what may be done", () => {
  const view = myRowView(issued());
  assert.deepEqual([view.quarter, view.result, view.band, view.outDate], ["الربع الأول 2027", "82.5", "جيد جداً", "2027-04-25"]);
  assert.equal(view.canAcknowledge, true);
  assert.equal(view.canRequest, true);
  assert.equal(view.requestUntil, "2027-05-02");
  assert.equal(myRowView(issued({ acknowledged_at: "2027-04-26T09:00:00+03:00" })).acknowledged, "2027-04-26");
  assert.equal(myRowView(issued({ acknowledged_at: "2027-04-26T09:00:00+03:00" })).canAcknowledge, false);
});

test("the review's state in words", () => {
  assert.equal(myRowView(issued({ review: { can_request: false, until: "2027-05-02", state: "open", changed: null } })).reviewText, "طلب المراجعة قيد النظر");
  assert.equal(myRowView(issued({ review: { can_request: false, until: null, state: "closed", changed: true } })).reviewText, "أُغلق الطلب: تغيّرت النتيجة");
  assert.equal(myRowView(issued({ review: { can_request: false, until: null, state: "closed", changed: false } })).reviewText, "أُغلق الطلب: لم تتغيّر النتيجة");
});

test("a review needs a reason of 10 to 2000", () => {
  assert.equal(reviewProblems("قصير"), "اكتب سبباً من 10 أحرف على الأقل.");
  assert.equal(reviewProblems("أ".repeat(2001)), "لا يزيد السبب على 2000 حرف.");
  assert.equal(reviewProblems("أرى أن درجة الجودة لم تحسب المحضر"), null);
});
