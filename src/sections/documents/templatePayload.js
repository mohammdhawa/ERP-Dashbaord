// A template's form and its save body (backend API doc §20.15 «Saving»). A
// PUT replaces the whole template, so the body always carries everything.
// Pure.

const KEY = /^[a-z][a-z0-9_]{0,49}$/;
const PREFIX = /^[A-Z]{2,10}$/;
const MAX_FIELDS = 50;

const clean = (value) => String(value ?? "").trim();

const toField = (field) => {
  const out = { key: clean(field.key), label: clean(field.label), type: field.type, required: field.required === true };
  if (field.type === "select") out.options = (field.options ?? []).map(clean).filter(Boolean);
  if (field.type === "table") out.columns = (field.columns ?? []).map((c) => ({ key: clean(c.key), label: clean(c.label) }));
  return out;
};

export const toTemplateBody = (form) => {
  const body = {
    name: clean(form.name),
    category_id: Number(form.categoryId),
    description: clean(form.description),
    is_active: form.isActive === true,
    for_employees: form.forEmployees === true,
    show_letterhead: form.showLetterhead === true,
    reference_prefix: clean(form.referencePrefix).toUpperCase(),
    fields: (form.fields ?? []).map(toField),
  };
  if (form.pageMode === "layout") body.layout_key = form.layoutKey;
  else body.body = form.body ?? "";
  return body;
};

// The server's refusals of the fields, in its words, one per problem.
export const fieldsProblems = (fields) => {
  const list = fields ?? [];
  if (list.length > MAX_FIELDS) return ["لا تزيد حقول القالب على 50."];

  const problems = [];
  const seen = new Set();
  for (const field of list.map(toField)) {
    if (!KEY.test(field.key)) problems.push("مفتاح الحقل يبدأ بحرف إنجليزي صغير ويتكوّن من أحرف إنجليزية صغيرة وأرقام و _ فقط.");
    else if (seen.has(field.key)) problems.push(`مفتاح الحقل «${field.key}» مكرر.`);
    seen.add(field.key);
    if (!field.label) problems.push("تسمية الحقل مطلوبة.");
    if (field.type === "select" && field.options.length === 0)
      problems.push(`حقل القائمة «${field.label}» يحتاج إلى خيار واحد على الأقل.`);
    if (field.type === "table" && field.columns.length === 0)
      problems.push(`حقل الجدول «${field.label}» يحتاج إلى عمود واحد على الأقل.`);
  }
  return [...new Set(problems)];
};

export const prefixProblem = (prefix) =>
  PREFIX.test(clean(prefix).toUpperCase()) ? null : "بادئة المرجع من 2 إلى 10 أحرف إنجليزية كبيرة.";

// A new template's form.
export const emptyTemplateForm = () => ({
  name: "",
  categoryId: "",
  description: "",
  isActive: true,
  forEmployees: false,
  showLetterhead: true,
  referencePrefix: "",
  fields: [],
  pageMode: "body",
  body: "",
  layoutKey: "",
});

// A saved template (with its second block, §20.15 «The template») as the form.
export const fromTemplate = (template) => ({
  name: template.name ?? "",
  categoryId: template.category ? String(template.category.id) : "",
  description: template.description ?? "",
  isActive: template.is_active === true,
  forEmployees: template.for_employees === true,
  showLetterhead: template.show_letterhead === true,
  referencePrefix: template.reference_prefix ?? "",
  fields: (template.fields ?? []).map((f) => ({
    ...f,
    options: f.options ?? [],
    columns: f.columns ?? [],
  })),
  pageMode: template.layout_key ? "layout" : "body",
  body: template.body ?? "",
  layoutKey: template.layout_key ?? "",
});

// The pickers' list query (§20.15 «The pickers»): active templates only,
// whoever reads — a template manager's list otherwise defaults to every
// status, and creating refuses an inactive template.
export const templatePickerParams = ({ forEmployees, categoryId, query }) => {
  const params = { for_employees: forEmployees ? 1 : 0, status: "active", per_page: 50 };
  if (categoryId) params.category_id = categoryId;
  if (query) params.search = query;
  return params;
};

// The editor's column widths: the server drops them and printing never used them.
const SCAFFOLDING = new Set(["col", "colgroup"]);
const ENTITIES = { "&nbsp;": " ", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };

// What a page holds: its elements in order (a chip by its key), and its text.
// Style spellings and attribute order are left out on purpose.
const pageContent = (html) => {
  const elements = [];
  let text = "";
  for (const [, closing, tag, attrs, chunk] of (html || "").matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>|([^<]+)/g)) {
    if (chunk !== undefined) {
      text += chunk;
      continue;
    }
    if (closing) continue;
    const name = tag.toLowerCase();
    if (SCAFFOLDING.has(name)) continue;
    const chip = /data-placeholder="([^"]*)"/.exec(attrs);
    elements.push(chip ? `${name}:${chip[1]}` : name);
  }
  text = text
    .replace(/&nbsp;|&amp;|&lt;|&gt;|&quot;|&#39;/g, (e) => ENTITIES[e])
    .replace(/\s+/g, " ") // \s covers the no-break space too
    .trim();
  return `${elements.join(",")}|${text}`;
};

// True when the server took something out of the page on save (a pasted
// image, a script, a chip), not when it only rewrote how the page is spelled.
export const pageWasCleaned = (sent, stored) => pageContent(sent) !== pageContent(stored);
