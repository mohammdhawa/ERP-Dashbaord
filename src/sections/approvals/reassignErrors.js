const FALLBACK = "تعذّرت إعادة الإسناد. حاول مرة أخرى.";

// What ReassignModal shows for a refusal it stays open on: the server's field
// errors under their fields, or — when it names no field (an employee who
// cannot sign in, a step already decided) — its message at the top, so the
// refusal is read where the choice is made rather than in a passing toast.
export const reassignErrors = (parsed) => {
  const fields = parsed?.errors;
  if (fields && Object.keys(fields).length > 0) return fields;
  return { form: [parsed?.message || FALLBACK] };
};
