import { test } from "node:test";
import assert from "node:assert/strict";
import { createLocalDb } from "../src/localdb.js";

const memoryStorage = () => {
  const m = new Map();
  return { get length() { return m.size; }, key: i => [...m.keys()][i], getItem: k => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
};
const tick = () => new Promise(r => setTimeout(r, 0));

test("local db: collection and doc snapshots follow set and delete", async () => {
  const db = createLocalDb(memoryStorage());
  let phrases = null, settings = null;
  db.collection("phrases").onSnapshot(s => { phrases = s.docs.map(d => ({ id: d.id, ...d.data() })); });
  db.doc("settings/main").onSnapshot(s => { settings = s.data(); });
  await tick();
  assert.deepEqual(phrases, []);
  assert.equal(settings, undefined);

  await db.doc("phrases/a").set({ de: "Hallo" });
  await db.doc("phrases/a/nested/x").set({ ignored: true });
  await db.doc("settings/main").set({ focus: null });
  assert.deepEqual(phrases, [{ id: "a", de: "Hallo" }]);
  assert.deepEqual(settings, { focus: null });

  await db.doc("phrases/a").delete();
  assert.deepEqual(phrases, []);
  assert.ok(db.collection("phrases").doc().id);
});
