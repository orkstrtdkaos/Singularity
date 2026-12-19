// worldtick.js — the world moves while you're away. Runs whenever the character
// re-enters play and in-game days have passed since the last tick:
//   1. EVENT ADVANCEMENT — active events (water crisis) progress through their
//      stages on their own clocks. Ignore a crisis and it worsens.
//   2. NEWS SPREAD — significant witnessed deeds (|weight| >= 2) travel to the
//      region's other communities after a few days. Reputation follows you.
//   3. OFFSCREEN NPC EVOLUTION — an AI pass imagines what happened to known
//      people during the gap, applied through the same clamped npcUpdates ops.
// World state lives on the character (their campaign's world). When shared
// scenes land (v0.6), a consolidator replaces this with region-level state —
// the shapes here are designed to lift straight into that.

import { callClaudeJSON } from "./claude.js";
import { canonLookRecord } from "./art.js";   // SNG-576: the shared look, shaped once
import { advanceSeeking } from "./seeking.js"; // CCODE-222: a reason for the engine to bring someone to you
import { battleRound, synthesizeOpponentSheet } from "./skill_battle.js";   // CCODE-113: an arc is CONTESTED with the same dice the player rolls
import { applyNpcUpdates } from "./npcs.js";
import { ratingCeiling } from "./playerprofile.js";   // CCODE-963 (§29): the rating a traveller's card carries
import { movedBecause } from "./npcgrown.js";   // CCODE-838
import { presentOf } from "./witness.js";   // CCODE-812: who is here
import { awayOnJob, takenByOthers } from "./jobstate.js";
import { activeCompany, askAlong } from "./company.js";   // CCODE-844: a question carried by somebody you sent · SNG-358: a holding's keeper must still be with you
import { queueFeatureOffers, advanceHolding, holdingNews, unstewardedHoldings, takeHoldingEvents, CONDITIONS, tickStore, storeNews, advanceDebts, growHolding, holdingGround, holdingMeaningAura, healingAt, chargeQuartering } from "./holdings.js";
import { tickArmory } from "./armory.js";   // CCODE-445: the forge works the order, a pass at a time
import { tickCaravans, runStandingRoutes , divertToRuns } from "./caravan.js";
import { gateHoldPass, powerSeizesArch, powersReleaseArches } from "./gatehold.js";   // ✅ SNG-663 §2c: holding one of the Lattice's arches has a cost, and it climbs   // R49: the road runs itself, and can be robbed   // ✅ SNG-654 A (Erik: "yes on a-d"): and a standing route sends the next load itself
import { domainAccess } from "./traditions.js";   // SNG-659 §1: the three-domain draw a person's kit is dealt from
import { meaningDensity, peoplePresentAt } from "./substrate.js";   // R46b: what the pilgrims come for   // SNG-358: holdings ride the same world-gated pass
import { commitGrowth } from "./npcsheet.js";   // ✅ R37: growth writes, on the tick
import { workWeight, creditWork } from "./workcredit.js";   // ⛔ CCODE-877: …weighed by the work (Erik's Ruling 5)
import { levelOfPerson } from "./fellowship.js";           // …against the person who did it
import { bearersOf } from "./npcs.js";           // ✅ R45c: what other people carry
import { refreshEvolvingItems } from "./evolution.js";   // ✅ R45c: "so it evolves itself when the time comes"
import { spreadDeeds, deedSaid } from "./reputation.js";
import { titleFor } from "./titles.js";   // SNG-287: a name from the material, not from a menu   // SNG-281: news travels, and that is a promotion source
import { applyCodexUpdates } from "./codex.js";
import { tierRank, tierBirthWeight } from "./legends.js";
import { milestoneEffects } from "./ladder.js";
// SNG-431 §1 — ⛔ "worldtick.js does not import names.js at all" (Aevi). That sentence IS the ticket: the
// file that creates people had no access to the file that names them. `personName` is the one namer;
// `nameOf`/`asSpoken` are what stop an origin line saying "of the the_ceaseless" at a player.
import { personName, mintedWants, nameOf, asSpoken, looksLikeRole } from "./names.js";
// SNG-433: the sentences a fight is reported in are AUTHORED. This holds only the decisions the prose
// cannot make for itself — which variant, how a name shortens, and when to drop a slot.
import { newsVoiceOf, clashLine, fragmentLine, strikeLine, figureFlavor, newsNearness, pickIndex } from "./newsvoice.js";
import { walkingDays } from "./worldmap.js";   // CCODE-398: which hinge of a world-crossing arc the player would feel it through
const KNOWN_TIERS = new Set(["mythic", "legendary", "epic", "heroic", "leader", "notable", "riffraff"]);   // SNG-269: ONE ladder — worldtick had its own copy and it drifted
import { smartClamp } from "./namematch.js"; // SNG-076: word-boundary clamp for the away-digest/news
import { generatedRecords } from "./generate.js";
import { syncEnabled, fetchRepoJSON, fetchLedgerMonths, fetchLedgerAll, pushMergedFile } from "./sync.js";
import { protectsOffscreen, nemesisIdOf } from "./nemesis.js";   // ⛔ SNG-648 §3.2: a bound nemesis is not killed offscreen   // CCODE-354: no owned-file writes left here — the region file is shared
import { settleIn, takeOut } from "./release.js";   // CCODE-1157
import { travelerCard, cardChanged, mergeTravelerCard, ledgerMonthsSince, whereOf, meetKey } from "./travelers.js";   // SNG-595: a fellow traveler is a person the world has a record of
import { stampEventChange, mergeEventStages, mergeQuestOutcomes, actorOf, questKey } from "./worldevents.js";   // CCODE-354: a crisis another traveler answered reads as answered
import { bandDialsOf } from "./melee.js";                                    // SNG-634 C1: a raiding power bleeds on the dials a band does
import { arcReading, knowsSovereign, masksFrom, sovereignOfArc, confirmedLines, deedAgainstSupply, supplyDeedLine, seatClaims, applySeatClaims, mergeSeatsTaken} from "./sovereign.js";   // ⛔ SNG-642 §2.3: which of an arc's three readings this character has unlocked, and the mask over the name
import { powersOn, raiderPowerAt, dangerLiftAt, powerPass, noticePass , verbForPass, powersFrom, isKnownPower, powerStateOf } from "./powers.js";
import { ARCS_FILE, engineOn, worldStageOf, wholeState, addPushes, newPushes, forecast } from "./worldengine.js";   // CCODE-1139: one offstage world engine; the arcs first
import { OFFSTAGE_FILE, PLAYERS_FILE, figuresOn, factsOf, factsStale, addFacts, takeOffstage } from "./offstage.js";   // CCODE-1142: the figures' lives, run once for everybody
import { DEEDS_FILE, deedsOf, deedsNew, addDeeds, othersDeeds, deedNews } from "./powerdeeds.js";   // CCODE-1145: what players do to the powers is so for everybody
import { tellNews, latelyOf, wasOrdinary } from "./newshome.js";   // CCODE-1140: every line of news goes where it belongs
import { settleMissions, missionNews, closeGatherings, gatheringNews, invitedTo } from "./powerminds.js";   // CCODE-1119: and the gatherings   // ⛔ CCODE-1117 (Q54 (b)): the powers' missions, settled the same in every game  // SNG-634 C1/C2/C4/C7: whose raid, whose ground, what they do, who has noticed you
import { worthOf } from "./purse.js";                                              // ⛔ SNG-634 C7 `wealth`: a crown notices a rich stranger
import { INVITES_PATH, mergeInvitation, answerInto, applyAnswers, answerMeetInto, leftMeetInto } from "./invitations.js";   // CCODE-360: an invitation carried by someone you both know
import { boundFigures } from "./companionlives.js";   // SNG-597 §3: a companion who is also a figure of the world
import { decayWakes, wakeArcPush } from "./wake.js"; // SNG-204: wakes decay on the tick + lean on connected arcs
import { FATES_PATH, WOUND_DAYS, STOP_DAYS, fatesOfWorld, foldFates, adoptFates, fateNews,   // CCODE-381: a legend's fate is the world's
  personIdFor, mintKey, sharedPeopleOf, foldPeople, adoptPeople, birthNews,   // CCODE-384: and the people it makes
  sharedPersonIds, livesOfWorld, foldLives, adoptLives, lifeNews, promotableIds } from "./fates.js";   // CCODE-385: and what is true of the people it holds · CCODE-463: and who the world should know at all
import { giverRegistryId } from "./quests.js";   // ⛔ CCODE-463: a giver resolved by the SAME ladder that decides whether to credit them
import { HOLDS_PATH, holdCardsOf, holdCardsChanged, mergeHoldCards } from "./sharedholds.js";   // CCODE-383: a hold nearby is known
import { TRADES_PATH, settleOrders, refundOrders, mergeOrders } from "./holdtrade.js";   // CCODE-388: trading with another player's hold
import { questsNews, whoseQuest } from "./questworld.js";   // CCODE-1170
import { rippleNews } from "./ripples.js";   // CCODE-1172
import { enterDeathState, deepenDeaths, deathDepth, isRetrievable, resolveRetrieval, rollRetrieval, fallenNews, fallenKey } from "./death.js"; // SNG-209: a killed figure ENTERS the death state; the clock sinks untended deaths toward sealed
import { endNews } from "./threshold.js";   // CCODE-1155: how a fall came out
import { absoluteWorldDay, worldDayAt, worldCount, readClock, positionedPlace } from "./worldtime.js";
import { localsMendPass, mapThingOf, learnMapEvents, knownStateOf, ladderOf, MAP_STORE_PATH, unpublishedMapEvents, mergeMapEvents, adoptMapStore } from "./mapstate.js";   // ✅ SNG-679 Part R · R2 · S7: what the character learns
import { postMendingJobs, reckoningPass, postHuntJobs, holdHitsPass, holdDebtPass, closeDamages } from "./mending.js";   // ✅ SNG-679 Part R · R6: mending is a job on the job list · R3: the reckoning
import { voyageTick, whereaboutsOf } from "./carriage.js";   // ⛔ B6b: a voyage arrives on world time, and where she is now is where she can be raided
import { advanceAssignment, progressAgainst, problemCost, chargesOf } from "./assignments.js"; // SNG-191 §4: the world advances delegated work
import { rollErrands, jobRules, workCraftsOf, workDayChance, workHeads, bandMissionOutcome, recruitOutcome } from "./jobs.js";   // ⛔ CCODE-428: …by the job's own dice · CCODE-450: standing work
import { tickWork, workMods, workTable, workersAt } from "./holdwork.js";   // ⛔ CCODE-450
import { payAt, saidPaid } from "./money.js";   // ⛔ CCODE-450: those at standing work are paid, in the money of the hold's place
import { buildFunctionIndex } from "./functions.js";     // the verb → family index the dice read a person's crafts through
import { seedArc, fomentArc, surfaceableArcs, markSurfaced, seasonalPressure } from "./latentarcs.js"; // SNG-191 §7: the world's own agenda
import { ensureCanonStore, promotionCandidates, promoteInto, canonForViewer, applyCanonLook, lensLine } from "./canon.js";   // CCODE-422: where a look lands
import { heldToSend, foldHeld, takeHeld } from "./held_world.js";   // CCODE-769: what a craft made a whole people believe

const NEWS_CAP = 20;
// ⛔ CCODE-439 — WHAT WAITS TO BE SHOWN is its own, larger cap: it shared the GM's twenty, so a week away dropped the oldest lines before
// they were ever shown, and so before they could ever be kept. The GM's rumour buffer stays at twenty — it is a prompt, not a record.
const UNSEEN_CAP = 60;
/** ⛔ CCODE-439 — THE LOG THE PLAYER GOES BACK THROUGH: every line taken to be shown, kept, newest last. */
export const NEWS_LOG_CAP = 250;
const NEWS_TRAVEL_DAYS = 3;

export function initWorldState(day = 1) {
  return { schemaVersion: 1, lastTickDay: day, eventStages: {}, arcStages: {}, spectrumDrift: {}, news: [], unseenNews: [] };
}

// ---------- SNG-203 Phase 2: the shared world-arc clock ----------
// A greater arc (greater_arcs.json) carries an authored `currentStage` and a numbered `stages[]` ladder,
// each stage with a `publicFace` (what everyone sees) and a GM-EYES `pressureOnAdvance`/`tendency` (sealed).
// A tier-1 world_arc_quest's `arc_stage` effect advances the arc on the SHARED clock — the same forward-only
// eventStages machinery, so one player moving an arc is a world event every other player's next load sees.

/** The greater arc def by id (content.greaterArcs is the arcs array). Module-internal. */
function findGreaterArc(content, arcId) {
  return (content?.greaterArcs || []).find(a => a.id === arcId) || null;
}

/** SNG-203 Phase 2B: this actor's own net signed push on an arc (advance +, retreat −), + what everyone
 *  ELSE has pushed as of the last sync. SNG-208 §3a: `epic` = the ambient pressure the legends lean on this
 *  arc from offstage (local — offscreen developments are per-player). Old 2A saves stored a forward-only
 *  `stage`; read it as a +push. */
function arcPushes(character, arcId) {
  const ws = character?.worldState;
  const epic = Object.values(ws?.epicArcPushes || {}).filter(e => e.arcId === arcId).reduce((s, e) => s + (Number.isFinite(e.push) ? e.push : 0), 0)
    + wakeArcPush(ws, arcId); // SNG-204: a wake's lean on a connected arc is part of the ambient (non-player) pressure
  const local = ws?.arcStages?.[arcId];
  if (!local) return { mine: 0, others: 0, epic, legacyStage: null };
  const mine = Number.isFinite(local.push) ? local.push
    : (Number.isFinite(local.stage) ? null : 0);          // a 2A save: fall back to its cached stage
  return { mine: mine ?? 0, others: Number.isFinite(local.othersPush) ? local.othersPush : 0, epic, legacyStage: mine == null ? local.stage : null };
}

/** This world's EFFECTIVE stage for an arc: the authored base moved by the NET of every actor's signed
 *  pushes — this actor's + everyone else's (from the last sync) + the EPICS leaning on it from offstage
 *  (SNG-208) — clamped to the arc's real stage range. Not forward-only — a net-negative push pulls the arc
 *  BACK. Module-internal; covered through worldArcsPublic. */
export function arcStageNow(content, character, arcId) {
  // ⛔ CCODE-1139 (Erik, 12-18: "there needs to be only 1 offstage world engine") — a world arc has one stage, the world's. This game reads it and never works it out
  if (engineOn(content?.rules)) { const w = worldStageOf(content?.greaterArcs, character?.worldState, arcId); if (w != null) return w; }
  const arc = findGreaterArc(content, arcId);
  const base = arc?.currentStage ?? 1;
  const total = (arc?.stages || []).length || base;
  const { mine, others, epic, legacyStage } = arcPushes(character, arcId);
  if (legacyStage != null) return Math.max(1, Math.min(total, legacyStage)); // 2A back-compat
  // CCODE-116: ROUND. A stage is a DISCRETE, NAMED rung ("Drift", "The Widening") that content indexes by
  // number — but pushes became fractional the moment attention shares, urgency and contest margins started
  // scaling them (CCODE-111/113/115), and this returned 2.3513513513513513. That is not a stage; it is a
  // stage-shaped number, and it would have reached the player as "Stage 2.35" and broken every lookup keyed
  // on the rung. The PUSH stays continuous — that is where the nuance belongs — and only the READOUT rounds.
  return Math.max(1, Math.min(total, Math.round(base + mine + others + epic)));
}

/** ⛔ CCODE-1139 — THIS GAME'S PART OF THE ONE ENGINE: what the character pushed since last time goes into the month's count; every arc's stage is read; what has changed since this save last
 *  looked is news, and a turn that will change something of theirs within the week is said once. → news items. */
async function syncWorldArcs({ character, content, profile = null }) {
  const ws = character.worldState, arcs = content.greaterArcs || [], day = absoluteWorldDay(), was = Object.fromEntries(arcs.map(a => [a.id, arcStageNow(content, character, a.id)])), first = !ws.worldArcs;
  if (first && ws.arcStages) for (const a of arcs) was[a.id] = arcStageNow({ ...content, rules: { ...content.rules, worldEngine: "off" } }, character, a.id);   // where this game's own sums had it
  const titleOf = (st) => { const q = st?.byQuest && (character.quests || []).find(x => x.id === st.byQuest); return q ? (q.name || q.title) : st?.byDeed ? "what was done against what feeds it" : st?.byArtifact ? "the use of an old thing of power" : null; };
  const { pushes, sent } = newPushes(character, { day, titleOf });
  let state = null;
  if (pushes.length) await pushMergedFile(ARCS_FILE, (remote) => { state = addPushes(remote, pushes, arcs, day); return { ...state, lastTick: new Date().toISOString() }; }, `arcs: ${character.name || "a traveler"} pushed the world`);
  else state = await fetchRepoJSON(ARCS_FILE).catch(() => null);
  if (!state?.arcs) return [];
  ws.worldArcs = wholeState(state, arcs, day); ws.arcSent = sent;
  for (const st of Object.values(ws.arcStages || {})) if (st?.setTo != null) delete st.setTo;
  const out = [];
  for (const a of arcs) {
    const now = arcStageNow(content, character, a.id), def = (a.stages || []).find(s => s.stage === now); if (now === was[a.id] || !def) continue;
    const last = (ws.worldArcs.arcs[a.id]?.history || []).at(-1), names = [...new Set((last?.by || []).map(p => p.name).filter(Boolean))];
    out.push({ text: `${first ? `Travelers' accounts of ${a.name} now agree` : now > was[a.id] ? `${a.name} has moved on` : `${a.name} has been pushed back`}: ${def.name}. ${lensLine(def.publicFace || "", profile)}${!first && names.length ? ` Word credits ${names.slice(0, 3).join(" and ")}.` : ""}`.trim(), worldDay: first ? day : last?.day ?? day, arcId: a.id });
  }
  return out;
}

/** SNG-203 §3: the PUBLIC face of where the world arcs stand — the readable "state of the world" every
 *  player sees. Only the current stage's `publicFace` + stage name/number surface; the arc's `tendency`,
 *  `ifIgnored`, and per-stage `pressureOnAdvance` (GM-EYES / the wake seed) NEVER leak here. Carries the
 *  DIRECTION the world has moved (advanced / receded / held) and whether it is CONTESTED (this actor and the
 *  rest of the valley pushing opposite ways) — a receding or contested arc is a feature of a shared world,
 *  not a bug. Structured data reused by the GM block and the player-facing world-map readout. */
export function worldArcsPublic(content, character, { profile = null } = {}) {   // CCODE-854: `profile`, the viewer, whose rating lens the public face goes through
  return (content?.greaterArcs || []).map(arc => {
    const base = arc.currentStage ?? 1;
    const total = (arc.stages || []).length || 1;
    const stageNum = arcStageNow(content, character, arc.id);
    const def = (arc.stages || []).find(s => s.stage === stageNum) || (arc.stages || [])[Math.max(0, stageNum - 1)] || null;
    // CCODE-1139: with the one engine, the month's count as it stands; without it, this game's own sums
    const live = engineOn(content?.rules) && worldStageOf(content.greaterArcs, character?.worldState, arc.id) != null, ahead = live ? forecast(arc, character?.worldState, { day: absoluteWorldDay(), me: character?.id }) : null;
    const { mine, others, epic } = live ? { mine: ahead.players.filter(p => p.mine).reduce((n, p) => n + p.way, 0), others: ahead.players.filter(p => !p.mine).reduce((n, p) => n + p.way, 0), epic: ahead.offstage } : arcPushes(character, arc.id);
    const net = live ? ahead.leaning : mine + others + epic; // SNG-208: the epics' offstage lean is part of the net pressure
    // direction is the NET PRESSURE on the arc, not its stage-vs-base — so downward pressure reads "receded"
    // even while the stage is clamped at its authored floor (a base-1 arc can't sit below stage 1, but the
    // valley can still be pulling it back). The actual backward MOVE surfaces as the stage number dropping +
    // the "pushed back to…" news when the canonical stage falls between syncs.
    const direction = net > 0 ? "advanced" : net < 0 ? "receded" : "held";
    // ⛑ SNG-642 §2.3 — what THIS character may read of this stage, masks applied.
    const reading = (() => {
      try {
        const npcs = content?.npcs || {};                       // ⚠️ `npcs` is not a name in this function
        // ⛔ SNG-641 §2 (C14) — AND THE CONFIRMED LINE UNLOCKS THE MIDDLE LAYER. CCODE-535 shipped this reader
        // with `lineKnown` handed in as false because the confirmation did not exist yet; it does now, and the
        // line names the POWER the marks were found on — never the Sovereign.
        const line = confirmedLines(character, { marks: content?.sovereignMarks || null, npcs })
          .find(l => l.arcId === arc.id) || null;
        // ⛔ A NAME OR NOTHING — NEVER THE ID. My first cut fell back to `line.powerId` and put
        // "Some of the answers come through power_the_gralloch_crown" in front of a player. `arcReading` already
        // withholds this layer when it has no power to name, which is the right answer: an unresolvable id is a
        // reason to say less, not to show the machine talking (`renderNames` has held that rule since SNG-111).
        const powerName = line
          ? (Object.values(content?.powers || {}).find(p => p?.id === line.powerId)?.name || null)
          : null;
        return arcReading(arc, { stage: stageNum, character,
          // ⛔ WHOSE ARC, DERIVED from the records' own `forms.arcId` — the arcs carry no id for it.
          named: knowsSovereign(character, sovereignOfArc(arc.id, npcs)),
          lineKnown: !!line, power: powerName,
          masks: masksFrom(npcs) });
      } catch { return null; }
    })();
    // contested: the player and the rest of the world (other players + epics) pulling opposite ways.
    const contested = (mine > 0 && (others + epic) < 0) || (mine < 0 && (others + epic) > 0);
    return {
      arcId: arc.id, name: arc.name, stageNum, total,
      // ⛔ SNG-642 §2.5 — AND THE FALLBACK MAY NOT BE A NUMBER. Measured: all 22 older stages and all 12 new
      // ones carry a `name`, so this branch is unreached today — which is exactly how a number gets back in
      // later, on the one arc somebody authors in a hurry. A stage with no name says nothing rather than
      // counting out loud, and the arc's own name still identifies it.
      stageName: def?.name || null,
      // ⛔ SNG-642 §2.3 (C15) — AND THE READING IS THE READER'S. `arcReading` decides which of the three layers
      // this character has unlocked and applies the mask, so a line that would name Lucifer names Eosphor until
      // the save knows him. ⛑ `lineKnown`/`power` come from SNG-641's mark confirmation, which is the next item:
      // until it lands they are false and null, and the reading is exactly the `publicFace` it always was.
      publicFace: lensLine((reading?.lines || []).map(l => l.text).join(" ") || def?.publicFace || arc.tendency || "", profile), // tendency is the authored fallback surface line (not the sealed truth)
      reading: reading ? { stageName: reading.stageName, layers: reading.lines.map(l => l.layer) } : null,
      moved: stageNum !== base, direction, contested, ahead,
    };
  });
}

/** SNG-276 — THE WORLD TAB: who is doing what to your arcs.
 *
 *  Erik: *"they have the arcs on their chronicle, but not who's doing what to them."* Aevi: *"the sim
 *  already knows the story. Nothing surfaces it."* Both true — `arcContests` has known who won and by how
 *  much, `arcCasualties` who died on which arc, `arcVacancies` which seats emptied, since the day each was
 *  written, and no reader has ever asked. Collected-then-never-read is the seventh door and this is a
 *  five-system-wide instance of it.
 *
 *  It becomes urgent the moment the third action ships: a player asked to GUARD someone, STRIKE someone, or
 *  who is themselves struck, needs to know who is standing on their arc first.
 *
 *  ⛔ SPOILER DISCIPLINE IS INHERITED, NOT RE-DECIDED. This composes `worldArcsPublic`, which already
 *  withholds each arc's sealed `truth` and surfaces only its `publicFace`. Nothing here reaches past that
 *  line — it adds PEOPLE to a public surface, and every name it carries has already been broadcast as news.
 *
 *  `known` marks whoever the player has actually met, so the UI can tell "someone you know is in this" from
 *  "a name you have heard", which is the difference between a fact and a hook.
 *
 *  Pure. Reads world state, writes nothing. */
/** The attention ladder, once: "aware of" < "attending to" < "focused on" < "consumed by" (Erik's structure, Aevi's words). */
export function attentionWord(weight) {
  const w = Number(weight) || 1;
  return w >= 4 ? "consumed by" : w >= 3 ? "focused on" : w >= 2 ? "attending to" : "aware of";
}

export function arcPeopleView(character, content = {}, { profile = null } = {}) {
  const ws = character?.worldState || {};
  const roster = worldRoster(ws, content);
  const byId = new Map(roster.map(f => [f.id, f]));
  const nameOf = (id) => byId.get(id)?.name || id || "someone";
  const knows = (id) => !!(character?.npcRegistry?.[id] || character?.codex?.topics?.[id]);
  const who = (id) => ({ id, name: nameOf(id), known: knows(id), ...(withYou?.has(id) ? { withYou: withYou.get(id) } : {}) });

  // "Show the state, not the machine" (Aevi). A push is a float; a reader wants a WEIGHT, not 2.351351.
  // ⚠️ BANDED AGAINST THE CAP, not against absolute numbers. Pushes ACCUMULATE toward `EPIC_PUSH_CAP`, so
  // fixed thresholds put the entire valley in the top band within a season and the word stops meaning
  // anything — which is exactly what a first pass of this did: every figure read "leaning hard".
  // ⛔ DO NOT BAND THE PUSH. `push` is a SATURATED CUMULATIVE total — it climbs to `EPIC_PUSH_CAP` and
  // stops, so within a world-year every figure on an arc holds exactly the same number. I tried an absolute
  // scale, then a cap-relative one, then one ranked against the strongest mover, and read the rendered page
  // each time: all three printed the identical phrase beside every single name. A word that applies to
  // everyone is not a word, and no amount of rescaling fixes a value that has no variance left.
  //
  // What DOES differ, and is authored rather than derived, is how much the figure CARES: `arcAffinity.weight`
  // is Aevi's statement of what this arc is to this person. That is the honest thing to print beside a name.
  // ⛔ ERIK 2026-09-16, reading the world tab: "this 'close to the bone' type wording doesn't really work."
  // ⚠️ HE IS RIGHT AND THE PROBLEM IS THE IDIOM, NOT THE BAND. "Close to the bone" means UNCOMFORTABLY NEAR A
  // PAINFUL TRUTH — it is what you say about a joke that landed too near someone's grief. It does not mean
  // "cares deeply", which is what this band is for. ⛑ AND IT BROKE THE PARALLEL: the other two are noun
  // phrases naming what the arc IS to a person — "a stake in it", "their life's work" — and the middle one was
  // an adjectival idiom about how it FEELS to a listener. Three rungs of one ladder now read as one ladder:
  //     aware of it  <  attending to it  <  focused on it  <  consumed by it
  // ⛑ ERIK 2026-09-16, ON THE SECOND ATTEMPT: "the arc idioms are supposed to be descriptors of how invested
  // they are in the arc. Saying 'Silas — a stake in it' reads clunky. Calling it a personal matter is worse.
  // Perhaps we structure it simply and say something like Silas' Attention Level — aware/attending/focused/
  // consumed." ⛔ HE IS RIGHT AND MY FIRST FIX WAS THE SAME MISTAKE IN A NEW COAT: both my ladders were
  // FIGURES OF SPEECH about the arc, and what the column actually wants is ONE SCALE with one dimension —
  // how much of this person is pointed at it. An attention ladder reads the same beside every name, which a
  // metaphor never does, and it grades cleanly: aware < attending < focused < consumed.
  // ⚠️ AND IT MATTERS MORE THAN ONE PHRASE USUALLY WOULD, because the panel prints this beside every name in
  // every arc — Erik's screen showed it six times in one block. A word that reads oddly once reads badly six
  // times in a column.
  const careBand = (f, arcId) => `${attentionWord(affinitiesOf(f).find(c => c.arcId === arcId)?.weight)} it`;
  // ⛔ SNG-597 §3: someone travelling with the player is marked on this tab, so a line about them reads as a person you know
  const withYou = new Map(boundFigures(character, { content, roster }).map(b => [b.figureId, b.companionName]));

  return worldArcsPublic(content, character, { profile }).map(arc => {
    const raw = Object.entries(ws.epicArcPushes || {})
      .filter(([, r]) => r?.arcId === arc.arcId && Number(r.push))
      .map(([id, r]) => ({ ...who(id), push: Number(r.push), dir: Number(r.push) > 0 ? 1 : -1 }))
      .sort((a, b) => Math.abs(b.push) - Math.abs(a.push));
    const movers = raw.map(m => ({ ...m, lean: careBand(byId.get(m.id), arc.arcId) }));
    const onArc = (list) => (Array.isArray(list) ? list : []).filter(e => e?.arcId === arc.arcId);
    return {
      ...arc,
      movers,
      forIt: movers.filter(m => m.dir > 0),
      againstIt: movers.filter(m => m.dir < 0),
      contest: ws.arcContests?.[arc.arcId] || null,
      vacancy: ws.arcVacancies?.[arc.arcId] || 0,
      casualties: onArc(ws.arcCasualties).map(c => ({ winner: who(c.winner), loser: who(c.loser), kind: c.kind })),
      // ⛔ CCODE-370 — Erik: "show the striker but in () you could add (escaped undetected) or something." The tab is the player's own
      // intelligence (Aevi); the NEWS is what people say, and it stays unsigned (CCODE-366). So the tab names who it was, and says
      // the valley does not know.
      strikes: onArc(ws.arcStrikes).map(s => ({ target: who(s.target), sender: who(s.sender), unseen: s.trace === "none", outcome: s.outcome, guard: s.guard ? who(s.guard) : null })),
      births: onArc(ws.arcBirths).map(b => ({ ...b, name: nameOf(b.id) })),
      retrievals: onArc(ws.arcRetrievals).map(r => ({ dead: who(r.deadId), by: who(r.byId), outcome: r.outcome, sealed: !!r.sealed })),
    };
  });
}

/** SNG-276 — the world-level facts that belong to no single arc: who came back, who is not going home, and
 *  what people did with their own time. Kept separate because attaching them to an arc would be a lie. */
export function worldPeopleFooter(character, content = {}) {
  const ws = character?.worldState || {};
  const roster = worldRoster(ws, content);
  const companions = new Map(boundFigures(character, { content, roster }).map(b => [b.figureId, b.companionName]));
  const byId = new Map(roster.map(f => [f.id, f]));
  const nameOf = (id) => byId.get(id)?.name || id || "someone";
  return {
    neglected: (ws.neglectedLives || []).map(n => ({ id: n.id, name: n.name || nameOf(n.id) })),
    living: (ws.personalBeats || []).map(b => ({ id: b.id, name: b.name || nameOf(b.id), pursuit: b.pursuit })),
    // ⛔ SNG-597 §3: a companion who wants someone back is not "trying to reach" them from the far side of the valley — they are
    // at your side, wanting it; the tab says so, by the name you know them by.
    wanted: (ws.retrievalWanted || []).map(w => ({ dead: w.deadName || nameOf(w.deadId), by: w.byName || nameOf(w.byId), depth: w.depth, waiting: !!w.waiting,
      ...(companions.has(w.byId) ? { withYou: companions.get(w.byId) } : {}) })),
    // ⛔ SNG-383 — THE SYMMETRIC HALF OF `wanted`, AND THE FIRST READER `returnedFromDeath` HAS EVER
    // HAD. `resolveRetrieval` has written it since SNG-209 §4 — { day, changed } — and nothing has read
    // it: not the who-is card, not the GM, not this tab. `wanted` says who is being gone after; there was
    // no line anywhere for who CAME BACK, so the most dramatic thing the world can do happened once in a
    // news flash and was never referred to again. Erik met it exactly that way.
    //
    // ⚠️ IT MUST BE READ OFF `epicStatus`, NOT OFF `arcRetrievals`. The retrieval list is rewritten
    // every pass, so it can only ever say "this tick"; the stamp on the figure is the permanent fact.
    returned: Object.entries(ws.epicStatus || {})
      .filter(([, st]) => st?.returnedFromDeath)
      .map(([id, st]) => ({ id, name: nameOf(id), day: st.returnedFromDeath.day ?? null, changed: st.returnedFromDeath.changed || null })),
    coverage: ws.personalCoverage || null,
  };
}
/** SNG-203 §3: the shared world-arc progress surface as a GM block — the world's public state, so the GM can
 *  weave "the arcs are moving" into play without inventing it. Truth stays sealed (see worldArcsPublic). */
export function worldArcsForGM(content, character) {
  const arcs = worldArcsPublic(content, character);
  if (!arcs.length) return null;
  const soon = a => a.ahead?.step ? ` ▷ if the month runs on as it has, it ${a.ahead.step > 0 ? "moves on" : "is pushed back"} in ${a.ahead.days} day${a.ahead.days === 1 ? "" : "s"}; what people do before then can still change that` : "";   // CCODE-1139
  const mark = a => a.contested ? " ⚔ CONTESTED (pushed both ways)" : a.direction === "advanced" ? " ⤴ ADVANCED on the shared clock" : a.direction === "receded" ? " ⤵ RECEDED — pushed back on the shared clock" : "";
  const lines = arcs.map(a => `- ${a.name} — ${a.stageName} (stage ${a.stageNum}/${a.total})${mark(a)}${soon(a)}: ${a.publicFace}`);
  return `THE WORLD'S GREATER ARCS — the shared, public state of the valley (every traveler knows this much; the arcs' hidden direction is yours alone to know). Reference them as the weather of the wider world; when one has ADVANCED, RECEDED, or is CONTESTED, the change is felt everywhere — an arc pulled backward is as real as one pushed forward:\n${lines.join("\n")}`;
}

/** Region view for the GM: content events overlaid with this campaign's stages. */
export function buildRegionView(content, character) {
  const ws = character?.worldState;
  // CCODE-95: `content.region` was read UNGUARDED, so a world with no region could not tick AT ALL — it threw
  // on the first day. Every other consumer in this codebase tolerates absent content (SNG-055/059: "absence
  // leaves the gates ungoverned, never breaks load"); this one did not, and it is on the world clock's path,
  // which is the worst place for the exception. Found by the dev world, which is a world with deliberately
  // little in it — exactly the case this guard is for.
  const region = content?.region || null;
  if (!region) return { activeEvents: [] };
  const activeEvents = (region.activeEvents || []).map(({ eventId, stage }) => ({
    eventId,
    stage: ws?.eventStages?.[eventId]?.stage ?? stage,
    // ⛔ CCODE-354: and whether it is over. Every reader of a stage number reads it from here.
    ...(ws?.eventStages?.[eventId]?.resolved ? { resolved: ws.eventStages[eventId].resolved } : {})
  }));
  return { ...region, activeEvents };
}

/** A location's spectrum as shifted by the world's drift (crisis pressure etc.). */
export function effectiveLocation(location, worldState) {
  const drift = worldState?.spectrumDrift;
  if (!drift || !Object.keys(drift).length) return location;
  const spectrum = { ...location.spectrum };
  for (const [ax, v] of Object.entries(drift)) {
    spectrum[ax] = Math.max(-1, Math.min(1, (spectrum[ax] || 0) + v));
  }
  return { ...location, spectrum };
}

/** Run the tick if days have passed. Mutates character.worldState (and deeds/npcs).
 *  evolveNpcs is injectable for tests; defaults to the AI pass. Never throws. */

/** SNG-366 — DELEGATED WORK MOVES ON WORLD DAYS. Erik ratified: character days are PLAYER-ADVANCED and
 *  therefore gameable — spam rest to fast-forward your steward, or refuse to rest to freeze the world.
 *
 *  ⛔ THE FIX IS SMALLER THAN ANYONE THOUGHT, AND AEVI FOUND WHY: `advanceAssignment()` has ALWAYS written
 *  `lastMovedWorldCount = worldCount()`. The stamp was there from the start; THE GATE NEVER READ IT. It
 *  gated on `elapsed >= 3` in character days, sitting under an `elapsed <= 0` early return that Silas has
 *  been parked on for 915 actions (clock day 14, lastTickDay 14). Three charges, zero advances, ever.
 *
 *  ⚠️ GATED PER-ASSIGNMENT, NOT PER-TICK. Each charge carries its own last-moved stamp, so one delegated
 *  last week and one delegated an hour ago do not advance together just because the tick happened to run.
 *
 *  ⚠️ SNG-191 §4 THE INVERSION still governs what this pass DOES: the world TURNS, it does not narrate.
 *  An outcome lands on STATE (progress/stall/problem/done); news is DERIVED from what moved and only when
 *  it bears on the work; personal colour rides on the person's statusNote, never a news slot.
 *
 *  ⚠️ AND ONLY THIS BLOCK IS LIFTED. The rest of the tick — events, drift, deed-spread — keeps its
 *  character-day cadence deliberately: repointing the whole tick at world time would change every one of
 *  those at once, on no evidence, which is the opposite of sim-before-tweak.
 */
const ASSIGN_INTERVAL_HOURS = 72;   // ~3 world days — the old semantic, on the clock that cannot be gamed

export async function advanceDelegatedWork({ character, content, advanceAssignments, currentDay, now = Date.now(), rng = Math.random }) {
  const ws = character?.worldState;
  if (!ws || !advanceAssignments) return { news: [], moved: 0 };
  const count = worldCount(now);
  const due = Object.values(ws.assignments || {})
    .filter(a => a.status !== "done")
    // ⛔ A MISSING STAMP MEANS "WE DO NOT KNOW", NOT "NEVER MOVE AGAIN". Defaulting to `count` made an
    // unstamped charge permanently un-due — a silent freeze, and precisely the shape this ticket exists
    // to remove. Falls back to the creation stamp, then to 0, which makes an unknown charge due NOW.
    .filter(a => count - (a.lastMovedWorldCount ?? a.stampedAtWorldCount ?? 0) >= ASSIGN_INTERVAL_HOURS);
  if (!due.length) return { news: [], moved: 0 };

  const news = [];
  try {
    const elapsedWorldDays = Math.floor((count - Math.min(...due.map(a => a.lastMovedWorldCount ?? a.stampedAtWorldCount ?? 0))) / 24);
    const result = await advanceAssignments({ character, content, assignments: due.slice(0, 6), elapsed: elapsedWorldDays, currentDay,
      worldCount: count, intervalHours: ASSIGN_INTERVAL_HOURS, rng });
    const statusUpdates = [];
    const moved = [];
    const bandNews = [];   // ⛔ CCODE-453: what a band's mission cost it, said after the charge's own line
    // ⛔ CCODE-428 — ONE STATUS LINE PER PERSON, the most telling of their charges this tick. Edvar Crane carries two of Silas's, and the
    // second line simply overwrote the first. What it cost outranks what the dice said; a pass that WROTE its own line (a model, a stub)
    // keeps it on top, as it always did.
    const noteFor = new Map();
    const NOTE_RANK = { problem: 4, done: 3, stall: 2, progress: 1 };
    const noteOnce = (npcId, text, rank) => { if (!npcId || !text) return; const cur = noteFor.get(npcId); if (!cur || rank > cur.rank) noteFor.set(npcId, { text, rank }); };
    for (const adv of (result?.advancements || []).slice(0, 6)) {
      const a = ws.assignments[adv?.assignmentId];
      if (!a) continue;
      // ⛔ CCODE-428: THE DICE ROLL ONCE PER INTERVAL AWAY, and each roll lands in order through the same door — a month away is several
      // steps of headway, not one. A pass that returns a single outcome (a stub, an older pass) is a sequence of one.
      const seq = Array.isArray(adv.sequence) && adv.sequence.length ? adv.sequence : [adv.outcome];
      for (const o of seq) advanceAssignment(a, o, count);
      const outcome = seq[seq.length - 1];
      // ✅ R37a: a finished charge is a completion on the person's record. ⛔ CCODE-877 (Erik's Ruling 5: "it should depend on what
      // they do") — AND EVERY STEP OF HEADWAY IS WORK DONE, paying its share: the errand's level against the person's own, by how well
      // each roll went (the job's score dials), over the steps that finish its kind. A standing charge, which the dice never finish (a
      // watch kept, the accounts run), shares by `standingStepsPerShare` — before this, 49 steps of it on Silas's save grew nobody.
      if (a.npcId && character?.npcRegistry?.[a.npcId]) {
        const n = character.npcRegistry[a.npcId];
        const cfg877 = content?.rules?.npcStanding || content?.rules?.resolution?.npcStanding || {};
        const scores877 = jobRules(content?.rules || {}).score || {};
        const degrees877 = Array.isArray(adv.degrees) ? adv.degrees : [];
        let score877 = 0;
        seq.forEach((o, i) => { if (o === "progress" || o === "done") score877 += Math.max(0, Number(scores877[degrees877[i]] ?? 1) || 0); });
        const steps877 = Math.max(1, Number(adv.steps) || Number(cfg877.standingStepsPerShare) || 5);
        const lvl877 = (() => { try { return levelOfPerson(character, a.npcId, { content, worldDay: absoluteWorldDay() }); } catch { return 0; } })();
        const whole877 = workWeight({ workLevel: Number(adv.level) || 0, personLevel: lvl877, score: 1, cfg: cfg877 });
        if (score877 > 0 || outcome === "done") creditWork(n, whole877 * score877 / steps877, { cfg: cfg877, count: outcome === "done" ? "completions" : null });
      }
      // ⛔ SNG-541 §2 — AND A `problem` COSTS SOMETHING NOW. Aevi measured that nothing consumed this status:
      // `advanceAssignment` set it and the only reader merely EXCLUDED those assignments from a count, so an
      // errand could go wrong and the world was exactly as it had been. ⚠️ "A 'problem' that only prints a line
      // is the theatre we keep catching" — and "THE OUTCOME MUST BE ABLE TO BE BAD OR NONE OF THIS IS A
      // DECISION."
      //
      // ⛑ THE COST LANDS ON WHAT THE PLAYER ALREADY TRACKS. `problemCost` is pure and returns the BILL; the
      // purse and the disposition store each have one door in, and they are paid through those doors here.
      let cost = null;
      if (outcome === "problem") {
        cost = problemCost(a);
        if (cost) {
          // ⚠️ STANDING IS THE ONE THAT LANDS MECHANICALLY TODAY. A lost stake, a hurt escort, a place that now
          // knows it is watched — those are the FICTION's to carry, and the GM is told through the status note
          // rather than having the engine invent an item transfer nobody authored.
          if (cost.standing && a.npcId && character?.npcRegistry?.[a.npcId]) {
            const n = character.npcRegistry[a.npcId];
            movedBecause(n, cost.standing, "the errand you sent them on went wrong");   // CCODE-838
          }
          noteOnce(a.npcId, cost.line, 5);
        }
      }
      // ⛔ CCODE-453 — A BAND ON A MISSION: home when it is done; in trouble it bleeds, and stays out
      if (a.bandId) bandNews.push(...bandMissionOutcome(character, a, outcome, { content }));
      if (a.kind === "recruit") bandNews.push(...recruitOutcome(character, a, seq, { askAlong }));   // CCODE-844: what finding people brought back
      moved.push({ a, outcome, note: adv.note, cost, rolled: !!adv.rolled });
      noteOnce(a.npcId, adv.note, adv.rolled ? (NOTE_RANK[outcome] || 1) : 6);
    }
    // ⛔ CATCH-UP NEEDS A DIGEST, AND AEVI IS RIGHT THAT IT MATTERS: a month away is ~10 intervals, and ten
    // separate progress notices would feel WORSE than the silence they replace — a wall of small news is
    // how a player learns to skip the news. One line when several moved; the full line when one did.
    // ⛑ AND A MISSION THAT WENT WRONG SAYS SO PLAINLY AND DOES NOT APOLOGISE (her §4.4). The cost line IS the
    // news for that charge — "what came back and what it cost, in that order, in one line".
    for (const m of moved) if (m.cost?.line) news.push(m.cost.line);
    const notable = moved.filter(m => m.outcome === "problem" || m.outcome === "done");
    if (moved.length > 2) {
      const parts = [];
      if (notable.some(m => m.outcome === "done")) parts.push(`${notable.filter(m => m.outcome === "done").map(m => m.a.npcName).join(", ")} finished`);
      if (notable.some(m => m.outcome === "problem")) parts.push(`${notable.filter(m => m.outcome === "problem").map(m => m.a.npcName).join(", ")} ran into trouble`);
      news.push(`Word catches up on the work you set in motion: ${moved.length} charges moved${parts.length ? ` — ${parts.join("; ")}` : ""}.`);
    } else {
      for (const m of moved) {
        // ⚠️ a rolled note restates the charge (it is the person's status line), so it is not appended to the news that already names it
        if (m.outcome === "problem") news.push(`${m.a.npcName} has hit trouble with ${m.a.charge}${m.note && !m.rolled ? ` — ${smartClamp(m.note, 200)}` : ""}.`);
        else if (m.outcome === "done") news.push(`${m.a.npcName} has finished ${m.a.charge}.`);
      }
    }
    news.push(...bandNews);
    for (const [npcId, n] of noteFor) statusUpdates.push({ op: "update", npcId, statusNote: smartClamp(n.text, 200) });
    if (statusUpdates.length) applyNpcUpdates(character, statusUpdates, { day: currentDay, worldDay: absoluteWorldDay(now) });   // CCODE-385: stamped
    // ⚠️ RETURN WHAT MOVED, NOT WHAT WAS WORTH SAYING. Inferring "did anything happen" from "was there
    // news" reads a QUIET SUCCESS as nothing happening — a plain `progress` prints no line by design.
    return { news: news.map(t => ({ text: t, section: "yours" })), moved: moved.length };
  } catch (err) { console.warn("[worldtick] assignment advancement skipped:", err.message); }
  return { news: news.map(t => ({ text: t, section: "yours" })), moved: 0 };
}


/** SNG-358 — HOLDINGS ADVANCE ON THEIR OWN PASS, and putting them anywhere else was a bug I made and
 *  caught within the hour: my first cut sat them INSIDE `advanceDelegatedWork`, behind its `!due.length`
 *  early return — so a holding only moved if an ASSIGNMENT happened to be due at the same moment.
 *
 *  ⛔ THAT IS THE EXACT SHAPE OF SNG-366, REINTRODUCED ONE FUNCTION OVER: a thing that should turn on its
 *  own clock, sitting behind an unrelated gate, silent and green. A holding with no delegated work beside
 *  it would have frozen forever.
 *
 *  ⚠️ Aevi's framing was right about the HOOK even where it was wrong about the record: "holdings are not
 *  a new subsystem so much as a new thing for an existing one to advance." Same world-time cadence as
 *  delegated work — a player-advanced clock is gameable — and the same four outcomes, so the narrator
 *  answers one question rather than two.
 */
/** SNG-364 — THE THREE SECTIONS. Erik: three sections, three existing sources. Nothing new is
 *  generated here; the digest simply stops being an undifferentiated list of everything that happened.
 *
 *  ⛔ SECTIONING WAS BLOCKED ON SNG-366 AND SNG-363, AND ERIK SAID WHY IN ADVANCE: "sectioning first
 *  shows an empty middle and a flooded third." He was exactly right about the mechanism — `yours` came
 *  from delegated work, which had never advanced for any character in play, and `elsewhere` came from
 *  cross-character events with no distance gate. A heading over nothing teaches a player the section is
 *  decoration; a heading over forty lines teaches them to skip it. Both land now, so it can be built.
 *
 *  ⚠️ THE SECTION IS ASSIGNED AT THE SOURCE, never inferred from the text. A classifier reading
 *  prose would put "Cassiel has finished the rebuild" under whichever heading its keywords matched today,
 *  and would drift silently the first time anyone rewrote a line. The pass that produced the news knows
 *  which of the three it is; nothing downstream has to guess. */
export const NEWS_SECTIONS = [
  { id: "world",     title: "The world turning" },
  { id: "yours",     title: "Your work while you were elsewhere" },
  { id: "elsewhere", title: "Word from elsewhere" },
];
const SECTION_IDS = new Set(NEWS_SECTIONS.map(s => s.id));

// SNG-400 §1 · SNG-431 §3 adds the clash trio: a fight the player can see and cannot open is the whole of
// "0 of 20 news items carry ids", and `winnerId`/`loserId`/`outcome` are what make one openable.
const NEWS_FACTS = ["home", "holdId", "holdName", "tellClose", "tellNear", "powerId", "kind", "victimId", "killerId", "winnerId", "loserId", "outcome", "figureId",
                    "abilityId", "locationId", "regionId", "arcId", "strike",
                    "eventId", "whoId", "placedBy", "communityId"];   // SNG-596: `strike` = quiet | crusade · CCODE-398: who/what it is about, and how it was placed

/** ⛔ CCODE-398 (Erik: "a revamp pass on the world news — give every kind of news its place") — WHERE A LINE HAPPENED, FROM WHAT IT
 *  ALREADY NAMES. ⚑ Measured across the 16 saves: 39 of 257 news items carry a place (15%), and the SAME 39 carry the only field the
 *  reader can use — so 85% of the world's news arrives from nowhere and nothing can say it is near.
 *
 *  ⚠️ IT DERIVES, IT NEVER GUESSES, AND IT VALIDATES WHAT IT DERIVED. A figure the line names has a home; an arc has no place of its own
 *  and is placed at the HINGE PERSON NEAREST THE PLAYER, because an arc is where the people it turns on are; an event has its region.
 *  ⛔ AND AN ID IS NOT A PLACE UNTIL THE CONTENT BAG AGREES: measured on the roster, 8 of 84 `homeLocation` values name no location that
 *  exists (`millbrook_south_lane`, `low_lamp_inn_valley` — grown records pointing at rooms nobody authored), and two figures carry a
 *  LOCATION id in a `region` field. A `locationId` the reader cannot resolve is worse than none: it reads as placed and marks nothing.
 *  ⛔ A PERSON'S HOME BEATS AN ARC'S HINGE: a line about somebody is where they are, not where the thing they care about is. Pure. */
export function newsPlaceOf(n, { figures = {}, arcs = [], npcs = {}, events = {}, locations = {}, here = null } = {}) {
  if (!n || typeof n !== "object") return null;
  if (n.locationId || n.regionId || n.communityId) return null;      // the writer's own place always wins: it was there, we are inferring
  const regions = new Set();
  for (const l of Object.values(locations || {})) { const r = l?.regionId || l?.region; if (r) regions.add(r); }
  const asPlace = (id) => {                                          // ⚠️ the bag decides what KIND of place an id is, never the field name
    if (!id || typeof id !== "string") return null;
    if (locations[id]) return { locationId: id };
    if (regions.has(id)) return { regionId: id };
    return null;
  };
  const placeOfFigure = (f) => asPlace(f?.homeLocation) || asPlace(f?.legend?.homeLocation) || asPlace(f?.regionId) || asPlace(f?.region);
  for (const key of ["figureId", "winnerId", "killerId", "victimId", "loserId", "whoId"]) {
    const p = n[key] ? placeOfFigure(figures[n[key]] || npcs[n[key]]) : null;
    if (p) return { ...p, placedBy: key };
  }
  if (n.arcId) {
    // ⛔ NOT `arc.regions` — MEASURED: all 6 greater arcs carry no region, no location and no place-bearing field of any kind, so the
    // branch that read one could never fire. What they DO carry is `hingeNpcs`, and 19 of 20 of those resolve to a real home.
    const arc = (arcs || []).find(a => a && (a.id === n.arcId || a.arcId === n.arcId));
    const homes = (arc?.hingeNpcs || [])
      .map(h => (typeof h === "string" ? h : h?.id || h?.npcId))
      .map(id => (id ? placeOfFigure(npcs[id] || figures[id]) : null))
      .filter(p => p && p.locationId);
    // ⚠️ `crossesRegions` on these arcs reads "all Reaches" / "every deep site": the thing is genuinely everywhere, so the useful truth
    // is the hinge the player would feel it through — the nearest one. With no position to measure, the arc's first hinge.
    const pick = (homes.length > 1 && here)
      ? homes.slice().sort((a, b) => (walkingDays(here, locations[a.locationId]) ?? 99) - (walkingDays(here, locations[b.locationId]) ?? 99))[0]
      : homes[0];
    if (pick) return { ...pick, placedBy: "arcHinge" };
  }
  if (n.eventId) {
    const p = asPlace(events?.[n.eventId]?.regionId);
    if (p) return { ...p, placedBy: "eventId" };
  }
  return null;
}

/** ⛔ CCODE-398 — WHAT THE STAMPER NEEDS TO PLACE A LINE, in one place. Seven tick passes stamp news and every one of them built this
 *  literal itself; the `locations` and `here` the derivation needs would have had to be added to seven call sites, and the one that got
 *  missed would have been the one that looked fine. ⚠️ `here` is the player's own place — the only reason the bag knows the player. */
export function placeBagOf(ws, character = {}, content = {}) {
  const locations = content.locations || {};
  return {
    figures: newsFiguresOf(ws, character, content),
    npcs: content.npcs || {},
    arcs: content.greaterArcs || [],
    events: content.events || {},
    locations,
    here: locations[character?.currentLocationId] || null,
  };
}

/** The lookup a tick pass hands the stamper: every figure it could be about, by id. Pure. */
export function newsFiguresOf(ws, character = {}, content = {}) {
  const by = {};
  for (const f of worldRoster(ws, content)) if (f?.id) by[f.id] = f;
  for (const [id, n] of Object.entries(character?.npcRegistry || {})) if (id && !by[id]) by[id] = n;
  for (const [id, n] of Object.entries(character?.generated?.npc || {})) if (id && !by[id]) by[id] = n;
  return by;
}

/** Normalise one raw news entry — string or object — into a stamped record. ⚠️ `world` is the
 *  fallback because it is the section that is never empty: an unrouted line lands where the player is
 *  already reading rather than under a heading that exists for one orphan. */
export function stampNews(n, { day = null, worldDay = null, section = "world", clamp = 600, place = null } = {}) {
  const text = typeof n === "string" ? n : String(n?.text ?? "");
  const sec = typeof n === "object" && n && SECTION_IDS.has(n.section) ? n.section : section;
  const rec = { day, worldDay: (typeof n === "object" && n && n.worldDay != null) ? n.worldDay : worldDay,
    text: smartClamp(text, clamp), tier: (typeof n === "object" && n && n.tier) || "event", section: sec };
  if (typeof n === "object" && n && n.impactsLocal) rec.impactsLocal = true;
  // ⛔ SNG-400 §1 — THE FACTS WERE LOST HERE. Aevi, on a real death from a live save: "No victimId. No
  // killerId. No locationId. A sentence, and a tier. The engine knew all three when it wrote that
  // sentence and kept none of them." Every news line in the game funnels through this builder, and it
  // kept five fields and dropped everything else — so structuring the death sites upstream would have
  // achieved exactly nothing on its own. Carried only when PRESENT: every existing caller is untouched.
  if (typeof n === "object" && n) for (const f of NEWS_FACTS) if (n[f] != null) rec[f] = n[f];
  // ⛔ CCODE-398: and if the writer knew WHO or WHAT but not WHERE, the record it named says where. Only a real record answers.
  if (place) { const p = newsPlaceOf(rec, place); if (p) Object.assign(rec, p); }
  return rec;
}

/** SNG-400 §1: one shaping for a clash line, used by all three sites that emit them. A line arrives as a
 *  bare string (the ordinary outcomes) or as an object carrying who/whom (a death); both land as a proper
 *  news item, and a death keeps its ids. ⚠️ Without this each site wrapped `{ text: line }` — which turns
 *  an object INTO the string "[object Object]" the instant one is passed through it. */
export function clashNewsItem(line, { worldDay = null, arcId = null, regionId = null, strike = null, text = null, unseen = false } = {}) {
  const base = typeof line === "string" ? { text: line } : { ...line };
  // ⛔ CCODE-366: a strike nobody saw carries no name — not in its words, and not in its ids either, or the battle picture, the
  // news link and the dormancy wake ("named in something that happened") would each say who it was.
  if (unseen) { delete base.winnerId; delete base.killerId; }
  // SNG-596: a strike keeps the fight's own item — ids, place, power — and says what it was: its line, and which kind of strike.
  return { ...base, ...(text ? { text } : {}), worldDay, tier: "event", ...(arcId ? { arcId } : {}), ...(regionId ? { regionId } : {}),
    ...(strike ? { strike } : {}) };
}

/** ⛔ SNG-356 — THE PRESENCE MILESTONES REACH THE DRIFT HERE, or they are three authored sentences with
 *  nothing behind them. `ladder` is the sub-attribute ladder from the rules bag; absent, every holding
 *  drifts exactly as it did before, which is the correct behaviour for a caller that has not been
 *  updated rather than a silent loss of the milestone. */
export function advanceHoldings({ character, now = Date.now(), ladder = null, content = null, rng = Math.random, roadRoutes = null }) {
  const holdEffects = ladder ? milestoneEffects(ladder, character).live : null;
  const news = [];
  // ✅ B6b (SPEC_mobile_holdings): A VOYAGE ARRIVES ON WORLD TIME, on the pass that already moves holdings — so a ship sent out
  // without the player comes in while they are elsewhere, and a `willed` carriage whose bearer has had enough LEAVES, taking the
  // place with it. ⚠️ Said as news, because a holding that moved and said nothing is a state change nobody can see.
  {
    const vt = voyageTick(character, { worldDay: absoluteWorldDay(now), npcs: character?.npcRegistry || {}, cfg: content?.rules?.economy?.carriage || null });
    for (const n of vt.notes) news.push(stampNews(n, { day: readClock(character.clock).day, worldDay: absoluteWorldDay(now), section: "holdings", clamp: 200 }));
  }
  // ⛔ DESIGN_celebrations §5.2 — WHERE THE PLAYER IS TOLD. Erik ruled BOTH surfaces and gave them
  // different jobs: the character sheet is where the player goes LOOKING, and the world-tick news —
  // beside "Cassiel Ord made progress on the Raven's Home" — is where they are TOLD.
  //
  // ⚠️ ONCE, EVER, AND THAT IS THE WHOLE REASON `announced` EXISTS. §3: anything that fires more than
  // once for the same subject is a bug that feels like nagging, and a tick runs on world time — an offer
  // re-announced every tick would become the loudest thing in the game.
  //
  // ⛔ AND IT IS NOT A CELEBRATION. §5: "The OFFER is not a celebration. It is a question." The beat that
  // marks the player's decision is ✦ A PLACE IS YOURS ✦, and it fires on the ACCEPTANCE, not here.
  const unannounced = (character?.holdingOffers || []).filter(o => o && !o.announced);
  if (unannounced.length) {
    const n = unannounced.length;
    news.push(n === 1
      ? `Work goes on in your name at a place that is not written down as yours. Your holdings can settle it.`
      : `Work goes on in your name at ${n} places that are not written down as yours. Your holdings can settle it.`);
    for (const o of unannounced) o.announced = true;
  }
  // ⛔ SPEC_holding_release_transfer §4 — a release or a transfer is NEWS, said once, beside the delegated work.
  for (const t of takeHoldingEvents(character)) news.push(t);
  // ⛔ A DEPARTED STEWARD LEAVES THE POST UNKEPT, and this is the line that makes SNG-355 cost something.
  // Departure stopped being a deletion there precisely so it could be OBSERVED here: a castellan who turns
  // back toward the March does not silently keep running your station from the road.
  for (const h of unstewardedHoldings(character, activeCompany(character).map(m => m.npcId), { registry: character?.npcRegistry || {}, company: character?.company || [] })) {
    news.push(`${h.name || h.id} has lost its keeper.`);
    h.steward = null;
  }
  let moved = 0;
  const count = worldCount(now);
  // ⛔ SNG-659 §1 (AEVI) — ONE KIT BAG FOR EVERY UNATTENDED FIGHT. `kitFor` draws the three-domain kit Erik
  // ruled for on 2026-09-11, and it is the SAME draw `battleSkillsFor` fights a duel with. ⚠️ Assembled here,
  // once, because `battle_turn.js`'s own comment records what a caller that skips it costs: "THE DOMAIN DRAW
  // HAS NEVER RUN IN PLAY … so a person's kit was whatever `craftsOf` found on their sheet, and the 41 people
  // carrying no abilities fell straight through to threat synthesis." The raid was that caller's twin.
  const kitDeps659 = {
    catalog: content?.abilities || {},
    domainAccess, traditionIndex: content?.traditionIndex || null,
    tierBands: content?.rules?.leveling?.tierUnlockBands || null,
  };
  for (const h of character?.holdings || []) {
    if (count - (h.lastMovedWorldCount ?? 0) < ASSIGN_INTERVAL_HOURS) continue;
    const before = h.condition;
    // ⚠️ AN UNKEPT HOLDING DRIFTS. That is what makes it a claim on your attention rather than scenery,
    // and what makes a steward's departure (SNG-355) cost something.
    // ⛔ TIME ALONE SLIPS SLOWLY. This slipped an unkept hold a rung on EVERY pass while a kept one took
    // four to climb — a place fell four times faster than it rose, and Erik felt it as "too fast". The
    // neglect slip now runs the same counter shape the climb does: `passesPerSlip` (10 ≈ 30 days).
    // ⚑ An EVENT — a raid that takes goods — still slips at once, in `resolveRaid`; that is the difference.
    let outcome = "stall", why = null;
    if (!h.steward) {
      const per = Math.max(1, Number(content?.rules?.economy?.holdStore?.growth?.passesPerSlip) || 10);
      h.neglectPasses = (Number(h.neglectPasses) || 0) + 1;
      if (h.neglectPasses >= per) { outcome = "problem"; why = `nobody kept it for ${per} passes`; h.neglectPasses = 0; }
    } else if (h.neglectPasses) delete h.neglectPasses;
    advanceHolding(h, outcome, count, why, holdEffects);
    const line = holdingNews(h, before, holdEffects);
    if (line) news.push(line);
    // ✅ R37a: A CONDITION STEP ON A HOLD THEY KEEP — on the keeper's record, at the authored step dial (CCODE-877: through the one door).
    if (h.steward && CONDITIONS.indexOf(h.condition) > CONDITIONS.indexOf(before) && character?.npcRegistry?.[h.steward]) {
      const cfg877 = content?.rules?.npcStanding || content?.rules?.resolution?.npcStanding || {};
      creditWork(character.npcRegistry[h.steward], workWeight({ per: cfg877.levelPerConditionStep, cfg: cfg877 }), { cfg: cfg877, count: "conditionSteps" });
    }
    // ✅ Q8 (SPEC_hold_store): the store runs itself on the tick — yield by condition, upkeep from the purse, a full
    // store a target. Needs the economy dials and the place; a caller without content sees the tick it saw before.
    // ✅ ERIK 2026-09-12: a hull under way answers with the nearest place to the point she has reached, so the danger she is under,
    // the region beneath her and her ground are all where she IS — not where she left. A holding at anchor answers with its own place.
    // ⛑ SNG-679 H2: `routes` rides in, so the point this raid is decided from is the point a map would draw
    // her at. Aevi's instruction was that the lerp be replaced INSIDE `voyagePosition` for exactly this.
    const whereNow = whereaboutsOf(h, { worldDay: (() => { try { return absoluteWorldDay(); } catch { return null; } })(), locations: content?.locations || {}, routes: roadRoutes });
    const loc = content?.locations?.[whereNow.locationId] || null;
    // ✅ Q18: a KEPT hold climbs on its own, one rung per passesPerClimb, to the ceiling its keeper's tier allows.
    const holdCfg = content?.rules?.economy?.holdStore ? { ...content.rules.economy.holdStore, features: content.rules.economy.holdFeatures || null } : null;
    const grew = growHolding(character, h, { cfg: holdCfg, npcs: content?.npcs || {}, npcCfg: content?.rules?.npcStanding || {},
      worldCount: count, day: (() => { try { return absoluteWorldDay(); } catch { return null; } })(), nameOf: (id) => character?.npcRegistry?.[id]?.name || content?.npcs?.[id]?.name || id });
    // ⛔ CCODE-877 — AND THE CLIMB ITSELF. A kept hold climbs here, in `growHolding` (Q18), never in `advanceHolding` above (a steward's
    // pass is a stall), so R37a's stamp never once credited a keeper: five thriving holds on Silas's save, 0 steps between their keepers.
    // A climb has no level of its own to weigh against the keeper, so it pays the authored step dial, as R37a set it.
    if (grew && h.steward && character?.npcRegistry?.[h.steward]) {
      const cfg877 = content?.rules?.npcStanding || content?.rules?.resolution?.npcStanding || {};
      creditWork(character.npcRegistry[h.steward], workWeight({ per: cfg877.levelPerConditionStep, cfg: cfg877 }), { cfg: cfg877, count: "conditionSteps" });
    }
    const st = tickStore(character, h, { cfg: holdCfg, economy: content?.rules?.economy || null,
      // ✅ SNG-665: the runs draw their units out of this pass's product, before the keeper sells any of it.
      // Handed in because `holdings.js` cannot import `caravan.js` without a cycle, and this is where both meet.
      divert: divertToRuns, locations: content?.locations || {}, powers: content?.powers || [], rules: content?.rules || null, npcCfg: content?.rules?.npcStanding || {}, locations: content?.locations || {}, rules: content?.rules || {},
      kitDeps: kitDeps659,   // ⛔ SNG-659 §1: a raid that cannot draw a defender's kit fights them as bodies   // ⛔ CCODE-504: the watch ROLLS, and its dials are in rules.death.watch   // v2 §1: the keeper's tier joins the raid product and sets the floor; runner fees read the gate nearby
      // ⛔ SNG-634 C2 — AND WHO IS STANDING HERE MOVES IT. The signed sum of the `dangerLift` of every power
      // whose `reach` covers this place, which mechanises Erik's 2026-07-19 ruling: clearing them lowers it.
      // ⚠️ ADDED TO THE ARITHMETIC THAT WAS ALREADY HERE, deliberately NOT routed through `dangerOf`: that
      // helper floors a MISSING `dangerLevel` to 1 (SNG-225 §4b, so an encounter pool is not starved), and
      // this line's `|| 0` is what keeps a hold at a place with no authored danger from being raided at all.
      // Swapping it in would have quietly started raiding those holds — a behaviour change with nothing
      // asking for it, hidden inside a feature that reads as unrelated.
      regionId: loc?.regionId || null,
      dangerLevel: Math.max(0, (Number(loc?.dangerLevel) || 0) + dangerLiftAt(loc?.id, { content, character }) - workMods(h).dangerEase),   // ⛔ CCODE-450: a hunted place is safer
      // ⛔ SNG-634 C1 — WHOSE RAID. Null at every place with nobody standing on it, which is the common case
      // and the one that must go on playing exactly as it did.
      power: raiderPowerAt(loc?.id, { content, character }),
      powers: content?.powers || [],   // ✅ SNG-663 §2d: the market's stall fee, read off the power that holds it

      meleeCfg: bandDialsOf(content),   // ⛑ the ONE builder — a raiding power bleeds on the same dials a band does
      rng, day: (() => { try { return absoluteWorldDay(); } catch { return null; } })(),
      density: holdingGround(h, { locations: content?.locations || {}, substrate: content?.substrateModel || null }),
      people: { ...(content?.npcs || {}), ...(character?.npcRegistry || {}) },
      // ✅ R46b: pilgrims come for the MEANING of the place, the hold's own aura included
      meaning: loc ? (meaningDensity(loc, { data: content?.substrateModel || null,
        present: peoplePresentAt(loc.id, { registry: character?.npcRegistry || {}, npcs: content?.npcs || {} }),
        aura: holdingMeaningAura(character, loc.id, holdCfg) }) || 0) : 0 });
    if (st && grew) st.grew = grew;
    { const told = storeNews(h, st); for (const t of told) news.push(told.book?.has(t) ? { text: t, section: "yours", home: "hold", holdId: h.id, holdName: h.name || h.id } : t); }   // CCODE-1140: its ordinary trade goes in its book
    // ⛔ SNG-641 §1 (C13, CORRECTED) — A RAID THAT FINISHED A POWER IS A DEED AGAINST WHATEVER IT WAS CARRYING.
    // Erik's R40b.2 has a Sovereign's supply DERIVED from its arc's stage, so there is no counter to lower: the
    // deed pushes the stage BACK and the supply follows. ⛑ This is the only reachable "broken" the game has —
    // `breakPower` itself has no caller at all — and the world tick is where it belongs, because the raid resolver
    // has no arcs and `content` does.
    // ⚠️ AND IT IS LIVE, NOT WAITING. FOUR powers already carry `feedsGM`, authored: the Blaze Unshadowed (Lucifer),
    // the Custody of the Vacated and the Long Choir (the Unbodied), and the Hollow Court (the Hollow King). Aevi's
    // staged change set names a DIFFERENT four — I checked the change set, called it the world, and nearly shipped a
    // comment saying no power feeds anybody.
    if (st?.raid?.power?.broken && st.raid.power.id) {
      const brokenPower = Object.values(content?.powers || {}).find(p => p?.id === st.raid.power.id) || null;
      const pushes = brokenPower ? deedAgainstSupply(character, brokenPower, { kind: "broken",
        npcs: content?.npcs || {}, day: (() => { try { return absoluteWorldDay(); } catch { return null; } })(),
        cfg: content?.rules?.arcResponse?.supplyDeedPush || null }) : [];
      const line = supplyDeedLine(pushes, brokenPower, { kind: "broken" });
      if (line) news.push({ text: line, section: "world", powerId: brokenPower.id });
    }
    // ⛔ CCODE-445 — THE FORGE WORKS THE ORDER, from what the store has left after the pass; a stall is said once
    const made = tickArmory(h, { cfg: holdCfg, armory: content?.rules?.economy?.armory || null });
    if (made?.said) news.push(made.said);
    // ⛔ CCODE-450 — STANDING WORK: the pass's wage first (Erik: "if soldiers are working or active on a job they get paid" — a hand's wage a
    // head, in the money of the hold's place), then each worker's days are rolled on the Jobs tab's dice, and what banked pays what lasts.
    // ⚠️ Unpaid, nobody works the pass, and that is said.
    const atWork = workersAt(h);
    if (atWork.length) {
      const wT = workTable(content?.rules?.holdWork || null);
      const heads = atWork.reduce((a, [, id]) => a + Math.max(1, workHeads(character, id)), 0);
      const wage = heads * (Number(holdCfg?.growth?.wagePerHand) || 0);
      const paid = wage > 0 ? payAt(character, wage, loc?.regionId || null, content?.rules?.economy || null, { worldState: character.worldState }) : { ok: true };
      if (!paid.ok) news.push(`Nobody at work at ${h.name || "your hold"} was paid this pass, so nobody worked — ${paid.why || "the purse could not cover it"}.`);
      else {
        const wctx = { content, worldDay: (() => { try { return absoluteWorldDay(); } catch { return null; } })(), fnIndex: buildFunctionIndex(content?.functionVocabulary || {}) };
        const memo = new Map();
        const craftsOf = (id) => { if (!memo.has(id)) memo.set(id, workCraftsOf(character, id, wctx)); return memo.get(id); };
        const w = tickWork(character, h, { goodDayOf: (id, kind) => workDayChance(craftsOf(id), kind, wT), headsOf: (id) => workHeads(character, id), rng, table: wT });
        for (let i = 0; i < w.mend; i++) advanceHolding(h, "progress", count, "mended by the people at work there");
        for (const line of w.said) news.push(line);
        if (wage > 0 && paid.ok) h.history = [...(h.history || []), { at: count, from: h.condition, to: h.condition, note: `paid ${saidPaid(paid)} to ${heads} at work` }].slice(-12);
      }
    }
    moved++;
  }
  // ⛔ CCODE-435 (SNG-627 `housing`): hands with no home hold sleep in your barracks, or are quartered at a cost — once a pass, its own counter
  for (const line of chargeQuartering(character, { cfg: content?.rules?.economy?.holdStore ? { ...content.rules.economy.holdStore, features: content.rules.economy.holdFeatures || null } : null,
    martial: content?.rules?.martial || {}, worldCount: count,
    regionId: content?.locations?.[character?.currentLocationId]?.regionId || null, economy: content?.rules?.economy || null })) news.push(line);   // CCODE-437
  // ⚑ SPEC_world_guesses — THE RECORD MAY BE MISSING SOMETHING THE FICTION ALREADY SAID. Offered, never
  // written; at most one per hold per pass; a No is remembered.
  for (const o of queueFeatureOffers(character, { locations: content?.locations || {},
    cfg: content?.rules?.economy?.holdStore ? { ...content.rules.economy.holdStore, features: content.rules.economy.holdFeatures || null } : null,
    worldCount: count })) {
    news.push(`${o.holdingName} reads as if it has ${o.kind === "sentries" ? "sentries" : "a " + o.kind} — the record does not say so. See Holdings.`);
  }
  // ⚑ R49 — AND THE CARAVANS ON THE ROAD, on the same cadence and for the same reason: a caravan is worth
  // having rather than a trip you take precisely because it runs while you are not looking. ⛔ It can be
  // robbed and its carriers can die (Erik 2026-09-06), so it produces news the way a raid does.
  // ✅ SNG-663 §1 (ERIK: "Yes.") — AND A CLAIMANT WHOSE ARC HAS ENDED FINISHES. The arc clock is this module's, so
  // the reader is handed it rather than reaching for it: `arcStageNow` is the same number the world map and the GM
  // block read, and `stages.length` is the arc's own last rung.
  // ⛑ ONE PROMOTION PER SEAT, EVER, and one line of news per claim — `applySeatClaims` is idempotent across ticks,
  // which matters here more than anywhere: this runs every pass forever.
  try {
    const seatsDoc = content?.sovereignSeats || null;
    // ⛔ CCODE-1139: with the one engine an arc's last stage is the whole world's, so who takes a throne by it is the engine's to say, once (its build (b)), never each game's by its own
    // offstage figures. A seat already taken still reads from the shared file.
    if (seatsDoc && !engineOn(content?.rules)) {
      const npcsAll = { ...(content?.npcs || {}), ...(character?.npcRegistry || {}) };
      const claims = seatClaims(character, { seats: seatsDoc, npcs: npcsAll,
        stageOf: (arcId) => arcStageNow(content, character, arcId),
        totalOf: (arcId) => (findGreaterArc(content, arcId)?.stages || []).length });
      for (const line of applySeatClaims(character, claims, { day: (() => { try { return absoluteWorldDay(); } catch { return null; } })() })) news.push({ text: line, section: "world" });   // CCODE-794 (P48): somebody finishing their own arc is the world's news, not the character's work
    }
  } catch (err) { console.warn("[seats] a finish was not read:", err.message); }   // prose-cap-ok: a console diagnostic

  // ✅ SNG-663 §2c — AND THE ARCH ANSWERS WHOEVER IS HOLDING IT. Stigma drifts down a step a season while a gate is
  // held, and a keeper comes at a rising rung; letting the gate go stops both, which is why `gatesHeld` is the only
  // input. ⚠️ On day one this does nothing at all: nobody in any save holds a Lattice gate, and the two players whose
  // holdings stand at `gen-the-made-gate` are exempt because it was MADE rather than inherited.
  try {
    const gh = gateHoldPass(character, { content, rules: content?.rules || null,
      day: (() => { try { return absoluteWorldDay(); } catch { return null; } })() });
    for (const line of gh.news) news.push(line);
    // ⛑ A KEEPER IS STAGED, NOT ROLLED. Aevi authored all four `random: false` — one comes for whoever holds a gate and
    // for nobody else — so it is put where the player will meet it rather than dropped into the encounter pool.
    if (gh.keepers.length) {
      const ws = character.worldState || (character.worldState = {});
      ws.gateKeepers = [...(Array.isArray(ws.gateKeepers) ? ws.gateKeepers : []), ...gh.keepers.map(k => ({
        at: k.at, placeName: k.name, creatureId: k.creatureId, tier: k.tier, rung: k.rung,
        day: (() => { try { return absoluteWorldDay(); } catch { return null; } })(), met: false,
      }))].slice(-8);
    }
  } catch (err) { console.warn("[gatehold] the arch was not answered:", err.message); }   // prose-cap-ok: a console diagnostic

  // ✅ SNG-654 A — AND THE STANDING RUNS SEND THE NEXT LOAD. ⛑ BEFORE `tickCaravans`, so a departure that happens
  // today is on the road today rather than sitting at the hold for a pass; and it sends nothing while a cart of that
  // hold's is out, because there is one crew and they are walking.
  for (const ev of runStandingRoutes(character, { locations: content?.locations || {},
    cfg: content?.rules?.economy?.holdStore || null,
    // ✅ SNG-665 — the allocator reads what a unit fetches HERE and what this market charges for the stall, so it needs
    // the economy, the powers and the rules. Without them the upkeep reserve reads zero and Erik's toggle silently does
    // nothing — the four-doors defect, one argument wide.
    economy: content?.rules?.economy || null, powers: content?.powers || [], rules: content?.rules || null,
    day: (() => { try { return absoluteWorldDay(); } catch { return null; } })(),
    people: { ...(content?.npcs || {}), ...(character?.npcRegistry || {}) } })) {
    if (ev?.note) news.push(ev.note);
  }
  for (const ev of tickCaravans(character, { day: (() => { try { return absoluteWorldDay(); } catch { return null; } })(),
    locations: content?.locations || {}, economy: content?.rules?.economy || null,
    cfg: content?.rules?.economy?.holdStore || null, rng,
    people: { ...(content?.npcs || {}), ...(character?.npcRegistry || {}) },
    kitDeps: kitDeps659,   // ⛔ SNG-659 §1: Aevi's §1a names this caller by line number
    meleeCfg: { ...(content?.rules?.melee || {}), ...(content?.rules?.martial || {}) } })) {
    if (ev?.note) news.push(ev.note);   // ⚑ the event's OWN note — reaching for the caravan's latest duplicated arrivals
  }
  return { news: news.map(t => typeof t === "string" ? { text: t, section: "yours" } : t), moved };
}

/** ⛔ CCODE-1148 (Erik, 12-18: "each player's clock was intentionally free of the world clock... I don't want the world spinning by while someone is talking to an npc") — A REGION'S CRISIS IS THE WORLD'S, so it keeps
 *  REAL days. It was counted in the character's own story days and shared with everybody, so one player telling a month, or crossing the map in ten minutes, made it worse for the whole valley. `sinceWorldDay` is its
 *  clock now (`sinceDay` stays on old records and is read by nothing here). Returns the news of it; changes `worldState`. */
export function regionCrises(character, { content = {}, worldDay = null } = {}) {
  const ws = character.worldState, news = [], wdNow354 = worldDay ?? (() => { try { return absoluteWorldDay(); } catch { return null; } })(); if (!ws || wdNow354 == null) return news;
  ws.eventStages = ws.eventStages || {}; ws.spectrumDrift = ws.spectrumDrift || {};
  const clampDrift = v => Math.max(-0.5, Math.min(0.5, v));

  // 1. event advancement — and SNG-191 §4.2: a crisis RESPONDS to the delegated work. Ignoring a
  //    crisis worsens it (this always worked); the missing half is that DOING something measurably
  //    helps, and the mechanism is a charge set against it. A crisis nothing can affect is theatre.
  // ⚠️ 2026-09-05: OPTIONAL, like every other content read in this function. A world with no active events is legitimate —
  // a fresh save, a pack that authors none, a test of one other pass — and this line crashed the whole tick for it.
  for (const { eventId, stage } of content?.region?.activeEvents || []) {
    const ev = content?.events?.[eventId];
    if (!ev) continue;
    let st = ws.eventStages[eventId] || (ws.eventStages[eventId] = { stage, sinceDay: ws.lastTickDay, sinceWorldDay: wdNow354 });
    if (st.sinceWorldDay == null) st.sinceWorldDay = st.atWorldDay != null ? Math.max(Number(st.atWorldDay), wdNow354 - 1) : wdNow354;   // a save from before: its days are counted from now
    // ⛔ CCODE-354: AN ANSWERED CRISIS DOES NOT WORSEN. Nothing could mark one answered before this, so the loop never had
    // to ask — and a resolution adopted from another traveler would otherwise be ticked straight back up to The Brink.
    if (st.resolved) continue;
    // ⚑ every change below is STAMPED, because the shared merge now keeps the LATEST state rather than the worst one, and
    // an unstamped change cannot win it. The actor is named only for easing: easing is somebody's work, worsening is neglect.
    let guard = 0;
    while (guard++ < 10) {
      const def = ev.stages.find(s => s.stage === st.stage);
      if (!def || !def.days || def.days >= 900) break;
      if (wdNow354 - st.sinceWorldDay < def.days) break;
      const helped = progressAgainst(ws, eventId).length; // charges making headway against THIS crisis
      if (helped >= 2 && st.stage > 1) {
        // eased — strong, sustained delegated work pushes the crisis a stage back toward resolution.
        st.sinceWorldDay += def.days; st.stage = st.stage - 1;
        stampEventChange(st, { by: actorOf(character), worldDay: wdNow354 });
        for (const [ax, v] of Object.entries(def.spectrumShift || {})) ws.spectrumDrift[ax] = clampDrift((ws.spectrumDrift[ax] || 0) - v); // unwind this stage's pressure
        const now = ev.stages.find(s => s.stage === st.stage);
        news.push(`${ev.name} has EASED — the delegated work held and pushed it back${now ? ` to ${now.name}` : ""}.`);
        continue;
      }
      if (helped >= 1) {
        // held — the crews bought this interval; the crisis does not worsen, but it does not recede.
        st.sinceWorldDay += def.days;
        news.push(`${ev.name} was HELD at ${def.name} — the delegated work kept it from worsening.`);
        continue;
      }
      // untended — it worsens (UNGUARDRAILED, §4b: it runs as far as its own logic takes it).
      const next = ev.stages.find(s => s.stage === st.stage + 1);
      if (!next) break;
      st.sinceWorldDay += def.days;
      st.stage = next.stage;
      stampEventChange(st, { by: null, worldDay: wdNow354 });
      for (const [ax, v] of Object.entries(next.spectrumShift || {})) ws.spectrumDrift[ax] = clampDrift((ws.spectrumDrift[ax] || 0) + v);
      news.push(`${ev.name} has worsened — ${next.name}: ${next.summary}`);
    }
  }
  return news;
}
export async function runWorldTick({ character, content, currentDay, worldDay = null, advanceAssignments = rollAssignmentAdvancement, rng = Math.random, roadRoutes = null }) {
  if (!character.worldState) character.worldState = initWorldState(currentDay);
  const ws = character.worldState;
  // ⛔ CCODE-473 — AND A `worldState` THAT EXISTS BUT IS MISSING A FIELD, which the line above does not
  // catch and which is the shape every migrated save has. Found by Erik: "you shouldn't need to create a
  // character just to test the maps. you can load the dev character" — and the dev character would not
  // open. `TypeError: Cannot read properties of undefined (reading 'water_crisis')` at :779, which is
  // `ws.eventStages[eventId]` read with no guard, because `eventStages` was added to `initWorldState`
  // after some saves were written. ⚠️ THE BLAST RADIUS IS THE WHOLE CHARACTER: the tick runs inside
  // `renderPlay`, so the throw takes the screen with it and the save is never reached — the character is
  // simply unopenable, with one line in the console and nothing on the page.
  // ⛑ FILLED KEY-WISE AT THE DOOR, not by replacing the bag: `initWorldState` stamps `lastTickDay` with
  // TODAY, so overwriting a real one would re-pay every day since. Only absent keys are added, which
  // covers `arcStages`, `spectrumDrift`, `news` and `unseenNews` too — eight more unguarded reads in this
  // file alone sit behind the same hole, and one normalisation at the entry is the fix for all of them.
  { const shape473 = initWorldState(currentDay);
    for (const k of Object.keys(shape473)) if (ws[k] === undefined) ws[k] = shape473[k]; }
  const elapsed = currentDay - (ws.lastTickDay ?? currentDay);
  // SNG-366: the delegated-work pass runs on WORLD time and must not sit behind the character-day gate —
  // that early return is what Silas has been parked on for 915 actions. Only THIS block is lifted.
  const delegated = await advanceDelegatedWork({ character, content, advanceAssignments, currentDay, rng });
  // ⛔ SNG-356 — the ladder rides in, or presence 14/18/20 are three sentences with nothing behind them.
  const holdings358 = advanceHoldings({ character, ladder: content?.rules?.subAttributeLadder, content, rng, roadRoutes });
  // ✅ Q5-B (SPEC_debts_and_reception): a debt is held by a PERSON and escalation is THEIR decision — the same cadence as
  // `unavenged`, one pass, its own news. ✅ R37: and growth WRITES — what the story showed a person doing becomes a craft
  // on their record at r1, and the world says so.
  /* ⛔ CCODE-732 — A DEBT ESCALATES ON THE CLOCK IT WAS STAMPED WITH. Every writer of a debt stamps it in WORLD days — the GM's
   * `debtOps` (`applyDebtOps(…, { day: absoluteWorldDay() })`), a hold given up (`releaseHolding`), R3's damages and the hold
   * debt (both from the shared events' own days) — and this, the only caller that advances them, passed the CHARACTER's day.
   * ⚠️ MEASURED 2026-10-10: the world stands at day 102 and Silas at day 19. A debt recorded today could not move until his own
   * clock read 132; "they have not forgotten what you owe" was 113 days of play away, and R3's *"this holder always acts"* acted
   * on nobody. Two clocks in one field (SNG-191 said why they are different units: so that nobody does this arithmetic).
   * ⚑ `escalateAfterDays` is therefore world days — 30 of them is 30 real days at the world's present rate. Erik rules the number. */
  const debtsPass = advanceDebts(character, { npcs: content?.npcs || {}, cfg: content?.rules?.economy?.debts || null, day: (() => { try { return absoluteWorldDay(); } catch { return currentDay; } })() });
  // ⛔ SNG-634 C4 — THE POWERS TAKE A VERB. One each, rotated by the day so the pass is reproducible, and
  // every consequence lands on `character.powerState` rather than on the shared record: the Gralloch grows
  // in YOUR world because YOUR Tollmen went on paying it. ⚠️ A broken power takes no verb at all.
  // ⛔ CCODE-1110 (Aevi's P55): ONE PASS A DAY. The tick runs on every screen the play draws, an open with no turn among them, and the pass ran each time: the same
  //  day's verbs credited again and again, so a power's wins moved on an unchanged day (Vell: 2 → 1, `lastVerbDay` 5 throughout, four opens and no turn). It was the
  //  day re-run, not the world moving on. The day's pass is taken once; the world's own clock (`runGenerationTurn`) still moves by real time.
  // ⛔ CCODE-1143: once this save reads the world's account of the powers, their day is the world's and this game takes none of it
  const worldsPowers = powersOn(content?.rules) && !!ws.worldPowers;
  const powersPass = worldsPowers || ws.powersPassDay === currentDay ? [] : powerPass(character, { content, rules: content?.rules || null, day: currentDay });
  ws.powersPassDay = currentDay;
  // ⛔ CCODE-1117 (Q54 §4): a mission that has arrived is settled, by the world's day and a draw seeded by the mission, so every game settles it alike; its news is
  //  this player's when they know the power
  const missionNews1117 = worldsPowers ? [] : (() => { try { const all = powersFrom(content), done = settleMissions(ws.powerMinds, { all, worldDay: absoluteWorldDay() });
    return done.filter(x => isKnownPower(character, x.powerId)).slice(0, 2).map(x => missionNews(x, { all, locations: content?.locations || {} })); } catch { return []; } })();
  // ⛔ CCODE-1119 (Q54 §5): a gathering over is closed alike in every game, and its story is news to whoever knows the host; an invitation reaches a player the host has
  //  noticed and who stands well enough with it, or one close to a guest, once
  const feastNews1119 = (() => { try {
    const all = powersFrom(content), wd = absoluteWorldDay(), locs = content?.locations || {}, told = ws.invitesTold = ws.invitesTold && typeof ws.invitesTold === "object" ? ws.invitesTold : {};
    const news = (worldsPowers ? [] : closeGatherings(ws.powerMinds, { worldDay: wd })).filter(g => isKnownPower(character, g.powerId)).slice(0, 2).map(g => gatheringNews(g, { all, locations: locs }));
    for (const m of Object.values(ws.powerMinds || {})) for (const g of (Array.isArray(m?.gatherings) ? m.gatherings : [])) {
      if (g.over || told[g.id] || wd > g.day) continue;
      const st = powerStateOf(character, g.powerId) || {}, inv = invitedTo(g, { standing: st.standing, noticed: !!st.noticed, bonds: character.npcRegistry || {} }); if (!inv.yes) continue;
      const host = all.find(q => q.id === g.powerId); told[g.id] = wd;
      news.push({ text: `An invitation reaches you${inv.how === "invited" ? "" : ` (${inv.how})`}: ${host?.name || "a power"} holds ${g.what} at ${locs[g.at]?.name || g.at} on day ${g.day}.`, section: "yours", powerId: g.powerId, locationId: locs[g.at] ? g.at : null });
    }
    return news.slice(0, 3); } catch { return []; } })();
  // ✅ AEVI'S 09-29 TAIL ITEM 4 — A POWER TAKES AN ARCH, AND LETS IT GO BY ITS TEMPER.
  // ⛔ THE VERB IS THE TRIGGER: when `seize_arch` comes up in a power's own rotation and it stands on an unheld arch of
  // the Lattice's laying, it takes it. ⚠️ No power carries the verb yet — Aevi's note says the generator may give it to
  // `outlaw_crown` and cruel `lordship` palettes only — so this loop does nothing until she authors one, which is the
  // right order: the reader before the content, never after.
  // ⛑ AND THE LETTING-GO IS UNCONDITIONAL — asked every pass of every power holding one, because a power that could
  // seize and never release would be half a rule, and the half that is missing is the one the news was going to tell.
  try {
    // ⛔ CCODE-1148: a gate taken is the world's, so it follows the real day, once, and never how many story days a player has been through
    const wd1148 = worldDay ?? absoluteWorldDay(), due1148 = ws.gatesPassDay !== wd1148; ws.gatesPassDay = wd1148;
    for (const p of (due1148 ? content?.powers || [] : [])) {
      if (verbForPass(p, wd1148) !== "seize_arch") continue;
      const took = powerSeizesArch(character, p, { content, rules: content?.rules || null, day: wd1148 });
      if (took.ok) news.push(took.news);
    }
    for (const let_ of !due1148 ? [] : powersReleaseArches(character, { content, rules: content?.rules || null, day: wd1148 })) {
      news.push(let_.news);
    }
  } catch { /* a power's arch is never a reason the world stops turning */ }
  // ⛔ SNG-634 C7 — AND WHO HAS TAKEN AN INTEREST IN YOU. ⚠️ THE PURSE IS PRICED HERE, not in powers.js:
  // `worthOf` needs the economy and a region and that module is pure. A caller that cannot price it passes
  // null and the `wealth` trigger simply does not fire, which is honest rather than a guessed zero.
  const worth634 = (() => { try { return worthOf(character?.purse, content?.rules?.economy,
    // ⚠️ THE CHARACTER'S OWN PLACE, not `loc` — that name belongs to the holdings loop further down and is
    // not in scope here. `import_integrity`'s scope scan caught it, which is exactly the class it exists for.
    { regionId: content?.locations?.[character?.currentLocationId]?.regionId || null,
      worldState: character?.worldState || null })?.crystal ?? null; } catch { return null; } })();
  const noticedPass = noticePass(character, { content, rules: content?.rules || null, day: currentDay, worth: worth634 });
  // ✅ R45c (Erik: "you'll need to wire that into the engine so it evolves itself when the time comes") — UNATTENDED, on
  // the tick, the way a hold does. The bond is the PLAYER's; the item is in someone else's hands.
  const woke = [];
  for (const b of bearersOf(character)) {
    for (const a of refreshEvolvingItems(b, content?.items || {}, { bonds: character })) {
      woke.push({ text: `${a.itemName} has woken further in ${b.name || b.id}'s hands — ${a.stageName}.`, section: "yours" });
    }
  }
  const grown = [];
  for (const [id, n] of Object.entries(character?.npcRegistry || {})) {
    if (!n || typeof n !== "object" || String(id).startsWith("companion-")) continue;
    for (const c of commitGrowth(n, content?.abilities || {}, { day: currentDay, cfg: content?.rules?.npcStanding || {} })) grown.push({ text: `${n.name || id} has taken up ${c.name || c.id} — the story showed it, and now it is theirs.`, home: "person", whoId: id, tellClose: true });
  }
  // ⚠️ THE POWERS’ NEWS IS CAPPED AT TWO A PASS. Eleven forces each doing something every day would bury
  // everything else a player needs to read — and only the rows that CHANGED something are emitted at all
  // (a toll gang tolling is already felt through the danger and the raid; saying it every pass is noise).
  /* ✅ SNG-679 Part R · R2 — THE LOCALS MEND WHAT THEY CAN, AT A PACE. Every step of their work due by today is written through
   * the one door (by "locals", on the day it finished — the same event in every game), and a thing brought back to whole is
   * news: `reckoning.words.mended`. ⛑ S7 is not built, so "everyone who knew it was broken" is everyone (Aevi: "ship with
   * learned = everything"). A failure here is never a reason the world stops turning. */
  // ⛔ CCODE-690 (Aevi's answers to R5–S8): THE LOCALS' WORK IS WRITTEN FIRST, AND THEN THE CHARACTER LEARNS. The news said every
  // mending the world finished to every character whose tick wrote it — near or far, knowing it broken or not — which is the stale
  // map S7 exists to prevent, told in words instead. Now the news is what they LEARN: being there, a hold's report, or word of it.
  try { localsMendPass(character, { content, worldDay: absoluteWorldDay() }); } catch { /* the locals' work is never a reason the world stops */ }
  // ✅ SNG-679 S7 — what the character LEARNS this tick: being there, a hold's report, word of a ruin walking in, or word of its mending
  const learned690 = (() => { try { return learnMapEvents(character, { content, worldDay: absoluteWorldDay() }); } catch { return []; } })();
  const mendNews680 = (() => {
    try {
      const words = content?.mapStates?.reckoning?.words || {};
      const seen = new Set();
      return learned690.filter((l) => l.change === "repaired" && !seen.has(l.key) && seen.add(l.key)).map((l) => {
        const st = knownStateOf(character, l.key, { content });
        if (!st || st.state !== ladderOf(content)[0]) return null;   // stands again only when it is whole again
        const t = mapThingOf(l.key, content);
        // ✅ AEVI 2026-10-09: *"A place mended: `reckoning.words.mendedPlace` reads '{place} is whole again.'"*
        if (!t && String(l.key).startsWith("place:") && words.mendedPlace) {
          const pid = String(l.key).slice(6), nm = content?.locations?.[pid]?.name;
          return nm ? { text: String(words.mendedPlace).replace("{place}", nm), section: "world" } : null;
        }
        return t && words.mended ? { text: String(words.mended).replace("{thing}", t.thing).replace("{place}", t.place), section: "world" } : null;
      }).filter(Boolean).slice(0, 4);
    } catch { return []; }
  })();
  // ✅ SNG-679 Part R · R6 — and what is still broken near you is on your board, nearest first (the locals' pass ran first, so a
  // thing they just finished comes off it)
  try { postMendingJobs(character, { content, day: currentDay }); } catch { /* a board is never a reason the world stops turning */ }
  try { postHuntJobs(character, { content, day: currentDay }); } catch { /* …nor is a hunt */ }   // ✅ SNG-679 Part R · R7
  try { takenByOthers(character, currentDay); } catch { /* …nor a job somebody else took */ }   // ⛔ CCODE-906 (§19b): an offer waits a few days, and then it is somebody else's
  // ✅ SNG-679 Part R · R3 — and if this character broke it, the people who mended it go after them: the damages owed, recomputed;
  // `asking`, then `sent`, then `found` — the last is a scene the GM plays (see the debts block)
  const reckon682 = (() => { try { return reckoningPass(character, { content, worldDay: absoluteWorldDay() }).news; } catch { return []; } })();
  // ✅ CCODE-731 — the hold debt, both sides, each in the game it belongs to: a blow another player's character struck at one of
  // THIS character's holds is taken onto the hold's record (and said, with what they owe); and for a blow this character struck at
  // someone else's, the damages are owed — to its keeper, who comes after them up R3's ladder, or to its owner alone
  const holdHits731 = (() => { try { return holdHitsPass(character, { content, worldDay: absoluteWorldDay() }).news; } catch { return []; } })();
  const holdDebt731 = (() => { try { return holdDebtPass(character, { content, worldDay: absoluteWorldDay() }).news; } catch { return []; } })();
  // ⛔ CCODE-1128 (one list §8 (a)): another player's character fell in this one world; once per game, and never your own
  const fallenNews1128 = (() => { try { ws.fallenTold = ws.fallenTold && typeof ws.fallenTold === "object" ? ws.fallenTold : {}; const at1155 = { selfKey: fallenKey(character), rules: content?.rules || {} }; return [...fallenNews(ws.fallen || {}, ws.fallenTold, at1155), ...endNews(ws.fallen || {}, ws.fallenTold, { ...at1155, now: Date.now() })].slice(0, 4); } catch { return []; } })();
  // ⛔ CCODE-1170 (one list §12 (f)): "other players hear about that": somebody has taken a quest up, or seen one through
  const questNews1170 = (() => { try { ws.questsTold = ws.questsTold && typeof ws.questsTold === "object" ? ws.questsTold : {}; return questsNews(ws.quests || {}, ws.questsTold, { selfKey: whoseQuest(character), defs: content?.quests || [] }); } catch { return []; } })();
  // CCODE-1172 (one list §11 (c)): what an ending has changed, to whoever is near enough to hear of it
  const ripples1172 = (() => { try { return rippleNews(ws.quests || {}, ws.questsTold = ws.questsTold || {}, { worldDay: worldDay ?? absoluteWorldDay(), selfKey: whoseQuest(character), at: character.currentLocationId, locations: content?.locations || {} }); } catch { return []; } })();
  const crises1148 = regionCrises(character, { content, worldDay });   // before the gate on the character's own day: its days are real ones
  const extraNews = [...ripples1172, ...mendNews680, ...crises1148, ...holdHits731.map(t => ({ text: t, section: "yours" })), ...holdDebt731.map(t => ({ text: t, section: "yours" })), ...reckon682.map(t => ({ text: t, section: "yours" })), ...debtsPass.news.map(t => ({ text: t, section: "yours" })), ...grown.slice(0, 3), ...woke.slice(0, 3), ...powersPass.slice(0, 2), ...missionNews1117, ...feastNews1119, ...fallenNews1128, ...questNews1170, ...noticedPass.slice(0, 2)];   // ⛑ a power NOTICING you is always worth a line — it is about you

  // ⚠️ SNG-368: the RETURN is stamped too, on BOTH paths. The early return handed back raw entries
  // while the normal path handed back stamped ones, so a caller reading `.news[0].section` got a section on
  // one path and `undefined` on the other — a difference that only shows up for a player whose character
  // clock has not moved, which is precisely the state SNG-366 found every live save parked in.
  if (elapsed <= 0) {
    // ⛔ CCODE-446 — AND WRITE IT DOWN. This path only RETURNED its news, and the one caller (`app.js`) ignores the return — while this is
    // the path live saves sit on (the character's day parked as world time moves). So a hold's pass — its sales, its upkeep, a raid, a
    // forge's work — and delegated work that finished were applied and never said: Silas's five holds moved every pass, and not one of
    // the 21 lines in his news log was theirs. The same two buffers the normal path below writes, with the same place stamp.
    const early = [...delegated.news, ...holdings358.news, ...extraNews];
    const place446 = early.length ? placeBagOf(ws, character, content) : null;
    const stamped = early.map(n => stampNews(n, { day: currentDay, worldDay: (() => { try { return absoluteWorldDay(); } catch { return null; } })(), place: place446 }));
    if (stamped.length) {
      tellHere(character, stamped, content);
    }
    return { ticked: delegated.moved + holdings358.moved + debtsPass.moved + grown.length > 0, news: stamped };
  }
  const news = [...delegated.news, ...holdings358.news, ...extraNews];
  // ⛔ CCODE-222 — AND SOMEBODY COMES LOOKING. The driven-NPC directive has always fired for a person who
  // is already in the scene; this is the half that puts them there. Pressure builds while you are apart and
  // empties when you meet, so an NPC with an authored want walks up on their own schedule rather than
  // waiting to be visited. ⚠️ It READS the registry and does not mark anyone seen - being sought is not
  // being met, and emptying the clock here would spend the arrival without the scene happening.
  try {
    const seek = advanceSeeking(character, { interiority: content?.npcInteriority,
      currentDay, cfg: content?.npcInteriority?.seeking || {} });
    for (const line of seek.news) news.push(line);
    if (seek.seekers.length) ws.seeking = seek.seekers.map(s => ({ id: s.id, since: currentDay - s.daysApart }));
  } catch { /* a want nobody authored is not an error */ }

  // 2. NEWS SPREAD — ONE MODEL, GRADED BY WEIGHT (Erik, SNG-289: "i like grading deeds by weight,
  //    reconcile the two that way").
  //
  //    This block used to send every weight-≥2 deed to EVERY community in the world at once. That is why
  //    Silas Weir's real save shows deeds known in 91 communities out of 90 — everywhere — and why `spread`
  //    could not carry information: if every recorded deed reaches all of them, the field distinguishes
  //    nothing. `spreadDeeds` now owns it for the player exactly as it does for figures: ONE HOP PER PASS,
  //    reach capped by the deed's weight, so a small deed stays in the settlement that saw it and a large
  //    one crosses regions once it has been heard everywhere near.
  //
  //    ⛔ Magnitude, never merit (DIRECTIVE SNG-280): an atrocity travels exactly as far as a rescue of the
  //    same size. ⚠️ Existing saves keep their over-spread deeds — rewriting a player's history to match a
  //    new model is a retcon, not a migration.
  {
    const commsByRegion = {}, regionOfComm = {}, commName = {};
    for (const loc of Object.values(content.locations || {})) {
      const c = loc?.communityId, r = loc?.regionId || loc?.region || (loc?.communityId ? String(loc.communityId).split(".")[0] : null);
      if (c && loc?.name && !commName[c]) commName[c] = loc.name;   // CCODE-901: a community is called by its first place's name
      if (!c || !r) continue;
      (commsByRegion[r] ||= []).includes(c) || commsByRegion[r].push(c);
      regionOfComm[c] = r;
    }
    // ⛔ BUG_news_rebroadcast (Erik: "my news is still popping up old stuff"). ⚠️ TWO SEPARATE MISTAKES, one line apart.
    //
    // 1 · `rate: 1` MADE THE THROTTLE UNREACHABLE. `spreadDeeds` skips on `rng() >= rate`, so at 1 every eligible deed took
    //   a GUARANTEED hop every pass, and every hop printed a line — seven old deeds re-broadcast on Erik's screen while one
    //   genuinely new line fought for room. ⚑ The authored dial is `arcResponse.deedSpreadRate` (0.35) and the FIGURE path
    //   two thousand lines below already reads it: the player's deeds were spreading three times faster than any NPC's, by
    //   certainty rather than by chance. ⚠️ The comment above this block claims parity with figures; now it has it.
    //
    // 2 · AND A HOP IS NOT A HEADLINE. Even at 0.35, seven eligible deeds average two to three lines a pass, which with
    //   NEWS_CAP at 20 pushes genuinely new items out within three passes. ⛔ The SPREAD is world state and must run at its
    //   own rate; the DIGEST is a report and is bounded. Beyond the cap the count is told, because "and word travelled on
    //   three other counts" is true and short, where three more identical sentences are neither.
    //
    // ⛔ AND NOTHING TRIMS `d.spread` ON AN EXISTING SAVE — the file's own rule four lines up: rewriting a player's history
    // to match a new model is a retcon, not a migration. Erik's over-spread deeds stay spread; they simply stop re-announcing.
    const spreadRate = Number.isFinite(content?.rules?.arcResponse?.deedSpreadRate) ? content.rules.arcResponse.deedSpreadRate : 0.35;
    const ready = (character.deeds || []).filter(d => (currentDay - (d.day ?? 0)) >= NEWS_TRAVEL_DAYS);
    const hops = spreadDeeds({ deeds: ready }, {
      communitiesByRegion: commsByRegion, regionOfCommunity: regionOfComm, rng, rate: spreadRate,
    });
    const shown = Math.max(1, Number(content?.rules?.arcResponse?.deedSpreadLinesPerPass) || 2);
    for (const h of hops.slice(0, shown)) {
      // ⛔ CCODE-398: THE SENTENCE NAMES THE PLACE AND THE RECORD DROPPED IT. `h.to` is the community word reached — the strongest place
      // in the whole pass, because the spread model computed it — and it was being printed into prose and thrown away. A community is
      // several places, so it is carried AS a community (`newsNearness` will not claim a measured distance from one) plus its region.
      // ⛔ CCODE-901 (Aevi's P110/F298): it printed a piece of the id ("As far as griefhouse", "deep", "tier7"). The first place in that community is its name, and what is said is quoted.
      news.push({ text: `As far as ${commName[h.to] || "word goes"}, they are saying: “${deedSaid({ description: h.description, tags: h.tags }, character, { who: character?.name || null }).replace(/[.\s]+$/, "")}.”`, section: "elsewhere",
        communityId: h.to || null, regionId: regionOfComm[h.to] || null });
    }
    if (hops.length > shown) {
      const more = hops.length - shown;
      news.push({ text: `Word travelled on ${more} other count${more === 1 ? "" : "s"} besides.`, section: "elsewhere" });
    }
  }
  // 3. → the delegated-work pass now runs on WORLD time, ABOVE this early-return (see advanceDelegatedWork).

  ws.lastTickDay = currentDay;
  if (news.length) {
    // SNG-041: stamp the absolute world-day (shared calendar) alongside the local journey-day.
    const wd = absoluteWorldDay();
    const place398 = placeBagOf(ws, character, content);   // CCODE-398
    const stamped = news.map(n => stampNews(n, { day: currentDay, worldDay: wd, place: place398 })); // SNG-211: delegated-work outcomes are real, not ambient · SNG-364: the source assigns the section
    tellHere(character, stamped, content);
    return { ticked: true, news: stamped };
  }
  return { ticked: true, news: [] };
}

/** SNG-191 §7 — THE GENERATION TURN. The world has its own agenda, and it runs on the world COUNT, not
 *  the player's attention. Latent arcs foment whether or not anyone has seen them; some the world solves
 *  itself (§7.3, the fate that keeps it from being hero-dependent); some SURFACE as the player's first
 *  contact — a rumour now specific enough to repeat (§7.4, content not an alert). New arcs are seeded
 *  from the DISPOSITION of the regions the player knows, so every one has a cause that existed before it
 *  surfaced (§7 inv2 attributable). Runs alongside the return-tick. seedArcs injectable; never throws. */
export async function runGenerationTurn({ character, content, now = Date.now(), seedArcs = aiSeedArcs } = {}) {
  if (!character.worldState) character.worldState = initWorldState(1);
  const ws = character.worldState;
  const count = worldCount(now);
  if (ws.lastGenCount == null) { ws.lastGenCount = count; return { news: [] }; } // first observation anchors the baseline
  const elapsed = count - ws.lastGenCount;
  if (elapsed <= 0) return { news: [] };
  ws.lastGenCount = count;
  const news = [];

  // §7.4 seasonal pressure — the conditions arcs happen in, and they recur. The season TILTS which
  // KINDS ferment (a shortage grows in deep-winter want, a feud in the working heat).
  const season = (() => { try { return readClock(character.clock, undefined, positionedPlace(content?.locations || {}, character?.currentLocationId, { worldDay: absoluteWorldDay() })).season; } catch { return null; } })();   // CCODE-377: this place's season
  const tilts = new Set(seasonalPressure(season)?.tilts || []);
  // 1. foment existing arcs — they grow (unguardrailed), or the world quietly resolves one itself (§7.3);
  //    a growing arc the season leans on ferments a touch faster.
  for (const arc of Object.values(ws.latentArcs || {})) {
    const before = arc.fate;
    fomentArc(arc, elapsed, Math.random, count);
    if (arc.fate === "growing" && tilts.has(arc.kind)) arc.stage += 1; // the season pushes on this kind
    if (before === "growing" && arc.fate === "resolved") news.push(`Word reaches you that ${arc.premise} — settled, it seems, without you.`);
  }
  // 2. surface arcs that have fomented enough — first contact, as something now specific enough to repeat.
  for (const arc of surfaceableArcs(ws).slice(0, 2)) {
    markSurfaced(arc, count);
    news.push(`Something has been building${arc.regionId ? ` in ${String(arc.regionId).replace(/_/g, " ")}` : ""}: ${arc.premise}`);
  }
  // 3. seed NEW arcs from the disposition of the regions the player knows — attributable, regional (§7.5).
  if (elapsed >= 24 && seedArcs) {
    try {
      const seeded = await seedArcs({ character, content, count });
      for (const s of (seeded?.arcs || []).slice(0, 2)) seedArc(ws, s, count); // silent — an arc is not news until it surfaces
    } catch (err) { console.warn("[generation] seeding skipped:", err.message); }
  }

  if (news.length) {
    const place398 = placeBagOf(ws, character, content);   // CCODE-398
    const stamped = news.map(t => stampNews(t, { day: ws.lastTickDay ?? null, worldDay: absoluteWorldDay(now), section: "world", clamp: 400, place: place398 })); // SNG-211: an arc surfacing/resolving is a real event
    tellHere(character, stamped, content);
  }
  return { news };
}

/** SNG-191 §7 — the seeding pass: what is fomenting in the regions the player knows, FROM their
 *  disposition. Every arc must follow from something already true of the place (§7 inv2) — never from
 *  nothing. Regional, not global (§7.5). */
async function aiSeedArcs({ character, content, count }) {
  const knownRegions = [...new Set((character.knownPlaces || []).map(id => content.locations?.[id]?.regionId || content.locations?.[id]?.region).filter(Boolean))].slice(0, 4);
  if (!knownRegions.length) return { arcs: [] };
  const existing = Object.values(character.worldState?.latentArcs || {}).map(a => a.premise).slice(0, 6).join("; ") || "none";
  const sys = `You seed LATENT ARCS in an RPG world — things quietly building in the background that no one has noticed yet. For AT MOST 2 of the regions, name ONE thing fomenting there and its CAUSE — something ALREADY TRUE of that place (its people, its tensions, its crisis). A feud, a shortage, a rot in a granary, someone's slow decision. It must FOLLOW from the place; never invent from nothing. Reply ONLY JSON: {"arcs":[{"id":"kebab-unique","regionId":"exact-region-id-from-the-list","kind":"feud|shortage|rot|decision|omen","premise":"one sentence: what is building","cause":"the thing already true that this grows from"}]}`;
  const content2 = `Regions the character knows:\n${knownRegions.map(r => `- ${r}`).join("\n")}\n\nAlready fomenting (do not duplicate): ${existing}\n\nWorld count now: ${count}.`;
  return callClaudeJSON([{ role: "user", content: content2 }], { task: "world-tick", system: sys, maxTokens: 900 });
}

/** SHARED WORLD consolidation (best-effort, never throws): when sync is on,
 *  one valley is true for everyone. Event stages merge to the furthest reached,
 *  spectrum drift to the strongest pressure, other characters' deeds arrive as
 *  news — and the consolidated region state is pushed back for the next player. */

/** SNG-363 (AMENDED) — HOW FAR NEWS TRAVELS. Erik: "Why is Silas hearing about something Splarf did?
 *  It's not huge news and they're far apart."
 *
 *  ⛔ MY FIRST VERSION INVENTED THRESHOLDS AND REIMPLEMENTED THE SPREAD. Aevi amended the spec to say it
 *  plainly — "call `spreadDeeds`, do not reimplement it" — and she is right on both counts. I had written a
 *  distance-band function with weights of my own choosing (0.2 / 0.6), which is exactly the invented-number
 *  failure the standing rule exists to stop, AND it was the wrong MODEL: it asked "is this audible from
 *  there", when SNG-281 already establishes that news TRAVELS, one hop per pass, capped by magnitude.
 *
 *  ⚠️ THE DIFFERENCE MATTERS IN PLAY, NOT JUST IN PRINCIPLE. Under a distance band, a far-off event is
 *  either heard instantly or never. Under the spread, it takes TIME to reach you — which is what makes a
 *  world feel large, and what makes "word reaches you" a true sentence rather than a decoration.
 *
 *  Reach caps are the authored ones: weight 1 → 2 communities, 2 → 5, 3 → 12.
 *  ⛔ `impactsLocal` bypasses the whole mechanism — it is a DIRECTED consequence, escrow-confirmed by the
 *  acting player (SNG-145), and making it wait for word-of-mouth would break a deliberate mechanism.
 */
const TIER_REACH_BONUS = { mythic: 2, legendary: 2, epic: 1, heroic: 0, regional: 0, notable: 0, riffraff: 0 };

/** The magnitude BAND of a ledger entry — 1, 2 or 3, the same scale a deed's weight uses.
 *
 *  ⚠️ Σ|spectrumDeltas| IS EMPTY IN PRACTICE and that finding stands: ONE of eight live entries carries
 *  any spectrumDeltas at all. So Σ sets the band where it exists, and the ACTOR'S TIER carries the rest —
 *  Aevi's own pointer, since `whois.js` TIER_MEANING is already a distance ladder ("a name in their own
 *  country" / "known well beyond where they started"). A mythic figure's doings travel further than a
 *  nobody's, which is the same magnitude-not-merit rule read through who did it.
 */
export function ledgerBand(entry, { actorTier = null } = {}) {
  const spectral = Object.values(entry?.spectrumDeltas || {}).reduce((n, v) => n + Math.abs(Number(v) || 0), 0);
  const base = spectral >= 0.6 ? 3 : spectral >= 0.2 ? 2 : 1;
  return Math.min(3, base + (TIER_REACH_BONUS[String(actorTier || "").toLowerCase()] || 0));
}

/** One spread pass over the shared ledger, per character. Returns the entries whose word has now REACHED
 *  this character's community since they last looked.
 *
 *  ⚠️ THE SPREAD STATE IS PER-CHARACTER, in `ws.newsSpread`, never on the shared ledger — the ledger is
 *  one file many players write; whose ears a rumour has reached is not a property OF the event. */
export function spreadNews({ character, content, entries = [], regionOfCommunity = {}, communitiesByRegion = {}, rng = Math.random, tierOf = null }) {
  const ws = character?.worldState; if (!ws) return [];
  ws.newsSpread = ws.newsSpread || {};
  const here = content?.locations?.[character.currentLocationId] || {};
  const myComm = here.communityId || null;
  const reached = [];
  for (const e of entries) {
    if (e.impactsLocal) { reached.push(e); continue; }          // directed — never waits for word of mouth
    const key = `${e.who}::${e.at}`;
    const loc = content?.locations?.[e.where] || null;
    const origin = loc?.communityId || null;
    const band = ledgerBand(e, { actorTier: tierOf ? tierOf(e.who) : null });
    // ⚠️ An UNPLACEABLE event (the pre-SNG-329 `gen-object-object` residue) has no origin to spread FROM.
    // It is judged on magnitude alone rather than deleted — a gate that drops what it cannot place is a
    // gate that quietly edits the world.
    if (!origin) { if (band >= 3) reached.push(e); continue; }
    const carrier = { deeds: [{ communityId: origin, weight: band, spread: ws.newsSpread[key] || [] }] };
    spreadDeeds(carrier, { communitiesByRegion, regionOfCommunity, rng, rate: 1 });
    ws.newsSpread[key] = carrier.deeds[0].spread;
    if (myComm && (origin === myComm || carrier.deeds[0].spread.includes(myComm))) reached.push(e);
  }
  return reached;
}

/** SNG-363 §3 — ONE BEAT, LOGGED TWICE. Erik: "there are several of the same event with the veil." Measured
 *  — not display duplicates, three separate ledger WRITES from one character at one place:
 *    23:59  the veil sealed itself after a failed bridge-attempt
 *    18:06  the sealed veil opened and a messenger crossed
 *    18:10  the sealed veil opened by choice and allowed safe passage
 *  The last two are FOUR MINUTES APART and are one veil-opening written as two consequences. The first is
 *  a legitimately distinct earlier event and must survive.
 *
 *  ⛔ COLLAPSE, NEVER DROP — Aevi's constraint, and it is the right one: a genuine escalation at one place
 *  in one day is real. The survivor keeps the LONGER text, because between two tellings of one beat the
 *  fuller one is the one that says what happened.
 *
 *  Similarity is deliberately crude and word-based rather than a distance metric: two tellings of one beat
 *  share most of their nouns, and anything cleverer would start deciding that DIFFERENT events are the same,
 *  which is the failure this must not have. */
export function collapseLedgerEvents(entries = [], { withinMinutes = 20, overlap = 0.28 } = {}) {
  const words = (t) => new Set(String(t || "").toLowerCase().match(/[a-z]{4,}/g) || []);
  const ms = (t) => { const n = +new Date(t); return Number.isFinite(n) ? n : null; };
  const out = [];
  for (const e of entries) {
    const ew = words(e.what), et = ms(e.at);
    const twin = out.find(o => {
      if (o.who !== e.who || o.where !== e.where) return false;
      if ((o.worldDay ?? null) !== (e.worldDay ?? null)) return false;
      // ⛔ THE CLOCK IS THE DISCRIMINATOR, NOT THE PROSE. Measured on the live ledger: the true double-log
      // is FOUR MINUTES apart and shares 0.31 of its words; the genuinely distinct pair at the same place is
      // a different world-day and eighteen hours. Word overlap alone could not separate them without a
      // threshold low enough to start eating real escalations — which is precisely the loss Aevi ruled out.
      const ot = ms(o.at);
      if (et === null || ot === null || Math.abs(et - ot) > withinMinutes * 60000) return false;
      const ow = words(o.what);
      if (!ow.size || !ew.size) return false;
      return [...ew].filter(w => ow.has(w)).length / Math.min(ow.size, ew.size) >= overlap;
    });
    if (!twin) { out.push({ ...e }); continue; }
    // COLLAPSE, NEVER DROP. The survivor keeps the LONGER telling, because between two accounts of one beat
    // the fuller one is the one that says what happened; tags and impactsLocal union so nothing is lost.
    if (String(e.what || "").length > String(twin.what || "").length) twin.what = e.what;
    twin.tags = [...new Set([...(twin.tags || []), ...(e.tags || [])])];
    twin.impactsLocal = twin.impactsLocal || e.impactsLocal;
    // ⛔ CCODE-461: AND THE PEOPLE UNION TOO. Tags and impactsLocal already did; a `people[]` left out here would
    // mean the survivor of two accounts of one beat silently forgot whoever only the other account named.
    if ((twin.people || []).length || (e.people || []).length) {
      const by = new Map();
      for (const p of [...(twin.people || []), ...(e.people || [])]) if (p?.id && !by.has(p.id)) by.set(p.id, p);
      twin.people = [...by.values()];
    }
    twin.collapsed = (twin.collapsed || 1) + 1;
  }
  return out;
}

export async function syncSharedWorld({ character, content, profile = null }) {   // CCODE-854: `profile`, so an arc's news is read through the viewer's lens
  if (!syncEnabled() || !character.worldState) return { synced: false };
  const ws = character.worldState;
  const news = [];
  try {
    // 1. merge remote region state.
    // ⛔ CCODE-354 — THIS WAS "the world is as far along as ANYONE has seen it": `if (!local || st.stage > local.stage)`.
    // Escalation crossed because it is higher and easing was thrown away because it is lower, so a crisis could get
    // worse for everyone and better for no one — and nothing could mark one answered at all. Silas answered the water
    // crisis on world-day 26; every world still read First Sickness fifty days later. ⛑ Now the LATEST state wins (Aevi:
    // "a state is overtaken by the most recent actor — never by the worst one"), an ANSWER beats any question, and the
    // news says who.
    const remote = await fetchRepoJSON("world/regions/valley.json");
    const localTickDay354 = Number(ws.lastTickDay) || 1;
    if (remote?.eventStages) {
      const { merged, adopted } = mergeEventStages(ws.eventStages, remote.eventStages);
      for (const { eventId, before, after } of adopted) {
        // ⚠️ `sinceDay` is a CHARACTER's clock, and the remote one is somebody else's — adopting it would start this save's
        // timer at another player's day count. The adopted state starts its interval here.
        merged[eventId] = { ...merged[eventId], sinceDay: localTickDay354, sinceWorldDay: after.sinceWorldDay ?? after.atWorldDay ?? absoluteWorldDay() };   // CCODE-1148: its own clock is the world's, so every game counts the same days
        const ev = content.events?.[eventId];
        if (!ev) continue;
        if (after.resolved && !before?.resolved) {
          const r = after.resolved;
          const quest = (content.quests || []).find(q => questKey(q.id) === questKey(r.questId));
          news.push({ text: `${ev.name} has been answered${r.by?.name ? ` — ${r.by.name} saw ${quest?.name || quest?.title || "it"} through` : ""}${r.outcomeName ? ` (${r.outcomeName})` : ""}.`,
            worldDay: r.worldDay ?? absoluteWorldDay() });
          continue;
        }
        const def = ev.stages?.find(x => x.stage === after.stage);
        if (!def) continue;
        const eased = before && Number(after.stage) < Number(before.stage);
        news.push({ text: eased
            ? `${ev.name} has eased to ${def.name} across the valley${after.by?.name ? ` — word credits ${after.by.name}` : ""}.`
            : `${ev.name} stands at ${def.name} across the valley: ${def.summary}`,
          worldDay: after.atWorldDay ?? absoluteWorldDay() });
      }
      ws.eventStages = merged;
    }
    if (remote?.questOutcomes) ws.questOutcomes = mergeQuestOutcomes(ws.questOutcomes || {}, remote.questOutcomes);
    if (remote?.spectrumDrift) {
      for (const [ax, v] of Object.entries(remote.spectrumDrift)) {
        if (Math.abs(v) > Math.abs(ws.spectrumDrift[ax] || 0)) ws.spectrumDrift[ax] = v;
      }
    }
    // 2. other characters' consequences reach you as news
    const since = ws.lastSharedReadAt || "1970";
    // ⛔ SNG-595: EVERY MONTH SINCE THE LAST READ, not only this one. A row newer than `since` that sat in last month's
    // file used to be filtered as read and then passed forever. A character that has never read still reads this month.
    const ledger = await fetchLedgerMonths(ledgerMonthsSince(since, new Date()));
    // SNG-363 (amended) — the same region map the deed-spread builds, because it is the same mechanism.
    const regionOfComm363 = {}, commsByRegion363 = {};
    for (const loc of Object.values(content.locations || {})) {
      const c = loc?.communityId, r = loc?.regionId || loc?.region || (loc?.communityId ? String(loc.communityId).split(".")[0] : null);
      if (!c || !r) continue;
      (commsByRegion363[r] ||= []).includes(c) || commsByRegion363[r].push(c);
      regionOfComm363[c] = r;
    }
    const candidates = collapseLedgerEvents(ledger.filter(e => e.who !== character.id && e.at > since && e.visibility !== "hidden"));
    // ⛔ ONE HOP PER PASS, capped by magnitude — spreadDeeds owns the rule, not a threshold I chose.
    const tierOf = (who) => ws.epicStatus?.[who]?.tier || null;
    const reachedHere = spreadNews({ character, content, entries: candidates, regionOfCommunity: regionOfComm363, communitiesByRegion: commsByRegion363, tierOf });
    // ⚠️ Still top-5 BY BAND rather than the last 5: a burst of small local events must not crowd out the
    // one large thing that finally arrived.
    const fromOthers = reachedHere
      .map(e => ({ e, band: ledgerBand(e, { actorTier: tierOf(e.who) }) }))
      .sort((a, b) => b.band - a.band).slice(0, 5).map(x => x.e);
    if (candidates.length !== fromOthers.length) console.log(`[news] sng-363: ${candidates.length - fromOthers.length} of ${candidates.length} cross-character event(s) have not reached here yet (word travels)`);
    // SNG-041 RECONCILIATION: another character's event dates by the SHARED absolute world-day
    // (derived from its real-time .at, or its own worldDay stamp) — so their timeline and yours
    // share ONE calendar. This is the fix for the Day-8-vs-Day-11 drift.
    for (const e of fromOthers) news.push({
      text: `${e.impactsLocal ? "This reaches your area — " : "Word reaches you: "}${e.what}${e.where ? ` (near ${nameOf("loc", e.where, content) || nameOf("region", e.where, content) || e.where.replace(/_/g, " ")})` : ""}`,
      section: "elsewhere",   // ⚠️ another character's deed, arriving by the SNG-363 distance gate — not your valley turning
      worldDay: e.worldDay ?? worldDayAt(e.at),
      // ⛔ CCODE-398: `where` is the ledger's own place and the line already says it in prose — it is carried as a FACT now, so the
      // near-chip and the distance gate can read what the sentence has been telling the player all along.
      locationId: (e.where && content?.locations?.[e.where]) ? e.where : null,
      impactsLocal: !!e.impactsLocal // SNG-041: a boundary-crossing distant event (far-world → local frame)
    });
    ws.lastSharedReadAt = new Date().toISOString();
    // 3. push the consolidated region state back.
    // ⛔ CCODE-354: THROUGH THE MERGE, NOT OVER IT. This was `pushOwnedFile` — an overwrite of a file EVERY client writes,
    // which Law 7 reserves for files a client owns. A resolution another traveler landed between our read and this write
    // was simply replaced. ⛑ The merge re-runs against the freshly-read remote on every attempt, and anything that won
    // there is adopted locally too, so the file and this save agree when it lands.
    await pushMergedFile("world/regions/valley.json", (fresh) => {
      const { merged } = mergeEventStages(ws.eventStages, fresh?.eventStages || {});
      for (const id of Object.keys(merged)) {
        if (!ws.eventStages[id] || merged[id] !== ws.eventStages[id]) {
          const keepSince = ws.eventStages[id]?.sinceDay ?? localTickDay354;
          ws.eventStages[id] = { ...merged[id], sinceDay: keepSince };
        }
      }
      ws.questOutcomes = mergeQuestOutcomes(ws.questOutcomes || {}, fresh?.questOutcomes || {});
      return {
        schemaVersion: 1, regionId: "valley",
        // ⛔ CCODE-195: THE `calendar` KEY IS GONE. It had ONE writer and ZERO readers, and what it wrote
        // was invented: a hardcoded `season: "late-spring", year: 15` pushed into the file every other player
        // reads. `remote?.calendar ||` then preserved the first invention forever. A fabricated fact in shared
        // state is worse than a missing one — a missing field is obviously absent, and that one looked authored.
        activeEvents: (content.region.activeEvents || []).map(({ eventId, stage }) => ({ eventId, stage: ws.eventStages[eventId]?.stage ?? stage })),
        eventStages: ws.eventStages, questOutcomes: ws.questOutcomes, spectrumDrift: ws.spectrumDrift,
        worldFlags: fresh?.worldFlags || remote?.worldFlags || {}, lastTick: new Date().toISOString()
      };
    }, `world-tick: consolidated by ${character.name}`);
    // SNG-203 Phase 2B: greater arcs are a NET VECTOR of per-actor pushes, in their own shared file. Each
    // actor owns byActor[characterId]; the canonical stage is base + Σ pushes, so an arc moves BOTH ways —
    // one player countering another pulls it BACK. pushMergedFile re-merges the loser onto the winner, so
    // concurrent pushes never clobber (a per-actor key makes the union safe). A no-push player just reads.
    const me = character.id;
    let mergedArcs = null;
    // ⛔ CCODE-1139: the one engine keeps the arcs. This game adds what its character pushed, reads where each stands, and tells the news of it
    if (engineOn(content.rules)) news.push(...await syncWorldArcs({ character, content, profile }));
    else if (me && ws.arcStages && Object.values(ws.arcStages).some(s => Number.isFinite(s.push))) {
      await pushMergedFile("world/arcs/valley.json", (remoteArcs) => {
        const arcs = remoteArcs?.arcs ? { ...remoteArcs.arcs } : {};
        for (const [arcId, st] of Object.entries(ws.arcStages)) {
          if (!Number.isFinite(st.push)) continue;
          arcs[arcId] = { byActor: { ...(arcs[arcId]?.byActor || {}), [me]: st.push } };
        }
        mergedArcs = arcs;
        return { schemaVersion: 1, region: "valley", arcs, lastTick: new Date().toISOString() };
      }, `arcs: ${character.name || me} pushed the world`);
    } else {
      mergedArcs = (await fetchRepoJSON("world/arcs/valley.json"))?.arcs || null;
    }
    // ✅ SNG-663 §1 / A5 — AND THE SEATS, BESIDE THE ARCS, with the opposite merge rule: an arc is a net vector and a
    // seat is a once-ever event, so this is FIRST WRITER WINS by the day the finish happened. ⛑ A player who has
    // taken none still READS, because a seat taken in another player's world is taken in theirs.
    try {
      const mineSeats = ws.seatsTaken && Object.keys(ws.seatsTaken).length ? ws.seatsTaken : null;
      if (mineSeats) {
        await pushMergedFile("world/seats/valley.json", (remoteSeats) => {
          const m = mergeSeatsTaken(mineSeats, remoteSeats?.seats || {}, { actorId: me });
          ws.seatsTaken = m.seats;
          for (const a of m.adopted) {
            // ⚠️ THE LOSER IS TOLD. A throne that changed hands between one pass and the next, with no line about it,
            // is the world contradicting what it said last week.
            news.push(`Word comes back changed: it was not ${a.was?.replace(/_/g, " ")} who finished first.`);
          }
          return { schemaVersion: 1, region: "valley", seats: m.seats, lastTick: new Date().toISOString() };
        }, `seats: ${character.name || me} consolidated the world's thrones`);
      } else {
        const remoteSeats = (await fetchRepoJSON("world/seats/valley.json"))?.seats || null;
        if (remoteSeats && Object.keys(remoteSeats).length) {
          ws.seatsTaken = mergeSeatsTaken({}, remoteSeats, { actorId: me }).seats;
        }
      }
    } catch (err) { console.warn("[seats] the shared thrones were not read:", err.message); }   // prose-cap-ok: a console diagnostic

    // learn what everyone ELSE has pushed → update othersPush; news when the CANONICAL stage shifts (either way).
    if (mergedArcs) {
      ws.arcStages = ws.arcStages || {};
      for (const [arcId, entry] of Object.entries(mergedArcs)) {
        const others = Object.entries(entry.byActor || {}).filter(([id]) => id !== me).reduce((s, [, v]) => s + (Number.isFinite(v) ? v : 0), 0);
        const before = arcStageNow(content, character, arcId);
        ws.arcStages[arcId] = { ...(ws.arcStages[arcId] || {}), othersPush: others };
        const after = arcStageNow(content, character, arcId);
        if (after !== before) {
          const arc = findGreaterArc(content, arcId);
          const def = arc && (arc.stages || []).find(s => s.stage === after);
          const verb = after > before ? "moved forward to" : "was pushed back to";
          if (arc && def) news.push({ text: `Across the valley, ${arc.name} ${verb} ${def.name || `stage ${after}`}: ${lensLine(def.publicFace || "", profile)}`.trim(), worldDay: absoluteWorldDay() });
        }
      }
    }
  } catch (err) {
    console.warn("[sharedworld] consolidation skipped:", err.message);
  }
  if (news.length) {
    // each item carries its OWN absolute world-day (a cross-character event keeps the date it
    // actually happened; a local merge stamps now) — so the shared calendar stays coherent.
    const stamped = news.map(n => stampNews(n, { day: ws.lastTickDay, worldDay: absoluteWorldDay(), section: "world", place: placeBagOf(ws, character, content) }));   // CCODE-398: placed // SNG-211: a cross-character arc move is a real event · SNG-364: sectioned at the source
    tellHere(character, stamped, content);
  }
  return { synced: true, news: news.map(n => n.text) };
}

// ---------- SNG-595: fellow travelers — the card, and the record keyed by person ----------

export const TRAVELERS_PATH = "world/travelers.json";
// a past month's ledger file is never written again, so it is read once per session (see fetchLedgerAll)
const closedLedgerMonths = new Map();

/** ⛔ SNG-595 — PUBLISH WHO I AM, AND READ WHAT THE WORLD SAW OF EVERYONE.
 *
 *  ⚑ Erik: "Courtney's PC Adelheid asked Edvar Crane about Silas and the gm doesn't seem to be able to follow the
 *  details of that story. How much crosses the worlds?" — and the answer was: headlines, never people, and nothing
 *  that said Silas Weir was a player at all.
 *
 *  ⛑ THE CARD is written only when it CHANGED (a name, a level) — never a commit per tick — through `pushMergedFile`
 *  on one key per character, so two travelers publishing at once union rather than clobber (Law 7).
 *  ⛑ THE LEDGER comes back WHOLE, every month, because the reader it feeds is keyed by person and a person's record
 *  has no month boundary. Best-effort, never throws; a failed read returns null and the caller keeps its last copy. */
export async function syncTravelers({ character, profile = null, now = new Date(), locations = null } = {}) {
  if (!syncEnabled() || !character?.id) return { synced: false, index: null, ledger: null };
  let index = null, ledger = null;
  try {
    const remote = await fetchRepoJSON(TRAVELERS_PATH);
    index = remote;
    // ⛔ CCODE-359: where this traveler is — and "since" survives a move from the store to the square, because a town is one here.
    let where = locations ? whereOf(character, locations, { worldDay: (() => { try { return absoluteWorldDay(); } catch { return null; } })() }) : null;
    const prevCard = remote?.travelers?.[character.id] || null;
    if (where && prevCard?.where && meetKey(prevCard.where) === meetKey(where) && prevCard.where.sinceWorldDay != null) where = { ...where, sinceWorldDay: prevCard.where.sinceWorldDay };
    const card = travelerCard(character, { playerKey: profile?.playerKey || null, now: +new Date(now), where, rating: profile ? ratingCeiling(profile) : null });   // CCODE-963
    if (card && cardChanged(prevCard, card, { now: +new Date(now) })) {
      let merged = null;
      await pushMergedFile(TRAVELERS_PATH, (r) => (merged = mergeTravelerCard(r, card)), `travelers: ${card.name}`);
      index = merged || mergeTravelerCard(remote, card);
    }
  } catch (err) { console.warn("[travelers] card skipped:", err?.message); }
  try { ledger = await fetchLedgerAll({ now, closed: closedLedgerMonths }); }
  catch (err) { console.warn("[travelers] ledger read skipped:", err?.message); }
  return { synced: true, index, ledger };
}

// ---------- CCODE-730: one world — the map's changes go up, and everyone's come down ----------

/** ⛔ CCODE-730 — SNG-679 S2's TRANSPORT. This game's map events (what the character did, what the GM's lines changed, what the
 *  locals mended on its tick) go up to the shared store when it lacks any of them, and the whole store is taken in
 *  (`adoptMapStore`). Append-only by derived id, so two games recording one change hold one event, and a tick with nothing new
 *  writes nothing. What the character KNOWS of what arrived is the learning pass's (S7), on the next tick. Best-effort, never throws.
 *  `fetchJSON`/`push`/`enabled` are injectable, as `pushCharacterGuarded`'s are. */
export async function syncMap({ character, content, fetchJSON = fetchRepoJSON, push = pushMergedFile, enabled = syncEnabled } = {}) {
  let shared = false;
  try { shared = enabled(); } catch { shared = false; }
  if (!shared || !character?.id) return { synced: false, store: null, changed: [], arrived: 0, published: 0 };
  let store = null, changed = [], arrived = 0, published = 0;
  try {
    const remote = await fetchJSON(MAP_STORE_PATH);
    store = remote && typeof remote === "object" && remote.keys ? remote : { schemaVersion: 1, regionId: "valley", keys: {} };
    const mine = unpublishedMapEvents(store, character.mapEvents || []);
    if (mine.length) {
      let merged = null;
      await push(MAP_STORE_PATH, (r) => (merged = mergeMapEvents(r, character.mapEvents || []).store), `map: what ${character.name || character.id}'s world saw change`);
      store = merged || mergeMapEvents(store, character.mapEvents || []).store;
      published = mine.length;
    }
    ({ changed, arrived } = adoptMapStore(character, store, { content }));
  } catch (err) {
    console.warn("[map] sync skipped:", err?.message);
  }
  return { synced: true, store, changed, arrived, published };
}

// ---------- CCODE-383: a hold nearby is known ----------

/** ⛔ CCODE-383 — PUBLISH THIS CHARACTER'S HOLDINGS AS THE ROAD KNOWS THEM, AND READ EVERYONE'S. Erik: "if there is a hold nearby PCs
 *  should hear about what it is and who's running it. they can and should interact with it." The owner's set is replaced whole and
 *  written only when it changed; the store comes back for the GM row and the play screen. Best-effort, never throws. */
export async function syncHolds({ character, content, routes = null } = {}) {
  let shared = false;
  try { shared = syncEnabled(); } catch { shared = false; }
  if (!shared || !character?.id) return { synced: false, store: null };
  let store = null;
  try {
    const remote = await fetchRepoJSON(HOLDS_PATH);
    store = remote;
    const reg = character.npcRegistry || {};
    const nameOf = (id) => reg[id]?.name || content?.npcs?.[id]?.name || null;
    // ✅ CCODE-731: the card prices a repair, so it is built with the catalogue of features and the rungs' shares
    const cfg731 = content?.rules?.economy?.holdStore ? { ...content.rules.economy.holdStore, features: content.rules.economy.holdFeatures || null } : null;
    const cards = holdCardsOf(character, { locations: content?.locations || {}, nameOf, economy: content?.rules?.economy || null, cfg: cfg731,
      repairCost: content?.mapStates?.repairCost || null,
      /* ⛔ CCODE-732 — SNG-679 H4 WAS BUILT INTO THE CARD AND NEVER ASKED FOR. ✅ Aevi: *"`holdCard` publishes
       * `whereaboutsOf(h).worldPos` when she is under way … so other players see her on the water and not at her port."* The card
       * takes a `worldDay`; this, its only live caller, passed none — and with no day a voyage is read at the day it began, so a
       * hull under way went out AT THE PORT SHE LEFT for the whole crossing. The gate handed `holdCard` a day itself, so it was
       * green. The day is the world's (a whole number: the card moves once a world day, so a crossing is a push a day, not one a
       * tick), and the routed roads ride through so her card and her owner's map put her at the same point. */
      worldDay: (() => { try { return absoluteWorldDay(); } catch { return null; } })(), routes });
    const hadAny = Object.values(remote?.holds || {}).some(c => c?.ownerId === character.id);
    if ((cards.length || hadAny) && holdCardsChanged(remote, character.id, cards)) {
      let merged = null;
      await pushMergedFile(HOLDS_PATH, (r) => (merged = mergeHoldCards(r, character.id, cards)), `holds: ${character.name || character.id}'s holdings, as the road knows them`);
      store = merged || mergeHoldCards(remote, character.id, cards);
    }
  } catch (err) {
    console.warn("[holds] sync skipped:", err?.message);
  }
  return { synced: true, store };
}

/** ⛔ CCODE-388 — THE TRADES, SETTLED WHERE THEY BELONG. Read the world's orders; as an OWNER, fill what was bought from your holds out of
 *  their stores and take the crystal; as a BUYER, take back what a store could not fill. Each is written on the character first
 *  (`settleOrders`/`refundOrders`), then this character's new purchases and every status it moved go up through one merge whose
 *  statuses only move forward. Best-effort, never throws. */
export async function syncTrades({ character, now = Date.now(), economy = null } = {}) {
  let shared = false;
  try { shared = syncEnabled(); } catch { shared = false; }
  if (!shared || !character?.id) return { synced: false, store: null, news: [] };
  const worldDay = absoluteWorldDay(now);
  let store = null;
  const news = [];
  try {
    const remote = await fetchRepoJSON(TRADES_PATH);
    store = remote;
    const all = Object.values(remote?.orders || {});
    const settled = settleOrders(character, all, { worldDay, economy });   // CCODE-437: the owner is paid in the hold's own money
    const refunded = refundOrders(character, all, { worldDay });
    try { closeDamages(character, [...all, ...settled.moved], { worldDay }); } catch { /* a ledger is never a reason a sync fails */ }   // ✅ CCODE-737
    news.push(...settled.news, ...refunded.news);
    const outbox = Array.isArray(character.tradeOutbox) ? character.tradeOutbox : [];
    const toPublish = [...outbox, ...settled.moved, ...refunded.moved];
    if (toPublish.length) {
      let merged = null;
      await pushMergedFile(TRADES_PATH, (r) => (merged = mergeOrders(r, toPublish)), `trades: ${character.name || character.id}`);
      store = merged || mergeOrders(remote, toPublish);
      character.tradeOutbox = outbox.filter(o => !store?.orders?.[o.id]);
    }
  } catch (err) {
    console.warn("[trades] sync skipped:", err?.message);
  }
  const ws = character.worldState;
  if (ws && news.length) {
    ws.news = ws.news || []; ws.unseenNews = ws.unseenNews || [];
    const stamped = news.map(n => stampNews(n, { day: ws.lastTickDay, worldDay, section: "yours" }));
    tellHere(character, stamped);
  }
  return { synced: true, store, news };
}

// ---------- CCODE-360: invitations between travelers ----------

/** ⛔ CCODE-360 — READ THE INVITATIONS, AND APPLY ANY ANSWER THAT HAS COME BACK TO THIS LEADER. Best-effort, never throws;
 *  the store is returned so the caller can show what has arrived. Answers become this character's news, once each. */
export async function syncInvitations({ character } = {}) {
  if (!syncEnabled() || !character?.id) return { synced: false, store: null };
  try {
    const store = await fetchRepoJSON(INVITES_PATH);
    const wd = (() => { try { return absoluteWorldDay(); } catch { return null; } })();
    const lines = applyAnswers(character, store, { worldDay: wd });
    const ws = character.worldState;
    if (lines.length && ws) {
      const stamped = lines.map(text => stampNews({ text, worldDay: wd }, { day: ws.lastTickDay, worldDay: wd, section: "elsewhere" }));
      tellHere(character, stamped);
    }
    return { synced: true, store, news: lines };
  } catch (err) {
    console.warn("[invitations] read skipped:", err?.message);
    return { synced: false, store: null };
  }
}

/** Send one (merged — Law 7). Throws on failure so the sender is told it did not go. */
export async function sendInvitation(inv) {
  if (!syncEnabled()) throw new Error("shared-world sync isn't set up");
  let merged = null;
  await pushMergedFile(INVITES_PATH, (remote) => (merged = mergeInvitation(remote, inv)), `invitation: ${inv.fromName} → ${inv.toName} (${inv.kind === "meet" ? "to meet up" : inv.bandName})`);
  return merged;
}
/** ⛔ CCODE-990: this character left a meeting place before the other came: how long they waited, and which way they went. Throws on failure. */
export async function noteMeetLeft(id, character, { waited = 0, toward = null } = {}) {
  if (!syncEnabled()) throw new Error("shared-world sync isn't set up");
  let merged = null;
  await pushMergedFile(INVITES_PATH, (remote) => (merged = leftMeetInto(remote, id, character?.id, { waited, toward })), `meet: ${character?.name} went on`);
  return merged;
}
/** ⛔ CCODE-989: answer a meet: the place chosen and the addressee's own days to it, or null for no. Only the addressee's answer lands, and only once. Throws on failure. */
export async function answerMeet(id, choice, character) {
  if (!syncEnabled()) throw new Error("shared-world sync isn't set up");
  let merged = null;
  await pushMergedFile(INVITES_PATH, (remote) => (merged = answerMeetInto(remote, id, choice, { byCharacterId: character?.id })), `meet answered: ${character?.name} — ${choice ? choice.name : "not now"}`);
  return merged;
}

/** Answer one — only the addressee's answer lands, and only once. Throws on failure. */
export async function answerInvitation(id, answer, character) {
  if (!syncEnabled()) throw new Error("shared-world sync isn't set up");
  let merged = null;
  await pushMergedFile(INVITES_PATH, (remote) => (merged = answerInto(remote, id, answer, { byCharacterId: character?.id })), `invitation answered: ${character?.name} — ${answer}`);
  return merged;
}

// ---------- SNG-BATCH-9 Phase 3: shared-world promotion + rating-lens ----------

const CANON_PATH = (region = "valley") => `world/canon/${region}.json`;

/** EARNED auto-promotion + the rating-lens read (best-effort, never throws). When sync is on:
 *   1. PROMOTE — every local nominated-tier entity that hasn't landed yet is contended into the
 *      shared-canon store: no collision → lands canonical; a collision fires the weighted opposed
 *      roll (realness vs realness; authored spine at a high floor) → winner canonical, loser a
 *      persisting variant/rumor. The contest runs INSIDE the merge callback against the freshly-
 *      read remote, so concurrent promoters never clobber (SHA-retry re-contests).
 *   2. READ — the resulting store is resolved through THIS viewer's rating-lens (at/below their
 *      ceiling; above-ceiling adapts down or filters absent; floors absolute) and returned as the
 *      viewer's slice for GM surfacing + hydration.
 *  Marks promoted local records idempotently (`_gen.promotedWorldDay` + `_gen.canonTier`) so a
 *  landed entity never re-promotes. Gated: promotes whenever candidates exist; refreshes the
 *  view at most once per elapsed world-day when there's nothing to promote (network thrift).
 *  region + authoredFor + now injectable for tests. */
/** ⛔ SNG-576 O2 (Erik) — "I want to be able to have the place look a certain way as I use my characters to
 *  build the world." A LOOK PROMOTED TO THE SHARED STORE, SO IT IS THE ONE EVERYONE SEES BY DEFAULT.
 *
 *  ⛑ THROUGH THE ONE SAFE DOOR, AND THAT IS NOT A STYLE CHOICE. SNG-552 §2 ruled it: a second door onto the
 *  canon store IS the bug, because a post-hoc write cannot re-run the weighted contest and the loser's weight
 *  is lost. So this is `pushMergedFile` on the SAME path `syncSharedCanon` uses, contesting against the
 *  freshly-read remote — two builders promoting different looks for the same inn meet the machinery the store
 *  already runs, rather than a second rule invented for images.
 *
 *  ⚠️ AND IT ONLY EVER TOUCHES AN ENTITY THAT IS ALREADY THERE. Promotion is EARNED — `promoteInto` decides
 *  what joins the shared world, and a look is a property OF a shared entity rather than a way to smuggle one
 *  in. A subject the store has never heard of returns `{ ok: false }` and says why.
 *
 *  ⛑ Best-effort and never throws: a picture is never worth breaking a turn for. */
export async function pushCanonLook({ entityId, url = null, appearance = null, by = null, worldDay = null, region = "valley", kind = null, authored = false, style = null, drawnFrom = null, ownWords = null, place = null, rating = null } = {}) {
  if (!syncEnabled()) return { ok: false, why: "sync is off — a canon look needs the shared world" };
  const id = String(entityId || "").trim();
  if (!id) return { ok: false, why: "nothing named" };
  let landed = null, missing = false, where = null;
  try {
    await pushMergedFile(CANON_PATH(region), (remote) => {
      // ⛔ CCODE-422: the decision is `applyCanonLook`'s — an entity the world promoted, or an AUTHORED subject's look in `store.looks`
      const r = applyCanonLook(ensureCanonStore(remote || {}, region), { entityId: id, kind, authored },
        (base) => canonLookRecord(base, { url, appearance, by, worldDay, style, drawnFrom, ownWords, where: place, rating }));   // CCODE-867: a craft's own place · CCODE-963: the rating a shared picture was drawn at
      if (r.missing) { missing = true; return null; }          // ⚠️ returning null aborts the write cleanly
      landed = r.landed; where = r.where;
      return r.store;
    }, `canon look: ${kind ? `${kind} ` : ""}${id}${by ? ` by ${by}` : ""}`);
  } catch (err) {
    return { ok: false, why: err?.message || "the shared world could not be reached" };
  }
  if (missing || !landed) {
    return { ok: false, why: "that is not in the shared world yet — something the game grew joins it when the world promotes it, and its look can go with it then" };
  }
  return { ok: true, entityId: landed.id || id, where, look: landed, image: landed.image || null, appearance: landed.appearance || null };
}

/** ⛔ CCODE-381 — A LEGEND'S FATE IS THE WORLD'S (shared lives, second stage). Erik: "The world changes for everyone."
 *
 *  ⚑ MEASURED: 33 legends live in two or more saves' worlds and the saves disagreed about 29 — the Undefeated stopped in two, active
 *  in one, wounded in two — because every save simulated the same people alone.
 *
 *  ⛑ `publish: false` READS the world's fates and adopts them — run before this world's pass, so a legend another world buried is
 *  not fought here. `publish: true` (after the pass) folds this world's fates into `world/people/valley.json` through the merge, by
 *  the one rule in `fates.js` every client applies the same way, writes only when something of this world's stands, and adopts what
 *  the fold decided. News for what this world did not see itself, within ten days. Authored legends only. Never throws. */
/** ⛔ CCODE-1145 (Erik, 12-18: "Yes") — WHAT PLAYERS DO TO THE POWERS, BOTH WAYS: this character's own account goes up when it says something new, everybody else's is read, and what is new in
 *  it is told to whoever would hear. Never throws. */
export async function syncPowerDeeds({ character, content = {} } = {}) {
  if (!character?.worldState || !syncEnabled() || !powersOn(content.rules)) return { synced: false };
  try {
    const ws = character.worldState, day = absoluteWorldDay(), mine = deedsOf(character, { day });
    let doc = null;
    if (deedsNew(ws.deedsSent || null, mine)) { await pushMergedFile(DEEDS_FILE, (remote) => { doc = addDeeds(remote, character.id, mine, { rev: character.rev }); return doc; }, `powers: what ${character.name || character.id} did`); ws.deedsSent = mine; }
    doc = doc || await fetchRepoJSON(DEEDS_FILE).catch(() => null);
    if (!doc?.players) return { synced: false };
    ws.worldDeeds = othersDeeds(doc, character.id);
    const all = powersFrom(content), reach = (n) => { const r = content.locations?.[n.locationId]?.regionId, here = content.locations?.[character.currentLocationId]?.regionId; return !!r && r === here; };
    const lines = deedNews(ws, ws.worldDeeds, { powers: all, worldDay: day }).filter(n => isKnownPower(character, n.powerId) || reach(n));
    if (lines.length) { const place = placeBagOf(ws, character, content); tellHere(character, lines.map(n => stampNews(n, { day: ws.lastTickDay ?? null, worldDay: day, place })), content); }
    return { synced: true, told: lines.length };
  } catch (err) { console.warn("[powers] what others did was not read:", err?.message || err); return { synced: false }; }   // prose-cap-ok: a console diagnostic
}

/** ⛔ CCODE-1142 — A GAME READS THE WORLD'S DAYS. What the engine kept is taken, its news is told through the one door, and what was aimed at this character is planted here. The four facts about
 *  them (`offstage.factsOf`) go up when they change. Never throws. → how many lines were told. */
export async function syncOffstage({ character, content = {} } = {}) {
  if (!character?.worldState || !syncEnabled() || !figuresOn(content.rules)) return { synced: false, told: 0 };
  try {
    const ws = character.worldState, day = absoluteWorldDay(), roster = worldRoster(ws, content), with_ = boundFigures(character, { content, roster });
    const facts = factsOf(character, { bound: with_.map(b => b.figureId), nemesis: nemesisIdOf(character), roster, day });
    if (factsStale(ws.offstageFacts, facts)) { await pushMergedFile(PLAYERS_FILE, (remote) => addFacts(remote, character.id, facts), `offstage: who walks with ${character.name || character.id}`); ws.offstageFacts = facts; }
    const state = await fetchRepoJSON(OFFSTAGE_FILE).catch(() => null);
    if (!state?.ws) return { synced: false, told: 0 };
    const lines = takeOffstage(character, state, { hears: (n) => !n.powerId || isKnownPower(character, n.powerId) });
    for (const n of companionWishNews(ws, ws.retrievalWanted || [], with_, day)) lines.push(n);
    if (lines.length) { const place = placeBagOf(ws, character, content); tellHere(character, lines.map(n => stampNews(n, { day: ws.lastTickDay ?? null, worldDay: n.worldDay ?? day, place })), content); }
    return { synced: true, told: lines.length };
  } catch (err) { console.warn("[offstage] the world's days were not read:", err?.message || err); return { synced: false, told: 0 }; }   // prose-cap-ok: a console diagnostic
}

export async function syncSharedFates({ character, content, publish = true, now = Date.now() } = {}) {
  let shared = false;
  try { shared = syncEnabled(); } catch { shared = false; }   // no storage at all (a harness, a locked-down browser) is no shared world
  if (!shared || !character?.worldState) return { synced: false, adopted: [], published: [] };
  const ws = character.worldState;
  const authoredIds = (content?.legends?.roster || []).map(f => f?.id).filter(Boolean);
  if (!authoredIds.length && !sharedPeopleOf(ws).length && !Object.keys(character.npcRegistry || {}).length) return { synced: false, adopted: [], published: [] };
  const by = { characterId: character.id || null, name: character.name || null };
  const cap = Number.isFinite(Number(content?.rules?.arcResponse?.mintCap)) ? Number(content.rules.arcResponse.mintCap) : 140;
  let store = null, published = [], peopleAdded = [];
  try {
    if (publish) {
      // ⛔ CCODE-384: the people this world made go up with the fates — a person already in the store keeps who they are
      const minePeople = sharedPeopleOf(ws);
      const mine = fatesOfWorld(ws, [...authoredIds, ...minePeople.map(f => f.id)], { by });
      // ⛔ CCODE-385: the lives this world has seen change go up with them
      // ⛔ CCODE-463 — AEVI'S §3, AND ERIK'S GO-AHEAD AFTER THE NAMING LANDED: "that will allow the gate to work
      // fine." Promote on either door — they GAVE a quest, or `met >= 3` — and publish WHO THEY ARE.
      // ⚠️ The giver is resolved through the same ladder that decides whether to credit one, so
      // "Warden Council bulletin (Lower Terrace)" resolves to nobody and is published as nobody; and a name
      // that is still a job title is refused even now, because a save older than the repair may hold one.
      const giverIds = new Set();
      for (const q of character?.quests || []) { const g = giverRegistryId(character?.npcRegistry, q?.giver); if (g) giverIds.add(g); }
      const promote = promotableIds(character, { giverIds, atMet: 3, isRole: looksLikeRole });
      const myLives = livesOfWorld(character, sharedPersonIds(content, character), { by, introduce: promote });
      await pushMergedFile(FATES_PATH, (remote) => {
        const people = foldPeople(remote, minePeople);
        const lives = foldLives(people.store, myLives);
        const folded = foldFates(lives.store, mine);
        store = folded.store; published = folded.changed; peopleAdded = people.added;
        return (folded.changed.length || people.added.length || lives.changed.length) ? folded.store : null;   // nothing of this world's stands: no write
      }, `people: who ${character.name || character.id}'s world saw come into the story, and what became of the valley's legends`);
    } else {
      store = await fetchRepoJSON(FATES_PATH);
    }
  } catch (err) {
    console.warn("[fates] shared-fates sync skipped:", err?.message);
    return { synced: false, adopted: [], published: [] };
  }
  const worldDay = absoluteWorldDay(now);
  // ⛔ CCODE-384: people FIRST — someone another world brought into the story joins this roster before their fate is read
  const joined = adoptPeople(ws, store?.people || {}, { cap });
  const ids = [...authoredIds, ...sharedPeopleOf(ws).map(f => f.id)];
  const roster = worldRoster(ws, content);
  const adopted = adoptFates(ws, store?.fates || {}, ids, { by, nemesisId: nemesisIdOf(character) });   // ⛔ SNG-648 §3.2
  // ⛔ CCODE-385: and what is true of the people this character knows — a death written on, a new role held beside what they know
  const lived = adoptLives(character, store?.lives || {}, { ids: sharedPersonIds(content, character), by });
  // a death the world recorded is this world's landmark too — the gate that keeps deaths rare reads it
  for (const a of adopted) if (a.after?.status === "dead" && Number.isFinite(a.atWorldDay)) ws.lastEpicDeathDay = Math.max(Number(ws.lastEpicDeathDay) || 0, a.atWorldDay);
  // ⚠️ A SAVE'S FIRST READ IS SILENT: it takes the world as it is. After that, only what happened since its last read is news.
  const lastRead = Number.isFinite(Number(ws.fatesReadWorldDay)) && ws.fatesReadWorldDay !== null ? Number(ws.fatesReadWorldDay) : null;
  // ⛔ CCODE-1142: what the one engine did is told with its own day (`syncOffstage`); here only what a PLAYER did to a figure, in another game
  const theirs = figuresOn(content.rules), byPlayers = theirs ? adopted.filter(a => a.after?.fateBy?.characterId !== "world") : adopted;
  const news = lastRead == null ? [] : [...(theirs ? [] : birthNews(joined, { worldDay, sinceWorldDay: lastRead - 1 })),
    ...fateNews(byPlayers, { roster, content, worldDay, sinceWorldDay: lastRead - 1 }),
    ...lifeNews(lived, { sinceWorldDay: lastRead - 1 })];
  ws.fatesReadWorldDay = worldDay;
  if (news.length) {
    ws.news = ws.news || []; ws.unseenNews = ws.unseenNews || [];
    const stamped = news.map(n => stampNews(n, { day: ws.lastTickDay, worldDay, section: "world", place: placeBagOf(ws, character, content) }));   // CCODE-398: placed
    tellHere(character, stamped, content);
  }
  return { synced: true, adopted, published, joined, peopleAdded, lived, news };
}

export async function syncSharedCanon({ character, profile, content, region = "valley", now = Date.now(), authoredFor = null, readNow = false } = {}) {
  if (!syncEnabled() || !character) return { synced: false, promoted: [], view: [] };
  if (!character.worldState) character.worldState = initWorldState(1);
  const ws = character.worldState;
  const worldDay = absoluteWorldDay(now);
  const candidates = promotionCandidates(character);
  // ⛔ CCODE-422: `readNow` — a page that has not read the shared world THIS SESSION reads it, whatever day the save last did. The day is
  // stamped on the SAVE, so a reload the same day skipped the read and the page held no canon at all until tomorrow.
  const dueForRead = readNow || ws.lastCanonWorldDay == null || (worldDay - ws.lastCanonWorldDay) >= 1;
  if (!candidates.length && !dueForRead) return { synced: false, promoted: [], view: [] };

  const authored = authoredFor || ((type) =>
    type === "npc" ? (content?.npcs || {}) :
    type === "location" ? (content?.locations || {}) :
    type === "arc" ? Object.fromEntries((content?.greaterArcs || []).map(a => [a.id, a])) : {});

  let store = null;
  let promoted = [];
  try {
    if (candidates.length) {
      // promote inside the merge: contest against the FRESHLY-read remote; a concurrent write
      // triggers a re-read + re-contest (pushMergedFile), so promoters never clobber.
      let lastResults = [];
      await pushMergedFile(CANON_PATH(region), (remote) => {
        const s = ensureCanonStore(remote || {}, region);
        const out = promoteInto(s, candidates, { authored, worldDay });
        lastResults = out.results;
        return out.store;
      }, `canon: ${candidates.length} promotion(s) from ${character.name || character.id}`);
      promoted = lastResults;
      // mark local records landed (idempotent) — buildCanonRecord keeps the source id, so a
      // result's entityId is exactly its local record's id — so it never re-promotes.
      for (const r of lastResults) {
        const target = candidates.find(c => c.record.id === r.entityId)?.record;
        if (target?._gen && typeof target._gen === "object") { target._gen.promotedWorldDay = worldDay; target._gen.canonTier = r.outcome === "variant" ? "variant" : "canonical"; } // SNG-216: never write onto a malformed (boolean) _gen
      }
      // re-read the consolidated store for the viewer slice
      store = await fetchRepoJSON(CANON_PATH(region));
    } else {
      store = await fetchRepoJSON(CANON_PATH(region));
    }
  } catch (err) {
    console.warn("[canon] shared-canon sync skipped:", err.message);
    return { synced: false, promoted, view: [] };
  }
  ws.lastCanonWorldDay = worldDay;
  const view = store ? canonForViewer(ensureCanonStore(store, region), profile) : [];
  // ⛔ CCODE-422: and the world's looks for authored subjects, which are not entities and so are not in the view
  const looks = store ? (ensureCanonStore(store, region).looks || {}) : {};
  return { synced: true, promoted, view, looks, store };
}

/** ⛔ CCODE-1157 (Erik 12-18: "an option to release unplayed characters into the world"): a character let go into the shared world as a person of it, and taken up again. Through the canon's own merge, against what is
 *  there now, so two games can't both put somebody under one name. → `{ ok, why? }`. Never throws. */
export async function releaseIntoWorld(person, { authored = {}, region = "valley", now = Date.now(), push = pushMergedFile } = {}) {
  let got = { ok: false, why: "the shared world couldn't be reached. Try again in a moment" };
  try { const worldDay = absoluteWorldDay(now); await push(CANON_PATH(region), (remote) => { got = settleIn(ensureCanonStore(remote || {}, region), person, { authored, worldDay }); return got.ok ? got.store : null; }, `canon: ${person.name} lives in the world now`); return { ok: got.ok, ...(got.why ? { why: got.why } : {}) }; }
  catch (err) { console.warn("[release]", err?.message || err); return { ok: false, why: "the shared world couldn't be reached. Try again in a moment" }; }
}
export async function takeFromWorld(character, { region = "valley", push = pushMergedFile } = {}) {
  try { await push(CANON_PATH(region), (remote) => { const s = ensureCanonStore(remote || {}, region); return takeOut(s, character.id) ? s : null; }, `canon: ${character.name} is being played again`); return { ok: true }; }
  catch (err) { console.warn("[release]", err?.message || err); return { ok: false, why: "the shared world couldn't be reached. Try again in a moment" }; }
}

/** CCODE-769 (po/SPEC_aevi_said_and_shown.md, session 5) — A LIE A CRAFT HOLDS FOR A WHOLE PEOPLE IS HELD IN EVERYBODY'S GAME, and whoever
 *  sees through it breaks it for everybody (engine/held_world.js). Through the same merge as everything else in the canon file, and written
 *  only when this game has something new to say. `store`: the canon as `syncSharedCanon` has just read it. The only
 *  news it makes is about this character's own lies. Never throws. */
export async function syncHeld({ character, viewer = {}, rating = null, store = null, region = "valley", now = Date.now() } = {}) {
  let shared = false;
  try { shared = syncEnabled(); } catch { shared = false; }
  if (!shared || !character?.worldState) return { synced: false };
  const ws = character.worldState, worldDay = absoluteWorldDay(now), day = readClock(character.clock).day, out = heldToSend(character, { worldDay, rating });
  try {
    if (out.rows.length || out.ends.length) {
      await pushMergedFile(CANON_PATH(region), (remote) => { store = ensureCanonStore(remote || {}, region); return foldHeld(store, out, { worldDay }) ? store : null; }, `canon: what people believe, from ${character.name || character.id}`);
      for (const { f } of out.rows) f.sent = [f.status, f.lasts, f.breaksIf].join("|");
      for (const { f } of out.ends) f.sent = "world";
    }
  } catch (err) {
    console.warn("[held] shared sync skipped:", err?.message);   // not marked sent, so it goes next time
    return { synced: false };
  }
  if (!store) return { synced: false };   // nothing to say and nothing freshly read: what was read last stands
  const { news, elsewhere } = takeHeld(character, store, { worldDay, day, viewer });
  ws.heldAbroad = elsewhere;
  if (news.length) {
    ws.news = ws.news || []; ws.unseenNews = ws.unseenNews || [];
    const stamped = news.map(n => stampNews(n, { day: ws.lastTickDay, worldDay, section: "yours" }));
    tellHere(character, stamped);
  }
  return { synced: true, sent: out.rows.length + out.ends.length, news, elsewhere };
}

// ---------- SNG-BATCH-9 Phase 2: living advancement (offscreen) ----------

/** Advance ESTABLISHED-tier generated entities while the player was away. Gated by the
 *  Phase-1 engagement governor (only established/nominated advance — fresh/dormant stay put)
 *  and by REAL-time elapsed world-days (the far world ages in real time, SNG-041). Each
 *  development is imagined per the entity's want/tension + disposition (derives-never-
 *  fabricates — no drastic/contradicting/future-dated turns), applied as an accumulated
 *  fact on the entity's codex node + an away-digest item DATED on the shared absolute clock
 *  (on-or-before now). Never throws. evolveFn + now injectable for tests. */
// SNG-198 §2: the missing HALF of SNG-021 (specced 2026-07-07, never built — `wantProgress` was 0 hits
// repo-wide). An offscreen figure's want now carries a COUNTER that persists between ticks, so a thread
// ripening across four ticks is measurably further along than after one, and the model can SEE how far it
// has travelled when it writes the fifth. The `progress|stall|problem|done` enum is Path A's proven shape
// (delegated work), extended to the generated population. A want that reaches the threshold RESOLVES —
// resolution is a legitimate end, not a loop that ripens forever. UNGUARDRAILED (§4b): a stall is a real
// stall, a problem real; nothing softened to keep the world tidy.
const WANT_OUTCOMES = ["progress", "stall", "problem", "done"];
const WANT_THRESHOLD = 4; // progress steps to resolve a want (tunable). "Four ticks of a thread ripening."

/** The persistent per-figure want state, keyed by entityId on worldState. Pure accessor + mutator. */
function wantState(ws, id) {
  ws.wantProgress = ws.wantProgress || {};
  return ws.wantProgress[id] || (ws.wantProgress[id] = { progress: 0, status: "active", updatedWorldDay: null });
}
/** Apply one offscreen outcome to a figure's want state. Returns { moved, resolved } — `moved` is whether
 *  the countable state changed (drives whether it is news vs pure colour). Pure but for the ws mutation. */
export function applyWantOutcome(ws, id, outcome, worldDay) {
  const st = wantState(ws, id);
  if (st.status === "resolved") return { moved: false, resolved: true };
  let moved = false;
  if (outcome === "progress") { st.progress += 1; moved = true; }
  else if (outcome === "done") { st.progress = WANT_THRESHOLD; moved = true; }
  // stall / problem: the note is real, the counter does not advance (a stall is a stall — §4b)
  if (st.progress >= WANT_THRESHOLD) st.status = "resolved";
  st.lastOutcome = outcome;
  st.updatedWorldDay = worldDay;
  return { moved, resolved: st.status === "resolved" };
}
// ---------- SNG-208: legends as living actors — they move the arcs, and each other ----------

/** A figure's EFFECTIVE epic status, with expiry: a `wounded` epic recovers after `woundedUntilDay`, a
 *  `stopped` one after `stoppedUntilDay`; `dead` is permanent. Pure read (does not mutate). */
export function effectiveEpicStatus(ws, id, worldDay) {
  const st = ws?.epicStatus?.[id];
  if (!st || st.status === "active") return "active";
  if (st.status === "dead") return "dead";
  if (st.status === "wounded") return (st.woundedUntilDay != null && worldDay >= st.woundedUntilDay) ? "active" : "wounded";
  if (st.status === "stopped") return (st.stoppedUntilDay != null && worldDay >= st.stoppedUntilDay) ? "active" : "stopped";
  return "active";
}

const EPIC_PUSH_CAP = 6;
/** SNG-208 §3a: an epic's offscreen action leans on its `arcAffinity` arc — the ambient pressure the arcs
 *  breathe even in a session where the player never touches an arc quest. Accumulated LOCALLY (offscreen
 *  developments are already per-player-generated, so folding this into the local arcStageNow keeps it
 *  consistent and works offline — no cross-player double-count). A `stopped` epic pushes nothing this cycle;
 *  a `wounded` one pushes at half. Returns the applied push or null. */
/** CCODE-111 — A LEGEND HAS LIMITED ATTENTION AND MORE THAN ONE THING THEY CARE ABOUT.
 *
 *  Erik: "legends and epics also have limited attention — if they get pulled from one arc to help another,
 *  that gives the opposite side an advantage on the one they left. They should care about more than one of
 *  course, but every time is a decision about where they spend their attention, and they have primary
 *  driving wants and needs."
 *
 *  A fixed `arcAffinity` is a POSITION, not a person: it made every legend push the same arc forever, which
 *  is why the census was a standoff that only a player could break. Attention turns each pass into a CHOICE,
 *  and the choice has a cost — the arc you left is a seat you vacated, and the other side gains it for free.
 *
 *  Reads `arcAffinities: [{arcId, dir, weight}]` when authored, and falls back to the single `arcAffinity`,
 *  so existing content behaves exactly as before: one care, all attention, every pass. */
/** CCODE-113 — AN ARC IS CONTESTED WITH THE GAME'S OWN DICE.
 *
 *  Erik: "I want there to be some stochastic element... that should be some sort of simulated battle that
 *  uses the game mechanics with rolls so the outcomes are not predetermined."
 *
 *  Right, and it is the piece that makes worlds DIVERGE. Until now an arc was arithmetic: the same figures
 *  with the same weights produced the same equilibrium in every world, because nothing was ever rolled. Now
 *  the leading figure on each side of a contested arc fights a REAL `battleRound` — the same function, the
 *  same margins, the same rails the player's own contests run on. A legend can lose to someone weaker on a
 *  bad night, and that is the whole point.
 *
 *  Using the real engine rather than a bespoke die-roll is deliberate: a second combat model would drift from
 *  the one players learn, and the first time it disagreed nobody would know which was right.
 *
 *  Returns a signed multiplier for the winner's push and the loser's — the MARGIN decides how decisive the
 *  exchange was, so a near-thing barely moves the arc and a rout moves it hard. Pure; rng injected. */
export function contestArc({ pro, con, sb, rules, steps, rng = Math.random }) {
  if (!pro || !con || !sb) return null;
  const sheetFor = f => synthesizeOpponentSheet({
    name: f.name || f.id,
    threat: 30 + (Number(f.legend?.weight ?? f.weight) || 5) * 8,   // a legend's standing IS their threat
    tacticTags: f.tacticTags || [],
  }, sb);
  const declFor = f => ({ function: "strike", tier: Math.max(1, Math.round((Number(f.legend?.weight ?? f.weight) || 5) / 2)),
    attribute: "practical", intensity: "standard", name: f.name || f.id });
  let out = null;
  try {
    out = battleRound({
      // ⛔ SNG-572 (Erik) — THESE TWO CALLS WERE BARE, AND IT IS A LEGEND FIGHT. `sheetFor` derives a level from
      // `cfg.tierFloor` — the authored tier's own floor — and with no cfg every figure falls to LEVEL 1.
      // ⚡ MEASURED: 58 OF 98 AUTHORED NPCs GET A DIFFERENT LEVEL FROM A BARE CALL. Maren Ossitide is authored `epic`,
      // whose floor is 40; bare she fought at 1. So two legends contesting an arc met as first-day novices, the
      // `threat` line two lines above correctly read their legend weight, and the sheets underneath did not.
      // ⚠️ AND `rules` WAS ALREADY IN SCOPE — the caller passes `content.rules`, so the bag was here the whole time.
      // ⛑ `rules.npcStanding` is the one bag carrying BOTH `tierFloor` and `tierSignals`; there is no other.
      playerSheet: sheetFor(pro, { cfg: rules?.npcStanding || {} }), oppSheet: sheetFor(con, { cfg: rules?.npcStanding || {} }),
      playerDecl: declFor(pro), oppDecl: declFor(con),
      state: { momentum: 0, effects: [], opponentHealth: 99 },
      rules, sb, steps, rng,
    });
  } catch { return null; }   // a contest that cannot roll must never break the world clock
  if (!out?.roundWinner) return { proMult: 1, conMult: 1, drawn: true };
  // The margin is the story: a hair-thin win nudges, a decisive one shoves. Bounded so one bad night for a
  // legend cannot erase an arc.
  const gap = Math.abs((out.player?.margin || 0) - (out.opponent?.margin || 0));
  const swing = Math.max(0.4, Math.min(2.2, 1 + gap / 25));
  return out.roundWinner === "player"
    ? { proMult: swing, conMult: 1 / swing, winner: pro.id, margin: gap }
    : { proMult: 1 / swing, conMult: swing, winner: con.id, margin: gap };
}

/** SNG-298: a figure's cares as they are NOW — the evolved list if the world has moved them, else what was
 *  authored. ⚠️ Every reader must come through here or an evolved care is a record nothing acts on: the
 *  shift would be written, reported in the news, and then ignored by the next pass. */
export function currentCares(ws, figure) {
  // SNG-303b — A CRUSADE IS PAID IN COMMITMENT, AND THIS IS WHERE THE BILL LANDS. Aevi's spec: "a crusader
  // abandons their other arcs entirely for the duration — the attention budget goes to ZERO on everything
  // else. So a crusade CREATES VACANCIES on the crusader's own side."
  //
  // ⚠️ The price is not a penalty bolted on beside the mechanic — it is the ORDINARY cost of attention,
  // charged in full, through machinery that already existed. A figure on crusade cares about exactly one
  // thing; every other front they held falls out as `unattended`, which the attention pass already counts as
  // a vacated seat. Nothing new had to learn what a crusade is.
  //
  // ⚠️ BOTH `arcId` AND `dir`, or `affinitiesOf` filters it straight back out and the crusade is a record
  // nothing acts on. That exact shape has been got wrong three times in this file.
  const crusade = ws?.crusades?.[figure?.id];
  if (crusade?.arcId && crusade?.dir) return [{ arcId: crusade.arcId, dir: crusade.dir }];
  const evolved = ws?.figureCares?.[figure?.id];
  return Array.isArray(evolved) && evolved.length ? evolved : affinitiesOf(figure);
}

/** ⛔ A DIRECTION IS A SIGNED NUMBER, AND EIGHT AUTHORED ROWS SPELL IT `"+"` / `"-"`.
 *
 *  Found while gating SNG-431 §2: four figures (the god-named ones in `tradition_epics.json`) carried
 *  `arcPush: NaN` — permanently, silently — because `aff.dir * weight` on the string `"-"` is NaN. And it is
 *  worse than a dead push: `s.care.dir > 0` is FALSE for `"+"`, so a figure authored to push FOR something
 *  was counted on the side against it, and `Math.sign("-")` is NaN wherever urgency is computed.
 *
 *  ⚠️ THE READER OWNS THE CONTRACT — this repo's own rule, and the reason this is normalised here rather
 *  than only in the eight rows: the next authored `"+"` should read correctly instead of poisoning an arc.
 *  The rows are being fixed too; this is what stops it mattering. */
export function dirSign(dir) {
  if (typeof dir === "number") return Number.isFinite(dir) ? dir : 0;
  const s = String(dir ?? "").trim().toLowerCase();
  if (s === "+" || s === "pro" || s === "for") return 1;
  if (s === "-" || s === "con" || s === "against") return -1;
  const n = Number(s);
  return Number.isFinite(n) && s !== "" ? n : 0;
}

export function affinitiesOf(figure) {
  const many = Array.isArray(figure?.arcAffinities) ? figure.arcAffinities : null;
  const list = (many && many.length ? many : [figure?.arcAffinity]).filter(a => a?.arcId && a?.dir);
  // ⚠️ NORMALISE, DO NOT DROP. My first cut filtered out any row `dirSign` could not read, which is a bigger
  // change than the fix: `"pro"` is a fourth spelling living in a fixture, and dropping it took a legendary
  // guardian out of SNG-311 entirely. A row this cannot read is left exactly as it was — the same truthiness
  // filter above has always let it through, and silently changing what reaches other readers is how a small
  // fix becomes a regression.
  return list.map(a => { const d = dirSign(a.dir); return d === 0 || d === a.dir ? a : { ...a, dir: d }; });
}

/** SNG-306 — THE PRICE OF STANDING HIGH. Erik: *"striking isn't just about the back line… between arc pushes
 *  there are ever present assassination risks — duel to the death challenges etc. we can use these to keep
 *  the Mythicals under control."*
 *
 *  THE MEASURED PROBLEM (BRIEF_world_presets, 2026-08-05): mythics go 1.0 → 1.8 → 13.5 → 20.3 across 1/2/4/8
 *  world-years. Nothing applied pressure at the top — deeds only accumulate, and the only way down was to
 *  stop caring entirely. The ladder had a floor and no ceiling.
 *
 *  This is the ceiling, and it is not a decay term. Erik's shape is better than a decay because it is a
 *  STORY: standing high is what draws people who want what you have. A challenge is a duel with a name on
 *  each side, it resolves through the same injury model as everything else, and losing it can kill you.
 *
 *  ⛔ DIRECTIVE SNG-280 — PROMINENCE, NOT MERIT. The rate is keyed to the RUNG and nothing else. A mythic of
 *  the Maw and a mythic who has spent forty years mending the same wall are challenged at exactly the same
 *  rate, because what draws a challenger is that you are worth beating. Nothing here reads alignment,
 *  tradition, or what the standing was earned doing.
 *
 *  Pure: reads the field and the dials, returns the pairing. Every mutation stays with the caller. */
export function planChallenge({ figure, pool = [], tierOf: tierFn = (f) => f?.tier, cfg = {}, rng = Math.random } = {}) {
  const rung = tierRank(tierFn(figure));
  const byTier = cfg.challengeByTier || {};
  const t = tierFn(figure);
  const chance = Number(byTier[t === "leader" ? "heroic" : t]);
  if (!Number.isFinite(chance) || chance <= 0) return null;
  if (rng() >= chance) return null;

  // ⚠️ THE CHALLENGER COMES FROM BELOW, AND NOT FROM FAR BELOW. Someone must have something to gain (so not a
  // peer or better) and a reason to think they can (so not four rungs down). `reach` is the window.
  const reach = Number.isFinite(cfg.challengerReach) ? cfg.challengerReach : 2;
  const candidates = pool.filter(c => {
    if (!c || c.id === figure?.id) return false;
    const r = tierRank(tierFn(c));
    return r < rung && r >= rung - reach;
  });
  if (!candidates.length) return null;
  // The hungriest of those who could: the closest below, since they have the least distance to make up.
  const best = candidates.sort((a, b) => tierRank(tierFn(b)) - tierRank(tierFn(a)));
  const band = best.filter(c => tierRank(tierFn(c)) === tierRank(tierFn(best[0])));
  return { defender: figure, challenger: band[Math.floor(rng() * band.length)] || band[0], rung };
}

/** SNG-310 — SOMEBODY IS OUT TO GET YOU. Erik: *"yes the player can be struck, but that event is a GM
 *  narrated encounter. The fact that someone is out to get you triggers it though."*
 *
 *  ⛔ SO THE WORLD ENGINE MARKS, AND NEVER RESOLVES. That is Design Law 1 exactly — the GM narrates and
 *  proposes; the engine never advances a scene on the player's behalf. Every other strike in the valley
 *  settles offscreen through `resolveEpicClash` because both parties are offscreen. One aimed at the PLAYER
 *  cannot: resolving it would decide a fight the player never got to be in, which is the one thing this
 *  codebase does not do.
 *
 *  What the engine produces instead is a THREAT — a named sender, an arc, a kind, a day. That is the trigger.
 *  The encounter is the GM's to narrate, and everything needed to make it COST something already exists:
 *  `aggressorKind: assassin` decides what happens if the player goes down (finishing them was the errand, at
 *  8× a duelist's rate), the threat band puts a warning and a forced Decline in front of it, and the
 *  incapacitation ladder catches them if it goes badly.
 *
 *  ⚠️ THE TWO KINDS DIVERGE HERE, AND IT FALLS OUT OF THE MODEL RATHER THAN BEING INVENTED FOR THE PLAYER.
 *  A CRUSADE IS DECLARED — the player is told, because being told is what a crusade IS. A QUIET strike is
 *  not: they learn it when it arrives. `announced` carries exactly that difference. */
/** The id the player wears when they stand in a strike pool. Never a real figure id, and never added to
 *  `living` — the player must be REACHABLE by a strike without being dragged into melee, casualties or
 *  promotion, none of which the offscreen world may decide for them. */
export const PLAYER_MARK_ID = "__player__";

/** ⛔ SNG-598 — HOW MANY OF THOSE SENT WOULD RATHER DIE THAN TALK. Aevi: "An assassin who always yields… Then it is a cutscene with a
 *  dice roll in it. Some should die fighting and take the name with them — which is what makes the ones who talk worth something."
 *  A knife in the dark is paid, and paid to keep quiet; a crusader is proud of it. ⬜ Dials for Aevi to author; not read from
 *  rules until they are, so no phantom control. */
const DIES_FIGHTING = { quiet: 40, crusade: 20 };

/** Plant a strike on the player — the scene's seed. Deterministic, so the same strike is the same scene however often it is read. */
export function plantPlayerStrike(ws, { arcId, kind, sender, guard = null, worldDay = null } = {}) {
  if (!ws || !sender) return null;
  const k = kind === "crusade" ? "crusade" : "quiet";
  const t = { arcId, kind: k, sender: sender.id, senderName: sender.name || null,
    // A CRUSADE IS DECLARED AND A KNIFE IS NOT — the player is told about one and not the other (SNG-310); a quiet one arrives
    // without warning (SNG-598 §4: "If the feed pre-announces an ambush, there is no ambush").
    announced: k === "crusade", worldDay, resolved: false,
    ...(guard ? { guardId: guard.id, guardName: guard.name || null } : {}),
    diesFighting: pickIndex(`${sender.id}|${arcId}|${worldDay}|dies`, 100) < DIES_FIGHTING[k] };
  (ws.pendingStrikes ||= []).push(t);
  return t;
}

export function threatToPlayer(ws, content = {}) {
  const pending = (ws?.pendingStrikes || []).filter(t => t && !t.resolved);
  if (!pending.length) return null;
  const declared = pending.filter(t => t.announced);
  const arcName = (id) => (content?.greaterArcs || []).find(a => a?.id === id)?.name || id;
  return {
    // ⛔ SNG-598 — EACH STRIKE AS THE SCENE IT WILL BE, for the GM alone: who will be there, and what the one sent knows if they live
    // and break. The player is told none of this; the scene tells them what it tells them.
    scenes: pending.map(t => ({ announced: !!t.announced, over: arcName(t.arcId), guard: t.guardName || null, sentBy: t.senderName || t.sender || null,
      diesFighting: !!t.diesFighting, moreComing: pending.length - 1,
      breaks: t.kind === "crusade" ? "readily — a declared strike is something they are proud of" : "hard — a quiet strike is paid for, and paid to stay quiet" })),
    marked: true,
    count: pending.length,
    // What the player may be TOLD. A quiet strike counts toward `unseen` and names nobody.
    known: declared.map(t => ({ sender: t.senderName || t.sender, arcId: t.arcId, since: t.worldDay })),
    unseen: pending.length - declared.length,
    // ⛔ AN ENCOUNTER SEED, NOT AN ENCOUNTER. The GM decides when and how this comes to a head.
    seed: {
      aggressorKind: "assassin",
      threat: "grave",
      why: declared.length
        ? `${declared[0].senderName || "someone"} has declared against you over ${declared[0].arcId}`
        : "someone has been sent, and they did not announce it",
    },
  };
}

/** ⛔ SNG-598 — WHEN THE SCENE HAS COME TO A HEAD. The GM ran it — a paragraph or a fight — and says how it ended; the oldest strike
 *  is the one resolved. What was owed happens now and not before: the guard's deed, and the player learning who it was that stood
 *  in the way (Aevi, O4: "the one thing my news-line version got right… should survive as the aftermath, not the event"); and, only
 *  if the one sent YIELDED and was made to talk, who sent them and over what — which exposes a quiet sender, as failing always has.
 *  Writes the aftermath into the world's own news (so its cap holds) and returns it. */
export function resolvePlayerStrike(character, op = {}, { worldDay = null, content = {} } = {}) {
  const ws = character?.worldState;
  const t = (ws?.pendingStrikes || []).find(x => x && !x.resolved);
  if (!t) return { ok: false, why: "nobody has been sent" };
  const outcome = ["killed", "yielded", "fled", "driven_off"].includes(op?.outcome) ? op.outcome : "driven_off";
  const told = outcome === "yielded" && op?.told === true;
  Object.assign(t, { resolved: true, outcome, told, resolvedDay: worldDay });
  const arcName = (content?.greaterArcs || []).find(a => a?.id === t.arcId)?.name || t.arcId;
  const news = [];
  if (t.guardId) {
    creditDeed(ws, t.guardId, "guardIntercept", { worldDay, playerInvolved: true });   // they stood over the PLAYER — a deed the player's story touched
    news.push({ text: `It was ${t.guardName || "someone"} who stood between you and the blade.`, worldDay, tier: "event", section: "yours", figureId: t.guardId });
  }
  if (told) {
    if (t.kind === "quiet") (ws.figureExposure ||= {})[t.sender] = { arcId: t.arcId, knownTo: PLAYER_MARK_ID, worldDay, untilDay: (Number(worldDay) || 0) + 180 };
    news.push({ text: `The one sent for you talked: ${t.senderName || "someone"} sent them, over ${arcName}.`, worldDay, tier: "event", section: "yours", figureId: t.sender });
  }
  const stamped = news.map(n => stampNews(n, { day: ws.lastTickDay ?? null, worldDay, place: placeBagOf(ws, character, content) }));   // CCODE-398: placed
  if (stamped.length) {
    ws.news = ws.news || [];
    tellHere(character, stamped, content);   // the one stamper, the one writer's shape (smoke 431/3)
  }
  return { ok: true, outcome, told, news: stamped };
}

/** ⛔ SNG-598 part two — WHEN THE STRIKE IS A FIGHT. Erik: "a fight that happens with you and your party — with the extra guard helping.
 *  Either way, if you win and the assailant isn't killed, you should then be able to interrogate them."
 *  The GM marks the fight (`newEncounter.strike`); this seats the guard on the player's side as a real combatant — sheeted exactly as
 *  `contestArc` sheets a legend, so there is one model of what a legend is in a fight — and decides whether the one sent can yield:
 *  never if they are marked to die fighting; otherwise at a share of their own pool unless the GM gave one (Aevi: "the encounter
 *  wants a yieldAtFraction rather than a fight to the death"). Pure; null when this is not the strike or nobody has been sent. */
export const STRIKE_YIELD_FRACTION = 0.3;
export function strikeSceneSetup(def, character, { content = {}, sb = null } = {}) {
  if (!def?.strike) return null;
  const ws = character?.worldState || {};
  const t = (ws.pendingStrikes || []).find(x => x && !x.resolved);
  if (!t) return null;
  const { yieldAtFraction, ...rest } = def.opponent || {};
  const gaveYield = Number(rest.yieldAt) > 0 || Number(yieldAtFraction) > 0;
  const opponent = t.diesFighting ? { ...rest, yieldAt: 0 }
    : gaveYield ? { ...rest, ...(Number(yieldAtFraction) > 0 ? { yieldAtFraction } : {}) }
    : { ...rest, yieldAtFraction: STRIKE_YIELD_FRACTION };
  const summons = [];
  const f = t.guardId ? worldRoster(ws, content).find(x => x.id === t.guardId) : null;
  if (f && sb) {
    const sheet = synthesizeOpponentSheet({ name: f.name || f.id, threat: 30 + (Number(f.legend?.weight ?? f.weight) || 5) * 8, tacticTags: f.tacticTags || [] }, sb);
    summons.push({ ...sheet, id: `guard-${f.id}`, name: f.name || f.id, figureId: f.id, guest: true, count: 1, contributions: ["MARTIAL"] });
  }
  return { def: { ...def, opponent }, summons, scene: { arcId: t.arcId, sender: t.sender, guardId: t.guardId || null, diesFighting: !!t.diesFighting } };
}

/** SNG-311 — AND SOMEONE MAY STAND OVER YOU. Erik: *"if you get marked for a strike, you can also be chosen
 *  as warranting a guardian, or several… plus it gives a lot of use of the various hiding and warding
 *  skills. Feels very VIP and end game, but could be mid game too."*
 *
 *  ⛔ THE SYMMETRY WAS ALREADY IN THE MODEL AND THE PLAYER WAS THE ONE EXCEPTION. A marked FIGURE gets a
 *  guard — `guardIntercept`, weight 3, and "standing still is its own cost: they are not pushing while they
 *  watch." The player was the only marked party nobody could stand over. This closes that with the rule the
 *  rest of the valley already runs on: somebody who shares your care comes, and they pay a front to do it.
 *
 *  ⚠️ IT IS THE RETRIEVAL RULE, NOT A NEW ONE. `attemptRetrievals` picks who goes into the dark for you by
 *  "someone who stood on the same side of something", highest rung first. A guardian is that same sentence
 *  pointed at the living — which means a guardian is never a stranger the engine invented, but someone whose
 *  stake the world can already name.
 *
 *  ⛔ AND IT RESOLVES NOTHING. Like the threat itself (SNG-310) this MARKS: it says who has put themselves
 *  between the player and what is coming. Whether they arrive in time, whether the player hid well enough,
 *  whether a ward held — that is the encounter, and the encounter is the GM's. Erik's "use of the hiding and
 *  warding skills" lives exactly there, in a scene the player plays rather than a roll the world makes. */
export function guardiansFor(ws, roster = [], worldDay = 0, cfg = {}) {
  if (!threatToPlayer(ws)) return null;                    // nobody stands over an unmarked person
  const threats = (ws.pendingStrikes || []).filter(t => t && !t.resolved && t.arcId);
  const arcs = new Set(threats.map(t => t.arcId));
  if (!arcs.size) return null;

  // Someone who stood on the same side of something — the retrieval rule, pointed at the living.
  // ⛔ SNG-597 §2: AND THE SAME SIDE, not merely the same arc — someone on the sender's own side of it is the last person to stand
  // over the one they sent at. The player's side is the other side of the sender's own care on that arc; where the sender's care
  // cannot be read, the arc alone decides, as before. The sender never guards against their own strike.
  const byId = new Map((roster || []).filter(f => f?.id).map(f => [f.id, f]));
  const playerSide = new Map();
  for (const t of threats) {
    const s = byId.get(t.sender);
    const sd = s ? Math.sign(dirSign(currentCares(ws, s).find(c => c.arcId === t.arcId)?.dir)) : 0;
    if (sd) playerSide.set(t.arcId, -sd);
  }
  const senders = new Set(threats.map(t => t.sender).filter(Boolean));
  const able = (roster || []).filter(f => f?.id && f.id !== PLAYER_MARK_ID && !senders.has(f.id)
    && effectiveEpicStatus(ws, f.id, worldDay) === "active"
    && currentCares(ws, f).some(c => arcs.has(c.arcId) && (!playerSide.has(c.arcId) || Math.sign(dirSign(c.dir)) === playerSide.get(c.arcId))));
  if (!able.length) return { marked: true, guardians: [], note: "nobody who shares this fight is free to stand over you" };

  // ⚠️ HIGHEST RUNG FIRST, AND THAT IS WHERE "VERY VIP" COMES FROM — it is arithmetic, not flavour. A legend
  // choosing to stand still for you costs exactly what a legend standing still ever costs: they hold two
  // fronts (`attentionByTier`), and one of them is now you.
  const ranked = able.slice().sort((a, b) => tierRank(tierOf(ws, b)) - tierRank(tierOf(ws, a)));
  const many = Math.max(1, Math.min(Number(cfg.guardiansMax) || 3, ranked.length));
  return {
    marked: true,
    guardians: ranked.slice(0, many).map(f => ({
      id: f.id, name: f.name || f.id, tier: tierOf(ws, f),
      // WHY THEM — so a narrator can say the reason rather than assert the fact.
      shares: currentCares(ws, f).map(c => c.arcId).find(a => arcs.has(a)) || null,
    })),
    // ⛔ THE COST, NAMED. A guardian is not free protection; it is a front they are not pushing, the same
    // price `guardIntercept` has always carried. A player who accepts one is spending someone.
    cost: "each of them is standing still to do it — a front they are not pushing while they watch",
  };
}

/** SNG-304 — THE HOLDING STREAK. Erik: "a streak of holding could give an edge… something that builds to a
 *  point. It would get dropped down if interrupted."
 *
 *  Holding the SAME care across consecutive passes builds a counter; the counter adds to the push that care
 *  gets. It BUILDS TO A POINT — capped — so a long hold is strong, never unbounded.
 *
 *  ⚠️ THE EDGE IS ON PUSH ONLY, not on urgency. Urgency also decides who steps into a fight and who a striker
 *  aims at; folding the streak into it would quietly make constant people more warlike and more targeted,
 *  which is not what Erik asked for and not what the mechanic is about. */
export function holdEdge(streak, holdCfg = {}) {
  const per = Number.isFinite(holdCfg.perPass) ? holdCfg.perPass : 0.10;
  const cap = Number.isFinite(holdCfg.cap) ? holdCfg.cap : 0.50;
  return 1 + Math.min(cap, Math.max(0, Number(streak) || 0) * per);
}

/** Is this pass the one that pays? ⚠️ EXTRACTED because the answer is a DESIGN CHOICE with a measured cost,
 *  and a choice buried inside a 400-line loop is one nobody can check or change. Aevi's spec is once per hold
 *  (`crossing 5 consecutive passes credits heldTheLine`); `deedRepeats` pays every 5 instead, which is far
 *  stronger than it sounds — see `node tests/holding_effect.mjs` for both numbers. */
export function holdDeedDue(streak, threshold = 5, repeats = false) {
  const n = Number(streak) || 0, t = Number(threshold) || 5;
  if (n <= 0 || t <= 0) return false;
  return repeats ? n % t === 0 : n === t;
}

/** How many consecutive passes this figure has held this care. */
export function holdStreak(ws, figureId, arcId) {
  return Number(ws?.careHeld?.[figureId]?.[arcId]) || 0;
}

/** ⚠️ TWO DIFFERENT LOSSES, TWO DIFFERENT PRICES. Aevi: "RESET TO ZERO on abandoning the care; HALVE on being
 *  driven off (wounded/struck). Losing a front you were forced off is not the same as leaving it."
 *
 *  This is the driven-off half, and it lives at the ONE place every wound in the world passes through
 *  (`applyEpicClashOutcome`) — melee casualties and strikes alike. Putting it at the call sites would mean
 *  every future way of hurting somebody has to remember to call it, which is how a rule quietly stops
 *  applying to the newest thing in the game. */
export function halveHold(ws, figureId) {
  const held = ws?.careHeld?.[figureId];
  if (!held) return;
  for (const k of Object.keys(held)) held[k] = Math.floor((Number(held[k]) || 0) / 2);
}

/** SNG-303b — HOW READILY THIS FIGURE REACHES PAST A FRONT LINE. Aevi's spec: "a figure with a `strikes`
 *  disposition > 0". A multiplier on `strikeRate`, exactly parallel to `engages`.
 *
 *  ⛔ DIRECTIVE SNG-280: this describes METHOD, not merit — the same rule that governs `engages`. A tradition
 *  at 2.0 is not worse than one at 0.2; it is one whose crafts are about reaching what is guarded. Aevi's own
 *  spec says it plainly: "a declared campaign to destroy someone who was tending a wood is not obviously
 *  better than a knife in the dark." Nothing here ranks the two. */
export function strikeDispositionOf(figure, strikeCfg = {}) {
  const t = figure?.tradition || figure?.legend?.tradition || null;
  const m = (t && strikeCfg?.byTradition?.[t] != null) ? Number(strikeCfg.byTradition[t]) : 1;
  return Number.isFinite(m) && m >= 0 ? m : 1;
}

/** SNG-303b — THE TWO KINDS. Same effect, opposite method, opposite price.
 *
 *  · `quiet`   — stealth. The target does not know. Pays in EXPOSURE: a failure identifies the striker.
 *  · `crusade` — declared. Everyone knows. Pays in COMMITMENT: every other front is abandoned outright.
 *
 *  ⚠️ WHICH TRADITION DOES WHICH IS CONTENT, NOT ENGINE. Deciding that umbral knifes and blazeborn declares
 *  is a characterisation judgement about a people — it is Aevi's to make, and an engine that hardcoded the
 *  lists would be encoding exactly the values SNG-280 forbids. Unauthored falls back to `quiet`, which is the
 *  behaviour that already shipped, so an empty table changes nothing rather than silently inventing crusades. */
/** ⚠️ THE READER MOVES, NOT THE CONTENT. Aevi authored the kinds as `{ quiet: [...], crusade: [...],
 *  either: [...] }` at `arcResponse.kindByTradition`, while this module read `{ tradition: "quiet" }` at
 *  `arcResponse.strikes.kindByTradition` — a miss on BOTH path and shape, so the crusade never fired despite
 *  being fully authored. Fifth time this week that a writer and a reader have failed to meet.
 *
 *  ⛔ AND HER SHAPE IS THE BETTER ONE, so this bends to it rather than asking her to re-key a file. A
 *  list-per-kind is how a person naturally writes this, and it can express `either` — a tradition that does
 *  BOTH — which a tradition→kind map cannot say at all. Accepts either shape, from either path. */
export function normalizeStrikeKinds(cfg = {}) {
  const raw = cfg?.strikes?.kindByTradition || cfg?.kindByTradition || {};
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    if (k.startsWith("_")) continue;                        // authoring notes, not data
    if (Array.isArray(v)) { for (const t of v) if (typeof t === "string") out[t] = k; }   // kind -> [traditions]
    else if (typeof v === "string") out[k] = v;                                           // tradition -> kind
  }
  return out;
}

/** Which kind THIS figure uses on THIS arc.
 *
 *  `either` is a real third value, resolved by circumstance rather than by a coin: a tradition that does both
 *  DECLARES over the thing they most want and goes quiet everywhere else. That reuses the crusade's own gate
 *  (`wantArcId`) instead of inventing a second rule, and it makes "either" a character — open about what they
 *  care most about, discreet about the rest — rather than a shrug. */
export function strikeKindFor(figure, kinds = {}, { arcId = null } = {}) {
  const t = figure?.tradition || figure?.legend?.tradition || null;
  // Tolerate a raw cfg block as well as a normalized map — not every call site is mine.
  const map = (kinds && (kinds.kindByTradition || kinds.strikes)) ? normalizeStrikeKinds(kinds) : kinds;
  const k = t ? map?.[t] : null;
  if (k === "crusade") return "crusade";
  if (k === "either") return (arcId != null && (figure?.wantArcId || null) === arcId) ? "crusade" : "quiet";
  return "quiet";
}

/** SNG-303b — WHO IS SENT AT WHOM, AND WHETHER ANYONE STANDS IN THE WAY.
 *
 *  ⚠️ EXTRACTED SO IT CAN BE EXECUTED. The two gates that covered this before were SOURCE-PATTERN checks —
 *  regexes matched against worldtick.js — and they passed happily while the sender was drawn from the wrong
 *  pool for the mechanic's whole life. That is the same failure as the ten whois/worldtab gates that went
 *  green over a template which crashed the moment it ran. A decision this branchy has to be CALLED.
 *
 *  Pure: reads the two sides and the dials, returns the plan. Every mutation stays with the caller. */
export function planStrike({ attackers, defenders, arcId, strikeCfg = {}, strikeKinds = null, strikeRate = 0.12,
                             guardInterceptChance = 0.45, exposure = {}, rng = Math.random,
                             weightOf = e => (Number(e?.f?.legend?.weight ?? e?.f?.weight) || 5) * (e?.share ?? 1) } = {}) {
  const aWorking = attackers?.working || [], dWorking = defenders?.working || [];
  // ⚠️ BOTH POOLS ARE `working`. The striker is NOT in the melee — that is the point of the third action, and
  // drawing them from `engaged` gave a figure a duel and a knife in the same pass.
  if (!aWorking.length || !dWorking.length) return null;

  const candidates = aWorking
    .map(e => ({ e, disp: strikeDispositionOf(e.f, strikeCfg) }))
    .filter(c => c.disp > 0)
    .sort((a, b) => (b.disp - a.disp) || ((b.e.urgency ?? 0) - (a.e.urgency ?? 0)));
  if (!candidates.length) return null;                       // a side of pure non-strikers sends nobody

  const sender = candidates[0].e, disp = candidates[0].disp;
  const kind = strikeKindFor(sender.f, strikeKinds || strikeCfg, { arcId });
  // ⛔ "THE MOST HATED WORKER" IS NOT A MORAL RANKING, and building it as one would be VALUE-AS-COEFFICIENT
  // wearing a different hat. Aevi's selection rule is POSITIONAL: "the enemy worker with the highest weight ON
  // THE ARC THE CRUSADER MOST WANTS, i.e. the one doing the thing they cannot bear." So offence is distance
  // from what you want — symmetric, every tradition can feel it, and none is rated for feeling it.
  if (kind === "crusade" && (sender.f?.wantArcId || null) !== arcId) return null;
  if (rng() >= strikeRate * disp) return null;

  // An EXPOSED striker is a known one. Aevi: a failed quiet strike "raises the rate at which they are
  // targeted in return" — being identified is what makes you worth reaching for.
  const bonus = Number.isFinite(strikeCfg.exposedTargetBonus) ? strikeCfg.exposedTargetBonus : 2;
  const mult = e => (exposure?.[e.f?.id] ? bonus : 1);
  // QUIET picks by VALUE (who is actually moving the arc). CRUSADE picks by WEIGHT on the wanted arc (the
  // biggest thing standing where they cannot bear it) — efficiency against offence.
  const valueOf = e => weightOf(e) * (e.urgency ?? 1) * mult(e);
  const mark = kind === "crusade"
    ? dWorking.slice().sort((a, b) => (weightOf(b) * mult(b)) - (weightOf(a) * mult(a)))[0]
    : dWorking.slice().sort((a, b) => valueOf(b) - valueOf(a))[0];

  const guard = dWorking.find(e => e !== mark) || defenders?.engaged?.[0] || null;
  // ⚠️ THE METHOD HAS TO MEAN SOMETHING MECHANICAL, or "stealth" and "declared" are decorative prose — a
  // content field the engine cannot read, which is the fifth door of the PromisedButUnread family. You can
  // stand in front of what you see coming: a DECLARED crusade is easier to intercept. That is the only
  // advantage stealth gets, and it is the whole of what "the target does not know" buys.
  const declaredMult = Number.isFinite(strikeCfg.declaredInterceptMult) ? strikeCfg.declaredInterceptMult : 1.6;
  const interceptChance = kind === "crusade"
    ? Math.min(0.95, guardInterceptChance * declaredMult) : guardInterceptChance;
  const guarded = !!guard && rng() < interceptChance;
  return { sender, mark, guard, kind, interceptChance, guarded };
}

/** ⚠️ IS IT AUTHORED YET? Neither table exists in content today, so every tradition strikes at the same rate
 *  and every strike is quiet. That is not a defect — it is the shipped behaviour, unchanged — but it must be
 *  a REPORTED number rather than a silence, or "the two kinds are built" reads as "the two kinds happen".
 *  Named the way `economyCoverage` names the economy's unreachable second axis. */
export function strikeCoverage(cfg = {}, roster = []) {
  const traditions = [...new Set(roster.map(f => f?.tradition || f?.legend?.tradition).filter(Boolean))];
  const strikeCfg = cfg?.strikes || cfg || {};
  const withDisp = traditions.filter(t => strikeCfg?.byTradition?.[t] != null).length;
  // ⚠️ ASK THE SAME NORMALIZER THE ENGINE ASKS. This read `strikeCfg.kindByTradition[t] === "crusade"`
  // directly — the old path AND the old shape — so after SNG-303c moved the reader it went on reporting
  // "no tradition is authored as a crusader, the declared kind never fires" while 279 crusades per run
  // were firing. A coverage report that contradicts the mechanic it reports on is worse than no report:
  // it is the stale-claim failure aimed squarely at the person deciding whether to author something.
  const kinds = normalizeStrikeKinds(cfg?.strikes ? cfg : { strikes: strikeCfg, kindByTradition: cfg?.kindByTradition });
  const crusaders = traditions.filter(t => kinds[t] === "crusade");
  const eithers = traditions.filter(t => kinds[t] === "either");
  return {
    traditions: traditions.length, withDisposition: withDisp,
    crusadeTraditions: crusaders.length, eitherTraditions: eithers.length,
    crusades: crusaders, bothKindsLive: crusaders.length + eithers.length > 0,
    note: crusaders.length + eithers.length === 0
      ? "every strike is QUIET — no tradition is authored as a crusader, so the declared kind never fires"
      : `both kinds reachable — ${crusaders.length} declare, ${eithers.length} do either`,
  };
}

/** SNG-275 — WHAT A FIGURE DOES WITH THEIR OWN TIME.
 *
 *  ⛔ THE ENGINE DOES NOT INVENT A LIFE. Giving Neth a brother the author never wrote is the same class of
 *  error as naming a minted figure: it is authorship, and an invented family member becomes canon the moment
 *  a narrator says it aloud. So this reads ONLY authored fields and returns null when there are none — the
 *  attention is still withheld from the arcs (the mechanic works on day one), there is simply nothing to say
 *  about where it went.
 *
 *  The gap is MEASURED rather than papered over: `ws.personalCoverage` counts how many living figures have a
 *  life on the page and how many do not, so the hole is a number Aevi can work from instead of a silence.
 */
export function personalPursuitOf(figure, rng = Math.random) {
  const pool = [
    ...(Array.isArray(figure?.personalVerbs) ? figure.personalVerbs : []),
    ...(Array.isArray(figure?.interests) ? figure.interests : []),
    ...(Array.isArray(figure?.kin) ? figure.kin.map(k => typeof k === "string" ? k : k?.line).filter(Boolean) : []),
  ].filter(v => typeof v === "string" && v.trim());
  if (!pool.length) return null;
  return pool[Math.floor(rng() * pool.length)];
}
/** CCODE-111 — WHERE THIS FIGURE SPENDS ITSELF THIS PASS.
 *
 *  Urgency per care is the CCODE-106 term: how far that arc has run AGAINST them. Their PRIMARY want breaks
 *  ties — a figure whose want names an arc leans there when nothing is on fire, which is what "primary
 *  driving wants" means when nothing is urgent.
 *
 *  Returns the cares they will act on, each with the share of attention it gets. Everything else is a seat
 *  they left, and `unattended` names those so the caller can report the cost of the choice rather than
 *  leaving it invisible. */
export function spendAttention(figure, ws, { budget = 1, perPoint = 0.12, wantArcId = null,
                                            personalShare = 0.4, crisisPull = 1.5 } = {}) {
  const cares = affinitiesOf(figure);
  if (!cares.length) return { spent: [], unattended: [] };
  const net = ws?.arcNetPush || {};
  const scored = cares.map(c => {
    const standing = Number(net[c.arcId]) || 0;
    const against = -Math.sign(c.dir) * standing;            // positive = it is running away from them
    const pull = against * perPoint
      + (c.arcId === wantArcId ? 0.5 : 0)                    // their driving want, when nothing is urgent
      + (Number(c.weight) || 1) * 0.05;                      // how much they cared to begin with
    return { care: c, pull };
  }).sort((a, b) => b.pull - a.pull);
  // CCODE-112 — ATTENTION IS TIERED, AND THE LAST SLICE OF IT CAN BE PARTIAL.
  //
  // Erik: "a Legend can probably push a couple fronts — so they likely have more budget by default. Average
  // is 2, an epic's average is 1, heroic could have .5 or so. If a lot of NPCs of lower level gang up on a
  // legend they can push effectively against it."
  //
  // So a budget is a REACH, not a count: 2.5 means two fronts held whole and a third held at half. The whole
  // fronts come first (a legend does not half-fight the thing most urgent to them), and the remainder buys a
  // diminished presence on the next one down — which is exactly how a heroic figure at 0.5 works: present
  // everywhere they choose, decisive nowhere. Four of them together outweigh a legend, which is Erik's
  // ganging-up: it falls out of the arithmetic rather than needing a rule.
  // SNG-275 — THE ARCS DO NOT GET ALL OF SOMEBODY.
  //
  // Erik: "the Arcs don't necessarily consume all the attention for the NPCs. They probably spend a fair
  // amount of time just living their lives or pursuing their own interests — hobbies, interests, their own
  // relationships or family to attend to."
  //
  // Until now every point of every figure's budget went to arcs, which quietly said that a person IS their
  // position on the valley's five arguments. Neth is a teacher who buries the unmourned; she also, presumably,
  // eats dinner with someone. A PERSONAL CLAIM is held back before the arcs are served.
  //
  // ⚠️ AND A CRISIS CAN BORROW IT — which is the part that makes this a story rather than a subtraction.
  // When one care has run hard enough against a figure, they spend their own life on it: they stop going home.
  // That is recorded (`neglected`), because a legend who has not been home in a season is a fact the world
  // should be able to say out loud, and it is the kind of cost that cannot be paid twice without someone
  // noticing.
  const b = Math.max(0, Number(budget) || 0);
  const claim = Math.max(0, Math.min(1, Number(personalShare) || 0)) * b;
  const crisis = scored.length > 0 && scored[0].pull >= crisisPull;
  const forArcs = crisis ? b : Math.max(0, b - claim);

  const whole = Math.floor(forArcs);
  const partial = forArcs - whole;
  const spent = scored.slice(0, whole).map(s => ({ ...s, share: 1 }));
  if (partial > 0.001 && scored.length > whole) spent.push({ ...scored[whole], share: partial });
  const unattended = scored.slice(spent.length).map(s => s.care.arcId);
  return { spent, unattended, personal: crisis ? 0 : claim, neglected: crisis };
}

export function applyEpicArcPush(ws, figure, worldDay, urgency = 1) {
  const aff = figure?.arcAffinity;
  if (!aff?.arcId || !aff.dir) return null;
  const status = effectiveEpicStatus(ws, figure.id, worldDay);
  if (status === "dead") return null;
  const blunt = status === "stopped" ? 0 : status === "wounded" ? 0.5 : 1;
  if (blunt === 0) return null;
  ws.epicArcPushes = ws.epicArcPushes || {};
  const cur = ws.epicArcPushes[figure.id] || { arcId: aff.arcId, push: 0 };
  // CCODE-106: `urgency` is how hard THIS figure is leaning right now — 1 when the arc is where they can live
  // with it, higher when it is running away from them. The CAP still holds, so responsiveness changes the
  // RATE a figure closes on their limit, never the limit itself.
  // `dirSign`, not `aff.dir` — this function is also reached with a hand-built `{ ...f, arcAffinity: care }`,
  // so it cannot rely on `affinitiesOf` having normalised the row on the way in.
  const lean = dirSign(aff.dir) * Math.max(1, aff.weight || 1) * blunt * (Number.isFinite(urgency) ? urgency : 1);
  cur.push = Math.max(-EPIC_PUSH_CAP, Math.min(EPIC_PUSH_CAP, cur.push + lean));
  ws.epicArcPushes[figure.id] = cur;
  return { arcId: aff.arcId, push: cur.push, dir: aff.dir };
}

/** SNG-431 §3 — WHAT THE FIGHT LOOKED LIKE. 376 abilities indexed by the tradition that authored them,
 *  which is the pool a winner's signature is drawn from. ONE definition, because FOUR call sites resolve
 *  clashes and a second copy would drift — which is how three of those four came to be missing the fields
 *  in the first place. Memoised per content bag: the bag is loaded once and shared, and rebuilding this per
 *  clash would walk 376 abilities inside the casualty loop.
 *
 *  ⚠️ 26 of the roster's 29 traditions have a pool. The other three (harmonic_radiant,
 *  precursor_nanite_cold_noesis, valley_craft_administration) have no abilities authored at all, so their
 *  fights record a place and no power. Reported rather than faked — an invented ability id is worse than an
 *  absent one, because the prompt builder would then draw a craft nobody in the world has. */
const _abilityIndex = new WeakMap();
export function abilityIndexOf(content) {
  if (!content || typeof content !== "object") return {};
  const hit = _abilityIndex.get(content);
  if (hit) return hit;
  const idx = {};
  for (const [id, ab] of Object.entries(content.abilities || {})) if (ab?.tradition) (idx[ab.tradition] ||= []).push(id);
  for (const k of Object.keys(idx)) idx[k].sort();   // stable, so the same fight draws the same power every time
  _abilityIndex.set(content, idx);
  return idx;
}

/** The power a fight is REMEMBERED by: one of the winner's own tradition's abilities.
 *
 *  ⚠️ NOT `rng()`. A fight must look the same every time it is opened, and re-rolling here would shift
 *  every downstream draw as well. A hash of the two ids is stable across reloads and across saves, which is
 *  what makes a news item clickable rather than merely decorated.
 *
 *  ⛔ AND IT TAKES THE WINNER IT IS GIVEN. `resolveEpicClash` rolls its own winner, but the arc-fight site
 *  FORCES the side that won the contest and uses the roll only for severity — so a signature picked inside
 *  the resolver was drawn from whoever the dice favoured, not from whoever the sentence names. Measured: "The
 *  Hundred Hands bested The Thornmother … with Bark and Briar", a rootkin craft in a somatic fighter's hands.
 *  It is chosen where the real winner is known instead. */
export function signatureOf(winner, loser, abilitiesByTradition) {
  const pool = abilitiesByTradition?.[winner?.tradition || winner?.legend?.tradition] || null;
  if (!pool?.length) return null;
  let h = 0; const key = `${winner?.id}|${loser?.id}`;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return pool[h % pool.length];
}

/** SNG-208 §3b: resolve an epic-vs-rival clash into one of Erik's outcomes. Pure — relative legend weight
 *  sets the odds, a roll decides, the MARGIN sets how decisive (a near-toss-up stalemates; only a decisive,
 *  rare roll is a `killed` CANDIDATE — the death GATE itself lives in applyEpicClashOutcome). `a` is the one
 *  who stirred, `b` the rival. Returns {winnerId, loserId, winnerName, loserName, kind, margin}.
 *
 *  ⛔ SNG-431 §3 — AND WHERE, AND WITH WHAT. Aevi: *"`resolveEpicClash` contains zero references to
 *  `locationId` or `abilityId`… `battleprompt.js` already exists, so the builder is being written against
 *  events that cannot feed it."* Two fields and the picture becomes possible.
 *
 *  ⚠️ AND BOTH ARE ALREADY AUTHORED, which is the only reason this is wiring. Measured on HEAD: `homeLocation`
 *  is on 70 of 70 roster figures and every one of them resolves to a real location — the mint's own note that
 *  it is "authored on 5 of 66, only one of which resolves" is STALE, and is corrected at that site too. 26 of
 *  the roster's 29 traditions have an ability pool.
 *
 *  WHERE: the rival's ground. `a` STIRRED and went to `b`, so the fight is at `b`'s home; a's home is the
 *  fallback for when the rival has none. WITH WHAT: an ability of the WINNER's tradition — the picture shows
 *  what was done, not what was done to. Drawn deterministically from the pair, so re-opening a fight from the
 *  news shows the same fight and not a new one every time. */
/** ⛔ SNG-596 — WHERE TWO PEOPLE MET: the second one's home, then the first's; a minted figure has only a `region` (see the note
 *  inside `resolveEpicClash`). One rule for a fight that happened and for a strike a guard turned aside before it could, so the
 *  news places both the same way. */
/** ⛔ CCODE-366 — DOES A STRIKE THAT LANDS LEAVE A NAME BEHIND? Erik: "i'll let the flavor of the striker guide whether they let
 *  it be known or steal away without a trace."
 *  ⛑ The flavour is already authored, as METHOD: `kindByTradition` sorts every tradition into the ones that "conceal, erase,
 *  collect, or end without announcement" and the declarers — "a quiet strike is DENIABLE and a crusade is DECLARED" (Aevi,
 *  SNG-307), and an `either` tradition declares over the thing it wants most and goes quiet everywhere else. So a crusade is
 *  known and a quiet strike that lands leaves no name. ⚠️ A quiet strike TURNED ASIDE is a different fact — the guard saw them,
 *  which is what exposure is — and is not decided here.
 *  ⚠️ A legend may carry its own `strikeTrace: "known" | "none"`, and it wins: the tradition is the default, the person the flavour. */
export function strikeTraceOf(figure, kind) {
  const own = figure?.strikeTrace ?? figure?.legend?.strikeTrace ?? null;
  if (own === "known" || own === "none") return own;
  return kind === "crusade" ? "known" : "none";
}

export function clashPlaceOf(a, b) {
  const homeOf = (f) => f?.homeLocation || f?.legend?.homeLocation || f?.region || null;
  return homeOf(b) || homeOf(a) || null;
}

export function resolveEpicClash(a, b, rng = Math.random, { abilitiesByTradition = null } = {}) {
  const wa = a?.legend?.weight ?? 5, wb = b?.legend?.weight ?? 5;
  const pA = wa / (wa + wb);
  const roll = rng();
  const aWins = roll < pA;
  const winner = aWins ? a : b, loser = aWins ? b : a;
  const margin = Math.abs(roll - pA);
  const r2 = rng();
  // SNG-269/2a — WHAT LOSING COSTS DEPENDS ON WHO BEAT YOU.
  //
  // Weight decided who WINS; severity was then rolled FLAT, with no reference to tier at all. So a legend
  // who lost to a heroic died at exactly the rate a heroic did. Pair that with the attention model — a
  // legend holds 2 fronts to a heroic's half, so she shows up in four times the fights — and the top of
  // the pyramid died FASTEST: measured at legendary 10.6% / epic 8.6% / heroic 4.5% over 720 days, which is
  // the exact inverse of the design ("more lower power ones should die than legends").
  //
  // Erik's rule — "a legend might kill 3-4 heroes and 1-2 epics per battle" — is a statement about the GAP.
  // Going down the ladder is lethal; going UP it is how you get checked, not how you kill. So the kill roll
  // scales with the rank gap and collapses when a lesser figure somehow prevails: they stopped her, they
  // wounded her at best. Killing far above your rung should take the story, not the dice.
  const gap = tierRank(winner.tier ?? winner.legend?.tier) - tierRank(loser.tier ?? loser.legend?.tier);
  const lethal = gap >= 0 ? 0.12 * (1 + gap) : 0.12 / (1 + 3 * Math.abs(gap));
  let kind;
  if (margin < 0.08) kind = "stalemate";
  else if (margin > 0.30 && r2 < lethal) kind = "killed";   // decisive + rare → a KILLED candidate (still gated on apply)
  else if (r2 < 0.45) kind = "wounded";
  else kind = "stopped";
  // ⚠️ NOT `rng()` FOR THE ABILITY. The roll is consumed above and re-rolling here would shift every
  // downstream draw; more importantly a fight must look the same every time it is opened. A hash of the two
  // ids is stable across reloads and across saves, which is what makes the news item CLICKABLE rather than
  // merely decorated.
  // ⚠️ `region` TOO, BECAUSE A MINTED FIGURE HAS NO `homeLocation`. §1's mint stores the home it was born
  // from in `region` (a location id) and puts `homeland` — which may be a TRADITION — beside it; reading
  // only `homeLocation` left every fight between two minted figures with no place at all. Measured: 3 of
  // 272. `homeland` is deliberately NOT in the chain: a tradition id would resolve to nothing and put the
  // machine's own vocabulary in a picture caption.
  const locationId = clashPlaceOf(a, b);
  return { winnerId: winner.id, loserId: loser.id, winnerName: winner.name, loserName: loser.name,
           kind, margin, locationId, abilityId: signatureOf(winner, loser, abilitiesByTradition) };
}

/** SNG-208 §3b: apply a clash outcome durably. `wounded` → the loser acts at half for 8 days; `stopped` →
 *  blunted for 3; `killed` → dead + a broadcast world_event + a codex graveyard record (WHO, by WHOM, so the
 *  player can seek the killer — §3d). ⛔ Death is a LANDMARK: gated behind a long cooldown (a `killed`
 *  candidate too soon after the last epic death is DOWNGRADED to `stopped`), so a legend never quietly
 *  vanishes. Mutates ws.epicStatus. Returns { finalKind, news:[], event|null, codex|null }. */
export function applyEpicClashOutcome(ws, winner, loser, kind, worldDay, { deathCooldownDays = 20, locationId = null, abilityId = null, abilitiesByTradition = null, content = null, nemesisId = null, unseen = false } = {}) {
  ws.epicStatus = ws.epicStatus || {};
  const st = ws.epicStatus[loser.id] || { status: "active" };
  if (st.status === "dead") return { finalKind: "already_dead", news: [], event: null, codex: null };
  // ⛔ SNG-648 §3.2 — A BOUND NEMESIS IS NOT KILLED OFFSCREEN. Aevi's measurement is why: on Silas's save the
  // Scouring Hand died on world day 76 at the Deep Lantern's hands, and he learned it from the news. A nemesis who
  // dies in the news is a nemesis wasted. ⛑ Wounded, never slain — the same DOWNGRADE this function already does
  // for the death cooldown, so it is a shape this file keeps rather than a new kind of refusal.
  let finalKind = kind, event = null, codex = null;
  if (kind === "killed" && protectsOffscreen(nemesisId, loser?.id, { content })) finalKind = "wounded";
  const news = [];
  // ⛔ SNG-431 §3 — ALL FOUR PATHS, NOT ONE. Aevi: *"The death path is correct and quotes SNG-400 §1 in its
  // comment. The `wounded`, `checked` and `stalemate` paths push BARE STRINGS — and every fight on Erik's
  // screen is one of those three."* A sentence cannot be clicked back into a battle, so a fight the player
  // can see and cannot open is the whole of "0 of 20 news items carry ids". One shape for all four.
  // ⛔ THE SIGNATURE FOLLOWS THE WINNER THIS FUNCTION WAS HANDED, not the one the resolver rolled — the
  // arc-fight site passes the contest's winner and uses the roll only for severity.
  const power = abilityId || signatureOf(winner, loser, abilitiesByTradition) || null;
  // ⛔ SNG-433 — THE WORDS ARE AUTHORED NOW. Erik asked three things of this news ("coherent? interesting?
  // obvious why it's news?") and the answer to all three was no, because the four sentences below were
  // written by me in an engine file. Aevi's templates say the same four events with the RELATIONSHIP naming
  // why it matters, the short form on second mention, and a consequence sized to the outcome.
  // ⚠️ THE HARDCODED LINE STAYS AS THE FALLBACK, and `loadContent` says out loud which one is running — a
  // pack without the rule file must still produce news, but it must not do so silently.
  const voice = newsVoiceOf(content);
  const said = (outcome) => clashLine({ templates: voice.templates, outcome, winner, loser,
                                        place: voice.place(locationId), power: voice.power(power) });
  const clash = (text, outcome) => ({ text: said(outcome) || text, kind: "clash", outcome, winnerId: winner.id, loserId: loser.id,
                                      locationId: locationId || null, abilityId: power, worldDay });
  if (kind === "stalemate") { news.push(clash(`${winner.name} and ${loser.name} met — and neither could break the other.`, "stalemate")); ws.epicStatus[loser.id] = st; return { finalKind: "stalemate", news, event, codex, abilityId: power, locationId: locationId || null }; }
  // SNG-304 — DRIVEN OFF HALVES THE HOLD; only walking away resets it. Aevi: "losing a front you were forced
  // off is not the same as leaving it." This sits at the one place EVERY wound in the world passes through —
  // melee casualties and strikes both land here — so a future way of hurting somebody cannot forget to pay it.
  // ⛔ NOT on stalemate: nobody was driven anywhere. That is the line above, and it returns before this.
  halveHold(ws, loser.id);
  // ⛔ CCODE-381: WHAT HAPPENS NEXT IS THIS WORLD'S EVENT — stamped with the day it began, and carrying no other world's name. A
  // record adopted from the shared fates keeps the world that wrote it; a new wound on top of it is not that world's wound.
  delete st.fateBy;
  st.sinceWorldDay = worldDay;
  if (kind === "killed") {
    const tooSoon = ws.lastEpicDeathDay != null && (worldDay - ws.lastEpicDeathDay) < deathCooldownDays;
    if (tooSoon) finalKind = "stopped"; // GATE: a second death too soon is downgraded — deaths stay landmarks
  }
  if (finalKind === "killed") {
    // ⛔ CCODE-961 (spec §29, §34.1 points 1, 3 and 5) — WHERE AND HOW THEY FELL IS ON THE RECORD, which travels to every world
    // (`fateOf` publishes it whole), and it survives a return from death, which deletes `deathState`. The place is what
    // `clashPlaceOf` gave: usually the loser's home, so a reader says "fell at" only when it is a real location.
    // ⛑ AN UNSEEN KILLER IS NAMED NOWHERE A READER LOOKS. The news line already dropped them (CCODE-366); `killedBy`, the
    // cause line, the propagated event and the codex fact did not, and other worlds read `killedBy` into their own news.
    // The truth stays in `fell.killerId` beside `unseen`, for the engine (the seat a kill opens) and the shared scene's key.
    st.status = "dead"; st.diedWorldDay = worldDay;
    if (unseen) delete st.killedBy; else st.killedBy = winner.id;
    st.fell = { day: worldDay, placeId: locationId || null, killerId: winner.id || null, abilityId: power || null, ...(unseen ? { unseen: true } : {}) };
    career(ws, loser.id).deaths++;   // SNG-288: THE SURVIVOR asks for zero of these across a whole life
    // SNG-294 {FOE} (Aevi: "cheapest — resolveEpicClash already holds winner, loser and both weights").
    // The BEST foe, by their rung, so "the Ashen Wyrm's End" names the hardest thing they ever put down
    // rather than the most recent. Makes the roster part of the naming system.
    {
      const c = career(ws, winner.id);
      const band = tierRank(loser.tier ?? loser.legend?.tier);
      if (!c.bestFoe || band > (c.bestFoe.band ?? -1)) c.bestFoe = { name: loser.name || null, band };
    }
    // SNG-209: a killed legend ENTERS the death state (depth 0, fresh) — reachable, for a time — not deleted.
    // The clock (deepenDeaths) will sink them toward sealed if no one goes after them.
    enterDeathState(st, { diedDay: worldDay, cause: unseen ? "killed by a hand nobody saw" : `killed by ${winner.name}` });
    ws.lastEpicDeathDay = worldDay;
    event = unseen
      ? { kind: "epic_death", figureId: loser.id, worldDay, propagates: true, unseen: true,
          text: `A legend has fallen: ${loser.name} is dead, and nobody saw who did it. The world is one great figure lighter.` }
      : { kind: "epic_death", figureId: loser.id, killerId: winner.id, worldDay, propagates: true,
          text: `A legend has fallen: ${winner.name} has killed ${loser.name}. The world is one great figure lighter, and ${winner.name} the more feared for it.` };
    codex = { entityId: loser.id, label: loser.name, kind: "person", fact: `[fell offscreen] Killed by ${unseen ? "a hand nobody saw" : winner.name}. Their unfinished work is loose in the world — and they are freshly in the death state, still within reach of the roads back, for now.` };
    // SNG-400 §1: the ids ride the news line, not just the propagated event — this is the item the
    // player will click, and a sentence cannot be clicked back into a battle.
    // ⚠️ …AND THE DEATH LINE CARRIES THE TWO NEW FIELDS TOO. It was already the correct SHAPE, which is why
    // it was the only clickable one; it still could not say where it happened or what did it.
    // ⚠️ SNG-433: THE NEWS LINE IS THE AUTHORED ONE; `event.text` STAYS THE BROADCAST. They are two
    // different registers and always were — the event is what other worlds hear ("A legend has fallen"),
    // the news is what this player reads, and only the second one is a template Aevi wrote.
    news.push({ text: said("killed") || event.text, kind: "death", victimId: loser.id, ...(unseen ? { unseen: true } : { killerId: winner.id }),
                locationId: locationId || null, abilityId: power, worldDay });
  } else if (finalKind === "wounded") {
    st.status = "wounded"; st.woundedUntilDay = worldDay + WOUND_DAYS; st.woundedBy = winner.id;
    news.push(clash(`${winner.name} bested ${loser.name} — ${loser.name} withdraws to lick their wounds.`, "wounded"));
  } else { // stopped
    st.status = "stopped"; st.stoppedUntilDay = worldDay + STOP_DAYS; st.stoppedBy = winner.id;
    news.push(clash(`${winner.name} checked ${loser.name} — for now, ${loser.name}'s designs are held.`, "stopped"));
  }
  // ⛔ SNG-431 §2 — THE DEBT IS RECORDED HERE, at the one place every epic defeat passes through. A rung is
  // lost only to an event, and this is the event: beaten, with nobody standing over the one who did it. The
  // tick settles it — cleared the moment anyone beats the winner, collected only if nobody ever does.
  // ⚠️ NOT ON A STALEMATE (which returns above) and not on a death (the loser is out of the ladder).
  if (finalKind !== "killed") {
    ws.unavenged = ws.unavenged || {};
    // `winsAt` is the second half of Aevi's phrase. Beaten is not the same as beaten AND NEVER GOT BACK UP —
    // if this figure wins anything at all before the season is out, the debt is void and no rung is at risk.
    if (!ws.unavenged[loser.id]) ws.unavenged[loser.id] = { by: winner.id, byName: winner.name || null, sinceDay: worldDay, winsAt: career(ws, loser.id).wins || 0 };
  }
  ws.epicStatus[loser.id] = st;
  // ⛔ SNG-431 §3: THE POWER IT USED IS RETURNED, not re-derived by the caller. The casualty record was
  // reading `clash.abilityId` — the resolver's own roll-winner pick — while the news carried the contest
  // winner's. Two answers to one question is how the sentence and the picture come to disagree.
  return { finalKind, news, event, codex, abilityId: power, locationId: locationId || null };
}

/** ⛔ CCODE-962 (spec §29, Aevi's §34.1 point 8) — A LEGEND KILLED IN PLAY IS DEAD IN THE WORLD.
 *  Before this, a legend killed by your own hand was "dead" on your registry and alive in the world's record: the tick went on moving
 *  them and no other world ever heard. Now the record says so, with `fell` (the character as killer, by id and name; the place; `unseen`
 *  when nobody else was there; `inPlay`), and every world tells it from the record (`fateNews`). Aevi: "the biggest death there is".
 *  ⚠️ `killedBy` stays a legend's id, as every reader of it expects; a character is on `fell`, and the seat a kill opens reads that.
 *  Mutates `ws`; writes the line to the news and the flash. Returns the line, or null when there is nothing new. */
export function legendFellInPlay(ws, figure, { worldDay = null, day = null, fell = {} } = {}) {
  if (!ws || !figure?.id || !figure?.name) return null;
  ws.epicStatus = ws.epicStatus || {};
  const st = ws.epicStatus[figure.id] || { status: "active" };
  if (st.status === "dead") return null;
  delete st.fateBy; delete st.killedBy;
  st.sinceWorldDay = worldDay; st.status = "dead"; st.diedWorldDay = worldDay;
  const unseen = !!fell.unseen, named = !unseen && !!fell.byCharacter;
  st.fell = { day: worldDay, placeId: fell.placeId ?? null, ...(fell.killerId ? { killerId: fell.killerId } : {}), ...(fell.byCharacter ? { byCharacter: fell.byCharacter } : {}),
              ...(fell.abilityId ? { abilityId: fell.abilityId } : {}), ...(unseen ? { unseen: true } : {}), inPlay: true };
  career(ws, figure.id).deaths++;
  enterDeathState(st, { diedDay: worldDay, cause: named ? `killed by ${fell.byCharacter}` : unseen ? "killed by a hand nobody saw" : "killed" });
  ws.lastEpicDeathDay = worldDay;
  ws.epicStatus[figure.id] = st;
  const text = named ? `A legend has fallen: ${fell.byCharacter} has killed ${figure.name}.`
    : unseen ? `A legend has fallen: ${figure.name} is dead, and nobody saw who did it.` : `A legend has fallen: ${figure.name} is dead.`;
  const line = stampNews({ text, kind: "death", victimId: figure.id, ...(st.fell.placeId ? { locationId: st.fell.placeId } : {}),
    ...(unseen ? { unseen: true } : named ? { byCharacter: fell.byCharacter } : {}), worldDay }, { day, worldDay });
  ws.news = [...(ws.news || []), line].slice(-NEWS_CAP);
  ws.unseenNews = [...(ws.unseenNews || []), line].slice(-UNSEEN_CAP);
  return line;
}

/** A short read of how far a figure's want has travelled, for the NEXT tick's prompt — so tick N+1 can see
 *  tick N (the whole point). */
function wantProgressLine(ws, id) {
  const st = ws.wantProgress?.[id];
  if (!st || !st.progress) return "just beginning";
  if (st.status === "resolved") return "resolved";
  return `${st.progress}/${WANT_THRESHOLD} of the way there${st.lastOutcome === "problem" ? " (last tick: a problem)" : st.lastOutcome === "stall" ? " (last tick: stalled)" : ""}`;
}

/** SNG-198B §3: the offscreen POPULATION — everyone whose life plausibly moves while the player is away,
 *  across the sources §1 kept separate, unified into a common {id, name, kind, descriptor, source} the
 *  state machine advances. Generated figures + MET NPCs move on ordinary ticks; EPIC/LEGENDARY figures —
 *  the specific gap Erik named, `legend.tier` that worldtick has NEVER read — move RARELY (a cooldown + a
 *  rare roll, so the great become daily furniture if they tick every day: rarity is the point). Pure; rng
 *  and the epic cooldown injected. */
/** SNG-269/2b — THE LIVING ROSTER: the figures the world authored PLUS the ones it has since minted.
 *
 *  Aevi (ASSESSMENT_npc_progression, Gap 2): "No `figures.push` anywhere. The world has exactly the 66
 *  figures I authored, forever." Deaths were one-way — a world run long enough empties out, and the
 *  tier pyramid decays in precisely the way the re-tier was meant to fix.
 *
 *  Minted figures live in WORLD STATE, not content: content is read-only and shared, while a minted figure
 *  belongs to the world that produced them. ⚠️ EVERY roster read goes through here. Six places read
 *  `content.legends.roster` directly, and a figure who exists to some of them and not others is the same
 *  half-wired failure as a field with no reader — they would fight in contests but never be surfaced, or
 *  be killable but never mournable.
 */
export function worldRoster(ws, content = {}) {
  const authored = content.legends?.roster || [];
  const minted = ws?.mintedFigures || [];
  return minted.length ? authored.concat(minted) : authored;
}

/** Mint ONE new figure into the world from an event the world actually produced. Returns the figure, or
 *  null if the roster is at its cap. Entry is at the BOTTOM (`notable`/`riffraff`) — those rungs are empty
 *  by design because they are the inflow, not a place anybody was authored into. A minted figure is REAL
 *  immediately: an id, a tier, a weight, a want, and an arc they care about, which is everything the tick
 *  needs to let them push, fight, be struck at, and die. */
export function mintFigure(ws, { tier = "notable", name = null, epithet = null, origin = "", originKind = "_default",
                                 region = null, arcAffinity = null, secondArc = null, worldDay = 0, weight = null,
                                 cap = 140, pools = null, namePools = null, tradition = null, taken = null,
                                 rng = Math.random, key = null, succeeds = null } = {}) {
  ws.mintedFigures = ws.mintedFigures || [];
  // ⛔ CCODE-384 — ONE EVENT, ONE PERSON, IN EVERY WORLD. With a `key` (the event that makes them — `mintKey`), the id is derived from
  // it, so the survivor of a death is the same person whichever world's pass saw the death. Already in this world — minted by an
  // earlier pass, or adopted from another world — is nobody new: no second survivor, no second birth line.
  const sharedId = key ? personIdFor(key) : null;
  if (sharedId && ws.mintedFigures.some(f => f?.id === sharedId)) return null;
  if (ws.mintedFigures.length >= cap) return null;
  const n = sharedId ? null : (ws.mintedCounter = (ws.mintedCounter || 0) + 1);
  // SNG-431 §1 — THE NAMER, CALLED. The comment below was right for a year and nothing ever came back to
  // do the authoring, which is Aevi's whole finding. `namePools` is the authoring, so the engine no longer
  // has to choose between a null name (skipped by every `add()` in `offscreenPopulation`) and an epithet
  // wearing the name field. ⚠️ NOBODY ALREADY IN THE ROSTER may be renamed onto: `taken` defaults to the
  // minted names this world already carries, and the caller passes the AUTHORED ones too — "Pell" is in
  // the enginewright given pool and Pell is a person Erik has met.
  //
  // ⛔ WITHOUT POOLS THE OLD FALLBACK STANDS, unchanged. A namer that invents a name when it has been given
  // nothing to draw from is the same authorship gap one layer down, and the tests that mint bare figures
  // must keep meaning what they meant.
  const already = taken || ws.mintedFigures.map(f => f?.name).filter(Boolean);
  const named = personName({ proposed: name, pools: namePools, tradition, originKind, rng, taken: already });
  const fig = {
    id: sharedId || `minted-${n}`,
    // ⚠️ THE NAME IS AN EPITHET, NOT A NAME. The engine mints the slot and the story; naming is authorship.
    // But it cannot be NULL — a figure with no name is skipped by every `add()` in `offscreenPopulation`,
    // and would be born into the roster and then never act. An epithet drawn from the event that made them
    // is honest, distinguishable, and reads as what it is until content gives them a real name.
    name: (namePools && named.minted ? named.name : null) || name || epithet || "someone newly spoken of",
    // ⛔ AND THE EPITHET STAYS, AS `epithet`, WHERE IT BELONGS (Aevi). A figure is "Sera the Ashvow, who
    // outlived the Wright" — the caption was never wrong, only mis-filed.
    epithet: epithet || null,
    // ⛔ `provisional: true` WAS THE ENGINE FLAGGING ITS OWN GAP AND NOTHING READ IT — the same shape as
    // `parentUnresolved` in SNG-397. It is now true only when it is still TRUE: nobody named them and the
    // pools could not either.
    provisional: !(name || (namePools && named.minted)),
    tier,
    weight: weight ?? tierBirthWeight(tier),
    // ⛔ SNG-431 §1b — `wants` HELD THE ORIGIN, and the origin has its own field four lines down. A figure's
    // stated desire read "of the the_ceaseless; watched Cinder Vael called out, and outlived them", which is
    // not a want, is not a sentence, and printed a raw id at a player. Wants are authored by `originKind`.
    wants: mintedWants(originKind, namePools) || "to be counted among those who matter",
    // ⚠️ WHY THEY EXIST, KEPT. `originKind` was used only to pick a verb pool and then thrown away, so
    // nothing downstream could tell a successor from a survivor — and a gate asserting "nobody is born of
    // the killing field" PASSED VACUOUSLY, because `m.originKind` was undefined on every figure and
    // `undefined !== "casualty_survivor"` is true. A field that does not exist satisfies every test that
    // asks what it is not. It is also the thing a narrator needs to say "this is the one the abyssal sent".
    originKind,
    ...(succeeds ? { succeeds } : {}),   // CCODE-961 (§29): whom they took the place of
    region: region || null,
    // ⚠️ THE SHAPE MATTERS: `living` filters on `f.arcAffinity?.arcId`, so a bare string here silently
    // excludes a minted figure from the ENTIRE world — no contests, no standing, no promotion. They existed
    // in the roster and were invisible to every mechanic that reads a care. Same failure as a field with no
    // reader, wearing a type mismatch instead.
    // ⚠️ `dir`, NOT `lean` — `affinitiesOf` filters on `a?.arcId && a?.dir`, so a care with the wrong key
    // is no care at all. I guessed the field name instead of reading the function that consumes it, and the
    // figures were in the roster, in `living`, and contributed NOTHING to any arc: no push, no contest, no
    // lean. Twice now on this same object (the shape, then the key). The reader owns the contract.
    arcAffinity: arcAffinity ? { arcId: arcAffinity, dir: 1 } : null,

    // SNG-297 — A MINTED FIGURE IS BORN WITH A LIFE, OR THE WORLD THINS AS IT AGES.
    //
    // Aevi's audit: a minted figure had exactly ONE care, no `wantArcId`, and nothing to be doing off-arc —
    // while being fully promotable to mythic, because `worldRoster` concats them and `advanceStandings` walks
    // that roster. The 66 authored figures die at ~2.4 per world-year and are replaced by figures who CANNOT
    // hold two fronts and CANNOT abandon one. The valley gets quieter every year it runs.
    //
    // ⛔ AND THE POOLS DO NOT INVENT A LIFE — the same rule the engine already holds itself to. They are keyed
    // on what the mint actually KNOWS: the origin event. A verb drawn from "survived a casualty" is honest;
    // a brother is not.
    //
    // THE SECOND CARE IS DERIVED, NOT ROLLED (Aevi): their primary is the arc that produced them; their second
    // is the argument already loudest around them. That is how a successor actually works — they inherit the
    // local fight rather than picking one.
    arcAffinities: [
      ...(arcAffinity ? [{ arcId: arcAffinity, dir: 1, weight: 2 }] : []),
      ...(secondArc && secondArc !== arcAffinity ? [{ arcId: secondArc, dir: -1, weight: 1 }] : []),
    ],
    // The want is the arc their own origin names — what they are FOR when nothing is on fire.
    wantArcId: arcAffinity || secondArc || null,
    personalVerbs: (() => {
      const byOrigin = pools?.personalVerbsByOrigin || {};
      const pool = byOrigin[originKind] || byOrigin._default || [];
      if (!pool.length) return [];
      // Two, so a figure is not one line repeated; drawn rather than authored.
      const a = pool[Math.floor(rng() * pool.length)];
      const b = pool[Math.floor(rng() * pool.length)];
      return a === b ? [a] : [a, b];
    })(),
    region,
    mintedWorldDay: worldDay,
    origin,                       // WHY they exist — the event that made them, kept so the world can tell it
    legend: { tier, weight: weight ?? tierBirthWeight(tier) },
  };
  ws.mintedFigures.push(fig);
  return fig;
}

/** SNG-298 — PEOPLE CHANGE THEIR MINDS. Erik: *"I want NPCs to be able to grow and evolve too — their cares
 *  and wants might shift or they might gain new ones, especially if they are interacting with the player or
 *  get a strike attempted against them."*
 *
 *  Until now a figure's cares were fixed at authoring and never moved again. Everything else about them could
 *  change — their rung, their record, their title, whether they were alive — but not what they wanted, which
 *  is the one thing that would actually make them feel like a person rather than a position.
 *
 *  THREE MOVEMENTS, and the third is what keeps the other two honest:
 *
 *   · HARDENING — something happens to you over an arc you already care about, and you dig in. Weight up.
 *   · ACQUISITION — something happens to you over an arc you had no opinion on, and now you do. Somebody
 *     tried to have you removed from a front; that is how a front becomes YOUR front.
 *   · EROSION — a care you never spend attention on fades, and eventually drops. Without this, cares only
 *     ever accumulate: every figure ends up caring about everything, which makes the attention budget
 *     meaningless (there is nothing to choose between) and makes them all the same person.
 *
 *  ⛔ DIRECTIVE SNG-280 — NO APPROVAL ANYWHERE IN HERE. A strike does not make its target VIRTUOUS, it makes
 *  them INVESTED: the new care opposes whoever acted on them, which is causal rather than moral, and works
 *  identically for the Maw and for the Rootkin. And a figure who takes the player's side does so because of
 *  the relationship they already have with that player — a player the world dislikes recruits opposition just
 *  as reliably as a liked one recruits allies. Nothing here rewards being agreeable.
 *
 *  Pure: takes a figure and what happened to them, returns the new care list and why. Mutates nothing.
 */
export function evolveCares(figure, { struckOnArcs = [], playerArcs = [], relationship = 0, idleArcs = [], cfg = {} } = {}) {
  const maxCares = Number.isFinite(cfg.maxCares) ? cfg.maxCares : 4;
  const hardenBy = Number.isFinite(cfg.hardenBy) ? cfg.hardenBy : 1;
  const maxWeight = Number.isFinite(cfg.maxCareWeight) ? cfg.maxCareWeight : 4;
  const erodeBy = Number.isFinite(cfg.erodeBy) ? cfg.erodeBy : 1;

  const cares = affinitiesOf(figure).map(c => ({ ...c }));
  const byArc = new Map(cares.map(c => [c.arcId, c]));
  const changes = [];

  // 1 + 2 — what was DONE TO THEM. An attempt on your life over an arc is the strongest opinion-former in
  //         the model, which is why Erik named it: it is the moment a front stops being abstract.
  for (const { arcId, byDir } of struckOnArcs) {
    if (!arcId) continue;
    const have = byArc.get(arcId);
    if (have) {
      const before = Number(have.weight) || 1;
      have.weight = Math.min(maxWeight, before + hardenBy);
      if (have.weight !== before) changes.push({ kind: "hardened", arcId, to: have.weight });
    } else if (cares.length < maxCares) {
      // ⛔ The direction OPPOSES whoever came for them. Not a judgement — you push back on the people who
      // pushed you, whichever side either of you is on.
      const c = { arcId, dir: byDir ? -Math.sign(byDir) : -1, weight: 1 };
      cares.push(c); byArc.set(arcId, c);
      changes.push({ kind: "acquired", arcId, why: "an attempt was made on them over it" });
    }
  }

  // 3 — the PLAYER. Proximity makes an argument salient; the RELATIONSHIP decides which way they take it.
  //     A player the world has cause to dislike recruits opposition exactly as reliably as a liked one
  //     recruits allies, so this cannot be farmed by being pleasant.
  for (const { arcId, dir } of playerArcs) {
    if (!arcId || !dir) continue;
    const have = byArc.get(arcId);
    const side = relationship >= 0 ? Math.sign(dir) : -Math.sign(dir);
    if (have) {
      if (Math.sign(have.dir) === side) {
        const before = Number(have.weight) || 1;
        have.weight = Math.min(maxWeight, before + hardenBy);
        if (have.weight !== before) changes.push({ kind: "hardened", arcId, to: have.weight, why: "the player has been at it with them" });
      }
      // ⚠️ A figure who ALREADY leans the other way is NOT flipped by knowing the player. People do not
      //    change sides because someone they know is on the other one — that would make the player a
      //    persuasion machine and every NPC weather.
    } else if (cares.length < maxCares) {
      const c = { arcId, dir: side, weight: 1 };
      cares.push(c); byArc.set(arcId, c);
      changes.push({ kind: "acquired", arcId, why: relationship >= 0 ? "they have been in it alongside the player" : "they have been on the other side of the player" });
    }
  }

  // 4 — EROSION. What you never tend, you stop holding.
  for (const arcId of idleArcs) {
    const have = byArc.get(arcId);
    if (!have) continue;
    have.weight = (Number(have.weight) || 1) - erodeBy;
    if (have.weight <= 0) changes.push({ kind: "let go", arcId });
  }
  const kept = cares.filter(c => (Number(c.weight) || 0) > 0);

  // ⚠️ NEVER LEAVE THEM WITH NOTHING. A figure with no cares is invisible to `living` and drops out of the
  //    world entirely — erosion is meant to narrow someone, not delete them.
  const final = kept.length ? kept : cares.slice(0, 1).map(c => ({ ...c, weight: 1 }));
  return { cares: final, changes };
}
/** SNG-288 — A CAREER, NOT A RUNG.
 *
 *  ⚠️ `figureTenure.deeds` and `.losses` RESET ON PROMOTION — they measure progress toward the NEXT rung,
 *  which is exactly right for the ladder and exactly wrong for the mythic paths. Aevi's THE SURVIVOR is
 *  "beaten again and again and never once killed": a whole life, not one rung of it. Read per-rung, a figure
 *  who lost forty times across four rungs would show ten, and the path that is about a long bad record would
 *  be unreachable by the very figures it describes.
 *
 *  So the career record is kept ALONGSIDE tenure and never cleared. It costs one object per figure.
 */
export function career(ws, id) {
  ws.figureCareer = ws.figureCareer || {};
  return (ws.figureCareer[id] ||= {
    deeds: 0, losses: 0, wins: 0, deaths: 0, retrieved: 0,
    stageMoves: 0, guards: 0, protectedDeaths: 0,
    negWeight: 0, totalWeight: 0, spread: 0,
  });
}
/** SNG-279 — DEEDS, NOT YEARS. Aevi measured the thing that mattered: the old ladder needed 15.5 world-years
 *  riffraff-to-mythic, which at ~3.14 world-hours per beat is roughly 2,200 player-hours. **No player would
 *  ever have seen a single promotion.** I built an entire earned-tier system that was, in play, invisible.
 *
 *  So time-in-rank becomes a FLOOR and the gate becomes DEEDS — and Aevi is right that it answers Erik's
 *  framing better than years did: surviving eight years of a world nobody is playing is not staying;
 *  surviving eight contests is.
 *
 *  ⛔ DIRECTIVE SNG-280 — NO MORAL WEIGHTING. Every contested thing WON scores the same, whichever direction
 *  it points. A Maw who levers three rivals rises exactly as fast as a guard who stops three knives. Aevi's
 *  first draft weighted guard 4 and a landed strike 2 and justified it as "the behaviour most worth having";
 *  Erik caught it as protection-over-aggression installed as physics, which would have locked the Maw, the
 *  Silencers and the Grave-Callers out of legendary and then reported that back as a finding about the world.
 *  The weights below reflect COST, DIFFICULTY, RISK and SCALE. Never approval.
 */
export const DEED_WEIGHTS = {
  arcContestWon:  3,   // you were in a contest and it went your way
  strikeLanded:   3,   // you reached someone the fighting could not — same price as stopping one
  strikeSurvived: 3,   // you were the mark and you are still here
  guardIntercept: 3,   // you stood over someone and it held
  stageMoved:     3,   // the arc itself moved while you were holding it
  spreadPerHop:   2,   // a deed that travelled: 2 per hop, so scale sets the score
  heldThroughCrisis: 1, // you kept a front on a pass that cost you your own time
  // SNG-304 (Aevi): "the deed ledger had seven sources, six combat-shaped, and the only non-combat one fires
  // ONLY when holding COST YOU YOUR PERSONAL TIME — you were paid for sacrifice, never for work. Meanwhile
  // `applyEpicArcPush` shows that LEANING is what actually moves arcs, every pass, for every figure. THE
  // LEDGER REWARDED THE AMPLIFIER AND IGNORED THE ENGINE." Weight 3, the same as a contest won, because
  // holding a front for five straight passes is what moves an arc and nothing was paying for it.
  //
  // ⛔ NOT A PEACEFUL-FIGURE PRIZE, per DIRECTIVE SNG-280 and Aevi's own guard on it: a marcher who holds one
  // front for five passes earns it identically. It rewards CONSTANCY — available to everyone, characteristic
  // of nobody — and the figures who chase every fire will never have it. That is the trade, and it is
  // symmetric. This is the answer to SNG-300's finding that every deed source but one needed a fight.
  heldTheLine:    3,
};

/** Credit a figure for something the world already recorded. `by` is a source key from DEED_WEIGHTS.
 *  `playerInvolved` marks a deed the PLAYER had a hand in, so a rise it later causes can say so by name. */
export function creditDeed(ws, figureId, by, { worldDay = 0, times = 1, playerInvolved = false } = {}) {
  if (!figureId || !DEED_WEIGHTS[by]) return 0;
  ws.figureTenure = ws.figureTenure || {};
  const t = (ws.figureTenure[figureId] ||= { tier: null, sinceDay: worldDay, wins: 0, losses: 0 });
  const gained = DEED_WEIGHTS[by] * (Number(times) || 1);
  t.deeds = (t.deeds || 0) + gained;
  // SNG-288: the same credit, kept for life. The rung forgets; the career does not.
  const c = career(ws, figureId);
  c.deeds += gained;
  if (by === "stageMoved") c.stageMoves += (Number(times) || 1);
  if (by === "guardIntercept") c.guards += (Number(times) || 1);
  // WHAT they did, kept for attribution — Aevi: "a rank that arrives without a reason is a number."
  t.deedLog = (t.deedLog || []).slice(-11).concat([{ by, worldDay, playerInvolved }]);
  if (playerInvolved) t.playerTouched = true;
  return gained;
}
/** SNG-288 — SEVEN ROADS TO MYTHIC. Erik overturned the single condition: *"losses isn't the right metric —
 *  you could become mythical after suffering hundreds of losses but not dying. Mythical for a variety of
 *  reasons is the right thrust."*
 *
 *  Aevi is right that this is the modes-and-tails insight applied to the top rung: `unbeaten` did not define
 *  mythic, it defined ONE KIND of mythic and silently ruled out every other. And the arithmetic made it
 *  unsatisfiable — at the measured 81% favourite win rate, forty contests without a loss is 0.02%.
 *
 *  ANY ONE PATH QUALIFIES. The rung stops being evaluative ("the best") and becomes descriptive ("the world
 *  has a story about this person") — and WHICH road they walked is recorded, because "she was never brought
 *  down" and "he has been brought down forty times and is still standing" are different people.
 *
 *  ⛔ DIRECTIVE SNG-280: THE FEARED exists so the top rung does not silently select for virtue. A figure
 *  known widely for harm reaches mythic by that road, at the same order of difficulty as THE KEPT. Neither is
 *  the real one.
 *
 *  Reads the CAREER, never the rung — see `career()` for why.
 */
export function mythicPathFor(ws, figureId, paths, bearer = null) {
  const c = ws?.figureCareer?.[figureId];
  if (!c || !Array.isArray(paths)) return null;
  // Deed shape, for THE FEARED and its counterweight. Read off the bearer's own deed record when there is
  // one; a figure with no recorded deeds simply cannot walk the roads that ask about their character.
  const deeds = Array.isArray(bearer?.deeds) ? bearer.deeds : [];
  const totalW = deeds.reduce((a, d) => a + Math.abs(Number(d.weight) || 0), 0);
  const negW = deeds.reduce((a, d) => a + (Number(d.weight) < 0 ? Math.abs(Number(d.weight)) : 0), 0);
  const negShare = totalW > 0 ? negW / totalW : 0;
  const reach = new Set(deeds.flatMap(d => d.spread || [])).size;

  for (const path of paths) {
    const k = path?.condition || {};
    if ((c.deeds || 0) < (k.deeds ?? 0)) continue;
    if (k.maxLosses != null && (c.losses || 0) > k.maxLosses) continue;
    if (k.minLosses != null && (c.losses || 0) < k.minLosses) continue;
    if (k.deaths != null && (c.deaths || 0) > k.deaths) continue;
    if (k.retrievedFromDeath != null && (c.retrieved || 0) < k.retrievedFromDeath) continue;
    if (k.arcStagesMoved != null && (c.stageMoves || 0) < k.arcStagesMoved) continue;
    if (k.guardsHeld != null && (c.guards || 0) < k.guardsHeld) continue;
    if (k.protectedDeaths != null && (c.protectedDeaths || 0) > k.protectedDeaths) continue;
    if (k.negativeWeightShare != null && negShare < k.negativeWeightShare) continue;
    if (k.spread != null && reach < k.spread) continue;
    return { id: path.id, name: path.name, why: path.whatItMeans || null };
  }
  return null;
}
/** SNG-269/2c — TIER IS EARNED, NOT AUTHORED. Erik: "the ones that stay the longest are the true legends."
 *
 *  Aevi calls this the biggest reframe in the system, and it has one hard consequence for the engine: a
 *  figure's tier can no longer be read off content, because content is READ-ONLY and SHARED. A legend made
 *  in this world is not a legend in anyone else's. So the earned rung lives in world state as an OVERRIDE,
 *  and `tierOf` is the ONE place anything asks what rung somebody is on.
 *
 *  ⛔ Do not confuse this with `promotionCandidates`/`promoteInto` in the generated-canon system. That is a
 *  locally-generated entity becoming shared world-truth. Same word, unrelated machinery — Aevi flagged the
 *  collision and wiring one to the other would be a genuine mess.
 */
export function tierOf(ws, f) {
  return ws?.figureTier?.[f?.id] || f?.tier || f?.legend?.tier || null;
}

/** Advance every living figure's standing one pass. Rising takes TIME AT RUNG plus the thing that rung is
 *  about; falling takes giving up. Returns [{ id, from, to, why }] so the world can say who rose. */
export function advanceStandings(ws, roster, worldDay, cfg = {}) {
  const YEAR = Number.isFinite(cfg.worldYearDays) ? cfg.worldYearDays : 365;
  // Aevi's proposedRule, made mechanical. Each rung: how long you must hold it, and what else it asks.
  // SNG-279: `years` is now a FLOOR, and `deeds` is the gate. Aevi's compressed floors put the full ladder at
  // 1.30 world-years instead of 15.5 — a mythic reachable in a long campaign instead of never. A busy figure
  // clears a floor on deeds; a quiet one waits. That asymmetry is the point: the world's risers are the ones
  // who were DOING something.
  const RUNGS = cfg.promotion || {
    riffraff:  { to: "notable",   years: 0.05, deeds: 4 },
    notable:   { to: "heroic",    years: 0.10, deeds: 10 },
    heroic:    { to: "epic",      years: 0.20, deeds: 22 },
    epic:      { to: "legendary", years: 0.35, deeds: 70 },
    legendary: { to: "mythic",    years: 0.60, deeds: 170, unbeaten: true },
  };
  ws.figureTenure = ws.figureTenure || {};
  ws.figureTier = ws.figureTier || {};
  const out = [];
  for (const f of roster) {
    const tier = tierOf(ws, f);
    if (!tier) continue;
    const t = (ws.figureTenure[f.id] ||= { tier, sinceDay: worldDay, wins: 0, losses: 0 });
    // A NEW RUNG restarts the clock — but only a REAL one. `creditDeed` may have opened this record first,
    // with no tier on it, and treating that placeholder as "the rung changed" wiped the figure's deeds and
    // reset their floor timer on the very next pass. Nobody could ever cross a floor: every scored deed
    // silently cancelled the tenure that deed was supposed to count toward.
    if (t.tier == null) { t.tier = tier; }                       // adopt, do not reset
    else if (t.tier !== tier) { t.tier = tier; t.sinceDay = worldDay; t.wins = 0; t.losses = 0; t.deeds = 0; t.deedLog = []; }
    if (effectiveEpicStatus(ws, f.id, worldDay) === "dead") continue;
    const rule = RUNGS[tier];
    if (!rule) continue;
    const heldFor = (worldDay - t.sinceDay) / YEAR;
    const deeds = t.deeds || 0;
    if (heldFor < (rule.years ?? 0)) continue;                    // the floor
    if (deeds < (rule.deeds ?? rule.wins ?? 0)) continue;         // the gate (`wins` kept for old configs)
    // SNG-288: the top rung is not one condition. Any of the seven roads qualifies, and which one is
    // RECORDED — the distribution across paths is the thing worth knowing, and "never brought down" and
    // "brought down forty times and still standing" must not read as the same person.
    let viaPath = null;
    if (rule.paths) {
      viaPath = mythicPathFor(ws, f.id, cfg.mythicPaths || [], f);
      if (!viaPath) continue;
    } else if (rule.unbeaten && t.losses > 0) continue;
    // WHAT THEY DID, not just that it happened. Attribution is the requirement, not the garnish.
    const counts = {};
    for (const d of (t.deedLog || [])) counts[d.by] = (counts[d.by] || 0) + 1;
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    const PHRASE = {
      arcContestWon: "winning what they contested", strikeLanded: "reaching people others could not",
      strikeSurvived: "surviving what was sent at them", guardIntercept: "standing over people who lived because of it",
      stageMoved: "being there when it turned", spreadPerHop: "a name that travelled",
      heldThroughCrisis: "holding a front at their own cost",
    };
    const causedByPlayer = !!t.playerTouched;
    ws.figureTier[f.id] = rule.to;
    ws.figureTenure[f.id] = { tier: rule.to, sinceDay: worldDay, wins: 0, losses: 0, deeds: 0, deedLog: [] };
    out.push({ id: f.id, name: f.name, from: tier, to: rule.to, deeds, causedByPlayer, path: viaPath?.id || null,
      why: viaPath?.name ? `— ${viaPath.name}` : (top ? PHRASE[top[0]] || "what they have been doing" : "what they have been doing") });
  }
  return out;
}

/** Aevi: "a wounded figure who abandons every front should fall a rung — if lasting is what makes a legend,
 *  failing to last should cost the title." Demotion is the same ladder run downward, and it is what keeps
 *  the pyramid a pyramid: without it, promotion alone would eventually make everyone mythic.
 *
 *  ⛔ SNG-431 §2 — AND IT MAY ONLY BE CALLED BY AN EVENT. Measured across all five players over 190 news
 *  items: heroic ×6, epic ×2, legendary ×1 demoted, ZERO promotions — a ladder that only goes down. The
 *  trigger was SILENCE (out of action N passes running), and `SYSTEM_SPEC.md` does not authorise it: its one
 *  demotion rule is about `fresh` GENERATED entities dropping out of propagation, not about `heroic / epic /
 *  legendary`, which are authored figures with a `tierBirthWeight`. The spec's governor is PROPAGATION, NOT
 *  RANK. ⚠️ Erik's ruling: authored tiers do not demote. Silence makes a figure DORMANT (`goDormant` below);
 *  a rung is LOST only to an event — defeated and unavenged, want permanently resolved, killed.
 *
 *  `reason` is required and recorded, so the next reader can see which event took the rung. */
export function demoteFigure(ws, f, worldDay, reason = null) {
  if (!DEMOTION_EVENTS.includes(reason)) return null;   // silence is not an event
  const DOWN = { mythic: "legendary", legendary: "epic", epic: "heroic", heroic: "notable", notable: "riffraff" };
  const tier = tierOf(ws, f);
  const to = DOWN[tier];
  if (!to) return null;
  ws.figureTier = ws.figureTier || {};
  ws.figureTier[f.id] = to;
  ws.figureTenure = ws.figureTenure || {};
  ws.figureTenure[f.id] = { tier: to, sinceDay: worldDay, wins: 0, losses: 0 };
  // ⚠️ AND IT IS WRITTEN DOWN. The news is capped, so "no tier-lost news" is not evidence that no rung was
  // taken — I read exactly that off a probe and drew the wrong conclusion from it. A durable log is what
  // makes the ladder's shape measurable at all.
  (ws.tierLossLog = ws.tierLossLog || []).push({ id: f.id, name: f.name, from: tier, to, reason, worldDay });
  if (ws.tierLossLog.length > 200) ws.tierLossLog.splice(0, ws.tierLossLog.length - 200);
  return { id: f.id, name: f.name, from: tier, to, reason };
}

/** ⛔ THE ONLY THINGS THAT COST A RUNG. Erik's ruling, as data rather than as three scattered call sites —
 *  a fourth caller has to be added here on purpose, which is the point. */
export const DEMOTION_EVENTS = ["defeated_unavenged", "want_resolved"];

/** SNG-431 §2 — SILENCE MAKES A FIGURE DORMANT, NOT LESSER.
 *
 *  This IS the spec's rule, correctly applied: *"Untouched `fresh` DEMOTES — drops out of world-tick and
 *  proactive GM reference. Never deleted… attention keeps a thing real; inattention lets it go dormant."*
 *  They keep their rank and their record; they simply stop costing the tick anything until something touches
 *  them. ⚠️ AND THE LINE THE OLD PATH FIRED WAS AEVI'S OWN, MISAPPLIED: *"Nobody stood over him"* is what you
 *  say when a legend is beaten and no one takes their place. Fired for a quiet season it is just wrong. */
export function goDormant(ws, f, worldDay) {
  ws.figureDormant = ws.figureDormant || {};
  if (ws.figureDormant[f.id]) return null;
  ws.figureDormant[f.id] = { sinceDay: worldDay, tier: tierOf(ws, f) };
  return { id: f.id, name: f.name, tier: tierOf(ws, f) };
}

/** True while the world has stopped spending its attention on them. */
export function isDormant(ws, id) { return !!ws?.figureDormant?.[id]; }

/** ⛔ AND DORMANT IS NOT A GRAVE. Attention brings them back at the rank they kept — the player meeting or
 *  asking after them, or the world naming them in something that happened. A door out is what makes this the
 *  spec's dormancy rather than a slower deletion. Returns the id if it woke someone. */
export function wakeFigure(ws, id, worldDay) {
  if (!ws?.figureDormant?.[id]) return null;
  delete ws.figureDormant[id];
  if (ws.outOfAction) ws.outOfAction[id] = 0;   // the clock that put them under restarts too
  ws.figureWokeDay = ws.figureWokeDay || {};
  ws.figureWokeDay[id] = worldDay;
  return id;
}

/** SNG-209/SNG-270 — GOING AFTER YOUR OWN DEAD. Erik: "death isn't permanent necessarily. Both NPCs and
 *  players should be able to quest to resurrect... there are levels of death written in the lore. We need
 *  to use them."
 *
 *  `resolveRetrieval` has existed since SNG-209 and only AUTHOR MODE ever called it — a whole death ladder
 *  with a road back that no inhabitant of the world had ever walked. So the dead simply sank: every legend
 *  killed offscreen deepened on a timer until they sealed, and nobody ever came for them.
 *
 *  THE COST IS ATTENTION, which is what makes it a decision rather than a free wish. A figure who goes
 *  after their dead spends a front doing it — the arc they would have been pushing goes unheld this pass,
 *  and the other side gains it for nothing. That is exactly the trade Erik described for attention
 *  generally, applied to the most human thing a person can spend it on.
 *
 *  WHO GOES: someone who shared a care with the dead. Not the strongest figure available — the one who was
 *  on their side of something. Depth sets the odds (the threshold is nearly free; the deep dark rarely
 *  works), rank helps, and FAILING SINKS THEM FURTHER — a failed reach at the deep dark seals them for
 *  good. Trying is the risk; that is what makes leaving someone in the dark a real choice too.
 *
 *  Returns { attempts, retrievers } — retrievers is a Set of ids that owe a front to the dead this pass. */
/** ⛔ SNG-597 §3 — "SHE DIDN'T MENTION IT TO SILAS." A new wish of a companion's reaches the player's own news, once: Aevi's line,
 *  "Marrow has been asking after the Scouring Hand's resting place", is the shape. `ws.companionWishSeen` remembers what was said,
 *  and forgets a wish that has ended so a new one is told again. Returns the news items. */
export function companionWishNews(ws, wanted, bound, worldDay) {
  if (!ws || !Array.isArray(bound) || !bound.length) return [];
  const byFigure = new Map(bound.map(b => [b.figureId, b]));
  const seen = ws.companionWishSeen || (ws.companionWishSeen = {});
  const live = new Set();
  const out = [];
  for (const w of wanted || []) {
    const b = byFigure.get(w?.byId);
    if (!b) continue;
    const key = `${w.byId}|${w.deadId}`;
    live.add(key);
    if (seen[key] != null) continue;
    seen[key] = worldDay;
    out.push({ text: `${b.companionName} has been asking after where ${w.deadName || "someone"} lies — wanting them back from the dark.`,
      worldDay, tier: "event", section: "yours", figureId: w.byId });
  }
  for (const key of Object.keys(seen)) if (!live.has(key) && byFigure.has(key.split("|")[0])) delete seen[key];
  return out;
}

/** ⛔ SNG-597 §3 — THE GM: what a companion who is also a figure of the world is carrying — how their attention is spent, and what
 *  they want — so they can bring it up in their own voice. Null when nobody in the company is one. */
export function companionLivesForGM(character, content = {}) {
  const ws = character?.worldState || {};
  const roster = worldRoster(ws, content);
  const bound = boundFigures(character, { content, roster });
  if (!bound.length) return null;
  const arcName = (id) => (content?.greaterArcs || []).find(a => a?.id === id)?.name || String(id || "").replace(/^arc_/, "").replace(/_/g, " ");
  const player = character?.name || "the player";
  return bound.map(b => {
    const f = roster.find(x => x.id === b.figureId);
    const cares = currentCares(ws, f).filter(c => Math.sign(dirSign(c.dir)))
      .slice().sort((x, y) => (Number(y.weight) || 1) - (Number(x.weight) || 1)).slice(0, 3)
      .map(c => `${attentionWord(c.weight)} ${arcName(c.arcId)} (${dirSign(c.dir) > 0 ? "for it" : "against it"})`);
    const wants = (ws.retrievalWanted || []).filter(x => x.byId === b.figureId).map(x => `wants ${x.deadName || x.deadId} back from the dark`);
    return `- ${b.companionName} — in the wider world, ${b.figureName} — travelling with ${player}: ${[...cares, ...wants].join("; ") || "nothing of their own stirring right now"}.`
      + (wants.length ? ` Going after it is something ${b.companionName} would ask ${player} for, not do alone.` : "");
  }).join("\n");
}

/** ⛔ SNG-597 §2 — KIN IS THE SAME SIDE OF THE SAME THING, AND THE ONE WHO CARED MOST GOES.
 *  Aevi: "`dir` IS RIGHT THERE ON EVERY AFFINITY AND IS NEVER COMPARED. Two figures on opposite sides of the same arc are the
 *  *most* opposed people in the valley, and this reads them as kin." And: "The person who cared most should be reaching, not the
 *  person who ranks highest."
 *  ⚑ MEASURED on Loki's save (Erik: "Ossitide is trying to bring someone back… it was a nasty character"): the Scouring Hand's
 *  loaded record cares about THREE arcs, and Maren Ossitide about two of them — on the OTHER side of both. The arc-only rule found
 *  68 living "kin" for an Unmaker and took the highest rung among them. The row was not stale; the rule was wrong.
 *  ⛑ Kin share an arc AND its side; a rival of the dead (either way round) is never kin; and they are ranked by STAKE — the
 *  weight of their own care in what they shared — with rank only breaking a tie. Returns [{ f, stake, shared }], best first. */
export function kinOf(ws, dead, living, worldDay) {
  const sideOf = new Map();
  for (const c of currentCares(ws, dead)) { const s = Math.sign(dirSign(c.dir)); if (s) sideOf.set(c.arcId, s); }
  if (!sideOf.size) return [];
  const rivalsOf = (f) => new Set((f?.rivals || f?.legend?.rivals || []).map(String));
  const deadRivals = rivalsOf(dead);
  return (living || [])
    .filter(f => f?.id && f.id !== dead?.id && effectiveEpicStatus(ws, f.id, worldDay) === "active"
      && !deadRivals.has(f.id) && !rivalsOf(f).has(String(dead?.id)))
    .map(f => {
      const shared = currentCares(ws, f).filter(c => sideOf.has(c.arcId) && Math.sign(dirSign(c.dir)) === sideOf.get(c.arcId));
      return { f, shared, stake: shared.reduce((a, c) => a + Math.max(1, Math.abs(Number(c.weight)) || 1), 0) };
    })
    .filter(x => x.stake > 0)
    .sort((a, b) => b.stake - a.stake || tierRank(tierOf(ws, b.f)) - tierRank(tierOf(ws, a.f)) || String(a.f.id).localeCompare(String(b.f.id)));
}

export function attemptRetrievals(ws, roster, living, worldDay, rules = {}, cfg = {}, rng = Math.random, { bound = null } = {}) {
  const attempts = [];
  const wanted = [];
  const retrievers = new Set();
  const rate = Number.isFinite(cfg.retrievalRate) ? cfg.retrievalRate : 0.25;
  // ⛔ SNG-655 · AEVI'S DEFECT 2 — `retrievalOddsByDepth` IS RETIRED. This line held a SECOND derivation of the
  // question CCODE-504 had just answered once: `{0: .7, 1: .45, 2: .2}` + 0.05×tier, in fractions, beside
  // `rules.death.retrieval.byDepth`'s `[70, 45, 20]` in points. Two tables for one rule drift the week one of
  // them is tuned, and the tuner has no way to know the other exists. `rollRetrieval` is the one answer now,
  // and the tier is a named term in it (`perTier`).
  for (const [id, st] of Object.entries(ws.epicStatus || {})) {
    if (st?.status !== "dead" || !isRetrievable(st, worldDay, rules)) continue;
    const onCooldown = ws.retrievalTried?.[id] && worldDay - ws.retrievalTried[id] < (cfg.retrievalCooldownDays ?? 30);
    // ⛔ LOOK THEM UP IN THE FULL ROSTER, NOT `living` — `living` excludes the dead BY DEFINITION, so the
    // dead figure resolved to a bare `{ id }` with no cares, nobody shared a care with them, and not one
    // retrieval was ever attempted. Searching for a dead person in the list of the living: it returns
    // nothing, forever, and never once errors.
    const dead = roster.find(f => f.id === id) || { id };
    // Someone who stood on the same SIDE of something, and cared most about it (SNG-597 §2 — `kinOf`). Failing that, nobody comes.
    const kin = kinOf(ws, dead, living, worldDay);   // SNG-298: cares as they are NOW, through `currentCares`
    if (!kin.length) continue;
    const who = kin[0].f;
    // WHO WANTS THEM BACK — recorded for EVERY reachable dead with living kin, not only the ones somebody
    // reaches for this pass. That is the difference between a corpse and a QUEST: the GM can only offer
    // "go get them back for me" if it knows there is a someone doing the asking. Erik: "we should have
    // quests to retrieve for NPCs."
    wanted.push({ deadId: id, deadName: dead.name || null, byId: who.id, byName: who.name || null,
      depth: deathDepth(st, worldDay, rules), waiting: !!onCooldown, ...(bound?.has(who.id) ? { withParty: true } : {}) });
    // ⛔ SNG-597 §3: someone travelling with a player does not go into the dark from their side — the wanting is theirs to bring
    // to the player, and the going is something they ask for.
    if (bound?.has(who.id)) continue;
    if (onCooldown || rng() >= rate) continue;
    retrievers.add(who.id);
    (ws.retrievalTried ||= {})[id] = worldDay;
    const depth = deathDepth(st, worldDay, rules);
    // ⚠️ THE REACH IS STATED, NOT DERIVED FROM A RANK THAT DOES NOT EXIST. A figure has a TIER and no craft
    // level, so mapping one onto the other would be inventing a rule nobody has ruled — and passing rank 1
    // would have silently closed the near dark and the deep dark to every NPC retrieval in the game, which is
    // the kind of change that looks like a bug for a month. It states the reach the world tick has always had:
    // whoever comes gets as deep as they need, and the ODDS are what the tier moves.
    const roll = rollRetrieval(st, { reach: depth, tier: tierRank(tierOf(ws, who)), currentDay: worldDay, rules, rng });
    if (!roll.pct) continue;   // a refusal to be brought back is honoured here too, and costs them nothing
    const won = roll.outcome === "return";
    const res = resolveRetrieval(st, won ? "return" : "fail", { currentDay: worldDay, changed: won ? "came back changed" : null });
    if (won) career(ws, id).retrieved++;   // SNG-288: THE RETURNED — ties the death ladder to the tier ladder
    attempts.push({ deadId: id, byId: who.id, byName: who.name, depth, odds: roll.pct / 100, pct: roll.pct, rolled: roll.rolled,
      terms: roll.terms, outcome: res.ok ? res.outcome : "refused", sealed: !!st.deathState?.sealed });
  }
  ws.retrievalWanted = wanted;
  return { attempts, retrievers, wanted };
}

export function offscreenPopulation(character, content = {}, { worldDay = 0, rng = Math.random, lastEpicDay = null, minEpicGapDays = 3, epicRate = 0.6 } = {}) {
  const out = [];
  // ⛔ CCODE-812 (Aevi's F206): NOBODY WHO IS HERE HAS BEEN ANYWHERE ELSE. "[while away] Ilse kept her watch and went home with nothing changed", on the page of somebody who had held Maren up all that night. Whoever the open scene has in it, and
  // whoever travels along, is left out until they part; their turn comes then, with the days they waited.
  const seen = new Set([...presentOf(character, (character?.activeScene?.sceneState?.npcsPresent || []).map(n => n?.name || n).filter(n => typeof n === "string"), []).map(p => p.id), ...(character?.activeScene ? activeCompany(character).map(m => m?.npcId).filter(id => !chargesOf(character, id).some(c => !c.done) && !awayOnJob(character, id)) : [])].filter(Boolean));
  const add = (id, name, kind, descriptor, source) => { if (id && name && !seen.has(id)) { seen.add(id); out.push({ id, name, kind, descriptor: descriptor || "their own ends", source }); } };
  // 1. established/nominated generated figures + threads (the original Phase-2 population)
  for (const r of [...generatedRecords(character, "npc"), ...generatedRecords(character, "arc")]) {
    if (!r._gen || (r._gen.tier !== "established" && r._gen.tier !== "nominated")) continue;
    const isArc = r._gen.type === "arc";
    add(r.id, r.name, isArc ? "arc" : "npc", isArc ? (r.tendency || r.pressure) : (r.wants || r.role), "generated");
  }
  // 2. MET NPCs — anyone in the registry with a want the world can carry (their authored catalog want, else
  //    their role/standing). Authored-vs-generated is not a reason a person's life stops (§3.1).
  for (const n of Object.values(character?.npcRegistry || {})) {
    if (n.status === "dead" || n.status === "departed") continue;
    const want = content.npcs?.[n.id]?.wants || n.role || null;
    if (!want) continue;
    add(n.id, n.name, "npc", want, "met");
  }
  // 3. EPIC / LEGENDARY (§3.3 / SNG-208 §3c). Their OWN rate — leaning toward presence now (Erik: "make sure
  //    their actions show up fairly frequently"), still a cooldown so it is felt, not a flood. Dead epics
  //    (SNG-208 §3b) are gone from the world and never stir again.
  const coolOk = lastEpicDay == null || (worldDay - lastEpicDay) >= minEpicGapDays;
  if (coolOk && rng() < epicRate) {
    const greats = worldRoster(character?.worldState, content).filter(f => (f.tier === "legendary" || f.tier === "epic") && effectiveEpicStatus(character?.worldState, f.id, worldDay) !== "dead");
    if (greats.length) { const f = greats[Math.floor(rng() * greats.length)]; add(f.id, f.name, "npc", f.wants || f.signature, "legend"); }
  }
  // 3b. MINTED (SNG-269/2b) — the figures this world made for itself. ⚠️ They must be HERE, not merely in
  //     `worldRoster`: a figure who is born into the roster but never enters the population exists on paper
  //     and never acts. That was the bug that made the vacancy streak re-fire forever — the newly minted
  //     figure could not hold the arc that produced them, so the seat stayed empty and minted another.
  for (const f of (character?.worldState?.mintedFigures || [])) {
    if (effectiveEpicStatus(character?.worldState, f.id, worldDay) === "dead") continue;
    add(f.id, f.name, "npc", f.wants || f.origin, "minted");
  }
  // 4. HEARD OF, not met (§3.2) — a codex PERSON node with no registry entry is exactly "known of, not met."
  //    SNG-199 made MEETING write the registry, so this marker exists for free (met people were filtered out
  //    above by their registry entry; generated/legend already `seen`). Appended LAST + low priority so the
  //    batch cap prefers the people the player actually knows; their descriptor is what he knows of them.
  //    Companions (companion-*) are their own thing, not offscreen figures.
  for (const t of Object.values(character?.codex?.topics || {})) {
    if (t.kind !== "person") continue;
    const id = t.entityId || t.id;
    if (!id || seen.has(id) || String(id).startsWith("companion-") || character?.npcRegistry?.[id]) continue;
    const fact = (t.facts || []).slice(-1)[0] || t.label;
    add(id, t.label, "npc", `known of: ${String(fact).replace(/^\[[^\]]*\]\s*/, "")}`, "heardof");
  }
  return out;
}

/** ⛔ CCODE-1142 (Erik, 12-18: "there needs to be only 1 offstage world engine... their own game doesn't control and run it") — TWO WAYS TO CALL IT NOW. `worldRuns`: a game whose figures the one
 *  engine runs: the people this character knows still get their days told, and the world's figures are left alone. `asWorld`: the engine's own daily run, `offstage.playersSeen`'s account of the
 *  players in hand: whom it may not harm, who has pushed which arc, and no telling by a model. Neither: each game for itself, as before (`rules.worldFigures` off). */
export async function advanceGeneratedOffscreen({ character, content = {}, evolveFn = aiGeneratedEvolution, now = Date.now(), rng = Math.random, model = null, worldRuns = false, asWorld = null } = {}) {
  // ⛔ SNG-648 §3.2 — THE BOUND NEMESIS, READ ONCE AND PASSED AT EVERY CLASH SITE BELOW.
  // ⚠️ I WRAPPED `applyEpicClashOutcome` FIRST, TO AVOID TOUCHING FOUR ARGUMENT LISTS, AND TWO GATES CAUGHT IT:
  // smoke 400 §1 and 433 count the CLASH SITES by that function's name, and a wrapper made them read zero. A
  // convenience that hides call sites from the audit whose whole job is call sites is a bad trade, so the option
  // is passed at each one and the sites stay visible to the tools that count them.
  const _nemesisId = asWorld ? asWorld.nemeses : nemesisIdOf(character);
  if (!character) return [];
  if (!character.worldState) character.worldState = initWorldState(1);
  const ws = character.worldState;
  const currentWorldDay = absoluteWorldDay(now);
  const elapsedWorldDays = currentWorldDay - (ws.lastTickWorldDay ?? currentWorldDay);
  // first observation just anchors the shared-clock baseline; nothing has elapsed yet
  if (ws.lastTickWorldDay == null) { ws.lastTickWorldDay = currentWorldDay; return []; }
  if (elapsedWorldDays <= 0) return [];

  // SNG-198B: the widened population, minus anyone whose want has already resolved (§2 — a resolved want
  // stops ripening). Batched (cap 4), never fanned out (§5 cost).
  const population = offscreenPopulation(character, content, { worldDay: currentWorldDay, rng, lastEpicDay: ws.lastEpicOffscreenDay })
    .filter(e => ws.wantProgress?.[e.id]?.status !== "resolved" && !(worldRuns && (e.source === "legend" || e.source === "minted")));   // CCODE-1142: the world's figures are the one engine's
  ws.lastTickWorldDay = currentWorldDay; // advance the baseline even if nobody's in scope
  const news = [];
  // SNG-204: open wakes decay over world-time; one nobody engaged closes unspawned (the world moves on). This
  // runs every tick, even when no figure is in scope — so a wake left unacted-on still fades on schedule.
  for (const w of decayWakes(character, currentWorldDay)) news.push({ text: `The moment to act on ${w.source.arcId ? String(w.source.arcId).replace(/^arc_/, "").replace(/_/g, " ") : "a passing consequence"} has closed — the world moved on.`, worldDay: currentWorldDay, tier: "ambient" }); // SNG-211: a fade is texture, not a headline
  // SNG-209 THE CLOCK: a death left untended sinks toward SEALED over world-time — a retrievable death is a
  // latent hook; a sealed one is beyond the roads back. Only deathState-bearing deaths are on the clock (epic
  // kills, wired in applyEpicClashOutcome); a pre-209 death without a state reads as "near dark" and is left
  // alone until someone stamps it. Names resolved for the news line; the seal itself is a real event.
  const deathNames = new Map();
  if (!worldRuns) for (const f of worldRoster(ws, content)) { const st = ws.epicStatus?.[f.id]; if (st) deathNames.set(st, f.name); }   // CCODE-1142: a legend's is the world's clock
  for (const n of Object.values(character.npcRegistry || {})) if (n && typeof n === "object") deathNames.set(n, n.name);
  // ⚠️ SNG-309 — AND THE PLAYER. This pass walked the roster and the NPC registry and stopped there, so a
  // dead player would sit at their starting depth FOREVER: never sinking, never sealing, permanently
  // retrievable. Putting the player on the death ladder is only half the job — the clock has to reach them
  // too, or "your party can still come for you" is not a race against anything.
  if (character?.status === "dead" && character.deathState) deathNames.set(character, character.name || "You");
  // ⛔ CCODE-434 (SNG-627 `healing`): A BODY LYING WHERE YOU KEEP AN INFIRMARY IS TENDED — it sinks slower, on the depth and the seal alike
  // (`death.js` reads one divisor). Where a body lies is where the person was last seen; the player's, where they fell. Stamped each pass,
  // and cleared when the infirmary or the hold is gone — tending is a place, not a blessing.
  {
    const holdCfg434 = content.rules?.economy?.holdStore ? { ...content.rules.economy.holdStore, features: content.rules.economy.holdFeatures || null } : null;
    const tend434 = (e, locId) => {
      if (!e?.deathState || e.deathState.sealed || !holdCfg434) return;
      const t = healingAt(character, locId, holdCfg434);
      e.deathState.tendedBy = t ? { holdId: t.hold.id, hold: t.hold.name || t.hold.id, feature: String(t.feature.name || t.feature.kind).split(" — ")[0] } : null;
    };
    for (const n of Object.values(character.npcRegistry || {})) if (n && n.status === "dead") tend434(n, n.lastSeen?.locationId || null);
    if (character?.status === "dead") tend434(character, character.currentLocationId || null);
  }
  for (const e of deepenDeaths([...deathNames.keys()], currentWorldDay, content.rules || {})) {
    const name = deathNames.get(e);
    if (name) news.push({ text: `${name} has passed beyond the roads back — the dark has closed over them, and no return remains.`, worldDay: currentWorldDay, tier: "event" });
  }
  if (!asWorld && (!population.length || !evolveFn)) {
    // ⛔ SNG-431 §3 — `stampNews`, NOT A SECOND HAND-ROLLED COPY OF IT. This is SNG-400's own finding
    // repeating inside the file that fixed it: `stampNews` was taught to carry the facts, and the TWO
    // stampers in this function were never switched over. They keep four fields and drop every id, so a
    // clash could be structured perfectly upstream and still arrive as a sentence and a tier. Both are the
    // path the world-tick actually takes, which is why Aevi measured 0 of 20.
    if (news.length) {
      const stamped = news.map(n => stampNews(n, { day: ws.lastTickDay ?? null, worldDay: n.worldDay, place: placeBagOf(ws, character, content) }));   // CCODE-398: placed
      tellHere(character, stamped, content);
    }
    return news;
  }
  // CCODE-99 — A LEGEND KEEPS A SEAT. Erik: "the epic and legendary NPCs should be doing things in the world
  // — the player is just one of many." Measured on his own most-played save: the population is 47 entries,
  // the legend sits at INDEX 36, and this batch was a flat `slice(0, 4)` — so generated entities and met NPCs
  // filled every seat and the legend was CUT BEFORE THE EVOLVER EVER SAW IT. Not sometimes: every turn, for
  // anyone who knows more than four people. `epicArcPushes` is empty in all 10 real saves for exactly this
  // reason, while the chain behind it — want outcome, arc push, rival clash — works perfectly when reached.
  //
  // So one seat is RESERVED. `offscreenPopulation` already paid for the cooldown and the rate roll before a
  // legend is offered at all, so if one is in the list it has earned its place; the flat slice was silently
  // overruling that. The other three seats are unchanged, and a population with no legend is untouched.
  // CCODE-102 — THE WINDOW ROTATES. Erik: "it seems dumb to slice any content if it isn't a big deal to keep
  // it and fully move things." The cap itself is real — each entity in the batch costs a generative call, and
  // this population is 47 long on his own save. What was NOT defensible is that the window never MOVED:
  // `offscreenPopulation` builds in a stable order, so `slice(0, 4)` handed the model THE SAME FOUR PEOPLE on
  // every pass, forever. Measured across five successive passes: identical. 43 of 47 could never move at all.
  //
  // So the batch is a ROTATING window over the whole population, advanced by one batch each pass and
  // persisted on the world state. Everyone comes round eventually, the cost per pass is unchanged, and the
  // reserved legend seat still overrides the rotation — a legend that earned its cooldown and rate roll is
  // never rotated past.
  const BATCH_N = 4;
  const legendAt = population.findIndex(e => e.source === "legend");
  const cursor = Number(ws.offscreenCursor) || 0;
  const rotated = population.length ? population.slice(cursor % population.length).concat(population.slice(0, cursor % population.length)) : [];
  const window = rotated.slice(0, BATCH_N);
  const batch = legendAt >= 0 && !window.some(e => e.source === "legend")
    ? [population[legendAt], ...window.slice(0, BATCH_N - 1)]
    : window;
  ws.offscreenCursor = population.length ? (cursor + BATCH_N) % population.length : 0;

  // CCODE-103 — THE WORLD KEEPS HAPPENING TO EVERYONE; ONLY THE TELLING WAITS ITS TURN.
  // Erik: "I don't want to lose the tick content on the npcs who aren't in the current update pass — those
  // should stack in a log for each, then get their full update when their window comes."
  //
  // Right, and it is what makes a rotating window honest rather than merely fair. Without it, a person 15
  // passes from their turn simply has 15 passes of nothing happen to them — the rotation would spread the
  // silence around instead of ending it. So every entity OFF the window accrues its elapsed days here, and
  // the entity whose turn comes is developed against the WHOLE span it waited, not just the last tick.
  //
  // Bounded on purpose: days accumulate as a number, not a transcript. The backlog is how LONG it has been
  // and what was pending, not a second history of the world — that already exists, and duplicating it here
  // would grow every save forever.
  // CCODE-105 — EVERY LEGEND ACTS EVERY PASS. THE BATCH ONLY DECIDES WHO GETS TOLD.
  //
  // Erik: "every NPC is acting every day... there needs to be some way to reconcile the actions — a legend
  // pushing an arc one way on day 5, then on day 15 we realize another legend countered that push THE SAME
  // DAY but did not get to have it told until day 15. We need a bit more coherency. Maybe a larger slice?"
  //
  // A larger slice makes the incoherence RARER, not absent — it is a sampling fix for a causality bug. The
  // actual fault is that MECHANICAL RESOLUTION and NARRATION were the same pass, so an arc only moved when
  // its mover happened to be in the window. Two counter-pushes on the same day could then be told a fortnight
  // apart, and the second would have to contradict a story the player already heard.
  //
  // So they are separated. The mechanical pass below runs over EVERY living legend, EVERY time, and it is
  // free: pure arithmetic, no generative call. Arc pushes NET — A at +3 and B at −2 on the same day is +1 on
  // that day, settled before anyone narrates anything. The generative batch is now purely a question of WHOM
  // TO TELL ABOUT, and telling something late can no longer contradict it, because the arithmetic already
  // happened on time.
  //
  // This also answers "is 4 enough for the world?" — 4 was never the world's reach, only its VOICE. The world
  // now moves at full population; 4 is how many of those movements get words this pass.
  if (!worldRuns) {
    // ⛔ SNG-431 §2: …AND NOT THE DORMANT. This is the spec's rule doing its actual work — "drops out of
    // world-tick and proactive GM reference. NEVER DELETED." They keep their rank, their record and their
    // place in the roster; they simply stop being spent on until attention comes back to them.
    const abilitiesByTradition = abilityIndexOf(content);
    const living = worldRoster(ws, content).filter(f =>
      f?.arcAffinity?.arcId && effectiveEpicStatus(ws, f.id, currentWorldDay) !== "dead" && !isDormant(ws, f.id));
    // CCODE-106 — THEY RESPOND TO WHAT IS HAPPENING. Erik: "if it's heard that something is moving forward,
    // other NPCs will become more motivated to try to stop or help it — where does that come in?"
    //
    // It did not. Every legend pushed a fixed `dir × weight` every pass forever, so an arc was the SUM OF A
    // CENSUS rather than a contest: whichever side had more figures won by arithmetic, at a constant rate,
    // and nobody ever reacted to losing. That is a world of people with opinions and no eyes.
    //
    // So the push is now scaled by how the arc stands AGAINST the pusher. Someone watching the thing they
    // fear gain ground leans in HARDER; someone whose side is already carrying it eases off. That single term
    // turns a tug-of-war into a RESTORING one — arcs still move, and decisively when one side is genuinely
    // stronger, but a runaway rallies its opposition instead of simply completing.
    //
    // Deliberately NOT modelled: who has HEARD what. Erik said "if it's heard", and a figure reacting to news
    // that has not reached them would be the reputation-outruns-news bug (CCODE-85) in a new place. Every
    // legend here reacts to the arc's own state, which is the thing they all live inside. Per-figure
    // knowledge is a real next step and it is named in the ALERT rather than faked here.
    const cfg = content.rules?.arcResponse || {};
    const sbCfg = content.skillBattle?.engine || content.rules?.skillBattle?.engine || null;
    const perPoint = Number.isFinite(cfg.perPoint) ? cfg.perPoint : 0.12;   // urgency gained per point against you
    const maxMult = Number.isFinite(cfg.maxMult) ? cfg.maxMult : 2.0;       // nobody pushes infinitely hard
    const minMult = Number.isFinite(cfg.minMult) ? cfg.minMult : 0.4;       // and a winning side never fully stops
    const netBefore = ws.arcNetPush || {};
    // CCODE-111: each figure now DECIDES where to spend itself. A care they leave gets no push from them at
    // all this pass — which is the vacancy Erik named: the other side gains that seat for free, without
    // winning anything. `attentionBudget` is a content dial; at 1 (the default) a legend fights one front.
    // CCODE-112: budget by TIER. A legend holds a couple of fronts; an epic one; a heroic figure half of one.
    // Content-dialled, and the fallback keeps a figure of unknown tier at the old single front.
    // SNG-269: BOTH tier strings. The roster re-tier renamed this rung `heroic`; `regional` survives as an
    // alias because authored content and `encounterFrame` still say it. A table carrying only one name
    // silently drops 28 figures to the unknown-tier fallback.
    const tierBudget = cfg.attentionByTier || { mythic: 3, legendary: 2, epic: 1, heroic: 0.5, regional: 0.5, notable: 0.5 };
    const budgetFor = f => {
      const t = tierOf(ws, f);        // SNG-269/2c: the EARNED rung, not the authored one
      const v = tierBudget[t];
      return Number.isFinite(v) ? v : (Number.isFinite(cfg.attentionBudget) ? cfg.attentionBudget : 1);
    };
    // SNG-270 — SOMEBODY GOES AFTER THE DEAD, and pays a front to do it. Run BEFORE attention is spent,
    // because the whole point is that this competes with the arcs: an ally in the dark and a front that
    // needs holding draw on the same budget, and choosing one is choosing against the other.
    // ⛔ SNG-597 §3 — A FIGURE TRAVELLING WITH THE PLAYER IS NOT FREE OFFSCREEN LABOUR (Aevi, O1), AND KEEPS HER OWN LIFE (O3):
    // "Do not take the arc away from her. Take the silence away." While they travel, their CARES still lean on the world, and what
    // they WANT is theirs to bring to the player — but nothing physical happens to or through them somewhere else: no duel, no strike
    // sent or taken or stood over, no challenge, no going into the dark. Those would happen where the player is, and are the GM's.
    const bound = asWorld ? new Set(asWorld.bound) : new Set(boundFigures(character, { content, roster: worldRoster(ws, content) }).map(b => b.figureId));
    const { attempts: retrievals, retrievers, wanted: wantedNow } =
      attemptRetrievals(ws, worldRoster(ws, content), living, currentWorldDay, content.rules, cfg, rng, { bound });
    ws.arcRetrievals = retrievals;
    for (const n of companionWishNews(ws, wantedNow, boundFigures(character, { content, roster: worldRoster(ws, content) }), currentWorldDay)) news.push(n);
    for (const r of retrievals) {
      // ⛔ CCODE-979 (§29 point 5): "when one comes back, that's news of the same weight". It never said who: now it names them, and is a return, read first like a death
      const back979 = worldRoster(ws, content).find(f => f?.id === r.deadId)?.name || null;
      if (r.outcome === "return") news.push({ text: `${r.byName || "Someone"} went into the dark and came back with ${back979 || "them"}. The valley has one of its own again — changed, but back.`, worldDay: currentWorldDay, tier: "event", kind: "return", returnedId: r.deadId, byId: r.byId || null });
      else if (r.sealed) news.push({ text: `${r.byName || "Someone"} reached too deep and lost them for good. That road is closed now.`, worldDay: currentWorldDay, tier: "event" });
    }

    // SNG-279 — IS THE PLAYER PUSHING THIS ARC? Aevi: when a player act crossed the threshold, the rise must
    // say so by name. This is the ONE causation path the offscreen tick can honestly see: the player's own
    // push on the same arc. (A player who killed a legend or struck a worker is a second path and is NOT
    // wired — those acts are recorded on the character, not in the tick, and claiming them here would be a
    // guess wearing an attribution.)
    const playerOnArc = (arcId) => { try { return (arcPushes(character, arcId)?.mine || 0) !== 0; } catch { return false; } };

    // SNG-275 — the personal claim. Dials live in content beside the rest of the attention model.
    const personalShare = Number.isFinite(cfg.personalShare) ? cfg.personalShare : 0.4;
    const crisisPull = Number.isFinite(cfg.crisisPull) ? cfg.crisisPull : 1.5;
    // SNG-304 — the holding streak's dials, read once per pass.
    const holdCfg = cfg.holding || {};
    const holdThreshold = Number.isFinite(holdCfg.deedAtPasses) ? holdCfg.deedAtPasses : 5;
    const holdRepeats = holdCfg.deedRepeats === true;   // Aevi's spec is once per hold; see the note below
    const wonThisPass = {};         // SNG-295: arcId -> Set(ids) who won a contest on it this pass
    const removedDefender = {};     // SNG-295: arcId -> Set(ids) whose strike emptied a front holding it
    const heldNothing = new Set();  // SNG-279: figures who spent their attention on no front at all
    const personalBeats = [];      // figures whose own life is ON THE PAGE this pass
    const neglectedLives = [];     // …and the ones who spent it on a crisis instead
    let livesLived = 0, livesOnThePage = 0;

    // SNG-303b — CRUSADES AND EXPOSURE END, and they must end HERE, before attention is spent. A crusade
    // whose term ran out but is still sitting in `ws.crusades` keeps collapsing that figure's cares to one
    // arc forever — a figure permanently reduced to a single front by an event twelve world-years ago. Aevi
    // left the duration question open ("one pass, or until resolved? … probably a content dial"), so it IS a
    // dial: `crusadeDays`, defaulting to a season, expired in exactly one place.
    for (const [id, c] of Object.entries(ws.crusades || {})) {
      if (!c || !(Number(c.untilDay) > currentWorldDay)) delete ws.crusades[id];
    }
    for (const [id, x] of Object.entries(ws.figureExposure || {})) {
      if (!x || !(Number(x.untilDay) > currentWorldDay)) delete ws.figureExposure[id];
    }

    const vacated = {};
    const leaning = {};   // CCODE-113: arcId -> who is pushing which way this pass
    for (const f of living) {
      const wantArc = f.wantArcId || f.legend?.wantArcId || null;
      // ⚠️ THE EVOLVED CARES, NOT THE AUTHORED ONES. `spendAttention` is where a care becomes behaviour, so
      // if it reads the authored list the whole of SNG-298 is inert: the shift gets written, announced in the
      // news, and then ignored by the very next pass. `spendAttention` keeps taking a plain figure — the
      // substitution happens here, at the one place that knows the world state.
      const fNow = { ...f, arcAffinities: currentCares(ws, f) };
      const { spent, unattended, personal, neglected } = spendAttention(fNow, { arcNetPush: netBefore },
        // A front spent in the dark is a front not spent on an arc — the cost that makes it a decision.
        { budget: Math.max(0, budgetFor(f) - (retrievers.has(f.id) ? 1 : 0)), perPoint, wantArcId: wantArc,
          // SNG-275: and a share is not the arcs' to spend at all — a person is not only their position on
          // the valley's five arguments. A crisis can borrow it; that borrowing is recorded, not free.
          personalShare, crisisPull });
      if (!spent.length) heldNothing.add(f.id);   // SNG-279: put themselves nowhere this pass
      if (personal > 0) {
        const pursuit = personalPursuitOf(f, rng);
        livesLived++;
        // SNG-433 §3.4: the beat carries WHERE they are, because the authored fragment templates have a
        // "Word from {place}" variant and a beat that dropped the figure's home could never reach it.
        if (pursuit) { livesOnThePage++; personalBeats.push({ id: f.id, name: f.name, pursuit, locationId: f.homeLocation || f.legend?.homeLocation || f.region || null }); }
      } else if (neglected) {
        // the care they are spending themselves on is the one they actually took this pass
        neglectedLives.push({ id: f.id, name: f.name, arcId: spent[0]?.care?.arcId ?? null, locationId: f.homeLocation || f.legend?.homeLocation || null });
        // SNG-279: holding a front on a pass that cost you your own life is a deed. Weight 1 — it is real
        // but it is not a contest; scale and risk are lower, which is the only reason it scores less.
        creditDeed(ws, f.id, "heldThroughCrisis", { worldDay: currentWorldDay });
      }
      for (const arcId of unattended) vacated[arcId] = (vacated[arcId] || 0) + 1;
      // SNG-298: a care left untended, PASS AFTER PASS, is one they are letting go of. Tracked as a streak
      // rather than acted on immediately — skipping a front for one week is a choice, not a change of heart.
      ws.careIdle = ws.careIdle || {};
      const idle = (ws.careIdle[f.id] ||= {});
      for (const arcId of unattended) idle[arcId] = (idle[arcId] || 0) + 1;
      for (const s of spent) if (idle[s.care.arcId]) idle[s.care.arcId] = 0;
      // SNG-304 — THE HOLDING STREAK, the mirror image of `careIdle`. Consecutive passes on the SAME care.
      ws.careHeld = ws.careHeld || {};
      const held = (ws.careHeld[f.id] ||= {});
      for (const arcId of unattended) held[arcId] = 0;      // ⚠️ ABANDONING RESETS TO ZERO — see halveHold
      for (const s of spent) {
        const n = (held[s.care.arcId] = (held[s.care.arcId] || 0) + 1);
        // ⚠️ ONCE PER HOLD BY DEFAULT — Aevi's spec, literally: "crossing 5 consecutive passes credits
        // `heldTheLine`". I built the repeating version first (pay every 5) on the argument that a one-shot
        // stops noticing the thing it was added to notice, and MEASURED IT: repeating made heldTheLine 41%
        // of all deed credits against arcContestWon's 11%, and pushed the mean rise rate to 78% across the
        // board — a streak of 185 passes pays 37 times. That is a real design choice with a real cost, so it
        // is a DIAL set to what she actually wrote, not to what I inferred. `holdRepeats` turns it back on.
        if (holdDeedDue(n, holdThreshold, holdRepeats)) creditDeed(ws, f.id, "heldTheLine", { worldDay: currentWorldDay, arcId: s.care.arcId, passes: n });
      }
      for (const s of spent) {
        const against = -Math.sign(s.care.dir) * (Number(netBefore[s.care.arcId]) || 0);
        const urgency = Math.max(minMult, Math.min(maxMult, 1 + against * perPoint));
        // CCODE-113: record who is leaning on what, so the arcs can be CONTESTED below rather than merely
        // summed. Attention decided WHERE they stand; the dice decide how the standing goes.
        const side = s.care.dir > 0 ? "pro" : "con";
        (leaning[s.care.arcId] = leaning[s.care.arcId] || { pro: [], con: [] })[side]
          .push({ f, care: s.care, urgency, share: s.share ?? 1 });
      }
    }
    // CCODE-113 — THE ARC IS FOUGHT OVER, NOT ADDED UP. Erik: "some sort of simulated battle that uses the
    // game mechanics with rolls so the outcomes are not predetermined." For each arc where both sides showed
    // up, the LEADING figure on each side fights a real `battleRound`; the margin scales both sides' pushes.
    // An unopposed arc is not a fight and is not rolled — nobody wins a contest they were alone in.
    // CCODE-114 — EVERYONE WHO SHOWED UP FIGHTS. Erik: "only the leading figure fights??? seems like all
    // should fight somehow." Correct, and the first version was a DUEL standing in for a WAR — one champion
    // deciding an arc that 55 figures have a stake in, with everyone else's push merely scaled by how their
    // champion did. That is a tournament, not a world.
    //
    // Now the two sides PAIR OFF strongest-against-strongest and every pair fights its own real battleRound.
    // Two things fall out that nobody has to write as rules:
    //  · GANGING UP WORKS. The larger side runs out of opponents, and its surplus pushes UNOPPOSED — four
    //    heroics against one legend means the legend fights one of them and three lean on the arc untouched.
    //  · VARIANCE SCALES WITH STAKES. One duel is a coin-flip; twenty pairings average out, so a heavily
    //    contested arc moves steadily and a thinly contested one is volatile. That is the right way round.
    // CCODE-115 — MOST PEOPLE WORK AT A THING; SOME PEOPLE FIGHT OVER IT.
    //
    // Erik: "legends can probably take on more than one epic or heroic, so there is some cancellation to the
    // pure 1-1... plus I would imagine a lot of people getting hurt or dying this way — not everything is a
    // direct fight. So let us figure out how many fought vs pushed in their own way, and how effective each is."
    //
    // Both true, and the second is the one that was making the valley a bloodbath: pairing EVERYONE meant
    // every committed figure was in a duel every pass. Most of them are not fighting anybody — they are
    // building, arguing, tending, refusing. That is still pushing an arc; it is just not a battle.
    //
    // So each pass splits into two populations:
    //  · THE ENGAGED (a minority, and the most URGENT go first — you seek a confrontation over the thing you
    //    cannot bear losing): they fight real battleRounds. Decisive, and the only place injury lives.
    //  · THE WORKERS (everyone else): no roll against a person, a steady push. Reliable but modest.
    //
    // THE TRADE, which is the interesting part: a won fight moves an arc more than a season of work; a lost
    // one moves it less than doing nothing would have. Working is the safe, small, certain option. That is a
    // real decision and it is legible in the numbers.
    //
    // WEIGHT-MATCHED PAIRING, not index-matched: a legend at weight 9 holds off lesser figures until their
    // COMBINED weight matches hers. Three heroics can pin a legend; one cannot. Erik's cancellation.
    const engageRate = Number.isFinite(cfg.directEngagementRate) ? cfg.directEngagementRate : 0.35;
    const engageCfg = content.rules?.engagement || {};   // SNG-300: per-tradition disposition
    const workMult = Number.isFinite(cfg.indirectPushMult) ? cfg.indirectPushMult : 0.8;
    const wOf = e => (Number(e.f.legend?.weight ?? e.f.weight) || 5) * e.share;
    const arcOutcomes = {};
    const casualties = [];   // CCODE-117: who was hurt or killed over an arc this pass
    const strikes = [];      // CCODE-121: the quiet work — who was sent at whom, and who stood over them
    for (const [arcId, sides] of Object.entries(leaning)) {
      // The most urgent seek a fight; the rest get on with their work.
      // SNG-300 — WHO SEEKS A FIGHT IS A PROPERTY OF THE PERSON, not a quota on the side.
      //
      // This took a flat share of each side by urgency, so THE WAR-ENDER and a stillhold peacemaker were
      // equally likely to be in the fighting — the roster had 27 traditions and one temperament.
      //
      // ⛔ DIRECTIVE SNG-280: the multiplier describes METHOD, not merit. Stillhold at 0.15 is not a weak
      // marcher, it is a tradition whose crafts put an unarmoured body between harm and someone else. Every
      // figure still keeps their urgency ordering; what changes is how readily each one steps forward.
      const engageOf = (f) => {
        const t = f?.tradition || f?.legend?.tradition || null;
        const mult = (t && engageCfg.byTradition?.[t] != null) ? Number(engageCfg.byTradition[t]) : 1;
        const lo = Number.isFinite(engageCfg.min) ? engageCfg.min : 0.05;
        const hi = Number.isFinite(engageCfg.max) ? engageCfg.max : 0.9;
        return Math.max(lo, Math.min(hi, engageRate * (Number.isFinite(mult) ? mult : 1)));
      };
      const split = list => {
        const byUrgency = list.slice().sort((a, b) => b.urgency - a.urgency);
        const engaged = [], working = [];
        for (const e of byUrgency) (rng() < engageOf(e.f) ? engaged : working).push(e);
        // SNG-597 §3: a companion never steps into a melee elsewhere. The roll above is still drawn for them, so nobody else's dice
        // move; they simply work instead of fighting.
        if (bound.size) for (let i = engaged.length - 1; i >= 0; i--) if (bound.has(engaged[i].f?.id)) working.push(...engaged.splice(i, 1));
        return { engaged, working };
      };
      const P = split(sides.pro), Q = split(sides.con);
      let duels = 0, proWins = 0, conWins = 0;

      // WEIGHT-MATCHED MELEE. Strongest engaged figure on each side; the lighter one draws in allies until
      // the two sides of THIS confrontation are comparable. Everyone drawn in shares the outcome.
      const pq = P.engaged.slice().sort((a, b) => wOf(b) - wOf(a));
      const qq = Q.engaged.slice().sort((a, b) => wOf(b) - wOf(a));
      while (pq.length && qq.length) {
        const aSide = [pq.shift()], bSide = [qq.shift()];
        let aw = wOf(aSide[0]), bw = wOf(bSide[0]);
        while (bw < aw * 0.75 && qq.length) { const n = qq.shift(); bSide.push(n); bw += wOf(n); }   // they gang up
        while (aw < bw * 0.75 && pq.length) { const n = pq.shift(); aSide.push(n); aw += wOf(n); }
        const champ = (side, w) => ({ ...side[0].f, legend: { ...(side[0].f.legend || {}), weight: w } });
        const res = sbCfg ? contestArc({ pro: champ(aSide, aw), con: champ(bSide, bw), sb: sbCfg, rules: content.rules, steps: content.steps, rng }) : null;
        duels++;
        if (res && !res.drawn) (res.winner === aSide[0].f.id ? proWins++ : conWins++);
        // SNG-269/2c: a contest is the thing "win contests on an arc they drive or defend" refers to.
        // Recorded on every participant, not just the leader — the allies were in the same fight.
        if (res && !res.drawn) {
          ws.figureTenure = ws.figureTenure || {};
          const won = res.winner === aSide[0].f.id ? aSide : bSide, lost = won === aSide ? bSide : aSide;
          for (const e of won) { if (ws.figureTenure[e.f.id]) ws.figureTenure[e.f.id].wins++; career(ws, e.f.id).wins++; }
          for (const e of lost) { if (ws.figureTenure[e.f.id]) ws.figureTenure[e.f.id].losses++; career(ws, e.f.id).losses++; }
          // SNG-279: a contest won is a DEED, credited to everyone who was in it — the allies were in the
          // same fight. `playerInvolved` when the player is pushing this same arc: their weight is part of
          // what made the win possible, and a rise it causes should be able to say so.
          for (const e of won) creditDeed(ws, e.f.id, "arcContestWon", { worldDay: currentWorldDay, playerInvolved: playerOnArc(arcId) });
          // SNG-295: WHO won, per arc, this pass. A turning is credited to the people who WON on the side it
          // moved toward — not to everyone who was standing nearby, which is what made it a presence test.
          for (const e of won) (wonThisPass[arcId] ||= new Set()).add(e.f.id);
        }
        // CCODE-117 — A FIGHT CAN COST SOMETHING. Erik: "what if more get killed or injured? what knob would
        // we turn to do that?" The knob was a DISCONNECTED WIRE: 28 duels a pass across the valley and not
        // one could hurt anybody, because `contestArc` returned multipliers and never touched `epicStatus`.
        // The only path to a wound was the separate NARRATED clash, gated three ways.
        //
        // Now a decisive arc-fight resolves through the SAME `resolveEpicClash` + `applyEpicClashOutcome`
        // that the narrated path uses — one injury model, not two, so a wound taken over an arc and a wound
        // taken in a story mean the same thing. `casualtyRate` is the knob (0 = arcs are bloodless).
        //
        // ONLY THE LEADERS ARE AT RISK: the figures who drew allies in are the ones who met each other. The
        // allies pushed; they did not duel. Putting everyone on the casualty table is how a roster empties.
        // CCODE-118 — CASUALTIES ARE TIERED, AND A LEGEND CUTS DOWN SEVERAL.
        //
        // Erik: "I would expect more lower power ones to die than legends. A legend might be able to kill 3-4
        // heroes and 1-2 epics per battle."
        //
        // The first version risked only the two LEADERS at a flat rate, which made a legend and the heroic who
        // helped pin her equally likely to fall. That is not a battle, it is a coin-flip between equals who
        // are not equals. Now the TIER GAP decides both how many the winner can cut down and how badly each
        // one suffers — so a legend wading through heroics is lethal, and two legends meeting mostly is not.
        //
        // The winner reaches into the LOSING SIDE, not just its leader: the allies who ganged up are exactly
        // who a legend goes through. Ganging up on someone far above you should be dangerous, or it is a free
        // action and everyone would always do it.
        // CCODE-119 — THE LADDER HAS SIX RUNGS AND A NEW TOP. SNG-269 adds `mythic` ABOVE legendary and
        // renames rung 2 to `heroic`. My map knew neither, and its `?? 2` fallback made both of them rank as
        // EPIC — so a MYTHIC would have ranked BELOW a legendary, and every tier-gap casualty involving one
        // would have been computed backwards. A silent mid-tier default is the worst possible fallback for a
        // LADDER: it does not fail, it just quietly puts strangers in the middle.
        //
        // Unknown tiers now resolve to the FLOOR and are recorded, so a rung nobody taught this map about is
        // visible rather than average. `regional` is kept as an alias for `heroic` while the rename lands.
        // SNG-269: the ladder now has ONE definition (`tierRank`, exported from legends.js). This module
        // kept its own copy, which is how it came to be missing `mythic` and `heroic` in the first place.
        // The unknown-tier RECORD stays here — a rung nobody taught the ladder about must stay visible.
        const rankOf = f => {
          const t = tierOf(ws, f);    // SNG-269/2c: earned rung — a promoted figure fights at their new weight
          if (t && !KNOWN_TIERS.has(t)) (ws.unknownTiers = ws.unknownTiers || {})[t] = (ws.unknownTiers?.[t] || 0) + 1;
          return tierRank(t);
        };
        const casualtyRate = Number.isFinite(cfg.casualtyRate) ? cfg.casualtyRate : 0.15;
        if (res && !res.drawn && rng() < casualtyRate) {
          const winSide = res.winner === aSide[0].f.id ? aSide : bSide;
          const loseSide = winSide === aSide ? bSide : aSide;
          const wf = winSide[0].f;
          // How many the victor can go through. A legend over heroics reaches 3-4; over epics 1-2; a peer, one.
          const reachByGap = cfg.casualtyReachByGap || { "2": 4, "1": 2, "0": 1 };
          const gapTo = lf => Math.max(0, rankOf(wf) - rankOf(lf));
          let budget = reachByGap[String(gapTo(loseSide[0].f))] ?? 1;
          for (const e of loseSide) {
            if (budget <= 0) break;
            const gap = gapTo(e.f);
            // A wider gap is not just more casualties — it is worse ones. Peers wound each other; a legend
            // ends a heroic. `resolveEpicClash` still owns the roll and the death GATE; this only weights it.
            const severity = Math.min(1, 0.25 + gap * 0.35);
            if (rng() > severity) continue;
            const clash = resolveEpicClash(wf, e.f, rng, { abilitiesByTradition });
            const outcome = applyEpicClashOutcome(ws, wf, e.f, clash.kind, currentWorldDay,
              { locationId: clash.locationId, abilitiesByTradition, content, nemesisId: _nemesisId });
            if (outcome?.finalKind && outcome.finalKind !== "already_dead") {
              // SNG-431 §3: the casualty record carries them too — §2's unavenged debt and the battle prompt
              // both read this list, and a field that stops at the news item is unavailable to either.
              casualties.push({ arcId, winner: wf.id, loser: e.f.id, kind: outcome.finalKind,
                locationId: outcome.locationId ?? clash.locationId, abilityId: outcome.abilityId ?? null,
                winnerTier: wf.tier ?? wf.legend?.tier ?? null, loserTier: e.f.tier ?? e.f.legend?.tier ?? null });
              for (const line of (outcome.news || [])) news.push(clashNewsItem(line, { worldDay: currentWorldDay, arcId }));
            }
            budget--;
          }
        }
        // SNG-304: the holding streak is an edge on PUSH. A figure who has held this front for five passes
        // leans half again as hard as one who arrived this week — that is the whole of Erik's "builds to a point".
        for (const e of aSide) applyEpicArcPush(ws, { ...e.f, arcAffinity: e.care }, currentWorldDay, e.urgency * e.share * (res ? res.proMult : 1) * holdEdge(holdStreak(ws, e.f.id, arcId), holdCfg));
        for (const e of bSide) applyEpicArcPush(ws, { ...e.f, arcAffinity: e.care }, currentWorldDay, e.urgency * e.share * (res ? res.conMult : 1) * holdEdge(holdStreak(ws, e.f.id, arcId), holdCfg));
      }
      // An engaged figure with nobody left to face is not in a fight after all — they push like a worker.
      const unfought = [...pq, ...qq];
      for (const e of [...P.working, ...Q.working, ...unfought]) {
        applyEpicArcPush(ws, { ...e.f, arcAffinity: e.care }, currentWorldDay, e.urgency * e.share * workMult * holdEdge(holdStreak(ws, e.f.id, arcId), holdCfg));
      }
      // CCODE-121 — THE QUIET WORK. Aevi/Erik (SNG-270): "a player becomes both a target, and can be sent on
      // a strike mission... or to guard someone under threat."
      //
      // AND IT ANSWERS THE HEROIC-MORTALITY QUESTION EXACTLY. CCODE-120 measured heroes as the SAFEST rung
      // (0.5% vs a legend's 7.4%) because they never show up to a duel — they are in the WORKING population,
      // and the casualty table only ever reached people who fought. A strike targets precisely those people.
      // Aevi: "the most valuable worker on an arc is, statistically, a heroic-tier figure quietly tending
      // something." So the mechanic that kills heroes is not a better fight — it is a knife in the dark, and
      // the population it reaches is the one combat structurally cannot.
      //
      // A strike is aimed at the OTHER side's best worker — value, not rank, which is what makes the target
      // usually not a villain. A GUARD on that side intercepts: someone who chose to stand still is the reason
      // the strike fails, and standing still is its own cost (they are not pushing while they watch).
      // SNG-303b — THE RECONCILE PASS AGAINST AEVI'S STAGED SPEC. Four divergences, and the first inverted the
      // mechanic's entire purpose:
      //
      // ⚠️ 1. THE STRIKER WAS DRAWN FROM THE **ENGAGED** POOL. The spec is explicit — "drawn from the WORKING
      //       pool of their own side (a striker is not in the melee — that is the point)". Taking the sender
      //       from `engaged` meant a figure FOUGHT A DUEL AND SENT A KNIFE IN THE SAME PASS: two actions for
      //       one, which is precisely the "MUST NOT BE FREE, or everyone strikes" the spec warns about.
      //
      //       And it defeated the reason the mechanic exists. Erik closed a hole where pacifism was dominant;
      //       Aevi's fix gives the concealment traditions "a world-scale role… without ever winning a duel."
      //       But a side had to HAVE someone in the melee to strike at all — so umbral, veilwright and
      //       stillhold, at engage rates of 0.4/0.4/0.15, were the LEAST able to use the mechanic built for
      //       them, while the marchers who already dominated the fighting got it as a free extra action.
      //
      //    2. `strikes` disposition existed in the spec and nowhere else — every tradition struck alike.
      //    3. Only one of the two kinds was built (quiet targeting), so `crusade` was inert.
      //    4. Neither cost existed. A strike was free in both currencies.
      const strikeRate = Number.isFinite(cfg.strikeRate) ? cfg.strikeRate : 0.12;
      const strikeCfg = cfg.strikes || {};
      // ⚠️ NORMALIZED FROM THE WHOLE `arcResponse` BLOCK, not from `cfg.strikes`, because Aevi's kinds live
      // at `arcResponse.kindByTradition` in a list-per-kind shape. Reading only `cfg.strikes.kindByTradition`
      // is what made 910 strikes produce 0 crusades against a fully authored table.
      const strikeKinds = normalizeStrikeKinds(cfg);
      // ⛔ SNG-596: the voice a strike is told in, and the arc it was over, by name.
      const strikeVoice = newsVoiceOf(content);
      const strikeArc = (content?.greaterArcs || []).find(a => a?.id === arcId)?.name || null;
      const strikeFlavor = (f) => figureFlavor(f, content);   // who they are and how they fight — authored, never guessed
      for (const [attackers, defenders] of [[P, Q], [Q, P]]) {
        // SNG-310 — ⚠️ THE PLAYER STANDS IN THE POOL, AND ONLY IN THIS POOL. They are added to the defending
        // side's WORKING list purely so `planStrike` can choose them as a mark; they are never in `living`,
        // never in `leaning`, and so never in a melee, a casualty table or a promotion. Standing on a front
        // is what makes someone worth sending a knife at — that logic now applies to the player too, which
        // is Erik's ruling, without the offscreen world deciding anything else about them.
        const playerHere = playerOnArc(arcId);
        const dSide = playerHere
          ? { ...defenders, working: [...defenders.working, {
              f: { id: PLAYER_MARK_ID, name: (asWorld ? asWorld.target?.[arcId]?.name : character?.name) || "you",
                   weight: Math.max(1, Number(asWorld ? asWorld.target?.[arcId]?.level : character?.level) || 1) },
              care: { arcId, dir: "pro" }, urgency: 1, share: 1 }] }
          : defenders;
        // SNG-597 §3: a companion is not sent, not struck and does not stand guard elsewhere while they travel
        const free = (side) => (bound.size ? { ...side, working: side.working.filter(e => !bound.has(e.f?.id)), engaged: (side.engaged || []).filter(e => !bound.has(e.f?.id)) } : side);
        const plan = planStrike({ attackers: free(attackers), defenders: free(dSide), arcId, strikeCfg, strikeKinds, strikeRate, rng, weightOf: wOf,
          exposure: ws.figureExposure || {},
          guardInterceptChance: Number.isFinite(cfg.guardInterceptChance) ? cfg.guardInterceptChance : 0.45 });
        if (!plan) continue;
        const { sender, mark, guard, kind, guarded } = plan;
        // ⚠️ COMMITMENT IS PAID UP FRONT — before the roll, not on success. Aevi: "the price is paid up front,
        // and it is visible." A crusade that is turned aside at the door still emptied the fronts behind it.
        if (kind === "crusade" && sender.care?.dir) {
          const days = Number.isFinite(strikeCfg.crusadeDays) ? strikeCfg.crusadeDays : 90;
          (ws.crusades ||= {})[sender.f.id] =
            { arcId, dir: sender.care.dir, target: mark.f.id, untilDay: currentWorldDay + days, since: currentWorldDay };
        }
        // ⛔ SNG-598 — A STRIKE ON THE PLAYER IS A SCENE, NOT A NOTIFICATION. Erik: "that is AN EVENT and should be narrated in story
        // when it occurs. Either a scene that resolves in one go, or even a fight that happens with you and your party — with the
        // extra guard helping. Either way, if you win and the assailant isn't killed, you should then be able to interrogate them."
        // Turned aside or not, it is planted for the GM with everything the scene needs — who was sent, over what, who will be there —
        // and none of the guard's or the sender's bookkeeping happens until it has (`resolvePlayerStrike`).
        if (mark.f.id === PLAYER_MARK_ID) {
          plantPlayerStrike(ws, { arcId, kind, sender: sender.f, guard: guarded && guard?.f?.id !== PLAYER_MARK_ID ? guard.f : null, worldDay: currentWorldDay });
          if (kind === "crusade") news.push({ text: `${sender.f.name || "Someone"} has declared against you over ${(content?.greaterArcs || []).find(a => a?.id === arcId)?.name || arcId}. They are not hiding it.`,
            worldDay: currentWorldDay, tier: "event", ...(asWorld ? { forPlayer: asWorld.target?.[arcId]?.id || null } : {}) });
          if (!guarded) creditDeed(ws, sender.f.id, "strikeLanded", { worldDay: currentWorldDay });
          continue;
        }
        if (guarded) {
          // ⚠️ EXPOSURE IS THE QUIET WORK'S PRICE, AND ONLY THE QUIET WORK'S. Aevi: "a failed strike does not
          // wound the striker — it IDENTIFIES them." A crusader cannot be exposed; they announced it.
          if (kind === "quiet") {
            const days = Number.isFinite(strikeCfg.exposureDays) ? strikeCfg.exposureDays : 180;
            (ws.figureExposure ||= {})[sender.f.id] =
              { arcId, knownTo: mark.f.id, worldDay: currentWorldDay, untilDay: currentWorldDay + days };
          }
          strikes.push({ arcId, kind, target: mark.f.id, sender: sender.f.id, outcome: "guarded", guard: guard.f.id });
          // SNG-279 / ⛔ DIRECTIVE SNG-280: the guard and the survivor score the SAME as the striker. Standing
          // over someone and reaching past someone are both contested things won; nothing here ranks them.
          creditDeed(ws, guard.f.id, "guardIntercept", { worldDay: currentWorldDay });
          creditDeed(ws, mark.f.id, "strikeSurvived", { worldDay: currentWorldDay });
          // ⛔ SNG-596 — A STRIKE TURNED ASIDE IS NEWS: Aevi's "better one", and until now the only strike that said nothing.
          // ⛔ CCODE-368 — INCLUDING ONE TURNED ASIDE FROM THE PLAYER. Aevi, ruled: "a strike turned aside FROM THE PLAYER should arrive
          // as news naming the guard, since the fight is already resolved and there is nothing for the GM to run." It happened where
          // they are. (A strike that LANDS on the player is still the GM's to tell — SNG-310, below.)
          // ⚠️ And a guard who is the player is never named: `planStrike` chose them from the pool; they did not choose to stand there.
          {
            // ⚠️ SNG-598: the mark is never the player here — a strike on them was planted as a scene above, which REVERSED CCODE-368's
            // news line ("that is AN EVENT and should be narrated in story when it occurs" — Erik).
            const byGuard = guard.f.id !== PLAYER_MARK_ID ? guard.f : null;
            const placeId = clashPlaceOf(sender.f, mark.f);
            news.push({ text: strikeLine({ templates: strikeVoice.templates, strike: kind, outcome: "guarded", sender: sender.f, target: mark.f,
                guard: byGuard, place: strikeVoice.place(placeId), arc: strikeArc, flavor: strikeFlavor,
                // the guard WON this one, so the power is the guard's — the same deterministic pick every fight uses
                guardPower: byGuard ? strikeVoice.power(signatureOf(byGuard, sender.f, abilitiesByTradition)) : null }),
              kind: "strike", strike: kind, outcome: "guarded", winnerId: byGuard?.id || null, loserId: sender.f.id, figureId: mark.f.id,
              locationId: placeId, arcId, worldDay: currentWorldDay, tier: "event" });
          }
          continue;
        }
        const clash = resolveEpicClash(sender.f, mark.f, rng, { abilitiesByTradition });
        const trace = strikeTraceOf(sender.f, kind);   // CCODE-366: known, or gone without a trace · CCODE-961: and known before the blow lands, so the record keeps it
        // SNG-310 — the player is never resolved here: a strike on them was planted above as a scene (SNG-598).
        const outcome = applyEpicClashOutcome(ws, sender.f, mark.f, clash.kind, currentWorldDay,
          { locationId: clash.locationId, abilitiesByTradition, content, nemesisId: _nemesisId, unseen: trace === "none" });
        if (outcome?.finalKind && outcome.finalKind !== "already_dead") {
          strikes.push({ arcId, kind, target: mark.f.id, sender: sender.f.id, outcome: outcome.finalKind,
            targetTier: mark.f.tier ?? mark.f.legend?.tier ?? null, trace });
          creditDeed(ws, sender.f.id, "strikeLanded", { worldDay: currentWorldDay });
          // SNG-295 ruling 3 (Erik: "striking defenders is a good mechanic to credit"). Removing the people
          // who were holding a front IS turning it — by subtraction rather than by pushing. The nastiest
          // route in the system: a campaign of strikes can turn an arc you never once contested.
          (removedDefender[arcId] ||= new Set()).add(sender.f.id);
          if (outcome.finalKind !== "killed") creditDeed(ws, mark.f.id, "strikeSurvived", { worldDay: currentWorldDay });
          // ⛔ SNG-596: THE SAME ITEM — still a fight the player can open — but it says it was a strike, over which arc, and where.
          // Measured before this: every landed strike read as a duel, so none of them could be found as one.
          const struck = strikeLine({ templates: strikeVoice.templates, strike: kind, outcome: outcome.finalKind, sender: sender.f, target: mark.f,
            place: strikeVoice.place(outcome.locationId), arc: strikeArc, flavor: strikeFlavor, power: strikeVoice.power(outcome.abilityId),
            unseen: trace === "none" });
          for (const line of (outcome.news || [])) news.push(clashNewsItem(line, { worldDay: currentWorldDay, arcId, strike: kind, text: struck, unseen: trace === "none" }));
        }
      }

      arcOutcomes[arcId] = { duels, proWins, conWins,
        fought: P.engaged.length + Q.engaged.length - unfought.length,
        worked: P.working.length + Q.working.length + unfought.length };
    }
    // Per arc: how many FOUGHT, how many WORKED, and who won — so a narrator can say "two of them came to
    // blows over it and thirty quietly got on with it", which is what a year in a valley actually looks like.
    ws.arcContests = arcOutcomes;
    // SNG-306 — BETWEEN THE ARC PUSHES: the challenges. Erik: "striking isn't just about the back line —
    // between arc pushes there are ever present assassination risks, duel to the death challenges etc."
    //
    // ⚠️ THIS IS NOT PART OF AN ARC. That is the point of it. Everything else in this pass happens BECAUSE
    // two people want the valley to go different ways; a challenge happens because somebody is worth beating.
    // It reaches figures who held no front at all this pass, which is exactly the population that was
    // accumulating standing with nothing able to touch it.
    const challenges = [];
    {
      const cRate = cfg.challenges || {};
      // SNG-597 §3: nobody challenges a companion elsewhere, and a companion challenges nobody from the player's side
      const field = living.filter(f => (ws.epicStatus?.[f.id]?.status || "active") === "active" && !bound.has(f.id));
      for (const f of field) {
        const plan = planChallenge({ figure: f, pool: field, tierOf: (x) => tierOf(ws, x), cfg: cRate, rng });
        if (!plan) continue;
        const { challenger } = plan;
        // ⚠️ THE SAME INJURY MODEL AS EVERYTHING ELSE. A wound taken in a duel over the valley, a wound taken
        // from a knife in the dark, and a wound taken in a challenge all mean the same thing — one model, so
        // a death is a death wherever it came from and `deathCooldownDays` still keeps them landmarks.
        const clash = resolveEpicClash(challenger, f, rng, { abilitiesByTradition });
        const outcome = applyEpicClashOutcome(ws, clash.kind === "killed" || clash.kind === "wounded" ? challenger : f,
                                              clash.kind === "killed" || clash.kind === "wounded" ? f : challenger,
                                              clash.kind, currentWorldDay,
                                              { locationId: clash.locationId, abilitiesByTradition, content, nemesisId: _nemesisId });
        if (!outcome?.finalKind || outcome.finalKind === "already_dead") continue;
        challenges.push({ defender: f.id, defenderName: f.name, challenger: challenger.id,
          challengerName: challenger.name, outcome: outcome.finalKind, tier: tierOf(ws, f) });
        // ⛔ NO DEED FOR THE DEFENDER SIMPLY FOR SURVIVING BEING FAMOUS, and none for the challenger just
        // for trying. Beating someone above you is a contest won and scores as one; that is the existing
        // source and it does not need a second name.
        if (outcome.finalKind !== "stalemate") {
          const won = (outcome.finalKind === "killed" || outcome.finalKind === "wounded") ? challenger : f;
          creditDeed(ws, won.id, "arcContestWon", { worldDay: currentWorldDay });
          career(ws, won.id).wins++;
          career(ws, won.id === challenger.id ? f.id : challenger.id).losses++;
        }
        // ⚠️ NO arcId HERE, AND THAT IS THE POINT — see the note above: a challenge is NOT part of an arc,
        // it happens because somebody is worth beating. Stamping one on would place a battle on a front it
        // was never fought over: exactly the kind of plausible-looking wrong fact this ticket exists to
        // stop the news carrying, and the picture would then be drawn in the wrong country.
        for (const line of (outcome.news || [])) news.push(clashNewsItem(line, { worldDay: currentWorldDay }));
      }
    }
    ws.arcChallenges = challenges;

    // Recorded so a narrator can say who paid for the line holding, and so the endgame sims can measure
    // whether the valley is bleeding at a rate anyone wants.
    ws.arcCasualties = casualties;
    // Strikes are the world's QUEST SEED: a single named target, a sender, and a deadline. Aevi is right that
    // nothing new is needed to carry it — a generated quest def is as valid as an authored one.
    ws.arcStrikes = strikes;

    // Reported, not just computed: a seat left empty is a fact about the world this pass, and the GM block
    // (and any future readout) should be able to say WHY an arc moved when nobody won anything.
    ws.arcVacancies = vacated;

    // SNG-279 — THE ARC ITSELF TURNED WHILE THEY WERE HOLDING IT. The rarest and largest of the six sources:
    // it takes the whole valley leaning one way for a season. Credited to everyone who leaned on it, not to a
    // leader — a stage does not move because one person pushed.
    ws.arcStageSeen = ws.arcStageSeen || {};
    // ⛔ CCODE-1139: the first time a save reads the world's stages instead of its own sums, an arc may stand elsewhere. Nobody turned it: it is learned, not credited
    const learning = engineOn(content?.rules) && !ws.arcsFromWorld; if (learning) ws.arcsFromWorld = true;
    for (const arcId of Object.keys(leaning)) {
      let now = null;
      try { now = arcStageNow(content, character, arcId); } catch { now = null; }
      if (now == null) continue;
      const before = ws.arcStageSeen[arcId];
      ws.arcStageSeen[arcId] = now;
      if (before == null || now === before || learning) continue;

      // SNG-295 — WHO TURNED IT. Erik decided all four questions; this is the assembled rule.
      //
      // The bug being fixed: this credited EVERY figure leaning on the arc, both sides, so a turning banked
      // ~30 stage-moves at once and THE TURNER became a presence test — 20 of 21 mythics arrived by it.
      //
      // (1) REVERSING COUNTS AS TURNING. Pushing an arc back earns credit exactly as advancing does, and the
      //     title does not disambiguate: "Who Turned the Bleed" says you moved it, the stories say which way.
      //     That keeps the Feared and the Kept on identical footing, which DIRECTIVE SNG-280 requires.
      // (2) SHARED, BUT ONLY THE WINNERS. Every figure on the side it moved toward who WON a contest on this
      //     arc this pass. A turning is genuinely collective, so naming one figure would be false — but
      //     having been present is not the same as having done it.
      // (3) THE VACANCY ROUTE. A figure whose strike removed a defender counts too: they turned it by taking
      //     away the people who were holding it.
      // (4) ⛔ NOBODY WHO LEANED AGAINST IT, whatever else they did. That was the whole bug.
      const wentUp = now > before;
      const movers = wentUp ? (leaning[arcId]?.pro || []) : (leaning[arcId]?.con || []);
      const winners = wonThisPass[arcId] || new Set();
      const strikers = removedDefender[arcId] || new Set();
      const credited = new Set();
      for (const e of movers) {
        if (!winners.has(e.f.id)) continue;
        credited.add(e.f.id);
        creditDeed(ws, e.f.id, "stageMoved", { worldDay: currentWorldDay, playerInvolved: playerOnArc(arcId) });
      }
      for (const id of strikers) {
        if (credited.has(id)) continue;
        credited.add(id);
        creditDeed(ws, id, "stageMoved", { worldDay: currentWorldDay, playerInvolved: playerOnArc(arcId) });
      }
      // …and the ones who leaned WITH it and won nothing were the weight the winners were adding to. They
      // did not turn it, and the record should say the difference — `heldThroughCrisis` already exists.
      for (const e of movers) {
        if (credited.has(e.f.id)) continue;
        creditDeed(ws, e.f.id, "heldThroughCrisis", { worldDay: currentWorldDay });
      }
      ws.arcTurnings = (ws.arcTurnings || []).slice(-19).concat([{ arcId, from: before, to: now, by: [...credited] }]);
    }
    // SNG-275 — THE COVERAGE IS THE ASK. `lived` is how many figures kept their own time this pass;
    // `onThePage` is how many of those had anything AUTHORED to spend it on. The gap between the two is
    // exactly the content Aevi has yet to write, stated as a number rather than left as a silence.
    ws.personalCoverage = { lived: livesLived, onThePage: livesOnThePage, neglected: neglectedLives.length };
    // SNG-303b — THE SAME TREATMENT FOR THE TWO KINDS. `kindByTradition` is empty, so every strike in the
    // valley is quiet and the crusade path never fires. That is a fact about the CONTENT, not a defect, and
    // it is stated here as a number for the same reason: "the two kinds are built" and "the two kinds happen"
    // are different claims, and the second one is currently false.
    // ⚠️ THE WHOLE `arcResponse` BLOCK, not `cfg.strikes` — the kinds live at `arcResponse.kindByTradition`,
    // so handing this the inner block is what made the coverage report contradict the running mechanic.
    ws.strikeCoverage = strikeCoverage(cfg || {}, living);
    ws.personalBeats = personalBeats;
    ws.neglectedLives = neglectedLives;
    // ⛔ SNG-433 §2.2 — "Overseer Grael of the Edge District a daughter who thinks he is a clerk" IS NOT A
    // SENTENCE, and this is the line that wrote it: a name, a space, and an authored fragment. The fragments
    // come in two grammatical shapes and one template cannot take both, so the SHAPE picks the template.
    // ⚠️ Measured: every fragment this site can draw — 219 personalVerbs, 38 interests, 32 kin lines — is a
    // noun phrase, so in practice they all take "{W} is spoken of: {frag}". The verb form is not dead code,
    // it is the form `offscreenVerbs` is written in (197 of 217) should this site ever be given them.
    {
      const voice = newsVoiceOf(content);
      for (const b of personalBeats.slice(0, 3)) {
        const line = fragmentLine({ templates: voice.fragments, name: b.name, frag: b.pursuit, place: voice.place(b.locationId) });
        news.push({ text: line || `${b.name} ${b.pursuit}`, worldDay: currentWorldDay, tier: "murmur", locationId: b.locationId || null, home: "person", figureId: b.id || null });   // CCODE-367: placed · CCODE-1140: theirs to know
      }
    }
    for (const n of neglectedLives.slice(0, 2)) {
      news.push({ text: `${n.name} has not been seen at home in a long while — whatever is happening has all of them.`, worldDay: currentWorldDay, tier: "murmur", locationId: n.locationId || null, home: "person", figureId: n.id || null });   // CCODE-367: at the home they left
    }

    // SNG-269/2c — WHO ROSE. Erik: "the ones that stay the longest are the true legends." Run after the
    // pass's contests so this year's wins count toward this year's standing.
    const risen = advanceStandings(ws, living, currentWorldDay, content.rules?.tierLadder || {});
    // ⛔ SNG-431 §2 — THE LADDER ONLY WENT DOWN: 9 falls, 0 rises, across 190 news items and all five
    // players. What follows is Erik's ruling in two halves — silence makes a figure DORMANT, and a rung is
    // lost only to an EVENT.
    const fallen = [], slept = [], woke = [];

    // ── half one: silence. ──────────────────────────────────────────────────────────────────────────────
    for (const f of living) {
      // ⚠️ WHAT "ABANDONS EVERY FRONT" HAS TO MEAN MECHANICALLY. Two readings failed: "cares about
      // nothing" can never be true of an authored figure, and "spent nothing this pass" can never be true
      // either, because a fractional budget always buys a share of something. Both produced 0.0 falls
      // across every ladder in the sweep, which reads exactly like a tuning result and is not one.
      //
      // ⛔ AND THE THIRD READING — out of action pass after pass — MEASURES SILENCE, WHICH IS THE SPEC'S
      // CASE FOR DORMANCY AND NOT ITS CASE FOR RANK. So the same measurement stands and its consequence
      // changes: they drop out of the tick and stay exactly what they are.
      ws.outOfAction = ws.outOfAction || {};
      const st = effectiveEpicStatus(ws, f.id, currentWorldDay);
      ws.outOfAction[f.id] = (st === "wounded" || st === "stopped") ? (ws.outOfAction[f.id] || 0) + 1 : 0;
      if (ws.outOfAction[f.id] < (Number.isFinite(cfg.fallAfterPasses) ? cfg.fallAfterPasses : 2)) continue;
      ws.outOfAction[f.id] = 0;
      const d = goDormant(ws, f, currentWorldDay);
      if (d) slept.push(d);
    }

    // ── and the door back out: ATTENTION. ───────────────────────────────────────────────────────────────
    // ⚠️ "Attention keeps a thing real" is the spec's own reason, so the wake has to be attention and not a
    // timer. Two kinds count: the player knows them (they are in the registry — someone met them, or asked
    // after them), or the world named them in something that happened this pass.
    {
      const named = new Set(Object.keys(character?.npcRegistry || {}));
      for (const item of news) {
        for (const k of ["figureId", "victimId", "killerId", "winnerId", "loserId"]) if (item?.[k]) named.add(item[k]);
      }
      // ⛔ AND THE WORLD MUST BE ABLE TO OPEN THIS DOOR TOO, or dormancy is a slower deletion with a nicer
      // name. Measured on a probe with no player attention at all: 54 of 101 figures asleep and NOT ONE ever
      // woke, because a dormant figure does not act and therefore never appears in the news that would wake
      // them — the wake condition depended on the thing dormancy prevents.
      //
      // A DEATH OPENS A SEAT. That is the same event §1's mint reads, and it is exactly the moment someone
      // who had gone quiet has a reason to be spoken of again: whoever else cared about that fight.
      const roster = worldRoster(ws, content);
      const openedArcs = new Set(casualties.filter(c => c.kind === "killed" && c.arcId).map(c => c.arcId));
      for (const id of Object.keys(ws.figureDormant || {})) {
        const f = roster.find(x => x?.id === id);
        const called = named.has(id) || (f?.arcAffinity?.arcId && openedArcs.has(f.arcAffinity.arcId));
        if (called && wakeFigure(ws, id, currentWorldDay)) woke.push(id);
      }
    }

    // ── half two: a rung is lost only to an EVENT. ──────────────────────────────────────────────────────
    // ⛔ DEFEATED AND UNAVENGED. Aevi's line, and the one being misapplied: *"Nobody stood over him"* is what
    // you say when a legend is beaten and NO ONE TAKES THEIR PLACE. So the clash records the debt, and it is
    // settled — cleared, no rung lost — the moment anyone beats the figure who beat them. Only a debt nobody
    // ever collects costs the title.
    {
      // ⚠️ DAYS, NOT PASSES, AND THE DIFFERENCE IS THE WHOLE MECHANIC. I first wrote `avengeWithinPasses: 6`
      // and compared it to a DAY delta — so with the tick running weekly, every debt was overdue on the very
      // next pass and one defeat cost a rung. Measured: 48 falls over four world-years, worse than the 9 the
      // ticket is about. A season is how long the valley gives you to be avenged.
      const avengeWithin = Number.isFinite(cfg.avengeWithinDays) ? cfg.avengeWithinDays : 90;
      const beatenThisPass = new Set(casualties.filter(c => c.loser).map(c => c.loser)
        .concat(challenges.filter(c => c.outcome !== "stalemate" && c.defender).map(c => c.defender)));
      ws.unavenged = ws.unavenged || {};
      for (const [loserId, debt] of Object.entries(ws.unavenged)) {
        if (beatenThisPass.has(debt.by)) { delete ws.unavenged[loserId]; continue; }   // avenged — nothing is owed
        // ⛔ AND THEY GOT BACK UP. "Defeated and unavenged" is not "lost a fight once": read that way it
        // made DEFEAT ITSELF the demoter — 52 rungs lost over four world-years, worse than the 9 the ticket
        // is about, because most defeats in a valley this size are never avenged by anybody. A single win
        // since voids the debt, which is what "nobody stood over him" actually means.
        if ((career(ws, loserId).wins || 0) > (debt.winsAt || 0)) { delete ws.unavenged[loserId]; continue; }
        if ((currentWorldDay - debt.sinceDay) < avengeWithin) continue;
        delete ws.unavenged[loserId];
        const f = living.find(x => x.id === loserId);
        const d = f && demoteFigure(ws, f, currentWorldDay, "defeated_unavenged");
        if (d) { fallen.push(d); news.push({ text: `${f.name} was bested, and nobody has stood over ${debt.byName || "the one who did it"} since. The valley has started saying it differently.`, worldDay: currentWorldDay, tier: "murmur", kind: "tier_lost", figureId: f.id }); }
      }
    }
    // ⛔ AND A WANT PERMANENTLY RESOLVED. A figure whose whole reason to be spoken of is finished does not
    // stay at the rung that reason bought them. Once per figure — the debt is cleared when it is paid.
    {
      ws.tierLostFor = ws.tierLostFor || {};
      for (const f of living) {
        if (ws.wantProgress?.[f.id]?.status !== "resolved" || ws.tierLostFor[f.id]) continue;
        ws.tierLostFor[f.id] = "want_resolved";
        const d = demoteFigure(ws, f, currentWorldDay, "want_resolved");
        if (d) { fallen.push(d); news.push({ text: `${f.name} finished what they were for. They are still spoken of — less often, and in the past tense.`, worldDay: currentWorldDay, tier: "murmur", kind: "tier_lost", figureId: f.id }); }
      }
    }
    ws.figuresDormant = Object.keys(ws.figureDormant || {}).length;
    if (slept.length || woke.length) ws.dormancyThisPass = { slept: slept.map(s => s.id), woke };
    // ⚠️ WHICH SOURCES ACTUALLY FIRE. A weight in the table with nothing writing it is the bug family this
    // repo keeps finding, so the engine COUNTS its own sources rather than trusting the table.
    // KNOWN GAP: `spreadPerHop` cannot fire — `reputation.js` carries a `spread` field and its own header says
    // nothing populates it yet ("carries `spread` so nothing here changes when that lands"). Aevi's spec lists
    // that source as "already exists"; it does not. Recorded here rather than left to look like a tuning
    // problem the first time somebody wonders why nobody scores for a name that travelled.
    ws.deedSourcesSeen = ws.deedSourcesSeen || {};
    for (const t of Object.values(ws.figureTenure || {})) {
      for (const d of (t.deedLog || [])) ws.deedSourcesSeen[d.by] = (ws.deedSourcesSeen[d.by] || 0) + 0;
    }
    // SNG-281 — NEWS TRAVELS. Aevi's deed table lists "a deed that SPREAD" as a promotion source marked
    // "already exists"; it did not, because `recordDeed` initialised `spread: []` and nothing ever appended
    // to it. Every reputation query in the game answered from the one community where a deed happened.
    //
    // Built once per pass and reused: the community graph is content, not state.
    const commsByRegion = {}, regionOfComm = {};
    for (const loc of Object.values(content.locations || {})) {
      const c = loc?.communityId, r = loc?.regionId || loc?.region || null;
      if (!c || !r) continue;
      (commsByRegion[r] ||= []).includes(c) || commsByRegion[r].push(c);
      regionOfComm[c] = r;
    }
    const spreadRate = Number.isFinite(cfg.deedSpreadRate) ? cfg.deedSpreadRate : 0.35;
    // ⛔ THE PLAYER IS NOT SPREAD HERE, AND THAT IS A CORRECTION TO MY OWN WORK.
    //
    // `runWorldTick` has spread the PLAYER's deeds since v0.5.0 ("big deeds spread between communities"),
    // and three tests gate it. I did not find it: I looked in `reputation.js`, which only READS `spread`,
    // and grepped for `recordDeed` rather than for `deed.spread` in this file. So CCODE-134 reported the
    // field had never had a writer, and for two commits the game ran TWO models on the player 14 lines apart
    // in app.js — the old one spreading a deed everywhere at once, mine spreading it a hop at a time.
    //
    // The figures below genuinely had no writer, so that half stands. The player half was already built.
    // ⚠️ WHICH MODEL SHOULD OWN THE PLAYER IS A DESIGN CALL, NOT MINE TO TAKE QUIETLY — the old one is
    // shipped, gated and in every save; the graded one matches Erik's "big news travels further". Reported.
    for (const f of living) {
      const bearer = character?.npcRegistry?.[f.id];
      if (!bearer?.deeds?.length) continue;
      const hops = spreadDeeds(bearer, { communitiesByRegion: commsByRegion, regionOfCommunity: regionOfComm, rng, rate: spreadRate });
      // SNG-279: 2 per hop — SCALE, not merit. A name that reached four settlements counts twice a name that
      // reached two, whatever the name is known for.
      if (hops.length) creditDeed(ws, f.id, "spreadPerHop", { worldDay: currentWorldDay, times: hops.length });
    }
    // SNG-298 — PEOPLE CHANGE THEIR MINDS. Run AFTER the pass, so it reads what actually happened: who was
    // struck at and over what, where the player has been spending themselves, and which cares went untended
    // long enough to be let go of.
    // ⚠️ NAMES, NOT IDS. "dug in over arc_what_wakes_beneath" is the machine talking — Aevi's rule for the
    // World tab applies to the news just as much. ⛔ SNG-431: HOISTED OUT OF THE CARE-SHIFT BLOCK, because
    // the MINT below was printing arc ids into a figure's epithet and origin line and could not see this.
    // A second copy down there would be the same rule spelled twice, drifting on the next edit.
    const arcTitle = Object.fromEntries((content.greaterArcs || []).map(a => [a.id, a.name]));
    const nameOfArc = (id) => arcTitle[id] || String(id).replace(/^arc_/, "").replace(/_/g, " ");
    {
      const careCfg = content.rules?.careShift || {};
      const erodeAfter = Number.isFinite(careCfg.erodeAfterPasses) ? careCfg.erodeAfterPasses : 6;
      const struckBy = {};
      for (const s of strikes) {
        if (!s.target || s.outcome === "guarded") continue;   // a turned-aside strike is a fright, not a lesson
        (struckBy[s.target] ||= []).push({ arcId: s.arcId, byDir: null });
      }
      // Where the PLAYER is pushing, by arc — the same reader the arcs themselves use.
      const playerPush = [];
      for (const arcId of Object.keys(leaning)) {
        let mine = 0;
        try { mine = arcPushes(character, arcId)?.mine || 0; } catch { mine = 0; }
        if (mine) playerPush.push({ arcId, dir: Math.sign(mine) });
      }
      const shifted = [];
      for (const f of living) {
        const idle = ws.careIdle?.[f.id] || {};
        const idleArcs = Object.entries(idle).filter(([, n]) => n >= erodeAfter).map(([a]) => a);
        const struck = struckBy[f.id] || [];
        // Only figures something HAPPENED to. A quiet season changes nobody, which is the point.
        const known = character?.npcRegistry?.[f.id];
        const near = known ? playerPush : [];
        if (!struck.length && !near.length && !idleArcs.length) continue;
        const { cares, changes } = evolveCares(f, {
          struckOnArcs: struck, playerArcs: near, relationship: Number(known?.relationship) || 0,
          idleArcs, cfg: careCfg,
        });
        if (!changes.length) continue;
        // The care list lives on the WORLD, not on content — content is read-only and shared, and a figure
        // who changed their mind in this world has not changed it in anyone else's.
        (ws.figureCares ||= {})[f.id] = cares;
        for (const a of idleArcs) if (idle[a]) idle[a] = 0;
        shifted.push({ id: f.id, name: f.name, changes });
      }
      ws.careShifts = shifted;
      // ⚠️ NAMES, NOT IDS. "dug in over arc_what_wakes_beneath" is the machine talking — Aevi's rule for
      // the World tab applies to the news just as much.
      for (const s of shifted.slice(0, 3)) {
        const got = s.changes.find(c => c.kind === "acquired");
        const hard = s.changes.find(c => c.kind === "hardened");
        const let_go = s.changes.find(c => c.kind === "let go");
        const line = got ? `${s.name || "Someone"} has taken an interest in ${nameOfArc(got.arcId)} — ${got.why}.`
          : hard ? `${s.name || "Someone"} has dug in over ${nameOfArc(hard.arcId)}.`
          : let_go ? `${s.name || "Someone"} has stopped spending themselves on ${nameOfArc(let_go.arcId)}.` : null;
        // ⛔ CCODE-398: the figure is right here and the line went out unplaced — 3 of every tick's vacancy murmurs, on every save
        if (line) news.push({ text: line, worldDay: currentWorldDay, tier: "murmur", figureId: s.id || null, arcId: (got || hard || let_go)?.arcId || null, home: "arc" });
      }
    }
    ws.arcStandings = { risen, fallen };
    // SNG-279 PART 3 — SEE AND FEEL IT, the requirement rather than the garnish. Aevi: "a promotion the
    // player does not witness is a database write", and "a rank that arrives without a reason is a number."
    // So every rise says WHAT they did — and when the player had a hand in it, it says so BY NAME, which is
    // the moment the world engine stops being weather and becomes consequence.
    // SNG-287: a rise is when the world finds a name for someone. The title is only spoken if the RECORD can
    // fill every slot — most rises carry no title, which is what keeps one meaning something.
    const arcNames = Object.fromEntries((content.greaterArcs || []).map(a => [a.id, a.name]));
    // ⚠️ NOT `rules.traditionNames` — I reached for a key nobody authors, which is precisely what the
    // unauthoredRulesKeys ratchet exists to catch, and it caught me one commit after I built it. The
    // tradition index is already loaded and already carries the display names.
    const tradNames = Object.fromEntries(Object.entries(content.traditionIndex?.byId || {})
      .map(([id, t]) => [id, t?.name || t?.title || null]).filter(([, n]) => n));
    for (const r of risen) {
      const bearer = character?.npcRegistry?.[r.id] || worldRoster(ws, content).find(f => f.id === r.id) || null;
      const named = bearer ? titleFor({ ...bearer, id: r.id }, { ws, patterns: content.rules?.titles?.patterns || [], arcNames, traditionNames: tradNames, tagEpithets: content.rules?.titles?.tagEpithets || {} }) : null;
      if (named) { r.title = named.title; (ws.figureTitles ||= {})[r.id] = named; }
      const line = `${r.name || "Someone"}${named ? `, ${named.title},` : ""} is called ${r.to} this season — ${r.why}.`;
      news.push({ text: r.causedByPlayer ? `${line} You are why.` : line,
        worldDay: currentWorldDay, tier: "event", causedByPlayer: !!r.causedByPlayer, figureId: r.id || null,
        ...(r.causedByPlayer || ["legendary", "mythic"].includes(String(r.to)) ? {} : { home: "person", tellClose: true }) });   // CCODE-1140: a new legend is news; a rung below it is theirs
    }
    // And the inverse is the sharper one. Aevi: "Nobody stood over him."
    for (const f of fallen) {
      news.push({ text: `${f.name || "Someone"} is not spoken of as ${f.from} any more. They stopped holding anything.`,
        worldDay: currentWorldDay, tier: "event", figureId: f.id || null, home: "person", tellClose: true });
    }

    // SNG-269/2b — THE WORLD REFILLS ITSELF. Aevi (Gap 2): "the roster never grows — a world simulated
    // long enough empties out, and the tier pyramid decays in exactly the way the re-tier was meant to fix."
    //
    // The birth events are ones the world ALREADY PRODUCES; nothing new has to be invented to carry them:
    //   · A VACANCY — an arc NOBODY was minding this pass, because everyone who cares about it was spending
    //     their attention somewhere they cared about more. An unheld front is an opening: somebody local
    //     steps into it. They enter at `notable` — stepping into an empty room is not the same as winning it.
    //   · A CASUALTY — someone was standing next to the person who fell. Surviving a thing that killed a
    //     greater figure is exactly how an unknown becomes known; they enter at `riffraff`.
    // Entry is at the BOTTOM on purpose. `notable` and `riffraff` were empty by design — not an oversight,
    // but the inflow, waiting for something to flow into them. Promotion (2c) carries them up from here;
    // this only opens the door.
    //
    // ⚠️ THE ENGINE MINTS THE SLOT, NOT THE PERSON. A minted figure gets an id, a rung, a weight, an arc
    // they care about, and the reason they exist — everything the tick needs to let them push, fight, be
    // struck at, and die. ⛔ SNG-431 §1: AND IT NOW GETS A NAME. The paragraph above was right that naming
    // is authorship — and the authorship arrived (`rules/minted_names.json`), so the engine is no longer
    // choosing between inventing and shipping an epithet in the name field. `provisional` stays for the
    // case it was written for: pools that cannot name this person.
    const mintRate = Number.isFinite(cfg.mintRate) ? cfg.mintRate : 0.5;
    const mintCap = Number.isFinite(cfg.mintCap) ? cfg.mintCap : 140;
    const namePools = content.rules?.mintedNames || null;
    // ⛔ NOBODY GETS A NAME SOMEONE ELSE IS ALREADY CARRYING. "Pell" is in the enginewright given pool and
    // Pell is a person Erik has met — so the authored roster is in `taken`, not just the minted one.
    const takenNames = worldRoster(ws, content).map(f => f?.name).filter(Boolean);
    /** Where they are FROM, said the way a person says it: a display name, and never "the the_ceaseless".
     *  ⚠️ `originOf().where` is `homeLocation || tradition`, and both are IDS. */
    const placeName = (id) => (id
      ? (nameOf("loc", id, content) || nameOf("region", id, content) || nameOf("tradition", id, content) || null)
      : null);
    // SNG-297: the argument already loudest around them, from what this pass measured. `arcContests` counts
    // duels per arc, so "most contested" needs no new recording — Aevi's point exactly.
    const mintPools = content.rules?.mintedFigures || null;
    const loudestArc = (exclude) => {
      const ranked = Object.entries(arcOutcomes)
        .filter(([id, o]) => id !== exclude && (o?.duels || 0) > 0)
        .sort((a, b) => (b[1].duels || 0) - (a[1].duels || 0));
      return ranked.length ? ranked[0][0] : null;
    };
    const born = [];
    // ⚠️ A SINGLE-PASS VACANCY IS NOT RARE — it fires for most arcs most passes, because attention is
    // scarce by design. Minting on it produced 140 new figures against 6 deaths per world: the cap, every
    // run. What is actually rare, and actually means something, is a SUSTAINED vacancy — an arc nobody has
    // held for weeks running. That is when a local steps in, and the fiction is truer for it.
    const streakForMint = Number.isFinite(cfg.vacancyStreakForMint) ? cfg.vacancyStreakForMint : 8;
    ws.arcUnheldStreak = ws.arcUnheldStreak || {};
    // ⛔ NOT `vacated` — that counts ABANDONMENTS ("somebody who cares about this walked away from it"),
    // which gets MORE common as the roster grows. Minting on it is a positive feedback loop: mint → more
    // carers → more abandonments → more mints. It produced 55 figures against 8 deaths.
    // The real signal is an arc NOBODY leaned on at all this pass. That is rare, and it is self-correcting:
    // the figure minted into it is then holding it, so the seat is no longer empty and the clock stops.
    for (const arcId of Object.keys(leaning)) {
      const held = (leaning[arcId]?.pro?.length || 0) + (leaning[arcId]?.con?.length || 0);
      if (!held) ws.arcUnheldStreak[arcId] = (ws.arcUnheldStreak[arcId] || 0) + 1;
      else { ws.arcUnheldStreak[arcId] = 0; continue; }
      if (ws.arcUnheldStreak[arcId] < streakForMint || rng() >= mintRate) continue;
      ws.arcUnheldStreak[arcId] = 0;   // the seat is taken; the clock restarts
      const f = mintFigure(ws, { tier: "notable", worldDay: currentWorldDay, arcAffinity: arcId,
        originKind: "vacancy_filled", secondArc: loudestArc(arcId), pools: mintPools, rng,
        key: mintKey({ originKind: "vacancy_filled", arcId, worldDay: currentWorldDay }),   // CCODE-384: one taker per empty arc per window, across worlds
        namePools, taken: takenNames,
        epithet: `the one who took up ${nameOfArc(arcId)}`,
        origin: `stepped into ${nameOfArc(arcId)} after a long season when nobody was holding it`, cap: mintCap });
      if (f) { takenNames.push(f.name); born.push(f); }
    }
    // A DEATH OPENS A SEAT — Aevi's second birth event, read correctly this time. "A faction that just lost
    // its leader" is a DEATH, not an unheld arc; the arc-vacancy door above turns out to fire almost never
    // (with 66 figures over 5 arcs, somebody is always leaning on something), so deaths carry the inflow.
    //
    // And that is the right shape: the world refills in proportion to what it LOSES, without a rate anyone
    // has to tune to keep the pyramid standing. One death can produce two kinds of person — the one who
    // was standing next to it (`riffraff`, they merely survived) and the one who takes the empty chair
    // (`notable`, they inherited something). Neither has earned the name yet. That is what 2c is for.
    // ⚠️ SNG-306b — ERIK'S CORRECTION, AND THEN HIS CORRECTION OF MY CORRECTION.
    //
    // He said the killing fields should not be the population producers: *"they don't COME from the field
    // they died in, they come from the home places."* I read that as "delete the battlefield mint" and cut
    // `casualty_survivor` outright. Wrong: *"I didn't mean that no one is minted in the battle as a new NPC
    // or role — they should be. I meant that the successors have home lands; it's just that the MOMENT mints
    // them in the game."*
    //
    // ⚠️ THAT IS A DISTINCTION BETWEEN TWO DIFFERENT THINGS, AND I COLLAPSED THEM:
    //
    //     MINTING IS WHEN THEY ENTER THE STORY. It is not when they come into existence.
    //
    // Everyone the world mints was already alive somewhere, living an ordinary life in the place they are
    // from. A death is the MOMENT that makes them matter — the one who stood beside it and walked away is
    // now somebody the valley has a name for, and the one who takes the empty chair was sent for. Both are
    // real births-into-the-story. What was wrong was never the second mint; it was that neither of them
    // came from anywhere.
    //
    // So both mints stay, and BOTH carry a homeland. Population size is a separate question with its own
    // dial (`mintRate`) — conflating "where are they from" with "how many are there" is what produced my
    // over-correction, and they should be turned independently.
    //
    // ⛔ TRADITION IS STANDING IN FOR HOME, AND THAT IS A STOPGAP. `homeLocation` is the right key and it is
    // authored on 5 of 66 figures, only one of which resolves to a real location — so keying on it today
    // would mean 61 figures who come from nowhere. Tradition is on 66 of 66 and IS a people with places in
    // the fiction. When homes are authored this becomes the finer grain, not a rewrite.
    // ⚠️ `casualties[].loser` IS AN ID, NOT A NAME. I wrote `c.loserId ?? null` looking for an id field that
    // does not exist, so every battlefield death resolved to no origin and its heirs came from nowhere —
    // caught by the homeland gate, which is the whole reason to assert a POSITIVE rather than an absence.
    // The same slip has been printing raw ids into epithets ("the one who outlived sister_alder") since the
    // mint was written; the name is looked up now.
    // ⚠️ AND THE ORIGIN LINE SAYS **HOW**. Erik: *"'walked away from it' is ambiguous."* He is right, and in
    // this world it is ambiguous in a specific and bad way — abandoning a front is a real mechanic here
    // (`careIdle`, `vacated`), so "walked away" reads as DESERTION rather than survival. The engine already
    // knows which of the three ways this person died; the line should just say so.
    const deaths = [...casualties.filter(c => c.kind === "killed").map(c => ({ arcId: c.arcId, id: c.loser, how: "melee" })),
                    ...strikes.filter(s => s.outcome === "killed").map(s => ({ arcId: s.arcId, id: s.target, how: s.kind === "crusade" ? "crusade" : "strike" })),
                    ...challenges.filter(c => c.outcome === "killed").map(c => ({ arcId: null, id: c.defender, how: "challenge" }))];
    /** What the survivor lived through, in the plainest words that are still true. */
    const survivedWhat = (how, who) => ({
      melee:     `survived the fighting that killed ${who}`,
      strike:    `was standing beside ${who} when they were cut down`,
      crusade:   `was with ${who} when they were hunted down`,
      challenge: `watched ${who} called out, and outlived them`,
    }[how] || `outlived ${who}`);
    /** Who they were and where they were FROM: their authored home if there is one, else their people. Both
     *  are returned so the origin line can name the truest thing it has, and so `homeland` stops being a
     *  stand-in the day Aevi authors the field. */
    const originOf = (id) => {
      const f = worldRoster(ws, content).find(x => x?.id === id);
      const people = f?.tradition || f?.legend?.tradition || null;
      const home = f?.homeLocation || f?.legend?.homeLocation || null;
      return { name: f?.name || id || "someone", people, home, where: home || people || null };
    };
    for (const d of deaths) {
      const from = originOf(d.id);
      d.who = from.name;
      // ⛔ SNG-431 §1b — "of the the_ceaseless". A DOUBLE ARTICLE ON A RAW ID, AND THE ID IS SHOWN TO A
      // PLAYER. `from.where` is `homeLocation || tradition` and both are ids; the article was hardcoded in
      // the template, so a place whose display name already starts with "the" got a second one. Resolved to
      // a display name, and the article is asked for rather than assumed.
      const whereSaid = asSpoken(placeName(from.where) || "");
      if (rng() < mintRate) {
        // THE ONE WHO SURVIVED IT. They were not made by the battle — the battle is simply where the valley
        // first heard of them. They went home afterwards, and home is a place they already had.
        const f = mintFigure(ws, { tier: "riffraff", worldDay: currentWorldDay, arcAffinity: d.arcId ?? null,
          originKind: "casualty_survivor", secondArc: loudestArc(d.arcId), pools: mintPools, rng,
          key: mintKey({ originKind: "casualty_survivor", deadId: d.id }),   // CCODE-384: one survivor of a death, whichever worlds saw it
          namePools, tradition: from.people || null, taken: takenNames,
          region: from.home || null,
          epithet: `the one who outlived ${d.who}`,
          origin: whereSaid
            ? `of ${whereSaid}; ${survivedWhat(d.how, d.who)}`
            : survivedWhat(d.how, d.who),
          cap: mintCap });
        if (f) { f.tradition = from.people || null; f.homeland = from.where || null; takenNames.push(f.name); born.push(f); }
      }
      if (rng() < mintRate) {
        // THE ONE WHO TAKES THE CHAIR. Sent for, from the same place, because that is who sends a successor.
        const f = mintFigure(ws, { tier: "notable", worldDay: currentWorldDay, arcAffinity: d.arcId ?? null,
          originKind: "faction_leaderless", secondArc: loudestArc(d.arcId), pools: mintPools, rng,
          key: mintKey({ originKind: "faction_leaderless", deadId: d.id }),   // CCODE-384: …and one successor
          namePools, tradition: from.people || null, taken: takenNames,
          region: from.home || null,
          epithet: `the one who took ${d.who}'s place`, succeeds: d.id,   // CCODE-961 (§29): "who rises" reads this
          origin: whereSaid
            ? `sent by ${whereSaid} to take up what ${d.who} left unfinished`
            : `took up what ${d.who} left unfinished`,
          cap: mintCap });
        if (f) { f.tradition = from.people || null; f.homeland = from.where || null; takenNames.push(f.name); born.push(f); }
      }
    }
    if (born.length) {
      ws.arcBirths = born.map(f => ({ id: f.id, tier: f.tier, name: f.name, origin: f.origin, arcId: f.arcAffinity }));
      // ⛔ SNG-431 §1: THE LINE NOW SAYS WHO. "Someone new is being spoken of — they of the the_ceaseless;
      // watched X called out, and outlived them" was not a sentence, because it spliced an origin FRAGMENT
      // into a slot expecting a clause. Named, the fragment reads as the apposition it always was; unnamed
      // (no pools), the old wording still stands and still parses.
      for (const f of born) news.push({
        text: f.provisional ? `Someone new is being spoken of — they ${f.origin}.`
                            : `A new name is being spoken of — ${f.name}, ${f.origin}.`,
        worldDay: currentWorldDay, tier: "murmur", kind: "birth", figureId: f.id });
    } else ws.arcBirths = [];
    // The NET position per arc, so a reader (and the GM block) sees the settled truth rather than one side.
    const net = {};
    for (const rec of Object.values(ws.epicArcPushes || {})) {
      if (!rec?.arcId) continue;
      net[rec.arcId] = (net[rec.arcId] || 0) + (Number(rec.push) || 0);
    }
    ws.arcNetPush = net;
  }
  if (asWorld) return news;   // ⛔ CCODE-1142: the engine's day ends here: nobody is asked to tell it, and nothing goes to a save

  ws.offscreenBacklog = ws.offscreenBacklog || {};
  const inWindow = new Set(batch.map(e => e.id));
  for (const e of population) {
    if (inWindow.has(e.id)) continue;
    const b = ws.offscreenBacklog[e.id] || { days: 0, since: currentWorldDay, want: e.want || null };
    b.days += elapsedWorldDays;
    b.want = e.want || b.want;
    ws.offscreenBacklog[e.id] = b;
  }
  // What each entity in THIS window has been waiting through — handed to the evolver so one development can
  // honestly cover a season rather than pretending only three days passed.
  const backlogOf = (id) => {
    const b = ws.offscreenBacklog?.[id];
    return b && b.days > 0 ? { waitedDays: b.days, since: b.since, want: b.want } : null;
  };

  try {
    // CCODE-103: `backlogOf` lets a development cover the whole span this entity waited. `elapsedWorldDays`
    // stays the TICK's elapsed time — the two are different questions and collapsing them would make a
    // long-waiting entity look like a fast-moving world.
    const result = await evolveFn({ character, entities: batch, elapsedWorldDays, currentWorldDay,
      progressOf: (id) => wantProgressLine(ws, id), backlogOf, model });
    for (const dev of (result?.developments || []).slice(0, 4)) {
      const fig = batch.find(e => e.id === dev.entityId);
      if (!fig || !dev.note) continue;
      // SNG-198 §2: the outcome MOVES state (or honestly does not); the note is the colour on top of it.
      const outcome = WANT_OUTCOMES.includes(dev.outcome) ? dev.outcome : "progress";
      // CCODE-103: their turn came and was spent — the wait is discharged whether or not the want moved,
      // because the development covered it either way. Leaving it would double-count the next time round.
      if (ws.offscreenBacklog) delete ws.offscreenBacklog[fig.id];
      const { moved, resolved } = applyWantOutcome(ws, fig.id, outcome, currentWorldDay);
      if (fig.source === "legend" && moved) {
        ws.lastEpicOffscreenDay = currentWorldDay; // stamp the epic cooldown
        const def = worldRoster(ws, content).find(f => f.id === fig.id);
        if (def) {
          // SNG-208 §3a: this epic leans on its arc from offstage — ALREADY APPLIED by the mechanical pass
          // above (CCODE-105), for every living legend, on time. Pushing again here would double-count
          // exactly the figures that happened to get narrated, which is the old sampling bug wearing the
          // costume of a fix.
          // SNG-208 §3b: sometimes the stir IS a clash with a living rival — resolved into a durable outcome.
          const liveRivals = (def.rivals || []).filter(rid => effectiveEpicStatus(ws, rid, currentWorldDay) !== "dead");
          if (liveRivals.length && rng() < 0.4) {
            const rid = liveRivals[Math.floor(rng() * liveRivals.length)];
            const rivalDef = worldRoster(ws, content).find(f => f.id === rid);
            if (rivalDef) {
              const clash = resolveEpicClash(def, rivalDef, rng, { abilitiesByTradition: abilityIndexOf(content) });
              const winner = clash.winnerId === def.id ? def : rivalDef, loser = clash.loserId === def.id ? def : rivalDef;
              const res = applyEpicClashOutcome(ws, winner, loser, clash.kind, currentWorldDay,
                { locationId: clash.locationId, abilitiesByTradition: abilityIndexOf(content), content, nemesisId: _nemesisId });
              // ⛔ SNG-431 §3 — `clashNewsItem`, NOT `{ text: line }`. Its own header warns about exactly
              // this site: wrapping an object in `{ text: … }` turns it into the string "[object Object]"
              // the instant it is stamped. It was already latent here for a DEATH (the one path that
              // emitted an object), and making all four structured would have made it every fight.
              for (const line of res.news) news.push(clashNewsItem(line, { worldDay: currentWorldDay })); // SNG-211: an epic clash/death is a real event
              if (res.event) { character.worldEvents = character.worldEvents || []; character.worldEvents.push(res.event); }
              if (res.codex) { try { applyCodexUpdates(character, [res.codex], { day: ws.lastTickDay ?? null }); } catch { /* graveyard record is a convenience */ } }
            }
          }
        }
      }
      const note = smartClamp(dev.note, 600);
      // keep the per-record offscreen log for generated figures (their existing surface); the codex node
      // carries the "moved on" fact for EVERYONE — generated, met, or legendary — all resolvable by id.
      const genRec = character.generated?.npc?.[fig.id] || character.generated?.arc?.[fig.id];
      if (genRec?._gen && typeof genRec._gen === "object") genRec._gen.offscreen = [...(genRec._gen.offscreen || []), { worldDay: currentWorldDay, note, outcome }].slice(-8); // SNG-216: never write onto a malformed (boolean) _gen
      try { applyCodexUpdates(character, [{ entityId: fig.id, label: fig.name, kind: fig.kind === "arc" ? "lore" : "person", fact: `[while away] ${note}` }], { day: ws.lastTickDay ?? null }); } catch { /* codex mirror is a convenience */ }
      // News is DERIVED from what MOVED / a real problem / a resolution — not from every sentence (§2, §4b).
      const headline = resolved ? `${fig.name}: ${note} — and that thread has run its course.`
        : outcome === "problem" ? `${fig.name} has hit trouble — ${note}`
        : `${fig.name}: ${note}`;
      // SNG-211: a legend acting, a thread RESOLVING, or a real setback is an EVENT; an ordinary want-move
      // ("Vash re-grinds a lens") is AMBIENT texture — it fills the remainder of the surface, never crowds
      // the real event out of it (§2, GUARD: rank ambient, don't kill it).
      const tier = (fig.source === "legend" || resolved || outcome === "problem") ? "event" : "ambient";
      // ⛔ CCODE-398: the ambient beats were the largest unplaced kind — 30 of 30 across the saves — and the figure is the loop's own
      if (moved || outcome === "problem") news.push({ text: headline, worldDay: currentWorldDay, tier, figureId: fig.id || null, ...(resolved || outcome === "problem" ? {} : { home: "person", tellClose: true }) });   // CCODE-1140: a day like any other is theirs; something finished or gone wrong is news
    }
  } catch (err) { console.warn("[offscreen-gen] skipped:", err.message); return []; }

  if (news.length) {
    // SNG-431 §3: the second of the two — see the note at the early return above.
    const stamped = news.map(n => stampNews(n, { day: ws.lastTickDay ?? null, worldDay: n.worldDay, place: placeBagOf(ws, character, content) }));   // CCODE-398: placed
    tellHere(character, stamped, content);
  }
  return news;
}

/** The AI pass: what an established generated figure/thread did offscreen, in-grain. SNG-198 §2: it is shown
 *  HOW FAR each want has already travelled (progressOf) and must return a countable OUTCOME, not just prose. */
async function aiGeneratedEvolution({ entities, elapsedWorldDays, currentWorldDay, progressOf = () => "just beginning", model = null }) {
  const who = (e) => e.source === "legend" ? ", a GREAT FIGURE of the world — a rare, weighty stirring, not a small errand"
    : e.source === "met" ? ", someone the player has met"
    : e.source === "heardof" ? ", someone the player has only HEARD OF — a distant name; a small shift in it is how the world reads as alive when he finds it changed" : "";
  const list = entities.map(e =>
    `- ${e.id}: ${e.name} (${e.kind}${who(e)}) — ${e.kind === "arc" ? "tension" : "wants"}: ${e.descriptor || "?"}; progress so far: ${progressOf(e.id)}`
  ).join("\n");
  const sys = `You advance the OFFSCREEN lives of established figures and threads in an RPG while the player was away. ${elapsedWorldDays} world-days passed. Each figure has a want/tension and HOW FAR it has already travelled toward it. For AT MOST 4 of them, decide ONE small, grounded, IN-GRAIN development that follows from their want/tension + how far along they already are — no drastic turns, nothing that contradicts what's known, NOTHING set in the future. Choose an OUTCOME per figure: "progress" (moved closer), "stall" (no real movement this time), "problem" (a genuine setback — do not soften it), or "done" (the want is reached/resolved). Most figures move rarely — a "stall" is a fine, honest answer. Reply ONLY JSON: {"developments":[{"entityId":"exact-id","outcome":"progress|stall|problem|done","note":"one sentence: what moved (or didn't) for them while away"}]}`;
  const content = `World-days passed: ${elapsedWorldDays} (now world-day ${currentWorldDay}).\n\nESTABLISHED FIGURES & THREADS:\n${list}`;
  return callClaudeJSON([{ role: "user", content }], { task: "world-tick", system: sys, maxTokens: 1024, model }); // SNG-242: model override (A/B + in-play switch)
}

/** SNG-242: A/B the world-tick across models on the SAME input (dev tool). Builds the current offscreen batch
 *  exactly as advanceGeneratedOffscreen does, then runs the evolve ONCE PER MODEL on that IDENTICAL batch — the
 *  only variable is the model, so the comparison is honest. READ-ONLY: never applies wantOutcomes or mutates
 *  worldState (it's a comparison, not a real tick). Returns { batch, runs:[{model, developments, ms, error}] }.
 *  Per-call token/latency also land in See-the-Machine (each is a real world-tick capture). */
export async function worldTickABCompare({ character, content = {}, models = [], now = Date.now(), rng = Math.random } = {}) {
  const ws = character?.worldState || {};
  const currentWorldDay = absoluteWorldDay(now);
  const batch = offscreenPopulation(character, content, { worldDay: currentWorldDay, rng, lastEpicDay: ws.lastEpicOffscreenDay })
    .filter(e => ws.wantProgress?.[e.id]?.status !== "resolved")
    .slice(0, 4);
  const runs = [];
  for (const model of models) {
    const t0 = now; let developments = [], error = null, ms = 0;
    try {
      const started = Date.now();
      const result = await aiGeneratedEvolution({ entities: batch, elapsedWorldDays: 3, currentWorldDay, progressOf: (id) => wantProgressLine(ws, id), model });
      ms = Date.now() - started;
      developments = (result?.developments || []).slice(0, 4);
    } catch (e) { error = e?.message || "call failed"; }
    runs.push({ model, developments, ms, error });
  }
  return { batch: batch.map(e => ({ id: e.id, name: e.name, kind: e.kind, source: e.source, descriptor: e.descriptor })), runs };
}

/** SNG-211: rank the "while you were away" surface by STAKES so a real world event (an arc move, a crisis
 *  escalation, an epic's deed or death, a resolution) always outranks ambient offscreen texture ("Vash
 *  re-grinds a lens") for the scarce slots. Events first, in the order they happened; ambient fills only the
 *  REMAINDER, capped — the lived-in feel stays a touch, never a feed (GUARD: rank ambient, don't kill it).
 *  Items with no tier are treated as events (never capped) — conservative: nothing meaningful is dropped.
 *  Does not mutate the persistent `ws.news` log; only shapes what surfaces on return. */
function rankNews(items = [], { maxAmbient = 2, maxTotal = 8 } = {}) {
  const list = Array.isArray(items) ? items : [];
  const isAmbient = n => n?.tier === "ambient";
  const events = list.filter(n => !isAmbient(n));   // real events keep their order, and their slots first
  const ambient = list.filter(isAmbient).slice(0, maxAmbient);
  return [...events, ...ambient].slice(0, maxTotal); // events fill first; ambient is dropped before any event is
}

/** ⛔ CCODE-1140 — THE ONE DOOR INTO THE NEWS: a line whose writer gave it a home goes there (`newshome.js`), and the rest is news. `tellNear` lines are news in the player's own region. */
function tellHere(character, stamped, content = null) {
  const locs = content?.locations || {}, regionOf = (id) => locs[id]?.regionId || locs[id]?.region || null, here = regionOf(character?.currentLocationId);
  return tellNews(character, stamped, { news: NEWS_CAP, unseen: UNSEEN_CAP, near: (n) => !!here && (regionOf(n.locationId) || n.regionId) === here });
}

/** Pull (and clear) news the player hasn't seen — shown once on return to play, ranked by stakes (SNG-211). */
export function takeUnseenNews(character, opts = {}) {
  const items = character.worldState?.unseenNews || [];
  if (character.worldState) {
    newsLogOf(character);        // ⚠️ begun BEFORE the waiting list empties, or its seed cannot tell what still waited
    character.worldState.unseenNews = [];
    logNews(character, items);   // ⛔ CCODE-439: taken to be shown, and KEPT — the log is where a missed line is found again
  }
  return rankNews(items, opts);
}

const newsKey = (n) => `${String(n?.text ?? n ?? "")}|${n?.worldDay ?? ""}`;
/** ⛔ CCODE-439 — THE LOG, begun on first use from the recent news the world already held (the GM's twenty, less anything still waiting
 *  to be shown), so a player opening it for the first time finds the last weeks rather than nothing. Mutates; → the log. */
export function newsLogOf(character) {
  const ws = character?.worldState;
  if (!ws) return [];
  if (!Array.isArray(ws.newsLog)) {
    const waiting = new Set((ws.unseenNews || []).map(newsKey));
    ws.newsLog = (ws.news || []).filter(n => n && !waiting.has(newsKey(n))).map(n => (typeof n === "string" ? { text: n } : { ...n }));
  }
  return ws.newsLog;
}

/** ⛔ CCODE-439 — KEEP THESE LINES: appended newest last, never twice (the same words on the same world-day are one line), capped at
 *  NEWS_LOG_CAP. Mutates; → how many were kept. */
export function logNews(character, items, { now = Date.now() } = {}) {
  const ws = character?.worldState;
  if (!ws || !Array.isArray(items) || !items.length) return 0;
  const log = newsLogOf(character);
  const have = new Set(log.slice(-120).map(newsKey));
  const at = new Date(now).toISOString();
  const add = [];
  for (const n of items) {
    if (!n || !(typeof n === "string" ? n : n.text)) continue;
    const k = newsKey(n);
    if (have.has(k)) continue;
    have.add(k);
    add.push(typeof n === "string" ? { text: n, loggedAt: at } : { ...n, loggedAt: n.loggedAt || at });
  }
  ws.newsLog = [...log, ...add].slice(-NEWS_LOG_CAP);
  return add.length;
}

/** Recent news block for the GM prompt — rumors NPCs might repeat. */
export function newsForGM(character, { locations = null, present = [], worldDay = null } = {}) {
  // ⛔ CCODE-1140: news only. What somebody in the scene has been about lately is told as theirs, beside it, and so is nobody else's
  const news = (character.worldState?.news || []).filter(n => !wasOrdinary(n)), about = [];
  for (const name of present) { const id = Object.entries(character.npcRegistry || {}).find(([, n]) => n?.name === name)?.[0]; for (const l of id ? latelyOf(character.worldState, "person", id, { worldDay, most: 2 }) : []) about.push(`- (${name}, who is here, lately) ${l.text}`); }
  if (!news.length) return about.length ? about.slice(0, 4).join("\n") : null;
  // ⛔ CCODE-367 — NEAR NEWS IS WHAT A LOCAL REPEATS (Erik: "Nearby events should stand out more"). The last eight as before,
  // plus up to three older ones that happened within a few days' walk, and every near line says so. Without `locations` the
  // block is exactly what it was.
  const here = locations?.[character.currentLocationId] || null;
  const nearOf = (n) => (here ? newsNearness(n, { here, locations }) : null);
  const recent = news.slice(-8);
  const olderNear = here ? news.slice(0, -8).filter(n => nearOf(n)?.near).slice(-3) : [];
  const shown = news.filter(n => recent.includes(n) || olderNear.includes(n));
  // SNG-041: date on the SHARED absolute world-day when known (so cross-character news lines up);
  // fall back to the local journey-day for pre-SNG-041 items (derives-never-fabricates).
  return shown.map(n => {
    const nm = nearOf(n);
    const tag = nm?.near ? (nm.here ? " (here, in this town)" : ` (near here — ${nm.place}, ${nm.days} ${nm.days === 1 ? "day" : "days"}' walk)`) : "";
    return `- [${Number.isFinite(n.worldDay) ? `world-day ${n.worldDay}` : `day ${n.day}`}] ${n.text}${tag}`;
  }).concat(about.slice(0, 4)).join("\n");
}

/** ⛔ CCODE-428 — THE DEFAULT PASS IS THE DICE. SNG-191 §4's inversion stands — the tick asks what PROGRESSED on the work, and an
 *  outcome lands on state — but the outcome is now the job's roll for the person carrying it (`rollErrands`), not a model's judgement
 *  (the model pass, `aiAssignmentAdvancement`, is retired; git history keeps the prompt it sent). There is no model call in it. The
 *  function-family index is built once per content object. */
const _fnIndexByContent = new WeakMap();
async function rollAssignmentAdvancement({ character, content, assignments, worldCount, intervalHours, rng }) {
  let fnIndex = content && typeof content === "object" ? _fnIndexByContent.get(content) : null;
  if (!fnIndex) {
    fnIndex = buildFunctionIndex(content?.functionVocabulary);
    if (content && typeof content === "object") _fnIndexByContent.set(content, fnIndex);
  }
  return rollErrands({ character, content, assignments, worldCount, intervalHours, rng, fnIndex });
}
