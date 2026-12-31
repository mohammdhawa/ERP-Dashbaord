// A contract's days (contracts design §4), as `YYYY-MM-DD` strings. Worked in
// UTC: the day is the company's, never the browser's. Pure.
const DAY = 86400000;
const at = (date) => Date.parse(`${date}T00:00:00Z`);
const text = (time) => new Date(time).toISOString().slice(0, 10);

/** The last day a form takes. Past year 9999 there is no arithmetic. */
export const LAST_DATE = "2999-12-31";

/** Whether it is a whole date: a field gives `0002-…` while a year is being typed, and lets a fifth digit in. */
export const isDate = (value) => /^[12]\d{3}-\d{2}-\d{2}$/.test(value);

/** The same day `n` months later, or the month's last where it has no such day. */
export const addMonths = (date, n) => {
  const [year, month, day] = date.split("-").map(Number);
  const last = new Date(Date.UTC(year, month + n, 0)).getUTCDate();
  return text(Date.UTC(year, month - 1 + n, Math.min(day, last)));
};

export const addDays = (date, n) => text(at(date) + n * DAY);

export const daysBetween = (from, to) => Math.round((at(to) - at(from)) / DAY);

// Arabic number agreement: one, two, 3-10, then the rest. After a hundred it
// goes by what is over it.
export const counted = (n, [one, two, few, many, hundred]) => {
  if (n === 1) return one;
  if (n === 2) return two;
  const over = n % 100;
  if (over >= 3 && over <= 10) return `${n} ${few}`;
  return `${n} ${over >= 11 ? many : hundred}`;
};

export const daysText = (n) => counted(n, ["يوم واحد", "يومان", "أيام", "يوماً", "يوم"]);
export const daysAfter = (n) => counted(n, ["يوم", "يومين", "أيام", "يوماً", "يوم"]);
const monthsText = (n) => counted(n, ["شهر واحد", "شهران", "أشهر", "شهراً", "شهر"]);

const wholeMonths = (from, to) => {
  let months = Math.max(Math.floor(daysBetween(from, to) / 31), 0);
  while (addMonths(from, months + 1) <= to) months += 1;
  return months;
};

/**
 * How long a contract is. HR writes a period either way, 11/2 to 11/5 and 1/1
 * to 31/12: both are whole months.
 */
export const lengthText = (starts, ends) => {
  const after = text(at(ends) + DAY);
  const months = wholeMonths(starts, after);
  if (months > 0 && addMonths(starts, months) === after) return monthsText(months);
  const whole = wholeMonths(starts, ends);
  if (whole === 0) return daysText(daysBetween(starts, after));
  const over = daysBetween(addMonths(starts, whole), ends);
  return over === 0 ? monthsText(whole) : `${monthsText(whole)} و${daysText(over)}`;
};

/** `days_left` of the API doc §8.9: 0 on the last day, negative once ended, null with none. */
export const daysLeftText = (days) => {
  if (days == null) return "بلا تاريخ نهاية";
  if (days === 0) return "ينتهي اليوم";
  if (days === 1) return "غداً";
  if (days === -1) return "انتهى أمس";
  return days > 0 ? `بعد ${daysAfter(days)}` : `انتهى منذ ${daysAfter(-days)}`;
};
