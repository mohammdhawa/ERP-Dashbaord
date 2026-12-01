import test from "node:test";
import assert from "node:assert/strict";
import { FONT_SIZES, MAX_BODY_BYTES, bodyBytes, chipKeys, placeholderCatalog, unknownChips } from "./pageChips.js";

test("the catalogue offers the template's fields and the system values", () => {
  const catalog = placeholderCatalog([{ key: "subject", label: "الموضوع" }], false);
  assert.ok(catalog.some((c) => c.key === "field.subject" && c.label === "الموضوع" && c.group === "حقول القالب"));
  for (const key of [
    "system.export_number",
    "system.import_number",
    "system.reference",
    "system.date",
    "system.creator_name",
    "system.creator_unit",
  ])
    assert.ok(catalog.some((c) => c.key === key), key);
  assert.ok(!catalog.some((c) => c.key.startsWith("recipient.")));
});

test("the recipient's values only for a for-employees template", () => {
  const keys = placeholderCatalog([], true).map((c) => c.key);
  for (const key of ["recipient.name", "recipient.job_title", "recipient.unit", "recipient.employee_number"])
    assert.ok(keys.includes(key), key);
});

test("the chips are read from the page in order", () => {
  assert.deepEqual(
    chipKeys('<p><span data-placeholder="field.a">أ</span> و <span data-placeholder="system.date">ت</span></p>'),
    ["field.a", "system.date"]
  );
  assert.deepEqual(chipKeys("<p>نص</p>"), []);
});

test("a chip whose field is gone is named before saving", () => {
  assert.deepEqual(unknownChips('<span data-placeholder="field.old">x</span><span data-placeholder="field.old">x</span>', placeholderCatalog([], false)), [
    "field.old",
  ]);
  assert.deepEqual(unknownChips('<span data-placeholder="system.date">x</span>', placeholderCatalog([], false)), []);
});

test("the page is measured in UTF-8 bytes, as the server counts it", () => {
  assert.equal(bodyBytes("ع"), 2);
  assert.equal(MAX_BODY_BYTES, 204800);
  assert.equal(FONT_SIZES[0], "8pt");
  assert.equal(FONT_SIZES.at(-1), "36pt");
});
