import test from "node:test";
import assert from "node:assert/strict";
import { lineProblems, linesFrom, sameLines, serverProblems, toPut } from "./requiredLines.js";

const driver = { value: 4, label: "سائق" };

test("a line left with no titles is a problem, not a line for nobody", () => {
  const [line] = linesFrom([{ type: { value: 8, label: "أخرى" }, for_everyone: false, job_titles: [] }]);
  assert.deepEqual(lineProblems([line]), { 0: "اختر مسمى وظيفياً واحداً على الأقل، أو اجعلها للجميع." });
});

test("a line as the server gives it", () => {
  assert.deepEqual(linesFrom([{ type: { value: 8, label: "أخرى" }, for_everyone: false, job_titles: [{ id: 4, name: "سائق" }] }]), [
    { type: 8, for_everyone: false, job_titles: [driver] },
  ]);
});

test("a type stands once, and a new line needs one", () => {
  const cv = { type: 6, for_everyone: true, job_titles: [] };
  assert.deepEqual(lineProblems([cv, cv]), { 1: "كل نوع يرد مرة واحدة في القائمة." });
  assert.deepEqual(lineProblems([{ ...cv, type: "" }, { ...cv, type: "" }]), { 0: "نوع الورقة مطلوب.", 1: "نوع الورقة مطلوب." });
  assert.deepEqual(lineProblems([cv]), {});
});

test("what is sent, and what counts as a change", () => {
  const lines = [
    { type: 6, for_everyone: true, job_titles: [driver] },
    { type: 8, for_everyone: false, job_titles: [driver] },
  ];
  assert.deepEqual(toPut(lines), {
    requirements: [
      { type: 6, for_everyone: true },
      { type: 8, for_everyone: false, job_title_ids: [4] },
    ],
  });
  assert.ok(sameLines(lines, [...lines].reverse()));
  assert.ok(!sameLines(lines, lines.slice(1)));
  // Titles kept aside while a line is for everyone are not a change.
  assert.ok(sameLines(lines, [{ ...lines[0], job_titles: [] }, lines[1]]));
});

test("the server's refusal stands beside its line", () => {
  assert.deepEqual(
    serverProblems({ "requirements.1.job_title_ids.0": ["المسمى الوظيفي المحدد غير موجود أو تم حذفه."], "requirements.1.type": ["x"] }),
    { 1: "المسمى الوظيفي المحدد غير موجود أو تم حذفه." }
  );
});
