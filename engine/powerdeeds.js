// powerdeeds.js — CCODE-1145 · WHAT A PLAYER DOES TO A POWER IS SO FOR EVERYBODY. Erik, 12-18, asked whether a power a player breaks or a hold they take should be so for everybody, "the way a
// legend they kill is dead for everybody": "Yes." It overturns, for these, his ruling of the day before ("Growth, holds and standing stay each player's own"); standing, and what a character
// knows, stay their own.
//
// Each game writes its own character's account and nobody else's, in `world/powers/deeds.json`: whom they killed in a power's ranks, the holds they took and the garrisons they ground down, and
// a power they broke. Every game adds up the others' beside its own, and the one engine reads them all before a power's day, so a broken power takes no verb, sends nobody out and feasts nobody.
// ⚠️ The people killed count for everybody because a power's strength is one number in the world now (CCODE-1143), and killing is how one is broken.
// ⛔ A character's account is replaced only by a later one of the same character (`rev`, the save's own), so an old device can't undo a deed, and a repaired save can.
// Pure: the sync and the job do the reading and writing.

import { yourBlows } from "./powers.js";

export const DEEDS_FILE = "world/powers/deeds.json";
const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
const num = (x) => (x != null && Number.isFinite(Number(x)) ? Number(x) : null);
/** Who plays for real: the developer's own test character changes no one's world. */
const counts = (id) => !!id && id !== "char-devtest";

/** This character's own account: `{ name, rev, powers: { id: { killed, holdsTaken, holdLost, broken } } }`, or null when they have done nothing to any power. Pure. */
export function deedsOf(character, { day = null } = {}) {
  if (!counts(character?.id)) return null;
  const powers = {};
  for (const [id, st] of Object.entries(obj(character.powerState))) {
    const killed = yourBlows(st), taken = Array.isArray(st?.holdsTaken) ? st.holdsTaken : [], ground = obj(st?.holdLost);
    if (!Object.keys(killed).length && !taken.length && !Object.keys(ground).length && !st?.broken) continue;
    powers[id] = { ...(Object.keys(killed).length ? { killed } : {}), ...(taken.length ? { holdsTaken: [...taken].sort() } : {}), ...(Object.keys(ground).length ? { holdLost: { ...ground } } : {}), ...(st?.broken ? { broken: true, ...(st.brokenWhy ? { why: st.brokenWhy } : {}) } : {}) };
  }
  return Object.keys(powers).length ? { name: character.name || "a traveler", rev: num(character.rev) ?? 0, day: num(day), powers } : null;
}
/** Whether it says something the world hasn't been told. Pure. */
export function deedsNew(had, now) { const bare = (d) => JSON.stringify(d?.powers || {}); return bare(had) !== bare(now); }
/** A character's account put in the file: theirs alone, and only a later one. Taking it back (`null`) clears it. Returns null when there is nothing to write. Pure. */
export function addDeeds(doc, id, deeds, { rev = deeds?.rev ?? 0 } = {}) {
  if (!counts(id)) return null;
  const d = obj(doc), players = obj(d.players), had = players[id];
  if (had && (num(had.rev) ?? 0) > (num(rev) ?? 0)) return null;
  if (!deedsNew(had, deeds)) return null;
  const { [id]: _, ...rest } = players;
  return { schemaVersion: 1, region: "valley", ...d, players: deeds ? { ...rest, [id]: deeds } : rest };
}
/** ⛔ WHAT OTHERS HAVE DONE, power by power, added up: `self` left out, because a save holds its own. A hold two took is the first's. Pure. */
export function othersDeeds(doc, self = null) {
  const out = {};
  for (const [who, d] of Object.entries(obj(doc?.players)).filter(([id]) => id !== self && counts(id)).sort((a, b) => (num(a[1]?.day) ?? 0) - (num(b[1]?.day) ?? 0) || a[0].localeCompare(b[0]))) {
    for (const [pid, p] of Object.entries(obj(d?.powers))) {
      const o = (out[pid] ||= { lost: {}, holdLost: {}, holdsTaken: {}, broken: null }), by = { id: who, name: d.name || "a traveler" };
      for (const [at, n] of Object.entries(obj(p.killed))) o.lost[at] = (o.lost[at] || 0) + Math.max(0, num(n) || 0);
      for (const [k, n] of Object.entries(obj(p.holdLost))) o.holdLost[k] = (o.holdLost[k] || 0) + Math.max(0, num(n) || 0);
      for (const k of Array.isArray(p.holdsTaken) ? p.holdsTaken : []) o.holdsTaken[k] ||= by;
      if (p.broken && !o.broken) o.broken = { ...by, ...(p.why ? { why: p.why } : {}) };
    }
  }
  return out;
}
/** ⛔ THE NEWS OF IT: what others have done that this save hasn't been told, as lines; `seen` is marked. The first time a save looks, it learns and isn't told. `powers` are the authored records,
 *  `hold(power, key)` a hold's name. Changes `ws.deedsSeen`. Pure but for that. */
export function deedNews(ws, others = {}, { powers = [], worldDay = null } = {}) {
  const first = !ws.deedsSeen, seen = new Set(Array.isArray(ws.deedsSeen) ? ws.deedsSeen : []), out = [];
  for (const [pid, o] of Object.entries(others)) {
    const p = powers.find(x => x?.id === pid); if (!p) continue;
    const name = p.name || pid, say = (key, n) => { if (seen.has(key)) return; seen.add(key); if (!first) out.push({ worldDay, tier: "event", section: "world", powerId: pid, ...n }); };
    if (o.broken) say(`${pid}|broken`, { text: `${o.broken.name} broke ${name}.${p.whenBroken ? ` ${p.whenBroken}` : ""}`, locationId: p.seat || null });
    for (const [key, by] of Object.entries(o.holdsTaken)) {
      const at = String(key).split("--")[1] || null, h = (p.holds || []).find(x => x?.at === at); say(`${pid}|${key}`, { text: `${by.name} took ${h?.name || "a hold"} from ${name}.`, locationId: at });
    }
  }
  ws.deedsSeen = [...seen].slice(-200);
  return out;
}
