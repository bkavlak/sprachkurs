/** Tabs via the URL hash (#ueben, #sichten, …), so each tab can be bookmarked; unknown or empty → the first. */
import { $, $$ } from "./ui/dom.js";

export function startRouter(tabs) {
  const show = () => {
    const name = location.hash.slice(1);
    const current = tabs.includes(name) ? name : tabs[0];
    tabs.forEach(t => { $("#v-" + t).hidden = t !== current; });
    $$("nav.tabs a").forEach(a => a.setAttribute("aria-current", a.hash === "#" + current ? "page" : "false"));
  };
  addEventListener("hashchange", show);
  show();
}
