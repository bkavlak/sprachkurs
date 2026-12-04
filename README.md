# Sprachkurs

A German study app for the **telc Deutsch B1** exam (Zertifikat Deutsch). You can collect phrases (for example from your
teacher's WhatsApp messages) and practise them with spaced repetition in packs of 7. There are four drills:
Karte, Lücke, Neuer Kontext and Shadowing.

The app also has:
- speaking practice for each part of the exam, with Claude as your partner;
- a Schreiben trainer graded by the official telc criteria;
- a Material tab for book pages and videos, sorted by exam part.

It is plain HTML, CSS and JavaScript modules. There is no build step, no dependencies and no server code.

## Use it

There are three ways to run it. Pick one.

### 1. In your browser, data stays on your device

Open the hosted copy: **https://bkavlak.github.io/sprachkurs/**

Or run it from a clone:

```bash
git clone https://github.com/bkavlak/sprachkurs.git
cd sprachkurs
npm run serve        # any static file server works; ES modules don't load from file://
```

Then open http://localhost:4173.

Outside Claude, the app keeps everything in your browser's local storage (`src/localdb.js`). Nothing is sent
anywhere. Clearing your browser's site data deletes it. Use **Verwalten → CSV export** to back it up.

In this mode, the features that need Claude are switched off and say so:
- Neuer Kontext;
- the TELC speaking partner;
- Schreiben grading;
- reading words from photos;
- explanations of wrong Lücke answers;
- the Claude voice.

### 2. As your own Claude artifact, with full features, synced across devices

Inside Claude, the app uses Claude's artifact runtime: a database, Claude for feedback, a voice, dictation and photo
uploads. To get your own copy:

1. Clone the repo and open the folder in [Claude Code](https://claude.com/claude-code).
2. Ask Claude: *"Publish this app as a new artifact"*.

   `CLAUDE.md` tells Claude which files to publish and which capabilities to declare (db, sample with images, tts,
   dictation, downloads, assets). The artifact and its data are private to you until you share them.
3. Add phrases in **Hinzufügen**, or ask Claude to import them for you (see *Data* in `CLAUDE.md`).

### 3. Host your own copy

Fork the repo and turn on **Settings → Pages → Deploy from branch → `main` / root**. Each person who opens it gets their
own local data, as in option 1.

## Contribute

Feature ideas, storage improvements (IndexedDB, sync, backups), tests and fixes are all welcome. See
[CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). The Leitfaden texts in `import/leitfaden/` name their sources. Official exam facts come from the public
telc Übungstest. telc is a trademark of telc gGmbH, and this project is not affiliated with telc gGmbH.
