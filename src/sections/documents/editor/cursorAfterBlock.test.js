import test from "node:test";
import assert from "node:assert/strict";
import { Schema } from "@tiptap/pm/model";
import { EditorState, NodeSelection } from "@tiptap/pm/state";
import { cursorAfterBlock } from "./cursorAfterBlock.js";

const schema = new Schema({
  nodes: {
    doc: { content: "block+" },
    paragraph: { group: "block", content: "text*" },
    pageBreak: { group: "block", atom: true, selectable: true },
    text: {},
  },
});
const p = (text) => schema.nodes.paragraph.create(null, text ? schema.text(text) : null);
const br = () => schema.nodes.pageBreak.create();

// The state a page break leaves when it replaced an empty last line: the
// break itself selected, so the next key typed would replace it.
const selectedBreak = (nodes) => {
  const doc = schema.nodes.doc.create(null, nodes);
  let at = null;
  doc.forEach((node, offset) => {
    if (node.type.name === "pageBreak" && at === null) at = offset;
  });
  return EditorState.create({ doc, selection: NodeSelection.create(doc, at) });
};

test("a break at the end gets a new line after it, with the cursor in it", () => {
  const state = selectedBreak([p("a"), br()]);
  const tr = cursorAfterBlock(state.tr);
  const next = state.apply(tr);
  assert.deepEqual(
    next.doc.content.content.map((n) => n.type.name),
    ["paragraph", "pageBreak", "paragraph"]
  );
  assert.equal(next.selection.empty, true);
  assert.equal(next.selection.$from.parent.type.name, "paragraph");
  assert.equal(next.selection.$from.index(0), 2);
});

test("typing after a break at the end keeps the break", () => {
  const state = selectedBreak([p("a"), br()]);
  const next = state.apply(cursorAfterBlock(state.tr));
  const typed = next.apply(next.tr.insertText("Page two"));
  assert.deepEqual(
    typed.doc.content.content.map((n) => n.type.name),
    ["paragraph", "pageBreak", "paragraph"]
  );
  assert.equal(typed.doc.lastChild.textContent, "Page two");
});

test("a break before a line moves the cursor into that line, adding none", () => {
  const state = selectedBreak([p("a"), br(), p("b")]);
  const next = state.apply(cursorAfterBlock(state.tr));
  assert.equal(next.doc.childCount, 3);
  assert.equal(next.selection.empty, true);
  assert.equal(next.selection.$from.parent.textContent, "b");
  assert.equal(next.selection.$from.parentOffset, 0);
});
