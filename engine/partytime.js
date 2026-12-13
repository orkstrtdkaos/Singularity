// partytime.js — one time and one place for a shared scene (CCODE-771).
//
// ⛔ ERIK 2026-12-12: "We have to unify the time and place when people's stories meet. given that you can be on different clocks this
// probably needs to happen upon joining the other person's shared game and show you what time effects it would have on yours. after that,
// yes, use the leaders clock and location."
//
// ⚑ LIVE, the same afternoon (F109): Vell read Day 5, dawn, on the terrace; Halvard read Day 1, evening, in the reading room; and each was
// told the other stood beside them.
//
// ⛑ WHAT IS SHARED IS THE HOUR, THE PASSING OF HOURS, AND THE PLACE. "Day 5" is the days one character has been on the road (SYSTEM_SPEC §10:
// "display flavour only, never a reconciliation key"), so two day numbers are never compared and nobody's is rewritten: every fact, job and
// wound on a save is dated by it. The joiner's clock runs FORWARD to the party's hour. The one step back is small (`STEP_BACK_HOURS`):
// someone who is an hour ahead of the party does not lose twenty-three to catch it.
//
// ⛑ THE PARTY'S HOUR IS DERIVED, the way the shared pool is (Aevi, 2026-09-05: "a ledger, never a counter"): the hour the scene opened on,
// plus every member's own running total. A total that arrives twice is the same total, so a write the server took and the reply that got
// lost cannot pass an hour twice, and no order of arrival matters.
import { getTimeSettings, readClock, phaseOf } from "./worldtime.js";
import { leaderOf } from "./party.js";
import { dueJobs } from "./jobstate.js";
import { smartClamp } from "./namematch.js";

const num = (v, d = 0) => (Number.isFinite(Number(v)) && v !== null ? Number(v) : d);
const r2 = (x) => Math.round(x * 100) / 100;
const sum = (o) => Object.values(o || {}).reduce((a, v) => a + Math.max(0, num(v)), 0);

/** A joiner at most this far ahead of the party is set back to its hour; further than that, time runs on to it. */
export const STEP_BACK_HOURS = 3;
/** The most one telling may pass for the party when the one it is told to does not lead it. A night or a road is the leader's to take. */
export const FOLLOWER_HOURS = 3;

/** A character's clock as one number of hours. Day 1, midnight, is 24. */
export function clockHours(clock, settings = getTimeSettings()) {
  if (settings.mode === "real") { const c = readClock(clock, settings); return c.day * 24 + c.hour; }
  return r2(num(clock?.day, 1) * 24 + num(clock?.hour) + num(clock?.part));
}

function setClock(clock, total) {
  const t = Math.max(0, r2(total)), part = r2(t - Math.floor(t));
  clock.day = Math.floor(t / 24); clock.hour = Math.floor(t % 24);
  if (part > 0 && part < 1) clock.part = part; else delete clock.part;
  clock.realAnchor = null;   // a player on real time is anchored again from here
}

/** PURE. The party's hour, or null for a scene opened before it kept one. */
export function partyHours(scene) {
  const t = scene?.time;
  return t && Number.isFinite(t.start) ? r2(t.start + sum(t.spent)) : null;
}
export function partyPhase(scene) { const h = partyHours(scene); return h == null ? null : phaseOf(Math.floor(h % 24)); }
const othersSpent = (scene, id) => r2(Object.entries(scene?.time?.spent || {}).reduce((a, [k, v]) => a + (k === id ? 0 : Math.max(0, num(v))), 0));

/** PURE. The scene starts keeping time, from the leader's hour. A scene that keeps it already is returned as it is. */
export function openPartyTime(scene, startHours, place = null) {
  if (!scene || partyHours(scene) != null || !Number.isFinite(startHours)) return scene;
  return { ...scene, time: { start: r2(startHours), spent: {}, rests: {} }, ...(place ? { place: cleanPlace(place) } : {}) };
}

/** PURE. The hours between a clock and the party's: forward, or a small step back. */
export function hoursToMeet(clock, theirs) {
  const mine = clockHours(clock), gap = r2((((theirs - mine) % 24) + 24) % 24), back = r2(24 - gap);
  return gap > 0 && back <= STEP_BACK_HOURS && mine - back >= 24 ? -back : gap;
}

const dayAndPhase = (hours) => ({ day: Math.floor(hours / 24), phase: phaseOf(Math.floor(hours % 24)) });
export const hoursWords = (h) => { const n = Math.max(1, Math.round(Math.abs(h))); return n === 1 ? "an hour" : n < 48 ? `${n} hours` : `${Math.round(n / 24)} days`; };

/** PURE. What joining would do to this character: the hours, the place, and who comes home in them. `theirs` is the party's hour. */
export function meetingPlan(character, { theirs, place = null, here = {} }) {
  const mine = clockHours(character.clock), shift = hoursToMeet(character.clock, theirs);
  const moves = !!place?.locationId && (place.locationId !== here.locationId || (place.room || null) !== (here.room || null));
  return { shift, from: dayAndPhase(mine), to: dayAndPhase(mine + shift), moves,
    home: shift > 0 ? dueJobs(character, mine + shift).filter(e => num(e.backAtHours) > mine).map(e => e.job?.label || "a job") : [],
    changes: moves || Math.abs(shift) >= 1 };
}

/** PURE. The same, in lines a player reads before saying yes. */
export function meetingWords(plan, leader) {
  const out = [];
  if (plan.shift >= 1) out.push(`${hoursWords(plan.shift)[0].toUpperCase()}${hoursWords(plan.shift).slice(1)} ${Math.round(plan.shift) === 1 ? "passes" : "pass"} for you.${plan.shift >= 6 ? " You don't sleep in that time." : ""}`);
  if (plan.shift <= -1) out.push(`Your clock goes back ${hoursWords(plan.shift)}, to match ${leader}'s.`);
  for (const j of plan.home) out.push(`Your people finish “${j}” and come home in that time.`);
  if (plan.changes) out.push("The scene you are in now ends.");
  out.push(`Your day number stays your own: it counts your days on the road, so it won't match ${leader}'s.`);
  return out;
}

/** The mark a save keeps: what has passed for me in this scene, and how much of everyone else's I have already lived. */
export function markPartyTime(character, scene) {
  const t = scene.time || {};
  character.partyTime = { sceneId: scene.sceneId, ...(t.id ? { clock: t.id } : {}), own: clockHours(character.clock), spent: num(t.spent?.[character.id]), others: othersSpent(scene, character.id), met: metSpent(scene), rests: { ...(t.rests || {}) } };
  return character.partyTime;
}
/** CCODE-792: a party that has split up keeps a clock for each group (`time.id`), and a mark against one says nothing of another. */
export const sameClock = (character, scene) => (character?.partyTime?.clock || null) === (scene?.time?.id || null);
export const keepsPartyTime = (character, scene) => !!scene?.sceneId && character?.partyTime?.sceneId === scene.sceneId && sameClock(character, scene) && partyHours(scene) != null;
/** The hours that ran on for a group when later ones came to it (`strands.js`). */
const metSpent = (scene) => r2(Object.entries(scene?.time?.spent || {}).reduce((a, [k, v]) => a + (k.startsWith("met:") ? Math.max(0, num(v)) : 0), 0));

/** Join the party's hour: the clock moves by what `hoursToMeet` says, and the mark is set. Returns the hours. */
export function meetPartyTime(character, scene) {
  const shift = hoursToMeet(character.clock, partyHours(scene));
  if (shift) setClock(character.clock, clockHours(character.clock) + shift);
  markPartyTime(character, scene);
  return shift;
}

/** The leader's own game sees a scene that keeps time and that it has no mark in (it was opened from the leader's save, by somebody who joined).
 *  What the others have passed since then is lived; what the leader has passed since then is passed on. The nearer of the two is the true one. */
export function leadPartyTime(character, scene) {
  const ahead = r2((((clockHours(character.clock) - partyHours(scene)) % 24) + 24) % 24);
  if (ahead > 12) setClock(character.clock, clockHours(character.clock) + 24 - ahead);
  const m = markPartyTime(character, scene);
  if (ahead <= 12) m.spent = r2(m.spent + ahead);
  return m;
}

/** ⛔ READ OFF THE CLOCK, never off the code that moved it: a beat, a night, a road, a job you went on yourself and the days you lay beaten all
 *  move the same clock, and a list of them kept by hand is the list that goes stale. ⚠️ A player on real time adds nothing: their clock runs
 *  whether or not they play, and it is not the party's. */
export function countHours(character, settings = getTimeSettings()) {
  const m = character?.partyTime;
  if (!m) return 0;
  const now = clockHours(character.clock, settings), passed = settings.mode === "real" ? 0 : Math.max(0, r2(now - m.own));
  m.own = now; m.spent = r2(m.spent + passed);
  return passed;
}
export function countRest(character, kind) { const m = character?.partyTime; if (m) m.rests = { ...m.rests, [kind]: num(m.rests?.[kind]) + 1 }; }

const PLACE_FIELDS = ["id", "name", "regionId", "parentId", "descriptionSeed", "appearance", "tags", "connections", "dangerLevel", "worldPos", "waygate"];
/** ⛑ A place this game made up is on one save only, so it travels with the scene: name, look and ground, and nothing of its history. */
export function cleanPlace(p) {
  const rec = p.record && typeof p.record === "object" ? Object.fromEntries(PLACE_FIELDS.filter(k => p.record[k] != null).map(k => [k,
    k === "descriptionSeed" || k === "appearance" ? smartClamp(String(p.record[k]), 600) : p.record[k]])) : null;
  return { locationId: String(p.locationId), name: String(p.name || "").slice(0, 80), room: p.room ? String(p.room).slice(0, 80) : null,
    communityId: p.communityId || null, settlementId: p.settlementId || null, ...(rec ? { record: rec } : {}) };
}

/** What I have to tell the scene, as it stands now: a copy, so a write that lands later says what was true when it was sent. */
export function partyReport(character, place) {
  const m = character?.partyTime;
  return m ? { id: character.id, sceneId: m.sceneId, ...(m.clock ? { clock: m.clock } : {}), spent: m.spent, rests: { ...m.rests }, place: place ? cleanPlace(place) : null } : null;
}

/** PURE and idempotent. A total only ever grows. ⛔ The place and the rests are the leader's, and who leads is read from the scene being
 *  written, not from the one this client last saw. */
export function applyPartyReport(scene, report) {
  if (!report || scene?.sceneId !== report.sceneId || (report.clock || null) !== (scene.time?.id || null) || partyHours(scene) == null) return scene;
  const t = scene.time, leads = leaderOf(scene) === report.id;
  const time = { ...t, spent: { ...t.spent, [report.id]: Math.max(num(t.spent?.[report.id]), report.spent) }, rests: { ...t.rests } };
  if (leads) for (const [k, n] of Object.entries(report.rests)) time.rests[k] = Math.max(num(time.rests[k]), num(n));
  const p = leads ? report.place : null;
  return { ...scene, time, ...(p ? { place: p, locationId: p.locationId, communityId: p.communityId, settlementId: p.settlementId } : {}) };
}
/** PURE. Would this report tell the scene anything new? */
export function reportIsNews(scene, report) {
  const next = applyPartyReport(scene, report), key = (s) => JSON.stringify([num(s.time.spent?.[report.id]), s.time.rests || {}, s.place || null]);
  return next !== scene && key(next) !== key(scene);
}

/** PURE. What the others' turns have passed since I last looked, the rests the leader called, and where the leader has the party. */
export function partyAhead(character, scene) {
  if (!keepsPartyTime(character, scene)) return null;
  const m = character.partyTime, leads = leaderOf(scene) === character.id, n = (k) => (leads ? 0 : Math.max(0, num(scene.time.rests?.[k]) - num(m.rests?.[k])));
  return { hours: Math.max(0, r2(othersSpent(scene, character.id) - m.others)), met: Math.max(0, r2(metSpent(scene) - num(m.met))), slept: n("sleep"), breathers: n("breather"), place: !leads && scene.place?.locationId ? scene.place : null };
}
/** Live the hours the others' turns passed. My own since the last look are counted first, so they stay mine. */
export function followHours(character, scene) {
  const ahead = partyAhead(character, scene);
  if (!ahead) return 0;
  countHours(character);
  if (ahead.hours) setClock(character.clock, clockHours(character.clock) + ahead.hours);
  const m = character.partyTime;
  m.own = clockHours(character.clock); m.others = othersSpent(scene, character.id); m.met = metSpent(scene);
  if (leaderOf(scene) !== character.id) m.rests = { ...(scene.time.rests || {}) };
  return ahead.hours;
}

/** PURE. A name short enough to say twice in a sentence: "Vell", and "The Unlanded" whole. */
export const shortName = (n) => { const w = String(n || "").trim().split(/\s+/); return !w[0] || /^(the|a|an)$/i.test(w[0]) ? String(n || "").trim() : w[0]; };

export const placeWords = (p) => [p?.room, p?.name].filter((x, i, a) => x && a.indexOf(x) === i).join(", ");

/** The party's hour and place, for the GM of any one member. */
export function partyTimeForGM(scene, myCharacterId) {
  const phase = partyPhase(scene), lead = leaderOf(scene);
  if (!phase || (scene.party || []).length < 2) return null;
  const name = (id) => scene.party.find(m => m.characterId === id)?.name || "the leader", leader = name(lead), me = name(myCharacterId);
  const where = placeWords(scene.place);
  return `⛔ ONE TIME AND ONE PLACE. ${leader} leads, and the party's hour and place are ${leader}'s: ${phase}${where ? `, at ${where}` : ""}. ${scene.strand ? "Everyone who is with them is there" : "Everyone in the party is there"}, at that hour. A day number is one person's own count of their days on the road: never compare two of them, and never call one wrong.\n`
    + (lead === myCharacterId
      ? `Where ${me} goes, the party goes, and the hours you pass in "timeOps" pass for all of them.`
      : `${me} does not lead. Do not move ${me} to another place ("moveTo"), and do not pass a night or a long wait: if ${me} wants either, let them say so, and leave it to ${leader}. The short time this beat takes passes for everyone.`);
}
