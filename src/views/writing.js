/**
 * Schreiben trainer: Claude sets an exam-style e-mail task with four Leitpunkte; the learner writes
 * against a 30-minute clock and asks for a grade by the official telc criteria. Points are computed
 * here (domain/leitfaden.js), not by Claude. Tasks and answers live only for this visit.
 */
import { $, el, fillSelect } from "../ui/dom.js";
import { writingTaskPrompt, writingGradePrompt } from "../domain/prompts.js";
import { scoreWriting } from "../domain/leitfaden.js";
import { renderLeitfaden } from "../ui/leitfaden.js";

const EXAM_MS = 30 * 60 * 1000;
const words = s => (s.trim().match(/\S+/g) || []).length;

export function mountWriting({ store, sample, speech, notice }) {
  const text = $("#w-text"), newTask = $("#w-new"), grade = $("#w-grade"), timer = $("#w-timer"), source = $("#w-source");
  const bookTasks = () => store.state.tasks.filter(t => t.teil === "schreiben");
  let task = null, startedAt = 0, result = null, busy = false, guideKey = null;

  setInterval(tick, 1000);
  function tick() {
    timer.hidden = !task;
    if (!task) return;
    const left = Math.max(0, EXAM_MS - (Date.now() - startedAt));
    timer.textContent = left ? `${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, "0")} übrig` : "Zeit um";
    timer.className = "chip" + (left < 5 * 60000 ? " pen" : "");
  }

  text.addEventListener("input", () => { syncButtons(); $("#w-count").textContent = `${words(text.value)} Wörter`; });
  const syncButtons = () => {
    newTask.disabled = busy || (!sample && !source.value); // book tasks work without Claude; grading needs it
    grade.disabled = !sample || busy || !task || !text.value.trim();
  };

  newTask.onclick = async () => {
    if (text.value.trim() && !confirm("Neue Aufgabe? Dein Text zu dieser Aufgabe geht verloren.")) return;
    busy = "Claude erfindet eine Aufgabe …"; result = null; draw();
    try {
      const book = bookTasks().find(t => t.titel === source.value);
      const t = book || await sample.json(writingTaskPrompt(), { cache: false });
      if (!Array.isArray(t?.leitpunkte) || t.leitpunkte.length !== 4) throw { code: "bad_task" };
      task = t; startedAt = Date.now(); text.value = ""; $("#w-count").textContent = "";
    } catch (e) {
      notice.show(`Keine Aufgabe bekommen (${e.code}). Nochmal versuchen.`);
    }
    busy = false; draw(); tick();
    if (task) text.focus();
  };

  grade.onclick = async () => {
    busy = "Claude bewertet deinen Text nach den telc-Kriterien …"; draw();
    try {
      const r = await sample.json(writingGradePrompt(task, text.value), { cache: false });
      result = { ...r, score: scoreWriting(r) };
    } catch (e) {
      notice.show(`Bewertung fehlgeschlagen (${e.code}).`);
    }
    busy = false; draw();
  };

  function draw() {
    fillSelect(source, bookTasks().map(t => t.titel), "Neue Aufgabe von Claude");
    const guide = store.state.leitfaden.schreiben;
    if (guide !== guideKey) { guideKey = guide; $("#w-guide-body").replaceChildren(renderLeitfaden(guide, speech)); }
    text.hidden = !task;
    $("#w-task").replaceChildren(...(task ? [
      el("p", { class: "muted" }, task.situation, task.quelle && ` (${task.quelle})`),
      el("div", { class: "mail" }, task.mail),
      el("p", { class: "label" }, `Antworte (${task.register === "Sie" ? "Sie" : "du"}) und schreib etwas zu diesen vier Punkten:`),
      el("ol", {}, ...task.leitpunkte.map(l => el("li", {}, l))),
    ] : [el("p", { class: "muted" }, "Wähl eine Aufgabe aus deinem Buch oder lass Claude eine erfinden, dann „Aufgabe starten“: die 30 Minuten laufen ab dann.")]));
    $("#w-result").replaceChildren(...(busy ? [el("p", { class: "muted loading", role: "status" }, busy)] : result ? resultView(result) : []));
    syncButtons();
  }

  function resultView(r) {
    const crit = (k, name) => el("li", {}, el("b", {}, `${k} ${name}: ${r[k] || "?"}`), r.begruendung?.[k] && el("span", { class: "muted" }, " — " + r.begruendung[k]));
    return [
      el("div", { class: "feedback stack" + (r.score.punkte >= 27 ? " good" : "") },
        el("p", {}, el("b", {}, `${r.score.punkte} / 45 Punkte`), r.score.nullGewertet ? " — D bei Leitpunkten oder Richtigkeit: der ganze Text zählt 0." : r.score.punkte >= 27 ? " — das sind 60 % oder mehr." : " — unter 60 %."),
        el("ul", {}, crit("I", "Leitpunkte"), crit("II", "Kommunikative Gestaltung"), crit("III", "Formale Richtigkeit"),
          (r.IV1 || r.IV2) && el("li", { class: "muted" }, "Zusatzpunkte: " + [r.IV1 && "Vielfalt", r.IV2 && "Umfang"].filter(Boolean).join(", ")))),
      Array.isArray(r.leitpunkte) && el("ul", { class: "checks" }, ...r.leitpunkte.map(l => el("li", {}, (l.erfuellt ? "✓ " : "✗ ") + (l.punkt || ""), l.kommentar && el("span", { class: "muted" }, " — " + l.kommentar)))),
      Array.isArray(r.fehler) && r.fehler.length > 0 && el("div", { class: "stack", style: "gap:6px" }, el("p", { class: "label" }, "Fehler"),
        ...r.fehler.map(f => el("p", {}, el("span", { class: "diff-wrong" }, f.falsch || ""), " → ", el("span", { class: "diff-right" }, f.richtig || ""), f.regel && el("span", { class: "muted" }, " · " + f.regel)))),
      r.verbessert && el("details", {}, el("summary", { class: "label" }, "Verbesserte Fassung"), el("div", { class: "mail" }, r.verbessert)),
    ].filter(Boolean);
  }

  return draw;
}
