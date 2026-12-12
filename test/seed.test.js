import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { SECTIONS } from "../src/domain/material.js";
import { emptyLeitfaden } from "../src/domain/leitfaden.js";

const dir = new URL("../seed/leitfaden/", import.meta.url);
const files = readdirSync(dir).filter(f => f.endsWith(".json"));
// Keep in step with loadLeitfadenSeed in src/main.js: a file it doesn't name is never shown.
const loaded = ["lesen", "sprachbausteine", "hoeren", "schreiben", "sprechen", "sprechen1", "sprechen2", "sprechen3"];

test("seed Leitfaden: one valid document per loaded exam part, every tip with its source", () => {
  assert.deepEqual(files.map(f => f.replace(".json", "")).sort(), [...loaded].sort());
  for (const f of files) {
    const doc = JSON.parse(readFileSync(new URL(f, dir), "utf8"));
    assert.equal(doc.teil + ".json", f);
    assert.ok(SECTIONS.some(s => s.key === doc.teil), doc.teil);
    assert.deepEqual(Object.keys(doc).sort(), Object.keys(emptyLeitfaden(doc.teil)).sort(), f);
    for (const t of doc.tipps) assert.ok(t.text && t.quelle, `${f}: tip without quelle`);
    for (const s of doc.schritte) assert.ok(s.titel && Array.isArray(s.redemittel), `${f}: step ${s.titel}`);
  }
});
