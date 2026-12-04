/**
 * TELC B1: exam countdown, and a spoken-exam partner played by Claude for each of the three parts,
 * with an examiner-style evaluation on request. Conversations live only for this visit.
 */
import { $, $$, el, fillSelect } from "../ui/dom.js";
import { STATUS, withStatus } from "../domain/phrases.js";
import { daysUntil } from "../domain/dates.js";
import { TELC_PARTS, partnerPrompt, examinerPrompt } from "../domain/prompts.js";
import { renderLeitfaden } from "../ui/leitfaden.js";

export function mountTelc({ store, speech, sample, notice }) {
  let part = "1", busy = false;
  // Per part: [hidden opening instruction, ...turns]. Evaluations are marked `evaluation` and never sent back to the partner.
  const chats = { 1: [], 2: [], 3: [] };
  const chat = $("#chat"), input = $("#chat-in"), examDate = $("#exam-date"), topicSelect = $("#topic");

  const turns = () => chats[part].slice(1);
  /** Tasks the partner can play instead of inventing one: discussion topics (Teil 2), book planning tasks (Teil 3). */
  const topicsFor = p => p === "2" ? store.state.topics
    : p === "3" ? store.state.tasks.filter(t => t.teil === "sprechen3").map(t => ({ titel: t.titel, impuls: `Situation: ${t.situation} Leitpunkte: ${t.leitpunkte.join(", ")}` }))
    : [];
  const forClaude = messages => messages.filter(m => !m.evaluation).map(({ role, content }) => ({ role, content }));

  /** Streams Claude's answer into a live bubble; resolves the text, or null after reporting the failure. */
  async function ask(input, placeholder) {
    busy = true;
    draw();
    const bubble = el("div", { class: "msg a" }, placeholder);
    chat.append(bubble);
    try {
      const { text } = await sample(input, { cache: false, onText: ({ text }) => { bubble.textContent = text; chat.scrollTop = 1e6; } });
      return text;
    } catch (e) {
      notice.show(`Claude antwortet nicht (${e.code}).`);
      return null;
    } finally {
      busy = false;
    }
  }

  async function start() {
    const p = part;
    const topic = topicsFor(p).find(t => t.titel === topicSelect.value);
    chats[p] = [{ role: "user", content: partnerPrompt(p, topic) }];
    const text = await ask(chats[p], "…");
    if (text) { chats[p].push({ role: "assistant", content: text }); speech.say(text); }
    draw();
  }

  async function send() {
    const answer = input.value.trim();
    if (!answer) return;
    if (!chats[part].length) await start();
    const p = part;
    chats[p].push({ role: "user", content: answer });
    input.value = "";
    draw();
    const text = await ask(forClaude(chats[p]), "…");
    if (text) { chats[p].push({ role: "assistant", content: text }); speech.say(text); }
    else chats[p].pop(); // keep the history valid for the next try
    draw();
  }

  async function evaluate() {
    const p = part, said = forClaude(turns());
    if (!said.some(m => m.role === "user")) return notice.show("Erst ein paar Antworten geben, dann bewerten.");
    const text = await ask(examinerPrompt(p, said), "Bewertung läuft …");
    if (text) chats[p].push({ role: "assistant", content: "📋 Bewertung\n\n" + text, evaluation: true });
    draw();
  }

  function draw() {
    const { settings, phrases } = store.state;
    const days = daysUntil(settings.examDate);
    $("#cd-days").textContent = days ?? "–";
    $("#cd-text").textContent = days == null ? "Prüfungsdatum eintragen" : days === 1 ? "Tag bis zur Prüfung" : "Tage bis zur Prüfung";
    if (document.activeElement !== examDate) examDate.value = settings.examDate || "";

    $("#teil-desc").textContent = TELC_PARTS[part].desc;
    $("#teil-guide-body").replaceChildren(renderLeitfaden(store.state.leitfaden["sprechen" + part], speech));
    const choices = topicsFor(part);
    $("#topic-row").hidden = !choices.length;
    fillSelect(topicSelect, choices.map(t => t.titel), part === "3" ? "Claude wählt eine Aufgabe" : "Claude wählt ein Thema");
    const hints = withStatus(phrases, STATUS.ACTIVE).filter(p => p.thema === "TELC Sprechen Teil " + part);
    $("#teil-hints").hidden = !hints.length;
    $("#teil-hint-list").replaceChildren(...hints.map(p => el("div", {}, el("b", {}, p.de), p.en && el("span", { class: "muted" }, " — " + p.en))));

    const shown = turns();
    chat.replaceChildren(...(shown.length
      ? shown.map(m => el("div", { class: "msg " + (m.role === "assistant" ? "a" : "u") }, m.content))
      : [el("p", { class: "muted" }, sample ? "Drück „Neu starten“, dann beginnt dein Prüfungspartner." : "Das Sprechtraining braucht Claude (nur in Claude verfügbar).")]));
    chat.scrollTop = 1e6;
    ["#chat-send", "#chat-start", "#chat-eval"].forEach(s => $(s).disabled = !sample || busy);
  }

  $$("[data-teil]").forEach(b => b.onclick = () => {
    part = b.dataset.teil;
    $$("[data-teil]").forEach(x => x.setAttribute("aria-pressed", x === b));
    draw();
  });
  examDate.onchange = () => store.setExamDate(examDate.value);
  $("#chat-start").onclick = start;
  $("#chat-send").onclick = send;
  $("#chat-eval").onclick = evaluate;
  input.addEventListener("keydown", e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(); });
  const mic = speech.micButton(input);
  if (mic) $("#chat-send").after(mic);

  return draw;
}
