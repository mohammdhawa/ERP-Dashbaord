import test from "node:test";
import assert from "node:assert/strict";
import {
  fieldsProblems,
  fromTemplate,
  pageWasCleaned,
  prefixProblem,
  templatePickerParams,
  toTemplateBody,
} from "./templatePayload.js";

const form = (overrides = {}) => ({
  name: " طلب صرف ",
  categoryId: "2",
  description: "",
  isActive: true,
  forEmployees: false,
  showLetterhead: true,
  referencePrefix: " re ",
  fields: [],
  pageMode: "body",
  body: "<p>نص</p>",
  layoutKey: "",
  ...overrides,
});

test("a page template sends the body and no layout key", () => {
  const body = toTemplateBody(form());
  assert.equal(body.name, "طلب صرف");
  assert.equal(body.category_id, 2);
  assert.equal(body.reference_prefix, "RE");
  assert.equal(body.body, "<p>نص</p>");
  assert.ok(!("layout_key" in body));
  assert.equal(body.is_active, true);
});

test("a layout template sends the layout key and no body", () => {
  const body = toTemplateBody(form({ pageMode: "layout", layoutKey: "purchase_request" }));
  assert.equal(body.layout_key, "purchase_request");
  assert.ok(!("body" in body));
});

test("each field sends only what its type takes", () => {
  const body = toTemplateBody(
    form({
      fields: [
        { key: "subject", label: " الموضوع ", type: "text", required: true, options: ["x"], columns: [{ key: "a", label: "أ" }] },
        { key: "kind", label: "النوع", type: "select", required: false, options: [" نقدي ", "", "شيك"] },
        { key: "items", label: "البنود", type: "table", required: false, columns: [{ key: "name", label: " الصنف " }] },
      ],
    })
  );
  assert.deepEqual(body.fields[0], { key: "subject", label: "الموضوع", type: "text", required: true });
  assert.deepEqual(body.fields[1].options, ["نقدي", "شيك"]);
  assert.ok(!("columns" in body.fields[1]));
  assert.deepEqual(body.fields[2].columns, [{ key: "name", label: "الصنف" }]);
  assert.ok(!("options" in body.fields[2]));
});

test("the fields are checked in the server's words", () => {
  assert.deepEqual(fieldsProblems([{ key: "Bad", label: "x", type: "text" }]), [
    "مفتاح الحقل يبدأ بحرف إنجليزي صغير ويتكوّن من أحرف إنجليزية صغيرة وأرقام و _ فقط.",
  ]);
  assert.deepEqual(
    fieldsProblems([
      { key: "subject", label: "أ", type: "text" },
      { key: "subject", label: "ب", type: "text" },
    ]),
    ["مفتاح الحقل «subject» مكرر."]
  );
  assert.deepEqual(fieldsProblems([{ key: "kind", label: "النوع", type: "select", options: [] }]), [
    "حقل القائمة «النوع» يحتاج إلى خيار واحد على الأقل.",
  ]);
  assert.deepEqual(fieldsProblems([{ key: "items", label: "البنود", type: "table", columns: [] }]), [
    "حقل الجدول «البنود» يحتاج إلى عمود واحد على الأقل.",
  ]);
  assert.deepEqual(fieldsProblems([{ key: "a", label: " ", type: "text" }]), ["تسمية الحقل مطلوبة."]);
  assert.deepEqual(fieldsProblems(Array.from({ length: 51 }, (_, i) => ({ key: `f${i}`, label: "x", type: "text" }))), [
    "لا تزيد حقول القالب على 50.",
  ]);
});

test("the reference prefix is 2 to 10 capital English letters", () => {
  assert.equal(prefixProblem("R"), "بادئة المرجع من 2 إلى 10 أحرف إنجليزية كبيرة.");
  assert.equal(prefixProblem("re"), null);
  assert.equal(prefixProblem("RE1"), "بادئة المرجع من 2 إلى 10 أحرف إنجليزية كبيرة.");
});

test("a saved template reads back into the form", () => {
  const back = fromTemplate({
    id: 4,
    name: "طلب شراء",
    category: { id: 2, name: "مالية" },
    description: null,
    is_active: true,
    for_employees: false,
    show_letterhead: true,
    reference_prefix: "PR",
    fields: [{ key: "items", label: "البنود", type: "table", required: true, columns: [{ key: "name", label: "الصنف" }] }],
    body: null,
    layout_key: "purchase_request",
  });
  assert.equal(back.pageMode, "layout");
  assert.equal(back.categoryId, "2");
  assert.equal(back.layoutKey, "purchase_request");
  assert.equal(back.description, "");
  assert.deepEqual(toTemplateBody(back).fields, [
    { key: "items", label: "البنود", type: "table", required: true, columns: [{ key: "name", label: "الصنف" }] },
  ]);
});

test("the pickers ask for active templates only, whoever the reader is", () => {
  // A template manager's list defaults to every status (§20.15); creating
  // refuses an inactive template, so the pickers must never offer one.
  assert.deepEqual(templatePickerParams({ forEmployees: false, categoryId: "", query: "" }), {
    for_employees: 0,
    status: "active",
    per_page: 50,
  });
  assert.deepEqual(templatePickerParams({ forEmployees: true, categoryId: "3", query: "عقد" }), {
    for_employees: 1,
    status: "active",
    per_page: 50,
    category_id: "3",
    search: "عقد",
  });
});

// What the editor sends against what the server stored (seen on the walk,
// 2026-12-01): the server drops the styles' trailing ";" and the table's
// colgroup and min-width, which the editor adds and printing never used.
const SENT =
  '<h1 style="text-align: right;">Heading</h1><table style="min-width: 50px;"><colgroup><col style="min-width: 25px;"><col style="min-width: 25px;"></colgroup><tbody><tr><td style="text-align: right;"><p style="text-align: right;">1</p></td><td><p>2</p></td></tr></tbody></table><div class="page-break"></div><p style="text-align: right;">Page two <span data-placeholder="system.date">التاريخ</span></p>';
const STORED =
  '<h1 style="text-align: right">Heading</h1><table><tbody><tr><td style="text-align: right"><p style="text-align: right">1</p></td><td><p>2</p></td></tr></tbody></table><div class="page-break"></div><p style="text-align: right">Page two <span data-placeholder="system.date">التاريخ</span></p>';

test("a page the server only reformatted was not cleaned", () => {
  assert.equal(pageWasCleaned(SENT, STORED), false);
  assert.equal(pageWasCleaned(STORED, STORED), false);
});

test("a pasted image the server removed was cleaned", () => {
  const sent = '<p>نص <img src="data:image/png;base64,AAAA"></p>';
  assert.equal(pageWasCleaned(sent, "<p>نص </p>"), true);
});

test("text the server removed was cleaned", () => {
  assert.equal(pageWasCleaned("<p>a</p><script>alert(1)</script>", "<p>a</p>"), true);
});

test("a chip the server removed was cleaned", () => {
  const sent = '<p>x <span data-placeholder="system.date">التاريخ</span></p>';
  assert.equal(pageWasCleaned(sent, "<p>x التاريخ</p>"), true);
});
