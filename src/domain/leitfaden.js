/**
 * Exam know-how, one Leitfaden per exam part: what the task is, the steps to follow (each with its
 * Redemittel), the official criteria, tips, and where the knowledge came from.
 *
 *   {teil, aufgabe, ablauf, schritte: [{titel, tun, redemittel: []}], kriterien: [{name, was, skala}],
 *    tipps: [{text, quelle}], quellen: [{titel, url?}]}
 */

const text = v => (typeof v === "string" ? v.trim() : "");
const key = s => s.toLowerCase().replace(/\s+/g, " ");
const list = v => (Array.isArray(v) ? v : []);

/** An empty Leitfaden for `teil`, so merging never has to special-case a missing document. */
export const emptyLeitfaden = teil => ({ teil, aufgabe: "", ablauf: "", schritte: [], kriterien: [], tipps: [], quellen: [] });

/**
 * Claude's answer to a knowledge prompt, made safe to show and store: proposals of the form
 * `{art: "tipp", text}`, `{art: "schritt", titel, tun, redemittel}` or `{art: "redemittel", schritt, text}`.
 */
export function cleanKnowledge(answer) {
  return list(answer?.items).flatMap(item => {
    const art = text(item?.art);
    if (art === "tipp" && text(item.text)) return [{ art, text: text(item.text) }];
    if (art === "redemittel" && text(item.text)) return [{ art, schritt: text(item.schritt), text: text(item.text) }];
    if (art === "schritt" && text(item.titel)) return [{ art, titel: text(item.titel), tun: text(item.tun), redemittel: list(item.redemittel).map(text).filter(Boolean) }];
    return [];
  });
}

/**
 * Adds the picked proposals to `doc` (or an empty Leitfaden) and returns the new document. Nothing is
 * duplicated: a step with a known title only gains Redemittel, and known tips and Redemittel are skipped.
 * A Redemittel for an unknown step opens that step. `quelle` names where the knowledge came from.
 */
export function mergeKnowledge(doc, teil, picked, quelle) {
  const out = { ...emptyLeitfaden(teil), ...doc, teil };
  const schritte = out.schritte.map(s => ({ ...s, redemittel: [...list(s.redemittel)] }));
  const tipps = [...out.tipps];
  const step = titel => {
    let s = schritte.find(x => key(x.titel) === key(titel));
    if (!s) schritte.push(s = { titel, tun: "", redemittel: [] });
    return s;
  };
  const addPhrase = (s, phrase) => { if (!s.redemittel.some(r => key(r) === key(phrase))) s.redemittel.push(phrase); };

  for (const p of picked) {
    if (p.art === "tipp" && !tipps.some(t => key(t.text) === key(p.text))) tipps.push({ text: p.text, quelle });
    if (p.art === "schritt") {
      const s = step(p.titel);
      if (!s.tun) s.tun = p.tun;
      p.redemittel.forEach(r => addPhrase(s, r));
    }
    if (p.art === "redemittel") addPhrase(step(p.schritt || "Weitere Redemittel"), p.text);
  }
  const quellen = out.quellen.some(q => key(q.titel) === key(quelle)) || !quelle ? out.quellen : [...out.quellen, { titel: quelle }];
  return { ...out, schritte, tipps, quellen };
}

/**
 * Official telc B1 scoring of the Schreiben task (Übungstest, Bewertungskriterien „Schriftlicher Ausdruck“):
 * criteria I Leitpunkte, II Kommunikative Gestaltung, III Formale Richtigkeit, each A=5 B=3 C=1 D=0;
 * one extra point each for IV.1 (variety) and IV.2 (scope), but not after A A A nor if any criterion is C
 * or worse; D in I or III makes the whole text 0. The sum is multiplied by 3 (max 45).
 */
export const GRADE_POINTS = { A: 5, B: 3, C: 1, D: 0 };

export function scoreWriting({ I, II, III, IV1 = false, IV2 = false }) {
  const grades = [I, II, III].map(g => (g in GRADE_POINTS ? g : "D"));
  if (grades[0] === "D" || grades[2] === "D") return { punkte: 0, max: 45, nullGewertet: true };
  const base = grades.reduce((sum, g) => sum + GRADE_POINTS[g], 0);
  const extrasAllowed = base < 15 && grades.every(g => g === "A" || g === "B");
  const extras = extrasAllowed ? Number(!!IV1) + Number(!!IV2) : 0;
  return { punkte: (base + extras) * 3, max: 45, nullGewertet: false };
}

/** telc B1 pass rule: at least 60 % in each half, i.e. 135 of 225 written and 45 of 75 oral points. */
export const PASS = { schriftlich: 135, muendlich: 45 };
