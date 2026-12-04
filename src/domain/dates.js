/**
 * Calendar days as local "YYYY-MM-DD" strings. In that form days sort and compare
 * correctly as plain strings, which the rest of the app relies on.
 */

export const toDay = (date = new Date()) => date.toLocaleDateString("sv");

export function addDays(day, n) {
  const d = new Date(day + "T12:00"); // midday, so a DST shift can never move it to another date
  d.setDate(d.getDate() + n);
  return toDay(d);
}

/** Whole days from `now` until the exam starts (09:00 on `day`); never negative, null when no day is set. */
export function daysUntil(day, now = new Date()) {
  if (!day) return null;
  return Math.max(0, Math.ceil((new Date(day + "T09:00") - now) / 864e5));
}

/** Whole calendar days from `day` back to `today` (both "YYYY-MM-DD"); 0 for the same day. */
export const daysSince = (day, today) => Math.round((new Date(today + "T12:00") - new Date(day + "T12:00")) / 864e5);
