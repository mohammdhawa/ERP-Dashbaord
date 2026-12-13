import test from "node:test";
import assert from "node:assert/strict";
import { dayStatusText } from "./attendanceEnums.js";

test("an official holiday's day names the holiday", () => {
  assert.equal(dayStatusText({ status: 7, status_label: "عطلة", holiday: "عيد الفطر" }), "عطلة رسمية: عيد الفطر");
});

test("any other day shows the server's label", () => {
  assert.equal(dayStatusText({ status: 7, status_label: "عطلة", holiday: null }), "عطلة");
  assert.equal(dayStatusText({ status: 6, status_label: "غائب" }), "غائب");
});
