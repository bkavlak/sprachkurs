/** Sichten: new phrases one at a time — correct them, then keep, discard or put off. */
import { $, el, fillSelect, autoGrow } from "../ui/dom.js";
import { STATUS, UNSORTED, inboxOrder, uniqSorted, withStatus } from "../domain/phrases.js";

export function mountReview({ store, speech }) {
  const card = $("#review");
  const later = new Set(); // "Später" only reorders this visit; nothing is written

  return function draw() {
    const { phrases } = store.state;
    drawArchive(withStatus(phrases, STATUS.ARCHIVED));

    const inbox = inboxOrder(phrases, later), p = inbox[0];
    // Live updates for other phrases must not wipe what the viewer is typing into this card.
    if (p && card.dataset.id === p.id && card.contains(document.activeElement)) return;
    card.dataset.id = p ? p.id : "";
    if (!p) {
      return card.replaceChildren(el("h3", {}, "Alles gesichtet ✓"),
        el("p", { class: "muted" }, "Neue Sätze aus WhatsApp kommen hier an, sobald Claude oder du sie hinzufügst."));
    }

    const de = el("textarea", { id: "rv-de", rows: "2", "aria-label": "Deutsch", class: "card-de", style: "min-height:0" });
    // Textareas that grow with their text: on a phone a one-line input hides most of a long meaning or note.
    const en = el("textarea", { id: "rv-en", rows: "1", class: "grow", "aria-label": "Englisch" });
    const kontext = el("textarea", { id: "rv-kontext", rows: "1", class: "grow", "aria-label": "Kontext / Notiz" });
    const struktur = el("select", { id: "rv-struktur", "aria-label": "Struktur" });
    const funktion = el("select", { id: "rv-funktion", "aria-label": "Sprachhandlung" });
    de.value = p.de; en.value = p.en || ""; kontext.value = p.kontext || "";
    fillSelect(struktur, uniqSorted(phrases.map(x => x.struktur)).filter(s => s !== UNSORTED), UNSORTED);
    struktur.value = p.struktur || "";
    fillSelect(funktion, uniqSorted(phrases.map(x => x.funktion)), "— keine —");
    funktion.value = p.funktion || "";
    const edits = () => ({ de: de.value.trim(), en: en.value.trim(), kontext: kontext.value.trim(), struktur: struktur.value || UNSORTED, funktion: funktion.value });
    const field = (label, input) => el("label", { class: "stack", style: "gap:4px" }, el("span", { class: "label" }, label), input);

    card.replaceChildren(...[
      el("div", { class: "row", style: "justify-content:space-between" },
        el("span", { class: "label" }, `${inbox.length} zu sichten · ${p.datum || ""}`), p.thema && el("span", { class: "chip" }, p.thema)),
      p.vorschlag && el("p", { class: "chip pen", style: "align-self:flex-start; white-space:normal" }, "Claude: " + p.vorschlag),
      de, speech.speakButton(p.de),
      field("Bedeutung", en), field("Kontext / Regel", kontext), field("Struktur", struktur), field("Sprachhandlung", funktion),
      el("div", { class: "row" },
        el("button", { class: "btn ok", onclick: () => store.setStatus(p, STATUS.ACTIVE, edits()) }, "Behalten"),
        el("button", { class: "btn pen", onclick: () => store.setStatus(p, STATUS.ARCHIVED, edits()) }, "Verwerfen"),
        el("button", { class: "btn", onclick: () => { later.add(p.id); card.dataset.id = ""; draw(); } }, "Später")),
    ].filter(Boolean)); // optional parts (Claude's note, listen button) may be absent
    [de, en, kontext].forEach(autoGrow);
  };

  function drawArchive(archived) {
    $("#archive-count").textContent = archived.length;
    $("#archive-list").replaceChildren(...archived.map(p => el("div", { class: "row", style: "justify-content:space-between" },
      el("span", { style: "min-width:0" }, p.de),
      el("button", { class: "btn small", onclick: () => store.setStatus(p, STATUS.NEW) }, "Zurückholen"))));
  }
}
