/** Small DOM helpers. All text goes in through text nodes, never as HTML, so stored data can't inject markup. */

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/**
 * Creates an element. `attrs`: "class" sets className, "on<event>" adds a listener, anything else
 * is an attribute. `children`: nodes or text; null, undefined and false are skipped, arrays flattened.
 */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class") node.className = value;
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value);
  }
  for (const child of children.flat()) {
    if (child != null && child !== false) node.append(child instanceof Node ? child : String(child));
  }
  return node;
}

/** Fills a <select> with an "all" option ("" value) plus `values`, keeping the current choice if it still exists. */
export function fillSelect(select, values, allLabel) {
  const current = select.value;
  select.replaceChildren(el("option", { value: "" }, allLabel), ...values.map(v => el("option", { value: v }, v)));
  select.value = values.includes(current) ? current : "";
}

/** Like fillSelect, for tree nodes (`{key, label, depth}`, domain/struktur.js nodes): indented by depth. */
export function fillTreeSelect(select, nodes, allLabel) {
  const current = select.value;
  select.replaceChildren(el("option", { value: "" }, allLabel), ...nodes.map(n => el("option", { value: n.key }, "\u00a0\u00a0".repeat(n.depth) + n.label)));
  select.value = nodes.some(n => n.key === current) ? current : "";
}

/** Lets a textarea (class "grow") grow with its text, so long text is never hidden in a one-line box on a phone. */
export function autoGrow(textarea) {
  // A textarea on a hidden tab measures 0: leave it at its CSS minimum then, and fit once it is seen or used.
  const fit = () => {
    if (!textarea.offsetParent) return;
    textarea.style.height = "auto";
    textarea.style.height = textarea.scrollHeight + 2 + "px";
  };
  textarea.addEventListener("input", fit);
  textarea.addEventListener("focus", fit);
  requestAnimationFrame(fit); // after the caller has put it on the page
  new IntersectionObserver(([e]) => e.isIntersecting && fit()).observe(textarea); // refit when its tab is shown
  return textarea;
}
