/** Which tabs sit in the tab bar ("pinned", in their order) and which wait in the "Mehr" menu. */

export const DEFAULT_PINNED = ["ueben", "sichten", "telc"];

/** `pinned` cleaned against the known `tabs`: unknown keys and duplicates dropped; never empty. */
export function cleanPinned(pinned, tabs) {
  const out = [...new Set(Array.isArray(pinned) ? pinned : [])].filter(t => tabs.includes(t));
  return out.length ? out : DEFAULT_PINNED.filter(t => tabs.includes(t));
}

/** Pins `tab` right before `before` (or at the end when `before` is null or not pinned); moves it if already pinned. */
export function pin(pinned, tab, before = null) {
  const rest = pinned.filter(t => t !== tab);
  const at = rest.indexOf(before);
  return at < 0 ? [...rest, tab] : [...rest.slice(0, at), tab, ...rest.slice(at)];
}

/** Moves `tab` back into the menu; the last pinned tab stays, so the bar is never empty. */
export const unpin = (pinned, tab) => (pinned.length > 1 ? pinned.filter(t => t !== tab) : pinned);

/** The order the bar shows: pinned tabs first, then (only when `wide`) the rest in their default order. */
export const barOrder = (tabs, pinned, wide) => [...pinned, ...(wide ? tabs.filter(t => !pinned.includes(t)) : [])];
