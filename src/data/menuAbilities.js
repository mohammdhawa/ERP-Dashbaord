// Whether a menu item's ability gate lets it show.
//
// Some documents screens are not behind a permission but behind who the
// caller IS: a unit's manager creates documents, HR's managers send to
// employees, the system administrator uploads stamps. The server answers those
// from GET /me/documents-abilities (backend API doc §20.18); the items carry
// `requiresAbility` with one key of that object, or a list of keys of which
// any one suffices. `views_all` is added by the caller from the `documents.view`
// permission, so "the register's own manager or documents.view" is one list. The evaluation's
// `views_evaluations` is added the same way, from `performance.evaluations.view`,
// and `views_reports` from `performance.reports.view`.
//
// The tasks' manager screens use `creates_documents` too: both modules ask the
// same question, whether the caller manages an active unit (`UnitManagers`).
//
// Still loading (null) hides the item: a link that flashes and then vanishes
// is worse than one that appears a moment late. The server stays the check.
// Pure, so `node --test` loads it.
export const abilityAllows = (item, abilities) => {
  const required = item?.requiresAbility;
  if (required == null) return true;
  if (!abilities) return false;
  const keys = Array.isArray(required) ? required : [required];
  return keys.some((key) => abilities[key] === true);
};
