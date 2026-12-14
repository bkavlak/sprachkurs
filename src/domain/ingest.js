/**
 * Checks a document an agent is about to write into the artifact db (see CLAUDE.md "Ingesting data").
 * Agents write content; the app owns its bookkeeping (packs, progress, session, settings) and derives it from
 * the content, so an agent writing those would break what every learner sees. Pure: used by
 * scripts/check-import.mjs and the tests.
 */
import { splitAtWord, STATUS } from "./phrases.js";
import { SECTIONS } from "./material.js";

/** Written by the app only. `packs/main` in particular is derived from the active phrases (domain/pack.js). */
export const APP_OWNED = ["packs", "progress", "session", "settings"];

const TEILE = SECTIONS.map(s => s.key);
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const str = v => typeof v === "string";
const filled = v => str(v) && v.trim() !== "";
const strings = v => Array.isArray(v) && v.every(str);

/** Problems with writing `doc` at `path` ("collection/id"), as readable sentences; [] means it may be written. */
export function checkDoc(path, doc) {
  const [collection, id, ...rest] = String(path).split("/");
  if (!id || rest.length) return [`${path}: path must be "collection/id"`];
  if (APP_OWNED.includes(collection)) return [`${path}: ${collection} is written by the app, never by an import`];
  const check = CHECKS[collection];
  if (!check) return [`${path}: unknown collection "${collection}"`];
  if (!doc || typeof doc !== "object" || Array.isArray(doc)) return [`${path}: document must be an object`];
  return check(doc, id).map(problem => `${path}: ${problem}`);
}

const CHECKS = {
  phrases(p) {
    const out = [];
    if (!filled(p.de)) out.push("de is required");
    for (const k of ["en", "thema", "kontext"]) if (p[k] !== undefined && !str(p[k])) out.push(`${k} must be text`);
    if (!filled(p.struktur)) out.push("struktur is required (classify it; avoid Unsortiert)");
    if (!filled(p.quelle)) out.push("quelle is required (Lehrerin, TELC Redemittel or the book)");
    if (!DAY.test(p.datum || "")) out.push("datum must be YYYY-MM-DD");
    if (p.status !== undefined && !Object.values(STATUS).includes(p.status)) out.push(`status must be one of ${Object.values(STATUS).join(", ")}`);
    if (p.lueke !== undefined && !(filled(p.lueke) && filled(p.de) && splitAtWord(p.de, p.lueke)[0] !== p.de))
      out.push(`lueke "${p.lueke}" must appear in de as a whole word`);
    if (p.foto !== undefined && !filled(p.foto)) out.push("foto must be a fotos/<id>");
    return out;
  },
  fotos: p => [
    !filled(p.asset) && "asset is required (the uploaded asset id)",
    !TEILE.includes(p.teil) && `teil must be one of ${TEILE.join(", ")}`,
    !DAY.test(p.datum || "") && "datum must be YYYY-MM-DD",
  ].filter(Boolean),
  videos: v => [
    !/^[A-Za-z0-9_-]{11}$/.test(v.youtube || "") && "youtube must be the 11-character video id, not a URL (use youtubeId)",
    !filled(v.titel) && "titel is required",
    !TEILE.includes(v.teil) && `teil must be one of ${TEILE.join(", ")}`,
    !DAY.test(v.datum || "") && "datum must be YYYY-MM-DD",
  ].filter(Boolean),
  aufgaben: a => [
    !TEILE.includes(a.teil) && `teil must be one of ${TEILE.join(", ")}`,
    !filled(a.titel) && "titel is required",
    !filled(a.situation) && "situation is required",
    !(strings(a.leitpunkte) && a.leitpunkte.length) && "leitpunkte must be a list of text",
    a.teil === "schreiben" && strings(a.leitpunkte) && a.leitpunkte.length !== 4 && "a Schreiben task has exactly 4 leitpunkte",
    a.register !== undefined && !["du", "Sie"].includes(a.register) && 'register must be "du" or "Sie"',
    !filled(a.quelle) && "quelle is required",
  ].filter(Boolean),
  themen: t => [!filled(t.titel) && "titel is required", !filled(t.impuls) && "impuls is required"].filter(Boolean),
  grammar: g => [
    !filled(g.struktur) && "struktur is required (the same label the phrases use)",
    !filled(g.regel) && "regel is required",
    !strings(g.beispiele) && "beispiele must be a list of text",
  ].filter(Boolean),
  leitfaden: (l, id) => [
    !TEILE.includes(id) && `id must be a section key: ${TEILE.join(", ")}`,
    l.teil !== id && "teil must equal the document id",
    ...["schritte", "kriterien", "tipps", "quellen"].filter(k => !Array.isArray(l[k])).map(k => `${k} must be a list`),
    Array.isArray(l.tipps) && l.tipps.some(t => !filled(t?.text) || !filled(t?.quelle)) && "every tip needs text and quelle",
  ].filter(Boolean),
};
