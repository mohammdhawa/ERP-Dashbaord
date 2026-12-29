// What the signed-in user may do with one employee's papers. The permission
// goes by unit, and the client does not see its reach: the server's answer to
// the employee's required papers is what tells (403 outside it). Pure.

/**
 * `required` is the `useReport` answer of /hr/employees/{id}/required-papers.
 * "own": one's own papers go through the app and someone else's review, the
 * administrator's included.
 */
export const recordAccess = ({ held, ownEmployeeId, employeeId, required }) => {
  if (!held) return "none";
  if (ownEmployeeId != null && ownEmployeeId === employeeId) return "own";
  return required.data ? "manage" : "none";
};

/** The current papers a new one of this type may renew. */
export const renewable = (rows, type) =>
  (rows ?? []).filter((row) => row.manageable && row.type?.value === Number(type || NaN));
