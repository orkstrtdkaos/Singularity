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
  const would = arr(fall?.comers).filter(c => c.pledged || c.would).sort((a, b) => (b.pledged ? 1 : 0) - (a.pledged ? 1 : 0) || num(b.bond) - num(a.bond) || num(b.rank) - num(a.rank));
  const probe = { status: "dead", deathState: { diedDay: 0, bodyStatus: "intact", depthOverride: depth } };
  const of = (people) => {
    const rank = Math.max(...people.map(p => num(p.rank, 1))), bond = Math.max(...people.map(p => num(p.bond))), pledged = people.some(p => p.pledged);
    const o = retrievalOdds(probe, { rank, bond, pledged, rules, currentDay: 0 });
    return o.pct ? { ids: people.map(p => p.id), names: people.map(p => p.name), rank, bond, pledged, days: Math.max(...people.map(p => num(p.days))), pct: o.pct } : null;
  };
  if (would.length) {
    const first = would.slice(0, 3), able = would.reduce((a, b) => (num(b.rank, 1) > num(a.rank, 1) ? b : a)), team = first.includes(able) ? first : [...first.slice(0, 2), able];
    const p = of(team); if (p) return p;
  }
  const w = { rank: 3, hours: 72, ...(rules?.death?.away?.ashwarden || {}) };
  if (!(num(w.hours) > 0)) return null;
  const o = retrievalOdds(probe, { rank: Math.max(num(w.rank, 3), depth + 1), bond: 0, rules, currentDay: 0 });
  return o.pct ? { ids: [], names: ["an Ashwarden"], rank: Math.max(num(w.rank, 3), depth + 1), bond: 0, pledged: false, days: 0, hours: num(w.hours), pct: o.pct, stranger: true } : null;
}
/** ⛔ THE COURSE OF A FALL, AS IT STANDS AT `now`: the same in every game, from the fall's own record. `tries` on the record are other people's own reaches for them (a quest, another player), each
 *  at its time. → `{ state: "coming" | "back" | "sealed" | "refused" | "alone", depth, at?, by?, how?, next?, legs: [{ depth, names, pct, sets, arrives, rolled, made, quest? }] }`. Pure. */
export function courseOf(fall, { rules = {}, now = 0 } = {}) {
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
  character.health = Math.max(1, Math.round(num(character.maxHealth, 10) * 0.25)); character.energy = Math.max(1, Math.round(num(character.maxEnergy, 10) * 0.25));
  const points = quest ? num(rules?.death?.questReturn?.skillPoints, 0) : 0; if (points) character.skillPoints = num(character.skillPoints) + points;
  owe(character, course.by, { day, how: quest ? `went looking for you, and brought you back from ${DEATH_DEPTH_NAMES[course.depth]}` : `came for you in ${DEATH_DEPTH_NAMES[course.depth]}` });
  return { ok: true, marks, owes: course.by.map(b => b.name), how: course.how, points };
}

/* ═════ 4 · IN WORDS ═════ */
/** "in 5 hours", "in about 2 days", "in 20 minutes". Pure. */
export function inWords(ms) { const m = Math.max(0, Math.round(ms / 60000)); return m < 1 ? "now" : m < 60 ? `in ${m} minute${m === 1 ? "" : "s"}` : m < 36 * 60 ? `in ${Math.round(m / 60)} hour${Math.round(m / 60) === 1 ? "" : "s"}` : `in about ${Math.round(m / 1440)} days`; }
/** One leg that has been walked. */
export const legSaid = (l, who = "you") => `${l.stranger ? "An Ashwarden" : list(l.names)} reached for ${who} in ${DEATH_DEPTH_NAMES[l.depth]}: ${l.pct}%, rolled ${l.rolled}. ${l.made ? "They had hold." : l.depth >= 2 ? "It failed, and the way closed." : "It failed, and it went deeper."}`;
/** What the page says of where they are: `{ title, now, next, past }`. Pure. */
export function darkCard(name, course, { now = 0 } = {}) {
  const where = DEATH_DEPTH_NAMES[Math.min(3, course?.depth ?? 1)], past = arr(course?.legs).filter(l => l.rolled != null).map(l => legSaid(l, name));
  if (course?.state === "back") return { title: `${name} can come back`, now: `${list(course.by.map(b => b.name))} reached ${name} in ${where}, and had hold.`, next: "", past: past.slice(0, -1) };
  if (course?.state === "refused") return { title: `${name} stayed`, now: `${name} refused the way back, and it is honoured. Everybody who had set out has been told.`, next: "Only something mythical could change that.", past };
  if (course?.state === "sealed") return { title: `${name} is sealed`, now: `The last reach failed, and the way closed behind it.`, next: "Nobody's craft reaches the sealed. Only something mythical could.", past };
  if (course?.state === "alone") return { title: `${name} is in ${where}`, now: "Nobody who would come can reach that deep.", next: "Somebody would have to go looking. That can be you, as somebody else.", past };
  const l = course.next, who = l.stranger ? "Nobody who loves them could come, so an Ashwarden has set out, as they do for the ones nobody comes for." : past.length ? `${list(l.names)} ${l.names.length === 1 ? "is" : "are"} going deeper after ${name}.` : `${list(l.names)} set out at once.`;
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
    out.push({ text: c.state === "back" ? `${f.name} is back. ${list(c.by.map(b => b.name))} ${c.how === "quest" ? "went looking, and brought them home" : "reached them"} from ${DEATH_DEPTH_NAMES[c.depth]}.` : c.state === "refused" ? `${f.name} would not come back, and those who had set out have turned for home.` : `${f.name} is sealed. The last of those who came could not hold on.`, section: "world" });
  }
  return out.slice(0, 3);
}
