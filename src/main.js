/** Entry point: connects to Claude, creates the store, mounts every view, and redraws them on each data change. */
import { connect } from "./platform.js";
import { createStore } from "./store.js";
import { createSpeech } from "./ui/speech.js";
import { createNotice } from "./ui/notice.js";
import { $, el } from "./ui/dom.js";
import { startRouter } from "./router.js";
import { mountHeader } from "./views/header.js";
import { mountPractice } from "./views/practice.js";
import { mountReview } from "./views/review.js";
import { mountLibrary } from "./views/library.js";
import { mountTelc } from "./views/telc.js";
import { mountManage } from "./views/manage.js";
import { mountTabs } from "./views/tabs.js";
import { mountMaterial } from "./views/material.js";
import { mountWriting } from "./views/writing.js";

const LOAD_TIMEOUT_MS = 10_000;

const TABS = ["ueben", "sichten", "sammlung", "telc", "material", "verwalten", "pruefungen"];
mountTabs(TABS);
startRouter(TABS);

const [{ db, sample, tts, dictation, downloads, assets, local }, leitfadenSeed] = await Promise.all([connect(), loadLeitfadenSeed()]);
const notice = createNotice($("#status"));
const store = createStore(db, { onError: notice.show, assets, leitfadenSeed });
const context = { store, notice, sample, downloads, speech: createSpeech({ tts, dictation, onError: notice.show }) };

const views = [mountHeader, mountPractice, mountReview, mountLibrary, mountTelc, mountWriting, mountMaterial, mountManage].map(mount => mount(context));
store.subscribe(() => views.forEach(draw => draw()));

if (local) showLocalModeNote();

if (!db) {
  notice.show("Die Sammlung ist nur in Claude verfügbar (angemeldet). Hier siehst du nur den Prüfungsaufbau.");
} else {
  const timer = setTimeout(() => notice.show("Die Sammlung lässt sich gerade nicht laden. Öffne die Seite in Claude, um deine Sätze zu sehen."), LOAD_TIMEOUT_MS);
  const stop = store.subscribe(state => {
    if (!state.loaded) return;
    clearTimeout(timer);
    notice.hide();
    queueMicrotask(() => stop()); // subscribe calls back synchronously; unsubscribe once that call has returned
  });
}

/** The Leitfaden shipped with the app (seed/leitfaden/<teil>.json), shown for every part the database has none of. A missing file only leaves that part empty. */
async function loadLeitfadenSeed() {
  const parts = ["lesen", "sprachbausteine", "hoeren", "schreiben", "sprechen", "sprechen1", "sprechen2", "sprechen3"];
  const docs = await Promise.all(parts.map(teil => fetch(new URL(`../seed/leitfaden/${teil}.json`, import.meta.url)).then(r => (r.ok ? r.json() : null)).catch(() => null)));
  return Object.fromEntries(parts.map((teil, i) => [teil, docs[i]]).filter(([, doc]) => doc));
}

/** Outside Claude the app works, but without voice, microphone and Claude's feedback: say so once, until dismissed. */
function showLocalModeNote() {
  const KEY = "sprachkurs:local-note-dismissed";
  if (localStorage.getItem(KEY)) return;
  const note = el("div", { class: "notice info", role: "note" },
    el("p", {}, el("b", {}, "Ohne Claude: "), "Deine Daten bleiben in diesem Browser. ",
      el("b", {}, "Anhören, Sprechen per Mikrofon"), " und Claudes Feedback (Neuer Kontext, Prüfungspartner, Schreiben, Lücke-Erklärungen) gibt es nur, wenn du die App in Claude öffnest. "),
    el("div", { class: "row" },
      el("a", { class: "btn small", href: "https://github.com/bkavlak/sprachkurs#-use-it", target: "_blank", rel: "noopener" }, "So geht’s"),
      el("button", { class: "btn small", onclick: () => { localStorage.setItem(KEY, "1"); note.remove(); } }, "Verstanden")));
  $("#status").before(note);
}
