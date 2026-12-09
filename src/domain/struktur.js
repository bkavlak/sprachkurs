/**
 * Two classification facets for a phrase, each a genus–species tree written as a path "A > B > C":
 * - `struktur`: the form (Grammatik and Wortschatz), after the inventory of Profile Deutsch (Text – Satz – Wort).
 * - `funktion`: the speech act (Sprachhandlung), after the six classes of Profile Deutsch.
 * A node stands for itself and everything under it, so picking "Satz > Nebensatz" picks every kind of Nebensatz.
 * The top levels follow the standard; deeper levels are our own extensions.
 */
import { UNSORTED } from "./phrases.js";

export const SEP = " > ";

/** The top level of each facet, fixed by the standard. */
export const ROOTS = {
  struktur: ["Satz", "Wort", "Wortschatz"],
  funktion: ["Informationsaustausch", "Bewertung und Kommentar", "Gefühlsausdruck", "Handlungsregulierung", "Soziale Konventionen", "Redeorganisation"],
};

/** "A > B > C" → ["A", "A > B", "A > B > C"]. */
export const ancestors = path => (path || "").split(SEP).map((_, i, parts) => parts.slice(0, i + 1).join(SEP));

export const isUnder = (path, node) => !!path && (path === node || path.startsWith(node + SEP));

export const leaf = path => path.split(SEP).pop();

/** Every node used by `paths`, ancestors included, in tree order: `[{key, label, depth}]`. */
export function nodes(paths) {
  const all = new Set(paths.filter(Boolean).flatMap(ancestors));
  const byLevel = (a, b) => { // segment by segment, so "Wort > Verb" sorts before "Wortschatz"
    const x = a.split(SEP), y = b.split(SEP);
    for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i].localeCompare(y[i], "de");
    return x.length - y.length;
  };
  return [...all].sort(byLevel)
    .map(key => ({ key, label: leaf(key), depth: key.split(SEP).length - 1 }));
}

// Old flat labels ("Kategorie: Unterkategorie") → their place in the trees. Redemittel are fixed chunks on the
// form axis; what they do goes to `funktion`.
const LEGACY = {
  "Wortschatz": "Wortschatz",
  "Redewendungen": "Wortschatz > Redewendung",
  "Nomen-Verb-Verbindungen": "Wortschatz > Nomen-Verb-Verbindung",
  "Ausdrücke mit es": "Wort > Pronomen > es",
  "Da-Wörter: deshalb, deswegen, daher, darum (Folge)": "Satz > Hauptsatzverbindung > Folge (deshalb, daher, darum)",
  "Da-Wörter: dadurch, damit (Mittel)": "Satz > Hauptsatzverbindung > Mittel (dadurch, damit)",
  "Zweiteilige Konnektoren": "Satz > Hauptsatzverbindung > zweiteilig (zwar … aber, weder … noch)",
  "Relativsatz": "Satz > Nebensatz > Relativsatz",
  "Nebensätze: wenn": "Satz > Nebensatz > konditional (wenn, falls)",
  "Vergangenheit: Perfekt & Präteritum": "Wort > Verb > Tempus > Vergangenheit (Perfekt, Präteritum)",
  "Futur I: werden + Infinitiv": "Wort > Verb > Tempus > Futur I",
  "Konjunktiv II: würde, wäre, könnte, müsste": "Wort > Verb > Modus > Konjunktiv II",
  "Passiv: werden + Partizip II": "Wort > Verb > Passiv",
  "Modalverben": "Wort > Verb > Modalverb",
  "Verben mit Präposition": "Wort > Verb > Valenz > mit Präposition",
  "Verben mit Dativ": "Wort > Verb > Valenz > mit Dativ",
  "Reflexive Verben": "Wort > Verb > reflexiv",
  "Trennbare Verben": "Wort > Verb > trennbar",
  "Adjektive mit Präposition": "Wort > Adjektiv > mit Präposition",
  "Komparativ": "Wort > Adjektiv > Komparation",
  "Präpositionen mit festem Kasus": "Wort > Präposition > fester Kasus",
  "Wechselpräpositionen: wo? / wohin?": "Wort > Präposition > Wechselpräposition (wo? / wohin?)",
};

const SPEECH_ACT = {
  "Kontakt aufnehmen": "Soziale Konventionen > Kontakt aufnehmen",
  "Text wiedergeben": "Informationsaustausch > Text wiedergeben",
  "Fragen stellen": "Informationsaustausch > Fragen stellen",
  "Erfahrungen und Vergleiche": "Informationsaustausch > Erfahrungen und Vergleiche",
  "Meinung äußern": "Bewertung und Kommentar > Meinung äußern",
  "nach der Meinung fragen": "Bewertung und Kommentar > nach der Meinung fragen",
  "zustimmen und widersprechen": "Bewertung und Kommentar > zustimmen und widersprechen",
  "Vorschläge machen": "Handlungsregulierung > Vorschläge machen",
  "Argumente verknüpfen": "Redeorganisation > Argumente verknüpfen",
};

// The old "Nebensätze: weil, dass, …" group, split by the clause's conjunction (first match wins).
const CLAUSE = [
  [/\b(obwohl|auch wenn)\b/i, "konzessiv (obwohl, auch wenn)"],
  [/\b(weil|da)\b/i, "kausal (weil, da)"],
  [/\bdamit\b/i, "final (damit)"],
  [/\b(wenn|falls)\b/i, "konditional (wenn, falls)"],
  [/\b(dass|ob|wie|was|wer|wo)\b/i, "Inhaltssatz (dass, ob, w-Wort)"],
];

/**
 * The new `{struktur, funktion?}` for a phrase that still carries an old flat label, or null when it has nothing
 * to migrate (already a path, Unsortiert, or unknown: unknown labels are left for Claude to classify).
 */
export function migrate(p) {
  const old = p.struktur;
  if (!old || old === UNSORTED || old.includes(SEP)) return null;
  if (old.startsWith("Redemittel")) {
    const act = SPEECH_ACT[old.slice("Redemittel: ".length)];
    return { struktur: "Wortschatz > Redemittel", ...(act && { funktion: act }) };
  }
  if (old.startsWith("Nebensätze: weil")) {
    const kind = CLAUSE.find(([re]) => re.test(p.de || ""));
    return { struktur: "Satz > Nebensatz" + (kind ? SEP + kind[1] : "") };
  }
  if (old.startsWith("Infinitiv mit zu")) {
    const kind = !p.de ? "" : SEP + (/\bum\b.*\bzu\b/i.test(p.de) ? "um … zu (final)" : "zu-Infinitiv"); // a grammar note has no sentence: the genus
    return { struktur: "Satz > Infinitivkonstruktion" + kind };
  }
  return LEGACY[old] ? { struktur: LEGACY[old] } : null;
}
