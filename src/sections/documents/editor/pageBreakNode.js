import { Node } from "@tiptap/react";
import { cursorAfterBlock } from "./cursorAfterBlock";

// A page break (§20.15): <div class="page-break"></div>, printed as a new page.
const PageBreak = Node.create({
  name: "pageBreak",
  group: "block",
  atom: true,
  selectable: true,

  parseHTML() {
    return [{ tag: "div.page-break" }];
  },

  renderHTML() {
    return ["div", { class: "page-break" }];
  },

  addCommands() {
    return {
      insertPageBreak:
        () =>
        ({ chain }) =>
          chain()
            .insertContent({ type: this.name })
            .command(({ tr }) => {
              cursorAfterBlock(tr);
              return true;
            })
            .run(),
    };
  },
});

export default PageBreak;
