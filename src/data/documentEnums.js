// Documents and announcements option lists — FOR FORM INPUTS AND FILTERS ONLY.
//
// ⚠️ Display always uses the server's label (`status.label`,
// `filing_type.label`, `audience.label`), as hrEnums.js says of its own lists:
// a value the user has not yet submitted has no server label, so a <select>
// needs its own copy of the wording. The wording below is the backend API
// doc's (§20.5, §20.15, §20.17, §21); the kind and field-type labels have no
// server wording and are the dashboard's (plan call 8).

export const DOCUMENT_STATUS_OPTIONS = [
  { value: 1, label: "قيد الاعتماد" },
  { value: 2, label: "معتمد" },
  { value: 3, label: "مرفوض" },
  { value: 4, label: "بانتظار التوقيع" },
  { value: 5, label: "موقّع" },
  { value: 6, label: "مرفوض من الموظف" },
  { value: 7, label: "لم يُستكمل" },
];

// The types a document to an employee is filed as on their record (§20.17).
// Types 1–6 are intake files of the record and are never offered here.
export const FILING_TYPE_OPTIONS = [
  { value: 7, label: "عقد العمل" },
  { value: 9, label: "قرار تعيين" },
  { value: 10, label: "قرار ترقية" },
  { value: 11, label: "شهادة عمل" },
  { value: 12, label: "إنذار" },
  { value: 8, label: "أخرى" },
];

export const KIND_OPTIONS = [
  { value: 1, label: "بين المدراء" },
  { value: 2, label: "إلى موظف" },
];

export const FIELD_TYPE_OPTIONS = [
  { value: "text", label: "نص" },
  { value: "textarea", label: "نص طويل" },
  { value: "number", label: "رقم" },
  { value: "date", label: "تاريخ" },
  { value: "select", label: "قائمة اختيار" },
  { value: "table", label: "جدول" },
];

export const AUDIENCE_OPTIONS = [
  { value: 1, label: "الجميع" },
  { value: 2, label: "المدراء" },
  { value: 3, label: "وحدة" },
];

export const LAYOUT_OPTIONS = [{ value: "purchase_request", label: "طلب شراء" }];

// `confirmed_by`: the dashboard always confirms with the account password.
export const CONFIRMED_BY_PASSWORD = 2;
// `drawn_on` of POST /me/signature: 2 is the dashboard.
export const DRAWN_ON_DASHBOARD = 2;
// 20 MB: a document's file, a supporting attachment, an announcement's file.
export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
