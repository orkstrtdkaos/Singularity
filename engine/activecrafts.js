// activecrafts.js — CCODE-924 · WHAT IS UP: a craft held running outside a fight, until it runs out, and the ward thrown up by reflex.
//
// ⛔ Erik, 2026-12-16: "just because someone HAS a skill doesn't mean they have it active. so using a skill on someone usually doesn't get a
// skill as part of the resist... worn items would be a constant effect and some skills are meant to be active long duration, so we'll need a
// status tracker (similar to the fights tracking active skills). well trained people might have a good chance at throwing up a ward
// reflexively on sensing a skill being used on them." And: "items and skills should have indications on what they're for and what they ward
// against." They do, and this reads them:
//   what a craft is for      its `functions` (function_vocabulary.json: shield, one blow now; ward, lasting, "stands when you are not
//                            looking"; resist, "withstand an EFFECT — fear, a compulsion, a working")
//   what it wards against    `mechanic.wardTypes`, kinds of harm, answered as Erik ruled in CCODE-281 (`wardAnswer`: one kind at low rank,
//                            a family at rank 3)
//   what a working deals     `damageType` / `damageMix` (`damageMixOf`); most social crafts name none, and a typed ward can't answer those
//   always on                `mind.resists`, "never cast" (mindheld.js `wardsMind`): five crafts keep a mind its own whether or not
//                            anybody raised them
//   how long it holds        `mechanic.duration` at its rank, in hours on the world clock (`mechanicFor`; in a fight it is rounds), as
//                            claims.js reads it
// A craft that is up sits on the holder: `character.upCrafts` for the player, `npcRegistry[id].upCrafts` for anybody else. Each entry is a
// snapshot `{id, name, function, rank, wardTypes, since, until, source}` in hours (`clockHours`), so nothing here needs the catalogue again.
// Everything is pure; the caller passes the clock.

import { mechanicFor } from "./craftmechanics.js";
import { damageMixOf, wardAnswer } from "./damagetypes.js";
import { mindOf, wardsMind } from "./mindheld.js";

const num = (v, d = 0) => (v == null || v === "" || !Number.isFinite(Number(v)) ? d : Number(v));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** The tracker's numbers; `rules.opposed` in resolution.json overrides them. */
export const UP_DEFAULTS = {
  max: 3,            // as a fight's `maxActivePerSide`: three things up at once, the oldest let go
  minHours: 1,
  guardFunctions: ["ward", "shield", "resist"],
  reflex: { senseBase: 40, attributeWeight: 3, concealTierWeight: 6, perRank: 20, floor: 5, ceiling: 95, concealFunctions: ["conceal", "deceive"] },
  // ⛔ CCODE-925 (Erik, 12-16, asked whether a craft that is up should help against plain persuasion too: "Yes, add it"): what a plain act
  // with no craft on it deals, by what they resist it with (`resistWith`): being talked round or pushed is feeling ("emotion delivered as
  // force", warded by "a steadied mind"); a lie or a hidden step is deception ("a falsehood made structural"). An act met on its own
  // ground (a race, a shove) deals none here: a craft held up stands against being moved or fooled, not against being outrun.
  plainKinds: { firm: ["feeling"], see: ["deception"] },
};
export function upCfg(rules = {}) {
  const o = rules?.opposed || {};
  return { ...UP_DEFAULTS, ...o, reflex: { ...UP_DEFAULTS.reflex, ...(o.reflex || {}) }, plainKinds: { ...UP_DEFAULTS.plainKinds, ...(o.plainKinds || {}) } };
}

/** ⛔ CCODE-925 — A PLAIN ACT, AS A WORKING: the kinds of harm it deals by how they resist it (`resistWith(...).key`), so the same `answers`
 *  decides what a craft that is up stands against. Empty on its own ground. Nothing in it reaches a mind and nothing is made to hide, so
 *  no craft is always on against it and there is nothing to feel coming: no reflex. */
export function plainWorking(key, cfg = UP_DEFAULTS) {
  const kinds = (cfg?.plainKinds || UP_DEFAULTS.plainKinds)?.[key];
  return Array.isArray(kinds) && kinds.length ? [{ id: null, name: null, plain: true, rank: 0, tier: 0, kinds: kinds.map(String), mind: false, fns: [] }] : [];
}

/** How long a craft holds once it is up, in hours: its own `duration` at that rank. */
export function craftHours(def, rank = 1, cm = null, cfg = UP_DEFAULTS) {
  let h = NaN;
  try { h = num(mechanicFor(def, { rank: Math.max(1, num(rank, 1)), cfg: cm || {} })?.fields?.duration, NaN); } catch { h = NaN; }
  if (!Number.isFinite(h)) h = num(def?.mechanic?.duration, NaN);
  const min = num(cfg?.minHours, 1);
  return Math.max(min, Number.isFinite(h) ? h : min);
}

/** The kinds of harm a craft wards against, or null when it names none. */
export const wardTypesOf = def => { const w = def?.mechanic?.wardTypes || def?.wardTypes; return Array.isArray(w) && w.length ? w.map(String) : null; };

/** One craft, up: from `now` until its hours run out (or `hours`, when the telling says it is held for less). Null without a craft. */
export function upEntry(def, { rank = 1, fn = null, now = 0, hours = null, source = "told", cm = null, cfg = UP_DEFAULTS } = {}) {
  if (!def?.id) return null;
  const r = Math.max(1, num(rank, 1)), most = craftHours(def, r, cm, cfg);
  const h = hours != null && Number.isFinite(Number(hours)) ? clamp(Number(hours), num(cfg?.minHours, 1), most) : most;
  const guard = cfg?.guardFunctions || UP_DEFAULTS.guardFunctions, fns = (def.functions || []).map(f => String(f).toLowerCase());
  const f = fn ? String(fn).toLowerCase() : (fns.find(x => guard.includes(x)) || fns[0] || null);
  return { id: String(def.id), name: def.name || String(def.id), function: f, rank: r, wardTypes: wardTypesOf(def), since: num(now), until: num(now) + h, source };
}

/** What is still up at `now`. */
export const liveUp = (list, now) => (Array.isArray(list) ? list : []).filter(e => e && e.id && num(e.until, -Infinity) > num(now));

/** Put a craft up: the same craft refreshes rather than stacking, and the oldest is let go past `max`. Returns the new list. */
export function raiseUp(list, entry, now, cfg = UP_DEFAULTS) {
  const out = liveUp(list, now).filter(e => !entry || e.id !== entry.id);
  if (entry) out.push(entry);
  const max = Math.max(1, num(cfg?.max, 3));
  while (out.length > max) out.shift();
  return out;
}

/** Let a craft go before it runs out. */
export const dropUp = (list, id, now) => liveUp(list, now).filter(e => e.id !== String(id));

/** What a working is: each craft spent on it, with the kinds of harm it deals, whether it reaches into a mind, and whether it is made to
 *  hide. `crafts` is `[{id, level|rank}]`, as a spend lists them. */
export function workingOf(crafts = [], catalog = {}) {
  return (Array.isArray(crafts) ? crafts : []).map(c => {
    const def = catalog?.[c?.id]; if (!def) return null;
    const rank = Math.max(1, num(c.level ?? c.rank, 1)), fns = (def.functions || []).map(f => String(f).toLowerCase());
    let mind = false; try { mind = !!mindOf(def, rank); } catch { mind = false; }
    return { id: String(def.id), name: def.name || String(def.id), rank, tier: Math.max(1, num(def.tier, 1)), kinds: damageMixOf(def).map(p => p.type), mind, fns };
  }).filter(Boolean);
}

/** Whether a craft that is up answers a working. Resist withstands any working; a ward or a shield answers the kinds it names (Erik's
 *  breadth: one kind, a family at rank 3), and one that names none answers any, as an untyped layer does in a fight. A working that names
 *  no kind meets only those. */
export function answers(entry, working = [], families = null) {
  if (!entry || !working?.length) return false;
  if (entry.function === "resist" || !entry.wardTypes?.length) return true;
  const ans = new Set(wardAnswer({ wardTypes: entry.wardTypes }, entry.rank, { families })?.answers || []);
  return working.some(w => (w.kinds || []).some(k => ans.has(k)));
}

const distinct = skills => { const seen = new Map(); for (const s of Array.isArray(skills) ? skills : []) { if (!s?.id || String(s.id).startsWith("_")) continue; const r = Math.max(1, num(s.rank, 1)); if (!seen.has(s.id) || seen.get(s.id).rank < r) seen.set(s.id, { ...s, rank: r }); } return [...seen.values()]; };

/** The crafts that already stand against a working, best first, each `{id, name, rank, why, until?}`:
 *    "always on"  a craft written to keep a mind its own (`mind.resists`), against a working that reaches into one;
 *    "up"         a craft on their tracker that answers it.
 *  A craft they merely have is not here. */
export function standingAnswers(person, working = [], { catalog = {}, now = 0, families = null } = {}) {
  if (!working.length) return [];
  const out = [];
  if (working.some(w => w.mind)) for (const s of distinct(person?.skills)) {
    const def = catalog?.[s.id]; if (def && wardsMind(def, s.rank)) out.push({ id: String(s.id), name: def.name || s.name || s.id, rank: s.rank, why: "always on" });
  }
  for (const e of liveUp(person?.upCrafts, now)) if (answers(e, working, families) && !out.some(o => o.id === e.id)) out.push({ id: e.id, name: e.name, rank: e.rank, why: "up", until: e.until });
  return out.sort((a, b) => b.rank - a.rank);
}

/** ⛔ THE REFLEX — a craft for guarding thrown up on feeling a working coming. Two chances, one after the other:
 *    they feel it   the fight's own passive read (their sharpest attribute × `attributeWeight`, SNG-248) over `senseBase`, less the
 *                   working's own hiding when it is made to hide (its tier × `concealTierWeight`, as a fight weighs a concealing craft);
 *    it goes up     by how well trained they are: `perRank` a rank.
 *  Only a craft for guarding (shield, ward, resist) that answers the working, the best rank. Null when there is none. Pure. */
export function reflexFor(person, working = [], { catalog = {}, families = null, now = 0, cm = null, cfg = UP_DEFAULTS } = {}) {
  if (!working.length) return null;
  const R = { ...UP_DEFAULTS.reflex, ...(cfg?.reflex || {}) }, guard = cfg?.guardFunctions || UP_DEFAULTS.guardFunctions;
  let best = null;
  for (const s of Array.isArray(person?.skills) ? person.skills : []) {
    const fn = String(s?.function || "").toLowerCase(), def = catalog?.[s?.id];
    if (!def || !guard.includes(fn)) continue;
    const entry = upEntry(def, { rank: s.rank, fn, now, source: "reflex", cm, cfg });
    if (entry && answers(entry, working, families) && (!best || entry.rank > best.rank || (entry.rank === best.rank && fn === "ward"))) best = entry;
  }
  if (!best) return null;
  const attrs = Object.values(person?.sheet?.attributes || {}).map(v => num(v)).filter(Number.isFinite), sharp = attrs.length ? Math.max(...attrs) : 0;
  const hides = working.filter(w => (w.fns || []).some(f => (R.concealFunctions || []).includes(f))).reduce((m, w) => Math.max(m, w.tier), 0);
  const sense = clamp(Math.round(num(R.senseBase) + sharp * num(R.attributeWeight) - hides * num(R.concealTierWeight)), num(R.floor, 5), num(R.ceiling, 95));
  const raise = clamp(Math.round(best.rank * num(R.perRank)), num(R.floor, 5), num(R.ceiling, 95));
  return { craft: { id: best.id, name: best.name, function: best.function, rank: best.rank }, entry: best, sense, raise, chance: Math.round(sense * raise / 100) };
}

/** Roll the reflex: did they feel it, and did it go up. */
export function rollReflex(rf, rng = Math.random) {
  if (!rf) return null;
  const sensed = rng() * 100 < rf.sense, raised = sensed && rng() * 100 < rf.raise;
  return { craft: rf.craft, sensed, raised, sense: rf.sense, raise: rf.raise, chance: rf.chance };
}

/** "about 5 more hours", "most of a day", for a card. */
export function hoursLeftWords(entry, now) {
  const h = num(entry?.until) - num(now);
  if (!(h > 0)) return "running out";
  if (h < 1) return "less than an hour more";
  if (h < 1.5) return "about an hour more";
  if (h < 20) return `about ${Math.round(h)} more hours`;
  if (h < 36) return "about a day more";
  return `about ${Math.round(h / 24)} more days`;
}

/** What a craft that is up does, in words: "withstands any working", "a ward against deception, abstraction and truth". */
export function upWhat(entry) {
  if (!entry) return "";
  if (entry.function === "resist") return "withstands any working, and being talked round or fooled";
  const kinds = entry.wardTypes || [];
  const list = kinds.length > 1 ? `${kinds.slice(0, -1).join(", ")} and ${kinds.at(-1)}` : kinds[0] || "any working";
  return `a ${entry.function || "ward"} against ${list}`;
}

/** One line for a card or the storyteller: "True Ground: a ward against deception, abstraction and truth, about 5 more hours". */
export const upLine = (entry, now) => `${entry.name} (rank ${entry.rank}): ${upWhat(entry)}, ${hoursLeftWords(entry, now)}`;
