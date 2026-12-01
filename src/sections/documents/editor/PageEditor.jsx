import React, { useEffect, useRef } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { FontSize, TextStyle } from "@tiptap/extension-text-style";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import Chip from "./chipNode";
import PageBreak from "./pageBreakNode";
import EditorToolbar from "./EditorToolbar";
import { MAX_BODY_BYTES, bodyBytes } from "./pageChips";

// The template's page (documents design §8.2, API doc §20.15): text, lists,
// tables, page breaks and placeholder chips, right to left. Only what the
// server's whitelist keeps is offered (no images, links, colours or code);
// the server cleans the page again on save.
//
// `value` is read on mount and whenever it changes from outside (a template
// loaded, a cleaned page returned by a save), never echoed back while typing.
const PageEditor = ({ value, onChange, catalog }) => {
  const last = useRef(value ?? "");

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4] },
        link: false,
        code: false,
        codeBlock: false,
        blockquote: false,
        strike: false,
      }),
      TextAlign.configure({
        types: ["heading", "paragraph", "tableCell", "tableHeader"],
        alignments: ["right", "center", "left", "justify"],
        defaultAlignment: "right",
      }),
      TextStyle,
      FontSize,
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      Chip,
      PageBreak,
    ],
    content: value ?? "",
    editorProps: {
      attributes: { dir: "rtl", class: "page-editor-content", "aria-label": "صفحة القالب" },
    },
    onUpdate: ({ editor: current }) => {
      const html = current.getHTML();
      last.current = html;
      onChange(html);
    },
  });

  useEffect(() => {
    if (!editor || (value ?? "") === last.current) return;
    last.current = value ?? "";
    editor.commands.setContent(value ?? "", { emitUpdate: false });
  }, [editor, value]);

  const bytes = bodyBytes(value);

  return (
    <div className="page-editor border rounded">
      <EditorToolbar editor={editor} catalog={catalog} />
      <EditorContent editor={editor} />
      <div className={`small px-2 py-1 border-top ${bytes > MAX_BODY_BYTES ? "text-danger" : "text-muted"}`}>
        {Math.ceil(bytes / 1024)} / 200 كيلوبايت
      </div>
    </div>
  );
};

export default PageEditor;
