/**
 * Practice in packs: a few cards at a time instead of the whole due queue. A card rated HARD stays in the pack
 * and comes back after a couple of other cards (short-term repetition, while it is still fresh); the pack is
 * done when every card was answered without HARD. Then the next pack starts from the (re-ordered) due queue.
 */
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
