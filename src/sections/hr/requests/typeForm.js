// One type of request as HR edits it (API doc §24.6). The approvers are read in
// the long form and sent in the short one. Pure.

export const MOST_APPROVERS = 3;

const MANAGER = { id: "manager", label: "المدير المباشر" };
const HR = { id: "hr", label: "مدير الموارد البشرية" };
const UNIT = "unit:";

export const startType = (type) => ({
  name: type?.name ?? "",
  description: type?.description ?? "",
  route: (type?.route ?? []).map(({ kind, unit, label }) => ({ id: kind === "unit" ? `${UNIT}${unit.id}` : kind, label })),
  attachment: String(type?.attachment.value ?? 1),
  is_active: type?.is_active ?? true,
});

/** Whoever a type may ask; `units` are the units' `{ value, label }`. */
export const approverOptions = (units) => [MANAGER, HR, ...units.map(({ value, label }) => ({ id: `${UNIT}${value}`, label: `مدير ${label}` }))];

/** `{ field: message }`. A built-in one's name and approvers are not asked. */
export const typeProblems = (form, { builtIn }) => {
  const problems = {};
  if (builtIn) return problems;
  if (!form.name.trim()) problems.name = "اسم النوع مطلوب.";
  if (form.route.length === 0) problems.route = "اختر معتمداً واحداً على الأقل.";
  return problems;
};

const sent = (form) => ({
  name: form.name.trim(),
  description: form.description.trim() || null,
  route: form.route.map(({ id }) => (id.startsWith(UNIT) ? { unit: Number(id.slice(UNIT.length)) } : id)),
  attachment: Number(form.attachment),
  is_active: form.is_active,
});

const OF_BUILT_IN = ["description", "is_active"];

/**
 * Everything of a new one; of one edited, only what changed: approvers left as
 * they are must not be refused over a unit that has gone since.
 */
export const typeBody = (form, start, { isEdit, builtIn }) => {
  const now = sent(form);
  if (!isEdit) return now;
  const before = sent(start);
  const keys = builtIn ? OF_BUILT_IN : Object.keys(now);
  return Object.fromEntries(keys.filter((key) => JSON.stringify(now[key]) !== JSON.stringify(before[key])).map((key) => [key, now[key]]));
};

/** One that was used is switched off, never deleted (design §8). */
export const mayDelete = ({ built_in, used }) => !built_in && !used;
