// Pure rules of the official holidays screen (API doc §19.9).

const DAY_MS = 86400000;
const dayNumber = (date) => {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d) / DAY_MS;
};

// Inclusive: a one-day holiday is 1.
export const holidayDays = (startsOn, endsOn) => dayNumber(endsOn) - dayNumber(startsOn) + 1;

export const holidaySpanLabel = (holiday) =>
  holiday.starts_on === holiday.ends_on
    ? holiday.starts_on
    : `من ${holiday.starts_on} إلى ${holiday.ends_on}`;

export const toHolidayBody = (form) => ({
  name: form.name.trim(),
  starts_on: form.starts_on,
  ends_on: form.ends_on,
});
