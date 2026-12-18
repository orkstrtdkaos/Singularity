// engine/powers.js — WHO HOLDS THE GROUND, AND WHAT THAT COSTS YOU FOR STANDING ON IT.
//
// ⛔ ERIK (SNG-634): forces that hold ground and can be allied with, opposed, broken and taken over.
// ⚑ AEVI'S FINDING UNDER IT, AND IT IS THE REASON THIS FILE EXISTS: `holdings.js:717` drew a raid as
//   `{ n: dangerLevel, quality: dangerLevel/2, what: "raiders" }`. The band and legion machinery built in
//   CCODE-404–407 has had NOBODY WITH A NAME on the other side of the field since the day it shipped.
//
// ⛑ READERS BEFORE CONTENT, which is her own condition for applying the change set: "CCode applies, after
//   Erik rules on spec §8 and readers C1 and C2 exist — content first would be the no-reader shape this
//   project keeps closing." So every function here is written and gated against the record SHAPE before a
//   single power record is on disk, and the gates drive fixtures. A field authored into a world with no
//   reader is the failure this project has closed eleven times.
//
// ⚠️ THIS FILE IS PURE AND TAKES ITS WORLD IN. Nothing here fetches, and `character` is only ever read or
//   given an explicit, named write (`notePowerLoss`, `breakPower`) — the same contract as holdings.js.
//
// THE TWO READERS SNG-634 §6 ORDERS FIRST, because "C1 and C2 alone change the game":
//   C1 · a raid on a hold inside a power's `reach` is drawn from THAT POWER's strength, is named, and its
//        losses persist — so clearing a band is not a coin-flip you re-roll next week.
//   C2 · effective danger = authored + Σ `dangerLift` of the STANDING powers whose reach covers the place.
//        Erik's 2026-07-19 ruling, mechanised: clearing them lowers it.

import { smartClamp } from "./namematch.js";   // a reason is prose, and prose is clamped on a word boundary
import { sheetFor, tierOf, personRecordFor } from "./npcsheet.js";   // SNG-655: a named raider is a person, and a person has a rung
import { walkingDays } from "./worldmap.js";    // ⛔ SNG-634 C7 `neighbour`: how close your ground is to theirs
import { applyMapChange } from "./mapstate.js";
import { stepVerb, dayDraw, POWER_MIND, joltMind, seedMinds, settleMissions, missionNews, closeGatherings, gatheringNews, planMission, planGathering } from "./powerminds.js";   // ⛔ CCODE-1113 (Q54 session (a)): a power's mind leans its verb, and a player's act jolts it   // ✅ SNG-679 S4: a seat broken by force leaves its gate damaged, through the one door

/** ⛔ THE LOADED POWERS, or an empty list. ⚠️ ALWAYS AN ARRAY: every reader below runs on a world with no
 *  powers in it at all and must behave exactly as the game did before them, because for most of the
 *  world's places that is the truth. */
/** ⛔ CCODE-849 (Aevi's F268): "The Seraphic Orders's crusade", "The Wardens of Cairnhold has lost people". A power whose name is a plural is a they ("The Edge Riders
 *  have"), and a plural owns with a bare apostrophe ("the Orders' crusade"). The head word is the one before "of": the Wardens, not Cairnhold. Pure. */
export const pluralName = n => { const head = String(n || "").split(/\s+(?:of|at|on|in|from|under|beyond|below|above)\s+/i)[0].trim().split(/\s+/).at(-1) || ""; return /(?:men|folk|people|kin)$/i.test(head) || (/[^s]s$/i.test(head) && !/(?:us|is|ys|as)$/i.test(head)); };
export const whoseName = n => (pluralName(n) && /s$/i.test(String(n || "")) ? `${n}'` : `${n}'s`);
const they = n => (pluralName(n) ? { has: "have", is: "are", was: "were", it: "they", its: "their" } : { has: "has", is: "is", was: "was", it: "it", its: "its" });

export function powersFrom(content) {
  const p = content?.powers;
  if (Array.isArray(p)) return p.filter(Boolean);
  if (p && typeof p === "object") return Object.values(p).filter(Boolean);
  return [];
}

export function powerById(id, content) {
  if (!id) return null;
  return powersFrom(content).find(p => p && p.id === id) || null;
}

/** ⛔ WHAT THIS CHARACTER HAS DONE TO A POWER — and it lives on the SAVE, not on the record. Two players
 *  meet the same authored Tollmen; only one of them has broken their chain-post. `power_*` records are
 *  shared canon and must never carry one player's history. */
export function powerStateOf(character, id) {
  const s = character?.powerState;
  return (s && typeof s === "object" && s[id]) || null;
}

/** ⛔ CCODE-1145 (Erik, 12-18: "Yes", it is so for everybody): what OTHER players have done to a power, as this save last read it (`powerdeeds.othersDeeds`). Null when nobody has. Pure. */
export const doneByOthers = (character, id) => character?.worldState?.worldDeeds?.[id] || null;

/** ⛔ STANDING = NOT BROKEN. The one predicate C2 turns on, named so the question reads the same everywhere.
 *  ⚠️ A power with every contingent dead is broken WHETHER OR NOT anybody said so — otherwise a band you
 *  wiped out would keep lifting the danger of the road it no longer holds. */
export function isStanding(character, power) {
  if (!power) return false;
  const st = powerStateOf(character, power.id);
  if (st?.broken || doneByOthers(character, power.id)?.broken) return false;   // CCODE-1145: broken by anybody is broken
  return headsOf(contingentsOf(power, character)) > 0;
}

/** Total heads across a contingent list. */
export function headsOf(contingents) {
  return (Array.isArray(contingents) ? contingents : []).reduce((n, c) => n + Math.max(0, Number(c?.n) || 0), 0);
}

/** ⛔ WHAT THIS PLAYER TOOK OFF A POWER, by contingent. Kept apart since CCODE-1143 (`byYou`); in a save from before it, the one tally of the player's own (`lostToYou`, CCODE-525) is laid over the
 *  losses it was counted in, the largest first, and the rest of them were the power's own feuds. Pure. */
export function yourBlows(st) {
  if (st?.byYou && typeof st.byYou === "object") return st.byYou;
  let left = Math.max(0, Number(st?.lostToYou) || 0); const out = {};
  for (const [at, n] of Object.entries(st?.lost || {}).sort((a, b) => (Number(b[1]) || 0) - (Number(a[1]) || 0))) { const k = Math.min(left, Math.max(0, Number(n) || 0)); if (k) { out[at] = k; left -= k; } }
  return out;
}
const sumLosses = (a = {}, b = {}) => { const out = { ...(a || {}) }; for (const [at, n] of Object.entries(b || {})) out[at] = (Number(out[at]) || 0) + (Number(n) || 0); return out; };

/** ⛔ WHAT A POWER CAN STILL FIELD: its authored contingents MINUS what this character has taken off them.
 *  ⚑ This is the whole of "losses persist". The authored record is never mutated; the save carries the
 *  subtraction, indexed by contingent so a crossbow line and a cudgel line are not one pool. */
export function contingentsOf(power, character) {
  const base = Array.isArray(power?.strength?.contingents) ? power.strength.contingents : [];
  // ⛔ CCODE-1143: where the world's own account of the powers has been read, what a power did OFFSTAGE is the world's and only the player's own blows are this save's
  const mine = powerStateOf(character, power?.id), world = character?.worldState?.worldPowers, st = world ? { grownHeads: world[power?.id]?.grownHeads, lost: sumLosses(sumLosses(world[power?.id]?.lost, yourBlows(mine)), doneByOthers(character, power?.id)?.lost) } : mine;
  const lost = st?.lost;
  // ⛔ SNG-634 C4 — AND A POWER CAN GROW. `grownHeads` is what its verbs have earned it (see `powerPass`),
  // spread across its own contingents in proportion so a crossbow line and a household blade grow together
  // rather than one of them becoming the whole band.
  const grown = Math.max(0, Number(st?.grownHeads) || 0);
  const total = base.reduce((n, c) => n + Math.max(0, Number(c?.n) || 0), 0) || 1;
  if ((!lost || typeof lost !== "object") && !grown) return base.map(c => ({ ...c }));
  return base.map((c, i) => {
    const authored = Math.max(0, Number(c.n) || 0);
    const gone = Math.max(0, Number(lost?.[i]) || 0);
    const gain = grown ? Math.round(grown * (authored / total)) : 0;
    return { ...c, n: Math.max(0, authored - gone + gain) };
  }).filter(c => (Number(c.n) || 0) > 0);
}

/** ⛔ C4 · WHO KEEPS A HOUSE HERE. ✅ ERIK, 2026-10-04: *"it's more that every tradition had powers there… the
 *  Council of Mavens holds sway in general but it is truly a big swirl of powers."*
 *
 *  ⚠️ THIS IS PRESENCE, NOT REACH, AND THE DISTINCTION IS THE WHOLE POINT. A house is an embassy: somebody of
 *  theirs is in the room. It is deliberately NOT a `reach` entry, never enters `powersReaching`, lifts no danger
 *  and anchors no territory — Aevi's C4 names the reason outright, that putting the Crossing into 34 powers'
 *  `reach` lists *"would have made the hub the most dangerous road in the world"*.
 *  ⛑ The hub is held by the Mavens, who are seated there. Everyone else is a guest with a door key. PURE. */
export function housesAt(locationId, content) {
  if (!locationId) return [];
  const here = String(locationId);
  return (powersFrom(content) || [])
    .filter((p) => p?.houseAt && String(p.houseAt) === here)
    .map((p) => ({ id: p.id, name: p.name || p.id, kind: p.kind || null, tradition: p.tradition || null, seat: p.seat || null }))
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));
}

/** ⛔ C4.2 · WHO IS IN THE ROOM, for the GM. ✅ ERIK: *"every tradition had powers there… it is truly a big
 *  swirl of powers."* One line each, by name and kind, so the narrator can have a Maven's clerk and a Bedrock
 *  factor both standing in the same hall without inventing either.
 *  ⚠️ IT SAYS PLAINLY THAT A HOUSE IS NOT A CLAIM, because the nearest thing the GM already has —
 *  `powersHoldingForGM` — is about reach, and a narrator handed both without that line would read thirty-three
 *  embassies as thirty-three armies. PURE. */
export function housesForGM(locationId, { content = null } = {}) {
  const here = housesAt(locationId, content);
  if (!here.length) return null;
  const word = { sovereignty: "a crown", lordship: "a lord", outlaw_crown: "an outlaw crown",
    guild: "a guild", order: "an order", outlaw_band: "a band", trade_house: "a trade house" };
  return {
    n: here.length,
    note: "A HOUSE IS PRESENCE, NOT A CLAIM: these powers keep a door and somebody of theirs here. They hold no "
      + "ground at this place and lift no danger on its roads — who HOLDS it is in powersHereDetail.",
    houses: here.map((p) => ({ name: p.name, kind: p.kind,
      say: `${p.name} — ${word[p.kind] || p.kind || "a power"}${p.seat ? `, seated at ${p.seat}` : ""}` })),
  };
}

/** ⛔ EVERY POWER WHOSE REACH COVERS A PLACE. `reach` is a list of location ids — the places a power's
 *  presence is FELT, which is deliberately wider than the places it holds.
 *  ⚠️ STANDING ONLY BY DEFAULT: a broken power reaches nowhere. Pass `{ standingOnly: false }` to ask who
 *  USED to, which is what a "you broke them" line needs. */
export function powersReaching(locationId, { content = null, character = null, standingOnly = true } = {}) {
  if (!locationId) return [];
  return powersFrom(content).filter(p =>
    Array.isArray(p?.reach) && p.reach.includes(locationId)
    && (!standingOnly || isStanding(character, p)));
}

/** ⛔ C2 — HOW MUCH THE POWERS STANDING HERE MOVE THE DANGER OF THIS PLACE. The SUM of their signed
 *  `dangerLift`, because two of them can hold the same ground and it should be worse, not the same.
 *  ⚑ AND IT IS SIGNED ON PURPOSE. Measured on the authored eight: the Keelmouth Slip carries **−1** — a
 *  smugglers' arrangement makes its coast quieter — while the Firstsight Barony next door carries +1 and
 *  reaches the same two towns, so on `keelmouth` they cancel exactly. A lift that could only rise would
 *  have made that authoring impossible to express.
 *  ⚠️ RETURNS THE RAW SUM. The clamp belongs to the danger scale itself (`dangerOf`), not here — one place
 *  to know that the scale stops at 4, and a caller that wants the reason can see the whole lift. PURE. */
export function dangerLiftAt(locationId, { content = null, character = null } = {}) {
  return powersReaching(locationId, { content, character })
    .reduce((n, p) => n + (Number(p?.dangerLift) || 0), 0);
}

/** ⛑ …AND WHY, for a surface that has to explain itself. A defender whose ground moved must be able to see
 *  which power did it — the same rule `carriedSubstrateSources` set for the substrate. */
export function dangerLiftReceipt(locationId, { content = null, character = null } = {}) {
  return powersReaching(locationId, { content, character })
    .filter(p => Number(p?.dangerLift))
    .map(p => ({ id: p.id, name: p.name || p.id, lift: Number(p.dangerLift) || 0, kind: p.kind || null }));
}

/** ⛔ C1 — WHO IS RAIDING, when a hold on a power's ground is hit. The NEAREST claim wins: a power that
 *  HOLDS something at this place before one that merely reaches it, then the stronger.
 *  ⚠️ Returns null freely. Most places in the world have no power on them, and the anonymous raid that has
 *  always happened there must go on happening exactly as it did. */
export function raiderPowerAt(locationId, { content = null, character = null } = {}) {
  const here = powersReaching(locationId, { content, character })
    .filter(p => (p.verbs || []).includes("raid") || (p.verbs || []).includes("toll"));
  if (!here.length) return null;
  const holdsHere = (p) => (Array.isArray(p.holds) ? p.holds : []).some(h => h?.at === locationId);
  here.sort((a, b) => (holdsHere(b) - holdsHere(a)) || (headsOf(contingentsOf(b, character)) - headsOf(contingentsOf(a, character))));
  return here[0] || null;
}

/** ⛔ THE RAIDING PARTY ITSELF — a slice of what the power can field, never the whole of it, because a toll
 *  gang does not empty its post to rob a farm. ⛑ AND IT IS THE SAME CONTINGENT SHAPE `legionClash` already
 *  takes, which is the entire reason this is a two-line function instead of a system: the fight machinery
 *  was built in CCODE-404–407 and has been waiting for somebody to name.
 *  ⚠️ `share` is a dial and the FLOOR IS ONE HEAD: a power with two men left still sends one, so the last
 *  of a broken band is a fight you can finish rather than a rounding error that disappears. */
export function raidersFrom(power, character, { share = 0.4, npcs = null, npcCfg = null, day = null, tierWeight = null } = {}) {
  const avail = contingentsOf(power, character);
  if (!avail.length) return null;
  const s = Math.max(0, Math.min(1, Number(share) || 0));
  const party = avail.map((c, i) => ({
    _at: i,
    n: Math.max(1, Math.round((Number(c.n) || 0) * s)),
    quality: Math.max(1, Number(c.quality) || 1),
    what: c.what || c.kind || "raiders",
  })).filter(c => c.n > 0);
  if (!party.length) return null;
  // ⛔ SNG-655 · AEVI ASKED FOR THE NAMED PEOPLE AT THE CORE. Until now a raid was contingents only, so the
  // other side of a fight had NOBODY with a name in it even when the power's own record named its leader — and
  // the watch could not read who was coming, because prose is all a contingent carries.
  // ⛑ ALL 29 POWERS NAME A LEADER AND ALL 29 IDS RESOLVE, with derived levels from 12 to 66.
  //
  // ⚠️ AND THE QUALITY IS THE RUNG, NOT THE LEVEL. A legendary leader's level is 66 where a power's own
  // contingents run quality 1 to 4: putting 66 on the field would not be a balance tweak, it would decide every
  // raid in the game by itself. `tierWeight` maps the rung onto the scale the contingents already use (1–7), so
  // the best leader in the valley is the strongest single unit on the field and not sixteen times everything
  // else. ⚠️ A CALLER THAT PASSES NO `tierWeight` GETS NO PEOPLE — silence is safer than a guessed scale, and
  // every raid that worked before this existed still works.
  if (!npcs || !tierWeight) return party;
  const lead = power?.leader ? npcs[String(power.leader)] : null;
  if (!lead) return party;
  let tier = lead.tier || null;
  try { tier = tierOf(sheetFor(personRecordFor(lead, { npcs }), { day, cfg: npcCfg || {} })?.level, { cfg: npcCfg || {} }) || tier; } catch { /* the authored rung, or none */ }
  const q = Math.max(1, Math.round(Number(tierWeight[tier]) || 1));
  // ⛑ `_person` IS WHAT LETS THE WATCH READ THEM. A contingent is a number and a line of prose; a person has a
  // record, so the stealth side can ask what they actually do instead of matching words against a description.
  return [{ _person: String(power.leader), n: 1, quality: q, what: lead.name || String(power.leader), tier }, ...party];
}

/** ⛔ LOSSES PERSIST. `killed` is the per-contingent count the clash took off the raiding party, mapped back
 *  onto the power's own contingents by the `_at` index `raidersFrom` stamped.
 *  ⛑ AND A POWER WITH NOTHING LEFT IS BROKEN HERE, at the one place that knows the last head fell — not by
 *  a separate pass that has to be remembered. Returns what changed, for the news line. */
export function notePowerLoss(character, power, killed = {}, { day = null } = {}) {
  if (!character || !power?.id) return null;
  const before = headsOf(contingentsOf(power, character));
  character.powerState = (character.powerState && typeof character.powerState === "object") ? character.powerState : {};
  const st = (character.powerState[power.id] = character.powerState[power.id] || {});
  st.lost = (st.lost && typeof st.lost === "object") ? st.lost : {};
  let took = 0; st.byYou = { ...yourBlows(st) };
  for (const [at, n] of Object.entries(killed || {})) {
    const k = Math.max(0, Number(n) || 0);
    if (!k) continue;
    st.byYou[at] = (Number(st.byYou[at]) || 0) + k;
    st.lost[at] = (Number(st.lost[at]) || 0) + k;
    took += k;
  }
  // ⛔ CCODE-525 — AND A SEPARATE TALLY OF WHAT **YOU** TOOK. `st.lost` means "heads this power no longer
  // has" and has TWO writers: this one, and `powerPass`'s feud attrition. `contingentsOf` is right to subtract
  // both — they really are gone — but `noticesYou` read the same field and told the player "you have killed 32
  // of theirs" about a feud they had no part in. Erik, level 10 with one hold and no band, was credited with
  // 102 kills across four powers. ⛑ This field has ONE writer, and it is the one the player is standing in.
  if (took) st.lostToYou = (Number(st.lostToYou) || 0) + took;
  if (!took) return null;
  const after = headsOf(contingentsOf(power, character));
  st.lastLossDay = day ?? st.lastLossDay ?? null;
  if (after <= 0 && !st.broken) { st.broken = true; st.brokenDay = day ?? null; }
  // ⛔ SNG-634 C6 — AND THEY NOTICE. Killing their people is the plainest thing you can do to a power, so
  // it is the plainest thing their opinion of you should move on. ⚠️ SCALED BY WHAT IT COST THEM rather
  // than flat: one toll-man is not the same as a household.
  const beforeHeads = Math.max(1, before);
  movePowerStanding(character, power, -Math.max(1, Math.round((took / beforeHeads) * 20)),
    { why: `${took} of theirs killed`, day });
  return { id: power.id, name: power.name || power.id, took, before, after, broken: !!st.broken,
           whenBroken: st.broken ? (power.whenBroken || null) : null };
}

/** ⛔ SNG-634 C5 — A POWER'S HOLD IS A PLACE YOU CAN TAKE, and this is the half that turns every other
 *  reader from something that happens TO you into something you do. The twelve authored holds are the Feast
 *  Hall, the chain-post above the waystation, a counting-house behind a spice stall, the bridge towers, the
 *  old muster-yard below the Marchward's wall.
 *  ⚠️ THE KEY IS DERIVED, NEVER AUTHORED. A hold has no id of its own — the records carry `{at, kind, name,
 *  garrison}` — and asking Aevi to invent one would be asking for a field only this reader wants. Two holds
 *  at the same place (the Keelmouth Slip has the watch-house AND the boatyards) are told apart by index. */
export function holdKeyOf(power, hold, i = 0) {
  if (!power?.id || !hold?.at) return "";
  return `${power.id}--${hold.at}${i > 0 ? `--${i}` : ""}`;
}

/** Every hold a power holds, with what this character has done to it folded in. */
export function holdsOf(power, character) {
  const list = Array.isArray(power?.holds) ? power.holds : [];
  const st = powerStateOf(character, power?.id), others = doneByOthers(character, power?.id);
  const seen = new Map();
  return list.map((h) => {
    const n = seen.get(h?.at) || 0;
    seen.set(h?.at, n + 1);
    const key = holdKeyOf(power, h, n);
    const lost = Math.max(0, Number(st?.holdLost?.[key]) || 0) + Math.max(0, Number(others?.holdLost?.[key]) || 0), mine = Array.isArray(st?.holdsTaken) && st.holdsTaken.includes(key);
    return {
      key, at: h?.at || null, kind: h?.kind || "post", name: h?.name || null,
      garrison: Math.max(0, (Number(h?.garrison) || 0) - lost),
      garrisonAuthored: Math.max(0, Number(h?.garrison) || 0),
      taken: mine || !!others?.holdsTaken?.[key],
      ...(others?.holdsTaken?.[key] && !mine ? { takenBy: others.holdsTaken[key].name } : {}),   // CCODE-1145: another traveler's now
    };
  });
}

/** ⛔ WHAT CAN BE ASSAULTED WHERE YOU ARE STANDING. ⚠️ Not a hold this character has already taken, and not
 *  a broken power's: both are places the fight is over. Returns the power alongside the hold, because every
 *  consequence of the fight lands on the power rather than on the hold. */
export function assaultableAt(locationId, { content = null, character = null } = {}) {
  const out = [];
  for (const p of powersReaching(locationId, { content, character })) {
    for (const h of holdsOf(p, character)) {
      if (h.at !== locationId || h.taken) continue;
      out.push({ power: p, hold: h });
    }
  }
  return out;
}

/** ⛔ WHO IS BEHIND THE WALL — the garrison, in the contingent shape `legionClash` takes, so an assault is
 *  the same fight the raid already is and no second combat model appears.
 *  ⚑ AND THE QUALITY COMES FROM THE POWER'S OWN PEOPLE, not from a number the GM picked. The band op has
 *  been fighting `op.against | 0 || 20` since it shipped — an abstract count with nobody behind it, which is
 *  the raid's anonymity pointing the other way. A hold's defenders are as good as that power's best line. */
export function garrisonContingents(power, hold, character) {
  const n = Math.max(0, Number(hold?.garrison) || 0);
  if (!n) return null;
  const own = contingentsOf(power, character);
  const quality = own.length ? Math.max(...own.map(c => Math.max(1, Number(c.quality) || 1))) : 1;
  const what = `${power?.name || power?.id || "a garrison"} at ${hold?.name || hold?.at || "their post"}`;
  return [{ n, quality, what, _hold: hold.key }];
}

/** ⛔ WHAT THE ASSAULT COST THE GARRISON, persisted on the save the same way a band's losses are — a post
 *  ground down over three attempts is three attempts' worth weaker on the fourth. */
export function noteHoldLoss(character, power, holdKey, killed = 0, { day = null } = {}) {
  const k = Math.max(0, Math.round(Number(killed) || 0));
  if (!character || !power?.id || !holdKey || !k) return null;
  character.powerState = (character.powerState && typeof character.powerState === "object") ? character.powerState : {};
  const st = (character.powerState[power.id] = character.powerState[power.id] || {});
  st.holdLost = (st.holdLost && typeof st.holdLost === "object") ? st.holdLost : {};
  st.holdLost[holdKey] = (Number(st.holdLost[holdKey]) || 0) + k;
  st.lastLossDay = day ?? st.lastLossDay ?? null;
  return { id: power.id, name: power.name || power.id, holdKey, took: k };
}

/** ⛔ THE HOLD CHANGES HANDS. ⛑ Marked on the SAVE, never on the record: the Feast Hall is still the
 *  Gralloch's in the authored world and in every other player's, and it is yours in yours.
 *  ⚠️ THIS DOES NOT CREATE THE HOLDING — `addHolding` does, in the caller, because that door owns the
 *  vocabulary rules (a household is not a holding) and having two writers of `character.holdings` is how
 *  they drift. This says the power no longer has it and hands back what the caller needs to file it. */
export function takeHold(character, power, hold, { day = null } = {}) {
  if (!character || !power?.id || !hold?.key) return null;
  if (doneByOthers(character, power.id)?.holdsTaken?.[hold.key]) return null;   // CCODE-1145: somebody has it
  character.powerState = (character.powerState && typeof character.powerState === "object") ? character.powerState : {};
  const st = (character.powerState[power.id] = character.powerState[power.id] || {});
  st.holdsTaken = Array.isArray(st.holdsTaken) ? st.holdsTaken : [];
  if (st.holdsTaken.includes(hold.key)) return null;
  st.holdsTaken.push(hold.key);
  st.holdLost = (st.holdLost && typeof st.holdLost === "object") ? st.holdLost : {};
  st.holdLost[hold.key] = hold.garrisonAuthored;   // the garrison that held it is gone from their strength
  // ⛑ A POWER THAT HAS LOST EVERY HOLD IS NOT AUTOMATICALLY BROKEN. A band with people left can take a post
  // back, and `whenBroken` is about the people rather than the ground — the Tollmen's own line says the road
  // is only the mountain again "until the Gralloch sends a harder captain to take the waystation back".
  const left = holdsOf(power, character).filter(h => !h.taken).length;
  // ⛑ TAKING THEIR GROUND IS WORSE THAN BLEEDING THEM, and the last of it is worse again.
  movePowerStanding(character, power, left === 0 ? -40 : -20,
    { why: `${hold.name || hold.at} taken from them`, day });
  return { id: power.id, name: power.name || power.id, holdKey: hold.key,
           holdName: hold.name || hold.at, at: hold.at, kind: hold.kind || "post",
           theirHoldsLeft: left, whenBroken: left === 0 ? (power.whenBroken || null) : null, day };
}

/** ⛔ SNG-634 C5 — WHO HOLDS THIS GROUND, FOR THE GM. Without this the `hold` field the contract now offers
 *  names a block that does not exist, which is the readerless shape pointing the other way: a producer with
 *  nothing to produce from.
 *  ⚠️ WHAT IT SAYS AND WHAT IT WITHHOLDS. The garrison and the reach are what anybody standing here can see
 *  and what a fight needs; `leverage` and `secretsGM` are NOT here — a power's weak point is something the
 *  fiction has to hand over, not a line in the prompt. ⛑ A hold this character has already taken says so, so
 *  the GM never offers a siege that is over.
 *  Returns "" when nobody holds anything here, which is 120 of the 143 places. PURE. */
export function powersHoldingForGM(locationId, { content = null, character = null } = {}) {
  const here = powersReaching(locationId, { content, character });
  if (!here.length) return "";
  const lines = [];
  for (const p of here) {
    const own = holdsOf(p, character).filter(h => h.at === locationId);
    const heads = headsOf(contingentsOf(p, character));
    const bits = own.map(h => h.taken
      ? `${h.name || h.kind} — TAKEN, it is ${h.takenBy ? `${h.takenBy}'s (another traveler)` : "this character's"} now`
      : `${h.name || h.kind} (${h.kind}, ${h.garrison} on it${h.garrison < h.garrisonAuthored ? `, down from ${h.garrisonAuthored}` : ""})`);
    const noticed = powerStateOf(character, p.id)?.noticed;
    const mind = standingWithPower(character, p.id, content?.rules || null);
    const heard = isKnownPower(character, p.id);
    lines.push(`- **${p.name || p.id}**${heard ? "" : " ⚠️ (this character has never heard of them — do not use the name until the fiction gives it)"} — ${p.kind || "a power"}, ${heads} they can field${p.dangerLift ? `, and the ground here reads ${p.dangerLift > 0 ? "worse" : "quieter"} for it` : ""}.`
      + (mind.score ? `\n  They think of this character as **${mind.band}** (${mind.score}).` : "")
      + (noticed ? `\n  ⛔ THEY HAVE TAKEN AN INTEREST IN THIS CHARACTER — ${noticed.why}. What they want from them: ${p.wantsFromYou || "to settle it"}${noticed.throughLeader ? ` Their leader is someone this character knows, and is looking for them.` : " They have not met; bring them into the story as the fiction allows."}` : "")
      + (bits.length ? `\n  Holds here: ${bits.join(" · ")}` : "")
      + (p.plainly ? `\n  ${p.plainly}` : ""));
  }
  return lines.join("\n");
}

/** ⛔ SNG-634 C4 — WHAT EACH VERB ACTUALLY DOES, and this table is the whole of the honesty in this pass.
 *  ⚠️ THE SPEC SAYS "`tribute` MOVES CRYSTAL UP `answersTo`", AND IT CANNOT: measured before writing this, a
 *  power record has no wealth, purse or crystal field — none of the 11, and no such field in the schema. So
 *  the relationship is expressed in the only currency a power HAS, which is strength, using Aevi's own
 *  authored `growth` dials: a vassal's tribute counts a WIN for its liege, and at `winsToGrowOneStep` the
 *  liege grows `headsPerStep` of its authored size. That IS the Gralloch growing on the Tollmen and the Edge
 *  Riders, which is what the fiction already says out loud.
 *  ⛑ AND A VERB WITH NO MECHANICAL EFFECT SAYS SO HERE (`null`), because the alternative is a news line that
 *  describes a mechanism that does not exist — the defect this project has caught four times. `toll`, `tax`,
 *  `patrol` and `protect` are ALREADY felt, through `dangerLift` and through C1's raid; the pass does not
 *  need to invent a second consequence for them and must not pretend to. */
export const VERB_EFFECT = {
  tribute: "liegeWin",     // ⛑ up the `answersTo` chain: their take strengthens whoever they answer to
  expand:  "selfWin",      // pushing outward: their own success compounds
  recruit: "selfWin",      // more hands is literally what it is
  feud:    "bothLose",     // two powers grinding each other down, on `rivals[]`
  // ✅ AEVI (REPLY_aevi_ccode_563): *"`VERB_EFFECT` needs the entry so it never falls through as a silent null."*
  // ⛔ DECLARED AS `null` ON PURPOSE, and that is the point of declaring it: taking an arch is not a win or a loss on
  // the growth ledger — its whole effect is the seizure itself, which `powerSeizesArch` performs and the stigma and
  // the keepers answer. Without this line the runner would warn on it for ever as an undeclared verb.
  seize_arch: null,
  // ⛔ SNG-662 §2 — THE FEUD WAS ONE-SIDED BY CONSTRUCTION, and this is the half that was missing. A feuder
  // rotates `feud` with `expand`/`recruit`, so its wins cancel its own losses; its target rotates
  // `protect`/`patrol`/`tax`, none of which could do anything at all, so every loss stuck. ⚠️ MEASURED over a
  // 144-day year through this very function: five powers shrank five steps each and grew none, and not one of
  // the fifty growth steps in the world landed on any of them. Erik: "orders that primarily protect... they not
  // only fight back, but quest and crusade as well."
  protect: "hold",         // ⛑ the line HELD: cancel a banked loss. Not a win — it never grows anything
  quest:   "selfWin",      // a champion goes out and comes back with renown, a relic, or hands
  crusade: "carryWar",     // carry it to the foes: each of them takes a loss, and the weak pay for choosing it
  raid:    null, toll: null, tax: null, levy: null, extort: null, steal: null,
  fence:   null, smuggle: null, patrol: null, inform: null,
};

/** ⛔ SNG-662 §2.3 — WHO A CRUSADER IS CRUSADING AGAINST. Its own `rivals[]`, AND any power that names IT as a
 *  rival: whoever feuds you is who you crusade against, which needs no content to say twice. PURE. */
export function foesOf(power, all = []) {
  if (!power?.id) return [];
  const mine = new Set((Array.isArray(power.rivals) ? power.rivals : []).filter(Boolean));
  const out = [];
  for (const q of all) {
    if (!q?.id || q.id === power.id) continue;
    if (mine.has(q.id) || (Array.isArray(q.rivals) ? q.rivals : []).includes(power.id)) out.push(q);
  }
  return out;
}

/** Which verb a power takes this pass. ⚠️ ROTATED BY THE DAY rather than rolled, so a world tick is
 *  reproducible and a power works through what it does instead of doing one thing five times by luck. */
export function verbForPass(power, day = 0, mind = null) {
  const vs = Array.isArray(power?.verbs) ? power.verbs.filter(Boolean) : [];
  if (!vs.length) return null;
  // ⛔ CCODE-1113 (Q54 §3): THE DAILY VERB FOLLOWS THE AIM. On a day its draw falls under `stepWeight`, a power with a mind takes the verb its plan's step names. The draw is
  //  seeded by the power and the day, and the mind is the shared one, so every game still takes the same verb (SNG-634's reason for rotating stays true).
  const lean = stepVerb(mind, power); if (lean && dayDraw(power.id, day) < POWER_MIND.stepWeight) return lean;
  const salt = String(power.id || "").length;
  return vs[(((Math.round(Number(day) || 0) + salt) % vs.length) + vs.length) % vs.length];
}

/** The tally → steps conversion, on Aevi's dials. A step is `headsPerStep` of the power's AUTHORED size and
 *  is capped by its kind's own head range, so a band cannot grow into a legion by winning. */
function stepHeads(power, rules) {
  const g = rules?.powers?.growth || {};
  const authored = (Array.isArray(power?.strength?.contingents) ? power.strength.contingents : [])
    .reduce((n, c) => n + Math.max(0, Number(c?.n) || 0), 0);
  return Math.max(1, Math.round(authored * (Number(g.headsPerStep) || 0.2)));
}
/** ⛔ HOW OFTEN A POWER MAY GROW AT ALL, and this is the dial the spec did not have. `winsToGrowOneStep: 3`
 *  says nothing about how fast three wins arrive — and with a verb a pass, they arrive in days. MEASURED
 *  before adding this: the Gralloch Crown went from its authored 114 to its kind's ceiling of 220 in
 *  FOURTEEN DAYS. The ceiling was doing its job; the growth had no sense of time in it, which is mine.
 *  ⛑ DERIVED FROM THE WORLD'S OWN CLOCK, never picked: `yearDays` (144) over four seasons is 36 days, so a
 *  force may visibly grow about four times a year and reaching its ceiling takes years rather than a
 *  fortnight. A `growth.growEveryDays` in content overrides it the moment Aevi wants a different pace \u2014 the
 *  rate is a design question and it is hers, this is only a defensible default instead of a guess. */
function growWindow({ rules = null, content = null } = {}) {
  const g = rules?.powers?.growth || {};
  const said = Number(g.growEveryDays);
  if (Number.isFinite(said) && said > 0) return said;
  // ⚠️ AND THE CLOCK IS AT `content.worldClock.calendar.yearDays`, NOT ON `rules`. My first version read
  // `rules.worldClock.yearDays`, found nothing, and fell through to a literal 144 — which is the right
  // number by coincidence, so nothing looked wrong and the comment above claimed a read that was not
  // happening. Exactly the defect I keep finding in other people's code, committed inside the fix for it.
  const year = Number(content?.worldClock?.calendar?.yearDays)
    || Number(content?.rules?.worldClock?.calendar?.yearDays) || 144;
  // ⛑ FOUR SEASONS is the FAR band's count (world_clock: "far 4 · middle 3 · ring 2"). A growth window is a
  // world-scale pace, not a local one, so the widest division is the honest one to divide by.
  return Math.max(1, Math.round(year / 4));
}

function headCeiling(power, rules) {
  const range = rules?.powers?.kinds?.[power?.kind]?.heads;
  const authored = (Array.isArray(power?.strength?.contingents) ? power.strength.contingents : [])
    .reduce((n, c) => n + Math.max(0, Number(c?.n) || 0), 0);
  // ⚠️ THE AUTHORED SIZE WINS WHEN IT ALREADY EXCEEDS THE KIND'S RANGE. The Gralloch Crown fields 114 and its
  // kind's range is a band's; an authored record is a ruling and a generator range is a default.
  return Math.max(authored, Array.isArray(range) ? Math.max(...range.map(Number).filter(Number.isFinite)) : authored);
}

/** ⛔ SNG-634 C4 — ONE PASS, ONE VERB EACH, AND THE RESULTS REACH THE NEWS.
 *  ⚠️ EVERY CHANGE LANDS ON `character.powerState`, never on the record: the Gralloch grows in YOUR world
 *  because YOUR Tollmen went on paying it, and it does not grow in somebody else's who broke them.
 *  ⛑ A BROKEN POWER TAKES NO VERB. It is finished until something puts it back, which is the point of
 *  breaking one. Returns news rows; writes nothing else. */
export function powerPass(character, { content = null, rules = null, day = null } = {}) {
  const all = powersFrom(content);
  if (!all.length) return [];
  const R = rules || content?.rules || null;
  const g = R?.powers?.growth || {};
  const winsPer = Math.max(1, Number(g.winsToGrowOneStep) || 3);
  const lossPer = Math.max(1, Number(g.lossesToShrinkOneStep) || 2);
  const window = growWindow({ rules: R, content });   // ⛔ a season, from the world clock — see growWindow for the measurement that forced it
  // ⛔ SNG-662 — AND THE SAME WINDOW ON THE WAY DOWN, which is the half that was missing. Measured over five
  // simulated years on the production path: with growth capped at four steps a year and shrinking capped at
  // nothing, whoever is in a sustained war is annihilated. At HEAD that was the five powers who could not
  // fight back (Cairnhold 160 heads → 1); with §2's answering verbs and no shrink window it becomes the four
  // aggressors instead (Harvest Hand 60 → 1). ⛑ Not a balance dial — `growWindow`'s own reason ("years rather
  // than a fortnight") is symmetric, and its absence here was an omission. `growth.shrinkEveryDays` overrides
  // it, and 0 restores the old uncapped behaviour for anyone who wants to measure against it.
  const shrinkEvery = (() => {
    const said = Number(R?.powers?.growth?.shrinkEveryDays);
    return Number.isFinite(said) ? Math.max(0, said) : window;
  })();
  character.powerState = (character.powerState && typeof character.powerState === "object") ? character.powerState : {};
  const st = (id) => (character.powerState[id] = character.powerState[id] || {});
  const byId = new Map(all.map(p => [p.id, p]));
  const news = [];
  const credit = (id, kind, cause = null, how = null) => {
    const p = byId.get(id);
    if (!p || !isStanding(character, p)) return;
    const s = st(id);
    // ⛑ CCODE-525 — the cause rides with the tally so the row can name it when the step lands. A report of
    // people dying with no cause in it, arriving in your own news, reads as a thing you did.
    // ⛔ SNG-662 §2.4 — AND HOW, because "to its feud with the Scouring" and "to the Cairnhold Wardens'
    // crusade" are different sentences about different events, and a loss that cannot say which is a report
    // the player has to guess at.
    if (kind !== "win" && cause) { s.lossFrom = String(cause); s.lossHow = how ? String(how) : null; }
    if (kind === "win") { s.wins = (Number(s.wins) || 0) + 1; s.winHow = how ? String(how) : null; }
    else s.losses = (Number(s.losses) || 0) + 1;
    // ⛑ A WIN CANCELS A LOSS BEFORE IT BUILDS. Otherwise a power that alternates would grow AND shrink.
    const w = Number(s.wins) || 0, l = Number(s.losses) || 0;
    const net = Math.min(w, l);
    if (net) { s.wins = w - net; s.losses = l - net; if (!s.wins) s.winHow = null; if (!s.losses) { s.lossFrom = null; s.lossHow = null; } return; }
    if ((Number(s.wins) || 0) >= winsPer) {
      s.wins = 0;
      // ⛑ AND NOT MORE OFTEN THAN THE WINDOW. The wins are spent either way — a power that earned them
      // inside the window got its growth already; it does not bank them and leap two steps later.
      const last = Number(s.grewDay);
      if (Number.isFinite(last) && Number.isFinite(Number(day)) && (Number(day) - last) < window) return;
      const step = stepHeads(p, R), ceil = headCeiling(p, R);
      const now = headsOf(contingentsOf(p, character));
      const room = Math.max(0, ceil - now);
      const took = Math.min(step, room);
      if (took > 0) {
        s.grownHeads = (Number(s.grownHeads) || 0) + took;
        s.grewDay = Number(day) || 0;
        // ⚠️ CCODE-483: ONLY ABOUT A POWER YOU HAVE HEARD OF. "The Gralloch Crown is stronger than it was"
        // is not news to somebody who has never heard the name — it is a line about a stranger, which is
        // exactly the noise §325 caught me writing once already.
        // ⛑ SNG-662 §2.2 — AND THE LAST THING THAT HAPPENED IS SAID, WITHOUT CLAIMING IT DID ALL THE WORK. A
        // step is three wins; the quest is the one that tipped it, so the line reports the quest as the beat
        // that just landed rather than as the cause of the whole growth, which would be a third true.
        const how = s.winHow; s.winHow = null;
        if (isKnownPower(character, p.id)) news.push({
          text: (g => how === "quest"
            ? `${p.name || p.id} ${g.is} stronger than ${g.it} ${g.was} — ${took} more under ${g.it === "it" ? "it" : "them"}, their champion home from the grey road.`
            : `${p.name || p.id} ${g.is} stronger than ${g.it} ${g.was} — ${took} more under ${g.it === "it" ? "it" : "them"}.`)(they(p.name || p.id)),
          section: "world", powerId: p.id, grew: took, home: "power" });   // CCODE-1140: a power's own business, told to its mind
      }
    } else if ((Number(s.losses) || 0) >= lossPer) {
      s.losses = 0;
      // ⛑ AND NOT MORE OFTEN THAN THE WINDOW, exactly as a growth step. The losses are spent either way: a
      // power already ground down inside the window does not bank them and collapse two steps later.
      const lastLost = Number(s.shrankDay);
      if (shrinkEvery > 0 && Number.isFinite(lastLost) && Number.isFinite(Number(day)) && (Number(day) - lastLost) < shrinkEvery) { s.lossFrom = null; s.lossHow = null; return; }
      const step = stepHeads(p, R);
      const now = headsOf(contingentsOf(p, character));
      const took = Math.min(step, Math.max(0, now - 1));
      if (took > 0) {
        s.lost = (s.lost && typeof s.lost === "object") ? s.lost : {};
        s.lost[0] = (Number(s.lost[0]) || 0) + took;
        s.shrankDay = Number(day) || 0;
        const by = s.lossFrom ? (byId.get(s.lossFrom)?.name || s.lossFrom) : null;
        const how = s.lossHow;
        s.lossFrom = null; s.lossHow = null;
        if (isKnownPower(character, p.id)) news.push({
          text: (g => !by ? `${p.name || p.id} ${g.has} lost people ${g.it} will not get back — ${took} of them, to a quarrel of ${g.its} own.`
            : how === "crusade" ? `${p.name || p.id} ${g.has} lost people ${g.it} will not get back — ${took} of them, to ${whoseName(by)} crusade.`
            : `${p.name || p.id} ${g.has} lost people ${g.it} will not get back — ${took} of them, to ${g.its} feud with ${by}.`)(they(p.name || p.id)),
          section: "world", powerId: p.id, shrank: took, home: "power", tellNear: true, locationId: p.seat || null });   // CCODE-1140: news where the player is, its own business elsewhere
      }
    }
  };

  for (const p of all) {
    if (!isStanding(character, p)) continue;
    const verb = verbForPass(p, day, character.worldState?.powerMinds?.[p.id] || null);   // CCODE-1113: leaning to its plan's step
    if (!verb) continue;
    const s = st(p.id);
    s.lastVerb = verb; s.lastVerbDay = day ?? null;
    // ⛔ SNG-662 §4 — A VERB WITH NO ENTRY FAILS LOUDLY. `VERB_EFFECT[verb] ?? null` cannot tell "declared as
    // doing nothing" (raid, toll, tax — felt through `dangerLift` and the raid instead) from "nobody has
    // decided yet", and a new verb authored into a rotation would silently do nothing for months.
    if (!Object.prototype.hasOwnProperty.call(VERB_EFFECT, verb)) console.warn(`[powers] verb "${verb}" (${p.id}) has no VERB_EFFECT entry — it does nothing this pass. Declare it, as null if that is the intent.`);
    const effect = VERB_EFFECT[verb] ?? null;
    if (effect === "liegeWin" && p.answersTo?.power) credit(p.answersTo.power, "win");
    else if (effect === "selfWin") credit(p.id, "win", null, verb);
    else if (effect === "bothLose") {
      // ⚠️ EACH SIDE IS TOLD WHO IT IS LOSING TO — the feuder's rival, and the rival's feuder.
      for (const r of (Array.isArray(p.rivals) ? p.rivals : []).filter(id => byId.has(id))) { credit(p.id, "loss", r, "feud"); credit(r, "loss", p.id, "feud"); }
    }
    // ⛑ SNG-662 §2.1 — THE LINE HELD. A banked loss is cancelled before it becomes a step; it is not a win and
    // it grows nothing, which is the difference between answering a feud and winning one. ⚠️ It applies to
    // anyone who protects, including a cruel order guarding what it took — the verb is the claim, not the
    // morals. Still felt through `dangerLift` and the raid exactly as before.
    else if (effect === "hold") {
      const l = Number(s.losses) || 0;
      if (l > 0) { s.losses = l - 1; if (!s.losses) { s.lossFrom = null; s.lossHow = null; } s.heldDay = day ?? null; }
    }
    // ⛔ SNG-662 §2.3 — CARRY IT TO THEM. Each foe takes a loss, caused by the crusader; and if the foes field
    // more heads than the crusader does, the crusader takes one too — a crusade by the strong costs them
    // nothing, a crusade by the weak is a feud they chose. ⛑ With no foes at all it falls back to a quest,
    // because a body that means to carry a war and has nobody to carry it to still sent someone out.
    else if (effect === "carryWar") {
      const foes = foesOf(p, all).filter(q => isStanding(character, q));
      if (!foes.length) credit(p.id, "win", null, "quest");
      else {
        for (const q of foes) credit(q.id, "loss", p.id, "crusade");
        const mine = headsOf(contingentsOf(p, character));
        const theirs = foes.reduce((n, q) => n + headsOf(contingentsOf(q, character)), 0);
        // ⚠️ THE BIGGEST FOE IS NAMED as the cause, because the news needs one name and that is the most
        // honest single answer to "who did this to us" when the answer is "the war you started".
        // ⛑ A DIAL, IN THE UNITS OF THE RULING, because Aevi asked for this clause to be measured against
        // "the crusader never pays" and the answer is hers to keep or change. Default true: her words, "about
        // honesty, not balance". Measured both ways — see the report in po/.
        const paysWhenOutnumbered = R?.powers?.crusaderPaysWhenOutnumbered !== false;
        if (paysWhenOutnumbered && theirs > mine) {
          const biggest = foes.reduce((a, q) => (headsOf(contingentsOf(q, character)) > headsOf(contingentsOf(a, character)) ? q : a), foes[0]);
          credit(p.id, "loss", biggest.id, "crusade");
        }
      }
    }
    // ⛔ AND NOTHING IS NARRATED FOR TAKING A VERB. My first version wrote a line every time a power tolled,
    // tributed or pushed outward — and TWO gates caught it in the same run: §325 ("a pass with nothing to say
    // writes nothing") and smoke 366, whose charge digest a wall of world rows reshaped.
    // ⛑ THEY ARE RIGHT AND I WAS WRONG. A force doing what it always does is not news; eleven of them saying
    // so every pass is how a player learns to stop reading the news. The only rows this pass emits are the
    // ones in `credit`, where a power actually GREW or SHRANK — a real change in what you face — and the
    // routine is already felt through `dangerLift` and through C1's raid having a name.
    // ⚠️ `lastVerb` is still recorded on the save, so a surface that wants to say what they are doing can,
    // and the news does not have to.
  }
  return news;
}

/** ⛔ SNG-634 C3 — WHO OWNS AN ENCOUNTER, AND WHETHER IT MAY FIRE HERE. A power lists `encounters[]`: those
 *  are ITS people, and they belong to it.
 *  ⛑ TWO RULES, AND THE SECOND IS THE ONE THAT PAYS. An owned encounter fires only inside its owner's reach,
 *  and NOT AT ALL once that owner is broken — so clearing the Tollmen genuinely empties the switchback of
 *  toll-men, instead of the road going on producing them from a table.
 *  ⚠️ AN ENCOUNTER NOBODY CLAIMS IS UNTOUCHED. Measured: of the 98 entries in the pool, exactly ONE is
 *  claimed today (`re_toll_bandits`, by the Switchback Tollmen), and 10 of the 11 powers claim none. The
 *  filter is built for the content to grow into; it changes one encounter at two places right now, and
 *  saying so beats implying it reshaped the pool.
 *  ⛔ RETURNS A PREDICATE, not a filtered list, because `random_encounters.js` is a leaf module that must not
 *  learn what a power is. It already takes `power` meaning the CHARACTER'S level — a second meaning of that
 *  word in one signature is how a reader picks the wrong one. */
export function encounterOwnerFilter(locationId, { content = null, character = null } = {}) {
  const claimed = new Map();   // encounter id -> [power, …] that claim it anywhere in the world
  for (const p of powersFrom(content)) {
    for (const id of (Array.isArray(p.encounters) ? p.encounters : [])) {
      if (!claimed.has(id)) claimed.set(id, []);
      claimed.get(id).push(p);
    }
  }
  if (!claimed.size) return null;   // nobody claims anything: no filter, no cost
  const reaching = new Set(powersReaching(locationId, { content, character }).map(p => p.id));
  return (entryId) => {
    const owners = claimed.get(entryId);
    if (!owners) return { ok: true, owner: null };            // unclaimed — as it always was
    const live = owners.find(p => reaching.has(p.id));
    return live ? { ok: true, owner: live.name || live.id } : { ok: false, owner: null };
  };
}

/** ⛔ SNG-634 C6 — WHAT A POWER THINKS OF YOU. ⚠️ NOT DERIVED FROM DEEDS, which is how a settlement's
 *  standing works: a deed's weight spreads by `communityId` and a power is not a community. A crown's
 *  opinion of you is its OWN, moved by what you did to IT — so it is a stored number on the save.
 *  ⛑ THE BAND COMES FROM `rules.reputationBands`, the same table a people's and a settlement's read from,
 *  so "hostile" means one thing in this game and not three. PURE. */
export function standingWithPower(character, powerId, rules) {
  const score = Math.round(Number(powerStateOf(character, powerId)?.standing) || 0);
  let band = "neutral";
  for (const b of (rules?.reputationBands || [])) { if (score >= b.min) { band = b.band; break; } }
  return { holderId: powerId, kind: "power", score, band };
}

/** ⛔ THE ONE WRITER OF A POWER'S OPINION, with the reason kept. A defender whose ground moved must be able
 *  to see why, and the same is true of a crown that has decided about you. */
export function movePowerStanding(character, power, delta, { why = null, day = null } = {}) {
  const d = Math.round(Number(delta) || 0);
  if (!character || !power?.id || !d) return null;
  character.powerState = (character.powerState && typeof character.powerState === "object") ? character.powerState : {};
  const st = (character.powerState[power.id] = character.powerState[power.id] || {});
  const before = Math.round(Number(st.standing) || 0);
  st.standing = before + d;
  st.standingWhy = [...(Array.isArray(st.standingWhy) ? st.standingWhy : []).slice(-3),
                    { d, why: why ? smartClamp(String(why), 120) : null, day: day ?? null }];
  // ⛔ CCODE-1113 (Q54 §3): a player's act for or against it jolts its shared mind. The standing stays this player's; what happened is the valley's
  if (character.worldState) joltMind(character.worldState, power.id, `${character.name || "A traveler"} ${d > 0 ? "did it a good turn" : "went against it"}${why ? `: ${why}` : ""}`, { day });
  return { id: power.id, name: power.name || power.id, from: before, to: st.standing, why };
}

/** ⛑ AND WHO WOULD FIGHT BESIDE YOU. A power that thinks well enough of you offers what it can field —
 *  `legionplan` already drafts from allies, so an allied power is one more ally with contingents.
 *  ⚠️ THE BAR IS A BAND, NOT A NUMBER, so it moves when Aevi retunes `reputationBands` and not when I guess.
 *  A broken power offers nothing: there is nobody left to send. */
export function alliedPowersFor(character, { content = null, rules = null, atLeast = "trusted" } = {}) {
  // ⛔ THE BAND NAME MUST BE ONE THIS GAME HAS. My default was `"friendly"`, which is not in the ladder —
  // `reputationBands` is revered / trusted / known / neutral / wary / distrusted / hated — so `indexOf`
  // returned −1, the filter matched nothing, and the function returned an EMPTY LIST IN SILENCE for a power
  // standing at 40. A guessed enum value that happens to parse is the worst kind of wrong: nothing throws
  // and the feature simply never happens.
  // ⛑ So an unknown band is LOUD and falls back to the table's own second rung rather than to nothing.
  const order = (rules?.reputationBands || []).map(b => b.band);
  let barAt = order.indexOf(atLeast);
  if (barAt < 0) {
    if (order.length) console.warn(`[powers] alliedPowersFor: "${atLeast}" is not a reputation band (${order.join(", ")}) — using ${order[Math.min(1, order.length - 1)]}`);
    barAt = order.length ? Math.min(1, order.length - 1) : -1;
  }
  return powersFrom(content)
    .filter(p => isStanding(character, p))
    .map(p => ({ power: p, standing: standingWithPower(character, p.id, rules) }))
    .filter(({ standing }) => barAt >= 0 && order.indexOf(standing.band) >= 0 && order.indexOf(standing.band) <= barAt)
    .map(({ power, standing }) => ({
      id: power.id, name: power.name || power.id, band: standing.band, score: standing.score,
      contingents: contingentsOf(power, character),
      heads: headsOf(contingentsOf(power, character)),
    }))
    .filter(a => a.heads > 0);
}

/** ⛔ SNG-634 C7 — WHY A POWER WOULD TAKE AN INTEREST IN YOU. `noticesYouWhen` is authored per power, from a
 *  closed list: `crossed` (all eleven use it), `rival_ally` (six), `wealth` (four), `neighbour` (three).
 *  ⚠️ EVERY ONE IS EVALUATED FROM THINGS THAT ALREADY HAPPEN — no new tracking. `crossed` reads the state C1
 *  and C5 already write; `neighbour` reads your holdings against their reach; `wealth` takes the purse's
 *  worth from the caller, because this module is pure and does not know the economy; `rival_ally` reads C6's
 *  standing, which is why C6 shipped in the same change rather than after — six of the eleven would have had
 *  a trigger that could never fire.
 *  Returns the trigger that fired and why, or null. PURE. */
export function noticesYou(character, power, { content = null, rules = null, worth = null } = {}) {
  const want = new Set(Array.isArray(power?.noticesYouWhen) ? power.noticesYouWhen : []);
  if (!want.size) return null;
  const st = powerStateOf(character, power?.id);

  // ⛔ CROSSED — you took their ground, killed their people, or finished them. The plainest reason of all,
  // and the only one every power in the corpus authors.
  if (want.has("crossed")) {
    if (st?.broken) return { trigger: "crossed", why: "you finished them" };
    if (Array.isArray(st?.holdsTaken) && st.holdsTaken.length) return { trigger: "crossed", why: "you took ground of theirs" };
    // ⛔ CCODE-525 — `lostToYou`, NOT `lost`. `lost` is every head the power no longer has, feud attrition
    // included; this is the half the player did. A power grinding down its rival does not make an enemy of a
    // bystander, and telling them it does is the game accusing them of a war they never fought.
    const killed = Math.max(0, Number(st?.lostToYou) || 0);
    if (killed > 0) return { trigger: "crossed", why: `you have killed ${killed} of theirs` };
  }

  // ⛑ NEIGHBOUR — your ground is close enough to theirs to matter. `neighbourWithinDays` is authored (3).
  if (want.has("neighbour")) {
    const within = Number(rules?.powers?.neighbourWithinDays) || 3;
    const locs = content?.locations || {};
    const theirs = [power?.seat, ...(Array.isArray(power?.reach) ? power.reach : [])].filter(Boolean);
    for (const h of (Array.isArray(character?.holdings) ? character.holdings : [])) {
      const mine = locs[h?.locationId];
      if (!mine) continue;
      for (const id of theirs) {
        const d = locs[id] ? walkingDays(mine, locs[id]) : null;
        if (d != null && d <= within) {
          return { trigger: "neighbour", why: `${h.name || h.id} stands ${d < 1 ? "at" : `${Math.round(d)} days from`} ${locs[id].name || id}` };
        }
      }
    }
  }

  // ⚠️ WEALTH — the worth comes IN. `worthOf` needs the economy and a region, and this module is pure; a
  // caller that cannot price the purse passes null and the trigger simply does not fire, which is honest.
  if (want.has("wealth") && Number.isFinite(Number(worth))) {
    const bar = Number(rules?.powers?.wealthAtCrystal) || 1500;
    if (Number(worth) >= bar) return { trigger: "wealth", why: `you are carrying ${Math.round(Number(worth))} crystal's worth` };
  }

  // ⛔ RIVAL_ALLY — you stand well with somebody they hate. This is the one C6 made possible.
  if (want.has("rival_ally")) {
    const order = (rules?.reputationBands || []).map(b => b.band);
    const bar = order.indexOf("known");
    for (const rid of (Array.isArray(power?.rivals) ? power.rivals : [])) {
      const s = standingWithPower(character, rid, rules);
      const at = order.indexOf(s.band);
      if (bar >= 0 && at >= 0 && at <= bar) {
        const r = powerById(rid, content);
        return { trigger: "rival_ally", why: `you stand ${s.band} with ${r?.name || rid}` };
      }
    }
  }
  return null;
}

/** ⛔ SNG-634 C7 — THE PASS. A power that has noticed you is recorded ONCE, and the record is what every
 *  surface reads.
 *  ⚠️ AND IT DOES NOT PUT THEIR LEADER IN YOUR REGISTRY. Measured: TEN of the eleven leaders have been met by
 *  nobody on this device. Minting a stranger into your known-people so that `seeking.js` can bring them
 *  would hand you a name you never earned, which is the rule CCODE-462 settled. ⛑ So: the notice is a FACT on
 *  the save, the GM is told (see `powersHoldingForGM`) and the fiction stages the arrival — and WHEN the
 *  leader is already someone you know, they also gain a want, in the power's OWN authored words, and
 *  `seeking.js` brings them looking on its existing pressure.
 *  Returns news rows; writes `powerState[id].noticed` and, where the leader is known, their captured want. */
export function noticePass(character, { content = null, rules = null, day = null, worth = null } = {}) {
  const news = [];
  character.powerState = (character.powerState && typeof character.powerState === "object") ? character.powerState : {};
  for (const p of powersFrom(content)) {
    if (!isStanding(character, p) && !powerStateOf(character, p.id)?.broken) continue;
    const st = (character.powerState[p.id] = character.powerState[p.id] || {});
    if (st.noticed) continue;                                  // once. A power does not keep discovering you.
    const hit = noticesYou(character, p, { content, rules, worth });
    if (!hit) continue;
    st.noticed = { trigger: hit.trigger, why: hit.why, day: day ?? null };
    // ⛑ CCODE-483: AND BEING NOTICED IS ONE WAY YOU LEARN OF THEM. A crown that has taken an interest in
    // you is a crown you have heard of, whatever you knew an hour ago.
    knowPower(character, p, { how: "noticed", day });
    // ⛑ THE WANT IS THE POWER'S OWN AUTHORED LINE. `seeking.js`'s rule is that the words are the PO's and not
    // the engine's, and `wantsFromYou` is exactly that sentence already written — "Your knee, your coin, or
    // your head on the stockade." Nothing here composes prose.
    const leader = p.leader && character.npcRegistry ? character.npcRegistry[p.leader] : null;
    if (leader && p.wantsFromYou) {
      leader.interiority = (leader.interiority && typeof leader.interiority === "object") ? leader.interiority : {};
      const have = Array.isArray(leader.interiority.wants) ? leader.interiority.wants : [];
      if (!have.includes(p.wantsFromYou)) leader.interiority.wants = [...have, p.wantsFromYou];
      st.noticed.throughLeader = p.leader;
    }
    news.push({ text: `${p.name || p.id} ${they(p.name || p.id).has} taken an interest in you — ${hit.why}.`, section: "world",
                powerId: p.id, noticed: hit.trigger });
  }
  return news;
}

/** ⛔ CCODE-483 (ERIK) — KNOWN BY REPUTATION, WHICH IS NOT THE SAME AS MET. "We need a way to know these kind
 *  of power figures by reputation. That way you can learn about them as you play without ever meeting them."
 *  ⚑ THE MEASUREMENT THAT MADE THIS NECESSARY: ten of the eleven authored leaders have been met by NOBODY on
 *  this device, so every reader keyed to the registry served one power out of eleven. A crown is a thing you
 *  have HEARD OF long before it is a man you have stood in front of.
 *  ⚠️ AND IT IS THE POWER THAT BECOMES KNOWN, NOT ITS LEADER. Knowing of the Gralloch Crown is not knowing
 *  Harl Osric Maddock: the registry still only holds people you have actually met, which is the rule
 *  CCODE-462 settled and this must not quietly undo. */
export function knowPower(character, power, { how = "renown", day = null } = {}) {
  if (!character || !power?.id) return null;
  character.powerState = (character.powerState && typeof character.powerState === "object") ? character.powerState : {};
  const st = (character.powerState[power.id] = character.powerState[power.id] || {});
  if (st.known) return null;                        // once — you do not keep first hearing of somebody
  st.known = { how: String(how).slice(0, 24), day: day ?? null };
  return { id: power.id, name: power.name || power.id, how, day };
}

export function isKnownPower(character, powerId) {
  if (character?.knowsEveryPower) return true;   // CCODE-1143: the one engine tells everybody's news; each game keeps what its character would hear
  return !!powerStateOf(character, powerId)?.known;
}

/** ⛔ WHICH POWERS THE WORLD TALKS ABOUT, and every part of it is an AUTHORED fact rather than a weight I
 *  chose. A power is renowned when any of these is true:
 *    · it reaches into MORE THAN ONE REGION — the Undercount touches five, which is what being known in the
 *      world actually looks like;
 *    · it belongs to a BLOC — `bloc_the_long_reach`, `bloc_the_free_compact`: a bloc is a thing people
 *      discuss, and a member of one is discussed with it;
 *    · its strength is LEGION scale — `strength.scale`, authored, which is the difference between a gang on
 *      a road and a host below a wall.
 *  ⚠️ NO HEAD-COUNT THRESHOLD. I nearly used one, and a number I pick is a number Aevi cannot argue with;
 *  every signal here is one she already wrote down and can change. */
export function isRenowned(power, content) {
  if (!power) return false;
  if (power.bloc) return true;
  if (String(power?.strength?.scale || "") === "legion") return true;
  const locs = content?.locations || {};
  const regions = new Set((Array.isArray(power.reach) ? power.reach : [])
    .map(id => locs[id]?.regionId).filter(Boolean));
  return regions.size > 1;
}

/** ⛔ THE REGIONS A CHARACTER IS OF — Erik's sentence is "the region you start in OR ARE FROM", and those
 *  are two different places for most of the people on this device, so it is a SET rather than a single answer.
 *  ⚠️ MY FIRST VERSION READ `startingLocation || currentLocationId` AND BOTH HALVES WERE WRONG. No save
 *  records a `startingLocation` — nothing in the app ever wrote one, so that branch was dead on arrival — and
 *  the fallback served WHERE THEY ARE STANDING, which for TEN of the sixteen saves here is a different region
 *  from the one their people comes from. Silas is of the Making and stands in the valley; he was handed the
 *  valley's powers and told nothing of his own country's.
 *  ⛑ SO IT READS THREE THINGS, ALL AUTHORED OR RECORDED, NEVER GUESSED:
 *    · `startingLocation`, now written onto a character at birth — where they actually began;
 *    · their ORIGIN'S `homeRegion` and `startingRegion`, which all 27 origins declare — where their people is
 *      from, which is the only honest answer for a character who already existed;
 *    · and for a save that never recorded a start, the region it has been STANDING in — added, not
 *      substituted. ⚠️ Dropping it outright made this worse rather than better: Silas is of the Making, no
 *      authored power reaches the Making, and he has lived in the valley for the whole game — so the strictly
 *      correct reading handed him NOTHING of the four powers whose ground he has been walking on. Where a
 *      character has actually been is evidence about what they have heard; where they were born is authored;
 *      a new character records its own start and never needs this clause. */
export function homeRegionsOf(character, content) {
  const locs = content?.locations || {};
  const out = new Set();
  const regionAt = (id) => { const l = locs[id]; return l?.regionId || l?.region || null; };
  const began = regionAt(character?.startingLocation);
  if (began) out.add(began);
  const origins = content?.origins;
  const list = Array.isArray(origins) ? origins : Object.values(origins || {});
  const mine = list.find(o => o?.id === character?.origin);
  for (const r of [mine?.homeRegion, mine?.startingRegion, regionAt(mine?.startingLocation)]) if (r) out.add(r);
  if (!began) { const here = regionAt(character?.currentLocationId); if (here) out.add(here); }
  return [...out];
}

/** ⛔ WHAT A NEW CHARACTER HAS ALREADY HEARD OF: the powers of their own region, and the ones the whole world
 *  talks about. ⛑ `how` is kept because the two are different kinds of knowing — the Tollmen on your own
 *  road are local knowledge; the Gralloch Crown is a name that travels. Returns [{ power, how }]. PURE. */
export function powersKnownAtStart(character, { content = null } = {}) {
  const home = new Set(homeRegionsOf(character, content));
  const locs = content?.locations || {};
  const out = [];
  for (const p of powersFrom(content)) {
    const regions = new Set((Array.isArray(p.reach) ? p.reach : []).map(id => locs[id]?.regionId).filter(Boolean));
    if ([...regions].some(r => home.has(r))) out.push({ power: p, how: "home" });
    else if (isRenowned(p, content)) out.push({ power: p, how: "renown" });
  }
  return out;
}

/** ⛔ SEED IT, AND HAND BACK TOPIC SPECS RATHER THAN WRITING THEM. This module does not know what a codex
 *  is; the caller mints each spec through `codex.seedReferenceTopic`.
 *  ⚠️ AND THEY ARE NOT `applyCodexUpdates` UPDATES, WHICH IS WHERE I STARTED AND WHY THIS IS WRITTEN DOWN.
 *  That door admits the GM’s output, and its policy is a FILTER: an id-prefix fold, a beat fold, and a hard
 *  stop at sixty topics. Driven on Silas’s real save, which stood at 59 of 60, the first power was admitted
 *  and the other SIX fell through to `why: "full"` and landed as facts on an unrelated lore topic. Seven
 *  powers heard of, one listed — and nothing threw. The cap is right for a model’s suggestions and wrong for
 *  the world’s own furniture, so these are minted as `reference` topics, outside it.
 *  ⛑ AND THE FACT IS THE POWER’S OWN `plainly` LINE — one sentence, already authored, which is exactly what
 *  "what you have heard" should read like. Nothing here composes prose. */
export function seedPowerKnowledge(character, { content = null, day = null } = {}) {
  const learned = [], updates = [];
  for (const { power, how } of powersKnownAtStart(character, { content })) {
    if (isKnownPower(character, power.id)) continue;
    const noted = knowPower(character, power, { how, day });
    if (!noted) continue;
    learned.push({ ...noted, how });
    updates.push({
      id: `power-${String(power.id).replace(/^power_/, "").replace(/_/g, "-")}`,
      label: power.name || power.id,
      kind: "faction",
      fact: power.plainly || power.descriptionSeed || `A power that holds ground${power.seat ? ` at ${content?.locations?.[power.seat]?.name || power.seat}` : ""}.`,
      links: [...(Array.isArray(power.reach) ? power.reach.slice(0, 4) : [])],
      day,
    });
  }
  return { learned, updates };
}

/** ⛔ BROKEN BY HAND — the player took the seat, or the story says so. Kept separate from `notePowerLoss`
 *  because "you killed the last of them" and "this is over" are different claims and the second one is
 *  sometimes a ruling. */
export function breakPower(character, power, { day = null, why = null, content = null } = {}) {
  if (!character || !power?.id) return null;
  character.powerState = (character.powerState && typeof character.powerState === "object") ? character.powerState : {};
  const st = (character.powerState[power.id] = character.powerState[power.id] || {});
  if (st.broken || doneByOthers(character, power.id)?.broken) return null;
  st.broken = true; st.brokenDay = day ?? null;
  if (character.worldState) joltMind(character.worldState, power.id, `${power.name || power.id} was broken${why ? `: ${why}` : ""}`, { day });   // CCODE-1113
  // ✅ SNG-679 S4: *"when a power takes or loses a seat … a fought gate becomes damaged"* — the seat is a place; where it is a
  // waygate, the arch takes the breaking. ⚠️ The world tick moves no seats today; this is the one seat-loss the engine has.
  const seatLoc = power.seat ? content?.locations?.[power.seat] : null;
  if (seatLoc && (seatLoc.waygate || seatLoc.role === "gate")) {
    try { applyMapChange(character, { key: `gate:${power.seat}`, change: "damaged", by: character.id || "the player", seen: "named", cause: `the seat of ${power.name || power.id} was broken`, day }, { content, worldDay: day }); } catch { /* the break stands */ }
  }
  // ⚠️ smartClamp, never `slice` — a fixed cut mid-word is the raw prose cap the wiring ratchet forbids,
  // and a reason somebody will read is prose whatever its length.
  if (why) st.brokenWhy = smartClamp(String(why), 200);
  return { id: power.id, name: power.name || power.id, whenBroken: power.whenBroken || null };
}

/* ═══ ✅ SNG-663 §2d/§2e — THE MARKET CHARGES FOR THE RIGHT TO SELL ═══
 *
 * ⛔ ERIK 2026-09-26, on whether a load pays at a gate: *"It doesn't cost to go through a gate but you might have to pay
 * someone or suffer the consequences."* §2a made the gate free; this is the someone. Aevi: *"A flat fee to sell at a
 * market held by a power, paid to that power, per load that sells there (a traveller selling in person pays it once per
 * visit). Authored per power (`marketFee`): a lordship's market asks more than a moot's; a place no power holds charges
 * nothing."*
 *
 * ⛑ ONE READER, because her own gate for this section is *"the card's fee and the run's fee agree"* — and a fee
 * computed at the surface and again in the tick is exactly how a card and an engine come to disagree.
 *
 * ⚠️ AND THE BANDS ARE DIALS, NOT MY OPINION. §2d says hostile doubles and allied waives; §2e says a hostile power's
 * market is CLOSED and a corrupt one takes a bribe to open it. Those two readings sit in tension in the spec, so both
 * are here with their thresholds authored in `rules.economy.markets` — waived at `trusted` and up, doubled at `wary` and
 * down, closed at `hated` — and Erik or Aevi can move any of them without touching this file.
 *
 * ⚠️ "THE FEE IS WHAT THEY SAY IT IS TODAY" IS READ AS "BY WHO YOU ARE", not by a die. A corrupt fee that rolled every
 * visit could not be quoted on the trade card, and a number the player cannot plan against is not a mechanic — it is
 * noise. So it varies deterministically: more from a stranger, more from the plainly rich, less from a friend. */
export const MARKET_DIALS = {
  waivedAtBand: "trusted",      // allied waives the fee
  doubledAtBand: "wary",        // hostile doubles it
  closedAtBand: "hated",        // and at the bottom the market is shut to you
  hostileMult: 2,
  corruptStranger: 1.5,         // §2e.1 — a power you are not known to pays more
  corruptRich: 1.5,             // …and so does the plainly rich
  corruptFriend: 0.5,           // …and a friend of the wardens less
  corruptRichAt: 400,           // "plainly rich" in shards of purse worth
  bribeMult: 3,                 // §2e.2 — what it takes to open a hostile corrupt market
  // ✅ ON 2026-10-01 — AEVI RULED IT (09-29 work order, tail item 5: *"`economy.markets.chargePerPass` ON (stall rent
  // per pass a run stands)"*).
  // ⛔ THIS IS THE LEVER HER OWN SENTENCE NEEDED. She wrote that the card subtracts the fee "per pass, so a far market
  // with a steep fee can lose to a near one" — and measured, a flat per-LOAD fee does the OPPOSITE: the Grand Lattice's
  // 8 shards cost 0.15% of a far run's rate while Millbrook's 2 cost 3.13% of selling at home, because a far market
  // means one big load rather than many small ones. A rule whose stated purpose was contradicted by its own shape.
  // ⛑ Charged every pass a run stands, distance now costs more rather than less, which is what she wrote.
  chargePerPass: true,
  exposeStanding: 8,            // §2e.4 — what showing a power its wardens' take is worth to them
};
/** ⛔ THE MARKET DIALS, ASSEMBLED — the authored `economy.markets` over the defaults above. EXPORTED 2026-10-01
 *  because caravan.js was reading `rules?.economy?.markets?.chargePerPass` directly, and `economy.markets` is
 *  unauthored, so that reach saw `undefined` for ever and never met a default. Two bags for one dial; this is the bag.
 *  PURE. */
export function marketDials(rules) {
  const a = rules?.economy?.markets;
  return { ...MARKET_DIALS, ...(a && typeof a === "object" ? a : {}) };
}
/** where a band sits on the ladder — lower index is better standing */
function bandRank(band, rules) {
  const order = (rules?.reputationBands || []).map(b => b.band);
  const i = order.indexOf(band);
  return i < 0 ? Math.floor(order.length / 2) : i;      // an unknown band is the middle, never the best or worst
}

/** ⛔ WHO HOLDS THE MARKET HERE. A power that HOLDS this place and authors a `marketFee`. Null is the common answer —
 *  18 of the 29 powers charge nothing, and a place no power holds charges nothing at all. PURE. */
export function marketHolderAt(locationId, { content = null, powers = null, character = null, locations = null } = {}) {
  if (!locationId) return null;
  // ⚠️ `tickStore` AND `sellStore` HAVE NO CONTENT BAG — they take `locations` and `rules` and nothing else — so the
  // reader accepts the powers list on its own rather than forcing every call site to carry the whole world.
  const all = powersFrom(content || (powers ? { powers } : null)).filter(p => Number.isFinite(Number(p?.marketFee)));
  // ⚠️ `holds`, NOT `reach`. Aevi's line is "a market HELD by a power": a power whose writ merely runs through a town
  // does not take a stall fee there, and reading `reach` would have put a fee on every town in a crown's shadow.
  const holds = all.filter(p => (Array.isArray(p.holds) ? p.holds : []).some(h => h?.at === locationId));
  if (!holds.length) return null;
  // a standing power first (one that has been broken is not collecting), then the steeper fee — a tie between two
  // holders of one market is not a thing this world has, and if it ever is, the one still on its feet takes it.
  holds.sort((a, b) => (isStanding(character, b) - isStanding(character, a)) || (Number(b.marketFee) - Number(a.marketFee)));
  return holds[0] || null;
}

/** ⛔ SNG-663 §2b MOVED THE DESTINATION OUT FROM UNDER THE MARKET. A gate leg now lands in the YARD, and the market is
 *  the town's — driven on Silas's Fell Pell, the best run goes to `tier_seven_gate_yard` while the Grand Lattice holds
 *  its market at `tier_seven`, so the fee missed by an hour and a half's walk. A load that arrives by gate walks in to
 *  sell. ⚠️ `locations` is optional: without it this is exactly the place it was handed. PURE. */
function marketPlaceOf(locationId, locations) {
  const l = locationId && locations ? locations[locationId] : null;
  return (l && l.gateYardFor && locations[l.gateYardFor]) ? l.gateYardFor : locationId;
}

/** ⛔ WHAT IT COSTS TO SELL HERE, and whether you may at all. Returns null where nothing is charged — the common case —
 *  else `{ fee, base, power, powerName, band, waived, doubled, closed, corrupt, bribe, toPower, line, why }`.
 *
 *  ⛑ `worth` is the purse's worth, for §2e's "the plainly rich pay more". Absent, nobody is read as rich: an unmeasured
 *  purse must not become a surcharge. PURE. */
/** ✅ AEVI'S 09-29 TAIL ITEM 7 — WHO THE WARDENS ARE. A person whose `marketWardenOf` names this power is one of the
 *  wardens whose take a corrupt fee is. ⛑ This is the half `exposeMarket` said had nowhere to land: *"there is no
 *  warden power in content, so 'the wardens become an enemy' has nowhere to land yet — and inventing one would be
 *  authoring."* She authored the people instead of a power, which is better: a market-warden is a person you can meet.
 *  ⚠️ IT READS THE WHOLE NPC MAP, including anyone this character has met — so a warden the GM grows later is found
 *  without a second door. PURE. → [{ id, name }], newest-authored last, and EMPTY is the ordinary answer. */
export function wardensOf(powerId, { content = null, character = null } = {}) {
  const id = String(powerId || "");
  if (!id) return [];
  const seen = new Map();
  for (const bag of [content?.npcs, character?.npcRegistry]) {
    for (const n of Object.values(bag || {})) {
      if (!n || String(n.marketWardenOf || "") !== id) continue;
      const key = String(n.id || n.name || "");
      if (!key || seen.has(key)) continue;
      seen.set(key, { id: n.id || key, name: n.name || n.id || key });
    }
  }
  return [...seen.values()];
}

export function marketFeeAt(locationId, { content = null, powers = null, character = null, rules = null, worth = null, locations = null } = {}) {
  const at = marketPlaceOf(locationId, locations);
  const power = marketHolderAt(at, { content, powers, character, locations });
  if (!power) return null;
  const d = marketDials(rules);
  const base = Math.max(0, Number(power.marketFee) || 0);
  if (!base) return null;
  const st = standingWithPower(character, power.id, rules);
  const rank = bandRank(st.band, rules);
  const waivedRank = bandRank(d.waivedAtBand, rules), doubledRank = bandRank(d.doubledAtBand, rules), closedRank = bandRank(d.closedAtBand, rules);
  const waived = rank <= waivedRank;
  const doubled = !waived && rank >= doubledRank;
  const closed = rank >= closedRank;
  const corrupt = !!power.corrupt;
  let fee = base;
  const why = [];
  if (waived) { fee = 0; why.push(`${power.name || power.id} waives it for you`); }
  else if (doubled) { fee = Math.round(base * Math.max(1, Number(d.hostileMult) || 2)); why.push(`doubled — they think of you as ${st.band}`); }
  // ⛔ §2e.1 — A CORRUPT FEE IS WHAT THE WARDENS SAY IT IS, and what they say depends on who is asking. Never a die:
  // the trade card has to be able to quote this number, and a fee that moves every visit cannot be planned against.
  if (corrupt && !waived) {
    const known = isKnownPower(character, power.id);
    const rich = Number.isFinite(Number(worth)) && Number(worth) >= Number(d.corruptRichAt);
    const friend = rank < bandRank("neutral", rules);
    let mult = 1;
    // ⚠️ AND A STRANGER IS NOT SOMEBODY THEY KNOW. `isKnownPower` reads the `knownPowers` ledger and `friend` reads the
    // STANDING, which are two different records — so at a standing of 8 the line read "you are a stranger to them" and
    // "the wardens know you, and it is less today" in the same breath. A person cannot be both, and a contradictory
    // sentence on a receipt is worse than a wrong number, because it tells the player the game is not thinking.
    if (!known && !friend) { mult *= Number(d.corruptStranger) || 1; why.push("you are a stranger to them, and the wardens can see it"); }
    if (rich) { mult *= Number(d.corruptRich) || 1; why.push("you are plainly carrying, and the price rose"); }
    if (friend) { mult *= Number(d.corruptFriend) || 1; why.push("the wardens know you, and it is less today"); }
    fee = Math.max(0, Math.round(fee * mult));
  }
  // ⛔ §2e.2 — A BRIBE OPENS A HOSTILE MARKET, and only a corrupt one can be bribed. A fair power that has shut its
  // market to you has shut it: that is what standing means.
  // ⚠️ AND IT IS NEVER CHEAPER THAN THE FEE IT REPLACES. At `hated` the doubled fee came to 45 and the bribe to 30 —
  // a discount for being hated, which is the arithmetic saying the opposite of the rule.
  const bribe = closed && corrupt ? Math.max(1, fee, Math.round(base * (Number(d.bribeMult) || 3))) : null;
  // ⛔ §2e.2 — AND AT THE SHUT BAND THE THING YOU PAY IS THE BRIBE. Charging the ordinary fee there let a hated trader
  // sell at a neutral trader's price and made `bribe` a number nobody ever paid. `fee` is what it costs to sell today,
  // whatever it is called; `base` and `bribe` say where that number came from.
  const owed = closed && bribe != null ? bribe : fee;
  if (owed !== fee) why.push(`shut to you — ${bribe} into a warden's hand opens it`);
  return {
    fee: owed, feeIfWelcome: fee, base, bribe, at,
    power: power.id, powerName: power.name || power.id,
    band: st.band, standing: st.score,
    waived, doubled, closed, corrupt,
    // ⛔ §2e.3 — THE COIN NEVER REACHES THE POWER. A fair fee is the power's own income; a corrupt one is the wardens'.
    // Neither MOVES standing (§2d: "paying a fair power is ordinary and moves nothing") — what differs is who has it,
    // and that is the fact exposing them rests on.
    toPower: !corrupt,
    // ✅ AEVI item 7 — AND WHO HAS IT, WHEN IT IS NOT THE POWER. A corrupt fee is the wardens' take, and the wardens
    // are people now: anyone whose `marketWardenOf` names this power. ⚠️ NAMED ONLY ON A CORRUPT RECEIPT — on a fair
    // market the coin IS the power's income, and listing a warden there would say the opposite of §2e.3.
    wardens: corrupt ? wardensOf(power.id, { content, character }) : [],
    line: power.marketLine || null,
    why: why.join("; ") || null,
  };
}

/** ⛔ §2e.4 — EXPOSING THEM IS A DEED. *"It raises standing with the power, and the wardens become an enemy."*
 *  ⚠️ THE WARDENS ARE NOT A RECORD. There is no warden power in content, so "the wardens become an enemy" has nowhere
 *  to land yet — and inventing one would be authoring. What this writes is the half that HAS somewhere to go: the
 *  standing with the power, through `movePowerStanding`, the one writer of a power's opinion. The other half is
 *  reported to the PO rather than guessed at. Returns the receipt, or null when there is nothing to expose. */
export function exposeMarket(character, locationId, { content = null, powers = null, rules = null, day = null, delta = null, locations = null } = {}) {
  const power = marketHolderAt(marketPlaceOf(locationId, locations), { content, powers, character, locations });
  if (!power || !power.corrupt) return null;
  const d = marketDials(rules);
  // ⛔ `delta == null`, NOT `Number.isFinite(Number(delta))`. `Number(null)` is 0 and `Number.isFinite(0)` is TRUE, so
  // the default took the VALUE branch with zero on every caller that omitted it — and `movePowerStanding` refuses a
  // delta of 0, so exposing a corrupt market moved nobody while handing back a receipt that said it had. CCODE-492's
  // own finding, in `melee.js`, one module over.
  const step = delta == null ? Math.max(1, Number(d.exposeStanding) || 8) : Math.round(Number(delta) || 0);
  const moved = movePowerStanding(character, power, step, { why: `you showed them what their wardens were taking at ${locationId}`, day });
  return { power: power.id, powerName: power.name || power.id, moved,
    wardens: null,   // ⬜ no warden record exists to make an enemy of — SNG-663 §2e.4, reported to the PO
    said: `${power.name || power.id} knows now what its wardens were taking.` };
}

/* ═════ ⛔ CCODE-1143 (Erik, 12-18: "there needs to be only 1 offstage world engine and it's effects. the players can add to that, but their own game doesn't control and run it") — THE POWERS' DAY,
 *  ONCE FOR EVERYBODY: the one engine's build (c). What a power does offstage is the world's: its verb, what it wins and loses by it, its missions settled and sent, its gatherings held. ⚠️ What a
 *  PLAYER did to it they write themselves and everybody reads (`powerdeeds.js`, CCODE-1145; Erik, 12-18: "Yes"): whom they killed, the holds they took, a power they broke. Their standing, and what
 *  they know, stay their own. `actor` is the world's stand-in, with the world's account as its `powerState`. A mind still thinks by a game's key, for whoever is near,
 *  and once (`claimThinks`). → the day's news, for everybody. ═════ */
export const powersOn = (rules = {}) => rules?.worldEngine === "live" && rules?.worldFigures === "live" && String(rules?.worldPowers || "off") === "live";
export function powersDay(actor, { content = {}, day = 0, season = null, route = null } = {}) {
  const all = powersFrom(content), ws = actor.worldState, locations = content.locations || {}, minds = seedMinds(ws, all, all), news = powerPass(actor, { content, rules: content.rules || null, day });
  // news where it happened, and wherever a player had a hand in it; otherwise the power's own business, for its mind (CCODE-1140's rule)
  const local = (n, at, hand) => (n ? { ...n, locationId: at || n.locationId || null, ...(hand ? {} : { home: "power", tellNear: true }) } : null), touched = (x) => (Array.isArray(x?.touched) ? x.touched : []).some(t => t?.by);
  for (const x of settleMissions(minds, { all, worldDay: day })) news.push(local(missionNews(x, { all, locations }), x.to, touched(x)));
  for (const g of closeGatherings(minds, { worldDay: day })) news.push(local(gatheringNews(g, { all, locations }), g.at, touched(g)));
  for (const p of all) {
    if (!isStanding(actor, p)) continue;
    planMission(minds, p, { all, worldDay: day, route });
    planGathering(minds, p, { all, worldDay: day, season: season ?? `quarter ${Math.floor((Number(day) || 0) / growWindow({ rules: content.rules || null, content }))}`,   // one a season of the year, not of its early, middle and late
      npcs: content.npcs || {}, legends: content.legends?.roster || [], hungers: content.hungers || {} });
  }
  return news;
}
