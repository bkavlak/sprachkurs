<div align="center">

# 🇩🇪 Sprachkurs

**A German study app for the telc Deutsch B1 exam.**
Practise in small packs, get explanations for your mistakes, rehearse the speaking exam with a partner,
and write exam e-mails that are scored the way telc scores them.

[![Open the app](https://img.shields.io/badge/▶_Open_the_app-bkavlak.github.io%2Fsprachkurs-FFCE00?style=for-the-badge&labelColor=000000)](https://bkavlak.github.io/sprachkurs/)

[![test](https://github.com/bkavlak/sprachkurs/actions/workflows/test.yml/badge.svg)](https://github.com/bkavlak/sprachkurs/actions/workflows/test.yml)
![dependencies](https://img.shields.io/badge/dependencies-0-DD0000)
![build step](https://img.shields.io/badge/build_step-none-DD0000)
![data](https://img.shields.io/badge/your_data-stays_on_your_device-2ea44f)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/media/hero-light.png">
  <img src="docs/media/hero-dark.png" alt="Sprachkurs: a practice card with the pack progress bar" width="820">
</picture>

</div>

---

## ✨ What it does

<table>
<tr>
<td width="50%" valign="top">

### 📦 Practise 7 cards at a time
You learn in packs of 7, so you never face the whole pile at once. A card rated *Schwer* comes back two cards later in
the same pack. Spaced repetition then schedules it for tomorrow, in 3 days, and so on, so the same pack is due again
on the following days.

</td>
<td width="50%">
<img src="docs/media/pack.gif" alt="Working through a pack: reveal, rate, the dots fill up">
</td>
</tr>
<tr>
<td width="50%">
<img src="docs/media/packs.png" alt="Pack overview: every pack with its cards' progress, what is due and when it was last practised">
</td>
<td width="50%" valign="top">

### 🗂️ Your packs, day after day
Every phrase belongs to a fixed pack of 7. When you open Üben you see all your packs: a dot per card (grey for new,
gold while you're learning it, green once you know it), how many cards are due and when you last practised the pack.
Continue with the next due pack, or tap any pack to start it, even one with nothing due as an extra round.

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🎙️ Say it, get scored
You see the English and press 🎙. Say the German out loud. When you pause, the card turns over by itself. It shows
which words were recognised, whether your translation is right (or a different wording that also works), and a
pronunciation hint from Claude. *In Claude on a computer.*

</td>
<td width="50%">
<img src="docs/media/speak.png" alt="Spoken answer: words heard, 90 % recognised, Claude says the different wording also works">
</td>
</tr>
<tr>
<td width="50%">
<img src="docs/media/luecke.gif" alt="Cloze drill: typing daher instead of deshalb, Claude says it also works">
</td>
<td width="50%" valign="top">

### ✍️ Cloze with explanations
If you type something other than the expected word, Claude tells you whether your word **also works** (a synonym,
another correct form) or **why it doesn't** (wrong case, wrong word order…).

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🎯 Fokus für heute
Before your exam you might want to work only on Konjunktiv II and the *da-words* (deshalb, damit, daher…). Pick the
structures and topics you want, and today you get a **Fokus-Paket** with exactly those. Tomorrow the focus is empty again.

</td>
<td width="50%">
<img src="docs/media/focus.png" alt="Focus picker with structures and topics">
</td>
</tr>
<tr>
<td width="50%">
<img src="docs/media/kontext.png" alt="Neuer Kontext: a new situation, your answer, the correction">
</td>
<td width="50%" valign="top">

### 💬 Use a sentence in a new situation
Claude invents an everyday situation that needs the structure you're learning. You answer freely, then get a
correction, the rule behind it and a model answer.

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🗣️ telc speaking partner
Rehearse Sprechen Teil 1–3 with Claude as your exam partner. Then get feedback on the official telc criteria.
Each exam part comes with a **Leitfaden**: the steps, useful phrases (Redemittel) and tips, each with its source.
Every new copy of the app starts with the full Leitfaden for all parts.

</td>
<td width="50%">
<img src="docs/media/telc.png" alt="TELC Sprechen Teil 2 with a Claude exam partner">
</td>
</tr>
<tr>
<td colspan="2" valign="top">

### 📝 Write the exam e-mail, get your telc score
Pick a task from your book or let Claude invent one: a mail you received and the **four Leitpunkte** you must answer.
Once you start, a **30-minute clock** runs, like in the exam, and you see your word count as you type.
When you're done, Claude grades your text on the official telc criteria:

| Criterion | What is judged | Points |
|---|---|---|
| I Leitpunkte | how many of the four points you covered | A 5 · B 3 · C 1 · D 0 |
| II Kommunikative Gestaltung | order, linking, register, greeting and sign-off | A 5 · B 3 · C 1 · D 0 |
| III Formale Richtigkeit | word order, endings, spelling | A 5 · B 3 · C 1 · D 0 |
| IV Extra points | variety and length (+1 each, only if every grade is A or B and not all three are A) | +1 · +1 |

The app works out the points itself, following the official rule (sum × 3, out of **45**; a D for I or III makes the
whole text 0), and tells you whether you reached 60 %. You also get a ✓/✗ per Leitpunkt, your errors with the
correction and the rule, and an improved version of your text. The Schreiben Redemittel are also flashcards that you
**type** instead of saying, so spelling and capitals count. *Grading needs Claude.*

</td>
</tr>
</table>

You can also collect your teacher's WhatsApp phrases, sort them in **Sichten**, and file book pages and YouTube videos
by exam part in **Material**. **Shadowing** lets you listen and speak along (🔊🎙 in Claude on a computer).

<div align="center">
<img src="docs/media/mobile.png" alt="Sprachkurs on a phone" width="260">
<br><sub>Works on your phone too.</sub>
</div>

## 🚀 Use it

> [!IMPORTANT]
> **To listen and speak, open the app in Claude.** The 🔊 Anhören voice, the 🎙 microphone (Shadowing, speaking
> partner) and all of Claude's feedback come from the Claude runtime. They work only when the app runs as a Claude
> artifact on a computer: the Claude desktop app or claude.ai in Chrome or Edge.
> In a plain browser (the hosted link or `npm run serve`) you can still practise reading, cloze and flashcards with
> spaced repetition, but there is **no audio and no microphone**. The app shows a note about this when it starts.

| | How | Your data | 🔊 Listen · 🎙 Speak · Claude feedback |
|---|---|---|---|
| 🌐 **Browser** | Open **[bkavlak.github.io/sprachkurs](https://bkavlak.github.io/sprachkurs/)** | In your browser only (`localStorage`) | — |
| 💻 **Locally** | `git clone` then `npm run serve` → http://localhost:4173 | In your browser only | — |
| ✨ **Your own Claude artifact** | Open the clone in [Claude Code](https://claude.com/claude-code) and say *"Publish this app as a new artifact"* | Claude's artifact database, synced across your devices | ✅ all |
| 🍴 **Your own host** | Fork, then **Settings → Pages → `main` / root** | Each visitor's own browser | — |

```bash
git clone https://github.com/bkavlak/sprachkurs.git
cd sprachkurs
npm run serve      # ES modules don't load from file://, so any static server works
```

> [!NOTE]
> Outside Claude, nothing leaves your device. Clearing your browser's site data deletes it, so back up with
> **Verwalten → CSV export**. Switched off outside Claude: Anhören, microphone input, Neuer Kontext, the speaking
> partner, Schreiben grading, Lücke explanations and reading words from photos. The Claude mobile apps don't offer
> the voice or the microphone either, so use a computer for Shadowing.

## 🧱 How it's built

Plain HTML, CSS and JavaScript modules, with no framework, no bundler and no dependencies.

```
src/domain/   pure logic: SRS, packs, focus, prompts …   ← unit-tested with node:test
src/store.js  the only module that knows the data layout
src/localdb.js  the database outside Claude (localStorage)
src/views/    one module per tab
seed/leitfaden/  the exam know-how every new copy starts with
```

`CLAUDE.md` has the full map. It is also the instructions for Claude Code, so you can ask Claude to extend the app.

## 🤝 Contribute

Ideas, fixes, tests and storage improvements are all welcome. Some starting points:

- 💾 an IndexedDB backend, backup and restore, or sync;
- 🔑 a "bring your own API key" mode, so the Claude features work outside Claude;
- 🌍 a setting for the learner's native language (the prompts currently assume Turkish);
- 🌱 starter content for new users.

Read **[CONTRIBUTING.md](CONTRIBUTING.md)**, then open an issue or a pull request.

---

<div align="center">
<sub>MIT licensed · The screenshots use demo data · telc is a trademark of telc gGmbH, and this project is not affiliated with it.<br>
The Leitfaden texts name their sources. Official exam facts come from the public telc Übungstest.</sub>
</div>
