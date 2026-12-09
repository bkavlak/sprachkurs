/**
 * Fokus für heute: the learner picks structures and topics to practise first today. Tomorrow the default
 * order (srs.dueQueue) is back on its own. Stored as `settings/main.focus = {day, struktur[], thema[]}`.
 *
 * A struktur label "Kategorie: Unterkategorie" is two levels ("Redemittel: Meinung äußern"); picking the
 * category picks every label under it. A label without ": " is a category of its own.
 */
import { dueQueue, isDue } from "./srs.js";
import { UNSORTED } from "./phrases.js";

export const NO_FOCUS = Object.freeze({ struktur: [], thema: [] });

export const categoryOf = struktur => (struktur || UNSORTED).split(": ")[0];

/** Today's focus from the stored one; an empty focus when it was set on another day or never. */
export const focusFor = (stored, day) => stored?.day === day ? { struktur: stored.struktur || [], thema: stored.thema || [] } : NO_FOCUS;

export const isEmptyFocus = f => !f.struktur.length && !f.thema.length;

export function inFocus(p, f) {
  const s = p.struktur || UNSORTED;
  return f.struktur.some(k => s === k || s.startsWith(k + ": ")) || f.thema.includes(p.thema);
}

/** Choices for the picker: categories (with their labels when there is more than one) and topics, sorted. */
export function focusOptions(phrases) {
  const byCategory = new Map();
  for (const p of phrases) {
    const s = p.struktur || UNSORTED, c = categoryOf(s);
    byCategory.set(c, (byCategory.get(c) || new Set()).add(s));
  }
  const de = (a, b) => a.localeCompare(b, "de");
  return {
    struktur: [...byCategory].sort(([a], [b]) => de(a, b)).map(([category, labels]) =>
      ({ category, labels: labels.size > 1 ? [...labels].filter(l => l !== category).sort(de) : [] })),
    thema: [...new Set(phrases.map(p => p.thema).filter(Boolean))].sort(de),
  };
}

/**
 * Practice order: focus phrases that are due, then focus phrases not yet due (soonest first: asked for
 * today, so they are pulled forward, but only if not already practised today and not yet known, i.e. below
 * box 3, green in the overview), then the rest of the due queue.
 */
export function focusQueue(phrases, progress, day, f) {
  const due = dueQueue(phrases, progress, day);
  if (isEmptyFocus(f)) return due;
  const want = p => inFocus(p, f);
  const ahead = phrases.filter(p => want(p) && !isDue(progress, p.id, day) && progress[p.id].last !== day && progress[p.id].box < 3).sort((a, b) => progress[a.id].due.localeCompare(progress[b.id].due));
  return [...due.filter(want), ...ahead, ...due.filter(p => !want(p))];
}
