/**
 * A stand-in for Claude's artifact db that keeps everything in this browser (localStorage), used when the
 * page runs outside Claude: self-hosted, GitHub Pages, `npm run serve`. Nothing leaves the device.
 * Implements only the part of the db API that store.js uses:
 *   collection(name).onSnapshot(next) · collection(name).doc().id · doc(path).onSnapshot(next) · .set(data) · .delete()
 * Snapshots look like the real ones: `{docs: [{id, data()}]}` for a collection, `{data()}` for a doc.
 * shortcut: localStorage (~5 MB, synchronous, whole collection rescanned on every change); move to IndexedDB
 * when a collection grows past a few thousand docs or photos should work offline.
 */
const PREFIX = "sprachkurs/";

export function createLocalDb(storage = globalThis.localStorage) {
  const listeners = new Set();
  const notify = () => listeners.forEach(fn => fn());
  // Another tab of the app changed the data.
  globalThis.addEventListener?.("storage", e => { if (!e.key || e.key.startsWith(PREFIX)) notify(); });

  // Like the real db, the first snapshot arrives asynchronously.
  const watch = emit => { listeners.add(emit); queueMicrotask(emit); return () => listeners.delete(emit); };
  const read = path => { const v = storage.getItem(PREFIX + path); return v == null ? undefined : JSON.parse(v); };

  function docsIn(name) {
    const start = PREFIX + name + "/", docs = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!key.startsWith(start) || key.includes("/", start.length)) continue;
      const data = JSON.parse(storage.getItem(key));
      docs.push({ id: key.slice(start.length), data: () => data });
    }
    return docs;
  }

  async function write(path, value) {
    try {
      if (value === undefined) storage.removeItem(PREFIX + path);
      else storage.setItem(PREFIX + path, JSON.stringify(value));
    } catch {
      throw { code: "local_storage_full" };
    }
    notify();
  }

  return {
    collection: name => ({
      onSnapshot: next => watch(() => next({ docs: docsIn(name) })),
      doc: () => ({ id: crypto.randomUUID().slice(0, 20) }),
    }),
    doc: path => ({
      onSnapshot: next => watch(() => { const data = read(path); next({ exists: data !== undefined, data: () => data }); }),
      set: data => write(path, data),
      delete: () => write(path, undefined),
    }),
  };
}
