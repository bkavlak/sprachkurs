/**
 * Listening to German (tts) and speaking German into a text field (dictation). Where the viewer's
 * app can't do one of them, its controls are simply not created: callers get null and render nothing.
 * Listening is Claude's voice only: the phone apps have none, so there the listen controls are not shown.
 */
import { el } from "./dom.js";

// Why Claude's voice did not speak, for the learner; "stopped" (replaced or stopped on purpose) is not a failure.
const TTS_PROBLEM = {
  no_gesture: "Vorlesen: bitte nochmal tippen.",
  busy: "Vorlesen geht gerade nicht: das Mikrofon ist an.",
  rate_limited: "Vorlesen: Limit erreicht, bitte später nochmal.",
  not_granted: "Vorlesen ist für diese Seite ausgeschaltet.",
};

export function createSpeech({ tts, dictation, onError = () => {} }) {
  const canSay = !!tts;

  /** Speaks German at `rate` (1 normal, 0.75 slow); a new call replaces the current one. */
  const say = (text, { rate = 1 } = {}) => {
    tts?.speak(text, { language: "de", rate }).catch(e => {
      if (e.code !== "stopped") onError(TTS_PROBLEM[e.code] || `Vorlesen ging nicht (${e.code}).`);
    });
  };

  return {
    say,
    canSay,
    canListen: !!dictation,

    speakButton(text, { rate = 1, label = "▶ anhören" } = {}) {
      return canSay ? el("button", { class: "speak", "aria-label": rate < 1 ? "Langsam vorlesen" : "Vorlesen", onclick: () => say(text, { rate }) }, label) : null;
    },

    /**
     * Listens once; call it straight from a click. `onText(text)` shows what is heard so far; `onDone(text)` comes
     * once, after the learner pauses for `pause` ms or the returned `stop()` (a promise) is called (`null`: nothing heard, or
     * listening failed).
     */
    listen({ onText, onDone, pause = 1800 }) {
      if (!dictation) return () => {};
      let said = "", timer, started = false, ended = false;
      const finish = () => {
        if (ended) return;
        ended = true; clearTimeout(timer); offs.forEach(off => off());
        onDone(said.trim() || null);
      };
      const stop = () => { clearTimeout(timer); return ended ? Promise.resolve() : dictation.stop().catch(() => {}).finally(finish); };
      const offs = [
        dictation.onPartial(({ text }) => { clearTimeout(timer); onText((said + " " + text).trim()); }),
        dictation.onFinal(({ text }) => { said += " " + text; onText(said.trim()); clearTimeout(timer); timer = setTimeout(stop, pause); }),
        dictation.onState(({ state }) => { if (state !== "idle") started = true; else if (started) finish(); }),
      ];
      dictation.start({ language: "de" }).catch(e => {
        if (e.code !== "not_granted" && e.code !== "dismissed") onError(`Mikrofon ging nicht (${e.code}).`);
        finish();
      });
      return stop;
    },

    /** A toggle that appends what the viewer says to `target` (and fires its input event). */
    micButton(target) {
      if (!dictation) return null;
      const button = el("button", { class: "btn mic", "aria-pressed": "false" }, "🎙 Sprechen");
      button.onclick = () => {
        if (button.getAttribute("aria-pressed") === "true") { dictation.stop().catch(() => {}); return; }
        const offFinal = dictation.onFinal(({ text }) => {
          target.value = (target.value ? target.value + " " : "") + text;
          target.dispatchEvent(new Event("input"));
        });
        const offState = dictation.onState(({ state }) => {
          button.setAttribute("aria-pressed", state === "listening" || state === "starting");
          if (state === "idle") { offFinal(); offState(); }
        });
        dictation.start({ language: "de" }).catch(e => {
          offFinal(); offState();
          if (e.code === "not_granted") button.hidden = true; // the viewer said no: don't offer it again this visit
        });
      };
      return button;
    },
  };
}
