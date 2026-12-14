// Checks a folder of import documents before an agent writes them: `npm run check-import -- <dir>`.
// Each file is one document, named <collection>__<id>.json (e.g. phrases__lehrerin-2026-12-14-01.json).
// Exits 1 and lists every problem if any document would break the app; writes nothing.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { checkDoc } from "../src/domain/ingest.js";

const dir = process.argv[2];
if (!dir) { console.error("usage: npm run check-import -- <dir>"); process.exit(2); }

const files = readdirSync(dir).filter(f => f.endsWith(".json"));
const problems = files.flatMap(file => {
  const path = file.slice(0, -5).replace("__", "/");
  if (!path.includes("/")) return [`${file}: name must be <collection>__<id>.json`];
  try { return checkDoc(path, JSON.parse(readFileSync(join(dir, file), "utf8"))); }
  catch (e) { return [`${file}: not valid JSON (${e.message})`]; }
});
problems.forEach(p => console.error("✗ " + p));
// Active phrases skip Sichten and go straight into packs, in the order they arrive: same packs for everyone only
// when the whole set lands while the app is closed. `neu` is the default for that reason.
const active = files.filter(f => f.startsWith("phrases__") && /"status"\s*:\s*"aktiv"/.test(readFileSync(join(dir, f), "utf8"))).length;
if (active) console.warn(`! ${active} phrase(s) are "aktiv": only if the learner asked to skip Sichten. Write them in one go while the app is closed.`);
console.log(problems.length ? `${problems.length} problem(s) in ${files.length} file(s): fix them before writing.` : `✓ ${files.length} document(s) ready to write.`);
process.exit(problems.length ? 1 : 0);
