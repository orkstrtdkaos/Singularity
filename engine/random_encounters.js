// random_encounters.js — SNG-014. The valley is alive: on travel / rest / entering
// a place / world-tick, the engine MAY roll one flavored encounter, weighted by the
// location's dangerLevel + tags. Tonal spectrum (beneficial…fight), never grim.
//
// Design law 1 holds absolutely: this module DECIDES *whether* and *which*, and
// synthesizes typed encounter defs for the existing encounters engine to run. It
// never rolls resolution and never advances state — routing reuses resolve.js /
// encounters.js unchanged. Any lethal-capable encounter is OFFERED with a decline
// path built HERE (SNG-002b), not left to the model.

import { sampleThreat, isRelevantThreat } from "./threat.js"; // CCODE-52: the player power the pool revolves around
import { smartClamp } from "./namematch.js"; // SNG-229: word-boundary clamp for a synthesized creature's seed prose
import { DEFAULT_RUNGS } from "./legends.js";   // ⛔ SNG-660 §1b.1: a tier's level is DERIVED from its rung, so the table cannot drift from the ladder

const PEACEFUL = ["beneficial", "benign", "beautiful"];
const PERILOUS = ["dangerous", "theft", "chase", "fight"];
const RISKY_TAGS = ["disputed", "wild", "frontier", "march", "ruin", "raid", "contested", "border", "wilds", "deep", "dark", "waste", "broken", "haunt"];
const SAFE_TAGS = ["sanctuary", "haven", "hearth", "temple", "market", "settled", "home", "refuge", "village"];
const DANGER_FLOOR = 1; // SNG-225 §4b: a place in the world is never "safest possible" by accident of a missing field

/** A location's danger, clamped 0..4. SNG-225 §4b: a MISSING dangerLevel is NOT 0 (the safest possible, which
 *  silently disqualifies every minDanger>0 encounter and STARVES the eligible pool at generated locations) —
 *  a null/undefined danger floors to DANGER_FLOOR so a road can still hold a threat. An explicit 0 is honoured
 *  (a deliberate haven); only the absence of the field is floored.
 *
 *  ⛔ SNG-634 C2 — AND WHO IS STANDING HERE MOVES IT. `lift` is the signed sum of the `dangerLift` of every
 *  power whose `reach` covers this place (`powers.js:dangerLiftAt`), which mechanises Erik's 2026-07-19
 *  ruling: clearing them lowers it. ⛑ THE LIFT COMES IN RATHER THAN BEING LOOKED UP, so this stays pure and
 *  the five existing callers in this file are byte-for-byte unchanged — a world with no powers reads exactly
 *  as it did before them, which for most of the 143 places is the truth.
 *  ⚠️ THE CLAMP IS THE SCALE'S, AND IT IS APPLIED AFTER THE LIFT ON PURPOSE. Measured across the eight
 *  authored powers: 18 of 20 reach-entries move (2→3, 3→4), and two sit at the ceiling already — the
 *  Gralloch's own seat and the Redline, both authored at 4. A place at maximum danger cannot get worse, and
 *  that is the scale saying so rather than the lift failing. The floor matters the other way: the Keelmouth
 *  Slip lifts by −1 and must be able to make a coast quieter without ever making it negative. */
export function dangerOf(location, { lift = 0 } = {}) {
  const raw = location?.dangerLevel;
  const base = raw == null ? DANGER_FLOOR : (raw | 0);
  // ✅ ERIK 2026-09-26 — THE SCALE TOPS OUT AT 5, not 4. Sixteen places are authored at 5 (The Maw, The Unlit
  // Deep, The Wellspring Deep, the Sovereign seats) and every one of them was read as a 4: an authored claim about
  // the worst ground in the world with no reader. ⛑ A legendary rolls only at 5, and rarely; mythic never.
  return Math.max(0, Math.min(5, base + (Number(lift) || 0)));
}

/** SNG-225 §4a: a real dangerLevel for a MINTED location, so it is never null (null guts encounter eligibility,
 *  §3). Inherits the neighbourhood's danger (the place it was reached from), nudged by its own tags — a road
 *  near a danger-2 town is ~danger 2, a "wild"/"disputed"/"ruin"-tagged place lifts, a hearth/haven lowers.
 *  Low-but-nonzero floor of 1 (a transit waypost is not danger 0). Pure, clamped 1..4. */
export function deriveDangerLevel(location, { baseDanger = null } = {}) {
  const tags = (location?.tags || []).map(t => String(t).toLowerCase());
  let d = baseDanger != null ? Math.max(0, Math.min(5, baseDanger | 0)) : DANGER_FLOOR;
  if (tags.some(t => RISKY_TAGS.some(r => t.includes(r)))) d += 1;
  if (tags.some(t => SAFE_TAGS.some(s => t.includes(s)))) d -= 1;
  return Math.max(1, Math.min(5, d));
}

// SNG-229 §2b: tier → the danger gate + the opponent's threat + how often it turns up. A riffraff is a common
// low-danger nuisance; an epic is a rare, deadly, danger-4 thing.
//
// ⛔ SNG-660 §1 (ERIK: "1. Yes.") — THE WILD REACHES THE TOP RUNGS, AND EACH TIER FIGHTS AT ITS OWN.
//
// ⚠️ THE TABLE NAMED A RUNG AND FOUGHT AT ANOTHER ONE. Measured (CCODE-522): `riffraff` 22 → level 11, which
// the ladder calls a NOTABLE; `notable` 38 → 19, a LEADER; `epic` 78 → 39, a HEROIC. Three of four rungs
// disagreed with `DEFAULT_RUNGS`, and `legendary` and `mythic` had no row at all — so the hardest wild creature
// in the world was a level-39 heroic and the two top rungs of the ladder had nothing in them.
//
// ⛑ SO THE LEVEL IS DERIVED FROM THE LADDER, NOT WRITTEN (Aevi's §1b.1, "better still: derive the level from
// the rung instead of writing threats, so the table can't drift from the ladder again"). The drift being
// replaced happened precisely because both were written down. `threat` is twice the MIDDLE of the tier's own
// band, because `poolFor` reads level as `threat × 0.5`.
const TIER_MIDLEVEL = Object.fromEntries(DEFAULT_RUNGS.map(r => [r.tier, Math.round((r.levels[0] + r.levels[1]) / 2)]));
const threatFor = (tier) => Math.max(2, Math.round((TIER_MIDLEVEL[tier] || 1) * 2));

// ⛔ AND THE DANGER GATES MOVED DOWN A STEP, WHICH IS AEVI'S OWN CONTINGENCY. §1b.4: "If the low end becomes a
// walkover, the fix is the DANGER GATE (a danger-1 road meets notables), not the rung's level." It does —
// measured, Loki at level 10 meets a level-11 creature at danger 1 today and a level-3 one under the ladder,
// seven levels beneath him. With the gates a step lower the curve lands near today's:
//     danger 1: hardest 11 → 8   ·   2: 19 → 18   ·   3: 28 → 32   ·   4: 39 → 50
//
// ⚠️ THE DANGER SCALE'S TOP IS 4, AND THE CONTENT AUTHORS 5. `dangerOf` clamps to 4 while sixteen authored
// locations carry `dangerLevel: 5` — so those sixteen read as danger 4 and offer exactly what a danger-4 place
// offers. Legendary is gated at the top the ENGINE has; if that clamp is ever raised, legendary moves with it
// and this is the one number to change. Reported to Aevi rather than raised here: lifting the clamp changes
// encounter rates at those sixteen places for every pool, not only for beasts.
//
// ⛔ WEIGHTS ARE NOT LOCAL TO THIS TABLE, AND SCALING THEM ×10 DROWNED THE WORLD. My first cut multiplied the
// beast weights by ten so that "well below epic's" could be said at all — and an authored encounter's default
// weight is 1, so every beast became 10–30 times more likely than every puzzle, standoff and chase. The
// playthrough auditor caught it in one run: non-combat frames went to ZERO for both cerebral cohorts.
// ⛑ THE POOL TAKES FRACTIONS (`Math.max(0.01, (e.weight || 1) * …)`), so rarity is said downward instead.
// The old magnitudes stand exactly as they were, and `legendary` is a TENTH of epic.
export const BEAST_TIER = {
  riffraff:  { minDanger: 1, threat: threatFor("riffraff"),  weight: 3 },
  notable:   { minDanger: 1, threat: threatFor("notable"),   weight: 2 },
  // ⛔ `leader` IS ITS OWN RUNG NOW (§1b.2). It was an alias of `heroic` from SNG-269 while the seven-rung
  // ladder puts leader at 12–24 and heroic at 25–39 — two different things wearing one threat.
  leader:    { minDanger: 2, threat: threatFor("leader"),    weight: 1 },
  heroic:    { minDanger: 3, threat: threatFor("heroic"),    weight: 1 },
  epic:      { minDanger: 4, threat: threatFor("epic"),      weight: 1 },
  // ✅ ERIK 2026-09-26: "Legendary creatures roll only at danger 5, and rarely." The 0.1 weight stands.
  legendary: { minDanger: 5, threat: threatFor("legendary"), weight: 0.1 },
  // ⛔ MYTHIC NEVER ROLLS ON A ROAD (§1b.3). "Each is unique in the world and is met through its arc or a
  // quest, not a random table. A mythic is a campaign." `random: false` is what keeps it off the table, and
  // the row exists so that a mythic creature still has a threat wherever a fight is staged deliberately.
  mythic:    { minDanger: 4, threat: threatFor("mythic"),    weight: 0, random: false },
};

/** ⛔ SNG-660 §2b.4 — THE HIGHEST LEVEL A THING FOUND HERE CAN HAVE BEEN MADE AT.
 *
 *  Aevi: "a GM-found relic with no person behind it may state `madeAtLevel` directly, capped at the place's
 *  danger rung, so a road-side ruin can't hand out a level-95 relic."
 *
 *  ⛑ IT IS THE SAME LADDER THE BEASTS CLIMB, not a second table: the hardest rung a place of that danger can
 *  put in front of you is the ceiling on what can be found there. Danger 1 → a notable, 2 → a leader,
 *  3 → a heroic, 4 → a legendary. A relic from a PERSON is not capped by this — their own level is the
 *  honest number, and it came with a name attached. PURE. */
export function foundLevelCapFor(danger) {
  // ⛔ THE FIRST SILENT 4 AEVI'S ASK TURNED UP, and it was in this function: the input clamped to 4, so a
  // danger-5 place read as a 4 — and once legendary moved to minDanger 5 the ceiling COLLAPSED from 72 to 50
  // everywhere, including the sixteen places the whole change was for.
  const d = Math.max(0, Math.min(5, Number(danger) || 0));
  let best = 1;
  for (const row of Object.values(BEAST_TIER)) {
    if (row.minDanger > d) continue;
    // ⚠️ A MYTHIC IS NOT WHAT A PLACE CAN PUT IN FRONT OF YOU. It shares `minDanger: 4` so that a staged
    // fight has a threat, and it never rolls — so it must not set the ceiling either, or every danger-4 ruin
    // would hand out level-93 relics. Measured: it read 93 before this line, against Aevi's "4 → a legendary".
    if (row.random === false) continue;
    best = Math.max(best, Math.round(row.threat * 0.5));
  }
  return best;
}

/** SNG-229 §2b: turn each bestiary creature into a danger-gated ENCOUNTER entry — the generative hook that
 *  gives the fight/dangerous pool an actual SOURCE of monsters (it had none; ties SNG-225). Tier sets the
 *  danger gate + the opponent's threat; region-free (SNG-225 §4c) so a creature turns up anywhere its danger
 *  admits; offered as a DUEL with a decline/flee path (SNG-002b — a hazard is a CHOICE to fight, not a trap).
 *  The creature's look/danger/pressures ride on the entry so the GM narrates it and the player knows which
 *  crafts answer it. A hazard, not a villain (the bestiary design law). Pure. */
/** Title-case a creature's authored common-noun name for the frame HEADER ("rust-choir gnats" → "Rust-Choir
 *  Gnats"). The authored lowercase form is kept for mid-sentence use; only the header wants capitals. */
function titleCase(s) {
  return String(s || "").replace(/\b[a-z]/g, m => m.toUpperCase());
}

export function bestiaryEncounters(bestiary = {}) {
  const roster = Array.isArray(bestiary.roster) ? bestiary.roster : [];
  return roster.filter(c => c && c.id).map(c => {
    // ⛔ SNG-660 §3 — AN UNKNOWN TIER FAILS LOUDLY, NOT AS `notable`. The old `|| BEAST_TIER.notable` is this
    // project's own "a default that behaves like a value": a creature authored at a tier nobody implemented
    // fought as a notable forever, with no error and no zero to notice. `generate.js` and two smoke checks
    // each record the same silent fallback biting them.
    const t = BEAST_TIER[c.tier];
    if (!t) { console.warn(`[bestiary] "${c.id}" is tiered "${c.tier}", which is not a rung — it is left out of the encounter pool rather than fought as a notable`); return null; }
    // ⛑ §1b.3 — A MYTHIC IS A CAMPAIGN, not a thing you meet on a road. It keeps its threat for a fight that
    // is staged deliberately; it is simply never offered by the random pool.
    if (t.random === false) return null;
    // ⛔ AND `unique` NEVER ROLLS EITHER, whatever its tier. SNG-661 §2: "one in the world (the phoenix, the kraken,
    // the Wakeful Beast) — never on a random table." ⚠️ I gated the TIER and forgot the RECORD, and the phoenix and
    // the kraken are unique LEGENDARIES, so they would have rolled. Aevi caught it reading the code, not the output.
    if (c.unique === true) return null;
    return {
      id: `beast_${c.id}`, flavor: "dangerous", weight: t.weight, minDanger: t.minDanger,
      // ⛔ SNG-661 §3.1 — HABITAT IS THE TAGS, so a grue only rises where it is dark and a siren only sings
      // where there is water. `isEligible`'s tag match then places them, and a creature with NO habitat is
      // eligible everywhere exactly as all 28 shipped ones are today.
      // ⚠️ MEASURED over all 143 places before wiring it: ONE place has no eligible beast (The Low Lamp Inn,
      // danger 0) and NONE at danger >= 2, which is Aevi's target. The beast share of the dangerous pool goes
      // 68.1% → 72.8% by count and 75.6% → 79.5% WEIGHTED — what a roll actually lands on, since a riffraff
      // weighs 3 and a legendary 0.1. A four-point climb, so no `beastShareMax` dial is needed yet.
      // ⛑ And reach per creature: mean 16 places of 143, median 11, nobody everywhere and nobody nowhere.
      regions: ["*"], tags: Array.isArray(c.habitat) ? c.habitat : [], routing: "duel", avoidable: true,
      // ERIK'S BUG (2026-08-01, live): "wth is going on here? I thought i was supposed to be fighting rust
      // nanites." He was — and the engine had the creature the whole way: loaded, weighted, danger-gated,
      // seeded with its own prose. It was ANONYMISED at the last hop. This entry carried `creatureId` and a
      // `seed` naming the thing, but NEITHER a `name` NOR an `opponent.name`, and synthesizeDuelDef reads
      // exactly those two. So every bestiary monster in the game arrived as:
      //   title    -> titleFromFlavor(entry) with no entry.name -> the FLAVOR map -> "Hard Ground"
      //               (a HAZARD title, on an encounter that runs as a FIGHT — the mismatch he saw)
      //   opponent -> o.name || "the aggressor"
      // One missing pair of fields defeated the whole point of SNG-229 (give the fight pool a real source of
      // monsters) at the final step. NAME is title-cased for the frame header; `opponent.name` keeps the
      // authored lowercase common-noun form, because it reads mid-sentence ("rust-choir gnats driven back").
      name: titleCase(c.name || c.id.replace(/_/g, " ")),
      opponent: { name: c.name || c.id.replace(/_/g, " "), threat: t.threat, yieldAt: 0.25 },
      creatureId: c.id, creatureClass: c.class || null, tier: c.tier || null, pressures: c.pressures || [],
      // ⛑ SNG-661 §3.2 — THE FOLK REMEDY RIDES ALONG, and it is TRUE: a lit passage stops the grue, a mirror
      // stops the basilisk, running water stops hellhounds. The player does not get it for nothing — see
      // `knowsStoryRule`. Undefined for the 28 creatures that have none, exactly as before.
      ...(c.storyRule ? { storyRule: String(c.storyRule), storiedBy: c.storiedBy || null, look: /[.!?]$/.test(c.look || "") ? c.look : c.look ? `${c.look}.` : null } : {}),
      seed: smartClamp(`${c.name || c.id} — ${c.look || ""}${c.danger ? " " + c.danger : ""}`.trim(), 400)
    };
  }).filter(Boolean).flatMap(e => {
    // ⛔ SNG-661 §3.2 + AEVI'S FRAME FINDING — A STORIED CREATURE IS ALSO A WAY THROUGH, and the pool should be able
    // to offer it that way. Her measurement: the roster at 87 took the cerebral cohorts' non-combat frames from 11
    // and 9 down to THREE against a floor of eight, because 59 more duels crowd everything else out. Habitat tagging
    // did not thin the pool — most dangerous places match some habitat.
    //
    // ⛑ The fix is the feature, not a cap: a `storyRule` IS a non-combat answer, so a creature that has one emits a
    // CHALLENGE beside its duel. A challenge and not a standoff, because a story rule is a PROCEDURE — carry a light,
    // show it a mirror, throw it an iron nail — and a standoff is a contest of wills a grue does not have.
    //
    // ⛔ AND THE WEIGHT IS SPLIT, NEVER ADDED. The live pool rolls on weight: a second entry at full weight would
    // make beasts twice as common and make the crowding she measured WORSE. Split, the creature turns up exactly as
    // often as before, and a share of those meetings is the way through instead of the fight.
    if (!e.storyRule) return [e];
    // ⚠️ `Number`, not `num`: this module has no `num` helper. My `"num(" in t` guard matched a substring of some
    // other identifier — the same false-positive shape as the `BEAST_TIER` check that matched a comment.
    const share = Math.max(0.01, Number(e.weight) || 1);
    const half = Math.round((share / 2) * 100) / 100;
    return [
      { ...e, weight: half },
      { ...e, id: `${e.id}_tale`, weight: share - half, routing: "challenge", stages: 2, flavor: "dangerous",
        // ⚠️ THE TALE IS NOT IN THE SEED. The seed reaches the GM whether or not the character knows the rule, and
        // handing over the remedy here would give away for nothing what §3.2 makes them earn. The frame says only
        // that there is a way through this that is not a fight; `encounterReceiptForGM` supplies the rule itself,
        // and only once `storyRuleKnown` is set.
        seed: smartClamp(`${e.opponent?.name || e.name} is here, and this is not a thing to be beaten down — there is a way through it. Narrate the situation and what it would take; if the character knows the old rule about it, they will act on it.`, 400),
        // ⛔ CCODE-833: …and the offer beat is shown to the PLAYER as it is written, so the line above, which is the GM's, was read out to them. This is theirs.
        telling: smartClamp(`${String(e.opponent?.name || e.name).replace(/^./, (x) => x.toUpperCase())} — ${e.look ? `${e.look} ` : ""}This is not a thing to be beaten down, but there is a way past it.`, 400),
      },
    ];
  });
}

/** ⛔ SNG-661 §3.2 — WHETHER THIS CHARACTER KNOWS THE TALE. Three ways, and only three:
 *
 *    · EVERYBODY tells this one — Aevi's `storiedBy` of "(every people)" / "(many peoples)", which is not a
 *      people at all but the note that the story is common ground. ⚠️ MEASURED: those two are the ONLY values
 *      of her 24 that do not resolve to a real origin; the other 22 all do.
 *    · THEIR OWN PEOPLE told it — they grew up on it, so they have it from the first look.
 *    · THEY LEARNED IT — a KNOW success against the thing, written on the save.
 *
 *  ⚠️ THE PEOPLE MATCH IS ONE-DIRECTIONAL ON PURPOSE. `storiedBy` is prose ("Wrights of the New",
 *  "Enginewrights") and an origin is an id ("wright", "enginewright"), so the normalised storiedBy must START
 *  WITH the origin id. The other direction would let a short storiedBy swallow a longer id — "Wrights of the
 *  New" would answer for an enginewright, who is not one of them. All 22 peoples resolve by this rule alone.
 *  PURE. */
export function knowsStoryRule(character, creature) {
  const rule = creature?.storyRule ? String(creature.storyRule) : null;
  if (!rule) return { rule: null, known: false, why: null };
  const by = String(creature.storiedBy || "");
  if (/^\(/.test(by.trim())) return { rule, known: true, why: "everyone tells this one" };
  const learned = character?.storyRulesKnown && typeof character.storyRulesKnown === "object"
    ? character.storyRulesKnown[creature.id] : null;
  if (learned) return { rule, known: true, why: "you worked it out" };
  const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z]/g, "");
  const mine = norm(character?.origin);
  if (mine && norm(by).startsWith(mine)) return { rule, known: true, why: "your own people tell it" };
  return { rule, known: false, why: null };
}

/** ⛑ SNG-661 §3.2 — THE ONE WRITER. A KNOW success against the thing teaches the tale, once, with the day it
 *  happened. Returns true only when something was actually learned, so a caller can say so. MUTATES. */
export function learnStoryRule(character, creatureId, day = null) {
  if (!character || !creatureId) return false;
  if (!character.storyRulesKnown || typeof character.storyRulesKnown !== "object") character.storyRulesKnown = {};
  if (character.storyRulesKnown[creatureId]) return false;
  character.storyRulesKnown[creatureId] = Number(day) || true;
  return true;
}

/** Settled/hearth rests are safe — wilderness rests are where the night has teeth. */
function isSafeRest(location) {
  const tags = (location?.tags || []).join(" ").toLowerCase();
  return /village|town|city|inn|hearth|hall|settled|farming/.test(tags);
}

/** Flavor bias by danger: peaceful flavors always present (grace floor); perilous
 *  ones scale up with danger. Keeps "every place keeps a chance of beauty." */
export function flavorMultiplier(flavor, danger) {
  // ⛔ THE SECOND SILENT 4, and the one that shows why a clamp is never just a number: the arithmetic below was
  // written for a 0..4 world. Raising the clamp alone would have made the peaceful term `(4 - d)` NEGATIVE at
  // danger 5 — a place so bad that beauty has a negative chance of happening, which is not a thing.
  // ⛑ The SPAN is what the terms are about, so it is named once and both lines read it. At 5 the grace floor
  // reaches its minimum and the perilous weighting reaches its maximum, which is what "the worst ground in the
  // world" should mean — and every value from 0 to 4 is byte-identical to what shipped before.
  const TOP = 5;
  const d = Math.max(0, Math.min(TOP, danger | 0));
  if (PEACEFUL.includes(flavor)) return 1 + Math.max(0, 4 - d) * 0.35;   // 2.4 (safe) … 1.0 (deadly) … 1.0 (unsurvivable)
  return 0.15 + d * 0.6;                                                 // 0.15 (safe) … 2.55 (deadly) … 3.15 (unsurvivable)
}

/** Does this encounter entry fit the location? DANGER gate + tag match. SNG-225 §4c (Erik's call): the
 *  region-lock is DROPPED — "the world is full of wonders and dangers; let each location have them as they
 *  come." Region-anchoring was disqualifying 44/58 encounters and starving every location's pool; now an
 *  encounter's fitness is its DANGER threshold (severity by the place's danger) + its TAG context, not its
 *  geography. A dangerous encounter can find any place whose danger admits it — Millbrook defends itself when
 *  the threat is near. (The entry's `regions` field is kept as data, no longer a hard gate.) */
export function isEligible(entry, location, { ignoreDanger = false, ownerOf = null } = {}) {
  // ⛔ SNG-634 C3 — AN ENCOUNTER SOMEBODY OWNS FIRES ONLY WHERE ITS OWNER STANDS. `ownerOf` is a predicate
  // supplied by the caller from `powers.js:encounterOwnerFilter`; absent, nothing changes and this module
  // goes on knowing nothing about powers, which is what keeps it a leaf.
  // ⛑ THE PAYOFF IS THE NEGATIVE CASE: break the Tollmen and the switchback stops producing toll-men,
  // instead of the road going on drawing them from a table forever.
  const owned = typeof ownerOf === "function" ? ownerOf(entry?.id) : null;
  if (owned && owned.ok === false) return false;
  if (!ignoreDanger && (entry.minDanger || 0) > dangerOf(location)) return false;
  // entry.tags, when present, are a *preference* not a hard gate — a cutpurse wants a crowd. Soft-match: if
  // tags listed and NONE overlap the location's tags, it's ineligible ONLY for tag-anchored flavors.
  // ⛔ SNG-634 C3 — AND AN OWNER STANDING HERE IS STRONGER CONTEXT THAN A TAG. Found by driving it: the one
  // owned encounter in the corpus, `re_toll_bandits`, is tagged road/wild while `old_switchback` is tagged
  // trail/mountain/waystation — so the Tollmen's own toll-bandits could not fire at the Tollmen's own
  // chain-post. The power is sited correctly (the rules' own `placeAtTags` for an outlaw_band lists trail
  // and waystation); it is the ENCOUNTER's tags that do not describe the place.
  // ⛑ The tag gate exists to supply context, and a force that HOLDS this road is context. So an owned
  // encounter whose owner stands here satisfies the preference: toll-bandits belong on the Tollmen's road
  // whether the place is called a road or a trail. Nothing else moves — an unowned encounter still needs
  // its tags, which is 97 of the 98 entries.
  if (entry.tags && entry.tags.length && !(owned && owned.owner)) {
    const locTags = (location?.tags || []).map(t => String(t).toLowerCase());
    const overlap = entry.tags.some(t => locTags.some(lt => lt.includes(t) || t.includes(lt)));
    if (!overlap && !ignoreDanger) return false;
  }
  return true;
}

/** Should a trigger fire at all this moment? Pure; rng injectable. */
export function rollTrigger(trigger, location, table, rng = Math.random, mult = 1) {
  const tr = table?.triggerRules?.[trigger];
  if (!tr) return false;
  if (trigger === "onRest" && isSafeRest(location)) return false;
  // danger nudges the base chance up a little — dangerous roads are eventful roads. SNG-127: `mult` is
  // the player's pacing multiplier (Calm→Relentless), applied uniformly to every click-path rate.
  const chance = Math.min(0.9, (tr.chance || 0) * (1 + dangerOf(location) * 0.1) * (mult || 1));
  return rng() < chance;
}

// ---------- SNG-127: player-selectable pacing (profile.pacing) ----------
/** Resolve a pacing key → { mult, cooldown } from the content table's `pacingModes` (with a safe
 *  hardcoded fallback). `mult` scales every encounter roll; `cooldown` is the quiet-beats gate.
 *  Default `balanced` (mult 1, cooldown 1). Pure. */
export function resolvePacing(key, table) {
  const modes = table?.triggerRules?.pacingModes || {};
  const fallback = { calm: { mult: 0.5, cooldown: 3 }, balanced: { mult: 1, cooldown: 1 }, eventful: { mult: 1.6, cooldown: 1 }, relentless: { mult: 2.4, cooldown: 0 } };
  const k = (typeof key === "string" && (modes[key] || fallback[key])) ? key : "balanced";
  const m = modes[k] || fallback[k];
  return { key: k, mult: Number.isFinite(m?.mult) ? m.mult : 1, cooldown: Number.isFinite(m?.cooldown) ? m.cooldown : 1 };
}

// ---------- SNG-075: encounters fire in NARRATIVE play, bound to narrative TIME ----------
// The engine already knows how long the fiction took (timeOps.hoursPassed). Narrative time IS
// the encounter window: a quick exchange stays quiet; a half-day's walk is likely eventful.
// Rates default here (a mechanic, not content) but a content pack MAY override via
// triggerRules.onNarrativeTime {ratePerHour, maxChance}.

/** Probability that a stretch of narrative time turns something up. ~ratePerHour × hours,
 *  danger-weighted, clamped. Pure. */
export function narrativeTimeChance(hoursPassed, location, table, mult = 1) {
  const tr = table?.triggerRules?.onNarrativeTime || {};
  const ratePerHour = Number.isFinite(tr.ratePerHour) ? tr.ratePerHour : 0.14; // SNG-127: 0.14/hr (was 0.04 fallback → the dead-zone)
  const cap = Number.isFinite(tr.maxChance) ? tr.maxChance : 0.6;
  // Honors the hours as given — the caller floors an UNDECLARED beat to minHoursPerBeat (a declared
  // short exchange stays quiet). SNG-127: `mult` is the player's pacing multiplier.
  const h = Math.max(0, Number(hoursPassed) || 0);
  const base = Math.min(cap, ratePerHour * h);
  return Math.min(0.9, base * (1 + dangerOf(location) * 0.1) * (mult || 1));
}
/** SNG-127: what a beat's hours are worth for the narrative-time roll. A DECLARED timeOps value is
 *  honored as-is (a 20-min exchange stays quiet); an UNDECLARED beat (the GM omits timeOps, yet the
 *  clock still ticks ~1h) is floored to `minHoursPerBeat` so the whole path isn't silently seeing 0h. */
export function beatHours(turn, table) {
  const declared = turn?.timeOps && Number.isFinite(Number(turn.timeOps.hoursPassed));
  if (declared) return Math.max(0, Number(turn.timeOps.hoursPassed));
  return Number(table?.triggerRules?.onNarrativeTime?.minHoursPerBeat) || 0;
}
export function rollNarrativeTime(hoursPassed, location, table, rng = Math.random, mult = 1) {
  return rng() < narrativeTimeChance(hoursPassed, location, table, mult);
}

/** Classify what a GM turn's elapsed fiction was — a rest, a journey, or just time passing —
 *  from intent tags + the timeOps `why`. Drives which trigger model applies. Pure. */
export function classifyNarrativeKind({ intentTags = [], why = "", hoursPassed = 0 } = {}) {
  const tags = (intentTags || []).map(t => String(t).toLowerCase());
  const w = String(why || "").toLowerCase();
  if (tags.some(t => /rest|sleep|camp/.test(t)) || /sleep|slept|camp|rest|the night|bed down|made camp/.test(w)) return "rest";
  if (tags.some(t => /travel|journey|road|trek|march/.test(t)) || /road|journey|travel|trek|march|walk|rode|a day.*(?:road|country)|on foot/.test(w)) return "travel";
  return (Number(hoursPassed) || 0) > 0 ? "time" : "none";
}

/** Choose one encounter for this location. If a flavor is forced (dev trigger),
 *  restrict to it; ignoreDanger lets a dev fire a fight anywhere for testing. */
/** SNG-231 §3: the OFFERABLE eligible pool for a location — the SAME danger+tag gate pickEncounter rolls
 *  against, but the FULL list, so the GM-offered path (listAvailableEncounters) can surface real pool ids to
 *  INVITE, not just the hand-authored encounterSeeds. Only STRUCTURED entries (routing duel/challenge — which
 *  synthesize a real def, incl. the SNG-229 beast_ duels) are offerable by id; loose narrative/opposed rows have
 *  no def to start, so they stay ambient narration (not offered). Weight-ordered + capped so the prompt isn't
 *  flooded. Pure. */
/** ⛔ CCODE-1149 (Erik, 12-18) — A NEW CHARACTER MEETS WHAT THEY CAN STAND UP TO. Played out alone with real health, everybody from level 1 wins at least 85 in 100 up to threat 28; at 36 a level-1 or -2 character wins a
 *  quarter to a half, and by level 4 it is 90 again. So below `under`, nothing above `threat` comes for them or is offered. The dials are the table's own (`newcomers`). Pure. */
export function tooMuchFor(threat, level, cfg = null) {
  const t = Number(threat) || 0, l = Number(level), under = Number(cfg?.under ?? 4), most = Number(cfg?.threat ?? 28);
  return Number.isFinite(l) && l > 0 && l < under && t > most;
}
/** What a table's foe would be in a fight: a duel with no threat written is made at 40. Only a duel can hurt you this way. */
const duelThreat = (e) => (e?.routing === "duel" ? Math.max(10, Number(typeof e.opponent?.threat === "number" ? e.opponent.threat : 0) || 40) : 0);
export function eligibleEncountersFor(table, location, { cap = 8, power = null, level = null, rng = Math.random, threatCfg = {}, ownerOf = null } = {}) {
  if (level != null) table = { ...table, encounters: (table?.encounters || []).filter(e => !tooMuchFor(duelThreat(e), level, table?.newcomers)) };
  // ⚠️ `power` HERE IS THE CHARACTER'S LEVEL, not a power record — the word means two things in this
  // codebase and this signature is where they meet. SNG-634's owner check comes in as `ownerOf`.
  const danger = dangerOf(location);
  // CCODE-52 (Erik): "your level sets the mean about which the encounters revolve." When the caller knows the
  // player's power, the pool is drawn AROUND it: a target threat is sampled (a body plus a real upper tail), foes
  // you have outgrown are RETIRED unless something makes them special, and what is left is ordered by how near it
  // sits to the draw. Absent `power` this is the old danger-weighted pool, unchanged — so every existing caller
  // keeps working, and the REGION supplies the cast either way. That is the whole model in one function.
  const draw = Number.isFinite(power) ? sampleThreat(power, rng, threatCfg) : null;
  if (draw) {
    // ⚠️ `e.threat` IS NOW A BAND ID (a string), NOT A NUMBER. SNG-322 authored the threat ladder onto 62
  // entries, and this line fell through to it: Number('trivial') is NaN, which `|| 0` silently turns into
  // zero. It happens to match the old behaviour (none of these carried a numeric `threat` before, so the
  // fallback was already 0), so nothing broke — but a numeric reader pointed at a string field is a trap
  // waiting for the next person to change either side. It now takes only a real number.
  const numeric = v => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const threatOf = e => numeric(e.opponent?.threat) ?? numeric(e.threat) ?? 0;
    const near = (table?.encounters || [])
      .filter(e => (e.routing === "duel" || e.routing === "challenge" || e.routing === "opposed") && isEligible(e, location, { ownerOf }))
      // "a boar at lvl 20 isn't really an encounter anymore, unless it's a special encounter"
      .filter(e => !threatOf(e) || isRelevantThreat(power, threatOf(e), { special: !!e.special, cfg: threatCfg }))
      .map(e => ({ e, d: Math.abs(threatOf(e) - draw.threat) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, Math.max(0, cap))
      .map(x => x.e);
    // A thin local cast can leave nothing near the draw — fall through to the danger-weighted pool rather than
    // handing back an empty list, so a quiet region still offers its own beasts.
    if (near.length) return near;
  }
  return (table?.encounters || [])
    // SNG-247: "opposed" is a real routing (the toll-keeper) and mints a standoff — without it here the one
    // exemplar Aevi routed that way could never be offered, which is how it stayed invisible.
    .filter(e => (e.routing === "duel" || e.routing === "challenge" || e.routing === "opposed") && isEligible(e, location, { ownerOf }))
    .map(e => ({ e, w: Math.max(0.01, (e.weight || 1) * flavorMultiplier(e.flavor, danger)) }))
    .sort((a, b) => b.w - a.w)
    .slice(0, Math.max(0, cap))
    .map(x => x.e);
}

/** ⛔ CCODE-876 (Erik, S19) — WHETHER A FOE THINKS IT CAN WIN, against the whole group in front of it. Alone (`size` 1) it changes nothing. With
 *  others beside you, a foe whose threat is under `canWinAt` of the group's power (the "even" rung: where a fight is really in doubt) is
 *  less likely to come for you, by (ratio ÷ canWinAt) to the `exponent`, never under `floor`; one that can threaten the group comes as
 *  often as ever, so its share of what does come rises. Nothing about any foe is scaled. Pure. */
export function boldnessAgainst(threat, group = null, cfg = {}) {
  const size = Number(group?.size) || 1, power = Number(group?.power) || 0, t = Number(threat) || 0;
  if (size <= 1 || t <= 0 || power <= 0) return 1;
  const at = Number(cfg.canWinAt ?? 0.8), floor = Number(cfg.floor ?? 0.1), k = Number(cfg.exponent ?? 2);
  const r = t / power;
  return r >= at ? 1 : Math.max(floor, Math.pow(r / at, k));
}

export function pickEncounter(table, location, rng = Math.random, { flavor = null, ignoreDanger = false, arcBias = null, group = null, level = null } = {}) {
  let pool = (table?.encounters || []).filter(e => isEligible(e, location, { ignoreDanger }) && (ignoreDanger || level == null || !tooMuchFor(duelThreat(e), level, table?.newcomers)));
  if (flavor) pool = pool.filter(e => e.flavor === flavor);
  if (!pool.length) return null;
  const danger = dangerOf(location);
  // SNG-273: an advanced arc leans on WHAT YOU MEET. `arcBias` is a Map of tag -> weight from the stage's
  // effects — the world empties refugees onto the roads when a Reach pulls too hard. It multiplies the
  // existing weight rather than replacing it, so an arc tilts the pool without overruling the place.
  const biasFor = (e) => {
    if (!arcBias || !arcBias.size) return 1;
    const tags = [e.flavor, ...(e.tags || [])].filter(Boolean);
    let m = 1;
    for (const t of tags) if (arcBias.has(t)) m = Math.max(m, arcBias.get(t));
    return m;
  };
  // ⛔ CCODE-876 (S19): a foe that comes for you sized the group up first. Only a foe with a real threat number that would fight (a duel or a
  // stand-off); a hazard, a gift or a stranger on the road is not choosing whether it can win.
  const num = v => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const bold = (e) => (e.routing === "duel" || e.routing === "opposed") ? boldnessAgainst(num(e.opponent?.threat) ?? num(e.threat), group, table?.groupBoldness || {}) : 1;
  const weights = pool.map(e => Math.max(0.01, (e.weight || 1) * (flavor ? 1 : flavorMultiplier(e.flavor, danger)) * biasFor(e) * bold(e)));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < pool.length; i++) { r -= weights[i]; if (r <= 0) return pool[i]; }
  return pool[pool.length - 1];
}

// ---------- routing: synthesize typed defs for the encounters engine ----------

/** SNG-247: a readable name from an authored encounter id — `enc_the_stopped_mechanism` -> "The Stopped
 *  Mechanism". Used where the FLAVOR title would be wrong (a puzzle's flavor is "dangerous", which the flavor map
 *  turns into "Hard Ground"), and so each authored encounter carries its own name rather than a shared kind label. */
function nameFromId(id) {
  const core = String(id || "").replace(/^(enc_|re-)/, "").replace(/[_-]+/g, " ").trim();
  if (!core) return null;
  return core.split(" ").map((w, i) => (i && ["the", "of", "a", "an", "and"].includes(w)) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

function titleFromFlavor(entry) {
  const map = {
    fight: "A Hostile Meeting", chase: "The Chase", dangerous: "Hard Ground",
    theft: "Light Fingers", beautiful: "A Grace on the Road", benign: "A Moment on the Road", beneficial: "A Gift of the Country"
  };
  return entry.name || map[entry.flavor] || "An Encounter";
}

/** Build a duel def from a table entry's light opponent block (threat + fractional
 *  yieldAt) into the full encounters.js duel schema. Never lethal — avoidable. */
export function synthesizeDuelDef(entry) {
  const o = entry.opponent || {};
  // ✅ SNG-249 (Erik): "the CEILINGS are gone". The sheet dropped its cap; this builder still clamped threat to 70, so every
  // synthesized DUEL foe was level 35 or below — the world's upper tail existed on the sheet and not on the road to it.
  const threat = Math.max(10, o.threat | 0 || 40);
  // ⛔ CCODE-1149 (Erik, 12-18: "on the real health.. absolutely"): NO HEALTH OF ITS OWN. Every beast and road foe had 3 to 8, the scale retired on 09-05, and the sheet took it over the level's, so all 88 of them fell in a
  // blow or two whatever their threat. The threat says how much they can take, as for everybody else, and they give in at a share of it.
  const share = Number(o.yieldAt) > 0 && Number(o.yieldAt) < 1 ? Math.min(0.9, Number(o.yieldAt)) : 0.2;
  return {
    schemaVersion: 1, id: "re-" + entry.id, type: "duel", name: titleFromFlavor(entry),
    // CCODE-23: carry the CREATURE's tier/minDanger so the SNG-230 finisher/collapse is judged by the FOE, not
    // the location — encounterFrame collapseFloor/frameCollapsible/frameSize read def.tier/minDanger. Without
    // this a riffraff pest at a danger-4 frontier read "too great to end in one stroke," and Aevi's tier-keyed
    // collapseEligibility applied to no random/bestiary duel. Undefined when the entry has none (unchanged).
    ...(entry.tier != null ? { tier: entry.tier } : {}), ...(entry.minDanger != null ? { minDanger: entry.minDanger } : {}),
    setup: entry.seed, lethal: false, avoidable: true, fromRandom: true, flavor: entry.flavor,
    // Erik's bug: the duel dropped `creatureId`, so downstream had to RECONSTRUCT the creature by parsing it
    // back out of the minted def id ("re-beast_<id>" — see the noteBeastImage comment in app.js). Carried
    // through now, so the thing the player is fighting keeps its identity instead of being re-derived from a
    // string. Undefined for non-creature entries, exactly as before.
    ...(entry.creatureId ? { creatureId: entry.creatureId, creatureClass: entry.creatureClass || null } : {}),
    // ⛑ SNG-661 §3.2 — and the tale with it, so the receipt does not have to reach back into the roster.
    ...(entry.storyRule ? { storyRule: entry.storyRule, storiedBy: entry.storiedBy || null } : {}),
    // SNG-138: a prestige-challenge entry carries these so the resolved duel can feed renown (harmless when absent)
    _challengeBand: entry._challengeBand || undefined, _challenger: entry._challenger || undefined,
    opponent: {
      name: o.name || "the aggressor", threat, yieldAtFraction: share,
      fleeDifficulty: Math.max(0, Math.min(30, o.fleeDifficulty | 0 || 15)),
      spectrum: o.spectrum || { violence_peace: -0.3, chaos_order: -0.3 },
      tacticTags: (o.tacticTags || ["press-in", "circle", "feint"]).slice(0, 4),
      notes: "Fights for gain or ground, not to kill — yields when badly hurt, honors a yield."
    },
    stakes: "Losing can mean waking bruised and lighter, or left where you fell; now and then it is the end of you. Victory or a clean break keeps everything."
  };
}

/** SNG-247 Tier 2a: a STANDOFF def. The kind existed in FRAME_KINDS, `encounterKind` mapped it, and Aevi authored
 *  both an exemplar (`enc_the_toll_keeper`) and a per-kind receipt format — and NOTHING EVER MINTED ONE. A
 *  `routing:"opposed"` entry fell through to synthesizeChallengeDef and read as "hard ground": a contest of wills
 *  rendered as terrain. It is structurally a DUEL (two wills, two rolls, a meter between them); only what is being
 *  contested differs, which is what `flavor` now names. The engine's exit rule (sb.kinds.standoff) makes the
 *  costs composure rather than blood — a standoff cannot hurt you; pressing one until it draws is a MORPH into a
 *  fight, which is a different mechanic. Pure. */
export function synthesizeStandoffDef(entry) {
  const base = synthesizeDuelDef(entry);
  const who = entry.opponent?.name || "the one standing in your way";
  return {
    ...base,
    flavor: "standoff",
    name: entry.name || nameFromId(entry.id) || "The Standoff",
    lethal: false,
    opponent: {
      ...base.opponent, name: who,
      // their "health" is RESOLVE — how many times their certainty can be pressed before they stand aside
      tacticTags: (entry.opponent?.tacticTags || ["hold-the-line", "name-a-price", "read-you"]).slice(0, 4),
      notes: "Contests by will, not by blade — wants something from you and is certain of the right to it. Yields the point when their certainty cracks.",
    },
    stakes: "Losing costs you the point — you pay, you turn back, or it becomes a fight on their terms. It does not cost you blood.",
  };
}

/** SNG-250 §4 / CCODE-55: THE GENERATED-CREATURE SEAM.
 *
 *  Opening creature generation without this is worse than not opening it. `bestiaryEncounters` is called
 *  ONCE, in loadContent, over the AUTHORED roster — so a creature the world grows lands in
 *  `character.generated.creature` and is never in `CONTENT.randomEncounters`. It would be minted,
 *  described, imaged, stored, synced… and no fight could ever run: content that exists and silently does
 *  not, which is the exact SNG-229 `seam_bestiary_loaded` failure ("a manifest provides.* key MUST be read
 *  by the loader or the content silently doesn't load"). It also fails SNG-250 §3's own bar for the type:
 *  "a whole monster is FIGHTABLE — the encounter engine has stats and a behavior to run."
 *
 *  The pool is GLOBAL (built at load) and generated creatures are PER-CHARACTER (they ride the save and
 *  sync, and reach shared canon only through the BATCH-9 Phase 3 nomination path like every other grown
 *  entity). So the merge cannot happen at load; it happens where the table is read, per character.
 *
 *  Deliberately delegates to `bestiaryEncounters` rather than re-deriving the entry shape — one precedent,
 *  not a second mechanism (the same note frameExemplarEncounters carries). A generated creature therefore
 *  gets its threat/weight/minDanger from BEAST_TIER exactly as an authored one does; there is no second
 *  difficulty curve for grown monsters. Pure. */
export function generatedCreatureEncounters(character) {
  const roster = Object.values(character?.generated?.creature || {}).filter(c => c && c.id);
  if (!roster.length) return [];
  // `gen_` marks provenance without changing behaviour — the id must stay stable and distinct from an
  // authored `beast_<id>` so the two can never collide in the pool.
  return bestiaryEncounters({ roster }).map(e => ({ ...e, id: `gen_${e.id}`, fromGenerated: true }));
}

/** SNG-247 promotion: the frame-kind EXEMPLARS as encounter-pool entries.
 *
 *  `exemplarEncounters` had been authored since SNG-230 and read by NOTHING — loadContent takes `frameKinds` off
 *  that doc and drops the exemplars on the floor, so the sealed door and the toll-keeper have never been reachable
 *  in play. Aevi's 2026-07-31 library took it from 2 to 8, all equally unreachable. Moving the file into
 *  content/packs/ alone would have changed nothing; the promotion is the file AND the path.
 *
 *  Same shape and same merge point as `bestiaryEncounters` (SNG-229) — one precedent, not a second mechanism.
 *  `minDanger` comes from the authored tier so a regional puzzle doesn't surface on a quiet road. Pure. */
export function frameExemplarEncounters(doc) {
  const tierDanger = { riffraff: 0, notable: 1, leader: 2, heroic: 2, epic: 3, legendary: 4, mythic: 5 };
  return (doc?.exemplarEncounters || []).map(e => ({
    id: e.id,
    // `kind` is what routes it (buildOffer reads kind first) — carried through verbatim so a standoff stays a
    // standoff and a puzzle stays a puzzle rather than falling to the challenge default.
    kind: e.kind || null,
    routing: e.routing || "challenge",
    flavor: e.flavor || "dangerous",
    seed: e.seed, name: e.name || null,
    ...(e.tier != null ? { tier: e.tier } : {}),
    minDanger: Number.isFinite(e.minDanger) ? e.minDanger : (tierDanger[e.tier] ?? 1),
    weight: e.weight ?? 1,
    stages: e.stages || [], premise: e.premise || null, failStakes: e.failStakes || null,
    ...(e.opponent ? { opponent: e.opponent } : {}),
    ...(e.hintTiers ? { hintTiers: e.hintTiers } : {}),
    fromFrameExemplar: true,
  }));
}

/** SNG-247 Tier 3: a PUZZLE def from a table entry. Aevi's puzzle exemplars carry `kind:"puzzle"` with
 *  `routing:"challenge"` (2026-07-31: four of them), which fell through to synthesizeChallengeDef and rendered as
 *  HARD GROUND — the same gap the toll-keeper had, with four real encounters behind it. Its other side is a STATIC
 *  antagonist (contestSheetFor supplies the sheet), so it runs the contest engine with the SENSE step carrying the
 *  weight. Her stage BEATS become the hint ladder: a beat is exactly "what you'd understand at this layer", so the
 *  authored understanding survives without her having to write hintTiers twice. Pure. */
export function synthesizePuzzleDef(entry) {
  const tierResist = { riffraff: 8, notable: 18, leader: 26, heroic: 30, epic: 42, legendary: 56, mythic: 70 };
  return {
    // NOT titleFromFlavor: Aevi's puzzles carry flavor "dangerous", which that map turns into "Hard Ground" — so a
    // sealed precursor mechanism rendered under a hazard's name (caught by clicking the dev button, 2026-08-01).
    // The authored ID is the best name available and gives each puzzle its OWN, rather than four "Sealed Thing"s.
    schemaVersion: 1, id: "re-" + entry.id, type: "puzzle", name: entry.name || nameFromId(entry.id) || "The Sealed Thing",
    setup: entry.seed, lethal: false, avoidable: true, fromRandom: true,
    ...(entry.tier != null ? { tier: entry.tier } : {}), ...(entry.minDanger != null ? { minDanger: entry.minDanger } : {}),
    resist: Number.isFinite(entry.resist) ? entry.resist : (tierResist[entry.tier] ?? 18),
    holdName: entry.holdName || "it holds its order",
    // CCODE-53: the craft chip rendered "ward tnotable" because `tier` here is the BESTIARY tier (a word:
    // riffraff/notable/regional/epic) while the sheet wants a NUMBER. Carry a numeric craft tier separately
    // rather than overloading one field with two vocabularies.
    holdTier: { riffraff: 1, notable: 2, leader: 3, heroic: 3, epic: 4, legendary: 5, mythic: 6 }[entry.tier] || 2,
    hintTiers: entry.hintTiers?.length ? entry.hintTiers : (entry.stages || []).map(s => s.beat).filter(Boolean),
    codexUnlocks: entry.codexUnlocks || [],
    ...(entry.premise ? { premise: entry.premise } : {}), ...(entry.wards ? { wards: entry.wards } : {}),
    stakes: entry.failStakes || "It stays sealed — and what it guards notices you tried.",
  };
}

const STAGE_NAMES = {
  chase: ["Read the ground and pick a line", "A burst through the broken country", "Close it out — catch or shake free"],
  dangerous: ["Read the hazard", "Commit to the crossing", "Clear the last of it"],
  default: ["First push", "The hard middle", "The far side"]
};

/** Build a staged challenge def (chase / hazard) from an entry's stage count. */
export function synthesizeChallengeDef(entry) {
  const n = Math.max(2, Math.min(4, entry.stages | 0 || 2));
  const names = STAGE_NAMES[entry.flavor] || STAGE_NAMES.default;
  const subByFlavor = entry.flavor === "chase" ? ["agility", "agility", "wits"] : ["insight", "agility", "strength"];
  const stages = Array.from({ length: n }, (_, i) => ({
    name: names[Math.min(i, names.length - 1)],
    attribute: entry.flavor === "chase" ? "physical" : (i === 0 ? "mental" : "physical"),
    subAttribute: subByFlavor[Math.min(i, subByFlavor.length - 1)],
    axes: {}, difficulty: 5 + i * 5,
    failureCost: { health: entry.flavor === "chase" ? 2 : 3, energy: 4, hours: entry.flavor === "chase" ? 0 : 1 }
  }));
  return {
    schemaVersion: 1, id: "re-" + entry.id, type: "challenge", name: titleFromFlavor(entry),
    setup: entry.seed, fromRandom: true, flavor: entry.flavor, stages, ...(entry.direction === "fleeing" || entry.direction === "pursuing" ? { direction: entry.direction } : {})   // CCODE-898: who is running
  };
}

// ---------- the offer the app dispatches ----------

/** Given a chosen entry, produce a dispatch object for the app:
 *  - narrative / opposed → { routing, prompt } (runs through the GM scene + resolve.js)
 *  - challenge / duel     → { routing, def, narration, choices } (engine-built OFFER with
 *    a guaranteed decline path BEFORE engagement, plus any peaceful-out the player owns).
 */
/** ⛔ CCODE-898 (Aevi's P127/F328) — AN OFFER IS TOLD TO THE PLAYER, NEVER IN THE GM'S NOTE. All six engine-built offers printed `seed` ("A wary predator or spooked beast — a chase that
 *  Beastfriend can END instead of win…"), which is written to the GM. An entry's own `telling` is what the player reads; without one, a plain line for its kind. Pure. */
const OFFER_LINES = { chase: "Something is moving fast, and the gap between you is the whole question.", fight: "Someone stands in your way, and doesn't mean to stand aside.", dangerous: "The way ahead has turned on you. It can be crossed, or gone round.", default: "Something here wants an answer from you." };
export function offerLine(entry) { return OFFER_LINES[entry?.flavor] || OFFER_LINES.default; }
export function buildOffer(entry, character, catalog = {}, rules = {}, opts = {}) {
  const owns = id => (character?.abilities || []).some(a => a.abilityId === id);
  if (entry.routing === "narrative" || entry.routing === "opposed") {
    let prompt = `(A ${entry.flavor} encounter arises: ${entry.seed}`;
    if (entry.routing === "opposed" && entry.check) {
      const skills = (entry.check.anyOf || []).join(" or ");
      prompt += ` Present it and offer a single skill check (${skills}, difficulty ~${entry.check.difficulty}) as a choice — success and failure both lead somewhere.`;
    }
    if (entry.avoidable) prompt += " Always offer a way through that isn't blood — pay, talk it down, or slip past.";
    if (entry.loreTier === "precursor-glimpse") prompt += " This touches the Precursor — glimpsed, never explained.";
    prompt += ")";
    return { routing: entry.routing, flavor: entry.flavor, prompt, avoidable: true };
  }

  // challenge / duel — build the def and a deterministic offer beat
  // SNG-247 Tier 2a: an OPPOSED entry (or one Aevi tagged kind:"standoff") mints a STANDOFF, not a staged
  // challenge. Routing it to synthesizeChallengeDef was why the toll-keeper read as terrain.
  const isStandoff = entry.kind === "standoff" || entry.routing === "opposed";
  // SNG-247 Tier 3: and a PUZZLE entry mints a puzzle. Aevi's puzzle exemplars carry kind:"puzzle" with
  // routing:"challenge", so without this they read as hard ground — a sealed precursor mechanism shown as terrain.
  const isPuzzle = !isStandoff && entry.kind === "puzzle";
  const def = isStandoff ? synthesizeStandoffDef(entry)
    : isPuzzle ? synthesizePuzzleDef(entry)
    : entry.routing === "duel" ? synthesizeDuelDef(entry) : synthesizeChallengeDef(entry);
  // SNG-246 (Erik: "I'm the one moving forward to attack — the button shouldn't say 'stand and meet it'"): the
  // engage label reads as an ACTION and names the foe, and swings to the aggressor's voice when the PLAYER is the
  // one closing in (opts.aggressor). The old flat defensive "Stand and meet it" only fit the it-comes-to-you case.
  const foeName = def?.opponent?.name || "them";
  // SNG-247 Tier 2a: a standoff engages by WILL, so neither its verb nor its roll is physical — a contest of who
  // yields first is pressed with presence, and refusing it is paying rather than fleeing.
  const engageLabel = isStandoff
    ? `🗣 Face ${foeName} down — hold your ground`
    : isPuzzle ? "🧩 Work it — read what it is"
    : entry.routing === "duel"
    ? (opts.aggressor ? `⚔ Press the attack on ${foeName}` : `⚔ Meet ${foeName} — take the fight`)
    : (entry.flavor === "chase" ? (entry.direction === "fleeing" ? "Run for it" : "Commit to the chase") : "Take the crossing on");   // ⛔ CCODE-1107 (Aevi's P158): the hunted run
  const choices = [
    { label: engageLabel, encounterId: def.id,
      attribute: isStandoff ? "social" : isPuzzle ? "mental" : "physical",
      subAttribute: isStandoff ? "presence" : isPuzzle ? "insight" : def.type === "duel" ? "strength" : "agility",
      axes: {}, difficulty: 0, intentTags: ["risky", "commit"] },
    { label: isStandoff ? "Give them what they want — pay the price and move on"
      : isPuzzle ? "Leave it sealed — it has kept this long"
      : entry.routing === "duel" ? "Back away — refuse the fight" : entry.flavor === "chase" && entry.direction === "fleeing" ? "Stand, and see who it is" : "Turn back — find another way",
      attribute: "practical", subAttribute: "wits", axes: {}, difficulty: 0, intentTags: ["careful", "retreat"], trivial: true }
  ];
  // peaceful out: an owned ability can END the encounter instead of engaging it
  const peaceful = entry.peacefulOut;
  if (peaceful && owns(peaceful)) {
    const ab = catalog[peaceful];
    choices.splice(1, 0, {
      label: `Try to ${ab?.name || peaceful} — turn it aside`, abilityId: peaceful,
      attribute: "social", subAttribute: "presence", axes: ab?.axes || {}, difficulty: 5,
      intentTags: ["parley", "careful"], noveltyHint: "resolve without a fight"
    });
  }
  // mediator's out for a fight the player can talk down
  if (entry.flavor === "fight" && owns("mediators_tongue")) {
    choices.splice(1, 0, {
      label: "Try to talk it down (Mediator's Tongue)", abilityId: "mediators_tongue",
      attribute: "social", subAttribute: "rapport", axes: {}, difficulty: 10,
      intentTags: ["parley", "careful"], noveltyHint: "defuse before it starts"
    });
  }
  return { routing: entry.routing, flavor: entry.flavor, def, narration: entry.telling || offerLine(entry), choices, avoidable: true };   // CCODE-898 (P127): never the GM's note
}

/** True if this entry can incapacitate — used to assert the avoid-path guarantee. */
export function canIncapacitate(entry) {
  return entry.routing === "duel" || (entry.routing === "challenge" && entry.flavor !== "chase") || entry.flavor === "fight" || entry.flavor === "dangerous";
}
