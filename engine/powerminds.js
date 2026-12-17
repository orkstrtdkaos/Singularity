// powerminds.js — CCODE-1113 · A POWER'S MIND (Aevi's Q54, `po/SPEC_power_minds.md` session (a)). Erik, 12-17 14:58: "One valley: aim, why, plan, stances, missions
// and feasts are shared across the family. Growth, holds and standing stay each player's own."
//
// The world's powers took one verb a day off a wheel (SNG-634 C4). Now each also WANTS something: an aim, the reason for it, a plan in three to five steps, and how it
// stands toward the powers and people around it. A mind thinks at a season's turn and when something jolts it, on Haiku, and only for the powers reaching where a player
// is. On every other day the pass still takes one verb, seeded by the day, but leaning toward the plan's step (`verbForPass`).
//
// ⛔ ONE VALLEY. A mind is shared: it lives in `world/powers/valley.json` and is read from static fields and shared events only, never from one player's holds or standing.
//  Whoever's game finds a mind due claims it in the shared file first (P2, the way `claimTelling` does), so two games never think it at once.
// ⛔ GM-ONLY. The aim is like a claim's truth: what the power's people do shows it, and nothing ever states it to a player. Session (a) puts nothing in a telling.

import { smartClamp } from "./namematch.js";
import { seasonOfWorldDay } from "./worldtime.js";

export const POWER_MIND = { stepWeight: 0.6, planMin: 3, planMax: 5, joltsKept: 6, claimMs: 10 * 60 * 1000, perVisit: 2, words: 200 };
export const STANCES = ["ally", "enemy", "courting", "owing", "wary"];
export const MINDS_FILE = "world/powers/valley.json";
const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
const say = (s, n = POWER_MIND.words) => smartClamp(String(s || "").replace(/\s+/g, " ").trim(), n);
const iso = (t) => { const d = new Date(t); return Number.isFinite(+d) ? d.toISOString() : null; };

/** How it stands toward those around it, from its own fields: whom it answers to or is client of (owing), its rivals and whoever names it a rival (enemy), who opposes it
 *  (wary: these are people as often as powers, P10), and who courts it. Pure. */
export function seedStances(power, all = []) {
  const out = {}, set = (id, s) => { if (id && id !== power?.id && !out[id]) out[id] = s; };
  set(power?.answersTo?.power, "owing"); set(power?.clientOf?.power, "owing");
  for (const id of arr(power?.rivals)) set(id, "enemy");
  for (const q of arr(all)) if (arr(q?.rivals).includes(power?.id)) set(q.id, "enemy");
  for (const id of arr(power?.opposedBy)) set(id, "wary");
  for (const id of arr(power?.courtedBy)) set(id, "courting");
  return out;
}
/** Its mind as this game holds it, or the one its fields give before it has ever thought. Pure. */
export function mindOf(minds, power, all = []) {
  const m = minds?.[power?.id];
  return m && typeof m === "object" ? m : { stances: seedStances(power, all), plan: [], step: 0, aim: null, jolts: [] };
}
/** Puts a seeded mind beside every power named that has none. Changes `ws`; returns the minds. */
export function seedMinds(ws, powers = [], all = powers) {
  const minds = ws.powerMinds = ws.powerMinds && typeof ws.powerMinds === "object" ? ws.powerMinds : {};
  for (const p of arr(powers)) if (p?.id && !minds[p.id]) minds[p.id] = mindOf(null, p, all);
  return minds;
}

/** ⛔ A JOLT (§3): something that should make it think again before the season turns. A hold lost or taken, the power broken, a player's act for or against it. Written on
 *  this game's copy and carried to the shared file with the next push; the think reads them as what happened. Changes `ws`. */
export function joltMind(ws, powerId, why, { day = null, at = Date.now() } = {}) {
  if (!ws || !powerId || !why) return null;
  const minds = ws.powerMinds = ws.powerMinds && typeof ws.powerMinds === "object" ? ws.powerMinds : {};
  const m = minds[powerId] = minds[powerId] || { stances: {}, plan: [], step: 0, aim: null, jolts: [] };
  const j = { why: say(why, 160), day: Number.isFinite(Number(day)) ? Number(day) : null, at: iso(at) };
  if (arr(m.jolts).some(x => x.why === j.why && x.day === j.day)) return null;
  m.jolts = [...arr(m.jolts), j].slice(-POWER_MIND.joltsKept);
  return j;
}

/** Whether it should think now: it never has, the season has turned since it last did, or something jolted it since. Pure. */
export function dueToThink(mind, { season = null } = {}) {
  if (!mind) return false;
  if (!mind.aim || !mind.thought) return true;
  if (season && mind.season !== season) return true;
  const was = Date.parse(mind.thought.at || "") || 0;
  return arr(mind.jolts).some(j => (Date.parse(j.at || "") || 0) >= was);   // at the same moment as a think counts: the think was read before it
}
/** The season a shared mind thinks by: the world's day, so every game agrees (never one character's clock). Pure. */
export const mindSeason = (worldDay) => { try { return seasonOfWorldDay(worldDay); } catch { return null; } };

/** ⛔ P2: CLAIM BEFORE THINKING. Marks the ones this game will think, in the shared minds, unless another game claimed one within `claimMs`. Returns the ids this game holds
 *  now (empty when another holds them all), and changes `minds`. Pure but for that. */
export function claimThinks(minds, ids = [], { by = "", now = Date.now() } = {}) {
  const mine = [];
  for (const id of arr(ids)) {
    const m = minds[id] = minds[id] || { stances: {}, plan: [], step: 0, aim: null, jolts: [] }, c = m.claim;
    if (c && c.by !== by && now - (Date.parse(c.at || "") || 0) < POWER_MIND.claimMs) continue;
    m.claim = { by, at: iso(now) }; mine.push(id);
  }
  return mine;
}

/** ⛔ ONE VALLEY: two copies of the minds made one. A mind that thought later wins; the jolts are the union, the newest kept; a claim is the newer one, and a claim older
 *  than its grace is dropped. Pure. */
export function mergeMinds(a = {}, b = {}, { now = Date.now() } = {}) {
  const out = {};
  for (const id of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
    const x = a?.[id], y = b?.[id];
    if (!x || !y) { out[id] = { ...(x || y) }; continue; }
    const tx = Date.parse(x.thought?.at || "") || 0, ty = Date.parse(y.thought?.at || "") || 0, win = ty > tx ? y : x;
    const seen = new Map(); for (const j of [...arr(x.jolts), ...arr(y.jolts)]) seen.set(`${j.at}|${j.why}`, j);
    const jolts = [...seen.values()].sort((p, q) => (Date.parse(p.at || "") || 0) - (Date.parse(q.at || "") || 0)).slice(-POWER_MIND.joltsKept);
    const claims = [x.claim, y.claim].filter(c => c && now - (Date.parse(c.at || "") || 0) < POWER_MIND.claimMs).sort((p, q) => Date.parse(q.at) - Date.parse(p.at));
    out[id] = { ...win, jolts, ...(claims[0] ? { claim: claims[0] } : { claim: undefined }) };
    if (!out[id].claim) delete out[id].claim;
  }
  return out;
}

/** Who an id is, in words: a power's name, a person's, or the id made readable. */
const nameOf = (id, { all = [], npcs = {} } = {}) => all.find(p => p.id === id)?.name || npcs?.[id]?.name || String(id).replace(/^power_/, "").replace(/[_-]+/g, " ");

/** ⛔ THE THINK (§2, §3): what it is told is its own fields, the shared arcs, the season and what jolted it, and nothing from any one player's world. About 3,000
 *  characters in, a few hundred tokens out, on Haiku. Pure. */
export function thinkAsk(power, mind, { all = [], npcs = {}, arcs = [], season = null, locations = {} } = {}) {
  const n = (id) => nameOf(id, { all, npcs }), place = (id) => locations?.[id]?.name || n(id);
  const stances = Object.entries(mind?.stances || {}).map(([id, s]) => `- ${n(id)} [${id}]: ${s}`);
  const system = `You are the mind of ${power.name}, one power in a world, deciding what it is working toward now. You are not a narrator.
- Work only from what is written below. Never make up a place, a person or a power that isn't named here.
- Its aim follows from what it is, what it wants, its temper and whom it serves. Say why, honestly, even where the power isn't honest.
- A plan is ${POWER_MIND.planMin} to ${POWER_MIND.planMax} steps, in order, each a thing its people do, and each names ONE of its own verbs. Say which step it is on now.
- How it stands toward others: only toward the ones listed with an id, and only as ally, enemy, courting, owing or wary. Change a stance only for a reason written here.
- If one of the world's arcs below is what its aim serves, give that arc's id; otherwise null.
- Keep every answer short, plain words, at most 30 words each.
Reply with one JSON object and nothing else:
{"aim": "the one thing it is working toward now", "why": "the reason, in a line", "arc": "an arc id or null", "plan": [{"do": "a step", "verb": "one of its verbs"}], "step": 1, "stances": [{"id": "an id from the list", "stance": "ally, enemy, courting, owing or wary"}], "wantsFromYouNow": "what it would want from a traveler now, given its aim"}`;
  const user = [
    `THE POWER: ${power.name} [${power.id}], a ${String(power.kind || "power").replace(/_/g, " ")}, ${power.temper || "even"}-tempered. ${say(power.plainly, 300)}`,
    power.descriptionSeed ? say(power.descriptionSeed, 500) : null,
    `Its seat: ${place(power.seat)}. Its reach: ${arr(power.reach).map(place).join(", ") || "its seat"}. Its leader: ${n(power.leader)}.`,
    `Its verbs (what its people can do): ${arr(power.verbs).join(", ") || "none"}.`,
    power.wantsFromYou ? `What it wants from a traveler: ${say(power.wantsFromYou, 240)}` : null,
    power.offersYou ? `What it offers one: ${say(power.offersYou, 240)}` : null,
    power.answersTo?.power ? `It answers to ${n(power.answersTo.power)} (${power.answersTo.bond || "tribute"}).` : null,
    power.clientOf?.power ? `It is a client of ${n(power.clientOf.power)}.` : null,
    arr(power.feedsGM).length ? `What it feeds, unknowing or not: ${arr(power.feedsGM).map(f => `${String(f.sovereign).replace(/_/g, " ")}, through ${f.through}`).join("; ")}.` : null,
    arr(power.secretsGM).length ? `What it hides: ${arr(power.secretsGM).map(s => say(s, 220)).join(" ")}` : null,
    stances.length ? `HOW IT STANDS NOW:\n${stances.join("\n")}` : null,
    mind?.aim ? `WHAT IT WAS WORKING TOWARD: ${mind.aim} (step ${(Number(mind.step) || 0) + 1}: ${mind.plan?.[mind.step]?.do || "?"}).` : null,
    arr(mind?.jolts).length ? `WHAT HAS HAPPENED SINCE:\n${arr(mind.jolts).map(j => `- ${j.why}`).join("\n")}` : null,
    arcs.length ? `THE WORLD'S ARCS:\n${arcs.slice(0, 12).map(a => `- ${a.name} [${a.id}]: ${say(a.tendency, 160)}`).join("\n")}` : null,
    season ? `THE SEASON: ${String(season).replace(/-/g, " ")}.` : null,
    `What is ${power.name} working toward now?`,
  ].filter(Boolean).join("\n\n");
  return { system, user };
}

/** Its answer, held to what it may say: stances only toward ids it was shown and only in the five words, plan steps only with its own verbs (or none), an arc only if it is
 *  real. Null when there is no aim in it. Pure. */
export function readThink(raw, power, { known = [], arcs = [] } = {}) {
  const o = raw && typeof raw === "object" ? raw : null; if (!o) return null;
  const aim = say(o.aim), verbs = arr(power?.verbs), ids = new Set(known);
  if (!aim) return null;
  const plan = arr(o.plan).map(s => ({ do: say(typeof s === "string" ? s : s?.do, 140), verb: verbs.includes(String(s?.verb || "").trim().toLowerCase()) ? String(s.verb).trim().toLowerCase() : null })).filter(s => s.do).slice(0, POWER_MIND.planMax);
  const stances = {}; for (const s of arr(o.stances)) { const st = String(s?.stance || "").trim().toLowerCase(); if (ids.has(s?.id) && STANCES.includes(st)) stances[s.id] = st; }
  const arc = arcs.some(a => a.id === o.arc) ? o.arc : null;
  return { aim, why: say(o.why), arc, plan, step: Math.max(0, Math.min(plan.length - 1, Math.round(Number(o.step) || 1) - 1)), stances, wantsFromYouNow: say(o.wantsFromYouNow, 240) || say(power?.wantsFromYou, 240) };
}
/** The think kept: its new aim and plan, stances moved only where it said, its season, and when and by whom it thought; the claim is let go. Changes `minds`. */
export function keepThink(minds, power, read, { season = null, at = Date.now(), day = null, by = "", all = [] } = {}) {
  if (!read) return null;
  const was = minds[power.id] || mindOf(null, power, all);
  const m = minds[power.id] = { ...was, aim: read.aim, why: read.why, arc: read.arc, plan: read.plan, step: read.step, stances: { ...seedStances(power, all), ...(was.stances || {}), ...read.stances },
    wantsFromYouNow: read.wantsFromYouNow, season, thought: { at: iso(at), day, by } };
  delete m.claim;
  return m;
}

/** The verb its plan's step calls for, if the step names one of its verbs. Pure. */
export function stepVerb(mind, power) { const v = mind?.plan?.[Number(mind?.step) || 0]?.verb; return v && arr(power?.verbs).includes(v) ? v : null; }
/** A number from 0 to 1 that every game draws the same for one power on one day. Pure. */
export function dayDraw(id, day) { let h = 2166136261; for (const ch of `${id}|${Math.round(Number(day) || 0)}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h / 4294967296; }
