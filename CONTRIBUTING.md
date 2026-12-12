# Contributing

Thanks for helping. This guide covers how the code is organised, how to run it and how to send a change.

## Run it

You need Node 20 or newer, only for the tests. The app itself has no dependencies.

```bash
npm test             # unit tests (node:test)
npm run serve        # then open http://localhost:4173, which uses the local browser database
```

## How the code is organised

`CLAUDE.md` is the full map. It doubles as the instructions for Claude Code, so it stays accurate. In short:

| Layer | Where | Rule |
|---|---|---|
| Domain logic | `src/domain/` | Pure functions: no `document`, no database. Anything worth testing goes here, with a test in `test/`. |
| Data | `src/store.js` | The only module that knows the database layout. Views call its methods. |
| Database | `src/platform.js`, `src/localdb.js` | Claude's artifact db inside Claude; `localStorage` everywhere else. |
| Views | `src/views/` | One module per tab: `mountX(context)` returns `draw()`. Views read `store.state` only. |
| UI helpers | `src/ui/` | `el()` builds DOM from text nodes. Never use `innerHTML` with stored or user text. |

Product rules:
- **Every action is explicit.** A button acts only on what the user selected, and it is disabled while nothing is
  selected. Never fall back to "all".
- **Claude features are optional.** Anything from `claude.use(...)` may be `null` (outside Claude, on mobile, or
  when the viewer declines). Hide or explain the feature; never crash.
- The UI is in German, because it is for learners; code and comments are in English.

## Good places to start

- **Storage.** `src/localdb.js` is deliberately small: localStorage, with a full rescan on every change. An IndexedDB
  version must keep the same small API, described at the top of the file, and pass `test/localdb.test.js`. Other
  options are a JSON backup and restore, or an optional sync backend.
- **Claude features outside Claude.** For example, an optional "bring your own API key" sample adapter in
  `platform.js`.
- **Learner language.** The prompts in `src/domain/prompts.js` assume a Turkish speaker who reads English. Make this
  a setting.
- **Starter content.** The Leitfaden ships in `seed/leitfaden/`; a few example phrases could ship the same way.
- **Tests.** Cover any domain module that has none yet.

## Sending a change

1. Fork the repo, then create a branch: `git checkout -b feature/short-name`.
2. Keep the change focused, and add or adjust tests for domain logic.
3. `npm test` must pass. CI runs it on every pull request.
4. Open a pull request. Say what changed and why, and add a screenshot if the UI changed.

Never commit personal data: your own phrases, your teacher's messages, or pages copied from books.
