/**
 * Verwalten: every phrase in a filterable, sortable, paged table, with selection, bulk status changes and
 * CSV export. Every action applies to the ticked rows only and is disabled while nothing is ticked.
 */
import { $, $$, el, fillSelect } from "../ui/dom.js";
import { STATUS_LABEL, STATUS, statusOf, uniqSorted } from "../domain/phrases.js";
import { EMPTY_FILTER, matches, sortRows, pageOf } from "../domain/filter.js";
import { boxOf } from "../domain/srs.js";
import { toCsv } from "../domain/csv.js";
import { toDay } from "../domain/dates.js";

// Filter field → its control in the page.
const CONTROLS = { q: "#m-q", from: "#m-from", to: "#m-to", struktur: "#m-struktur", thema: "#m-thema", status: "#m-status", quelle: "#m-quelle", level: "#m-level" };

export function mountManage({ store, downloads }) {
  let sort = { key: "datum", dir: -1 };
  let page = 1; // back to 1 whenever the filter, the sort or the page size changes
  const selected = new Set();
  const message = text => { $("#m-msg").textContent = text; };

  const filter = () => Object.fromEntries(Object.entries(CONTROLS).map(([k, sel]) => [k, $(sel).value.trim()]));
  const sorted = rows => sortRows(rows, sort, store.state.progress);
  const visible = () => sorted(store.state.phrases.filter(p => matches(p, filter(), store.state.progress)));
  // Every action works on the ticked rows only, never on an implicit "everything". Selected rows stay
  // targets even when a later filter hides them.
  const targets = () => sorted(store.state.phrases.filter(p => selected.has(p.id)));

  function draw() {
    const { phrases, progress } = store.state;
    fillSelect($("#m-struktur"), uniqSorted(phrases.map(p => p.struktur)), "Alle");
    fillSelect($("#m-thema"), uniqSorted(phrases.map(p => p.thema)), "Alle");
    fillSelect($("#m-quelle"), uniqSorted(phrases.map(p => p.quelle)), "Alle");
    for (const id of selected) if (!phrases.some(p => p.id === id)) selected.delete(id);

    const rows = visible();
    const shown = pageOf(rows, page, Number($("#m-size").value));
    page = shown.page;
    $("#m-page").textContent = `Seite ${shown.page} von ${shown.pages}`;
    $("#m-prev").disabled = shown.page <= 1;
    $("#m-next").disabled = shown.page >= shown.pages;
    $("#m-count").textContent = `${rows.length} von ${phrases.length} Einträgen` + (selected.size ? ` · ${selected.size} ausgewählt` : " · Zeilen anklicken zum Auswählen");
    $$("[data-bulk], #m-export, #m-copy").forEach(b => b.disabled = !selected.size);
    $("#m-export").textContent = `CSV exportieren (${selected.size})`;
    const all = $("#m-all");
    all.checked = rows.length > 0 && rows.every(p => selected.has(p.id));
    all.indeterminate = !all.checked && rows.some(p => selected.has(p.id));
    $$("[data-sort]").forEach(b => b.dataset.sort === sort.key ? b.setAttribute("aria-sort", sort.dir > 0 ? "ascending" : "descending") : b.removeAttribute("aria-sort"));
    $("#m-rows").replaceChildren(...shown.rows.map(p => row(p, boxOf(progress, p.id))));
  }

  function row(p, box) {
    const checked = selected.has(p.id);
    const checkbox = el("input", { type: "checkbox", "aria-label": "Auswählen: " + p.de });
    checkbox.checked = checked;
    const tr = el("tr", { class: checked ? "sel" : "" },
      el("td", {}, checkbox),
      el("td", { style: "white-space:nowrap" }, p.datum || ""),
      el("td", { class: "de-cell" }, p.de),
      el("td", { class: "en-cell" }, p.en || ""),
      el("td", {}, p.struktur || ""),
      el("td", {}, p.thema || ""),
      el("td", {}, el("span", { class: "chip" + (statusOf(p) === STATUS.ARCHIVED ? " pen" : "") }, STATUS_LABEL[statusOf(p)])),
      el("td", { class: "num" }, box));
    tr.onclick = () => { selected.has(p.id) ? selected.delete(p.id) : selected.add(p.id); draw(); }; // the whole row toggles; the checkbox just shows it
    return tr;
  }

  async function bulkSetStatus(status) {
    const todo = targets().filter(p => statusOf(p) !== status);
    $$("[data-bulk]").forEach(b => b.disabled = true);
    let done = 0;
    for (const p of todo) {
      if (!await store.setStatus(p, status)) break; // the store already told the viewer why
      done++;
    }
    message(`${done} Einträge → ${STATUS_LABEL[status]}.`);
    draw(); // re-enables the buttons only while something is selected
  }

  async function exportCsv() {
    const rows = targets();
    try {
      await downloads.save({ filename: `sprachkurs-${toDay()}.csv`, data: toCsv(rows) });
      message(`${rows.length} Einträge exportiert.`);
    } catch (e) {
      message(e.code === "declined" ? "Export abgebrochen." : `Export nicht möglich (${e.code}). Nutze „CSV kopieren“.`);
    }
  }

  function copyCsv() {
    const rows = targets();
    navigator.clipboard.writeText(toCsv(rows))
      .then(() => message(`${rows.length} Zeilen kopiert.`))
      .catch(() => message("Kopieren nicht erlaubt in dieser Ansicht."));
  }

  const refilter = () => { page = 1; draw(); };
  // Date fields fire "change" (not "input") in some browsers, e.g. Safari; listen to both.
  Object.values(CONTROLS).forEach(sel => ["input", "change"].forEach(type => $(sel).addEventListener(type, refilter)));
  $("#m-today").onclick = () => { $("#m-from").value = $("#m-to").value = toDay(); refilter(); };
  $("#m-size").onchange = refilter;
  $("#m-prev").onclick = () => { page--; draw(); };
  $("#m-next").onclick = () => { page++; draw(); };
  $("#m-reset").onclick = () => {
    Object.entries(CONTROLS).forEach(([k, sel]) => { $(sel).value = EMPTY_FILTER[k]; });
    selected.clear();
    refilter();
  };
  $("#m-all").onclick = e => { visible().forEach(p => e.target.checked ? selected.add(p.id) : selected.delete(p.id)); draw(); };
  $$("[data-sort]").forEach(b => b.onclick = () => {
    sort = { key: b.dataset.sort, dir: sort.key === b.dataset.sort ? -sort.dir : 1 };
    refilter();
  });
  $$("[data-bulk]").forEach(b => b.onclick = () => bulkSetStatus(b.dataset.bulk));
  $("#m-export").hidden = !downloads;
  $("#m-export").onclick = exportCsv;
  $("#m-copy").onclick = copyCsv;

  return draw;
}
