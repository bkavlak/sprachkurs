/**
 * Material: photos of book pages and YouTube videos, filed under exam parts. Claude reads the words
 * highlighted on a photo; only the ones the viewer ticks become phrases (status neu, so they go
 * through Sichten like everything else). Claude also pulls exam know-how (tips, steps, Redemittel)
 * out of a photo or a pasted video transcript; only ticked items go into that part's Leitfaden.
 */
import { $, el } from "../ui/dom.js";
import { SECTIONS, sectionOf, youtubeId, youtubeUrl, cleanHighlights } from "../domain/material.js";
import { highlightPrompt, knowledgePrompt } from "../domain/prompts.js";
import { cleanKnowledge, mergeKnowledge } from "../domain/leitfaden.js";
import { renderLeitfaden } from "../ui/leitfaden.js";
import { uniqSorted, UNSORTED } from "../domain/phrases.js";

const sectionOptions = placeholder => [el("option", { value: "" }, placeholder), ...SECTIONS.map(s => el("option", { value: s.key }, s.label))];
const newestFirst = (a, b) => (b.datum || "").localeCompare(a.datum || "");

export function mountMaterial({ store, sample, speech }) {
  const filter = $("#mat-teil");
  const file = $("#photo-file"), photoTeil = $("#photo-teil"), quelle = $("#photo-quelle"), upload = $("#photo-upload"), photoMsg = $("#photo-msg");
  const videoUrl = $("#video-url"), videoTitel = $("#video-titel"), videoTeil = $("#video-teil"), videoAdd = $("#video-add"), videoMsg = $("#video-msg");
  filter.replaceChildren(...sectionOptions("Alle Teile"));
  photoTeil.replaceChildren(...sectionOptions("Teil wählen …"));
  videoTeil.replaceChildren(...sectionOptions("Teil wählen …"));

  let openId = null;      // the photo shown large
  let reading = null;     // {photoId, loading} | {photoId, error} | {photoId, items, picked: Set<index>}
  let readsImages = false;
  let learning = null;    // know-how proposals for one source: {source, teil, quelle, loading | error | items, picked: Set<index>, note?}
  const transcripts = {}; // video id → pasted transcript, kept across redraws
  const transcriptOpen = new Set();
  sample?.limits().then(l => { readsImages = !!l?.images; draw(); }).catch(() => {});

  // Buttons stay disabled until everything they need was chosen on purpose.
  const syncPhotoForm = () => { upload.disabled = !file.files.length || !photoTeil.value; };
  const syncVideoForm = () => { videoAdd.disabled = !youtubeId(videoUrl.value) || !videoTeil.value; };
  [file, photoTeil].forEach(c => c.addEventListener("input", syncPhotoForm));
  [videoUrl, videoTeil].forEach(c => c.addEventListener("input", syncVideoForm));
  filter.addEventListener("input", () => draw());

  upload.onclick = async () => {
    const files = [...file.files];
    upload.disabled = true;
    let done = 0;
    for (const f of files) {
      photoMsg.textContent = `Lade ${done + 1} von ${files.length} hoch …`;
      const id = await store.addPhoto(f, { teil: photoTeil.value, quelle: quelle.value.trim() || "Buch" });
      if (!id) break;
      openId = id;
      done++;
    }
    photoMsg.textContent = `${done} von ${files.length} Fotos gespeichert.`;
    if (done === files.length) file.value = "";
    draw(); // the store redrew during the write, before the new photo was marked open
  };

  videoAdd.onclick = async () => {
    videoAdd.disabled = true;
    const ok = await store.addVideo({ youtube: youtubeId(videoUrl.value), titel: videoTitel.value.trim() || "YouTube-Video", teil: videoTeil.value });
    if (ok) { videoUrl.value = ""; videoTitel.value = ""; }
    videoMsg.textContent = ok ? "Video gespeichert." : "";
    syncVideoForm();
  };

  function draw() {
    const { photos, videos, available } = store.state;
    $("#photo-form").hidden = !store.canUpload;
    $("#photo-off").hidden = store.canUpload;
    $("#photo-off").textContent = available ? "Fotos hochladen kann nur der Besitzer der Seite (in Claude)." : "Fotos und Videos sind nur in Claude verfügbar.";
    $("#video-form").hidden = !available;
    syncPhotoForm();
    syncVideoForm();

    const shown = x => !filter.value || sectionOf(x.teil).key === filter.value;
    $("#mat-guide").hidden = !filter.value;
    if (filter.value) {
      $("#mat-guide-title").textContent = "Leitfaden: " + sectionOf(filter.value).label;
      $("#mat-guide-body").replaceChildren(renderLeitfaden(store.state.leitfaden[filter.value], speech));
    }
    const visible = photos.filter(shown).sort(newestFirst);
    if (openId && !photos.some(p => p.id === openId)) openId = null;
    $("#photo-grid").replaceChildren(...(visible.length ? visible.map(thumb) : [el("p", { class: "muted" }, "Noch keine Fotos in diesem Teil.")]));
    const open = photos.find(p => p.id === openId);
    $("#photo-detail").hidden = !open;
    if (open) $("#photo-detail").replaceChildren(...detail(open));

    if ($("#video-list").contains(document.activeElement) && document.activeElement.tagName === "TEXTAREA") return;
    const groups = SECTIONS.map(s => [s, videos.filter(v => sectionOf(v.teil).key === s.key && shown(v)).sort(newestFirst)]).filter(([, list]) => list.length);
    $("#video-list").replaceChildren(...(groups.length ? groups.map(([s, list]) => el("div", { class: "stack", style: "gap:6px" },
      el("span", { class: "label" }, s.label), ...list.map(videoRow))) : [el("p", { class: "muted" }, "Noch keine Videos in diesem Teil.")]));
  }

  const thumb = p => el("button", { class: "thumb" + (p.id === openId ? " on" : ""), "aria-label": `Foto öffnen: ${sectionOf(p.teil).label}, ${p.quelle || ""}`,
    onclick: () => { openId = p.id === openId ? null : p.id; draw(); } },
    el("img", { src: store.photoUrl(p), alt: "", loading: "lazy" }),
    el("span", { class: "chip" }, sectionOf(p.teil).label));

  function detail(p) {
    const r = reading?.photoId === p.id ? reading : null;
    return [
      el("img", { class: "photo-large", src: store.photoUrl(p), alt: `Buchseite, ${sectionOf(p.teil).label}` }),
      el("div", { class: "row", style: "justify-content:space-between" },
        el("span", { class: "muted" }, `${p.quelle || "Buch"} · ${sectionOf(p.teil).label} · ${p.datum || ""}`),
        el("div", { class: "row" },
          readsImages && !r?.loading && el("button", { class: "btn primary small", onclick: () => read(p) }, r?.items ? "Nochmal erkennen" : "Markierte Wörter erkennen"),
          readsImages && el("button", { class: "btn small", onclick: () => learnFromPhoto(p) }, "Prüfungswissen erkennen"),
          store.canUpload && el("button", { class: "btn pen small", onclick: () => removePhoto(p) }, "Foto löschen"))),
      !readsImages && el("p", { class: "muted" }, "Wörter erkennen braucht Claude mit Bildern (nur in Claude verfügbar)."),
      r?.loading && el("p", { class: "muted loading", role: "status" }, "Claude liest die markierten Wörter …"),
      r?.error && el("p", { class: "diff-wrong" }, r.error),
      r?.note && el("p", { class: "muted" }, r.note),
      r?.items && results(p, r),
      knowledgePanel("foto:" + p.id),
    ].filter(x => x && x.nodeType);
  }

  function results(p, r) {
    if (!r.items.length) return el("p", { class: "muted" }, r.note ? "Alles übernommen." : "Keine markierten Wörter gefunden.");
    const take = el("button", { class: "btn ok small", onclick: () => importPicked(p, r) }, `Ausgewählte übernehmen (${r.picked.size})`);
    if (!r.picked.size) take.disabled = true;
    return el("div", { class: "stack", style: "gap:8px" },
      el("p", { class: "label" }, "Erkannt — wähle aus, was ins Lernen soll"),
      ...r.items.map((item, i) => {
        const box = el("input", { type: "checkbox", "aria-label": "Übernehmen: " + item.de });
        box.checked = r.picked.has(i);
        box.onchange = () => { box.checked ? r.picked.add(i) : r.picked.delete(i); draw(); };
        return el("label", { class: "pick" + (box.checked ? " sel" : "") }, box,
          el("span", { class: "stack", style: "gap:2px; min-width:0" },
            el("b", {}, item.de), item.en && el("span", { class: "muted" }, item.en),
            item.kontext && el("span", { class: "muted", style: "font-size:.85rem" }, "„" + item.kontext + "“"),
            el("span", { class: "chip", style: "align-self:flex-start" }, item.struktur)));
      }),
      el("div", { class: "row" }, take));
  }

  async function read(p) {
    reading = { photoId: p.id, loading: true };
    draw();
    try {
      const response = await fetch(store.photoUrl(p));
      if (!response.ok) throw { code: "photo_missing" };
      const strukturen = uniqSorted(store.state.phrases.map(x => x.struktur)).filter(s => s !== UNSORTED);
      const answer = await sample.json(highlightPrompt(sectionOf(p.teil), strukturen), { images: await response.blob(), cache: false });
      reading = { photoId: p.id, items: cleanHighlights(answer, strukturen), picked: new Set() };
    } catch (e) {
      reading = { photoId: p.id, error: e.code === "not_granted" ? "Claude-Zugriff (mit Bildern) wurde abgelehnt." : `Erkennen hat nicht geklappt (${e.code || "Fehler"}).` };
    }
    draw();
  }

  async function importPicked(p, r) {
    const items = [...r.picked].sort((a, b) => a - b).map(i => r.items[i]);
    const saved = await store.addPhrases(items, { quelle: p.quelle || "Buch", thema: sectionOf(p.teil).thema, foto: p.id });
    const taken = new Set(items.slice(0, saved)); // addPhrases stops at the first failed write
    reading = { photoId: p.id, items: r.items.filter(x => !taken.has(x)), picked: new Set(),
      note: `${saved} von ${items.length} übernommen. Sie warten unter „Sichten“.` };
    draw();
  }

  async function removePhoto(p) {
    if (!confirm("Dieses Foto endgültig löschen? Schon übernommene Sätze bleiben erhalten.")) return;
    if (await store.removePhoto(p)) { openId = null; reading = null; }
  }

  function videoRow(v) {
    const open = transcriptOpen.has(v.id);
    const row = el("div", { class: "row video" },
      el("a", { href: youtubeUrl(encodeURIComponent(v.youtube || "")), target: "_blank", rel: "noopener noreferrer" }, "▶ " + (v.titel || "YouTube-Video")),
      el("div", { class: "row" },
        sample && store.state.available && el("button", { class: "btn small", "aria-expanded": String(open),
          onclick: () => { open ? transcriptOpen.delete(v.id) : transcriptOpen.add(v.id); draw(); } }, "Wissen aus Video"),
        store.state.available && el("button", { class: "btn small", "aria-label": "Video entfernen: " + v.titel,
          onclick: () => confirm("Dieses Video aus der Liste entfernen?") && store.removeVideo(v) }, "Entfernen")));
    if (!open) return row;
    const area = el("textarea", { rows: "5", "aria-label": "Transkript von " + (v.titel || "Video"), placeholder: "Transkript hier einfügen …" });
    area.value = transcripts[v.id] || "";
    const go = el("button", { class: "btn primary small", onclick: () => learnFromVideo(v) }, "Auswerten");
    go.disabled = !area.value.trim();
    area.oninput = () => { transcripts[v.id] = area.value; go.disabled = !area.value.trim(); };
    return el("div", { class: "stack", style: "gap:8px" }, row,
      el("p", { class: "muted", style: "font-size:.85rem" }, "Auf YouTube unter dem Video „…mehr“ → „Transkript anzeigen“, alles markieren, kopieren und hier einfügen. (Die App selbst kann YouTube nicht abrufen.)"),
      area, el("div", { class: "row" }, go), knowledgePanel("video:" + v.id));
  }

  /** Asks Claude what a source teaches about exam part `teil`; shows the proposals, none ticked. */
  async function learn(source, teil, quelle, what, options) {
    learning = { source, teil, quelle, loading: true };
    draw();
    try {
      const steps = (store.state.leitfaden[teil]?.schritte || []).map(s => s.titel);
      const answer = await sample.json(knowledgePrompt(sectionOf(teil), steps, what), { cache: false, ...options });
      learning = { source, teil, quelle, items: cleanKnowledge(answer), picked: new Set() };
    } catch (e) {
      learning = { source, teil, quelle, error: e.code === "not_granted" ? "Claude-Zugriff wurde abgelehnt." : `Auswerten hat nicht geklappt (${e.code || "Fehler"}).` };
    }
    draw();
  }

  async function learnFromPhoto(p) {
    const response = await fetch(store.photoUrl(p)).catch(() => null);
    if (!response?.ok) { learning = { source: "foto:" + p.id, error: "Foto nicht gefunden." }; return draw(); }
    learn("foto:" + p.id, sectionOf(p.teil).key, `Foto: ${p.quelle || "Buch"} (${p.datum || ""})`, "das Foto einer Buchseite", { images: await response.blob() });
  }

  function learnFromVideo(v) {
    learn("video:" + v.id, sectionOf(v.teil).key, `Video: ${v.titel || "YouTube"}`,
      `das Transkript eines YouTube-Videos („${v.titel || ""}“):\n\n${(transcripts[v.id] || "").slice(0, 60000)}`);
  }

  const describe = item => item.art === "tipp" ? ["Tipp", item.text]
    : item.art === "schritt" ? ["Schritt", `${item.titel}${item.tun ? " — " + item.tun : ""}${item.redemittel.length ? ` (${item.redemittel.join(" · ")})` : ""}`]
    : ["Redemittel" + (item.schritt ? ` · ${item.schritt}` : ""), item.text];

  function knowledgePanel(source) {
    const k = learning?.source === source ? learning : null;
    if (!k) return null;
    if (k.loading) return el("p", { class: "muted loading", role: "status" }, "Claude sucht Prüfungswissen …");
    if (k.error) return el("p", { class: "diff-wrong" }, k.error);
    const take = el("button", { class: "btn ok small", onclick: () => adopt(k) }, `Ausgewählte in den Leitfaden (${k.picked.size})`);
    take.disabled = !k.picked.size;
    return el("div", { class: "stack", style: "gap:8px" },
      k.note && el("p", { class: "muted" }, k.note),
      el("p", { class: "label" }, `Prüfungswissen für ${sectionOf(k.teil).label} — wähle aus, was in den Leitfaden soll`),
      ...(k.items.length ? k.items.map((item, i) => {
        const box = el("input", { type: "checkbox", "aria-label": "Übernehmen: " + describe(item)[1] });
        box.checked = k.picked.has(i);
        box.onchange = () => { box.checked ? k.picked.add(i) : k.picked.delete(i); draw(); };
        const [art, body] = describe(item);
        return el("label", { class: "pick" + (box.checked ? " sel" : "") }, box,
          el("span", { class: "stack", style: "gap:2px; min-width:0" }, el("span", { class: "chip", style: "align-self:flex-start" }, art), el("span", {}, body)));
      }) : [el("p", { class: "muted" }, k.note ? "Alles übernommen." : "Nichts Prüfungsrelevantes gefunden.")]),
      k.items.length > 0 && el("div", { class: "row" }, take));
  }

  async function adopt(k) {
    const picked = [...k.picked].map(i => k.items[i]);
    const doc = mergeKnowledge(store.state.leitfaden[k.teil], k.teil, picked, k.quelle);
    const ok = await store.saveLeitfaden(k.teil, doc);
    if (!ok) return;
    learning = { ...k, items: k.items.filter((_, i) => !k.picked.has(i)), picked: new Set(),
      note: `${picked.length} übernommen. Du findest sie im Leitfaden (TELC-Tab, ${sectionOf(k.teil).label}).` };
    draw();
  }

  return draw;
}
