import { TextSelection } from "@tiptap/pm/state";

// After a block atom (a page break) is inserted, put a text cursor after it,
// the way TipTap's own horizontal rule does. Inserted on an empty line, the
// break replaces that line and stays selected, so the next key typed would
// delete it: the cursor moves into the line after it, or a new empty line is
// added when the break ends the page.
export const cursorAfterBlock = (tr) => {
  const { $to } = tr.selection;
  const after = $to.nodeAfter;
  if (after?.isTextblock) {
    return tr.setSelection(TextSelection.create(tr.doc, $to.pos + 1));
  }
  if (after) return tr;
  const type = $to.parent.type.contentMatch.defaultType;
  const line = type?.createAndFill();
  if (!line) return tr;
  const at = $to.pos;
  return tr.insert(at, line).setSelection(TextSelection.create(tr.doc, at + 1));
};
