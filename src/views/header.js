/** The numbers in the header and the count badge on the Sichten tab. */
import { $ } from "../ui/dom.js";
import { STATUS, withStatus } from "../domain/phrases.js";
import { boxOf, isDue } from "../domain/srs.js";
import { toDay } from "../domain/dates.js";

export function mountHeader({ store }) {
  return function draw() {
    const { phrases, progress } = store.state;
    const active = withStatus(phrases, STATUS.ACTIVE), day = toDay();
    $("#st-total").textContent = active.length;
    $("#st-due").textContent = active.filter(p => isDue(progress, p.id, day)).length;
    $("#st-known").textContent = active.filter(p => boxOf(progress, p.id) >= 3).length;
    const inbox = withStatus(phrases, STATUS.NEW).length, badge = $("#inbox-count");
    badge.textContent = inbox;
    badge.hidden = !inbox;
  };
}
