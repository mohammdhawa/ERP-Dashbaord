import { Node } from "@tiptap/react";

// A placeholder chip (§20.15): an inline atom stored exactly as
// <span data-placeholder="KEY">label</span>. The server reads the attribute
// and prints the value; the label is only the editor's.
const Chip = Node.create({
  name: "chip",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      key: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-placeholder"),
        renderHTML: () => ({}),
      },
      label: {
        default: "",
        parseHTML: (element) => element.textContent,
        renderHTML: () => ({}),
      },
    };
  },

  // Above the text-style mark, which also reads <span>.
  parseHTML() {
    return [{ tag: "span[data-placeholder]", priority: 100 }];
  },

  renderHTML({ node }) {
    return ["span", { "data-placeholder": node.attrs.key }, node.attrs.label || node.attrs.key];
  },

  renderText({ node }) {
    return `{${node.attrs.label || node.attrs.key}}`;
  },

  addCommands() {
    return {
      insertChip:
        (attrs) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs }),
    };
  },
});

export default Chip;
