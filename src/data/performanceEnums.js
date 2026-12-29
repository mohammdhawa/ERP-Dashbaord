// The evaluation's fixed names (API doc §23), for inputs, filters and headings.
// What the server sends with a label (`status_label`, `criterion_label`) is
// shown as it comes; these are for the places it sends none. Pure, so
// `node --test` loads it.

export const CRITERIA = Object.freeze({
  1: "الالتزام بالدوام",
  2: "السلوك المهني",
  3: "المهام والإنتاج",
  4: "جودة العمل",
  5: "الكفاءات الشخصية",
  6: "تقييم الموارد البشرية",
  7: "التعاون",
  8: "السلامة",
});

export const criterionCode = (n) => String(n).padStart(2, "0");

export const CYCLE_STATUS = Object.freeze({ OPEN: 1, ENTRY: 2, COMPLETE: 3 });

export const EVALUATION_STATUS_LABELS = Object.freeze({
  1: "إدخال الدرجات",
  2: "مراجعة المدير الأعلى",
  3: "تحقق الموارد البشرية",
  4: "اعتماد المدير العام",
  5: "منشور",
  6: "لم يصدر تقييم",
});

export const BAND_LABELS = Object.freeze({
  1: "ممتاز",
  2: "جيد جداً",
  3: "جيد",
  4: "مقبول",
  5: "خطة تحسين",
});

// What waits on the reader (`step`, §23.11).
export const STEP_LABELS = Object.freeze({
  review: "مراجعة",
  verification: "تحقق",
  late_review: "مراجعة متأخرة",
  review_request: "طلب مراجعة",
  review_confirm: "تأكيد قرار المراجعة",
});

// A warning type's own criterion codes (§8.4), not the evaluation's numbers.
export const WARNING_CRITERIA = Object.freeze([
  { value: 1, label: "الدوام" },
  { value: 2, label: "السلوك" },
  { value: 3, label: "السلامة" },
]);

const QUARTER_NAMES = ["الأول", "الثاني", "الثالث", "الرابع"];

export const QUARTERS = Object.freeze(
  QUARTER_NAMES.map((name, i) => ({ value: i + 1, label: `الربع ${name}` }))
);

export const quarterLabel = (year, quarter) => `الربع ${QUARTER_NAMES[Number(quarter) - 1]} ${year}`;
