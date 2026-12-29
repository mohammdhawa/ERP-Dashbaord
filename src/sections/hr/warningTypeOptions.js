// The warning form's type list and payload (API doc §8.4; evaluation plan F1).
// A new warning takes a type from HR's list; one issued before the list, with
// free text, may still be edited unclassified until HR picks a type. Pure, so
// `node --test` loads it.

/**
 * The active types, and the warning's own type when it has since been retired.
 * The warning embeds its type without `is_active`, so a type that is not in
 * the active list is a retired one. Call it with the list loaded.
 */
export const typeOptions = (activeTypes = [], current = null) => {
  const options = activeTypes.map((type) => ({ value: type.id, label: type.name }));
  if (current && !options.some((option) => option.value === current.id)) {
    options.push({ value: current.id, label: `${current.name} (موقوف)` });
  }
  return options;
};

/** The words the warning was issued with: a type's name of that day, or old free text. */
export const typeText = (warning) =>
  warning?.warning_type ? warning.type : `${warning?.type ?? ""} (غير مصنّف)`;

export const validateWarning = (form, { isEdit, today }) => {
  const errors = {};
  if (!isEdit && (form.warning_type_id === "" || form.warning_type_id == null)) {
    errors.warning_type_id = ["نوع الإنذار مطلوب."];
  }
  if (!form.issued_on) errors.issued_on = ["تاريخ الإصدار مطلوب."];
  else if (form.issued_on > today) errors.issued_on = ["لا يمكن أن يكون تاريخ الإصدار في المستقبل."];
  return errors;
};

const values = (form) => ({
  warning_type_id: form.warning_type_id === "" || form.warning_type_id == null ? null : Number(form.warning_type_id),
  issued_on: form.issued_on,
  number: String(form.number ?? "").trim() || null,
  issued_by: form.issued_by === "" || form.issued_by == null ? null : Number(form.issued_by),
  notes: String(form.notes ?? "").trim() || null,
});

/**
 * Create: every field, never `type` (the server fills it from the type).
 * Edit: only what changed; the type only when picked or changed, so an old
 * unclassified warning saves without one.
 */
export const warningPayload = (form, { isEdit, original } = {}) => {
  const now = values(form);
  if (!isEdit) return now;

  const before = values(original ?? {});
  const changed = {};
  for (const [key, value] of Object.entries(now)) {
    if (key === "warning_type_id" && value === null) continue;
    if (value !== before[key]) changed[key] = value;
  }
  return changed;
};
