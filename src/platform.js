import { createLocalDb } from "./localdb.js";

/**
 * The Claude runtime capabilities this page uses. Each resolves to its namespace, or null where
 * this view cannot run it (viewer declined, unsupported browser). Outside Claude the db is a local one in
 * this browser (src/localdb.js), so the app works self-hosted; the Claude-only features stay null.
 * Callers branch on null; nothing here throws.
 */
const CAPABILITIES = ["db", "sample", "tts", "dictation", "downloads", "assets"];

export async function connect() {
  const claude = globalThis.claude;
  const resolved = await Promise.all(CAPABILITIES.map(name => claude?.use ? claude.use(name).catch(() => null) : null));
  const caps = Object.fromEntries(CAPABILITIES.map((name, i) => [name, resolved[i]]));
  // Only outside Claude: inside, a null db means signed out or declined, and a silent local copy would split the data.
  if (!claude?.use) Object.assign(caps, { db: createLocalDb(), local: true });
  return caps;
}
