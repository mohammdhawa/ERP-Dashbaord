// Tasks option lists — FOR FORM INPUTS AND FILTERS ONLY.
//
// ⚠️ Display always uses the server's label (`status.label`, `priority.label`,
// `frequency.label`), as hrEnums.js says of its own lists. The wording below is
// the backend API doc's (§22); the series states have no server wording and are
// the dashboard's.

export const TASK_STATUS_OPTIONS = [
  { value: 1, label: "جديدة" },
  { value: 2, label: "قيد التنفيذ" },
  { value: 3, label: "بانتظار المراجعة" },
  { value: 4, label: "منجزة" },
  { value: 5, label: "ملغاة" },
];

export const TASK_PRIORITY_OPTIONS = [
  { value: 1, label: "منخفضة" },
  { value: 2, label: "عادية" },
  { value: 3, label: "عالية" },
  { value: 4, label: "عاجلة" },
];

export const FREQUENCY_OPTIONS = [
  { value: 1, label: "أسبوعية" },
  { value: 2, label: "شهرية" },
];

// 0 is الأحد, as the server counts them (§22.11).
export const WEEKDAY_OPTIONS = [
  { value: 0, label: "الأحد" },
  { value: 1, label: "الاثنين" },
  { value: 2, label: "الثلاثاء" },
  { value: 3, label: "الأربعاء" },
  { value: 4, label: "الخميس" },
  { value: 5, label: "الجمعة" },
  { value: 6, label: "السبت" },
];

export const SERIES_STATE_OPTIONS = [
  { value: "active", label: "سارية" },
  { value: "stopped", label: "متوقفة" },
  { value: "ended", label: "منتهية" },
];

export const TASK_FILE_EXTENSIONS = [
  "pdf", "jpg", "jpeg", "png", "webp", "gif", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt",
];
export const TASK_FILE_ACCEPT = TASK_FILE_EXTENSIONS.map((e) => `.${e}`).join(",");
export const MAX_TASK_FILES = 10;
export const MAX_COLLABORATORS = 50;
