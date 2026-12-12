/**
 * The app's single source of data. Views read `store.state`, re-draw when notified, and change
 * data only through the methods below. Hidden here: the database layout (collection paths,
 * document shapes), live syncing, optimistic updates, and how write failures are reported.
 *
 * Database layout (also documented in CLAUDE.md, since Claude writes to it directly):
 *   phrases/<id>   a phrase (see domain/phrases.js)
 *   progress/<id>  spaced-repetition progress of phrase <id> (see domain/srs.js)
 *   grammar/<id>   {struktur, regel, beispiele[]}: the note shown above a structure group
 *   themen/<id>    {titel, impuls}: the teacher's discussion topics
 *   settings/main  {examDate, focus?: {day, struktur[], thema[]}}
 *   fotos/<id>     {asset, teil, quelle, datum}: a photographed book page; `asset` is the image's asset id
 *   videos/<id>    {youtube, titel, teil, datum}: a YouTube video id, filed under an exam part
 *   aufgaben/<id>  {teil, titel, situation, mail?, leitpunkte[], register?, quelle}: exam tasks from books, used by the trainers
 *   leitfaden/<teil> exam know-how for one exam part (see domain/leitfaden.js); the id is the section key.
 *                  A part with no document shows the shipped one (`leitfadenSeed`, from seed/leitfaden/); nothing is written until it is edited.
 *   packs/main     {list: [{ids[]}]}: the fixed practice packs, Paket n = list[n-1] (see domain/pack.js assignPacks)
 *   session/main  {day, no, size, todo[], graded[]}: the pack open in Üben, so a reload resumes it ({} = none)
 *
 * Photos are stored as artifact assets (`assets` capability, editors only); without it photo uploads are off.
 *
 * Without a database (page opened outside Claude) the store serves an empty state with
 * `available: false`, and every write resolves false after reporting why.
 */
import { nextProgress } from "./domain/srs.js";
import { STATUS, UNSORTED, withStatus } from "./domain/phrases.js";
import { assignPacks } from "./domain/pack.js";
import { toDay } from "./domain/dates.js";

export function createStore(db, { onError, assets, leitfadenSeed = {} }) {
  let state = { available: !!db, loaded: false, phrases: [], progress: {}, grammar: [], topics: [], settings: {}, photos: [], videos: [], leitfaden: leitfadenSeed, tasks: [], packs: null, session: undefined };
  const listeners = new Set();
  const update = patch => {
    state = { ...state, ...patch };
    listeners.forEach(fn => fn(state));
  };

  if (db) {
    const lost = e => onError(`Verbindung zur Sammlung unterbrochen (${e.code}). Lade die Seite neu.`);
    const docs = snap => snap.docs.map(d => ({ id: d.id, ...d.data() }));
    db.collection("phrases").onSnapshot(s => { update({ loaded: true, phrases: docs(s) }); keepPacksAssigned(); }, lost);
    db.collection("progress").onSnapshot(s => update({ progress: Object.fromEntries(s.docs.map(d => [d.id, d.data()])) }), lost);
    db.collection("grammar").onSnapshot(s => update({ grammar: docs(s) }), lost);
    db.collection("themen").onSnapshot(s => update({ topics: docs(s) }), lost);
    db.doc("settings/main").onSnapshot(s => update({ settings: s.data() || {} }), lost);
    db.collection("fotos").onSnapshot(s => update({ photos: docs(s) }), lost);
    db.collection("videos").onSnapshot(s => update({ videos: docs(s) }), lost);
    db.collection("aufgaben").onSnapshot(s => update({ tasks: docs(s) }), lost);
    db.collection("leitfaden").onSnapshot(s => update({ leitfaden: { ...leitfadenSeed, ...Object.fromEntries(s.docs.map(d => [d.id, d.data()])) } }), lost);
    // undefined until loaded, so Üben knows when it can decide whether to resume
    db.doc("session/main").onSnapshot(s => update({ session: s.data() || null }), lost);
    // Stored as objects: nested arrays aren't safe in every document store.
    db.doc("packs/main").onSnapshot(s => { update({ packs: (s.data()?.list || []).map(p => p.ids) }); keepPacksAssigned(); }, lost);
  }

  /** Gives every active phrase its fixed pack (domain/pack.js) once both phrases and packs have loaded. */
  function keepPacksAssigned() {
    if (!state.loaded || !state.packs) return;
    const packs = assignPacks(state.packs, withStatus(state.phrases, STATUS.ACTIVE));
    if (packs === state.packs) return;
    update({ packs });
    write("packs/main", { list: packs.map(ids => ({ ids })) });
  }

  /** Replaces one document. The single place writes happen, so every failure is reported the same way. */
  async function write(path, doc) {
    if (!db) { onError("Speichern geht nur, wenn die Seite in Claude geöffnet ist."); return false; }
    try {
      await db.doc(path).set(doc);
      return true;
    } catch (e) {
      onError(`Nicht gespeichert (${e.code})` + (e.code === "invalid_argument" ? ": du hast hier nur Leserechte." : ". Bitte nochmal versuchen."));
      return false;
    }
  }

  async function remove(path) {
    if (!db) return false;
    try {
      await db.doc(path).delete();
      return true;
    } catch (e) {
      onError(`Nicht gelöscht (${e.code}). Bitte nochmal versuchen.`);
      return false;
    }
  }

  const newId = collection => (db ? db.collection(collection).doc().id : "");

  return {
    get state() { return state; },

    /** Calls `fn(state)` now and after every change; returns an unsubscribe function. */
    subscribe(fn) {
      listeners.add(fn);
      fn(state);
      return () => listeners.delete(fn);
    },

    /** Moves a phrase to `status`, applying `edits` (corrected text, note, structure) in the same write. */
    setStatus(phrase, status, edits = {}) {
      const { id, ...doc } = phrase;
      return write(`phrases/${id}`, { ...doc, ...edits, status });
    },

    /** Keeps Claude's grammar patterns for the phrase's current sentence, so a later reveal needn't ask again. */
    savePatterns(phrase, items) {
      const { id, ...doc } = phrase;
      return write(`phrases/${id}`, { ...doc, muster: { de: phrase.de, items } });
    },
    /** Records a practice rating (srs RATING). Shown immediately; the write follows. */
    grade(phrase, rating) {
      const next = nextProgress(state.progress[phrase.id], rating, toDay(), state.settings.examDate);
      update({ progress: { ...state.progress, [phrase.id]: next } });
      return write(`progress/${phrase.id}`, next);
    },

    /**
     * Adds `items` (`{de, en?, kontext?, struktur?, lueke?}`) as new phrases waiting in Sichten; `source`
     * (`{quelle, thema?, kontext?, foto?}`) fills what an item leaves out. Resolves how many were saved.
     */
    async addPhrases(items, source) {
      let saved = 0;
      for (const item of items) {
        const doc = { struktur: UNSORTED, thema: "", kontext: "", ...source, ...item, en: item.en || "", datum: toDay(), status: STATUS.NEW };
        if (!item.kontext && source.kontext) doc.kontext = source.kontext;
        if (!await write(`phrases/${newId("phrases")}`, doc)) break;
        saved++;
      }
      return saved;
    },

    /** Whether photos can be uploaded here (assets are for editors of the artifact only). */
    get canUpload() { return !!(db && assets); },

    /** Display URL of a stored photo, valid in every view of the artifact. */
    photoUrl: photo => "/_blob/" + photo.asset,

    /** Uploads an image file and files it under `teil`; resolves the new photo's id, or null. */
    async addPhoto(file, { teil, quelle }) {
      if (!db || !assets) { onError("Fotos hochladen geht nur in Claude, als Besitzer der Seite."); return null; }
      let asset;
      try {
        asset = await assets.upload(file);
      } catch (e) {
        onError(`Foto nicht hochgeladen (${e.code})` + (e.code === "unsupported_type" ? ": nur JPEG, PNG, WebP oder GIF." : "."));
        return null;
      }
      const id = newId("fotos");
      return await write(`fotos/${id}`, { asset: asset.id, teil, quelle, datum: toDay() }) ? id : null;
    },

    /** Deletes a photo for good: its database entry, then the image itself. Phrases taken from it stay. */
    async removePhoto(photo) {
      if (!await remove(`fotos/${photo.id}`)) return false;
      await assets?.delete(photo.asset).catch(() => {}); // an orphaned image is harmless; the entry is what the app lists
      return true;
    },

    addVideo({ youtube, titel, teil }) {
      return write(`videos/${newId("videos")}`, { youtube, titel, teil, datum: toDay() });
    },

    /** Replaces the Leitfaden of exam part `teil` (a section key). */
    saveLeitfaden(teil, doc) {
      return write(`leitfaden/${teil}`, doc);
    },

    removeVideo(video) {
      return remove(`videos/${video.id}`);
    },

    /** Sets today's practice focus (`{struktur[], thema[]}`, see domain/focus.js). Shown immediately; the write follows. */
    setFocus({ struktur, thema }) {
      const settings = { ...state.settings, focus: { day: toDay(), struktur, thema } };
      update({ settings });
      return write("settings/main", settings);
    },

    /** Remembers the pack open in Üben (`{no, size, todo}` and the ids already rated), or that none is open (`pack` null). */
    saveSession(pack, graded) {
      return write("session/main", pack ? { day: toDay(), no: pack.no, size: pack.size, todo: pack.todo, graded: [...graded] } : {});
    },

    setExamDate(day) {
      return write("settings/main", { ...state.settings, examDate: day });
    },
  };
}
