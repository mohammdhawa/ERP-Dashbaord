// Going through the papers that wait, one after another. Pure.

/**
 * Which opens once `id` is decided: the one after it, else one come since, else
 * the first left. `fresh` is the list read again, so that one another reviewer
 * has decided meanwhile is not opened; `rows` is the list as it stood.
 */
export const afterDecision = (rows, id, fresh) => {
  const left = fresh.filter((row) => row.id !== id);
  const waits = (row) => left.some((other) => other.id === row.id);
  const later = rows.slice(rows.findIndex((row) => row.id === id) + 1).find(waits);
  const come = left.find((row) => !rows.some((other) => other.id === row.id));
  return (later ?? come ?? left[0])?.id ?? null;
};

/** The one after it, leaving this one waiting; null at the end. One no longer listed leads to the first. */
export const following = (rows, id) => rows[rows.findIndex((row) => row.id === id) + 1]?.id ?? null;
