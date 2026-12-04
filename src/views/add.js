/** Hinzufügen: paste the teacher's WhatsApp sentences; they arrive in Sichten for review. */
import { $ } from "../ui/dom.js";
import { parseLines } from "../domain/phrases.js";

export function mountAdd({ store }) {
  const text = $("#add-text"), kontext = $("#add-kontext"), save = $("#add-save"), message = $("#add-msg");

  save.onclick = async () => {
    const items = parseLines(text.value);
    if (!items.length) { message.textContent = "Erst Sätze einfügen."; return; }
    save.disabled = true;
    const saved = await store.addPhrases(items, { quelle: "Lehrerin", kontext: kontext.value.trim() });
    if (saved === items.length) { text.value = ""; kontext.value = ""; }
    message.textContent = `${saved} von ${items.length} gespeichert. Sie warten unter „Sichten“; sag Claude „sortiere die neuen Sätze“.`;
    save.disabled = false;
  };

  return () => {}; // nothing here depends on stored data
}
