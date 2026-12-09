# Sprachkurs

German study app: the teacher's WhatsApp phrases, spaced repetition, TELC B1 speaking practice, and study material
(photos of book pages with highlighted words, YouTube videos) filed by exam part, a Leitfaden (exam know-how) per part,
and a Schreiben trainer graded by the official telc criteria. The exam is telc Deutsch B1 (Zertifikat Deutsch), not the DTZ.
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
    dates.js srs.js pack.js focus.js phrases.js filter.js csv.js prompts.js material.js leitfaden.js struktur.js
  ui/               dom.js (el, $, fillSelect), speech.js (listen/speak buttons), notice.js (banner), leitfaden.js (renderer)
  views/            one module per tab; `mountX(context)` wires controls once and returns `draw()`
test/               node:test unit tests for src/domain
import/             one-off data import scripts (not published; only import/leitfaden/ is in git, the rest is personal/copyrighted)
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

- `npm test`: unit tests (Node ≥ 20, no dependencies).
- Local preview: the Browser preview config in `.claude/launch.json` serves a copy from the scratchpad
  (the preview server can't read ~/Documents). Copy `index.html styles.css src/` there first.
  Outside Claude (`index.html` directly, GitHub Pages) the db is `src/localdb.js`; Claude-only features are null.
  `mock.html` in the scratchpad fakes the Claude runtime instead.

## Publishing

Artifact tool, `file_path: index.html`, `url` above, `files`: `styles.css` and every file under `src/`
(list them all: a new module that is not listed is not served; `src/localdb.js` included). Capabilities: db, sample (with `images: true`), tts,
dictation, downloads, assets. `thumb.png` is the gallery thumbnail.

## Data (artifact db)

Written by the app and by Claude with the ArtifactData tool:

- `phrases/<id>`: `{de, en, struktur, funktion?, thema, kontext, quelle, datum, lueke?, status?, vorschlag?}`
  - Two facets, each a genus–species path joined by " > " (`src/domain/struktur.js`); a node covers everything under it
    in filters and Fokus. Top levels follow Profile deutsch; deeper levels are ours. Reuse existing paths, extend a leaf
    rather than invent a new branch.
  - `struktur`: the form. Roots `Satz` / `Wort` / `Wortschatz`, e.g. "Satz > Nebensatz > kausal (weil, da)",
    "Wort > Verb > Valenz > mit Präposition", "Wortschatz > Redemittel". In-app additions arrive as "Unsortiert" unless
    the learner picked one in Hinzufügen: classify the rest.
  - `funktion`: the speech act (Sprachhandlung), only where it matters (Redemittel). Roots: Informationsaustausch,
    Bewertung und Kommentar, Gefühlsausdruck, Handlungsregulierung, Soziale Konventionen, Redeorganisation,
    e.g. "Bewertung und Kommentar > Meinung äußern".
  - Old flat labels ("Kategorie: Unterkategorie") are moved into the trees by the app on load (`migrate`).
  - `thema`: topic. `"TELC Sprechen Teil 1|2|3"` makes a phrase show up as a hint in the speaking trainer (always name the exam part).
  - `quelle`: "Lehrerin" (teacher), "TELC Redemittel", or a book name.
  - `lueke`: the word to blank in the cloze drill (must appear in `de` as a whole word).
  - `status`: `neu` (waits in Sichten), `aktiv` (practised), `archiv` (discarded). Missing = `aktiv`. New teacher phrases always go in as `neu`.
  - `vorschlag`: optional note shown in Sichten when Claude thinks a phrase is weak ("verwerfen? …").
- `grammar/<slug>`: `{struktur, regel, beispiele[]}`, shown above the phrase group with that `struktur` or under it.
- `themen/<id>`: `{titel, impuls}`: teacher's discussion topics, selectable in TELC Sprechen Teil 2.
- `progress/<phraseId>`: `{box 0-5, due, seen, wrong, last}`, written by the app. High `wrong` = weak spot.
- `settings/main`: `{examDate, focus?}`. `focus = {day, struktur[], funktion[], thema[]}` is "Fokus für heute" in Üben: the picked
  structures/topics make an extra "Fokus-Paket" that day only (`src/domain/focus.js`).
- `packs/main`: `{list: [{ids[]}]}`: the fixed practice packs, Paket n = `list[n-1]`, 7 phrase ids each. Written by the
  app (`assignPacks` in `src/domain/pack.js`): new active phrases fill the last pack, archived ones leave theirs, and
  numbers never shift. Don't rewrite it by hand; adding phrases is enough. Üben groups the packs by priority (`packGroups`): focus, weak (cards got wrong), long untouched, due, new, done.
- `fotos/<id>`: `{asset, teil, quelle, datum}`: a photographed book page. `asset` is the artifact asset id (shown at
  `/_blob/<asset>`); `teil` is a key from `SECTIONS` in `src/domain/material.js`. Phrases taken from it carry `foto: <id>`.
- `videos/<id>`: `{youtube, titel, teil, datum}`: `youtube` is the 11-character video id (never a full URL).
- `aufgaben/<id>`: exam tasks from books, `{teil, titel, situation, mail?, leitpunkte[], register?, quelle}`.
  `teil: "schreiben"` → offered in the Schreiben trainer; `teil: "sprechen3"` → planning tasks in Sprechen Teil 3.
  Sprechen Teil 2 topics stay in `themen` (impuls may name Text A = learner, Text B = partner).
- Section keys (`SECTIONS` in `src/domain/material.js`): lesen, sprachbausteine, hoeren, schreiben, sprechen (alle Teile),
  sprechen1–3, allgemein.
- `leitfaden/<teil>`: exam know-how for one part, id = section key (`schreiben`, `sprechen1`…):
  `{teil, aufgabe, ablauf, schritte: [{titel, tun, redemittel[]}], kriterien: [{name, was, skala}], tipps: [{text, quelle}], quellen: [{titel, url?}]}`.
  Shown in the TELC tab (speaking trainer per Teil, Schreiben trainer) and in Material when a part is filtered. Seeded from
  `import/leitfaden/*.json`. The app adds to it from photos/transcripts via
  `mergeKnowledge` (only ticked proposals). Every tip names its `quelle`; official facts come from the telc Übungstest
  (Bewertungskriterien) and are marked "telc Übungstest (offiziell)". Keep official and third-party knowledge apart.
  Video know-how: transcripts of the Judi Aegi playlist are in `import/transkripte/<videoId>.txt`;
  `import/leitfaden_aus_videos_2026-12-01.mjs` merges what was distilled from them (rerunning it changes nothing).

Imports: write a script like `import/teacher_2026-10-26_to_11-30.py` or `import/telc_pruefungstraining_2026-12-01.py` (asserts `lueke` matches), generate one JSON per doc
into the scratchpad, then ArtifactData `batch` with `file_path` entries (≤50 per batch).

CSV export (Verwalten tab): header `English;German;Notes`, `;`-separated, RFC 4180 quoting, CRLF. See `src/domain/csv.js`.
