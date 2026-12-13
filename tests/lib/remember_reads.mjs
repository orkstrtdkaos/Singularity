// tests/lib/remember_reads.mjs — A SUITE READS EACH FILE ONCE (CCODE-785).
//
// ⛔ MEASURED 2026-12-13: `how_it_works` opened files 168,473 times, and 166,352 of those were files it had already read. Half its
// time was the disk handing back the same `app.js`. Import this first and a text read is remembered for the rest of the process.
//
// ⚠️ NOTHING IS SKIPPED. Every check still runs, against the same words. What is remembered goes the moment it might be wrong: a file this
// process writes, renames or removes is forgotten, and a child process that has run could have written anything, so everything is.
// Only text is kept (a string cannot be changed by whoever was handed it); a read for bytes goes to the disk every time.
import { createRequire, syncBuiltinESMExports } from "node:module";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const require = createRequire(import.meta.url), fs = require("fs"), cp = require("child_process");
const kept = new Map();   // path → Map(encoding → text)
const pathOf = (p) => (typeof p === "string" ? resolve(p) : p instanceof URL ? fileURLToPath(p) : null);
export const remembered = { reads: 0, repeats: 0 };
export const forget = (p) => { const k = p == null ? null : pathOf(p); if (k) kept.delete(k); else kept.clear(); };

if (!globalThis.__readsRemembered) {
  globalThis.__readsRemembered = true;
  const read = fs.readFileSync;
  fs.readFileSync = function (p, o) {
    const enc = typeof o === "string" ? o : o?.encoding, k = enc && !o?.flag ? pathOf(p) : null;
    if (!k) return read.call(this, p, o);
    remembered.reads++;
    const had = kept.get(k)?.get(enc);
    if (had !== undefined) { remembered.repeats++; return had; }
    const text = read.call(this, p, o);
    if (!kept.has(k)) kept.set(k, new Map());
    kept.get(k).set(enc, text);
    return text;
  };
  for (const n of ["writeFileSync", "appendFileSync", "rmSync", "unlinkSync", "truncateSync", "renameSync", "copyFileSync", "cpSync", "writeFile", "appendFile", "rm", "unlink", "rename", "copyFile", "createWriteStream", "openSync", "open"]) {
    const was = fs[n]; if (typeof was !== "function") continue;
    fs[n] = function (...a) { if (/^(rename|copyFile|cp|rm|open)/.test(n)) kept.clear(); else forget(a[0]); return was.apply(this, a); };
  }
  for (const n of ["writeFile", "appendFile", "rm", "unlink", "rename", "copyFile", "open"]) { const was = fs.promises[n]; fs.promises[n] = function (...a) { kept.clear(); return was.apply(this, a); }; }
  for (const n of ["spawnSync", "execFileSync", "execSync"]) { const was = cp[n]; cp[n] = function (...a) { try { return was.apply(this, a); } finally { kept.clear(); } }; }
  syncBuiltinESMExports();   // a suite's `import { readFileSync } from "node:fs"` follows, wherever it stands
}
