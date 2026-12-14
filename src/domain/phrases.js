/**
 * What a phrase is and the rules about it, independent of storage and screen.
 * A phrase: `{id, de, en, struktur, thema, kontext, quelle, datum, lueke?, status?, vorschlag?}`.
 */

/** Lifecycle: NEW waits in Sichten → ACTIVE is practised, or ARCHIVED (discarded, restorable). */
export const STATUS = { NEW: "neu", ACTIVE: "aktiv", ARCHIVED: "archiv" };
export const STATUS_LABEL = { neu: "Zu sichten", aktiv: "Aktiv", archiv: "Verworfen" };
export const UNSORTED = "Unsortiert";

// Phrases written before `status` existed have none; they were already in practice, so they count as ACTIVE.
export const statusOf = p => p.status || STATUS.ACTIVE;
export const withStatus = (phrases, status) => phrases.filter(p => statusOf(p) === status);

/** Phrases for TELC Schreiben: practised by typing them, since the exam part is written. */
export const WRITING_THEMA = "TELC Schreiben";
export const isWriting = p => (p.thema || "").startsWith(WRITING_THEMA);

export const searchText =p => [p.de, p.en, p.kontext].filter(Boolean).join(" ").toLowerCase();

/** Distinct non-empty values, sorted the German way (ä next to a). */
export const uniqSorted = values => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, "de"));

/** Groups by grammar structure: `[[name, phrases]]`, alphabetical, UNSORTED last, phrases oldest first. */
export function groupByStruktur(phrases) {
  const groups = new Map();
  for (const p of phrases) {
    const name = p.struktur || UNSORTED;
    groups.set(name, [...(groups.get(name) || []), p]);
  }
  return [...groups]
    .sort(([a], [b]) => (a === UNSORTED) - (b === UNSORTED) || a.localeCompare(b, "de"))
    .map(([name, list]) => [name, list.sort((a, b) => (a.datum || "").localeCompare(b.datum || ""))]);
}

/** Review queue: same structure together, oldest first; phrases put off with "Später" go last. */
export function inboxOrder(phrases, later) {
  return withStatus(phrases, STATUS.NEW).sort((a, b) =>
    later.has(a.id) - later.has(b.id) || (a.struktur || "").localeCompare(b.struktur || "", "de") || (a.datum || "").localeCompare(b.datum || "") || a.id.localeCompare(b.id)); // id last: the db's order is not stable
}

const strip = w => w.replace(/[.,!?;:„“"…]/g, "");

/** The word to blank in a cloze: the phrase's own `lueke` when it occurs, else one that rotates with each review. */
export function clozeTarget(p, timesSeen = 0) {
  const words = p.de.split(/\s+/);
  if (p.lueke && splitAtWord(p.de, p.lueke)[0] !== p.de) return p.lueke; // same whole-word rule as the import (material.js)
  const candidates = words.slice(1).map(strip).filter(w => w.length >= 3);
  return candidates.length ? candidates[(p.id.charCodeAt(0) + timesSeen) % candidates.length] : words[0];
}

/** `[before, after]` around the first whole-word occurrence of `word` (umlauts count as letters). */
export function splitAtWord(sentence, word) {
  const re = new RegExp("(?<!\\p{L})" + word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?!\\p{L})", "u");
  const m = re.exec(sentence);
  return m ? [sentence.slice(0, m.index), sentence.slice(m.index + word.length)] : [sentence, ""];
}

/** Pasted text → `[{de, en}]`: one phrase per line, translation optional after `=`. */
export function parseLines(text) {
  return text.split("\n").map(l => l.trim()).filter(Boolean).map(l => {
    const [de, ...rest] = l.split(/\s*=\s*/);
    return { de, en: rest.join(" = ") };
  });
}

const spokenWords = s => (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);

/**
 * Shadowing check: which words of `target` appear, in order, in what was `said` (longest common
 * subsequence, ignoring case and punctuation). Returns `{words: [{word, ok}], score}` with the
 * target's own spelling; score is the share of target words said, 0–1.
 */
export function compareSpoken(target, said) {
  const shown = target.match(/\S+/g) || [];
  const t = shown.map(w => spokenWords(w).join("")), s = spokenWords(said);
  const lcs = Array.from({ length: t.length + 1 }, () => new Array(s.length + 1).fill(0));
  for (let i = t.length - 1; i >= 0; i--) for (let j = s.length - 1; j >= 0; j--)
    lcs[i][j] = t[i] && t[i] === s[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
  const ok = new Array(t.length).fill(false);
  for (let i = 0, j = 0; i < t.length && j < s.length;) {
    if (t[i] && t[i] === s[j]) { ok[i] = true; i++; j++; }
    else if (lcs[i + 1][j] >= lcs[i][j + 1]) i++;
    else j++;
  }
  const counted = t.filter(Boolean).length;
  return { words: shown.map((word, i) => ({ word, ok: ok[i] })), score: counted ? ok.filter(Boolean).length / counted : 0 };
}

/** Claude's `{muster: [...]}` → at most 4 patterns `{woerter[], muster, art, erklaerung_en, lemma}`, each naming words of `sentence`. */
export function cleanPatterns(answer, sentence) {
  const inSentence = new Set((sentence.match(/[\p{L}\p{N}]+/gu) || []).map(w => w.toLowerCase()));
  return (answer?.muster || [])
    .map(m => ({ ...m, woerter: (m.woerter || []).filter(w => inSentence.has(String(w).toLowerCase())) }))
    .filter(m => m.muster && m.woerter.length)
    .slice(0, 4);
}

/** `sentence` as `[{text, n}]`: `n` is the index of the pattern a word belongs to, null for the rest. */
export function markPatterns(sentence, patterns) {
  const marks = new Map(); // start index of a word → pattern index
  const words = [...sentence.matchAll(/[\p{L}\p{N}]+/gu)];
  patterns.forEach((m, n) => m.woerter.forEach(w => {
    const hit = words.find(x => !marks.has(x.index) && x[0].toLowerCase() === String(w).toLowerCase());
    if (hit) marks.set(hit.index, n);
  }));
  const out = [];
  let at = 0;
  for (const x of words) {
    if (!marks.has(x.index)) continue;
    if (x.index > at) out.push({ text: sentence.slice(at, x.index), n: null });
    out.push({ text: x[0], n: marks.get(x.index) });
    at = x.index + x[0].length;
  }
  if (at < sentence.length) out.push({ text: sentence.slice(at), n: null });
  return out;
}

/** Where to look a pattern's lemma up: DWDS (Wörterbuch) and Duden (search, as its entry URLs need Duden's own slug). */
export const lookupLinks = lemma => lemma ? [
  { quelle: "DWDS", url: "https://www.dwds.de/wb/" + encodeURIComponent(lemma) },
  { quelle: "Duden", url: "https://www.duden.de/suchen/dudenonline/" + encodeURIComponent(lemma) },
] : [];
