/**
 * Hinzufügen: one sentence with the classification the learner picks (German required; English, Struktur,
 * Thema, Kontext optional), or many pasted WhatsApp lines at once. Both arrive in Sichten as `neu`.
 */
import { $, el, autoGrow } from "../ui/dom.js";
import { parseLines, uniqSorted, UNSORTED } from "../domain/phrases.js";

const TELC_THEMEN = ["TELC Sprechen Teil 1", "TELC Sprechen Teil 2", "TELC Sprechen Teil 3"];
const NEW = "\u0000new"; // the "＋ Neu…" choice; can't clash with a real label

/**
 * A dropdown of existing values plus "＋ Neu…", which shows a text field for a new value.
 * (A plain <select>, not a <datalist>: datalists don't open on click in every browser.)
 */
function picker(select, input, noneLabel, newLabel) {
  select.onchange = () => { input.hidden = select.value !== NEW; if (!input.hidden) input.focus(); };
  return {
    value: () => (select.value === NEW ? input.value : select.value).trim(),
    fill(values) {
      const current = select.value;
      select.replaceChildren(el("option", { value: "" }, noneLabel), ...values.map(v => el("option", { value: v }, v)),
        el("option", { value: NEW }, newLabel));
      select.value = current === NEW || values.includes(current) ? current : "";
    },
  };
}

export function mountAdd({ store }) {
  const de = $("#add-de"), en = $("#add-en"), kontext1 = $("#add-kontext1");
  const struktur = picker($("#add-struktur"), $("#add-struktur-new"), "— offen lassen (Unsortiert) —", "＋ Neue Struktur…");
  const thema = picker($("#add-thema"), $("#add-thema-new"), "— kein Thema —", "＋ Neues Thema…");
  const one = $("#add-one"), oneMsg = $("#add-one-msg");
  const text = $("#add-text"), kontext = $("#add-kontext"), save = $("#add-save"), message = $("#add-msg");
  [de, en].forEach(autoGrow);

  // Explicit actions: nothing to save → button off.
  de.oninput = () => { one.disabled = !de.value.trim(); oneMsg.textContent = ""; };
  text.oninput = () => { save.disabled = !text.value.trim(); message.textContent = ""; };

  one.onclick = async () => {
    // Empty optional fields are left out, so the store's defaults (struktur "Unsortiert") apply.
    const item = Object.fromEntries(Object.entries({
      de: de.value.trim(), en: en.value.trim(), struktur: struktur.value(), thema: thema.value(), kontext: kontext1.value.trim(),
    }).filter(([, v]) => v));
    one.disabled = true;
    if (await store.addPhrases([item], { quelle: "Lehrerin" })) {
      de.value = ""; en.value = ""; // keep Struktur/Thema/Kontext: the next sentence is often in the same group
      oneMsg.textContent = `Gespeichert unter „${item.struktur || UNSORTED}“. Er wartet unter „Sichten“.`;
      de.focus();
    } else {
      one.disabled = false;
      oneMsg.textContent = "Nicht gespeichert.";
    }
  };

  save.onclick = async () => {
    const items = parseLines(text.value);
    if (!items.length) return;
    save.disabled = true;
    const saved = await store.addPhrases(items, { quelle: "Lehrerin", kontext: kontext.value.trim() });
    if (saved === items.length) { text.value = ""; kontext.value = ""; } else save.disabled = false;
    message.textContent = `${saved} von ${items.length} gespeichert. Sie warten unter „Sichten“; sag Claude „sortiere die neuen Sätze“.`;
  };

  return function draw() {
    const { phrases } = store.state;
    struktur.fill(uniqSorted(phrases.map(p => p.struktur)).filter(s => s !== UNSORTED));
    thema.fill(uniqSorted([...TELC_THEMEN, ...phrases.map(p => p.thema)]));
  };
}
