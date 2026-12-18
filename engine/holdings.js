/** SNG-358 — HOLDINGS. Erik: "He has 2 warden stations and a pregnant wife and a smithy… you have
 *  fortresses, party members, businesses, etc at mid to late game."
 *
 *  ⛔ A CONDITION THAT MOVES BOTH WAYS, NOT A COUNTER TO A TERMINUS. This is the whole reason holdings
 *  could not simply be assignments: a task legitimately ends, and a holding does not. A smithy never
 *  finishes being a smithy — it thrives, or holds, or strains, or fails, and any of those can become any
 *  other. `advanceAssignment`'s monotonic `progress` + terminal `done` would have retired a holding at the
 *  moment its steward succeeded.
 *
 *  ⚠️ ONE BASE RECORD, DISCRIMINATED BY `kind`, and the evidence for that is in Erik's own save rather
 *  than in principle: his live charge reads "full reconstruction of the Raven's Home POST — laboratory,
 *  workshop, Watch, FORGE, keeper's hut." A post that CONTAINS an enterprise. Separate top-level records
 *  would split one real place into two that point at each other.
 *
 *  ⛔ HOUSEHOLD IS DELIBERATELY NOT A KIND HERE. Aevi: "stake and obligation, never a stat line — the
 *  moment a pregnant wife grants a combat bonus the game has said something false." A household has no
 *  steward, no condition that improves, and nothing it produces; putting it in this table is the first
 *  step toward it acquiring `condition: "thriving"`, which is the sentence about a family the game must
 *  never say. It is authored with Erik directly, separately, and it is not modelled here.
 */

import { debit } from "./purse.js";        // Q5-B: settling a debt pays · ⛔ CCODE-437: every other flow goes through money.js
import { payAt, earnAt, saidPaid, saidEarned, priceHere, moneyHere } from "./money.js";   // ⛔ CCODE-437: money by place — local first, else a worse rate
import { contributionsOf } from "./combatants.js";   // SNG-541c / Erik: a defender is what they can DO, not one more body
import { regionDemand } from "./economy.js";       // Q8: a unit is worth what THIS Reach wants it for
import { sheetFor as personSheetFor, tierOf as tierOfLevel, personRecordFor, kitFor } from "./npcsheet.js";   // Q18 → v2 §1: the keeper's tie · SNG-659 §1: the DERIVED kit, the same one every duel fights withr sets the FLOOR
import { locationDensity } from "./substrate.js";   // Q18: the ground scales an enterprise's yield
import { legionClash, contingentsFromPeople, contingentsOf, bloodBand } from "./melee.js";
import { raidersFrom, notePowerLoss, contingentsOf as powerContingents, marketFeeAt} from "./powers.js";   // SNG-634 C1: the raiders have an owner
import { isMoored, carriageOf, frameOf, canBuildOn } from "./carriage.js";   // ⛔ SPEC_mobile_holdings §4: moored is raidable, moving is not   // R46a: a detected raid is a FIGHT, resolved unattended
import { movedBecause } from "./npcgrown.js";   // CCODE-838
import { smartClamp } from "./namematch.js";   // an evidence quote is prose — cut at a word, never mid-word
import { isNetworkGate, comesByGate, gateArrivalFor } from "./waygate.js";   // runner fees: a NETWORK gate near a relay post brings traffic   // ⛔ SNG-663 §2b: a force that comes by gate lands in the yard
import { walkingDays } from "./worldmap.js";
import { workMods } from "./holdwork.js";   // ⛔ CCODE-450: standing work — who joins the watch, the yields and the upkeep while it is done
import { chargedWith } from "./assignments.js";   // ✅ Aevi item 8: whoever is CHARGED with a hold's growth is a hand on that job
import { postJob } from "./jobstate.js";   // ⛔ CCODE-452: a raise is a job on the board     // …within gateWithinDays of it
import { featureScale, applyMapChange } from "./mapstate.js";
import { damagesRecord, queueDamages } from "./damages.js";   // CCODE-737: one shared record per hold debt   // ⛔ SNG-679 S6: a damaged feature gives less, and a hold caps its features

export const HOLDING_KINDS = ["post", "enterprise"];
/** ⚠️ WHICH SIDE AN UNKNOWN WORD FALLS ON. A holding that PRODUCES is an enterprise; everything else holds
 *  ground and is a post — which is the safe default, because a post costs no upkeep and cannot bankrupt
 *  someone for a word the GM chose. ⛔ Deliberately short: this is a tiebreaker, not a taxonomy. */
/** ⛔ WORDS THAT NAME SOMETHING THAT IS NOT A PLACE. Refused outright, never coerced — SNG-358, and Aevi's
 *  rule that a family is not a holding. ⚠️ This is the line between "the fiction called it a waystation"
 *  (a description of a place, kept) and "the fiction called it a household" (not a place at all). */
const NOT_A_HOLDING = ["household", "family", "kin", "person", "people", "company", "band", "retinue"];
const ENTERPRISE_WORDS = ["mine", "forge", "mill", "quarry", "workshop", "smithy", "kiln", "fishery", "farm", "works", "enterprise"];

/** ⚠️ ORDERED WORST TO BEST — the index IS the condition, so "better"/"worse" is arithmetic rather than a
 *  lookup table that some future caller gets backwards. */
export const CONDITIONS = ["failing", "strained", "holding", "thriving"];

const clampIdx = (i) => Math.max(0, Math.min(CONDITIONS.length - 1, i));

/** The model already answers `progress | stall | problem | done` for delegated work, and answering a
 *  second vocabulary well is harder than answering one. So the same four outcomes MOVE the condition
 *  rather than naming it: the narrator keeps the question it is good at, the engine owns the meaning. */
const OUTCOME_STEP = { progress: +1, done: +1, stall: 0, problem: -1 };

export function ensureHoldings(character) {
  if (character && !Array.isArray(character.holdings)) character.holdings = [];
  return character;
}

/** Take a holding into your keeping. Idempotent on id — re-claiming a place you already hold updates it
 *  rather than minting a second one. */
export function addHolding(character, { id, kind = "post", name = null, locationId = null, steward = null, obligation = null, day = null, fromAssignment = null, rename = false } = {}) {
  ensureHoldings(character);
  if (!id) return null;
  // ⚠️ AN UNKNOWN KIND IS A DESCRIPTION, NOT A REFUSAL. `post` and `enterprise` are the mechanical
  // dichotomy — one holds ground, the other produces — and the fiction will always have richer words:
  // a waystation, a forge, a relay, a shrine-house. ⛔ Dropping a claim because the GM said "waystation"
  // cost Erik the Whistling Woman Post three times over, silently. The word is KEPT as `describedAs` and
  // the record is filed under the kind it behaves like.
  const said = String(kind || "").toLowerCase();
  // ⛔ AND SOME WORDS ARE STILL REFUSED, because the refusal is about AUTHORITY rather than vocabulary:
  // SNG-358 — a household is not a holding, and "a family is not a holding" is Aevi's line. These name
  // something that is NOT A PLACE, and coercing one into a post would let the GM claim a family as ground.
  if (NOT_A_HOLDING.some(w => said.includes(w))) return null;
  const describedAs = HOLDING_KINDS.includes(said) ? null : (String(kind || "").trim() || null);
  if (!HOLDING_KINDS.includes(said)) kind = ENTERPRISE_WORDS.some(w => said.includes(w)) ? "enterprise" : "post";
  else kind = said;
  let h = character.holdings.find(x => x.id === id);
  if (!h) {
    // ⛔ THE LINK LIVES ON THE HOLDING, NOT THE ASSIGNMENT. The assignment is FINITE — it has a `done` —
    // and the holding is not. ⚠️ A field on the terminal record is lost exactly when the relationship
    // becomes interesting: the moment the work completes is the moment you want to know what it built.
    // ⛔ AND NOT A DERIVED JOIN on npcId + charge — that works today and breaks the first time a steward
    // is replaced, which is precisely the event SNG-355 exists to model.
    h = { id, kind, name: name || id, locationId, steward, obligation, condition: "holding", claimedDay: day, lastMovedWorldCount: null, history: [], ...(describedAs ? { describedAs } : {}), ...(fromAssignment ? { fromAssignment } : {}) };
    character.holdings.push(h);
  } else {
    // ⛔ Erik 2026-09-05: "Stillwater's Trouble was named such, but it reverted back to Raven's Home almost immediately." The
    // narrator re-claims a known hold every few turns with the name it sees in its own block, and this line took it. A name
    // is the player's; a re-claim keeps it unless the op says `rename`.
    if (name && (rename || !h.name)) h.name = name;
    if (describedAs && !h.describedAs) h.describedAs = describedAs;
    if (locationId) h.locationId = locationId;
    if (steward !== null) h.steward = steward;
    if (obligation) h.obligation = obligation;
    if (fromAssignment && !h.fromAssignment) h.fromAssignment = fromAssignment;
  }
  return h;
}

/** ⛔ AN UNSTEWARDED HOLDING CANNOT THRIVE. This is the failure state that makes a holding a claim on your
 *  attention rather than scenery: nobody is keeping it, so the best it can do is hold, and it drifts down.
 *  It is also what makes SNG-355's company work matter — a castellan who DEPARTS leaves a post behind. */
/** ⛔ SNG-356 · PRESENCE 14 AND 18 — STANDING KEEPS A PLACE YOU ARE NOT STANDING IN.
 *
 *  ⚠️ `effects` IS THE LIVE MILESTONE MAP (`ladder.milestoneEffects(...).live`), keyed by `kind` — not a
 *  rank and not a sub-attribute. The gate reads what the ladder AUTHORED, so Aevi can move the rank, or
 *  hang the same effect off a different sub, without touching this file.
 *
 *  `unstewardedFloor` (presence 14) — an unkept holding stops decaying. It still cannot THRIVE: nobody is
 *  there. ⚠️ SNG-355's company work stays load-bearing at 14 — a steward is still the only road up.
 *  `unstewardedCeiling` (presence 18) — the clamp lifts, and a place with no keeper can climb on the
 *  strength of the name alone. */
export function advanceHolding(holding, outcome, worldCount = null, note = null, effects = null) {
  if (!holding) return null;
  const step = OUTCOME_STEP[outcome];
  if (step === undefined) return holding;                    // unknown outcome — leave it rather than corrupt it
  // ⚠️ ONE STEP PER PASS, AND MY FIRST FORMULA TOOK TWO. It read
  //   `Math.min(step,0) - (step > 0 ? 0 : 1)`, which for an unkept holding turned a single `problem` into
  //   −2 — "holding" straight past "strained" to "failing" in one tick. A decline the player cannot see
  //   coming is not a consequence, it is a rug-pull; the whole point of four rungs is that it slides.
  const unstewarded = !holding.steward;
  // ⛔ PRESENCE 18 — the name climbs it. With `unstewardedCeiling` live, an unkept holding advances like
  // any other; the ceiling below lifts with it, or raising the floor would be the only visible effect.
  const mayClimb = !!effects?.unstewardedCeiling;
  const applied = (unstewarded && !mayClimb) ? Math.min(step, 0) : step;   // unkept never climbs; it only holds or slips
  let next = clampIdx(CONDITIONS.indexOf(holding.condition) + applied);
  // …and it can never sit above "holding" however well things go — nobody is there to make it thrive.
  // ⛔ PRESENCE 14 — THE FLOOR. An unkept holding cannot fall below `holding`; the name keeps it standing.
  // ⚠️ FLOOR FIRST, THEN CEILING, and the order matters: at 18 the ceiling is gone and the floor is all
  // that remains, so applying the ceiling afterwards would clamp a thriving place straight back down.
  if (unstewarded && effects?.unstewardedFloor) {
    next = Math.max(next, CONDITIONS.indexOf(effects.unstewardedFloor.condition || "holding"));
  }
  if (unstewarded && !mayClimb) next = Math.min(next, CONDITIONS.indexOf("holding"));
  // ⛔ THE KEEPER IS THE REASON IT DOES NOT FALL (PROPOSAL_delegate_tiers v2 §1, Erik: "floors not ceilings"). A kept
  // hold does not drop below its keeper's floor — a notable keeper holds a place at `holding` through a raid; a
  // riffraff keeper's floor is `strained`. The tick computes it from the keeper's tier and hands it in as an effect.
  if (!unstewarded && effects?.keeperFloor && CONDITIONS.includes(effects.keeperFloor)) next = Math.max(next, CONDITIONS.indexOf(effects.keeperFloor));
  const before = holding.condition;
  holding.condition = CONDITIONS[next];
  holding.lastMovedWorldCount = worldCount;
  // ⛔ CCODE-429: WHEN IT BECAME WHAT IT IS — a rung is earned by "a season survived at thriving" (SNG-628), and nothing kept the date
  if (before !== holding.condition) holding.conditionSince = worldCount;
  if (before !== holding.condition || note) {
    holding.history = [...(holding.history || []), { at: worldCount, from: before, to: holding.condition, note: note || null }].slice(-12);
  }
  return holding;
}

/** Did this change deserve telling? ⚠️ Only a CHANGE of condition is news — a holding that goes on holding
 *  is not an event, and reporting every quiet pass is how a player learns to skip the news (SNG-366). */
export function holdingNews(holding, before, effects = null) {
  if (!holding || holding.condition === before) return null;
  const worse = CONDITIONS.indexOf(holding.condition) < CONDITIONS.indexOf(before);
  const where = holding.name || holding.id;
  // ⚠️ AEVI: "— it has no keeper" and "nobody is keeping it" READ WRONG for a place prospering in the
  // player's name. At presence 18 an unkept holding can thrive, and the news would still be calling it
  // abandoned. ⛔ The absence of a steward stops being the story once standing is doing the keeping.
  const namedKeeps = !!effects?.unstewardedCeiling;
  const unkept = !holding.steward && !namedKeeps;
  if (holding.condition === "failing") return `${where} is failing${unkept ? " — nobody is keeping it" : ""}.`;
  if (worse) return `${where} has slipped to ${holding.condition}${unkept ? " — it has no keeper" : ""}.`;
  // ✅ AND THE THING THAT IS NEW: a place with no keeper CLIMBING, on the name alone.
  if (!holding.steward && namedKeeps) return `${where} is ${holding.condition} — kept by your name, not your presence.`;
  return `${where} is ${holding.condition} again.`;
}

/** The GM's view: what you hold, who keeps it, and how it fares. */
/** ⛔ SNG-356 · PRESENCE 20 — THE OBLIGATION INVERTS. `— owes: X` becomes `— X draws standing from your
 *  holding of it`. ⚠️ NARRATIVE, NOT NUMERIC: nothing is discharged mechanically and no cost is removed.
 *  What changes is who is beholden, which is the whole of "the name is a power in the world". */
export function holdingsForGM(character, effects = null, { hereId = null, nameOf = null, cfg = null, items = null, sayArmory = null } = {}) {
  // ⛔ SPEC_holding_attributes — the narrator is told when the character is STANDING IN a place they hold, and each
  // holding arrives as its sentence. A messenger from the post is one thing; being at the post is another.
  const here = new Set(holdingsAt(character, hereId).map(h => h.id));
  ensureHoldings(character);
  if (!character.holdings.length) return null;
  // ⛔ CCODE-429: and each hold's ROOM, so a feature is never narrated into a hold that has none
  const roomSaid = (h) => { const r = cfg ? roomOf(h, cfg) : null;
    return r ? ` — ${a1(r.rung)} ${r.rung}${r.frame ? ` on ${r.frame}` : ""}, ${r.used} of ${r.slots} rooms${r.full ? ", FULL: a build here is refused" : ""}` : ""; };
  return character.holdings.map(h =>
    `- ${h.name} (${h.kind}, ${h.condition}${h.steward ? `, kept by ${h.steward} (${delegateScope(character, h.steward) === "charge" ? "in charge" : "keeping"}${character?.npcRegistry?.[h.steward]?.vouchedBy ? `, vouched by ${character.npcRegistry[h.steward].vouchedBy}` : ""})` : (effects?.unstewardedCeiling ? ", kept by your name" : ", UNKEPT")})${here.has(h.id) ? " — YOU ARE STANDING IN IT" : ""}${storeTotal(h) > 0 ? ` · store: ${Object.entries(h.store).filter(([, n]) => n > 0).map(([g, n]) => `${n} ${g}`).join(", ")}` : ""}${h.arrears ? ` · in arrears ${h.arrears}` : ""}${(h.crew || []).length ? ` · hands: ${h.crew.map(id => nameOf ? nameOf(id) : id).join(", ")}` : ""}${(h.garrison || []).length ? ` · guarded by ${h.garrison.map(id => nameOf ? nameOf(id) : id).join(", ")}` : ""}${(h.improvements || []).length ? ` · improved by ${h.improvements.map(i => i.name || i.abilityId).join(", ")}` : ""}${(h.features || []).length ? ` · has ${h.features.map(f => f.name || f.kind).join(", ")}` : ""}${h.watches ? ` · watches over ${(character?.holdings || []).find(o => o && o.id === h.watches)?.name || h.watches}` : ""} · ${holdingSentence(h, { nameOf })}`
    + (h.obligation
      ? (effects?.obligationDischarged
        ? ` — ${h.obligation}: they draw standing from your holding of it, not the reverse`
        : ` — owes: ${h.obligation}`)
      : "")
    + roomSaid(h)
    + vaultSaid(h, items)   // ⛔ CCODE-444: what its vault keeps, and whether each well or sink is on
    + (typeof sayArmory === "function" ? sayArmory(h) : "")   // ⛔ CCODE-445: its armory and its forge's order — injected, so no import cycle
  ).join("\n");
}

/** ⛔ CCODE-430 — SNG-627 · A FEATURE'S PROPERTY, the thing the engine reads (the name is what the player reads): `defence`, `sense`,
 *  `housing`, `training`, `mounts`… Aevi authored one on every kind (`holdFeatures._properties_20260918`); nothing read it. Pure. */
export function featureProperty(feature, cfg = null) {
  return featureDef(feature?.kind, cfg)?.property || null;
}

/** ⛔ CCODE-430 — WHERE A BAND CAN BE RAISED CHEAPER: a hold you have at this place with a standing `training` feature (a muster yard, a
 *  drill ground). Erik: "the muster yard enable training and a place to raise troops to, perhaps at less cost." A yard still being built
 *  trains nobody. → { hold, feature } or null. Pure. */
export function trainingAt(character, locationId, cfg = null) { return propertyAt(character, locationId, "training", cfg); }

/** ⛔ CCODE-432 — THE ONE QUESTION EVERY PROPERTY HOOK ASKS: a hold of yours at this place with a STANDING feature of this property — a yard
 *  for `training`, a stable (or a boat-house, a lizard den, a corvid loft) for `mounts`. One being built does nothing yet. → { hold, feature }
 *  or null. Pure. */
export function propertyAt(character, locationId, property, cfg = null) {
  if (!locationId || !property) return null;
  for (const h of holdingsAt(character, locationId)) {
    const f = featuresOf(h).find(x => featureProperty(x, cfg) === property);
    if (f) return { hold: h, feature: f };
  }
  return null;
}

/** ⛔ CCODE-434 (SNG-627 `healing`; Aevi: "somebody hurt can be brought here and get better") — WHERE YOU KEEP AN INFIRMARY. Pure. */
export function healingAt(character, locationId, cfg = null) { return propertyAt(character, locationId, "healing", cfg); }

/** ⛔ CCODE-435 — DOES THIS RECORD HOUSE A BAND? Aevi's barracks: "quarters are for the people who work the hold, barracks are for the
 *  people it can send." ⚠️ THE TAG CANNOT SAY SO (Erik 2026-09-18: "the tag is what the engine reads"): `property: "housing"` is carried by
 *  quarters, a longhouse, a keeper's hut, deck space and the barracks alike, and `residents: true` by four of them — reading that gave Silas
 *  eighty band beds from keepers' huts and a longhouse, and he has no barracks. The WHO lives only in the barracks' own words. So a record
 *  that authors `bandBeds` (the field the engine reads, on any kind — Aevi's to author) houses a band; until one does, ⚠️ the stand-in
 *  names the one record that says "where a band is housed", and its variants. `typeof`, not `Number()`: an absent dial is not a value. */
function housesABand(def) { return !!def && (typeof def.bandBeds === "number" || def.kind === "barracks" || def.variantOf === "barracks"); }

/** ⛔ CCODE-435 — THE BEDS A FEATURE GIVES A BAND: its authored `bandBeds`, else `barracksBeds` — ⚠️ UNAUTHORED, twenty stand in: a band,
 *  as `raiseBand` raises one. Pure. */
export function bandBedsOf(feature, cfg = null, { martial = {} } = {}) {
  const def = featureDef(feature?.kind, cfg);
  if (!housesABand(def)) return 0;
  const each = typeof def.bandBeds === "number" ? def.bandBeds : Number(martial.barracksBeds ?? 20);
  return Math.max(0, Number(each) || 0) * Math.max(1, Number(feature.count) || 1);
}

/** ⛔ CCODE-435 (SNG-627 `housing`) — WHERE A BAND'S HANDS SLEEP, AND WHAT IT COSTS WHEN THEY HAVE NOWHERE. Erik: "Barracks house troops."
 *  ⛑ Hands raised at a hold of yours LIVE there, up to what it can feed — the SAME bound the muster keeps (`handsCap` less its crew;
 *  CCODE-404: "soldiers and workers eat the same bread"). Hands with NO home hold — recruits a job brought in (`from: "job"`), a band the
 *  fiction raised (the GM's `raise` names no place), a hold since lost — and a hold's overflow are housed in your barracks, and beyond them
 *  are QUARTERED, at `quarterPerHead` a head a pass — ⚠️ UNAUTHORED, one crystal stands in. A head that never said where it was raised was
 *  raised where its band was (`band.from`). ⚠️ Not counted: a unit called into the field (it camps where it stands, and its call was paid),
 *  hands out on a job (they are the job's), and the named, who have lives of their own. → { homeless, beds, quartered, perHead, cost }. Pure. */
export function quarteringOf(character, cfg = null, { martial = {} } = {}) {
  const holdOf = new Map();   // a hold's id, or the place it stands, → the hold
  for (const h of character?.holdings || []) if (h) { holdOf.set(String(h.id), h); if (h.locationId && !holdOf.has(String(h.locationId))) holdOf.set(String(h.locationId), h); }
  const atHold = new Map();
  let homeless = 0;
  for (const b of character?.bands || []) {
    if (!b || b.called) continue;
    for (const c of contingentsOf(b)) {
      if (c.npcId || !(c.n > 0)) continue;
      const home = holdOf.get(String(c.from || b.from || ""));
      if (home) atHold.set(home, (atHold.get(home) || 0) + c.n); else homeless += c.n;
    }
  }
  for (const [h, n] of atHold) homeless += Math.max(0, n - Math.max(0, handsCap(h, cfg) - (Array.isArray(h.crew) ? h.crew.length : 0)));
  let beds = 0;
  for (const h of character?.holdings || []) for (const f of featuresOf(h)) beds += bandBedsOf(f, cfg, { martial });
  const quartered = Math.max(0, homeless - beds);
  const perHead = Math.max(0, Number(martial.quarterPerHead ?? 1) || 0);
  return { homeless, beds, quartered, perHead, cost: quartered * perHead };
}

/** ⛔ CCODE-435 — THE QUARTERING, PAID EACH PASS through the purse's one door, on its own three-day counter (`worldState.quarteredAtCount`).
 *  A pass nobody can pay is SAID, and nothing is invented about what unpaid soldiers do. Mutates; → the lines to say. */
export function chargeQuartering(character, { cfg = null, martial = {}, worldCount = null, regionId = null, economy = null, everyHours = 72 } = {}) {
  const ws = character?.worldState;
  if (!ws || !Number.isFinite(Number(worldCount))) return [];
  const last = Number(ws.quarteredAtCount);
  if (Number.isFinite(last) && Number(worldCount) - last < everyHours) return [];
  ws.quarteredAtCount = Number(worldCount);
  const q = quarteringOf(character, cfg, { martial });
  if (!q.cost) return [];
  // ⛔ CCODE-437: paid where you are, in that place's money — its own first, else what it takes at its worse rate
  const r = payAt(character, q.cost, regionId, economy);
  const why = q.beds ? "found no bed in your barracks" : "have no barracks to sleep in";
  return [r?.ok
    ? `${q.quartered} of your hands ${why} and are quartered — ${saidPaid(r)} this pass.`
    : `${q.quartered} of your hands ${why} and are quartered, and this pass's ${priceHere(q.cost, regionId, economy).label} could not be paid.`];
}

/** ⛔ CCODE-432 (SNG-627; Erik: "Stables can shorten journeys but can also house the mounts for cavalry") — WHERE YOU KEEP MOUNTS. Pure. */
export function mountsAt(character, locationId, cfg = null) { return propertyAt(character, locationId, "mounts", cfg); }

/** ⛔ CCODE-429 — SNG-628 / SNG-630 · A HOLD HAS ROOM, AND IT IS THE GROWTH AXIS THE HOLD LAYER DID NOT HAVE. Erik: "sometimes there's
 *  just not the room." Aevi's ladder (`holdStore.slots.ladder`: post 2 … stronghold 32) and frames (`slots.frames`: hull 3 · legs 2 · lift 4
 *  · grown 5 · borne 6).
 *  ⛑ A ROOTED hold's room is its RUNG — the one it has been named (`rung`), or the SMALLEST that fits what it already has, whichever is
 *  larger. "Read the other way it is a keep, and it fits": Stillwater's Trouble, nineteen features on a `post`, is a keep. ⚠️ So the
 *  stored rung only moves on a promotion; a build cannot raise it, because a build is refused when the room is full.
 *  ⛑ A MOVING hold's room is the LESSER of its rung and its FRAME ("a stronghold on legs is mostly a stronghold that had to leave things
 *  behind"), and a frame is raised by engineering, not by growth (`frameRaised`). → null when no ladder is authored (today's behaviour). Pure. */
export function roomOf(holding, cfg = null) {
  const S = cfg?.slots || null;
  const ladder = Array.isArray(S?.ladder) ? S.ladder.filter(r => r && r.kind && Number.isFinite(Number(r.slots))) : [];
  if (!ladder.length) return null;
  const used = allFeatures(holding).reduce((a, f) => a + Math.max(1, Number(f.count) || 1), 0);
  const stored = ladder.findIndex(r => r.kind === holding?.rung);
  let fits = ladder.findIndex(r => Number(r.slots) >= used);
  if (fits < 0) fits = ladder.length - 1;
  const i = Math.max(stored, fits);
  // ✅ SNG-666 §2.1 — AND GROUND THE HOLD HAS CLEARED ADDS TO ITS RUNG'S ROOM. Without this the clearing job finishes, the
  // spot is recorded, and `roomOf` still says the hold is full — a feature that runs to completion and changes nothing.
  const rungSlots = Number(ladder[i].slots) + Math.max(0, Number(holding?.spotsCleared) || 0);
  const c = carriageOf(holding);
  const frames = S?.frames?.kinds || {};
  // ✅ ONE DEFINITION (CCODE item 9): this line existed here and again inside `canBuildOn`'s new reader, and two copies of
  // "which frame is this" is the defect I have repaired five times this month. `frameOf` is the copy that stayed.
  const frame = frameOf(holding, frames);
  const frameSlots = frame ? Math.max(0, Number(frames[frame].slots) || 0) + Math.max(0, Number(holding?.frameRaised) || 0) : null;
  const slots = frameSlots != null ? Math.min(rungSlots, frameSlots) : rungSlots;
  const up = ladder[i + 1] || null;
  const gain = up ? Math.min(Number(up.slots), frameSlots ?? Infinity) - slots : 0;
  return { rung: ladder[i].kind, rungIndex: i, rungSlots, what: ladder[i].what || null, frame, frameSlots, raisedBy: frame ? frames[frame].raisedBy || null : null,
    // ⚠️ AN EQUAL FRAME BINDS TOO — ⚑ the Standing Annex is a post (2) on legs (2), and a new rung would add nothing: its growth is the legs
    slots, used, free: Math.max(0, slots - used), full: used >= slots, boundBy: frameSlots != null && frameSlots <= rungSlots ? "frame" : "rung",
    next: up ? { rung: up.kind, slots: Number(up.slots), more: Math.max(0, gain) } : null };
}
const a1 = (w) => (/^[aeiou]/i.test(String(w || "")) ? "an" : "a");

/** ⛔ THE REFUSAL IS THE FEATURE, AND IT NAMES BOTH WAYS OUT (Aevi: "'no room' is a dead end; 'no room — this is a hamlet, and a village
 *  has four more' is a goal"): what would have to go, and what the hold would have to become — or, for a hold its frame binds, what would
 *  have to be built into the frame. Pure. */
export function roomRefusal(holding, room) {
  const name = holding?.name || "this hold";
  // a feature's NAME in a list, not its description — "a relay station — the network's node" is a relay station
  const standing = allFeatures(holding).filter(f => !f.building).map(f => String(f.name || f.kind).split(" — ")[0]);
  const some = standing.length ? ` (${standing.slice(-3).join(", ")}${standing.length > 3 ? "…" : ""})` : "";
  const become = room.boundBy === "frame"
    ? `or its ${room.frame} would have to carry more — ${room.raisedBy || "somebody would have to build it bigger"}`
    : room.next && room.next.more > 0
      ? `or it would have to become ${a1(room.next.rung)} ${room.next.rung}, which has ${room.next.more} more`
      : "and it is as large as a hold can grow";
  const taken = room.slots === 1 ? "its one room is taken" : room.slots === 2 ? "both its rooms are taken" : `all ${room.slots} of its rooms are taken`;
  return `No room at ${name}: it is ${a1(room.rung)} ${room.rung}${room.frame ? ` on ${room.frame}` : ""}, and ${taken}. Something standing there would have to come down${some}, ${become}.`;
}

/** ⛔ A HOLD THAT HAS FILLED ITS ROOM AND EARNED THE NEXT RUNG IS OFFERED IT — never promoted by itself. Aevi: "a player naming their own
 *  village a town is a beat, and it is theirs." Earned, not bought: full, THRIVING, and thriving for a season (`seasonHours`). ⚠️ A missing
 *  `conditionSince` is "we do not know", not "never": the holds in play before the stamp have thrived as far back as their records go.
 *  ⚠️ And never when the FRAME binds — a longship grows by building the hull, and a new rung would add no room. → { from, to, more } or null. Pure. */
export function promotionOffer(holding, cfg = null, { worldCount = null, seasonHours = 36 * 24 } = {}) {
  const room = roomOf(holding, cfg);
  if (!room || !room.full || !room.next || room.next.more <= 0 || room.boundBy === "frame") return null;
  if (holding?.condition !== "thriving") return null;
  const since = Number(holding?.conditionSince);
  if (Number.isFinite(since) && Number.isFinite(Number(worldCount)) && Number(worldCount) - since < Math.max(0, Number(seasonHours) || 0)) return null;
  return { from: room.rung, to: room.next.rung, more: room.next.more };
}

/** The player's answer to the offer: the hold IS the next rung now, and has its room. */
export function promoteHolding(character, id, cfg = null, { worldCount = null, seasonHours = 36 * 24 } = {}) {
  const h = (character?.holdings || []).find(x => x && x.id === id);
  if (!h) return { ok: false, why: "no such holding" };
  const o = promotionOffer(h, cfg, { worldCount, seasonHours });
  if (!o) return { ok: false, why: `${h.name || "It"} is not ready to grow — a hold grows when it has filled its room and thrived for a season` };
  h.rung = o.to;
  h.history = [...(h.history || []), { at: worldCount, from: h.condition, to: h.condition, note: `became ${a1(o.to)} ${o.to}` }].slice(-12);
  queueHoldingEvent(character, `${h.name || h.id} is ${a1(o.to)} ${o.to} now — ${o.more} more ${o.more === 1 ? "room" : "rooms"}.`);
  return { ok: true, rung: o.to, more: o.more };
}

/** ⚠️ A DEPARTED STEWARD LEAVES THE POST BEHIND. SNG-355 made departure a status rather than a deletion,
 *  which is exactly what lets this be expressible: the holding remembers who kept it and knows they are
 *  gone. Returns the holdings whose keeper has left. */
export function unstewardedHoldings(character, activeIds = [], { registry = null, company = null } = {}) {
  ensureHoldings(character);
  const active = new Set(activeIds);
  return character.holdings.filter(h => h.steward && !active.has(h.steward) && keeperGone(character, h.steward, { registry, company }));
}

/** ⛔ ERIK 2026-09-05 (Silas's save): both accepted holds lost their keepers on the tick's FIRST pass. The rule was "not in
 *  the active company" — but a steward is a DELEGATE who stays at the hold; they are never in the company. Fendt and
 *  Cassiel Ord were wiped for being exactly what a keeper is. A keeper is gone only when they are gone: the registry says
 *  dead or departed, or they were a companion who LEFT (SNG-355 made departure a status — that is the case this rule was
 *  written for). Absent both records the keeper stays; the tick has no grounds to fire them. */
export function keeperGone(character, stewardId, { registry = null, company = null } = {}) {
  if (!stewardId) return false;
  const reg = registry || character?.npcRegistry || {};
  const status = String(reg?.[stewardId]?.status || "").toLowerCase();
  if (status === "dead" || status === "departed") return true;
  // ⛔ CCODE-514 (ERIK, IN PLAY): "the Standing Annex KEEPS LOSING ITS KEEPER!" This read
  // `if (member && member.leftDay) return true`, and that is the 2026-09-05 mistake one step smaller.
  // ⚠️ MEASURED on Loki's save: Halvex Coil is `status: "active"`, statusNote "At Loki's side", and his
  // company entry says `leftDay: 83`. The two records disagree, and the tick trusted the one that means
  // "stopped travelling with me" — firing him every pass, with "Halvex Coil appointed keeper" twice in the
  // Annex's last eight history lines because Erik kept putting him back.
  // ⛑ APPOINTING SOMEONE KEEPER IS A REASON THEY STOP TRAVELLING WITH YOU. A castellan stays at the castle
  // while you walk away; reading that as desertion fires the person for doing the job.
  // ⚠️ GONE IS STILL GONE: `status` dead or departed above, which the GM sets through npcUpdates when someone
  // genuinely walks away — that is the SNG-355 case this rule was written for, and it is untouched.
  return false;
}

/* ═══ SPEC_holding_release_transfer — THE ONE-WAY DOOR GETS TWO EXITS, AND THEY ARE NOT THE SAME EXIT ═══
 *
 * ⛔ RELEASE EXISTED AS A BARE FILTER IN app.js (`character.holdings = holdings.filter(x => x.id !== id)`), reachable
 * by the GM through `holdingOps`, and it was the undo button §3 of the spec warns about: the obligation vanished, the
 * steward was silently un-charged, nothing was said. ⚠️ The place always persists; what changes is who answers for it.
 *
 *   release  — you walk away. The obligation stays with you, UNPAID. The steward is released. Recorded, and said once.
 *   transfer — someone else takes it up. The obligation goes WITH it. The steward may stay (assignments key on
 *              npcId::charge and never name the holder, so nothing breaks if they do).
 *
 * ⛔ THE STANDING COST IS NOT DECIDED HERE. §R2.3 left “standing, or a payable debt?” as Erik's; the record carries
 * `reason` and `obligationUnpaid` so whichever instrument he chooses has something to read. Neither exit is a
 * celebration (DESIGN_celebrations §3): they queue ONE line for the world-tick news, announced once. */

/** Queue a line the tick will say once. ⚠️ PERSISTED ON THE CHARACTER, not returned — a turn's apply-step has no
 *  news channel of its own, and the tick already owns “once, ever” for holding offers. */
/** ⛔ CCODE-404: EXPORTED, because it now has a second caller. Raising hands at a hold and somebody joining a unit are both "a line
 *  the tick says once", and `import_integrity` was right to refuse app.js calling a private helper as if it were global. */
export function queueHoldingEvent(character, text) {
  character.holdingEvents = [...(character.holdingEvents || []), { text, announced: false }];
}

/** The tick's read: every queued line not yet said, marked said. Returns the texts. */
export function takeHoldingEvents(character) {
  const ev = (character?.holdingEvents || []).filter(e => e && !e.announced);
  for (const e of ev) e.announced = true;
  return ev.map(e => e.text);
}

/** You walk away. Returns the moved record, or null when nothing by that id is held. */
export function releaseHolding(character, id, { reason = null, day = null, worldCount = null } = {}) {
  ensureHoldings(character);
  const i = character.holdings.findIndex(h => h && h.id === id);
  if (i < 0) return null;
  const [h] = character.holdings.splice(i, 1);
  const rec = { ...h, formerHolder: character.id || null, releasedDay: day, releasedAt: worldCount, reason: reason || null,
    // ⛔ WHAT YOU OWED IS STILL OWED. Walking away does not pay it; the record says so until something does.
    obligationUnpaid: !!h.obligation, stewardReleased: h.steward || null,
    // ✅ Q8: the store goes with the place — forfeited on release, recorded so the loss is a fact and not a mystery
    storeForfeited: h.store && Object.keys(h.store).length ? { ...h.store } : null,
    history: [...(h.history || []), { at: worldCount, from: h.condition, to: h.condition, note: `released${reason ? ` — ${reason}` : ""}` }].slice(-12) };
  character.formerHoldings = [...(character.formerHoldings || []), rec];
  // ✅ Q5-B: what it owed is now a DEBT with a holder — the steward who kept it is the person who remembers. With no
  // steward it is recorded unheld (nobody to escalate it); the GM may name a holder by `debtOps`.
  if (h.obligation) recordDebt(character, { holderId: h.obligationHolder || h.steward || null, kind: "abandoned-holding", amount: null,
    reason: `${h.name || h.id} — ${h.obligation}`, day, holdingId: h.id });
  queueHoldingEvent(character, `You have given up ${h.name || h.id}${h.obligation ? " — what it owed is still owed" : ""}${h.steward ? `, and ${h.steward} is released from keeping it` : ""}.`);
  return rec;
}

/** Someone else takes it up. `toEntity` is an npcId today (§R2.5: a community can be named in `toName` and is a
 *  narrative record — nothing in the world model can hold property yet). Returns the moved record, or null. */
export function transferHolding(character, id, { toEntity = null, toName = null, day = null, worldCount = null } = {}) {
  ensureHoldings(character);
  if (!toEntity) return null;
  const i = character.holdings.findIndex(h => h && h.id === id);
  if (i < 0) return null;
  const [h] = character.holdings.splice(i, 1);
  const rec = { ...h, formerHolder: character.id || null, transferredTo: toEntity, transferredToName: toName || null,
    transferredDay: day, transferredAt: worldCount,
    // ✅ THE OBLIGATION GOES WITH IT — that is the whole difference from release, and why a player would prefer it.
    obligationUnpaid: false, stewardStays: !!h.steward,
    storeCarried: !!(h.store && Object.keys(h.store).length),   // ✅ Q8: the store goes with the place
    history: [...(h.history || []), { at: worldCount, from: h.condition, to: h.condition, note: `handed to ${toName || toEntity}` }].slice(-12) };
  character.formerHoldings = [...(character.formerHoldings || []), rec];
  queueHoldingEvent(character, `${h.name || h.id} is ${toName || toEntity}'s to keep now${h.obligation ? ", and what it owes goes with it" : ""}.`);
  return rec;
}

/* ═══ SPEC_holding_attributes — A HOLDING IS A MODIFIER ON A PLACE, AND THIS IS THE JOIN ═══
 *
 * ⛔ EVERY DELTA THE SPEC LISTS ALREADY EXISTS ON LOCATIONS (`substrateSource`, `dangerLevel`, `waygate`, `learnedAt`) and
 * every reader it names exists — and NONE of them can ask whether a holding sits on the place. That was the whole gap.
 * `holdingsAt` is the join. `provides` and `upkeep` are READ here before anyone authors them (reader before field):
 * a holding may carry `provides: […]` (strings from the spec's families — "worked timber", "safe harbor", "a forge") and
 * `upkeep: […]` ("a steward's wage"); with neither, the sentence is condition and keeper alone. ⚠️ NO MAGNITUDES:
 * how many kinds a hold may carry, how much, and what each costs is pass two (RULINGS OWED Q14). Nothing here
 * changes a number; it makes a holding LEGIBLE at the place it sits, which is what pass two lands on. */

/** The holdings that sit on a place. Empty for a place you hold nothing at, and for no location. */
export function holdingsAt(character, locationId) {
  if (!locationId) return [];
  ensureHoldings(character);
  return character.holdings.filter(h => h && h.locationId === locationId);
}

/** ⛔ ERIK'S HARD CONSTRAINT: a hold must be reportable in a SENTENCE. “The mine is running; the watchtower is eating it.”
 *  Built from what the record actually carries — condition, keeper, and (when authored) what it provides and what it eats. */
/** ⚑ SPEC_holdings_screen §3/§4 — THE FACTS A PLAYER SEES, the same on the list and in the popup. Everything the GM's
 *  own line already carries (holdingsForGM), player-safe: hands and guard by name, what it has, what it holds, what it
 *  owes, what it watches. Empty when there is nothing to say — a bare hold is not padded. PURE. */
export function holdingFactsLine(h, { nameOf = null, holdings = [] } = {}) {
  if (!h) return "";
  const nm = (id) => (nameOf ? nameOf(id) : null) || id;
  const parts = [];
  if ((h.crew || []).length) parts.push(`hands: ${h.crew.map(nm).join(", ")}`);
  if ((h.garrison || []).length) parts.push(`guarded by ${h.garrison.map(nm).join(", ")}`);
  if ((h.features || []).length) parts.push(`has ${h.features.map(f => `${f.name || f.kind}${featureLevel(f) > 1 ? ` (level ${featureLevel(f)})` : ""}`).join(", ")}`);   // CCODE-452
  const store = Object.entries(h.store || {}).filter(([, n]) => Number(n) > 0);
  if (store.length) parts.push(`store: ${store.map(([g, n]) => `${n} ${String(g).replace(/_/g, " ")}`).join(", ")}`);
  if (Number(h.arrears) > 0) parts.push(`in arrears ${h.arrears}`);
  if (h.watches) parts.push(`watches over ${(holdings || []).find(o => o && o.id === h.watches)?.name || h.watches}`);
  return parts.join(" · ");
}

export function holdingSentence(h, { nameOf = null } = {}) {
  if (!h) return "";
  const name = h.name || h.id;
  const state = h.condition === "thriving" ? "is thriving" : h.condition === "holding" ? "is running"
    : h.condition === "strained" ? "is strained" : h.condition === "failing" ? "is failing" : "stands";
  const keeper = h.steward ? ` under ${nameOf ? nameOf(h.steward) : h.steward}` : " with nobody keeping it";
  const gives = Array.isArray(h.provides) && h.provides.length ? `; it provides ${h.provides.join(", ")}` : "";
  const eats = Array.isArray(h.upkeep) && h.upkeep.length ? `; it eats ${h.upkeep.join(", ")}` : "";
  return `${name} ${state}${keeper}${gives}${eats}.`;
}

/* ═══ Q5-B — A DEBT IS HELD BY A PERSON, AND THEY DECIDE (SPEC_debts_and_reception · Erik: option B, a PAYABLE debt) ═══
 * `worldState.debts[holderId]` — keyed by who is OWED, a named NPC. `releaseHolding` writes one when an obligation is walked
 * away from (held by the steward who kept it — the person who remembers); the GM records one by `debtOps`. Escalation
 * is the HOLDER's choice (`advanceDebts`): only a holder whose `reactsToReputation` carries a debtor-shaped tag acts, one
 * step per `escalateAfterDays` — the Kestrel writes it in the ledger; Ceriad shelters you anyway and thinks less of you.
 * "Nothing happens and they remember" is a legitimate outcome. It clears three ways, like `unavenged`: paid, a deed the GM
 * says outweighs it, or the holder gone. ⛔ NEVER coin — a fixed supply cannot be minted by settling. */
export function ensureDebts(character) {
  if (!character) return {};
  if (!character.worldState || typeof character.worldState !== "object") character.worldState = {};
  if (!character.worldState.debts || typeof character.worldState.debts !== "object") character.worldState.debts = {};
  return character.worldState.debts;
}

export function recordDebt(character, { holderId = null, kind = "unpaid-price", amount = null, currency = "crystal", reason = null, day = null, communityId = null, holdingId = null, regionId = null } = {}) {
  const debts = ensureDebts(character);
  if (!kind) return null;
  const cur = String(currency || "crystal");
  if (cur === "coin") return null;
  const key = holderId || (holdingId ? `unheld:${holdingId}` : null);
  if (!key) return null;
  const prev = debts[key] || null;
  const amt = amount === null || amount === undefined ? null : Number(amount);
  const nextAmount = amt !== null && Number.isFinite(amt)
    ? (prev && Number.isFinite(prev.amount) ? prev.amount + amt : amt)
    : (prev?.amount ?? null);
  const rec = {
    kind, amount: nextAmount, currency: cur, ...(cur === "scrip" ? { regionId: regionId || prev?.regionId || null } : {}), reason: reason || prev?.reason || null,
    sinceDay: prev?.sinceDay ?? day ?? null, heldBy: holderId || null,
    communityId: communityId || prev?.communityId || null, holdingId: holdingId || prev?.holdingId || null,
    escalation: prev?.escalation || 0, lastMovedDay: prev?.lastMovedDay ?? day ?? null,
    history: [...(prev?.history || []), { day: day ?? null, note: `${prev ? "added to" : "owed"}: ${kind}${reason ? ` — ${reason}` : ""}` }].slice(-12),
  };
  debts[key] = rec;
  return rec;
}

export function settleDebt(character, key, { how = "paid", day = null, why = null } = {}) {
  const debts = ensureDebts(character);
  const rec = debts[key];
  if (!rec) return null;
  delete debts[key];
  return { ...rec, settled: how, settledDay: day ?? null, why: why || null };
}

/** ⛔ CCODE-821 (Aevi's F222): what was promised in money, put among the debts, once. `list`: from tocome.js `moneyPromised`. One the GM recorded itself this beat, or that stands already for the same sum, is only tied to its promise: a debt is never counted twice. Changes the character. */
export function oweWhatWasPromised(character, list = [], { sent = [], day = null, regionId = null, economy = null } = {}) {
  const out = [];
  for (const p of list) {
    const own = moneyHere(regionId, economy).pays, cur = p.currency && p.currency !== "coin" ? p.currency : own.currency, had = character?.worldState?.debts?.[p.holderId];
    if (p.was) {   // the terms changed: the debt moves by the difference, so what has been paid of it stays paid
      const by = p.was.currency === cur ? Math.round((p.amount - p.was.amount) * 100) / 100 : 0; p.entry.owed = { to: p.holderId, amount: p.amount, currency: cur };
      if (had && had.currency === cur && by) { if (had.amount + by > 0) had.amount = Math.round((had.amount + by) * 100) / 100; else settleDebt(character, p.holderId, { how: "deed", day }); } else if (!had && by > 0) out.push(recordDebt(character, { holderId: p.holderId, kind: "unpaid-price", amount: by, currency: cur, reason: p.reason, day, regionId }));
      continue;
    }
    const known = (Array.isArray(sent) ? sent : []).some(o => /^record$/i.test(o?.op || "") && (o.holderId || o.npcId) === p.holderId) || (had && Number(had.amount) === p.amount && had.currency === cur);
    const r = known ? had || null : recordDebt(character, { holderId: p.holderId, kind: "unpaid-price", amount: p.amount, currency: cur, reason: p.reason, day, regionId });
    if (r || known) { p.entry.owed = { to: p.holderId, amount: p.amount, currency: cur }; if (!known) out.push(r); }
  }
  return out;
}
/** …and a sum paid to somebody it was owed to comes off the debt. `paid`: [{to: id, amount, currency}]. Only in the money it is owed in. Changes the character; returns the debts that are done. */
export function payOff(character, paid = [], { day = null } = {}) {
  const done = [];
  for (const p of paid) {
    const d = character?.worldState?.debts?.[p.to]; if (!d || !(Number(d.amount) > 0) || d.currency !== p.currency || d.owedTo || d.mapKey || !(p.amount > 0)) continue;
    if (p.amount + 0.005 >= d.amount) done.push(settleDebt(character, p.to, { how: "paid", day }));
    else { d.amount = Math.round((d.amount - p.amount) * 100) / 100; d.history = [...(d.history || []), { day: day ?? null, note: `paid ${p.amount} of it` }].slice(-12); }
  }
  return done;
}

/** Does THIS community refuse you? An escalation-2 debt held by one of its people. The GM block reads it; `canSpendHere`
 *  is scrip-shaped and a community is not a Reach, so the refusal is narrated rather than enforced at the purse. */
export function debtRefusalAt(character, communityId) {
  if (!communityId) return null;
  for (const [key, d] of Object.entries(character?.worldState?.debts || {})) {
    if (d && d.communityId === communityId && (d.escalation || 0) >= 2) return { key, holder: d.heldBy, why: d.reason || d.kind };
  }
  return null;
}

/** The tick's pass. Pure over its inputs except the escalation it writes; returns the news it made. */
export function advanceDebts(character, { npcs = {}, cfg = null, day = null } = {}) {
  const debts = character?.worldState?.debts;
  const news = []; let moved = 0;
  if (!debts || !cfg) return { news, moved };
  const tags = new Set((cfg.escalatingTags || ["debtor"]).map(String));
  const after = Number(cfg.escalateAfterDays) || 30;
  const max = Number.isFinite(Number(cfg.maxEscalation)) ? Number(cfg.maxEscalation) : 2;
  const gone = new Set(["dead", "departed"]);
  for (const [key, d] of Object.entries(debts)) {
    if (!d || !d.heldBy) continue;                                  // nobody remembers it — it sits
    const reg = character?.npcRegistry?.[d.heldBy] || null;
    const def = npcs?.[d.heldBy] || null;
    const name = reg?.name || def?.name || d.heldBy;
    if (!d.communityId && def?.communityId) d.communityId = def.communityId;
    if (reg && gone.has(String(reg.status || ""))) {
      delete debts[key]; moved++;
      news.push(`${name} is gone, and what you owed them went with them.`);
      continue;
    }
    const react = def?.reactsToReputation || reg?.reactsToReputation || {};
    // ✅ SNG-679 R3: *"this holder always acts: damages are not a matter of temperament"*
    if (!d.alwaysActs && !Object.keys(react).some(k => tags.has(String(k)))) continue;   // they remember; they do not act
    if ((d.escalation || 0) >= max) continue;
    if (day === null || day === undefined) continue;
    if (day - (d.lastMovedDay ?? d.sinceDay ?? day) < after) continue;
    d.escalation = (d.escalation || 0) + 1; d.lastMovedDay = day; moved++;
    d.history = [...(d.history || []), { day, note: `escalation ${d.escalation}` }].slice(-12);
    const where = d.communityId ? String(d.communityId).split(".").pop().replace(/_/g, " ") : "their people";
    news.push(d.escalation === 1
      ? `${name} has not forgotten what you owe (${d.reason || d.kind}). Word of it has gone round ${where} — you will be received colder there.`
      : `${name} has had enough of waiting. You will not be sold to, hired, or sheltered in ${where} while it stands.`);
  }
  return { news, moved };
}

export function debtsForGM(character, { nameOf = null } = {}) {
  const debts = character?.worldState?.debts || {};
  const rows = Object.entries(debts).filter(([, d]) => d);
  if (!rows.length) return null;
  const word = (e) => e >= 2 ? "REFUSED there — no trade, hire or shelter" : e === 1 ? "spoken of — received colder there" : "owed, and remembered";
  return rows.map(([key, d]) => {
    // ✅ CCODE-731: a hold's damages are owed to its OWNER — through its keeper when it has one, and to the owner alone when it has not
    const who = d.heldBy ? `${nameOf ? nameOf(d.heldBy) : d.heldBy}${d.owedTo?.name ? ` (for ${d.owedTo.name})` : ""}`
      : d.owedTo ? `${d.owedTo.name || "another traveler"} — another player; nobody comes for it [debtOps holderId "${key}"]`
      : "nobody in particular (the place was walked away from)";
    // ✅ SNG-679 R3: the one sent about it has ARRIVED — the reckoning is a scene
    if (d.mapKey && character?.reckonings?.[d.mapKey]?.state === "found") return `- ⚑ ${who} HAS COME about ${d.reason}: ${d.amount} ${d.currency} owed for it — see RECKONING.`;
    const what = Number.isFinite(d.amount) && d.amount !== null ? `${d.amount} ${d.currency}` : d.kind;
    return `- you owe ${who}: ${what}${d.reason ? ` — ${d.reason}` : ""}${d.sinceDay != null ? ` · since day ${d.sinceDay}` : ""} · ${word(d.escalation || 0)}${d.communityId ? ` (${d.communityId})` : ""}`;
  }).join("\n");
}

/** ⛔ CCODE-836 (Aevi's F232) — A DEBT PAID IN THE STORY IS PAID ONCE. One beat sent "settle", which moves the purse, and "pay" to the same person, which moves it too, as each of their rules asks. Two scrip were owed, four left the purse, and one line said two.
 *  ⛑ The debt's own sum is the settle's to move and comes off the pay; what the pay holds beyond it still moves. Paid in some other money, the pay moves it and the settle only clears it. `whoIs(to)`: the id a pay's "to" means. `short`: a pay the telling
 *  stopped before, so its debt stands too. → { debtOps, exchangeOps, cleared: [{key, pay}] }. Pure. */
export function paidOnce(character, debtOps = [], exchangeOps = [], { whoIs = x => x, regionId = null, short = null } = {}) {
  const debts = character?.worldState?.debts || {}, out = { debtOps: [], exchangeOps: (Array.isArray(exchangeOps) ? exchangeOps : []).slice(), cleared: [] };
  for (const op of Array.isArray(debtOps) ? debtOps : []) {
    const key = op?.holderId || op?.npcId || null, d = /^settle$/i.test(op?.op || "") ? debts[key] : null;
    const pays = d && Number(d.amount) > 0 ? out.exchangeOps.filter(p => /^pay$/i.test(p?.op || "") && p.to && Number(p.amount) > 0 && [key, d.heldBy].filter(Boolean).includes(whoIs(p.to))) : [];
    if (short && pays.includes(short)) continue;
    const same = p => !p.currency || (p.currency === d.currency && (p.currency !== "scrip" || (p.regionId || regionId) === (d.regionId || regionId)));
    if (pays.length && !pays.some(same) && !d.owedTo && !d.mapKey) { out.cleared.push({ key, pay: pays[0] }); continue; }
    let left = Number(d?.amount) || 0;
    for (const p of pays) {   // damages are always the settle's: it is the one that sends them on to whoever is owed
      if (!(left > 0)) break;
      const rest = p.currency && same(p) ? Math.round((Number(p.amount) - left) * 100) / 100 : 0, i = out.exchangeOps.indexOf(p);
      if (rest > 0) out.exchangeOps[i] = { ...p, amount: rest }; else out.exchangeOps.splice(i, 1);
      left = p.currency && same(p) ? Math.max(0, left - Number(p.amount)) : 0;
    }
    out.debtOps.push(op);
  }
  return out;
}

/** The GM's ops: record · settle (the purse pays) · forgive (a deed outweighed it). Returns receipts, refusals said. */
export function applyDebtOps(character, ops = [], { day = null, regionId = null, economy = null } = {}) {
  const out = [];
  for (const op of (Array.isArray(ops) ? ops : []).slice(0, 4)) {
    const kind = String(op?.op || "").toLowerCase();
    const key = op?.holderId || op?.npcId || null;
    if (kind === "record") {
      // ⛔ CCODE-437: a debt the fiction names no money for is owed in the money of the place it was made — a Reach's is its scrip
      // ⛑ CCODE-791: "coin" in somebody's mouth is money, and only the old coin is never owed: a debt said that way is in the money of the place too
      const own = moneyHere(regionId, economy).pays, named = op.currency && String(op.currency).toLowerCase() !== "coin" ? op.currency : null;
      const r = recordDebt(character, { holderId: key, kind: op.kind || "unpaid-price", amount: op.amount ?? null, currency: named || own.currency,
        reason: op.reason || op.why || null, day, communityId: op.communityId || null, regionId: op.regionId || (named ? regionId : own.regionId) });
      out.push({ op: kind, ok: !!r, key, ...(r ? {} : { why: "a debt needs somebody it is owed to" }) });
    } else if (kind === "settle") {
      const d = character?.worldState?.debts?.[key];
      if (!d) { out.push({ op: kind, ok: false, key, why: "no such debt" }); continue; }
      if (Number.isFinite(d.amount) && d.amount > 0) {
        const paid = debit(character, d.currency, d.amount, { regionId: d.regionId || regionId });   // an obligation is paid in its own money
        if (!paid.ok) { out.push({ op: kind, ok: false, key, why: paid.why, amount: d.amount, currency: d.currency }); continue; }
      }
      settleDebt(character, key, { how: "paid", day });
      /* ⛔ CCODE-731 — DAMAGES PAID FOR ANOTHER PLAYER'S HOLD ARE THAT PLAYER'S. The keeper collects for the owner, and the owner
       * is in another game — so the payment goes out by the road the trades already travel (`tradeOutbox` → `world/trades`), as an
       * order of kind `damages` the owner's game takes in on its next tick (`holdtrade.settleOrders`). ⚠️ Without this the culprit
       * paid, the debt cleared, and the money went nowhere: the owner's news had said "they owe you 128 crystal" and nothing ever
       * said it was paid, or paid it. The id is the reckoning's, so one debt is one payment however often it is retried. */
      if (d.owedTo?.playerId && Number.isFinite(d.amount) && d.amount > 0) {
        // ⛑ CCODE-737: the reckoning's own record, moved on to `paid` — the same id its search was published under (`rk.ref`)
        const rk731 = d.mapKey ? character?.reckonings?.[d.mapKey] : null;
        if (rk731) rk731.rev = (Number(rk731.rev) || 0) + 1;
        queueDamages(character, damagesRecord({ owedTo: d.owedTo, culprit: character, key: d.mapKey || key, ref: rk731?.ref || rk731?.damageId || d.sinceDay || 0,
          status: "paid", rev: rk731?.rev || 1, amount: d.amount, currency: d.currency, regionId: d.regionId || null, value: d.valueOwed,
          hitIds: rk731?.hitIds || [], seen: rk731?.seen || null, collectedBy: d.heldBy || null, worldDay: day }));
      }
      // ✅ SNG-679 R3: the damages paid are paid — the reckoning is over, and the locals' spending up to now is settled
      if (d.mapKey && character?.reckonings?.[d.mapKey]) { const rk = character.reckonings[d.mapKey]; rk.paidValue = (Number(rk.paidValue) || 0) + (Number(d.valueOwed) || 0); rk.state = "settled"; }
      out.push({ op: kind, ok: true, key, paid: Number.isFinite(d.amount) ? d.amount : 0, ...(d.amount > 0 ? { amount: d.amount, currency: d.currency, regionId: d.regionId || regionId || null } : {}) });
    } else if (kind === "refuse" || kind === "flee" || kind === "work") {
      // ✅ SNG-679 R3 — `reckoning.outcomes`: refuse sends the escalation to the top at once; flee starts the search again from
      // where they went; work it off offers the making-good again (their rungs then come off what is owed)
      const d = character?.worldState?.debts?.[key];
      const rk = d?.mapKey ? character?.reckonings?.[d.mapKey] : null;
      if (!d || !rk) { out.push({ op: kind, ok: false, key, why: "no reckoning stands with them" }); continue; }
      // ✅ CCODE-731 / R5: *"Another player can't mend your hold uninvited"* — so a hold's damages are paid, never worked off
      if (kind === "work" && rk.hold) { out.push({ op: kind, ok: false, key, why: "another traveler's hold is mended by its own keeper — this is paid, not worked off" }); continue; }
      if (kind === "refuse") { d.escalation = 2; d.lastMovedDay = day; d.history = [...(d.history || []), { day, note: "refused to make it good" }].slice(-12); rk.state = "refused"; }
      else if (kind === "flee") { rk.state = "asking"; rk.since = Number.isFinite(Number(day)) ? Number(day) : rk.since; }
      else { rk.state = "working"; if (character.mendDeclined) delete character.mendDeclined[d.mapKey]; }
      out.push({ op: kind, ok: true, key });
    } else if (kind === "forgive") {
      const r = settleDebt(character, key, { how: "deed", day, why: op.why || op.reason || null });
      if (r?.mapKey && character?.reckonings?.[r.mapKey]) character.reckonings[r.mapKey].state = "forgiven";   // ✅ SNG-679 R3: a deed that outweighs it ends the reckoning
      // ✅ CCODE-737 / Aevi Q1: *"A paid or forgiven debt leaves the panel"* — so the owner's game is told this one ended
      if (r?.owedTo?.playerId && r.mapKey) {
        const rk = character.reckonings?.[r.mapKey] || null;
        if (rk) rk.rev = (Number(rk.rev) || 0) + 1;
        queueDamages(character, damagesRecord({ owedTo: r.owedTo, culprit: character, key: r.mapKey, ref: rk?.ref || rk?.damageId || r.sinceDay || 0,
          status: "forgiven", rev: rk?.rev || 1, amount: r.amount ?? null, currency: r.currency || null, regionId: r.regionId || null, value: r.valueOwed,
          hitIds: rk?.hitIds || [], seen: rk?.seen || null, collectedBy: r.heldBy || null, worldDay: day }));
      }
      out.push({ op: kind, ok: !!r, key, ...(r ? {} : { why: "no such debt" }) });
    }
  }
  return out;
}

/* ═══ Q8 — THE HOLD STORE: it runs itself, you boost it, and it can be robbed (SPEC_hold_store) ═══
 * `holding.store = { goods: units }` accumulates AT the hold on the tick — yield by condition (the curve is steep: thriving
 * is an asset, holding near break-even, strained a subsidy, failing a drain), upkeep from the purse, and a full store is a
 * target (a raid arrives as news and takes a share; an authored `defence`/`garrison` halves the chance). A unit is worth
 * `worthBands[unitWorthBand] × need × scarcity` where it is SOLD, so the same ore is worth more where it is wanted. You
 * sell where the store stands; moving it is the spec's open question and nothing models it yet. Readers before fields:
 * `holding.yields` (a goods kind), `holding.upkeepCost`, `holding.defence`/`garrison` — authored on a record, they win. */
export function yieldFor(holding, cfg, { density = null } = {}) {
  if (!holding || !cfg) return null;
  const goods = holding.yields || (cfg.defaultYield || {})[holding.kind] || null;
  if (!goods) return null;
  const base = Number((cfg.yieldByCondition || {})[holding.condition]);
  if (!Number.isFinite(base)) return null;
  // ✅ Q18 (SPEC_hold_store §5): more hands, more capacity; a hold on good ground yields better. Both are content.
  const g = cfg.growth || {};
  const hands = Math.min(handsCap(holding, cfg), (holding.crew || []).length);
  const handsMult = 1 + hands * (Number(g.handsYieldBonus) || 0);
  // ⚠️ null is "unmeasured", not 0 — `Number(null)` is 0 and would scale every hold with no known ground by ×0.75
  const groundMult = density !== null && density !== undefined && Number.isFinite(Number(density)) && Number.isFinite(Number(g.groundYieldWeight))
    ? Math.max(0.5, 1 + Number(g.groundYieldWeight) * (Number(density) - 0.5)) : 1;
  const units = base > 0 ? Math.max(1, Math.round(base * handsMult * groundMult)) : 0;
  return { goods: String(goods), units, base, hands, handsMult, groundMult: Math.round(groundMult * 100) / 100 };
}
/** A hold is guarded by an authored `defence`, or by a garrison — the list of people on watch (`setGarrison`), or the older
 *  boolean an author may still write. */
/** ✅ R46a (Erik 2026-09-05): A RAID IS A FIGHT, NOT A SUBTRACTION.
 *
 *  ⛔ **UNDETECTED — they take what they came for.** *"That is what a watch is FOR, and having none is the loss."* Walls still
 *  cut the take (`defenceShareStep`), and `minTakeShare` is RETIRED: a hold with enough stone can lose nothing to a raid
 *  nobody saw, and a hold with none can lose everything.
 *
 *  ⚑ **DETECTED — A FIGHT**, resolved unattended on the tick the way a band clash is (`legionClash`), with the garrison as
 *  its actual crew (`contingentsFromPeople`) and the raiders drawn from the danger of the place. ⛔ **Win and they take
 *  NOTHING — and you GAIN something:** what they were carrying goes into your store. *"Not merely the absence of loss."*
 *
 *  ⚠️ A WATCH IS WHAT DETECTS: people on the garrison, or a feature that keeps one (sentries, a tower). Stone alone does not
 *  see. Returns the receipt the news reads, or null when nothing came of it. */
/** ✅ SNG-679 S4 (CCODE-668): *"A raid that succeeds writes `damaged` to the features its slip names (defence features first),
 *  not only a fall in `condition`. A raid that 'burns' writes `ruined`."* The first DEFENCE feature (the martial family — a
 *  wall, a gate, a tower, a keep) takes it; a hold with none takes it on its own record. Through the one door, beside the
 *  condition slip: fortune and fabric are separate axes. ⚠️ No raid burns today — the hook is here for the day one does. */
export function raidWritesState(character, holding, { day = null, cfg = null, power = null, burned = false } = {}) {   // registry:internal — resolveRaid is its live caller twice over; the gate alone drives it by name
  if (!character || !holding?.id) return null;
  const feats = featuresOf(holding);
  const target = feats.find((f) => f && featureProperty(f, cfg) === "defence") || null;
  const sub = target ? String(target.id || target.kind) : null;
  const key = target ? `feature:${holding.id}/${sub}` : `hold:${holding.id}`;
  const recordOf = (cls, id, s) => cls === "feature" ? (feats.find((f) => f && String(f.id || f.kind) === s) || null) : holding;
  try {
    return applyMapChange(character, { key, change: burned ? "ruined" : "damaged", by: power?.id || "raiders", seen: "described",
      cause: burned ? "burned in the raid" : "broken in the raid", day }, { worldDay: day, recordOf });
  } catch { return null; }
}

export function resolveRaid(character, holding, { cfg = null, dangerLevel = 0, rng = Math.random, day = null, people = {}, npcCfg = {}, keeperFloor = null, power = null, meleeCfg = null, rules = {}, kitDeps = null, byGate = null } = {}) {
  // ⛔ ERIK 2026-09-12, OVER AEVI'S §4: a hull under way is RAIDABLE WHERE SHE IS — "it doesn't make sense to only update their
  // location at the very end." Her whereabouts come from the day (`carriage.voyagePosition`), the danger is the nearest place's,
  // and the crew aboard defends as a garrison does in port. The receipt says she was taken at sea so the news can read right.
  const atSea = !isMoored(holding);
  const wasAt = holding.condition;
  const paid = () => { const r = voucherPays(character, holding, cfg, wasAt, day); return r ? { voucherCost: r } : {}; };
  const fcfg = cfg?.features || {};
  const step = Number.isFinite(Number(fcfg.defenceShareStep)) ? Number(fcfg.defenceShareStep) : 0.15;
  const baseShare = Number.isFinite(Number(cfg?.raid?.takeShare)) ? Number(cfg.raid.takeShare) : 0.5;
  const take = (share) => {
    const taken = {};
    for (const [g, n] of Object.entries(holding.store || {})) {
      const t = Math.floor((Number(n) || 0) * share);
      if (t > 0) { holding.store[g] = (Number(n) || 0) - t; taken[g] = t; }
    }
    return taken;
  };
  const note = (t) => { holding.history = [...(holding.history || []), { at: null, from: holding.condition, to: holding.condition, note: t }].slice(-12); };
  // ⛔ SNG-655 — THE WATCH IS A CONTEST, so WHO IS COMING has to be known BEFORE the roll to see them.
  // ⚠️ THE RAIDING PARTY WAS COMPUTED HALFWAY DOWN THIS FUNCTION, on the detected path only — which was
  // right when the watch was a boolean and the party only mattered once a fight started. A contest needs the
  // other side, so it is hoisted here and the fight below reads the SAME party rather than drawing a second
  // one. Two draws of "who came" would be two answers to one question, on the same tick.
  // ⛑ AND THE PARTY IS DRAWN WITH ITS PEOPLE — `tierWeight` is what tells `raidersFrom` the scale to put a
  // leader on, and without it the call returns contingents only, exactly as it did before SNG-655.
  const party = power ? raidersFrom(power, character, { npcs: people, npcCfg, day,
    tierWeight: ((rules?.death || {}).watch || {}).tierWeight || null }) : null;
  const raiders = party || [{ n: Math.max(1, Math.round(dangerLevel)), quality: Math.max(1, Math.round(dangerLevel / 2)), what: "raiders" }];
  const whose = party ? (power.name || power.id) : null;
  // ⛑ The bottom of the old rule is kept exactly — an empty wall is a flat zero, never a base chance — and
  // above it the contest decides, rolled on the same d100 every other number in this game pays.
  const wOdds = watchOdds(character, holding, { cfg, rules, dangerLevel, people, npcs: people, npcCfg, day, raiders, byGate });
  const sawThem = wOdds.pct > 0 && (Math.floor(rng() * 100) + 1) <= wOdds.pct;
  // ⛑ SNG-663 §2b — WHERE THEY LANDED IS PART OF THE RECEIPT, so the news can say it and a reader can tell a raid
  // that walked up the road from one that came out of the arch. Null on every raid that did not come by gate.
  const arrived = byGate ? { at: byGate.at, yard: byGate.yard?.name || byGate.at, town: byGate.town?.name || null, why: byGate.why || null } : null;
  if (!sawThem) {
    // ⛔ nobody saw them coming. Stone still slows them; nothing stops them.
    // ⚠️ AND THERE ARE TWO WAYS TO NOT SEE THEM NOW — an empty wall, and a watch that missed. The record
    // says which, because "raided unseen" over a full watch reads as a bug to the person who posted them.
    const share = Math.max(0, Math.min(1, baseShare - step * defenceOf(holding, cfg)));
    const taken = take(share);
    if (!Object.keys(taken).length) return { detected: false, taken: {}, day, atSea, ...(arrived ? { byGate: arrived } : {}), why: atSea ? "they came alongside and found nothing worth the carrying" : "they found nothing worth the carrying" };
    if (Object.keys(taken).length) advanceHolding(holding, "problem", null, "raided", keeperFloor ? { keeperFloor } : null);   // ⚑ SLIP FIRST, THEN NOTE — the raid's own line stays the last entry (§78). AN EVENT SLIPS AT ONCE — time slips slowly, a raid does not
    if (Object.keys(taken).length) raidWritesState(character, holding, { day, cfg, power });   // ✅ S4: the wall that let them in is broken
    const how = wOdds.watchers || wOdds.features ? `the watch missed them (${wOdds.pct}% to see)` : "nobody was watching";
    note(`raided — ${how} — ${Object.entries(taken).map(([g, n]) => `${n} ${g}`).join(", ")} taken`);
    return { detected: false, taken, day, atSea, watch: wOdds, ...(arrived ? { byGate: arrived } : {}), ...paid() };
  }
  // ⛔ SNG-659 §1c.1 — HOW MANY OF THEM THERE ARE, read before the defenders are built: a craft reaching six
  // against three raiders reaches three. A reach uncapped by who is actually coming would make a wide craft
  // worth the same against a scouting party as against a war band.
  const raiderHeads = (Array.isArray(raiders) ? raiders : []).reduce((a, c) => a + (Number(c?.n ?? c?.count) || 0), 0);
  // ⚑ the watch saw them: a fight, at band scale, unattended
    // ⛔ ERIK 2026-09-14: "these aren't just bodies that can hit something — they have skills and abilities they
    // can bring to bear." ⛑ So the defenders are read for what they ACTUALLY DO, out of the GM's own prose about
    // them, and a filtration engineer on the watch stops counting as one more sword.
    // ⚠️ BEFORE THIS, NO CALLER INJECTED `contributionsOf` AT ALL — `does` fell through to `p.contributions`,
    // which a registry record has never carried, so EVERY defender landed in the anonymous block. The named/plain
    // split existed and nothing could ever reach the named half.
    // ✅ SNG-657 §2 — they fight as themselves now: the rung their derived level puts them on, scaled by what
    // their own record says they bring to a defence. Not `p.level || 1`, which nobody has.
    const defenders = contingentsFromPeople(watchOf(holding, cfg).filter(id => !/^unit:/.test(String(id))).map(id => people?.[id] || character?.npcRegistry?.[id] || { id, name: id }),
      { qualityOf: defenderQuality({ npcs: people, npcCfg, day, rules }), contributionsOf: (p) => contributionsOf(p, { evidence: true }),
        // ⛔ SNG-659 §1 — AND WHAT THEY CAN DO WITH IT. ⚠️ `craftsOf` MERGES TWO RECORDS, and it has to:
        // measured across all 16 saves, the REGISTRY lists a craft for 0 of the 15 people standing on a hold and
        // the authored pool lists one for 3 (Pell 27, Siol 9, Calvar 8). A reader written `registry[id] ||
        // npcs[id]` reaches NOBODY, because the registry entry exists and is empty — the same shadow `dutyHand`
        // threads `npcs` to see past (CCODE-411).
        craftsOf: (p) => craftIdsOf(p, people, kitDeps, { day, npcCfg }), energyOf: (p) => energyFor(p, { npcs: people, npcCfg, day }),
        catalogue: kitDeps?.catalog || {}, enemies: raiderHeads, cfg: meleeCfg || {} });
    // ⛔ CCODE-450: a band's hands put to guarding or patrolling meet the raiders as what they are — their heads, at their quality
    for (const id of watchOf(holding, cfg).filter(x => /^unit:/.test(String(x)))) {
      const m = /^unit:(.+):(\d+)$/.exec(String(id));
      const c = m ? (character?.bands || []).find(b => b && String(b.id) === m[1])?.contingents?.[Number(m[2])] : null;
      if (c && Number(c.n) > 0) defenders.push({ n: Number(c.n), quality: Math.max(1, Number(c.quality) || 1), what: c.kind || "hands" });
    }
  const stone = defenceOf(holding, cfg);
  if (stone > 0) defenders.push({ n: 1, quality: stone, what: "the walls" });
  // ⛔ SNG-634 C1 — THE RAIDERS HAVE AN OWNER, and they are drawn ONCE, above the watch roll: a power whose
  // `reach` covers this place sends a party out of its own strength, and the same party is the one the watch
  // was trying to see. ⚠️ NO POWER → THE ANONYMOUS RAID, UNCHANGED, and that is the common case: most of the
  // 143 places have nobody standing on them and must play exactly as they did before this existed.
  // ⛔ WHO IS SEEN IS NOT WHO SWINGS — AND THE SECOND HALF IS ERIK'S TO RULE.
  // The watch above read the WHOLE party, leader included, which is what Aevi asked for. Whether the leader
  // takes the field is `raid.leaderFights`, and it is OFF until Erik says otherwise, because measured across all
  // 29 powers at the tipping point (480 raids, matched seeds) a leader on the field takes a hold's win rate from
  // 91.5% to 59.6% and flips a third of outcomes. ⚠️ A dial defaulting to today's behaviour is not a dead knob:
  // it is a ruling waiting for its ruler, and the alternative is shipping a 32-point swing on my own authority.
  // ⛑ IT ALSO KEEPS THE CASUALTY BOOKS HONEST: `notePowerLoss` maps losses back by the `_at` index that
  // `raidersFrom` stamps on a CONTINGENT, and a person has none — so a leader in the clash would have had their
  // losses charged to contingent 0.
  // ⛔ SNG-659 §1d — WHO MADE THE DIFFERENCE, said. A contingent that stated a reach carries the sentence
  // `figureWeight` composed at the moment it knew both the reach and whether the energy paid for it. At most
  // two are named: a receipt listing everybody is a receipt nobody reads.
  const told = defenders.filter(d => d && d.said).slice(0, 2)
    .map(d => `${d.what || "one of yours"}'s ${d.said}`);
  // ⛔ SNG-657 §3 — `leaderFights` IS THIS BEHAVIOUR NOW, and the old reading of it is retired. Erik's
  // problem, stated plainly: a leader belongs on the field, but a raid is not a conquest. Dropped in as one more
  // combatant they decided the whole clash; so they do three things, none of which is winning it alone.
  //   A · THEY COMMAND. While the leader stands, their contingents fight at +`leaderCommand` quality — the same
  //       shape a legion commander has, and BOUNDED: a legendary leader gives their people the same +1 a heroic
  //       one does. What the leader IS shows in B and C, never in a bigger multiplier.
  //   B · THEY MEET THE DEFENDERS' BEST, if anybody stands (see `captainsContest`).
  //   C · THEY LEAVE RATHER THAN DIE (below the clash).
  const leaderLeads = !!(cfg?.raid?.leaderFights);
  const leadCon = raiders.find(c => c && c._person) || null;
  const leaderRec = leadCon ? (character?.npcRegistry?.[leadCon._person] || people?.[leadCon._person] || null) : null;
  // ⚠️ THE LEADER IS STILL NOT ONE MORE COMBATANT. They are filtered out of the strength on every path, exactly
  // as they were before this — what changes is that their PEOPLE fight better and that they meet a champion.
  const fighters = raiders.filter(c => !c._person).map(c => (leaderLeads && leadCon
    ? { ...c, quality: Math.max(1, (Number(c.quality) || 1) + (Number(cfg?.raid?.leaderCommand) || 0)) } : c));
  const champion = (leaderLeads && leadCon)
    ? holdChampion(character, holding, { cfg, npcs: people, npcCfg, day, rules }) : null;
  const contest = (leaderLeads && leadCon && champion && leaderRec)
    ? captainsContest(leaderRec, champion, { npcs: people, npcCfg, day, rules, rng }) : null;
  // ⛑ THE SWING IS `legionClash`'s OWN, capped by the leader's rung on the capability ladder it already
  // carries — not a second table here. A win for the raiders pulls the tide DOWN, because `ours` is the hold.
  const duelTide = Number(cfg?.raid?.duelTide);
  const swing = (contest && Number.isFinite(duelTide))
    ? (contest.winner === "raiders" ? -Math.abs(duelTide) : Math.abs(duelTide)) : 0;
  const clash = legionClash(defenders, fighters.length ? fighters : raiders,
    { rng, cfg: cfg?.raid?.clash || {}, heroSwing: swing,
      heroTier: contest ? (contest.winner === "raiders" ? contest.leader.tier : contest.champion.tier) : null });
  const held = clash.tide > 0.05;
  // ⛔ §3B — AND THE DEFENDER IS HURT, NOT KILLED. A named person lost to a line in a pass report is exactly
  // what §3C forbids in the other direction; a cruel power is where the GM may escalate, and that is the GM's
  // beat to narrate rather than this function's to decide.
  if (contest && contest.winner === "raiders" && champion?.id) {
    const rec = character?.npcRegistry?.[champion.id];
    if (rec) {
      rec.hurt = { day: day ?? null, by: whose || null, why: "stood against the one who led the raid" };
      if (String(power?.temper || power?.disposition || "").toLowerCase() === "cruel") rec.hurt.cruel = true;
    }
  }
  // ⛔ §3C — THEY LEAVE RATHER THAN DIE, and they are NEVER KILLED IN AN UNATTENDED RAID: killing a named
  // power leader should be a scene the player is in, not a line in the pass report. ⛑ That half was already
  // true — `notePowerLoss` only ever counts contingents — and the gate keeps it true.
  // ⚠️ ON A ROUT they may be TAKEN, which is a story rather than a casualty: ransom, bargain, trial or
  // release, and leverage over the power either way.
  let captured = null;
  if (contest && clash.outcome === "breakthrough" && leadCon) {
    const chance = Number(cfg?.raid?.leaderCaptureOnRout);
    if (Number.isFinite(chance) && chance > 0 && rng() < chance) {
      character.captives = Array.isArray(character.captives) ? character.captives : [];
      if (!character.captives.some(c => c && c.id === leadCon._person)) {
        captured = { id: leadCon._person, name: leadCon.what || leaderRec?.name || leadCon._person,
          powerId: power?.id || null, powerName: whose || null, holdingId: holding.id,
          holdingName: holding.name || holding.id, day: day ?? null };
        character.captives.push(captured);
      }
    }
  }
  // ⛔ AND THEIR LOSSES PERSIST, which is what makes clearing a band worth doing. ⛑ THE RATE IS `bloodBand`'s,
  // NOT A SECOND ONE: the same `lossPerTide` with the same win/lose asymmetry that every band clash in the
  // game already pays, read from the RAIDERS' side of the tide (hence `-clash.tide`). A second casualty rule
  // living here is exactly how the sell-share drifted from its own projection an hour after I wrote it.
  let powerHit = null;
  if (party && power) {
    // ⚠️ OVER THE CONTINGENTS ONLY, AND KEYED BY THEIR OWN `_at`. A named person has no contingent index, so
    // `_at ?? i` would have charged their losses to whichever contingent happened to sit at that position.
    const bled = raiders.filter(c => !c._person && Number.isFinite(Number(c._at)));
    const after = bloodBand({ contingents: bled.map(c => ({ ...c })) }, -clash.tide, { cfg: meleeCfg || {} });
    const killed = {};
    const left = Array.isArray(after?.band?.contingents) ? after.band.contingents : [];
    for (let i = 0; i < bled.length; i++) {
      const gone = Math.max(0, (Number(bled[i].n) || 0) - (Number(left[i]?.n) || 0));
      if (gone > 0) killed[bled[i]._at] = gone;
    }
    powerHit = notePowerLoss(character, power, killed, { day });
  }
  if (held) {
    // ⛔ NOT MERELY THE ABSENCE OF LOSS — what they carried is yours now.
    const spoilKind = String(cfg?.raid?.spoils?.goods || "raw_material");
    const spoils = Math.max(1, Math.round((Number(cfg?.raid?.spoils?.perDanger) || 1) * dangerLevel));
    holding.store = holding.store && typeof holding.store === "object" ? holding.store : {};
    holding.store[spoilKind] = (Number(holding.store[spoilKind]) || 0) + spoils;
    // ⚠️ THE LINE NAMES THEM when there is somebody to name, and says what it cost them — "raid beaten
    // off" about an anonymous mob teaches a player nothing they can act on.
    note((whose
      ? `${whose} came for it and were beaten off — ${spoils} ${spoilKind} taken from them${powerHit?.took ? `, ${powerHit.took} of theirs down` : ""}${powerHit?.broken ? ` — that is the last of them` : ""}`
      : `raid beaten off — ${spoils} ${spoilKind} taken from them`) + (told.length ? ` · ${told.join("; ")}` : ""));
    return { detected: true, held: true, taken: {}, spoils: { [spoilKind]: spoils }, outcome: clash.outcome, day, atSea,
      ...(contest ? { captainsContest: contest } : {}), ...(captured ? { leaderCaptured: captured } : {}),
      ...(arrived ? { byGate: arrived } : {}),
      power: powerHit || (whose ? { name: whose } : null) };
  }
  const taken = take(Math.max(0, Math.min(1, baseShare - step * stone)));
  if (Object.keys(taken).length) advanceHolding(holding, "problem", null, "raided", keeperFloor ? { keeperFloor } : null);   // ⚑ AN EVENT SLIPS AT ONCE — time slips slowly, a raid does not
  if (Object.keys(taken).length) raidWritesState(character, holding, { day, cfg, power });   // ✅ S4: and the fabric takes it too
  // ⛔ SNG-657 §3 — AN OVERRUN BY A CRUEL POWER COSTS ONE THING MORE than the store share. Aevi's own "or": a
  // disrupted barrier layer, or a wounded keeper. ⚠️ THE FIRST HAS NO STATE TO SET — `watchStrength` recorded that
  // features carry no lapsed/disrupted flag and that inventing one to filter was refused — so it is the keeper,
  // who is a person with a record that can hold a wound.
  let cruelHarm = null;
  if (clash.outcome === "rout" && String(power?.temper || "").toLowerCase() === "cruel" && holding.steward) {
    const rec = character?.npcRegistry?.[holding.steward] || null;
    if (rec && !rec.hurt) {
      rec.hurt = { day: day ?? null, by: whose || null, why: "kept this place when they came for it", cruel: true };
      cruelHarm = { kind: "keeper", id: holding.steward, name: rec.name || holding.steward };
    }
  }
  note((whose
    ? `${whose} took it — ${Object.entries(taken).map(([g, n]) => `${n} ${g}`).join(", ") || "nothing"} gone${powerHit?.took ? `, ${powerHit.took} of theirs down in the doing` : ""}`
    : `raid fought and lost — ${Object.entries(taken).map(([g, n]) => `${n} ${g}`).join(", ") || "nothing"} taken`) + (told.length ? ` · ${told.join("; ")}` : ""));
  return { detected: true, held: false, taken, outcome: clash.outcome, day, atSea,
    ...(contest ? { captainsContest: contest } : {}), ...(captured ? { leaderCaptured: captured } : {}),
    ...(cruelHarm ? { cruelHarm } : {}),
    led: leadCon ? { id: leadCon._person, name: leadCon.what } : null,
    ...(arrived ? { byGate: arrived } : {}),
    power: powerHit || (whose ? { name: whose } : null), ...paid() };   // the path where the raiders WIN carried the fact too
}

/** Who is WATCHING: people posted on the garrison, plus a feature that keeps a watch (sentries, a tower). Stone does not see. */
export function watchOf(holding, cfg = null) {
  const ids = Array.isArray(holding?.garrison) ? [...holding.garrison] : [];
  // ⛔ CCODE-450: whoever is put to guarding or patrolling stands the watch too — people by id, a band's hands as `unit:<band>:<i>`
  for (const id of workMods(holding).watch) if (!ids.includes(id)) ids.push(id);
  for (const f of featuresOf(holding)) {
    const def = featureDef(f.kind, cfg);
    if (def?.watch) for (let i = 0; i < (Number(f.count) || 1); i++) ids.push(`${f.kind}:${i}`);
  }
  return ids;
}

/* ═════ SNG-655 · THE WATCH IS A CONTEST ═════
 *
 * ✅ ERIK, 2026-09-25: *"i agree with a watch vs stealth contest. all that sounds good."* ⛔ `seen = watch ÷
 * (watch + stealth)`. CCODE-504's additive stack (base 25, +12 a body to a cap of 4, +15 a feature, −5 a danger
 * point) answered the same question a week earlier and answered it with two things Aevi then named: it treated a
 * level-30 captain and a plain hand as the same body, and it used the GROUND'S DANGER as a stand-in for WHO IS
 * COMING. The ruled shape reads both, so the terms move onto the two sides of the contest.
 *
 * ⛑ WHAT SURVIVES EVERY VERSION OF THIS RULE: nobody standing is a FLAT ZERO — not `base`, not `floor`, zero.
 * An empty wall does not get lucky.
 *
 * ⚠️ AND THE CAP IS GONE BECAUSE A CONTEST NEEDS NONE. `watcherCap` existed to stop the ninth body reaching
 * 100%; in a ratio each added body raises `seen` by less than the last on its own. `nextBody` is now MEASURED by
 * asking the contest again with one more hand rather than read off a dial — the honest marginal, computed.
 */

/** ⛔ SNG-657 §2 · ERIK: "The named defenders should definitely fight with what their level and skills call
 *  for... not the lowest quality."
 *
 *  ⚠️ THEY HAVE BEEN FIGHTING AT QUALITY 1 SINCE `contingentsFromPeople` SHIPPED. Both callers passed
 *  `levelOf: p => Number(p?.level) || 1`, and **0 of 132 people across all 16 saves store a `level`** — so the
 *  fallback WAS the rule, for every named defender in the game, silently.
 *
 *  ⛑ QUALITY IS THE RUNG, NOT THE LEVEL, which is the same scale a raid leader rides at (CCODE-509) — so both
 *  sides of the field are measured in one unit. A legendary warden is a 6 where their contingents are 1–4; their
 *  LEVEL of 66 on that field would decide every raid by itself.
 *  ⛑ AND WHAT THEY BRING SCALES IT: the defence-duty hand (SNG-652 §2, duty #1 in Aevi's order) — evidenced
 *  1.0, a vocation leaning 0.6, plain 0.3. A warden holds a wall; a filtration engineer is on it, not of it.
 *
 *  Returns a `levelOf` for `contingentsFromPeople`. */
/** ⛔ SNG-659 §1 — WHICH CRAFTS A DEFENDER FIGHTS WITH: THE DERIVED KIT, not a stored list.
 *
 *  ⚠️ MY FIRST VERSION READ THE STORED `abilities` LISTS (registry merged with the authored pool), and Aevi
 *  caught it: "the level (`sheetFor`) and the energy (`energyFor`) on the very same line are DERIVED, because
 *  0 of 132 people store either. Crafts are the third leg of the same seam." Measured, the stored read gave
 *  **1 of 15** hold-standing people a craft reaching past one figure. `kitFor` — which `battleSkillsFor`, and
 *  therefore every duel in the game, already uses — gives all 15 a three-domain draw under Erik's 2026-09-11
 *  ruling ("NPCs should have 3 domain access just like PCs").
 *
 *  ⛑ "AN NPC IS NOT A DIFFERENT KIND OF THING" HAS TO HOLD BETWEEN TWO FIGHT ENGINES as much as between an
 *  NPC and a PC. The same defender was swinging a full kit in a duel and `[]` in a raid.
 *
 *  ⬜ And a person with no `domains` gets only what they have been SEEN to do (`needsDomains`) — that is the
 *  content door, and Aevi measured it herself: 15 of 15 carry domains, 0 need them. */
function craftIdsOf(p, npcs = {}, kitDeps = null, { day = null, npcCfg = {} } = {}) {
  const ids = [];
  if (kitDeps && kitDeps.catalog) {
    try {
      const kit = kitFor(personRecordFor(p, { npcs }), { ...kitDeps, day, cfg: { ...npcCfg, ...(kitDeps.tierBands ? { tierUnlockBands: kitDeps.tierBands } : {}) } });
      for (const ab of (kit?.crafts || [])) if (ab?.id) ids.push(String(ab.id));
    } catch { /* a kit that will not draw is not a reason to lose the defender */ }
  }
  // ⛑ …AND THE STORED LISTS STILL COUNT, because an authored craft is a fact about the person that the draw
  // may not hand back (`kitFor`'s own `closed` rule says so). Union, never either/or.
  for (const rec of [p, npcs?.[p?.id]]) {
    for (const a of (Array.isArray(rec?.abilities) ? rec.abilities : [])) {
      const id = typeof a === "string" ? a : (a?.abilityId || a?.id || null);
      if (id) ids.push(String(id));
    }
  }
  return [...new Set(ids)];
}

/** ⛑ WHAT A CRAFT COSTS THEM IS PAID OUT OF A DERIVED ENERGY, not a stored one — the same lesson as the
 *  level: 0 of 132 people store one and 132 of 132 have one. `sheetFor` computes it. */
function energyFor(p, { npcs = {}, npcCfg = {}, day = null } = {}) {
  // ⚠️ `personSheetFor`, WHICH IS WHAT THIS FILE IMPORTS `sheetFor` AS. Written as `sheetFor` it is a
  // ReferenceError that the catch below swallows into a 0 — and a defender with 0 energy never pays for a
  // single wide use, so the whole feature would have measured as no change at all. Silently.
  try { return Number(personSheetFor(personRecordFor(p, { npcs }), { day, cfg: npcCfg })?.energy) || 0; } catch { return 0; }
}

function defenderQuality({ npcs = {}, npcCfg = {}, day = null, rules = {} } = {}) {
  const w = (rules?.death || {}).watch || {};
  const weights = (w.tierWeight && typeof w.tierWeight === "object") ? w.tierWeight : {};
  const dflt = Number.isFinite(Number(w.tierWeightDefault)) ? Number(w.tierWeightDefault) : 1;
  return (p) => {
    try {
      const h = dutyHand(p || {}, { duty: "defence", npcs, npcCfg, day, rules });
      const rung = Number(weights[h.tier]) || dflt;
      // ⚠️ NEVER BELOW 1. A plain hand on a wall is still a body on a wall, and a quality of 0 would delete
      // them from the clash rather than making them weak.
      return Math.max(1, Math.round(rung * (Number(h.fit) || 1)));
    } catch { return Math.max(1, Number(p?.level) > 0 ? 1 : 1); }
  };
}

/** ⛔ SNG-652 §2 · WHAT ONE PERSON IS WORTH AT A DUTY: `hand = tierWeight(level) × fit`.
 *
 *  ⚠️ A PERSON'S LEVEL IS DERIVED, NOT STORED, AND I MISSED THAT FOR AN HOUR. Measured across all 16 saves:
 *  **0 of 132 people carry a `level` field and 132 of 132 have a level** — `sheetFor` computes it (23 distinct
 *  values, 1 to 63) and `tierOf` places every one of them on a rung. My first cut read `Number(p.level) || 1`,
 *  got 1 for everybody, and I "fixed" it by reading prose for a flat bonus — a second answer to a question this
 *  engine already answers. ⛑ The prose read was not wrong, it was the WRONG HALF: it is the `fit`.
 *
 *  ⚠️ AND THE AUTHORED RECORD IS PART OF THE PERSON (CCODE-411, `keeperTierOf`'s own lesson): 32 of 132
 *  people sheet to a different level once the pool is available — Aevi 6 → 61, Farren 5 → 20, four rungs of
 *  difference — so `npcs` is threaded rather than defaulted, and a caller that forgets it gets the registry
 *  copy's answer, which is the bug this comment exists to stop.
 *
 *  `fit` is §2's three rungs: **evidenced** (their own record shows the duty's families), **leaning** (their
 *  vocation points that way — 28 of 132 carry one of §2's eight), or **plain**, because anyone can sweep a floor.
 *
 *  Returns `{ hand, level, tier, fit, why, does }`. Pure. */
export function dutyHand(person, { duty = "watch", npcs = {}, npcCfg = {}, day = null, rules = {} } = {}) {
  const w = (rules?.death || {}).watch || {};
  const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
  const weights = (w.tierWeight && typeof w.tierWeight === "object") ? w.tierWeight : {};
  const fitEvidenced = num(w.fitEvidenced, 1);
  const fitLeaning = num(w.fitLeaning, 0.6);
  const fitPlain = num(w.fitPlain, 0.3);
  const families = (w.dutyFamilies && typeof w.dutyFamilies === "object" ? w.dutyFamilies : {})[duty]
    || (duty === "watch" ? ["KNOW", "PROTECT"] : []);
  const leanings = (w.dutyVocations && typeof w.dutyVocations === "object" ? w.dutyVocations : {})[duty]
    || (duty === "watch" ? ["READER"] : []);
  let rec = person || null, level = 1, tier = null;
  try { rec = personRecordFor(person, { npcs }) || person; } catch { rec = person; }
  try { level = num(personSheetFor(rec, { day, cfg: npcCfg })?.level, 1); } catch { level = num(rec?.level, 1); }
  try { tier = tierOfLevel(level, { cfg: npcCfg }) || rec?.tier || null; } catch { tier = rec?.tier || null; }
  let does = [];
  try { does = contributionsOf(rec || {}, { evidence: true }); } catch { does = []; }
  const evidenced = families.some(f => does.includes(f));
  const voc = String(rec?.vocation || "").toUpperCase();
  const leaning = !evidenced && !!voc && leanings.map(String).includes(voc);
  const fit = evidenced ? fitEvidenced : leaning ? fitLeaning : fitPlain;
  const weight = num(weights[tier], num(w.tierWeightDefault, 1));
  return { hand: weight * fit, level, tier, fit, does, evidenced, leaning,
    why: evidenced ? "their own record says they do this" : leaning ? `a ${voc.toLowerCase()} leans this way` : "not their trade" };
}

/** ⛔ SNG-657 §3B — WHO STANDS FOR THE HOLD when a named leader comes for it: the watch captain first, then
 *  the keeper. ⛑ "Captain" is not a stored title in this game — it is whoever on the watch has the strongest
 *  defence hand, which is the same question `watchStrength` already asks of them. Returns null when nobody
 *  stands, and that is a real answer: §3B says no contest then, and the leader only commands. PURE. */
export function holdChampion(character, holding, { cfg = null, npcs = {}, npcCfg = {}, day = null, rules = {} } = {}) {
  const people = [];
  const seen = new Set();
  const push = (id) => {
    const key = String(id || "");
    if (!key || seen.has(key) || /^unit:/.test(key) || /^[a-z_]+:\d+$/.test(key)) return;   // a band's hands and a feature are not a person
    seen.add(key);
    const rec = character?.npcRegistry?.[key] || npcs?.[key] || null;
    if (rec) people.push({ id: key, rec });
  };
  for (const id of watchOf(holding, cfg) || []) push(id);
  if (holding?.steward) push(holding.steward);                       // \u26d1 then the keeper, if the watch has nobody
  if (!people.length) return null;
  let best = null;
  for (const p of people) {
    const h = dutyHand(p.rec, { duty: "defence", npcs, npcCfg, day, rules });
    if (!best || h.hand > best.hand.hand) best = { id: p.id, rec: p.rec, hand: h };
  }
  return best ? { id: best.id, name: best.rec.name || best.id, tier: best.hand.tier, level: best.hand.level, hand: best.hand.hand, why: best.hand.why } : null;
}

/** ⛔ SNG-657 §3B — THE CAPTAIN'S CONTEST. The raid's leader and whoever stands for the hold, on the SAME
 *  contest shape Erik ruled for the watch (SNG-655: "seen = watch ÷ (watch + stealth)") rather than a second
 *  one — rung and defence-duty hand on each side, then the d100 every number in this game pays.
 *
 *  ⛑ THIS IS WHERE A LEVEL-60 LEADER AGAINST A LEVEL-12 KEEPER IS FELT, and §3A's flat +1 command is why it
 *  is felt HERE and not as a bigger multiplier on the whole clash. Returns null when nobody stands. PURE. */
export function captainsContest(leader, champion, { npcs = {}, npcCfg = {}, day = null, rules = {}, rng = Math.random } = {}) {
  if (!leader || !champion) return null;
  const mine = dutyHand(leader, { duty: "defence", npcs, npcCfg, day, rules });
  const theirs = Math.max(0, Number(champion.hand) || 0);
  const total = mine.hand + theirs;
  if (!(total > 0)) return null;
  const pct = Math.max(1, Math.min(99, Math.round((mine.hand / total) * 100)));
  const roll = Math.floor(rng() * 100) + 1;
  const raidersWon = roll <= pct;
  return { winner: raidersWon ? "raiders" : "hold", pct, roll,
    leader: { name: leader.name || leader.id || null, tier: mine.tier, level: mine.level, hand: Math.round(mine.hand * 100) / 100 },
    champion: { name: champion.name, tier: champion.tier, level: champion.level, hand: Math.round(theirs * 100) / 100 } };
}

/** ⛔ THE WATCH SIDE. Aevi's weights: the captain's hand at full, other named watchers at half, a band's plain
 *  hands at 0.3 × quality, and features by kind × level.
 *
 *  ⚠️ "THE CAPTAIN" IS NOT A FIELD — there is no such role on a holding, measured across all 16 saves. It is
 *  the strongest named watcher, because somebody leads a watch and it is the one best able to. Naming that here
 *  rather than inventing a `captainId` keeps it true of every hold that already exists.
 *
 *  ⚠️ "NOT WHILE LAPSED OR DISRUPTED" is `featuresOf`, which is the standing set — a feature still being built
 *  does not watch. Features carry no lapsed/disrupted state of their own today (only `improvements` do), so there
 *  is nothing else to filter and I have not invented a flag to filter it with.
 *
 *  Returns `{ total, terms, captain, watchers, features }`. Pure. */
export function watchStrength(character, holding, { cfg = null, rules = {}, people = {}, npcs = null, npcCfg = {}, day = null } = {}) {
  const w = (rules?.death || {}).watch || {};
  const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
  const captainW = num(w.captain, 1);
  const watcherW = num(w.watcher, 0.5);
  // ⚠️ `npcs` FALLS BACK TO `people`, NOT TO `{}` — the world tick's `people` IS the merged bag
  // (`{...content.npcs, ...registry}`), which is the same convention `keeperTierOf`'s callers use. Defaulting
  // to empty would silently sheet 24% of people off their registry copy alone.
  const pool = npcs || people || {};
  const plainHandW = num(w.plainHand, 0.3);
  const featureW = (w.features && typeof w.features === "object") ? w.features : {};
  const featureDefault = num(w.featureDefault, 4);
  const ids = watchOf(holding, cfg) || [];
  const isUnit = (id) => /^unit:/.test(String(id));
  const isFeature = (id) => !isUnit(id) && /^[a-z_]+:\d+$/.test(String(id));
  const terms = [];
  let total = 0;
  // ⛔ THE PEOPLE, WEIGHED BY WHAT THEIR OWN RECORD SAYS THEY DO — not by a `level` this population does not
  // have. MEASURED on the live save: 0 of 39 registry records carry `level`, so weighing by it made every
  // person in the game worth exactly 1 and made Erik's ruling unreachable. `contributionsOf` with `evidence`
  // reads `role`, `description` and `skillsObserved`, which 36 and 25 of those 39 DO carry, and a record that
  // says PROTECT or KNOW is a record that says this person notices things.
  // ⚠️ `level` STILL MULTIPLIES WHEN IT IS THERE, so the day people carry one this reads it — but its
  // ABSENCE no longer silently flattens the whole watch to one body each.
  const named = ids.filter(id => !isUnit(id) && !isFeature(id)).map(id => {
    const p = people?.[id] || character?.npcRegistry?.[id] || null;
    const h = dutyHand(p || { id }, { duty: "watch", npcs: pool, npcCfg, day, rules });
    return { id, name: p?.name || id, sees: h.evidenced, does: h.does, level: h.level, tier: h.tier,
      fit: h.fit, why: h.why, weight: h.hand };
  }).sort((a, b) => b.weight - a.weight || String(a.id).localeCompare(String(b.id)));
  if (named.length) {
    // ⛑ "THE CAPTAIN" IS THE BEST OF THEM AT THIS, which is how a watch actually sorts itself out.
    const cap = named[0];
    const v = cap.weight * captainW;
    total += v;
    // ⛑ THE LABEL SAYS THE LEVEL AND THE FIT, because "why is this number what it is" is the whole point of
    // showing terms at all — and because a rung the player can see is a rung they can change.
    terms.push({ label: `${cap.name} leads the watch — ${cap.tier || `level ${cap.level}`}, ${cap.why}`, value: Math.round(v * 10) / 10 });
    const rest = named.slice(1);
    if (rest.length) {
      const rv = rest.reduce((a, p) => a + p.weight * watcherW, 0);
      total += rv;
      terms.push({ label: `${rest.map(p => `${p.name} (${p.tier || `level ${p.level}`}${p.sees ? "" : ", not their trade"})`).join(", ")} watching too`, value: Math.round(rv * 10) / 10 });
    }
  }
  // ⛔ CCODE-450's hands, at their quality — a band put to guarding stands the watch as what it is.
  let hands = 0, handW = 0;
  for (const id of ids.filter(isUnit)) {
    const m = /^unit:(.+):(\d+)$/.exec(String(id));
    const c = m ? (character?.bands || []).find(b => b && String(b.id) === m[1])?.contingents?.[Number(m[2])] : null;
    const q = Math.max(1, Number(c?.quality) || 1);
    hands += 1; handW += q * plainHandW;
  }
  if (hands > 0) { total += handW; terms.push({ label: `${hands} hand${hands === 1 ? "" : "s"} on patrol`, value: Math.round(handW * 10) / 10 }); }
  // the things that watch, by kind × level
  const byKind = {};
  for (const id of ids.filter(isFeature)) { const k = String(id).split(":")[0]; byKind[k] = (byKind[k] || 0) + 1; }
  for (const [kind, n] of Object.entries(byKind)) {
    const f = featuresOf(holding).find(x => x.kind === kind);
    const lv = featureLevel(f);
    const per = num(featureW[kind], featureDefault);
    const v = per * lv * n;
    total += v;
    terms.push({ label: `${n > 1 ? `${n} ` : ""}${featureDef(kind, cfg)?.label || kind}${lv > 1 ? ` (level ${lv})` : ""}`, value: Math.round(v * 10) / 10 });
  }
  return { total, terms, captain: named[0] || null, named, watchers: named.length + hands, features: Object.keys(byKind).length };
}

/** ⛔ THE STEALTH SIDE — how hard this lot are trying not to be seen.
 *
 *  ⚠️ AEVI'S SPEC ASKED FOR "the party's level-weighted count of people who move, deceive or hide, from
 *  `contributionsOf`", AND THAT READER HAS NO POPULATION HERE. MEASURED: `raidersFrom` returns CONTINGENTS
 *  (`{n, quality, what}`) and never people — 33 of them across all 29 powers — and `what` is authored prose, so
 *  I tried the prose reader this codebase already has. `contributionsOf(…, { evidence: true })` returns exactly
 *  `["HARM"]` for all 33, because HARM is its default and not one family signal fires on a line like
 *  "burglars, knives and lookouts, never in one place". A reader that reaches none of its population is worse
 *  than no reader: it looks built and scores zero forever.
 *
 *  ⛑ SO THE STEALTH SIDE READS WHAT THE DATA ACTUALLY CARRIES: `n` heads, at `quality` when their own prose
 *  says they are the quiet kind (`quietWords`, authored — it fires on 2 of 29 powers today), at `stealthFloor`
 *  otherwise, which is Aevi's floor and the reason a party is never worth zero quiet.
 *
 *  Returns `{ total, terms, heads }`. Pure. */
export function stealthStrength(raiders, { rules = {}, theft = false, npcs = null, npcCfg = {}, day = null } = {}) {
  const w = (rules?.death || {}).watch || {};
  const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
  const stealthFloor = num(w.stealthFloor, 0.5);
  const theftMult = num(w.theftMult, 2);
  const quietWords = Array.isArray(w.quietWords) ? w.quietWords : ["burglar", "lookout", "thief", "thieves", "smuggl", "shadow", "umbral", "unseen", "poach", "infiltrat", "spy", "scout"];
  const party = Array.isArray(raiders) ? raiders.filter(c => c && Number(c.n) > 0) : [];
  const terms = [];
  let total = 0, heads = 0;
  for (const c of party) {
    const n = Math.max(0, Math.round(Number(c.n) || 0));
    const q = Math.max(1, Number(c.quality) || 1);
    const said = String(c.what || c.kind || "").toLowerCase();
    // ⛔ SNG-655 · A NAMED RAIDER IS READ, NOT MATCHED. Aevi: "give `raidersFrom` the power's own named people
    // as the core of a raid — then stealth reads their crafts, and the anonymous bulk keeps the quietWords read."
    // ⛑ `_person` marks them, and the SAME `dutyHand` the watch uses answers for them, asked about coming
    // quietly rather than about noticing. One function, two sides of one contest — not two derivations of "how
    // good is this person at this".
    const rec = c._person && npcs ? npcs[String(c._person)] : null;
    let per, why = null;
    if (rec) {
      const h = dutyHand(rec, { duty: "quiet", npcs, npcCfg, day, rules });
      per = Math.max(stealthFloor, h.hand);
      why = h.why;
    } else {
      const quiet = quietWords.some(word => said.includes(String(word).toLowerCase()));
      per = quiet ? q : stealthFloor;
    }
    heads += n; total += n * per;
    terms.push({ label: `${n} ${String(c.what || c.kind || "of them").replace(/\s+/g, " ").slice(0, 60)}${why ? ` — ${why}` : (per > stealthFloor ? " — the quiet kind" : "")}`, value: Math.round(n * per * 10) / 10 });
  }
  if (theft && total > 0) {
    const v = total * (theftMult - 1);
    total += v;
    terms.push({ label: `a theft — a few people whose whole plan is not being seen`, value: Math.round(v * 10) / 10 });
  }
  return { total, terms, heads };
}

/** ⛔ SNG-655 · THE CHANCE THE WATCH SEES THEM: `watch ÷ (watch + stealth)`.
 *
 *  ⚠️ ONE THING IN THE RULED SHAPE INVERTS, AND IT IS THE COMMON CASE, SO IT IS A DIAL AND NOT A SILENCE.
 *  The stealth side sums over heads, so a BIGGER party is HARDER to see: measured, the median raid a power sends
 *  is 36 heads (min 7, max 104), which is stealth 18 against a watch of 1–18 — an army walking up to your gate
 *  would be missed nine times in ten. ⛑ `perHeadSeen` is the other half of that term: 36 people coming is also
 *  36 chances to be spotted. At `stealthFloor` the size cancels exactly and the contest is quality against
 *  quality; at 0 you get the ruled shape's own answer. Set to 0.35, measured below, so numbers still help the
 *  raiders and no longer make them invisible. ⚠️ This is the one number here that is MINE rather than ruled —
 *  it is in the note, in the po, and Aevi and Erik can zero it in one edit.
 *
 *  Returns `{ pct, terms, watch, stealth, watchers, features, nextBody }`. Pure. */
export function watchOdds(character, holding, { cfg = null, rules = {}, dangerLevel = 0, people = {}, npcs = null, npcCfg = {}, day = null, raiders = null, theft = false, byGate = null } = {}) {
  const w = (rules?.death || {}).watch || {};
  const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
  const floor = num(w.floor, 5), ceil = num(w.ceiling, 95);
  const perHeadSeen = num(w.perHeadSeen, 0.35);
  const ids = watchOf(holding, cfg) || [];
  // ⛑ THE BOTTOM OF THE OLD RULE, KEPT EXACTLY: nobody standing is a flat zero and never rolls.
  if (!ids.length) return { pct: 0, terms: [], watch: 0, stealth: 0, watchers: 0, features: 0, nextBody: null, why: "nobody stands watch" };
  const dl = Math.max(0, Number(dangerLevel) || 0);
  const party = Array.isArray(raiders) && raiders.length ? raiders
    : [{ n: Math.max(1, Math.round(dl)), quality: Math.max(1, Math.round(dl / 2)), what: "raiders" }];
  const W = watchStrength(character, holding, { cfg, rules, people, npcs, npcCfg, day });
  const S = stealthStrength(party, { rules, theft, npcs: npcs || people, npcCfg, day });
  const many = S.heads * perHeadSeen;
  const watch = W.total + many;
  // ⛔ SNG-663 §2b — A FORCE THAT CAME BY GATE CANNOT BE QUIET. It walked out of a walled arch a mile and a half
  // outside the town and crossed open road to get here; Aevi's whole reason for the yards is that *"a force can't
  // appear in a market square."* ⛑ ONE TERM ON THE SIDE IT BELONGS TO: their stealth is divided, never the watch
  // multiplied, because what the yard takes away is their surprise and not the defenders' eyesight. ⚠️ And R46a's
  // floor is above this — a hold with nobody on watch returned a flat zero before any of it.
  const openGround = byGate ? Math.max(1, num(w.gateYardOpenGround, 2)) : 1;
  const stealth = Math.max(0.01, S.total / openGround);
  const terms = [...W.terms];
  if (many > 0) terms.push({ label: `${S.heads} of them coming is ${S.heads} chances to be seen`, value: Math.round(many * 10) / 10 });
  const raw = 100 * (watch / (watch + stealth));
  const clamped = Math.max(floor, Math.min(ceil, Math.round(raw)));
  // ⛑ THE HONEST MARGINAL, MEASURED RATHER THAN READ OFF A DIAL: ask the contest again with one more plain
  // hand. In a ratio it falls off by itself, which is why there is no cap any more — and it is never negative,
  // because a body added to the watch side cannot lower a ratio in its own numerator.
  const plainHandW = num(w.plainHand, 0.3);
  const withOne = 100 * ((watch + plainHandW) / (watch + plainHandW + stealth));
  const nextBody = Math.max(0, Math.round(Math.max(floor, Math.min(ceil, Math.round(withOne))) - clamped));
  // ⚠️ THE ROUNDED PAIR IS FOR THE CARD; `raw` IS THE RULE. Two gates in ten minutes went red on a correct
  // engine because I asserted a falling curve against DISPLAY values — first the whole-number `pct`, then this
  // one-decimal `watch`, where each added hand contributes 0.15 and the rounding makes the steps alternate.
  // ⛑ A claim about a rule has to be asked of the rule's own number, so the unrounded pair comes back too.
  return { pct: clamped, terms, byGate: byGate ? { at: byGate.at || null, openGround } : null,
    watch: Math.round(watch * 10) / 10, stealth: Math.round(stealth * 10) / 10,
    raw: { watch, stealth, seen: watch / (watch + stealth) },
    watchers: W.watchers, features: W.features, captain: W.captain, heads: S.heads, stealthTerms: S.terms,
    clampedFrom: clamped !== Math.round(raw) ? Math.round(raw) : null, nextBody };
}

/** ⛔ CCODE-502 (SNG-652 §7) — WHO STANDS WATCH, WHAT THEY BRING, AND WHAT IT ACTUALLY DECIDES.
 *
 *  ⚠️ AND WHAT IT DECIDES IS NOT A PERCENTAGE. Aevi's §7 asks for "Raid seen: 84%" and asked me whether the
 *  watch roll could be expressed as a probability. MEASURED: there is no watch roll. `resolveRaid` opens with
 *  `if (!watchOf(holding, cfg).length)` — one body on watch and the raid is SEEN and met; none and it comes
 *  unseen and simply takes a share. ⛑ Showing a number here would be inventing a rule, which is Erik's to
 *  make; this reports the rule that exists, and says so where a number would have gone.
 *
 *  ⚠️ WHICH ALSO MAKES THE MARGINAL LINE HONEST, and it is not the one the spec expected: the FIRST watcher
 *  is worth everything and the second is worth nothing TO BEING SEEN — they are worth what they bring to the
 *  fight that follows, which is a different question and one the engine does answer.
 *
 *  Returns `{ seen, watchers, named, hands, fromFeatures, stone, defenders, marginal }`. Pure. */
export function watchReadout(character, holding, { cfg = null, people = {}, npcs = null, npcCfg = {}, day = null, rules = {} } = {}) {
  const ids = watchOf(holding, cfg) || [];
  const isUnit = (id) => /^unit:/.test(String(id));
  const isFeature = (id) => !isUnit(id) && /^[a-z_]+:\d+$/.test(String(id));
  const named = ids.filter(id => !isUnit(id) && !isFeature(id))
    .map(id => ({ id, name: people?.[id]?.name || character?.npcRegistry?.[id]?.name || id }));
  const fromFeatures = [...new Set(ids.filter(isFeature).map(id => String(id).split(":")[0]))]
    .map(kind => ({ kind, label: featureDef(kind, cfg)?.label || kind }));
  const hands = ids.filter(isUnit).length;
  // ⛑ WHAT THEY WOULD ACTUALLY MEET THEM WITH — the SAME read `resolveRaid` makes, not a second one. Erik,
  // 2026-09-14: "these aren't just bodies that can hit something — they have skills and abilities they can
  // bring to bear", and `contributionsOf` is how a filtration engineer stops counting as one more sword.
  let defenders = [];
  try {
    // ✅ SNG-657 §2 — THE SAME READ THE RAID MAKES. A card that shows the line at quality 1 while the fight
    // resolves it at their rung is a promise the engine does not keep.
    defenders = contingentsFromPeople(named.map(n => people?.[n.id] || character?.npcRegistry?.[n.id] || { id: n.id, name: n.name }),
      { qualityOf: defenderQuality({ npcs: npcs || people, npcCfg, day, rules }), contributionsOf: (p) => contributionsOf(p, { evidence: true }) });
  } catch { defenders = []; }
  const seen = ids.length > 0;
  return { seen, watchers: ids.length, named, hands, fromFeatures,
    stone: defenceOf(holding, cfg), defenders,
    // ⚠️ WHAT IS STILL TRUE WHATEVER THE ROLL SAYS — and no longer a promise that they WILL be seen.
    // ✅ SNG-655: the number beside this is a CONTEST (`watchOdds`), so this line says what the number means and
    // what the miss costs. The bottom of the old rule is the part that survives: nobody watching is never seen.
    marginal: seen
      ? "if they are missed, a raid simply takes its share — and who stands here decides the fight when they are not"
      : "nobody is watching: a raid here is never seen, whatever the wall is worth" };
}

export function isGuarded(holding, cfg = null) {
  return !!(holding?.defence || (Array.isArray(holding?.garrison) ? holding.garrison.length > 0 : holding?.garrison) || defenceOf(holding, cfg) > 0);
}
/** ⛑ SNG-654 A (Erik 2026-09-25: *"yes on a-d"*) — WHAT A STANDING ROUTE'S CREW IS PAID EACH PASS, and it is one
 *  function because two readers need the same answer: the comparison card FORECASTS this cost before a route is set,
 *  and `upkeepFor` CHARGES it every pass once one is. ⚠️ Two derivations of one number is how a card and an engine
 *  come to disagree — the defect I have repaired in four other places in this project.
 *
 *  ⛔ AND A CARRIER WHO IS ALREADY ONE OF THE HOLD'S HANDS IS NOT PAID TWICE: `upkeepFor` pays `wagePerHand` for
 *  everyone in `crew`, so a route staffed from the hold's own hands adds nothing, and one staffed from outside adds
 *  their keep. ⚑ `crew` may be a list of ids (a route that is set) or a COUNT (a forecast of one that is not). PURE. */
export function crewKeepPerPass(holding, cfg = null, { crew = null } = {}) {
  const wage = Number(cfg?.growth?.wagePerHand) || 0;
  const hands = new Set((Array.isArray(holding?.crew) ? holding.crew : []).map(String));
  const listed = Array.isArray(crew) ? crew.map(String)
    : Array.isArray(holding?.route?.crew) ? holding.route.crew.map(String) : null;
  const count = listed == null && Number.isFinite(Number(crew)) ? Math.max(0, Math.floor(Number(crew))) : null;
  // ⚠️ A FORECAST CANNOT KNOW WHO WILL WALK, so it charges for all of them — the pessimistic end, and the honest one
  // for a player deciding whether to set the route at all.
  const alreadyPaid = listed ? listed.filter(id => hands.has(id)).length : 0;
  const paidFor = listed ? listed.length - alreadyPaid : (count || 0);
  return { wage, paidFor, alreadyPaid, keep: Math.round(paidFor * wage * 100) / 100 };
}

export function upkeepFor(holding, cfg) {
  if (!holding || !cfg) return 0;
  const u = holding.upkeepCost ?? (cfg.upkeepByKind || {})[holding.kind];
  const guards = Array.isArray(holding.garrison) ? holding.garrison.length : 0;   // people on watch cost keep; sentries (a feature) do not
  const perGuard = Number(cfg.growth?.garrisonUpkeepPerHand) || 0;
  // ⛔ SPEC_hold_costs §2: every feature that STANDS costs its keep — inherited and granted included ("you can be given a keep
  // and still not afford to man it"). §5: a hand asked to come and work is paid (wagePerHand). A build in progress costs nothing yet.
  let feats = 0;
  for (const f of featuresOf(holding)) { const def = featureDef(f.kind, cfg); feats += (Number(def?.upkeep) || 0) * (Number(f.count) || 1) * levelMult(f, def, "upkeep"); }   // CCODE-452
  const hands = Array.isArray(holding.crew) ? holding.crew.length : 0;
  const wage = Number(cfg.growth?.wagePerHand) || 0;
  // ⛑ SNG-654 A — AND A STANDING ROUTE'S CARRIERS ARE HANDS BEING PAID. ⚠️ Zero on every hold that has no route,
  // which is every hold in every save today, so nothing already standing pays a crystal more for this.
  const road = crewKeepPerPass(holding, cfg).keep;
  // ⛔ CCODE-450: a tenth less while someone keeps the accounts
  return Math.max(0, ((Number(u) || 0) + guards * perGuard + feats + hands * wage + road) * workMods(holding).upkeepMult);
}
export function storeTotal(holding) {
  return Object.values(holding?.store || {}).reduce((a, n) => a + (Number(n) || 0), 0);
}
export function unitWorth(goods, { economy = null, regionId = null, cfg = null } = {}) {
  const base = Number(economy?.worthBands?.[cfg?.unitWorthBand || "useful"]);
  if (!Number.isFinite(base)) return null;
  const d = (regionId && regionDemand(economy, regionId, goods)) || { need: "ordinary", scarcity: "ordinary" };
  const nm = Number(economy?.priceModel?.need?.[d.need]), sm = Number(economy?.priceModel?.scarcity?.[d.scarcity]);
  if (!Number.isFinite(nm) || !Number.isFinite(sm)) return null;
  return { each: Math.round(base * nm * sm * 100) / 100, need: d.need, scarcity: d.scarcity };
}
/** ⛑ SNG-654 A — WHAT A BASKET OF GOODS FETCHES AT A REGION'S PRICES. `storeWorth` asked this of a store; a
 *  route asks it of what a hold PRODUCES, and of what a load carries. ⚠️ `null` is "nothing here has a price",
 *  never 0 — the distinction the whole comparison rests on. PURE. */
export function worthOfGoods(goods = null, { economy = null, regionId = null, cfg = null } = {}) {
  let total = 0, any = false;
  for (const [g, n] of Object.entries(goods || {})) {
    const w = unitWorth(g, { economy, regionId, cfg });
    if (!w) continue;
    any = true; total += (Number(n) || 0) * w.each;
  }
  return any ? Math.round(total) : null;
}
export function storeWorth(holding, { economy = null, regionId = null, cfg = null } = {}) {
  return worthOfGoods(holding?.store || {}, { economy, regionId, cfg });
}
/** ⛔ CCODE-500 (SNG-652 §6) — THE CHANCE A RAID COMES THIS PASS, AND WHY.
 *
 *  ⚠️ IT WAS INLINE IN `tickStore`, so nothing could show it. Erik's whole ask for this section is a
 *  trade-off he can SEE — "run it lean when you're exposed, and stock up when you're walled" — and a
 *  trade-off you cannot read is not a decision. ⛑ The terms come back NAMED, the way a roll's breakdown does,
 *  so the readout says which of them is costing you rather than printing a bare percentage.
 *
 *  Same product and same order as the tick pays; this IS what the tick asks. Pure but for `keeperTierOf`,
 *  which reads the registry it is handed. */
export function raidChanceFor(character, holding, { cfg = null, dangerLevel = 0, people = {}, npcCfg = {}, day = null, total = null, fullAt = null } = {}) {
  const raid = cfg?.raid || null;
  const worth = total != null ? Number(total) : Object.values(holding?.store || {}).reduce((n, v) => n + (Number(v) || 0), 0);
  const cap = Math.max(1, Number(fullAt != null ? fullAt : cfg?.fullAt) || 40);
  const terms = [];
  if (!raid || !(worth > 0) || !(Number(dangerLevel) > 0)) {
    return { chance: 0, terms, keeperTier: null,
      why: !(worth > 0) ? "nothing in the store to take" : !(Number(dangerLevel) > 0) ? "nowhere near trouble" : "no raid dials authored" };
  }
  const fill = Math.min(1, worth / cap);
  let p = (Number(raid.base) || 0) * Number(dangerLevel) * fill;
  terms.push({ label: `the ground here (danger ${dangerLevel})`, mult: Number(dangerLevel) });
  terms.push({ label: `how full the store is (${Math.round(fill * 100)}%)`, mult: fill });
  const guarded = isGuarded(holding, cfg);
  if (guarded) { const m = Number.isFinite(Number(raid.defendedMult)) ? Number(raid.defendedMult) : 0.5; p *= m; terms.push({ label: "it is guarded", mult: m }); }
  // ⛔ v2 §1 — "successful places that don't have a strong leader are targets": the KEEPER joins the product. An
  // unkept hold reads `_none`; a keeper of unknown tier reads `_default`, never as absent.
  const tier = holding.steward ? keeperTierOf(character, holding, { npcs: people, npcCfg, day }) : null;
  const km = raid.keeperMult || null;
  if (km) {
    const m = Number(holding.steward ? (tier && km[tier]) ?? km._default : km._none);
    if (Number.isFinite(m)) { p *= m; terms.push({ label: holding.steward ? `${tier || "a"} keeper holds it` : "nobody keeps it", mult: m }); }
  }
  // ⛔ ERIK_holds_features §5 — A HOLD THAT WATCHES ANOTHER. "He built the Whistling Woman to watch over it": while the
  // watcher stands (not failing, and keeps a watch of its own — stone does not see) the watched hold raids less; a
  // watcher that is lost leaves it MORE exposed. A reason to defend a post that produces nothing.
  const watcher = (character?.holdings || []).find(o => o && o !== holding && o.watches === holding.id);
  if (watcher) {
    const standing = watcher.condition !== "failing" && watchOf(watcher, cfg).length > 0;
    const m = Number(standing ? raid.watchedMult : raid.watcherLostMult);
    if (Number.isFinite(m)) { p *= m; terms.push({ label: standing ? `${watcher.name || "another hold"} watches over it` : `${watcher.name || "the hold that watched it"} has fallen quiet`, mult: m }); }
  }
  return { chance: Math.max(0, Math.min(1, p)), terms, keeperTier: tier, guarded, fill, why: null };
}

/** ⛔ CCODE-500 — WHAT A RAID WOULD COST, AND HOW OFTEN. The spec's own formula: chance × takeShare × what the
 *  store is worth. ⬜ The detection term it names belongs to §7's watch, which is not built — so it is absent
 *  here rather than guessed at, and this says so instead of quietly pricing it in.
 *
 *  `everyN` is the reciprocal, because "1 raid in 25 passes" is the sentence a player can act on and "4%" is
 *  not. Pure. */
export function raidRisk(character, holding, { cfg = null, economy = null, regionId = null, dangerLevel = 0, people = {}, npcCfg = {}, day = null, rules = null, npcs = null } = {}) {
  const units = Object.values(holding?.store || {}).reduce((n, v) => n + (Number(v) || 0), 0);
  const rc = raidChanceFor(character, holding, { cfg, dangerLevel, people, npcCfg, day, total: units });
  const worth = storeWorth(holding, { economy, regionId, cfg });
  const share = Number.isFinite(Number(cfg?.raid?.takeShare)) ? Number(cfg.raid.takeShare) : 0.5;
  // ⚠️ ONE DECIMAL, NOT A WHOLE NUMBER: on the live saves this cost is 0.5 a pass and rounding it to an integer put
  // “~0 a pass” on the card — which reads as “no risk” for a hold that is losing half a crystal every pass.
  const expected = worth != null ? Math.round(rc.chance * share * worth * 10) / 10 : null;
  // ✅ SNG-652 §6 — THE DETECTION TERM, which this function was written without and said so: *"the detection term it
  // names belongs to §7's watch, which is not built — so it is absent here rather than guessed at."* §7's watch is
  // built (CCODE-507; Erik's ruled contest `seen = watch ÷ (watch + stealth)`), so the term can be READ.
  //
  // ⚠️ AND THE SPEC'S FORM IS OPTIMISTIC. "raid chance × (1 − detection %)" treats a seen raid as a raid that took
  // nothing; `resolveRaid` treats it as a raid that was MET — a fight, and a fight you lose still loses the share. So
  // both ends come back: `expectedLoss` is unchanged (every raid takes its share) and `expectedLossWatched` is the
  // spec's (every raid your watch sees is beaten off). The truth is between them, and the card says so in words
  // rather than picking one and calling it the number.
  // ⛑ Only when a caller hands over `rules`, because the contest's dials live in `rules.death.watch` — a caller
  // without them sees exactly the readout it saw before.
  let seen = null, watched = null;
  if (rules && rc.chance > 0) {
    try {
      const wo = watchOdds(character, holding, { cfg, rules, dangerLevel, people, npcs: npcs || people, npcCfg, day });
      if (wo && wo.pct > 0) {
        seen = { pct: wo.pct, raw: wo.raw?.seen ?? wo.pct / 100, watchers: wo.watchers, features: wo.features };
        watched = worth != null ? Math.round(rc.chance * (1 - (wo.raw?.seen ?? wo.pct / 100)) * share * worth * 10) / 10 : null;
      }
    } catch { seen = null; watched = null; }
  }
  return { chance: rc.chance, terms: rc.terms, why: rc.why,
    everyN: rc.chance > 0 ? Math.round(1 / rc.chance) : null,
    takeShare: share, worth, expectedLoss: expected, seen, expectedLossWatched: watched,
    wouldTake: worth != null ? Math.round(share * worth) : null };
}

/** ⛔ ERIK 2026-09-06 — RUNNER FEES. "Enough to maintain the post minimally; the more traffic, the more revenue; the
 *  waygate here will bring a lot more runner traffic as word gets out." A hold with a `service: true` feature (a relay
 *  station) earns max(feePerPass, its own upkeep) — a post's upkeep is authored at 0, so 'minimally' means the garrison's
 *  keep — times traffic: 1 + trafficPerStation per other service hold you keep + gateTraffic × ramp, the ramp climbing
 *  over wordPasses while a NETWORK waygate stands within gateWithinDays. PURE: the tick owns the pass counter. */
export function serviceIncome(character, holding, { cfg = null, locations = {}, passes = 0 } = {}) {
  const r = cfg?.relay;
  if (!r || !holding) return null;
  const stations = featuresOf(holding).filter(f => featureDef(f.kind, cfg)?.service);
  if (!stations.length) return null;
  const others = (character?.holdings || []).filter(o => o && o.id !== holding.id && featuresOf(o).some(f => featureDef(f.kind, cfg)?.service)).length;
  const here = holding.locationId ? locations?.[holding.locationId] : null;
  const within = Number.isFinite(Number(r.gateWithinDays)) ? Number(r.gateWithinDays) : 2;
  const gate = here ? Object.values(locations || {}).find(l => l && isNetworkGate(l) && (walkingDays(here, l) ?? Infinity) <= within) : null;
  const ramp = gate ? Math.min(1, Math.max(0, Number(passes) || 0) / Math.max(1, Number(r.wordPasses) || 20)) : 0;
  const traffic = 1 + (Number(r.trafficPerStation) || 0) * others + (Number(r.gateTraffic) || 0) * ramp;
  const base = Math.max(Number(r.feePerPass) || 0, upkeepFor(holding, cfg) || 0);
  return { crystal: Math.round(base * traffic), traffic, gate: gate?.id || null, ramp, stations: stations.length };
}

/* ═════ ARREARS — WHAT A HOLD OWES, AND THE THREE WAYS IT COMES DOWN ═════
 *
 * ⛔ ERIK 2026-09-30: *"'in arrears 4' — not sure, because I can't seem to do anything about it."* He was right that
 * there was nothing to do. ⛑ MEASURED BEFORE BUILDING, and Aevi's reading (item 12) is exact: THREE places added to
 * `arrears` and **not one anywhere took any away** — engine, app and reconcile, all of it. A number that could only
 * grow, sitting on a hold that was thriving.
 *
 * ⛑ It comes down three ways now: the hold pays it out of what it earned before anything is kept, the player can pay it
 * from their own purse, and it SAYS WHAT IT IS FOR. The third is not decoration — a debt with no reason attached is
 * precisely the thing nobody can act on, which is what he reported.
 */

/** ⛔ OWE IT, AND SAY WHY. Every add goes through this one door, so the reason is never optional. Mutates. */
export function oweIt(holding, amount, why, day = null) {
  const n = Math.max(0, Math.round(Number(amount) || 0));
  if (!holding || !(n > 0)) return 0;
  holding.arrears = (Number(holding.arrears) || 0) + n;
  const owed = Array.isArray(holding.arrearsWhy) ? holding.arrearsWhy : (holding.arrearsWhy = []);
  // ⛑ the same reason on the same day is ONE line that grows, not a list of identical sentences
  const last = owed[owed.length - 1];
  if (last && last.why === why && last.day === (day ?? null)) last.n += n;
  else owed.push({ n, why: String(why || "unpaid"), day: day ?? null });
  holding.arrearsWhy = owed.slice(-6);
  return n;
}

/** ⛑ WHAT IT IS OWED FOR, in the hold's own words — newest first, short enough for a row. PURE.
 *  ⚠️ A hold carrying `arrears` from before this was written has no reasons at all; it says so rather than nothing. */
export function arrearsSaid(holding) {
  const owed = Math.max(0, Number(holding?.arrears) || 0);
  if (!owed) return null;
  const why = [...(Array.isArray(holding?.arrearsWhy) ? holding.arrearsWhy : [])].reverse();
  if (!why.length) return `${owed} owed, from before the reasons were written down`;
  return `${owed} owed — ${why.slice(0, 2).map(w => `${w.why}${Number.isFinite(Number(w.day)) ? ` on day ${Math.round(w.day)}` : ""} (${w.n})`).join("; ")}`;
}

/** ⛔ PAY IT DOWN, from a purse — the player's on the button, the hold's takings in the tick.
 *  ⛑ PARTIAL IS THE COMMON CASE and is not a refusal: a hold that owes 40 and earned 12 gets twelve closer. Mutates. */
export function payArrears(character, holding, { regionId = null, economy = null, upTo = null } = {}) {
  const owed = Math.max(0, Number(holding?.arrears) || 0);
  if (!owed) return { ok: false, why: "nothing is owed here", paid: 0 };
  const want = upTo == null ? owed : Math.min(owed, Math.max(0, Math.round(Number(upTo) || 0)));
  if (!(want > 0)) return { ok: false, why: "nothing to pay against it", paid: 0, owed };
  // ⛑ through `payAt`, the one door into the purse — the place's own money first, else that place's worse rate
  const r = payAt(character, want, regionId, economy);
  if (!r.ok) return { ok: false, why: r.why, paid: 0, owed };
  const left = Math.max(0, owed - want);
  if (!(left > 0)) { delete holding.arrears; delete holding.arrearsWhy; }
  else {
    holding.arrears = left;
    // ⛑ the OLDEST reasons clear first, so the line that remains describes the debt that remains
    let spend = want;
    const why = Array.isArray(holding.arrearsWhy) ? holding.arrearsWhy : [];
    while (spend > 0 && why.length) {
      if (why[0].n > spend) { why[0].n -= spend; spend = 0; } else { spend -= why[0].n; why.shift(); }
    }
    holding.arrearsWhy = why;
  }
  return { ok: true, paid: want, said: saidPaid(r), left,
    note: `${holding.name || holding.id} paid ${want} against what it owed — ${left ? `${left} still owing` : "the debt is clear"}.` };
}

/** ⛔ WHAT SHARE OF THE STORE GOES TO MARKET IN A PASS — ONE DEFINITION, because there are two readers and
 *  they were two copies. `tickStore` does the selling; `holdingLedger` PROJECTS it onto the card as "income
 *  vs keep". ⚠️ Erik's screenshot caught them disagreeing an hour after the rule changed: the tick had been
 *  taught that the hands sell (CCODE-469) and the panel still read `steward ? keeperSells : 0`, so a hold
 *  that now earns showed "−12 (0 in, 12 out)" — the old design's exact sentence, on a card describing new
 *  behaviour. ⛑ A keeper sells `keeperSells`; the hands sell `handsSell`; a place with nobody on it sells
 *  nothing, which is the part of the old rule that was always right. PURE. */
export function sellShareFor(holding, cfg, { ignoreRoute = false } = {}) {
  if (!holding) return 0;
  // ⛔ SNG-665 — ERIK 2026-09-29 WITHDREW THE RULE THAT STOOD HERE, in as many words: *"No — a keeper does NOT hold the
  // entire stock while a trade route runs."* It read `if (a route stands) return 0`, on the reasoning that the stock
  // policy IS the route and a second boolean beside it would drift. That reasoning was fine and the rule was still
  // wrong, because it left no way to send LESS: it was all or nothing.
  // ⚠️ WHAT IT DID IN PLAY: Loki's THRIVING Annex earned nothing for 26 passes while paying its keep every one of them,
  // because its cart is 75.7 days each way and every unit was being held for it. He reported it as lost income.
  // ⛑ WHAT REPLACES IT is `allocatePass` in caravan.js: runs ask for units a pass, the keep is covered first (Erik's
  // toggle), and whatever no run asked for sells here exactly as it always did. `ignoreRoute` stays in the signature
  // because callers pass it, and it now names nothing — there is no route bar left to ignore.
  void ignoreRoute;
  if (holding.steward) return Math.max(0, Math.min(1, Number(cfg?.keeperSells ?? 0.5)));
  const hands = (holding.crew || []).length + (holding.garrison || []).length;
  if (hands > 0) return Math.max(0, Math.min(1, Number(cfg?.handsSell ?? 0.25)));
  return 0;
}

/* ═════ SNG-666 — HOLDS GROW: CLEAR GROUND, THEN BUILD ON IT ═════
 *
 * ✅ ERIK 2026-09-29: *"there is supposed to be a way to clear more ground (or prepare space) for new features. Adding
 * space and filling it with features is how your holds grow."*
 *
 * ⛔ THE HOLE, MEASURED BY AEVI AND CONFIRMED HERE: `addFeature` works, `roomRefusal` names the way out — *"it would have
 * to become a hamlet, which has N more"* — and **neither way out existed**. Nothing added a spot; nothing raised a
 * frame. Loki's Annex is a post (2) on legs (2) with two features, so every build was refused and there was no door.
 *
 * ⚠️ AND THE CONSTRAINT `slots.earnedNotBought` WRITES DOWN ITSELF: *"ROOM IS WON, NEVER PURCHASED… if a rung can be
 * bought the ladder collapses into money."* So clearing is WORK — hands at it, over passes — and the goods are a cost
 * beside the work, never a price that buys a rung. A hold with a full purse and nobody to swing a tool clears nothing.
 */

/** ⛑ WHAT CLEARING A SPOT COSTS AND HOW LONG IT TAKES, at this hold's rung.
 *
 *  ⬜ AEVI RESERVED THE NUMBERS (§2.5: *"Authored by me once you've built the reader"*) and gave a starting shape: base
 *  goods × (rung index + 1), passes 2 + rung index, at two average hands. That shape is implemented here so the feature
 *  WORKS today and Erik can grow the Annex — and `holdStore.slots.clearing` overrides every part of it the moment she
 *  authors one, which is the point of measuring it for her rather than choosing it. PURE. */
export const CLEARING = { baseGoods: { raw_material: 6 }, basePasses: 2, atHands: 2, budgets: ["defence", "production", "community", "open"] };

export function clearingQuote(holding, cfg = null) {
  const room = roomOf(holding, cfg);
  if (!room) return { ok: false, why: "no ladder is authored, so this hold has no rungs to grow through" };
  const C = cfg?.slots?.clearing || null;
  const idx = Math.max(0, Number(room.rungIndex) || 0);
  const base = C?.baseGoods && typeof C.baseGoods === "object" ? C.baseGoods : CLEARING.baseGoods;
  const goods = {};
  for (const [g, n] of Object.entries(base)) goods[g] = Math.max(1, Math.round((Number(n) || 0) * (idx + 1)));
  const passes = Math.max(1, Math.round(Number(C?.basePasses ?? CLEARING.basePasses) + idx));
  const budgets = Array.isArray(C?.budgets) && C.budgets.length ? C.budgets : CLEARING.budgets;
  // ⛔ A MOVING HOLD GROWS ITS FRAME INSTEAD (§2.3). "Prepare space" for legs, a hull, a lift is the same job wearing the
  // frame's name — and `roomOf` already says WHICH of the two is binding, so the card never offers the one that would
  // add nothing. ⚠️ The Standing Annex is a post (2) on legs (2): a new rung would give it nothing. Its growth is legs.
  const onFrame = room.boundBy === "frame";
  return {
    ok: true, goods, passes, atHands: Math.max(1, Number(C?.atHands ?? CLEARING.atHands)), budgets,
    rung: room.rung, rungIndex: idx, onFrame, frame: room.frame || null,
    authored: !!C,                                   // ⛑ says plainly whether these are Aevi's numbers or my reading of her shape
    label: onFrame
      ? `Build out the ${room.frame || "frame"}`
      : "Clear a new spot",
    said: onFrame
      ? `${room.frame ? `Its ${room.frame} carry ${room.frameSlots}` : "Its frame is full"} — building them out adds one more place to put something.`
      : `${room.used} of ${room.slots} places are taken. Clearing ground adds one more.`,
  };
}

/** ⛔ START THE WORK. It is a job at the hold, not a purchase: the goods are taken now and the PASSES are what it costs.
 *  ⚠️ Refused when the hold is not actually full, because clearing ground you are not using is not a thing to spend on. */
export function startClearing(character, holding, { budget = "open", cfg = null, day = null } = {}) {
  const q = clearingQuote(holding, cfg);
  if (!q.ok) return q;
  if (holding.clearing) return { ok: false, why: "ground is already being cleared here", already: true };
  if (!q.budgets.includes(String(budget))) return { ok: false, why: `"${budget}" is not one of the budgets` };
  const short = [];
  for (const [g, n] of Object.entries(q.goods)) {
    const have = Math.max(0, Number(holding.store?.[g]) || 0);
    if (have < n) short.push(`${n - have} more ${String(g).replace(/_/g, " ")}`);
  }
  if (short.length) return { ok: false, why: `the store needs ${short.join(" and ")}`, short };
  for (const [g, n] of Object.entries(q.goods)) {
    holding.store[g] = Math.max(0, (Number(holding.store[g]) || 0) - n);
    if (!(holding.store[g] > 0)) delete holding.store[g];
  }
  holding.clearing = { budget: String(budget), progress: 0, passes: q.passes, startedDay: day, onFrame: !!q.onFrame, frame: q.frame || null };
  return { ok: true, clearing: holding.clearing, quote: q,
    said: q.onFrame
      ? `Work has started on the ${q.frame || "frame"}. About ${q.passes} pass${q.passes === 1 ? "" : "es"} with ${q.atHands} hands at it.`
      : `Ground is being cleared. About ${q.passes} pass${q.passes === 1 ? "" : "es"} with ${q.atHands} hands at it.` };
}

/** ⛔ WHO IS ACTUALLY AT THE CLEARING — and there is exactly ONE of these now.
 *
 *  ⛑ ERIK, 2026-10-01: *"it says Cy is delegated, but no one is working the legs expansion?"* — and he was reading a
 *  screen that counted `crew + garrison` while this tick counted `posted ∪ charged-with-growth`. Driven on his own
 *  save: the legs advance 0% → 25% a pass with Cy on them, under a line reading **"nobody is at it"**. The work was
 *  never stalled; the sentence about it was wrong, which is the worse of the two failures because it argues a player
 *  out of a thing that works.
 *
 *  ⚠️ THREE WAYS SOMEBODY IS AT IT, and a person counts ONCE however many of them name them:
 *    • **posted** — they live and work here (the crew and the watch), so the hold's hands are on its own growth;
 *    • **put** — `clearing.hands[]`, somebody sent to this job by name. This did not exist, which is the other half of
 *      what he asked for; it lives on the clearing record so stopping the work frees them with it;
 *    • **delegated** — charged with this hold's GROWTH on the Work tab (Aevi item 8). One person holding two charges
 *      for the one purpose is one hand, not two — a duplication bug must never read as a speed bonus. */
export function clearingHands(character, holding) {
  const seen = new Set();
  const take = (list) => {
    const out = [];
    for (const raw of Array.isArray(list) ? list : []) {
      const id = raw == null ? "" : String(raw.id ?? raw);
      if (!id || seen.has(id)) continue;
      seen.add(id); out.push(id);
    }
    return out;
  };
  const posted = take([...(Array.isArray(holding?.crew) ? holding.crew : []),
    ...(Array.isArray(holding?.garrison) ? holding.garrison : [])]);
  const put = take(holding?.clearing?.hands);
  let delegated = [];
  // ⛑ a save with no assignments at all must not throw a card over
  try { delegated = take(chargedWith(character, holding?.id, "growth")); } catch { delegated = []; }
  return { posted, put, delegated, ids: [...posted, ...put, ...delegated], n: seen.size };
}

/** ⛔ PUT SOMEBODY ON THE CLEARING, or take them off — the control Erik could not find, because it did not exist.
 *  ⚠️ Refused when no clearing is under way: these hands live ON that record, so there is nothing to join. */
export function setClearingHands(character, holding, ids) {
  if (!holding?.clearing) return { ok: false, why: "no work is under way here to put them to" };
  const clean = [...new Set((Array.isArray(ids) ? ids : []).map(x => String(x)).filter(Boolean))];
  if (clean.length) holding.clearing.hands = clean;
  else delete holding.clearing.hands;
  return { ok: true, hands: clean, at: clearingHands(character, holding).n };
}

/** ⛔ A PASS OF THE WORK, weighted by the hands actually at it — §2.1's *"progress weighted by their hand at the clearing
 *  duty"*. ⛑ Nobody at it is no progress: that is what makes this WORK rather than a timer, and what keeps a rung from
 *  being bought. Returns a note when the spot lands. */
export function clearingTick(character, holding, { cfg = null, hands = null, day = null } = {}) {
  const c = holding?.clearing;
  if (!c) return null;
  const q = clearingQuote(holding, cfg);
  // ✅ AEVI item 8 + ⛔ ERIK 2026-10-01 — WHO IS AT IT IS `clearingHands`, AND THE SCREEN ASKS THE SAME FUNCTION.
  // This block used to compute the answer here; the card computed a different one four files away and told Erik
  // "nobody is at it" while this line advanced the legs. When two callers compute one thing, there must be one of it.
  const at = hands != null ? Math.max(0, Number(hands) || 0) : clearingHands(character, holding).n;
  if (at <= 0) return { stalled: true, note: null };
  const perPass = at / Math.max(1, Number(q.atHands) || 2) / Math.max(1, Number(c.passes) || 1);
  c.progress = Math.min(1, (Number(c.progress) || 0) + perPass);
  if (c.progress < 1) return { stalled: false, note: null, progress: c.progress };
  delete holding.clearing;
  if (c.onFrame) {
    holding.frameRaised = Math.max(0, Number(holding.frameRaised) || 0) + 1;
    return { stalled: false, cleared: true, onFrame: true, note: `The ${c.frame || "frame"} at ${holding.name || holding.id} will carry one more.` };
  }
  holding.spotsCleared = Math.max(0, Number(holding.spotsCleared) || 0) + 1;
  holding.slotBudgets = holding.slotBudgets && typeof holding.slotBudgets === "object" ? holding.slotBudgets : {};
  holding.slotBudgets[c.budget] = Math.max(0, Number(holding.slotBudgets[c.budget]) || 0) + 1;
  return { stalled: false, cleared: true, budget: c.budget, note: `Ground is cleared at ${holding.name || holding.id} — one more place to put something.` };
}

/* ⛔ PROMOTION IS ALREADY BUILT, AND I NEARLY WROTE IT AGAIN. `promotionOffer` and `promoteHolding` are above, wired
 * to the card's own button since CCODE-429 — and stricter than the pair I had drafted here: full AND thriving AND
 * thriving for a season, offered rather than applied, and never when the FRAME binds. §2.2 was done before this spec
 * was written. `node --check` caught the duplicate identifier, which is the cheapest way I have ever caught this.
 * ⛑ What §2 actually needed was the half that did not exist: clearing, and a cleared spot COUNTING toward the room.
 */

/** ⛑ SNG-652 §6 — THE STOCK POLICY, per good or for the whole store: `keepAll`, `keepUpTo` (with `keep`), or
 *  `sellAll`. A per-good row wins over the store's; absent is `sellAll`, which is exactly what every hold does today.
 *
 *  ⚠️ IT IS NOT A SHARE AND NOT A PRICE. `keeperSells` says how much of the store a keeper can MOVE in a pass
 *  (Erik's correction, twice); this says how much she is ALLOWED to. The two compose — see `sellPlanFor`. PURE. */
export function stockPolicyFor(holding, goods = null) {
  const s = holding?.stock && typeof holding.stock === "object" ? holding.stock : null;
  const per = goods && s?.goods && typeof s.goods === "object" ? s.goods[goods] : null;
  const row = per || s?.all || null;
  const named = String(row?.policy || "");
  const policy = ["keepAll", "keepUpTo", "sellAll"].includes(named) ? named : "sellAll";
  const keep = Number.isFinite(Number(row?.keep)) ? Math.max(0, Math.floor(Number(row.keep))) : 0;
  return { policy, keep, from: per ? "goods" : (s?.all ? "all" : "default") };
}

/** ⛔ WHAT THE KEEPER SELLS THIS PASS, GOOD BY GOOD — the one plan the tick carries out and the card shows. Two
 *  numbers meet here: her CAPACITY (`sellShareFor` × what is there) and what the POLICY permits. She sells the
 *  smaller.
 *
 *  ⚡ `keepUpTo` sells the excess over `keep`, so a hold told to keep 20 sells down toward 20 and then stops — which
 *  is the trade-off Erik asked to be able to read: stock is worth more on a caravan and worth less in a shed a raid
 *  can reach. ⚠️ A hold with no policy sells its share, exactly as it does today. PURE. */
export function sellPlanFor(holding, cfg = null, { ignoreRoute = false } = {}) {
  const share = sellShareFor(holding, cfg, { ignoreRoute });
  const goods = {};
  let units = 0;
  for (const [g, n] of Object.entries(holding?.store || {})) {
    const have = Number(n) || 0;
    if (!(have > 0)) continue;
    const p = stockPolicyFor(holding, g);
    const capacity = Math.round(have * share);
    const allowed = p.policy === "keepAll" ? 0
      : p.policy === "keepUpTo" ? Math.max(0, have - p.keep)
      : have;
    const sell = Math.max(0, Math.min(capacity, allowed));
    if (sell > 0) { goods[g] = sell; units += sell; }
  }
  return { share, goods, units, any: units > 0 };
}

export function tickStore(character, holding, { cfg = null, economy = null, regionId = null, dangerLevel = 0, rng = Math.random, day = null, density = null, meaning = 0, people = {}, npcCfg = {}, locations = {}, rules = {}, kitDeps = null, power = null, powers = null,
  divert = null } = {}) {   // ✅ SNG-665: `caravan.divertToRuns`, handed in — this file cannot import caravan.js without a cycle
  // ⛔ SNG-657 §3 — `power` WAS PASSED HERE AND DESTRUCTURED AWAY. `worldtick` has computed
  // `raiderPowerAt(loc.id, …)` and handed it to this function since SNG-634 C1, and the signature had no such
  // parameter — so it vanished, `resolveRaid` was called without it, and EVERY RAID IN THE GAME WAS THE
  // ANONYMOUS ONE. SNG-634 C1's named raid, CCODE-509's leader at the core of the party, SNG-655's stealth read
  // of that leader's crafts and `raid.leaderFights` itself have never once fired in play.
  // ⚠️ Four doors: produced, handed over, and never read. The one missing word is the whole of it.
  const keeperFloorEffects = (() => { try { const t = holding?.steward ? keeperTierOf(character, holding, { npcs: people, npcCfg, day }) : null; const fl = holding?.steward ? keeperFloorFor(t, cfg?.growth) : null; return fl ? { keeperFloor: fl } : null; } catch { return null; } })();
  if (!holding || !cfg) return null;
  const out = { yielded: null, upkeep: 0, short: 0, raid: null, full: false, justFull: false };
  // ✅ features: a post with a mine yields — every material feature adds its goods beside the hold's own kind
  // ⛔ CCODE-450: a quarter more while someone tends it — said on the yield, so the store line and the news agree
  // ⛑ SNG-654 A — THE ONE PRODUCER. This was inline here, and a route's value is the same number: what the hold
  // makes in a pass. Two derivations of that would be a card and a tick that disagree.
  const ys = producesPerPass(holding, cfg, { density });
  for (const y of ys) {
    if (!(y.units > 0)) continue;
    holding.store = holding.store && typeof holding.store === "object" ? holding.store : {};
    holding.store[y.goods] = (Number(holding.store[y.goods]) || 0) + y.units;
  }
  out.yielded = ys.length ? ys[0] : null;
  out.yields = ys;
  // ✅ SNG-666 §2.1 — AND A PASS OF THE CLEARING, if hands are at it. ⛑ In `tickStore` because that is where a hold's pass
  // already happens, and because the goods it cost came off this same store. Nobody at it is no progress — which is what
  // keeps a rung earned rather than bought, the rule `slots.earnedNotBought` writes down in capitals.
  if (holding.clearing) {
    const cl = clearingTick(character, holding, { cfg, day });
    if (cl?.note) { out.cleared = cl; queueHoldingEvent(character, cl.note); }
    else if (cl?.stalled) out.clearingStalled = true;
  }
  // ✅ SNG-665 §1.1 — AND THE RUNS TAKE THEIR SHARE OF **THIS PASS'S PRODUCT**, here, before the keeper sells any of it.
  //
  // ⛔ MY FIRST CUT SCRAPED IT OFF THE SHELF AFTERWARDS, in `runStandingRoutes`, which runs later in the tick. Measured
  // on Loki's Annex: the keeper sold its share, the run then drew from what was left, and the hold went
  // THRIVING → HOLDING in a single pass with its product halved — a run starving the hold, which §1.4 forbids in as
  // many words. ⛑ Drawn from the product, the run and the keeper are dividing one pass's work instead of competing
  // over a shelf, and `allocatePass` — the same function the screen prints — decides the split.
  // ⚠️ HANDED IN, NOT IMPORTED: `caravan.js` imports this file, so importing it back would be a cycle. `worldtick`
  // assembles both and passes `divert` — an explicit dependency rather than a module-level hook nobody can see.
  if (typeof divert === "function" && Array.isArray(holding.runs) && holding.runs.length) {
    try { out.toRuns = divert(character, holding, { cfg, economy, locations, density, powers, rules, day }) || 0; }
    catch (err) { console.warn("[runs] the pass was not divided:", err.message); }   // prose-cap-ok: a console diagnostic
  }
  // ✅ R46b: what the pilgrims leave, before the keep is paid — attendance is an earning shape beside production.
  // ⛔ A KEEPER SELLS — that is what a keeper IS. Measured before this: a thriving enterprise kept by a
  // steward drained 14 crystal a pass forever while its entire output sat in a shed, because `tickStore`
  // debited upkeep and credited nothing. 100 raw material worth 400 crystal, stranded, and the purse falling.
  // ⚑ Erik: "that should be far outweighed by what she would bring in from selling her wares and labor."
  // ⚠️ NOT THE WHOLE STORE, ON PURPOSE: 8 raw material is 32 in the valley and 115 in the Gearlands, and a
  // keeper who cleared the shelves every pass would make a caravan pointless. She sells the week's work here
  // and keeps stock back — the surplus is what a caravan carries somewhere better.
  // ⛔ ERIK'S RULING (CCODE-469): "It should still make income without a keeper." The line below used to read
  // "no keeper means no sale, which is the whole meaning of having none" — and the Standing Annex proved what
  // that costs: thriving, a watchtower, a shrine, a hand and a guard on the ground, seven raw material in the
  // shed, four in arrears, and nothing coming in. ⚠️ "No keeper" was being read as "nobody there", and the
  // record plainly said otherwise.
  // ⛑ SO THE HANDS SELL, AT HALF WHAT A KEEPER SELLS. A keeper is still worth having — twice the turnover,
  // and only a keeper lifts the condition floor — but a place with people in it is no longer a place that
  // earns nothing. ⛔ AND A PLACE WITH NOBODY IN IT STILL EARNS NOTHING, which is the part of the old rule
  // that was right: an empty hold has nobody to carry anything to market.
  // ⚠️ ASKED OF THE PLAN, not of the share alone: a hold told to keep everything has a keeper who CAN sell and is
  // not selling, and entering this block to sell nothing would leave `keeperSold` unset in a way that reads the same
  // as having nobody there.
  if (sellShareFor(holding, cfg) > 0 && regionId) {
    // ⛑ HALF, MEASURED. Every share fixes the drain; the choice is between a hold that pays and a hold with
    // stock worth carrying. Over ten passes of the Fell Pell: 0.9 nets +256 and leaves 1 unit (14 crystal in
    // the Gearlands); 0.5 nets +224 and leaves 9 (130); 0.25 nets +148 and leaves 28 (403). ⚑ Half is where
    // the hold is clearly profitable AND the surplus is worth a caravan — which is the whole point of both.
    // ⛑ SNG-652 §6 — THE PLAN, NOT A SECOND SUM. `sellPlanFor` composes the keeper's capacity with the stock policy,
    // and the card reads the same function — which is the whole reason `keeperSold` and the panel agree at all.
    const plan = sellPlanFor(holding, cfg);
    const sold = {}; let earned = 0;   // ⚠️ `let`: a shut market puts the goods back and zeroes the takings
    for (const [g, n] of Object.entries(holding.store || {})) {
      const units = Number(plan.goods[g]) || 0;
      if (units <= 0) continue;
      const w = unitWorth(g, { economy, regionId, cfg });
      if (!w) continue;
      const val = Math.round(units * w.each);
      if (val <= 0) continue;
      holding.store[g] = (Number(n) || 0) - units;
      if (!(holding.store[g] > 0)) delete holding.store[g];
      sold[g] = units; earned += val;
    }
    // ✅ SNG-663 §2d — AND THE KEEPER PAYS THE STALL FEE, at the market where the hold stands, per pass that sells.
    // ⚠️ A CLOSED MARKET SELLS NOTHING: the goods stay in the shed rather than being taken and then refused.
    const mkt664 = marketFeeAt(holding.locationId, { powers, character, rules, worth: earned, locations });
    if (mkt664?.closed && !mkt664.bribe && earned > 0) {
      for (const [g, units] of Object.entries(sold)) holding.store[g] = (Number(holding.store[g]) || 0) + units;
      out.marketShut = { power: mkt664.power, powerName: mkt664.powerName, band: mkt664.band, at: holding.locationId,
        placeName: locations?.[holding.locationId]?.name || null };
      earned = 0;
    }
    if (earned > 0) {
      // ⛔ CCODE-437: the keeper is paid in the money of the place it sells — a Reach's scrip in a Reach
      const cr = earnAt(character, earned, regionId, economy, { origin: "traded" });
      // ⚠️ `by` NAMES WHOEVER ACTUALLY SOLD IT, so the news cannot say a keeper did something a hand did.
      if (cr.ok) out.keeperSold = { by: holding.steward || (holding.crew || [])[0] || (holding.garrison || [])[0], byKeeper: !!holding.steward, goods: sold, crystal: earned, said: saidEarned(cr) };
      if (cr.ok && mkt664) {
        out.marketFee = mkt664;
        if (mkt664.fee > 0) {
          const pf = payAt(character, mkt664.fee, regionId, economy);
          out.marketFee = { ...mkt664, paid: pf.ok, said: pf.ok ? saidPaid(pf) : null };
          if (!pf.ok) oweIt(holding, mkt664.fee, `couldn't pay the stall${mkt664.powerName ? ` to ${mkt664.powerName}` : ""} at ${locations?.[holding.locationId]?.name || holding.locationId}`, day);
        }
      }
    }
  }
  const alms = pilgrimIncome(holding, { cfg, meaning });
  if (alms > 0) { const c = earnAt(character, alms, regionId, economy, { origin: "gift" }); if (c.ok) { out.pilgrims = alms; out.pilgrimsSaid = saidEarned(c); } }
  // ⛔ RUNNER FEES, BEFORE THE KEEP — so a relay post pays for itself in the same pass (Erik: "maintain the post minimally").
  // ⛔ SPEC_hold_costs §3/Q1–Q2 — A BUILD IN PROGRESS pays itself off from the store each pass and finishes when its days have run.
  out.built = [];
  for (const f of allFeatures(holding)) {
    if (!f.building) continue;
    holding.store = holding.store && typeof holding.store === "object" ? holding.store : {};
    for (const g of Object.keys(f.building.owed || {})) { const have = Number(holding.store[g]) || 0; const take = Math.min(have, f.building.owed[g]); if (take > 0) { holding.store[g] = have - take; f.building.owed[g] -= take; if (f.building.owed[g] <= 0) delete f.building.owed[g]; } }
    f.building.passesLeft = Math.max(0, (Number(f.building.passesLeft) || 0) - 1);
    if (!Object.keys(f.building.owed || {}).length && f.building.passesLeft <= 0) { delete f.building; out.built.push(f.name || f.kind); holding.history = [...(holding.history || []), { at: null, from: holding.condition, to: holding.condition, note: `${f.name || f.kind} stands` }].slice(-12); }
  }
  // ⛔ SPEC_hold_costs §4 — A CRAFT THAT HOLDS GROUND OR DEFENDS LASTS A SEASON: it warns one pass before (Q3), then goes quiet —
  // the rung it gave comes off, the feature stays, and the record says so. A craft that MADE a thing has no expiry.
  out.lapsing = []; out.lapsed = [];
  // ⛔ CCODE-495 — BOTH LISTS. A craft raised on a place has always been able to lapse; a FEATURE raised by a
  // craft could not, because until now no feature carried a duration at all (`craftIds` measured empty on all
  // 44 in all 14 saves). ⚠️ Stamping the field without teaching this pass to read it would be the four-doors
  // failure exactly — written, never read — so the walk is over both, keyed by whichever id the record has.
  const timed = [...(holding.improvements || []).map(x => ({ rec: x, key: x?.abilityId, kind: "improvement" })),
                 ...allFeatures(holding).map(x => ({ rec: x, key: x?.kind, kind: "feature" }))];
  if (day != null) for (const { rec: imp, key } of timed) {
    if (!imp || imp.expiresDay == null || imp.lapsed) continue;
    if (day >= imp.expiresDay) { imp.lapsed = true; imp.lapsedDay = day; const before = holding.condition; advanceHolding(holding, "problem", null, `${imp.name || key} has gone quiet`, keeperFloorEffects); if (holding.condition !== before) imp.tookRung = true; out.lapsed.push(imp.name || key); }
    else if (day >= imp.expiresDay - 3 && !imp.warned) { imp.warned = true; out.lapsing.push(imp.name || key); }
  }
  const svc = serviceIncome(character, holding, { cfg, locations, passes: Number(holding.relayPasses) || 0 });
  if (svc) {
    if (svc.gate) holding.relayPasses = (Number(holding.relayPasses) || 0) + 1; else if (holding.relayPasses) delete holding.relayPasses;
    if (svc.crystal > 0) {
      const c = earnAt(character, svc.crystal, regionId, economy, { origin: "relay" });   // ⛔ CCODE-437: the fees are the place's money
      if (c.ok) {
        out.relay = { crystal: svc.crystal, said: saidEarned(c), traffic: svc.traffic, gate: svc.gate, ramp: svc.ramp, first: !holding.relayAnnounced, wordOut: svc.ramp >= 1 && !holding.relayWordAnnounced };
        holding.relayAnnounced = true; if (svc.ramp >= 1) holding.relayWordAnnounced = true;
      }
    }
  }
  const up = upkeepFor(holding, cfg);
  if (up > 0) {
    // ⛔ CCODE-437: the keep is paid where the hold stands — its own money first, else what that place takes at its worse rate
    const r = payAt(character, up, regionId, economy);
    if (r.ok) { out.upkeep = up; out.upkeepSaid = saidPaid(r); }
    else { out.short = up; out.shortWhy = r.why; oweIt(holding, up, `couldn't pay its keep`, day); }
  }
  // ✅ AEVI item 12(a) — AND THEN WHAT IT OWES, out of what it took in this pass. ⛔ WHERE this sits in the tick is the
  // rule, not an implementation detail (the runs draw taught me that the hard way): AFTER the keep, so her gate reads
  // *"a hold that earns more than its keep clears them"*. Before the keep it would be a treadmill — clear the debt, fail
  // the keep, owe it again, every pass forever.
  // ⚠️ AND ONLY OUT OF THIS PASS'S TAKINGS, never out of the player's purse behind their back: the button does that,
  // deliberately, and this does not.
  if (Number(holding.arrears) > 0 && !out.short) {
    const tookIn664 = (Number(out.keeperSold?.crystal) || 0) + (Number(out.pilgrims) || 0) + (Number(out.relay?.crystal) || 0);
    const spare664 = tookIn664 - (Number(out.upkeep) || 0) - (out.marketFee?.paid ? Number(out.marketFee.fee) || 0 : 0);
    if (spare664 > 0) {
      const pd = payArrears(character, holding, { regionId, economy, upTo: spare664 });
      if (pd.ok) out.arrearsPaid = { crystal: pd.paid, said: pd.said, left: pd.left, cleared: !pd.left };
    }
  }
  const total = storeTotal(holding);
  const fullAt = Math.max(1, Number(cfg.fullAt) || 40);
  out.full = total >= fullAt;
  out.justFull = out.full && !holding.storeFullAnnounced;
  if (out.full) holding.storeFullAnnounced = true; else if (holding.storeFullAnnounced) delete holding.storeFullAnnounced;
  const raid = cfg.raid || null;
  if (raid && total > 0 && dangerLevel > 0) {
    // ⛑ CCODE-500 — THE CHANCE IS `raidChanceFor` NOW, because the player has to be able to READ it. Same
    // product, same order, same dials; see that function for the terms.
    const rc = raidChanceFor(character, holding, { cfg, dangerLevel, people, npcCfg, day, total, fullAt });
    const keeperFloor = holding.steward ? keeperFloorFor(rc.keeperTier, cfg?.growth) : null;
    // ⛔ CCODE-504 — the rules bag rides, because the watch ROLLS now and its dials live in rules.death.watch.
    // ⛔ SNG-663 §2b — AND WHETHER THEY CAME BY GATE IS DECIDED HERE, from the power's own record and the place's own
    // yard (`comesByGate`), so `resolveRaid` stays pure and the tick owns the world it reads. Null for every raid
    // without a power, which is the common case and goes on exactly as it did.
    const byGate = power ? comesByGate(power, holding.locationId, locations) : null;
    if (rng() < rc.chance) out.raid = resolveRaid(character, holding, { cfg, dangerLevel, rng, day, people, npcCfg, keeperFloor, rules, kitDeps, power, byGate,
      meleeCfg: { ...(rules?.melee || {}), ...(rules?.martial || {}) } });
  }
  return out;
}
/** Only what deserves telling: a raid, a keep unpaid, a store that has just filled. A store that simply grows is not news. */
export function storeNews(holding, st) {
  if (!holding || !st) return [];
  const where = holding.name || holding.id;
  const lines = [], ordinary = (t) => { (lines.book ||= new Set()).add(t); lines.push(t); };   // CCODE-1140: a line in the hold's book, not the news
  // ✅ R46a: three endings, and they do not read alike
  if (st.raid) {
    const r = st.raid;
    const list = (o) => Object.entries(o || {}).map(([g, n]) => `${n} ${g.replace(/_/g, " ")}`).join(", ");
    if (r.detected && r.held) lines.push(`Raiders came at ${where} and the watch met them — they took nothing, and left ${list(r.spoils)} behind them.`);
    else if (r.detected) lines.push(`Raiders came at ${where}, the watch met them and lost — ${list(r.taken) || "nothing"} taken.`);
    else if (Object.keys(r.taken || {}).length) lines.push(`${where} was robbed in the night — ${list(r.taken)} gone, and nobody saw them.`);
    else lines.push(`Something came at ${where} in the night and found nothing worth the carrying.`);
  }
  // ⛑ SNG-663 §2b — WHERE THEY CAME FROM, AFTER WHAT THEY DID. A force that comes by gate lands in the yard:
  // *"a force can't appear in a market square."* ⚠️ It states the MECHANISM, not what anyone saw — led with, above an
  // unseen raid, "they crossed the open ground" read as the news arguing with itself. Empty on every raid that walked
  // up the road, which is all of them until a power takes a gate.
  if (st.raid?.byGate) lines.push(`They came out of the arch at ${st.raid.byGate.yard}${st.raid.byGate.town ? `, outside ${st.raid.byGate.town}` : ""}, and anyone who comes that way has open ground to cross — ${st.raid.byGate.why || "the gate is theirs"}.`);
  if (st.raid?.voucherCost) lines.push(`${st.raid.voucherCost.voucherName}'s word for ${st.raid.voucherCost.keeper} cost them — ${where} slipped on that watch.`);
  // ⚑ runner fees are news TWICE — when they begin, and when word of the gate has got out — never every pass
  if (st.relay?.first) lines.push(`The relay at ${where} has begun to pay: ${st.relay.said || `${st.relay.crystal} crystal`} in runner fees this pass${st.relay.gate ? ", and the gate nearby will bring more as word gets out" : ""}.`);
  else if (st.relay?.wordOut) lines.push(`Word of the gate has got out — runner traffic at ${where} is at its height: ${st.relay.said || `${st.relay.crystal} crystal`} in fees this pass.`);
  for (const n of (st.built || [])) lines.push(`${n} stands at ${where} now.`);
  for (const n of (st.lapsing || [])) lines.push(`${n} at ${where} will go quiet next pass unless it is refreshed.`);
  for (const n of (st.lapsed || [])) lines.push(`${n} at ${where} has gone quiet.`);
  // ⛔ CCODE-446 — THE KEEPER'S SALE IS SAID. `keeperSold` was written every pass and read by nothing, so a hold's main income arrived in
  // the purse with no line — while three crystal of alms had one.
  if (st.keeperSold && Object.keys(st.keeperSold.goods || {}).length) {
    const sold = Object.entries(st.keeperSold.goods).map(([g, n]) => `${n} ${String(g).replace(/_/g, " ")}`).join(", ");
    ordinary(`${where}'s keeper sold ${sold} for ${st.keeperSold.said || `${st.keeperSold.crystal} crystal`}.`);
  }
  // ✅ SNG-663 §2d — the stall fee, AFTER the sale it was charged on. ⚠️ Only when there is something to say: a market
  // nobody holds is not news, and a waiver is said ONCE rather than every pass.
  // ⚠️ AND IT NAMES THE PLACE, not the hold — the market is the town's, and "shut the market at The Fell Pell" reads as
  // the player's own shed refusing them.
  if (st.marketShut) lines.push(`${st.marketShut.powerName} has shut the market at ${st.marketShut.placeName || st.marketShut.at} to you — nothing sold this pass.`);
  else if (st.marketFee?.fee > 0) lines.push(`${st.marketFee.line || `${st.marketFee.fee} to ${st.marketFee.powerName} for the stall.`}${st.marketFee.paid ? "" : " — unpaid, and it is owed."}`);
  else if (st.marketFee?.waived && !holding.marketWaiverSaid) { lines.push(`${st.marketFee.powerName} waives the stall fee for you now.`); holding.marketWaiverSaid = true; }
  if (st.marketFee && !st.marketFee.waived && holding.marketWaiverSaid) delete holding.marketWaiverSaid;
  if (st.pilgrims) ordinary(`${st.pilgrimsSaid || `${st.pilgrims} crystal`} left at ${where} by those who came to it.`);
  if (Array.isArray(st.yields) && st.yields.length > 1) { /* several goods — the store line on the tab says which */ }
  if (st.grew) lines.push(`${where} has come up to ${holding.condition}${st.grew.keeper ? ` under ${st.grew.keeper}` : ""}.`);
  // ✅ AEVI item 12(a) — AND WHEN IT PAYS ITS DEBT DOWN, because a number that moves in silence is the same problem as
  // a number that cannot move: Erik could see the 4 and nothing about it.
  if (st.arrearsPaid) lines.push(`${where} put ${st.arrearsPaid.said || `${st.arrearsPaid.crystal} crystal`} toward what it owed — ${st.arrearsPaid.cleared ? "it owes nothing now" : `${st.arrearsPaid.left} still owing`}.`);
  if (st.short) lines.push(`${where} could not pay its keep this pass${st.shortWhy ? ` — ${st.shortWhy}` : ` (${st.short} owed)`} — the arrears sit on the place.`);
  if (st.justFull) lines.push(`The store at ${where} is full — ${Object.entries(holding.store || {}).filter(([, n]) => n > 0).map(([g, n]) => `${n} ${g.replace(/_/g, " ")}`).join(", ")} sit waiting for a road, a buyer, or a thief.`);
  return lines;
}
/** Sell what is stored, where it stands, at this Reach's prices. Refuses away from the hold and where nothing is wanted. */
export function sellStore(character, holdingId, { economy = null, cfg = null, hereId = null, regionId = null, day = null, goods = null, powers = null, rules = null, locations = null } = {}) {
  const h = (character?.holdings || []).find(x => x && x.id === holdingId);
  if (!h) return { ok: false, why: "no such holding" };
  if (hereId && h.locationId && hereId !== h.locationId) return { ok: false, why: "the store is at the hold — you sell where it stands, and nothing moves it yet" };
  const sold = {}; let total = 0;
  for (const [g, n] of Object.entries(h.store || {})) {
    if (goods && g !== goods) continue;
    if (!(Number(n) > 0)) continue;
    const w = unitWorth(g, { economy, regionId, cfg });
    if (!w) continue;
    const val = Math.round(Number(n) * w.each);
    if (val <= 0) continue;
    sold[g] = { units: Number(n), crystal: val, need: w.need, scarcity: w.scarcity };
    total += val; delete h.store[g];
  }
  if (!total) return { ok: false, why: storeTotal(h) > 0 ? "nobody here wants what is stored — this Reach has no need of it" : "the store is empty" };
  // ✅ SNG-663 §2d — THE MARKET CHARGES FOR THE RIGHT TO SELL, and a traveller selling in person pays it ONCE per visit
  // rather than per good. ⛔ A closed market refuses before any coin moves, because "you can't sell there" has to happen
  // BEFORE the store is emptied — the goods are already out of `h.store` by here, so a refusal below this line would
  // lose them.
  const fee664 = marketFeeAt(h.locationId, { powers, character, rules, worth: total, locations });
  if (fee664?.closed && !fee664.bribe) {
    for (const [g, s] of Object.entries(sold)) h.store[g] = (Number(h.store[g]) || 0) + s.units;   // put it all back
    return { ok: false, why: `${fee664.powerName} will not let you sell at ${h.locationId} — they think of you as ${fee664.band}`, market: fee664 };
  }
  const cr = earnAt(character, total, regionId, economy, { origin: "traded" });   // ⛔ CCODE-437: sold in the place's money
  if (!cr.ok) return { ok: false, why: cr.why };
  // ⚠️ PAID AFTER THE SALE, out of the same purse the sale filled: a fee larger than the takings is a debt, not a
  // refusal, and `payAt` already knows how to answer that.
  // ⚠️ THE RECEIPT EXISTS WHENEVER A POWER HOLDS THIS MARKET, waived or not. My first version made one only when coin
  // moved, so a power WAIVING the fee for you — a thing it did, and worth being told — read as there being no market.
  let feePaid664 = fee664 || null;
  if (fee664 && fee664.fee > 0) {
    const pf = payAt(character, fee664.fee, regionId, economy);
    feePaid664 = { ...fee664, paid: pf.ok, said: pf.ok ? saidPaid(pf) : null, short: pf.ok ? 0 : fee664.fee };
    if (!pf.ok) oweIt(h, fee664.fee, `couldn't pay the stall${fee664.powerName ? ` to ${fee664.powerName}` : ""} at ${locations?.[h.locationId]?.name || h.locationId}`, day);
  }
  if (h.storeFullAnnounced && storeTotal(h) < Math.max(1, Number(cfg?.fullAt) || 40)) delete h.storeFullAnnounced;
  h.history = [...(h.history || []), { at: null, from: h.condition, to: h.condition, note: `sold the store — ${saidEarned(cr)}${feePaid664 ? `, less ${feePaid664.fee} to ${feePaid664.powerName}` : ""}` }].slice(-12);
  return { ok: true, crystal: total, said: saidEarned(cr), sold, day, ...(feePaid664 ? { market: feePaid664 } : {}) };
}

/* ═══ 2026-09-05 — APPOINT A KEEPER; TAKE A HANDED-OVER HOLD BACK (Erik: "now it says I gave them to the stewards!") ═══
 * The tab's only person selector sat beside "Hand it over" — a transfer of OWNERSHIP with no confirm — and nothing on the tab
 * could appoint a keeper, so the player who meant to assign a steward handed the place away. These are the verbs that were
 * missing. `appointKeeper` sets the steward the GM's `holdingOps steward` op sets, with history and an event. `reclaimHolding`
 * reverses a transfer the player made: the record comes back with its history, the person it was handed to keeps it. */
export function appointKeeper(character, id, npcId, { day = null, worldCount = null, nameOf = null } = {}) {
  ensureHoldings(character);
  const h = character.holdings.find(x => x && x.id === id);
  if (!h || !npcId) return null;
  const was = h.steward || null;
  if (was === npcId) return h;
  h.steward = npcId;
  const who = nameOf ? nameOf(npcId) : npcId;
  h.history = [...(h.history || []), { at: worldCount, from: h.condition, to: h.condition, note: `${who} appointed keeper${was ? ` (was ${nameOf ? nameOf(was) : was})` : ""}` }].slice(-12);
  queueHoldingEvent(character, `${who} keeps ${h.name || h.id} now${was ? `; ${nameOf ? nameOf(was) : was} is released from it` : ""}.`);
  return h;
}

export function reclaimHolding(character, id, { day = null, worldCount = null, nameOf = null } = {}) {
  ensureHoldings(character);
  const i = (character.formerHoldings || []).findIndex(h => h && h.id === id && h.transferredTo);
  if (i < 0) return null;
  const [rec] = character.formerHoldings.splice(i, 1);
  const { formerHolder, transferredTo, transferredToName, transferredDay, transferredAt, stewardStays, storeCarried, obligationUnpaid, ...h } = rec;
  h.steward = transferredTo;   // the person it was handed to is at the place; they keep it
  h.history = [...(h.history || []), { at: worldCount, from: h.condition, to: h.condition, note: `taken back from ${transferredToName || transferredTo}, who keeps it` }].slice(-12);
  character.holdings.push(h);
  queueHoldingEvent(character, `${h.name || h.id} is yours again; ${transferredToName || (nameOf ? nameOf(transferredTo) : transferredTo)} keeps it.`);
  return h;
}

/* ═══ Q18 — A HOLD GROWS (Erik 2026-09-05: "please build it"; SPEC_hold_store §5) ═══
 * One-time acts with lasting effects, never a per-tick chore. The dials live in `economy.holdStore.growth`:
 *   · a KEPT hold climbs one rung every `passesPerClimb` passes (`growHolding`, on the tick), up to the rung its keeper's
 *     TIER allows (`ceilingByKeeperTier` — a notable keeper holds a place; a regional one can bring it to thriving);
 *   · a CRAFT the character carries, applied to the place (`improveHolding` — the tab, or `holdingOps improve`), lifts it a
 *     rung at once, once per craft per hold, when the craft's functions are the kind that shape or mend (`improveFunctions`);
 *   · HANDS (`setCrew`) raise the yield by `handsYieldBonus` each, to `maxHands`;
 *   · a GARRISON (`setGarrison`) halves a raid (`raid.defendedMult`) and costs `garrisonUpkeepPerHand` each pass;
 *   · the GROUND scales an enterprise's yield: 1 + `groundYieldWeight` × (density − 0.5).
 * What a POST can become is not built — a post holds ground, keeps a garrison and hands, and climbs; it does not produce. */
export function keeperTierOf(character, holding, { npcs = {}, npcCfg = {}, day = null } = {}) {
  const id = holding?.steward;
  if (!id) return null;
  const found = character?.npcRegistry?.[id] || npcs?.[id] || null;
  if (!found) return null;
  // ⛔ CCODE-411 — THE KEEPER IS THE WHOLE PERSON, as the fight's opponent now is: the registry copy alone carries no authored rung,
  // so a hold kept by someone the player had met was floored as though a lesser person kept it.
  const rec = personRecordFor(found, { npcs });
  try { const sheet = personSheetFor(rec, { day, cfg: npcCfg }); return tierOfLevel(sheet.level, { cfg: npcCfg }) || rec.tier || null; }
  catch { return rec.tier || null; }
}

/** v2 §1 — the condition a keeper of this tier will not let the place drop below. `_default` is an unknown tier. */
export function keeperFloorFor(tier, growthCfg = null) {
  const f = growthCfg?.floorByKeeperTier || null;
  if (!f) return null;
  const v = (tier && f[tier]) || f._default || null;
  return v && CONDITIONS.includes(v) ? v : null;
}

/** ⛔ v2 §4 — MY PEOPLE'S PEOPLE. What a person's word is worth to you: their own relationship, or — if someone
 *  vouched for them — the voucher's standing less a discount, whichever is higher. ⚠️ BESIDE relationship, never
 *  moving it (Aevi §6.1: trusted is not known). `via` names the voucher when the vouch is what carries. */
export function trustOf(character, npcId, { cfg = null } = {}) {
  const reg = character?.npcRegistry || {};
  const n = npcId ? reg[npcId] : null;
  if (!n) return { score: 0, own: 0, via: null };
  const own = Number(n.relationship) || 0;
  const v = n.vouchedBy ? reg[n.vouchedBy] : null;
  const discount = Number.isFinite(Number(cfg?.vouchDiscount)) ? Number(cfg.vouchDiscount) : 1;
  const carried = v ? (Number(v.relationship) || 0) - discount : -Infinity;
  return carried > own ? { score: carried, own, via: v.id } : { score: own, own, via: null };
}

/** v2 §2 — KEEPING or CHARGE: breadth of action, not a better number. A charge-holder is a player-shaped person
 *  ("just like you can"); today the scope is READ and SAID — a charge-holder acting on world days is SNG-366's spec. */
export function delegateScope(character, npcId, { cfg = null } = {}) {
  const bar = Number.isFinite(Number(cfg?.chargeStanding)) ? Number(cfg.chargeStanding) : 6;
  return trustOf(character, npcId, { cfg }).score >= bar ? "charge" : "keeping";
}

/** v2 §4 — "IT COSTS THE VOUCHER": when a hold kept by a vouched-for person slips, the voucher's standing takes it.
 *  Priced at `delegates.vouchFallCost` (Aevi §6.2: ruled that it costs, not how much — Erik turns). Once per slip. */
function voucherPays(character, holding, cfg, wasAt, day = null) {
  const reg = character?.npcRegistry || {};
  const k = holding?.steward ? reg[holding.steward] : null;
  if (!k?.vouchedBy || CONDITIONS.indexOf(holding.condition) >= CONDITIONS.indexOf(wasAt)) return null;
  const v = reg[k.vouchedBy];
  if (!v) return null;
  const cost = Number.isFinite(Number(cfg?.delegates?.vouchFallCost)) ? Number(cfg.delegates.vouchFallCost) : 1;
  movedBecause(v, -cost, `their word for ${k.name || k.id} cost them when ${holding.name || holding.id} slipped`);   // CCODE-838: the holds run on the world's days and their page is in yours, so it says no day
  v.history = [...(v.history || []), `[d${day ?? "?"}] their word for ${k.name || k.id} cost them — ${holding.name || holding.id} slipped on that watch.`].slice(-30);
  return { voucher: v.id, voucherName: v.name || v.id, keeper: k.name || k.id, cost };
}

export function growHolding(character, holding, { cfg = null, npcs = {}, npcCfg = {}, worldCount = null, day = null, nameOf = null } = {}) {
  const g = cfg?.growth;
  if (!holding || !g || !holding.steward) return null;
  if (keeperGone(character, holding.steward)) return null;
  const per = Math.max(1, Number(g.passesPerClimb) || 4);
  holding.growthPasses = (Number(holding.growthPasses) || 0) + 1;
  const tier = keeperTierOf(character, holding, { npcs, npcCfg, day });
  // ⛔ FLOORS, NOT CEILINGS (v2 §1). This capped a notable keeper's hold at `holding` — "poor Deni might just be keeping
  // it, but the place might be thriving anyway." A kept hold climbs to thriving whoever keeps it; what the keeper's
  // tier sets is the FLOOR (keeperFloorFor), read where the hold FALLS. "Not permission to climb, but that it stays climbed."
  const at = CONDITIONS.indexOf(holding.condition);
  if (holding.growthPasses < per || at < 0 || at >= CONDITIONS.length - 1) return null;
  holding.growthPasses = 0;
  const before = holding.condition;
  holding.condition = CONDITIONS[at + 1];
  const keeper = nameOf ? nameOf(holding.steward) : holding.steward;
  holding.history = [...(holding.history || []), { at: worldCount, from: before, to: holding.condition, note: `grew under ${keeper} (${tier || "a keeper"})` }].slice(-12);
  return { from: before, to: holding.condition, keeper, tier, floor: keeperFloorFor(tier, g) };
}

/** §4 — REFRESH a craft that holds ground or defends: the energy again, the season restarts, and if it had gone quiet the
 *  rung it gave comes back. A craft that made a thing has nothing to refresh. */
export function refreshImprovement(character, id, abilityId, { cfg = null, day = null, worldCount = null } = {}) {
  ensureHoldings(character);
  const h = character.holdings.find(x => x && x.id === id);
  // ⛔ CCODE-495 — a CRAFTED FEATURE renews through this same door. It is found by the feature's own kind,
  // because a feature is identified by what it IS and an improvement by which craft made it; one lookup that
  // accepts either keeps a single refresh rule rather than growing a second one beside it.
  const imp = (h?.improvements || []).find(i => i && i.abilityId === abilityId)
    || allFeatures(h).find(f => f && (f.kind === abilityId || (f.craftIds || []).includes(abilityId)));
  if (!h || !imp) return { ok: false, why: "no such craft on this place" };
  if (imp.expiresDay == null) return { ok: false, why: `${imp.name || abilityId} made a thing — it does not need refreshing, it needs keeping` };
  const cost = Math.max(1, Number(imp.refreshCost) || Number(imp.energy) || 1);
  if ((Number(character?.energy) || 0) < cost) return { ok: false, why: `refreshing ${imp.name || abilityId} takes ${cost} energy; you have ${character?.energy ?? 0}` };
  character.energy -= cost;
  const season = Math.max(1, Number(cfg?.growth?.improveSeasonDays) || 12);
  const from = day != null ? Math.max(day, Number(imp.expiresDay) || day) : (Number(imp.expiresDay) || 0);
  imp.expiresDay = (imp.lapsed ? (day ?? from) : from) + season;
  imp.warned = false;
  if (imp.lapsed) {
    delete imp.lapsed; delete imp.lapsedDay;
    if (imp.tookRung) { const at = CONDITIONS.indexOf(h.condition); if (at >= 0 && at < CONDITIONS.length - 1) h.condition = CONDITIONS[at + 1]; delete imp.tookRung; }
  }
  h.history = [...(h.history || []), { at: worldCount, from: h.condition, to: h.condition, note: `${imp.name || abilityId} refreshed (${cost} energy)` }].slice(-12);
  return { ok: true, improvement: imp, energy: cost, expiresDay: imp.expiresDay };
}

/** ⛔ SPEC_hold_costs §5 — WORKING FOR SOMEONE IS NOT TRAVELLING WITH THEM. "Bren Thalle is two dry seasons behind with two
 *  children — she does not need to be devoted to you to take paid work at a mill." Come and WORK needs a much lower bar
 *  than the company's: known, here in the world, and not hostile. Travelling keeps `isRecruitable`. Asking costs nothing. */
export function canBeAskedToWork(npc) {
  if (!npc || !npc.id) return false;
  const status = String(npc.status || "active");
  if (["dead", "departed", "missing"].includes(status)) return false;
  const rel = Number(npc.relationship) || 0;
  if (rel <= -4) return false;                      // hostile, enemy — they will not come
  return (Number(npc.met) || 0) >= 1 || !!npc.firstMet || rel >= 1;
}

export function improveHolding(character, id, abilityId, { catalog = {}, cfg = null, day = null, worldCount = null } = {}) {
  ensureHoldings(character);
  const h = character.holdings.find(x => x && x.id === id);
  if (!h) return { ok: false, why: "no such holding" };
  const g = cfg?.growth;
  if (!g) return { ok: false, why: "no growth dials authored" };
  const owned = (character?.abilities || []).find(a => (a?.abilityId || a) === abilityId);
  const def = catalog?.[abilityId];
  if (!owned || !def) return { ok: false, why: "you do not carry that craft" };
  const fns = new Set((g.improveFunctions || []).map(String));
  const verbs = Array.isArray(def.functions) ? def.functions : (def.function ? [def.function] : []);
  if (!verbs.some(v => fns.has(String(v)))) return { ok: false, why: `${def.name || abilityId} does not shape or mend a place — it ${verbs.join("/") || "does something else"}` };
  if ((h.improvements || []).some(i => i.abilityId === abilityId && !i.lapsed)) return { ok: false, why: `${def.name || abilityId} has already been applied here — a lasting effect, once` };
  // ⛔ SPEC_hold_costs §4 — A CRAFT ON A PLACE COSTS ENERGY, the craft's own × improveEnergyMult, and R47's floor holds: at zero
  // you cannot raise a ward. What it does decides how long it lasts: a craft that MAKES (lastingFunctions) is permanent — it is
  // a thing now, and things need upkeep, not renewal; one that holds ground or defends (seasonFunctions) lasts a season.
  const energyCost = craftPlacementCost(def, g);   // ⛑ CCODE-501: one price, read by both doors
  if ((Number(character?.energy) || 0) <= 0) return { ok: false, why: `you have no energy left to raise ${def.name || abilityId} — spend yourself elsewhere and this is the cost` };
  if ((Number(character?.energy) || 0) < energyCost) return { ok: false, why: `${def.name || abilityId} on a place takes ${energyCost} energy; you have ${character.energy}` };
  character.energy -= energyCost;
  // ⛑ CCODE-495 — the rule is `craftDuration` now, because the FEATURE path needs the same answer and was
  // getting none. Same numbers, same defaults, one reader.
  const dur = craftDuration(verbs, { growth: g, day, energy: energyCost });
  const before = h.condition;
  const at = CONDITIONS.indexOf(h.condition);
  h.improvements = [...(h.improvements || []).filter(i => i.abilityId !== abilityId), { abilityId, name: def.name || abilityId, day, energy: energyCost,
    ...dur.stamp }];
  if (at >= 0 && at < CONDITIONS.length - 1) h.condition = CONDITIONS[at + 1];
  h.history = [...(h.history || []), { at: worldCount, from: before, to: h.condition, note: `improved with ${def.name || abilityId}` }].slice(-12);
  queueHoldingEvent(character, `You put ${def.name || abilityId} to ${h.name || h.id}${h.condition !== before ? ` — it comes up to ${h.condition}` : " — it is as good as it gets"}.`);
  return { ok: true, holding: h, from: before, to: h.condition };
}

export function setCrew(character, id, npcIds = [], { cfg = null, worldCount = null, nameOf = null } = {}) {
  ensureHoldings(character);
  const h = character.holdings.find(x => x && x.id === id);
  if (!h) return null;
  const max = handsCap(h, cfg?.growth ? { growth: cfg.growth, features: cfg.features } : cfg);
  const list = [...new Set((npcIds || []).filter(Boolean).filter(n => n !== h.steward))].slice(0, max);
  const before = (h.crew || []).slice();
  h.crew = list;
  if (JSON.stringify(before) !== JSON.stringify(list)) h.history = [...(h.history || []), { at: worldCount, from: h.condition, to: h.condition, note: `hands: ${list.map(n => nameOf ? nameOf(n) : n).join(", ") || "none"}` }].slice(-12);
  return h;
}

export function setGarrison(character, id, npcIds = [], { worldCount = null, nameOf = null } = {}) {
  ensureHoldings(character);
  const h = character.holdings.find(x => x && x.id === id);
  if (!h) return null;
  const list = [...new Set((npcIds || []).filter(Boolean))];
  const before = (h.garrison || []).slice();
  h.garrison = list;
  if (JSON.stringify(before) !== JSON.stringify(list)) h.history = [...(h.history || []), { at: worldCount, from: h.condition, to: h.condition, note: `guarded by ${list.map(n => nameOf ? nameOf(n) : n).join(", ") || "nobody"}` }].slice(-12);
  return h;
}

/** The ground under a hold, for the yield: the place's substrate density (null when unknown). */
export function holdingGround(holding, { locations = {}, substrate = null } = {}) {
  const loc = holding?.locationId ? locations?.[holding.locationId] : null;
  if (!loc || !substrate) return null;
  const d = locationDensity(loc, substrate);
  return Number.isFinite(d) ? d : null;
}

/* ═══ FEATURES — what a hold HAS (SPEC_holding_attributes pass two, first cut; Erik 2026-09-05 by example) ═══
 * `holding.features[] = { kind, name, family, by, craftIds[], count, day }` from the catalogue `economy.holdStore.features`
 * (`kinds`): a mine yields into the store, a temple is a meaning aura on the ground, a wall or sentries guard the place and
 * cut a raid's take, quarters raise the hands a hold can work and count as residents, a forge is recorded as a facility.
 * A feature is added through play (`holdingOps feature`) or on the tab; it records who built it and the crafts used. The
 * catalogue is the content Aevi extends; the numbers are Erik's to turn. */
/** ⚠️ `_`-PREFIXED KEYS ARE AUTHORING NOTES, NOT KINDS. Seen live on the Build dropdown, between "deck space"
 *  and the crafts: `_yieldOverride_20260906`. Every reader of this map is a player-facing list, so the filter
 *  belongs here rather than at each of them — the same convention the rest of the content uses for a note
 *  parked beside the data it explains. */
export function featureKinds(cfg) {
  const all = (cfg?.features?.kinds) || {};
  return Object.fromEntries(Object.entries(all).filter(([k]) => !String(k).startsWith("_")));
}
/** ✅ SNG-679 R5: *"Damage to a hold or a feature is mended by its keeper through `holdingOps` (`repair`), at `repairCost` from the hold's
 *  store. No locals and no job board are involved."* One rung's share of what it took to build — the feature's build goods × its count ×
 *  the rung's slice of `mapStates.repairCost` (destroyed is a full rebuild); for the hold itself, every feature's. Pure.
 *  → `{ goods, short }` — `short` says what the store lacks, in words. */
export function holdRepairCost(holding, feature, state, { cfg = null, repairCost = null } = {}) {
  const ladder = ["whole", "damaged", "ruined", "destroyed"];
  const i = ladder.indexOf(String(state || "whole"));
  if (i <= 0) return { goods: {}, short: [] };
  const frac = (s) => (s === "destroyed" ? 1 : Number(repairCost?.[s]) || 0);
  const slice = Math.max(0, frac(ladder[i]) - (i > 1 ? frac(ladder[i - 1]) : 0));
  const goods = {};
  for (const f of (feature ? [feature] : (holding?.features || []))) {
    const def = featureDef(f?.kind, cfg);
    for (const [g, q] of Object.entries(def?.build?.goods || {})) {
      const n = Math.ceil((Number(q) || 0) * Math.max(1, Number(f?.count) || 1) * slice);
      if (n > 0) goods[g] = (goods[g] || 0) + n;
    }
  }
  const short = Object.entries(goods).filter(([g, q]) => (Number(holding?.store?.[g]) || 0) < q)
    .map(([g, q]) => `${q - (Number(holding?.store?.[g]) || 0)} more ${g.replace(/_/g, " ")}`);
  return { goods, short };
}
/** ✅ AEVI, the hold debt (2026-10-09): *"The owner's game knows the features and store, so it writes `repairValue` per state onto the
 *  card when it publishes, priced the R5 way."* What it costs this hold's keeper to bring it from `state` back to whole: every rung's
 *  R5 goods (`holdRepairCost`, the one price a keeper actually pays), priced as a store is where the hold stands. ⚠️ Null when
 *  nothing prices it — a hold with no features — and never 0, so a reader can tell "costs nothing" from "unpriced". Pure. */
export function holdRepairWorth(holding, state, { cfg = null, repairCost = null, economy = null, regionId = null } = {}) {
  const ladder = ["whole", "damaged", "ruined", "destroyed"];
  const i = ladder.indexOf(String(state || "whole"));
  if (i <= 0) return null;
  const goods = {};
  for (let r = i; r >= 1; r--) for (const [g, q] of Object.entries(holdRepairCost(holding, null, ladder[r], { cfg, repairCost }).goods)) goods[g] = (goods[g] || 0) + q;
  const w = worthOfGoods(goods, { economy, regionId, cfg });
  return w != null && w > 0 ? w : null;
}
export function featureDef(kind, cfg) { const k = featureKinds(cfg)[String(kind || "")]; return k ? { kind: String(kind), ...k } : null; }
/** ⛔ A BUILD IN PROGRESS IS NOT A FEATURE YET — every reader (defence, watch, yields, hands, aura, service) sees only what
 *  stands. `allFeatures` is for the record and the tab. (SPEC_hold_costs §3 / Q2: a build IS a project.) */
export function featuresOf(holding) { return (Array.isArray(holding?.features) ? holding.features : []).filter(f => f && !f.building); }
export function allFeatures(holding) { return Array.isArray(holding?.features) ? holding.features.filter(Boolean) : []; }
/** ⛔ CCODE-501 — WHAT PUTTING A CRAFT TO A PLACE COSTS YOU. SPEC_hold_costs §4's own price, in one place.
 *
 *  ⚠️ IT WAS WRITTEN TWICE AND CHARGED ONCE. `improveHolding` computed `energyCost × improveEnergyMult`
 *  inline; the Build verb — a second way of applying a craft to a place, added the same week — charged
 *  nothing. Aevi (2026-09-25): "that's an arbitrage: a player learns to build crafted features instead of
 *  improving, and gets a seasonal ward for goods and labour alone." ⛑ Same shape as the DURATION defect one
 *  function below, and the same fix: one reader, two doors. Pure. */
export function craftPlacementCost(def, growth = null) {
  const mult = Number(growth?.improveEnergyMult);
  return Math.max(1, Math.round((Number(def?.energyCost) || 0) * (Number.isFinite(mult) ? mult : 1)));
}

/** ⛔ CCODE-495 (SNG-652 §8a) — HOW LONG A CRAFT PUT TO A PLACE LASTS, and it is the FUNCTION that decides.
 *
 *  SPEC_hold_costs §4, Aevi, 09-07: a craft that MAKES (`lastingFunctions` — make, mend, restore) is permanent
 *  — *"it is a thing now; things need upkeep, not renewal"* — and one that holds ground or defends lasts
 *  `improveSeasonDays`, then warns a pass ahead and goes quiet.
 *
 *  ⚠️ THE RULE EXISTED AND ONLY ONE PATH COULD REACH IT. It was written inline in `improveHolding`, so an
 *  IMPROVEMENT got a duration and a FEATURE never did — which is why Silas's Warded Wall and Shadow and Death
 *  Barrier carry no expiry: they came through `addFeature`, which had no idea a craft was involved at all.
 *  ⛑ Aevi found this when I told her duration was unstructured prose. It was not; it was unreachable.
 *
 *  Returns `{ seasonal, expiresDay, refreshCost, stamp }` — `stamp` is the object to spread onto the record,
 *  empty when the thing is permanent, so a caller cannot half-apply the rule. Pure. */
export function craftDuration(verbs = [], { growth = null, day = null, energy = 0 } = {}) {
  const g = growth || {};
  const lasting = new Set((g.lastingFunctions || ["make", "mend", "restore"]).map(String));
  const list = (Array.isArray(verbs) ? verbs : [verbs]).filter(Boolean).map(String);
  // ⚠️ NO VERBS IS NOT "PERMANENT". A feature built with no craft named has no craft rule to apply, and the
  // honest answer is that nothing here expires — which is what `seasonal: false` with no stamp says.
  const seasonal = list.length > 0 && !list.some(v => lasting.has(v));
  const season = Math.max(1, Number(g.improveSeasonDays) || 12);
  const expiresDay = seasonal && day != null ? Number(day) + season : null;
  const refreshCost = seasonal ? Math.max(1, Number(energy) || 1) : null;
  return { seasonal, expiresDay, refreshCost,
    stamp: expiresDay != null ? { expiresDay, refreshCost } : {} };
}

/** ⛔ CCODE-499 (SNG-652 §9) — WHAT A FEATURE DOES, COMPOSED FROM ITS OWN FIELDS AND NEVER RETYPED.
 *
 *  Aevi's note on the catalogue says it exactly: "the mechanical numbers on screen are composed by the engine
 *  from the kind's own fields … so they cannot drift from the rules; `what` is the words around them."
 *  ⚠️ That is the rule this project keeps breaking the other way — a sentence in content stating a number the
 *  code also computes, and the two parting. So the words are hers and every NUMBER here is read.
 *
 *  Returns `[{ key, said }]`, in a fixed order so two features read alike. `level` scales what scales. Pure. */
export function featureDoes(kind, cfg, { level = 1, count = 1, holding = null, density = null, feature = null, martial = {} } = {}) {
  const def = featureDef(kind, cfg);
  if (!def) return [];
  const n = Math.max(1, Number(count) || 1), lv = Math.max(1, Number(level) || 1);
  const out = [];
  const say = (key, said) => { if (said) out.push({ key, said }); };
  // ⚠️ `yields` IS A GOODS ID, NOT A MAP — measured on the live catalogue, where a mine reads
  // `"yields": "raw_material"`. My first cut treated it as { goods: units } and so said NOTHING about the one
  // feature whose whole point is that it yields.
  // ⛑ AND THE AMOUNT IS NOT THE KIND'S TO STATE. It comes from the HOLD — its condition through
  // `yieldByCondition`, and the ground's density — so with a holding in hand it is READ from `yieldsFor`,
  // the same function the pass itself pays out of, and without one it is named without a number rather than
  // guessed at. A figure composed twice is a figure that drifts.
  const good = (feature?.yields || def.yields);
  if (good && typeof good === "string") {
    const live = holding ? (yieldsFor(holding, cfg, { density }) || []).find(y => y && y.feature && (feature ? (y.feature === (feature.name || feature.kind)) : String(y.goods) === String(good))) : null;
    // ⚠️ THREE ANSWERS, NOT TWO. A number when the hold gives one; NOTHING when the hold is in hand and the
    // rule says none (a failing hold yields 0 — that is a fact the player needs, not an absence); and the
    // goods without a number when there is no hold to ask. Printing the last of these over the second would
    // be an absence dressed as an unknown, which is this repo's most-repeated defect.
    say("yields", live
      ? `${live.units} ${String(live.goods).replace(/_/g, " ")} a pass`
      : holding
        ? `${String(good).replace(/_/g, " ")} — <strong>nothing while it is ${String(holding.condition || "like this")}</strong>`
        : `${String(good).replace(/_/g, " ")} — how much depends on the hold's condition`);
  }
  if (Number(def.defence)) say("defence", `+${Number(def.defence) * n * lv} to what it can hold off`);
  // ⛔ A FLAG, NOT A SCALE — and printing it as a number was inventing a mechanic. `watch` is authored `true`
  // on every kind that carries it, `watchOf` reads it as a gate (`if (def?.watch)`), and every consumer then
  // asks only whether the list is EMPTY. There is no detection roll anywhere: a raid is SEEN when anyone
  // stands watch and unseen when nobody does. ⚠️ `Number(true) === 1` made my first cut say "+1 to seeing
  // trouble coming", which is a scale the engine does not have — the same coercion defect I have a note about.
  if (def.watch) say("watch", "it watches — a raid here is SEEN coming, and met");
  if (Number(def.hands)) say("hands", `${Number(def.hands) * n * lv} more ${Number(def.hands) * n * lv === 1 ? "hand" : "hands"} can work here`);
  if (Number(def.residents)) say("residents", `homes for ${Number(def.residents) * n}`);
  // ✅ AEVI work order 2026-10-01 · item 2. ⛔ ERIK, playing: *"the barracks says homes for 1, but should be 40 beds."*
  // ⛑ She authored `bandBeds: 40` and dropped `residents: true` — which was right twice over: a barracks houses a
  // BAND, not the hold's workers, and `Number(true) === 1` is the same coercion the `watch` comment five lines above
  // records. But it left the card saying nothing about beds at all, because this reader had no sentence for them.
  // ⚠️ `bandBedsOf` IS THE READER, not `def.bandBeds` — it knows the variants and the unauthored fallback, so the
  // card and `quarteringOf` cannot answer differently about the same barracks. And it multiplies by COUNT and not by
  // level, exactly as that function does: two barracks are 80 beds, a level-2 barracks is still 40.
  const beds = bandBedsOf({ kind, count: n }, cfg, { martial });
  if (beds) say("bandBeds", `beds for ${beds} soldier${beds === 1 ? "" : "s"}`);
  if (Number(def.pilgrims)) say("pilgrims", `draws ${Number(def.pilgrims) * n} pilgrim${Number(def.pilgrims) * n === 1 ? "" : "s"} a pass`);
  if (def.aura) say("aura", typeof def.aura === "string" ? def.aura : `an aura on the ground`);
  if (def.facility) say("facility", `a ${String(def.facility).replace(/_/g, " ")} on the record — work that needs one can be done here`);
  if (Number(def.upkeep)) say("upkeep", `costs ${Number(def.upkeep) * n} a pass to keep`);
  return out;
}

/** The catalogue's category for a kind, and the label for that category. ⬜ `category` is STAGED, not applied
 *  (`po/staged_content/SNG-652_feature_catalog.json`); until it lands this answers null and the screen shows
 *  one ungrouped list, which is today's behaviour. Gated both ways on purpose. */
export function featureCategory(kind, cfg) {
  const def = featureDef(kind, cfg);
  const id = def?.category ? String(def.category) : null;
  if (!id) return null;
  return { id, label: (cfg?.features?.categories || {})[id] || id };
}

/** What a kind costs to build (goods + labour days; null when it cannot be built) and to keep, per pass. */
export function featureCost(kind, cfg) {
  const def = featureDef(kind, cfg);
  if (!def) return null;
  const build = def.build && typeof def.build === "object" ? { goods: { ...(def.build.goods || {}) }, days: Math.max(0, Number(def.build.days) || 0) } : null;
  return { build, upkeep: Math.max(0, Number(def.upkeep) || 0), buildable: def.build !== null && def.build !== undefined };
}

/** ⛔ SPEC_hold_costs §3 — FEATURES ARRIVE THREE WAYS. `via: "built"` pays the kind's price: goods from the hold's STORE first,
 *  then the PURSE at the region's own unit worth (unitWorth — no new price), and what cannot be paid STALLS: the feature is
 *  added as a build in progress that pays itself off from the store each pass and gives no benefit until it stands. Labour
 *  days are passes (Q2). `via: "inherited"` (a place that already had it) and `via: "granted"` (the story built it) are
 *  free and stand at once; all three pay upkeep. Default `granted`, so no existing caller starts charging by accident —
 *  only the tab's Build verb says `built`. A kind with `build: null` (the waygate) cannot be built at all. */
export function addFeature(character, id, { kind, name = null, by = null, craftIds = [], count = 1, day = null, worldCount = null, cfg = null, yields = null, via = "granted", bindRoom = via === "built", economy = null, regionId = null, catalog = null, craftEnergy = 0 } = {}) {
  ensureHoldings(character);
  const h = character.holdings.find(x => x && x.id === id);
  if (!h) return { ok: false, why: "no such holding" };
  const def = featureDef(kind, cfg);
  if (!def) return { ok: false, why: `"${kind}" is not a feature the catalogue knows — Aevi authors kinds in economy.holdStore.features` };
  // ⛔ CCODE-429 (SNG-628): A BUILD NEEDS ROOM. What the fiction already established does not — a wall the chronicle names, a hold taken
  // up with its keep standing — because that tells us the hold is BIGGER than recorded, and its rung rises to fit (`roomOf`). Only a build
  // is refused, and the refusal names both ways out.
  if (bindRoom) {
    const room = roomOf(h, cfg);
    if (room && room.full) return { ok: false, why: roomRefusal(h, room), noRoom: true, room };
  }
  // ⚑ ERIK 2026-09-06: "a workshop can be for lots of finished goods" — a feature may OVERRIDE its kind's good (Aevi's
  // catalogue said so; nothing stored or read it). A laboratory post's workshop makes instruments; Pell's makes arms.
  // ⛔ CCODE-495 — A CRAFTED FEATURE CARRIES ITS CRAFTS' DURATION, from the same rule an improvement pays.
  // ⚠️ `craftIds` has been on this record since the feature system shipped and measured EMPTY on all 44
  // features in all 14 saves — because five of `addFeature`'s six callers cannot name a craft, and the sixth
  // is the GM's op, which has never sent one. The picker on the Build verb is the writer; this is the rule it
  // feeds. `catalog` is optional: without it the crafts are still recorded, just not priced for time.
  const craftList = (craftIds || []).filter(Boolean);
  const craftVerbs = catalog
    ? [...new Set(craftList.flatMap(id => { const d = catalog[id]; return Array.isArray(d?.functions) ? d.functions : (d?.function ? [d.function] : []); }))]
    : [];
  // ⛔ CCODE-501 (AEVI'S RULING) — A BUILD THAT NAMES A CRAFT PAYS THE CRAFT'S ENERGY, at the improvement
  // path's own price. ⚠️ Plain work is untouched: with no craft named there is nothing to charge, and the
  // authored goods-and-labour price stands alone. ⛑ And it is refused at zero exactly as `improveHolding`
  // refuses it — R47's floor holds: at zero energy you cannot raise a ward, whichever door you came through.
  const gDials = cfg?.growth || economy?.holdStore?.growth || null;
  const placeCost = craftList.length && catalog
    ? craftList.reduce((n, id) => n + craftPlacementCost(catalog[id], gDials), 0)
    : 0;
  if (placeCost > 0) {
    const have = Number(character?.energy) || 0;
    if (have <= 0) return { ok: false, why: `you have no energy left to put ${craftList.length > 1 ? "those crafts" : "that craft"} to this place — spend yourself elsewhere and this is the cost` };
    if (have < placeCost) return { ok: false, why: `raising it with ${craftList.map(id => catalog[id]?.name || id).join(" and ")} takes ${placeCost} energy; you have ${have}` };
  }
  const fdur = craftDuration(craftVerbs, { growth: gDials, day, energy: craftEnergy || placeCost });
  const f = { kind: def.kind, family: def.family, name: name || def.label || def.kind, by: by || null, craftIds: craftList, count: Math.max(1, Number(count) || 1), day, via,
    ...fdur.stamp,
    ...(yields && def.family === "material" ? { yields: String(yields) } : {}) };
  let paid = null;
  if (via === "built") {
    const cost = featureCost(def.kind, cfg);
    if (!cost?.buildable) return { ok: false, why: `${def.label || def.kind} cannot be built — you come to hold one, or you make one, and that is a story` };
    // ⛔ AND WHETHER THIS FRAME CAN CARRY IT, HERE, IN THE ENGINE. ⛑ FOUND BY GATING TWO DOORS AGAINST EACH OTHER
    // (§397): the frame rule lived at TWO app.js call sites and `addFeature` never asked it, so 24 of 264 (kind × frame)
    // pairs refused at the tab and BUILT through the engine — a mine on a longship, today, by any other caller. Erik's
    // standing ruling: play logic goes in the engine, and app.js and the tests call the same functions.
    // ⚠️ `built` ONLY. An INHERITED or GRANTED feature arrives narratively and `featureRuling` already models a
    // grounded thing aboard a moving hold (it rides in the `grounded` list and earns nothing under way), so a story that
    // hands you a mine on a barge is a state the engine has, not a contradiction. Whether it should be refused too is
    // Aevi's call, and it is asked in the reply rather than decided here.
    const frame664 = canBuildOn(h, def.kind, cfg?.features?.kinds || cfg?.features || null, cfg?.slots?.frames?.kinds || null);
    if (!frame664.ok) return { ok: false, why: frame664.why, frame: frame664.frame || null };
    const owed = {};
    for (const [g, n] of Object.entries(cost.build.goods)) owed[g] = Math.max(0, Math.round(Number(n) || 0) * f.count);
    // the STORE first
    h.store = h.store && typeof h.store === "object" ? h.store : {};
    const fromStore = {};
    for (const g of Object.keys(owed)) { const have = Number(h.store[g]) || 0; const take = Math.min(have, owed[g]); if (take > 0) { h.store[g] = have - take; owed[g] -= take; fromStore[g] = take; } }
    // the PURSE second, at the region's own unit worth — never a new price
    let coin = 0; const coinSaid = [];
    for (const g of Object.keys(owed)) {
      if (owed[g] <= 0) continue;
      const w = unitWorth(g, { economy, regionId, cfg });
      const each = Number(w?.each) || 0;
      if (each <= 0) continue;
      const price = Math.round(owed[g] * each);
      const r = payAt(character, price, regionId, economy);   // ⛔ CCODE-437: bought where the hold stands, in that place's money
      if (r.ok) { coin += price; coinSaid.push(saidPaid(r)); owed[g] = 0; }
    }
    const still = Object.fromEntries(Object.entries(owed).filter(([, n]) => n > 0));
    const passes = Math.ceil(cost.build.days / 3);   // Q2: a build IS a project — three world days a pass
    f.building = { owed: still, passesLeft: passes, paid: { store: fromStore, coin } };
    paid = { store: fromStore, coin, said: coinSaid.join(" and "), owed: still, passes };
  }
  // ⚠️ CHARGED AFTER THE LAST REFUSAL, NEVER BEFORE. An energy cost taken by a call that then returns
  // `{ ok: false }` is a player paying for nothing, which is the shape of every half-applied op in this repo.
  if (placeCost > 0) character.energy = Math.max(0, (Number(character.energy) || 0) - placeCost);
  h.features = [...allFeatures(h), f];
  // ⛔ CCODE-429: a feature the fiction ESTABLISHED aboard a hold that moves tells us its frame carries it — the frame rises to fit, as a
  // rooted hold's rung does (a build could not get here: it is refused when the room is full)
  if (!bindRoom) { const r = roomOf(h, cfg); if (r?.frame && r.used > r.frameSlots) h.frameRaised = (Number(h.frameRaised) || 0) + (r.used - r.frameSlots); }
  const owes = f.building && Object.keys(f.building.owed).length ? ` — owes ${Object.entries(f.building.owed).map(([g, n]) => `${n} ${String(g).replace(/_/g, " ")}`).join(", ")}` : "";
  if (f.building) {
    h.history = [...(h.history || []), { at: worldCount, from: h.condition, to: h.condition, note: `began ${f.name} (${f.building.passesLeft} passes${owes})` }].slice(-12);
    queueHoldingEvent(character, `Work has begun on ${f.name} at ${h.name || h.id}${paid.coin ? ` — ${paid.said || `${paid.coin} crystal`} from the purse` : ""}${owes}.`);
  } else {
    h.history = [...(h.history || []), { at: worldCount, from: h.condition, to: h.condition, note: `${via === "inherited" ? "came with" : "built"} ${f.name}${f.by ? ` (${f.by})` : ""}${f.craftIds.length ? ` with ${f.craftIds.join(", ")}` : ""}` }].slice(-12);
    queueHoldingEvent(character, `${h.name || h.id} has ${f.name} now${f.by && f.by !== "you" ? `, ${f.by}'s work` : ""}.`);
  }
  return { ok: true, feature: f, holding: h, paid };
}

/** ⚑ THE WORDS THAT ASSERT A FEATURE. Each kind's own vocabulary — what a scene says when the thing is
 *  there. ⚠️ Deliberately literal: "wall" not "defence", "mine" not "resources". An inference that
 *  reaches is a guess, and the spec is explicit that this is a READING, not a guess. */
const FEATURE_WORDS = {   // module-private: read only by inferFeatures; the audit caught it exported to nothing
  mine: /\b(mine|mineshaft|ore|seam|lode|living iron)\b/i,
  quarry: /\bquarr(y|ies)\b/i,
  mill: /\b(mill|millstone|millwheel)\b/i,
  workshop: /\bworkshop\b/i,
  forge: /\b(forge|smithy|anvil)\b/i,
  kiln: /\bkiln\b/i,
  still: /\b(still|stillhouse|distill)\b/i,
  fishery: /\b(fishery|fish-?traps?|weir)\b/i,
  herd: /\b(herd|flock|pens?)\b/i,
  wall: /\b(wall|walls|rampart|palisade)\b/i,
  barrier: /\bbarriers?\b/i,
  tower: /\b(tower|watchtower)\b/i,
  sentries: /\b(sentr(y|ies)|watchmen|guards? posted|on watch)\b/i,
  temple: /\btemple\b/i,
  shrine: /\bshrine\b/i,
  quarters: /\b(quarters|barracks|bunkhouse|lodgings)\b/i,
  laboratory: /\blaborator(y|ies)\b/i,
  scriptorium: /\bscriptorium\b/i,
};

/** ⛔ WHAT THE RECORD ALREADY SAYS IS HERE. Reads the hold's OWN record first (history notes, what it was
 *  called, what it owes), then its place (description, tags — 42 locations are tagged `sacred`), then the
 *  chronicle — the richest source and, until now, entirely unread. Returns candidate features WITH their
 *  evidence, skipping kinds already built and kinds the player has said No to. PURE. */
export function inferFeatures(holding, { location = null, chronicle = [], cfg = null, max = 2 } = {}) {
  if (!holding) return [];
  const have = new Set(featuresOf(holding).map(f => f.kind));
  const refused = new Set(holding.notFeature || []);
  const known = cfg?.features?.kinds || cfg?.features || {};
  const own = [holding.describedAs, holding.obligation, ...(holding.history || []).map(h => h && h.note)].filter(Boolean).map(String);
  const place = [location?.descriptionSeed, location?.description].filter(Boolean).map(String);
  const nameRe = holding.name ? new RegExp(String(holding.name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") : null;
  const prose = nameRe ? (chronicle || []).filter(e => typeof e === "string" && nameRe.test(e)) : [];
  const out = [];
  for (const [kind, re] of Object.entries(FEATURE_WORDS)) {
    if (have.has(kind) || refused.has(kind)) continue;
    if (Object.keys(known).length && !known[kind]) continue;          // not a kind the catalogue knows
    const hitOwn = own.filter(t => re.test(t));
    const hitPlace = place.filter(t => re.test(t));
    const hitProse = prose.filter(t => re.test(t));
    // ⚑ a `sacred` tag is an authored assertion of meaning — it stands as evidence for a shrine on its own
    const sacred = (kind === "shrine") && Array.isArray(location?.tags) && location.tags.includes("sacred");
    // ⛔ STRONG EVIDENCE ONLY: the hold's own record or its place says it, or the chronicle says it twice.
    const strong = hitOwn.length || hitPlace.length || sacred || hitProse.length >= 2;
    if (!strong) continue;
    // ⚑ QUOTE THE SENTENCE THAT MATCHED, not the first 140 chars of a long description — measured, the
    // offer for a rebuilt post quoted its opening line, which contained none of the words that fired.
    const src = hitOwn[0] || hitPlace[0] || hitProse[0] || "";
    const at = src.search(re);
    const quote = at < 0 ? smartClamp(src, 140) : (at > 60 ? "…" : "") + src.slice(Math.max(0, at - 60), at + 80).trim() + (at + 80 < src.length ? "…" : "");
    out.push({ kind, why: sacred && !quote ? "this place is authored as sacred" : `the record reads: “${quote}”`,
      from: hitOwn.length ? "its own record" : hitPlace.length ? "its place" : sacred ? "the place's authored tags" : "the chronicle",
      strength: (hitOwn.length * 3) + (hitPlace.length * 2) + (sacred ? 2 : 0) + hitProse.length });
  }
  return out.sort((a, b) => b.strength - a.strength).slice(0, max);
}

/** ⚑ OFFER, ON THE TICK, AT MOST ONE NEW OFFER PER HOLD PER PASS — the chore constraint. Returns the offers
 *  it added. An offer is `{ holdingId, kind, why, from }` on `character.featureOffers`, and the same
 *  (hold, kind) is never offered twice while it stands. */
export function queueFeatureOffers(character, { locations = {}, cfg = null, worldCount = null } = {}) {
  ensureHoldings(character);
  // ⛔ CCODE-470: SCRUB WHAT IS ALREADY THERE. Two live saves carry an offer about a hold they do not own —
  // one of them holds nothing at all — so the array has crossed between characters at least once. This pass
  // owns the array; an entry naming somebody else's place is not this character's business and goes.
  const own = new Set((character.holdings || []).map(h => h && h.id).filter(Boolean));
  if (Array.isArray(character.featureOffers)) character.featureOffers = character.featureOffers.filter(o => o && own.has(o.holdingId));
  const offers = character.featureOffers || (character.featureOffers = []);
  const added = [];
  for (const h of character.holdings || []) {
    if (!h || h.lastFeatureOfferCount === worldCount) continue;
    const cands = inferFeatures(h, { location: locations[h.locationId] || null, chronicle: character.chronicle || [], cfg, max: 2 });
    const fresh = cands.find(c => !offers.some(o => o.holdingId === h.id && o.kind === c.kind));
    if (!fresh) continue;
    h.lastFeatureOfferCount = worldCount;
    const o = { holdingId: h.id, holdingName: h.name || h.id, kind: fresh.kind, why: fresh.why, from: fresh.from };
    offers.push(o); added.push(o);
  }
  return added;
}

/** The player answers. Yes records it through `addFeature` — the one door a feature enters by — attributed
 *  to the fiction. ⛑ No is REMEMBERED on the hold, so the same wrong guess is never made again: that is
 *  Erik's "get better at building itself", and it costs one array. */
export function answerFeatureOffer(character, index, accept, { day = null, worldCount = null, cfg = null } = {}) {
  const offers = character.featureOffers || [];
  const o = offers[index];
  if (!o) return { ok: false, why: "no such offer" };
  character.featureOffers = offers.filter((_, i) => i !== index);
  const h = (character.holdings || []).find(x => x && x.id === o.holdingId);
  if (!h) return { ok: false, why: "the holding is gone" };
  if (!accept) { h.notFeature = [...new Set([...(h.notFeature || []), o.kind])]; return { ok: true, refused: o.kind }; }
  return addFeature(character, h.id, { kind: o.kind, by: "the fiction", day, worldCount, cfg });
}

/** ⛔ CCODE-496 (ERIK, on the preview: "the tear it down button doesn't work on the wall") — ONE LIST.
 *
 *  This read `featuresOf(h)` — the STANDING features, `!f.building` — while both call sites number their
 *  buttons off `h.features`, the raw array. ⚠️ The two agree only while nothing is under construction, and a
 *  feature built through the Build verb STARTS under construction by design: `via: "built"` pays goods from
 *  the store first and stalls as work-in-progress when it cannot. So a wall on a hold with an empty store was
 *  invisible to the lookup, `list[index]` was undefined, and this returned a bare `null` that the handler
 *  ignored — a button that does nothing and says nothing.
 *
 *  ⛑ AND THE WRITE-BACK WAS THE WORSE HALF: `h.features = list.filter(...)` put the STANDING-only list back,
 *  so tearing down a standing feature on a hold with anything in progress would have SILENTLY DELETED every
 *  build under way. Nobody met it because the refusal above fired first — one defect hiding a bigger one.
 *
 *  Returns the removed feature, or `{ ok: false, why }` so a caller can SAY why nothing happened. */
export function removeFeature(character, id, index, { worldCount = null } = {}) {
  ensureHoldings(character);
  const h = character.holdings.find(x => x && x.id === id);
  if (!h) return { ok: false, why: "no such holding" };
  // ⚠️ THE SAME LIST THE BUTTONS ARE NUMBERED FROM. `allFeatures` is `h.features` minus nothing but blanks.
  const list = allFeatures(h);
  const i = Number(index);
  const f = Number.isInteger(i) ? list[i] : null;
  if (!f) return { ok: false, why: "that feature is not there any more — the screen is a beat behind" };
  h.features = list.filter((_, k) => k !== i);
  const what = f.name || f.kind;
  h.history = [...(h.history || []), { at: worldCount, from: h.condition, to: h.condition,
    note: f.building ? `${what} — the work on it stopped` : `${what} torn down` }].slice(-12);
  return f;
}

export function renameHolding(character, id, name, { worldCount = null } = {}) {
  ensureHoldings(character);
  const h = character.holdings.find(x => x && x.id === id);
  const next = String(name || "").trim();
  if (!h || !next || next === h.name) return h || null;
  const was = h.name;
  h.name = next;
  // ⛔ SPEC_holdings_screen §2 — A CACHED IMAGE SURVIVED A RENAME: Stillwater's Trouble carried art whose prompt read
  // "Raven's Home". `if (holding.image) return holding.image` is right for never-regenerate and wrong for the-subject-
  // changed. One clear, at the one moment the subject changes; the next read mints it fresh under the new name.
  if (h.image) delete h.image;
  h.history = [...(h.history || []), { at: worldCount, from: h.condition, to: h.condition, note: `renamed from ${was} to ${next}` }].slice(-12);
  queueHoldingEvent(character, `${was} is called ${next} now.`);
  return h;
}

/** Defence points: every martial feature's `defence` × its count. */
export function defenceOf(holding, cfg = null, { content = null } = {}) {
  let d = 0;
  for (const f of featuresOf(holding)) { const def = featureDef(f.kind, cfg); if (def?.family === "martial") d += (Number(def.defence) || 0) * (Number(f.count) || 1) * levelMult(f, def, "defence", { holding: holding, content }); }   // CCODE-452
  return d;
}
/** The hands a hold can work: the growth cap plus what its quarters add. */
export function handsCap(holding, cfg = null, { content = null } = {}) {
  let cap = Number(cfg?.growth?.maxHands) || 0;
  for (const f of featuresOf(holding)) { const def = featureDef(f.kind, cfg); if (def?.family === "people") cap += (Number(def.hands) || 0) * (Number(f.count) || 1) * levelMult(f, def, "hands", { holding: holding, content }); }   // CCODE-452
  return cap;
}
/** ⛔ CCODE-404 — HOW MANY MORE HANDS THIS PLACE CAN PUT UNDER ARMS, and the answer is the place's OWN authored capacity: the same
 *  `handsCap` that bounds its crew, less the crew already on it and the heads already mustered out of it.
 *
 *  ⚠️ SOLDIERS AND WORKERS DRAW ON ONE CAPACITY BECAUSE THEY EAT THE SAME BREAD. A hold that feeds three can field three or work
 *  three or split them, and that tension is the point — it is what makes "who can I afford" a question rather than a formality.
 *  ⛔ AND NO NUMBER HERE IS MINE: `maxHands` (3) plus each `family: "people"` feature's `hands` is what Aevi authored. Pure. */
export function musterCapacityOf(holding, cfg = null, { mustered = 0 } = {}) {
  if (!holding) return 0;
  const cap = handsCap(holding, cfg) || 0;
  const crew = Array.isArray(holding.crew) ? holding.crew.length : 0;
  return Math.max(0, cap - crew - Math.max(0, Number(mustered) || 0));
}

/** Who lives here: quarters' capacity, the people at work, the watch, the keeper. */
export function residentsOf(holding, cfg = null) {
  let homes = 0;
  // ⛔ CCODE-435: a barracks' beds are the band's, not homes for the hands — its `residents: true` read as Number(true) === 1, a home for one
  // worker, in a building that houses twenty soldiers (`bandBedsOf` counts them). ⚠️ The other `residents: true` records (longhouse, keeper's
  // hut, infirmary, deck space) still count one each, as they always have — what they house is Aevi's to count, and flagged to her.
  for (const f of featuresOf(holding)) { const def = featureDef(f.kind, cfg); if (def?.family === "people" && !housesABand(def)) homes += (Number(def.residents) || 0) * (Number(f.count) || 1); }
  const people = [...new Set([holding?.steward, ...(holding?.crew || []), ...(holding?.garrison || [])].filter(Boolean))];
  return { homes, people };
}
/** ⚑ WHAT THIS PLACE COSTS AND WHAT IT MAKES, IN ONE ANSWER — Erik: *"income vs expense, and per tick
 *  benefits"*. ⛔ Nothing answered that before: the card showed `keep: 14 crystal per pass` beside
 *  `produces: 8 raw material` and left the player to do arithmetic that was WRONG, because until a keeper
 *  sold, the true answer was "it drains forever and the goods strand".
 *
 *  ⚠️ IT READS THE SAME DIALS `tickStore` READS. A panel that computed its own economics would be a second
 *  implementation of the tick and would drift from it; this cannot disagree with the pass, because it is the
 *  same numbers in the same order.
 *
 *  ⛑ `net` IS THE HONEST ONE: what the purse actually feels each pass. A kept place sells `keeperSells` of
 *  what it made and pays its keep; a place with HANDS but no keeper sells `handsSell` (CCODE-469); a place with
 *  NOBODY on it pays the keep and banks everything, which reads as a negative net and a rising `banked` — the
 *  exact shape a player should be able to see before it costs them.
 *  ⚠️ THE SHARE COMES FROM `sellShareFor`, WHICH `tickStore` ALSO USES. This paragraph used to describe a rule
 *  this function spelled for itself, and the two drifted within the hour.
 *  PURE. */
export function holdingLedger(holding, { economy = null, cfg = null, regionId = null, density = null, character = null, locations = {} } = {}) {
  if (!holding) return null;
  const yields = yieldsFor(holding, cfg, { density }) || [];
  const upkeep = upkeepFor(holding, cfg) || 0;
  const share = sellShareFor(holding, cfg);   // ⛔ CCODE-470b: ONE definition — this was the second copy, and it was the stale one

  // what a pass MAKES, valued where the place stands
  let made = 0, madeUnits = 0;
  for (const y of yields) {
    const w = unitWorth(y.goods, { economy, regionId, cfg });
    madeUnits += Number(y.units) || 0;
    if (w) made += Math.round((Number(y.units) || 0) * w.each);
  }
  // ⚠️ THE SALE IS A SHARE OF THE STORE, NOT OF THIS PASS'S YIELD — the same rounding `tickStore` does, over
  // the store as it will stand once the yield lands, or the panel promises a number the pass misses.
  // ⛔ CCODE-470c — AND THE VALUE DID NOT FOLLOW THE UNITS. `soldUnits` was counted over store + yield, exactly
  // as above, while `sells` was `made * share` — the value of THIS PASS ALONE. So the card under-promised by
  // whatever was already in the shed: 36 where the pass paid 65, on a hold with eight raw material banked.
  // ⛑ Valued GOOD BY GOOD over the post-yield store, with `tickStore`'s own per-good rounding, so the two
  // agree by construction rather than by coincidence. Found by the gate that asserts they agree at all.
  const after = { ...(holding.store || {}) };
  for (const y of yields) after[y.goods] = (Number(after[y.goods]) || 0) + (Number(y.units) || 0);
  let sells = 0, soldUnits = 0;
  if (share > 0) {
    for (const [g, n] of Object.entries(after)) {
      const units = Math.round((Number(n) || 0) * share);
      if (units <= 0) continue;
      const w = unitWorth(g, { economy, regionId, cfg });
      if (!w) continue;
      const val = Math.round(units * w.each);
      if (val <= 0) continue;
      soldUnits += units; sells += val;
    }
  }

  const nameOf = (id) => character?.npcRegistry?.[id]?.name || id;
  const crew = [...new Set(holding.crew || [])].filter(Boolean);
  const watch = watchOf(holding, cfg) || [];
  const res = residentsOf(holding, cfg) || { homes: 0, people: [] };

  return {
    keeper: holding.steward ? { id: holding.steward, name: nameOf(holding.steward) } : null,
    // ⛔ BY TYPE, because the types do different things: crew add yield, a garrison is what SEES a raid
    // coming, and residents are who the place houses. One number would hide the only distinction that matters.
    people: {
      keeper: holding.steward ? 1 : 0,
      crew: crew.length,
      garrison: [...new Set(holding.garrison || [])].filter(Boolean).length,
      watch: watch.length,
      residents: res.people.length,
      homes: res.homes,
      named: res.people.map(id => ({ id, name: nameOf(id) })),
    },
    perPass: {
      yields: yields.map(y => ({ goods: y.goods, units: Number(y.units) || 0, feature: y.feature || null })),
      units: madeUnits,
      worth: made,          // what a pass makes, valued HERE
      sells,                // what the keeper turns into coin
      soldUnits,
      upkeep,
      fees: serviceIncome(character, holding, { cfg, locations, passes: Number(holding.relayPasses) || 0 })?.crystal || 0,   // runner fees (Erik 2026-09-06)
      net: sells + (serviceIncome(character, holding, { cfg, locations, passes: Number(holding.relayPasses) || 0 })?.crystal || 0) - upkeep,  // ⛑ what the purse actually feels
      banks: madeUnits - soldUnits,
    },
    store: { units: storeTotal(holding), worth: storeWorth(holding, { economy, regionId, cfg }) || 0 },
    features: featuresOf(holding).map(f => ({ kind: f.kind, count: Number(f.count) || 1, name: f.name || null })),
    condition: holding.condition || null,
    unkept: !holding.steward,
  };
}

/** Every yield a hold makes this pass: its own kind's, then each material feature's. */
/** ⛑ SNG-654 A — WHAT THIS HOLD MAKES IN A PASS, which is the number a standing route's value is built on and the
 *  number the tick adds to the store. ONE function, two readers.
 *
 *  ⚠️ PLURAL, and that matters: a post's own `yields` is usually null, and its MATERIAL FEATURES are where its
 *  goods come from — measured on the live saves, 4 of 6 holds produce only through a mine or a fishery. ⛑ And a
 *  tended place makes a quarter more (`workMods().yieldMult`, CCODE-450), which is part of what it makes and so
 *  belongs here rather than at one caller. PURE. */
export function producesPerPass(holding, cfg, { density = null, content = null } = {}) {
  const tendMult = workMods(holding).yieldMult;
  return yieldsFor(holding, cfg, { density, content })
    .map(y => (tendMult !== 1 && y.units > 0 ? { ...y, units: Math.round(y.units * tendMult), tended: true } : y));
}

export function yieldsFor(holding, cfg, { density = null, content = null } = {}) {
  const out = [];
  const own = yieldFor(holding, cfg, { density });
  if (own) out.push(own);
  const base = Number((cfg?.yieldByCondition || {})[holding?.condition]);
  if (!Number.isFinite(base) || base <= 0) return out;
  for (const f of featuresOf(holding)) {
    const def = featureDef(f.kind, cfg);
    const good = f.yields || def?.yields;   // the feature's own override first, then the kind's default
    if (def?.family !== "material" || !good) continue;
    const proto = { ...holding, kind: "enterprise", yields: good };
    const y = yieldFor(proto, cfg, { density });
    if (y) out.push({ ...y, units: Math.round(y.units * (Number(f.count) || 1) * levelMult(f, def, "yield", { holding, content })), feature: f.name || f.kind });   // CCODE-452 · SNG-679 S6
  }
  return out;
}
/* ══════════ ⛔ CCODE-452 — A FEATURE HAS A LEVEL (1–3), RAISED AS A JOB ══════════
 * The Fell Pell prototype's Holds tab ("Build or raise … Make it a job"), which Erik prioritised. A level multiplies what the feature DOES,
 * family by family, and only where that is wired — so a level is offered only where it would change something (`levelEffectOf`):
 *   martial: defence ×2 / ×3 · meaning: aura ×1.5 / ×2, and one / two more pilgrims where it draws them · people: room for ×2 / ×3 the
 *   hands · material: yield ×1.5 / ×2 · craft (a forge, a smithy): a third / two-thirds more made a pass · and upkeep ×1.5 / ×2.
 * ⚠️ The prototype's words for level 3 ("WARDED — a crafted attack on it is halved", "a blessing on those who keep it", "MASTERWORK — the
 * finest a craft can make") are NOT offered: nothing in the game reads them yet, and a level that promised them would be a claim about a
 * mechanism. ⚠️ THE NUMBERS ARE THE PROTOTYPE'S, in code (one table, every reader) until Aevi wants them in content. */
export const LEVEL_DEFAULTS = {
  martial: { defence: [1, 2, 3], upkeep: [1, 1.5, 2] },
  meaning: { aura: [1, 1.5, 2], pilgrims: [0, 1, 2], upkeep: [1, 1.5, 2] },
  people: { hands: [1, 2, 3], upkeep: [1, 1.5, 2] },
  craft: { rate: [1, 4 / 3, 5 / 3], upkeep: [1, 1.5, 2] },
  material: { yield: [1, 1.5, 2], upkeep: [1, 1.5, 2] },
};
export function featureLevel(f) { return Math.max(1, Math.min(3, Math.floor(Number(f?.level) || 1))); }
/** What a feature's level multiplies `key` by (pilgrims: how many MORE). Pure. */
export function levelMult(f, def, key, { holding = null, content = null } = {}) {
  const row = LEVEL_DEFAULTS[def?.family]?.[key];
  const floor = key === "pilgrims" ? 0 : 1;
  const v0 = Array.isArray(row) ? Number(row[featureLevel(f) - 1]) : floor;
  const lvl = Number.isFinite(v0) ? v0 : floor;
  /* ⛔ SNG-679 S6 — AND ITS STATE MULTIPLIES WHAT IT GIVES, AT THE ONE PLACE A FEATURE'S MULTIPLIER IS
   * COMPUTED. ✅ Aevi: *"the effect multiplies what the feature gives (yield, defence, aura, beds,
   * facility)"*, and *"a hold's own state caps its features."* ⛑ Folded into `levelMult` rather than added
   * at the seven call sites, because a feature's effect already has exactly one multiplier reader — and the
   * seventh caller to be written would otherwise be the one that forgot. A raised, damaged wall is ×2 ×0.5.
   * ⚠️ `upkeep` is deliberately NOT scaled: a broken mill still has to be kept, and halving its keep would
   * pay the owner for the damage. Her effect list names what a feature GIVES, and keep is what it costs. */
  if (key === "upkeep" || !content) return lvl;
  const sc = featureScale(null, { feature: f, hold: holding, content });
  return lvl * (Number.isFinite(sc.mult) ? sc.mult : 1);
}
const MAKER_KINDS = ["forge", "smithy"];   // the armory's makers (armory.js ARMORY_DEFAULTS.makers) — a craft level speeds what they make
/** What raising a kind WOULD change, as words for a level — or null when a level would change nothing wired. Pure. */
export function levelEffectOf(def) {
  if (!def) return null;
  if (def.family === "martial" && Number(def.defence) > 0) return (L) => `defence ×${[1, 2, 3][L - 1]}`;
  if (def.family === "meaning" && (Number(def.aura) > 0 || Number(def.pilgrims) > 0))
    return (L) => `aura ×${[1, 1.5, 2][L - 1]}${Number(def.pilgrims) > 0 && L > 1 ? `, and ${L - 1 === 1 ? "one more pilgrim" : "two more pilgrims"}` : ""}`;
  if (def.family === "people" && Number(def.hands) > 0) return (L) => `room for ${L === 1 ? "the" : `${L}×`} hands it houses`;
  if (def.family === "material" && def.yields) return (L) => `yield ×${[1, 1.5, 2][L - 1]}`;
  if (def.family === "craft" && (MAKER_KINDS.includes(def.kind) || MAKER_KINDS.includes(def.variantOf))) return (L) => (L === 1 ? "its work as built" : `${L === 2 ? "a third" : "two-thirds"} more made a pass`);
  return null;
}
const RAISE_NEEDS = {
  martial: [["SHAPE", 2, "raise it"], ["PROTECT", 1, "lay it out to be held"]],
  meaning: [["SHAPE", 2, "raise it"], ["INFLUENCE", 1, "consecrate it"]],
  people: [["SHAPE", 2, "raise it"], ["SUSTAIN", 1, "keep the builders fed"]],
  craft: [["SHAPE", 2, "build it"], ["KNOW", 1, "fit it for the work"]],
  material: [["SHAPE", 2, "open it"], ["SUSTAIN", 1, "stock it"]],
};
const goodsWords = (g) => Object.entries(g || {}).map(([k, n]) => `${n} ${String(k).replace(/_/g, " ")}`).join(", ");
const theName = (s) => String(s || "it").replace(/^an? /i, "the ");
/** ⛔ WHAT RAISING A FEATURE A LEVEL TAKES — the kind's build goods ×2 for level 2 and ×4 for level 3 (set aside from the hold's store when it
 *  is posted), its build days ×3 hand-days ×2 / ×3, a job of level 8 + 6 × the level, and the upkeep it will cost after. Pure. */
export function raiseQuote(holding, index, cfg = null) {
  const f = (holding?.features || [])[Number(index)];
  if (!f || f.building) return { ok: false, why: "nothing standing there to raise" };
  const def = featureDef(f.kind, cfg);
  const eff = levelEffectOf(def);
  if (!eff) return { ok: false, why: "a level would change nothing it does yet" };
  const L = featureLevel(f) + 1;
  if (L > 3) return { ok: false, why: "it stands at its height" };
  const goods = Object.fromEntries(Object.entries(def.build?.goods || {}).map(([g, q]) => [g, Math.max(1, Math.round((Number(q) || 0) * [1, 2, 4][L - 1]))]));
  const short = Object.entries(goods).filter(([g, q]) => (Number(holding.store?.[g]) || 0) < q).map(([g, q]) => `${q - (Number(holding.store?.[g]) || 0)} more ${g.replace(/_/g, " ")}`);
  const up = (lv) => Math.round((Number(def.upkeep) || 0) * (Number(f.count) || 1) * (LEVEL_DEFAULTS[def.family]?.upkeep?.[lv - 1] ?? 1) * 10) / 10;
  return { ok: !short.length, why: short.length ? `the store needs ${short.join(" and ")}` : null, level: L, goods, label: String(f.name || def.label || f.kind),
    effort: (Number(def.build?.days) || 8) * 3 * [1, 2, 3][L - 1], jobLevel: 8 + 6 * L, effect: eff(L), upkeepNow: up(L - 1), upkeepThen: up(L),
    needs: (RAISE_NEEDS[def.family] || RAISE_NEEDS.craft).map(([family, weight, what]) => ({ family, weight, what })) };
}
/** Post the raise: the job goes on the board and its materials leave the store, set aside for the work. Mutates. */
export function postRaise(character, holdId, index, { cfg = null, day = null } = {}) {
  const h = (character?.holdings || []).find(x => x && String(x.id) === String(holdId));
  if (!h) return { ok: false, why: "no such holding" };
  if (!h.locationId) return { ok: false, why: "the hold has no place yet — a raise is done where it stands" };
  const q = raiseQuote(h, index, cfg);
  if (!q.ok) return q;
  const f = h.features[Number(index)];
  const spec = { id: `raise-${h.id}-${f.kind}-${q.level}`.slice(0, 80),   // prose-cap-ok: an identifier
    label: smartClamp(`Raise ${theName(q.label)} at ${h.name || "the hold"} to level ${q.level}`, 120),
    where: h.locationId, level: q.jobLevel, effort: q.effort, needs: q.needs, from: "a build",
    stakes: { xp: 10 * q.level, ...(q.level === 3 ? { deed: `Raised ${theName(q.label)} to its height at ${h.name || "the hold"}` } : {}),
      raise: { holdId: h.id, index: Number(index), kind: f.kind, level: q.level, goods: q.goods } } };
  const r = postJob(character, spec, { day });
  if (!r.ok) return r;
  h.store = h.store && typeof h.store === "object" ? h.store : {};
  for (const [g, n] of Object.entries(q.goods)) h.store[g] = (Number(h.store[g]) || 0) - n;
  h.history = [...(h.history || []), { at: null, from: h.condition, to: h.condition, note: `set aside ${goodsWords(q.goods)} to raise ${theName(q.label)} to level ${q.level}` }].slice(-12);
  return { ok: true, job: r.job, quote: q };
}
/** The materials set aside come back to the store — the job dropped, or the work not done. → { said }. Mutates. */
export function returnRaiseGoods(character, raise) {
  const h = (character?.holdings || []).find(x => x && String(x.id) === String(raise?.holdId));
  if (!h || !raise?.goods) return { said: null };
  h.store = h.store && typeof h.store === "object" ? h.store : {};
  for (const [g, n] of Object.entries(raise.goods)) h.store[g] = (Number(h.store[g]) || 0) + (Number(n) || 0);
  return { said: `${goodsWords(raise.goods)} back in the store at ${h.name || "the hold"}` };
}
/** A raise done: the feature stands at its new level — if it is still the same kind at that place in the list. → { said }. Mutates. */
export function applyRaise(character, raise) {
  const h = (character?.holdings || []).find(x => x && String(x.id) === String(raise?.holdId));
  const f = h?.features?.[Number(raise?.index)];
  if (!h || !f || String(f.kind) !== String(raise.kind)) return { said: raise ? `the raise found nothing to raise — ${goodsWords(raise.goods)} went into the work` : null };
  f.level = Math.max(featureLevel(f), Math.min(3, Number(raise.level) || 1));
  h.history = [...(h.history || []), { at: null, from: h.condition, to: h.condition, note: `${f.name || f.kind} raised to level ${f.level}` }].slice(-12);
  return { said: `${theName(f.name || f.kind)} at ${h.name || "the hold"} stands at level ${f.level} now` };
}

/** The meaning a hold's temples and shrines add to the place it stands in (SPEC_meaning_density: a hold IS people living somewhere). */
/** ✅ R46b: a meaning feature may carry a POWER-SOURCE FIELD — `substrateSource: {kind: "pool"|"sink", delta}` on the
 *  catalogue kind — and a hold is a STATIONARY aura (SPEC_holding_attributes §3c: "companions already carry substrateAura;
 *  a hold is a stationary aura"). The delta rides the same term a carried charge does, so a temple thickens or thins the
 *  apparatus under it exactly as a Waystaff does in a hand. ⚠️ And a hold may be BOTH — dense in meaning, thin in
 *  apparatus — which is the Numinous's authored problem (R38: meaning is the ceiling, substrate the penalty). */
export function holdingFieldDelta(character, locationId, cfg = null, { items = null } = {}) {
  let d = 0;
  for (const h of holdingsAt(character, locationId)) for (const f of featuresOf(h)) {
    const def = featureDef(f.kind, cfg);
    const src = def?.substrateSource;
    if (!src) continue;
    const sign = String(src.kind) === "sink" ? -1 : 1;
    d += sign * Math.abs(Number(src.delta) || 0) * (Number(f.count) || 1);
  }
  // ⛔ CCODE-444 — AND WHAT ITS VAULT KEEPS: a well or sink stored at a hold works where it is kept (Erik's pick), unless switched off
  for (const h of holdingsAt(character, locationId)) for (const it of vaultOf(h)) {
    if (!it || it.active === false) continue;
    d += chargeOf(it, items || {});   // the catalogue by id — a kept Waystaff is 0.18 whether or not its pack copy said so
  }
  return Math.round(d * 1000) / 1000;
}

/** What at a hold moves the ground where you stand, itemised — its built wells and sinks, and what its vault keeps switched on — so the
 *  receipt can name the cause (§9b invariant 5), as `carriedSubstrateSources` does for the pack. Pure. */
export function holdingFieldSources(character, locationId, cfg = null, { items = null } = {}) {
  const out = [];
  for (const h of holdingsAt(character, locationId)) {
    for (const f of featuresOf(h)) {
      const src = featureDef(f.kind, cfg)?.substrateSource;
      if (!src) continue;
      const delta = (String(src.kind) === "sink" ? -1 : 1) * Math.abs(Number(src.delta) || 0) * (Number(f.count) || 1);
      if (delta) out.push({ name: `${f.name || f.kind} at ${h.name || "your hold"}`, delta: Math.round(delta * 1000) / 1000, kind: "hold" });
    }
    for (const it of vaultOf(h)) {
      if (!it || it.active === false) continue;
      const c = chargeOf(it, items || {});
      if (c) out.push({ name: `${it.customName || it.name}, kept at ${h.name || "your hold"}`, delta: c, kind: "vault" });
    }
  }
  return out;
}

/** ⛔ CCODE-444 — A HOLD KEEPS VALUABLES. Erik: "we should be able to have valuable items stored in a holding - I'm thinking about mobile
 *  energy wells and sinks, valuable statues, artifacts, etc." The vault is the pack's own items, whole, moved while you stand in the hold.
 *  ⛑ A well or sink kept there WORKS THERE (his pick): its charge joins `holdingFieldDelta`, so every craft worked at that place feels it —
 *  unless it is switched off (`active === false`), which is his second ask. Pure readers; the movers mutate. */
export function vaultOf(holding) { return Array.isArray(holding?.vault) ? holding.vault : []; }

/** An item's field charge, its own or its catalogue's — 0 for a thing that moves no ground. Pure. */
export function chargeOf(item, catalog = {}) {
  const d = { ...((item?.id && catalog?.[item.id]) || {}), ...(item || {}) };
  const c = Number(d.substrateCharge);
  return Number.isFinite(c) && c !== 0 ? c : 0;
}

/** How a charge reads: "a well, +0.18, on". Pure. */
export function chargeWord(item, catalog = {}) {
  const c = chargeOf(item, catalog);
  if (!c) return "";
  return `${c > 0 ? "a well" : "a sink"}, ${c > 0 ? "+" : "−"}${Math.abs(c)}, ${item?.active === false ? "off" : "on"}`;
}

// ⚠️ STRICT: nowhere is not "here". An unplaced hold has no vault to stand in, and a character with no current place is at no hold.
const vaultHere = (character, holdId, hereId) => {
  const h = (character?.holdings || []).find(x => x && String(x.id) === String(holdId));
  if (!h) return { why: "no such holding" };
  if (!h.locationId) return { why: "this hold has no place yet — say where it stands first" };
  if (String(hereId || "") !== String(h.locationId)) return { why: "the vault is at the hold — you put things in and take them out where it stands" };
  return { h };
};
const PACK_HOLDS = 30;   // addItem's own cap — a withdrawal that would pass it is refused, not silently grown or dropped

/** Put these things from the pack into the hold's vault, where you stand in it — whole stacks. → { ok, moved, why }. Mutates. */
export function depositToVault(character, holdId, names = [], { hereId = null } = {}) {
  const { h, why } = vaultHere(character, holdId, hereId);
  if (!h) return { ok: false, why };
  const want = new Set((Array.isArray(names) ? names : [names]).map(n => String(n || "").toLowerCase()).filter(Boolean));
  const inv = Array.isArray(character.inventory) ? character.inventory : [];
  const moving = inv.filter(it => it && want.has(String(it.customName || it.name || "").toLowerCase()) && String(it.kind || "") !== "quest");
  if (!moving.length) return { ok: false, why: "nothing named that can be put away is in the pack" };
  character.inventory = inv.filter(it => !moving.includes(it));
  h.vault = [...vaultOf(h), ...moving];
  return { ok: true, moved: moving.map(it => it.customName || it.name) };
}

/** Take these things out of the hold's vault into the pack, where you stand in it. → { ok, moved, why }. Mutates. */
export function withdrawFromVault(character, holdId, names = [], { hereId = null } = {}) {
  const { h, why } = vaultHere(character, holdId, hereId);
  if (!h) return { ok: false, why };
  const want = new Set((Array.isArray(names) ? names : [names]).map(n => String(n || "").toLowerCase()).filter(Boolean));
  const moving = vaultOf(h).filter(it => it && want.has(String(it.customName || it.name || "").toLowerCase()));
  if (!moving.length) return { ok: false, why: "nothing named is in the vault" };
  const carried = Array.isArray(character.inventory) ? character.inventory.length : 0;
  if (carried + moving.length > PACK_HOLDS) return { ok: false, why: `your pack holds ${PACK_HOLDS} things and has ${carried} — make room first` };
  h.vault = vaultOf(h).filter(it => !moving.includes(it));
  character.inventory = [...(Array.isArray(character.inventory) ? character.inventory : []), ...moving];
  return { ok: true, moved: moving.map(it => it.customName || it.name) };
}

/** What a hold's vault says to the GM: " — its vault keeps the Waystaff (a well, +0.18, on), a marble saint". Pure. */
function vaultSaid(h, items = null) {
  const v = vaultOf(h);
  if (!v.length) return "";
  return ` — its vault keeps ${v.map(it => { const w = chargeWord(it, items || {}); return `${it.customName || it.name}${it.qty > 1 ? ` x${it.qty}` : ""}${w ? ` (${w})` : ""}`; }).join(", ")}`
    + (v.some(it => chargeOf(it, items || {})) ? "; a well or sink kept there works on the ground at that place while it is on, and a switched-off one moves nothing" : "");
}


/** ✅ R46b: REVENUE FROM PILGRIMS — a hold that earns from ATTENDANCE rather than production. *"A temple yields because
 *  people come, not because it makes a good."* The take scales with the MEANING of the place, which is the thing they come
 *  for; it is paid into the purse, because a pilgrim leaves coin and not ore. */
export function pilgrimIncome(holding, { cfg = null, meaning = 0, content = null } = {}) {
  // ⚠️ the dials sit with the KINDS that name the pilgrims (economy.holdFeatures), not with the store's own numbers
  const p = cfg?.features?.pilgrims || cfg?.pilgrims || null;
  const rate = Number(p?.perPilgrim);
  if (!Number.isFinite(rate) || rate <= 0) return 0;
  let heads = 0;
  for (const f of featuresOf(holding)) {
    const def = featureDef(f.kind, cfg);
    heads += (Number(def?.pilgrims) || 0) * (Number(f.count) || 1) + (Number(def?.pilgrims) > 0 ? levelMult(f, def, "pilgrims", { holding: holding, content }) * (Number(f.count) || 1) : 0);   // CCODE-452
  }
  if (!heads) return 0;
  const draw = 1 + Math.max(0, Number(meaning) || 0) * (Number(p.perMeaning) || 0);
  return Math.max(0, Math.round(heads * rate * draw));
}

export function holdingMeaningAura(character, locationId, cfg = null, { content = null } = {}) {
  let aura = 0;
  for (const h of holdingsAt(character, locationId)) for (const f of featuresOf(h)) { const def = featureDef(f.kind, cfg); if (def?.family === "meaning") aura += (Number(def.aura) || 0) * (Number(f.count) || 1) * levelMult(f, def, "aura", { holding: h, content }); }
  return Math.round(aura * 1000) / 1000;
}
