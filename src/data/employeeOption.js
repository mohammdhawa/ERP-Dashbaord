// The one way an employee is labelled in a picker: «الاسم — 582974643» (the Kobo id), or
// «الاسم (#id)» when there is no staff number. Two people genuinely share a name,
// and the staff number is what tells them apart on paper. Same rule as the user
// form's employee picker (UserFormModal), which keeps its own copy.
export const employeeToOption = (e) => {
  const name = e.full_name || `موظف #${e.id}`;
  return {
    value: e.id,
    label: e.employee_number ? `${name} — ${e.employee_number}` : `${name} (#${e.id})`,
  };
};

// The list an employee picker walks. `accountsOnly` keeps only the people who
// can sign in (the employee list's `has_account`): a document's recipient and a reassigned
// approver must be able to act, and the server refuses anyone else. `activeOnly`
// keeps those at work, for whoever is to take a post.
export const employeesPath = ({ accountsOnly = false, activeOnly = false } = {}) => {
  const asked = [accountsOnly && "has_account=1", activeOnly && "status=1"].filter(Boolean);
  return asked.length ? `/hr/employees?${asked.join("&")}` : "/hr/employees";
};
