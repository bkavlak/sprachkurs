<div align="center">

# 🇩🇪 Sprachkurs

**Practice German: small packs, Claude as your partner, not teacher.**

> [!NOTE]
> **This app does not replace a teacher.** You learn to speak German by speaking it: take lessons with a teacher and
> talk with real people. Use this app between lessons to repeat what you learned there. Claude's feedback can be
> wrong, its scores are estimates and not exam results, and it cannot judge your pronunciation.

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

## What it does

<table>
<tr>
<td width="42%" valign="top">

### 📦 Packs of seven
Every phrase lives in a fixed pack of 7. Reveal a card and rate it; *Schwer* brings it back in the same pack, and
spaced repetition schedules the rest. If you close the app mid-pack, it resumes there the same day.

</td>
<td><img src="docs/media/pack.gif" alt="Pack overview, then revealing and rating cards while the dots fill up"></td>
</tr>
<tr>
<td valign="top">

### 🧩 See the grammar inside the sentence
When you reveal a card (or check a cloze answer), each grammar pattern in the sentence gets its own colour on the
words that carry it, for example *freue · mich · auf* for *sich freuen auf + Akk.*, or *weil … kommt* for a
subordinate clause with the verb at the end. Below the sentence, up to four patterns, each with:

- the formula in dictionary style (*helfen + Dat.*, *Angst haben vor + Dat.*)
- what kind of pattern it is (reflexive verb, preposition with case, word order, Konjunktiv …)
- one English sentence on how it works here
- links to look the word up in **DWDS** and **Duden**

Claude finds the patterns the first time you reveal a sentence; they are saved with the phrase, so later reveals
don't ask again. Edit the sentence and they are found again. Claude can get a pattern wrong: check DWDS or Duden, or
ask your teacher, when something looks odd.

</td>
<td><img src="docs/media/muster.gif" alt="Revealing two cards: Claude finds the sentence patterns, the words that carry each one light up in colour, with an explanation and DWDS/Duden links"></td>
</tr>
<tr>
<td valign="top">

### ✍️ Cloze with explanations
If you type a different word than the expected one, Claude says whether it also works or why it doesn't.

</td>
<td><img src="docs/media/luecke.gif" alt="Typing daher instead of deshalb; Claude says it also works"></td>
</tr>
<tr>
<td valign="top">

### 📝 Practise the exam e-mail
A task with four Leitpunkte, a 30-minute clock and a word count. Claude estimates grades for the published telc
criteria I–III, the app turns them into points out of 45 the way the criteria describe, and you see a ✓/✗ per
Leitpunkt, your errors and an improved version. It is an estimate to learn from, not a prediction of your exam
result: have your teacher correct your texts too.

</td>
<td><img src="docs/media/schreiben.gif" alt="Starting a Schreiben task, writing the mail, getting 36 / 45 points"></td>
</tr>
</table>

<table>
<tr>
<td width="50%"><img src="docs/media/speak.png" alt="Spoken answer checked"><br><b>🎙 Say it aloud</b>: speech recognition shows what it heard and whether the words match. It does not judge pronunciation.</td>
<td width="50%"><img src="docs/media/telc.png" alt="Rehearsing the steps of telc Sprechen"><br><b>🗣️ Rehearse the speaking parts</b>: walk through Sprechen Teil 1–3, typing or dictating, with Claude playing the partner, to learn the steps and Redemittel. Real speaking practice needs real people.</td>
</tr>
<tr>
<td><img src="docs/media/focus.png" alt="Focus picker"><br><b>🎯 Fokus für heute</b>: pick structures and topics for an extra pack today.</td>
<td><img src="docs/media/kontext.png" alt="New context exercise"><br><b>💬 Neuer Kontext</b>: use a structure in a new situation and get a correction.</td>
</tr>
</table>

**Also inside:** a **Leitfaden** per exam part (steps, Redemittel, sourced tips), **Sichten** for your teacher's
WhatsApp phrases, **Material** for book pages and YouTube videos, **Shadowing** and CSV export. It also works on a phone.

### 🧭 Tab bar
Three tabs sit in the bar: **Üben**, **Sichten** and **TELC B1**. The rest wait under **Mehr ▾**. Drag a tab from
that menu into the bar (or tap its ☆) to keep it there, drag it onto **Mehr** to put it back, and press **⇥** to show
every tab at once. The choice is remembered on your device.

### 🇩🇪 B1 for citizenship: there is more than one exam
The app follows the format of **telc Deutsch B1**, but naturalisation (*Einbürgerung*) asks for the **B1 level**, not one
provider. The **B1 & Einbürgerung** tab compares the exams and links the official sources:

| Exam | Where | Notes |
|---|---|---|
| **telc Deutsch B1** (Zertifikat Deutsch) | telc centres, many Volkshochschulen | Reading, Sprachbausteine, listening, writing, speaking in pairs; the format this app follows |
| **Goethe-Zertifikat B1** | Goethe-Institut and partners | Four modules, each can be retaken on its own |
| **DTZ** (Deutsch-Test für Zuwanderer) | End of the *Integrationskurs*, e.g. at a Volkshochschule | Result A2 or B1; B1 plus the *Leben in Deutschland* test gives the Zertifikat Integrationskurs |
| **ÖSD Zertifikat B1** | ÖSD centres | Four modules, alone or together |

For citizenship you also pass the **Einbürgerungstest** (33 questions, 17 correct to pass) and need five years of
residence. Your *Einbürgerungsbehörde* decides which certificate it accepts: ask before you book. Sources:
[BAMF Einbürgerung](https://www.bamf.de/DE/Themen/Integration/ZugewanderteTeilnehmende/Einbuergerung/einbuergerung-node.html) ·
[BAMF practice questions](https://www.bamf.de/DE/Themen/Integration/ZugewanderteTeilnehmende/OnlineTestcenter/online-testcenter-node.html) ·
[DTZ / Integrationskurs exam](https://www.bamf.de/DE/Themen/Integration/ZugewanderteTeilnehmende/Integrationskurse/Abschlusspruefung/abschlusspruefung-node.html) ·
[Volkshochschulen](https://www.volkshochschule.de/themen/integration/index.php) ·
[telc B1](https://www.telc.net/sprachpruefungen/deutsch/zertifikat-deutsch-telc-deutsch-b1/) ·
[Goethe B1](https://www.goethe.de/de/spr/prf/gzb1.html) ·
[ÖSD B1](https://osd.at/portfolio-item/osd-zertifikat-b1-zb1/). Not legal advice; rules change.

## 🤖 Adding content: through an agent

The app has no import screens. New phrases, book photos, videos, exam tasks and Leitfaden tips are added by an agent
(Claude, in Claude Code or the Claude app) that writes straight into the artifact's database:

1. Send Claude the material: a WhatsApp export from your teacher, a photo of a book page with highlighted words, a
   YouTube transcript.
2. Claude reads what is already there, then writes a small import script under `import/` that builds one JSON file per
   document with a stable id, so rerunning it never duplicates anything.
3. `npm run check-import -- <dir>` checks every file before anything is written: content collections only (never
   your packs, progress or settings), every cloze word in its sentence, every exam part known, video ids not URLs.
4. Claude writes the documents with the ArtifactData tool, at most 50 per batch.
5. Everything new arrives with `status: "neu"`, so **you** decide in **Sichten** what to keep. Nothing reaches your
   practice packs without your OK.

The step-by-step guide for agents is in [`CLAUDE.md`](CLAUDE.md#ingesting-data-agents).

## 🚀 Use it

| | How | 🔊 🎙 Claude features |
|---|---|---|
| 🌐 **Browser** | **[bkavlak.github.io/sprachkurs](https://bkavlak.github.io/sprachkurs/)** | — |
| 💻 **Locally** | `git clone …` then `npm run serve` → http://localhost:4173 | — |
| ✨ **Claude artifact** | Open the clone in [Claude Code](https://claude.com/claude-code): *"Publish this app as a new artifact"* | ✅ |

> [!IMPORTANT]
> Listening, the microphone and every Claude answer come from the Claude runtime: open the app as a Claude artifact
> on a computer. In a plain browser you still get packs, cloze and spaced repetition; your data stays in
> `localStorage`, so back it up with **Verwalten → CSV export**.

## 🧱 How it's built

Plain HTML, CSS and ES modules: no framework, no bundler, no dependencies. `src/domain/` is pure logic, unit-tested
with `npm test`. [`CLAUDE.md`](CLAUDE.md) has the full map and doubles as the instructions for Claude Code.

### 🔒 Keeping your data consistent

You tap fast, the agent writes in the background, and the app may be open on two devices. These rules keep the data
whole:

- **One door to the database.** Only [`src/store.js`](src/store.js) reads and writes; views call its methods. Every
  write goes through one function that reports a failure the same way, so nothing fails silently.
- **Live sync, one direction.** The store listens to every collection and redraws all views from the new state. A write
  by the agent, or by another device, shows up without a reload.
- **One document per fact.** A phrase, its progress and the open pack are separate documents (`phrases/<id>`,
  `progress/<id>`, `session/main`), so rating a card never overwrites the sentence, and the agent editing a sentence
  never resets your progress.
- **Ratings show at once, then save.** A rating updates the screen immediately and the write follows; if it fails you
  see a banner instead of a lost answer.
- **Pack numbers never shift.** `assignPacks` only appends new phrases to the last pack and removes archived ones;
  existing packs keep their number. It runs whenever phrases or packs change, so two quick edits still end in one
  consistent pack list.
- **Explicit actions only.** Bulk actions in Verwalten act on the rows you ticked and nothing else, ask for
  confirmation, and can be undone. A button stays disabled while nothing is selected; there is no silent "all".
- **Saved answers stay tied to their sentence.** Claude's sentence patterns are stored with the exact `de` they were
  made for; once the sentence is corrected they are ignored and found again, so the colours never point at words
  that are no longer there.
- **Stored text is never HTML.** Everything from the database reaches the page as text nodes, so a phrase can't inject
  markup.
- **Imports are checked before they are written.** `npm run check-import` refuses app-owned paths and broken
  documents; stable ids make a rerun change nothing.
- **Every copy behaves the same.** [`test/simulation.test.js`](test/simulation.test.js) builds several learners' copies
  of the artifact and ingests the same material in different ways: before the app is opened, while it is open, in
  shuffled order, in batches with reloads. They must all end with the same Sichten queue and the same packs. Two
  devices of one learner must converge, and a viewer without write rights must see the owner's data and change
  nothing. This test found that Sichten's order depended on the database's order; it now has a stable tie-break.

## 🤝 Contribute

Ideas welcome: an IndexedDB backend or sync, a bring-your-own-API-key mode, a native-language setting, starter
content. See **[CONTRIBUTING.md](CONTRIBUTING.md)**.

---

<div align="center">
<sub>MIT · Screens show demo data · telc is a trademark of telc gGmbH; this project is not affiliated with it.</sub>
</div>
