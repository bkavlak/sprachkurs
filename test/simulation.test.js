/**
 * Simulated users: each one has their own copy of the artifact (a fresh db) and an agent ingesting the same
 * material into it, but in a different way: before the app is opened, while it is open, in another order, in
 * batches. Every learner must end up with the same experience: the same packs, the same Sichten queue, the
 * same Leitfaden and tasks. Uses the real store over the local db, so it runs the app's own data path.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createLocalDb } from "../src/localdb.js";
import { createStore } from "../src/store.js";
import { checkDoc } from "../src/domain/ingest.js";
import { inboxOrder, withStatus, STATUS } from "../src/domain/phrases.js";
import { RATING } from "../src/domain/srs.js";

const memoryStorage = () => {
  const m = new Map();
  return { get length() { return m.size; }, key: i => [...m.keys()][i], getItem: k => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
};
const settle = async () => { for (let i = 0; i < 5; i++) await new Promise(r => setTimeout(r, 0)); };

// A seeded shuffle, so a failure can be replayed.
function shuffled(list, seed) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) % 2 ** 31;
    const j = seed % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// What an agent would ingest: teacher phrases and book Redemittel (all neu, several days), material, tasks, know-how.
const days = ["2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23", "2026-11-30"];
const corpus = [
  ...Array.from({ length: 12 }, (_, i) => [`phrases/lehrerin-${String(i).padStart(2, "0")}`,
    { de: `Ich hätte gern Satz ${i}.`, en: `I'd like sentence ${i}.`, struktur: "Konjunktiv II: Höflichkeit", thema: "Alltag", kontext: "", quelle: "Lehrerin", datum: days[i % 5], status: "neu" }]),
  ...Array.from({ length: 23 }, (_, i) => [`phrases/redemittel-${String(i).padStart(2, "0")}`,
    { de: `Meiner Meinung nach ist Punkt ${i} wichtig.`, en: `In my opinion point ${i} matters.`, struktur: "Redemittel: Meinung äußern", thema: "TELC Sprechen Teil 2",
      kontext: "", quelle: "TELC Redemittel", datum: days[(i * 3) % 5], lueke: "Meinung", status: "neu" }]),
  ["fotos/buch-s006", { asset: "asset-1", teil: "lesen", quelle: "Mit Erfolg zu telc B1", datum: "2026-12-01" }],
  ["videos/judi-01", { youtube: "dQw4w9WgXcQ", titel: "Schreiben B1", teil: "schreiben", datum: "2026-12-01" }],
  ["aufgaben/schreiben-01", { teil: "schreiben", titel: "Umzug", situation: "Ein Freund zieht um.", mail: "Hallo …", leitpunkte: ["a", "b", "c", "d"], register: "du", quelle: "Buch" }],
  ["themen/minimalismus", { titel: "Minimalismus", impuls: "Macht weniger glücklich?" }],
  ["grammar/konjunktiv", { struktur: "Konjunktiv II: Höflichkeit", regel: "hätte/würde + Infinitiv", beispiele: ["Ich hätte gern …"] }],
];

async function write(db, docs) { for (const [path, doc] of docs) await db.doc(path).set(doc); }

/** The learner goes through Sichten top to bottom and keeps every phrase. */
async function keepAll(store) {
  for (let next; (next = inboxOrder(store.state.phrases, new Set())[0]);) { await store.setStatus(next, STATUS.ACTIVE); await settle(); }
}
const SEED = { schreiben: { teil: "schreiben", tipps: [] } };

/** One learner's copy of the artifact: a fresh db, the app's store on it, and how their agent ingests. */
async function learner(ingest) {
  const db = createLocalDb(memoryStorage()), errors = [];
  const open = () => createStore(db, { onError: e => errors.push(e), leitfadenSeed: SEED });
  const store = await ingest(db, open);
  await settle();
  sichtenBefore.set(store, inboxOrder(store.state.phrases, new Set()).map(p => p.id));
  await keepAll(store);
  return { store, errors };
}

const sichtenBefore = new WeakMap();

/** What the learner sees, reduced to what must match between users. */
const experience = ({ store }) => {
  const s = store.state;
  return {
    packs: s.packs,
    sichten: sichtenBefore.get(store) ?? inboxOrder(s.phrases, new Set()).map(p => p.id),
    active: withStatus(s.phrases, STATUS.ACTIVE).map(p => p.id).sort(),
    photos: s.photos.length, videos: s.videos.length, tasks: s.tasks.length, topics: s.topics.length, grammar: s.grammar.length,
    leitfaden: Object.keys(s.leitfaden).sort(),
  };
};

const ways = {
  "agent first, then the app is opened": async (db, open) => { await write(db, corpus); return open(); },
  "app open while the agent writes, in order": async (db, open) => { const s = open(); await settle(); await write(db, corpus); return s; },
  "app open, reverse order": async (db, open) => { const s = open(); await settle(); await write(db, [...corpus].reverse()); return s; },
  "app open, shuffled (seed 7)": async (db, open) => { const s = open(); await settle(); await write(db, shuffled(corpus, 7)); return s; },
  "app open, shuffled (seed 42), in batches with a reload between": async (db, open) => {
    let s = open(); await settle();
    const docs = shuffled(corpus, 42);
    for (let i = 0; i < docs.length; i += 10) { await write(db, docs.slice(i, i + 10)); await settle(); s = open(); await settle(); }
    return s;
  },
};

test("simulation: every ingested document passes the import check", () => {
  assert.deepEqual(corpus.flatMap(([path, doc]) => checkDoc(path, doc)), []);
});

test("simulation: learners get the same packs, Sichten and material however the agent ingested", async () => {
  const results = {};
  for (const [name, ingest] of Object.entries(ways)) results[name] = await learner(ingest);
  const [first, ...others] = Object.keys(results);
  const expected = experience(results[first]);
  assert.equal(expected.packs.flat().length, 35, "every kept phrase is in a pack");
  assert.ok(expected.packs.every((p, i, all) => p.length === 7 || i === all.length - 1), "packs of 7, the last may be short");
  assert.equal(expected.sichten.length, 35, "Sichten listed every new phrase before the learner went through it");
  for (const name of others) assert.deepEqual(experience(results[name]), expected, `${name} differs from "${first}"`);
  for (const [name, r] of Object.entries(results)) assert.deepEqual(r.errors, [], name);
});

test("simulation: two devices of one learner converge on one pack list", async () => {
  const db = createLocalDb(memoryStorage());
  const open = () => createStore(db, { onError: e => assert.fail(e) });
  const phone = open(), laptop = open();
  await settle();
  await write(db, shuffled(corpus, 3));
  await settle();
  assert.deepEqual(phone.state.packs, laptop.state.packs);
  // Keeping a phrase in Sichten on the phone shows up on the laptop, in the same pack.
  const first = inboxOrder(phone.state.phrases, new Set())[0];
  await phone.setStatus(first, STATUS.ACTIVE);
  await settle();
  assert.deepEqual(phone.state.packs, laptop.state.packs);
  assert.ok(laptop.state.packs.flat().includes(first.id));
  // A rating on one device is the other device's progress too.
  await laptop.grade(first, RATING.GOOD);
  await settle();
  assert.deepEqual(phone.state.progress[first.id], laptop.state.progress[first.id]);
});

test("simulation: a viewer without write rights sees the owner's data and saves nothing", async () => {
  const storage = memoryStorage();
  await write(createLocalDb(storage), corpus);
  const readOnly = createLocalDb(storage);
  const deny = () => Promise.reject({ code: "invalid_argument" });
  const viewerDb = { collection: readOnly.collection, doc: path => ({ ...readOnly.doc(path), set: deny, delete: deny }) };
  const errors = [];
  const viewer = createStore(viewerDb, { onError: e => errors.push(e), leitfadenSeed: SEED });
  const owner = createStore(createLocalDb(storage), { onError: assert.fail, leitfadenSeed: SEED });
  await settle();
  assert.deepEqual(experience({ store: viewer }), experience({ store: owner }), "the viewer sees what the owner sees");
  const before = storage.getItem("sprachkurs/phrases/lehrerin-00");
  assert.equal(await viewer.setStatus(viewer.state.phrases.find(p => p.id === "lehrerin-00"), STATUS.ACTIVE), false);
  assert.equal(storage.getItem("sprachkurs/phrases/lehrerin-00"), before);
  assert.match(errors.at(-1), /nur Leserechte/);
});

test("simulation: a brand-new copy (no data yet) shows the shipped Leitfaden and empty lists, without errors", async () => {
  const { store, errors } = await learner(async (db, open) => open());
  assert.deepEqual(experience({ store }), { packs: [], sichten: [], active: [], photos: 0, videos: 0, tasks: 0, topics: 0, grammar: 0, leitfaden: ["schreiben"] });
  assert.equal(store.state.loaded, true);
  assert.deepEqual(errors, []);
});
