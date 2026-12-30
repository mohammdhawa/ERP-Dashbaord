// One row of «العقود» (API doc §8.9), and going through them. Pure.

/** The manager is asked this many days before the last one (contracts design §7). */
const OPINION_DAYS = 30;

/**
 * The manager's opinion, or why there is none, or null where nothing is to be
 * said: it is not asked for yet, or the row is the reader's own and the server
 * left the key out.
 */
export const opinionOf = ({ state, contract, days_left, manager }) => {
  if (contract?.opinion === undefined) return null;
  if (contract.opinion) return { opinion: contract.opinion };
  if (!["ending", "ended"].includes(state.value)) return null;
  if (manager === null) return { text: "لا مدير فوقه" };
  return { text: days_left > OPINION_DAYS ? `يُطلب قبل ${OPINION_DAYS} يوماً` : "لم يُجب بعد" };
};

/**
 * Where to look once this page has nobody left: the page again, since whoever a
 * colleague records moves the rest up, then those after it, then those before.
 */
export const nextPages = (page, last) => {
  const all = Array.from({ length: last }, (_, i) => i + 1);
  return [page, ...all.filter((n) => n > page), ...all.filter((n) => n < page)];
};
