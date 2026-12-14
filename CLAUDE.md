# Sprachkurs

German study app: the teacher's WhatsApp phrases, spaced repetition, TELC B1 speaking practice, and study material
(photos of book pages with highlighted words, YouTube videos) filed by exam part, a Leitfaden (exam know-how) per part,
and a Schreiben trainer graded by the official telc criteria. The exam is telc Deutsch B1 (Zertifikat Deutsch), not the DTZ;
the "B1 & Einbürgerung" tab (static, in `index.html`) compares telc, Goethe, DTZ and ÖSD for citizenship, with official links.
Motto (header): the app supports the teacher, it does not replace them.
Satzmuster: a revealed card (Karte, and Lücke once the answer is checked) colours the words of each grammar pattern in the
sentence and lists up to 4 (formula, kind, English note, DWDS/Duden links). `patternPrompt` asks Claude once;
`cleanPatterns` keeps only patterns whose words are in the sentence; `markPatterns` colours them (all in
`src/domain/phrases.js`); the result is saved as `phrases/<id>.muster`.

The app has no ingestion UI: phrases, photos, videos, tasks and Leitfaden knowledge are added by agents (Claude with
the ArtifactData tool, via scripts in `import/`). The app only shows, practises, reviews (Sichten) and manages them.
Published as a multi-file Claude artifact: https://claude.ai/artifact/ESaUsDWgGkgwqr3xDawHDX

## Layout

```
index.html          markup only (no inline script/style); entry for the artifact
styles.css          all styling; tokens at the top (Schwarz-Rot-Gold palette, light + dark)
src/
  main.js           wiring: connect → store → mount views → redraw on every change
  platform.js       Claude runtime capabilities (db, sample, tts, dictation, downloads, assets); each may be null
  localdb.js        the db outside Claude: same small API, kept in the browser's localStorage
  store.js          the only module that knows the database layout; all reads and writes go through it
  router.js         tabs via #hash
  domain/           pure logic, no DOM, no db — unit-tested
    dates.js srs.js pack.js focus.js phrases.js filter.js csv.js prompts.js material.js leitfaden.js tabs.js ingest.js
  ui/               dom.js (el, $, fillSelect), speech.js (listen/speak buttons), notice.js (banner), leitfaden.js (renderer)
  views/            one module per tab; `mountX(context)` wires controls once and returns `draw()`
                    tabs.js: the tab bar (3 pinned by default, the rest under "Mehr", drag/☆ to pin, ⇥ to show all);
                    a per-device preference in localStorage `sprachkurs:tabs`, never in the db
test/               node:test unit tests for src/domain, the seed files, and multi-user simulations (simulation.test.js)
scripts/            check-import.mjs: validates an agent's import folder before it is written
seed/leitfaden/     the shipped Leitfaden, one JSON per exam part (published; shown where the db has none)
import/             one-off data import scripts (not published, not in git: personal/copyrighted)
```

Rules that keep it that way:
- Domain modules stay pure (no `document`, no `db`); anything worth testing goes there.
- Views never touch `db` or document paths: they read `store.state` and call store methods.
- New capability → add it in `platform.js` and to the publish `capabilities`.
- All user/stored text reaches the DOM through `el()` (text nodes), never `innerHTML`.
- Optional parts (a speak button where TTS is missing) are `null`: filter before `replaceChildren`.
- Every action is explicit: it acts only on what the user selected, and its button is disabled while
  nothing is selected. Never fall back to "all" or "all filtered".

## Commands

- `npm test`: unit tests and simulations (Node ≥ 20, no dependencies).
- `npm run check-import -- <dir>`: checks `<collection>__<id>.json` files before an agent writes them.
- Local preview: the Browser preview config in `.claude/launch.json` serves a copy from the scratchpad
  (the preview server can't read ~/Documents). Copy `index.html styles.css src/` there first.
  Outside Claude (`index.html` directly, GitHub Pages) the db is `src/localdb.js`; Claude-only features are null.
  `mock.html` in the scratchpad fakes the Claude runtime instead.

## Publishing

Artifact tool, `file_path: index.html`, `url` above, `files`: `styles.css`, every file under `src/` and every `seed/leitfaden/*.json`
(list them all: a new module that is not listed is not served; `src/localdb.js` included). Capabilities: db, sample, tts,
dictation, downloads, assets (photo delete). `thumb.png` is the gallery thumbnail.

## Data (artifact db)

Written by the app and by Claude with the ArtifactData tool:

- `phrases/<id>`: `{de, en, struktur, thema, kontext, quelle, datum, lueke?, status?, vorschlag?}`
  - `struktur`: grammar/usage group, e.g. "Nebensätze: weil, dass, wenn, ob, damit", "Verben mit Präposition", "Redemittel: …". Always classify (avoid "Unsortiert").
  - `thema`: topic. `"TELC Sprechen Teil 1|2|3"` makes a phrase show up as a hint in the speaking trainer (always name the exam part). `"TELC Schreiben"` (`isWriting` in `src/domain/phrases.js`) makes the Karte drill ask to type the sentence instead of speaking it (seeded by `import/schreiben_redemittel_2026-12-11.py`, struktur `Schreiben: <Schritt>`).
  - `quelle`: "Lehrerin" (teacher), "TELC Redemittel", or a book name.
  - `lueke`: the word to blank in the cloze drill (must appear in `de` as a whole word).
  - `status`: `neu` (waits in Sichten), `aktiv` (practised), `archiv` (discarded). Missing = `aktiv`. New teacher phrases always go in as `neu`.
  - `muster`: `{de, items: [{woerter[], muster, art, erklaerung_en, lemma}]}`, Claude's grammar patterns for the revealed card, saved on
    first reveal; reused while `de` is unchanged. Agents may prefill it (same shape, `woerter` exactly as written in `de`) or leave it out.
  - `vorschlag`: optional note shown in Sichten when Claude thinks a phrase is weak ("verwerfen? …").
- `grammar/<slug>`: `{struktur, regel, beispiele[]}`, shown above the phrase group with the same `struktur`.
- `themen/<id>`: `{titel, impuls}`: teacher's discussion topics, selectable in TELC Sprechen Teil 2.
- `progress/<phraseId>`: `{box 0-5, due, seen, wrong, last}`, written by the app. High `wrong` = weak spot.
- `settings/main`: `{examDate, focus?}`. `focus = {day, struktur[], thema[]}` is "Fokus für heute" in Üben: the picked
  structures/topics make an extra "Fokus-Paket" that day only (`src/domain/focus.js`).
- `packs/main`: `{list: [{ids[]}]}`: the fixed practice packs, Paket n = `list[n-1]`, 7 phrase ids each. Written by the
  app (`assignPacks` in `src/domain/pack.js`): new active phrases fill the last pack, archived ones leave theirs, and
  numbers never shift. Don't rewrite it by hand; adding phrases is enough. Üben groups the packs by priority (`packGroups`): focus, weak (cards got wrong), long untouched, due, new, done. A struktur "Kategorie: Unterkategorie" is two levels:
  picking the category picks every label under it, so name new structures that way (e.g. "Konjunktiv I: indirekte Rede").
- `session/main`: `{day, no, size, todo[], graded[]}`, the pack open in Üben (written by the app on start/rate/leave);
  reopening the app the same day resumes it (`resumable` in `src/domain/pack.js`). `{}` = none open.
- `fotos/<id>`: `{asset, teil, quelle, datum}`: a photographed book page. `asset` is the artifact asset id (shown at
  `/_blob/<asset>`); `teil` is a key from `SECTIONS` in `src/domain/material.js`. Phrases taken from it carry `foto: <id>`.
- `videos/<id>`: `{youtube, titel, teil, datum}`: `youtube` is the 11-character video id (never a full URL; `youtubeId` in `src/domain/material.js` extracts it).
- `aufgaben/<id>`: exam tasks from books, `{teil, titel, situation, mail?, leitpunkte[], register?, quelle}`.
  `teil: "schreiben"` → offered in the Schreiben trainer; `teil: "sprechen3"` → planning tasks in Sprechen Teil 3.
  Sprechen Teil 2 topics stay in `themen` (impuls may name Text A = learner, Text B = partner).
- Section keys (`SECTIONS` in `src/domain/material.js`): lesen, sprachbausteine, hoeren, schreiben, sprechen (alle Teile),
  sprechen1–3, allgemein.
- `leitfaden/<teil>`: exam know-how for one part, id = section key (`schreiben`, `sprechen1`…):
  `{teil, aufgabe, ablauf, schritte: [{titel, tun, redemittel[]}], kriterien: [{name, was, skala}], tipps: [{text, quelle}], quellen: [{titel, url?}]}`.
  Shown in the TELC tab (speaking trainer per Teil, Schreiben trainer) and in Material when a part is filtered. A part with no
  document shows `seed/leitfaden/<teil>.json` (loaded in `src/main.js`, passed to the store as `leitfadenSeed`); the first
  edit writes seed + change to the db. A fresh artifact needs no seeding. Change the seed files to change what new users get. Agents add to it
  with `mergeKnowledge` (no duplicates, source recorded). Every tip names its `quelle`; official facts come from the telc Übungstest
  (Bewertungskriterien) and are marked "telc Übungstest (offiziell)". Keep official and third-party knowledge apart.
  Video know-how: transcripts of the Judi Aegi playlist are in `import/transkripte/<videoId>.txt`;
  `import/leitfaden_aus_videos_2026-12-01.mjs` merges what was distilled from them (rerunning it changes nothing).

## Ingesting data (agents)

The app has no import screens: you add the learner's material. Same steps every time, so every copy of the artifact
gives the same experience (`test/simulation.test.js` proves it for each way of ingesting).

1. **Read what is there.** List the collection first (ArtifactData / `db_list`): reuse existing `struktur` labels and
   ids, never write a phrase twice (same `de` → update that doc instead).
2. **Write a script** in `import/<what>_<YYYY-MM-DD>.py|mjs` (not in git: personal or copyrighted). It writes one file per
   document, `<collection>__<id>.json`, into the scratchpad. Ids are stable and readable (`lehrerin-2026-12-14-03`,
   `yt-<videoId>`, `buch-s006`), so rerunning the script overwrites instead of duplicating.
3. **Check** the folder: `npm run check-import -- <dir>` (`src/domain/ingest.js`). Fix every ✗ before writing.
4. **Write** with ArtifactData `batch` and `file_path` entries, at most 50 per batch.
5. **Tell the learner** what arrived and that it waits in Sichten.

Rules the checker enforces:
- Content only: `phrases`, `fotos`, `videos`, `aufgaben`, `themen`, `grammar`, `leitfaden`. Never write `packs`,
  `progress`, `session` or `settings`: the app owns them. Packs come from the active phrases on their own
  (`assignPacks`); writing `packs/main` by hand breaks the learner's numbered packs.
- Phrases go in as `status: "neu"`, so the learner keeps or discards them in Sichten and the packs follow their
  choices. `aktiv` only when the learner asks to skip Sichten; then write the whole set in one go while the app is
  closed, since active phrases are packed in the order they arrive.
- `struktur` always set (two levels, "Kategorie: Unterkategorie"), `quelle` names the source, `datum` is YYYY-MM-DD,
  `lueke` is a whole word of `de`.
- `videos.youtube` is the 11-character id (`youtubeId`), `teil` is a section key, a Schreiben task has 4 Leitpunkte.
- Photos: upload the image as an artifact asset first, then write `fotos/<id>` with its `asset` id.
- Leitfaden: start from the current document (db, else `seed/leitfaden/<teil>.json`) and add with `mergeKnowledge`;
  every tip names its `quelle`. To change what new copies ship with, edit the seed files instead.

CSV export (Verwalten tab): header `English;German;Notes`, `;`-separated, RFC 4180 quoting, CRLF. See `src/domain/csv.js`.
