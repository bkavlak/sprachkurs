/** Renders one exam part's Leitfaden: task, steps in order with their Redemittel, criteria, tips, sources. */
import { el } from "./dom.js";

/** `doc` may be undefined (no know-how yet). `speech` adds listen buttons where TTS exists. */
export function renderLeitfaden(doc, speech) {
  if (!doc || !(doc.schritte?.length || doc.tipps?.length)) {
    return el("p", { class: "muted" }, "Noch kein Leitfaden für diesen Teil. Lade unter „Material“ ein Video-Transkript oder ein Foto hoch und lass Claude das Prüfungswissen herausziehen.");
  }
  const safeUrl = u => (typeof u === "string" && u.startsWith("https://") ? u : null);
  return el("div", { class: "stack leitfaden" },
    doc.aufgabe && el("p", {}, doc.aufgabe),
    doc.ablauf && el("p", { class: "muted" }, doc.ablauf),
    doc.schritte?.length > 0 && el("ol", { class: "steps" }, ...doc.schritte.map(s => el("li", {},
      el("b", {}, s.titel), s.tun && el("span", { class: "muted" }, " — " + s.tun),
      s.redemittel?.length > 0 && el("ul", { class: "redemittel" }, ...s.redemittel.map(r => el("li", {}, r, " ", speech.speakButton(r))))))),
    doc.kriterien?.length > 0 && el("details", {}, el("summary", { class: "label" }, "So wird bewertet"),
      el("ul", {}, ...doc.kriterien.map(k => el("li", {}, el("b", {}, k.name), k.was && " — " + k.was, k.skala && el("span", { class: "muted" }, ` (${k.skala})`))))),
    doc.tipps?.length > 0 && el("details", {}, el("summary", { class: "label" }, `Tipps (${doc.tipps.length})`),
      el("ul", {}, ...doc.tipps.map(t => el("li", {}, t.text, t.quelle && el("span", { class: "muted" }, ` · ${t.quelle}`))))),
    doc.quellen?.length > 0 && el("p", { class: "muted", style: "font-size:.82rem" }, "Quellen: ",
      ...doc.quellen.flatMap((q, i) => [i ? " · " : "", safeUrl(q.url) ? el("a", { href: q.url, target: "_blank", rel: "noopener noreferrer" }, q.titel) : q.titel])));
}
