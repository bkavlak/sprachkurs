/**
 * Study material outside the phrase list: photos of book pages and YouTube videos, each filed
 * under one part of the telc B1 exam.
 */
import { splitAtWord, UNSORTED } from "./phrases.js";

/** The exam parts material is filed under. `thema` is what a phrase taken from that part gets:
 * the speaking parts use the "TELC Sprechen Teil N" topics the speaking trainer shows as hints. */
export const SECTIONS = [
  { key: "lesen", label: "Leseverstehen", thema: "Leseverstehen" },
  { key: "sprachbausteine", label: "Sprachbausteine", thema: "Sprachbausteine" },
  { key: "hoeren", label: "Hörverstehen", thema: "Hörverstehen" },
  { key: "schreiben", label: "Schriftlicher Ausdruck", thema: "Schreiben" },
  { key: "sprechen", label: "Sprechen (alle Teile)", thema: "" },
  { key: "sprechen1", label: "Sprechen Teil 1", thema: "TELC Sprechen Teil 1" },
  { key: "sprechen2", label: "Sprechen Teil 2", thema: "TELC Sprechen Teil 2" },
  { key: "sprechen3", label: "Sprechen Teil 3", thema: "TELC Sprechen Teil 3" },
  { key: "allgemein", label: "Allgemein", thema: "" },
];

const BY_KEY = Object.fromEntries(SECTIONS.map(s => [s.key, s]));
/** The section for a stored key; unknown or missing keys file under "Allgemein". */
export const sectionOf = key => BY_KEY[key] || BY_KEY.allgemein;

const ID = /^[A-Za-z0-9_-]{11}$/;

/** The 11-character video id of a YouTube link (watch, youtu.be, shorts, embed, live), or null. */
export function youtubeId(text) {
  let url;
  try { url = new URL(String(text).trim()); } catch { return null; }
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, "");
  let id = null;
  if (host === "youtu.be") id = url.pathname.split("/")[1];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const [, first, second] = url.pathname.split("/");
    id = first === "watch" ? url.searchParams.get("v") : ["shorts", "embed", "live"].includes(first) ? second : null;
  }
  return id && ID.test(id) ? id : null;
}

/** The canonical https link to a video id (never a stored, user-typed URL). */
export const youtubeUrl = id => `https://www.youtube.com/watch?v=${id}`;

/** Claude's answer to the highlight prompt, made safe to store: text fields only, empty entries and
 * duplicates dropped, unknown structures → Unsortiert, and a cloze word kept only if it is in `de`. */
export function cleanHighlights(answer, strukturen) {
  const text = v => (typeof v === "string" ? v.trim() : "");
  const seen = new Set();
  return (Array.isArray(answer?.items) ? answer.items : []).flatMap(item => {
    const de = text(item?.de);
    if (!de || seen.has(de.toLowerCase())) return [];
    seen.add(de.toLowerCase());
    const struktur = strukturen.includes(text(item.struktur)) ? text(item.struktur) : UNSORTED;
    const lueke = text(item.lueke);
    const out = { de, en: text(item.en), kontext: text(item.kontext), struktur };
    const inDe = lueke && splitAtWord(de, lueke)[0].length < de.length; // splitAtWord returns [de, ""] when absent
    return [inDe ? { ...out, lueke } : out];
  });
}
