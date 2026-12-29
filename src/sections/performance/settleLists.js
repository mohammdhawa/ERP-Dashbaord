// What to settle before a cycle starts (API doc §23.2): a warning, never a
// gate. Each list names people; each person links to where it is fixed.
// Pure, so `node --test` loads it.

export const SETTLE_LISTS = Object.freeze([
  { key: "missing_checkouts", label: "خروج غير مسجّل" },
  { key: "unclassified_warnings", label: "إنذارات غير مصنّفة" },
  { key: "without_manager", label: "بلا مدير — لن يُقيَّموا" },
  { key: "under_the_board", label: "تحت مجلس الإدارة دون إدارة وحدة — يقيّمهم المدير العام" },
  { key: "without_scorer", label: "لا أحد يُدخل جزء الموارد البشرية لهم" },
  { key: "undated_departures", label: "منتهية خدمتهم بلا آخر يوم عمل — خارج كل دورة" },
  { key: "departed_but_active", label: "نشطون وقد مضى آخر يوم عملهم" },
]);

export const WITHOUT_SCORER_ADVICE =
  "امنح صلاحية «إدخال تقييم الموارد البشرية» لشخصين على الأقل لا يديران أحداً.";

/** An entry is `{employee, count}` (the per-person counts) or the person alone. */
export const settlePerson = (entry) =>
  entry && entry.employee !== undefined ? { employee: entry.employee, count: entry.count ?? null } : { employee: entry, count: null };

export const fixLink = (key, employee, base, cycle) => {
  const id = employee?.id;
  if (id == null) return null;
  switch (key) {
    case "missing_checkouts":
      // The quarter's own records with no check-out, not today's.
      return cycle?.starts_on
        ? `${base}attendance/records?mode=range&from=${cycle.starts_on}&to=${cycle.ends_on}&missing_checkout=1&employee_id=${id}`
        : `${base}attendance/records?missing_checkout=1&employee_id=${id}`;
    case "unclassified_warnings":
      return `${base}hr/employees/${id}?tab=warnings`;
    case "without_manager":
    case "under_the_board":
    case "undated_departures":
    case "departed_but_active":
      return `${base}hr/employees/${id}`;
    default:
      // Nobody may enter HR's part: fixed on the roles screen, not on them.
      return null;
  }
};

export const vacancies = (vacant) =>
  [
    vacant?.general_manager && "منصب المدير العام شاغر",
    vacant?.hr_manager && "منصب مدير الموارد البشرية شاغر",
  ].filter(Boolean);

export const startConfirmText = (people) =>
  `سيُنشأ تقييم لكل من عمل في الربع (${people} موظفاً). لا يُتراجع عن البدء.`;
