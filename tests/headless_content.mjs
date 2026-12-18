// headless_content.mjs — CCODE-96: run the app's REAL content assembly from node.
//
// Every engine test in this repo hand-rolls a partial CONTENT bag, and each one discovers a different missing
// key the hard way — the dev world stalled on `content.region`, the damage tests needed `craftMechanics`,
// the world-drive audit could not tick at all. That is the same work done badly N times, and worse, each
// hand-rolled bag is a GUESS about what the app actually loads.
//
// The fix is not a second loader. `loadContent()` in engine/state.js has exactly ONE browser dependency: the
// global `fetch`, called on paths relative to the repo root. So this shims `fetch` to read from disk and then
// calls THE REAL `loadContent()` — the same manifest walk, the same whitelist, the same assembly, in the same
// order. A reimplementation would drift from the app the day it was written; a shim cannot.
//
// Use: const CONTENT = await loadContentHeadless();

import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Install a disk-backed `fetch` for repo-relative paths, leaving any real fetch intact for everything else. */
export function installDiskFetch() {
  const real = globalThis.fetch;
  globalThis.fetch = async (path, ...rest) => {
    const p = String(path);
    // Anything that looks like a URL is somebody else's business — pass it through untouched, so installing
    // this never silently intercepts a network call a test meant to make.
    if (/^[a-z]+:\/\//i.test(p)) return real ? real(path, ...rest) : Promise.reject(new Error("no network fetch available"));
    // ⛔ A QUERY STRING IS THE SERVER'S BUSINESS, NOT THE FILE'S. SNG-545 puts `?v=<build>` on every content fetch so a browser
    // cannot answer a new app.js out of last release's cache — and this shim, which stands in for the web server, 404'd the whole
    // pack on `manifest.json?v=1.9.471`. ⚠️ A real server ignores an unknown query; so does this now. Found by the suite crashing
    // on its first content load, one minute after I watched the same change work in the browser.
    const onDisk = p.split("?")[0].split("#")[0];
    try {
      const body = readFileSync(join(root, onDisk), "utf8");
      return { ok: true, status: 200, json: async () => JSON.parse(body), text: async () => body };
    } catch (e) {
      // Mirror fetch's contract rather than throwing: loadContent branches on `res.ok`, and a thrown error
      // here would take a MISSING-file path and turn it into a crash, which is a different bug than the one
      // the caller is testing for.
      return { ok: false, status: 404, json: async () => { throw e; }, text: async () => { throw e; } };
    }
  };
  return () => { globalThis.fetch = real; };   // restore
}

/** [Aevi] 2026-12-18 (po/REVIEW_aevi_test_suites_20261218.md §2C; Erik: "this seems important, let's get it done"). ONE BAG FOR A SUITE THAT ONLY READS IT.
 *  Measured: `how_it_works` built the whole bag 305 times and its top-level names kept every one: 89 s and 4.7 GB. A suite that calls
 *  `shareContent()` first gets the same bag at every `loadContentHeadless()` after that. A section that WRITES to the bag asks for its own with
 *  `loadContentHeadless({ fresh: true })`, and `sharedContentWrittenBy()` names any section that wrote without asking.
 *  Nothing changes for a suite that never calls `shareContent()`. ⚠ NOT YET REVIEWED: Q63. */
let sharing = false, shared = null, sharedPrint = null, trail = [];
const printOf = (c) => { const seen = new WeakSet(); return JSON.stringify(c, (k, v) => { if (v instanceof Map) return ["Map", ...v]; if (v instanceof Set) return ["Set", ...v]; if (typeof v === "function") return "fn"; if (v && typeof v === "object") { if (seen.has(v)) return "seen"; seen.add(v); } return v; }); };
const caller = () => { const l = (new Error().stack || "").split("\n").find(x => /tests\//.test(x) && !/headless_content/.test(x)); return l ? l.trim().replace(/^at\s+/, "").replace(/^.*\/(tests\/[^)]*)\)?$/, "$1") : "?"; };
export function shareContent(on = true) { sharing = !!on; if (!on) { shared = null; sharedPrint = null; trail = []; } }
/** Who wrote to the shared bag. Empty when nobody did. With HEADLESS_TRACE=1 each entry names the two loads the write fell between; without it,
 *  one entry says only that a write happened (the trace costs a full print of the bag at every load, so it is asked for, not always on). */
export function sharedContentWrittenBy() {
  if (!shared) return [];
  if (trail.length) return trail;
  return printOf(shared) === sharedPrint ? [] : ["some section wrote to the shared content: run again with HEADLESS_TRACE=1 to name it, then give it loadContentHeadless({ fresh: true })"];
}

/** The app's real CONTENT bag, assembled from disk. */
export async function loadContentHeadless({ fresh = false } = {}) {
  if (sharing && !fresh && shared) {
    if (process.env.HEADLESS_TRACE) { const now = printOf(shared); if (now !== sharedPrint) { trail.push(`written between the load at ${shared.__lastLoadAt || "?"} and the one at ${caller()}`); sharedPrint = now; } Object.defineProperty(shared, "__lastLoadAt", { value: caller(), enumerable: false, writable: true, configurable: true }); }
    return shared;
  }
  const restore = installDiskFetch();
  try {
    const { loadContent } = await import("../engine/state.js");
    const c = await loadContent();
    if (sharing && !fresh) { shared = c; sharedPrint = printOf(c); if (process.env.HEADLESS_TRACE) Object.defineProperty(shared, "__lastLoadAt", { value: caller(), enumerable: false, writable: true, configurable: true }); }
    return c;
  } finally { restore(); }
}
