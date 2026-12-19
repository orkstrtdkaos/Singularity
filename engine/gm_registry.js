// gm_registry.js — BATCH-11 §23: THE GM CONTEXT REGISTRY (Law 16).
//
// One declared table — the single source of truth for what the model is told.
// app.js assembles the GM context by ITERATING this registry, never by
// hand-listing keys at call sites. "Does the GM know about X?" is answered by
// reading this file, not by archaeology across app.js.
//
// Each row: { key, builder, carries, reachedBy, spec, views, build(env) }
//   key      — the ctx key gm.js tierParts() destructures
//   builder  — where the value comes from (documentation; the truth is build())
//   carries  — what capability/data the row surfaces to the model
//   reachedBy— the player-facing path that makes the capability REACHABLE
//              ("always" = ambient context; otherwise a control or GM offer)
//   spec     — SYSTEM_SPEC section that CONTRACTS it
//   views    — which call sites include the row:
//              "turn"   = the play loop (runGM → gmTurn)
//              "ask"    = ask-the-GM (onAsk → gmAsk)
//              "quest"  = quest guidance button (gmAsk)
//              "gambit" = gambit-builder advise (gmAsk)
//   build(env) — the closure that produces the value. Entries are NOT assumed
//              pure; site-A ephemera arrive pre-consumed via env.ephemera so a
//              row can never double-fire a one-shot.
//
// The env bag (assembled by app.js gmEnv()):
//   character, location, CONTENT, sceneTurns, sceneState, sharedScene, profile,
//   time, resolution, playerInput, exactWords, itemAdvance, travelDirective,
//   focusQuest, recentTurnsWindow, ephemera{...}, app{ fullCatalog, FN_INDEX,
//   activeEnc, listAvailableEncounters, masteryReadyForGM, ratingLineForGM,
//   maybeLegendDetail, sharedCanonForGM, travelersIndex, sharedLedger, sharedCanonView }
//
// ADDING A BUILDER WITHOUT A ROW FAILS THE BUILD (tests/wiring_audit.mjs):
// a key gm.js consumes that no row provides can never land — that is the exact
// failure §23 exists to stop (challengeTypes: 45 values, read by nothing).

import { smartClamp, namesTaken } from "./namematch.js";   // prose is clamped, never sliced (rawProseCaps)
import { commandSlots, canRaiseBand } from "./melee.js";   // the three scales of company
import { rosterForGM } from "./fellowship.js";   // SNG-541: the GM is told the roster, derived, instead of a stored count
import { armorySaid, armoryTable } from "./armory.js";   // CCODE-445: a hold's armory, and what its forge is making
import { workSaid } from "./holdwork.js";   // CCODE-450: who is at standing work there
import { bearingsToKnown } from "./worldmap.js";   // SNG-386 §4.3: which way the road runs
import { mapOpsForGM, foreignHoldState } from "./mapstate.js";   // SNG-679 S3: what stands here and can change, with the world's state words
import { localLayoutFor } from "./localmap.js";
import { holdingsForGM, debtsForGM } from "./holdings.js";
import { reckoningsForGM } from "./mending.js";   // ✅ SNG-679 Part R · R3: the one sent about damage has come
import { purseLine, worthOf } from "./purse.js";     // ⛔ CCODE-441: the GM is shown the purse —
import { moneyToldForGM, framesForGM, saidAgainForGM } from "./telling.js";   // CCODE-809; CCODE-1151
import { moneyLine } from "./money.js";     // — and the money of the place it stands in
import { caravansForGM } from "./caravan.js";   // R49: loads on the road
import { loreForLocation, eventsForGM, traditionMotivationsForGM } from "./state.js";
import { ripplesForGM } from "./ripples.js";   // CCODE-1172
import { buildRegionView, newsForGM, worldArcsForGM, collapseLedgerEvents, companionLivesForGM, arcStageNow} from "./worldtick.js";
import { travelersForGM, travelersHereForGM, whereOf } from "./travelers.js";   // SNG-595: a name that belongs to another player · CCODE-359: and who is here
import { worldMovedOnForGM } from "./worldevents.js";   // CCODE-354: the world moved on while this character believed otherwise
import { invitationsForGM, bandsJoinedForGM } from "./invitations.js";   // CCODE-360: an invitation carried by someone you both know
import { homeForGM } from "./home.js";   // CCODE-369: a home is a place that is yours
import { jobsForGM } from "./jobs.js";   // CCODE-420: what came back, who is out, what is offered
import { playerWishesForGM } from "./playerprofile.js";   // CCODE-355: what this player wants from the game
import { SEXUAL_MARKERS, HARD_INTENSITY_MARKERS } from "./canon.js";   // SNG-595: the family floor, for rows with no rating
import { isMinorProfile } from "./playerprofile.js";
import { inventoryForGM } from "./inventory.js";
import { companionsForGM, activeCompanions } from "./companions.js";
import { waysForGM } from "./choosing.js";   // CCODE-803
import { isCommanded } from "./mindheld.js";   // CCODE-808
import { notSeenForGM } from "./witness.js";   // CCODE-810
import { comingForGM, hoursAt } from "./tocome.js";   // CCODE-811
import { casesForGM, closeForGM, closingNow, wayBack, caseNewsForGM } from "./casefile.js";   // CCODE-824
import { waresForGM } from "./wares.js";   // CCODE-828
import { questsForGMView, questsForGM, structuredQuestsForGM, ownStoryClosedForGM, traditionArcForGM, npcQuestsForGM, practicedTraditions } from "./quests.js";
import { legendsForGM, tierForArc, tierRank } from "./legends.js"; // SNG-208 wiring: legends pursuable as teachers; SNG-591: the rung a meeting happens across
import { wakesForGM } from "./wake.js"; // SNG-204: the aftermath waiting to become the next thread
import { priceLine } from "./economy.js";   // SNG-302: what a thing fetches HERE, so the GM can be honest about it
import { reachableDeadForGM, comersFor, fallenSelfForGM, fallenForGM, fallenKey } from "./death.js"; // SNG-209: the dead who are NOT gone — reachable in the death state, latent hooks
import { fallOver, returnedForGM } from "./threshold.js";   // CCODE-1155
import { undeadForGM } from "./undeath.js";     // §48: and the ones who are not gone because they are standing up
import { threatToPlayer, guardiansFor, worldRoster } from "./worldtick.js"; // SNG-310: the mark the world engine leaves for the GM to narrate
import { regardForGM } from "./regard.js";   // CCODE-838
import { npcRegistryForGM, npcQuestSeedBlock, bearersOf, carriedForGM, findExistingNpc, agesMissingForGM, whoCouldBeHere} from "./npcs.js";
import { debtRefusalAt } from "./holdings.js";   // §177: "The GM block reads it" — now it does
import { presenceForGM, resolvePresence } from "./presence.js";   // SPEC_npc_presence_cadence: who the day could offer
import { placeMemoryForGM, recallForGM, backForGM, awayFrom } from "./places.js";
import { shapesForGM, formNow } from "./picturestack.js";   // CCODE-1153: somebody with more than one shape
import { sheetsForGM, deathRankFor, authoredFor } from "./npcsheet.js";     // the person-keyed sheet, first live caller
import { groundForGM } from "./places.js";       // R28: authored ground is canon
import { assignmentsForGM } from "./assignments.js"; // SNG-191 §4: delegated commitments the world is honouring
import { arcsForGM, seasonalDetailForGM } from "./latentarcs.js"; // SNG-191 §7: surfaced arcs + §7.4 seasonal pressure
import { schoolsDetailForGM } from "./substrate.js"; // SNG-193b §3.6: the GM knows a character's school, not just their tradition
import { abilitiesForGM } from "./progression.js";
import { codexForGM } from "./codex.js";
import { factsForGM } from "./facts.js";
import { pickTruths, truthsForGM } from "./truth.js";   // CCODE-798
import { claimsForGM, heldForGM } from "./claims.js";   // CCODE-764
import { evolvedItemsForGM } from "./evolution.js";
import { emergenceNoticeForGM } from "./practice.js";
import { detectAnomalies, anomaliesForGM, repairPanelForGM } from "./corrections.js";
import { toolkitForGM } from "./toolkit.js";
import { combinationsAvailableFor } from "./skilltree.js";
import { teachersForGM } from "./company.js";
import { functionCoverage } from "./functions.js";
import { partyBlockForGM } from "./party.js";
import { partnersOf, partnerActionForGM } from "./partyvoice.js";   // CCODE-773
import { tableForGM } from "./table.js";   // CCODE-774: the party's one cast
import { partyTimeForGM } from "./partytime.js";
import { strandsForGM } from "./strands.js";   // CCODE-792
import { narrativeRegister, resolutionForGM, waitsForSomething } from "./gm.js";
import { livingWorldForGM } from "./generate.js";
import { standingForGM } from "./standing.js"; // BATCH-12 §3
import { renderNamesDeep, offerNames } from "./names.js"; // SNG-182
import { regionHomeTradition } from "./affiliation.js";
import { scenesSoFar } from "./story.js";   // CCODE-796
import { askAlongForGM, noForGM, stayedForGM } from "./company.js";
import { worldCount, worldCountLabel, positionedPlace, absoluteWorldDay } from "./worldtime.js";
import { holdsNearForGM, holdsAt } from "./sharedholds.js";
import { nemesisForGM } from "./nemesis.js";   // ⛔ SNG-648: who the antagonist IS — `pacing.js` never had one to point at   // CCODE-383: a hold nearby is known
import { powersHoldingForGM, housesForGM } from "./powers.js";
import { benchForGM } from "./coliseum.js";
import { holderOfGate, isLatticeGate, latticeGates } from "./gatehold.js";   // ✅ SNG-663 §2c: whose arch this is, and whether it is one of the Lattice's   // SNG-634 C5: who holds the ground you are standing on
import { journeyForGM } from "./journeyplan.js";   // CCODE-387: a journey agreed and not yet walked
import { passageForGM, rideToldForGM } from "./pace.js";
import { hiresForGM } from "./hires.js";   // CCODE-1160
import { workForGM, workToldForGM } from "./work.js";   // CCODE-1161
import { approachForGM, servedForGM } from "./trade.js";   // CCODE-1162
/** Who could ask an errand of them now: those in the scene, and people they know who live where they stand. */
const errandsHere = (env) => { const names = (env.sceneState?.npcsPresent || []).map(n => String(n?.name || n || "").toLowerCase()), reg = env.character?.npcRegistry || {}, at = env.character?.currentLocationId, N = env.CONTENT?.npcs || {}; return new Set((env.CONTENT?.npcQuests || []).map(q => q?.giver).filter(id => id && (names.includes(String(N[id]?.name || reg[id]?.name || "").toLowerCase()) || (reg[id] && [N[id]?.homeLocation, reg[id].lastSeen?.locationId].includes(at))))); };
import { fallenOf, deathWordForGM } from "./fallen.js";   // CCODE-979 (§29.3): word of a death, where it fell   // CCODE-772: who has agreed to carry them; CCODE-970: and a ride told and not sent
import { journeyUnderwayForGM } from "./journeyroad.js";   // CCODE-390: a journey on the road, stopped part-way
import { encounterReceiptForGM } from "./encounters.js";
import { markForHere, markLinesFor, seatsForGM, seatClaims } from "./sovereign.js";   // ⛔ SNG-641 §2: one mark, its ordinary reading, and what the collecting supports
import { powersReaching } from "./powers.js";                 // whose ground this is, so a mark can belong to a line that reaches here
import { waygateBlockForGM, waygateTruthForGM } from "./waygate.js";
import { readAloudDirective } from "./narration_voice.js";
import { milestoneEffects } from "./ladder.js";
import { rulesForAsk } from "./rulestalk.js";
import { hungersHere, hungerForGM, takenForGM } from "./hungers.js";   // takenForGM: CCODE-1124
import { missionsAt, passingForGM, gatheringAt, feastForGM, invitedTo, serviceForGM } from "./powerminds.js";   // CCODE-1121: and service   // CCODE-1119: a gathering here   // CCODE-1118 (Q54 (b)): a power's people on the road here   // CCODE-1115 (Q53): who here is not what they seem

const ALL = ["turn", "ask", "quest", "gambit"];

/** CCODE-828: where the character stands and who is with them, which is whose questions they are. */
const whoAndWhere = (env) => ({ at: env.character?.currentLocationId || null, people: (env.sceneState?.npcsPresent || []).map(n => n?.name).filter(Boolean) });

export const GM_CONTEXT = [
  // ---- core: present in every view ----
  { key: "character", slot: "people", changes: "turn", heads: ["CHARACTER\n"], builder: "env passthrough", carries: ["identity", "attributes", "state"],
    reachedBy: "always", spec: "§7", views: ALL,
    build: (env) => env.character },
  { key: "location", slot: "world", changes: "scene", heads: ["LOCATION: ", "QUEST SEEDS", "LOCAL REPUTATION"], builder: "app.hereNow → worldtick.effectiveLocation", carries: ["place", "spectrum", "regionId"],
    reachedBy: "always", spec: "§9", views: ALL,
    build: (env) => env.location },
  { key: "region", slot: "world", changes: "scene", heads: ["ACTIVE WORLD EVENTS"], builder: "worldtick.buildRegionView + state.eventsForGM", carries: ["region facts", "active events"],
    reachedBy: "always", spec: "§9", views: ALL,
    build: (env) => ({ ...env.CONTENT.region, activeEvents: [...eventsForGM(buildRegionView(env.CONTENT, env.character), env.CONTENT.events,
      { quests: env.CONTENT.quests || [], selfId: env.character?.id || null, questOutcomes: env.character?.worldState?.questOutcomes || {} }),
      ...ripplesForGM(env.character?.worldState?.quests || {}, { at: env.character?.currentLocationId || null, locations: env.CONTENT.locations || {}, worldDay: absoluteWorldDay() })] }) },   // CCODE-1172: what came of a quest that ended, where they stand   // CCODE-354: an answered crisis names its aftermath; CCODE-1138: the ending that stands now
  // ⛔ R28 (ERIK 2026-09-02) — "Where a place is hand-authored, the authored ground is the truth."
  // ⚠️ 18 of 135 places have a layout; the other 117 send nothing, which is the dominant case and must
  // read as deliberate rather than broken. ⛔ THE FILE WAS AUTHORED IN AUGUST AND READ ONLY BY A TEST —
  // this is the reader that makes the ground load-bearing in play.
  // ✅ SNG-679 S3 (CCODE-667): the keys the GM may change — ONLY what the scene can see — each with the world's word for its
  // state, so a ruined mill reads ruined in the prose and on the map alike. The same list the door checks.
  { key: "mapHere", slot: "world", changes: "scene", builder: "mapstate.mapOpsForGM (SNG-679 S3)", carries: ["what stands here and can change: the place, its sites, ground and water, the roads out, the holds — keyed, with their state"],
    reachedBy: "standing anywhere with a place record", spec: "SNG-679 S3", views: ALL,
    build: (env) => { let layout = null; try { layout = localLayoutFor(env.location?.id, { content: env.CONTENT, character: env.character }); } catch { layout = null; }
      // ✅ CCODE-731: another traveler's hold standing here is listed too — the one thing of theirs this character can change
      return mapOpsForGM(env.character, env.CONTENT, { hereId: env.location?.id, layout,
        holdsHere: holdsAt(env.app?.holdsStore?.() || null, env.location?.id, { selfId: env.character?.id || null }) }); } },
  { key: "groundDetail", slot: "world", changes: "scene", builder: "places.groundForGM (R28)", carries: ["the authored ground of this place — what stands where"],
    reachedBy: "standing in one of the 18 places with an authored local layout", spec: "§9 / R28", views: ALL,
    build: (env) => groundForGM(env.location?.id, env.rules?.localLayouts) },
  // ⛔ SNG-641 §2 (C14) — A MARK, AND AT MOST ONE. Aevi's principle: CONFIRM THE LINE, NEVER THE HAND. Found
  // alone, every mark has an ordinary explanation, and the player's own collecting is what makes them mean
  // anything — so the block hands over the mark AND its ordinary reading, and the GM is told to offer it as the
  // ordinary thing. ⛑ THE SEAL NEVER ENTERS THE PROMPT: `markForHere` returns `sovereignGM` under a `sealed`
  // key and this block drops it, because the Sovereign's name may come only from somebody who knows.
  // ⚠️ Nothing is RECORDED here. The GM being told about a mark is not the character having seen one; `seeMark`
  // is the writer, and it runs when the beat that shows it comes back.
  { key: "sovereignMark", slot: "world", changes: "scene", builder: "sovereign.markForHere + markLinesFor", carries: ["one mark that may be here, with its ordinary reading", "what the collecting so far lets the GM say"],
    reachedBy: "standing somewhere a supply line's marks belong, with sovereign_marks loaded", spec: "SNG-641 §2", views: ALL,
    build: (env) => {
      const marks = env.CONTENT.sovereignMarks;
      if (!marks) return "";
      const here = env.location?.id || null;
      if (!here) return "";
      const powers = (() => { try { return powersReaching(here, { content: env.CONTENT, character: env.character }); } catch { return []; } })();
      const pick = markForHere(env.character, { at: here, regionId: env.location?.regionId || null, powers, marks });
      const said = markLinesFor(env.character, { marks,
        nameOfPower: (id) => Object.values(env.CONTENT.powers || {}).find(p => p?.id === id)?.name || null });
      const out = [];
      if (pick) out.push(`A MARK IS HERE, IF THE SCENE HAS A PLACE FOR IT: ${pick.mark}. The ordinary reading of it is: ${pick.ordinaryReading}.`
        + ` ⛔ OFFER IT AS THE ORDINARY THING. Do not hint that it means more, do not connect it to anything, and do NOT say whose it is — you do not know.`
        + ` If the scene has no natural place for it, leave it out entirely.`);
      // ⛑ A name or nothing: a line whose power cannot be named is withheld rather than shown as an id.
      for (const l of said) if (l.text && !/\bpower_/.test(l.text)) out.push(`WHAT THE CHARACTER'S OWN COLLECTING NOW SUPPORTS: ${l.text}`);
      return out.join("\n");
    } },
  // ⛔ SNG-644 (C18) — WHERE THE SEVEN SEATS STAND, AND WHO IS IN THE WAY OF ONE. ✅ Erik: "Just because a seat is
  // filled doesn't mean they keep it." ⛑ GM-ONLY, and the block says out loud that a HOLDER DOES NOT KNOW she holds
  // a seat — Aevi's line is exact ("what she is holding back — not that it is a seat"), and without saying so a
  // narrator would have her explain her own cosmic function the first time she is asked why she stays.
  { key: "seats", slot: "world", changes: "scene", builder: "sovereign.seatsForGM", carries: ["who holds each seat", "who is reaching past them", "which seats are open, and to whom"],
    reachedBy: "always, once sovereign_seats is loaded", spec: "SNG-644", views: ALL,
    // ⛔ SNG-663 §1 — AND WHO HAS FINISHED, which the block says out loud: a claimant standing at the end of their
    // arc is the most dangerous thing on the map, and a narrator who does not know it writes the week as if nothing
    // happened. ⛑ The claims are recomputed here rather than read off the save, so the block cannot go stale between
    // ticks; the arc clock comes from the same reader the world map uses.
    build: (env) => seatsForGM(env.character, { seats: env.CONTENT.sovereignSeats, npcs: env.CONTENT.npcs || {},
      claims: (() => { try {
        return seatClaims(env.character, { seats: env.CONTENT.sovereignSeats, npcs: { ...(env.CONTENT.npcs || {}), ...(env.character?.npcRegistry || {}) },
          stageOf: (arcId) => arcStageNow(env.CONTENT, env.character, arcId),
          totalOf: (arcId) => ((env.CONTENT.greaterArcs || []).find(a => a && a.id === arcId)?.stages || []).length });
      } catch { return null; } })() }) },
  { key: "lore", slot: "world", changes: "scene", builder: "state.loreForLocation", carries: ["local lore"],
    reachedBy: "always", spec: "§9", views: ALL,
    build: (env) => loreForLocation(env.location, env.CONTENT.lore) },
  { key: "traditionMotiveDetail", slot: "world", changes: "scene", builder: "state.traditionMotivationsForGM", carries: ["why the in-play traditions act", "what their craft dreads (bestiary fear)"],
    reachedBy: "when tradition_motivations is loaded + a tradition is in play", spec: "§9 / SNG-229 §2c", views: ALL,
    build: (env) => {
      const doc = env.CONTENT.traditionMotivations;
      if (!doc) return "";
      const d = env.character?.domains || {};
      const ids = [d.primary, d.secondary, d.tertiary, ...(env.character?.domainsAcquired || [])];
      const npcs = env.CONTENT.npcs || {};
      for (const n of (env.sceneState?.npcsPresent || [])) {                 // the people in the scene: their craft's motive too
        const rec = (n.id && npcs[n.id]) || Object.values(npcs).find(x => x && x.name === n.name);
        if (rec?.domains?.primary) ids.push(rec.domains.primary);
      }
      const by = env.CONTENT.traditionIndex?.byId || {};
      return traditionMotivationsForGM(doc, ids, { bestiary: env.CONTENT.bestiary, labelOf: id => by[id]?.name || by[id]?.label || null });
    } },
  // ⛔ SPEC_npc_sheet_architecture §2 — the person-keyed sheet is primary where a person exists, and this
  // is its first caller in play. ⚠️ DELIBERATELY A READING ONE: if the sheet is wrong the narrator says
  // something odd and no number moves.
  // ⛔ CCODE-1115 (Aevi's Q53, session (a)) — A FAIR HUNGER IN THE SCENE: what they are, their ladder with this player, their fixed tells by number and which have shown, and
  //  the op that records it. Only when one is here, so nobody else's prompt changes; and it is the one place their hidden block is ever read.
  // ⛔ CCODE-1118 (Aevi's Q54 §4) — PASSING THROUGH: a power's mission on the road at the character's place today, seen and not told, and the op for what they do about it.
  { key: "passingDetail", slot: "people", changes: "turn", builder: "powerminds.passingForGM", carries: ["a power's people passing here today"],
    reachedBy: "a power's mission on the road where the character is, today", spec: "Q54 / SPEC_power_minds §4", views: ALL,
    build: (env) => { const all = Array.isArray(env.CONTENT?.powers) ? env.CONTENT.powers : Object.values(env.CONTENT?.powers || {});
      return passingForGM(missionsAt(env.character?.worldState?.powerMinds, { locationId: env.character?.currentLocationId, worldDay: env.worldDay }), { all, locations: env.CONTENT?.locations || {}, you: env.character?.name || "the character" }); } },
  // ⛔ CCODE-1119 (Aevi's Q54 §5) — A GATHERING HERE, TODAY: the host's feast (or court day, tourney, auction), its guests seated by stance, who was left off, a secret as
  //  overheard talk, and for a player not on the list the way in as a roll and the scale of being found out, by the host's temper.
  { key: "feastDetail", slot: "people", changes: "turn", builder: "powerminds.feastForGM", carries: ["a power's gathering here today", "its guests", "the way in"],
    reachedBy: "the character at a host's seat on the day of its gathering", spec: "Q54 / SPEC_power_minds §5", views: ALL,
    build: (env) => { const c = env.character, g = gatheringAt(c?.worldState?.powerMinds, { locationId: c?.currentLocationId, worldDay: env.worldDay }); if (!g) return null;
      const all = Array.isArray(env.CONTENT?.powers) ? env.CONTENT.powers : Object.values(env.CONTENT?.powers || {}), p = all.find(q => q.id === g.powerId), st = c?.powerState?.[g.powerId] || {};
      return feastForGM(g, p, { invite: invitedTo(g, { standing: st.standing, noticed: !!st.noticed, bonds: c?.npcRegistry || {} }), you: c?.name || "the character", beat: c?.plotBoard?.beat || 0 }); } },
  // ⛔ CCODE-1121 (Aevi's Q54 §5b) — SERVICE: the character's bonds with the powers here and the ones they serve, a sworn one's orders by its plan, what a power that has
  //  noticed them could offer, and who may court one who broke an oath.
  { key: "serviceDetail", slot: "people", changes: "turn", builder: "powerminds.serviceForGM", carries: ["the character's service to powers", "orders by the plan's step", "offers of service"],
    reachedBy: "a power here that has noticed the character, or one they serve", spec: "Q54 / SPEC_power_minds §5b", views: ALL,
    build: (env) => { const c = env.character, all = Array.isArray(env.CONTENT?.powers) ? env.CONTENT.powers : Object.values(env.CONTENT?.powers || {});
      const here = powersReaching(c?.currentLocationId, { content: env.CONTENT, character: c }), served = all.filter(p => c?.service?.[p.id] && !c.service[p.id].ended && !here.includes(p));
      return serviceForGM(c, [...here, ...served], { minds: c?.worldState?.powerMinds || {}, all, you: c?.name || "the character" }); } },
  // ⛔ CCODE-1124 (Aevi's Q53 §3) — WHAT THE CHARACTER HAS LOST: a memory a Fair Hunger took, and the way back, on every beat until it is found.
  // ⛔ CCODE-1128 (one list §8 (a)): the player's own death, told with the panel's own numbers; and the one world's fallen, in every other game
  { key: "fallenSelfDetail", slot: "people", changes: "scene", builder: "death.fallenSelfForGM", carries: ["the character is dead: where, how deep", "who would come, at the panel's odds", "only the engine settles it"],
    reachedBy: "the character is dead and not sealed, and rules.death.comeFor is live", spec: "one list §8 (a)", views: ALL,
    build: (env) => { if (env.character?.status !== "dead") return null; const day = absoluteWorldDay(), rules = env.CONTENT?.rules || {}, at = env.character.currentLocationId || null;
      const { rows, oddsAt } = comersFor(env.character, { rules, currentDay: day, rankFor: deathRankFor(day, rules.npcStanding) });
      return fallenSelfForGM(env.character, { comers: rows, oddsFor: oddsAt, currentDay: day, rules, place: at ? { id: at, name: env.CONTENT?.locations?.[at]?.name || at } : null }); } },
  { key: "fallenDetail", slot: "people", changes: "scene", builder: "death.fallenForGM", carries: ["other players' fallen who can still be reached", "who would come", "their foes"],
    reachedBy: "another player's character fell in this world, is not sealed, and nothing has settled it", spec: "one list §8 (a)", views: ["turn", "ask"],
    build: (env) => fallenForGM(env.character?.worldState?.fallen || {}, { selfKey: fallenKey(env.character), currentDay: absoluteWorldDay(), rules: env.CONTENT?.rules || {}, over: f => fallOver(f, { rules: env.CONTENT?.rules || {}, now: Date.now() }) }) },
  { key: "returnedDetail", slot: "people", changes: "scene", builder: "threshold.returnedForGM", carries: ["that the character died and came back, and who fetched them", "the marks the dark left on them", "whom they owe their life"],
    reachedBy: "a character who came back from the dark, or was held at the threshold", spec: "the death design, Part 3 (CCODE-1155)", views: ALL,
    build: (env) => returnedForGM(env.character) },
  { key: "carryOnDetail", slot: "people", changes: "turn", builder: "carryon.carryOnForGM (app.js carryOnNow1156)", carries: ["that this character carries on after another who fell: where they lie, how deep, who else is on the way", "whether anybody here knows the way in, and how the reach is asked for", "that the one who fell is back, or past reaching"],
    reachedBy: "a character picked up from somebody's own people when that somebody fell", spec: "the death design, Part 3 (CCODE-1156)", views: ["turn", "ask"],
    say: v => `## WHAT THEY CARRY ON FOR (HARD)\n${v}`,
    build: (env) => env.app?.carryOnNow1156?.() ?? null },
  { key: "takenDetail", slot: "people", changes: "turn", builder: "hungers.takenForGM", carries: ["memories taken from the character", "the way back"],
    reachedBy: "a memory taken at a Fair Hunger's lure, not yet found", spec: "Q53 / SPEC_fair_hungers §3", views: ALL,
    build: (env) => takenForGM(env.character, { names: Object.fromEntries([...Object.values(env.CONTENT?.npcs || {}), ...Object.values(env.character?.npcRegistry || {})].filter(n => n?.id).map(n => [n.id, n.name])) }) },
  { key: "hungerDetail", slot: "people", changes: "turn", builder: "hungers.hungerForGM", carries: ["who here is not what they seem", "their ladder and tells"],
    reachedBy: "a Fair Hunger among the people in the scene", spec: "Q53 / SPEC_fair_hungers §1–§2", views: ALL,
    build: (env) => hungerForGM(hungersHere(env.character, env.CONTENT, [...(env.sceneState?.npcsPresent || []).map(n => n?.name),
      ...((gatheringAt(env.character?.worldState?.powerMinds, { locationId: env.character?.currentLocationId, worldDay: env.worldDay })?.guests) || []).map(g => g.name)]), env.character?.name || "the character") },   // CCODE-1119: a guest at the table is here
  { key: "shapeDetail", slot: "people", changes: "turn", builder: "picturestack.shapesForGM", carries: ["who here has more than one shape, how they look in each, and which they are in", "how to say that they changed"],
    reachedBy: "somebody in the scene whose record lists a look for each of two shapes (`shapeLook`), theirs to change", spec: "the one list, picture stacks (CCODE-1153)", views: ["turn"],
    say: v => `## MORE THAN ONE SHAPE (HARD: describe them only as the shape they are in)\n${v}`,
    build: (env) => shapesForGM((env.sceneState?.npcsPresent || []).map(p => { const e = env.character?.npcRegistry?.[p?.id] || Object.values(env.character?.npcRegistry || {}).find(n => n?.name && n.name === p?.name) || null, rec = authoredFor(e || p, { npcs: env.CONTENT?.npcs || {} }) || env.CONTENT?.npcs?.[p?.id] || null;
      return rec?.shapeLook ? { name: e?.name || p.name, rec, now: formNow(rec, { shape: e?.shape || null }) } : null; })) },
  { key: "sheetsDetail", slot: "people", changes: "turn", builder: "npcsheet.sheetsForGM", carries: ["what the people in this scene can actually do"],
    reachedBy: "a scene with named people in it", spec: "§13 / sheet-architecture §2", views: ALL,
    build: (env) => {
      const npcs = env.CONTENT.npcs || {};
      const present = (env.sceneState?.npcsPresent || []).map(n =>
        (n.id && npcs[n.id]) || (n.id && env.character?.npcRegistry?.[n.id])
        || Object.values(npcs).find(x => x && x.name === n.name)
        || Object.values(env.character?.npcRegistry || {}).find(x => x && x.name === n.name)
      ).filter(Boolean);
      // ⚠️ CONTENT FIRST, REGISTRY SECOND — the same precedence the NPC block already uses: what the
      // player has learned about someone beats the authored stub only where content has nothing.
      // ⛔ SPEC_progressive_sheets §3 / CCODE-309 — THE DIALS NEVER REACHED THIS CALL. `resolution.npcStanding`
      // (tier floors, level per meeting) was read by exactly one file: the test that gates it. In play a
      // legendary with no authored level was LEVEL 1, 3 health, soak 0 — the Lightless Seraph, measured.
      return present.length ? sheetsForGM(present, { catalog: env.CONTENT.abilities, day: env.time?.day,
        cfg: env.CONTENT.rules?.npcStanding || {}, tierBands: env.CONTENT.rules?.leveling?.tierUnlockBands || null,   // CCODE-1151: their people's crafts, as a fight reaches them
        withYou: new Set((env.character?.company || []).map(c => c?.npcId).filter(Boolean)) }) : "";
    } },
  { key: "rules", slot: "world", changes: "static", heads: ["RECOVERY GUIDE", "WHAT MAKES A QUEST"], builder: "CONTENT.rules", carries: ["world rules", "recovery", "precursor bands"],
    reachedBy: "always", spec: "§7", views: ALL,
    build: (env) => env.CONTENT.rules },
  { key: "recentTurns", slot: "so", changes: "turn", heads: ["THIS SCENE SO FAR"], builder: "app.sceneTurns window", carries: ["scene history"],
    reachedBy: "always", spec: "§11", views: ALL,
    build: (env) => { const rows = scenesSoFar(env.character?.storyBefore, env.sceneTurns, env.recentTurnsWindow ?? 6); return env.app?.namesRead ? rows.map(env.app.namesRead) : rows; } },   // CCODE-796: over a cut, the scene goes on · CCODE-825: with who everybody in it is
  { key: "lastSceneDetail", slot: "so", changes: "scene", heads: ["CHRONICLE"], builder: "gm_registry.lastSceneForGM", carries: ["the closing beat of the scene before, what was done in it, and who was there at the end"],
    reachedBy: "the first beat after a scene has ended, when the player is alone", spec: "CCODE-796 (Aevi's F178)", views: ["turn"],
    build: (env) => (env.sharedScene || env.sceneTurns?.length ? null : lastSceneForGM(env.character)) },
  { key: "timeLabel", slot: "world", changes: "turn", builder: "worldtime.readClock", carries: ["time of day"],
    reachedBy: "always", spec: "§10", views: ALL,
    say: (v, c) => `## CURRENT TIME\n${v}${c.worldCountLabel ? `\nWorld time (the shared count, spoken as the people here count it): ${c.worldCountLabel}` : ""}\n(SNG-191 — TWO CLOCKS, DIFFERENT UNITS. Narrate ONLY from the character's own time above — days, season, time of day. The world count is a shared ORDERING mark that only ever climbs; it is NOT a date and NOT days — different peoples merely name the same count in their own idiom (tolls, revolutions, risings). NEVER convert it to a day-number, never say "World-day N", never state or invent a calendar date. Time the scene causes passes on the character's clock; the world's count moves on its own and the return-tick reports what changed.)`,
    build: (env) => env.time.label },
  { key: "npcRegistryDetail", slot: "people", changes: "turn", builder: "npcs.npcRegistryForGM", carries: ["known people", "bonds", "gender/pronouns"],
    reachedBy: "always", spec: "§13", views: ALL,
    build: (env) => npcRegistryForGM(env.character, { people: env.CONTENT?.npcs || null, locationId: env.character.currentLocationId, sceneNpcNames: (env.sceneState?.npcsPresent || []).map(n => n.name), interiority: env.CONTENT?.npcInteriority, communityId: env.location?.communityId ?? null, rules: env.CONTENT?.rules, saidNo: (n, me) => noForGM(n, me, env.worldDay ?? null) + stayedForGM(env.character, n.id, env.CONTENT?.locations || {}), stands: n => regardForGM(env.character, n) }) }, // SNG-233 §2b: drives fold into the NPC block
  // ✅ ERIK 2026-09-12 ("I can't find the Radiant guy who helped finish the Made Gate... the GM doesn't recall him at all"): Bryn Callowell
  // was minted on d14 (twice) and never entered KNOWN PEOPLE — a minted person is registered only by a `meet`, and the GM saw minted people
  // only at their home place. 14 of Silas's 21 minted people sat in that limbo. This row shows every one of them, everywhere, with the id
  // to meet them by. §174.
  { key: "mintedUnmetDetail", slot: "people", changes: "scene", builder: "gm_registry.mintedUnmetForGM (§174)", carries: ["people minted for this story not yet in the registry", "the stable ids to meet them by"],
    reachedBy: "any beat while a minted person is unregistered", spec: "§174", views: ALL,
    build: (env) => mintedUnmetForGM(env.character) },

  // SNG-167 §2: a LOCATION can start an arc and a PERSON cannot — rule 10 weaves the location's
  // questSeeds and there is no equivalent for anyone you meet. That is backwards: the memorable arcs
  // start with someone, not somewhere. 0 of 47 authored NPCs carry seeds and 45 carry `wants`, so
  // the want is the fallback premise rather than a reason to wait for a content pass.
  { key: "npcSeedDetail", slot: "people", changes: "scene", builder: "npcs.npcQuestSeedBlock (SNG-167 §2)", carries: ["quest seeds carried by the PEOPLE present"],
    reachedBy: "GM offer (rule 10b)", spec: "SNG-167 §2", views: ["turn", "ask"],
    build: (env) => npcQuestSeedBlock(env.character, {
      npcs: env.CONTENT.npcs, locationId: env.character.currentLocationId,
      sceneNpcNames: (env.sceneState?.npcsPresent || []).map(n => n.name)
    }) },

  // SNG-179: the id vocabulary itself. World tier — it is stable for the whole game, so it caches
  // once and costs nothing per turn. ~27 ids and their names.
  { key: "traditionVocab", slot: "world", changes: "static", builder: "CONTENT.traditionIndex ids + names (SNG-179)", carries: ["the valid traditionId enum"],
    reachedBy: "always", spec: "SNG-179", views: ALL,
    build: (env) => {
      const by = env.CONTENT.traditionIndex?.byId || {};
      const rows = Object.values(by).filter(t => t?.traditionId).map(t => `${t.traditionId} = ${t.name || t.traditionId}`);
      return rows.length ? rows.join(" · ") : "";
    } },

  // BATCH-12 §3: who regards you how, across BOTH holder kinds. Without this the GM could describe a
  // people's welcome only from the settlement deed-reputation it already had, so a character the
  // Radiants counted as kin was met by strangers.
  { key: "standingDetail", slot: "people", changes: "scene", builder: "standing.standingForGM", carries: ["people standing", "settlement standing", "bands"],
    reachedBy: "always", spec: "BATCH-12 §3", views: ALL,
    build: (env) => standingForGM(env.character, env.CONTENT.rules, { settlements: [env.location?.communityId].filter(Boolean) }) },

  // SNG-176: every other world block is keyed to where the character is STANDING, which is exactly
  // wrong for memory — a mother's house, a hometown, a grave are the places you are not standing in
  // when you speak of them. This row is keyed to the QUESTION instead, and costs nothing on a turn
  // that names nowhere.
  { key: "recalledDetail", slot: "world", changes: "turn", builder: "places.recallForGM (SNG-176)", carries: ["places the question named, from anywhere in the save"],
    reachedBy: "always (empty unless the player names a known place)", spec: "SNG-176", views: ALL,
    build: (env) => recallForGM(env.character, `${env.playerInput || ""} ${env.exactWords || ""} ${env.asked || ""}`, {   // `asked`: the question put to the GM out of character, which this never saw (CCODE-798)
      locations: env.CONTENT.locations, isKnown: env.app.isPlaceKnown || null
    }) },

  // ⚑ SNG-386 §4.3 — WHICH WAY THE ROAD RUNS, IN AEVI'S FOUR WORDS. Her ruling: hubward means toward the
  // Crossing, which means toward BALANCE; outward means toward a pole, which means toward COMMITMENT — so
  // *"direction in this world carries meaning that north never could"*, and a player who learns "we are
  // going outward" has learned something true about where they are going and not only which way.
  // ⛔ ONLY KNOWN PLACES, through the same predicate the map uses: a bearing to somewhere the character has
  // never heard of would let the GM point confidently at a place they have no business knowing exists.
  { key: "bearingsDetail", slot: "world", changes: "scene", builder: "worldmap.bearingsToKnown (SNG-386 §4.3)", carries: ["which way known places lie", "how many days"],
    reachedBy: "always (empty until the character knows a second placed place)", spec: "SNG-386", views: ALL,
    build: (env) => {
      // ⛔ CCODE-1111 (Aevi's P156, F380): NOBODY IN A TOWN KNEW THE ROADS OUT OF IT. The block gave a direction and the straight-line days, and never said which
      //  places a road goes to: Sol, asked which road out of Wellspring, gave an invented "Pale Reach" a day inland, and the Grief House was "not on any road… nineteen days"
      //  while the map drew the road and the planner said 52.8. A place this one connects to is named first, by road, with the days the roads take now (`daysTo`, the
      //  planner's own way); the rest say no road is known. Still only places the character knows.
      const here = typeof env.location === "string" ? env.CONTENT.locations?.[env.location] : env.location;
      const roads = new Set((Array.isArray(here?.connections) ? here.connections : []).map(c => (typeof c === "string" ? c : c?.id || c?.to)).filter(Boolean));
      const all = bearingsToKnown(env.location, env.CONTENT.locations, { isKnown: env.app.isPlaceKnown || null, limit: 99 });
      const byRoad = all.filter(r => roads.has(r.id)), rest = all.filter(r => !roads.has(r.id)).slice(0, Math.max(0, 8 - byRoad.length));
      if (!byRoad.length && !rest.length) return null;
      // "1 day's walk" / "1.4 days' walk" — the possessive moves with the number, because the GM reads
      // this line out as a sentence and "about 1 days' walk" is a thing no person has ever said.
      const walk = (d) => `${d} ${d === 1 ? "day's" : "days'"} walk`, dayN = (d) => `${d} ${d === 1 ? "day" : "days"}`;
      const roadDays = (id) => { try { const d = Number(env.app.daysTo?.(id)); return Number.isFinite(d) && d > 0 ? Math.round(d * 10) / 10 : null; } catch { return null; } };
      const lines = [
        ...byRoad.map(r => { const d = roadDays(r.id); return `- ${r.name}: ${r.phrase} — by road, ${d != null ? `about ${dayN(d)} as the roads are now` : "how long the road takes isn't known here"}`; }),
        ...rest.map(r => `- ${r.name}: ${r.phrase} — about ${walk(r.days)} straight across, and no road you know of`),
      ];
      return `${byRoad.length ? "Asked which roads leave here, name the ones by road first, with their days: people who live here know them. Make up a place only for somebody who asks after one that isn't here.\n" : ""}${lines.join("\n")}`;
    } },

  // ⚑ R49 — WHAT IS ON THE ROAD. A caravan the world never mentions is a number in a panel; one the GM can
  // ask after is a thread. ⛔ It carries whether anyone is WALKING WITH IT, because that is the difference
  // between losing a share and losing everything (Erik 2026-09-06) and the player should hear it named.
  { key: "caravansDetail", slot: "people", changes: "scene", builder: "caravan.caravansForGM (R49)", carries: ["loads on the road", "who walks with them", "the danger of that road"],
    reachedBy: "sending a load out of a hold (holdingOps caravan)", spec: "R49", views: ALL,
    build: (env) => caravansForGM(env.character, env.CONTENT.locations) },

  // ⛔ THE THREE SCALES OF COMPANY, AND WHERE THIS CHARACTER STANDS ON THEM. Erik: "we need instructions
  // added about what levels of party/band/legion even exist so a player can pursue building them up."
  // ⚑ Every rung is built — `commandSlots`, `canRaiseBand`, `raiseBand`, `legionClash` — and the GM has
  // never been told one of them, so it could not offer a following or name what it would take.
  { key: "commandDetail", slot: "people", changes: "scene", builder: "melee.commandSlots + canRaiseBand (R25/CCODE-272/CCODE-279)", carries: ["the three scales", "where the player stands", "what the next rung costs"],
    reachedBy: "always — it is a fact about the character, and the rung they cannot yet reach is the point", spec: "§23", views: ALL,
    build: (env) => {
      // ⚠️ BOTH HALVES OF THE RULE. `rules.martial` carries `bandAtSlots`/`bandAtHoldings` and `rules.melee`
      // carries `maxNamed`/`levelsPerSlot`/`presenceForSlot`/`renownBandsForSlot` — neither has all six, so
      // reading one bag silently ran `commandSlots` on its DEFAULTS. They happen to match the authored numbers
      // today, which is exactly how this stays invisible until the day somebody tunes one. Same crossing sat in
      // app.js's holdings tab; both now merge. (`meleeCfg()` in app.js is the same merge, by name.)
      const cfg = { ...(env.CONTENT?.rules?.melee || {}), ...(env.CONTENT?.rules?.martial || {}) };
      const lead = commandSlots(env.character, { cfg, renownBand: env.character?.renownBand || null });
      const band = canRaiseBand(env.character, { cfg, renownBand: env.character?.renownBand || null });
      // ⛔ SNG-541: THE GM READS THE ROSTER, NOT A STORED COUNT. This printed `${b.name} (${b.condition}, ${b.count})` — the copy of
      // a derived number, in the one place the GM is told what the player commands, so a band that had lost people still read full.
      // `rosterForGM` derives the head from the contingents and says what each unit is FOR and who of it walks with you.
      const roster = rosterForGM(env.character, { content: env.CONTENT, worldDay: env.worldDay ?? null });
      const lines = [
        `PARTY — you lead ${lead.slots} named ${lead.slots === 1 ? "person" : "people"} into a fight${lead.capped ? " (the most anyone leads for now)" : ""}. ${lead.why}.`,
        `  earned by: ${lead.earned.map(e => e.why).join(" · ") || "nothing yet — level, presence 7+, and renown each add one"}`,
        // ✅ CCODE-510 · ERIK, IN PLAY: "I want players to be able to form and name a band... but just like a
        // legion that can't be wielded yet, it doesn't function until the requirements are met." ⚠️ THIS LINE
        // SAID "NOT YET" AND THE GM BELIEVED IT — correctly, until the ruling moved the gate from the naming to
        // the wielding. Telling the GM the old rule is how a player names their band and nothing happens.
        band.ready
          ? `BAND — they answer: ${band.why}. A band is a following that fights as a unit, not as names.`
          : `BAND — THEY MAY BE NAMED AT ANY TIME and they do not answer yet: ${band.why}. Emit bandOps "raise" the moment the player names their people — the naming always lands and the band stands in their record. They cannot be called, sent or posted until they answer, which opens at 3 command slots OR 2 holdings that are not failing. Narrate the naming in full; do NOT narrate them marching or obeying.`,
      ];
      for (const r of roster) lines.push(`  raised: ${r}`);
      lines.push("LEGION — bands meet bands. What decides it is NUMBERS AND QUALITY, not one hero's roll; a hero bends a battle, and never by more than their rung allows.");
      return lines.join("\n");
    } },

  // ⛔ WHO IS AROUND TODAY — the half of the world the GM has never been shown. `npcsPresent` comes back IN
  // the turn, so it is the GM's own invention; KNOWN PEOPLE is who the player has already met, so a
  // STRANGER CAN NEVER ARRIVE FROM IT; and `generateRequest` is reactive by rule. ⚠️ Measured: 117 authored
  // figures, 110 of whom Silas has never met, because nothing ever offered them.
  // ⚑ OFFERED, NEVER FORCED — and never a quota: when the world genuinely has nobody near, this is empty,
  // which is how a remote moorland post differs from a market town.
  { key: "presenceDetail", slot: "people", changes: "scene", builder: "presence.presenceForGM (SPEC_npc_presence_cadence)", carries: ["who the day could offer", "their tier", "whether the player has met them"],
    reachedBy: "always — it is who is around, and being nobody is an answer too", spec: "SPEC_npc_presence_cadence", views: ["turn"],
    build: (env) => presenceForGM(env.character, env.CONTENT, {
      day: (() => { try { return env.time?.worldDay ?? env.character?.clock?.day ?? 0; } catch { return 0; } })(),
      hereId: env.location?.id || env.character?.currentLocationId || null,
      // ⛔ CCODE-382: the TOWN the day is rolled for — everyone standing in Millbrook today meets the same people
      placeKey: (() => { try { return whereOf({ currentLocationId: env.location?.id || env.character?.currentLocationId }, env.CONTENT?.locations || {})?.settlementId || null; } catch { return null; } })(),
      exclude: (env.sceneState?.npcsPresent || []).map(n => n && (n.id || n.npcId)).filter(Boolean),
      crowd: resolvePresence(env.profile?.presence).mult,   // §6: the player's own dial — how often, never who
      // ⛑ SNG-591 (Erik) — "does the PC help them or do they ask for the PCs help? Does the PC get saved by a
      // higher level NPC?" The rung gap answers it, so the ladder is INJECTED rather than learned: `presence`
      // stays a module about who is near and what they are doing.
      bandOf: (t) => tierRank(t, env.CONTENT?.rules?.powerBands || null),
      myBand: tierRank(tierForArc(env.character?.level || 1, env.CONTENT?.rules?.powerBands || null), env.CONTENT?.rules?.powerBands || null),
    }) },

  // ---- shared by turn + ask + gambit ----
  // SNG-302 — WHAT IT FETCHES HERE. Aevi: "traders are NPCs not shops — the price model exists so the GM has
  // a number to be honest about, not so a UI can render a catalogue." So this hands the GM the numbers for
  // what the player is actually carrying, in the region they are actually in, and lets them say it in
  // character. ⛔ An irreplaceable thing comes through as a REFUSAL, never a big number.
  { key: "worthHereDetail", slot: "world", changes: "scene", builder: "economy.priceLine (SNG-302)", carries: ["what a carried thing fetches here", "why"],
    reachedBy: "carrying anything, anywhere with an economy", spec: "§15", views: ["turn"],
    build: (env) => {
      const economy = env.CONTENT?.rules?.economy;
      const region = env.location?.regionId || env.location?.region || null;
      if (!economy || !region) return null;
      const lines = [];
      for (const it of (env.character?.inventory || []).slice(0, 8)) {
        const l = priceLine(it, region, { economy, effects: env.arcEffects || [] });
        if (l) lines.push(`${it.name}: ${l.text}`);
      }
      return lines.length ? lines.join(" · ") : null;
    } },
  { key: "inventoryDetail", slot: "people", changes: "scene", builder: "inventory.inventoryForGM", carries: ["carried items", "uses"],
    reachedBy: "always", spec: "§12", views: ["turn", "ask", "gambit"],
    // ⛔ SNG-642 §5 (C16): the catalogue rides so an ARTIFACT's `whatItDoes`/`whatItCosts` reach the narrator — a
    // relic whose shape the GM does not know gets narrated as a nice ring.
    build: (env) => inventoryForGM(env.character, { items: env.CONTENT.items }) },
  { key: "sceneState", slot: "world", changes: "turn", heads: ["CURRENT SCENE STATE"], builder: "app scene state", carries: ["who/what is present now"],
    reachedBy: "always", spec: "§11", views: ["turn", "ask", "gambit"],
    build: (env) => env.sceneState },
  // SNG-358: what the character HOLDS — a narrator that does not know about the post cannot write the
  // messenger from it. The block is the reader that stops holdings.js being a writer with no reader.
  { key: "holdingsDetail", slot: "people", changes: "scene", builder: "holdings.holdingsForGM", carries: ["holdings", "steward", "condition"],
    reachedBy: "always", spec: "SNG-358", views: ["turn", "ask"],
    // ⛔ SNG-356 presence 20 — the obligation clause inverts, so the GM must be handed the live effects.
    build: (env) => holdingsForGM(env.character,
      env.CONTENT?.rules?.subAttributeLadder ? milestoneEffects(env.CONTENT.rules.subAttributeLadder, env.character).live : null,
      // SPEC_holding_attributes: the join — the narrator knows when you are standing in a place you hold
      { hereId: env.location?.id || env.character?.currentLocationId || null, nameOf: (id) => env.character?.npcRegistry?.[id]?.name || env.CONTENT?.npcs?.[id]?.name || id,
        cfg: env.CONTENT?.rules?.economy?.holdStore || null, items: env.CONTENT?.items || null,
        sayArmory: (h) => armorySaid(h, armoryTable(env.CONTENT?.rules?.economy?.armory || null))
          + workSaid(h, { nameOf: (id) => (/^unit:/.test(String(id)) ? `the hands of ${(env.character?.bands || []).find(b => b && String(id).startsWith(`unit:${b.id}:`))?.name || "a band"}`
            : (env.character?.npcRegistry?.[id]?.name || env.CONTENT?.npcs?.[id]?.name || id)) }) }) },   // ⛔ CCODE-429: and each hold's room · CCODE-444: its vault · CCODE-445: its armory
  // ✅ SNG-663 §2c — THE ARCH, WHERE THERE IS ONE. A GM narrating at one of the Lattice's twenty-six should know that
  // nobody has ever claimed it, and whether that is still true. ⚠️ A MADE gate is named as made: the whole exemption is
  // that it was permitted, and a GM that did not know would invent the wrong awe about it.
  { key: "archDetail", slot: "world", changes: "scene", builder: "gatehold.holderOfGate + isLatticeGate", carries: ["whose arch this is", "the made/inherited difference"],
    reachedBy: "at a waygate", spec: "SNG-663 §2c", views: ["turn", "ask"],
    build: (env) => {
      const id = env.character?.currentLocationId || null;
      const loc = env.location || env.CONTENT?.locations?.[id] || env.character?.generated?.location?.[id] || null;
      if (!loc || !(loc.waygate || loc.networkCapable)) return null;
      const name = loc.name || id;
      if (!isLatticeGate(loc)) return `THE ARCH — ${name}'s gate was MADE, not inherited. It was permitted; it is nobody's to resent and nothing comes through it for whoever holds it.`;
      const held = holderOfGate(id, { character: env.character, powers: env.CONTENT?.powers || [] });
      const total = latticeGates(env.CONTENT?.locations || {}).length;
      if (!held) return `THE ARCH — ${name} is one of the ${total} the Lattice laid, and it has never been claimed. Whether it opens is the apparatus's business, not anyone's.`;
      return held.kind === "you"
        ? `THE ARCH — ${name} is one of the ${total} the Lattice laid, and YOU hold it. Nobody had done that in living memory. Every power that knows of you thinks less of you for it, and the gate itself has begun to answer.`
        : `THE ARCH — ${name} is one of the ${total} the Lattice laid, and ${held.name || held.id} holds it. Nobody had done that in living memory.`;
    } },
  // ⛔ CCODE-441 — THE PURSE AND THE MONEY OF THE PLACE. The GM was never shown the purse, so it could not be honest about a price or
  // know what the character could pay; and it had no op to move money. Both halves arrive together (exchangeOps in the contract).
  { key: "moneyDetail", slot: "people", changes: "scene", builder: "purse.purseLine + money.moneyLine", carries: ["purse", "the money of the place"],
    reachedBy: "always", spec: "CCODE-441", views: ["turn", "ask"],
    build: (env) => {
      const purse = env.character?.purse;
      if (!purse) return null;
      const rid = env.location?.regionId || env.CONTENT?.locations?.[env.character?.currentLocationId]?.regionId || null;
      return `MONEY — the purse holds: ${purseLine(purse, { regionId: rid })}. ${moneyLine(rid, env.CONTENT?.rules?.economy || null)} Money moves only through exchangeOps.${worthOf(purse, env.CONTENT?.rules?.economy || null).totalInCrystal > 0 ? "" : " ⛔ THE PURSE IS EMPTY: nothing can be paid for with it this turn. Whoever agrees to work, guard, guide or sell to this character knows that or finds it out: they say no, or they wait for their money and it is a debt (debtOps record, this turn)."}`;
    } },
  // ✅ Q5-B (SPEC_debts_and_reception): what the character OWES, and who remembers it.
  { key: "debtsDetail", slot: "people", changes: "scene", builder: "holdings.debtsForGM + debtRefusalAt (§177)", carries: ["debts", "heldBy", "escalation", "the refusal HERE"],
    reachedBy: "always", spec: "SPEC_debts_and_reception", views: ["turn", "ask"],
    build: (env) => {
      const nameOf = (id) => env.character?.npcRegistry?.[id]?.name || env.CONTENT?.npcs?.[id]?.name || id;
      const rows = debtsForGM(env.character, { nameOf });
      // ✅ §177 (Aevi 2026-09-11): debtRefusalAt said "The GM block reads it" and nothing did. An escalation-2 debt held by one of THIS
      // community's people refuses the character here — no trade, hire or shelter, narrated at every door — until it is settled.
      const here = debtRefusalAt(env.character, env.location?.communityId ?? null);
      const refusal = here ? `⛔ REFUSED HERE: ${env.location?.name || "this place"} will not trade with, hire or shelter ${env.character?.name || "the character"} — ${nameOf(here.holder)} holds the debt (${here.why}). Narrate the refusal at every door until it is settled; never a welcome.` : null;
      // ✅ SNG-679 R3: and the one sent about damage the character did has ARRIVED — a reckoning, played as a scene
      const reck = reckoningsForGM(env.character, { content: env.CONTENT }).join("\n");
      return [rows, refusal, reck].filter(Boolean).join("\n") || null;
    } },
  // ✅ R45c (2026-09-05): what OTHER PEOPLE carry of yours — a lent blade is a fact the narrator must hold, or the next
  // scene hands it back to a character who never had it.
  { key: "carriedDetail", slot: "people", changes: "scene", builder: "npcs.carriedForGM", carries: ["inventory", "lentBy"],
    reachedBy: "always", spec: "R45c", views: ["turn", "ask"],
    build: (env) => carriedForGM(env.character) },
  { key: "abilityLawDetail", slot: "people", changes: "scene", builder: "progression.abilitiesForGM", carries: ["abilities", "ranks", "energy", "harmRung"],
    reachedBy: "always", spec: "§7", views: ["turn", "ask", "gambit"],
    build: (env) => abilitiesForGM(env.character, env.app.fullCatalog(), env.CONTENT.branchForks, env.CONTENT.rules) },

  // ---- shared by turn + ask + quest ----
  { key: "questsDetail", slot: "so", changes: "turn", builder: "quests.questsForGM", carries: ["quest log"],
    reachedBy: "quest log screen", spec: "§14", views: ["turn", "ask", "quest"],
    build: (env) => questsForGM(env.character, env.CONTENT.quests, env.CONTENT.locations ? { locations: env.CONTENT.locations, far: env.app?.daysTo } : null) },
  { key: "structuredQuestsDetail", slot: "so", changes: "turn", builder: "quests.structuredQuestsForGM + ownStoryClosedForGM (CCODE-980)", carries: ["active structured quests", "stages", "personalArc once taken", "their own story's close, once an ending closed it"],
    reachedBy: "quest log 'Take it on'", spec: "§14", views: ["turn", "ask", "quest"],
    build: (env) => [structuredQuestsForGM(env.character, { npcs: env.CONTENT.npcs, defs: env.CONTENT.quests, arcs: env.CONTENT.greaterArcs, stageOf: (arcId) => arcStageNow(env.CONTENT, env.character, arcId),
      locations: env.CONTENT.locations || null, far: env.app?.daysTo }), ownStoryClosedForGM(env.character), env.app?.questsOthers?.() || null].filter(Boolean).join("\n") || null },   // CCODE-837: where each one is, and how far off · CCODE-980: a closed story
  // SNG-203 tier-2: the character's live tradition arc (finding→proving→ultimate), gated on teacher standing.
  { key: "traditionArcDetail", slot: "so", changes: "scene", builder: "quests.traditionArcForGM", carries: ["tradition arc beat", "teacher", "the beat's quest", "capstone-is-a-scene"],
    reachedBy: "always (a practiced tradition with an authored arc)", spec: "SNG-203 §4", views: ["turn", "ask", "quest"],
    build: (env) => traditionArcForGM(env.character, env.CONTENT) },
  // SNG-203 tier-6: offerable NPC errands whose giver the character already knows (in the registry).
  { key: "npcErrandsDetail", slot: "so", changes: "scene", builder: "quests.npcQuestsForGM", carries: ["offerable errands", "giver want/task/reward"],
    reachedBy: "always (a known errand-giver)", spec: "SNG-203 §5", views: ["turn", "ask"],
    build: (env) => npcQuestsForGM(env.character, env.CONTENT, { knownGivers: errandsHere(env) }) },   // CCODE-1169: an errand is asked by somebody who is here, or lives here and is known; never by everybody ever met
  { key: "codexDetail", slot: "so", changes: "turn", builder: "codex.codexForGM", carries: ["codex topics", "known facts"],
    reachedBy: "codex screen", spec: "§13", views: ["turn", "ask", "quest"],
    build: (env) => codexForGM(env.character, { playerInput: env.playerInput || env.exactWords || "", locationId: env.character.currentLocationId, questTitles: env.focusQuest ? [env.focusQuest.title] : (env.character.quests || []).filter(q => q.status === "active").map(q => q.title) }) },

  // ---- shared by turn + ask ----
  { key: "companionsDetail", slot: "people", changes: "scene", builder: "companions.companionsForGM", carries: ["companion capabilities"],
    reachedBy: "company section", spec: "§13", views: ["turn", "ask"],
    build: (env) => companionsForGM(activeCompanions(env.character, env.CONTENT.companions), env.character, env.CONTENT.rules) },
  { key: "placeMemoryDetail", slot: "so", changes: "turn", builder: "places.placeMemoryForGM", carries: ["what happened here before"],
    reachedBy: "always", spec: "§9", views: ["turn", "ask"],
    // SNG-555: the ROOM rides in with the place's history. `currentLocationId` names the parent by design, so
    // without this the prompt listed every interior known here and named none of them as the one they are IN.
    build: (env) => placeMemoryForGM(env.character, env.character.currentLocationId, { standingIn: env.sceneSubPlace || null }) },
  // ⛑ SNG-556: the age gate needs ages. Nobody had one (0 of 53 across two live saves), so the prompt asks for the
  // few who are nearby rather than guessing from prose — which is how a minor got written as a romance prospect.
  { key: "agesMissingDetail", slot: "people", changes: "scene", builder: "npcs.agesMissingForGM", carries: ["known people with no recorded age"],
    reachedBy: "always", spec: "§556", views: ["turn", "ask"],
    build: (env) => agesMissingForGM(env.character, { sceneNpcNames: (env.sceneState?.npcsPresent || []).map(n => n?.name).filter(Boolean) }) },
  { key: "newsDetail", slot: "world", changes: "scene", builder: "worldtick.newsForGM", carries: ["world-tick news"],
    reachedBy: "always", spec: "§19", views: ["turn", "ask"],
    build: (env) => newsForGM(env.character, { locations: env.CONTENT?.locations || null, present: (env.sceneState?.npcsPresent || []).map(n => n?.name).filter(Boolean) }) },   // CCODE-367: near news marked, and kept
  // SNG-203 §3: the shared, public state of the valley's greater arcs (truth sealed) — so the GM weaves the moving world.
  // ⛔ SNG-448 — THE VEIL, AS THE WORLD KNOWS IT. Registered 08-15, loaded by nothing until 09-08, while the Void
  // work was authored against it. The four-cell table is the whole mechanic ("the act does not determine the
  // effect — the TARGET does"), and the character's own tradition's relation to the divide is the line that
  // stops the narrator inventing one. ASK view only — a question about the Veil deserves the fact; a turn does not
  // need a cosmology paragraph it did not ask for (the waygate ruling, one seam over).
  { key: "veilDetail", slot: "world", changes: "scene", builder: "CONTENT.theVeil (SNG-448)", carries: ["the four-cell table", "this tradition's relation to the Veil", "what a nexus is"],
    reachedBy: "any question about the Veil, nexuses, the other side", spec: "SNG-448 / R40", views: ["ask"],
    build: (env) => {
      const v = env.CONTENT?.theVeil; if (!v) return null;
      const t = v.theTable || {};
      const cells = ["make_lattice", "make_nexus", "unmake_lattice", "unmake_nexus"].filter(k => t[k]).map(k => `${k.replace("_", " ")} → ${t[k]}`);
      const trad = env.character?.nativeTradition || env.character?.tradition || null;
      // ⚠️ `byTradition` IS KEYED BY DOMAIN (Light · Dark · Building …), not by tradition id — the index the engine already
      // owns maps one to the other. A name match on the id found nothing, which would have LOOKED wired.
      const dom = trad ? env.CONTENT?.traditionIndex?.domainOfTrad?.[trad] : null;
      const mine = dom && v.byTradition ? Object.entries(v.byTradition).find(([k]) => String(k).toLowerCase() === String(dom).toLowerCase()) : null;
      const effect = (k) => (Array.isArray(v.veilEffect?.[k]) ? v.veilEffect[k].map(e => e.what).filter(Boolean).join(", ") : "");
      return `THE VEIL — what the character already knows (answer from this; never invent past it): ${smartClamp(String(v.whatItIs || "").replace(/\s+/g, " "), 220)}`
        + (cells.length ? ` The table: ${cells.join("; ")}.` : "")
        + (effect("strengthens") ? ` Strengthens it: ${effect("strengthens")}.` : "") + (effect("thins") ? ` Thins it: ${effect("thins")}.` : "")
        + (mine ? ` Their own domain (${mine[0]}): ${smartClamp(String(mine[1]).replace(/\s+/g, " "), 160)}` : "")
        + ` A Veil nexus is a DOOR somebody built, not a thin patch.`;
    } },
  { key: "worldArcsDetail", slot: "world", changes: "scene", builder: "worldtick.worldArcsForGM", carries: ["greater arcs' public stage", "what has moved on the shared clock"],
    reachedBy: "always", spec: "SNG-203 §3", views: ["turn", "ask"],
    build: (env) => worldArcsForGM(env.CONTENT, env.character) },
  // SNG-208 wiring: the great figures the character can PURSUE — legendary teachers of a craft they practice, and near-by wants to aid/oppose.
  { key: "legendsPursuableDetail", slot: "people", changes: "scene", builder: "legends.legendsForGM (SNG-208)", carries: ["legendary teachers to seek", "great figures' wants as quest hooks"],
    reachedBy: "always (a practiced tradition or a legend at hand)", spec: "SNG-208 wiring", views: ["turn", "ask"],
    build: (env) => legendsForGM(env.character, env.CONTENT, {
      practiced: practicedTraditions(env.character, env.CONTENT),
      deadIds: new Set(Object.entries(env.character?.worldState?.epicStatus || {}).filter(([, s]) => s?.status === "dead").map(([id]) => id))
    }) },
  // SNG-204: the open WAKES — resolved consequences waiting to become the next thread; the GM weaves them out.
  { key: "wakesDetail", slot: "world", changes: "scene", builder: "wake.wakesForGM (SNG-204)", carries: ["open wakes", "the pressure each pushes", "the next thread to weave"],
    reachedBy: "always (a significant outcome recently resolved)", spec: "SNG-204 §OQ1", views: ["turn", "ask"],
    build: (env) => wakesForGM(env.character, env.CONTENT) },
  // SNG-209 §1: the reachable DEAD — figures in the death state at a depth the roads back still reach. A killed
  // figure is a latent hook, not a void; the GM narrates them so death reads as a hard wall, never a delete.
  // SNG-273: an advanced arc is felt in how PEOPLE are, not only in what things cost. Prose, not a number —
  // the GM reads it as the mood of the room rather than a modifier.
  { key: "arcMoodDetail", slot: "world", changes: "scene", heads: ["HOW PEOPLE ARE CARRYING"], builder: "arceffects.npcMoodLines (SNG-273)", carries: ["how people are carrying themselves", "why"],
    reachedBy: "a greater arc at a stage that changes mood", spec: "§25.3", views: ["turn"],
    build: (env) => (env.arcMoods?.length ? env.arcMoods : null) },
  { key: "reachableDeadDetail", slot: "people", changes: "scene", heads: ["THE DEAD WHO ARE NOT GONE"], builder: "death.reachableDeadForGM (SNG-209)", carries: ["the dead still within reach", "how deep each has sunk (the wall)"],
    reachedBy: "always (a figure has died and is not yet sealed)", spec: "SNG-209 §1", views: ["turn", "ask"],
    build: (env) => reachableDeadForGM(env.character, env.CONTENT, env.character?.worldState?.lastTickWorldDay ?? null) },

  // §48 — ⛔ THE OTHER KIND OF NOT-GONE. The row above is the dead who can be reached; this one is the dead
  // who are already standing up, and the two are different narrative objects: one is a rescue and one is in
  // the room with you. ⚠️ IT CARRIES WHAT THE GM KNOWS AND WHAT THE PLAYER CAN PERCEIVE SEPARATELY, because
  // §6's whole last line is that a warden cannot tell a cocoon further along from a person who never left.
  // ⛑ THE DAY COMES FROM THE SAME PLACE THE ROW ABOVE TAKES IT. §232 once caught a row of mine reading
  // `env.day`, which does not exist — a registry row with a wrong env path is a block that silently never
  // fills, so it takes the neighbour's path verbatim rather than one that merely looks right.
  { key: "undeadDetail", slot: "people", changes: "scene", heads: ["THE UNDEAD HERE", "THE ROAD BACK HAS CLOSED"], builder: "undeath.undeadForGM (§48)",
    carries: ["who in the room is not alive", "how worn each cocoon is", "what Wither would leave", "whose road back has closed and who could be made to continue"],
    reachedBy: "a figure carries an undeath record, or a dead figure has been reached for before", spec: "SYSTEM_SPEC §48", views: ["turn", "ask"],
    build: (env) => undeadForGM(env.character, env.CONTENT, env.character?.worldState?.lastTickWorldDay ?? null, env.CONTENT?.rules || {}) },

  // SNG-310 — ⚠️ SOMEBODY IS OUT TO GET YOU, AND THE GM HAS TO KNOW OR IT NEVER HAPPENS. Erik: "yes the
  // player can be struck, but that event is a GM narrated encounter. The fact that someone is out to get you
  // triggers it though." The world engine MARKS and never resolves; this is the seam where the mark becomes
  // something a scene can be made of. Without this entry the whole mechanic is a field nobody reads — the
  // PromisedButUnread family aimed at the sharpest consequence in the game.
  { key: "threatToPlayer", slot: "people", changes: "scene", heads: ["SOMEONE HAS BEEN SENT"], builder: "worldtick.threatToPlayer (SNG-310)",
    carries: ["that someone has been sent for the player", "who, WHEN THEY DECLARED IT", "how many have not"],
    reachedBy: "the offscreen world chose the player as a strike target while they held a contested front",
    spec: "SNG-310", views: ["turn", "ask"],
    build: (env) => threatToPlayer(env.character?.worldState, env.CONTENT || {}) },   // SNG-598: the scenes, with their arcs by name

  // SNG-311 — ⛔ AND WHO IS STANDING OVER THEM. The symmetric half of SNG-310: a marked FIGURE has always
  // been able to draw a guard, and the player was the one marked party nobody could stand over. Same rule as
  // retrieval — somebody who shares the care comes — and the same cost: a front they are not pushing.
  { key: "guardiansDetail", slot: "people", changes: "scene", heads: ["SOMEONE IS STANDING", "NOBODY IS STANDING"], builder: "worldtick.guardiansFor (SNG-311)",
    carries: ["who has put themselves between the player and what is coming", "what they share with the player", "what it is costing them"],
    reachedBy: "the player is marked for a strike and someone alive shares the care it is about",
    spec: "SNG-311", views: ["turn", "ask"],
    build: (env) => guardiansFor(env.character?.worldState, worldRoster(env.character?.worldState || {}, env.CONTENT || {}),
                                 env.character?.worldState?.lastTickWorldDay ?? 0,
                                 env.CONTENT?.rules?.arcResponse || {}) },

  // ---- turn-only: pass-throughs from runGM's own parameters ----
  { key: "resolution", slot: "rolled", changes: "turn", builder: "runGM param (resolve.resolveAction)", carries: ["this action's mechanical outcome"],
    reachedBy: "action choice", spec: "§8", views: ["turn"],
    say: v => resolutionForGM(v),
    build: (env) => env.resolution },
  { key: "playerInput", slot: "words", changes: "turn", builder: "runGM param", carries: ["the player's words/synthetic beat"],
    reachedBy: "input box", spec: "§11", views: ["turn"],
    say: v => `## PLAYER SAYS\n${v}`,
    build: (env) => env.playerInput },
  { key: "exactWords", slot: "words", changes: "turn", builder: "runGM param", carries: ["the player's literal input"],
    reachedBy: "input box", spec: "§11", views: ["turn"],
    say: v => `## PLAYER'S EXACT WORDS (honor these specifics in the narration — the resolution says whether it worked; these say what was actually attempted, who to address, what to watch, how to act)\n${v}`,
    build: (env) => env.exactWords },
  { key: "travelDirective", slot: "rolled", changes: "turn", builder: "app.buildTravelDirective", carries: ["MUST-emit moveTo + reachable places"],
    reachedBy: "travel intent", spec: "§9", views: ["turn"],
    say: v => `## TRAVEL THIS TURN (SNG-122 — the player is MOVING to another place)\n${v}`,
    build: (env) => env.travelDirective },
  { key: "itemAdvance", slot: "rolled", changes: "turn", builder: "evolution stage advance (runGM param)", carries: ["an item just woke a stage"],
    reachedBy: "item use", spec: "§12", views: ["turn"],
    say: v => `## AN ITEM WAKES (narrate this shift into the scene — a real, felt change in the object)\n${v}`,
    build: (env) => (env.itemAdvance || []).map(a => `${a.itemName} has woken to Stage ${a.stage} "${a.stageName}": ${a.narrationHints}${a.grant ? ` (${a.grant})` : ""}`).join("; ") || null },

  // ---- turn-only: one-shot ephemera (consumed by runGM BEFORE assembly) ----
  { key: "encounterWeaveDetail", slot: "rolled", changes: "turn", builder: "app pendingWeave (SNG-075)", carries: ["an encounter to weave into THIS beat"],
    reachedBy: "narrative-time roll", spec: "§15", views: ["turn"],
    build: (env) => env.ephemera?.encounterWeaveDetail ?? null },
  { key: "encounterOfferDetail", slot: "rolled", changes: "turn", builder: "app pendingEncounterOffer (SNG-236 fix A)", carries: ["a STRUCTURED encounter the roll turned up — the GM MUST present it THIS beat as a framed encounterId choice (hard, not the soft rule-18 offer)"],
    reachedBy: "the narrative-time roll picking a STRUCTURED (duel/challenge) entry — the engine decides, the model no longer judges 'when the fiction invites it' (the Silas fix)", spec: "SNG-236", views: ["turn"],
    build: (env) => env.ephemera?.encounterOfferDetail ?? null },
  { key: "fightFramingDetail", slot: "rolled", changes: "turn", builder: "app pendingFightFraming (SNG-246 Fix A, fallback b)", carries: ["the player COMMITTED a killing blow the engine could not attribute to a named person — the GM MUST frame it as a bounded fight and emit newEncounter for whoever it already narrated"],
    reachedBy: "a confirmed harm-rung intent with NO active encounter AND no target resolvable from the choice (harmTargetFor returned null). When the target DOES resolve, the engine mints and enters the duel itself and this never fires — the directive is only for the case where inventing a person would be the alternative", spec: "SNG-246 Fix A", views: ["turn"],
    build: (env) => env.ephemera?.fightFramingDetail ?? null },
  { key: "abilityGrantDetail", slot: "rolled", changes: "turn", builder: "app abilityGrantDetail (live finding 2026-08-01)", carries: ["a craft was TAUGHT TO COMPLETION this beat — the GM MUST emit newAbility, with a `functions` array from the closed verb vocabulary"],
    reachedBy: "the player's own input carrying BOTH a teaching word and a completion word (narrow on purpose — mid-lesson must not fire). Found by the live GM suite: newAbility never fired, on a meta-instruction OR a clean in-fiction beat, because it had no hard directive anywhere — a SOFT rule against 114 MUSTs, exactly where itemUpdates was before SNG-251 §2a. Without it, sanitizeNewAbility (and its functions fix) effectively never runs in play", spec: "SNG-251 §2a pattern", views: ["turn"],
    build: (env) => env.ephemera?.abilityGrantDetail ?? null },
  { key: "stageRevealDetail", slot: "rolled", changes: "turn", builder: "app pendingStageReveal (SNG-239)", carries: ["a quest stage's EARNED reveal (change) the GM MUST state PLAINLY this beat — the earned truth paid out, not withheld"],
    reachedBy: "a stageOp completing a stage last beat — the engine knows the reveal is EARNED and hands it hard, so the QUEST CLARITY rule isn't left soft under the 114-MUST load (the SNG-237 lesson)", spec: "SNG-239", views: ["turn"],
    build: (env) => env.ephemera?.stageRevealDetail ?? null },
  { key: "itemEvolveDetail", slot: "rolled", changes: "turn", builder: "app itemEvolveDetail (SNG-251 §2a)", carries: ["the player did real WORK on an item they HOLD, in their own words — the GM MUST emit itemUpdates this turn (prose + imagePrompt + explicit `grants` when the fiction earned power), and deriveItem if the work split it"],
    reachedBy: "the player's own input naming a carried item AND a verb of MAKING (bind/seat/reforge/inscribe/temper/seal/split…). Deliberately narrow: this is a HARD directive and a false positive spends one on an ordinary turn. Erik bound rune-threads into a spear and the GM never fired the op — itemUpdates is one of 114 MUSTs and drops under saturation (the SNG-237/246 class), so the ENGINE decides the beat happened rather than hoping the model remembers", spec: "SNG-251 §2a", views: ["turn"],
    build: (env) => env.ephemera?.itemEvolveDetail ?? null },
  { key: "worldPressureDetail", slot: "rolled", changes: "turn", builder: "app pendingPressure (SNG-080) · pressure.nextInvitation (CCODE-410)", carries: ["quiet-turn world push", "an invitation bound to this character, brought in person by its giver — once (CCODE-410)"],
    reachedBy: "always (paced) — or an invitation waiting in the queue with room this beat (pacing.roomForAnInvitation)", spec: "§19", views: ["turn"],
    build: (env) => env.ephemera?.worldPressureDetail ?? null },
  { key: "plotPushDetail", slot: "rolled", changes: "turn", builder: "plotboard.pickPush + pushLine (CCODE-992)", carries: ["one push when the story has circled four beats with nothing on the board moving"],
    reachedBy: "four beats in one place with the same people, nothing on the board moving, no fight live, and no push on the beat before", spec: "§33.2", views: ["turn"],
    build: (env) => env.ephemera?.plotPushDetail ?? null },
  { key: "finishDetail", slot: "rolled", changes: "turn", builder: "finish.finishSlot (CCODE-995)", carries: ["a finish waiting to be landed: what closed by the character's own hand, its size, what it took and paid, and that the choices after it open what's next"],
    reachedBy: "a quest seen through, an ending taken, somebody on record beaten, a promise of theirs kept or a debt paid off, until a telling has carried it", spec: "§33.3, §33.7", views: ["turn"],
    build: (env) => env.ephemera?.finishDetail ?? null },
  { key: "emergencyDetail", slot: "rolled", changes: "turn", builder: "emergency.emergencySlot (CCODE-996)", carries: ["an emergency open: what is being done, by whom, what is at stake, how many turns are left, and that every choice answers it"],
    reachedBy: "a strike told as a fight, or the storyteller's emergencyOps open, until the fight it opened ends, the storyteller says it's over, or the clock runs out", spec: "§33.3, §33.6 issue 5", views: ["turn"],
    build: (env) => env.ephemera?.emergencyDetail ?? null },
  { key: "offerDetail", slot: "telling", changes: "turn", builder: "pacing.roomForAnOffer + npcs.npcFearsForGM (SNG-194 §4b)", carries: ["a room-computed invitation to introduce ONE unprompted thing this beat, with present people's FEARS as material"],
    reachedBy: "the ENGINE finding room this beat (a lull or arrival, no encounter/gambit/intent grip, off cooldown) — the model never judges it", spec: "SNG-194", views: ["turn"],
    build: (env) => env.ephemera?.offerDetail ?? null },
  { key: "teacherOfferDetail", slot: "rolled", changes: "turn", builder: "pacing.roomForATeacherOffer + company.teacherOfferReady (SNG-195 G2)", carries: ["a present teacher's reachable next step, engine-gated to fire as initiative — the fix for teachers that teach nothing"],
    reachedBy: "the ENGINE finding a present teacher with a reachable next step + room this beat (not the same beat as the general offer) — the model no longer judges 'when the moment fits'", spec: "SNG-195 G2", views: ["turn"],
    build: (env) => env.ephemera?.teacherOfferDetail ?? null },
  { key: "substrateDetail", slot: "world", changes: "turn",   /* CCODE-923: it came and went mid-scene and rewrote the whole cached world with it */ builder: "app pendingSubstrateNote (SNG-090)", carries: ["lattice density here"],
    reachedBy: "always (location)", spec: "§6", views: ["turn"],
    build: (env) => env.ephemera?.substrateDetail ?? null },
  // CCODE-798 (Erik: "the Canon keeper needs to list the appropriate truths that are relevant. That package comes back like the others and gets synthesized"). On a turn it is the keeper's, asked beside
  // the minds. A question to the GM names what it is about, so there code picks, and it costs no call.
  { key: "truthsDetail", slot: "so", changes: "turn", builder: "truth.askKeeper → truthsForGM (app.js); on Ask GM, truth.pickTruths", carries: ["the few things already so that bear on this moment, out of everything the save holds", "a fact still written down as so that a later one shows is over"],
    reachedBy: "a turn: developer play, unless it is switched off (Machine, Model & cost). Ask GM: always, when the question's own words reach something", spec: "CCODE-798 (Aevi's architecture §12)", views: ["turn", "ask"],
    say: v => `## WHAT IS ALREADY SO, AND BEARS ON THIS (out of the whole record)\n${v}`,
    build: (env) => env.ephemera?.truthsDetail ?? (env.asked ? truthsForGM(pickTruths(env.character, { words: env.asked, locationId: env.character?.currentLocationId, placeName: id => env.CONTENT?.locations?.[id]?.name || id }), { secrets: false }) : null) },
  { key: "choiceWaysDetail", slot: "telling", changes: "turn", builder: "choosing.waysOfThinking → waysForGM", carries: ["what the character is best and worst at", "the crafts most likely to land here", "what their days are made of and what moves them", "what they have no craft for", "who is beside them and could have an idea"],
    reachedBy: "always, outside a fight on the panel", spec: "CCODE-803 (Aevi's architecture §14)", views: ["turn"],
    say: v => `## HOW THEY THINK (the choices are theirs: what this character would think of here)\n${v}`,
    build: (env) => env.app.activeEnc?.()?.state?.mode === "skill_battle" || isCommanded(env.character) /* under a command the list isn't theirs, nor an idea of somebody beside them */ ? null : waysForGM(env.app.choiceWays?.() || null) },
  // ⛔ CCODE-806 (Aevi's F194): the button gave Quill's words, and the telling had her say something else. They were said, so the telling goes on from them.
  { key: "ideaDetail", slot: "words", changes: "turn", builder: "the choice the player took, when it was somebody else's idea", carries: ["whose idea the act was, and the words it was put in on the button"],
    reachedBy: "a choice offered as a companion's idea", spec: "CCODE-806 (Aevi's F194)", views: ["turn"],
    say: v => `## WHOSE IDEA THIS WAS\n${v.name}'s.${v.says ? ` The player has read on the button how ${v.name} put it: “${v.says}” That has been said. Go on from it, and let what ${v.name} says now agree with it.` : ""} Give ${v.name} a part in how it goes.`,
    build: (env) => (env.resolution?.action?.idea?.name ? env.resolution.action.idea : null) },
  { key: "moneyToldDetail", slot: "rolled", changes: "turn", builder: "telling.moneyToldForGM", carries: ["the sum the player's act hands over, with the op that moves it", "a sum the last telling moved and the purse did not"],
    reachedBy: "an act that names a sum of money, or the beat after one that was told and not written", spec: "CCODE-809 (Aevi's F202)", views: ["turn"],
    say: v => `## MONEY CHANGES HANDS ONLY IN THE OPS (HARD)\n${v}`,
    build: (env) => moneyToldForGM({ act: env.exactWords || env.resolution?.action?.label || env.playerInput || "", last: env.character?._moneyTold || null, people: [...(env.sceneState?.npcsPresent || []), ...Object.values(env.character?.npcRegistry || {})] }) },
  { key: "workDetail", slot: "rolled", changes: "turn", builder: "work.workForGM + work.workToldForGM", carries: ["work agreed and not done: who pays, for what, how much, when", "work done and not paid: who owes it, since when", "a yes to paid work that is on no record"],
    reachedBy: "a workOps agree, or the beat after a yes to paid work nobody recorded", spec: "CCODE-1161 (Q75, the one list §15 (a))", views: ["turn"],
    say: v => `## PAID WORK (HARD)\n${v}`,
    build: (env) => [workForGM(env.character, { beat: Number(env.character?.actionCount) || 0, price: env.app?.priceSaid1160 || undefined }), workToldForGM(env.character?._workTold)].filter(Boolean).join("\n\n") || null },
  { key: "questDoorsDetail", slot: "rolled", changes: "turn", builder: "questdoors.doorsToTell + doorsForGM", carries: ["the written quests somebody or something here opens, two at most, or has only heard of"],
    reachedBy: "somebody, a place or a thing with a quest of its own, by; told less often the longer it is left", spec: "CCODE-1169 (the one list §12)", views: ["turn"],
    say: v => `## SOMETHING HERE OPENS A QUEST (HARD)\n${v}`,
    build: (env) => env.app?.questDoorsNow?.() ?? null },
  { key: "approachDetail", slot: "rolled", changes: "turn", builder: "trade.approachForGM + trade.servedForGM", carries: ["somebody coming to them with paid work that fits their trade: who, how big, what it pays", "a service done last beat with nothing said of pay"],
    reachedBy: "a settled place, a day and a dozen beats after the last, with nothing else going on", spec: "CCODE-1162 (Q75, the one list §15 (c), (e))", views: ["turn"],
    say: v => `## SOMEBODY HAS WORK FOR THEM (HARD)\n${v}`,
    build: (env) => [approachForGM(env.character, { price: env.app?.askingPrice1162 || undefined, placeName: (typeof env.location === "string" ? env.CONTENT?.locations?.[env.location] : env.location)?.name || null }), servedForGM(env.character?._served, env.character?.name)].filter(Boolean).join("\n\n") || null },
  { key: "framesUsedDetail", slot: "telling", changes: "turn", builder: "telling.framesForGM", carries: ["the comparisons the last few tellings keep making, so this one doesn't"],
    reachedBy: "the same frame of comparison in two of the last four tellings (or every one of them, for the plain ones)", spec: "CCODE-809 (Aevi's F203)", views: ["turn"],
    say: v => `## ALREADY SAID THAT WAY\n${v}`,
    build: (env) => { const told = (env.sceneTurns || []).map(t => t?.narration).filter(Boolean); return [framesForGM(told), saidAgainForGM(told)].filter(Boolean).join("\n") || null; } },
  { key: "mindHeldDetail", slot: "rolled", changes: "turn", builder: "mindheld.mindsAtTurnStart → mindsHeldForGM (app.js)", carries: ["that the character is muddled, swayed or commanded: by whom, with what words, and how this turn's roll against it went", "the same for anybody else in the story", "what the choices must be while it lasts", "who here could do it, and that the telling stops before the die", "that a won craft of the player's can do it to somebody"],
    reachedBy: "somebody is held, or somebody here could do it, or the player won a craft that does", spec: "CCODE-808 (Aevi's architecture §15)", views: ["turn"],
    say: v => `## A MIND THAT ISN'T ITS OWN (the engine rolls; what it says here has already happened — HARD)\n${v}`,
    build: (env) => env.ephemera?.mindHeldDetail ?? null },
  { key: "comingDetail", slot: "so", changes: "turn", builder: "tocome.comingForGM", carries: ["promises, meetings and things set going that haven't come out yet, the nearest first, with how near each is", "what has gone by with nobody saying what became of it", "how the last few came out", "what is coming that the character doesn't know of"],
    reachedBy: "a factUpdates line with \"due\", or one that binds somebody to an hour", spec: "CCODE-811 (Aevi's architecture §12b)", views: ["turn"],
    say: v => `## WHAT IS STILL TO COME (HARD, see DUE)\n${v}`,
    build: (env) => comingForGM(env.character, hoursAt(env.time)) },
  { key: "caseDetail", slot: "so", changes: "turn", builder: "casefile.casesForGM", carries: ["what lies behind each question the scene has open: what is still to be found and where, what has been found, its answer only once every clue is, what points the wrong way, where it leads, and how many tellings it has left", "a line for each one left lying"],
    reachedBy: "the scene's own `threads`, once the case-file call has answered for them", spec: "CCODE-824 (Aevi's architecture §18)", views: ["turn"],   // ⛔ never when the player asks the GM: they are the one listening
    say: v => `## WHAT LIES BEHIND THE OPEN QUESTIONS (HARD, for you alone, see BEHIND)\n${v}`,
    build: (env) => env.app.casesNow?.() ? casesForGM(env.character, { quests: questsForGMView(env.character, env.CONTENT.quests), aside: env.character._caseAside || null, ...whoAndWhere(env) }) : null },
  // CCODE-828 (§19b): the world keeps time. What became of what they left, how long they have been gone, and what the shops have today
  { key: "caseNewsDetail", slot: "so", changes: "turn", builder: "casefile.caseNewsForGM", carries: ["each question left here, or with somebody who is here, that the world has settled while the character was away, how, and its answer"],
    reachedBy: "the days a question's own file gives it, with nobody working on it", spec: "CCODE-828 (Aevi's architecture §19b)", views: ["turn"],
    say: v => `## WHAT BECAME OF WHAT THEY LEFT (HARD, see BEHIND)\nThe world didn't wait. Let them meet each of these once, as it says, in this telling or the next. Then emit threadOps "closed" with its id.\n${v}`,
    build: (env) => env.app.casesNow?.() ? caseNewsForGM(env.character, { ...whoAndWhere(env), day: env.time?.day ?? null, regionOf: id => env.CONTENT?.locations?.[id]?.regionId || null, placeName: id => env.CONTENT?.locations?.[id]?.name || id }) : null },
  { key: "backDetail", slot: "so", changes: "turn", builder: "places.backForGM", carries: ["how many days the character has been gone from this place, or has let go by in it"],
    reachedBy: "coming back to a place on a later day", spec: "CCODE-828 (§19b)", views: ["turn"],
    say: v => `## COMING BACK\n${v}`,
    build: (env) => backForGM(env.character, env.character.currentLocationId, env.time?.day ?? null) },
  { key: "waresDetail", slot: "so", changes: "turn", builder: "wares.waresForGM", carries: ["the shop the character is in or means to buy from: what it always has, what it has today, the price of each, what is new and gone since they were last in it, and who keeps it"],
    reachedBy: "being in a shop, naming one, or meaning to buy; or coming back to a place whose shops they know", spec: "CCODE-828 (§19b)", views: ["turn"],
    say: v => `## THE SHOPS HERE TODAY (for you: the trader says it, and nobody reads a list aloud)\nEach price is in shards. A shop and its keeper stay as they are; its wares come and go. What isn't here isn't in stock today: the keeper says so, and may know when it comes or who has it.\n${v}`,
    build: (env) => { const id = env.character.currentLocationId; return waresForGM(env.character, { placeId: id, day: env.time?.day ?? null, since: awayFrom(env.character, id, env.time?.day ?? null)?.since ?? null, season: env.time?.season || null, regionId: env.location?.regionId || null, economy: env.CONTENT?.rules?.economy || null, effects: env.arcEffects || [], doc: env.CONTENT?.rules?.wares || null, layouts: env.rules?.localLayouts || null, standingIn: env.sceneSubPlace || null, setting: env.sceneState?.setting || "", words: [env.exactWords, env.resolution?.action?.label].filter(Boolean).join(" ") }); } },
  { key: "caseEndDetail", slot: "rolled", changes: "turn", builder: "casefile.closeForGM", carries: ["the open question whose tellings are gone, its answer, how it comes out, and the quest the story goes back to"],
    reachedBy: "a question that has run its course", spec: "CCODE-824 (§18a)", views: ["turn"],
    say: v => `## THIS ONE ENDS NOW (HARD, see BEHIND)\n${v}`,
    build: (env) => { if (!env.app.casesNow?.()) return null; const quests = questsForGMView(env.character, env.CONTENT.quests), r = closingNow(env.character, { quests }); return r ? closeForGM(env.character, { quests, way: wayBack(quests, r) }) : null; } },
  { key: "comingAskDetail", slot: "so", changes: "turn", builder: "tocome.comingForGM({ secrets: false })", carries: ["what the character knows is still to come, and how near it is"],
    reachedBy: "the same, when the player asks the GM", spec: "CCODE-811", views: ["ask"],   // ⛔ the player is the one listening
    say: v => `## WHAT THE CHARACTER KNOWS IS STILL TO COME\n${v}`,
    build: (env) => comingForGM(env.character, hoursAt(env.time), { secrets: false }) },
  { key: "notSeenDetail", slot: "so", changes: "turn", builder: "witness.notSeenForGM", carries: ["the newest things on record that somebody here wasn't there for and hasn't been told, and who"],
    reachedBy: "somebody on record is here, and something was recorded without them (done behind a back, found alone, read by a craft, or before they came)", spec: "CCODE-810 (Aevi's architecture §12)", views: ["turn", "ask"],
    say: v => `## WHAT SOMEBODY HERE DOESN'T KNOW (HARD)\n${v}\nThey weren't there, and nobody has told them. They don't speak of it, act on it or look as if they know. They can guess from what they see, and be wrong. When this beat tells one of them, send factUpdates "tell" with the fact's own words and "seenBy", who heard it.`,
    build: (env) => notSeenForGM(env.character, env.app?.peopleHere?.() || [], { also: env.truthsHanded || [] }) },
  { key: "upDetail", slot: "people", changes: "turn", builder: "activecrafts.upLine → upForGM (app.js)", carries: ["which crafts the character and the people here have up: what each does, and how long it holds yet", "that a craft somebody only knows is not up, and that craftOps raises or lets one go"],
    reachedBy: "a craft up on the character or somebody here: raised in a roll, thrown up by reflex, or told (craftOps)", spec: "CCODE-924 (Erik, 12-16: a status tracker, as a fight tracks what is active)", views: ["turn"],
    say: v => `## CRAFTS THAT ARE UP (held running, timed by the world clock — HARD)\n${v}`,
    build: (env) => env.ephemera?.upDetail ?? null },
  { key: "npcMindDetail", slot: "people", changes: "turn", builder: "npcmind.askMind → mindForGM (app.js)", carries: ["what the people the act is towards want in this moment, fear, would do and say, and keep back"],
    reachedBy: "developer play, unless it is switched off (Machine, Model & cost): somebody who matters is spoken to in an ordinary scene", spec: "CCODE-793, 795", views: ["turn"],
    say: v => `## THE MIND OF SOMEBODY HERE (their own, in this moment)\n${v}`,
    build: (env) => env.ephemera?.npcMindDetail ?? null },
  { key: "foeMindDetail", slot: "people", changes: "turn", builder: "foemind.askFoe → foeForGM (app.js)", carries: ["what the person they are fighting wants out of the fight, is working towards, would stop for, might say across it, and hides"],
    reachedBy: "developer play, with minds on: a fight against somebody on record", spec: "CCODE-814 (Aevi's architecture §11a)", views: ["turn"],
    say: v => `## THE ONE THEY ARE FIGHTING (their own mind, in this fight)\n${v}`,
    build: (env) => env.ephemera?.foeMindDetail ?? null },
  { key: "whichOneDetail", slot: "telling", changes: "turn", builder: "tags.whichOne, on the last telling (app.js)", carries: ["a short name in the last telling that two people on record go by, with nothing to say which"],
    reachedBy: "the turn after a telling that did it", spec: "CCODE-822 (§20 B)", views: ["turn"],
    say: v => `## WHICH ONE DID YOU MEAN?\n${v}`,
    build: (env) => {
      const l = env.character?.activeScene?.lastTurn?._which; if (!Array.isArray(l) || !l.length) return null;
      return `${l.map(w => `In your last telling "${w.word}" could be ${w.who.join(" or ")}.`).join(" ")} Make it plain now, and tag the name.`;
    } },
  { key: "namesTakenDetail", slot: "so", changes: "turn", builder: "namematch.namesTaken + names.offerNames", carries: ["the given names this story already has, so a newcomer isn't called something a reader would mix up with one", "three names from this country's own pools that nobody here has"],
    reachedBy: "always, once anybody has been met", spec: "CCODE-795 (Aevi's F176)", views: ["turn"],
    say: v => `## NAMES ALREADY TAKEN IN THIS STORY\n${v}\nOnly when the story has nobody already known who would do does somebody new walk in; they get a name nobody could mix up with one already taken: never the same name, not as a family name either, and never the same first three letters. Take a free one where one is listed, unless they come from somewhere else.`,
    build: (env) => {
      const l = namesTaken(env.character, activeCompanions(env.character, env.CONTENT?.companions).map(c => c?.name)); if (l.length < 2) return null;
      const free = namesFreeHere(env.character, env.location, env.CONTENT);
      return `${l.join(", ")}${free.length ? `\nFREE, and the way the people of this country are named: ${free.map(f => f.name).join(", ")}.` : ""}`;
    } },
  { key: "askAlongDetail", slot: "words", changes: "turn", builder: "company.askAlongForGM", carries: ["who the player asks to travel with them, beside what they do this turn", "that the person answers in the telling", "the one op that records the answer"],
    reachedBy: "the player tapped \uff0b beside somebody who is here, and then acted", spec: "CCODE-797 (Aevi's F172, P58)", views: ["turn"],
    say: v => `## SOMEBODY IS ASKED TO COME ALONG (the player does this in the same beat)\n${v}`,
    build: (env) => (env.resolution && !env.app?.activeEnc?.() ? askAlongForGM(env.character, env.character?.currentLocationId || null) : null) },
  { key: "pairDetail", slot: "telling", changes: "turn", builder: "twocraft.PAIR_PROMPT when one is due (app.js)", carries: ["offer a choice that uses two of their crafts together"],
    reachedBy: "a turn that is due one", spec: "CCODE-746", views: ["turn"],
    say: v => v,
    build: (env) => env.ephemera?.pairDetail ?? null },
  { key: "heldDetail", slot: "so", changes: "scene", builder: "claims.heldForGM", carries: ["what isn't so and people act on as true: who holds it, what breaks it", "what the character has told others that isn't so"],
    reachedBy: "a falsehood craft won, or a lie told", spec: "CCODE-766", views: ["turn", "ask"],
    build: (env) => heldForGM(env.character) },
  { key: "lieMadeDetail", slot: "rolled", changes: "turn", builder: "claims.makingFor → makingForGM (app.js)", carries: ["that a won falsehood craft may make something false hold, once", "that a won Harbor may hide a true thing"],
    reachedBy: "a won roll of a falsehood craft, or of Harbor", spec: "CCODE-766", views: ["turn"],
    say: v => `## A CRAFT THAT MAKES A LIE HOLD, OR HIDES A TRUE THING (already rolled by the engine — HARD)\n${v}`,
    build: (env) => env.ephemera?.lieMadeDetail ?? null },
  { key: "claimReadDetail", slot: "rolled", changes: "turn", builder: "claims.readingFor → readingForGM (app.js)", carries: ["what a won truth craft shows of a claim: so or not, and whether they believe it", "that a failed one shows nothing"],
    reachedBy: "a roll of a craft that sees through people, on somebody who has claimed something", spec: "CCODE-764", views: ["turn"],
    say: v => `## A CRAFT MET WHAT SOMEBODY SAID (already rolled by the engine — HARD)\n${v}`,
    build: (env) => env.ephemera?.claimReadDetail ?? null },
  { key: "foreseenDetail", slot: "rolled", changes: "turn", builder: "foresee.foreseeingFor → foreseeingForGM (app.js)", carries: ["what a craft that sees ahead shows this beat of what is still to come, by its sheet and its roll: the hour, whether it holds, its shape, what it is, or one thing to its end", "that nothing is on its way, when nothing is", "that a failed one shows nothing, and one that failed badly shows something false"],
    reachedBy: "a roll of a craft whose sheet reads what is to come (`canon.reads.will`)", spec: "CCODE-813 (Aevi's architecture §12f)", views: ["turn"],
    say: v => `## A CRAFT LOOKED AT WHAT IS TO COME (already rolled by the engine — HARD)\n${v}`,
    build: (env) => env.ephemera?.foreseenDetail ?? null },
  { key: "readInDetail", slot: "rolled", changes: "turn", builder: "reading.readFor → readForGM (app.js)", carries: ["what a craft that reads people brings out of one this beat, by its sheet and its roll: what they want, feel, won't have or keep back, plainly, in shape, or only a sign of it", "whether they felt it, and what that makes of it", "what a craft that reads the past is shown by, and what is already on record of it", "that a failed one shows nothing, and one that failed badly shows something false"],
    reachedBy: "a roll of a craft whose sheet reads what is so in a person or what was (`canon.reads.is`, `canon.reads.was`)", spec: "CCODE-817 (Aevi's architecture §10, §12f)", views: ["turn"],
    say: v => `## A CRAFT LOOKED INTO SOMEBODY, OR BACK AT WHAT HAPPENED (already rolled by the engine — HARD)\n${v}`,
    build: (env) => env.ephemera?.readInDetail ?? null },
  { key: "placeSlipDetail", slot: "world", changes: "turn", builder: "intent.placeSlip on the last scene's setting (app.js)", carries: ["the scene and the header name two places"],
    reachedBy: "a scene set somewhere the header is not", spec: "CCODE-749", views: ["turn"],
    say: v => v,
    build: (env) => env.ephemera?.placeSlipDetail ?? null },
  { key: "romanceGuidanceDetail", slot: "telling", changes: "turn", builder: "CONTENT.romanceGuidance on tagged intent", carries: ["romance craft guidance at rating"],
    reachedBy: "flirtatious intent", spec: "§17", views: ["turn"],
    build: (env) => env.ephemera?.romanceGuidanceDetail ?? null },

  // ---- turn-only: built fresh each turn ----
  { key: "factsDetail", slot: "so", changes: "turn", builder: "facts.factsForGM", carries: ["pinned findable facts"],
    reachedBy: "always", spec: "§13", views: ["turn", "ask"],   // CCODE-751: a player asks who made the mark, and the record knows
    build: (env) => factsForGM(env.character) },
  { key: "claimsDetail", slot: "so", changes: "turn", builder: "claims.claimsForGM", carries: ["what people have said, as their word", "whether each is so, for the GM alone"],
    reachedBy: "a factUpdates claim", spec: "CCODE-764", views: ["turn"],
    build: (env) => claimsForGM(env.character) },
  { key: "claimsAskDetail", slot: "so", changes: "turn", builder: "claims.claimsForGM({ secrets: false })", carries: ["what people have said, and never whether it is so"],
    reachedBy: "a factUpdates claim, when the player asks the GM", spec: "CCODE-764", views: ["ask"],   // ⛔ the player is the one listening
    build: (env) => claimsForGM(env.character, { secrets: false }) },
  { key: "diceRulesDetail", slot: "rolled", changes: "turn", builder: "rulestalk.rulesForAsk", carries: ["how a roll is built, in numbers", "the last roll, part by part"],
    reachedBy: "Ask GM", spec: "CCODE-751", views: ["ask"],
    say: v => `## HOW THE DICE WORK HERE (the engine's own rules, for answering questions about a roll)\n${v}`,
    build: (env) => rulesForAsk({ rules: env.CONTENT.rules, intensity: env.CONTENT.intensity, help: env.CONTENT.helpText, roll: env.lastRoll }) },
  { key: "evolvedItemsDetail", slot: "people", changes: "scene", builder: "evolution.evolvedItemsForGM", carries: ["evolving items' stages"],
    reachedBy: "item use", spec: "§12", views: ["turn"],
    build: (env) => evolvedItemsForGM(env.character, env.CONTENT.items, { bearers: bearersOf(env.character) }) },
  { key: "opLossNote", slot: "telling", changes: "turn", builder: "character.opLossPending (SNG-009)", carries: ["restate lost ops directive"],
    reachedBy: "always (self-heal)", spec: "§11", views: ["turn"],
    say: v => `## PREVIOUS TURN OPS LOST\n${v}`,
    build: (env) => env.character.opLossPending ? "The previous turn's structured updates failed to apply. Restate NOW, as ops, any quest/npc/place/codex/FACT updates that occurred last beat — INCLUDING any name reveal (revealName) or established fact the fiction set. The narration advanced; the state did not." : null },
  { key: "emergenceDetail", slot: "rolled", changes: "scene", builder: "practice.emergenceNoticeForGM", carries: ["ripe combos/branches"],
    reachedBy: "practice", spec: "§7", views: ["turn"],
    build: (env) => emergenceNoticeForGM(env.character, env.CONTENT.emergence, env.CONTENT.rules) },
  { key: "perilNote", slot: "telling", changes: "turn", builder: "character.precursorAxes band", carries: ["precursor is changing them"],
    reachedBy: "precursor use", spec: "§6", views: ["turn"],
    build: (env) => (env.character.precursorAxes || []).length ? `Precursor use has pushed the character's own vector past ±${env.CONTENT.rules.precursor?.bandNotice ?? 0.4} on: ${env.character.precursorAxes.join(", ")}. They are being changed by what they wield — let it show.` : null },
  { key: "encounterDetail", slot: "rolled", changes: "turn", builder: "encounters.encounterReceiptForGM", carries: ["active encounter receipt"],
    reachedBy: "encounter offer", spec: "§15", views: ["turn"],
    build: (env) => env.resolution?.encounterReceipt || (env.app.activeEnc() ? encounterReceiptForGM(env.app.activeEnc().state, env.app.activeEnc().def, null, null) : null) },
  { key: "masteryDetail", slot: "rolled", changes: "scene", builder: "app.masteryReadyForGM (ability-arch v2)", carries: ["rank-2 crafts ripe for a defining moment"],
    reachedBy: "practice", spec: "§7", views: ["turn"],
    build: (env) => env.app.masteryReadyForGM() },
  // ✅ ERIK 2026-09-12 ("make sure I don't lose anything"): the aside promised the GM would restate a failed bookkeeping step next beat,
  // and nothing carried that promise into the prompt. This row does — only while the previous turn carries `_applyFailed`, so once.
  { key: "bookkeepingRestate", slot: "telling", changes: "turn", heads: ["LAST BEAT'S BOOKKEEPING"], builder: "app.applyTurn failure flags → this row (§172)", carries: ["which op step failed last beat", "whom it touched", "restate them"],
    reachedBy: "any beat after an isolated op-group failure", spec: "§172", views: ["turn"],
    build: (env) => restateForGM(env.character) },
  // ✅ SNG-664 §2.1/§2.2 — KNOWN BEFORE NEW, and the question the engine held rather than guessing at.
  { key: "couldBeHereDetail", slot: "people", changes: "turn", builder: "gm_registry.couldBeHereForGM (SNG-664 §2.1)", carries: ["known people who could plausibly be here", "why each one", "never introduce a met person as a stranger"],
    reachedBy: "always", spec: "SNG-664 §2.1", views: ["turn"],
    build: (env) => couldBeHereForGM(env.character, { locationId: env.location?.id || null,
      day: (() => { try { return env.app.absoluteWorldDay(); } catch { return null; } })(),
      sceneText: [env.playerInput, env.character?.activeScene?.lastTurn?.narration].filter(Boolean).join(" \u00b7 ").slice(0, 1200),   // prose-cap-ok: tokenised, never rendered
      locations: env.CONTENT?.locations || {}, npcs: env.CONTENT?.npcs || {}, powers: env.CONTENT?.powers || [] }) },
  { key: "heldMeetDetail", slot: "people", changes: "turn", builder: "gm_registry.heldMeetsForGM (SNG-664 §2.2)", carries: ["a meet that was NOT written", "the known people it might be", "sameAs / distinctFrom"],
    reachedBy: "a stranger whose office matches somebody known", spec: "SNG-664 §2.2", views: ["turn"],
    build: (env) => heldMeetsForGM(env.character) },
  { key: "askedMeetDetail", slot: "people", changes: "turn", builder: "gm_registry.askedMeetsForGM (SNG-664 §2.2)", carries: ["a minted person described like somebody known"],
    reachedBy: "a stranger described much like somebody known", spec: "SNG-664 §2.2", views: ["turn"],
    build: (env) => askedMeetsForGM(env.character) },
  { key: "anomalyDetail", slot: "telling", changes: "scene", builder: "corrections.detectAnomalies→anomaliesForGM (SNG-137)", carries: ["POSSIBLE ERROR repairs"],
    reachedBy: "Repair panel", spec: "§11", views: ["turn"],
    build: (env) => anomaliesForGM(detectAnomalies(env.character, { rules: env.CONTENT.rules })) },
  // SNG-207 §6.2: the authoritative Repair-panel capability — so the GM never hallucinates a fix-screen control or deflects to a missing one.
  { key: "repairPanelDetail", slot: "telling", changes: "static", builder: "corrections.repairPanelForGM (SNG-207)", carries: ["exact fix-screen capability", "act-don't-deflect rule"],
    reachedBy: "always (any state-fix ask)", spec: "SNG-207 §6.2", views: ["turn"],
    build: (env) => repairPanelForGM(env.CONTENT.repairPanelManifest) },
  // SNG-175 §3.3: teachers appeared in NONE of the 48 rows. The teacher GATE existed — it decided
  // what a player was permitted to learn — but nothing ever made a teacher ACT. Erik held a Radiant
  // teacher and a bound Ashwarden teacher and was taught nothing, because permission is not
  // initiative. This is the row that lets them offer the next step themselves.
  { key: "teacherDetail", slot: "people", changes: "scene", builder: "company.teachersForGM (SNG-175)", carries: ["what each bonded teacher can teach", "the next step THEY would choose", "braids that tradition opens"],
    reachedBy: "GM offer in the fiction (rule 16B)", spec: "SNG-175 §3", views: ["turn", "ask"],
    build: (env) => teachersForGM(env.character, {
      catalog: env.app.fullCatalog(), traditionIndex: env.CONTENT.traditionIndex, npcs: env.CONTENT.npcs,
      combosFor: (t) => combinationsAvailableFor(t, env.character, env.app.fullCatalog())
    }) },

  { key: "toolkitDetail", slot: "people", changes: "scene", builder: "toolkit.toolkitForGM (SNG-142)", carries: ["what the player COULD reach for"],
    reachedBy: "GM offer (rule 16B)", spec: "§7", views: ["turn"],
    build: (env) => toolkitForGM(env.character, {
      catalog: env.app.fullCatalog(), fnIndex: env.app.FN_INDEX(), rules: env.CONTENT.rules,
      coverageMissing: functionCoverage(env.character, env.app.fullCatalog(), env.app.FN_INDEX()).missing,
      companions: activeCompanions(env.character, env.CONTENT.companions),
      party: env.sharedScene ? env.sharedScene.party.filter(m => m.characterId !== env.character.id) : [],
      day: env.worldDay ?? null   // SNG-173: recency needs a clock, or the quiet-craft pool cannot judge
    }) },
  { key: "availableEncounters", slot: "world", changes: "turn",   /* CCODE-923: it came and went mid-scene and rewrote the whole cached world with it */ builder: "app.listAvailableEncounters", carries: ["encounters the GM may fire"],
    reachedBy: "GM offer + decline path", spec: "§15", views: ["turn"],
    build: (env) => env.app.activeEnc() ? null : env.app.listAvailableEncounters() },
  { key: "partyDetail", slot: "people", changes: "turn", builder: "party.partyBlockForGM", carries: ["co-present players", "their last beats", "the party's one hour and place", "the party's one cast and what its stories hold about them"],
    reachedBy: "shared scene join", spec: "§18", views: ["turn"],
    build: (env) => [strandsForGM(env.partyWhole, env.character.id), partyBlockForGM(env.sharedScene, env.character.id, env.character.npcRegistry), partyTimeForGM(env.sharedScene, env.character.id), tableForGM(env.sharedScene),
      partnerActionForGM(env.resolution?.action?.label || env.exactWords || env.playerInput, partnersOf(env.sharedScene, env.character.id))].filter(Boolean).join("\n\n") || null },   // CCODE-771: one hour, one place
  { key: "ratingDetail", slot: "telling", changes: "static", builder: "app.ratingLineForGM (rating + bluntness)", carries: ["content ceiling + register"],
    reachedBy: "settings", spec: "§17", views: ["turn"],
    build: (env) => env.app.ratingLineForGM() },
  { key: "registerDetail", slot: "world", changes: "scene", builder: "gm.narrativeRegister (SNG-048/144)", carries: ["place voice, plainness-dialed"],
    reachedBy: "settings", spec: "§17", views: ["turn"],
    build: (env) => narrativeRegister(env.location, env.profile?.plainness).cue },
  { key: "legendDetail", slot: "world", changes: "scene", builder: "app.maybeLegendDetail (SNG-042)", carries: ["a great figure surfaces (governed)"],
    reachedBy: "qualifying beat", spec: "§16", views: ["turn"],
    build: (env) => env.app.maybeLegendDetail() },
  { key: "livingWorldDetail", slot: "world", changes: "scene", builder: "generate.livingWorldForGM", carries: ["live grown content"],
    reachedBy: "always", spec: "§19", views: ["turn"],
    build: (env) => livingWorldForGM(env.character, { locationId: env.character.currentLocationId, day: env.time.day }) },
  { key: "assignmentsDetail", slot: "people", changes: "scene", builder: "assignments.assignmentsForGM (SNG-191 §4)", carries: ["delegated commitments the world is honouring while away"],
    reachedBy: "the player putting a known person in charge of ongoing work (delegateOps)", spec: "§4", views: ["turn"],
    build: (env) => assignmentsForGM(env.character.worldState, { ladder: env.rules?.subAttributeLadder || null, character: env.character }) },
  { key: "latentArcsDetail", slot: "world", changes: "scene", builder: "latentarcs.arcsForGM (SNG-191 §7)", carries: ["latent arcs that have SURFACED — the world's own agenda, now in front of the player"],
    reachedBy: "the generation turn surfacing an arc that fomented on the world count", spec: "§7", views: ["turn"],
    build: (env) => arcsForGM(env.character.worldState) },
  { key: "seasonalDetail", slot: "world", changes: "scene", builder: "latentarcs.seasonalDetailForGM (SNG-191 §7.4)", carries: ["the season's conditions — the cyclical pressure a scene sits in"],
    reachedBy: "always (the character clock always has a season)", spec: "§7.4", views: ["turn"],
    build: (env) => seasonalDetailForGM(env.time?.season) },
  { key: "schoolsDetail", slot: "people", changes: "scene", builder: "substrate.schoolsDetailForGM (SNG-193b §3.6)", carries: ["the character's SCHOOL per practised domain — what each craft is joined to, and its best-ground"],
    reachedBy: "always when schools.json is loaded and the character practises a domain", spec: "§3.6", views: ["turn"],
    build: (env) => schoolsDetailForGM(env.character, env.CONTENT.schools, env.CONTENT.substrateModel) },
  { key: "sharedCanonDetail", slot: "world", changes: "scene", builder: "app.sharedCanonForGM", carries: ["other players' promoted canon"],
    reachedBy: "always (rating-lensed)", spec: "§18", views: ["turn"],
    build: (env) => env.app.sharedCanonForGM() },
  // ⛔ SNG-595 (Erik: "Courtney's PC Adelheid asked Edvar Crane about Silas and the gm doesn't seem to be able to follow
  // the details of that story. How much crosses the worlds?") — A NAME THAT BELONGS TO ANOTHER PLAYER. Silas's deeds were
  // on the shared ledger and Edvar is in the shared world because of him; nothing read either BY PERSON, and nothing said
  // "Silas Weir" was a player at all — so the GM invented him. ⚠️ The words searched are this turn's AND the last two
  // beats', because a conversation about someone does not repeat their name every line.
  // ⛔ CCODE-355 (Erik: "Courtney would like to spend her time in the game collecting herbs and painting at a cabin
  // overlooking the valley... let's make this really engaging and beautiful for her") — the player's own session-zero note.
  { key: "wishesDetail", slot: "telling", changes: "static", builder: "playerprofile.playerWishesForGM (CCODE-355)", carries: ["what this player wants from the game — interests and tone, in their own words"],
    reachedBy: "Settings → What I want from this game (on the player's profile, so it follows them to every character and device)", spec: "CCODE-355", views: ["turn", "ask"],
    build: (env) => playerWishesForGM(env.profile) },
  // ⛔ CCODE-354 (Erik: "her particular quest needs to morph into discovering that the water coming down the watershed IS
  // clean now") — for a few beats after a character's world first carries an answer somebody else made. Adelheid's codex
  // still says the water is "actively waking"; this is the row that lets the story tell her otherwise.
  { key: "worldMovedOnDetail", slot: "so", changes: "turn", builder: "worldevents.worldMovedOnForGM (CCODE-354)", carries: ["a crisis another traveler answered, for the first beats after this world learns it"],
    reachedBy: "always (empty unless an answered event this character did not make is still within its beats)", spec: "CCODE-354", views: ["turn", "ask"],
    build: (env) => worldMovedOnForGM(env.character, { events: env.CONTENT?.events || {}, quests: env.CONTENT?.quests || [] }) },
  // ⛔ CCODE-360 (Erik: "I would like the opportunity to invite her to my Band of the Fell Pell - probably through mutual connections
  // when I recruit") — an invitation her own world's carrier brings, and the bands she chose to join.
  // ⛔ SNG-597 §3 (Erik: "she didn't mention it to Silas — now that she's in his party"; "Go with Aevi's suggestion on Marrow").
  { key: "companionLivesDetail", slot: "people", changes: "scene", builder: "worldtick.companionLivesForGM (SNG-597)", carries: ["a companion who is also a figure of the world: their cares, and what they want"],
    reachedBy: "always (empty unless someone in the company is also a figure of the world)", spec: "SNG-597", views: ["turn", "ask"],
    build: (env) => companionLivesForGM(env.character, env.CONTENT || {}) },
  // ⛔ CCODE-369 (Erik: "a home is a different type than a hold... to start with it's a location") — where this character lives.
  { key: "homeDetail", slot: "people", changes: "scene", builder: "home.homeForGM (CCODE-369)", carries: ["the place this character chose as home, and whether they are there"],
    reachedBy: "always (empty unless the character has made a place home)", spec: "CCODE-369", views: ["turn", "ask"],
    build: (env) => homeForGM(env.character, env.CONTENT?.locations || {}) },
  { key: "invitationsDetail", slot: "people", changes: "turn", builder: "invitations.invitationsForGM (CCODE-360)", carries: ["an invitation from another traveler, carried by someone this character knows"],
    reachedBy: "always (empty unless an unanswered invitation's carrier is someone this character's own save knows)", spec: "CCODE-360", views: ["turn", "ask"],
    build: (env) => invitationsForGM(env.character, env.app?.invitationsStore?.() || null, { day: env.app?.ownDay?.() ?? null }) },   // CCODE-989: a letter comes on the character's own day
  { key: "bandsJoinedDetail", slot: "people", changes: "scene", builder: "invitations.bandsJoinedForGM (CCODE-360)", carries: ["bands this character chose to join, led by another traveler"],
    reachedBy: "always (empty unless the character accepted an invitation)", spec: "CCODE-360", views: ["turn", "ask"],
    build: (env) => bandsJoinedForGM(env.character) },
  // ⛔ CCODE-359 (Erik: "Silas is about to come back to Millbrook to check on everything - it would be great to have Adelheid and he
  // meet") — another player's character is in this same town, seen recently.
  { key: "travelersHereDetail", slot: "people", changes: "scene", builder: "travelers.travelersHereForGM (CCODE-359)", carries: ["another player's character in this same community, seen in the last three days", "and one within three days' walk (CCODE-763)"],
    reachedBy: "always (empty unless another traveler's card places them in this community, or a short walk from it, recently)", spec: "CCODE-359", views: ["turn", "ask"],
    build: (env) => travelersHereForGM(env.app?.travelersIndex?.() || null, { character: env.character,
      where: whereOf(env.character, env.CONTENT?.locations || {}), origins: env.CONTENT?.origins || [], locations: env.CONTENT?.locations || {} }) },
  // ⛔ CCODE-383 (Erik: "if there is a hold nearby PCs should hear about what it is and who's running it. they can and should interact
  // with it") — another traveler's holding within two walking days: what it is, who runs it, whether it thrives, what it has.
  // ⛔ CCODE-387 (Erik: "agree to go on a journey and it logs it as a task... that gives you time to stock up, collect your people,
  // organize the trip, then begin the journey") — a journey planned and not yet begun.
  { key: "journeyDetail", slot: "so", changes: "scene", builder: "journeyplan.journeyForGM (CCODE-387)", carries: ["a journey the character agreed to and has not begun", "its way, days, rations, nights and company"],
    reachedBy: "always (empty unless a journey is planned)", spec: "CCODE-387", views: ["turn", "ask"],
    build: (env) => journeyForGM(env.character) },
  // ⛔ CCODE-390 (Aevi's theQuestShape: "an encounter mid-leg does not cancel it") — a journey on the road, stopped where the character stands.
  { key: "journeyUnderwayDetail", slot: "so", changes: "scene", builder: "journeyroad.journeyUnderwayForGM (CCODE-390)", carries: ["a journey on the road and stopped part-way", "where it stands and why, and what is left of it"],
    reachedBy: "always (empty unless a journey is on the road)", spec: "CCODE-390", views: ["turn", "ask"],
    build: (env) => journeyUnderwayForGM(env.character, { rules: env.CONTENT?.rules || {} }) },
  // ⛔ CCODE-772 (Erik: "getting a skill applied on you by someone") — who has agreed to carry them on the next road, so nobody forgets they said yes.
  // ⛔ CCODE-979 (Q18, §29 point 3): THE WORLD REACTS. A legend dead in the last three world-days, in the region the character is in or at their home: those here who
  // knew of them react, once, in a telling that touches them.
  { key: "deathWordDetail", slot: "world", changes: "scene", builder: "fallen.deathWordForGM (CCODE-979)", carries: ["a legend who fell nearby in the last three world-days", "what they leave unfinished", "that people here react, once"],
    reachedBy: "a legend's death in this region or at their home, recently (empty otherwise)", spec: "§29", views: ["turn"],
    build: (env) => {
      const ws = env.character?.worldState || {}, L = env.CONTENT?.locations || {}, here = env.character?.currentLocationId || null;
      if (!Object.values(ws.epicStatus || {}).some(r => r?.status === "dead")) return null;
      const roster = worldRoster(ws, env.CONTENT || {}) || [], day = (() => { try { return env.worldDay ?? absoluteWorldDay(); } catch { return null; } })();
      const cards = fallenOf(ws, roster, { worldDay: day, rules: env.CONTENT?.rules || {}, characterId: env.character?.id ?? null, placeName: (id) => L[id]?.name || null });
      return deathWordForGM(cards, { here: { placeId: here, regionId: L[here]?.regionId || null }, worldDay: day, regionOf: (id) => L[id]?.regionId || null,
        homeOf: (id) => roster.find(f => f?.id === id)?.homeLocation || null });
    } },
  { key: "passageDetail", slot: "so", changes: "scene", builder: "pace.passageForGM (CCODE-772)", carries: ["who agreed to carry the character on their next journey from here, and how", "every animal with them that is hired or lent: whose, to what day it is paid, what is owed, where it goes back"],
    reachedBy: "a passageOps lend, or a horse hired on the road card (empty otherwise)", spec: "CCODE-772", views: ["turn", "ask"],
    build: (env) => [hiresForGM(env.character, Number(env.character?.clock?.day) || 0, { location: typeof env.location === "string" ? env.CONTENT?.locations?.[env.location] : env.location, rules: env.CONTENT?.rules || {}, price: env.app?.priceSaid1160 || undefined }), passageForGM(env.character), rideToldForGM(env.character?._rideTold)].filter(Boolean).join("\n") || null },
  { key: "powersHereDetail", slot: "world", changes: "scene", builder: "powers.powersHoldingForGM (SNG-634 C5)", carries: ["a power whose reach covers this place", "what it can field and what it holds HERE", "whether this character has already taken it"],
    reachedBy: "always (empty at the 120 of 143 places nobody holds)", spec: "SNG-634", views: ["turn", "ask"],
    build: (env) => powersHoldingForGM(env.location?.id || env.character?.currentLocationId,
      { content: env.CONTENT, character: env.character }) },
  // ⛔ Y3 · ✅ ERIK, 2026-10-04: *"every reach and distinct people should have at least one gladiator, if not a
  // whole bench. The coliseum is central in the culture here."*
  // ⛑ IT REACHES FURTHER THAN THE SAND. A reach's own bench is a fair thing to mention ANYWHERE in that reach
  // — *"our Haldor fights at the Crossing"* — so the block carries both the card and the local fighters, and
  // the GM is told which is which.
  { key: "benchDetail", slot: "world", changes: "scene", heads: ["THE COLISEUM'S CARD"], builder: "coliseum.benchForGM (SNG-669 Y3)", carries: ["who is on the Coliseum's card today, by name, reach and people", "the fighters this reach keeps at the Crossing", "that a head is a reach's champion with their own encounter"],
    reachedBy: "always — the bench covers all 38 reaches, and a character standing in any of them has a local one", spec: "SNG-416", views: ["turn", "ask"],
    build: (env) => benchForGM(env.CONTENT, {
      here: env.location?.regionId || env.location?.region || null,
      npcs: env.CONTENT?.npcs || null,
      // ⚠️ `env.day` DOES NOT EXIST. §232 caught it as a dark wire: a builder reading a key no caller sets,
      // so the card would have frozen on day 0 forever and looked like a deliberate fixed card. The bag carries
      // `time.worldDay`, the same one `livingWorldForGM` and the news rows read.
      day: (() => { try { return env.time?.worldDay ?? env.time?.day ?? env.character?.clock?.day ?? 0; } catch { return 0; } })(),
    }) },
  // ⛔ C4.2 — ✅ ERIK, 2026-10-04: *"it's more that every tradition had powers there… it is truly a big swirl
  // of powers."* ⚠️ Deliberately a SEPARATE key from `powersHereDetail`: that one is reach, this one is
  // presence, and folding thirty-three embassies into the reach list would have made the hub read as the most
  // contested ground in the world when it is the one place everyone is a guest.
  { key: "housesHereDetail", slot: "world", changes: "scene", heads: ["POWERS THAT KEEP A HOUSE"], builder: "powers.housesForGM (C4.2)", carries: ["a power that keeps a house at this place", "its name and what kind of power it is", "the plain statement that a house is presence and not a claim on the ground"],
    reachedBy: "a place where any power keeps a house — today the Crossing (33) and the Hundred Markets (1)", spec: "SNG-416", views: ["turn", "ask"],
    build: (env) => housesForGM(env.location?.id || env.character?.currentLocationId, { content: env.CONTENT }) },
  // ⛔ SNG-648 — Erik: "I want you to make sure the game engine and GM know to do this." This is the GM half.
  { key: "nemesisDetail", slot: "people", changes: "scene", builder: "nemesis.nemesisForGM (SNG-648 §3.1)", carries: ["who this character's nemesis is and why in plain words", "where they are and in what state", "what they want", "the personal arc's legend tie", "the pacing line — the nemesis acts on its own clock", "whether the character has even MET them"],
    reachedBy: "a character with a bound nemesis (reconcile binds every existing one)", spec: "SNG-648", views: ["turn", "ask"],
    build: (env) => nemesisForGM(env.character, { content: env.CONTENT }) },
  { key: "holdsNearDetail", slot: "world", changes: "scene", builder: "sharedholds.holdsNearForGM (CCODE-383)", carries: ["another traveler's holding within two walking days", "what it is and who runs it", "its condition, what it has and who guards it"],
    reachedBy: "always (empty unless another traveler's hold stands within two walking days)", spec: "CCODE-383", views: ["turn", "ask"],
    build: (env) => holdsNearForGM(env.app?.holdsStore?.() || null, { selfId: env.character?.id || null,
      here: positionedPlace(env.CONTENT?.locations || {}, env.location?.id || env.character?.currentLocationId, { worldDay: (() => { try { return absoluteWorldDay(); } catch { return null; } })() }),   // H5
      pending: env.app?.tradesPending?.() || [],   // CCODE-388: what is already bought and not yet filled
      stateOf: (card) => foreignHoldState(env.character, card, env.CONTENT) }) },   // CCODE-731: its fabric, as this game holds it
  { key: "travelersDetail", slot: "people", changes: "turn", builder: "travelers.travelersForGM (SNG-595)", carries: ["another player's character the words named", "their public deeds, every ledger month", "who in this story was part of theirs"],
    reachedBy: "always (empty unless the words, or the last two beats, name another traveler)", spec: "SNG-595", views: ["turn", "ask"],
    build: (env) => travelersForGM(
      [env.playerInput, env.exactWords, ...(env.sceneTurns || []).slice(-2).map(t => `${t?.player || ""} ${t?.summary || ""}`)].filter(Boolean).join(" \n "),
      { index: env.app?.travelersIndex?.() || null, ledger: env.app?.sharedLedger?.() || [], canon: env.app?.sharedCanonView?.() || [],
        character: env.character, sceneNames: (env.sceneState?.npcsPresent || []).map(n => n?.name).filter(Boolean),
        locations: env.CONTENT?.locations || {}, origins: env.CONTENT?.origins || [], bands: env.CONTENT?.rules?.powerBands || null,
        collapse: collapseLedgerEvents,
        // ⛑ THE FAMILY FLOOR. Ledger rows carry no rating, so the canon lens cannot place them — a minor's GM simply
        // never receives a row the canon lens would have kept from them.
        withhold: isMinorProfile(env.profile) ? (t) => SEXUAL_MARKERS.test(t) || HARD_INTENSITY_MARKERS.test(t) : null }) },
  { key: "worldCountLabel", slot: "world", changes: "turn", within: "timeLabel", builder: "worldtime.worldCount + worldCountLabel (SNG-191)", carries: ["the world count in the LOCAL people's idiom — a shared ordering mark, never a date"],
    reachedBy: "always", spec: "§2/§10", views: ["turn"],
    build: (env) => {
      // SNG-191 §2: the count is one number underneath, spoken in the idiom of the people whose region
      // the character stands in. Resolve that people from the location's region (region → home tradition).
      const loc = env.CONTENT?.locations?.[env.character?.currentLocationId];
      const regionId = loc?.regionId || loc?.region || null;
      const byId = env.CONTENT?.traditionIndex?.byId || {};
      const people = regionId ? (Object.values(byId).find(t => t?.region === regionId)?.traditionId || null) : null;
      return worldCountLabel(worldCount(), env.CONTENT?.worldClock, people);
    } },
  // ⛔ THE ASK CHANNEL HAD NO WAYGATE FACT AT ALL, so when Erik asked how to reach the hub the GM invented lore that
  // contradicted the world — "they aren't a transit network", "it must be walked to" — and closed his goal. ⚠️ It is a
  // SEPARATE row, not a widening of the block below: smoke 148 rules that the turn only carries a gate paragraph when
  // the character is standing at one, and that ruling is right.
  // ⛔ CCODE-420 — JOBS: what came back and is untold (decided and applied — the GM gives it a shape), who is OUT and so cannot walk
  // into a scene, and what is offered and not yet taken. The app marks a result told only after the GM's call returns.
  { key: "jobsDetail", slot: "so", changes: "scene", builder: "jobs.jobsForGM (CCODE-420)", carries: ["results to tell", "who is out on a job", "jobs offered"],
    reachedBy: "jobOps offers; the Jobs tab sends a team; a team coming back", spec: "CCODE-420", views: ["turn", "ask"],
    build: (env) => jobsForGM(env.character, { content: env.CONTENT }) },
  { key: "waygateTruthDetail", slot: "world", changes: "scene", builder: "waygate.waygateTruthForGM", carries: ["the gates ARE a network", "the hub", "the nearest gate they know"],
    reachedBy: "any question about travel", spec: "§9", views: ["ask"],
    build: (env) => waygateTruthForGM(env.character, env.CONTENT.locations) },
  { key: "waygateDetail", slot: "world", changes: "scene", builder: "waygate.waygateBlockForGM (SNG-148)", carries: ["gate here", "aimable gates", "hub routing"],
    // ⛔ "How do I get to the hub?" IS A QUESTION, and the ask channel had no waygate fact at all — so the GM invented
    // lore that contradicted the world and closed the player's goal (Erik 2026-09-07).
    reachedBy: "map ◈ Waygate control + GM offer", spec: "§9", views: ["turn", "ask"],
    build: (env) => waygateBlockForGM(env.character, env.CONTENT.locations, env.CONTENT.rules) },
  // CCODE-03: scenes were never closing (a real save ran 169 beats in ONE scene), so the chronicle
  // stayed thin and the save bloated. The contract now tells the GM when to close; this tells it
  // that THIS scene has run long. Silent until it matters — pressure, not nagging (the SNG-080 shape).
  // SNG-155 §3a: read-aloud is a PROSE CONSTRAINT, not only an output channel — so it belongs in
  // the context the model writes from, not in the audio layer. Rides SNG-144's per-profile dials
  // rather than inventing a second style system. Null (and free) in a silent session.
  { key: "readAloudDetail", slot: "telling", changes: "static", builder: "narration_voice.readAloudDirective (SNG-155)", carries: ["spoken at a table", "write for the ear"],
    reachedBy: "Settings → read aloud + the ▶ speak control", spec: "§16b", views: ["turn"],
    build: (env) => readAloudDirective(env.profile?.readAloud) },
  { key: "scenePacingDetail", slot: "telling", changes: "turn", builder: "gm_registry (scene length pressure; a lead handed over, CCODE-868)", carries: ["scene has run long", "find its close", "the lead is handed over"],
    reachedBy: "always (paced)", spec: "§11", views: ["turn"],
    build: (env) => [leadHandedOver(env) || waitEnds(env), scenePressure(env)].filter(Boolean).join("\n") || null },
];

/** ⛔ CCODE-1151 (Erik, playing Splarf: "a lot of turns with no real movement forward") — A WAIT IS TOLD TO ITS END. "Keep watching the bend with Cevaine until the thing below either comes up or goes", and the telling gave neither: the light
 *  climbed, the bend stayed empty, and the choices were to go on watching. Fifteen of the session's turns were spent that way. A wait is over when something ends it, so the beat that waits is the beat that ends it. Nobody's lead is in it
 *  (that is `leadHandedOver`'s), and it isn't a fight. */
export const WAIT_WORDS = /^(?:\W*(?:i|we)\s+)?(?:(?:just|then|quietly|silently|patiently|keep|continue to|go on|sit and|stand and|stay (?:still |here |put |low |quiet )?and|hold still (?:\w+ ){0,3}and|lie still and)\s+)*(?:wait(?:ing)?|watch(?:ing)?|listen(?:ing)?|stay (?:still|put|here|where|quiet|low)|hold still|keep (?:still|quiet|watch)|say nothing|do nothing|stand (?:still|watch)|sit (?:still|quietly|and wait))\b/i;
/** Is this act only waiting? Aevi's P152 found the words for a beat with no roll in it; these are for any. Pure. */
export const onlyWaits = (words) => WAIT_WORDS.test(String(words || "").trim()) || waitsForSomething(words);
export function waitEnds(env = {}) {
  const words = String(env.exactWords || env.playerInput || env.resolution?.action?.label || "").trim();
  if (!words || env.app?.activeEnc?.() || !onlyWaits(words)) return null;
  const until = /\buntil\b\s*([^.;!?]{4,120})/i.exec(words)?.[1]?.trim();
  return `⛔ THE WAIT ENDS IN THIS BEAT. The player is waiting, watching or listening ("${smartClamp(words, 160)}"). Pass the time in a sentence, however long it takes, and set it with timeOps. Then tell what ends it${until ? ` (they said until: ${smartClamp(until, 120)})` : ""}: what they are waiting for comes, shows itself for what it is, or is gone for good and they can tell; or somebody says what they were going to; or something else of the scene's own won't wait any longer. End on what is new. "Nothing yet" is not an ending, and nothing the last telling showed is told again. None of the choices is to go on waiting.`;
}

/** The scene's length, said once it runs long. Pure. */
function scenePressure(env) {
    {
      // SNG-266/1d — COUNT BEATS, NOT MEMORY. This read `sceneTurns.length`, which is BOUNDED STORAGE
      // (`slice(-40)`): a scene that ran 200 beats reported 40 forever, so the pressure to close plateaued
      // exactly when it should have become irresistible. `sceneBeats` is the real count and never trims.
      const soft = env.rules?.scene?.softCloseBeats ?? 8;
      const hard = env.rules?.scene?.hardCloseBeats ?? 14;
      const n = env.sceneBeats ?? env.sceneTurns?.length ?? 0;
      if (n < soft) return null;
      // ⛔ CCODE-796 (F178): `n` is how many have been told, and this beat is one more. Asked at `n >= hard`, the warning came a beat AFTER the engine had closed the scene, so it was never heard once.
      return n + 1 >= hard
        ? `THIS SCENE HAS RUN ${n} BEATS — past its length. Bring it to an honest close THIS BEAT unless the character is mid-action — IF YOU DO NOT, THE ENGINE CLOSES IT FOR YOU and your sceneSummary becomes the chronicle entry as-is, so write that summary as if it were the last thing you say about this scene: let the moment finish, and emit "sceneEnded": true with a sceneSummary covering the whole scene. A new scene opens on the next beat.`
        : `This scene has run ${n} beats. Start looking for its natural close — when the current exchange resolves, end it ("sceneEnded": true) with a summing-up. Do not force it mid-action.`;
    }
}

/** ⛔ CCODE-868 (Erik, playing Splarf: "Cevaine is working through things but it shouldn't get stuck there") — A LEAD HANDED OVER. The player
 *  waited on her for eight beats ("I want you and await your initiation", "I will stay right here and wait for you to decide", "Stay still and
 *  let her speak first", "I want you to do as you please"), and each beat she held a breath or moved a thumb: the canon keeper kept telling the
 *  GM she was "waiting on her own decision", and nothing told it the waiting was over. Until the scene ran out of beats and was closed on it.
 *  Words that give somebody present the next move now come with the order to take it, in the beat they are said. */
export const LEAD_WORDS = /\b(?:a?wait(?:ing)? (?:for |on )?(?:you|your|her|his|him|them|their)\b|let(?:ting)? (?:her|him|them) (?:decide|choose|lead|begin|start|speak|go first|make|take|finish|set)\b|(?:your|her|his|their) (?:call|choice|lead|move|decision|initiati\w*)\b|as you (?:would )?(?:please|wish|like|want)\b|as (?:close|much|far|long) as you (?:would )?(?:like|want|wish)\b|when (?:you|she|he|they)(?:'re|'s| are| is)? ready\b|follow (?:your|her|his|their) lead\b|take your time\b|say nothing\b|(?:stay|keep) (?:still|quiet|silent)\b)/i;
/** The line, when the player's words hand the lead to somebody here; null otherwise, and with nobody here to take it. Pure. */
export function leadHandedOver(env = {}) {
  const words = String(env.exactWords || env.playerInput || env.resolution?.action?.label || "").trim();
  const here = (env.sceneState?.npcsPresent || []).filter(n => n && (typeof n === "string" || n.name));
  if (!words || !here.length || !LEAD_WORDS.test(words)) return null;
  const before = (env.sceneTurns || []).slice(-2).filter(t => LEAD_WORDS.test(String(t?.player || t?.playerInput || ""))).length;
  return `⛔ THE LEAD IS HANDED OVER — the player's words give the next move to someone here ("${smartClamp(words, 160)}"). That person TAKES it in THIS beat: they decide, say what they decided, and do it, and the scene moves on from there. Whatever they were waiting for, the waiting ends now: no held breath, no single small gesture, no "not yet". What they choose is theirs and in character — yes, no, or something the player did not expect — but it is made, and told within the CONTENT CEILING.${before ? ` ⚠️ The player has waited on them ${before + 1} beats running: this beat must not end where the last one did.` : ""}`;
}

/** Assemble the GM context for a view by ITERATING the registry (Law 16 / §23.2).
 *  This is the ONLY sanctioned way to build a gmTurn/gmAsk ctx. */
export function assembleGMContext(view, env) {
  const ctx = {};
  // ✅ BUILD_LIST_2.0.0 §1: the view's reach is asked through `registryKeys`, the function that answers it — one filter, not two.
  const reach = new Set(registryKeys(view));
  for (const row of GM_CONTEXT) {
    if (!reach.has(row.key)) continue;
    ctx[row.key] = row.build(env);
    // ⛔ SNG-559 — A ROW THAT NEVER PRODUCES CONTENT IS A BLOCK THE GM HAS NEVER ONCE BEEN TOLD. That is the prompt-side
    // twin of an op that never fires, and just as invisible without a count: `partyOps` fired 3 times in 369 turns and
    // nobody knew until someone went looking. ⚡ ONE CHOKE POINT, so no builder has to remember to report itself.
    // ⚠️ REACHED and PRODUCED are different facts and both are kept: a row can be in the view every turn and answer
    // null every turn, which reads identically to a row nobody reaches unless you count them apart.
    if (env?.tally) {
      const t = (env.tally[row.key] = env.tally[row.key] || { reached: 0, produced: 0 });
      t.reached++;
      const v = ctx[row.key];
      if (v != null && v !== "" && !(Array.isArray(v) && !v.length)) t.produced++;
    }
  }
  // SNG-182 §2.5: THE GM GETS NAMES, NOT TOKENS. This is the single choke point every view already
  // passes through, so resolving here means no builder has to remember to — and the model can never
  // see token syntax and start inventing it. Per-character, because SNG-111's progressive naming
  // makes the same id read differently to someone who has learned it (which is also why this cannot
  // happen at content load). A no-op on the overwhelming majority of blocks: renderNames returns the
  // string untouched unless it actually contains "{{".
  return renderNamesDeep(ctx, env.CONTENT || {}, { character: env.character });
}

/** The keys a view produces — for the wiring audit's parity check. */

/** ✅ §172: what the GM is told after an isolated op-group failure — the step, its error, and the people or things that step touched
 *  on the failed turn, so the GM restates them rather than assuming they landed. Empty when the last turn landed whole. Pure. */
/** ✅ ERIK 2026-09-12 ("I can't find the Radiant guy who helped finish the Made Gate... the GM doesn't recall him at all"). Bryn
 *  Callowell was minted on d14 — twice: once unnamed, once when he named himself — and never entered KNOWN PEOPLE, because a minted
 *  person is registered only by an npcUpdates `meet`, and the GM sees minted people only at their HOME place (app.js filters
 *  generated people by homeLocation === here). Silas had 21 minted people and 14 of them in that limbo: real, durable, with ids,
 *  and invisible from anywhere but the room they were made in. This lists every minted person the registry does not know, from
 *  anywhere, with the id to meet them by. The registry's own matcher (`findExistingNpc`, the one the meet path uses) decides
 *  who is already known, so the block and the meet path cannot disagree; a record re-homed under a met id (`_mergedFrom`) is
 *  known too. Newest mint first; capped. Pure. §174. */
/** CCODE-795 — the names ready for somebody new where they stand: the pools of the people of that country, past everybody this story has and everybody the world was written with. One answer for the telling, for a mind and for a person made on
 *  request, so a name is offered and never coined (Aevi's §9). Pure. */
export function namesFreeHere(character, location, CONTENT, { n = 3 } = {}) {
  const reg = Object.values(character?.npcRegistry || {});
  return offerNames({ pools: CONTENT?.rules?.mintedNames || null, n, from: reg.reduce((s, x) => s + (Number(x?.met) || 0), 0),
    tradition: regionHomeTradition(location?.regionId || null, CONTENT?.traditionIndex || null, CONTENT?.regions || null, CONTENT?.substrateModel?.regionHomeTradition || null),
    known: [character?.name, ...reg.flatMap(x => [x?.name, x?.trueName]), ...activeCompanions(character, CONTENT?.companions).map(c => c?.name), ...Object.values(CONTENT?.npcs || {}).map(p => p?.name)].filter(Boolean) });
}
export function mintedUnmetForGM(character, { max = 16 } = {}) {
  const gen = character?.generated?.npc;
  if (!gen || typeof gen !== "object") return null;
  const reg = character?.npcRegistry || {};
  const merged = new Set(Object.values(reg).map(n => n?._mergedFrom).filter(Boolean));
  const clip = (s, n) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
  const rows = Object.values(gen)
    .filter(n => n && n.id && n.name && !merged.has(n.id) && !findExistingNpc(reg, n.id, n.name))
    .sort((a, b) => (Number(b._gen?.provenance?.day) || -1) - (Number(a._gen?.provenance?.day) || -1))
    .slice(0, max);
  if (!rows.length) return null;
  return rows.map(n => {
    const p = n._gen?.provenance || {};
    const minted = p.day != null ? " · minted d" + p.day + (p.locationId ? " at " + p.locationId : "") + (p.why ? ": " + clip(p.why, 100) : "") : "";
    return "- [" + n.id + "] " + n.name + " — " + clip(n.role, 140) + " · home: " + (n.homeLocation || "unknown") + minted;
  }).join("\n");
}

/** ⛔ SNG-664 §2.1 — KNOWN BEFORE NEW. Aevi: *"Before a stranger is minted, the GM is shown the people this character
 *  already knows who could plausibly be here… The instruction: a person the player has met is never introduced as a
 *  stranger; write the op against their id."*
 *
 *  ⚠️ THIS IS A DIFFERENT QUESTION FROM `npcRegistryDetail`, which sends up to twelve people ranked by BOND. This one
 *  asks who might walk in, and it is short on purpose: a long list is one the model skims. Each row says WHY it is
 *  there, so the GM can weigh it. Null when nobody qualifies, which is the common case. PURE. */
export function couldBeHereForGM(character, { locationId = null, day = null, sceneText = "", locations = {}, npcs = {}, powers = [], max = 6 } = {}) {
  const rows = whoCouldBeHere(character, { locationId, day, sceneText, locations, npcs, powers, max });
  if (!rows.length) return null;
  // ⚠️ AND THE MASTER IS NAMED, NOT ID'D. "answers to power_radiant_plateau" is a line about the database; the GM
  // needs "answers to The Radiant Council", which is what the fiction calls it.
  const nameAnchor = (key) => {
    if (!key) return null;
    const [kind, id] = String(key).split(":");
    if (kind === "power") return (Array.isArray(powers) ? powers : []).find(p => p?.id === id)?.name || id;
    return npcs?.[id]?.name || id;
  };
  // ⛑ `smartClamp`, NOT `slice` — the wiring audit's rawProseCaps ratchet caught the raw one, and it is right: a role
  // cut mid-word hands the GM a typo to read aloud.
  const line = (r) => `- [${r.id}] ${r.nameUnknown ? `${r.name} (name not learned)` : r.name}`
    + `${r.role ? ` — ${smartClamp(r.role, 90)}` : ""}`
    + `${r.answersTo ? ` · answers to ${nameAnchor(r.answersTo)}` : ""}`
    + ` · ${r.why.join("; ")}`;
  return rows.map(line).join(String.fromCharCode(10));
}

/** ⛔ SNG-664 §2.2 — THE QUESTION THE ENGINE HELD. When a stranger's OFFICE matches somebody already known, the meet is
 *  not written: *"a name is a fact; a role overlap is a question."* This is that question, put to the GM.
 *
 *  ⚠️ ONE BEAT LATER, NOT THE SAME BEAT. Aevi's §2.2 asks in the same beat, which means a second model call on every
 *  ambiguous meet — Erik's key, spent on a question. The restate row has carried exactly this shape of "say it again
 *  properly" since §172 and costs nothing, so the question rides there. Null when nothing is held. PURE. */
export function heldMeetsForGM(character) {
  const held = character?.worldState?.heldMeets;
  if (!Array.isArray(held) || !held.length) return null;
  const rows = held.map(h => `- You introduced "${h.name}"`
    + ` — and ${h.candidates.length === 1 ? "this person is already known" : "these people are already known"}: `
    + h.candidates.map(c => `[${c.id}] ${c.name} (${c.why})`).join("; "));
  return `${rows.join("\n")}\n`
    + `⛔ THEY WERE NOT WRITTEN DOWN. Answer in this beat's npcUpdates, once, and the scene goes on either way:\n`
    + `  · the same person → {op:"meet", npcId:"<the KNOWN id above>", sameAs:"<the KNOWN id>", name, role} — and name them as the character knows them\n`
    + `  · a different person → {op:"meet", npcId:"<your id>", distinctFrom:["<the known id>"], name, role} — and you will never be asked about that pair again\n`
    + `⚠️ A person the player has met is never introduced as a stranger. If they are the same, say so; do not invent a second one.`;
}

/** ⛔ SNG-664 §2.2 — AND THE WEAKER SIGNAL IS ASKED, NOT HELD. A LIKENESS match (the same description, not the same
 *  office) mints the person and raises the question, because measured it would hold three unrelated meets for every
 *  two it caught, and holding a meet on a guess stops the world building. PURE. */
export function askedMeetsForGM(character) {
  const asked = character?.worldState?.askedMeets;
  if (!Array.isArray(asked) || !asked.length) return null;
  return asked.map(a => `- "${a.name}" [${a.id}] is described much like `
    + a.candidates.map(c => `[${c.id}] ${c.name} (${c.why})`).join("; ")
    + ` — if they ARE that person, emit {op:"meet", npcId:"${a.candidates[0].id}", sameAs:"${a.candidates[0].id}"} next beat; if not, {op:"update", npcId:"${a.id}", distinctFrom:["${a.candidates[0].id}"]} and it will not be raised again.`).join("\n");
}

/** CCODE-796 (Aevi's F178) — THE LAST THING THAT WAS TOLD, for the beat that opens the next scene. The chronicle has one line of it, and from one line the GM sent somebody home and then had her at the
 *  player's elbow, and left evidence lying that the player had never put down. Null when no scene has just ended. Pure. */
export function lastSceneForGM(character) {
  const was = character?.closedOn, told = was?.lastTurn?.narration; if (!told) return null;
  const there = (was.scene?.npcsPresent || []).map(n => (typeof n === "string" ? n : n?.name ? `${n.name}${n.state ? ` (${n.state})` : ""}` : null)).filter(Boolean);
  return [was.did ? `YOU: "${smartClamp(String(was.did), 300)}"` : null, `GM: ${smartClamp(String(told), 1400)}`, there.length ? `There at the end: ${there.join("; ")}.` : null].filter(Boolean).join("\n");
}
export function restateForGM(character) {
  const lt = character?.activeScene?.lastTurn, undone = (Array.isArray(lt?._notDone) ? lt._notDone : []).slice(0, 4);
  // ⛔ CCODE-1147 (Aevi's Q68, P, Q and R): a telling said a thing had happened and the record doesn't have it. Nobody was told, so the story went on from something that isn't so.
  const unsaid = undone.length ? `TOLD LAST BEAT, AND NOT SO IN THE RECORD: ${undone.join(" ")} Put it right in the telling, plainly and in passing, or send the op again correctly. Do not go on as if it had happened.` : null;
  // CCODE-1156: a reach into the dark is rolled after the telling that made it; what it came to is the next telling's to say
  const out = (Array.isArray(lt?._cameOut) ? lt._cameOut : []).slice(0, 4), came = out.length ? `SETTLED SINCE THE LAST TELLING, AND NOT YET TOLD: ${out.join(" ")} It is so. Begin with it, in the scene and in full, with no numbers.` : null;
  if ((unsaid || came) && !lt._applyFailed) return { failedSteps: [], error: null, touched: [], instruction: [came, unsaid].filter(Boolean).join("\n") };
  if (!lt || !lt._applyFailed) return null;
  const steps = String(lt._applyFailedOp || "unknown").split(",").map(s => s.trim()).filter(Boolean);
  const err = character?._turnApplyError?.message ? String(character._turnApplyError.message).slice(0, 120) : null;
  const touched = [];
  for (const step of steps) {
    const ops = Array.isArray(lt[step]) ? lt[step] : [];
    for (const o of ops.slice(0, 8)) { const who = o?.name || o?.npcId || o?.id || o?.questId || o?.holdingId || null; if (who && !touched.includes(who)) touched.push(String(who).slice(0, 60)); }
  }
  return {
    failedSteps: steps, error: err, touched,
    instruction: `LAST BEAT'S BOOKKEEPING DID NOT LAND: the ${steps.join(", ")} step failed${err ? ` (${err})` : ""}. The prose stood; the state change did not. ` +
      `RESTATE that step's changes THIS beat, in full and as facts already true in the fiction — not as new events${touched.length ? `: ${touched.join(", ")}` : ""}. ` +
      `Emit the same op group again with everything it should carry (names, aliases, facts learned, bonds, status).${came || unsaid ? ` ${[came, unsaid].filter(Boolean).join(" ")}` : ""}`,
  };
}

export function registryKeys(view = null) {
  return GM_CONTEXT.filter(r => !view || r.views.includes(view)).map(r => r.key);
}
