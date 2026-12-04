/**
 * Spaced repetition (Leitner boxes). A phrase's progress is
 * `{box 0–5, due day, seen, wrong, last day}`; a phrase with no progress is new and due.
 *
 * Three ratings. HARD (not recalled, or only with effort) moves the phrase one box down, at least to box 1, and
 * the practice view shows it again a few cards later in the same pack (domain/pack.js). GOOD and EASY move it up one and two boxes.
 * Before an exam no gap is longer than a fifth of the days left (Cepeda et al. 2008: the best gap between
 * reviews is about 10–20 % of the time the memory must last), so every phrase is seen again before the exam.
 */
import { addDays, daysUntil } from "./dates.js";

export const RATING = { HARD: -1, GOOD: 1, EASY: 2 };
export const MAX_BOX = 5;

// Days until the next review, per box: the expanding 1-3-7-14-30 schedule.
const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];

/** The progress after rating a phrase on `day`; `examDate` (optional, "YYYY-MM-DD") caps the gap. */
export function nextProgress(prev, rating, day, examDate) {
  const p = prev || { box: 0, seen: 0, wrong: 0 };
  const hard = rating === RATING.HARD;
  const box = Math.max(1, Math.min(MAX_BOX, (p.box || 0) + rating));
  const left = daysUntil(examDate, new Date(day + "T09:00"));
  const gap = left ? Math.min(INTERVAL_DAYS[box], Math.max(1, Math.round(left / 5))) : INTERVAL_DAYS[box];
  return { box, due: addDays(day, gap), seen: (p.seen || 0) + 1, wrong: (p.wrong || 0) + (hard ? 1 : 0), last: day };
}

export const boxOf = (progress, id) => progress[id]?.box ?? 0;
export const isDue = (progress, id, day) => !progress[id] || progress[id].due <= day;

/** Due phrases, weakest box first, then the longest overdue. */
export function dueQueue(phrases, progress, day) {
  return phrases
    .filter(p => isDue(progress, p.id, day))
    .sort((a, b) => boxOf(progress, a.id) - boxOf(progress, b.id) || (progress[a.id]?.due || "").localeCompare(progress[b.id]?.due || ""));
}
