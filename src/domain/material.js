/**
 * Study material outside the phrase list: photos of book pages and YouTube videos, each filed
 * under one part of the telc B1 exam. Agents file them (see CLAUDE.md); the app shows them.
 */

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

/** The 11-character video id (agents use it to file `videos/<id>`) of a YouTube link (watch, youtu.be, shorts, embed, live), or null. */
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
