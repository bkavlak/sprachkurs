/**
 * Material: photos of book pages and YouTube videos, filed under exam parts, plus that part's Leitfaden.
 * Agents add material (see CLAUDE.md); here the learner browses it and may remove what they no longer want.
 */
import { $, el } from "../ui/dom.js";
import { SECTIONS, sectionOf, youtubeUrl } from "../domain/material.js";
import { renderLeitfaden } from "../ui/leitfaden.js";

const newestFirst = (a, b) => (b.datum || "").localeCompare(a.datum || "");

export function mountMaterial({ store, speech }) {
  const filter = $("#mat-teil");
  filter.replaceChildren(el("option", { value: "" }, "Alle Teile"), ...SECTIONS.map(s => el("option", { value: s.key }, s.label)));
  filter.addEventListener("input", () => draw());
  let openId = null; // the photo shown large

  function draw() {
    const { photos, videos, available } = store.state;
    const shown = x => !filter.value || sectionOf(x.teil).key === filter.value;
    $("#mat-guide").hidden = !filter.value;
    if (filter.value) {
      $("#mat-guide-title").textContent = "Leitfaden: " + sectionOf(filter.value).label;
      $("#mat-guide-body").replaceChildren(renderLeitfaden(store.state.leitfaden[filter.value], speech));
    }
    const visible = photos.filter(shown).sort(newestFirst);
    if (openId && !photos.some(p => p.id === openId)) openId = null;
    $("#photo-grid").replaceChildren(...(visible.length ? visible.map(thumb) : [el("p", { class: "muted" }, available ? "Noch keine Fotos in diesem Teil." : "Fotos und Videos sind nur in Claude verfügbar.")]));
    const open = photos.find(p => p.id === openId);
    $("#photo-detail").hidden = !open;
    if (open) $("#photo-detail").replaceChildren(...detail(open));

    const groups = SECTIONS.map(s => [s, videos.filter(v => sectionOf(v.teil).key === s.key && shown(v)).sort(newestFirst)]).filter(([, list]) => list.length);
    $("#video-list").replaceChildren(...(groups.length ? groups.map(([s, list]) => el("div", { class: "stack", style: "gap:6px" },
      el("span", { class: "label" }, s.label), ...list.map(videoRow))) : [el("p", { class: "muted" }, "Noch keine Videos in diesem Teil.")]));
  }

  const thumb = p => el("button", { class: "thumb" + (p.id === openId ? " on" : ""), "aria-label": `Foto öffnen: ${sectionOf(p.teil).label}, ${p.quelle || ""}`,
    onclick: () => { openId = p.id === openId ? null : p.id; draw(); } },
    el("img", { src: store.photoUrl(p), alt: "", loading: "lazy" }),
    el("span", { class: "chip" }, sectionOf(p.teil).label));

  const detail = p => [
    el("img", { class: "photo-large", src: store.photoUrl(p), alt: `Buchseite, ${sectionOf(p.teil).label}` }),
    el("div", { class: "row", style: "justify-content:space-between" },
      el("span", { class: "muted" }, `${p.quelle || "Buch"} · ${sectionOf(p.teil).label} · ${p.datum || ""}`),
      store.state.available && el("button", { class: "btn pen small", onclick: () => removePhoto(p) }, "Foto löschen")),
  ].filter(Boolean);

  async function removePhoto(p) {
    if (!confirm("Dieses Foto endgültig löschen? Schon übernommene Sätze bleiben erhalten.")) return;
    if (await store.removePhoto(p)) openId = null;
  }

  const videoRow = v => el("div", { class: "row video" },
    el("a", { href: youtubeUrl(encodeURIComponent(v.youtube || "")), target: "_blank", rel: "noopener noreferrer" }, "▶ " + (v.titel || "YouTube-Video")),
    store.state.available && el("button", { class: "btn small", "aria-label": "Video entfernen: " + v.titel,
      onclick: () => confirm("Dieses Video aus der Liste entfernen?") && store.removeVideo(v) }, "Entfernen"));

  return draw;
}
