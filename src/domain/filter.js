/** Filtering and sorting for the Verwalten table. */
import { statusOf, searchText } from "./phrases.js";
import { boxOf } from "./srs.js";
import { isUnder } from "./struktur.js";

/** Every field empty = no restriction. `struktur`/`funktion` are tree nodes and match everything under them. `from`/`to` are inclusive days; `level` is "", "nie", "schwach" (box 0–2) or "sitzt" (box 3–5). */
export const EMPTY_FILTER = Object.freeze({ q: "", from: "", to: "", struktur: "", funktion: "", thema: "", status: "", quelle: "", level: "" });

const LEVEL = {
  nie: g => !g,
  schwach: g => !!g && g.box <= 2,
  sitzt: g => !!g && g.box >= 3,
};

export function matches(p, f, progress) {
  const date = p.datum || "";
  return (!f.q || searchText(p).includes(f.q.toLowerCase()))
    && (!f.from || date >= f.from) && (!f.to || date <= f.to)
    && (!f.struktur || isUnder(p.struktur, f.struktur))
    && (!f.funktion || isUnder(p.funktion, f.funktion))
    && (!f.thema || p.thema === f.thema)
    && (!f.status || statusOf(p) === f.status)
    && (!f.quelle || p.quelle === f.quelle)
    && (!f.level || LEVEL[f.level](progress[p.id]));
}

/** Sorted copy. `key` is a phrase field, "status" or "box"; `dir` 1 ascending, -1 descending; ties keep a stable id order. */
export function sortRows(rows, { key, dir }, progress) {
  const value = p => key === "box" ? boxOf(progress, p.id) : key === "status" ? statusOf(p) : (p[key] || "");
  const compare = key === "box" ? (a, b) => a - b : (a, b) => a.localeCompare(b, "de");
  return [...rows].sort((a, b) => dir * compare(value(a), value(b)) || a.id.localeCompare(b.id));
}

/** One page of `rows`: `page` counts from 1 and is clamped to the pages that exist; `size` 0 = everything on one page. */
export function pageOf(rows, page, size) {
  const pages = size > 0 ? Math.max(1, Math.ceil(rows.length / size)) : 1;
  const current = Math.min(Math.max(1, page), pages);
  return { rows: size > 0 ? rows.slice((current - 1) * size, current * size) : rows, page: current, pages };
}

/**
 * The selection that may be acted on: only ids of rows on the page the user is looking at. A row hidden by a
 * filter, a sort or another page is never a target, so a later filter can never widen what an action touches.
 */
export const visibleSelection = (selected, pageRows) => new Set(pageRows.filter(p => selected.has(p.id)).map(p => p.id));

/** The header checkbox: ticks (or unticks) the rows on this page only. */
export function toggleAll(selected, pageRows, on) {
  const next = new Set(selected);
  pageRows.forEach(p => on ? next.add(p.id) : next.delete(p.id));
  return next;
}
