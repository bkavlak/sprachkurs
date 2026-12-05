/**
 * Hinzufügen: one sentence with the classification the learner picks (German required; English, Struktur,
 * Thema, Kontext optional), or many pasted WhatsApp lines at once. Both arrive in Sichten as `neu`.
 */
import { $, el, autoGrow } from "../ui/dom.js";
import { parseLines, uniqSorted, UNSORTED } from "../domain/phrases.js";

const TELC_THEMEN = ["TELC Sprechen Teil 1", "TELC Sprechen Teil 2", "TELC Sprechen Teil 3"];
const options = values => values.map(v => el("option", { value: v }));

export function mountAdd({ store }) {
  const de = $("#add-de"), en = $("#add-en"), struktur = $("#add-struktur"), thema = $("#add-thema"), kontext1 = $("#add-kontext1");
  const one = $("#add-one"), oneMsg = $("#add-one-msg");
  const text = $("#add-text"), kontext = $("#add-kontext"), save = $("#add-save"), message = $("#add-msg");
  [de, en].forEach(autoGrow);

  // Explicit actions: nothing to save → button off.
  de.oninput = () => { one.disabled = !de.value.trim(); oneMsg.textContent = ""; };
  text.oninput = () => { save.disabled = !text.value.trim(); message.textContent = ""; };

  one.onclick = async () => {
    // Empty optional fields are left out, so the store's defaults (struktur "Unsortiert") apply.
    const item = Object.fromEntries(Object.entries({
      de: de.value.trim(), en: en.value.trim(), struktur: struktur.value.trim(), thema: thema.value.trim(), kontext: kontext1.value.trim(),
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
    $("#add-struktur-list").replaceChildren(...options(uniqSorted(phrases.map(p => p.struktur)).filter(s => s !== UNSORTED)));
    $("#add-thema-list").replaceChildren(...options(uniqSorted([...TELC_THEMEN, ...phrases.map(p => p.thema)])));
  };
}
