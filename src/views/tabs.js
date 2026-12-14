/**
 * The tab bar: the pinned tabs, a "Mehr" menu with the rest, and a button that widens the bar to show every tab.
 * Pin by dragging a tab from the menu into the bar (or with its ☆ button); drag a tab onto "Mehr" to unpin it.
 * The choice is a per-device display preference, so it lives in localStorage, not in the shared database.
 */
import { $, $$, el } from "../ui/dom.js";
import { cleanPinned, pin, unpin, barOrder } from "../domain/tabs.js";

const KEY = "sprachkurs:tabs";
const DRAG = "application/x-sprachkurs-tab";

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
function save(prefs) {
  try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* storage blocked: the choice lasts until reload */ }
}

export function mountTabs(tabs) {
  const bar = $("#tabs-bar"), more = $("#tabs-more"), menu = $("#tabs-menu"), size = $("#tabs-size");
  const links = Object.fromEntries($$("a", bar).map(a => [a.hash.slice(1), a]));
  const label = tab => links[tab].firstChild.textContent.trim();
  const stored = load();
  let pinned = cleanPinned(stored.pinned, tabs), wide = !!stored.wide;

  const set = (nextPinned, nextWide = wide) => { pinned = nextPinned; wide = nextWide; save({ pinned, wide }); draw(); };
  const dragFrom = tab => ({ draggable: "true", ondragstart: e => e.dataTransfer.setData(DRAG, tab) });
  const dropTarget = (node, onDrop) => {
    node.addEventListener("dragover", e => { if (e.dataTransfer.types.includes(DRAG)) { e.preventDefault(); node.classList.add("drop"); } });
    node.addEventListener("dragleave", () => node.classList.remove("drop"));
    node.addEventListener("drop", e => { e.preventDefault(); node.classList.remove("drop"); const tab = e.dataTransfer.getData(DRAG); if (tabs.includes(tab)) onDrop(tab, e); });
  };

  Object.entries(links).forEach(([tab, a]) => { a.draggable = true; a.addEventListener("dragstart", e => e.dataTransfer.setData(DRAG, tab)); });
  // Dropped on a tab in the bar: pinned right before it; anywhere else on the bar: at the end.
  dropTarget(bar, (tab, e) => set(pin(pinned, tab, e.target.closest?.("a")?.hash.slice(1) || null)));
  dropTarget(more, tab => set(unpin(pinned, tab)));
  size.onclick = () => set(pinned, !wide);
  more.addEventListener("toggle", draw);
  menu.addEventListener("click", e => { if (e.target.closest("a")) more.open = false; });
  addEventListener("hashchange", draw);

  function draw() {
    const current = tabs.includes(location.hash.slice(1)) ? location.hash.slice(1) : tabs[0];
    const order = barOrder(tabs, pinned, wide);
    // Every link stays in the bar (hidden when not shown), so lookups like #inbox-count always find it.
    bar.replaceChildren(...[...order, ...tabs.filter(t => !order.includes(t))].map(t => links[t]));
    tabs.forEach(t => { links[t].hidden = !order.includes(t); });
    const hidden = tabs.filter(t => !pinned.includes(t));
    more.hidden = wide;
    $("summary", more).textContent = hidden.includes(current) && !wide ? `${label(current)} ▾` : "Mehr ▾";
    $("summary", more).classList.toggle("on", hidden.includes(current) && !wide);
    size.setAttribute("aria-pressed", String(wide));
    size.textContent = wide ? "⇤" : "⇥";
    size.title = wide ? "Leiste verkleinern" : "Alle Bereiche zeigen";
    size.setAttribute("aria-label", size.title);
    menu.replaceChildren(el("p", { class: "label" }, "In die Leiste ziehen oder ☆ antippen"),
      ...tabs.map(t => {
        const on = pinned.includes(t);
        const star = el("button", { class: "btn small", "aria-pressed": String(on), "aria-label": `${label(t)} ${on ? "aus der Leiste nehmen" : "in die Leiste holen"}`,
          onclick: () => set(on ? unpin(pinned, t) : pin(pinned, t)) }, on ? "★" : "☆");
        if (on && pinned.length === 1) star.disabled = true;
        return el("div", { class: "row menu-row" },
          el("a", { href: "#" + t, ...dragFrom(t), "aria-current": t === current ? "page" : "false" }, label(t)), star);
      }));
  }
  draw();
}
