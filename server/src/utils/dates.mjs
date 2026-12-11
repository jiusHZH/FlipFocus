export const dayMilliseconds = 86_400_000;

export function utcDayStart(date) {
  const midnight = new Date(date);
  midnight.setUTCHours(0, 0, 0, 0);
  return midnight;
}

export function addUtcDays(date, days) {
  return new Date(date.getTime() + days * dayMilliseconds);
}

export function utcWeekBounds(now) {
  const today = utcDayStart(now);
  const sinceMonday = (today.getUTCDay() + 6) % 7;
  return [
    addUtcDays(today, -sinceMonday).toISOString(),
    addUtcDays(today, 7 - sinceMonday).toISOString(),
  ];
}
