// engine/picturelist.js — the picture list (CCODE-1132).
//
// ⛔ ERIK, 2026-12-18: "For the pictures we should start a list. In one of the scheduled events, late night, the turn checks the list and how many free
// pictures we have left and uses them. We can pick which ones we want through the day." And, on the plan (po/PLAN_ccode_picture_list.md): yes to the
// service changes and the 5:30 pm run.
//
// THE LIST IS SHARED (`world/pictures/wanted.json`), like the fallen and the power minds. An entry is a picture the game will ask for, BY ITS EXACT
// ADDRESS, so the one the art service draws at night is the one the game finds the next day, from its store, with nothing drawn twice. The service's
// scheduled run (worker/src/index.js, 23:30 UTC, before the free allowance resets at midnight UTC, which is 6 pm Erik's time) draws them in order while
// what is left of the day's allowance lasts, and says what it drew (`/tonight`); every game reads that and marks them done.
//
// ⚠️ PURE. No fetch, no storage: app.js does the reading and writing.

import { fnvHex } from "./fates.js";

export const WANTED_FILE = "world/pictures/wanted.json";
/** Which ratings of each place's picture are already drawn and kept (CCODE-1137): `{ places: { id: { level: mark } } }`. */
export const DRAWN_FILE = "world/pictures/valley.json";

/** ⛔ CCODE-1136 (session (b); Erik 12-18: "the world agent needs to know where the players are so they can go to the same areas again, as can other
 *  players who have never been there. Eventually we won't need as many new images") — WHERE A PLAYER IS HEADING: the places one step from where they
 *  stand, by the map's own roads (`connections`), that this game has never shown a picture of, at most `max`. A place is drawn once and kept for
 *  everyone, so the night run pictures the next step of every player before they take it. Pure. */
export function headingPlaces(hereId, locations = {}, { shown = () => false, max = 3 } = {}) {
  const here = locations?.[hereId];
  if (!here || !Array.isArray(here.connections)) return [];
  return [...new Set(here.connections)].filter(id => id && id !== hereId && locations[id]?.name && !shown(id)).slice(0, Math.max(0, max));
}

/** One picture wanted: what it is (`kind`: portrait, figure, power, showcase, place, person), whose (`id`), its exact address (`url`), why, who asked
 *  and when, how much it is wanted (1 to 3), and for an Author-page sheet, the try it becomes once drawn (`sheet: { kind, at, go }`). */
export function wantedEntry({ kind, id, url, why = "", by = null, at = null, want = 1, sheet = null } = {}) {
  if (!kind || !id || !url) return null;
  return { key: `${kind}:${id}`, kind: String(kind), id: String(id), url: String(url), why: String(why || "").slice(0, 160), by, at,
    want: Math.max(1, Math.min(3, Number(want) || 1)), sheet: sheet && typeof sheet === "object" ? { kind: sheet.kind, at: sheet.at, go: Number(sheet.go) || 1 } : null, done: null };
}

/** Two games' lists made one, by key: a drawn one wins over a waiting one; for two waiting with different addresses (the words were changed), the
 *  later asking wins; for the same address, the first asked stays. Pure. */
export function mergeWanted(mine = {}, theirs = {}) {
  const out = { ...(theirs || {}) };
  for (const [k, e] of Object.entries(mine || {})) {
    const t = out[k];
    if (!e) continue;
    if (!t) { out[k] = e; continue; }
    if (t.done && !e.done) continue;
    if (e.done && !t.done) { out[k] = e; continue; }
    if (e.url !== t.url) out[k] = String(e.at || "") > String(t.at || "") ? e : t;
  }
  return out;
}

/** What the night run draws, in order: the waiting ones, the most wanted first, then the oldest asked. Pure. */
export function tonightOrder(list = {}) {
  return Object.values(list || {}).filter(e => e && !e.done && e.url).sort((a, b) => (b.want || 1) - (a.want || 1) || String(a.at || "").localeCompare(String(b.at || "")));
}

/** Marks drawn what the service says it drew (`/tonight`: `{ day, drawn: [{ url, ok }] }`). → the entries that changed. Changes `list`. */
export function markDrawn(list = {}, tonight = null) {
  const drawn = new Map((Array.isArray(tonight?.drawn) ? tonight.drawn : []).filter(d => d?.ok && d.url).map(d => [d.url, d]));
  const changed = [];
  for (const e of Object.values(list || {})) if (e && !e.done && drawn.has(e.url)) { e.done = { day: tonight.day || null }; changed.push(e); }
  return changed;
}

/** Drawn entries older than `keepDays` go, so the list stays a list. The day is a UTC date (YYYY-MM-DD). Changes `list`; → how many went. */
export function pruneWanted(list = {}, { today = null, keepDays = 14 } = {}) {
  if (!today) return 0;
  const cut = new Date(`${today}T00:00:00Z`).getTime() - keepDays * 86400000;
  let gone = 0;
  for (const [k, e] of Object.entries(list || {})) if (e?.done?.day && new Date(`${e.done.day}T00:00:00Z`).getTime() < cut) { delete list[k]; gone++; }
  return gone;
}

/** ⛔ ABOUT WHAT A PICTURE COSTS, in neurons, from its address: Cloudflare's published rates (Workers AI pricing). FLUX.2 Klein 4B is 26.05 a 512 by 512
 *  output tile and 5.37 an input tile (each reference is under 512, so one tile); FLUX.1 Schnell is 4.8 a tile and 9.6 a step, at 4 steps; the old
 *  SDXL path is not published per tile, so it is counted as the dearest. The service keeps its own copy of this table (`costOf`); §767 holds them equal. */
export function costOfURL(url) {
  let u; try { u = new URL(url, "https://x/"); } catch { return 0; }
  const w = Math.max(256, Math.min(1024, Number(u.searchParams.get("width")) || 1024)), h = Math.max(256, Math.min(1024, Number(u.searchParams.get("height")) || 320));
  const tiles = Math.ceil(w / 512) * Math.ceil(h / 512), refs = u.searchParams.getAll("ref").filter(Boolean).length;
  const flux2 = u.searchParams.get("with");
  if (flux2 === "flux-2-klein-4b") return Math.round((tiles * 26.05 + refs * 5.37) * 100) / 100;
  if (flux2 === "flux-2-klein-9b") return Math.round((1363.64 + refs * 181.82) * 100) / 100;
  if (refs) return 600;
  return Math.round((tiles * 4.8 + 4 * 9.6) * 100) / 100;
}

/* ═════ ⛔ CCODE-1137 (the picture list's piece 4; Erik 12-18: "We need to make sure we're saving the pictures that are popping up that show places and
 *  people for reuse") — ONE DRAWING OF A PLACE SERVES EVERYONE IT MAY. The words of a picture end in the viewer's rating, so a place had four addresses
 *  across the five settings and was drawn up to four times. A milder picture is inside every higher rating, so a player is shown the nearest one at or
 *  below their own, and never one above it.
 *  ⛔ THE FILE HOLDS MARKS, NOT ADDRESSES: for each place, the levels drawn, each with a mark of its address. A game works the address out itself and
 *  uses it only when the mark agrees. So nothing put in the shared file can show a picture the game would not have asked for, and a place whose words
 *  have changed since is drawn again. `addressAt(level)` is the game's own address for the place at a level. Pure. ═════ */
const LEVELS = [0, 1, 2, 3, 4];
/** The rating an address was asked at (the lowest that asks for it), or null when it is not one the game would ask for now. */
export function levelOfAddress(url, addressAt) {
  if (!url) return null;
  for (const l of LEVELS) if (addressAt(l) === url) return l;
  return null;
}
/** The kept picture a viewer at `level` is shown: their own rating's, else the nearest milder one, else null. Never one above it. */
export function drawnFor(places, id, level, addressAt) {
  const had = places?.[id], top = Number.isFinite(Number(level)) ? Math.min(4, Math.floor(Number(level))) : -1;
  if (!had) return null;
  for (let l = top; l >= 0; l--) {
    const url = had[l] ? addressAt(l) : null;
    if (url && fnvHex(url) === had[l]) return url;
  }
  return null;
}
/** CCODE-1150: a picture already drawn and kept for everybody (`content/packs/valley/pictures.json`), at the viewer's rating or the nearest milder one; never one above it. Pure. */
export function storedAt(kept, id, level) {
  const had = kept?.[id], top = Number.isFinite(Number(level)) ? Math.min(4, Math.floor(Number(level))) : -1;
  if (had) for (let l = top; l >= 0; l--) if (typeof had[l] === "string" && had[l].startsWith("https://")) return had[l];
  return null;
}
/** What this game can add to the file: `seen` is `[{ id, url, addressAt, authored }]`. An authored place's new words replace its old mark; a place
 *  made in play is one game's to word, so the mark it first came with stays. → `{ id: { level: mark } }`, only what is new. */
export function newlyDrawn(places = {}, seen = []) {
  const out = {};
  for (const { id, url, addressAt, authored = true } of seen) {
    const l = levelOfAddress(url, addressAt);
    if (l == null) continue;
    const mark = fnvHex(url), had = places?.[id]?.[l];
    if (had === mark || (had && !authored)) continue;
    (out[id] ||= {})[l] = mark;
  }
  return out;
}
/** The file with this game's additions in it. */
export function mergeDrawn(add = {}, theirs = {}) {
  const out = { ...(theirs || {}) };
  for (const [id, marks] of Object.entries(add || {})) out[id] = { ...(out[id] || {}), ...marks };
  return out;
}
