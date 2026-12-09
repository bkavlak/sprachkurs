/** Sammlung: active phrases grouped by grammar structure, each group under its grammar note. */
import { $, el, fillSelect } from "../ui/dom.js";
import { STATUS, withStatus, groupByStruktur, uniqSorted, searchText } from "../domain/phrases.js";
import { boxOf, MAX_BOX } from "../domain/srs.js";

export function mountLibrary({ store, speech }) {
  const root = $("#library"), search = $("#q"), themaFilter = $("#f-thema");

  function draw() {
    const { phrases: all, progress, grammar, available } = store.state;
    const phrases = withStatus(all, STATUS.ACTIVE);
    fillSelect(themaFilter, uniqSorted(phrases.map(p => p.thema)), "Alle Themen");
    if (!phrases.length) {
      return root.replaceChildren(el("p", { class: "notice" }, available ? "Noch leer. Schick Claude die Sätze deiner Lehrerin, oder füge sie unter „Hinzufügen“ ein." : "Lade …"));
    }
    const q = search.value.trim().toLowerCase(), thema = themaFilter.value;
    const shown = phrases.filter(p => (!thema || p.thema === thema) && (!q || searchText(p).includes(q)));

    root.replaceChildren(...groupByStruktur(shown).map(([name, list]) => {
      const note = grammar.find(g => g.struktur === name);
      return el("div", { class: "panel group" },
        el("div", { class: "row", style: "justify-content:space-between" }, el("h3", {}, name), el("span", { class: "label" }, list.length + " Sätze")),
        note && el("div", { class: "grammar" }, el("p", {}, note.regel), note.beispiele?.length && el("ul", {}, note.beispiele.map(b => el("li", {}, b)))),
        list.map(p => row(p, boxOf(progress, p.id))));
    }));
  }

  const row = (p, box) => el("div", { class: "phrase" },
    el("div", {},
      el("div", { class: "de" }, p.de),
      p.en && el("div", { class: "muted" }, p.en),
      p.kontext && el("div", { class: "muted", style: "font-size:.9rem" }, "→ " + p.kontext),
      el("div", { class: "row", style: "margin-top:4px" },
        p.thema && el("span", { class: "chip" }, p.thema),
        p.quelle && el("span", { class: "chip" + (p.quelle === "Lehrerin" ? " pen" : "") }, p.quelle),
        speech.speakButton(p.de),
        el("button", { class: "speak", style: "color:var(--ink-soft)", onclick: () => store.setStatus(p, STATUS.ARCHIVED) }, "verwerfen"))),
    el("div", { class: "dots", title: `Box ${box} von ${MAX_BOX}` },
      Array.from({ length: MAX_BOX }, (_, i) => el("i", { class: i < box ? "on" : "" }))));

  search.oninput = draw;
  themaFilter.onchange = draw;
  return draw;
}
