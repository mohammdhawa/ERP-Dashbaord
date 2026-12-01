// The page editor's placeholders (backend API doc §20.15 «The page and its
// chips»). A chip is stored as <span data-placeholder="KEY">label</span>; the
// label is the editor's and is ignored when printing. Pure.
//
// The system and recipient labels have no server wording (plan call 8).

const SYSTEM = [
  ["system.export_number", "رقم الصادر"],
  ["system.import_number", "رقم الوارد"],
  ["system.reference", "المرجع"],
  ["system.date", "التاريخ"],
  ["system.creator_name", "اسم المنشئ"],
  ["system.creator_unit", "وحدة المنشئ"],
];

const RECIPIENT = [
  ["recipient.name", "اسم الموظف"],
  ["recipient.job_title", "المسمى الوظيفي"],
  ["recipient.unit", "وحدة الموظف"],
  ["recipient.employee_number", "الرقم الوظيفي"],
];

// Every chip the page may hold, grouped for the «إدراج حقل» menu.
export const placeholderCatalog = (fields, forEmployees) => [
  ...(fields ?? [])
    .filter((f) => f.key)
    .map((f) => ({ key: `field.${f.key}`, label: f.label || f.key, group: "حقول القالب" })),
  ...SYSTEM.map(([key, label]) => ({ key, label, group: "قيم النظام" })),
  ...(forEmployees ? RECIPIENT.map(([key, label]) => ({ key, label, group: "بيانات الموظف" })) : []),
];

const CHIP = /data-placeholder="([^"]*)"/g;

export const chipKeys = (html) => [...String(html ?? "").matchAll(CHIP)].map((m) => m[1]);

// Chips the save would refuse («العنصر «{key}» في صفحة القالب غير معرّف.»).
export const unknownChips = (html, catalog) => {
  const known = new Set(catalog.map((c) => c.key));
  return [...new Set(chipKeys(html).filter((key) => !known.has(key)))];
};

export const FONT_SIZES = ["8pt", "10pt", "11pt", "12pt", "14pt", "16pt", "18pt", "20pt", "24pt", "28pt", "32pt", "36pt"];

export const MAX_BODY_BYTES = 204800;

export const bodyBytes = (html) => new TextEncoder().encode(String(html ?? "")).length;
