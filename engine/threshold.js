// engine/threshold.js — a death that is real (CCODE-1155).
//
// ⛔ ERIK, 2026-12-18: "death. We need it to be real. thoughts on your first death at the threshold, and the first sink level being something you can
// immediately see if those near you can save you, or if they come for you? this would need to use character time, not world time... then the player is
// told to play a different character or make a new one until the world clock and the questing get them resurrected... a real life penalty of your
// character being dead for a time... hours at level 2 days after that... until something mythical happens if you're sealed." And on Aevi's shape of it
// (po/DESIGN_encounters_orchestrator_death_20261218.md, Part 3): "on the death shape.. yes."
//
// THE SHAPE:
//   1. THE THRESHOLD, AT ONCE. Whoever is beside you tries, one after another, with what they have: a draught out of your pack, a craft that mends, or
//      their bare hands. Each one's chance is shown and each one's roll. One who makes it holds you, and you did not die.
//   2. UNDER. If nobody holds you, you go into the near dark (the deep dark, when your body is lost), and you are out of play for real hours, or days.
//   3. THEY COME. Those who would come for you (the panel's own list) set out at once. They arrive after hours in the near dark and days in the deep,
//      longer the further off they were, and they roll at the panel's odds. A failed reach sinks you; failed at the deep dark, you are sealed.
//   4. Nobody at all? An Ashwarden walks for the ones nobody comes for, slower, and at a stranger's odds.
//
// ⛔ THE NUMBER SHOWN IS THE NUMBER ROLLED, and every game that reads a fall works out the same course of it: the dice are seeded from the fall itself, so
// nothing has to be settled by whoever happens to look first, and closing the game changes nothing. ⚠️ PURE. No clock, no storage: `now` is handed in.

import { retrievalOdds, reachOf, bondRungs, DEATH_DEPTH_NAMES, savesTheDying, healsEnough, resolveRetrieval, deathDepth } from "./death.js";

const num = (v, d = 0) => (v == null || v === "" || !Number.isFinite(Number(v)) ? d : Number(v));
const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
const HOUR = 3600000;
/** Is death the real one? `rules.death.real`: "off" is the game before this. */
export const realDeath = (rules = {}) => String(rules?.death?.real || "on") !== "off";
/** The same number from the same words, in every game: 1 to 100. Pure. */
export function seededRoll(words) { let h = 2166136261; for (const ch of String(words)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } h ^= h >>> 15; h = Math.imul(h, 2246822507) >>> 0; h ^= h >>> 13; h = Math.imul(h, 3266489909) >>> 0; h ^= h >>> 16; return (h >>> 0) % 100 + 1; }
const list = (names) => { const a = arr(names); return a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`; };

/* ═════ 1 · THE THRESHOLD ═════ */
/** How badly they were hurt: a share of their own full health (`rules.death.lastGiftWound`), as Last Gift weighs it. */
export const woundOf = (character, rules = {}) => Math.max(1, Math.round(num(character?.maxHealth, 0) * num(rules?.death?.lastGiftWound, 0.1)));
/** The draught in a pack that would serve best against a wound: the smallest that is enough, else the strongest. Pure. */
export function bestDraught(inventory = [], wound = 1) {
  const all = arr(inventory).filter(it => savesTheDying(it) && num(it.qty, 1) > 0).sort((a, b) => num(a.effects?.health) - num(b.effects?.health));
  return all.find(it => healsEnough(it, wound).ok) || all[all.length - 1] || null;
}
/** ⛔ ONE PERSON'S CHANCE OF HOLDING YOU AT THE THRESHOLD, with what they have. The odds of reaching into the dark are a different thing (`retrievalOdds`), and they were too kind here: measured on four
 *  of the family's characters, two or three friends beside them held them 93 to 100 times in 100, after the going-down table had already halved the death for the same friends. Pure. */
export function handsChance({ rank = 1, bond = 0, pledged = false, mends = false } = {}, rules = {}) {
  const c = { mends: 60, hands: 25, perRank: 5, perBondRung: 5, pledged: 5, floor: 5, ceiling: 80, ...(rules?.death?.threshold || {}) };
  const pct = num(mends ? c.mends : c.hands) + (Math.min(3, Math.max(1, num(rank, 1))) - 1) * num(c.perRank) + bondRungs(bond, rules) * num(c.perBondRung) + (pledged ? num(c.pledged) : 0);
  return Math.max(num(c.floor, 5), Math.min(num(c.ceiling, 80), Math.round(pct)));
}
/** WHO TRIES, IN ORDER, AND AT WHAT CHANCE: the best first, and each after it at less (`thins`), because the thread thins. `beside`: `[{ id, name, rank, bond, pledged, mends }]`, who was there and is
 *  still standing. If you carry a draught that heals, the steadiest hand can put it to your lips: all but sure when it heals enough for the wound, and less by as much as it falls short. Nobody
 *  can reach a body that was carried off. Pure. → `[{ id, name, how, pct, item? }]` */
export function thresholdTries(character, beside = [], { rules = {}, bodyStatus = "intact" } = {}) {
  if (bodyStatus !== "intact") return [];
  const c = { thins: 15, floor: 5, draught: 95, ...(rules?.death?.threshold || {}) }, wound = woundOf(character, rules), draught = bestDraught(character?.inventory, wound);
  const rows = arr(beside).map(b => ({ id: b.id, name: b.name || b.id, pct: handsChance(b, rules), how: b.mends ? "mends" : "hands" })).sort((a, b) => b.pct - a.pct);
  if (draught && rows.length) { const h = healsEnough(draught, wound); rows.push({ id: rows[0].id, name: rows[0].name, how: "draught", item: draught.customName || draught.name, pct: h.ok ? num(c.draught, 95) : Math.round(num(c.draught, 95) * h.heals / wound) }); }
  return rows.sort((a, b) => b.pct - a.pct).map((r, i) => ({ ...r, pct: Math.max(num(c.floor, 5), r.pct - i * num(c.thins, 15)) }));
}
/** Plays it. `rng` is handed in. → `{ held, by, how, tries: [{ …, rolled, made }] }`. Pure. */
export function playThreshold(tries = [], { rng = Math.random } = {}) {
  const out = [];
  for (const t of tries) {
    const rolled = Math.floor(rng() * 100) + 1, made = rolled <= t.pct; out.push({ ...t, rolled, made });
    if (made) return { held: true, by: t.name, byId: t.id, how: t.how, item: t.item || null, tries: out };
  }
  return { held: false, by: null, how: null, tries: out };
}
/** What the threshold did, on the character: held, they live, barely, and owe it; not held, they are under from `now`. The draught is used either way. Changes `character`. */
export function settleThreshold(character, play, { now, day = null, rules = {} } = {}) {
  const drunk = arr(play?.tries).find(t => t.how === "draught");
  if (drunk) { const i = arr(character.inventory).findIndex(it => (it.customName || it.name) === drunk.item); if (i >= 0) { const it = character.inventory[i]; if (num(it.qty, 1) > 1) it.qty = num(it.qty, 1) - 1; else character.inventory.splice(i, 1); } }
  const kept = arr(play?.tries).map(({ id, name, how, item, pct, rolled, made }) => ({ ...(id ? { id } : {}), name, how, ...(item ? { item } : {}), pct, rolled, made }));
  if (play?.held) {
    character.status = "active"; character.health = Math.max(1, Math.round(num(character.maxHealth, 10) * 0.1));
    character.deathAverted = { day, by: play.by, act: play.how, item: play.item || null, cause: character.deathState?.cause || null, tries: kept };
    delete character.deathState; delete character.fateBy;
    owe(character, [{ id: play.byId, name: play.by }], { day, how: "held you at the threshold" });
    return { held: true };
  }
  const lost = character.deathState?.bodyStatus === "lost" || character.deathState?.bodyStatus === "unmade";
  character.deathState = { ...(character.deathState || {}), under: lost ? 2 : 1, fellAt: now, tries: kept };
  return { held: false, depth: character.deathState.under };
}
const HOW = { draught: (t) => `puts your ${t.item} to your lips`, mends: () => "works over you with a craft that mends", hands: () => "has only their hands, and your name" };
/** One try, in words for the page. */
export const trySaid = (t) => `${t.name} ${HOW[t.how]?.(t) || "tries"}. ${t.pct}%${t.rolled != null ? `, rolled ${t.rolled}: ${t.made ? "it holds" : "it doesn't hold"}.` : "."}`;

/* ═════ 2 · UNDER, AND WHO COMES ═════ */
const SPANS = { near: { least: 3, perDay: 1, most: 12 }, deep: { least: 24, perDay: 6, most: 96 } };
/** Real hours before somebody `days` of road away reaches one who is at `depth`. Hours in the near dark, days in the deep. Pure. */
export function hoursToReach(depth, days = 0, rules = {}) {
  const s = { ...SPANS[depth >= 2 ? "deep" : "near"], ...(rules?.death?.away?.[depth >= 2 ? "deep" : "near"] || {}) };
  return Math.min(num(s.most, 12), num(s.least, 3) + Math.max(0, num(days, 0)) * num(s.perDay, 1));
}
/** THE PARTY THAT GOES: up to three of those who would come, pledged first and then the closest, whose best craft and closest tie together reach that deep. Nobody is left out for falling short
 *  alone: they gather. → `{ ids, names, rank, bond, pledged, days, pct, stranger? }`, or the Ashwarden who walks for the ones nobody comes for, or null. Pure. */
export function partyFor(fall, depth, rules = {}) {
  const would = whoWould(fall); if (would.length) { const p = goersOf(would, depth, rules); if (p) return p; }
  return strangerFor(depth, rules, fall?.walker);
}
const PROBE = (depth) => ({ status: "dead", deathState: { diedDay: 0, bodyStatus: "intact", depthOverride: depth } });
/** Those who would come, pledged first and then the closest. */
const whoWould = (fall) => arr(fall?.comers).filter(c => c.pledged || c.would).sort((a, b) => (b.pledged ? 1 : 0) - (a.pledged ? 1 : 0) || num(b.bond) - num(a.bond) || num(b.rank) - num(a.rank));
/** Several, reaching together: the best craft and the closest tie among them. `guide`: somebody they fetched, who knows the way. Null when even together they can't reach that deep. */
function teamOf(people, depth, rules = {}, guide = null) {
  const rank = Math.max(...people.map(p => num(p.rank, 1)), num(guide?.rank, 1)), bond = Math.max(...people.map(p => num(p.bond))), pledged = people.some(p => p.pledged);
  const o = retrievalOdds(PROBE(depth), { rank, bond, pledged, rules, currentDay: 0 });
  return o.pct ? { ids: people.map(p => p.id), names: people.map(p => p.name), rank, bond, pledged, days: Math.max(...people.map(p => num(p.days))), pct: o.pct } : null;
}
function goersOf(would, depth, rules) {
  const first = would.slice(0, 3), able = would.reduce((a, b) => (num(b.rank, 1) > num(a.rank, 1) ? b : a)); return teamOf(first.includes(able) ? first : [...first.slice(0, 2), able], depth, rules);
}
/** The walker before they have a name: nobody in particular. */
export const NOBODY = "an Ashwarden";
/** The Ashwarden who walks for the ones nobody comes for. */
function strangerFor(depth, rules, walker = null) {
  const w = { rank: 3, hours: 72, ...(rules?.death?.away?.ashwarden || {}) }; if (!(num(w.hours) > 0)) return null;
  const rank = Math.max(num(w.rank, 3), depth + 1), o = retrievalOdds(PROBE(depth), { rank, bond: 0, rules, currentDay: 0 });
  return o.pct ? { ids: walker?.id ? [walker.id] : [], names: [walker?.name || NOBODY], rank, bond: 0, pledged: false, days: 0, hours: num(w.hours), pct: o.pct, stranger: true } : null;
}
/* ⛔ CCODE-1167 (one list §8 (c) and (e); Erik, 12-17: "they have minds now") — WHERE EACH OF THEM HAS SAID WHAT THEY DO (`comers.js`), the course is made of it: those who go, now; those who went for somebody who knows the
 * way, later and with a better chance; a name held, so that a first failure doesn't sink you; the body kept; and a foe at the body, who closes the way behind you by one step. A fall with no minds on it runs as it did. */
const FETCH = { near: 6, deep: 24, rank: 3 }, FOE = { base: 30, perRank: 10, gathered: 15, kept: 25, floor: 5, ceiling: 60, least: 8, perDay: 2, most: 36, gathers: 8 };
const mindful = (fall) => arr(fall?.comers).some(c => c.mind);
/** What somebody does at this point of it: at the death, and once those who went have failed. */
const doing = (c, stage) => (!c.mind ? "go" : stage ? c.mind.then || "go" : c.mind.does);
/** Who they fetch: somebody near who knows the way; else the one Ashwarden who walks, by name once they have one (`fall.walker`, CCODE-1175). The odds and the hours are the same whoever it is. */
const guideOf = (fall, rules) => fall?.guide || { id: fall?.walker?.id || null, name: fall?.walker?.name || NOBODY, rank: num(rules?.death?.away?.fetch?.rank, FETCH.rank), days: 1 };
/** Who is on the way, the first to arrive first. Pure. */
function setOut(fall, depth, stage, t, rules) {
  const would = whoWould(fall), go = would.filter(c => doing(c, stage) === "go"), fetch = would.filter(c => doing(c, stage) === "gather"), out = [], deep = depth >= 2 ? "deep" : "near", span = SPANS[deep];
  const first = go.length ? goersOf(go, depth, rules) : null; if (first) out.push({ ...first, people: go.filter(c => first.ids.includes(c.id)), sets: t, arrives: t + hoursToReach(depth, first.days, rules) * HOUR });
  const late = (first ? fetch : [...fetch, ...go]).slice(0, 3);   // somebody who can't reach that deep alone goes for help too
  if (late.length) { const guide = guideOf(fall, rules), p = teamOf(late, depth, rules, guide), f = { ...FETCH, ...(rules?.death?.away?.fetch || {}) };
    if (p) out.push({ ...p, names: [...p.names, guide.name], ids: [...p.ids, guide.id || null], guide: guide.name, people: late, with: guide, sets: t, arrives: t + (hoursToReach(depth, p.days, rules) + num(deep === "deep" ? f.deep : f.near) + num(guide.days) * num(rules?.death?.away?.[deep]?.perDay, span.perDay)) * HOUR }); }
  if (!out.length) { const s = strangerFor(depth, rules, fall?.walker); if (s) out.push({ ...s, sets: t, arrives: t + s.hours * HOUR }); }
  return out.sort((a, b) => a.arrives - b.arrives);
}
/** Whoever is on the way while it gets worse: they go on down, at that depth's odds, and it takes them at least half a deep day more. Null when they can't. */
function goingOn(p, depth, t, rules) {
  if (p.stranger) { const s = strangerFor(depth, rules); return s ? { ...p, pct: s.pct, rank: s.rank } : null; }
  const q = teamOf(p.people, depth, rules, p.with || null); return q ? { ...p, pct: q.pct, arrives: Math.max(p.arrives, depth >= 2 ? t + 12 * HOUR : p.arrives) } : null;
}
/** The foes who come for the body, each once, the first first: `[{ id, name, gathered, rank, arrives }]`. Nobody can close the way behind somebody whose body is lost. Pure. */
export function foesComing(fall, rules = {}) {
  if (!mindful(fall) || (fall.body && fall.body !== "intact")) return []; const c = { ...FOE, ...(rules?.death?.foe || {}) }, t = num(fall.fellAt);
  return arr(fall.foes).filter(f => ["seal", "gather"].includes(f.mind?.does)).map(f => { const gathered = f.mind.does === "gather"; return { id: f.id, name: f.name, gathered, rank: num(f.rank, 1), arrives: t + (Math.min(num(c.most), num(c.least) + num(f.days) * num(c.perDay)) + (gathered ? num(c.gathers) : 0)) * HOUR }; }).sort((a, b) => a.arrives - b.arrives);
}
/** …and the chance one of them has, with or without somebody by the body. Pure. */
export function foeChance(foe, { kept = false, rules = {} } = {}) { const c = { ...FOE, ...(rules?.death?.foe || {}) }; return Math.max(num(c.floor), Math.min(num(c.ceiling), num(c.base) + (Math.min(3, num(foe.rank, 1)) - 1) * num(c.perRank) + (foe.gathered ? num(c.gathered) : 0) - (kept ? num(c.kept) : 0))); }
function courseOfMinds(fall, { rules, now }) {
  let depth = Math.max(1, Math.min(2, num(fall.under, 1))), t = num(fall.fellAt, 0), stage = 0, holds = num(rules?.death?.holds, 1); const legs = [], outside = arr(fall.tries).map(x => ({ ...x, at: num(x.at) })).sort((a, b) => a.at - b.at), seed = `${fall.key || ""}@${t}`, refused = fall.refusedAt ? num(fall.refusedAt) : Infinity;
  const who = (does) => whoWould(fall).filter(c => doing(c, stage) === does).map(c => c.name), foes = foesComing(fall, rules); let coming = setOut(fall, depth, 0, t, rules); const ever = new Set();   // whoever stayed by the body, at any time of it
  const worse = (at) => { const holder = holds > 0 ? who("sing")[0] : null; t = at; if (holder) { holds--; return holder; } depth += 1; coming = coming.map(p => goingOn(p, depth, t, rules)).filter(Boolean).sort((a, b) => a.arrives - b.arrives); return null; };
  for (let n = 0; n < 16; n++) {
    for (const k of who("keep")) ever.add(k); if (depth < 3 && !coming.length && stage < 6) { stage++; coming = setOut(fall, depth, stage, t, rules); }
    const kept = who("keep"); for (const k of kept) ever.add(k); const end = { kept: [...ever], beside: kept };
    if (depth >= 3) return { state: "sealed", depth: 3, at: t, legs, ...end };
    if (!coming.length) { return refused <= now ? { state: "refused", depth: 3, at: refused, legs, ...end } : { state: "alone", depth, legs, ...end }; }
    const party = coming[0], foe = foes[0] || null, other = outside.find(x => !x.seen && x.at >= t), first = Math.min(party.arrives, foe ? foe.arrives : Infinity, other ? other.at : Infinity);
    if (refused <= Math.min(first, now)) return { state: "refused", depth: 3, at: refused, legs, ...end };
    if (now < first) return { state: "coming", depth, next: { depth, names: party.names, ids: party.ids, pct: party.pct, sets: party.sets, arrives: party.arrives, ...(party.guide ? { guide: party.guide } : {}), ...(party.stranger ? { stranger: true } : {}) }, after: coming.slice(1).map(p => ({ names: p.names, pct: p.pct, arrives: p.arrives, guide: p.guide })), foes: foes.map(f => ({ name: f.name, gathered: f.gathered, arrives: f.arrives, pct: foeChance(f, { kept: !!kept.length, rules }) })), singing: holds > 0 ? who("sing") : [], legs, ...end };
    if (other && other.at === first) {   // another player's own reach for them
      other.seen = true; const by = [{ id: other.person || other.by || null, name: other.name || "somebody" }, ...(other.with ? [{ id: null, name: other.with }] : [])], leg = { depth, names: by.map(w => w.name), ids: by.map(w => w.id), pct: other.pct, sets: t, arrives: other.at, rolled: other.rolled, made: !!other.made, quest: true }; legs.push(leg);
      if (other.made) return { state: "back", depth, at: other.at, by, how: "quest", legs, ...end }; const holder = worse(other.at); if (holder) leg.held = holder; continue;
    }
    if (foe && foe.arrives === first) {   // ⛔ THE RACE: the first to the body acts first
      foes.shift(); const pct = foeChance(foe, { kept: !!kept.length, rules }), rolled = seededRoll(`${seed}|foe|${foe.id}`), made = rolled <= pct; legs.push({ depth, names: [foe.name], ids: [foe.id], pct, sets: num(fall.fellAt), arrives: foe.arrives, rolled, made, foe: true, ...(kept.length ? { kept } : {}) });
      if (made) { t = foe.arrives; depth += 1; coming = coming.map(p => goingOn(p, depth, t, rules)).filter(Boolean).sort((a, b) => a.arrives - b.arrives); } continue;
    }
    coming = coming.slice(1); const leg = { depth, names: party.names, ids: party.ids, pct: party.pct, sets: party.sets, arrives: party.arrives, ...(party.guide ? { guide: party.guide } : {}), ...(party.stranger ? { stranger: true } : {}) };
    leg.rolled = seededRoll(`${seed}|${n}`); leg.made = leg.rolled <= party.pct; legs.push(leg);
    if (leg.made) return { state: "back", depth, at: party.arrives, by: party.names.map((name, i) => ({ id: party.ids[i] || null, name })), how: party.stranger ? "stranger" : "came", legs, ...end };
    const holder = worse(party.arrives); if (holder) leg.held = holder;
  }
  return { state: "sealed", depth: 3, at: t, legs, kept: [...ever], beside: [] };
}
/** ⛔ THE COURSE OF A FALL, AS IT STANDS AT `now`: the same in every game, from the fall's own record. `tries` on the record are other people's own reaches for them (a quest, another player), each
 *  at its time. → `{ state: "coming" | "back" | "sealed" | "refused" | "alone", depth, at?, by?, how?, next?, legs: [{ depth, names, pct, sets, arrives, rolled, made, quest? }] }`. Pure. */
export function courseOf(fall, { rules = {}, now = 0 } = {}) {
  if (mindful(fall)) return courseOfMinds(fall, { rules, now });   // CCODE-1167
  let depth = Math.max(1, Math.min(2, num(fall?.under, 1))), t = num(fall?.fellAt, 0); const legs = [], outside = arr(fall?.tries).map(x => ({ ...x, at: num(x.at) })).sort((a, b) => a.at - b.at), seed = `${fall?.key || ""}@${t}`;
  const refused = fall?.refusedAt ? num(fall.refusedAt) : Infinity;
  for (let n = 0; n < 8; n++) {
    if (depth >= 3) return { state: "sealed", depth: 3, at: t, legs };
    const party = partyFor(fall, depth, rules), arrives = party ? t + (party.hours ?? hoursToReach(depth, party.days, rules)) * HOUR : Infinity;
    const other = outside.find(x => !x.seen && x.at >= t && x.at <= Math.min(arrives, now));
    if (refused <= Math.min(arrives, now, other ? other.at : Infinity)) return { state: "refused", depth: 3, at: refused, legs };
    if (other) {
      other.seen = true; const who = [{ id: other.person || other.by || null, name: other.name || "somebody" }, ...(other.with ? [{ id: null, name: other.with }] : [])];   // CCODE-1156: `person` is who they are in the story of the one who fell; `with`, whoever knew the way
      legs.push({ depth, names: who.map(w => w.name), ids: who.map(w => w.id), pct: other.pct, sets: t, arrives: other.at, rolled: other.rolled, made: !!other.made, quest: true });
      if (other.made) return { state: "back", depth, at: other.at, by: who, how: "quest", legs };
      depth += 1; t = other.at; continue;
    }
    if (!party) return { state: "alone", depth, legs };
    const leg = { depth, names: party.names, ids: party.ids, pct: party.pct, sets: t, arrives, ...(party.stranger ? { stranger: true } : {}) };
    if (now < arrives) return { state: "coming", depth, next: leg, legs };
    leg.rolled = seededRoll(`${seed}|${n}`); leg.made = leg.rolled <= party.pct; legs.push(leg);
    if (leg.made) return { state: "back", depth, at: arrives, by: party.names.map((name, i) => ({ id: party.ids[i] || null, name })), how: party.stranger ? "stranger" : "came", legs };
    depth += 1; t = arrives;
  }
  return { state: "sealed", depth: 3, at: t, legs };
}

/* ═════ 3 · COMING BACK ═════ */
/** They owe their life to somebody. Kept once for each death and person. Changes `character`. */
export function owe(character, people = [], { day = null, how = "" } = {}) {
  const had = arr(character.lifeOwed), add = arr(people).filter(p => p.name && !had.some(h => h.to === (p.id || p.name) && h.day === day));
  if (add.length) character.lifeOwed = [...had, ...add.map(p => ({ to: p.id || p.name, name: p.name, day, how }))].slice(-12);
  return add.length;
}
/** The mark a depth leaves: one of the content's own (`rules.death.marks`), the same for the same fall; never one they carry already while another is left. Pure. */
export function markFor(depth, seed, rules = {}, had = []) {
  const all = arr(rules?.death?.marks?.[depth >= 2 ? "deep" : "near"]).map(String), left = all.filter(m => !arr(had).includes(m)), pool = left.length ? left : all;
  return pool.length ? pool[seededRoll(`${seed}|mark|${depth}`) % pool.length] : null;
}
/** ⛔ THEY OPEN THEIR EYES: what a course that ended in "back" does to the character. Fetched, they are changed: a mark for each depth they sank to. Come for by somebody who set out on a
 *  quest for them, no mark stays, and they are the better for it (`rules.death.questReturn.skillPoints`). Either way they owe it. Changes `character`. → `{ ok, marks, owes, how }` */
export function comeBack(character, course, { day = null, rules = {}, key = "" } = {}) {
  if (character?.status !== "dead" || course?.state !== "back") return { ok: false };
  const ds = character.deathState || {}, quest = course.how === "quest", held = arr(character.deathMarks), marks = [];
  if (!quest) for (let d = num(ds.under, 1); d <= course.depth; d++) { const m = markFor(d, `${key}@${ds.fellAt}`, rules, [...held.map(x => x.words), ...marks.map(x => x.words)]); if (m) marks.push({ depth: d, words: m, day }); }
  ds.sealed = false; const r = resolveRetrieval(character, "return", { currentDay: day, changed: marks.map(m => m.words).join("; ") || null });
  if (!r.ok) return { ok: false, why: r.why };
  character.returnedFromDeath = { ...character.returnedFromDeath, from: DEATH_DEPTH_NAMES[course.depth], by: course.by.map(b => b.name), how: course.how, after: Math.round((course.at - num(ds.fellAt)) / HOUR), heldTo: ds.heldTo || null };
  if (marks.length) character.deathMarks = [...held, ...marks];
  const well = arr(course.kept).length ? 0.5 : 0.25;   // CCODE-1167: a body that was kept and washed wakes the stronger for it
  character.health = Math.max(1, Math.round(num(character.maxHealth, 10) * well)); character.energy = Math.max(1, Math.round(num(character.maxEnergy, 10) * well));
  const points = quest ? num(rules?.death?.questReturn?.skillPoints, 0) : 0; if (points) character.skillPoints = num(character.skillPoints) + points;
  owe(character, course.by, { day, how: quest ? `went looking for you, and brought you back from ${DEATH_DEPTH_NAMES[course.depth]}` : `came for you in ${DEATH_DEPTH_NAMES[course.depth]}` });
  return { ok: true, marks, owes: course.by.map(b => b.name), how: course.how, points };
}

/* ═════ 4 · IN WORDS ═════ */
/** "in 5 hours", "in about 2 days", "in 20 minutes". Pure. */
export function inWords(ms) { const m = Math.max(0, Math.round(ms / 60000)); return m < 1 ? "now" : m < 60 ? `in ${m} minute${m === 1 ? "" : "s"}` : m < 36 * 60 ? `in ${Math.round(m / 60)} hour${Math.round(m / 60) === 1 ? "" : "s"}` : `in about ${Math.round(m / 1440)} days`; }
/** One leg that has been walked. */
export const legSaid = (l, who = "you") => (l.foe ? `${list(l.names)} came to the body to close the way behind ${who}${arr(l.kept).length ? `, and ${list(l.kept)} stood in front of it` : ""}: ${l.pct}%, rolled ${l.rolled}. ${l.made ? l.depth >= 2 ? "The way closed." : `${who === "you" ? "You" : who} went deeper.` : "They were turned away."}` : `${l.stranger && (l.names?.[0] || NOBODY) === NOBODY ? "An Ashwarden" : list(l.names)} reached for ${who} in ${DEATH_DEPTH_NAMES[l.depth]}: ${l.pct}%, rolled ${l.rolled}. ${l.made ? "They had hold." : l.held ? `It failed, and ${l.held} had hold of the name, so it went no deeper.` : l.depth >= 2 ? "It failed, and the way closed." : "It failed, and it went deeper."}`);
/** What the page says of where they are: `{ title, now, next, past }`. Pure. */
export function darkCard(name, course, { now = 0 } = {}) {
  const where = DEATH_DEPTH_NAMES[Math.min(3, course?.depth ?? 1)], past = arr(course?.legs).filter(l => l.rolled != null).map(l => legSaid(l, name));
  if (course?.state === "back") return { title: `${name} can come back`, now: `${list(course.by.map(b => b.name))} reached ${name} in ${where}, and had hold.`, next: "", past: past.slice(0, -1) };
  if (course?.state === "refused") return { title: `${name} stayed`, now: `${name} refused the way back, and it is honoured. Everybody who had set out has been told.`, next: "Only something mythical could change that.", past };
  if (course?.state === "sealed") return { title: `${name} is sealed`, now: arr(course?.legs).at(-1)?.foe ? `${list(course.legs.at(-1).names)} closed the way behind ${name}.` : `The last reach failed, and the way closed behind it.`, next: "Nobody's craft reaches the sealed. Only something mythical could.", past };
  if (course?.state === "alone") return { title: `${name} is in ${where}`, now: "Nobody who would come can reach that deep.", next: "Somebody would have to go looking. That can be you, as somebody else.", past };
  const l = course.next, who = l.stranger ? `Nobody who loves them could come, so ${l.names?.[0] && l.names[0] !== NOBODY ? `${l.names[0]} has set out, an Ashwarden who walks` : "an Ashwarden has set out, as they do"} for the ones nobody comes for.` : l.guide ? `${list(l.names.filter(x => x !== l.guide))} went for ${l.guide} first, and they are coming together.` : past.length ? `${list(l.names)} ${l.names.length === 1 ? "is" : "are"} going ${l.depth >= 2 ? "deeper " : ""}after ${name}.` : `${list(l.names)} set out at once.`;
  if (course.after && !l.stranger) return { title: `${name} is in ${where}`, now: who, next: `${list(l.names)} ${l.names.length === 1 ? "reaches" : "reach"} ${name} ${inWords(l.arrives - now)}, with a ${l.pct}% chance of bringing ${name} back.`, past };   // CCODE-1167: there are others on the way, so it says who
  return { title: `${name} is in ${where}`, now: who, next: `${l.stranger || l.names.length === 1 ? "They arrive" : "Together they arrive"} ${inWords(l.arrives - now)}, with a ${l.pct}% chance of bringing ${name} back.`, past };
}
/** The storyteller's lines for one who came back: from where, who fetched them, the marks they carry, and what they owe. Null for anyone who never died. Pure. */
export function returnedForGM(character) {
  const me = character?.name || "The character", r = character?.returnedFromDeath, marks = arr(character?.deathMarks), owed = arr(character?.lifeOwed);
  if (!r?.by && !marks.length && !owed.length) return null;
  return [r?.by ? `${me} died and came back${r.from ? ` from ${r.from}` : ""}${r.by?.length ? `: ${list(r.by)} ${r.how === "quest" ? "went looking for them and brought them home" : "came for them"}` : ""}. People who knew of it remember.` : "",
    marks.length ? `What the dark left on them, for good. Let it show now and then, in a word, never as a list: ${marks.map(m => m.words).join("; ")}.` : "",
    owed.length ? `${me} owes their life to: ${owed.map(o => `${o.name} (${o.how})`).join("; ")}. A debt like that is felt on both sides. It is never counted out loud.` : ""].filter(Boolean).join("\n");
}
/** Is a fall over, one way or another, as it stands at `now`? One from before the threshold was played has no course, and is never over here. */
export const fallOver = (fall, { rules = {}, now = 0 } = {}) => !!fall?.fellAt && ["back", "sealed", "refused"].includes(courseOf(fall, { rules, now }).state);
/** The news of how a fall came out, once in each game, never for the one who fell. `told` is the game's own list of what it has said. Changes `told`. */
export function endNews(fallen = {}, told = {}, { selfKey = null, rules = {}, now = 0 } = {}) {
  const out = [];
  for (const f of Object.values(fallen || {})) {
    if (!f?.fellAt || f.key === selfKey) continue;
    const c = courseOf(f, { rules, now }), mark = `${f.key}@${f.day ?? ""}#${c.state}`; if (!["back", "sealed", "refused"].includes(c.state) || told[mark]) continue;
    told[mark] = true;
    out.push({ text: c.state === "back" ? `${f.name} is back. ${list(c.by.map(b => b.name))} ${c.how === "quest" ? "went looking, and brought them home" : "reached them"} from ${DEATH_DEPTH_NAMES[c.depth]}.` : c.state === "refused" ? `${f.name} would not come back, and those who had set out have turned for home.` : arr(c.legs).at(-1)?.foe ? `${f.name} is sealed. ${list(c.legs.at(-1).names)} got to the body first.` : `${f.name} is sealed. The last of those who came could not hold on.`, section: "world" });
  }
  return out.slice(0, 3);
}
