// The statistics screen's arithmetic (backend API doc §20.18). Pure.

// "2026-11" → "11/2026".
export const monthLabel = (month) => {
  const [year, number] = String(month).split("-");
  return `${Number(number)}/${year}`;
};

// Each month's bar as a percentage of the busiest month's.
export const barWidths = (byMonth) => {
  const counts = (byMonth ?? []).map((m) => Number(m.created) || 0);
  const most = Math.max(0, ...counts);
  return counts.map((count) => (most === 0 ? 0 : Math.round((count / most) * 100)));
};
