// A cycle as the screens show it (API doc §23.1). Pure, so `node --test` loads it.

export const unitsText = (cycle) =>
  cycle?.units?.length ? cycle.units.map((unit) => unit.name).join("، ") : "الشركة كلها";

/** Its units change, and it is deleted, only before entry has started. */
export const isChangeable = (cycle) => cycle?.entry_started_at == null;

export const cyclePayload = (form, { isEdit }) => {
  const units = (form.department_ids ?? []).map(Number);
  return isEdit ? { department_ids: units } : { year: Number(form.year), quarter: Number(form.quarter), department_ids: units };
};
