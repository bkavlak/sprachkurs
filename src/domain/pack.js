/**
 * Practice in packs: a few cards at a time instead of the whole due queue. A card rated HARD stays in the pack
 * and comes back after a couple of other cards (short-term repetition, while it is still fresh); the pack is
 * done when every card was answered without HARD. Then the next pack starts from the (re-ordered) due queue.
 */
import { isDue, boxOf } from "./srs.js";

export const PACK_SIZE = 7;
const AGAIN_AFTER = 2; // other cards before a HARD card returns: soon, but not straight away

/** A pack of phrase ids, in practice order. */
export const newPack = ids => ({ size: ids.length, todo: [...ids] });

/** The pack after rating `id`: answered cards leave it, a HARD card goes back in a little later. */
export function afterRating(pack, id, hard) {
  const todo = pack.todo.filter(x => x !== id);
  if (hard) todo.splice(Math.min(AGAIN_AFTER, todo.length), 0, id);
  return { ...pack, todo };
}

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

/** What starting Paket `no` practises: its due cards, or all of them when none is due (an extra round). */
export function packToPractise(ids, progress, day) {
  const due = ids.filter(id => isDue(progress, id, day));
  return { ...newPack(due.length ? due : ids), extra: !due.length };
}
