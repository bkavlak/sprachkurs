/** The banner under the tabs for problems the viewer should know about (connection lost, not saved). */
export function createNotice(node) {
  return {
    show(text) { node.textContent = text; node.hidden = false; },
    hide() { node.hidden = true; },
  };
}
