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
    const ms = new Map(); for (const mi of [...arr(x.missions), ...arr(y.missions)]) { const had = ms.get(mi.id); const touched = [...new Map([...arr(had?.touched), ...arr(mi.touched)].map(t => [t.by, t])).values()]; const keep = !had || (!had.outcome && mi.outcome) ? mi : had; ms.set(mi.id, touched.length ? { ...keep, touched } : keep); }   // CCODE-1117: a mission is one, and once settled it stays settled
    out[id] = { ...win, jolts, ...(ms.size ? { missions: [...ms.values()].sort((p, q) => (Number(p.leave) || 0) - (Number(q.leave) || 0)).slice(-MISSION.kept) } : {}), ...(claims[0] ? { claim: claims[0] } : { claim: undefined }) };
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
export function stepVerb(mind, power) { const v = mind?.plan?.[stepNow(mind)]?.verb; return v && arr(power?.verbs).includes(v) ? v : null; }   // CCODE-1117: the step its missions have reached
/** A number from 0 to 1 that every game draws the same for one power on one day. Pure. */
export function dayDraw(id, day) { let h = 2166136261; for (const ch of `${id}|${Math.round(Number(day) || 0)}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h / 4294967296; }

/* ═════ ⛔ CCODE-1117 (Aevi's Q54, session (b) part 1; `po/SPEC_power_minds.md` §4) — MISSIONS: THEIR BUSINESS ON THE ROADS. A plan's step whose verb sends people out
 *  makes a mission: a party (a share of the power's authored strength, so every game agrees), from its seat to a place, by the road (`routeBetween`, P9), leaving and
 *  arriving on world days. The world tick settles one that has arrived, the same way in every game (a draw seeded by the mission), and news of it travels with nearness.
 *  A mission done moves its power to the next step of its plan. Seeing one pass, and joining or hindering it, is part 2. ═════ */
export const MISSION = { share: 0.25, fewest: 3, most: 40, kept: 6, hold: 0.55 };
/** The verbs that send people out, and where they go: a foe's seat, or a place in its own reach. */
export const SENDS = { crusade: "foe", feud: "foe", raid: "foe", expand: "reach", patrol: "reach", tax: "reach", levy: "reach", toll: "reach", extort: "reach", protect: "reach", recruit: "reach", smuggle: "reach", quest: "reach" };
const headsIn = (power) => arr(power?.strength?.contingents).reduce((n, c) => n + (Number(c?.n) || 0), 0);
/** The step it is on, from its missions: one more than the last whose mission is done. Pure. */
export function stepNow(mind) { const done = arr(mind?.missions).filter(m => m.outcome === "done" && (!m.plan || m.plan === mind?.thought?.at)).map(m => Number(m.step)); return Math.min(Math.max(0, arr(mind?.plan).length - 1), Math.max(Number(mind?.step) || 0, done.length ? Math.max(...done) + 1 : 0)); }   // only this plan's missions count
/** A mission for its current step, if the step sends people and none is out for it. `route(from, to)` is the caller's road finder (`journey.routeBetween`), so this module
 *  imports nothing. Changes `minds`; returns the mission or null. */
export function planMission(minds, power, { all = [], worldDay = 0, route = null } = {}) {
  const m = minds?.[power?.id]; if (!m?.aim || typeof route !== "function") return null;
  const step = stepNow(m), verb = m.plan?.[step]?.verb, where = SENDS[verb]; if (!where || !power.seat) return null;
  if (arr(m.missions).some(x => x.step === step && (!x.plan || x.plan === m.thought?.at) && (!x.outcome || x.outcome === "done"))) return null;
  const foes = all.filter(q => q?.seat && q.id !== power.id && (m.stances?.[q.id] === "enemy" || arr(power.rivals).includes(q.id)));
  const pool = where === "foe" && foes.length ? foes.map(q => q.seat) : arr(power.reach).filter(id => id !== power.seat);
  if (!pool.length) return null;
  const to = pool[Math.floor(dayDraw(`${power.id}|${step}`, worldDay) * pool.length)], r = route(power.seat, to), way = r?.options?.[0];
  if (!way || !Number.isFinite(Number(way.days))) return null;
  const n = Math.max(MISSION.fewest, Math.min(MISSION.most, Math.round(headsIn(power) * MISSION.share) || MISSION.fewest)), what = arr(power.strength?.contingents)[0]?.what || "its people";
  const leave = Math.round(Number(worldDay) || 0) + 1, mission = { id: `m-${power.id}-${leave}`, powerId: power.id, plan: m.thought?.at || null, step, verb, does: m.plan[step].do, n, what: say(what, 80), from: power.seat, to,
    against: where === "foe" ? (foes.find(q => q.seat === to)?.id || null) : null, path: arr(way.path).length ? way.path : [power.seat, to], leave, arrive: leave + Math.max(1, Math.ceil(Number(way.days))) };
  m.missions = [...arr(m.missions), mission].slice(-MISSION.kept);
  return mission;
}
/** ⛔ A MISSION SETTLED, THE SAME IN EVERY GAME: once it has arrived, by its own strength against what holds the place (a foe's authored strength there, or nothing for
 *  its own ground), with a draw seeded by the mission. Done, failed, or back short. Changes `minds`; returns the missions settled. */
export function settleMissions(minds, { all = [], worldDay = 0 } = {}) {
  const out = [];
  for (const m of Object.values(minds || {})) for (const x of arr(m?.missions)) {
    if (x.outcome || Number(worldDay) < Number(x.arrive)) continue;
    const foe = x.against ? all.find(q => q.id === x.against) : null, hold = foe ? Math.max(1, headsIn(foe)) : 0, odds = touchedOdds(x, hold ? x.n / (x.n + hold * MISSION.hold) : 0.9);   // CCODE-1118: and what a player did about it
    const d = dayDraw(x.id, x.arrive); x.outcome = d < odds ? "done" : d < odds + (1 - odds) / 2 ? "short" : "failed"; x.settled = Number(worldDay);
    out.push(x);
  }
  return out;
}
/** The news of one, as a person near it would hear it, and who had a hand in it (CCODE-1118). Pure. */
export function missionNews(x, { all = [], locations = {} } = {}) {
  const p = all.find(q => q.id === x.powerId), who = p?.name || "A power", to = locations?.[x.to]?.name || String(x.to).replace(/_/g, " ");
  const did = x.outcome === "done" ? `did what they went for: ${x.does}` : x.outcome === "short" ? `came back short of what they went for (${x.does})` : `failed at what they went for (${x.does})`;
  const HAND = { misdirect: "sent them the wrong way", hinder: "stood in their way", join: "rode with them", help: "helped them on", trade: "traded with them" };
  const by = arr(x.touched).filter(t => HAND[t.did]).map(t => `${t.by} ${HAND[t.did]}`);
  return { text: `${x.n} of ${who}'s ${x.what} went to ${to}${by.length ? `, after ${by.join(" and ")},` : ""} and ${did}.`, section: "world", powerId: x.powerId, locationId: locations?.[x.to] ? x.to : null };
}

/* ═════ ⛔ CCODE-1118 (Aevi's Q54, session (b) part 2; spec §4, CCode's point 2, Fable's P3) — SEEN ON THE ROAD, AND THE PLAYER IN IT. A mission is somewhere on its road
 *  each day it is out. Where it is today is where the character is, it is on their plot board as a point ("a power moving here") and the telling gets it in PASSING
 *  THROUGH: seen, not told. Whatever the character does about it (joins, helps, hinders, misdirects, trades, lets it pass) is written on the mission, shifts how it
 *  settles, and jolts the power's mind; the news of it says who. ═════ */
export const TOUCH = { join: 0.25, help: 0.2, trade: 0.05, pass: 0, hinder: -0.3, misdirect: -0.35 };
/** Where a mission is on a world day: the place along its road for the share of the way it has come; null when it isn't out that day. Pure. */
export function missionPlace(x, worldDay) {
  const d = Number(worldDay), a = Number(x?.leave), b = Number(x?.arrive), path = arr(x?.path);
  if (!path.length || x?.outcome || !(d >= a && d <= b)) return null;
  return path[Math.min(path.length - 1, Math.max(0, Math.round(((d - a) / Math.max(1, b - a)) * (path.length - 1))))];
}
/** The missions out today at a place. Pure. */
export function missionsAt(minds, { locationId = null, worldDay = 0 } = {}) {
  if (!locationId) return [];
  return Object.values(minds || {}).flatMap(m => arr(m?.missions)).filter(x => missionPlace(x, worldDay) === locationId);
}
/** One mission as somebody here would see it. Pure. */
export function missionSeen(x, { all = [], locations = {} } = {}) {
  const who = all.find(q => q.id === x.powerId)?.name || "a power", to = locations?.[x.to]?.name || String(x.to).replace(/_/g, " ");
  return `${x.n} of ${who}'s ${x.what}, on the road toward ${to}, about their business (${x.does}).`;
}
/** ⛔ PASSING THROUGH, for the telling (spec §4): what a person here would see or hear of each, and the op that records what the character does about it. Null when
 *  nothing is passing. Pure. */
export function passingForGM(here = [], { all = [], locations = {}, you = "the character" } = {}) {
  if (!here.length) return null;
  return `${here.map(x => `- ${missionSeen(x, { all, locations })} [${x.id}]`).join("\n")}
Show them as a person here would see or hear them, never what they are working toward. ${you} may join them, help (a direction, a name, a lie), hinder them, misdirect them, trade with them, or let them pass. When ${you} does any of it, emit "missionOps": [{"id": "the mission's id", "did": "join, help, hinder, misdirect, trade or pass", "how": "what ${you} did, in a few words"}].`;
}
/** What the character did about a mission, written on it (one touch for each of them, the last word kept). Changes `minds`; returns `{ mission, power }` or null. */
export function touchMission(minds, id, { by = "", did = "", how = "", day = null } = {}) {
  const verb = String(did || "").toLowerCase().trim(); if (!(verb in TOUCH)) return null;
  for (const m of Object.values(minds || {})) {
    const x = arr(m?.missions).find(y => y.id === id); if (!x || x.outcome) continue;
    x.touched = [...arr(x.touched).filter(t => t.by !== by), { by, did: verb, how: say(how, 120), day }];
    return { mission: x, powerId: x.powerId };
  }
  return null;
}
/** How far the touches move its odds, between a twentieth and nineteen in twenty. Pure. */
export const touchedOdds = (x, odds) => Math.max(0.05, Math.min(0.95, odds + arr(x?.touched).reduce((s, t) => s + (TOUCH[t.did] || 0), 0)));
