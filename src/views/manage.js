/**
 * Verwalten: every phrase in a filterable, sortable, paged table, with selection, bulk status changes and
 * CSV export. Every action applies to the ticked rows on the page in view only, and is disabled while nothing is
 * ticked. Ticks never survive a filter, sort or page change (see `visibleSelection`), and status changes ask first
 * and can be undone.
 */
import { $, $$, el, fillSelect, fillTreeSelect } from "../ui/dom.js";
import { nodes, SEP } from "../domain/struktur.js";
import { STATUS_LABEL, STATUS, statusOf, uniqSorted } from "../domain/phrases.js";
import { EMPTY_FILTER, matches, sortRows, pageOf, visibleSelection, toggleAll } from "../domain/filter.js";
import { boxOf } from "../domain/srs.js";
import { toCsv } from "../domain/csv.js";
import { toDay } from "../domain/dates.js";

const BULK_LABEL = { aktiv: "Behalten", archiv: "Verwerfen", neu: "Zu Sichten" };

// Filter field → its control in the page.
const CONTROLS = { q: "#m-q", from: "#m-from", to: "#m-to", struktur: "#m-struktur", funktion: "#m-funktion", thema: "#m-thema", status: "#m-status", quelle: "#m-quelle", level: "#m-level" };

export function mountManage({ store, downloads }) {
  let sort = { key: "datum", dir: -1 };
  let page = 1; // back to 1 whenever the filter, the sort or the page size changes
  let selected = new Set(); // always a subset of pageRows
  let pageRows = []; // the rows on screen
  let pending = null; // the status a bulk change waits to be confirmed for
  let busy = false; // a bulk change or undo is writing; each write redraws, so draw() keeps the buttons off
  let lastChange = null; // [{id, status}] from before the last bulk change, for Rückgängig
  const message = text => { $("#m-msg").textContent = text; };

  const filter = () => Object.fromEntries(Object.entries(CONTROLS).map(([k, sel]) => [k, $(sel).value.trim()]));
  const sorted = rows => sortRows(rows, sort, store.state.progress);
  const visible = () => sorted(store.state.phrases.filter(p => matches(p, filter(), store.state.progress)));
  // Every action works on the ticked rows in view only, never on an implicit "everything" or a hidden row.
  const targets = () => pageRows.filter(p => selected.has(p.id));

  function draw() {
    const { phrases, progress } = store.state;
    fillTreeSelect($("#m-struktur"), nodes(phrases.map(p => p.struktur)), "Alle");
    fillTreeSelect($("#m-funktion"), nodes(phrases.map(p => p.funktion)), "Alle");
    fillSelect($("#m-thema"), uniqSorted(phrases.map(p => p.thema)), "Alle");
    fillSelect($("#m-quelle"), uniqSorted(phrases.map(p => p.quelle)), "Alle");
    const rows = visible();
    const shown = pageOf(rows, page, Number($("#m-size").value));
    page = shown.page;
    pageRows = shown.rows;
    selected = visibleSelection(selected, pageRows);
    if (!selected.size) pending = null;
    $("#m-page").textContent = `Seite ${shown.page} von ${shown.pages}`;
    $("#m-prev").disabled = shown.page <= 1;
    $("#m-next").disabled = shown.page >= shown.pages;
    $("#m-count").textContent = `${rows.length} von ${phrases.length} Einträgen` + (selected.size ? ` · ${selected.size} ausgewählt` : " · Zeilen anklicken zum Auswählen");
    $$("[data-bulk], #m-export, #m-copy").forEach(b => b.disabled = !selected.size || !!pending || busy);
    $("#m-yes").disabled = $("#m-undo").disabled = busy;
    $$("[data-bulk]").forEach(b => { b.textContent = `${BULK_LABEL[b.dataset.bulk]} (${selected.size})`; });
    $("#m-export").textContent = `CSV exportieren (${selected.size})`;
    $("#m-confirm").hidden = !pending;
    if (pending) $("#m-confirm-text").textContent = `${selected.size} angehakte ${selected.size === 1 ? "Zeile" : "Zeilen"} → ${STATUS_LABEL[pending]}?`;
    $("#m-undo").hidden = !lastChange;
    if (lastChange) $("#m-undo").textContent = `Rückgängig (${lastChange.length})`;
    const all = $("#m-all");
    all.checked = pageRows.length > 0 && pageRows.every(p => selected.has(p.id));
    all.indeterminate = !all.checked && selected.size > 0;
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
      el("td", {}, (p.struktur || "").split(SEP).join(" › ")),
      el("td", {}, (p.funktion || "").split(SEP).join(" › ")),
      el("td", {}, p.thema || ""),
      el("td", {}, el("span", { class: "chip" + (statusOf(p) === STATUS.ARCHIVED ? " pen" : "") }, STATUS_LABEL[statusOf(p)])),
      el("td", { class: "num" }, box));
    tr.onclick = () => { selected.has(p.id) ? selected.delete(p.id) : selected.add(p.id); pending = null; draw(); }; // the whole row toggles; the checkbox just shows it
    return tr;
  }

  /** Sets each phrase in `changes` ([{id, status}]) to its status; returns what the changed ones were before. */
  async function apply(changes) {
    busy = true;
    draw();
    const before = [];
    for (const { id, status } of changes) {
      const p = store.state.phrases.find(x => x.id === id);
      if (!p || statusOf(p) === status) continue;
      const old = statusOf(p);
      if (!await store.setStatus(p, status)) break; // the store already told the viewer why
      before.push({ id, status: old });
    }
    busy = false;
    return before;
  }

  async function confirmBulk() {
    const status = pending;
    const changes = targets().map(p => ({ id: p.id, status })); // fixed now: rows may leave the view as they change
    pending = null;
    const before = await apply(changes);
    lastChange = before.length ? before : null;
    selected = new Set();
    message(`${before.length} Einträge → ${STATUS_LABEL[status]}.`);
    draw();
  }

  async function undo() {
    const changes = lastChange;
    lastChange = null;
    selected = new Set();
    const done = await apply(changes);
    message(`${done.length} Einträge zurückgesetzt.`);
    draw();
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

  // A new view starts with nothing ticked: ticks are only ever made on the rows in front of the user.
  const unticked = () => { selected = new Set(); pending = null; };
  const refilter = () => { page = 1; unticked(); draw(); };
  // Date fields fire "change" (not "input") in some browsers, e.g. Safari; listen to both.
  Object.values(CONTROLS).forEach(sel => ["input", "change"].forEach(type => $(sel).addEventListener(type, refilter)));
  $("#m-today").onclick = () => { $("#m-from").value = $("#m-to").value = toDay(); refilter(); };
  $("#m-size").onchange = refilter;
  $("#m-prev").onclick = () => { page--; unticked(); draw(); };
  $("#m-next").onclick = () => { page++; unticked(); draw(); };
  $("#m-reset").onclick = () => {
    Object.entries(CONTROLS).forEach(([k, sel]) => { $(sel).value = EMPTY_FILTER[k]; });
    refilter();
  };
  $("#m-all").onclick = e => { selected = toggleAll(selected, pageRows, e.target.checked); pending = null; draw(); };
  $$("[data-sort]").forEach(b => b.onclick = () => {
    sort = { key: b.dataset.sort, dir: sort.key === b.dataset.sort ? -sort.dir : 1 };
    refilter();
  });
  $$("[data-bulk]").forEach(b => b.onclick = () => { pending = b.dataset.bulk; message(""); draw(); });
  $("#m-yes").onclick = confirmBulk;
  $("#m-no").onclick = () => { pending = null; draw(); };
  $("#m-undo").onclick = undo;
  $("#m-export").hidden = !downloads;
  $("#m-export").onclick = exportCsv;
  $("#m-copy").onclick = copyCsv;

  return draw;
}
