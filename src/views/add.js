/**
 * Hinzufügen: one sentence with the classification the learner picks (German required; English, Struktur,
 * Thema, Kontext optional), or many pasted WhatsApp lines at once. Both arrive in Sichten as `neu`.
 */
import { $, el, autoGrow } from "../ui/dom.js";
import { parseLines, uniqSorted, UNSORTED } from "../domain/phrases.js";
import { classifyPrompt } from "../domain/prompts.js";

const TELC_THEMEN = ["TELC Sprechen Teil 1", "TELC Sprechen Teil 2", "TELC Sprechen Teil 3"];
const NEW = "\u0000new"; // the "＋ Neu…" choice; can't clash with a real label

/**
 * A dropdown of existing values plus "＋ Neu…", which shows a text field for a new value.
 * (A plain <select>, not a <datalist>: datalists don't open on click in every browser.)
 */
function picker(select, input, noneLabel, newLabel) {
  let values = [];
  const showInput = () => { input.hidden = select.value !== NEW; };
  select.onchange = () => { showInput(); if (!input.hidden) input.focus(); };
  return {
    value: () => (select.value === NEW ? input.value : select.value).trim(),
    values: () => values,
    /** Selects `v` if it exists, otherwise puts it in the "new" field. */
    set(v) {
      if (!v || values.includes(v)) select.value = v || "";
      else { select.value = NEW; input.value = v; }
      showInput();
    },
    fill(next) {
      values = next;
      const current = select.value;
      select.replaceChildren(el("option", { value: "" }, noneLabel), ...values.map(v => el("option", { value: v }, v)),
        el("option", { value: NEW }, newLabel));
      select.value = current === NEW || values.includes(current) ? current : "";
    },
  };
}

export function mountAdd({ store, sample }) {
  const de = $("#add-de"), en = $("#add-en"), kontext1 = $("#add-kontext1");
  const struktur = picker($("#add-struktur"), $("#add-struktur-new"), "— offen lassen (Unsortiert) —", "＋ Neue Struktur…");
  const funktion = picker($("#add-funktion"), $("#add-funktion-new"), "— keine —", "＋ Neue Sprachhandlung…");
  const thema = picker($("#add-thema"), $("#add-thema-new"), "— kein Thema —", "＋ Neues Thema…");
  const one = $("#add-one"), oneMsg = $("#add-one-msg"), suggest = $("#add-suggest");
  const text = $("#add-text"), kontext = $("#add-kontext"), save = $("#add-save"), message = $("#add-msg");
  [de, en].forEach(autoGrow);

  // Explicit actions: nothing to save → button off.
  de.oninput = () => { one.disabled = suggest.disabled = !de.value.trim(); oneMsg.textContent = ""; };

  // Claude only fills the form; nothing is saved until "Satz speichern".
  suggest.hidden = !sample;
  suggest.onclick = async () => {
    suggest.disabled = true;
    oneMsg.textContent = "Claude ordnet ein …";
    try {
      const r = await sample.json(classifyPrompt(de.value.trim(), en.value.trim(), struktur.values(), funktion.values(), thema.values()), { modelTier: "quick" });
      if (!en.value.trim() && r.en) en.value = r.en;
      struktur.set(r.struktur?.trim());
      funktion.set(r.funktion?.trim());
      thema.set(r.thema?.trim());
      if (r.kontext) kontext1.value = r.kontext;
      en.dispatchEvent(new Event("input")); // let the textarea grow
      oneMsg.textContent = "Vorschlag von Claude. Prüfe und ändere ihn, dann speichern.";
    } catch (e) {
      oneMsg.textContent = e?.code === "rate_limited" ? "Claude ist gerade ausgelastet. Versuch es gleich nochmal." : "Claude konnte keinen Vorschlag machen.";
    }
    suggest.disabled = !de.value.trim();
  };
  text.oninput = () => { save.disabled = !text.value.trim(); message.textContent = ""; };

  one.onclick = async () => {
    // Empty optional fields are left out, so the store's defaults (struktur "Unsortiert") apply.
    const item = Object.fromEntries(Object.entries({
      de: de.value.trim(), en: en.value.trim(), struktur: struktur.value(), funktion: funktion.value(), thema: thema.value(), kontext: kontext1.value.trim(),
    }).filter(([, v]) => v));
    one.disabled = true;
    if (await store.addPhrases([item], { quelle: "Lehrerin" })) {
      de.value = ""; en.value = ""; suggest.disabled = true; // keep Struktur/Thema/Kontext: the next sentence is often in the same group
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
    // addPhrases stops at the first failed write: leave only the unsaved lines, so a retry can't save one twice.
    text.value = text.value.split("\n").filter(l => l.trim()).slice(saved).join("\n");
    if (saved === items.length) kontext.value = ""; else save.disabled = false;
    message.textContent = `${saved} von ${items.length} gespeichert. Sie warten unter „Sichten“; sag Claude „sortiere die neuen Sätze“.`;
  };

  return function draw() {
    const { phrases } = store.state;
    struktur.fill(uniqSorted(phrases.map(p => p.struktur)).filter(s => s !== UNSORTED));
    funktion.fill(uniqSorted(phrases.map(p => p.funktion)));
    thema.fill(uniqSorted([...TELC_THEMEN, ...phrases.map(p => p.thema)]));
  };
}
