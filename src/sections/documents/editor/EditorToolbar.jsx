import React from "react";
import { Dropdown } from "react-bootstrap";
import { useEditorState } from "@tiptap/react";
import { FONT_SIZES } from "./pageChips";

const Button = ({ label, icon, onClick, active = false, disabled = false }) => (
  <button
    type="button"
    className={`btn btn-sm ${active ? "btn-primary" : "btn-light"}`}
    title={label}
    aria-label={label}
    aria-pressed={active}
    onClick={onClick}
    disabled={disabled}
  >
    <i className={icon}></i>
  </button>
);

// The page editor's controls. Every label is Arabic and is the button's
// accessible name.
const EditorToolbar = ({ editor, catalog }) => {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            heading: [1, 2, 3, 4].find((level) => e.isActive("heading", { level })) || 0,
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            underline: e.isActive("underline"),
            align: ["right", "center", "left", "justify"].find((a) => e.isActive({ textAlign: a })) || "right",
            bullet: e.isActive("bulletList"),
            ordered: e.isActive("orderedList"),
            fontSize: e.getAttributes("textStyle").fontSize || "",
            inTable: e.isActive("table"),
          }
        : null,
  });

  if (!editor || !state) return null;
  const chain = () => editor.chain().focus();
  const groups = [...new Set((catalog ?? []).map((c) => c.group))];

  return (
    <div className="d-flex flex-wrap gap-1 p-2 border-bottom bg-light" role="toolbar" aria-label="أدوات التنسيق">
      <select
        className="form-select form-select-sm w-auto"
        aria-label="العنوان"
        value={state.heading}
        onChange={(e) => {
          const level = Number(e.target.value);
          if (level === 0) chain().setParagraph().run();
          else chain().toggleHeading({ level }).run();
        }}
      >
        <option value={0}>فقرة</option>
        {[1, 2, 3, 4].map((level) => (
          <option key={level} value={level}>
            عنوان {level}
          </option>
        ))}
      </select>
      <select
        className="form-select form-select-sm w-auto"
        aria-label="حجم الخط"
        value={state.fontSize}
        onChange={(e) => (e.target.value ? chain().setFontSize(e.target.value).run() : chain().unsetFontSize().run())}
      >
        <option value="">حجم الخط</option>
        {FONT_SIZES.map((size) => (
          <option key={size} value={size}>
            {size}
          </option>
        ))}
      </select>

      <Button label="غامق" icon="ri-bold" active={state.bold} onClick={() => chain().toggleBold().run()} />
      <Button label="مائل" icon="ri-italic" active={state.italic} onClick={() => chain().toggleItalic().run()} />
      <Button label="تسطير" icon="ri-underline" active={state.underline} onClick={() => chain().toggleUnderline().run()} />

      <Button label="محاذاة لليمين" icon="ri-align-right" active={state.align === "right"} onClick={() => chain().setTextAlign("right").run()} />
      <Button label="محاذاة للوسط" icon="ri-align-center" active={state.align === "center"} onClick={() => chain().setTextAlign("center").run()} />
      <Button label="محاذاة لليسار" icon="ri-align-left" active={state.align === "left"} onClick={() => chain().setTextAlign("left").run()} />
      <Button label="ضبط" icon="ri-align-justify" active={state.align === "justify"} onClick={() => chain().setTextAlign("justify").run()} />

      <Button label="قائمة نقطية" icon="ri-list-unordered" active={state.bullet} onClick={() => chain().toggleBulletList().run()} />
      <Button label="قائمة مرقّمة" icon="ri-list-ordered" active={state.ordered} onClick={() => chain().toggleOrderedList().run()} />

      <Button
        label="إدراج جدول"
        icon="ri-table-line"
        onClick={() => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
      />
      {state.inTable && (
        <>
          <Button label="إضافة صف" icon="ri-insert-row-bottom" onClick={() => chain().addRowAfter().run()} />
          <Button label="إضافة عمود" icon="ri-insert-column-left" onClick={() => chain().addColumnAfter().run()} />
          <Button label="حذف صف" icon="ri-delete-row" onClick={() => chain().deleteRow().run()} />
          <Button label="حذف عمود" icon="ri-delete-column" onClick={() => chain().deleteColumn().run()} />
          <Button label="حذف الجدول" icon="ri-delete-bin-7-line" onClick={() => chain().deleteTable().run()} />
        </>
      )}

      <Button label="خط فاصل" icon="ri-separator" onClick={() => chain().setHorizontalRule().run()} />
      <Button label="فاصل صفحة" icon="ri-file-add-line" onClick={() => chain().insertPageBreak().run()} />

      <Dropdown>
        <Dropdown.Toggle size="sm" variant="outline-primary" id="insert-chip">
          إدراج حقل
        </Dropdown.Toggle>
        <Dropdown.Menu style={{ maxHeight: "18rem", overflowY: "auto" }}>
          {groups.map((group) => (
            <React.Fragment key={group}>
              <Dropdown.Header>{group}</Dropdown.Header>
              {catalog
                .filter((c) => c.group === group)
                .map((c) => (
                  <Dropdown.Item key={c.key} onClick={() => chain().insertChip({ key: c.key, label: c.label }).run()}>
                    {c.label}
                  </Dropdown.Item>
                ))}
            </React.Fragment>
          ))}
        </Dropdown.Menu>
      </Dropdown>
    </div>
  );
};

export default EditorToolbar;
