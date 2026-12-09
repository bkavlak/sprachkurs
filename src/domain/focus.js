/**
 * Fokus für heute: the learner picks structures and topics to practise first today. Tomorrow the default
 * order (srs.dueQueue) is back on its own. Stored as `settings/main.focus = {day, struktur[], funktion[], thema[]}`.
 *
 * Struktur and Funktion are trees (domain/struktur.js): picking a node picks everything under it.
 */
import { dueQueue, isDue } from "./srs.js";
import { UNSORTED } from "./phrases.js";
import { isUnder, nodes } from "./struktur.js";

export const NO_FOCUS = Object.freeze({ struktur: [], funktion: [], thema: [] });

/** Today's focus from the stored one; an empty focus when it was set on another day or never. */
export const focusFor = (stored, day) => stored?.day === day
  ? { struktur: stored.struktur || [], funktion: stored.funktion || [], thema: stored.thema || [] } : NO_FOCUS;

export const isEmptyFocus = f => !f.struktur.length && !f.funktion.length && !f.thema.length;

export const inFocus = (p, f) => f.struktur.some(k => isUnder(p.struktur || UNSORTED, k))
  || f.funktion.some(k => isUnder(p.funktion, k)) || f.thema.includes(p.thema);

/** Choices for the picker: every node of both trees in tree order (`{key, label, depth}`), and the topics. */
export const focusOptions = phrases => ({
  struktur: nodes(phrases.map(p => p.struktur || UNSORTED)),
  funktion: nodes(phrases.map(p => p.funktion)),
  thema: [...new Set(phrases.map(p => p.thema).filter(Boolean))].sort((a, b) => a.localeCompare(b, "de")),
});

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
