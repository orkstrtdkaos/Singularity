// progression.js — character growth with numbers you can point at.
//   SUB-ATTRIBUTES: physical→strength/agility, mental→reason/insight,
//     social→presence/rapport, practical→craft/wits. Rolls target the sub.
//   LEVELING: each level banks a sub-attribute point (you place it) and a skill
//     point (rank up an ability or learn a new one), plus attunement/reserves.
//   DISCOVERIES: intentionally novel or combined ability use is riskier — harder
//     roll, wider crit-fail band, engine-applied backlash on crit failure — but a
//     critical success mints a permanent named technique with a standing bonus.

import { applyLadderGrants, applyLadderBonuses } from "./ladder.js";
import { slugify } from "./quests.js";
import { meetsLearnGate, meetsRank3Gate, atCapacity, skillPointCost, learnPointCost, rankExpression, forkPending, abilityTier, tierPrice, isPrecursorArt } from "./skilltree.js";
import { domainAccess, traditionOf, isFolkTradition, antipodeOf, isPoleTradition, STATION_CEILING, domainOfTradition } from "./traditions.js";
import { standingWithPeople } from "./reputation.js";
import { trainerFor } from "./company.js";
import { smartClamp } from "./namematch.js"; // SNG-152
import { authoredBlock } from "./craftmechanics.js"; // CCODE-264: the rank-first reader — the GM's HARM line must read the RANK, like every other line in its block

// Practiced enough for `targetRank`? Inlined (not imported from practice.js) to avoid a circular
// import — practice.js already imports discoveryKey from here. Mirrors practice.js practiceRankReady.
function practicedForRank(character, abilityId, targetRank, rules) {
  const need = rules.leveling?.useRankThreshold?.[String(targetRank)] ?? rules.practice?.useRankThreshold?.[String(targetRank)];
  if (!need) return false;
  return (character.practice?.uses?.[abilityId] || 0) >= need;
}

export const SUB_OF = {
  strength: "physical", agility: "physical",
  reason: "mental", insight: "mental",
  presence: "social", rapport: "social",
  craft: "practical", wits: "practical"
};
export const SUBS = Object.keys(SUB_OF);

export const SUB_DESC = {
  strength: "Force and endurance — breaking, lifting, carrying, holding on",
  agility: "Speed and balance — climbing, dodging, sneaking, slipping past",
  reason: "Logic and analysis — puzzles, mechanisms, deduction, planning details",
  insight: "Perception and intuition — noticing things, reading people, sensing wrongness",
  presence: "Command and inspiration — leading, being heeded, holding a room",
  rapport: "Charm and empathy — befriending, soothing, negotiating, fitting in",
  craft: "Making and fixing — tools, repairs, precise handwork, quality judgment",
  wits: "Improvisation and survival — quick thinking, reacting, making do"
};

/** Migrate a character to sub-attributes (both subs start at the parent value). */
export function ensureSubAttributes(character) {
  if (character.subAttributes) return character;
  character.subAttributes = {};
  for (const [sub, parent] of Object.entries(SUB_OF)) {
    character.subAttributes[sub] = character.attributes?.[parent] ?? 2;
  }
  character.pendingSubPoints = character.pendingSubPoints || 0;
  character.skillPoints = character.skillPoints || 0;
  character.discoveries = character.discoveries || [];
  return character;
}

/** Keep the parent attributes as the derived average of their subs (back-compat + display). */
export function syncParentAttributes(character) {
  for (const parent of ["physical", "mental", "social", "practical"]) {
    const subs = SUBS.filter(s => SUB_OF[s] === parent).map(s => character.subAttributes[s]);
    character.attributes[parent] = Math.round(subs.reduce((a, b) => a + b, 0) / subs.length);
  }
  return character;
}

/** ✅ ERIK 2026-09-11: "the player should have a player's growth. Everything should follow the rules of the game — or be a dial
 *  we're adjusting." And of NPCs: "They should follow the same rules as players."
 *
 *  THE BODY A CHARACTER OF LEVEL L CARRIES UNDER THE PLAYER'S OWN RULES, built from the rules that grow one:
 *    · creation — every attribute 3 (`start.attributes`), both subs at the parent (`ensureSubAttributes`), two sub points
 *      to specialise (creation's `pendingSubPoints`), health 15 + 5 × physical, energy `rules.energy.max`
 *    · each level — `subPointPerLevel` sub points and +5 to both reserves (`applyLevelUps`)
 *    · the points LEAN toward what the person rolls with (CCODE-412, below) and never past `subAttributeCap`; the parents are
 *      the mean of their subs (`syncParentAttributes`).
 *  One function for an NPC's sheet (`npcStanding.body: "player"`) and the harness's PC. Pure. */
export function pcBodyAt(level, { rules = {}, focusParents = [], focusSubs = [], start = null } = {}) {
  const lv = rules?.leveling || {};
  const L = Math.max(1, Math.round(Number(level) || 1));
  const base = { physical: 3, mental: 3, social: 3, practical: 3, ...(start?.attributes || {}) };
  const subs = {};
  for (const [sub, parent] of Object.entries(SUB_OF)) subs[sub] = Number(base[parent]) || 2;
  const cap = Number(lv.subAttributeCap) || 20;
  let points = Number(start?.subPoints ?? 2) + (L - 1) * (Number(lv.subPointPerLevel) || 1);
  // ⛔ CCODE-412 — ERIK 2026-09-18, of the band prototype's "how good": "fix the sheets and account for rank of skills."
  // ⚑ THIS CORRECTS HIS 09-11 RULING AS IT WAS BUILT — "a character who rolls a SUB builds toward that sub, one at a time, before the
  // parents" — which filled each focus sub to the cap before anything else rose. Measured across the 138 bodies this makes: 69 had a
  // sub at the cap of 20 and 47 had every other sub still at its floor. Fendt, level 16: reason 20, the other seven 3. A player does
  // not build like that — Silas at 33 runs 4 to 10 across all eight, and Loki at 8 runs 3 to 5.
  // ⛑ SO THE POINTS LEAN, IN PROPORTION: each goes to the open sub with the fewest points gained for its weight — a sub the person's
  // crafts roll (`focusSubs`) weighs 3, the other subs of the parents they lean on (`focusParents`) 2, everything else 1. At level 16
  // that is a best sub near 8 with nothing left at the floor; at 63 a best sub near 18. Ties go to the focus, in the order given.
  // The weights are a dial: `rules.leveling.bodyLean` = { focusSub, focusParent, rest }. The total is untouched — the same points,
  // spread the way a person spends them.
  const lean = { focusSub: 3, focusParent: 2, rest: 1, ...(lv.bodyLean && typeof lv.bodyLean === "object" ? lv.bodyLean : {}) };
  const fSubs = (Array.isArray(focusSubs) ? focusSubs : []).filter((x, i, a) => SUB_OF[x] && a.indexOf(x) === i);
  const fParents = new Set(Array.isArray(focusParents) ? focusParents : []);
  const weightOf = (s) => Math.max(0, Number(fSubs.includes(s) ? lean.focusSub : fParents.has(SUB_OF[s]) ? lean.focusParent : lean.rest) || 0);
  const order = [...fSubs, ...SUBS.filter(s => !fSubs.includes(s) && fParents.has(SUB_OF[s])), ...SUBS.filter(s => !fSubs.includes(s) && !fParents.has(SUB_OF[s]))];
  const gained = Object.fromEntries(SUBS.map(s => [s, 0]));
  while (points > 0) {
    let pick = null, best = Infinity;
    for (const s of order) {
      const w = weightOf(s);
      if (!w || subs[s] >= cap) continue;
      const q = (gained[s] + 1) / w;
      if (q < best - 1e-9) { best = q; pick = s; }
    }
    if (!pick) break;
    subs[pick]++; gained[pick]++; points--;
  }
  const attributes = {};
  for (const parent of ["physical", "mental", "social", "practical"]) {
    const ss = SUBS.filter(s => SUB_OF[s] === parent).map(s => subs[s]);
    attributes[parent] = Math.round(ss.reduce((a, b) => a + b, 0) / ss.length);
  }
  const per = 5;   // `applyLevelUps`: +5 to both reserves a level
  const h0 = Number(start?.maxHealth) || (15 + 5 * (Number(base.physical) || 3));
  const e0 = Number(start?.maxEnergy) || Number(rules?.energy?.max) || 100;
  return { level: L, attributes, subAttributes: subs, maxHealth: h0 + (L - 1) * per, maxEnergy: e0 + (L - 1) * per };
}

/** ✅ ERIK 2026-09-11: "there are 8 stats, not the 4 we started with. they now need a spread of the 8." The sub-attribute a craft
 *  rolls when it does `fn`. An authored `subAttribute` wins; otherwise the content table (`rules.craftSubAttributes`) splits each
 *  parent's verbs between its POWER sub and its FINESSE sub, and a harm verb goes to finesse when the craft's operativeAxis names
 *  precision (or another `finesseAxes` word). Null with no table — the parent rolls, exactly as before. Pure. */
export function craftSubAttribute(ability, fn, table) {   // §182: the craft is `ability` here, the name the reverse schema gate scans — `def` is what the engine calls an encounter
  if (!ability) return null;
  if (table && table.enabled === false) return null;   // the dial: off, every craft rolls its parent, as before
  if (ability.subAttribute && SUB_OF[ability.subAttribute]) return ability.subAttribute;
  if (!table?.power) return null;
  const p = ability.attribute || "practical";
  const pow = table.power[p], fin = table.finesse?.[p];
  if (!pow) return null;
  if ((table.harmVerbs || ["strike", "break"]).includes(fn)) {
    const axes = [].concat(ability.operativeAxis || []).join(" ");
    return fin && (table.finesseAxes || []).some(w => axes.includes(w)) ? fin : pow;
  }
  return fin && (table.finesseVerbs?.[p] || []).includes(fn) ? fin : pow;
}

/** Stamp every craft's per-verb sub onto the in-memory catalog at load (`subAttributeByFunction`), as the substrate field stamps a
 *  place's density: the authored files are never touched, and an authored `subAttribute` always wins. Returns how many crafts. */
export function stampCraftSubAttributes(abilities = {}, table = null) {
  if (!table?.power || table.enabled === false) return 0;
  let n = 0;
  for (const def of Object.values(abilities)) {
    if (!def || !Array.isArray(def.functions) || !def.functions.length) continue;
    const by = {};
    for (const fn of def.functions) { const s = craftSubAttribute(def, fn, table); if (s) by[fn] = s; }
    if (Object.keys(by).length) { def.subAttributeByFunction = by; n++; }
  }
  return n;
}

/** ⛔ CCODE-379 (Erik 2026-09-16): "I want the attribute a skill uses to be obvious in the skill pop-up and description." WHAT A CRAFT
 *  ROLLS, read off the record — never written into its description, which would be a stored copy of a derived value (Aevi). The sub
 *  each verb rolls (`subAttributeByFunction`, or derived on the spot for a craft minted after load), grouped by sub in verb order.
 *  ⚠️ `authored` is true only when the craft names its own `subAttribute`: most crafts take theirs from the power/finesse table, and a
 *  guess shown as a fact is worse than nothing. ⚑ MEASURED: 164 of 440 crafts roll a different sub for different verbs, so one word
 *  would be wrong for a third of the catalog. The dial off, or a craft with no verbs, `subs` is empty and the attribute rolls. Pure. */
export function craftRolls(ability, table = null) {
  if (!ability) return null;
  const own = SUB_OF[ability.subAttribute] ? ability.subAttribute : null;
  const attribute = ability.attribute || SUB_OF[own] || "practical";
  const subs = [];
  if (!(table && table.enabled === false)) {
    for (const fn of Array.isArray(ability.functions) ? ability.functions : []) {
      const sub = ability.subAttributeByFunction?.[fn] || craftSubAttribute(ability, fn, table);
      if (!SUB_OF[sub]) continue;
      const at = subs.find(x => x.sub === sub);
      if (!at) subs.push({ sub, parent: SUB_OF[sub], verbs: [fn] });
      else if (!at.verbs.includes(fn)) at.verbs.push(fn);
    }
    if (!subs.length && own) subs.push({ sub: own, parent: SUB_OF[own], verbs: [] });
  }
  return { attribute, subs, authored: !!own && subs.length > 0 };
}

/** ⛔ CCODE-379: A CHOICE THAT USES A CRAFT ROLLS WHAT THE CRAFT ROLLS. The eight stats (Erik 2026-09-11) reached every fight row and
 *  never free play, where the GM names a sub on each option — ⚑ MEASURED across the live saves' last offered choices that carried a
 *  craft: the GM's sub was the craft's own on 6 of 14 (Radiance was offered as physical/craft). The card now says what a craft rolls,
 *  so the roll has to be it:
 *  · one sub → that sub;
 *  · a sub per verb → the GM's pick when the craft rolls it for one of its verbs (naming the sub named the verb), else the first verb's;
 *  · two crafts braided into one choice → the GM's pick when either rolls it, else the first that rolls a sub;
 *  · a craft with no verbs → the GM's pick when it sits under the craft's attribute, else the attribute itself;
 *  · no craft, or the dial off → the GM's pick, exactly as before. Pure. */
export function rollForChoice(crafts = [], picked = {}, table = null) {
  const pickedSub = SUB_OF[picked?.subAttribute] ? picked.subAttribute : null;
  const asPicked = { attribute: picked?.attribute || "practical", subAttribute: pickedSub };
  const rolls = (Array.isArray(crafts) ? crafts : [crafts]).filter(Boolean).map(c => craftRolls(c, table));
  if (!rolls.length || (table && table.enabled === false)) return asPicked;
  if (pickedSub && rolls.some(r => r.subs.some(x => x.sub === pickedSub))) return { attribute: SUB_OF[pickedSub], subAttribute: pickedSub };
  const lead = rolls.find(r => r.subs.length);
  if (lead) return { attribute: lead.subs[0].parent, subAttribute: lead.subs[0].sub };
  if (pickedSub && SUB_OF[pickedSub] === rolls[0].attribute) return { attribute: rolls[0].attribute, subAttribute: pickedSub };
  return { attribute: rolls[0].attribute, subAttribute: null };
}

/** Level-up: bank growth choices instead of auto-spending them. Returns messages. */
export function applyLevelUps(character, rules) {
  const per = rules.leveling?.xpPerLevel ?? 100;
  const msgs = [];
  // SNG-266/1b — THE LEVEL CURVE FLATTENS. Erik approved. Cost rises with level up to `levelCostCap`, then
  // holds. L1–40 are unchanged; L41–100 cost a flat 4,000 instead of climbing to 9,900, which takes the
  // cumulative climb from ~495k to ~322k. DEGRADES SAFELY: with the field absent, `?? Infinity` makes the
  // min() a no-op and the curve is bit-identical to today.
  const costCap = rules.leveling?.levelCostCap ?? Infinity;
  while (character.xp >= Math.min(character.level, costCap) * per) {
    character.level++;
    character.attunement = (character.attunement || 0) + 1;
    character.maxHealth += 5; character.maxEnergy += 5;
    character.health = character.maxHealth; character.energy = character.maxEnergy;
    character.pendingSubPoints = (character.pendingSubPoints || 0) + (rules.leveling?.subPointPerLevel ?? 1);
    character.skillPoints = (character.skillPoints || 0) + (rules.leveling?.skillPointPerLevel ?? 1);
    const subs = rules.leveling?.subPointPerLevel ?? 1, sks = rules.leveling?.skillPointPerLevel ?? 1, n = (k, w) => `${k === 1 ? "a" : k} ${w}${k === 1 ? "" : "s"}`;   // CCODE-891 (Aevi's P99/F279): it said "a skill point" when the rule gave two
    msgs.push(`Level ${character.level}: +1 attunement, +5 reserves and both bars full again (a wound the story gave you stands until it mends), and growth to choose — ${n(subs, "sub-attribute point")} and ${n(sks, "skill point")}.`);
  }
  return msgs;
}

/** One-time retro grant for characters who leveled before banked growth existed
 *  (v0.7.0). Grants (level-1) sub and skill points, once, flagged. */
export function retroLevelGrants(character, rules) {
  if (character.grantsVersion >= 1) return false;
  character.grantsVersion = 1;
  const owed = Math.max(0, (character.level || 1) - 1);
  if (owed > 0) {
    character.pendingSubPoints = (character.pendingSubPoints || 0) + owed * (rules.leveling?.subPointPerLevel ?? 1);
    character.skillPoints = (character.skillPoints || 0) + owed * (rules.leveling?.skillPointPerLevel ?? 1);
  }
  return owed > 0;
}

// ---------- SNG-101b: by-right native grants (a character's PRIMARY tradition starter kit) ----------

/** The native-basic ability ids a character is granted BY RIGHT of their primary tradition: the
 *  tradition's anchors (always) + Tier-II basics matching their build lean (highest of mental /
 *  physical / practical / social, filling from the mental caster-spine when the lean pool is thin),
 *  capped at rules.grantCap. Data-driven from `rules.traditionNativeGrants` (SNG-101b content). The
 *  PRIMARY tradition is authoritative via `domains.primary` (SNG-094), with a legacy fallback. Pure. */
export function nativeGrantIdsFor(character, rules, traditionIndex = null) {
  const primary = character?.domains?.primary || character?.nativeTradition || character?.origin;
  // ✅ BUILD_LIST_2.0.0 §1: pole-ness asked BY NAME. `if (!table)` was `isPoleTradition` written by accident — a missing table and a
  // folk origin read the same. With the index in hand the predicate decides; without one (old callers) the table's presence stands.
  const table = rules?.traditionNativeGrants?.[primary];
  const pole = traditionIndex ? isPoleTradition(primary, traditionIndex) : !!table;
  // ⛔ OI-9 — A FOLK ORIGIN HAS NO POLE TABLE, AND USED TO GET NOTHING. The Valleyfolk are `nativeKind:
  // folk` with `nativeTradition: null`, so `primary` resolved to the origin id and no table matched — an
  // early `return []`. Erik ruled the pool is derived from the `folkAccessible` flag; `state.js` supplies
  // it at load.
  //
  // ⚠️ GATED ON THE ORIGIN BEING FOLK, not merely on a missing table — otherwise a typo’d tradition id
  // would silently hand out the folk kit instead of failing visibly.
  if (!table || !pole) {
    const folkOrigins = rules?.folkOriginIds || [];
    const pool = rules?.folkAccessibleIds || [];
    if (pool.length && folkOrigins.includes(character?.origin)) {
      return pool.slice(0, rules?.grantCap ?? 5);
    }
    return [];
  }
  const cap = rules?.grantCap ?? 5;
  const attrs = character?.attributes || {};
  let leanKey = "mental", best = -Infinity;
  for (const k of ["mental", "physical", "practical", "social"]) { const v = attrs[k] ?? 0; if (v > best) { best = v; leanKey = k; } }
  const out = [];
  const push = id => { if (id && !out.includes(id)) out.push(id); };
  for (const a of senseInAnchors(character, rules, table, traditionIndex)) push(a);   // anchors: always, by right (CCODE-1104: with the sense they chose)
  for (const a of (table.byLean?.[leanKey] || [])) push(a);     // lean-matched basics
  if (out.length < cap) for (const a of (table.byLean?.mental || [])) { if (out.length >= cap) break; push(a); } // fill from the caster spine
  return out.slice(0, cap);
}

/** ⛔ CCODE-1104 (R3, Erik 2026-08-31; the one list's D1): THE SENSE IS CHOSEN. HOW_IT_WORKS §1b promised a forced pick of one Tier-1 sense craft
 *  from any sect in the primary domain, and creation had no such step: each people was handed its own. The ruling's table is `rules.senseByDomain`.
 *  → { domain, own, pool }: `own` is the people's own sense (the anchor in the pool), or null for the three peoples with none. Pure. */
export function senseSlotFor(character, rules, traditionIndex = null) {
  const primary = character?.domains?.primary || character?.nativeTradition || character?.origin;
  const domain = primary && traditionIndex ? domainOfTradition(primary, traditionIndex) : null;
  const pool = Array.isArray(rules?.senseByDomain?.[domain]) ? [...rules.senseByDomain[domain]] : [];
  const own = (rules?.traditionNativeGrants?.[primary]?.anchors || []).find(a => pool.includes(a)) || null;
  return { domain, own, pool };
}

/** The anchors with the sense the character chose in place of their people's own. A choice is kept only from the same domain's list as the
 *  people's own sense (or, for a people with none, the primary's domain when the index is at hand); anything else changes nothing, so a save
 *  with no choice, or a choice from elsewhere, is granted what it always was. A people with no sense of its own takes the chosen one first. */
function senseInAnchors(character, rules, table, traditionIndex) {
  const anchors = [...(table?.anchors || [])], sc = character?.senseChoice;
  if (!sc || anchors.includes(sc)) return anchors;
  const lists = Object.values(rules?.senseByDomain || {}).filter(Array.isArray), home = lists.find(l => l.includes(sc));
  if (!home) return anchors;
  const own = anchors.find(a => home.includes(a));
  if (own) return anchors.map(a => (a === own ? sc : a));
  if (anchors.some(a => lists.some(l => l.includes(a)))) return anchors;           // their own sense is of another domain: the choice is not theirs to make
  const primary = character?.domains?.primary || character?.nativeTradition || character?.origin, dom = traditionIndex ? domainOfTradition(primary, traditionIndex) : null;
  if (dom && !(rules.senseByDomain[dom] || []).includes(sc)) return anchors;
  return [sc, ...anchors];
}

/** Grant any MISSING primary-tradition native basics at rank 1. Law 14: only ADDS — never lowers an
 *  owned rank (an already-earned basic keeps its rank), never removes. Idempotent. Returns granted ids. */
export function applyNativeGrants(character, rules, traditionIndex = null) {
  character.abilities = character.abilities || [];
  const owned = new Set(character.abilities.map(a => a.abilityId));
  const granted = [];
  for (const id of nativeGrantIdsFor(character, rules)) {
    if (!owned.has(id)) { character.abilities.push({ abilityId: id, level: 1, native: true }); owned.add(id); granted.push(id); }
  }
  return granted;
}

/** ⛔ THE FLAG IS THE ONLY THING THAT MAKES A BY-RIGHT CRAFT FREE, AND IT CAN BE LOST. `applyNativeGrants` stamps
 *  `native: true` on abilities it ADDS — so a craft you already owned when it became yours by right, or one an audit
 *  re-created, keeps counting against BREADTH forever. ⚠️ Measured 2026-09-07 on 7 of 17 real saves: Adelheid at
 *  level 1 was AT CAPACITY with zero chosen crafts, both of hers being unflagged by-right grants; Brayden's Brynjar
 *  the same with `disarm`; Silas counted 25 against a cap of 32 instead of 23.
 *  ⚑ THIS RE-STAMPS WHAT IS ALREADY OWNED. It can only ever FREE capacity, never take it: an id must be in the
 *  character's own by-right set to be touched, and the rank and every other field are left exactly as they are.
 *  PURE-ish (mutates the entries), idempotent, and it returns what it corrected so the player can be told. */
export function restampNativeGrants(character, rules, traditionIndex = null) {
  const owned = new Map((character?.abilities || []).map(a => [a.abilityId, a]));
  const fixed = [];
  for (const id of nativeGrantIdsFor(character, rules)) {
    const a = owned.get(id);
    if (a && !a.native && !a.baseline) { a.native = true; fixed.push(id); }
  }
  return fixed;
}

/** One-time retro: backfill missing primary-tradition native basics for existing characters. Versioned
 *  via a DISTINCT flag (`nativeGrantsVersion`) so it never collides with `retroLevelGrants`' grantsVersion
 *  (Q3). Law-14-safe (adds only, rank 1); idempotent (a second call grants nothing). Returns granted ids.
 *  ⚑ VERSION 2 (2026-09-07): it also RE-STAMPS by-right crafts that were already owned and never flagged — the
 *  capacity bug Erik found on Brayden's character. Bumping the version is what carries the repair to saves that
 *  already ran version 1. `restamped` rides on the returned array so the one caller can tell the player. */
export function retroNativeGrants(character, rules) {
  if ((character.nativeGrantsVersion || 0) >= 2) return [];
  const granted = applyNativeGrants(character, rules);
  const restamped = restampNativeGrants(character, rules);
  character.nativeGrantsVersion = 2;
  const out = [...granted];
  out.restamped = restamped;   // ⚠️ the array contract is unchanged for every existing reader
  return out;
}

/** SNG-131: seed a substrate-keeper origin's INNATE access base. A `origin.innatePrecursor[]` seeds the
 *  fabricated-substrate keepers (seraphic/abyssal) into `precursorAccess`; `origin.innateLivingCurrent[]`
 *  seeds the living-substrate keeper (rootkin) into `livingCurrentAccess`; `origin.braidAffinity.discount`
 *  stamps the center's braid discount. NOT a grant — it opens ACCESS (the ability still costs a level + a
 *  point to learn, then grows normally); the innate floor + earned growth Erik ruled. Each seeded id is
 *  VALIDATED against the catalog's powerSystem so a mis-authored id can never create a false access.
 *  Idempotent (adds only what's missing) and Law-14-safe. Returns the newly-seeded ability ids. */
export function seedInnateSubstrate(character, originRecord = {}, catalog = {}, backgroundRecord = {}) {
  character.precursorAccess = character.precursorAccess || [];
  character.livingCurrentAccess = character.livingCurrentAccess || [];
  character.wildCurrentAccess = character.wildCurrentAccess || [];
  const seeded = [];
  const seed = (ids, list, sys) => {
    for (const id of ids || []) {
      // ⛔ CCODE-219: ASK THE FILE, NOT THE PHYSICS. "Is this a wild-current craft?" is a question about
      // which family it belongs to, and SNG-535 made every one of them `combination` - true about its
      // physics and useless for this. `packSystem` is the file's own answer and it did not change.
      // ⚠️ `powerSystem` is still accepted, so a craft authored the old way keeps working.
      const rec = catalog[id];
      if (rec && (rec.packSystem === sys || rec.powerSystem === sys) && !list.includes(id)) { list.push(id); seeded.push(id); }
    }
  };
  seed(originRecord.innatePrecursor, character.precursorAccess, "precursor");
  seed(originRecord.innateLivingCurrent, character.livingCurrentAccess, "living_current");
  seed(originRecord.wildCurrent, character.wildCurrentAccess, "wild_current"); // SNG-140: the Wild Half (churnfolk/abyssal)
  // SNG-261 §B: a BACKGROUND can carry the same innate marking, and until now nothing read it. `backgrounds
  // .precursor_marked` has named `address_sense` since it was authored, Loki has carried that background the
  // whole time, and this function was only ever called with an ORIGIN record — so the key was unreachable and
  // the entire precursor system never opened for anyone. The content was right; the seeder never looked.
  // Origin is what people you are FROM; a background is what happened TO you, and a precursor marking is the
  // second kind — which is exactly why it alone fell through origin-keyed seeding.
  seed(backgroundRecord.innatePrecursor, character.precursorAccess, "precursor");
  seed(backgroundRecord.innateLivingCurrent, character.livingCurrentAccess, "living_current");
  seed(backgroundRecord.wildCurrent, character.wildCurrentAccess, "wild_current");
  character.braidDiscount = originRecord.braidAffinity?.discount || 0; // derived; harmless to restamp
  return seeded;
}

/** SNG-227 §3a/§3c: practiced power costs less, but the CHARACTER-LEVEL discount no longer runs away — it is
 *  -1 per TEN levels (was per two), so a skill never bottoms to the floor from level alone (L20 base-8 = 7,
 *  not 4). The FLOOR is now a destination you EARN through the rank discount (-1 per ability rank, from
 *  practice), floored at half the base. So a freshly-learned skill starts near BASE (expensive, §3c) and
 *  audibly cheapens as you master it — energy stays a real resource all game. All three knobs live in
 *  rules.leveling (§4, tunable — rebalance is a JSON edit). */
export function effectiveEnergyCost(abilityDef, character, rules) {
  const base = abilityDef?.energyCost ?? rules.energy?.defaultActionCost ?? 5;
  const lv = rules.leveling || {};
  const owned = (character.abilities || []).find(a => a.abilityId === abilityDef?.id);
  const levelDiscount = Math.floor(((character.level || 1) - 1) / 10) * (lv.energyEfficiencyPerTenLevels ?? 1);
  const rankDiscount = Math.max(0, (owned?.level ?? 1) - 1) * (lv.rankEnergyDiscount ?? 1);
  const floor = Math.max(1, Math.ceil(base * (lv.minEnergyCostFraction ?? 0.5)));
  return Math.max(floor, base - levelDiscount - rankDiscount);
}

/** SNG-105: energy a given recovery restores for THIS character — scaled with the pool so a night's
 *  rest is always ~the same FRACTION of maxEnergy, not a flat amount that shrinks as the pool grows.
 *  `max(flat base, round(fraction × maxEnergy))` — the flat base is a floor, so low levels never get
 *  worse than today; scaling only ever adds. Fractions live in rules.recoveryFractions (tunable). */
export function recoveryEnergy(kind, character, rules) {
  const entry = rules?.recovery?.[kind];
  const base = typeof entry === "number" ? entry : (entry?.energy || 0);
  const frac = rules?.recoveryFractions?.[kind] ?? 0;
  return Math.max(base, Math.round(frac * (character?.maxEnergy || 100)));
}

export function spendSubPoint(character, sub, rules) {
  const cap = rules.leveling?.subAttributeCap ?? 6;
  if (!SUBS.includes(sub) || (character.pendingSubPoints || 0) < 1) return false;
  if (character.subAttributes[sub] >= cap) return false;
  character.subAttributes[sub]++;
  character.pendingSubPoints--;
  syncParentAttributes(character);
  // ⛔ SNG-356 — THE RANK PAYS THE MOMENT IT IS BOUGHT, not on the next login. Reconcile step 29 does
  // the retroactive pass, but a grant that only ever arrives through a MIGRATION is a grant the player
  // never sees land — they would spend a point, watch nothing change, and read the ladder as a lie.
  // Both paths call the same applyLadderGrants against the same high-water mark, so they cannot disagree
  // and cannot double-pay.
  if (rules?.subAttributeLadder) { applyLadderGrants(character, rules.subAttributeLadder); applyLadderBonuses(character, rules.subAttributeLadder); }   // CCODE-873: and a rung that pays once
  return true;
}

/** ⛔ R20 (ERIK 2026-09-01) — NO TIER GATE ON TRAINING. IT UNLOCKS GLOBALLY AT LEVEL 10.
 *
 *  ⚠️ R19 IS RETRACTED. It gated rank-up on tier N+2 opening; under R12's bands that put T1 at L21, T2 at
 *  L35, T3 at L48. Measured against Silas (L30, 31 crafts stuck at rank 1) the gate reached **3%** of
 *  them, and the N+1 variant I proposed reached 16%.
 *
 *  ⛔ NEITHER TIER GATE WORKS, BECAUSE A PLAYED SHEET IS NOT TIER-SORTED. His stuck crafts run T1–T5 plus
 *  13 custom records with no tier at all. R17's entire case for cheap training was those 31 crafts, and a
 *  tier gate reached almost none of them. ✅ Corroborated across all 16 saves: 12 of 16 characters hold
 *  ZERO rank-2 crafts, and the most anyone banks is 3 skill points. Rank-up barely happens; the gate was
 *  throttling something already rare.
 *
 *  ✅ WHAT SURVIVES OF R19'S INTENT: you still cannot deepen at level 1 — acquisition leads (R14: 1–10
 *  personal), deepening follows. ⛔ WHAT IT DROPS: the pretence that a character's shelf sorts by tier.
 *
 *  ⚠️ OI-21 IS UNCHANGED — tier IV/V stay practice-and-GM only until Erik's pass. That is not a tier
 *  GATE on training; it is a statement that the deepest crafts are not bought at all.
 *  Returns {ok, why, opensAt}. Pure. */
function num(v, d) { const n = Number(v); return Number.isFinite(n) ? n : d; }

export function trainableTier(ability, character, rules) {
  const t = abilityTier(ability);
  const topBought = num(rules?.leveling?.maxTrainableTier, 3);
  if (t > topBought) return { ok: false, why: `tier ${t} crafts deepen through use, not training`, opensAt: null };
  const opensAt = num(rules?.leveling?.trainingUnlockLevel, 10);
  return (character?.level || 1) >= opensAt
    ? { ok: true, why: null, opensAt }
    : { ok: false, why: `training opens at level ${opensAt}`, opensAt };
}

export function rankUpAbility(character, abilityId, rules, opts = {}) {
  const owned = character.abilities.find(a => a.abilityId === abilityId);
  if (!owned) return { ok: false, why: "not known" };
  // ⛔ CCODE-199: A STAGE CRAFT CANNOT BE BOUGHT. `progression: "stage"` means the rank rides the
  // companion bond, so a skill point spent here would be a point burned in silence — the rank would not move
  // and nothing would say why. Refused by name, with the reason a player can act on.
  if (opts.catalog?.[abilityId]?.progression === "stage")
    return { ok: false, why: "this one deepens with the bond, not with points" };
  const max = rules.leveling?.maxAbilityRank ?? 3;
  if (owned.level >= max) return { ok: false, why: "already mastered" };
  // ⛔ R19 — RANK 3 IS NOT FOR SALE AT ANY PRICE. It is earned in use or granted; breadth cannot buy the
  // thing depth earns. ⚠️ THIS MUST COME BEFORE THE ATTRIBUTE GATE: a rank-3 purchase is refused because
  // it is a PURCHASE, not because the character is short an attribute. Placed after the gate, the reason
  // string blamed the attribute — and a smoke test then passed by matching "rank 3" in the wrong message.
  if (!opts.viaPractice && owned.level + 1 >= 3)
    return { ok: false, why: "rank 3 is earned in use, never bought" };
  const req = rules.leveling?.rankLevelReq?.[String(owned.level + 1)] ?? 1;
  if (character.level < req) return { ok: false, why: `requires level ${req}` };
  if (owned.level + 1 >= 3 && opts.attributeGates) {
    const g = meetsRank3Gate(character, abilityId, opts.attributeGates);
    if (!g.ok) return { ok: false, why: g.why };
  }
  // SNG-BATCH-5: affordability last — cross-class abilities cost 2x (opts.catalog resolves the class)
  const ab = (opts.catalog || {})[abilityId];
  // ⛔ R17 — TRAINING TO RANK 2 COSTS `tierPrice`, WITH NO BAND COMPONENT. Deepening something you already
  // hold should cost LESS than acquiring something new, and it does: a far tier-III costs 4 to learn and 2
  // to deepen. ⚠️ R8's `tierPrice + band` is RETRACTED — it priced the mechanism at its own purpose.
  //
  // ⛔ THE EVIDENCE (Silas, L30, measured): 40 abilities — 5 at rank 3, 4 at rank 2, and 31 STUCK AT RANK 1.
  // His `radiant_lance` has never come up, not once. Practice ranks what the scenarios call for; training
  // is the only road for the other 31. Raising its price punishes exactly the case it exists to serve.
  //
  // ⛔ AND RANK 3 IS NOT FOR SALE AT ANY PRICE. It is earned in play or granted — breadth cannot buy it.
  if (!opts.viaPractice) {
    const gate = trainableTier(ab, character, rules);
    if (!gate.ok) return { ok: false, why: gate.why, opensAt: gate.opensAt };
  }
  const cost = opts.viaPractice ? 0 : tierPrice(ab, opts.skillCapacity);
  if (!opts.viaPractice && (character.skillPoints || 0) < cost) return { ok: false, why: cost > 1 ? `training costs ${cost} points` : "no points" };
  owned.level++;
  if (!opts.viaPractice) character.skillPoints -= cost;
  return { ok: true, newRank: owned.level, viaPractice: !!opts.viaPractice, cost };
}

// ---------- ability-arch v2: depth is EARNED, not bought ----------

/** Rank 2 (Practiced) lands AUTOMATICALLY the moment an ability has been used enough (and the level
 *  bar is met) — no skill point, no player click. Call after recordUse(). Returns the abilityIds that
 *  advanced this call, so the caller can toast them. Rank 3 is never automatic (see markDefiningMoment):
 *  it is a defining moment the GM marks. A pending branch fork blocks the auto-advance — a fork is a
 *  permanent A-xor-B choice (Law 9), so the player must pick it; the fork chooser then advances. */
export function autoAdvancePracticedRanks(character, rules, opts = {}) {
  const advanced = [];
  for (const owned of character.abilities || []) {
    if (owned.level !== 1) continue;                       // only rank 1 → 2 is automatic
    if (!practicedForRank(character, owned.abilityId, 2, rules)) continue;
    const req = rules.leveling?.rankLevelReq?.["2"] ?? 1;
    if ((character.level || 1) < req) continue;            // the level bar still holds
    if (opts.branchForks && forkPending(character, owned.abilityId, 2, opts.branchForks)) continue;
    owned.level = 2;
    advanced.push(owned.abilityId);
  }
  return advanced;
}

/** Rank 3 (Mastered) — the defining moment. GM-driven only (the markDefiningMoment op), never
 *  automatic. The engine guards it so mastery can never be handed to an unpracticed craft: the
 *  ability must be at rank 2, practiced to the rank-3 use threshold, past its rank3Min attribute gate,
 *  and past the level bar. The GM narrates the breakthrough; the engine decides whether it lands. */
export function markDefiningMoment(character, abilityId, rules, opts = {}) {
  const owned = (character.abilities || []).find(a => a.abilityId === abilityId);
  if (!owned) return { ok: false, why: "not known" };
  const max = rules.leveling?.maxAbilityRank ?? 3;
  if (owned.level >= max) return { ok: false, why: "already mastered" };
  if (owned.level < 2) return { ok: false, why: "not yet practiced — rank 2 comes first" };
  if (!practicedForRank(character, abilityId, owned.level + 1, rules)) return { ok: false, why: "not practiced enough for mastery yet" };
  const req = rules.leveling?.rankLevelReq?.[String(owned.level + 1)] ?? 1;
  if ((character.level || 1) < req) return { ok: false, why: `requires level ${req}` };
  if (opts.attributeGates) {
    const g = meetsRank3Gate(character, abilityId, opts.attributeGates);
    if (!g.ok) return { ok: false, why: g.why };
  }
  if (opts.branchForks && forkPending(character, abilityId, owned.level + 1, opts.branchForks)) {
    return { ok: false, why: "fork", forkPending: true }; // caller resolves the fork, then re-calls
  }
  owned.level++;
  return { ok: true, newRank: owned.level, opened: openAccessFor(character, abilityId, owned.level, opts.catalog) };
}

/** SNG-261 §B — MASTERY OPENS A DOOR THE FICTION ALREADY OPENED.
 *
 *  SNG-011 says precursor access is unlocked "only when the fiction earns it — a live remnant answers, a quest
 *  concludes, OLD ROADS MASTERY, a teacher". Every one of those routes ran through the GM emitting
 *  `unlockPrecursor`, and measured, that op HAS NEVER ONCE FIRED. A door with exactly one key, held by a
 *  narrator that has never used it, is a locked door — and "mastery unlocks it" was a rule the engine simply
 *  did not have. This is the deterministic route: reach rank 3 in a craft whose own rank-3 text describes
 *  touching Precursor work, and the door opens because you did the thing, not because a narrator remembered.
 *
 *  DECLARED, NOT INFERRED. It reads an explicit `opensAccess` on the rank node rather than pattern-matching
 *  prose — a regex over `grants` would open doors on a rewording, which is the class of bug the named-field
 *  discipline exists to prevent. The GM op still works and is still the route for remnants, quests and
 *  teachers; this adds the one route that was always meant to be mechanical.
 *
 *  Every declared id is validated against the catalog AND against its own powerSystem — the same guard the
 *  unlock op uses — so a typo or a wrong-system id opens NOTHING rather than opening the wrong thing. */
const ACCESS_LIST = { precursor: "precursorAccess", living_current: "livingCurrentAccess", wild_current: "wildCurrentAccess" };
export function openAccessFor(character, abilityId, rank, catalog = {}) {
  const cat = catalog || {};
  const node = ((cat[abilityId]?.tree) || []).find(t => Number(t?.rank) === Number(rank));
  const decl = node?.opensAccess;
  if (!decl) return [];
  const system = typeof decl === "string" ? decl : decl.system;
  const listKey = ACCESS_LIST[system];
  const ids = (typeof decl === "string" ? [] : (decl.abilityIds || [])).filter(Boolean);
  if (!listKey || !ids.length) return [];
  const opened = [];
  for (const id of ids) {
    const target = cat[id];
    if (!target || target.powerSystem !== system) continue;   // never the wrong system, never a typo's target
    if ((character[listKey] || []).includes(id)) continue;
    character[listKey] = [...(character[listKey] || []), id];
    opened.push({ abilityId: id, name: target.name || id, system,
      via: (typeof decl === "object" && decl.via) || `mastering ${cat[abilityId]?.name || abilityId}` });
  }
  return opened;
}

/** SNG-003 access rule: own tradition at face value; valley folk take any system
 *  natively (their flexibility); harmonic/radiant may cross-train into
 *  valley_craft at +crossTraditionLevelPenalty levelReq; the OTHER civilization's
 *  tradition stays closed. Returns effective levelReq, or null if forbidden. */
/** ⛔ R12 (ERIK 2026-09-01) — OPTION 2: WHEN A CRAFT BECOMES AVAILABLE IS DERIVED, NOT AUTHORED.
 *
 *  **Tier sets the band; `energyCost` places the craft inside it.** Both fields already sit on all 414
 *  crafts, so the corpus arrives as a CURVE rather than the staircase `levelReq` produced — under the old
 *  field 148 crafts opened at level 1 and then nothing moved until level 21.
 *
 *  ⚠️ TIER 1 IS FLAT AT LEVEL 1 by design (R15): a level-1 character sees every tier-1 craft they could
 *  pick. Spreading them inside a band would contradict the ruling that governs creation.
 *  ⚠️ Within tiers II–V a craft's position is its energyCost's PERCENTILE among its own tier — not a raw
 *  ratio — so a tier whose costs cluster still spreads across its whole band instead of bunching.
 *  ⚠️ `levelReq` REMAINS THE FALLBACK for a craft with no tier and no energyCost, so nothing regresses. */
export function unlockLevelFor(ability, rules, catalog = null) {
  // ⛔ R12'S CURVE IS THE ACQUISITION SHELF — AND SOME CRAFTS ARE NEVER ON IT.
  //
  // ⚠️ A BRAID IS MADE, NOT BOUGHT. `braids.js` already derives a combination's `levelReq` from its
  // PARENTS' ranks; re-deriving it from a tier band would overrule the braid model with a shelf rule and
  // push `chord_of_mending` (tier II but energyCost 10) from level 2 out to level 20.
  //
  // ⚠️ PRECURSOR / LIVING-CURRENT / WILD-CURRENT ARE GRANTED PER ABILITY, IN FICTION — a remnant, a quest,
  // a teacher, or being born to the substrate. `effectiveLevelReq` already gates them on their access
  // list; the ordinary shelf curve must not gate them a second time. Same for `learned`, which is
  // GM-granted and, as the existing comment says, "already personal".
  const sys = ability?.powerSystem;
  if (sys === "combination" || sys === "learned" || isPrecursorArt(ability)
      || sys === "living_current" || sys === "wild_current") return ability?.levelReq || 1;

  const bands = rules?.leveling?.tierUnlockBands;
  const t = abilityTier(ability);
  const band = bands?.[String(t)];
  if (!band) return ability?.levelReq || 1;
  const start = Math.max(1, Number(band.start) || 1);
  const end = Math.max(start, Number(band.end) || start);
  if (end === start) return start;
  const cost = Number(ability?.energyCost);
  if (!Number.isFinite(cost)) return start;
  // percentile of this craft's cost among its OWN tier, so a clustered tier still uses its whole band
  let below = 0, total = 0;
  for (const other of Object.values(catalog || {})) {
    if (abilityTier(other) !== t) continue;
    const c = Number(other?.energyCost);
    if (!Number.isFinite(c)) continue;
    total++; if (c < cost) below++;
  }
  const pct = total > 1 ? below / (total - 1) : 0;
  return start + Math.round(pct * (end - start));
}

export function effectiveLevelReq(ab, character, rules, catalog = null) {
  if (!ab) return null;
  const sys = ab.powerSystem, origin = character.origin;
  // ⛔ R12 — WHEN A CRAFT BECOMES AVAILABLE IS DERIVED FROM (tier, energyCost), NOT AUTHORED. Under the old
  // `levelReq` field the WHOLE CORPUS was learnable by level 5. ⚠️ Without a catalog the percentile cannot
  // be computed and every craft in a tier lands on its band START — coarser, but never wrong.
  const base = unlockLevelFor(ab, rules, catalog);
  if (sys === "learned") return base; // GM-granted, already personal
  if (isPrecursorArt(ab)) {
    // SNG-011: the Precursor tier is never offered at creation or ordinary
    // level-up — access is unlocked per-ability in fiction (remnant, quest,
    // Old Roads mastery, a teacher). See character.precursorAccess.
    // SNG-131: a substrate-keeper origin (seraphic/abyssal) is SEEDED an innate precursor base at
    // creation, so its `address_sense`/`latticespeak` sit in precursorAccess by right of being what
    // they are — then grow like any skill (level + point). Everyone else still earns it in fiction.
    return (character.precursorAccess || []).includes(ab.id) ? base : null;
  }
  if (sys === "living_current") {
    // SNG-131: the LIVING-substrate parallel — the green current, innate to the life-keepers (rootkin),
    // seeded into livingCurrentAccess at creation. Locked for everyone else exactly like precursor is;
    // access is per-ability (the innate base), then grown by the normal level/point path.
    return (character.livingCurrentAccess || []).includes(ab.id) ? base : null;
  }
  if (sys === "wild_current") {
    // SNG-140: the TANGLED substrate — both currents wild, innate to the Wild Half (churnfolk/abyssal),
    // seeded into wildCurrentAccess at creation. Same per-ability innate-access gate as precursor/living;
    // deeper wild craft opens via unlockSubstrate (SNG-141). The wildness is in the RESOLVER, not the gate.
    return (character.wildCurrentAccess || []).includes(ab.id) ? base : null;
  }
  if (origin === "valley") return base;
  if (sys === origin) return base;
  if (sys === "valley_craft") return base + (rules?.leveling?.crossTraditionLevelPenalty ?? 1);
  return null; // harmonic <-> radiant: closed
}

/** SNG-BATCH-10 Phase 1: the domain gate — enforced in the ENGINE, not just the picker.
 *  Reads the great-circle geometry via domainAccess (traditions.json). Only applies once a
 *  character has crystallized/picked domains; legacy (no domains) stays open. Braid combinations
 *  and artifact grants never route through learnAbility, so those crossings are unaffected. */
export function domainGateFor(ab, character, traditionIndex, catalog = null, skillCapacity = null) {
 // registry:internal
  // SNG-089: an Accord craft is FREELY ACCESSED — ungated by origin/domain/ring-distance. It still
  // costs a point (base 1); the tuition is the journey to the waygate, not a domain gate.
  if (ab?.accord) return { allowed: true, penalty: 1, band: "accord" };
  // ⛔ R22 — AN OBJECT THAT GRANTS A CRAFT REMOVES THE ACCESS BARRIER, AND ONLY THAT. A tome, a precursor
  // artifact, a quest item and a miracle grant are one mechanism; holding it opens the door, and the
  // character still pays the points, still meets the level, still has the breadth to hold it.
  // ⚠️ THE BAND IS REPORTED AS `granted` RATHER THAN FAKED AS `primary` — the price must not silently
  // become a home price. `bandCostFor` maps an unknown band from the verdict's own penalty, so a granted
  // craft keeps whatever distance it truly sits at.
  if (ab?.id && (character?.grantedAccess || []).includes(ab.id)) {
    const real = (traditionIndex && character?.domains?.primary)
      ? domainAccess(ab, null, character.domains, traditionIndex, domainOpts(character, catalog, traditionIndex, skillCapacity))
      : null;
    return { allowed: true, penalty: real?.penalty ?? 1, band: "granted", lean: real?.lean,
      leanSurcharge: real?.leanSurcharge, reason: "an object you carry opens this craft to you" };
  }
  if (!traditionIndex || !character?.domains?.primary) return { allowed: true, penalty: 1, band: "open" };
  return domainAccess(ab, null, character.domains, traditionIndex, domainOpts(character, catalog, traditionIndex, skillCapacity));
}

// ---------- SNG-101: domain promotion (raise a domain's ceiling; foreclose its antipode) ----------

/** Ranks earned in a people (sum of owned ability levels of that tradition). */
function inDomainRanks(character, traditionId, catalog, index) {
  let n = 0;
  for (const o of character.abilities || []) { const ab = catalog?.[o.abilityId]; if (ab && traditionOf(ab, index) === traditionId) n += o.level || 0; }
  return n;
}

/** ⛔ R9/R16 — HOW FAR A CHARACTER HAS LEANED, measured in BREADTH **and** DEPTH.
 *
 *  Erik: "lean can measure a combination — breadth (count of skills) and depth (tier and ranks)."
 *  weight(tradition) = Σ over its crafts of (tier × rank). Breadth enters as the NUMBER of terms,
 *  craft depth as `tier`, practice depth as `rank`. One expression, nothing bolted on.
 *
 *  ⚠️ MULTIPLICATIVE ON PURPOSE. Under `tier × rank` a Tier-V is three times more lean-efficient per
 *  point than a Tier-I, so buying the cheapest craft you can and grinding it — the obvious exploit — is
 *  the WORST opening move rather than the best. Additive weight gives the T5 only a 1.4× edge.
 *  ⚠️ And rank 3 is GM-only, so the top of the range cannot be self-served at all. */
export function axisWeights(character, catalog, index) {
  const out = {};
  if (!catalog || !index) return out;
  for (const o of character?.abilities || []) {
    const ab = catalog[o.abilityId];
    if (!ab) continue;
    const trad = traditionOf(ab, index);
    if (!trad) continue;
    out[trad] = (out[trad] || 0) + abilityTier(ab) * Math.max(0, Number(o.level) || 0);
  }
  return out;
}

/** SNG-101: is a chosen domain eligible for promotion up one station? domainKey ∈ {tertiary, secondary}.
 *  Reads the SNG-100b standing bar + the `promotion` thresholds. Returns {eligible, to, trad, missing[]}.
 *  Never mutates. `opts.catalog` + `opts.traditionIndex` needed for the in-domain-rank / ceiling checks. */
export function promotionEligible(character, domainKey, rules, opts = {}) {
  const trad = character?.domains?.[domainKey];
  const to = domainKey === "tertiary" ? "secondary" : domainKey === "secondary" ? "primary" : null;
  if (!trad || !to) return { eligible: false, to: null, trad: null, missing: ["not a promotable domain"] };
  const p = (rules?.promotion || {})[domainKey === "tertiary" ? "tertiaryToSecondary" : "secondaryToPrimary"] || {};
  const missing = [];
  const { score } = standingWithPeople(character, trad, rules);
  if (score < (p.minReputation ?? 8)) missing.push(`deeper standing with this people (${score}/${p.minReputation ?? 8})`);
  if ((p.requiresTeacher ?? true)) { const t = character?.teachers?.[trad]; if (!(t && t.met && t.willing)) missing.push("a willing teacher of this people"); }
  if (p.minInDomainRanks && inDomainRanks(character, trad, opts.catalog, opts.traditionIndex) < p.minInDomainRanks)
    missing.push(`more of their craft practiced (${inDomainRanks(character, trad, opts.catalog, opts.traditionIndex)}/${p.minInDomainRanks} ranks)`);
  if (p.requiresRegionStanding) { const total = Object.values(character?.regionsKnown || {}).reduce((a, b) => a + b, 0); if (total < (p.minRegionTurns ?? 12)) missing.push("more time spent among their people (region presence)"); }
  if (p.requiresCeilingExhausted && opts.catalog && opts.traditionIndex) {
    // ⛔ R21 (CCODE-864): "exhausted" is the station's own ceiling, which is tier IV for a secondary now; it read a fixed III, and by levelReq, which stopped being the tier in CCODE-340
    const ceil = character.domainCeilings?.[trad] ?? STATION_CEILING[domainKey], roman = ["", "I", "II", "III", "IV", "V"][ceil] || String(ceil);
    const owned = (character.abilities || []).filter(o => { const ab = opts.catalog[o.abilityId]; return ab && traditionOf(ab, opts.traditionIndex) === trad && abilityTier(ab) >= ceil; });
    if (!owned.length || owned.some(o => o.level < 2)) missing.push(`their Tier-${roman} craft mastered to rank 2 (you've not yet exhausted what your ${domainKey} allows)`);
  }
  return { eligible: missing.length === 0, to, trad, missing };
}

/** SNG-101: apply a promotion. Raises the domain's ceiling and forecloses its antipode. Additive only —
 *  never lowers a ceiling, never strips an ability (Law 14; throws if it would). Callers must have
 *  confirmed via the UI (Law 9) and checked promotionEligible; `opts.force` skips the eligibility re-check
 *  for tests. `opts.traditionIndex` is required to resolve the antipode. */
export function promote(character, domainKey, rules, opts = {}) {
  const trad = character?.domains?.[domainKey];
  const to = domainKey === "tertiary" ? "secondary" : domainKey === "secondary" ? "primary" : null;
  if (!trad || !to) return { ok: false, why: "not a promotable domain" };
  if (!opts.force) { const e = promotionEligible(character, domainKey, rules, opts); if (!e.eligible) return { ok: false, why: e.missing.join("; ") }; }
  const newCeiling = STATION_CEILING[to];   // ⛔ R21 (CCODE-864): primary 5, secondary 4
  character.domainCeilings = character.domainCeilings || {};
  const cur = character.domainCeilings[trad] ?? STATION_CEILING[domainKey];
  if (newCeiling < cur) throw new Error("a promotion must never lower a ceiling");
  character.domainCeilings[trad] = Math.max(cur, newCeiling);
  // foreclose the antipode (directional — closes new native learning/ranking; owned ground & braids stay)
  const anti = opts.traditionIndex ? antipodeOf(trad, opts.traditionIndex) : null;
  let foreclosedAntipode = null;
  // ⛔ R9/R16 — NOTHING FORECLOSES ANY MORE. Raising a domain used to shut its antipode; the axis is
  // now held by a price and a ceiling that both move with `lean`, so there is nothing to close.
  return { ok: true, trad, to, newCeiling, foreclosedAntipode };
}

// ---------- SNG-102: domain acquisition (join a new people mid-play, at Tier I) ----------

/** SNG-102: may the character acquire this new tradition as a domain? Every gate must clear: not
 *  already held, not foreclosed, not the closed antipode of primary/secondary, and the SNG-100b
 *  standing bar (willing teacher or tome + reputation ≥ acquisitionThreshold). Pure. {ok, reason}. */
export function acquirable(character, traditionId, rules, opts = {}) {
  const idx = opts.traditionIndex;
  if (!traditionId || !idx?.byId?.[traditionId]) return { ok: false, reason: "not a real people of the circle" };
  const d = character?.domains || {};
  if ([d.primary, d.secondary, d.tertiary, ...(character?.domainsAcquired || [])].includes(traditionId)) return { ok: false, reason: "already a domain you hold" };
  // ⛔ R9/R16 RETIRED THE CLOSED-OPPOSITE RULE THIS REFUSED ON. It read "the braid is the only road" — a
  // rule CCODE-339 had already replaced and R16 has now finished replacing. ⚠️ Joining the far pole of your
  // own axis is now governed by the SAME standing bar as joining anyone else: their teacher or their tome,
  // and reputation earned. It is not free, it is simply no longer forbidden.
  const a = rules?.acquisition || {};
  const { score } = standingWithPeople(character, traditionId, rules);
  if (score < (a.minReputation ?? 8)) return { ok: false, reason: `deeper standing with this people (${score}/${a.minReputation ?? 8})` };
  if (a.requiresTeacherOrTome ?? true) {
    const t = character?.teachers?.[traditionId];
    const tome = (character?.tomes || []).includes(traditionId);
    if (!((t && t.met && t.willing) || tome)) return { ok: false, reason: "a willing teacher of this people, or their tome" };
  }
  return { ok: true };
}

/** SNG-102: join a people as a new domain. Enters at Tier I; forecloses the acquired people's antipode
 *  (the same directional foreclosure as promotion). Additive only — pushes a string, sets a ceiling,
 *  appends a foreclosure. Never removes. `opts.force` skips the acquirable re-check (tests/committed UI). */
export function acquireDomain(character, traditionId, rules, opts = {}) {
  if (!opts.force) { const a = acquirable(character, traditionId, rules, opts); if (!a.ok) return { ok: false, why: a.reason }; }
  character.domainsAcquired = character.domainsAcquired || [];
  if (!character.domainsAcquired.includes(traditionId)) character.domainsAcquired.push(traditionId);
  character.domainCeilings = character.domainCeilings || {};
  if (character.domainCeilings[traditionId] == null) character.domainCeilings[traditionId] = rules?.acquisition?.startingCeiling ?? STATION_CEILING.acquired;
  const anti = opts.traditionIndex ? antipodeOf(traditionId, opts.traditionIndex) : null;
  let foreclosedAntipode = null;
  // ⛔ R9/R16 — NOTHING FORECLOSES ANY MORE. Raising a domain used to shut its antipode; the axis is
  // now held by a price and a ceiling that both move with `lean`, so there is nothing to close.
  return { ok: true, traditionId, foreclosedAntipode };
}

/** SNG-101: the additive per-character access state domainAccess consults (all absent-tolerant). */
export function domainOpts(character, catalog = null, index = null, skillCapacity = null) {
 // registry:internal
  return { foreclosed: character?.foreclosed, domainCeilings: character?.domainCeilings, domainsAcquired: character?.domainsAcquired,
    // ⚠️ R16: absent weights read as lean 1.0 — which is the TRUE value for a character who has never
    // touched the far pole, and the conservative reading when the catalog was not supplied.
    axisWeights: (catalog && index) ? axisWeights(character, catalog, index) : null,
    skillCapacity: skillCapacity || null };
}


/** SNG-100b: the capstone standing bar the accessGates fiction (SNG-049/050) always described but no
 *  code enforced — "rank IV–V of a pole-tradition requires deep standing: a willing teacher + earned
 *  reputation with that people. Greatness is taught, not bought." Below the capstone tier there is no
 *  bar. SNG-101 promotion / SNG-102 acquisition reuse this with their own thresholds via opts
 *  (`force` applies the bar regardless of tier; `threshold`/`requiresTeacher` override the defaults).
 *  Returns {ok, why}. */
export function meetsStandingBar(character, traditionId, tier, rules, opts = {}) {
  const g = rules?.capstoneStanding || {};
  const T = Number(tier) || 1;
  if (!opts.force && T < (g.capstoneTier ?? 4)) return { ok: true }; // entry/mid tiers stand open
  if (!traditionId) return { ok: true };
  const threshold = opts.threshold ?? g.capstoneThreshold ?? 10;
  const requiresTeacher = opts.requiresTeacher ?? g.requiresTeacher ?? true;
  const { score } = standingWithPeople(character, traditionId, rules);
  if (score < threshold) return { ok: false, why: `deep standing with this people is not yet earned (standing ${score} of ${threshold})` };
  // SNG-126: a willing teacher can be the durable `teachers[trad]` (markTeacher, met-once) OR a TRAINER
  // travelling in your company right now (their presence sets the gate; part ways and it closes for tiers
  // not yet taken — Law 14 keeps what's already learned). One gate, two ways to satisfy it — no fork.
  const t = character?.teachers?.[traditionId];
  const companyTrainer = trainerFor(character).has(traditionId);
  if (requiresTeacher && !((t && t.met && t.willing) || companyTrainer)) return { ok: false, why: "greatness is taught, not bought — a willing teacher of this people is required for its capstones" };
  return { ok: true };
}

/** CCODE-830: whether they travel with whoever this craft is learned from. True for every craft no companion teaches. Pure. */
export const companionTeaches = (character, ab) => !ab?.companionTaught || !ab.companionId || (character?.companions || []).some(c => { const id = String(typeof c === "string" ? c : c?.id || c?.companionId || ""); return id === ab.companionId || id.startsWith(`${ab.companionId}_`); });

/** SNG-218 §1: THE SINGLE LEARN GATE. Run EVERY learn-gate term (access/level, domain, attribute, the
 *  capstone STANDING bar, capacity, affordability) and return {ok, why, gate?, cost, band, free} WITHOUT
 *  mutating. `learnAbility` performs this exact check before it writes, and the level-up UI reads it for
 *  the wheel's `reachable` flag and the Learn button — so suggestion, highlight and button can never
 *  disagree with the real gate again (the Cut-Thread bug: `reachable` checked level but not standing, so a
 *  standing-locked capstone read learnable). `gate` tags WHY it's blocked ('standing' → aspirational/"later",
 *  'capacity'/'cost'/'level'/'domain' → other) so the UI can render the reason without re-deriving it. */
export function canLearnAbility(character, abilityId, catalog, rules, opts = {}) {
  if ((character.abilities || []).some(a => a.abilityId === abilityId)) return { ok: false, why: "already known", gate: "owned" };
  const ab = catalog[abilityId];
  if (!ab) return { ok: false, why: "unknown ability", gate: "unknown" };
  // ⛔ CCODE-830: A COMPANION'S OWN CRAFT IS TAUGHT BY THAT COMPANION. Its ranks follow the bond and nothing else, "an absent bird grants nothing", and yet Ember's was for sale to somebody who had only ever travelled with Quill: three
  // points for a craft that can never grow. One already held stays held.
  if (!companionTeaches(character, ab)) { const who = String(ab.taughtBy || ab.companionId).replace(/\s*\(.*$/, ""); return { ok: false, why: `only ${who} can teach this, to somebody ${who} travels with`, gate: "companion" }; }
  // SNG-094: the DOMAIN gate (SNG-055) is authoritative for a character with domains — the legacy
  // effectiveLevelReq gates by `powerSystem === origin`, which returns null for every 24-tradition
  // ability whose powerSystem is an axis-file name (e.g. "reach_death_life"), so a native Ashwarden
  // could not learn their OWN people's craft at level-up. Here the domain gate decides access and the
  // ability's own levelReq is the level bar. Precursor keeps its per-ability fiction gate; accord open.
  const idx = opts.traditionIndex;
  // SNG-131: precursor AND living_current are per-ability innate-access systems (seeded by origin, then
  // grown) — both route to effectiveLevelReq's access gate, NOT the domain gate (else any rootkin-domain
  // character could learn the living current, defeating "innate to the people").
  const innateAccess = isPrecursorArt(ab) || ab.powerSystem === "living_current" || ab.powerSystem === "wild_current";
  let req = ab.accord ? (ab.levelReq || 1)
    : innateAccess ? effectiveLevelReq(ab, character, rules, opts.catalog || catalog || null)
    : (character?.domains?.primary && idx) ? (domainGateFor(ab, character, idx).allowed ? (ab.levelReq || 1) : null)
    : effectiveLevelReq(ab, character, rules, opts.catalog || catalog || null);
  // ⛔ ERIK 2026-09-13 — "If Orrin is a teacher who is willing, that qualifies a player to learn the craft."
  //
  // ⚑ THE RULING ANSWERS EXACTLY THE LINE THAT REFUSED. Measured on the live save: `break_the_line` and
  // `who_falls_first` come back band "adjacent", allowed false, reason "NEAR A PEOPLE IS NOT BEING OF THEM — NO
  // CAPSTONES". Marcher is kin to Silas's primary, so that people's entry and mid crafts stand open to him and
  // their capstones do not — and Orrun, a marcher who is willing to teach, is precisely the thing that answers
  // "you are near them but not of them".
  //
  // ⛑ AND IT IS NOT A NEW PRINCIPLE, IT IS A MISSING TERM. `acquirable` already asks for "a willing teacher of
  // this people, or their tome" before you may take the whole domain, and SNG-100b already turns a pole-tradition
  // capstone on "willing teacher + earned reputation". THE TEACHER WAS A TERM EVERYWHERE EXCEPT THE ONE GATE THAT
  // SAID NO. ⚠️ And it is a DURABLE, EARNED record — `character.teachers[tid].willing` is written by the GM's
  // `markTeacher` op when someone actually agrees to teach, not a flag a player can set.
  //
  // ⚠️ IT OPENS THE DOOR; IT DOES NOT CARRY YOU THROUGH. The level bar, the attribute gates and SNG-100b's
  // standing bar all still run below this line, so a willing teacher QUALIFIES you and the rest is still earned.
  const taughtTid = traditionOf(ab, idx);
  const taughtBy = taughtTid ? character?.teachers?.[taughtTid] : null;
  const willingTeacher = !!(taughtBy && taughtBy.willing);
  // CCODE-794 (Aevi's P54): a third people's craft above its tier said "your tertiary tops out at Tier II" at the head of its card and "outside your domains" at the foot
  if (req === null && !willingTeacher) return { ok: false, why: (character?.domains?.primary && idx && !innateAccess && domainGateFor(ab, character, idx).reason) || (character?.domains?.primary ? "outside your domains" : "wrong tradition"), gate: "domain" };
  if (req === null) req = ab.levelReq || 1;
  if (character.level < req) return { ok: false, why: `requires level ${req}${req !== (ab.levelReq || 1) ? " (cross-training)" : ""}`, gate: "level" };
  // SNG-BATCH-10: the great-circle domain gate — antipode closed, tier caps, capstone rule.
  const verdict = domainGateFor(ab, character, opts.traditionIndex, catalog, opts.skillCapacity);
  // ⛔ AND THE SAME RULING HERE, WHICH IS THE LINE THAT ACTUALLY REFUSED ORRUN'S TWO CRAFTS. ⚠️ The refusal is
  // reported back on success as `taughtBy`, because a craft you hold only because somebody taught you it is a
  // different fact from one your own people gave you — and a mechanism nobody can see is one nobody trusts.
  if (!verdict.allowed && !willingTeacher) return { ok: false, why: verdict.reason || "outside your domains", gate: "domain" };
  if (opts.attributeGates) {
    const g = meetsLearnGate(character, abilityId, opts.attributeGates);
    if (!g.ok) return { ok: false, why: g.why, gate: "attribute" };
  }
  // SNG-100b: the capstone standing bar — Tier IV–V of a pole-tradition additionally requires deep
  // standing with that people (willing teacher + earned reputation). This finally ENFORCES the
  // accessGates capstone rule (SNG-049/050) that shipped as fiction only. Folk/learned/precursor and
  // sub-capstone tiers pass untouched; the domain gate above still owns antipode/tier/closed-opposite.
  if (idx && abilityTier(ab) >= (rules?.capstoneStanding?.capstoneTier ?? 4)) {
    const trad = traditionOf(ab, idx);
    if (trad && !isFolkTradition(trad, idx)) {
      const bar = meetsStandingBar(character, trad, abilityTier(ab), rules);
      if (!bar.ok) return { ok: false, why: bar.why, gate: "standing" }; // aspirational — deepen standing to open it
    }
  }
  // ⛔ SNG-589 (Erik, in play) — "this ripe skill won't be learned because i'm at capacity… i thought we fixed
  // capacity to increase with minted and learned skills?"
  //
  // ⚑ THE RULE IS RULED, AND IT IS IN SPEC_SNG-260 §C IN AS MANY WORDS: "Braids, discoveries, and bonus/
  // story-granted skills are ALWAYS possible ON TOP of the base (they already bypass the cap by design…). So the
  // base cap defines the CHOSEN, point-bought kit; the extras are earned narrative breadth."
  //
  // ⚠️ TWO OF THE THREE EXEMPTIONS WERE BUILT AND THE THIRD WAS NOT. A `learned` power system skips this line;
  // a minted craft never counts against it (`breadthUsed` excludes `customAbilities`). ⛔ BUT A SKILL EARNED BY
  // PRACTICE DID NOT SKIP IT — and that is the purest case of the rule: the aspiration panel says "declare what
  // you're working toward — practice makes it free", the player spent TEN USES getting there, no point is paid,
  // and the cap on the point-bought kit refused it anyway.
  //
  // ⛑ `opts.free` IS EXACTLY THE RIGHT HOOK AND IT ALREADY MEANS THIS. Its two callers are the ripe aspiration
  // and a teacher's gift from a quest — earned and story-granted, the spec's own two categories. Nothing that
  // costs a point reaches it.
  //
  // ⚠️ AND THE REFUSAL NOW SAYS WHICH CAP IT IS, because "at skill capacity" over a craft the player EARNED
  // reads as a bug even when it is a rule, which is how this one hid: it is the bought-kit cap, and the sentence
  // has to say so.
  if (opts.skillCapacity && !opts.free && ab.powerSystem !== "learned" && atCapacity(character, opts.skillCapacity)) {
    return { ok: false, gate: "capacity",
      why: "your chosen kit is full for this level — deepen one you own, or earn this one through practice (a craft you earn sits on top of the cap)" };
  }
  // Affordability last. When domains are set, the ring-distance penalty is the cost multiplier
  // (supersedes the legacy home-class 2x); otherwise fall back to the legacy cross-class cost.
  // SNG-131: the center's braidAffinity — a cross-pole BRAID (a reach_* diameter-line) costs `braidDiscount`
  // less for valleyfolk (the one people who can braid the poles), floored at 1 (never free).
  const braidCut = (character.braidDiscount && String(ab.powerSystem || "").startsWith("reach_")) ? character.braidDiscount : 0;
  // SNG-260 §D: tier composes with distance inside learnPointCost — the ONE site — and the braid discount
  // still applies after, floored at 1 (never free). This branch used to compute the distance term inline,
  // which is precisely how a tier price could have shipped DEAD for every character with domains set.
  const cost = opts.free ? 0
    : Math.max(1, learnPointCost(ab, character, opts.skillCapacity,
        (opts.traditionIndex && character?.domains?.primary) ? verdict : null) - braidCut);
  if (!opts.free && (character.skillPoints || 0) < cost) return { ok: false, why: cost > 1 ? `costs ${cost} points (${verdict.band === "far" ? "distant domain" : "cross-class"})` : "no points", gate: "cost", cost, band: verdict.band };
  return { ok: true, free: !!opts.free, cost, band: verdict.band };
}

/** Learn a new ability (1 skill point). Every gate lives in canLearnAbility (§1 single source); this
 *  runs it, and only on `ok` does it mutate — so a UI check and the real write can never diverge. */
export function learnAbility(character, abilityId, catalog, rules, opts = {}) {
  const check = canLearnAbility(character, abilityId, catalog, rules, opts);
  if (!check.ok) return check;
  const asp = character.practice?.aspirations?.find?.(a => a?.abilityId === abilityId) || null;
  character.abilities.push({ abilityId, level: 1 });
  if (!opts.free) character.skillPoints = (character.skillPoints || 0) - check.cost;
  const settled = settleAspiration(character, abilityId, rules);
  if (!opts.free && check.cost > 0) {   // CCODE-831: it can be given back until the next turn
    const beat = Number(character.actionCount) || 0;
    character._justLearned = [...(character._justLearned || []).filter(l => l.beat === beat), { abilityId, cost: check.cost, beat, uses: Number(character.practice?.uses?.[abilityId]) || 0, ...(asp ? { asp, moved: settled?.moved || 0 } : {}) }];
  }
  return { ok: true, free: check.free, cost: check.cost, band: check.band, settled };
}

/** ⛔ CCODE-831 (Aevi's U29) — A CHANGE OF MIND, UNTIL THE NEXT TURN IS TAKEN. One press of Learn spent the points for good. The last craft paid for can be given back, with its
 *  points and any practice that moved into it. ⚠️ The last one first, because a craft may have been open only by way of the one before it. Once a turn is played, or the craft has been
 *  used or has deepened, it is theirs. Returns what can be given back, or null. Pure. */
export function canGiveBack(character) {
  const l = (character?._justLearned || []).at(-1);
  if (!l || l.beat !== (Number(character.actionCount) || 0)) return null;
  const held = (character.abilities || []).find(a => a.abilityId === l.abilityId);
  return held && (held.level || 1) === 1 && (Number(character.practice?.uses?.[l.abilityId]) || 0) === l.uses ? l : null;
}
export function giveBackCraft(character, abilityId) {
  const l = canGiveBack(character);
  if (!l || l.abilityId !== abilityId) return { ok: false, why: "That craft is yours now. It could only be given back until your next turn." };
  character.abilities = character.abilities.filter(a => a.abilityId !== abilityId);
  character.skillPoints = (character.skillPoints || 0) + l.cost;
  if (l.asp) {
    const left = l.uses - (l.moved || 0);
    if (left > 0) character.practice.uses[abilityId] = left; else if (character.practice?.uses) delete character.practice.uses[abilityId];
    character.practice.aspirations = [...(character.practice.aspirations || []), l.asp];
  }
  character._justLearned = character._justLearned.slice(0, -1);
  return { ok: true, cost: l.cost };
}

/** ⛔ ERIK 2026-09-12: "Hunter's strike is 10/10 but I already bought it at some point… at that point it should have transferred
 *  all my practice times to uses and cleared my aspiration. at this point I can't claim it, because i already have it and I don't
 *  want to lose the 10 practices… those should be enough to rank it to 2."
 *
 *  ⛔ TWO HALVES OF ONE HOLE, AND HE FOUND BOTH. Nothing cleared an aspiration when the craft was acquired by any other road — so
 *  a bought craft kept a finished aspiration for ever, holding one of his two slots and offering a ✓ that could not fire. And the
 *  ripe-claim path called `dropAspiration`, which DELETES the progress: practising a craft into existence threw that practice away
 *  at the moment of learning it, so a craft earned by practice always began at zero uses.
 *
 *  ⛑ THE PRACTICE TRANSFERS, because it is the same act counted twice. `aspirationRipe` is 10 and rank 2 wants 8 uses, so a craft
 *  practised into your hands arrives ready to rank — which is what he expects and what the authored numbers already say. ⚠️ ADDED,
 *  never assigned: a craft you had already used keeps those uses as well.
 *
 *  ⚠️ IT LIVES HERE AND NOT IN `practice.js` because that module imports THIS one (`discoveryKey`) — the same circular-import
 *  reason the `practiceRankReady` mirror at the top of this file exists, and the comment there says so. One implementation, and
 *  `practice.js` re-exports it so callers find it beside the rest of the aspiration verbs. Returns what moved, or null. */
export function settleAspiration(character, abilityId, rules = null) {
  const list = character?.practice?.aspirations;
  if (!Array.isArray(list)) return null;
  const asp = list.find(a => a && a.abilityId === abilityId);
  if (!asp) return null;
  const moved = Math.max(0, Number(asp.progress) || 0);
  character.practice.aspirations = list.filter(a => a !== asp);
  if (moved > 0) {
    character.practice.uses = character.practice.uses || {};
    character.practice.uses[abilityId] = (Number(character.practice.uses[abilityId]) || 0) + moved;
  }
  const uses = Number(character.practice.uses?.[abilityId]) || 0;
  const need = Number(rules?.practice?.useRankThreshold?.["2"]) || null;
  return { abilityId, moved, uses, rankReady: need != null ? uses >= need : null, need };
}

// ---------- GM-generated abilities (earned in fiction, clamped by engine) ----------

/** Validate a GM-proposed new ability. Returns a safe def or null.
 *
 *  SNG-250 §3 (CCODE-55) — `functions` is now part of what this mints, and that is a BUG FIX, not a
 *  feature. This path has been live since v1.0.0 and never set `functions` at all, so every
 *  GM-generated ability resolved to ZERO families through familiesOfAbility (functions.js:33) and was
 *  invisible to functionCoverage, recommendSkills and the wield/battle machinery — it could not fill a
 *  coverage gap, be recommended, or pass its functions to a braid. All 285 AUTHORED abilities carry
 *  `functions`; only the generated ones were born decorative. That is precisely §3's "a skill born
 *  without a mechanical function does nothing the rules can resolve".
 *
 *  `verbVocab` (the 24 verbs of function_vocabulary.json) is INJECTED rather than imported, so this
 *  module stays free of a content dependency and the caller supplies the same vocabulary
 *  familiesOfAbility will resolve against. Verbs the vocab does not know are DROPPED, not kept —
 *  keeping them would look whole while resolving to nothing, which is the failure itself. */
export function sanitizeNewAbility(raw, { verbVocab = null } = {}) {
  if (!raw || !raw.name || !raw.description) return null;
  const id = slugify(raw.id || raw.name);
  if (!id) return null;
  const axes = {};
  for (const [k, v] of Object.entries(raw.axes || {}).slice(0, 3)) {
    const n = Number(v);
    if (Number.isFinite(n)) axes[String(k)] = Math.max(-1, Math.min(1, n));
  }
  // Keep only verbs the engine can actually resolve. With no vocab supplied we cannot judge, so the
  // model's verbs pass through unfiltered — never fail closed on a missing injection.
  const known = Array.isArray(verbVocab) && verbVocab.length ? new Set(verbVocab.map(v => String(v).toLowerCase())) : null;
  const functions = (Array.isArray(raw.functions) ? raw.functions : [])
    .map(v => String(v).toLowerCase().trim())
    .filter(v => v && (!known || known.has(v)))
    .slice(0, 4);
  return {
    id,
    name: String(raw.name).slice(0, 60),
    description: smartClamp(String(raw.description), 400), // SNG-152
    energyCost: Math.max(4, Math.min(15, Number(raw.energyCost) || 8)),
    attribute: ["physical", "mental", "social", "practical"].includes(raw.attribute) ? raw.attribute : "practical",
    axes,
    notFor: raw.notFor ? smartClamp(String(raw.notFor), 240) : "Anything beyond its described envelope.", // SNG-152
    narrationHints: smartClamp(String(raw.description), 200), // SNG-152
    levelReq: 1,
    powerSystem: "learned",
    taughtBy: raw.taughtBy ? String(raw.taughtBy).slice(0, 60) : null,
    functions,
    effectTags: []
  };
}

/** Grant a new ability the fiction earned. Capped: floor(level/2)+1 learned
 *  abilities total, no duplicates of anything known. */
export function applyNewAbility(character, def, rules) {
  if (!def) return { ok: false, why: "invalid" };
  character.customAbilities = character.customAbilities || {};
  const cap = Math.floor((character.level || 1) / 2) + 1;
  if (Object.keys(character.customAbilities).length >= cap) return { ok: false, why: "learned-ability cap for this level" };
  if (character.customAbilities[def.id] || (character.abilities || []).some(a => a.abilityId === def.id)) return { ok: false, why: "already known" };
  character.customAbilities[def.id] = def;
  character.abilities.push({ abilityId: def.id, level: 1 });
  // ⛔ THE SAME SETTLE ON THE FICTION'S ROAD: a craft the story earns you is still one you may have been practising toward.
  const settled = settleAspiration(character, def.id, rules);
  return { ok: true, settled };
}

// ---------- novel use & discoveries ----------

export function discoveryKey(abilityIds = [], noveltyHint = "") {
  return [...abilityIds].sort().join("+") + (noveltyHint ? ":" + slugify(noveltyHint).slice(0, 24) : "");
}

/** If the character already discovered this technique, return it (novelty is
 *  no longer novel — it's earned skill, with a standing bonus). */
/** CCODE-777: one found by two people (`together`) is known to whoever does it with somebody; one pair of hands does not have it. */
export function knownDiscovery(character, abilityIds, noveltyHint = "", { together = false } = {}) {
  const key = discoveryKey(abilityIds, noveltyHint), mine = (character.discoveries || []).filter(d => together || !d.together);
  return mine.find(d => d.key === key) ||
         mine.find(d => d.abilities.length > 1 && d.abilities.slice().sort().join("+") === [...abilityIds].sort().join("+")) || null;
}

/** Record a freshly minted technique (only ever called after a validated
 *  crit-success on a novel/combo action). */
export function recordDiscovery(character, { name, description, abilityIds, noveltyHint, day, together = null, names = null }) {
  character.discoveries = character.discoveries || [];
  const key = discoveryKey(abilityIds, noveltyHint);
  if (character.discoveries.some(d => d.key === key && !!d.together === !!together)) return null;
  const d = {
    key,
    id: slugify(name),
    name: String(name).slice(0, 60),
    description: smartClamp(String(description || ""), 300), // SNG-152
    abilities: abilityIds,
    discoveredDay: day ?? null,
    ...(together ? { together, names } : {})   // CCODE-777: whom it was found with; half of it is theirs
  };
  character.discoveries.push(d);
  return d;
}

/** ⛔ R18/R18b (ERIK 2026-09-01) — ONE MAGNITUDE FUNCTION, TWO TRIGGERS.
 *
 *  Two backlash systems existed for one fiction: `surgeBacklashByTier` fired on a surged slip and scaled
 *  by TIER; `backlashByRung` fired on a crit failure and scaled by RUNG. Same story, different arithmetic.
 *
 *  ⛔ THE MAGNITUDE IS NOW A FRACTION OF THE WIELDER'S MAX POOL. Flat numbers had the inversion Erik has
 *  caught repeatedly: `damaging` was 2% of Silas's health at L30 — irrelevant — and 13% at level 1, landing
 *  hardest on the weakest. ✅ Pool-relative moves BOTH ends the right way at once.
 *
 *  ⛔ TIER DROPS OUT ENTIRELY (R18b), surge included. `harmRung` already scales per rank, so tier would
 *  double-count depth — and R5's principle is that the CRAFT'S OWN nature turns inward, which is a
 *  statement about the craft, not its price band. `sustained_regard` is tier I carrying `harmRung: lethal`;
 *  under tier-scaling it would backlash like a beginner's craft while doing lethal work.
 *
 *  ⚠️ THE RANK TERM READS `tree[]` WHEN IT IS THERE AND THE FLAT TOP-LEVEL VALUE WHEN IT IS NOT. OI-20
 *  (~88 crafts) has not landed; this ships ahead of it and deepens by itself when the trees do.
 *
 *  `ability` may be one def, an array, or null. With a combo the HARSHEST rung wins — the rule braids use.
 *  `opts.intensity` (conserve|standard|surge) and `opts.trigger` (critFailure|surgedSlip) both scale it.
 *  Returns { health, energy, rung, notPhysical? }. */
export function applyBacklash(character, rules, ability = null, opts = {}) {
  const novel = rules.novel || {};
  const order = novel.harmRungOrder || ["none", "damaging", "incapacitating", "lethal"];
  const defs = (Array.isArray(ability) ? ability : [ability]).filter(Boolean);
  let rung = null, notPhysical = null;
  for (const d of defs) {
    // ⛔ AEVI AUTHORED `backlashRungNone` FOR CRAFTS WHOSE FAILURE IS NOT A WOUND — a broken name, a debt
    // owed by the Bargainers' own rule, a public discrediting. "A future consequence, not a present
    // wound" · "No body is touched".
    if (!rungOf(d, opts.rank) && d?.backlashRungNone) { notPhysical = notPhysical || String(d.backlashRungNone); continue; }
    const r = rungOf(d, opts.rank);
    if (!r) continue;
    if (rung === null || order.indexOf(r) > order.indexOf(rung)) rung = r;
  }
  // ⚠️ A PHYSICAL RUNG IN A COMBO STILL WINS — one craft being social does not shield the others.
  if (rung === null && notPhysical) return { health: 0, energy: 0, rung: "none", notPhysical };

  const pct = (novel.backlashByRung || {})[rung || ""] || null;
  const iMult = num(novel.intensityBacklashMult?.[opts.intensity], 1);
  const tMult = num(novel.backlashTriggers?.[opts.trigger]?.multiplier, 1);
  let hp, en;
  if (pct) {
    // ⚠️ FRACTIONS OF THE POOL. `maxHealth`/`maxEnergy` fall back to the live value, then to the old flat
    // constants — a character record without a max must not silently take zero harm.
    const maxH = num(character?.maxHealth, num(character?.health, 30));
    const maxE = num(character?.maxEnergy, num(character?.energy, 100));
    hp = Math.round(num(pct.health, 0) * maxH * iMult * tMult);
    en = Math.round(num(pct.energy, 0) * maxE * iMult * tMult);
  } else {
    hp = Math.round(num(novel.backlashHealth, 4) * iMult * tMult);
    en = Math.round(num(novel.backlashEnergy, 10) * iMult * tMult);
  }
  character.health = Math.max(0, character.health - hp);
  character.energy = Math.max(0, character.energy - en);
  return { health: -hp, energy: -en, rung: rung || null };
}

/** ⛔ R18 — THE RANK TERM. `harmRung` is authored per rank in `tree[]` with the top-level value as the
 *  CEILING (SNG-147c, `engine/intent.js`); `backlashRung` is not yet, so this reads the tree when a craft
 *  has one and falls back to the flat value. ⚠️ OI-20 (~88 crafts) turns the fallback into the exception. */
function rungOf(def, rank) {
  if (!def) return null;
  const r = Math.max(1, Number(rank) || 1);
  const entry = (def.tree || []).find(t => Number(t?.rank) === r);
  return entry?.backlashRung || def.backlashRung || null;
}

/** Ability detail block for the GM: exactly what each rank grants, what it cannot
 *  do, what it's not for — plus earned techniques. This is the GM's law for powers. */
/** SNG-089: how a craft harms, in words the GM can narrate to. "Can fight" ≠ "can harm" — an
 *  incapacitating craft STOPS a threat without wounding it; a `none` craft (Stillhold peace-working)
 *  wounds nothing at all. Feeding this stops the GM inventing a wound a craft cannot cause. */
/** ⛔ AEVI'S PLACEMENT RULING (2026-09-02) — `sectFlavour` GOES IN THE ABILITY BLOCK, RESOLVED TO THE
 *  WIELDER'S OWN SECT. Twelve crafts carry ~30 sect entries and the field was DARK.
 *
 *  ⚠️ NOT LORE ABOUT A SECT — what is happening WHEN THIS CHARACTER USES THIS CRAFT. `known_price` in a
 *  Syllogist's hands is "you reasoned it"; in a Cogitant's it is "you modelled them — their pressures,
 *  their creditors, the thing they have not budgeted for." Same mechanic, different event, every use.
 *
 *  ⛔ THREE OF THE ~30 ENTRIES ARE NOT FLAVOUR AT ALL. They open "⚠️ Not this craft" and are AUTHORING
 *  JUDGEMENTS — "a mason goes THROUGH the wall; a somatic goes over it" — wearing the same field as
 *  narration. A GM handed that as descriptive text reads it as something to say out loud. They are
 *  suppressed here and surfaced as an off-idiom caution instead.
 *
 *  ⚠️ NO FALLBACK. A wielder whose sect has no entry gets SILENCE, never another sect's line — borrowing
 *  one would say the opposite of what the field is for.
 *
 *  ⚠️ AND IT MATTERS MORE NOW THAN WHEN IT WAS AUTHORED: R3 lets a player take their sense from any sect
 *  in their primary domain, so cross-sect holding is the NORMAL case. This is what keeps a Figurist
 *  holding a Syllogist's craft from playing identically to the Syllogist. Returns {flavour, offIdiom}. */
export function sectFlavourFor(ability, traditionId) {
  const dict = ability?.sectFlavour;
  if (!dict || typeof dict !== "object" || !traditionId) return { flavour: null, offIdiom: null };
  const entry = dict[traditionId];
  if (typeof entry !== "string" || !entry.trim()) return { flavour: null, offIdiom: null };
  // ⛔ MATCHED ON THE OPENING, as the ruling specifies — not on the presence of a warning glyph anywhere
  // in the string, which would suppress a legitimate line that happens to contain one.
  if (/^\s*(?:\u26a0\ufe0f?\s*)?Not this craft/i.test(entry)) return { flavour: null, offIdiom: entry.trim() };
  return { flavour: entry.trim(), offIdiom: null };
}
export function harmRungGloss(rung) {
 // registry:internal
  switch (rung) {
    case "lethal": return "this craft CAN end a life — in its own idiom (never a generic wound); narrate a real death when the fiction earns it";
    case "damaging": return "this craft WOUNDS but does not slay — a weakened thing is still a thing; it hurts, it does not kill";
    case "incapacitating": return "this craft STOPS a threat; it does not wound it — bind, hold, turn aside, unmake the footing; never a cut or a break";
    case "none": return "this craft HARMS NOTHING — it works through peace, making, or reading; NEVER invent a wound from it. If the foe cannot be turned this way, they run, borrow, or take up a weapon like anyone else";
    default: return String(rung);
  }
}

export function abilitiesForGM(character, catalog, branchForks = null, rules = {}) {
  const lines = [];
  for (const owned of character.abilities || []) {
    const ab = catalog[owned.abilityId];
    if (!ab) continue;
    // SNG-BATCH-5: a chosen fork path REPLACES the linear rank expression for the GM too
    const rank = (branchForks && rankExpression(character, ab, owned.level, branchForks)) || ab.tree?.find(t => t.rank === owned.level);
    // SNG-103: show the character's EFFECTIVE energy cost (level+rank discount), not the raw base — the GM
    // was fed the base and repeatedly "corrected" the correct discounted sheet. Show the base too when it
    // differs so the GM understands the lower number is by design and never re-flags it.
    const eff = effectiveEnergyCost(ab, character, rules);
    const energyStr = eff < ab.energyCost ? `${eff} energy — base ${ab.energyCost}, discounted by level+rank` : `${ab.energyCost} energy`;
    lines.push(`### ${ab.name} — rank ${owned.level}${rank ? ` "${rank.name}"${rank.forked ? " (specialized fork)" : ""}` : ""} (${energyStr})` +
      (rank ? `\nCAN: ${rank.grants}\nCANNOT (at this rank): ${rank.cannot}` : `\n${ab.description}`) +
      (ab.notFor ? `\nNOT FOR: ${ab.notFor}` : "") +
      // ⛔ CCODE-264 / AEVI's SPEC_harm_gloss_reads_the_rank — THIS READ THE ABILITY WHILE EVERY OTHER LINE
      // IN THIS BLOCK READS THE RANK. The rank name, CAN and CANNOT all come from `rank`; only HARM came
      // from `ab`. So a craft that WOUNDS at r3 and harms nothing at r1 told the GM it wounds from the
      // moment it was learned — and `harmRungGloss` is PRESCRIPTIVE prose ("this craft CAN end a life",
      // "NEVER invent a wound from it"), so the wrong rung is an instruction to narrate a wound the rank
      // cannot cause.
      // ⚠️ MEASURED: 349 crafts declare a rung at BOTH levels, and the ability equals the max of its ranks
      // on only 217 of them — so the two genuinely disagree on 132 crafts. That is §45.1 exactly: authored
      // rank-first, read one level up.
      // ⛔ THE ABILITY VALUE IS THE FALLBACK, NOT THE SOURCE. A craft that authors a rung only at its top
      // rank still needs something to say at r1, and `authoredBlock` walks down to the highest rank at or
      // below the one held — the additive-ranks rule this project already runs on everywhere else.
      ((authoredBlock(ab, "harmRung", owned.level) ?? ab.harmRung)
        ? `\nHARM: ${harmRungGloss(authoredBlock(ab, "harmRung", owned.level) ?? ab.harmRung)}` : "") +
      // ⛔ CCODE-379: what the craft ROLLS — a choice that uses it rolls this whatever sub the option names (`rollForChoice`), so the
      // option the GM writes and the roll agree. Verb by verb where the craft rolls more than one.
      (() => { const r = craftRolls(ab, rules?.craftSubAttributes);
        return r?.subs.length ? `\nROLLS: ${r.subs.map(x => r.subs.length > 1 ? `${x.sub} (${x.verbs.join(", ")})` : x.sub).join(" · ")}` : ""; })() +
      // ⛔ THE WIELDER'S OWN SECT, next to the mechanic, every use. Silence when their sect has no entry.
      // ⚠️ THE WIELDER'S SECT, NOT THE CRAFT'S. My first pass resolved the ABILITY's tradition, which is
      // backwards — the whole point is that `known_price` reads differently in a Syllogist's hands than a
      // Cogitant's, and the hands are the character's. It also referenced an `opts` this function does
      // not have, which smoke caught immediately.
      (() => { const sf = sectFlavourFor(ab, character?.domains?.primary);
        return (sf.flavour ? `\nIN YOUR HANDS: ${sf.flavour}` : "")
          // ⚠️ A CAUTION, NOT A LINE TO SPEAK. Marked so the narrator cannot mistake an authoring
          // judgement for description — it is guidance about reach, not prose about the moment.
          + (sf.offIdiom ? `\nOFF-IDIOM (guidance, do not narrate): ${sf.offIdiom.replace(/^\s*(?:\u26a0\ufe0f?\s*)?Not this craft[.:]?\s*/i, "")}` : ""); })());
  }
  for (const d of character.discoveries || []) {
    lines.push(`### ✦ Discovered technique: ${d.name}\n${d.description} (combines: ${d.abilities.join(" + ")}; ${d.together ? `found together with ${d.together}, and only done by two people, one craft each` : "earned through play — no novelty penalty, +bonus"})`);
  }
  return lines.length ? lines.join("\n\n") : null;
}
