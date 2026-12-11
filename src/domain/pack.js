/**
 * Practice in packs: a few cards at a time instead of the whole due queue. Rounds: every card once, then the
 * cards rated HARD again, then those still HARD, and so on; the pack is done when every card was answered
 * without HARD. Then the next pack starts from the (re-ordered) due queue.
 */
import { isDue, boxOf } from "./srs.js";
import { daysSince } from "./dates.js";

export const PACK_SIZE = 7;

/** A pack of phrase ids, in practice order. */
export const newPack = ids => ({ size: ids.length, todo: [...ids] });

/** The pack after rating `id`: answered cards leave it, a HARD card goes to the end (the next round). */
export function afterRating(pack, id, hard) {
  const todo = pack.todo.filter(x => x !== id);
  if (hard) todo.push(id);
  return { ...pack, todo };
}

/** A pack saved mid-practice (`{day, no, size, todo, graded[]}`), worth resuming only on the day it was saved
 * and while cards are left; otherwise null. */
export const resumable = (saved, day) => saved?.day === day && saved.todo?.length ? saved : null;

/** Keeps only the cards that still exist (a phrase may be archived mid-pack). */
export const keepIn = (pack, ids) => ({ ...pack, todo: pack.todo.filter(id => ids.has(id)) });

/**
 * Fixed packs: the active phrases in numbered groups of PACK_SIZE that stay the same from day to day, so a
 * learner can come back to "Paket 3" tomorrow. `packs` is the stored list (`[[id, …], …]`, Paket n = packs[n-1]).
 * A phrase no longer active leaves its pack (numbers never shift); new phrases fill the last pack, then new
 * ones, oldest first. Returns `packs` itself when nothing changed, so callers can skip the write.
 */
export function assignPacks(packs, phrases) {
  const active = new Set(phrases.map(p => p.id));
  const kept = packs.map(ids => ids.filter(id => active.has(id)));
  const placed = new Set(kept.flat());
  const fresh = phrases.filter(p => !placed.has(p.id))
    .sort((a, b) => (a.datum || "").localeCompare(b.datum || "") || a.id.localeCompare(b.id));
  if (!fresh.length && kept.every((ids, i) => ids.length === packs[i].length)) return packs;
  for (const p of fresh) {
    if (!kept.length || kept[kept.length - 1].length >= PACK_SIZE) kept.push([]);
    kept[kept.length - 1].push(p.id);
  }
  return kept;
}

/** One pack at a glance: cards due `day`, each card's box (0–5), and the last day any of them was practised. */
export function packSummary(ids, progress, day) {
  return {
    due: ids.filter(id => isDue(progress, id, day)).length,
    boxes: ids.map(id => boxOf(progress, id)),
    last: ids.map(id => progress[id]?.last || "").sort().pop() || null,
  };
}

/** What starting a pack practises: only its due cards (and any in `alsoIds`, e.g. today's focus). Cards not
 * due yet are skipped, so a pack with nothing due has nothing to practise. */
export const packToPractise = (ids, progress, day, alsoIds = new Set()) =>
  newPack(ids.filter(id => isDue(progress, id, day) || alsoIds.has(id)));

const STALE_DAYS = 3; // a pack untouched this long (or with cards this overdue) is "lange nicht geübt"

/**
 * The pack overview in the order worth learning in: every pack once, in the first group it fits —
 *   focus  has cards in today's focus (`focusIds`) that are due or not yet practised today
 *   weak   has due cards you got wrong (box ≤ 1 or wrong ≥ 2): fix mistakes while they are fresh
 *   stale  practised before, but not for STALE_DAYS days, or its due cards are that overdue
 *   due    other due cards
 *   fresh  never practised: new material, in pack order
 *   done   nothing due today
 * Each entry is `{no, ids, due, boxes, last, weak, overdue, focus}` (overdue: days the oldest due card is late).
 */
export function packGroups(packs, progress, day, focusIds = new Set()) {
  const groups = { focus: [], weak: [], stale: [], due: [], fresh: [], done: [] };
  packs.forEach((ids, i) => {
    if (!ids.length) return;
    const s = { no: i + 1, ids, ...packSummary(ids, progress, day) };
    const dueIds = ids.filter(id => isDue(progress, id, day));
    s.weak = dueIds.filter(id => progress[id] && (progress[id].box <= 1 || progress[id].wrong >= 2)).length;
    s.overdue = Math.max(0, ...dueIds.filter(id => progress[id]).map(id => daysSince(progress[id].due, day)));
    s.focus = ids.filter(id => focusIds.has(id) && progress[id]?.last !== day).length;
    const since = s.last ? daysSince(s.last, day) : null;
    const group = s.focus ? "focus" : !s.due ? "done" : !s.last ? "fresh" : s.weak ? "weak"
      : since >= STALE_DAYS || s.overdue >= STALE_DAYS ? "stale" : "due";
    groups[group].push({ ...s, since });
  });
  groups.focus.sort((a, b) => b.focus - a.focus || a.no - b.no);
  groups.weak.sort((a, b) => b.weak - a.weak || a.no - b.no);
  groups.stale.sort((a, b) => Math.max(b.since, b.overdue) - Math.max(a.since, a.overdue) || a.no - b.no);
  groups.due.sort((a, b) => b.due - a.due || a.no - b.no);
  groups.done.sort((a, b) => (a.last || "").localeCompare(b.last || "") || a.no - b.no);
  return groups;
}

/** The pack to suggest next: the top of the first group with due cards (focus packs count even when not due). */
export function nextPack(groups) {
  return groups.focus[0] || groups.weak[0] || groups.stale[0] || groups.due[0] || groups.fresh[0] || null;
}
