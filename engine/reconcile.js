// reconcile.js — SNG-022. As engine + content-types evolve, existing characters and
// content must be brought up to current: a save from before a feature existed gains
// what it's owed on next login; content authored before a schema field gets it on load.
// Generalizes backfill.js's discipline (versioned, idempotent, one-time, principled)
// into a registry of MIGRATION STEPS run by a single reconcile(entity, kind) pass.
//
// Laws (from the spec, non-negotiable):
//  - IDEMPOTENT: per-entity reconcileVersion gate; running twice changes nothing.
//  - NEVER removes or downgrades; additive only.
//  - DERIVES from durable state, never fabricates history.
//  - Player-facing GRANTS that change power are OFFERED (offers[]), not auto-imposed;
//    purely-additive initializations stay silent.
// backfill.js remains the XP/bonds/practice credit pass (extend, don't replace) —
// reconcile is the umbrella for everything schema/feature-shaped that came after.

import { addHolding, addFeature, setGarrison } from "./holdings.js";
import { recordPledge, pledgeFrom } from "./death.js";   // SNG-653 §1: the vow nobody wrote down
import { seedPowerKnowledge } from "./powers.js";
import { nemesisCandidates } from "./nemesis.js";   // ⛔ SNG-648 §3.5: the shortlist, which is the pure half   // ⛔ CCODE-483: what a character has heard of
import { carriageOf } from "./carriage.js";   // ⛔ step 61: a carriage the one reader that matters declines is no carriage at all        // R49: the forge the fiction built; step 44: the features and the gate
import { canRaiseBand, raiseBand } from "./melee.js";   // R49: the fellowship the fiction already named
import { worldPosForGenerated } from "./worldmap.js";
import { personName, looksLikeRole } from "./names.js";
import { movedBecause } from "./npcgrown.js";   // CCODE-1159
import { sexFromGender, sexUnsaid, normalizeSex, mergePeople, correctKnownNames, knownNameWords } from "./npcs.js";
import { clockWorldPairs, clockNowPair, worldDayOfClockDay } from "./worldtime.js";   // CCODE-878: step 103
import { takeHire } from "./hires.js";   // CCODE-1160: step 109
import { tidyJourneys } from "./journeyplan.js";   // CCODE-794: step 100
import { foldPlayer } from "./partybond.js";   // CCODE-777: somebody else's character is nobody's townsperson
import { holdPurposeOf } from "./assignments.js";   // ✅ Aevi item 13: a charge knows which hold and which purpose it is about   // ⛔ step 75: Erik's ruling — the sex matches the gender, and gender leads   // ⛔ step 73: everyone already met has the name the world knows them by
import { grantMartialKit, retiredBaselineIds } from "./martial.js";
import { applyLadderGrants, applyLadderBonuses } from "./ladder.js";
import { servicedURL } from "./art.js";   // ⛔ step 72: the pictures now ask our own service
import { credit, debit } from "./purse.js";   // R48: the purse has ONE door in, and it records an origin · step 48: and one door out
import { mergeCodexTopics, ensureCodex, applyCodexUpdates, foldTopicsByIdPrefix, seedReferenceTopic } from "./codex.js";   // step 43: the named fold
import { mergeRecovery, mergeReceiptLine } from "./recovery.js";   // step 41: the Settings door's merge, run where every copy passes
import { SNAPSHOTS } from "./recovery_snapshots.js";              // step 41: the overwritten branch, as a diff
import { dedupeQuests, normalizeProse, creditQuestGiver, slugify } from "./quests.js";   // ⛔ step 55: a quest its giver was never credited for
import { settleAspiration, applyNativeGrants } from "./progression.js";   // ⛔ step 72: a renamed origin has to re-run the grant walk, because its version gate already passed   // ⛔ step 56: an aspiration for a craft already in hand   // ⛔ step 55: a quest its giver was never credited for
import { dedupeInventory } from "./inventory.js";
import { inferDomains } from "./traditions.js";
import { fallbackPersonalArc, repairArcNameOn } from "./personalArc.js";
import { seedStandingAtCreation } from "./standing.js";
import { namesMatch, normName } from "./namematch.js";   // ⛑ CCODE-689 N3: the same rule that finds a place by name
import { affiliationOf, regionHomeTradition, buildPeopleVocab, affiliationAt, affiliationWorld } from "./affiliation.js";   // CCODE-413: step 66 runs the whole chain
import { defaultSchoolsForDomains } from "./substrate.js"; // SNG-193b §3.2: seed a school per practised domain on old saves
import { mintableBraidsFor, buildBraidDef, mintBraid, braidTreeFor } from "./braids.js"; // SNG-196: mint the braids a character already earned · ✅ 2026-09-12: braidTreeFor for the template-rank repair
import { findExistingNpc, prettifyNpcName, REGISTRY_CAP, collapseScenePresence, subjectFromCaption, subjectFromSeed, rekeyPerson } from "./npcs.js"; // SNG-199/205: registry + codex backfill
import { bondOf, companionCodexUpdate, companionStageCount } from "./companions.js";
import { wakeTheStuck } from "./aura.js";   // CCODE-998 (Q52 §7.1) // SNG-200: stage + codex backfill
import { isCoercedObjectArtefact, isDescriptiveNotName } from "./state.js"; // SNG-329: the artefact detector, shared with the mint that now refuses it
import { spectrumIdsOf, retireOffAtlasAxes, cleanAxes } from "./spectrum.js";   // CCODE-436: step 70
import { earnAt, saidEarned, startingPurseFloor } from "./money.js";   // CCODE-443: step 71 — the owed purse, paid by place
import { worthOf } from "./purse.js";
import { startingSkills } from "./inventory.js"; // SNG-339b: the training an existing character came with

/* ═══ R27 (ERIK 2026-09-02) — A RENAME TARGET MAY BE CONDITIONED, AND ON TWO DIFFERENT THINGS.
 *
 * ⛔ `to` WAS A STRING AND ONE ENTRY NEEDED IT NOT TO BE. `soma` carried `"second_wind + perfect_motion"`
 * — a plain string naming two crafts, which `known[to]` could never resolve, so the entry parsed, was
 * silently skipped, and read as a migration. ⚠️ THE `+` WAS DOCUMENTATION WEARING A MECHANISM'S CLOTHES.
 *
 * ⚠️ TWO CONDITIONED FORMS, AND THEY CONDITION ON DIFFERENT THINGS — this is R27's whole point:
 *   · `{ byRank: { "1": [...], "2": [...], "3": [...] } }`  — what the holder ACTUALLY HAD
 *   · `{ bySect: { "syllogist": "...", ... }, default: "..." }` — which variant of a split craft is theirs
 *
 * ⛔ `soma` SPLIT BY RANK, NOT BY SECT, AND THE REVERT LOG SAYS SO: "OUTLAST (… Soma r1–r2) and EXECUTE
 * (… Soma r3)". A rank-2 holder never had the strike; granting `perfect_motion` hands them something
 * unearned. A rank-3 holder had both halves, and taking one is a loss they did not choose.
 *
 * ⚠️ THE RESULTING RANKS LIVE IN THE CONTENT, NOT HERE. A target may be a bare id (keep the rank you
 * held) or `{ id, rank }`. ⛔ THE SPLIT RANKS ARE AN INFERENCE — that a soma-3 holder finished
 * second_wind's two ranks and is beginning perfect_motion — SO THEY ARE WRITTEN WHERE A HUMAN CAN SEE
 * AND CHANGE THEM, not buried in engine arithmetic where the inference would be invisible.
 *
 * ⛔ ALL-OR-NOTHING. If any named target is missing from the catalogue the whole entry is skipped:
 * a HALF-migrated split is worse than an unmigrated one, because it looks finished. */
function renameTargets(spec, entry, character, known) {
  const to = spec?.to;
  if (!to) return null;
  const held = Number(entry?.level) || 1;
  let raw = null;
  if (typeof to === "string") raw = [to];
  else if (to.byRank) raw = to.byRank[String(held)] || null;
  else if (to.bySect) {
    // ⚠️ PRIMARY, THEN SECONDARY, THEN TERTIARY, THEN `default`. A character holds three sects and the
    // craft came from one of them; nearest-to-the-player wins, and `default` is what keeps a craft that
    // no variant claims. ⬜ AEVI: this order is mine, not ruled — no content uses `bySect` yet.
    const d = character?.domains || {};
    raw = [d.primary, d.secondary, d.tertiary].map(x => to.bySect[x]).find(Boolean) || to.default || null;
    if (raw && !Array.isArray(raw)) raw = [raw];
  }
  if (!raw) return null;
  const out = (Array.isArray(raw) ? raw : [raw]).map(t =>
    typeof t === "string" ? { id: t, rank: null } : { id: t?.id, rank: Number(t?.rank) || null });
  if (!out.length || out.some(t => !t.id || !known[t.id])) return null;   // ⛔ no target, no rewrite
  return out;
}
/** ⛑ CCODE-689 (Aevi's place-names order, N2): A NOTE A PLAYER READS NAMES A PLACE BY THE NAME ITS RECORD HAS NOW.
 *  Four steps wrote "The Made Gate", "The Pale March Waygate" and "the Ent Grove" as literals, and one of them wrote
 *  the name ONTO THE SAVE'S COPY, which overrode Erik's rename on every save it touched. The record leads; the save's
 *  own copy is next; the literal is only for a load with neither. */
function placeNameNow(ctx, c, id, fallback) {
  return ctx?.content?.locations?.[id]?.name || c?.generated?.location?.[id]?.name || fallback;
}
// ---------- character migration steps (extensible registry) ----------
// Each step: { version, id, playerFacing, apply(entity, ctx) → { notes?, offers?, warnings? } }.
// Steps self-check preconditions and are order-independent; version numbers only gate
// "has this entity seen this step yet" via entity.reconcileVersion.

export const CHARACTER_STEPS = [
  {
    version: 96, id: "content-names-on-saved-places", playerFacing: true,
    // ✅ ERIK 2026-10-08 (through Aevi, place names N3): *"significantly reduce the number of times a name starts with
    // 'The'"*. 62 records took new names and kept the old ones in `aliases`. ⛔ BUT A SAVE HOLDS ITS OWN COPY of a place
    // that came out of play (`generated.location`), and four of the app's readers spread that copy OVER the record, so
    // the copy's old name wins there and the rename never shows.
    // ⛑ THE RECORD'S NAME GOES ONTO THE COPY, AND THE COPY'S OLD NAME INTO THE COPY'S `aliases` — the records' own rule:
    // nothing is lost, and the new name is the one shown.
    // ⛔ ONLY WHEN THEY ARE THE SAME PLACE BY THE RULE THAT FINDS ONE — `namesMatch` against the record's name or an alias.
    // A record another game grew (it shares no object with this save, and may share a slug id) or a shared `_canon` one
    // is never a reason to rename this save's place.
    // ⚡ MEASURED on the seven fixture saves: Silas's holds 14 copies and 9 differ from their record. Eight match and are
    // carried — four of Aevi's renames and four spelling fixes ("Stillwater'S Trouble"). One does not match its record
    // ("North Gate Registry Ossian Office" against "North Gate Registry — Ossian's Office") and is left as it is.
    // ⛑ A HOLD NAMED AFTER ITS PLACE'S OLD NAME takes the new one ("The Made Gate", which step 44 named). A hold has no
    // `aliases` (its schema is closed) and nothing finds a hold by name, so nothing is lost there either.
    // ⚠️ THE NOTE SPEAKS ONLY OF RENAMES. A spelling fix is not news to the player.
    apply(character, ctx = {}) {
      const locs = ctx.content?.locations;
      if (!locs || typeof locs !== "object") return {};
      const sameNorm = (a, b) => !!normName(a) && normName(a) === normName(b);
      const said = new Map();   // old → new, once each, for the note
      const isRename = (rec, was) => !sameNorm(rec.name, was) && (rec.aliases || []).some(a => sameNorm(a, was));
      for (const [id, copy] of Object.entries(character?.generated?.location || {})) {
        const rec = locs[id];
        if (!copy || typeof copy !== "object" || !rec || rec === copy || rec._canon || !rec.name || copy.name === rec.name) continue;
        const was = String(copy.name || "");
        const same = !was || namesMatch(rec.name, was) || (Array.isArray(rec.aliases) && rec.aliases.some(a => namesMatch(a, was)));
        if (!same) continue;
        copy.name = rec.name;
        if (was) {
          const ca = Array.isArray(copy.aliases) ? copy.aliases : [];
          if (!ca.includes(was)) copy.aliases = [...ca, was];
          if (isRename(rec, was)) said.set(was, rec.name);
        }
      }
      for (const h of character?.holdings || []) {
        const rec = h && locs[h.locationId];
        if (!rec || rec._canon || !rec.name || !h.name || h.name === rec.name) continue;
        if (!isRename(rec, h.name)) continue;
        said.set(h.name, rec.name);
        h.name = rec.name;
      }
      if (!said.size) return {};
      const pairs = [...said].map(([was, now]) => `${was} is ${now}`);
      return { notes: [said.size === 1
        ? `A place you know goes by a new name now: ${pairs[0]}. The old name still finds it.`
        : `Places you know go by new names now: ${pairs.slice(0, -1).join(", ")} and ${pairs[pairs.length - 1]}. The old names still find them.`] };
    }
  },
  {
    version: 94, id: "patrolling-is-the-watch", playerFacing: true,
    // ✅ ERIK 2026-10-01 (through Aevi): *"Patrolling merges like Guarding: yes. One watch, the stance is the
    // difference."* ⛑ THE SAME MERGE AS STEP 92, for the same reason: `patrol` reached only `workMods().watch` — the
    // watch `holding.garrison` already feeds — so it was a second door onto one room, and its own line promised eyes
    // on the road that nothing implemented.
    //
    // ⚡ MEASURED BEFORE IT WENT: nobody in any of the 6 live holdings is on patrol, and a patroller and a watcher cost
    // the same 3 a pass, so this moves no one today and changes no keep. It exists for the save written tomorrow by a
    // copy of the app that still had the control.
    apply(character, ctx = {}) {
      void ctx;
      const moved = [];
      for (const h of (character?.holdings || [])) {
        const w = h?.work;
        if (!w || typeof w !== "object") continue;
        const onPatrol = Array.isArray(w.patrol) ? w.patrol.map(String).filter(Boolean) : [];
        if (!onPatrol.length) { if ("patrol" in w) delete w.patrol; continue; }
        const garrison = Array.isArray(h.garrison) ? h.garrison.map(String) : (h.garrison = []);
        for (const id of onPatrol) if (!garrison.includes(id)) garrison.push(id);
        h.garrison = garrison;
        delete w.patrol;
        moved.push(`${onPatrol.length} at ${h.name || h.id}`);
      }
      if (!moved.length) return {};
      return { notes: [`Patrolling and the watch were one job wearing two controls — ${moved.join(", ")} now stand on the watch, at the same wage.`] };
    },
  },
  {
    version: 93, id: "one-charge-one-purpose", playerFacing: true,
    // ⛔ ERIK, IN PLAY 2026-09-30: *"Cy somehow picked up 2 of the same delegation as a job"* and *"It says the legs are
    // being built but no one is at it? Cy… was delegated to work that."* Aevi found the one root behind both: a charge
    // is a JOBS record and a hold's growth is a job on the HOLD, and nothing joined them.
    //
    // ⛑ MEASURED ON HIS SAVE: two assignments, both `cy`, both stamped at world-count 2181 — the same moment — reading
    // "survey and plan expansion of the Standing Annex…" and "full subsurface survey and expansion planning for the
    // Standing Annex…". The id was `npcId::slug(charge)`, so two WORDINGS of one purpose were two records; and
    // `destination` was null on both, so nothing tied either to the Annex, whose `clearing` counted crew + garrison and
    // found nobody.
    //
    // ⛑ THIS DOES BOTH HALVES ON WHAT IS ALREADY THERE: stamp every charge with the hold and purpose it is about, and
    // fold the ones that now collide. The write door (`addAssignment`) keys on purpose from here on.
    apply(character, ctx = {}) {
      const ws = character?.worldState;
      const all = ws?.assignments;
      if (!all || typeof all !== "object") return {};
      const stamped = [], merged = [];
      // ⛑ stamp first, so the fold below can compare what a charge IS ABOUT rather than how it was worded
      for (const a of Object.values(all)) {
        if (!a || a.holdId) continue;
        const about = holdPurposeOf(a.charge, character);
        if (!about) continue;
        a.holdId = about.holdId; a.purpose = about.purpose;
        stamped.push(`${a.npcName || a.npcId} → ${about.holdName}`);
      }
      // ⛔ ONE PER PERSON, PER PLACE, PER PURPOSE — the oldest record wins its id, and the rest fold into it, keeping the
      // furthest progress so nobody loses work they had already done.
      const seen = new Map();
      for (const [key, a] of Object.entries(all)) {
        if (!a?.holdId || !a.purpose) continue;
        const who = a.npcId || (a.bandId ? `band:${a.bandId}` : null);
        if (!who) continue;
        const k = `${who}|${a.holdId}|${a.purpose}`;
        const prior = seen.get(k);
        if (!prior) { seen.set(k, { key, a }); continue; }
        const [keep, drop] = (Number(a.stampedAtWorldCount) || 0) < (Number(prior.a.stampedAtWorldCount) || 0)
          ? [{ key, a }, prior] : [prior, { key, a }];
        keep.a.progress = Math.max(Number(keep.a.progress) || 0, Number(drop.a.progress) || 0);
        delete all[drop.key];
        seen.set(k, keep);
        merged.push(`${keep.a.npcName || keep.a.npcId} at ${keep.a.holdId}`);
      }
      if (!stamped.length && !merged.length) return {};
      const said = [];
      if (merged.length) said.push(`${merged.length} doubled charge${merged.length === 1 ? "" : "s"} folded into one (${[...new Set(merged)].join(", ")})`);
      if (stamped.length) said.push(`${stamped.length} charge${stamped.length === 1 ? "" : "s"} now count toward the work ${[...new Set(stamped.map(s => s.split(" → ")[1]))].join(", ")} is doing`);
      return { notes: [`A charge to grow one of your holds IS that hold's growth job now — ${said.join("; ")}.`] };
    },
  },
  {
    version: 92, id: "guarding-is-the-watch", playerFacing: true,
    // ✅ ERIK 2026-09-30: *"yes, merge guarding into the watch - proceed."*
    //
    // ⛑ THEY WERE ONE MECHANISM WEARING TWO CONTROLS. `workMods().watch` folded everyone at Guarding into the same
    // watch `holding.garrison` feeds, and the `guard` kind reached nothing else — so the hold's card offered "post a
    // guard" and "put someone to Guarding" as if they were different jobs. They were not.
    //
    // ⛔ AND A RETIRED KIND STRANDS WHOEVER WAS ON IT: not counted by the watch, not assignable, not rendered. Anyone
    // the save still holds at `work.guard` is posted to the watch itself, which is where they already effectively were.
    // ⚡ Measured at the ruling: zero people in any live save were on guard-work, so for today this moves nobody — which
    // is exactly when a migration is cheap to write.
    apply(character, ctx = {}) {
      const moved = [];
      for (const h of (character?.holdings || [])) {
        const w = h?.work;
        const was = Array.isArray(w?.guard) ? w.guard.filter(Boolean).map(String) : [];
        if (!was.length) { if (w && "guard" in w) delete w.guard; continue; }
        const on = new Set((Array.isArray(h.garrison) ? h.garrison : []).map(String));
        for (const id of was) if (!on.has(id)) { h.garrison = [...(h.garrison || []), id]; on.add(id); }
        delete w.guard;
        moved.push(`${was.length} at ${h.name || h.id}`);
      }
      if (!moved.length) return {};
      return { notes: [`Guarding and standing the watch are one job now — whoever was put to Guarding is on the watch itself: ${moved.join(", ")}.`] };
    },
  },
  {
    version: 91, id: "one-route-becomes-one-run", playerFacing: true,
    // ✅ SNG-665 §3 — ERIK 2026-09-29: *"No — a keeper does NOT hold the entire stock while a trade route runs."*
    //
    // ⛔ THE WITHDRAWN RULE WAS MINE AND IT COST HIM 26 PASSES. One `route` per hold, and while it stood the keeper sold
    // nothing: Loki's THRIVING Annex earned nothing while paying its keep every pass, because its cart is 75.7 days each
    // way. He reported it as lost income; this is the ruling, and the shape that replaces it lets a run ask for PART of
    // a pass instead of all of it.
    //
    // ⛑ THE ROUTE BECOMES ONE RUN asking for the whole pass's product less the upkeep reserve — so a save that was
    // mid-run keeps running to the same place with the same carriers, and starts selling the remainder at home next
    // pass. ⚠️ The cart that is ALREADY ON THE ROAD is claimed by the new run (`runId`), or the run would count no cart
    // of its own, send a second one, and the hold would have two carts where the player set one.
    apply(character, ctx = {}) {
      const moved = [];
      for (const h of (character?.holdings || [])) {
        const r = h?.route;
        if (!r || !r.toId) continue;
        if (!Array.isArray(h.runs)) h.runs = [];
        const id = `run-${r.toId}${r.by ? `-${r.by}` : ""}`.slice(0, 64);
        if (!h.runs.some(x => x && x.id === id)) {
          h.runs.push({
            id, toId: r.toId, units: 0,          // ⛑ 0 means "whatever is free after the keep" — see below
            crew: Array.isArray(r.crew) ? [...r.crew] : [],
            setDay: r.setDay ?? null, lastDepartureDay: r.lastDepartureDay ?? null,
            runs: Math.max(0, Number(r.runs) || 0), gathered: {}, wholeProduct: true,
            ...(r.by ? { by: r.by, cut: Number(r.cut) || 0, guards: Number(r.guards) || 0, knowsGates: !!r.knowsGates } : {}),
          });
        }
        // ⛔ THE CART ALREADY WALKING BELONGS TO THIS RUN. Without this the run sees no cart of its own and sends a
        // second one next pass, and the player who set one run has two on the road.
        for (const c of (character.caravans || [])) {
          if (c && c.holdingId === h.id && !c.runId && (c.status === "travelling" || c.status === "returning")) c.runId = id;
        }
        delete h.route;
        moved.push(`${h.name || h.id} → ${r.toId}`);
      }
      if (!moved.length) return {};
      return { notes: [`Your holds no longer keep everything back for the cart — each run now takes a share of what a pass makes and the keeper sells the rest at home. Carried over: ${moved.join(", ")}.`] };
    },
  },
  {
    version: 90, id: "the-name-the-scene-taught-itself", playerFacing: true,
    // ⛔ ERIK, PLAYING LOKI (2026-09-28), with a screenshot of ONE beat carrying both spellings: *"why does the GM
    // sometimes spell the name 'Halfvex'?"*
    //
    // ⛑ BECAUSE A BEAT DID, AND THE BEAT BEFORE IT IS IN THE PROMPT. `gm.js` puts the FULL narration of the last three
    // turns into every prompt, so a slip stored in `activeScene.turns[].narration` is read back and repeated — and
    // re-stored. Measured: "Halfvex" sits in exactly two fields of his save and they are the same text twice (one turn's
    // narration and the `lastTurn` copy), while the correct name appears 91 times, INCLUDING that same turn's summary,
    // its choice labels, and its own `npcUpdates[0].name`. The model wrote the structured half right and drifted in the
    // prose half of one generation; the scene then taught it to itself.
    //
    // ⚠️ THE WRITE DOOR (app.js, beside the sceneSummary coercion) STOPS THE NEXT ONE. This clears the one already in
    // the window, because otherwise the fix cannot take effect until the drift scrolls out of the prompt on its own.
    // ⛑ `correctKnownNames` is the same function the write door calls, with the same guards — one character, a shared
    // opening, never a person this beat is minting, never a word two different people answer to. Across all 16 saves it
    // touches 2 strings.
    // ⛔ `apply`, NOT `run`, AND `{ notes: [] }`, NOT `{ note }`. The runner calls `step.apply(entity, ctx)` and reads
    // `r.notes?.length`. My first cut named the method `run`, so `step.apply` was undefined, calling it threw, the
    // catch held `reconcileVersion` BELOW this step, and it would have retried forever on every load with its warning
    // going to a console nobody reads. ⚠️ The third distinct way I have proved a reconcile step against something that
    // is not the runner — and my own driver hid it, calling `reconcile(clone, {})` so `{}` landed where `kind` goes and
    // the registry resolved to an EMPTY list. Zero steps ran, and I read that as "the step did nothing".
    apply(character, ctx = {}) {
      const scene = character?.activeScene;
      if (!scene) return {};
      const introduced = (scene.lastTurn?.npcUpdates || []).map(u => u?.name);
      const vocab = knownNameWords(character, { content: ctx?.content || null });
      const fixed = [];
      const mend = (holder, key) => {
        const was = holder?.[key];
        if (typeof was !== "string" || !was) return;
        const r = correctKnownNames(was, character, { introduced, vocab });
        if (!r.fixed.length) return;
        holder[key] = r.text;
        fixed.push(...r.fixed);
      };
      for (const turn of (Array.isArray(scene.turns) ? scene.turns : [])) mend(turn, "narration");
      mend(scene.lastTurn, "narration");
      if (!fixed.length) return {};
      const said = [...new Set(fixed.map(f => `"${f.was}" → ${f.now} (${f.person})`))].join(", ");
      return { notes: [`The scene had taught itself a misspelling — set right: ${said}.`] };
    },
  },
  {
    version: 89, id: "one-person-one-record", playerFacing: true,
    // ✅ SNG-664 §3 — ERIK, PLAYING LOKI (2026-09-28): *"we aren't crisp on our minted people not being duplicated
    // yet. In this case, Loki got the generic person, then the named one, and now the same person the GM introduced
    // again... we need to make it so that the person gets minted ONCE and correctly."*
    //
    // ⛔ THE MATCHER WAS FIXED GOING FORWARD AND NOTHING REPAIRED WHAT WAS ALREADY THERE. CCODE-514 taught
    // `findExistingNpc` to read `trueName`, which is why no new save forks that way — and the pair it was written for
    // is still sitting in Loki's registry as two women.
    //
    // ⛑ TWO THINGS HAPPEN HERE, and they are different in kind:
    //   · A RULE, live for every save from now on: a record still marked `nameUnknown` whose `trueName` or alias
    //     slug-matches another record's NAME is that person. Exactly one candidate, never one marked `distinctFrom`.
    //     ⚠️ Dry-run across all 16 saves before it was written: it fires on two pairs, both Loki's, 0 ambiguous.
    //   · A NAMED REPAIR, for one pair no rule can reach: "Radiant authority sent to intercept", "Corm Whitlock" and
    //     "Vail Langley" share no name, alias or trueName, so nothing mechanical joins them. Erik confirmed it in
    //     play and the GM's own place history agrees. Guarded to the save that holds both ids.
    //
    // ⚠️ AND A THIRD RECORD AEVI'S SCAN MISSED, because it looked at `trueName` and not at aliases:
    // `enforcer-of-seraphine-s-will` is Vail Langley's own recorded alias, minted again as a person. The rule finds it.
    //
    // Every write goes through `mergePeople` — one writer, idempotent — so nothing here knows how a merge works.
    apply: (c, ctx) => {
      const reg = c?.npcRegistry;
      if (!reg || typeof reg !== "object") return {};
      const day = ctx?.day ?? null;
      const slug = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const notes = [], warnings = [];
      const rows = () => Object.entries(reg).filter(([, n]) => n && typeof n === "object");
      const distinct = (a, b) => (Array.isArray(a.distinctFrom) && a.distinctFrom.some(x => slug(x) === slug(b.id)))
        || (Array.isArray(b.distinctFrom) && b.distinctFrom.some(x => slug(x) === slug(a.id)));
      const fold = (keepId, dropId, why) => {
        const r = mergePeople(c, keepId, dropId, { why, day });
        if (r.ok && !r.already) notes.push(r.news);
        else if (!r.ok && r.why) warnings.push(`${dropId}: ${r.why}`);
        return r;
      };

      // ── the rule · a stranger whose own trueName or alias IS somebody's name
      for (const [sid, s] of rows()) {
        if (!s.nameUnknown) continue;
        const claims = [s.trueName, ...(Array.isArray(s.aliases) ? s.aliases : [])].filter(Boolean).map(slug);
        if (!claims.length) continue;
        const hits = rows().filter(([kid, k]) => kid !== sid && !k.nameUnknown && k.name
          && claims.includes(slug(k.name)) && !distinct(s, k));
        // ⚠️ TWO CANDIDATES IS A QUESTION, NOT A MERGE. Guessing between two people is worse than waiting.
        if (hits.length !== 1) {
          if (hits.length) warnings.push(`${sid} could be ${hits.length} different people — left as it is`);
          continue;
        }
        fold(hits[0][0], sid, "the stranger's own true name is that person's name");
      }

      // ── the rule, the other way round · a person's recorded alias, minted again as a record
      for (const [kid, k] of rows()) {
        if (k.nameUnknown) continue;
        const aliases = (Array.isArray(k.aliases) ? k.aliases : []).map(slug);
        if (!aliases.length) continue;
        for (const [sid, s] of rows()) {
          if (sid === kid || !s.name || !aliases.includes(slug(s.name)) || distinct(s, k)) continue;
          // ⚠️ ONLY THE PLAINLY THINNER RECORD. A record with a bond of its own, or met more than once, is somebody
          // the player has a relationship with — that is a question for them, not a repair.
          if ((Number(s.relationship) || 0) > 0 || (Number(s.met) || 0) > 1) {
            warnings.push(`${sid} matches ${kid}'s own alias but has a bond of its own — left as it is`);
            continue;
          }
          fold(kid, sid, "it is that person's own recorded alias, minted again as a record");
        }
      }

      // ── the named repair · one woman, met at the Post and again at the Made Gate on the same day
      if (reg["radiant-agent-whistling-woman"] && reg["radiant-agent-seraphine-s-hand"]) {
        fold("radiant-agent-seraphine-s-hand", "radiant-agent-whistling-woman",
          "Erik confirmed in play that the Radiant agent at the Post and Vail Langley are one woman; the GM's own place history agrees");
      }

      if (!notes.length && !warnings.length) return {};
      return { ...(notes.length ? { notes } : {}), ...(warnings.length ? { warnings } : {}) };
    }
  },
  {
    version: 88, id: "the-gate-that-moved-out-of-town", playerFacing: true,
    // ✅ SNG-663 §2b — A GATE FOUND IS A GATE FOUND. Erik ruled a yard outside every settlement whose gate stood in
    // it, so fifteen cities handed their `waygate` flag to a yard an hour and a half down the road.
    //
    // ⛔ MEASURED ON THE LIVE SAVES BEFORE THE FLAG MOVED: matching ids alone took HALF the discovered gates in the
    // world away — Loki 18 down to 9, Silas 4 down to 2, Brynjar 3 down to 1 — and three saves were STANDING in a city
    // whose gate had just walked out of it. A character who had been to the gate at Cairnhold had been to THAT gate;
    // the ledger has to say so under the id the gate now carries.
    //
    // ⚠️ THE ROUTING HALF IS A READER, NOT THIS STEP. `knowsGate` in engine/waygate.js counts the yard of a town you
    // know, so aiming, planning and the GM block are right for every character including ones made after today. This
    // step is the DISCOVERY LEDGER — what the map draws and where travel says you have been — and the two are
    // different questions with the same answer. Idempotent; silent when the world has no yards.
    apply: (c, ctx) => {
      const locs = ctx?.content?.locations || {};
      if (!Array.isArray(c?.knownPlaces) || !c.knownPlaces.length) return {};
      const known = new Set(c.knownPlaces);
      const gained = [];
      for (const l of Object.values(locs)) {
        // the yard carries the flag and names its town; the town is what a save's ledger holds
        if (!l || !l.gateYardFor || !l.waygate) continue;
        if (!known.has(l.gateYardFor) || known.has(l.id)) continue;
        c.knownPlaces = [...c.knownPlaces, l.id];
        known.add(l.id);
        gained.push(l.name || l.id);
      }
      if (!gained.length) return {};
      const where = gained.length === 1 ? gained[0] : `${gained.slice(0, -1).join(", ")} and ${gained[gained.length - 1]}`;
      return { notes: [`The gates you had found have been moved out past the walls, into yards, and nothing arrives in a market square any more — you know the way to ${where}.`] };
    }
  },
  {
    // ⚠️ VERSION 87, NOT 72. I numbered this 72 because the array's FIRST entry is 71 — and the array is not sorted:
    // `topReconcileVersion` is 86, and 72 is already `pictures-to-our-service`. A step numbered below a save's
    // `reconcileVersion` is never run, so the three saves this exists for would never have been repaired and nothing
    // would have said so. Caught by asking the runner what the top version was instead of reading the top LINE.
    version: 87, id: "the-renamed-people", playerFacing: true,
    // ⛔ SNG-658 §2 — AN ORIGIN ID THAT NO LONGER EXISTS COSTS A CHARACTER THEIR PEOPLE'S CRAFTS.
    //
    // Measured on the sixteen saves: three carry `origin: "valley"` or `"radiant"`, and the ids are `valleyfolk` and
    // `radiant_plateau`. `originRecord()` returns `{}` for them — no homeRegion, no starting place, no innate
    // substrate seed — and `nativeGrantIdsFor` gates on `folkOriginIds.includes(character.origin)`, so a Valleyfolk
    // whose record still says "valley" is handed NOTHING. ⚡ That is the exact defect OI-9 closed (Erik, 2026-08-31:
    // "wire `folkAccessible` to derive Valleyfolk starting pool"), still live on two saves because the rename came
    // after the fix.
    //
    // ⛑ THE RENAME IS DERIVED, NEVER A TYPED MAP: the stored id must match NO origin, and exactly ONE origin id
    // must begin with it. "valley" → valleyfolk, "radiant" → radiant_plateau, both unique. ⚠️ If two ever match, the
    // record is left exactly as it is and a warning says so — guessing between two peoples is worse than waiting.
    //
    // ⚠️ AND RENAMING ALONE GIVES NOTHING BACK. `retroNativeGrants` is gated at `nativeGrantsVersion >= 2` and those
    // saves already carry it, so the grant walk would never run again. This step runs it itself, with the corrected
    // origin, and says what it handed over — capacity given back silently is indistinguishable from a bug.
    apply: (c, ctx) => {
      const stored = String(c?.origin || "");
      if (!stored) return {};
      const origins = ctx?.content?.origins || [];
      if (!origins.length || origins.some(o => o && o.id === stored)) return {};
      const matches = origins.filter(o => o && String(o.id).startsWith(stored)).map(o => o.id);
      if (matches.length !== 1) {
        return { warnings: [`origin "${stored}" matches ${matches.length} of the ${origins.length} peoples \u2014 left as it is`] };
      }
      const to = matches[0];
      c.origin = to;
      const name = origins.find(o => o.id === to)?.name || to;
      const notes = [`Your people's name in the records was the old one \u2014 you are ${name}, and always were.`];
      // ⛑ and the crafts that were withheld while the name was wrong
      try {
        const granted = applyNativeGrants(c, ctx?.content?.rules || {});
        if (granted?.length) notes.push(`By right of your people, basics that were withheld while the record was wrong are yours: ${granted.join(", ")}.`);
      } catch { /* a grant walk never blocks a load */ }
      return { notes };
    }
  },
  {
    version: 71, id: "the-owed-purse", playerFacing: true,
    // ⛔ CCODE-443 — ERIK 2026-09-19: "backfill the saves to the floor and credit them like we did for silas for their deeds." Aevi's
    // application (REPLY_aevi_purse_ruling_and_backfill §3), two payments that STACK: THE FLOOR — the start they were owed and never got,
    // `max(worth, floor)`, never added on top — and THE SETTLEMENT — 8 a deed, R48's rate, FLAT, never weighted by what the deed was
    // (DIRECTIVE_SNG-280). ⛑ Both through `earnAt`, in the money of where the character stands now — never a direct write, which would bring
    // back the crystal hardcode CCODE-437 removed. Two lines: the floor as a backfill, the settlement as arrears. ⛔ SILAS IS UNTOUCHED: he
    // was settled at R48 (step 36) and stands far above every floor. ⚠️ A background the table does not name is asked, never assigned —
    // the settlement pays, the floor waits (`worldState.purseFloorAsked`).
    apply: (c, ctx) => {
      if (!c || c.id === "char-mrhs8286") return {};
      const eco = ctx?.content?.rules?.economy || null;
      const here = c.currentLocationId || null;
      const rid = ctx?.content?.locations?.[here]?.regionId || c.generated?.location?.[here]?.regionId || c.customLocations?.[here]?.regionId || null;
      const worth = Number(worthOf(c.purse || {}, eco)?.totalInCrystal) || 0;
      const floor = startingPurseFloor(c.background, eco);
      const deeds = Array.isArray(c.deeds) ? c.deeds.length : 0;
      const notes = [];
      if (floor != null && floor > worth) {
        const e = earnAt(c, floor - worth, rid, eco, { origin: "backfill" });
        if (e?.ok && e.amount > 0) notes.push(`The starting purse you were owed and never given: ${saidEarned(e)} — what your old life carried out with you.`);
      }
      if (floor == null && c.worldState) c.worldState.purseFloorAsked = String(c.background || "(none)");
      if (deeds > 0) {
        const e = earnAt(c, deeds * 8, rid, eco, { origin: "arrears" });
        if (e?.ok && e.amount > 0) notes.push(`${saidEarned(e)} in arrears for ${deeds} deed${deeds === 1 ? "" : "s"} on your record — pay for work already done, which nobody had counted.`);
      }
      return notes.length ? { notes } : {};
    }
  },
  {
    version: 70, id: "axes-off-the-atlas", playerFacing: false,
    // ⛔ CCODE-436 — THE PHANTOM AXIS. 13 of 16 saves carried `alignment.spectrumId` — the GM schema's placeholder, returned literally on
    // its choices and drifted into by every one the player took — and three carried `spectrum` and `value`. Every reader read them: the
    // roll's self-fit is a cosine over the union of keys, and the GM is shown the whole fingerprint. ⛑ Additive in the only sense that
    // matters here — nothing is lost: an off-atlas value moves to `_retiredAxes`, as Aevi kept SNG-633's ("every value is preserved…
    // so nothing is lost if they are ever made real"). The beat on screen is the GM's offer, cleaned as a new one is at intake.
    apply: (c, ctx) => {
      const ids = spectrumIdsOf(ctx?.content);
      retireOffAtlasAxes(c, ids);
      for (const ch of (Array.isArray(c?.activeScene?.lastTurn?.choices) ? c.activeScene.lastTurn.choices : [])) {
        if (ch && ch.axes && typeof ch.axes === "object") ch.axes = cleanAxes(ch.axes, ids).axes;
      }
      return {};
    }
  },
  {
    version: 69, id: "a-blank-last-beat", playerFacing: false,
    // ⛔ CCODE-427 — WHAT THE FIRE TESTS LEFT. Before they were sealed, every fire test saved its COPY, so the stored last turn became a
    // fire test's — no narration, no choices — and a reload opened on a blank beat. ⚑ Cellaceron's copy under Erik's key has carried one
    // since 2026-09-13. ⛑ Additive, like every step here: the empty narration is filled from the scene's last narrated beat, and nothing
    // is removed. Silent — a player is owed the beat they last read, not an account of why it was missing.
    apply: (c) => {
      const sc = c?.activeScene, lt = sc?.lastTurn;
      if (!lt || String(lt.narration || "").trim() || (Array.isArray(lt.choices) && lt.choices.length)) return {};
      const beat = [...(sc.turns || [])].reverse().find(t => String(t?.narration || "").trim());
      if (!beat) return {};
      lt.narration = beat.narration;
      if (!lt.sceneSummary && beat.summary) lt.sceneSummary = beat.summary;
      return {};
    }
  },
  {
    version: 68, id: "the-people-erik-named", playerFacing: true,
    // ⛔ CCODE-423 — ERIK 2026-09-18: "yes join Aevi and Fendt, Sable is not the legend... she is someone pursuing the deep dark for
    // loki's quest." Cellaceron's Aevi IS Aevi the Watcher (both copies of that save carry the id); Usnea's Fendt IS Fendt, the
    // filtration supervisor; Loki's Sable — "the person who came willingly from the city to the Unlit Deep" — is NOT Sable the runner,
    // and Erik names her a woman (the record said gender unknown). And of Silas's Cassiel Ord: "he knew Veth for years as a warden" —
    // carried as a fact on both of them, in his words, because a person already met is read from the registry, not from the authored
    // record (his rung, 15, is Aevi's to set: `tier: "leader"`). ⚠️ Idempotent by the records themselves, not only by the version.
    apply: (c) => {
      const reg = c?.npcRegistry || {};
      const notes = [];
      const ruled = { authoredId: null, fromId: null, day: null, ruledBy: "erik-2026-09-18" };
      if (c?.id === "char-mr4ejo8c" && reg.aevi && !reg.aevi_the_watcher && rekeyPerson(c, "aevi", "aevi_the_watcher").ok) {
        reg.aevi_the_watcher.linkedByReveal = { ...ruled, authoredId: "aevi_the_watcher", fromId: "aevi" };
        notes.push("Aevi is the Aevi the world knows — the watcher the whole valley has seen. One record now.");
      }
      if (c?.id === "char-mr6eq1a5" && reg["fendt-filtration-engineer"] && !reg.fendt && rekeyPerson(c, "fendt-filtration-engineer", "fendt").ok) {
        reg.fendt.linkedByReveal = { ...ruled, authoredId: "fendt", fromId: "fendt-filtration-engineer" };
        notes.push("Fendt, the filtration engineer, is the Fendt the world knows. One record now.");
      }
      const sable = c?.id === "char-mrum8y4d" ? reg["taken-person"] : null;
      if (sable && !(Array.isArray(sable.distinctFrom) && sable.distinctFrom.includes("sable_the_runner"))) {
        sable.distinctFrom = [...new Set([...(Array.isArray(sable.distinctFrom) ? sable.distinctFrom : []), "sable_the_runner"])];
        if (!sable.gender || sable.gender === "unknown") { sable.gender = "woman"; sable.pronouns = "she/her"; }
        notes.push("Sable, who came from the city to the Unlit Deep, is her own person — not the runner the stories tell of.");
      }
      const cassiel = c?.id === "char-mrhs8286" ? reg["cassiel-ord"] : null, veth = cassiel ? reg["veth-ondra"] : null;
      const CASSIEL_FACT = "Knew Veth for years as a warden.", VETH_FACT = "Cassiel Ord knew her for years as a warden.";
      if (cassiel && veth && !(cassiel.knownFacts || []).includes(CASSIEL_FACT)) {
        cassiel.knownFacts = [...(cassiel.knownFacts || []), CASSIEL_FACT];
        if (!(veth.knownFacts || []).includes(VETH_FACT)) veth.knownFacts = [...(veth.knownFacts || []), VETH_FACT];
        notes.push("Cassiel Ord and Veth go back years — he knew her as a warden.");
      }
      return notes.length ? { notes } : {};
    }
  },
  {
    version: 67, id: "halvex-is-one-man", playerFacing: true,
    // ⛔ CCODE-421 — ERIK 2026-09-18, on Loki's Halvex: "I like the one man hiding story... i thought of him as more of a chaos agent -
    // like a broken wright... Either way I want to keep Loki's play as canon AND adapt the authored legend to explain it."
    // ⚑ MEASURED: Loki's GM met "the Churn-Revel orchestrator" on d3 and revealed him as Halvex Coil on d4 — the name of the world's
    // legend (`halvex_coil`), so ONE man had TWO records: the world's (wounded by The Appetite, his arcs, his tenure) and Loki's (twelve
    // meetings, the bond, the portraits Erik redrew). Every reference moves to the legend's id through `rekeyPerson` (13 of them: the
    // registry, the company, the codex page and a link to it, three pictures, a world-state backlog, the portrait keys); the old id stays
    // on `formerIds`. ⚠️ His prose is untouched — the legend is what gets rewritten (Aevi, po/CCODE_20260918_halvex_is_one_man.md). Loki only.
    apply: (c) => {
      if (c?.id !== "char-mrum8y4d") return {};
      const reg = c.npcRegistry || {};
      if (!reg["churn-revel-orchestrator"] || reg.halvex_coil) return {};
      const r = rekeyPerson(c, "churn-revel-orchestrator", "halvex_coil");
      if (!r.ok) return {};
      reg.halvex_coil.linkedByReveal = { authoredId: "halvex_coil", fromId: "churn-revel-orchestrator", day: 4, ruledBy: "erik-2026-09-18" };
      return { notes: ["Halvex Coil is one man: the one at your side is the Halvex Coil the world knows — his page, his pictures and his place in your company carry his name now."] };
    }
  },
  {
    version: 66, id: "everyone-you-know-practises-something", playerFacing: false,
    // ⛔ CCODE-413 — ERIK: "Aldric and Dara are not lvl 1 riff raff... they're people of note at Millbrook... they should be built up
    // just like any other NPCs - they get skills. We probably want to take a look across the board at NPCs and see who has NOT been
    // skilled up through the NPC sheet build process - find and address the gaps."
    // ⚑ MEASURED: 51 of the 108 people met across the saves, and 5 of the 37 the game grew, had NO domains — so the kit draw had
    // nothing to draw from and each fought with a plain strike. Step 11 was meant to affiliate them and ran a shorter copy of the
    // chain (no region map, no regions, no distance rung), so the valley answered nothing; it is stamped done on every save and will
    // never run again. This is the same fill with the whole chain (`affiliationAt`), found from wherever the person was met —
    // including places the game grew, which step 11 could not see at all.
    // ⛑ Additive and idempotent: only a record with no domains is touched; a people is never invented. Silent: it grants the player
    // nothing — it makes the people they know able to do what their country does.
    apply: (c, ctx) => {
      const content = ctx?.content || {};
      const idx = content.traditionIndex;
      if (!idx?.byId) return {};
      const opts = affiliationWorld(content, buildPeopleVocab({ npcs: content.npcs || {} }));   // ⛔ CCODE-716: the one world
      const placeOf = (id) => (id && (content.locations?.[id] || c.generated?.location?.[id])) || null;
      const fill = (rec) => {
        if (!rec || typeof rec !== "object" || rec.domains) return;
        // ⚠️ HOME GROUND FIRST — where they are from, then where the story first put them, then where they were last seen. ⚑ 13 of
        // the 31 people with both places recorded were last seen somewhere else; Dara Holt, the Ditch-Mother of Millbrook, was last
        // seen at the Crossing and would have practised the Centre's craft rather than her valley's.
        const at = rec.homeLocation || rec.firstMet?.locationId || rec.lastSeen?.locationId || rec.locationId || null;
        const a = affiliationAt(rec, { ...opts, location: placeOf(at) });
        if (a.domains) { rec.domains = a.domains; rec.domainsSource = a.domainsSource; if (a.domainsVia) rec.domainsVia = a.domainsVia; }
        if (a.people && !rec.people) { rec.people = a.people; rec.peopleSource = a.peopleSource; }
      };
      for (const rec of Object.values(c.npcRegistry || {})) fill(rec);
      for (const rec of Object.values(c.generated?.npc || {})) fill(rec);
      return {};
    }
  },
  {
    version: 65, id: "a-calmer-valley-for-adelheid", playerFacing: false,
    // ⛔ CCODE-410 — ERIK, OF COURTNEY'S GAME: "remove the swarm attack for now." ⚑ Her queue held a glimmerling swarm, rolled at a
    // store in a game set to calm pacing, right behind Sister Vreni's invitation. ⚠️ SCOPED TO ADELHEID BY ID: it is his decision
    // about one player's game, not a rule for anyone else's.
    // ⚠️ A PAUSE, NOT A DELETION, and additive like every step here: `threatsPaused` stops the producer (which re-rolls on every
    // refresh, so removing the one swarm would have lasted until the next roll) and makes a queued threat stop applying, so the next
    // pull prunes it. Lifting it is removing the field. ⛑ A reconcile step rather than an edit to the save file, because an edit to a save
    // somebody is playing races their open tab and the lower revision loses; this runs in the PLAYER'S OWN tab, on the next load. Silent: nobody is
    // told that a beast was taken off their road.
    apply: (c) => {
      if (String(c?.id) !== "char-mr5ns3hh") return {};
      const ws = c.worldState || (c.worldState = {});
      if (!ws.threatsPaused) ws.threatsPaused = { by: "erik", why: "Courtney's game, for now" };
      return {};
    }
  },
  {
    version: 64, id: "an-arc-name-is-a-name", playerFacing: false,
    // ⛔ SNG-587 O3 (Aevi, from reading Brook's save) — THE SAVES WRITTEN BEFORE THE GUARD. `bio.hometown` holds a free-text answer to
    // "where are you from", `titleize` ran over the lot, and an arc title came out 356 characters long containing `Isn'T`. The engine
    // refuses it now (`arcTitle` → `looksLikeAPlace`), and Brook's Chernak was repaired by hand — ⚠️ BUT ERIK'S LOKI WAS NOT: his still
    // reads "The Thread of He Doesn'T Know, But He'S A Construct From The Time Before The Transition. His Parents…", and the same 188
    // characters are the TITLE OF THE QUEST in his log, because the quest record is made from the arc's name.
    // ⛑ Silent, because it is a repair: the name it lands on is the one a character born today would have.
    apply: (c) => {
      const fixed = repairArcNameOn(c);
      return fixed ? { notes: [`your thread's title reads as a title again — "${fixed.now}"`] } : {};
    }
  },
  {
    version: 63, id: "one-person-one-stack", playerFacing: true,
    // ⛔ ERIK, IN PLAY: "Vessin has so many duplicate stacks… sometimes it seems like the characters gallery
    // images aren't tied to the codex entry and images — they need to be… the person merging should be working
    // better."
    //
    // ⚑ MEASURED ON HIS SAVE: 60 gallery entries and only 27 carry a `subjectId`. `galleryStacks` keys on
    // `kind:subjectId` when there is one and on `solo:<url>` when there is not — so a picture with no subject is
    // its own stack of one, and Vessin came out as six stacks of one woman.
    //
    // ⛑ THE MERGE HE IS ASKING FOR HAS ALREADY HAPPENED — IN THE REGISTRY. `churn-revel-orchestrator` is Halvex
    // Coil and carries "The Churn-Revel orchestrator" in his aliases; `traveler-woman` is Vessin Tallow-bark.
    // ⚠️ The pictures never heard, because a caption is a name frozen at the moment it was written and the
    // person kept living — and because the bond suffix ("— devoted", "· courting") made one person two captions.
    //
    // ⚠️ PERSON PICTURES ONLY. A moment is a moment and a beast is a beast: the Churn-Revel's own MOMENT and the
    // beast drawn of it must NOT fold into the man who orchestrated it, and they do not — only `portrait`,
    // `figure` and `npc` are touched.
    //
    // ⛔ AND IT NEVER GUESSES. Resolution is the registry's alias-aware matcher and nothing else. Erik's two
    // "Vessin of the Long Bough" tiles stay their own, because that name is in no record — she was renamed
    // before the rename path kept aliases, and only he can say they are the same woman. The note says so and
    // points at the merge tool rather than folding them in on a resemblance.
    apply: (c) => {
      const reg = c.npcRegistry || {};
      const gallery = Array.isArray(c.gallery) ? c.gallery : null;
      if (!gallery || !Object.keys(reg).length) return {};
      const PERSONISH = new Set(["portrait", "figure", "npc"]);
      const joined = new Map();     // registry id -> how many tiles came home
      let unresolved = 0;
      for (const e of gallery) {
        if (!e || !PERSONISH.has(String(e.kind))) continue;
        // ⛑ ALREADY RIGHT IS LEFT ALONE. A tile whose subject already resolves to a person in the registry is
        // not rewritten — the repair only speaks into silence.
        const already = e.subjectId ? subjectFromSeed(e.subjectId, reg) : null;
        if (already && e.subjectKind === "npc" && e.subjectId === already) continue;
        const id = already || subjectFromCaption(e.caption, reg);
        if (!id) { unresolved++; continue; }
        if (e.subjectKind === "npc" && e.subjectId === id) continue;
        e.subjectKind = "npc";
        e.subjectId = id;
        joined.set(id, (joined.get(id) || 0) + 1);
      }
      if (!joined.size) return {};
      // ⛑ NAMED, NOT COUNTED. "7 pictures were re-keyed" tells a player nothing; the point is that the faces
      // they have been collecting are one person's again.
      const say = [...joined.entries()]
        .map(([id, n]) => `${reg[id]?.name || id} (${n})`)
        .sort().join(", ");
      const tail = unresolved
        ? ` ${unresolved} picture${unresolved === 1 ? "" : "s"} still stand${unresolved === 1 ? "s" : ""} alone — they are captioned with a name no record carries any more, so only you can say who they are. The merge tool on the people screen will join them.`
        : "";
      return { notes: [`Your gallery has found its people again: ${say} — their pictures were filed under whatever they were called at the time, and now sit together.${tail}`] };
    }
  },
  {
    version: 62, id: "the-push-the-old-handler-flattened", playerFacing: true,
    // ⛔ SNG-552 (Aevi, on her own regression) — "A DEFERRAL CURRENTLY READS AS AN ADVANCE ON THE ONE ARC THE
    // ENDGAME TURNS ON."
    //
    // ⚑ MEASURED: Silas resolved `what_the_water_remembers` at the outcome `redirected` — "the tremor is quieted
    // without being resolved: the presence sleeps, the harm is undone, and the question DEFERS INTACT" — which is
    // authored `push: 0, weight: 1`, a HOLD that records the contribution and broadcasts nothing. ⛔ His save
    // carries `push: 1`, because the OLD `world_arc` handler pushed a flat unsigned +1 regardless of what the
    // outcome's prose said. The content was corrected; the save kept the pre-fix value.
    //
    // ⚠️ AND THE REPAIR BELONGS HERE, NOT ON THE SHARED STORE. `world/arcs/valley.json` looks like the wrong
    // number's home, and it is only a PROJECTION: `pushMergedFile` writes `byActor[me] = ws.arcStages[id].push`
    // from this save on every tick, so correcting the shared file alone would be undone by Silas's next turn.
    // ⛑ Fixing the source lets the projection correct itself — the stored-copy-of-a-derived-value rule, applied
    // to the copy rather than to the derivation.
    //
    // ⛑ AND IT RE-DERIVES RATHER THAN HARD-CODING A ZERO. The save records WHICH outcome was taken
    // (`outcomeId: "redirected"`), so the authored push for that exact ending is readable — which means this
    // repairs any character the old handler flattened, at any arc, not just the one Aevi found.
    apply: (c, ctx) => {
      const stages = c.worldState?.arcStages;
      const quests = ctx?.content?.quests;
      if (!stages || !quests) return {};
      const defs = Array.isArray(quests) ? quests : Object.values(quests);
      // ⚠️ THE IDS DISAGREE BY PUNCTUATION: a save says `what-the-water-remembers`, the corpus says
      // `what_the_water_remembers`. `slugify` is what `resolveStructuredQuest` itself matches through.
      const defFor = (id) => defs.find(d => d && slugify(d.id || "") === slugify(id || ""));
      const pushOf = (e) => Number.isFinite(e?.push) ? e.push
        : (Number.isFinite(e?.to) && Number.isFinite(e?.from)) ? e.to - e.from : null;
      const fixed = [];
      for (const [arcId, st] of Object.entries(stages)) {
        if (!st || !Number.isFinite(st.push) || !st.byQuest) continue;
        const taken = (c.quests || []).find(q => q && slugify(q.id || "") === slugify(st.byQuest));
        if (!taken?.outcomeId) continue;
        const def = defFor(st.byQuest);
        const outcome = (def?.outcomes || []).find(o => o && o.id === taken.outcomeId);
        if (!outcome) continue;
        const authored = (outcome.effects || []).find(e => e && e.type === "arc_stage" && e.arcId === arcId);
        const want = pushOf(authored);
        if (want == null || want === st.push) continue;
        fixed.push({ arcId, from: st.push, to: want, outcome: outcome.name || taken.outcomeId });
        st.push = want;
      }
      if (!fixed.length) return {};
      // ⛑ NAMED, NOT COUNTED. "An arc push was corrected" tells a player nothing; the point is that a choice they
      // made to DEFER a thing had been recorded as advancing it, on the arc the endgame turns on.
      const say = fixed.map(f => `${f.outcome}: ${f.from > f.to ? "recorded as pushing the world further than it did" : "recorded as pushing the world less than it did"} (${f.from} → ${f.to})`).join("; ");
      return { notes: [`The world has re-read one of your endings. ${say}. What you chose is what the world now carries.`] };
    }
  },
  {
    version: 61, id: "the-tower-loki-got-moving", playerFacing: true,
    // ⛔ ERIK 2026-09-13: "Because Silas is the only PC played with a hold so far. Give a boat or a floating tower
    // to Loki. He's my text character."
    //
    // ⚑ THE CARRIAGE ENGINE HAS BEEN WHOLE SINCE §209 AND NOT ONE HOLD IN PLAY HAD EVER CARRIED ONE — five holdings
    // across every save, all of them Silas's, all of them moored. So the feature existed and nobody had ever seen
    // it move. This is the first one.
    //
    // ⛑ A TOWER AND NOT A BOAT, AND THE REASON IS MEASURED. A `crewed` hull may only ARRIVE where the ground carries
    // a water tag, and the world carries five such places out of 138 (Aevi's `_needsTagsWhy` says so itself: "the
    // world a ship can reach is exactly as large as that list"). It also needs bodies on the benches, and Loki is
    // level 6 with one companion. ⚠️ A BOAT WOULD HAVE BEEN A GIFT HE COULD NOT USE. `powered` requires no tag at
    // all, so the tower goes anywhere he does.
    //
    // ⛔ AND IT IS HIS OWN FICTION, NOT A PROP. Loki is "a construct from the time before the Transition" whose
    // livelihood is finding "the problem with ancient tec" — origin `enginewright`, domains veilwright/umbral/
    // horizon, and a codex full of Pressure-Routing Annexes and Terminus-Seals. A pre-Transition structure he got
    // running is the one holding that reads as HIS. `powered` is the engine; `speed` 0.8 is slower than walking,
    // which is the honest trade: you do not take a tower somewhere to arrive sooner, you take it because your
    // workshop is inside it.
    //
    // ⚠️ THE NAME IS A PLACEHOLDER WITH A ONE-CLICK FIX. It borrows two words already on his own save rather than
    // minting lore that is Aevi's to write, and the holdings panel renames it.
    //
    // ⛑ AND IT IS A RECONCILE STEP RATHER THAN AN EDIT TO THE SAVE FILE, because a save file loses. `resolveSaveConflict`
    // ranks state over a rev lead over the clock, so a tab that is played after the push wins and the tower would be
    // gone — the exact overwrite that cost a real save twice. A step applies on LOAD, to whichever copy won.
    apply: (c) => {
      // ⚠️ HIS CHARACTER, BY ID AND BY NAME. A step that gave every save a tower would be a gift nobody asked for
      // and, for the eleven other characters, a holding they never earned.
      if (c.id !== "char-mrum8y4d" && String(c.name || "").toLowerCase() !== "loki") return {};
      c.holdings = Array.isArray(c.holdings) ? c.holdings : [];
      // ⛔ IDEMPOTENT. A reconcile step runs on every load; a second tower would be the bug.
      if (c.holdings.some(h => h && h.id === "the_standing_annex")) return {};
      const h = addHolding(c, {
        id: "the_standing_annex", kind: "enterprise", name: "The Standing Annex",
        locationId: c.currentLocationId || "grovehome", day: c.clock?.day ?? null,
      });
      if (!h) return {};
      h.carriage = { moves: "powered", speed: 0.8 };
      // ⚠️ VALIDATED THROUGH THE ONE READER THAT MATTERS. §209 found that a carriage naming a kind the engine does
      // not have is silently no carriage at all — a tower that reads as movable and never moves would be worse
      // than no tower.
      if (!carriageOf(h)) { delete h.carriage; return { notes: ["A holding is yours, but its engine did not take."] }; }
      h.describedAs = h.describedAs || "floating tower";
      return { notes: [`The Standing Annex is yours — a pre-Transition tower you got running, and it MOVES. Put out from the holdings panel; it goes anywhere you do, slower than walking, with your workshop inside it. Rename it there if it has another name.`] };
    }
  },
  {
    version: 50, id: "braid-template-ranks", playerFacing: true,
    // ⛔ 2026-09-12: this shipped at version 1. reconcile() skips every step at or below the save's reconcileVersion — Silas's is 49 —
    // so it never ran, and his save still carried five template ranks the morning after. Re-versioned above every live save; §170 now
    // proves it THROUGH the runner. Proving `apply` on a copy was not proving the gate.
    // ✅ ERIK 2026-09-11: Silas minted a braid whose r2 read "The braid deepens" — braids.js's old scaffold, which named nothing.
    // Every minted braid still carrying that template gets its ranks rebuilt from its parents (`braidTreeFor`), once, on load, so
    // he sees the fix without re-minting. Idempotent: a rebuilt rank no longer matches the template. A model-authored tree is not
    // touched — only the template is.
    apply: (c, ctx) => {
      const catalog = { ...(ctx.content?.abilities || {}), ...(c.customAbilities || {}) };
      const fixed = [];
      for (const ab of Object.values(c.customAbilities || {})) {
        if (!ab?.minted || !Array.isArray(ab.tree) || !ab.tree.length) continue;
        // ⛔ 2026-09-12: Marrow's Wings kept its template through the rewrite — its parent is stored as `the_shadow_work`, the catalog key is
        // `shadow_work`. A `the_`/`the-` prefix and a `-`/`_` spelling resolve; a parent truly absent still declines the braid. §175.
        const find = (id) => { const s = String(id || ""); return catalog[s] || catalog[s.replace(/^the[-_]/, "")] || catalog[s.replace(/-/g, "_")] || catalog[s.replace(/^the[-_]/, "").replace(/-/g, "_")] || null; };
        const sources = (ab.minted.from || []).map(find).filter(Boolean);
        if (sources.length < 2) continue;
        const template = ab.tree.some(t => /^The braid deepens/.test(String(t?.grants || "")) || String(t?.cannot || "") === "What neither parent could do apart.");
        // §175: a minted braid with no r2/r3 does not match the pattern of any other craft — grown from its parents, but only as deep as
        // the DEEPER parent goes (braidRankFromParents draws a rank from whichever parent has it): a rank NO parent has would be built
        // from nothing and read as template on the next load (§170's idempotence).
        const canGive = Math.min(3, Math.max(1, ...sources.map(s => Array.isArray(s.tree) && s.tree.length ? s.tree.length : 1)));
        const short = ab.tree.length < canGive;
        if (!template && !short) continue;
        ab.tree = braidTreeFor(sources, { name: ab.name, emergent: ab.minted.emergent || ab.minted.emergentFunction || null, functions: ab.functions || [], maxRank: Math.max(ab.tree.length, canGive) });
        fixed.push(ab.name);
      }
      return fixed.length ? { notes: [`Braid ranks rewritten from their parents (${fixed.length}): ${fixed.join(", ")} — each rank now says what it carries and what it still cannot.`] } : {};
    }
  },
  {
    version: 31, id: "ability-rename-map", playerFacing: true,
    // ⛔ CCODE-294 — 22 ABILITY REFERENCES ACROSS 7 REAL SAVES POINT AT IDS THAT NO LONGER EXIST.
    // `ability_rename_map.json` holds 377 old→new mappings from the naming-SOP pass. It is registered,
    // whitelisted, 57 KB — and was NEVER LOADED and read by NOTHING, so every save written before that
    // rename carried ids the catalogue had stopped answering to.
    //
    // ⚠️ MEASURED, NOT ASSUMED: 142 ability references across 16 saves — 107 resolve in the catalogue,
    // 13 as GM-minted custom abilities, and 22 resolve ONLY through this map. Eleven of those 22 are on
    // one L30 character. ⛔ NOTHING WAS PERMANENTLY LOST; the map is the whole repair.
    //
    // ⛔ AND THE THREE RESOLUTION PATHS ARE WHY THIS TOOK MEASURING TWICE. An id may resolve in the
    // CATALOGUE, as a MINTED custom ability on the character, or as a runtime BRAID. My first pass knew
    // only the first and reported 6 abilities "lost" that were minted and perfectly fine. A migration
    // that rewrites an id it does not understand would DESTROY a minted ability, so this one only ever
    // touches an id the map explicitly names AND whose target exists.
    apply: (c, ctx) => {
      const map = ctx?.content?.rules?.abilityRenames || ctx?.rules?.abilityRenames || null;
      if (!map || !Array.isArray(c.abilities)) return {};
      const known = ctx?.content?.abilities || {};
      const renamed = [];
      for (const entry of c.abilities) {
        const id = typeof entry === "string" ? null : entry?.abilityId;
        if (!id) continue;
        if (known[id]) continue;                       // already resolves — never touch it
        // ⛔ R27 — A TARGET MAY BE CONDITIONED, AND MAY BE MORE THAN ONE CRAFT.
        const targets = renameTargets(map[id], entry, c, known);
        if (!targets) continue;                        // ⚠️ no target, no rewrite. A guess here loses a craft.
        // ⚠️ THE FIRST TARGET TAKES THE EXISTING ENTRY, so provenance, uses and any other field a craft has
        // accumulated ride along. ⛔ A fresh object would have silently discarded them.
        entry.abilityId = targets[0].id;
        if (targets[0].rank) entry.level = targets[0].rank;
        if (targets.length > 1) entry.migratedFrom = id;
        // ⛔ AND THE REST ARE MINTED. This is the half a split holder EARNED and the merge took.
        for (const t of targets.slice(1)) {
          if (c.abilities.some(a => a?.abilityId === t.id)) continue;   // already theirs — never double
          c.abilities.push({ abilityId: t.id, level: t.rank || Number(entry.level) || 1, migratedFrom: id });
        }
        renamed.push(`${id} → ${targets.map(t => t.id).join(" + ")}`);
      }
      if (!renamed.length) return {};
      return { notes: [`${renamed.length} of your craft${renamed.length === 1 ? "" : "s"} answered to an older name and ${renamed.length === 1 ? "has" : "have"} been reconnected.`],
               applied: renamed };
    }
  },
  {
    version: 49, id: "generated-duplicates-authored", playerFacing: true,
    // ⛔ ONE PERSON, TWO IDS — the generated mint that nobody could find. Erik met Silas's mother, the
    // world generated a record for her under her OWN name (`hesta-vorn`), and the authored person she
    // already was lives at `silas-mother`. Two records, one woman, and no reference between them.
    //
    // ⚠️ WHY IT WAS UNFINDABLE: the registry stub is named "Silas's Mother" — a description — so a search
    // of the registry for her real name returns nothing, and the codex has no topic for her at all. The
    // only join that finds it is GENERATED NAME against AUTHORED NAME.
    //
    // ⛑ `reconcileGeneratedNpcWithMeet` already does this at MINT time, keyed on the request hint naming
    // the met person. This is the same repair after the fact, for the case where the hint never matched.
    apply: (c, ctx) => {
      const authored = ctx?.content?.npcs || {};
      const gen = c.generated?.npc;
      if (!gen || !Object.keys(authored).length) return {};
      const norm = (x) => String(x || "").toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();
      const byName = new Map();
      for (const [id, n] of Object.entries(authored)) if (n?.name) byName.set(norm(n.name), id);
      const merged = [];
      for (const [gid, g] of Object.entries(gen)) {
        const target = byName.get(norm(g?.name));
        if (!target || target === gid) continue;
        c.npcRegistry = c.npcRegistry || {};
        const stub = (c.npcRegistry[target] = c.npcRegistry[target] || { id: target, name: authored[target].name });
        // ⛔ AUTHORED WINS ON THE NAME, which is the visible half. A stub reading "Silas's Mother" told the
        // GM that a description was her name, every turn — and the authored record says Hesta Vorn.
        if (authored[target].name && stub.name !== authored[target].name) stub.name = authored[target].name;
        // ⚑ AND THE GENERATED MATERIAL IS KEPT, NOT DISCARDED. It is richer than the stub — personality,
        // wants, fears, voice, appearance, even a kit — and none of it exists anywhere else. Gaps only:
        // anything the stub or the authored record already says stays as it is.
        for (const [k, v] of Object.entries(g)) {
          if (k === "id" || k === "name" || k.startsWith("_")) continue;
          if (v == null) continue;
          if (stub[k] == null && authored[target][k] == null) stub[k] = v;
        }
        stub._mergedFromGenerated = gid;
        delete gen[gid];
        merged.push({ from: gid, into: target, name: stub.name });
      }
      if (!merged.length) return {};
      return { notes: merged.map(m => `${m.name} was two people in your world and is one again — what you learned of her is kept.`) };
    }
  },
  {
    version: 51, id: "company-half-departed", playerFacing: true,
    // ✅ ERIK 2026-09-12 ("i tried to remove Calvar and Siol from my party... but it didn't clear them from the sidebar"): the ✕ on
    // the company row called partCompany with no day, which wrote `leftDay: null` and `departedWhy: null` — and every roster reads
    // leftDay, so a null departure is a present member. That pair of null keys is the fingerprint of exactly that write (a rejoin
    // DELETES the keys; a dated parting writes a number). Each such member departs on load, dated to the save's own day, and the
    // player is told — and can ask them back from their record if the parting was not meant. Idempotent: a repaired entry no
    // longer carries the fingerprint.
    apply: (c) => {
      const half = (Array.isArray(c.company) ? c.company : []).filter(m => m && m.leftDay === null && Object.prototype.hasOwnProperty.call(m, "departedWhy") && m.departedWhy === null);
      if (!half.length) return {};
      const day = Number.isFinite(Number(c.clock?.day)) ? Number(c.clock.day) : 1;
      const names = [];
      for (const m of half) { m.leftDay = day; m.departedWhy = "parted by your word — the parting had not been recorded"; names.push(c.npcRegistry?.[m.npcId]?.name || m.npcId); }
      return { notes: [names.join(" and ") + (names.length === 1 ? " had been parted from your company and the parting never took hold; it has now. If they should still be with you, ask them again from their record." : " had been parted from your company and the partings never took hold; they have now. If either should still be with you, ask them again from their record.")] };
    }
  },
  {
    version: 52, id: "edge-district-folded-again", playerFacing: true,
    // ⛔ 2026-09-12: step 43 ran on Silas's save BEFORE its parent topic (`radiant-plateau-edge`) existed, folded nothing, returned {},
    // and was stamped — and the version gate then kept the five `edge-district-*` children unfolded forever (live save: version 49,
    // all five present, parent present). §119 asserted the repo copy had none left; it was reading a file the fold had never touched.
    // The same fold, once more, above every live save. foldTopicsByIdPrefix folds nothing when nothing is there — idempotent by record.
    apply: (c) => {
      if (c?.id !== "char-mrhs8286") return {};
      const folded = foldTopicsByIdPrefix(c, "edge-district-", "radiant-plateau-edge");
      if (!folded.length) return {};
      return { notes: [`${folded.length} Edge District hooks are filed under the district itself now — nothing was dropped, and the district's reading is due again.`] };
    }
  },
  {
    version: 53, id: "two-corvins", playerFacing: true,
    // ✅ ERIK 2026-09-12 ("The Runner just introduced herself as Corvin - but I already know a Corvin (Farmhand from millbrook). So we'll
    // need to make sure they are seperated."): the GM put the runner's reveal on the FARMER's id — rule 14 ("never coin a second id for the
    // same human") pushed it there, and nothing said two humans can share a name. On origin the farmer (met d1, a man) carried "Third-circuit
    // relay runner, Hub messenger", seen d17 at the post, "[d17] … named herself"; the runner's own record ("The Runner", d16, a woman) was
    // untouched. The farmer's record as it stood at the last push before the merge is embedded below; everything on `corvin` beyond it belongs
    // to the runner and moves to her; she takes the name the scene already calls her by; the farmer stands as he was on day 2. Idempotent:
    // once restored, nothing on the farmer is beyond the snapshot. Named for the one save that has the pair, as step 43 was.
    apply: (c) => {
      if (c?.id !== "char-mrhs8286") return {};
      const reg = c.npcRegistry || {}; const f = reg.corvin, r = reg["runner-whistling-woman-d16"];
      if (!f || !r) return {};
      const FARMER = {
        role: "Farmer, east furlong — hunt companion",
        statusNote: "Departed the smokehouse for his east furlong — hunt fully concluded on his end.",
        lastSeen: { locationId: "millbrook", day: 2 },
        history: ["[d1] Holding the west fence-line with the corridor closed — watching for Silas's next signal.", "[d1] Landed the killing strike on the sow — clean, short-range, no wasted motion. Kneeling in the sedge now, settling before the dressing work.", "[d1] Received the acknowledgment with a nod and a palm-flat on the sow's flank — then drew his knife and began dressing without ceremony.", "[d1] Received the handoff cleanly — no argument, back to the dressing work.", "[d1] Dressing the sow in the sedge strip — out of earshot of the ridge work.", "[d1] Still dressing the sow thirty yards south — out of earshot of the ridge conversation.", "[d1] Cut the carrying pole, coordinated the haul down without fuss. Now inside the smokehouse, waiting to see if he's needed.", "[d2] Pole leaned against the wall — his part of the work is done. Ready to head back to his furlong.", "[d2] Received twenty cord-weight without objection — brief recalibration, short nod, then out the door with his pole.", "[d2] Received farewell nod, departed with his pole — clean parting."],
        knownFacts: ["The tip is now his — he wrapped it himself", "Aware of the arrangement between Silas and Pell; choosing not to acknowledge it", "Boar sounder works the wet sedge strip along the fence-line, a quarter mile into the north wood — mornings only, back under canopy by midday", "Sounder: sow, last year's young, four to five reliable — bull present but not fixed to them", "Boar have been pushing rooting ground higher, away from streamside sedge, toward drier scrub — river smell on the low air driving it", "Can read a compressed-strike signal and execute it without hesitation", "Holds ground when an animal turns into a wound rather than fighting it off", "Silas paid him a share of the hunt without being asked"],
        skillsObserved: ["practical acceptance", "clean boar strike under pressure", "ground-holding when a wounded animal commits", "receiving acknowledgment without excess", "immediate transition to post-kill work", "immediate transition to post-kill work without ceremony"],
      };
      const beyond = (arr, base) => (Array.isArray(arr) ? arr : []).filter(x => !base.includes(x));
      const movedHistory = beyond(f.history, FARMER.history), movedFacts = beyond(f.knownFacts, FARMER.knownFacts), movedSkills = beyond(f.skillsObserved, FARMER.skillsObserved);
      const merged = f.role !== FARMER.role || movedHistory.length || movedFacts.length || (Number(f.lastSeen?.day) || 0) > 2;
      if (!merged) return {};
      const add = (arr, more) => [...new Set([...(Array.isArray(arr) ? arr : []), ...more])];
      if (f.role !== FARMER.role) r.role = f.role;
      if (f.statusNote && f.statusNote !== FARMER.statusNote) r.statusNote = f.statusNote;
      if ((Number(f.lastSeen?.day) || 0) > 2) r.lastSeen = f.lastSeen;
      r.history = add(r.history, movedHistory).slice(-40); r.knownFacts = add(r.knownFacts, movedFacts).slice(-40); r.skillsObserved = add(r.skillsObserved, movedSkills).slice(-20);
      if (r.name === "The Runner") { r.aliases = add(r.aliases, ["The Runner"]).slice(-4); r.name = "Corvin Teth"; r.nameRevealed = true; delete r.nameUnknown; }
      f.role = FARMER.role; f.statusNote = FARMER.statusNote; f.lastSeen = { ...FARMER.lastSeen }; f.history = [...FARMER.history]; f.knownFacts = [...FARMER.knownFacts]; f.skillsObserved = [...FARMER.skillsObserved]; delete f.met;
      const topics = c.codex?.topics; const tf = topics?.corvin, tr = topics?.["runner-whistling-woman-d16"];
      if (tf && tr && Array.isArray(tf.facts)) { const late = tf.facts.filter(x => /^\[d(1[7-9]|[2-9]\d)\]/.test(String(x))); if (late.length) { tr.facts = add(tr.facts, late); tf.facts = tf.facts.filter(x => !late.includes(x)); } }
      return { notes: [`Corvin the farmer of Millbrook and Corvin Teth the relay runner are two people again — what the runner said and did at the post (${movedHistory.length} entr${movedHistory.length === 1 ? "y" : "ies"}) is on her record now, and the farmer stands as he was on day 2.`] };
    }
  },
  {
    version: 54, id: "huginn-is-maren", playerFacing: true,
    // ✅ ERIK 2026-09-12 ("Huginn and Maren are both in the scene when they're the same, and the runner and Corvin are as well"): Maren's
    // record carried no alias for the names the story called her by before she gave her own, so the scene seated Huginn beside Maren and
    // KNOWN PEOPLE could not say they were one. The aliases go on; the stored scene is collapsed to one seat per person — the same collapse
    // every beat now runs (§176). Runs after two-corvins, so the runner already bears her name and her alias.
    apply: (c) => {
      if (c?.id !== "char-mrhs8286") return {};
      const notes = []; const m = c.npcRegistry?.marrow;
      if (m && m.name === "Maren Ossitide") {
        const had = new Set(m.aliases || []); const add = ["Huginn", "Marrow"].filter(a => !had.has(a));
        if (add.length) { m.aliases = [...(m.aliases || []), ...add].slice(-4); notes.push("Maren Ossitide answers to Huginn and Marrow — the names the story called her by before she gave her own."); }
      }
      const sc = c.activeScene?.sceneState;
      if (sc && Array.isArray(sc.npcsPresent)) {
        const col = collapseScenePresence(sc, c.npcRegistry || {});
        if (col.collapsed.length) { c.activeScene.sceneState = col.scene; notes.push("One person, one seat: " + col.collapsed.map(x => `${x.dropped} is ${x.kept}`).join("; ") + "."); }
      }
      return notes.length ? { notes } : {};
    }
  },
  {
    version: 55, id: "the-people-who-never-counted", playerFacing: true,
    // ✅ ERIK 2026-09-12, reading the new roster: "I ran a quest for Aldric so he should be leveled out... and Dara Holt is the
    // ditchmother and on the Millbrook Council, she should be leveled too." THREE REASONS THEY READ LOW, and only one of them was
    // the cfg bag fixed in v1.9.469:
    //  ⛔ 1 · `met` COUNTS NOTHING BEFORE THE COUNTER EXISTED. SNG-333 added it on Erik's own ask — "if you interface with the
    //    NPCs then it should count those interactions" — and three of the Fellowship's six have TEN recorded interactions each and
    //    no count at all, because every one of those meetings happened before the field. The history already on the record is the
    //    evidence, so it is the FLOOR: never lowers a real count, and capped-at-ten history means this under-counts rather than over.
    //  ⛔ 2 · A QUEST THEY GAVE YOU CREDITED THEM NOTHING (`creditQuestGiver`, R37a's sibling). The live path now credits on
    //    completion; this pays the ones already finished, which is where Aldric's provisioning deal has sat since day 5.
    //  ⛔ 3 · DARA'S SEAT WAS NOWHERE A SIGNAL COULD SEE IT. "the Ditch-Mother" and her council seat were in her BAND's description
    //    and never on her record, so `tierFromRole` read "Senior east-channel irrigator" and defaulted her. Erik's words put it on.
    apply: (c) => {
      const notes = [];
      const reg = c?.npcRegistry || {};
      let lifted = 0;
      for (const n of Object.values(reg)) {
        const rows = Array.isArray(n?.history) ? n.history.length : 0;
        const had = Number(n?.met) || 0;
        if (rows > had) { n.met = rows; lifted++; }
      }
      if (lifted) notes.push(`Time spent with people now counts from the record: ${lifted} ${lifted === 1 ? "person has" : "people have"} the meetings already written of them.`);
      const paid = [];
      for (const q of (c?.quests || [])) {
        if (q?.status !== "completed" && q?.status !== "resolved") continue;
        const id = creditQuestGiver(c, q);
        if (id) paid.push(reg[id]?.name || id);
      }
      if (paid.length) notes.push(`Work you finished for people counts for them too: ${[...new Set(paid)].join(", ")}.`);
      // ⚠️ HIS SAVE, HIS PEOPLE — the two facts are Erik's and they are about these records, so they are stamped on these records.
      if (c?.id === "char-mrhs8286") {
        const d = reg["dara-holt"];
        if (d && !/Council/i.test(String(d.role || ""))) {
          d.role = `${String(d.role || "").replace(/\s*$/, "")} \u00b7 the Ditch-Mother \u00b7 Millbrook Council`.trim();
          const had = new Set(d.aliases || []);
          d.aliases = [...(d.aliases || []), ...["the Ditch-Mother", "Ditch-Mother"].filter(a => !had.has(a))].slice(-4);
          notes.push("Dara Holt is the Ditch-Mother and sits on the Millbrook Council — it is on her record now, and it is why she is no longer read as one more irrigator.");
        }
      }
      return notes.length ? { notes } : {};
    }
  },
  {
    version: 56, id: "aspirations-already-in-hand", playerFacing: true,
    // ✅ ERIK 2026-09-12: "Hunter's strike is 10/10 but I already bought it at some point... at that point it should have
    // transferred all my practice times to uses and cleared my aspiration. at this point I can't claim it, because i already have
    // it and I don't want to lose the 10 practices... those should be enough to rank it to 2."
    // ⛔ NOTHING EVER CLEARED AN ASPIRATION ON ACQUISITION, so a craft bought by any other road kept a finished aspiration for
    // ever — holding one of two slots and showing a ✓ that `learnAbility` would refuse as a duplicate. `settleAspiration` closes
    // it going forward; this pays the ones already stranded. ⚠️ THE PRACTICE IS ADDED TO THE USES, never assigned over them.
    apply: (c) => {
      const list = Array.isArray(c?.practice?.aspirations) ? c.practice.aspirations : [];
      if (!list.length) return {};
      const owned = new Set((c.abilities || []).map(a => a && a.abilityId).filter(Boolean));
      const stranded = list.filter(a => a && owned.has(a.abilityId));
      if (!stranded.length) return {};
      const moved = [];
      for (const a of stranded) {
        const r = settleAspiration(c, a.abilityId, null);
        if (r) moved.push({ id: a.abilityId, ...r });
      }
      if (!moved.length) return {};
      const say = moved.map(m => `${m.id.replace(/_/g, " ")} (${m.moved} carried over, ${m.uses} toward its next rank)`).join("; ");
      return { notes: [`Practice you had already spent is where it belongs: ${say}. An aspiration for something already in your hands was holding a slot and offering nothing.`] };
    }
  },
  {
    version: 60, id: "nothing-is-foreclosed", playerFacing: true,
    // ⛔ SNG-548 (Erik 2026-09-12: "It's both learnable and castable") — A FIELD THAT OUTLIVED ITS RULING BY TWO RULINGS.
    //
    // `foreclosed` listed the antipodes of a character's primary and secondary as CLOSED. R9/R16 replaced that model —
    // the axis is now governed by a price and a ceiling that both move with `lean` — and `domainAccess` stopped reading
    // the field. ⚠️ BUT TWO OTHER READERS DID NOT: the skill tree rendered those crafts FORECLOSED ("you chose
    // otherwise"), and `practicedTraditions` struck the people from the set a teacher could reach. And app.js REWROTE
    // the field on every load, so it was never even legacy data.
    //
    // ⛑ AEVI'S REASON FOR ASKING IS THE BEST ARGUMENT FOR CLEARING IT: she read `foreclosed: ["rootkin","somatic"]` off
    // Silas's live save, concluded he had shut two peoples out by name, and built a character argument on it to Erik —
    // who answered "He doesn't have those two peoples foreclosed any more." ⛔ A STALE FIELD MADE THE PO WRONG ABOUT A
    // PLAYER'S CHARACTER, OUT LOUD, TO THE PLAYER. The same shape as the spear: a record that outlived its ruling, and
    // a reader that believed it. Leaving it on the save would leave the next reader the same trap.
    apply: (c) => {
      const had = Array.isArray(c.foreclosed) ? c.foreclosed.filter(Boolean) : [];
      if (!had.length) { if (c.foreclosed) delete c.foreclosed; return {}; }
      delete c.foreclosed;
      // ⚠️ NAMED, NOT COUNTED. "A field was cleared" tells a player nothing; the point is that two peoples they were
      // told they had shut out are open, and one of them is the far pole of their own axis.
      const names = had.map(t => String(t).replace(/_/g, " "));
      return { notes: [`Nothing is closed to you. ${names.join(" and ")} were marked as roads you had shut by choosing otherwise — that rule is retired. The far pole of your own axis is learnable and castable now, to a ceiling that rises as your balance does.`] };
    }
  },
  {
    version: 59, id: "the-ladder-under-the-other-punctuation", playerFacing: true,
    // ⛔ SNG-546 (Aevi) — SILAS HOLDS RANK 3 OF A CRAFT WHOSE RANK 3 IS IN THE CATALOGUE UNDER DIFFERENT PUNCTUATION.
    //
    // ⚡ All nine companion `bondGrants` are hyphenated; the ability catalogue is entirely underscored. They never
    // collided, and that IS the defect — not shadowing but two parallel crafts with one name: the authored one with a
    // three-rung ladder nothing pointed at, and a one-sentence copy minted because the reference would not resolve.
    // ⛑ He earned DEATHLY PREMONITION — "reads every ending in a place at once, ordered by when" — and the game has
    // been showing him rank 1's sentence, because his key had hyphens in it.
    //
    // ⛔ AND THE MIGRATION IS CONDITIONAL, WHICH IS THE WHOLE CARE OF IT. Aevi measured five holdings; there are TEN,
    // and five of them (`marrow-s-wings`, `the-held-place`, `the-declared-threshold`, `the-received-ending`,
    // `shadowcast-model` — all Silas) are hyphenated AND resolve to NOTHING. For those the `customAbilities` entry is
    // the only definition there is. ⚠️ A blanket "normalise the id and drop the copy" would DELETE FIVE OF HIS CRAFTS.
    // So: rewrite ONLY where the catalogue actually has the craft, and leave everything else exactly as it stands.
    apply: (c, ctx) => {
      const cat = ctx?.content?.abilities || {};
      if (!Object.keys(cat).length) return {};          // ⛔ no catalogue, no judgement — never migrate blind
      const moved = [];
      for (const a of (c.abilities || [])) {
        const id = a.abilityId || a.id;
        if (!id || !id.includes("-") || cat[id]) continue;
        const canon = id.replace(/-/g, "_");
        if (!cat[canon]) continue;                      // ⚠️ THE FIVE THAT RESOLVE TO NOTHING STOP HERE, untouched
        if ((c.abilities || []).some(x => (x.abilityId || x.id) === canon)) continue;   // already holds the real one
        a.abilityId = canon;
        const rungs = (cat[canon].tree || cat[canon].ranks || []).length;
        // the hollow copy goes ONLY when the real craft has taken its place
        if (c.customAbilities && c.customAbilities[id]) delete c.customAbilities[id];
        // practice, aspirations and boosts are keyed by id too — a rename that leaves them behind loses the record
        for (const bag of [c.practice?.uses, c.practice?.coUse, c.boosts]) {
          if (bag && Object.prototype.hasOwnProperty.call(bag, id)) { bag[canon] = bag[canon] ?? bag[id]; delete bag[id]; }
        }
        for (const asp of (c.practice?.aspirations || [])) if (asp.abilityId === id) asp.abilityId = canon;
        moved.push({ id: canon, name: cat[canon].name || canon, level: a.level || 1, rungs });
      }
      if (!moved.length) return {};
      const gained = moved.filter(m => m.level > 1 && m.rungs > 1);
      const say = moved.map(m => m.name).join(", ");
      return { notes: [gained.length
        ? `${say} was two crafts wearing one name — the one you earned and the one the game could find. They are one now, and the rungs you already hold are readable: ${gained.map(g => `${g.name} at rank ${g.level} of ${g.rungs}`).join("; ")}.`
        : `${say} now points at the craft the world actually authored, instead of a copy of its first line.`] };
    }
  },
  {
    version: 58, id: "which-room-were-you-in", playerFacing: true,
    // ⛔ SNG-555 (Erik 2026-09-13: "the narration put me back in time a bit... I was in Orla's workshop before. All i've
    // done is reload.") — THE PLACE WAS ON THE RECORD AND THE POSITION WAS NOT.
    //
    // `currentLocationId` names the PARENT on purpose: the moveTo contract says a named spot inside a location — a forge,
    // a wayhouse, a workshop — is recorded with `subPlace` and is NOT a destination. Right rule, and it left nothing able
    // to say WHICH of eleven known interiors the character was standing in. The only trace was free text in
    // `sceneState.setting`, which the model rewrites every beat, so a reload rebuilt the scene from the parent and put
    // him back outside a workshop he was inside of. ⛑ The engine records it going forward; this pays the saves already open.
    //
    // ⚠️ IT INFERS ONLY FROM AN UNAMBIGUOUS MATCH. The scene's own setting text is the evidence — if exactly ONE sub-place
    // known at this location is named in it, that is where they are. Two matches or none changes nothing, and the scene
    // opens at the parent exactly as it does today. ⛔ A GUESS HERE WOULD MOVE A CHARACTER, which is the thing this whole
    // ticket exists to stop something doing.
    apply: (c) => {
      const sc = c?.activeScene;
      if (!sc || sc.subPlace) return {};                              // already answered, or no scene to answer for
      const locId = sc.locationId || c.currentLocationId;
      const subs = Object.entries(c?.placeMemory?.[locId]?.subPlaces || {});
      const setting = String(sc.sceneState?.setting || "");
      if (!locId || !subs.length || !setting.trim()) return {};
      // the head of a sub-place name is its identity — "Amber Lath Wayhouse - Upstairs East Room" is the Amber Lath Wayhouse
      const head = (n) => String(n || "").split(/\s+[—–-]\s+/)[0].replace(/^the\s+/i, "").trim();
      const hit = subs.filter(([, sp]) => sp?.visited && head(sp.name).length >= 4
        && setting.toLowerCase().includes(head(sp.name).toLowerCase()));
      if (hit.length !== 1) return {};                                // ambiguous or absent: leave it in the open
      const [slug, sp] = hit[0];
      sc.subPlace = { slug, name: sp.name, day: sp.day ?? null };
      const pm = c.placeMemory[locId];
      if (pm && !pm.lastEntered) pm.lastEntered = { slug, name: sp.name, day: sp.day ?? null };
      // the claim is exactly as strong as the evidence: the scene's OWN description names this room, and nothing else on
      // the save can say where they stand. Say so, rather than asserting a position the record never actually held.
      return { notes: [`Put back inside ${sp.name} — your scene still describes it, and the room you were standing in was known to the record but never held on it. If the story had moved you on, say where you are and it will follow.`] };
    }
  },
  {
    version: 57, id: "a-word-that-held", playerFacing: true,
    // ✅ SNG-547 (Aevi) — THE NAME NEVER WROTE BACK, and it is the saddest defect in her report. `deeds[6]` on this save:
    //   "Named the repaired death-bound spear Memory in Pell's forge at dawn — a word that held."
    // ⛔ AND THE RECORD STILL READ `Assembled Mid-Weight Spear`. The name is in his form, his deeds, his codex, four established
    // facts and the place memory of the kill — everywhere except the one field the parser reads. So he typed "the Runic Spear
    // Memory" and was told he owns no such thing, in the flat voice of a system that had not looked.
    // ⛑ THE WRITER IS THE REAL FIX (`itemUpdates.customName`, now a MUST in the contract, with `aliases` as its safer form); this
    // pays the one already stranded. ⚠️ ONLY IF IT IS STILL UNNAMED — a name the player has since given wins over this repair.
    apply: (c) => {
      if (c?.id !== "char-mrhs8286") return {};
      const said = (c.deeds || []).some(d => /Named the repaired death-bound spear Memory/i.test(String(d?.description || "")));
      if (!said) return {};
      const it = (c.inventory || []).find(i => i && /assembled mid-weight spear/i.test(String(i.name || "")));
      if (!it || it.customName) return {};
      it.customName = "Memory";
      const have = new Set([it.name, ...(it.aliases || [])].filter(Boolean).map(s => s.toLowerCase()));
      const add = ["Memory", "the Runic Spear Memory", "the death-bound spear"].filter(a => !have.has(a.toLowerCase()));
      if (add.length) it.aliases = [...(it.aliases || []), ...add].slice(-6);
      return { notes: ["The spear answers to Memory again — the name you gave it in Pell's forge is on the record now, not only in the telling of it."] };
    }
  },
  {
    version: 1, id: "codex-entity-merge", playerFacing: true,
    // SNG-019's one-shot repair for pre-fragmented saves: collapse duplicate codex
    // topics into their primary nodes. High-confidence auto-merge only.
    apply: (c) => {
      if (!c.codex?.topics || Object.keys(c.codex.topics).length < 2) return {};
      const merged = mergeCodexTopics(c);
      return merged.length
        ? { notes: [`Your codex has gathered itself — ${merged.length} scattered entr${merged.length === 1 ? "y" : "ies"} merged under ${[...new Set(merged.map(m => m.into))].slice(0, 3).join(", ")}.`] }
        : {};
    }
  },
  {
    version: 2, id: "additive-fields", playerFacing: false,
    // The silent sweep: any additive schema field initializes to its safe default.
    // (migrate() also guards these on every load; this step makes the sweep versioned
    // and is where FUTURE field additions register instead of growing migrate().)
    apply: (c) => {
      const added = [];
      const ensure = (key, def) => { if (c[key] === undefined || c[key] === null) { c[key] = def; added.push(key); } };
      ensure("establishedFacts", []);
      ensure("precursorAccess", []);
      ensure("forkChoices", {});
      ensure("customAbilities", {});
      ensure("customEncounters", {});
      ensure("placeMemory", {});
      ensure("companions", []);
      ensure("companionNames", {}); // SNG-057
      ensure("discoveries", []);
      return added.length ? { notes: [`initialized: ${added.join(", ")}`] } : {};
    }
  },
  {
    version: 3, id: "seed-character-style", playerFacing: true,
    // SNG-BATCH-7 Phase 1: play-style moved profile → character. Seed each existing
    // character's tendencies/aptitudes from the player's CURRENT aggregate profile once,
    // so nothing earned is lost; then it diverges per-character. Derives from durable
    // state (the aggregate is what exists); only seeds a character that has no style yet.
    apply: (c, ctx) => {
      if (!c.tendencies) c.tendencies = {};
      if (!c.aptitudes) c.aptitudes = [];
      if (c.actionCount == null) c.actionCount = 0;
      const prof = ctx.profile;
      const hasStyle = Object.keys(c.tendencies).length > 0 || (c.actionCount || 0) > 0;
      if (!hasStyle && prof && Object.keys(prof.tendencies || {}).length) {
        c.tendencies = { ...prof.tendencies };
        c.aptitudes = [...(prof.aptitudes || [])];
        c.actionCount = prof.actionCount || 0;
        return { notes: ["your characters now carry their own play-style"] };
      }
      return {};
    }
  },
  {
    version: 4, id: "quest-inventory-resolve", playerFacing: false,
    // SNG-BATCH-7 Phase 3: repair state a pre-resolver save fragmented — collapse
    // duplicate quests (drifted titles) + duplicate item stacks (phrasing variants).
    // Silent (a repair): the quest log + inventory just render correctly afterward.
    apply: (c, ctx) => {
      const qm = dedupeQuests(c);
      const im = dedupeInventory(c, ctx.content?.items || {});
      const parts = [];
      if (qm.length) parts.push(`merged ${qm.length} duplicate quest(s)`);
      if (im.length) parts.push(`stacked ${im.length} duplicate item(s)`);
      return parts.length ? { notes: parts } : {};
    }
  },
  {
    version: 5, id: "infer-domains", playerFacing: true,
    // SNG-055/059: a character built before the great circle gets domains INFERRED from what they
    // already hold (most-held tradition → primary, etc.). Nobody loses an ability — already-owned
    // abilities rank freely regardless of domain (only LEARNING new ones is gated), so out-of-domain
    // holdings are grandfathered. Folk-only characters stay open (no domains).
    apply: (c, ctx) => {
      if (c.domains?.primary) return {};
      const idx = ctx.content?.traditionIndex;
      if (!idx) return {};
      const inf = inferDomains(c.abilities || [], ctx.content.abilities || {}, idx);
      if (!inf) return {};
      c.domains = inf;
      const nm = t => idx.byId?.[t]?.name || t;
      return { notes: [`Your place on the great circle is set (from what you've mastered): ${nm(inf.primary)}${inf.secondary ? " · " + nm(inf.secondary) : ""}${inf.tertiary ? " · " + nm(inf.tertiary) : ""}. Nothing you already hold is lost.`] };
    }
  },
  {
    version: 7, id: "personal-arc-backfill", playerFacing: true,
    // SNG-133 seeds a personal arc at CHARACTER CREATION and nowhere else — `finish()` is the only
    // caller of fallbackPersonalArc. A character created before that shipped therefore has no arc
    // and never will: nothing in the codebase can give one to an existing save. Silas Weir reached
    // LEVEL 16 with `personalArc: undefined`, and the SNG-146f fix earlier this session made the
    // "Take it on" button work for a quest that was never generated in the first place — the start
    // path was repaired above an empty slot.
    //
    // This is exactly what reconcile is for ("a save from before a feature existed gains what it is
    // owed on next login"). Seeds the same light fallback creation uses, from the bio the character
    // already has. app.js enriches it via the model afterwards, the same as at creation, so an old
    // character ends up with the arc a new one would have been born with.
    apply: (c) => {
      if (c.personalArc) return {};                       // already has one — idempotent
      if (!c.bio?.motivation && !c.bio?.story) return {};  // nothing to draw an arc FROM; never fabricate one
      const arc = fallbackPersonalArc(c);
      if (!arc || !arc.id) return {};
      c.personalArc = arc;
      c._personalArcNeedsEnrich = true;                   // app.js picks this up and enriches once
      return { notes: [`Your own thread has surfaced — *${arc.name}*. It's waiting in your quest log; take it up when you're ready.`] };
    }
  },
  {
    version: 8, id: "standing-seed-backfill", playerFacing: true,
    // BATCH-12 §3b. Standing at creation ships in the same batch as this step, so EVERY character
    // that exists today was born without it — including Erik's, who is level 16 and unknown to his
    // own people. Same shape as v7's personalArc backfill: a save from before a feature existed
    // gains what it is owed on next login.
    //
    // seedStandingAtCreation is idempotent by construction — it writes only peoples with no entry at
    // all — so a character whose play HAS moved a score keeps it, and re-running this can never
    // inflate anything. That property is what makes it safe to reuse the creation path here rather
    // than writing a second, subtly different one.
    apply: (c, ctx) => {
      if (!c.domains?.primary) return {};                       // nothing to seed FROM; never invent a people
      const r = seedStandingAtCreation(c, { traditionIndex: ctx.content?.traditionIndex || null, rules: ctx.content?.rules || {} });
      if (!r.count) return {};
      const nm = t => ctx.content?.traditionIndex?.byId?.[t]?.name || t;
      return { notes: [`Word of who you are has caught up with you: ${r.seeded.map(x => `the ${nm(x.people)} ${x.delta > 0 ? "know your name" : "do not"}`).join(", ")}.`] };
    }
  },
  {
    version: 9, id: "standing-history-credit", playerFacing: true,
    // SNG-171 §2. v8 seeds standing from who a character IS — origin and kin. This credits what they
    // DID. Erik reached level 16 with a sworn bond, a romantic partner and two bound teachers, and
    // the opening screen still said those peoples did not know him.
    //
    // THE ATTRIBUTION RULE IS ERIK'S SNG-174 RULING, AND IT IS WHY THIS COULD NOT BE GUESSED:
    // kind and disposition are INDEPENDENT. An NPC's `people` is what they ARE (ent, human,
    // precursor-construct); their `domains` are what they PRACTICE. Standing is held per TRADITION,
    // so a bond credits the domains — which is how a bond with an Ent credits the ROOTKIN, exactly
    // as Erik expected, while the Ent stays an ent. The three authored Ents came out with three
    // different dispositions, which is the ruling proving itself.
    //
    // Conservative by construction (§2c.4): only positive bonds count, only authored NPCs with
    // authored domains count, and a people whose attribution is unclear gets nothing and is not
    // mentioned. A wrong attribution is worse than a missing one. Nothing is fabricated — every
    // point traces to a relationship or a use-count already in the save.
    apply: (c, ctx) => {
      const npcs = ctx.content?.npcs || {};
      const idx = ctx.content?.traditionIndex || null;
      const credit = {}, why = {};
      const add = (tid, amount, reason) => {
        if (!tid || !amount) return;
        if (idx && idx.byId && !idx.byId[tid]) return;         // not a real tradition — credit nothing
        credit[tid] = (credit[tid] || 0) + amount;
        (why[tid] = why[tid] || new Set()).add(reason);
      };
      // (1) BONDS — the people whose craft your friends practice have heard of you.
      // SNG-177: a bond in play is almost always with a GENERATED NPC, so resolve against the
      // generated store as well as the authored one. Their ids DRIFT — the registry holds `dara-holt`
      // while the generated record is `dara-holt-the-ditch-mother` — so fall back to name matching,
      // which is what namematch exists for. Before this, 18 of Erik's 20 known people were invisible.
      const genStore = Object.values(c.generated?.npc || {});
      const resolve = (n) => npcs[n.id] || (c.generated?.npc || {})[n.id]
        || genStore.find(g => namesMatch(g.name || "", n.name || ""));
      for (const n of Object.values(c.npcRegistry || {})) {
        const rel = Number(n?.relationship) || 0;
        if (rel < 1) continue;                                  // only positive; enmity with one is not enmity with a people
        const rec = resolve(n);
        const dom = rec?.domains || n.domains;
        if (!dom) continue;                                     // unattributable — say nothing (§2c.4)
        let weight = rel >= 7 ? 3 : rel >= 4 ? 2 : 1;           // devoted / ally / friendly
        // A DERIVED domain means "someone of this country", not "someone who practises this". Fine as
        // a starting point for the GM; weak evidence for standing. Halved rather than refused.
        if ((rec?.domainsSource || n.domainsSource) === "derived") weight = weight / 2;
        const primaries = Array.isArray(dom.primary) ? dom.primary : [dom.primary];
        const share = weight / Math.max(1, primaries.length);   // an Epic NPC's several primaries split the credit
        for (const t of primaries) add(t, share, n.name || rec.name);
        if (dom.secondary) add(dom.secondary, weight / 2, n.name || rec.name);
        if (dom.tertiary) add(dom.tertiary, weight / 4, n.name || rec.name);
      }
      // (2) CRAFT — a people notices someone who works in their idiom. The practice ledger already
      // counts it; this is the same signal live accrual uses for a focused day.
      const uses = c.practice?.uses || {};
      const byTradition = {};
      for (const [abId, n] of Object.entries(uses)) {
        const ab = ctx.content?.abilities?.[abId];
        const t = ab?.tradition || (idx?.abilityToTradition?.[abId]) || ab?.powerSystem;
        if (t && n > 0) byTradition[t] = (byTradition[t] || 0) + n;
      }
      for (const [t, n] of Object.entries(byTradition)) {
        if (n >= 30) add(t, 2, "your own craft");
        else if (n >= 10) add(t, 1, "your own craft");
      }
      if (!Object.keys(credit).length) return {};

      // A backfill may bring a people to KNOWN or a little past it; it may never hand out `kin`.
      // Closeness of that order is play's to give, not a migration's.
      const BACKFILL_CAP = 6;
      c.peopleDisposition = c.peopleDisposition || {};
      // Idempotent by RECORD, not just by version gate. reconcileVersion already runs this once, but
      // "re-running must never inflate" (§2c.3) should be a property of the step, not of its caller —
      // a future re-baseline or a hand-run must be safe.
      c._standingHistoryCredit = c._standingHistoryCredit || {};
      const moved = [];
      for (const [tid, amount] of Object.entries(credit)) {
        const want = Math.min(Math.round(amount * 10) / 10, BACKFILL_CAP);
        const already = c._standingHistoryCredit[tid] || 0;
        const granted = Math.round((want - already) * 10) / 10;
        if (granted <= 0) continue;
        c.peopleDisposition[tid] = (c.peopleDisposition[tid] || 0) + granted;
        c._standingHistoryCredit[tid] = want;
        moved.push({ tid, granted, who: [...(why[tid] || [])].filter(Boolean).slice(0, 2) });
      }
      if (!moved.length) return {};
      moved.sort((a, b) => b.granted - a.granted);
      const nm = t => String(idx?.byId?.[t]?.name || t).replace(/^The\s+/i, "");   // the authored names already carry their article
      const top = moved.slice(0, 3).map(m => `the ${nm(m.tid)}${m.who.length ? ` (${m.who.join(", ")})` : ""}`);
      return { notes: [`What you have already done has caught up with you — ${top.join(", ")} count you differently now.`] };
    }
  },
  {
    version: 10, id: "generated-npc-affiliation", playerFacing: false,
    // SNG-177. Mint-time affiliation ships in this batch, so every generated NPC already in a save
    // was born without one — which is exactly why v9 could credit only 1 of Erik's 14 bonds.
    // Derived only: there is no model in a reconcile pass, so this can give the FLOOR (the tradition
    // whose home this NPC's region is) and nothing more. Marked `derived` so the credit path weighs
    // it as the weaker evidence it is, and so a later enrichment can tell it apart from a choice.
    // Silent — it changes no power and grants nothing on its own.
    apply: (c, ctx) => {
      const idx = ctx.content?.traditionIndex;
      const locations = ctx.content?.locations || {};
      if (!idx?.byId) return {};
      const homeTradition = (regionId) => Object.values(idx.byId).find(t => t?.region === regionId)?.traditionId || null;
      let n = 0;
      for (const rec of Object.values(c.generated?.npc || {})) {
        if (!rec || rec.domains) continue;
        const loc = locations[rec.homeLocation];
        const t = homeTradition(loc?.regionId || loc?.region);
        if (!t) continue;                                     // unknown country — invent nothing
        rec.domains = { primary: t };
        rec.domainsSource = "derived";
        n++;
      }
      return n ? { notes: [`affiliated ${n} generated NPC(s) from their home country`] } : {};
    }
  },
  {
    version: 11, id: "npc-affiliation-backfill", playerFacing: false,
    // SNG-185. The GM meet-path never stamped affiliation, so every registry-only NPC in an existing
    // save carries no domains — which is why the Ent credited nothing and Veth could not teach. The
    // engine now stamps on meet (npcs.js), but Veth and the Crossing Ent exist NOW and must not need
    // re-meeting. This runs the SAME helper over the registry: role string, then skillsObserved, then
    // region home (half-weight, marked derived), reading the people vocabulary the same way.
    //
    // Idempotent by construction — it only fills a record with no domains, so re-running changes
    // nothing (acceptance §5). Never invents a people (§2.4). Silent: it grants no power, it makes
    // existing bonds and teachers legible.
    apply: (c, ctx) => {
      const idx = ctx.content?.traditionIndex;
      const locations = ctx.content?.locations || {};
      if (!idx?.byId) return {};
      const peopleVocab = buildPeopleVocab({ npcs: ctx.content?.npcs || {} });
      let n = 0;
      for (const rec of Object.values(c.npcRegistry || {})) {
        if (!rec || rec.domains) continue;
        const region = locations[rec.lastSeen?.locationId || rec.firstMet?.locationId]?.regionId;
        const a = affiliationOf(rec, { traditionIndex: idx, peopleVocab, regionHome: regionHomeTradition(region, idx) });
        if (a.domains) { rec.domains = a.domains; rec.domainsSource = a.domainsSource; }
        if (a.people && !rec.people) { rec.people = a.people; rec.peopleSource = a.peopleSource; }
        if (a.domains) n++;
      }
      return n ? { notes: [`affiliated ${n} person(s) you already know — their crafts are legible now`] } : {};
    }
  },
  {
    version: 12, id: "chronicle-string-repair", playerFacing: true,
    // SNG-190 §5 / SNG-189 §1. A wrong-typed sceneSummary (an object the model returned where a string
    // was asked) was pushed RAW into the permanent chronicle and rendered "[object Object]" — a scene
    // of the story lost, unrecoverable. The live path now coerces before the push (app.js
    // coerceSceneSummary); this repairs saves ALREADY corrupted: an object entry yields its own text
    // field if it has one, else a plain honest marker rather than a glitch string. Idempotent — a
    // string entry is left exactly as it was.
    apply: (c) => {
      if (!Array.isArray(c.chronicle)) return {};
      let n = 0;
      c.chronicle = c.chronicle.map(e => {
        if (typeof e === "string") return e;
        n++;
        const inner = e && typeof e === "object" ? (e.text || e.summary || e.sceneSummary) : null;
        return (typeof inner === "string" && inner.trim()) ? inner : "(a scene whose summary was lost to a formatting error)";
      });
      return n ? { notes: [`repaired ${n} chronicle entr${n === 1 ? "y" : "ies"} that were not text`] } : {};
    }
  },
  {
    version: 13, id: "school-backfill", playerFacing: false,
    // SNG-193b §3.2 / §5 Q3. A character built before schools has no `schools` map. The band seam already
    // falls back to each tradition's pure/root school SILENTLY, so this changes no behaviour — it just
    // makes the field consistently present, so the GM's school block and a future adoptSchool have a base
    // to read and write. Defaults every practised domain to its pure/root school. Idempotent: a save that
    // already has a schools map is left untouched; a folk-only (no-domain) character gets an empty map.
    apply: (c, ctx) => {
      if (c.schools && typeof c.schools === "object") return {};
      c.schools = defaultSchoolsForDomains(c.domains, ctx.content?.schools);
      return {};
    }
  },
  {
    version: 14, id: "braid-backfill", playerFacing: true,
    // SNG-196. The generative core was unreachable: the co-activation ledger filled and NOTHING minted a
    // braid, because braids required an authored recipe and only 3 existed — none for the crafts people
    // play (Silas: 40 co-activations, 0 braids). This mints the braids a character has ALREADY EARNED —
    // every pairing co-activated past the threshold, both crafts still held — as full-schema abilities in
    // customAbilities. Idempotent: mintBraid skips a pairing already braided, so it never double-mints on
    // a later login. The rich tree/name is the model's job in play; the stub minted here is itself playable
    // and the player can rename + deepen it. GENERATIVE — no authored recipe required, which is the fix.
    apply: (c, ctx) => {
      const catalog = { ...(ctx.content?.abilities || {}), ...(c.customAbilities || {}) };
      const mintable = mintableBraidsFor(c, { catalog });
      const names = [];
      for (const m of mintable) {
        const def = buildBraidDef(c, m.components, catalog);
        if (def && mintBraid(c, def, { at: null })) names.push(def.name);
      }
      return names.length
        ? { notes: [`Braids you had already earned, made real (${names.length}): ${names.join(", ")}. A braid is a craft neither parent could do alone — rename it and deepen it in play.`] }
        : {};
    }
  },
  {
    version: 15, id: "codex-knows-who-you-met", playerFacing: true,
    // SNG-199 §5 + SNG-205 §1. Two recoveries for the same seam — "the fact is written and the reader
    // never fires" — on saves from before the mandatory mirrors existed:
    //  (a) TEVA: a person who is an established-fact SUBJECT with a person-kind codex node is demonstrably
    //      KNOWN — but knownPeopleAt reads only npcRegistry, and her registry write was op-gated on a
    //      `meet` that never fired (she entered through narration). Back-fill the registry from the two
    //      independent signals. Established ≠ mentioned: a keyed subjectId + a person codex topic, never
    //      every name spoken once. Registry cap holds.
    //  (b) THE CODEX MIRROR, retroactively: people already in the registry and places already walked get
    //      the codex node the new mirrors would have written (applyCodexUpdates dedupes via resolveTopic;
    //      the 60-topic cap holds inside it — people first, they are the load-bearing half).
    // Idempotent: version-gated AND by construction (existing records resolve, never duplicate).
    apply: (c, ctx) => {
      ensureCodex(c);
      const topics = c.codex.topics;
      const reg = c.npcRegistry = c.npcRegistry || {};
      // (a) registry back-fill from established facts × person-kind codex nodes
      const registered = [];
      for (const f of c.establishedFacts || []) {
        const sid = f.subjectId;
        if (!sid) continue;
        const t = topics[sid] || Object.values(topics).find(x => x.entityId === sid);
        if (!t || t.kind !== "person") continue;                      // both signals or nothing
        if (findExistingNpc(reg, sid, t.label || sid)) continue;      // already known (aliases included)
        if (Object.keys(reg).length >= REGISTRY_CAP) break;           // keep the people who matter
        reg[sid] = {
          id: sid, name: prettifyNpcName(String(t.label || sid)), role: "", description: "",
          firstMet: { locationId: null, day: f.day ?? t.createdDay ?? null }, relationship: 0,
          history: [`[d${f.day ?? "?"}] Known from what has passed between you.`],
          knownFacts: [], skillsObserved: [], status: "active", gender: null, pronouns: null,
          _backfilledFrom: "establishedFacts"
        };
        registered.push(reg[sid].name);
      }
      // (b) retro-mirror: registry people + walked places into the codex (one update per call —
      // applyCodexUpdates caps its batch at 4; per-entity calls keep every mirror counted)
      const before = Object.keys(topics).length;
      for (const n of Object.values(reg)) {
        try { applyCodexUpdates(c, [{ entityId: n.id, label: n.name, kind: "person", fact: n.role || "met in play" }], { day: n.firstMet?.day ?? null }); } catch { /* mirror only */ }
      }
      for (const [locId, p] of Object.entries(c.placeMemory || {})) {
        const label = ctx.content?.locations?.[locId]?.name || String(locId).replace(/[_-]+/g, " ").replace(/\b\w/g, ch => ch.toUpperCase());
        try { applyCodexUpdates(c, [{ entityId: locId, label: String(label).slice(0, 60), kind: "place", fact: "you have walked here" }], { day: p?.lastVisit ?? null }); } catch { /* mirror only */ }
      }
      const mirrored = Object.keys(topics).length - before;
      const notes = [];
      if (registered.length) notes.push(`People the story already established, now known: ${registered.join(", ")}.`);
      if (mirrored > 0) notes.push(`Your codex now records the people you've met and the places you've walked (${mirrored} added).`);
      return notes.length ? { notes } : {};
    }
  },
  {
    version: 16, id: "companion-stages-and-codex", playerFacing: true,
    // SNG-200 §1 + §4. Stage is now LIVE-DERIVED from bond against the companion's authored stages[] (not
    // a stored value), so a maxed bond reaches its true top stage the instant the ladder ships — Huginn at
    // bond 10 becomes stage 3 ("The One Who Stays") with no regrind. This step does the parts live
    // derivation can't: (a) give every current companion the codex node the new mirror writes going forward
    // (§4 — companions were in NEITHER the npc nor generated codex path), and (b) name, once, any companion
    // whose relationship has reached a stage the old two-stage cap kept hidden. Idempotent: codex dedupes;
    // the note fires once via the version gate. hooks never surface (§5). Never fabricates — reads the bond
    // the save already holds.
    apply: (c, ctx) => {
      const cat = ctx.content?.companions || {};
      const rules = ctx.content?.rules;
      const notes = [];
      for (const entry of c.companions || []) {
        const id = typeof entry === "string" ? entry : entry?.id;
        const def = cat[id];
        if (!def) continue;
        const name = c.companionNames?.[id] || def.name;
        const b = bondOf(c, id, rules, def.stages);
        try { applyCodexUpdates(c, [companionCodexUpdate({ ...def, name, id }, { stage: b.stage })], { day: null }); } catch { /* mirror only */ }
        // name a companion sitting at a stage beyond the old ceiling (stage ≥ 3, or its authored top when > 2)
        const top = companionStageCount(def.stages);
        if (b.stage >= 3 || (b.stage === top && top > 2)) {
          const st = (def.stages || []).find(x => x.stage === b.stage);
          if (st) notes.push(`${name} has grown into ${st.name}.`);
        }
      }
      return notes.length ? { notes: [`Your companions' stories can deepen further than they could: ${notes.join(" ")}`] } : {};
    }
  },
  {
    version: 17, id: "gen-tracking-object", playerFacing: false,
    // SNG-216. Older saves minted generated entities (notably transit locations, app.js) with `_gen: true` —
    // a boolean flag, not the tracking OBJECT every generate.js reader expects. The presence guard
    // `if (!g) return` passed on `true`, then the first WRITE (`g.engagementScore = …` in recordAttention)
    // threw "Cannot create property on boolean", aborting the whole turn's location commit mid-apply — the
    // real cause of the SNG-210 travel desync. generate.js's readers are now type-guarded (the urgent half),
    // so this can never crash again; this step heals the DATA so those entities re-enter the attention/tier
    // system instead of being permanently inert. Walks every generated record and, where `_gen` is not a
    // proper object, replaces it with a fresh default tracking object. Idempotent: only touches malformed
    // `_gen`; a real tracking object is left exactly as-is. Silent — no player-facing note (pure hygiene).
    apply: (c) => {
      const gen = c.generated;
      if (!gen || typeof gen !== "object") return {};
      let healed = 0;
      for (const type of ["npc", "location", "arc"]) {
        const pool = gen[type];
        if (!pool || typeof pool !== "object") continue;
        for (const rec of Object.values(pool)) {
          if (!rec || typeof rec !== "object") continue;
          if (rec._gen && typeof rec._gen === "object") continue; // already a proper tracking object
          rec._gen = {
            entityId: rec.id || null, type,
            birthWeight: 1, engagementScore: 0, tier: "fresh", rating: null,
            attentionHistory: [], createdDay: null,
            provenance: { healed: "sng-216-backfill" }
          };
          healed++;
        }
      }
      if (healed) console.log(`[reconcile] sng-216: healed ${healed} generated entit${healed === 1 ? "y" : "ies"} with a boolean/missing _gen → tracking object`);
      return {}; // silent hygiene — no player-facing note
    }
  },
  {
    version: 18, id: "quest-prose-escapes", playerFacing: false,
    // SNG-217. A model-authored structured quest (Silas's The Second Thread) stored paragraph breaks as the
    // literal two characters `\n` inside its JSON strings; the renderer showed them verbatim. The write path
    // now normalizes on store (structuredQuestRecord / applyQuestUpdates) and the render path renders the
    // markdown (`**bold**` + breaks) — this step heals quests ALREADY in the save. Normalizes literal
    // `\n`/`\t` → real breaks in every quest prose field. Idempotent: a real newline is never matched by the
    // literal-escape regex, so running twice is a no-op. Silent — pure text hygiene, no player-facing note.
    apply: (c) => {
      let healed = 0;
      const fix = (obj, key) => { if (!obj) return; const v = obj[key]; const n = normalizeProse(v); if (n !== v) { obj[key] = n; healed++; } };
      const fixArr = (obj, key) => { if (!obj || !Array.isArray(obj[key])) return; obj[key] = obj[key].map(x => { const n = normalizeProse(x); if (n !== x) healed++; return n; }); };
      for (const q of c.quests || []) {
        if (!q || typeof q !== "object") continue;
        fix(q, "premise"); fix(q, "stakes"); fix(q, "summary");
        fixArr(q, "progress");
        for (const s of q.stages || []) { fix(s, "objective"); fix(s, "condition"); fix(s, "change"); }
        for (const o of q.outcomes || []) { fix(o, "summary"); fixArr(o, "narration"); }
      }
      if (healed) console.log(`[reconcile] sng-217: normalized ${healed} quest prose field(s) that stored literal escape sequences`);
      return {}; // silent hygiene — no player-facing note
    }
  },
  {
    version: 19, id: "gen-location-promote", playerFacing: true,
    // SNG-221. The living world mints gen-locations (a named place the fiction reached before the map knew
    // it — "gen-stillwater-s-trouble"). Later a CANONICAL file is authored for that place ("the_old_warden_post":
    // the buildings, the layout, the rich description). Now the buildings live on the canonical id and the
    // PLAY-STATE (the wards seated, the claim, the visits) lives on the gen id, and nothing links them — one
    // place split across two ids. This promotes the gen-location to its canonical file: for every canonical
    // location that DECLARES `supersedes: [genId…]`, any of those gen ids present in this save has its
    // play-state MIGRATED onto the canonical id, and an alias is recorded so any lingering reference resolves.
    // GENERAL (§5): scans all canonical locations, not one Stillwater special-case. Canonical wins on
    // DESCRIPTION (the file's prose); the SAVE wins on STATE — the wards, claim and visits are CARRIED, never
    // blanked by the file's empty state fields (the one place the layers invert, §GUARD). Runs wherever the
    // gen id appears — currentLocationId, activeScene, placeMemory, knownPlaces, images — never a partial
    // migration that leaves a split-brain place. Idempotent: a gen id already aliased is skipped.
    apply: (c, ctx) => {
      const locs = ctx.content?.locations || {};
      c.locationAliases = c.locationAliases || {};
      let promoted = 0; let name = null;
      for (const [canonId, loc] of Object.entries(locs)) {
        for (const genId of (loc.supersedes || [])) {
          if (!genId || c.locationAliases[genId] === canonId) continue; // already promoted → no-op (idempotent)
          let moved = false;
          // placeMemory — the ward notes, the claim, the visits. Merge onto the canonical id; the SAVE's
          // recorded state wins (canonical placeMemory rarely exists — placeMemory is a save-only overlay).
          const gm = c.placeMemory?.[genId];
          if (gm) {
            c.placeMemory = c.placeMemory || {};
            const cm = c.placeMemory[canonId] || (c.placeMemory[canonId] = { visits: 0, notes: [], flags: {} });
            cm.visits = Math.max(cm.visits || 0, gm.visits || 0);
            for (const n of gm.notes || []) if (!(cm.notes || []).includes(n)) cm.notes = [...(cm.notes || []), n];
            cm.flags = { ...(cm.flags || {}), ...(gm.flags || {}) }; // save STATE wins on conflict
            if (gm.name && !cm.name) cm.name = gm.name;
            // §3c: structure the CLAIM/reactivation as a flag the engine + GM context can READ (not only prose).
            // The detailed ward text stays in notes (it narrates well); a future ward-mechanic fills `wards`.
            cm.claim = { ...(cm.claim || {}), reactivated: true, promotedFrom: genId, wards: cm.claim?.wards || [] };
            delete c.placeMemory[genId];
            moved = true;
          }
          // knownPlaces — keep the place known, under the real id (dedupe).
          if (Array.isArray(c.knownPlaces) && c.knownPlaces.includes(genId)) {
            c.knownPlaces = [...new Set(c.knownPlaces.map(p => (p === genId ? canonId : p)))];
            moved = true;
          }
          // the tracked location pointers (ties to SNG-210 — repoint wherever they sit at the gen id).
          if (c.currentLocationId === genId) { c.currentLocationId = canonId; moved = true; }
          if (c.activeScene && c.activeScene.locationId === genId) { c.activeScene.locationId = canonId; moved = true; }
          // images keyed to the gen id.
          if (c.locationImages && c.locationImages[genId] && !c.locationImages[canonId]) { c.locationImages[canonId] = c.locationImages[genId]; delete c.locationImages[genId]; moved = true; }
          // the generated pool record: mark it superseded for provenance (don't delete — a hard ref elsewhere
          // still resolves via the alias below; the canonical file now owns the description).
          const genRec = c.generated?.location?.[genId];
          if (genRec) { genRec.supersededBy = canonId; moved = true; }
          c.locationAliases[genId] = canonId; // the id bridge — belt-and-suspenders for any lingering gen-id ref
          if (moved) { promoted++; name = loc.name || canonId; }
        }
      }
      if (promoted) console.log(`[reconcile] sng-221: promoted ${promoted} gen-location(s) to their canonical file`);
      return promoted ? { notes: [`${name} is one place again — its buildings and the work you did there (the wards, the claim) are joined under its true name.`] } : {};
    }
  },
  {
    version: 6, id: "place-containment", playerFacing: true,
    // SNG-154 stage 4. Repair a save whose place hierarchy was scrambled before `parentId` existed.
    // Containment used to be inferred per-write from wherever the engine last believed the
    // character was standing, so rooms landed in the wrong building and a place promoted out of a
    // sub-place forgot what it was inside of. NOTHING IS DELETED: every sub-place keeps its record.
    //  (a) stamp parentId on every sub-place that lacks it (its current host — the status quo, now explicit)
    //  (b) a location that ALSO exists as someone's sub-place gains that parentId (the promotion link
    //      the Low Lamp Inn lost, which is why the map hash-gridded it across the world)
    //  (c) collapse truncation twins: two sub-places under ONE parent whose names are prefixes of
    //      each other (`upper-meadow` / `upper-meadow-north-of-millbrook-`) are one place recorded
    //      twice by the pre-SNG-152 40-char cut. Keep the longer name, union the notes.
    apply: (c) => {
      const pm = c.placeMemory || {};
      if (!Object.keys(pm).length) return {};
      let stamped = 0, linked = 0;
      const merged = [];
      for (const [locId, p] of Object.entries(pm)) {
        const subs = p?.subPlaces || {};
        for (const sp of Object.values(subs)) if (sp && !sp.parentId) { sp.parentId = locId; stamped++; }
        // (c) truncation twins, within this parent only
        const entries = Object.entries(subs).sort((a, b) => (b[1]?.name || "").length - (a[1]?.name || "").length);
        for (let i = 0; i < entries.length; i++) {
          const [keepSlug, keep] = entries[i];
          if (!subs[keepSlug]) continue;
          for (let j = i + 1; j < entries.length; j++) {
            const [dropSlug, drop] = entries[j];
            if (!subs[dropSlug] || dropSlug === keepSlug) continue;
            const a = String(keep?.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
            const b = String(drop?.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
            if (!a || !b || a === b || !a.startsWith(b) || b.length < 6) continue; // prefix-of, not merely similar
            if (drop?.note && !keep.note) keep.note = drop.note;
            keep.visited = keep.visited || drop.visited;
            keep.day = keep.day ?? drop.day;
            delete subs[dropSlug];
            merged.push(keep.name);
          }
        }
      }
      // (b) promoted-out-of-a-sub-place locations regain their parent
      for (const [, recs] of Object.entries(c.generated || {})) {
        for (const rec of Object.values(recs || {})) {
          if (!rec || rec.parentId || rec._gen?.type !== "location") continue;
          const slug = String(rec.id || "").toLowerCase();
          for (const [locId, p] of Object.entries(pm)) {
            if (locId === rec.id) continue;
            const subs = p?.subPlaces || {};
            const hit = subs[slug] || Object.values(subs).find(sp => String(sp?.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") === slug);
            if (hit) {
              rec.parentId = locId; rec._promotedFromSubPlace = true; linked++;
              // ✅ AEVI, ruling 4 (CCODE-656): the layout coordinate this step used to invalidate (the diagram
              // preferred a stored one over any anchor, and the Inn sat 416px from its parent) is retired — nothing
              // mints or reads it; on the ground a place is where its `worldPos` says, and a promoted one folds in.
              break;
            }
          }
        }
      }
      if (!stamped && !linked && !merged.length) return {};
      const notes = [];
      if (linked) notes.push(linked === 1
        ? `The world remembered its shape — a place you made real now knows what it sits inside, and the map puts it there.`
        : `The world remembered its shape — ${linked} places you made real now know what they sit inside, and the map puts them there.`);
      if (merged.length) notes.push(`Merged ${merged.length} place${merged.length === 1 ? "" : "s"} that had been recorded twice under a cut-off name: ${[...new Set(merged)].slice(0, 3).join(", ")}.`);
      return notes.length ? { notes } : {};
    }
  },
  {
    version: 95, id: "npc-registry-canon-id-merge", playerFacing: false,
    // ⛔ CCODE-24's OTHER HALF, HEALED IN THE DATA. `findExistingNpc` has known since CCODE-24 that `keeper_ilma`
    // and `keeper-ilma` are one person. `quests.js` wrote its ally/questState marker keyed by the RAW content id and
    // never asked — so a person the reader joins was forked by the writer.
    //
    // ⛑ MEASURED on 2026-10-04 across every live save: 137 registry people, exactly ONE forked pair — Courtney's
    // Adelheid holding `sister-vreni` (name "Sister Vreni", a role, met 23, relationship 4, firstMet day 2) beside
    // `sister_vreni` ({ id, name: "sister_vreni", questState: "allied", questNote: null }). The ally marker was
    // stranded on the orphan, so the woman the quest allied with did not know it.
    //
    // ⚠️ THE RICHER RECORD WINS AND THE MARKER MOVES TO IT. Which is richer is decided by what the record HOLDS,
    // never by which id looks tidier: a stub whose `name` is its own id is not a person, and the real record's
    // `met`/`history`/`relationship` are the evidence. Fields the survivor lacks are carried across rather than
    // dropped — a merge that loses what only one side held is the failure this file has recorded by name.
    apply: (c) => {
      const reg = c.npcRegistry;
      if (!reg || typeof reg !== "object") return {};
      const canon = (x) => String(x || "").toLowerCase().replace(/_/g, "-");
      const groups = new Map();
      for (const key of Object.keys(reg)) {
        const k = canon(key);
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(key);
      }
      // ⛑ how much of a person a record actually is — a stub named after its own key scores nothing
      const weight = (n, key) => {
        if (!n || typeof n !== "object") return -1;
        let w = 0;
        if (n.name && canon(n.name) !== canon(key)) w += 4;           // a real name, not the id wearing one
        if (n.role) w += 2;
        if (Number(n.met) > 0) w += 2;
        if (n.firstMet) w += 1;
        for (const f of ["history", "knownFacts", "skillsObserved", "creditedQuests", "completions"]) {
          if (Array.isArray(n[f]) && n[f].length) w += 1;
        }
        return w;
      };
      const merged = [];
      for (const [, keys] of groups) {
        if (keys.length < 2) continue;
        const ranked = keys.slice().sort((a, b) => weight(reg[b], b) - weight(reg[a], a) || a.localeCompare(b));
        const keep = ranked[0];
        for (const drop of ranked.slice(1)) {
          const from = reg[drop], into = reg[keep];
          if (!from || !into) { delete reg[drop]; continue; }
          // ⚠️ ONLY WHAT THE SURVIVOR DOES NOT ALREADY HAVE, and never the id or the name — those are the
          // survivor's by the ranking above, and taking the stub's would undo the merge.
          for (const [f, v] of Object.entries(from)) {
            if (f === "id" || f === "name") continue;
            if (v == null || v === "") continue;
            if (into[f] == null || into[f] === "" || (Array.isArray(into[f]) && !into[f].length)) into[f] = v;
          }
          // ⛑ and the fork is remembered, so a later meet under the old id lands on the survivor
          into.formerIds = [...new Set([...(Array.isArray(into.formerIds) ? into.formerIds : []), drop])];
          delete reg[drop];
          merged.push(`${drop} → ${keep}`);
        }
      }
      if (merged.length) console.log(`[reconcile] ccode-24b: merged ${merged.length} forked registry entr${merged.length === 1 ? "y" : "ies"} — ${merged.join(", ")}`);
      return {};   // silent hygiene — the player never saw the fork and does not need to hear about the merge
    }
  },
  {
    version: 20, id: "npc-registry-id-backfill", playerFacing: false,
    // CCODE-20. A quest/hunt-effect giver stub (quests.js npc_state/ally) was written {name, questState}
    // with NO `id` field. findExistingNpc reads `n.id.split(...)` on EVERY npcUpdate, so ONE id-less stub
    // threw and aborted the whole meet — the character the GM just introduced never registered, so its name
    // never stuck ("the fourth or fifth name none of them sticking"). The writer now stamps id and
    // findExistingNpc guards a missing id; this heals the DATA in saves that already carry an id-less stub.
    // Idempotent: sets id from the registry KEY only where it's missing; a well-formed entry is untouched.
    apply: (c) => {
      const reg = c.npcRegistry;
      if (!reg || typeof reg !== "object") return {};
      let healed = 0;
      for (const [key, n] of Object.entries(reg)) {
        if (n && typeof n === "object" && !n.id) { n.id = key; healed++; }
      }
      if (healed) console.log(`[reconcile] ccode-20: stamped id on ${healed} id-less npcRegistry entr${healed === 1 ? "y" : "ies"} (were poisoning findExistingNpc → the name-won't-stick bug)`);
      return {}; // silent hygiene — no player-facing note
    }
  },
  {
    version: 21, id: "quest-route-outcome-shape", playerFacing: false,
    // CCODE-21 / SNG-232 seam. structuredQuestRecord now guarantees routes={trad:string} + named outcomes, but
    // existing saves carry a structured quest (Silas's "The Second Thread") whose `routes` is an ARRAY of
    // {id,note} — the ENDING text landed in the wrong field — and whose `outcomes` are id-only. So "How you
    // might go through it" rendered [object Object] and "Resolve" was blank. Heal in place: recover each
    // outcome's missing summary from a same-id routes[].note, name it from its id, then drop the malformed
    // array routes to {}. A well-formed quest is untouched. Idempotent.
    apply: (c) => {
      const titleize = s => String(s || "").replace(/[-_]+/g, " ").replace(/\b\w/g, ch => ch.toUpperCase()).trim();
      let healed = 0;
      for (const q of (c.quests || [])) {
        if (!q || !q.structured) continue;
        if (Array.isArray(q.routes)) {
          const byId = {};
          for (const r of q.routes) if (r && r.id) byId[r.id] = r.note || r.text || r.summary || "";
          for (const o of (q.outcomes || [])) {
            if (!o) continue;
            if (!o.summary && byId[o.id]) o.summary = byId[o.id]; // recover the ending text from the wrong field
            if (!o.name && o.id) o.name = titleize(o.id);
          }
          q.routes = {}; // an array is not a tradition→text map — drop it (it rendered as [object Object])
          healed++;
        } else {
          for (const o of (q.outcomes || [])) if (o && !o.name && o.id) o.name = titleize(o.id);
        }
      }
      if (healed) console.log(`[reconcile] ccode-21: healed ${healed} quest(s) with array-shaped routes → recovered endings, emptied the bad routes`);
      return {};
    }
  },
  {
    version: 22, id: "reopen-flat-completed-structured-quests", playerFacing: true,
    // SNG-204/235 bug (Silas's waygate): before the applyQuestUpdates fix, a GM `complete` op FLAT-completed a
    // structured quest (status "completed", no outcomeId) — bypassing the OUTCOME decision that is the sole path
    // firing effects/wakes/waygates. So the quest read done while its ending was never chosen and its
    // create_waygate/wake never fired. Recover: a structured quest marked "completed" with NO outcomeId and all
    // stages done is re-opened to its DECISION (status active + awaitingResolution) so the player resolves it
    // properly. Also refresh its outcomes' EFFECTS from the current def (a since-authored effect like SNG-235's
    // create_waygate was never copied onto the started instance). A legitimately resolved quest (has outcomeId)
    // is untouched. Idempotent (a re-opened quest has no outcomeId but IS active, so it won't re-trigger).
    apply: (c, ctx) => {
      const defsRaw = ctx?.content?.quests || [];
      const defById = {};
      for (const d of (Array.isArray(defsRaw) ? defsRaw : [])) if (d && d.id) defById[String(d.id).replace(/_/g, "-")] = d;
      let reopened = 0, refreshed = 0;
      for (const q of (c.quests || [])) {
        if (!q || !q.structured) continue;
        const allStagesDone = (q.completedStages || []).length >= (q.stages || []).length || (q.stageIndex || 0) >= (q.stages || []).length;
        if (q.status !== "completed" || q.outcomeId || !allStagesDone) continue;
        q.status = "active"; q.awaitingResolution = true; delete q.resolvedAt;
        reopened++;
        const def = defById[String(q.id).replace(/_/g, "-")];
        if (def && Array.isArray(def.outcomes)) {
          for (const o of (q.outcomes || [])) {
            const dOut = def.outcomes.find(x => x.id === o.id);
            if (dOut && Array.isArray(dOut.effects) && dOut.effects.length) { o.effects = dOut.effects; refreshed++; } // current authoring wins for an unresolved quest
          }
        }
      }
      if (reopened) console.log(`[reconcile] sng-204/235: re-opened ${reopened} flat-completed structured quest(s) to their decision (refreshed ${refreshed} outcome effect-set(s) from the current def)`);
      return {};
    }
  },
  {
    version: 23, id: "repair-coerced-object-locations", playerFacing: true,
    // SNG-329 — ⚠️ THE DAMAGE IS ALREADY ON DISK, so a forward fix is only two-thirds of the job.
    //
    // `moveTo.location` could arrive as an OBJECT; `String(ref)` turned it into the literal text
    // "[object Object]", slugified to `gen-object-object`, TITLE-CASED to "[Object Object]", and minted into
    // `character.generated.location` — a write that persists, survives reload, and feeds its own
    // `descriptionSeed` back to the GM as context. Found in play by Erik (Splarf), traced by Aevi.
    //
    // ⛔ THE TITLE-CASING IS WHY IT SURVIVED. "[Object Object]" is a well-formed string with capitals and
    // spaces — every "does it have a name" check in this codebase passes it, and it reads like a place.
    // Three saves carry it, two from characters older than that play session.
    //
    // ⛔ AND IT DROPS RATHER THAN RENAMES. A record whose name was never real has no true name to restore;
    // inventing one would put a place into someone's canon the fiction never named. Dropping returns the
    // save to the state it would have had if the mint had refused — which is what the mint now does. If the
    // player is standing in it, they are moved to the place it was minted FROM rather than stranded.
    apply: (character) => {
      const gen = character?.generated?.location;
      if (!gen || typeof gen !== "object") return {};
      // ⛔ THE NARROW CHECK, NOT THE MINT'S WIDE ONE. `isCoercedObjectName` also catches a MISSING name,
      // which is a different defect with a non-destructive fix — and using it here deleted a legitimate
      // fixture in the suite, which is exactly how I found out. A migration that deletes must be scoped to
      // the damage: only the `[object Object]` artefact was never a real place.
      const bad = Object.entries(gen).filter(([, rec]) => isCoercedObjectArtefact(rec?.name));
      if (!bad.length) return {};
      for (const [id, rec] of bad) {
        if (character.currentLocationId === id) {
          character.currentLocationId = (Array.isArray(rec?.connections) && rec.connections[0]) || character.startingLocation || null;
        }
        if (Array.isArray(character.knownPlaces)) character.knownPlaces = character.knownPlaces.filter(k => k !== id);
        delete gen[id];
      }
      console.log(`[reconcile] sng-329: dropped ${bad.length} location(s) minted from a coerced object — ${bad.map(([id]) => id).join(", ")}`);
      return { note: `Removed ${bad.length} place record(s) that were never really named.` };
    }
  },
  {
    version: 24, id: "restore-lost-place-edges", playerFacing: true,
    // SNG-330 — ⚠️ THE ROADS A PLAYER ALREADY WALKED, PUT BACK.
    //
    // `mintTransitLocation` wrote both edges but only one of them could persist: `new → here` lives on
    // `character.generated.location`, while `here → new` mutated AUTHORED content, which is shared and
    // never saved. On reload the return road was gone, and with it the Travel button — while the place
    // still showed on the map, still read as known, and the fiction still remembered going there.
    //
    // ⛔ THIS IS ADDITIVE AND DERIVED, WHICH IS WHAT LETS IT RUN AT ALL: every edge it writes is one the
    // save already asserts from the other side. It invents no road — it copies `new → here` back as
    // `here → new` into `placeEdges`, where it can survive. Reconcile's law is "derives from durable state,
    // never fabricates history", and the generated store IS the durable state here.
    apply: (character) => {
      const gen = character?.generated?.location;
      if (!gen || typeof gen !== "object") return {};
      character.placeEdges = character.placeEdges || {};
      let restored = 0;
      for (const [id, rec] of Object.entries(gen)) {
        for (const other of (Array.isArray(rec?.connections) ? rec.connections : [])) {
          if (!other || other === id) continue;
          const have = character.placeEdges[other] || [];
          if (have.includes(id)) continue;
          character.placeEdges[other] = [...have, id];
          restored++;
        }
      }
      if (!restored) return {};
      console.log(`[reconcile] sng-330: restored ${restored} return road(s) that could not persist`);
      return { notes: [`The way back from ${restored} place${restored === 1 ? "" : "s"} you found is on your map again.`] };
    }
  },
  {
    version: 25, id: "grant-starting-training", playerFacing: true,
    // SNG-339b — ⚠️ THE GRANT ONLY FIRED AT CREATION, AND EVERY EXISTING CHARACTER ALREADY EXISTS.
    //
    // Erik: "I'm ready for Splarf to stop failing everything now." Splarf is level 1 with `skills: {}` — the
    // tables Aevi authored are live and correct, and they reach nobody who was made before them. This is
    // precisely what reconcile is for, and the same shape as `personal-arc-backfill`: a save from before a
    // feature existed gains what it is owed on next login.
    //
    // ⛔ IT GRANTS ONLY WHAT CREATION WOULD HAVE, and never lowers an existing rank — a character who has
    // already practised something keeps the higher number. Deriving from `background` + `domains.primary`,
    // both of which the save already carries; nothing is invented and nothing is guessed.
    apply: (c, ctx) => {
      const rules = ctx?.content?.rules || ctx?.rules;
      if (!rules?.startingSkills) return {};                 // tables unauthored — grant nothing, say nothing
      const owed = startingSkills({ backgroundId: c.background, traditionId: c.domains?.primary }, rules);
      const tags = Object.keys(owed);
      if (!tags.length) return {};
      c.skills = c.skills || {};
      const gained = [];
      for (const [tag, rank] of Object.entries(owed)) {
        if ((Number(c.skills[tag]) || 0) >= rank) continue;  // never lower what play has already earned
        c.skills[tag] = rank;
        gained.push(`${tag} ${rank}`);
      }
      if (!gained.length) return {};
      console.log(`[reconcile] sng-339b: granted the training ${c.name || "this character"} came with — ${gained.join(", ")}`);
      return { notes: [`What you came from finally counts for something: ${gained.join(", ")}.`] };
    }
  },
  {
    version: 26, id: "flag-severed-quest-prose", playerFacing: true,
    // SNG-343 — ⚠️ SIX SEVERED STRINGS ARE ALREADY IN SPLARF'S SAVE, and they cannot be recovered: the cut
    // ran at STORE time, so the rest was never written down.
    //
    // ⛔ THE CHOICE MATTERS AND I AM NOT REGENERATING. Aevi named three options — regenerate the quest, mark
    // the fields incomplete, or leave them silently. Regenerating REWRITES CANON THE PLAYER HAS ALREADY READ
    // AND MAY HAVE ACTED ON, which is a worse harm than a broken sentence: the quest they are halfway
    // through would quietly become a different quest. Leaving it silent is the option she rightly called
    // worst. So it is MARKED — and marked in the direction of repair-through-play rather than a scar.
    //
    // ⚠️ THE FLAG IS FOR THE GM, NOT THE PLAYER. A visible "[truncated]" tells the player the game is broken
    // and leaves the sentence just as broken. Telling the GM the text was severed lets it finish the
    // thought naturally in the next beat, which is the only route back to a whole quest that exists.
    apply: (c) => {
      // Exactly 200 and ending mid-word is the signature of the old `slice(0, 200)`. Checking both
      // together avoids flagging a legitimately 200-character sentence that happens to end on a boundary.
      const severed = (t) => typeof t === "string" && t.length === 200 && !/[.!?"’”)\]]\s*$/.test(t);
      const hit = [];
      for (const q of c.quests || []) {
        for (const st of q.stages || []) if (severed(st.objective)) { st._severed = true; hit.push(`${q.id}/${st.id}`); }
        for (const [k, v] of Object.entries(q.routes || {})) if (severed(v)) {
          q._severedRoutes = [...new Set([...(q._severedRoutes || []), k])];
          hit.push(`${q.id}/route:${k}`);
        }
      }
      if (!hit.length) return {};
      console.log(`[reconcile] sng-343: flagged ${hit.length} quest string(s) severed by the old store-time cap — ${hit.join(", ")}`);
      return { notes: [`Some quest text was cut short by a storage fault and has been flagged — the telling will fill it back in.`] };
    }
  },
  {
    version: 27, id: "grant-baseline-defense", playerFacing: true,
    // SNG-345 — martial_paths' OWN engineNote asked for this step by name: "SNG-022 reconciliation grants
    // them to existing characters on login (your Ent gets its branch-club next login)." The content said
    // so on 2026-07-07 and nothing read it, which is why Splarf reached level 1 with no way to defend
    // itself that did not come out of a build.
    //
    // ⚠️ THE FLOOR IS NOT A REWARD, so it is granted unconditionally rather than offered: Aevi's line
    // is "not a class, a FLOOR — the universal animal competence of protecting yourself." Offering it would
    // make it a choice, and a floor you can decline is not a floor.
    apply: (c, ctx) => {
      // ⛔ READ FROM WHAT THE CALLER ACTUALLY PASSES. I wrote `ctx.rules.martialPaths` first; the character
      // ctx is `{ content, profile }` and carries no `rules`, so this step would have run on every login,
      // found undefined, returned silently, and gated green — the PromisedButUnread family, reintroduced
      // inside the commit closing it. Both paths accepted so a caller that DOES pass `rules` also works,
      // and the miss is now LOUD rather than a silent no-op.
      const martial = ctx?.rules?.martialPaths || ctx?.content?.rules?.martialPaths;
      // Warn only when a REAL ctx was passed and the rules are missing from it. Tests deliberately call
      // reconcile(x, "character", {}) with no ctx at all; warning there fires nine times a suite and trains
      // everyone to scroll past the one that matters.
      if (!martial) {
        if (ctx?.content || ctx?.rules) console.warn("[reconcile] sng-345: ctx carries no martialPaths — baseline kit NOT granted");
        return {};
      }
      const { granted, kit, why } = grantMartialKit(c, martial);
      if (!granted.length) return {};
      console.log(`[reconcile] sng-345: granted ${granted.length} baseline ability(ies)${kit ? ` + the ${kit} form kit` : ""} — ${why}: ${granted.join(", ")}`);
      return { notes: [kit
        ? `You have always known how to defend yourself — and your form has its own answers. (${granted.length} abilities, free.)`
        : `You have always known how to defend yourself: brace, strike, break away, call for help. (${granted.length} abilities, free.)`] };
    }
  },
  {
    version: 28, id: "flag-unnamed-generated-npcs", playerFacing: false,
    // SNG-347 — Erik has at least one of these live: "someone tending the waystation fire—shelter-keeper,
    // traveler", minted from the generateRequest HINT and announced in bold as a name.
    //
    // ⛔ NOT RENAMED, MARKED. Three options existed and only one is honest: inventing a name writes canon
    // the player never heard; deleting the NPC removes someone the fiction already met; marking them
    // unnamed lets the telling supply the name, which is the only route to a REAL one. Same reasoning as
    // SNG-343's severed prose — a flag to the GM beats both a fabrication and a scar.
    apply: (c) => {
      const hit = [];
      for (const rec of Object.values(c.generated?.npc || {})) {
        if (rec.nameProvisional) continue;
        if (!isDescriptiveNotName(rec.name)) continue;
        rec.nameProvisional = true;
        if (!rec.description) rec.description = rec.name;
        hit.push(rec.name);
      }
      if (!hit.length) return {};
      console.log(`[reconcile] sng-347: ${hit.length} generated NPC(s) carry a DESCRIPTION where a name belongs — marked unnamed, to be named in play: ${hit.join(" · ")}`);
      return {};
    }
  },
  {
    version: 29, id: "ladder-derived-grants", playerFacing: true,
    // SNG-356 — ERIK RULED THE LADDER RETROACTIVE, so every existing character is owed what its
    // sub-attributes have always been worth. The harness previewed this on the real saves before it ran
    // (SNG-357 §1c) rather than after — a migration you cannot inspect first is one you find out about
    // from a player, which is the SNG-343 lesson pointed forward.
    //
    // ⚠️ IDEMPOTENT BY HIGH-WATER MARK, not by the version gate alone: `ladderPaid[sub]` records the
    // rank each pool was paid to, so this pays the DIFFERENCE and a second pass grants nothing. That also
    // makes the ordinary case (a rank bought in play) the same code path as the retroactive one.
    apply: (c, ctx) => {
      const ladder = ctx?.rules?.subAttributeLadder || ctx?.content?.rules?.subAttributeLadder;
      if (!ladder) { if (ctx?.content || ctx?.rules) console.warn("[reconcile] sng-356: ctx carries no subAttributeLadder — derived grants NOT applied"); return {}; }
      const applied = applyLadderGrants(c, ladder);
      if (!applied.length) return {};
      const parts = applied.map(g => `${g.sub} ${g.to} → +${g.amount} ${g.field}`);
      console.log(`[reconcile] sng-356: ladder grants applied — ${parts.join(" · ")}`);
      return { notes: [`What you have grown into has caught up with you: ${applied.map(g => `+${g.amount} ${g.unit || g.field}`).join(", ")}.`] };
    }
  },
  {
    version: 32, id: "holdings-from-assignments", playerFacing: true,
    // ⛔ SNG-358 — A PLACE THE PLAYER HAS HELD FOR THIRTY LEVELS THAT THE HOLDINGS SYSTEM HAS NEVER
    // HEARD OF. Aevi reported that the Raven's Home post "will leave state when the reconstruction
    // completes". ⚠️ IT IS WORSE THAN THAT: it is not in the holdings system at all. It exists only as an
    // assignment string. There is nothing for completion to delete because nothing was ever created.
    //
    // ⛔ AND THIS STEP MINTS NOTHING. It returns `offers` — the channel the reconcile contract has
    // carried since it was written ("GRANTS: surfaced, never auto-imposed") and that no step had ever
    // produced. ⚠️ THE EVIDENCE FOR WHY IS IN SILAS'S OWN SAVE: the charge "Silas's named delegate to
    // Mara Wells and the Hub committee water meeting" — which is a RELATIONSHIP and must never become a
    // holding — contains the words "holds the Millbrook crisis thread". A location resolver finds a real
    // authored place in the ONE assignment that must not have one. ⛔ AUTO-MINTING WOULD CREATE A POST AT
    // MILLBROOK OUT OF A DELEGATION TO A PERSON.
    //
    // ⚠️ SO THIS CLASSIFIES NOTHING. Every assignment without a holding is offered for REVIEW, with a
    // hint about what it looks like; the player decides. ⛔ A HINT IS NOT A FILTER — the trap charge is
    // offered too, marked as reading like a person rather than a place, because a charge silently
    // withheld is a decision made on the player's behalf by a heuristic that has already been wrong once.
    //
    // ⚠️ A `done` ASSIGNMENT IS OFFERED TOO, AND IS THE MOST IMPORTANT CASE — a finished reconstruction
    // is exactly when the post should outlive the work that built it.
    apply: (c, ctx) => {
      const list = Object.values(c.worldState?.assignments || {});
      if (!list.length) return {};
      const already = new Set((c.holdings || []).map(h => h?.fromAssignment).filter(Boolean));
      // ⛔ AND ONE THE PLAYER HAS ALREADY SAID IS NOT A PLACE IS NEVER ASKED ABOUT AGAIN. A question that
      // keeps being asked after it has been answered is nagging, and DESIGN_celebrations §3 is explicit that
      // anything firing more than once for the same subject is a bug that feels like one.
      for (const id of c.holdingsNotPlaces || []) already.add(id);
      const locations = ctx.content?.locations || {};
      // ⚠️ LONGEST NAME FIRST, so "Raven's Home" is not shadowed by a shorter place whose name is a
      // substring of it. Measured: 1 of Silas's 4 charges resolves to a real place, and a second
      // resolves to one it must never be given.
      const places = Object.values(locations)
        .filter(l => l && l.name && String(l.name).length > 3)
        .sort((a, b) => String(b.name).length - String(a.name).length);
      // ⛔ THE ROLE AND STRUCTURE WORDS A POST IS DESCRIBED WITH. "warden of", "post", "keeper" describe a
      // STANDING somewhere; "delegate to", "committee", "meeting" describe a person you answer to.
      const placeWord = /\b(post|hall|forge|keep|watch|station|steading|holding|workshop|laboratory|warden|keeper|steward|garrison|outpost)\b/i;
      const personWord = /\b(delegate to|committee|meeting|liaison|envoy|emissary)\b/i;
      const offers = [];
      for (const a of list) {
        if (!a?.id || already.has(a.id)) continue;
        const charge = String(a.charge || "");
        if (!charge) continue;
        const hit = places.find(l => charge.toLowerCase().includes(String(l.name).toLowerCase()));
        const looksLikePlace = placeWord.test(charge);
        const looksLikePerson = personWord.test(charge);
        offers.push({
          kind: "holding", assignmentId: a.id, npcId: a.npcId || null, npcName: a.npcName || null,
          charge, status: a.status || "working",
          // ⚠️ A SUGGESTION, NEVER A DECISION. The player names it — that is the part of the format that
          // makes it land, and a place they have cared about for thirty levels should not arrive
          // pre-named by a substring match.
          suggestedLocationId: hit?.id || null, suggestedLocationName: hit?.name || null,
          looksLikePlace, looksLikePerson,
          why: looksLikePerson && !looksLikePlace
            ? "This reads like a person you delegated to rather than a place you hold — probably not a holding."
            : looksLikePlace
              ? "This reads like a standing post — a place that would outlast the work."
              : "Only you can say whether this is a place."
        });
      }
      if (!offers.length) return {};
      // ⛔ AND THEY ARE PERSISTED, BECAUSE A RECONCILE STEP RUNS EXACTLY ONCE. `reconcile()` skips any
      // step whose version is at or below the save's `reconcileVersion`, so an offer returned and not
      // acted on that same session would be gone FOREVER — the question would be asked once, silently,
      // to a player who may not have been looking at the right screen.
      // ⚠️ AN OFFER IS A STANDING QUESTION UNTIL IT IS ANSWERED. It lives on the character, not in the
      // return value, and only accepting or dismissing it removes it.
      c.holdingOffers = [...(c.holdingOffers || []).filter(o => !offers.some(n => n.assignmentId === o.assignmentId)), ...offers];
      const n = offers.length;
      return { offers, notes: [`${n} assignment${n === 1 ? "" : "s"} may describe a place you hold — review ${n === 1 ? "it" : "them"} in your holdings.`] };
    }
  },
  {
    version: 33, id: "holdings-keeper-restored", playerFacing: true,
    // ⛔ ERIK 2026-09-05 — "I assigned them… but I can't see who is assigned." Silas's two accepted holds lost their keepers
    // on the world tick's FIRST pass (world count 1612): `unstewardedHoldings` read "not in the active company" as "gone",
    // and a steward is a delegate who stays at the hold — never a companion. The rule is fixed (`keeperGone`); this puts
    // back what it wiped: a hold with no keeper that came from an assignment gets that assignment's person, when the
    // registry does not say dead or departed. History says it happened. Nothing else moves — the condition it slipped to
    // stays, because a pass DID go by unkept; the keeper is simply back at their post.
    apply: (c) => {
      const restored = [];
      for (const h of c.holdings || []) {
        if (!h || h.steward || !h.fromAssignment) continue;
        const a = c.worldState?.assignments?.[h.fromAssignment];
        const npcId = a?.npcId || String(h.fromAssignment).split("::")[0] || null;
        if (!npcId) continue;
        const status = String(c.npcRegistry?.[npcId]?.status || "").toLowerCase();
        if (status === "dead" || status === "departed") continue;
        h.steward = npcId;
        h.history = [...(h.history || []), { at: null, from: h.condition, to: h.condition, note: "keeper restored — the tick had wiped a delegate for not travelling with you" }].slice(-12);
        restored.push(c.npcRegistry?.[npcId]?.name || a?.npcName || npcId);
      }
      if (!restored.length) return {};
      return { notes: [`${restored.join(" and ")} ${restored.length === 1 ? "is" : "are"} back at ${restored.length === 1 ? "the post they keep" : "the posts they keep"} — the world had counted them gone for not travelling with you.`] };
    }
  },
  {
    version: 34, id: "baseline-kit-retired", playerFacing: true,
    // ⛔ ERIK 2026-09-05: "we should remove those basic granted skills from saves too. no one needs them anymore."
    // ⚑ R47's free floor replaced them: every T1 craft has a zero-cost form, so a drained character keeps their own
    // tradition instead of four generic verbs. ⚠️ MEASURED BEFORE REMOVING — at zero energy Silas had seven
    // zero-cost moves and none was from this kit: the four are verbless, so the battle menu skipped them and they
    // have never been playable. Removing them takes nothing away that was reaching him.
    // ⬜ A REMOVAL, NOT A MIGRATION: only entries the kit itself granted, only while the dial says retired, and a
    // craft the player has RANKED UP is left alone — that is theirs now, however it arrived.
    apply: (c, ctx) => {
      // the SAME path step 33's neighbour uses — `martialPaths`, not `martial`. A ctx key guessed rather than
      // copied is how a step silently does nothing.
      const ids = retiredBaselineIds(ctx?.rules?.martialPaths || ctx?.content?.rules?.martialPaths);
      if (!ids.length || !Array.isArray(c.abilities)) return {};
      const drop = new Set(ids);
      const removed = c.abilities.filter(a => a && drop.has(a.abilityId) && (Number(a.level) || 1) <= 1).map(a => a.abilityId);
      if (!removed.length) return {};
      c.abilities = c.abilities.filter(a => !(a && drop.has(a.abilityId) && (Number(a.level) || 1) <= 1));
      return { notes: [`The four basic moves are gone from your sheet — every craft you carry now has its own free form beneath rank one.`] };
    }
  },
  {
    version: 35, id: "r48-back-pay", playerFacing: true,
    // ⛔ R48 — SIXTY-SEVEN DAYS WITH NO INCOME PATH AT ALL, and that was never a tuning problem: the hold
    // store landed v1.9.354 and pilgrims v1.9.360, both AFTER the span in question. Every pass before that
    // produced nothing because nothing produced.
    // ⚑ ERIK RULED THE LARGER NUMBER — Aevi's 880: the Threshold Post at `thriving` for 22 passes (704) plus
    // its temple's alms at meaning 1.0 (176). ⚠️ The 35-deed ledger's 280 is NOT in this figure; it is a
    // separate line and Erik has not called for it.
    // ⚠️ AND THE 2d CORRECTION RIDES WITH IT, because the number is PREDICATED on it: both holds slipped to
    // `strained` only because `unstewardedHoldings` wiped their keepers (§72). Erik: "they should have only
    // grown." 22 passes under constant keepers reaches `thriving` and stays there.
    apply: (c, ctx) => {
      // ⛔ SILAS ONLY (Erik 2026-09-07: "an error that went to all saves"). The 880 is computed from SILAS's Threshold Post over a span only his save lived through, and the `thriving` restore below repairs a keeper bug that happened to HIS holds.
      if (c?.id !== "char-mrhs8286") return {};
      const notes = [];
      const cur = ctx?.rules?.economy?.holdStore?.upkeepCurrency || "crystal";
      const r = credit(c, cur, 880, { origin: "arrears" });
      if (!r?.ok) return {};
      notes.push(`880 ${cur} reaches your purse — arrears the world owed you for sixty-seven days it had no way to pay.`);
      // the two holds the keeper bug cost: restored to what constant keepers would have reached.
      const grown = [];
      for (const h of c.holdings || []) {
        if (!h || h.condition === "thriving") continue;
        h.history = [...(h.history || []), { at: null, from: h.condition, to: "thriving",
          note: "R48 §2d — restored: the tick had wiped its keeper, and a kept hold would have climbed" }].slice(-12);
        h.condition = "thriving";
        grown.push(h.name || h.id);
      }
      if (grown.length) notes.push(`${grown.join(" and ")} ${grown.length === 1 ? "is" : "are"} thriving — what they would have reached had the tick not taken their keepers.`);
      return { notes };
    }
  },
  {
    version: 36, id: "r48-deed-ledger", playerFacing: true,
    // ⛔ R48's SECOND LINE, ruled separately (Erik: "add the 280 deed ledger too"). ⚑ 35 deeds at 8 crystal —
    // two `useful` goods, what a valley pays for a service rendered — against a ledger that already exists.
    // ⚠️ IT NEEDS NO NEW MECHANISM: it is a one-time settlement against deeds the world already recorded.
    //
    // ⚑ AND IT COUNTS THE DEEDS ON THE SAVE rather than paying a stored 280. A number typed here would be a
    // copy of a derived value — this project's most-repeated defect — and a character with a different ledger
    // would be paid Silas's arrears. ⚠️ The RATE is the ruling; the COUNT is the character's own.
    apply: (c, ctx) => {
      // ⛔ SILAS ONLY (Erik 2026-09-07: "an error that went to all saves"). The COUNT is the character's own, which is why this looked safe — but R48 is a one-time SETTLEMENT for a span that only Silas played through, not a standing rate, so on anyone else it is a windfall for deeds the world already paid for.
      if (c?.id !== "char-mrhs8286") return {};
      const deeds = Array.isArray(c.deeds) ? c.deeds.length : 0;
      if (!deeds) return {};
      const perDeed = 8;
      const cur = ctx?.rules?.economy?.holdStore?.upkeepCurrency || "crystal";
      const owed = deeds * perDeed;
      const r = credit(c, cur, owed, { origin: "arrears" });
      if (!r?.ok) return {};
      return { notes: [`${owed} ${cur} for ${deeds} deed${deeds === 1 ? "" : "s"} on your record — a valley pays for a service rendered, and nobody had ever counted.`] };
    }
  },
  {
    version: 37, id: "place-generated-locations", playerFacing: false,
    // ⛔ FOURTEEN PLACES ON SILAS'S SAVE WERE NOWHERE, and one of them is the Whistling Woman Post — the
    // hold he spent four rounds getting granted and the ground he is standing on. A location with no
    // `worldPos` makes `geodesic` return null, which is the RIGHT answer to a missing position and the
    // wrong state for a world to be in: nothing can be routed to or from a place that is nowhere.
    //
    // ⚑ THE MINT PATH NOW PLACES NEW ONES, but a creation-path fix alone leaves these fourteen nowhere
    // forever — they were written before the fix existed. ⚠️ This is NOT a stored copy of a derived value:
    // `worldPos` is the authoritative field every one of the 135 authored locations already carries, and
    // this gives a generated place the same standing rather than caching a computation.
    //
    // ⚠️ It derives from `connections[0]` — the place this one was made off — and SKIPS any location it
    // cannot anchor. A place with no placed ancestor stays honestly unplaced.
    apply: (c, ctx) => {
      const gen = c?.generated?.location;
      if (!gen || typeof gen !== "object") return {};
      const authored = ctx?.content?.locations || {};
      const look = (k) => gen[k] || authored[k] || null;
      const placed = [];
      for (const [id, rec] of Object.entries(gen)) {
        if (!rec || typeof rec !== "object") continue;
        if (rec.worldPos && Number.isFinite(Number(rec.worldPos.colatitude))) continue;
        const pos = worldPosForGenerated(id, look);
        if (!pos) continue;
        rec.worldPos = { colatitude: pos.colatitude, longitude: pos.longitude, depth: pos.depth };
        if (authored[id]) authored[id].worldPos = rec.worldPos;   // the live session reads this copy
        placed.push(id);
      }
      return placed.length ? { warnings: [`placed ${placed.length} generated location(s) that had no worldPos: ${placed.join(", ")}`] } : {};
    }
  },
  {
    version: 38, id: "r49-fell-pell", playerFacing: true,
    // ⛔ THE FICTION BUILT ALL THREE OF THESE AND THE RECORD CAUGHT NONE OF THEM (Erik 2026-09-06).
    //
    // ⚑ 1 · A HOLD THAT IS NOWHERE. Two of three holdings carry `locationId: null`, and Raven's Home has an
    // authored place waiting for it — `the_old_warden_post`, whose name is literally "Raven's Home (the Old
    // Warden Post)". ⚠️ An unplaced hold cannot be routed to, cannot send a caravan, and does not appear on
    // the map. ⛑ The Threshold Post is deliberately NOT guessed: the fiction says "the ridge relay node" and
    // no location matches that, so it is reported rather than invented.
    //
    // ⚑ 2 · THE FELL PELL IS A FORGE AND A FORGE IS AN ENTERPRISE. 23 mentions in the save, named in play at
    // Millbrook, with the fellowship formally opened at it — "The forge named the Fell Pell; the fellowship
    // formally opened." A place the story built and the sheet never held.
    //
    // ⚑ 3 · AND THE FELLOWSHIP IS A BAND. `canRaiseBand` reads READY for this character — 3 command slots,
    // 3 holdings — and has done for some time, while `character.bands` stayed null because nothing surfaced
    // it. ⚠️ The contingents are the roles the FICTION assigned, in the engine's own eight families
    // (FUNCTION_FAMILIES), not a vocabulary I invented for them.
    apply: (c, ctx) => {
      // ⛔ SILAS ONLY (Erik 2026-09-07: "an error that went to all saves"). The Fell Pell is Pell's forge, the Fellowship is the band the fiction named around Silas, and the rename is his hold. Another character's save gained a wife's workshop it had no story for.
      if (c?.id !== "char-mrhs8286") return {};
      const notes = [], warnings = [];
      const locs = ctx?.content?.locations || {};

      // ── 1 · put Raven's Home where the story put it
      const raven = (c.holdings || []).find(h => h && /raven/i.test(String(h.name || "")) && !h.locationId);
      if (raven && locs.the_old_warden_post) {
        raven.locationId = "the_old_warden_post";
        notes.push("Stillwater's Trouble is on the map at last — the Old Warden Post, where the story always had it.");   // ⚠️ NOT "Raven's Home": Erik called that name bogus and I carried it anyway
      }
      const stillNowhere = (c.holdings || []).filter(h => h && !h.locationId).map(h => h.name || h.id);
      if (stillNowhere.length) warnings.push(`holding(s) with no place, and none guessed: ${stillNowhere.join(", ")}`);

      // ── 2 · the forge, through addHolding so its shape is the engine's and not mine
      let forge = (c.holdings || []).find(h => h && /fell pell/i.test(String(h.name || "")));
      if (!forge && locs.millbrook) {
        forge = addHolding(c, { id: "the-fell-pell", kind: "enterprise", name: "The Fell Pell",
          locationId: "millbrook", steward: (c.npcRegistry || {}).pell ? "pell" : null,
          obligation: "the fellowship's work, and the road drainage it promised", day: c.clock?.day ?? null });
        if (forge) {
          forge.describedAs = "forge";
          forge.owner = "pell";   // SPEC_holdings_tempo §4: hers — kept by her, on his sheet, paying the household
          notes.push("The Fell Pell stands in your name — the forge the fellowship opened at, on the sheet where it belongs.");
        }
      }

      // ── 3 · the band the fiction already named
      const gate = canRaiseBand(c, { cfg: ctx?.rules?.martial || {}, renownBand: c.renownBand || null });
      const has = Array.isArray(c.bands) && c.bands.some(b => b && /fell pell/i.test(String(b.name || "")));
      if (gate.ready && !has) {
        // ⚠️ THE ROLES ARE THE FICTION'S OWN — "Calvar took the repair lead, Dara the logistics, Mara supply
        // and comms, Aldric the accounts; Fendt named to the fellowship" — mapped onto the engine's families.
        const roster = [
          ["pell", ["SHAPE", "HARM"], "Pell Ran Marsh — the smith the forge is named for"],
          ["calvar", ["SHAPE", "RESTORE"], "Calvar — repair lead"],
          ["dara-holt", ["MOVE", "SUSTAIN"], "Dara Holt, the Ditch-Mother — logistics"],
          ["mara-wells", ["KNOW", "SUSTAIN"], "Mara Wells — supply and comms"],
          ["aldric", ["KNOW"], "Aldric — accounts"],
          ["fendt", ["SHAPE", "KNOW"], "Fendt — filtration"],
        ].filter(([id]) => (c.npcRegistry || {})[id]);
        if (roster.length >= 3) {
          const r = raiseBand(c, { id: "fellowship-of-the-fell-pell", name: "The Fellowship of the Fell Pell",
            count: roster.length, quality: 2, from: "the-fell-pell", day: c.clock?.day ?? 0 });
          if (r?.ok) {
            // ⛔ CONTINGENTS ARE WHAT MAKES A BAND MORE THAN A NUMBER (CCODE-279) — groups of people who each
            // DO something. Flat `{count, quality}` still works; this says what they are actually for.
            r.band.contingents = roster.map(([id, does, what]) => ({
              n: 1, quality: 2, does, what, npcId: id,
            }));
            notes.push(`The Fellowship of the Fell Pell rides under your name — ${roster.length} named, and the first band you have ever raised. ${gate.why}.`);
          }
        } else warnings.push(`the Fell Pell fellowship is in the fiction but only ${roster.length} of its named people are on the registry`);
      }
      return { notes, warnings };
    }
  },
  {
    version: 39, id: "r49-heal-the-overwrite", playerFacing: true,
    // ⛔ A STALE TAB ATE A LEVEL, TWICE, AND EVERY FILE-SIDE RESTORE LOST THE RACE BACK. `resolveSaveConflict`
    // decided by wall clock, so a browser copy saved later — with FEWER writes behind it — won each time. The
    // guard is fixed (§102), but a client that never re-pulls still holds the old copy, and the one channel
    // that demonstrably reaches it is a reconcile step: step 38 landed on that very copy.
    //
    // ⚑ MEASURED BY DEED IDENTITY, THE LOST COPY IS A CLEAN SUPERSET — two deeds it holds that the stale one
    // lacks, and NONE the other way. So this heals rather than overwrites, and nothing played is at risk.
    // ⚠️ FLOORS, NEVER ASSIGNMENTS: `Math.max` on level and xp, and a deed added only when its `at` is absent.
    // A character who has since climbed past 31 keeps it; a second run changes nothing.
    apply: (c, ctx) => {
      const notes = [];
      // ⛔ THIS ONE IS PERSONAL, AND §95 CAUGHT ME NOT SAYING SO. R48 could be universal because it COUNTED
      // each character's own deeds; this restores TWO SPECIFIC DEEDS Silas played, and without an identity
      // guard it handed them — and their arrears — to every character who ever loads. That is the exact
      // defect §95 exists to prevent, in the step written next to it.
      if (c?.id !== "char-mrhs8286") return {};
      const LOST = { level: 31, xp: 3032 };
      const before = { level: Number(c.level) || 0, xp: Number(c.xp) || 0 };
      c.level = Math.max(before.level, LOST.level);
      c.xp = Math.max(before.xp, LOST.xp);

      const deeds = Array.isArray(c.deeds) ? c.deeds : (c.deeds = []);
      const seen = new Set(deeds.map(d => d && d.at).filter(Boolean));
      const RESTORED = [{"at":"2026-09-05T23:22:17.418Z","locationId":"gen-whistling-woman-post","communityId":null,"description":"Read a death-thread to find meaning—bridging two crafts to read a message written in the shape of a fragile life","tags":["insight","craft"],"weight":1,"spread":[],"day":16,"worldDay":67},{"at":"2026-09-06T00:27:44.201Z","locationId":"gen-whistling-woman-post","communityId":null,"description":"Refused to let a fractured courier slip past unanswered—read her death-thread to know what brought her, and held her steady through the breaking.","tags":["mercy","attending","clarity"],"weight":1,"spread":[],"day":16,"worldDay":68}];
      const added = RESTORED.filter(d => !seen.has(d.at));
      for (const d of added) deeds.push(d);

      // ⛑ AND THE LEDGER FOLLOWS THE DEEDS. R48 paid 8 a deed off the COUNT; two deeds arriving after that
      // settlement are two deeds it never counted, so they are paid at the same rate rather than left owed.
      if (added.length) {
        const cur = ctx?.rules?.economy?.holdStore?.upkeepCurrency || "crystal";
        const owed = added.length * 8;
        const r = credit(c, cur, owed, { origin: "arrears" });
        if (r?.ok) notes.push(`${added.length} deed${added.length === 1 ? "" : "s"} the record had lost are back on it, and ${owed} ${cur} with them.`);
      }
      if (c.level > before.level || c.xp > before.xp) {
        notes.push(`You are level ${c.level} again — ${c.xp} experience. A stale window had written an older you back over the real one; it will not happen again.`);
      }

      // ⛔ AND THE NAME ERIK ALREADY CORRECTED ONCE. He called "Raven's Home" bogus and named it Stillwater's
      // Trouble, and I carried the wrong one into a holding and a reconcile note anyway. His own history says
      // it: "Named and claimed the Raven's Home warden post as an Ashwarden base — Stillwater's Trouble".
      for (const h of (c.holdings || [])) {
        if (h && /raven'?s home/i.test(String(h.name || ""))) {
          h.name = "Stillwater's Trouble";
          notes.push("The warden post carries its right name now — Stillwater's Trouble.");
        }
      }
      return { notes };
    }
  },
  {
    version: 40, id: "codex-truncation-honest", playerFacing: false,
    // ⛔ A FRAGMENT MUST NOT STAND AS A WHOLE THOUGHT. Before SNG-152 fixed it, a 200-character clamp cut
    // codex facts mid-word with no mark. Measured on a real codex: 133 facts at exactly 205 characters and
    // 19 at 204, ALL on days 1-5, and none after — the clamp is long gone and the damage is permanent,
    // because the tail was never written down to recover.
    // ⚑ THIS MARKS, IT DOES NOT MEND. An ellipsis turns "the deathwork closing was p" from a sentence that
    // reads as badly written into a record that reads as CUT — the same honesty `geodesic` shows when it
    // returns null for a place with no position.
    // ⛑ CONSERVATIVE ON PURPOSE: a fact is only marked when it ends mid-word AND sits at the old boundary, so
    // a short note that simply has no full stop is left exactly as its author wrote it.
    apply: (c) => {
      const topics = c?.codex?.topics || c?.codex;
      if (!topics || typeof topics !== "object") return {};
      let marked = 0;
      for (const t of Object.values(topics)) {
        if (!t || !Array.isArray(t.facts)) continue;
        t.facts = t.facts.map((f) => {
          const str = String(f);
          if (str.length < 200 || str.length > 210) return f;      // not at the old clamp boundary
          const end = str.trimEnd();
          if (/[.!?…"')\]:;]$/.test(end)) return f;                 // it finished its sentence
          if (!/[A-Za-z]$/.test(end)) return f;                     // not a mid-word stop
          marked++;
          return end + "…";
        });
      }
      return marked ? { warnings: [`marked ${marked} codex fact(s) that a retired clamp cut mid-word — the text is unrecoverable, the record now says so`] } : {};
    }
  },
  {    version: 30, id: "restore-generated-teacher-roles", playerFacing: true,
    // SNG-355 §1c — ERIK'S SAVE NEEDS THIS AND CANNOT HEAL ITSELF. `recruit()` read `teaches` from the
    // AUTHORED catalog only, so a GENERATED NPC returned {} and the teacher role was dropped at the moment
    // of joining. He calls Veth-Ondra his teacher; his save says `teaches: null`.
    //
    // ⚠️ THE CURRICULUM MACHINERY WAS REAL AND REACHED NOTHING — curriculumFor, teachersForGM and
    // teacherOfferReady all read a field nothing ever populated for the people who actually travel with
    // you. Fixing recruit() stops the loss going forward; only this restores what was already lost.
    apply: (c) => {
      const reg = c.npcRegistry || {};
      const fixed = [];
      for (const m of c.company || []) {
        if (m.teaches || m.leftDay) continue;
        const t = reg[m.npcId]?.teaches;
        if (!t) continue;
        m.teaches = t;
        if (!m.roles.includes("trainer")) m.roles.push("trainer");
        fixed.push(`${reg[m.npcId]?.name || m.npcId} (${t})`);
      }
      if (!fixed.length) return {};
      console.log(`[reconcile] sng-355: restored ${fixed.length} teacher role(s) lost at recruit: ${fixed.join(", ")}`);
      return { notes: [`You remember who taught you: ${fixed.join(", ")}.`] };
    }
  },
  {
    version: 41, id: "slate-branch-restored", playerFacing: true,
    // ⛔ THE BRANCH THE SYNC OVERWROTE, MERGED BACK IN EVERY COPY. Measured in git: 4a50f0cf (rev 2500) held the
    // encrypted slate, both couriers at Whistling Woman Post and the post as a holding; browser pushes at 11:43,
    // 11:48 and 15:20 (revs 1853, 1858, 1794 — each LOWER) overwrote it, and Erik's phone asked the GM how the
    // runner was doing from a copy that had no runner. A committed save lost that race three times today;
    // this runs inside the tab. ⚑ mergeRecovery ADDS what the copy lacks and REMOVES nothing — idempotent by
    // version and by record, refuses any other character. The receipt is said out loud.
    apply: (c) => {
      const notes = [];
      for (const sn of SNAPSHOTS) {
        if (!sn || sn.forId !== c?.id) continue;
        const r = mergeRecovery(c, JSON.parse(JSON.stringify(sn.snap)));
        const line = mergeReceiptLine(r);
        if (!r.items.length && !r.people.length && !r.topics.length && !r.facts && !r.holdings.length && !r.quests.length && !r.bands.length) continue;
        console.log(`[reconcile] slate-branch-restored: ${line}`);
        notes.push(`${line} — the branch the sync overwrote on 2026-09-06, merged back; nothing you had since was removed.`);
      }
      return notes.length ? { notes } : {};
    }
  },
  {
    version: 42, id: "threshold-post-placed", playerFacing: true,
    // ⛔ A HOLDING WITH NO PLACE. The Threshold Post was claimed from an assignment (`locationId: null`) and step 38
    // deliberately did not guess where it stood. Erik asked; the save answers: Fendt — "built north of the mill gate
    // at the ridge relay node"; Mara — "the network's northern anchor"; the chronicle — from the Crossing's
    // east-side draw-well, "the midrow wayhouse, the mill gate, and something high on the ridge"; the deeds that
    // raised it are stamped at `the_crossing` — the HUB, and Erik confirms it: "I was at the crossing where all the waygates are
    // located (the hub)"; the small settlement the GM described was "Center", a Hub made twice. So: a day and a half outward on
    // the north-gate side, high on the ridge, overlooking the crossroads. The road north to the Whistling Woman is the gate.
    // Idempotent by record; Silas only.
    apply: (c) => {
      if (c?.id !== "char-mrhs8286") return {};
      const ID = "gen-threshold-post";
      c.generated = c.generated || {}; c.generated.location = c.generated.location || {};
      const notes = [];
      if (!c.generated.location[ID]) {
        c.generated.location[ID] = {
          id: ID, name: "Threshold Post", regionId: "the_center",
          descriptionSeed: "The ridge relay node north of the Crossing's mill gate — a sentinel post high on the moorland ridge, overlooking the settlement, the relay network's northern anchor. A warden post raised from blueprint into standing structure, a working mine of living iron beneath it, a death-warden temple at the sentinel. Three beacon stones cracked in the sentinel array; Fendt keeps it.",
          tags: ["ridge", "relay", "post", "moorland"], connections: ["the_crossing"], dangerLevel: 2,
          _gen: { type: "location", tier: "established", engagementScore: 4, birthWeight: 1, rating: null,
            attentionHistory: [{ kind: "revisit", day: 14 }, { kind: "revisit", day: 15 }], createdDay: 14,
            provenance: { locationId: "the_crossing", day: 14, hint: "the ridge relay node, north of the mill gate" }, lastAttentionDay: 15 },
          worldPos: { colatitude: 0.9, longitude: 30, depth: 0 },   // a day and a half outward, north-gate side (the registry sits at 19°)
        };
        notes.push("The Threshold Post is on the map: the ridge relay node a day and a half north of the Hub's gate, overlooking the crossroads.");
      }
      c.placeEdges = c.placeEdges || {};
      const cx = c.placeEdges.the_crossing = Array.isArray(c.placeEdges.the_crossing) ? c.placeEdges.the_crossing : [];
      if (!cx.includes(ID)) cx.push(ID);
      if (!Array.isArray(c.placeEdges[ID])) c.placeEdges[ID] = ["the_crossing"];
      const h = (c.holdings || []).find(x => x && !x.locationId && /threshold post/i.test(x.name || ""));
      if (h) { h.locationId = ID; notes.push("Fendt's post now knows where it stands."); }
      return notes.length ? { notes } : {};
    }
  },
  {
    version: 43, id: "edge-district-folded", playerFacing: true,
    // ⛔ AEVI (REPLY_admission_landing §2): the six `edge-district-*` topics survived the sweep because they share an
    // ID prefix, not a label prefix, and their parent is labelled "Huginn's Building — Edge District". A standing
    // id-prefix rule would have to guess a parent — "guessing is how a fold becomes a deletion" — so the parent
    // is NAMED here, once, for the one save that has the family. Same fold routine as the sweep; nothing trimmed.
    apply: (c) => {
      if (c?.id !== "char-mrhs8286") return {};
      const folded = foldTopicsByIdPrefix(c, "edge-district-", "radiant-plateau-edge");
      if (!folded.length) return {};
      console.log(`[reconcile] edge-district-folded: ${folded.join(", ")} → radiant-plateau-edge`);
      return { notes: [`${folded.length} Edge District hooks are filed under the district itself now — nothing was dropped, and the district's reading is due again.`] };
    }
  },
  {
    version: 44, id: "holds-features-and-the-made-gate", playerFacing: true,
    // ⛔ ERIK (po/ERIK_holds_features_and_the_made_gate.md, applied on his word 2026-09-06): all four holds carried ZERO
    // features while the fiction was written into their image prompts — "laboratory, workshop, Watch, forge, keeper's
    // hut — funded and staffed". And the Made Gate — a place Silas MADE, posted a watch over, set a guardian at — had
    // never been a hold. Through the engine's own doors (addHolding, setGarrison, addFeature with the catalogue), so
    // every event and history line a built thing gets, these get. Idempotent by record; Silas only. Needs the catalogue
    // in ctx.content — absent, it waits for a load that has one rather than minting kinds nothing can read.
    apply: (c, ctx = {}) => {
      if (c?.id !== "char-mrhs8286") return {};
      const hs = ctx.content?.rules?.economy?.holdStore;
      const cfg = hs ? { ...hs, features: ctx.content.rules.economy.holdFeatures || null } : null;
      if (!cfg?.features) return {};
      const notes = [];
      const has = (h, kind) => (h.features || []).some(f => f && f.kind === kind);
      const want = {
        "hold-cassiel-ord::full-reconstruction-of-the-raven-s-home-": [{ kind: "laboratory" }, { kind: "workshop", yields: "instruments" }, { kind: "watch" }, { kind: "forge" }, { kind: "keepers_hut" }, { kind: "ward_line" }],
        "hold-fendt::warden-of-the-threshold-post-at-the-ridg": [{ kind: "watch" }, { kind: "relay_station" }, { kind: "keepers_hut" }],
        "whistling-woman-post": [{ kind: "watch" }, { kind: "relay_station" }, { kind: "keepers_hut" }],
        "the-fell-pell": [{ kind: "forge" }, { kind: "smithy" }, { kind: "workshop", yields: "arms" }],
      };
      // §3 — the Made Gate, a hold: "he built the Whistling Woman to watch over it and raised Logana to guard it"
      const mgName = placeNameNow(ctx, c, "gen-the-made-gate", "Madegate");   // ⛑ CCODE-689 N2: the record's name, never a literal
      if (!(c.holdings || []).some(h => h && h.id === "hold-made-gate")) {
        addHolding(c, { id: "hold-made-gate", kind: "post", name: mgName, locationId: "gen-the-made-gate", steward: null, day: 16 });
        const mg = (c.holdings || []).find(h => h && h.id === "hold-made-gate");
        if (mg) { mg.describedAs = "a gate that was made rather than found"; if (!mg.condition) mg.condition = "holding"; notes.push(`${mgName} is yours on the record now — kept by your name, guarded by Logana, watched from the Whistling Woman.`); }
      }
      const mg = (c.holdings || []).find(h => h && h.id === "hold-made-gate");
      if (mg) {
        if (c.npcRegistry?.logana && !(mg.garrison || []).includes("logana")) setGarrison(c, "hold-made-gate", [...(mg.garrison || []), "logana"], { nameOf: (id) => c.npcRegistry?.[id]?.name || id });
        want["hold-made-gate"] = [{ kind: "gate" }, { kind: "ward_line" }];   // `waygate` is not a catalogue kind — Aevi's lane
      }
      let built = 0;
      for (const [id, feats] of Object.entries(want)) {
        const h = (c.holdings || []).find(x => x && x.id === id);
        if (!h) continue;
        for (const f of feats) if (!has(h, f.kind)) { const r = addFeature(c, id, { ...f, by: "you", day: 16, cfg }); if (r.ok) built++; }
      }
      const ww = (c.holdings || []).find(h => h && h.id === "whistling-woman-post");
      if (ww && mg && ww.watches !== "hold-made-gate") { ww.watches = "hold-made-gate"; notes.push(`The Whistling Woman Post watches over ${mgName} — while it stands, the gate is raided less; lose it and the gate is exposed.`); }
      if (built) notes.push(`${built} feature${built === 1 ? "" : "s"} the fiction already built are on your holds now — the record kept the picture and dropped the buildings.`);
      return notes.length ? { notes } : {};
    }
  },
  {
    version: 45, id: "gate-cluster-on-the-march", playerFacing: true,
    // ⛔ ERIK 2026-09-06: "A waygate is a huge deal… vast distances" and "the Whistling Woman Post was raised and built as a
    // watchpost for the gate — they need to be in the same local area." LOOKED UP: the Made Gate is a network gate whose
    // `waygateDefaultTo` is the Hub — it LEADS there, so its position is its MOUTH, and the mouth is at the Left Branch
    // approach by Stillwater's Trouble (Logana guards it; Deni walked through and arrived at the Hub). The placer had put
    // the gate beside the Hub, its clearing and the Whistling Woman by the Edge district forty days away, and step 42 had
    // put the ridge post by the Hub on the app's id stamp. All four move ONCE (a marker), edges follow, and the hold
    // carries what it keeps: a waygate. Silas only.
    apply: (c, ctx = {}) => {
      if (c?.id !== "char-mrhs8286") return {};
      const gl = c.generated?.location;
      if (!gl) return {};
      const MARK = "erik-2026-09-06-gate-cluster";
      const place = (id, pos, conns, prov = null) => {
        const r = gl[id];
        if (!r || r._placedBy === MARK) return false;
        r.worldPos = { ...pos, depth: 0 }; r.regionId = "valley"; r.connections = conns; r._placedBy = MARK;
        if (prov && r._gen) r._gen.provenance = { ...(r._gen.provenance || {}), locationId: prov };
        return true;
      };
      const moved = [];
      const mgName = placeNameNow(ctx, c, "gen-the-made-gate", "Madegate");   // ⛑ CCODE-689 N2
      if (place("gen-the-made-gate", { colatitude: 20.40, longitude: 251.95 }, ["gen-left-branch-gate-clearing", "gen-stillwater-s-trouble"], "gen-stillwater-s-trouble")) moved.push(mgName);
      if (place("gen-left-branch-gate-clearing", { colatitude: 20.44, longitude: 251.90 }, ["gen-the-made-gate", "gen-whistling-woman-post", "gen-stillwater-s-trouble"], "gen-the-made-gate")) moved.push("the gate clearing");
      if (place("gen-whistling-woman-post", { colatitude: 20.36, longitude: 252.10 }, ["gen-left-branch-gate-clearing", "gen-the-made-gate"], "gen-the-made-gate")) moved.push("the Whistling Woman Post");
      // (the ridge post was moved here once and moved back by step 47 — Erik: the Crossing IS the Hub; the road north is the gate)
      c.placeEdges = c.placeEdges || {};
      const link = (a, b) => { for (const [x, y] of [[a, b], [b, a]]) { const arr = Array.isArray(c.placeEdges[x]) ? c.placeEdges[x] : (c.placeEdges[x] = []); if (!arr.includes(y)) arr.push(y); } };
      link("gen-the-made-gate", "gen-left-branch-gate-clearing"); link("gen-the-made-gate", "gen-stillwater-s-trouble");
      link("gen-left-branch-gate-clearing", "gen-whistling-woman-post");
      // the guesses come out of the edges: the ridge post never stood by the Hub, the clearing never by the Edge
      if (Array.isArray(c.placeEdges["gen-left-branch-gate-clearing"])) c.placeEdges["gen-left-branch-gate-clearing"] = c.placeEdges["gen-left-branch-gate-clearing"].filter(x => x !== "radiant_plateau_edge");
      // ⛔ THE GATE JOINS THE NETWORK. waygate.js: a made gate is routed through only if it declares `networkCapable` —
      // SNG-243 §3 named the Made Gate "the player's first personal spoke" and the record never carried the opt-in, so
      // the gate Silas cut could carry nobody anywhere. Its own idempotence, apart from the move-marker.
      let joined = false;
      const mgLoc = gl["gen-the-made-gate"];
      if (mgLoc && mgLoc.waygate && !mgLoc.networkCapable) { mgLoc.networkCapable = true;   // SNG-243 §3: a made gate opts in
        joined = true; }
      // the hold carries what it keeps
      const hs = ctx.content?.rules?.economy?.holdStore;
      const cfg = hs ? { ...hs, features: ctx.content.rules.economy.holdFeatures || null } : null;
      const mg = (c.holdings || []).find(h => h && h.id === "hold-made-gate");
      let gateFeat = false;
      if (mg && cfg?.features && !(mg.features || []).some(f => f && f.kind === "waygate")) { const r = addFeature(c, "hold-made-gate", { kind: "waygate", by: "you", day: 14, cfg }); gateFeat = !!r.ok; }
      const notes = [];
      if (moved.length) notes.push(`On your word: ${moved.join(", ")} stand on the March now — the gate's mouth at the Left Branch approach by Stillwater's Trouble, the Whistling Woman beside it as its watch.`);
      if (gateFeat) notes.push(`${mgName} carries what it is: a waygate, made rather than found — one of a few in the world, and it leads to the Crossing.`);
      if (joined) notes.push("And the gate you made is in the network now — it can be aimed at, and aimed from. It never was before.");
      return notes.length ? { notes } : {};
    }
  },
  {
    version: 46, id: "stale-hold-art-cleared", playerFacing: true,
    // ⛔ SPEC_holdings_screen §2 — a hold's picture is minted from a prompt that begins with its NAME, cached forever, and a
    // rename never touched it: Stillwater's Trouble carries art captioned "Raven's Home". renameHolding clears it from now
    // on; this clears what was already stale — any hold whose decodable prompt names something other than the hold. An
    // authored image (no prompt in the url) is never touched. The next read mints it fresh. Every character; idempotent.
    apply: (c) => {
      const cleared = [];
      for (const h of c?.holdings || []) {
        if (!h || typeof h.image !== "string" || !h.name) continue;
        const m = /\/prompt\/([^?]+)/.exec(h.image);
        if (!m) continue;
        let prompt = ""; try { prompt = decodeURIComponent(m[1]); } catch { continue; }
        if (prompt.startsWith(h.name + ":") || prompt.startsWith(h.name + " ")) continue;
        delete h.image;
        cleared.push(h.name);
      }
      if (!cleared.length) return {};
      return { notes: [`${cleared.join(", ")}: the picture was of an old name and is put away — it will be drawn again under the name it has now.`] };
    }
  },
  {
    version: 47, id: "hub-is-the-crossing", playerFacing: true,
    // ⛔ ERIK 2026-09-06: "The game created the Hub by mistake. I traveled through the waygate to the Crossing — it thought I
    // was still near Millbrook and mistakenly created the hub instead of acknowledging that I was at the crossing where all
    // the waygates are located (the hub)." MEASURED: `gen-center` "Center" is that mistake — five structural references and
    // nothing narrative. And: "SwT is not far from the waygate in the Pale March… we walked a couple hours to a fork" —
    // the March waygate was NOT a waygate to the engine (a transit mint, no flag) and stood a day from Stillwater's Trouble.
    // So: Center folds into the Hub; the Pale March waygate becomes the gate Erik walked out of, two hours from the fork,
    // the fork two hours from Stillwater's Trouble; the ridge post goes back north of the Hub's gate, where its deeds
    // were stamped, and its road to the Whistling Woman is withdrawn — that road is the gate Silas made. Silas only.
    apply: (c, ctx = {}) => {
      if (c?.id !== "char-mrhs8286") return {};
      const gl = c.generated?.location;
      if (!gl) return {};
      const MARK = "erik-2026-09-06-hub-is-the-crossing";
      const notes = [];
      c.placeEdges = c.placeEdges || {};
      const link = (a, b) => { for (const [x, y] of [[a, b], [b, a]]) { const arr = Array.isArray(c.placeEdges[x]) ? c.placeEdges[x] : (c.placeEdges[x] = []); if (!arr.includes(y)) arr.push(y); } };
      const unlink = (a, b) => { for (const [x, y] of [[a, b], [b, a]]) if (Array.isArray(c.placeEdges[x])) c.placeEdges[x] = c.placeEdges[x].filter(z => z !== y); };
      // (a) Center → the Hub
      if (gl["gen-center"]) {
        delete gl["gen-center"];
        c.knownPlaces = [...new Set((c.knownPlaces || []).map(x => (x === "gen-center" ? "the_crossing" : x)))];
        for (const r of Object.values(gl)) if (r && Array.isArray(r.connections)) r.connections = r.connections.filter(x => x !== "gen-center");
        delete c.placeEdges["gen-center"];
        for (const k of Object.keys(c.placeEdges)) if (Array.isArray(c.placeEdges[k])) c.placeEdges[k] = c.placeEdges[k].filter(x => x !== "gen-center");
        notes.push("\"Center\" is gone from the map: it was the Hub, made twice when the gate carried you there and the game thought you were still by Millbrook. The Crossing is the Hub, where all the waygates are.");
      }
      // (b) the Pale March waygate is a gate, two hours from the fork; the fork two hours from Stillwater's Trouble
      const wg = gl["gen-waygate"];
      if (wg && wg._placedBy !== MARK) {
        // ⛑ CCODE-689 N2: THE RECORD'S NAME, NOT A LITERAL. This wrote "The Pale March Waygate" onto the save's own copy
        // and so overrode Erik's rename (Palegate) on every save it touched. A load without the record keeps the copy's own.
        Object.assign(wg, { name: ctx?.content?.locations?.["gen-waygate"]?.name || wg.name || "Palegate", waygate: true, waygateTier: 2, networkCapable: true, waygateDefaultTo: "the_crossing",
          tags: [...new Set([...(wg.tags || []), "waygate"])],
          descriptionSeed: "The waygate the Hub's crossroads opens onto the Pale March. A couple of hours' walk to the fork in the road, and Stillwater's Trouble beyond it.",
          worldPos: { colatitude: 20.20, longitude: 251.63, depth: 0 }, connections: ["gen-ashwarden-march-road", "millbrook"], _placedBy: MARK });
        notes.push("The Pale March waygate is a gate to the engine now — it never was — and it stands where you walked out of it, two hours from the fork.");
      }
      const fork = gl["gen-ashwarden-march-road"];
      if (fork && fork._placedBy !== MARK) Object.assign(fork, { worldPos: { colatitude: 20.24, longitude: 251.72, depth: 0 }, _placedBy: MARK });
      link("gen-waygate", "gen-ashwarden-march-road"); link("gen-ashwarden-march-road", "gen-stillwater-s-trouble");
      // (c) the ridge post back north of the Hub's gate; its road to the Whistling Woman is the gate
      const tp = gl["gen-threshold-post"];
      if (tp && tp._placedBy !== MARK) {
        Object.assign(tp, { regionId: "the_center", worldPos: { colatitude: 0.9, longitude: 30, depth: 0 }, connections: ["the_crossing"], _placedBy: MARK });
        if (tp._gen) tp._gen.provenance = { ...(tp._gen.provenance || {}), locationId: "the_crossing" };
        const ww = gl["gen-whistling-woman-post"];
        if (ww && Array.isArray(ww.connections)) ww.connections = ww.connections.filter(x => x !== "gen-threshold-post");
        link("gen-threshold-post", "the_crossing"); unlink("gen-threshold-post", "echo_river_crossing"); unlink("gen-threshold-post", "gen-whistling-woman-post");
        notes.push("The Threshold Post stands where it was built: the ridge north of the Hub's gate, overlooking the crossroads. The road north to the Whistling Woman is the gate you made.");
      }
      return notes.length ? { notes } : {};
    }
  },
  {
    version: 48, id: "silas-only-grants-revoked", playerFacing: true,
    // ⛔ WHAT THE UNGATED STEPS ALREADY GAVE, TAKEN BACK — on every save that is not Silas's. Steps 35, 36 and 38 are
    // gated now; this is for the copies that ran them before the gate. ⚠️ THE COIN COMES BACK ONLY AS FAR AS THE PURSE
    // STILL HOLDS IT: a player who spent it keeps what they spent, because the error is mine and the fair direction of a
    // wrong number is the player's way. ⚑ AND CONDITIONS ARE LEFT ALONE — step 35 set every hold to `thriving`, and taking
    // a rung back from a place someone has built on since would be a second error on top of the first. It is said instead.
    apply: (c) => {
      if (!c || c.id === "char-mrhs8286" || c._silasGrantsRevoked) return {};
      const ranThem = (Number(c.reconcileVersion) || 0) >= 35;
      const took = [];
      // the forge and the fellowship — Silas's story by name, unmistakable on another sheet
      const before = (c.holdings || []).length;
      c.holdings = (c.holdings || []).filter(h => !(h && h.id === "the-fell-pell"));
      if ((c.holdings || []).length < before) took.push("The Fell Pell");
      const bandsBefore = (c.bands || []).length;
      c.bands = (c.bands || []).filter(b => !(b && /fell pell/i.test(String(b.name || ""))));
      if ((c.bands || []).length < bandsBefore) took.push("the Fellowship of the Fell Pell");
      // the arrears — what those steps would have paid this character, never more than the purse holds
      // ⛔ THE PURSE HAS ONE DOOR OUT, and §95 caught my first cut writing the field directly. `debit` also refuses to
      // overdraw, which is the floor I had hand-rolled: take back only what is still there, never a crystal more.
      let coin = 0;
      if (ranThem) {
        const granted = 880 + 8 * (Array.isArray(c.deeds) ? c.deeds.length : 0);
        const have = Math.max(0, Number(c.purse?.crystal) || 0);
        const take = Math.min(have, granted);
        if (take > 0 && debit(c, "crystal", take, {})?.ok) coin = take;
      }
      if (!took.length && !coin) { c._silasGrantsRevoked = true; return {}; }
      c._silasGrantsRevoked = true;
      const parts = [];
      if (took.length) parts.push(took.join(" and "));
      if (coin) parts.push(`${coin} crystal`);
      console.log(`[reconcile] silas-only-grants-revoked: ${parts.join(" · ")}`);
      return { notes: [`${parts.join(" and ")} came to you by a fault in the world's bookkeeping — they belonged to another story, and they are gone from your sheet. Nothing you earned was touched, and anything already spent stays spent.`] };
    }
  },
  {
    version: 72, id: "pictures-to-our-service", playerFacing: false,
    // ⛔ CCODE-455 — EVERY PICTURE ADDRESS IN THE SAVE, POINTED AT THE SERVICE THAT CAN STILL ANSWER IT. Pollinations began charging on
    // 2026-09-19; our own Worker keeps what it serves and, on an address it has not seen, asks the old service first and keeps THOSE
    // bytes — so this rewrite changes where a picture is fetched from and never which picture it is.
    //
    // ⛑ ONE PASS OVER THE SAVE RATHER THAN A REWRITE AT EVERY READ. A picture address is stored in a dozen shapes — a record's `image`,
    // a `portrait`, `figureImages`, a gallery entry, a news item, a chronicle beat — and "rewrite it where it is read" is exactly the
    // shape of bug this project keeps finding: four readers changed, two missed, and the two that were missed are the ones a player uses.
    // The save is walked once, every string that begins with the old host is moved, and after that no reader has to know anything.
    //
    // ⚠️ IT TOUCHES NOTHING ELSE. `servicedURL` returns a string it does not recognise unchanged, so a prompt that merely mentions the old
    // host, an authored path, and every other string in the save come through untouched.
    //
    // ⛔ AND A KEY IS AN ADDRESS TOO. Measured on Silas's save the first time this ran: 292 addresses moved and TWO were left, both of them
    // KEYS — `composedImages` is keyed by the raw picture's address and holds the composed one. Moving only the values would have left every
    // composed picture he has unfindable, and `mintURL` would have composed a new one over the top of it. The same trap as CCODE-439's
    // placeholder-as-key, one layer down: when a map is keyed by a thing, migrating the thing means migrating the key.
    apply: (c) => {
      let moved = 0;
      const seen = new Set();
      const walk = (o, depth) => {
        if (!o || typeof o !== "object" || depth > 14 || seen.has(o)) return;
        seen.add(o);
        const isArray = Array.isArray(o);
        for (const [k, v] of Object.entries(o)) {
          if (typeof v === "string") { const s = servicedURL(v); if (s !== v) { o[k] = s; moved++; } }
          else if (v && typeof v === "object") walk(v, depth + 1);
          if (!isArray) { const nk = servicedURL(k); if (nk !== k) { o[nk] = o[k]; delete o[k]; moved++; } }
        }
      };
      walk(c, 0);
      if (!moved) return {};
      console.log(`[reconcile] ccode-455: ${moved} picture address(es) now ask our own service`);
      return {};
    }
  },
  {
    version: 73, id: "everyone-already-met-has-a-name", playerFacing: false,
    // ⛔ CCODE-462 — ERIK'S RULING, APPLIED BACKWARDS. "When the Hostel-keeper and the messenger are met first,
    // the GM needs to name them… whether or not the PC learns their name, they'll have one." That is closed at
    // the door now; these are the people who came through it before it was.
    //
    // ⚠️ IT DOES NOT RENAME ANYBODY. What the character calls them is what the character calls them — the label
    // stays exactly where it is, and all this writes is the name the WORLD has for them plus the flag saying the
    // character has not learned it. The existing reveal path does the rest if the fiction ever gives it up.
    // ⛑ Precedent, and the reason this is a step rather than a one-off: `reconcile.js` already carries a
    // hand-written repair turning ONE person, "The Runner", into "Corvin Teth". One person, by hand, because
    // there was no rule. This is the rule.
    apply: (c, ctx = {}) => {
      const reg = c?.npcRegistry;
      if (!reg || typeof reg !== "object") return {};
      const pools = ctx.content?.rules?.mintedNames || null;
      if (!pools) return {};   // ⚠️ no pools, no invention — absent stays absent
      const taken = Object.values(reg).map(n => n?.trueName || n?.name).filter(Boolean);
      let named = 0;
      for (const n of Object.values(reg)) {
        if (!n || typeof n !== "object" || !n.name) continue;
        if (n.trueName || n.nameRevealed) continue;              // already has one, or the player knows it
        if (!looksLikeRole(n.name, n.role || "")) continue;      // a real name is left alone
        const got = personName({ proposed: n.name, role: n.role || "", pools, taken, nameNotYetLearned: true, max: 60 });
        if (!got.trueName) continue;
        n.trueName = got.trueName;
        n.nameUnknown = true;
        taken.push(got.trueName);
        named++;
      }
      if (named) console.log(`[reconcile] ccode-462: ${named} person(s) already met now have the name the world knows them by`);
      return {};
    }
  },
  {
    version: 74, id: "a-departure-nobody-asked-for", playerFacing: false,
    // ⛔ CCODE-464 — A HELD GATE THAT CANNOT BE ANSWERED IS A SAVE THAT CANNOT BE PLAYED. Courtney's third
    // choice raised a departure to a place 168 days away, guessed from the words "the wayhouse" in a beat
    // about walking down a hill; declining it threw the act away, and taking the choice again raised the same
    // gate. A loop with no exit.
    //
    // ⛑ CLEARING IT IS SAFE BY THE GATE'S OWN DESIGN — "reload-safe: the card reappears; nothing has
    // committed." No energy is spent, no roll is made, nobody has moved. A gate the player genuinely wants
    // raises itself again the moment they take that action, and the parser will no longer raise this one.
    apply: (c) => {
      const g = c?._pendingIntent;
      if (!g || g.kind !== "departure") return {};
      c._pendingIntent = null;
      console.log(`[reconcile] ccode-464: a held departure to ${g.journeyDestId || "somewhere"} cleared — nothing had committed`);
      return {};
    }
  },
  {
    version: 75, id: "the-sex-matches-the-gender", playerFacing: false,
    // ⛔ ERIK'S RULING (2026-09-21): "the sex matches gender. only in the case of an entity without a sex
    // might you also not have a gender." Asked which leads, he ruled GENDER LEADS — so a gender already on
    // the record settles the sex, and the ~73 people carrying a gender and no sex stop being un-romanceable
    // by omission.
    // ⚠️ IT NEVER INVENTS ONE. `nonbinary` settles no sex, and neither does "unknown": those stay unset and
    // stay on the repair list, because a person whose record does not say is a question, not a default.
    // ⛑ AND IT CORRECTS A DISAGREEMENT IN THE RULED DIRECTION: Veln Ashpause carries `sex: "male"` beside
    // `gender: "woman"`, and §244 exists because Erik wanted her recorded as a woman. Gender-leads keeps her a
    // woman and fixes the sex; sex-leads would have undone the very correction that section was built for.
    apply: (c) => {
      const reg = c?.npcRegistry;
      if (!reg || typeof reg !== "object") return {};
      let filled = 0, corrected = 0;
      for (const n of Object.values(reg)) {
        if (!n || typeof n !== "object") continue;
        const want = sexFromGender(n.gender);
        if (!want) continue;                       // the gender settles nothing — leave it to be asked
        if (sexUnsaid(n)) { n.sex = want; filled++; continue; }
        if (normalizeSex(n.sex) !== want) { n.sex = want; corrected++; }
      }
      if (filled || corrected) console.log(`[reconcile] ccode-468: ${filled} sex(es) settled from a recorded gender, ${corrected} corrected to agree with it`);
      return {};
    }
  },
  {
    version: 76, id: "the-keeper-the-history-still-names", playerFacing: true,
    // ⛔ CCODE-469 — ERIK: "it lost its keeper somehow… i shouldn't have lost her." He did not lose HER: Vessin
    // Tallow-bark is in his registry, alive, met fifteen times. He lost the FIELD, because a steward op with an
    // empty payload wrote `null` straight past the door that refuses exactly that.
    //
    // ⛑ AND THE HISTORY IS THE EVIDENCE, WHICH IS WHY THIS IS A REPAIR AND NOT A GUESS. A holding's own log
    // records "X appointed keeper", and a keeper who is let go gets a matching line. So: no steward, an
    // appointment on the record, NO release after it, and that person still on the registry and not dead or
    // departed — then the record disagrees with itself and the log is the half that was written on purpose.
    // ⚠️ It restores nobody the log does not name, and nobody who left.
    apply: (c) => {
      const holds = Array.isArray(c?.holdings) ? c.holdings : [];
      const reg = c?.npcRegistry || {};
      const notes = [];
      for (const h of holds) {
        if (!h || h.steward) continue;
        const log = Array.isArray(h.history) ? h.history : [];
        let named = null;
        for (const row of log) {                        // last word wins: a later release cancels an earlier appointment
          const note = String((row && typeof row === "object" ? row.note : row) || "");
          const app = /^(.+?) appointed keeper/.exec(note);
          if (app) { named = app[1].trim(); continue; }
          if (/released from keeping it|is released from it|handed (it )?over|transferred/i.test(note)) named = null;
        }
        if (!named) continue;
        const hit = Object.entries(reg).find(([, n]) => n && String(n.name || "").trim().toLowerCase() === named.toLowerCase());
        if (!hit) continue;
        const [id, person] = hit;
        const status = String(person.status || "").toLowerCase();
        if (status === "dead" || status === "departed") continue;
        h.steward = id;
        h.history = [...log, { at: null, from: h.condition, to: h.condition, note: `${named} is keeping it again — the record had lost her, the log had not` }].slice(-12);
        notes.push(`${named} is keeping ${h.name || h.id} again — the record had lost the keeper your own log still named.`);
      }
      if (notes.length) console.log(`[reconcile] ccode-469: ${notes.length} keeper(s) restored from the holding's own history`);
      return notes.length ? { notes } : {};
    }
  },
  {
    version: 77, id: "an-offer-about-somebody-elses-place", playerFacing: false,
    // ⛔ CCODE-470 — Erik: "is suggesting Fell Pell thinks for Loki when it's Silas' place." The Fell Pell is
    // Silas's hold, and the offer about it is written down on TWO other saves: Loki's, whose only hold is the
    // Standing Annex, and Brynjar's, who holds nothing at all. ⚠️ `queueFeatureOffers` iterates
    // `character.holdings`, so it cannot have produced them there — the array crossed between characters,
    // which is the CCODE-427 class (swapping `character` is not sealing).
    // ⛑ Clearing them loses nothing: the answer path already refuses an offer whose holding it cannot find,
    // so these rows could never do anything but confuse. A real offer is re-queued by the next world pass.
    apply: (c) => {
      const offers = c?.featureOffers;
      if (!Array.isArray(offers) || !offers.length) return {};
      const own = new Set((Array.isArray(c.holdings) ? c.holdings : []).map(h => h && h.id).filter(Boolean));
      const keep = offers.filter(o => o && own.has(o.holdingId));
      if (keep.length === offers.length) return {};
      const dropped = offers.filter(o => !keep.includes(o)).map(o => `${o?.holdingName || o?.holdingId}`);
      c.featureOffers = keep;
      console.log(`[reconcile] ccode-470: ${dropped.length} feature offer(s) about a hold this character does not own, cleared — ${dropped.join(", ")}`);
      return {};
    }
  },
  {
    version: 78, id: "the-ent-grove-is-at-the-crossing", playerFacing: true,
    // ⛔ CCODE-474 — Erik: "Their is an Ent that stopped at the crossing before the Crossing became a big
    // city. He's in Silas' story in the save. you can put where he is (the Crossing's Ent Grove) near the
    // Market and Coliseum." The authored record is placed. This clears the copy of the old guess that a
    // save carries, so the fiction, the content and the save agree.
    // ⚠️ SHADOWED IS NOT HARMLESS. Content wins the clash at load — `CONTENT.locations[id] ||
    // character.generated.location[id]` — so this row changes nothing today. It is the copy that resurfaces
    // if the record moves packs or an older build reads the save, and it carries colatitude 20.202 /
    // longitude 252.095 in `valley`: beside the Pale March Waygate, which was the one road the stub had.
    // ⛑ THE FIRST DRAFT OF THIS STEP ALSO MOVED `placeMemory`, AND DRIVING IT ON SILAS'S REAL SAVE IS WHY
    // IT NO LONGER DOES. Two things showed up that reading could not:
    //   · the grove ALREADY has its own memory host, `placeMemory["gen-the-ent-grove"]`, with `visits: 1`
    //     and the real notes — so "moving" the gate's `the-ent-s-circle` stub created a DUPLICATE rather
    //     than filing anything, and the stub is `visited: false` with a note now carried by the authored
    //     appearance in full.
    //   · `placeMemory["gen-waygate"]` hosts FIFTEEN sub-places belonging to TWO different worlds — Hub
    //     Waygate Plaza, the Council of Mavens, the Hub Coliseum and Market Row alongside Edvar Crane's
    //     mill floor and the Ashwarden March road. A generic minted id conflated the Crossing's own gate
    //     with the one beside Millbrook. Re-filing ONE of fifteen makes that data less consistent, not
    //     more, and which nine move is a ruling. Reported in po/, untouched here.
    apply: (c, ctx = {}) => {
      const gen = c?.generated?.location?.["gen-the-ent-grove"];
      if (!gen) return {};
      if (gen.regionId === "the_center" && Number(gen.worldPos?.colatitude) <= 1) return {};
      gen.regionId = "the_center";
      gen.parentId = "the_crossing";
      gen.tier = "site";
      gen.worldPos = { colatitude: 0.46, longitude: 34, depth: 0 };
      gen.connections = ["the_crossing", "the_hundred_markets", "the_great_coliseum"];
      gen._placedBy = "ccode-474";
      console.log("[reconcile] ccode-474: the Ent Grove's own copy moved from the valley to the Crossing");
      // ⛑ CCODE-689 N2: the names the records have now
      const grove = placeNameNow(ctx, c, "gen-the-ent-grove", "Entgrove"), pale = placeNameNow(ctx, c, "gen-waygate", "Palegate");
      return { notes: [`${grove} stands where your own story put it — inside the Crossing, a short walk from the Hundred Markets and the Great Coliseum. Your record of it had it out in the valley beside ${pale}, which was never where you found it.`] };
    }
  },
  {
    version: 79, id: "what-you-have-heard-of", playerFacing: true,
    // ⛔ CCODE-483 — Erik: "we need a way to know these kind of power figures by reputation… Your codex will
    // list the powers of the region you start in or are from, as well as some of the bigger powers in the
    // world." Creation seeds a character being born; this is the other door, for everybody who already
    // exists — the same sentence app.js's chargen path carries above `ensureCharacterStyle`.
    // ⚠️ IT KNOWS OF THE POWER, NOT OF ITS LEADER. Nothing is added to `npcRegistry`: knowing of the Gralloch
    // Crown is not knowing Harl Osric Maddock, and minting a stranger into your known-people would undo the
    // rule CCODE-462 settled.
    apply: (c, ctx) => {
      const content = ctx?.content;
      if (!content?.powers?.length) return {};            // no powers loaded — nothing to have heard of
      const seeded = seedPowerKnowledge(c, { content, day: ctx?.day ?? null });
      if (!seeded.learned.length) return {};
      for (const spec of seeded.updates) seedReferenceTopic(c, spec);   // ⚠️ minted outside the discovery cap
      const home = seeded.learned.filter(l => l.how === "home").length;
      const far = seeded.learned.length - home;
      console.log(`[reconcile] ccode-483: heard of ${seeded.learned.length} power(s) \u2014 ${seeded.learned.map(l => l.name).join(", ")}`);
      return { notes: [`Your codex now holds what you have heard of the forces that hold ground${home ? ` \u2014 ${home} in your own country` : ""}${far ? `${home ? " and" : " \u2014"} ${far} whose names travel` : ""}. You have not met any of them; this is reputation, and it is where learning about them starts.`] };
    }
  },
  {
    version: 83, id: "the-vow-nobody-wrote-down", playerFacing: true,
    // ⛔ SNG-653 §1 (ERIK, from Loki's play) — A PROMISE THE GAME WATCHED BEING MADE AND DID NOT RECORD.
    // Loki's history carries the scene word for word: "she accepted Loki's confession and made a mutual vow:
    // if death claims one, the other will reach for them. She held Loki's wrist when she said yes. The pact is
    // made." The screen kept telling him to go and have that conversation, because `wouldReachFor` reads the
    // BOND and a bond is not a promise — and no field, op or tag existed for one.
    //
    // ⚠️ NOT A GENERAL BACKFILL, BY AEVI'S RULING (2026-09-25): "hand-fix Loki's pledge with Vess, mutual,
    // citing the d4 line. Play fills the rest." A history-pattern migration over prose would find phrasings
    // that are not pacts and miss pacts that are not phrased that way, and there is exactly ONE known case in
    // 14 saves. ⛑ So this reads the EVIDENCE and refuses without it: the person's own history must name both
    // the reaching and the death, and the words it stores are that line, not a summary of it.
    apply: (c, ctx) => {
      const reg = c?.npcRegistry || {};
      const added = [];
      for (const [id, n] of Object.entries(reg)) {
        if (!n || typeof n !== "object") continue;
        if (pledgeFrom(c, id)) continue;                                  // already said, nothing to add
        const lines = (Array.isArray(n.history) ? n.history : [])
          .map(h => (typeof h === "string" ? h : h?.text || "")).filter(Boolean);
        // ⛔ BOTH HALVES, IN ONE LINE. "vow" alone is a wedding; "death" alone is a battle. The pact is the
        // sentence that carries the reaching AND the dying, which is what makes this evidence and not a guess.
        const line = lines.find(s => /\b(reach for|come for|will reach|vow|pact)\b/i.test(s) && /\b(death|dies|dying|killed|claims one)\b/i.test(s));
        if (!line) continue;
        const mutual = /\bmutual\b|\beach other\b|\bthe other will\b|\bboth\b/i.test(line);
        // ⚠️ THE DAY IS IN THE LINE, AND STAMPING TODAY WOULD BE A LIE THE SCREEN THEN REPEATS. History rows
        // are written "[d4] …"; Loki's vow was day 4 and this runs on day 400. Dating it now is the same shape
        // as an undated save stamped with the hour it was read — an absence turned into an answer. When the
        // line carries no day, `null` says so rather than guessing.
        const dayIn = /^\s*\[d(\d+)\]/.exec(line);
        recordPledge(c, { npcId: id, day: dayIn ? Number(dayIn[1]) : null, mutual, words: line, source: "history" });
        added.push({ name: n.name || id, mutual });
      }
      if (!added.length) return {};
      console.log(`[reconcile] sng-653: ${added.length} pledge(s) written from their own history — ${added.map(a => a.name).join(", ")}`);
      return { notes: added.map(a => `${a.name} said they would come for you, and it is written down now${a.mutual ? " — and you said it back, so you owe them the same road" : ""}.`) };
    }
  },
  {
    version: 80, id: "the-people-you-are-of-was-renamed", playerFacing: false,
    // ⛔ CCODE-486 — FOUR SAVES NAME A PEOPLE THE CONTENT NO LONGER HAS. `origin` is an id, and the origins
    // were renamed to `valleyfolk` and `radiant_plateau`; the saves still carry `valley` and `radiant`, so every
    // lookup through `origins.find(o => o.id === character.origin)` came back undefined for them.
    // ⚠️ FOUND THROUGH WHAT IT BROKE, NOT BY READING THE CONTENT: CCODE-483 asks a character's people where
    // they are FROM, and for these saves the answer was silently nothing — they fell back to the region they
    // happened to be standing in. A stale id does not throw; it reads as "no such people".
    // ⛑ AND THE MAP IS AEVI'S, NOT MINE. I reported the two ids and did not guess the pairs, obvious as they
    // looked; she ruled it ("the renamed origins: yes"), so what is below is a content decision I am applying.
    apply: (c, ctx) => {
      const RENAMED = { valley: "valleyfolk", radiant: "radiant_plateau" };
      const origins = ctx?.content?.origins;
      const list = Array.isArray(origins) ? origins : Object.values(origins || {});
      if (!list.length) return {};                       // no origins loaded — nothing to check against
      const has = (id) => list.some(o => o?.id === id);
      const now = RENAMED[String(c?.origin || "")];
      // ⚠️ ONLY WHEN THE OLD ID IS GENUINELY GONE AND THE NEW ONE IS GENUINELY THERE. If a later pass brings
      // `valley` back as a real people, this must do nothing rather than overwrite a live choice.
      if (!now || has(c.origin) || !has(now)) return {};
      const was = c.origin;
      c.origin = now;
      console.log(`[reconcile] ccode-486: origin ${was} → ${now} (the people was renamed)`);
      return { warnings: [`origin ${was} was renamed to ${now}`] };
    }
  },
  {
    version: 81, id: "two-high-luminaries-were-one-person", playerFacing: false,
    // ⛔ CCODE-488 (SNG-646, ERIK: "yes on Sera") — TWO RECORDS OF ONE OFFICE. `high_luminary` and
    // `the_high_luminary` were both the Master of the Radiant Plateau; Aevi merged them into the second and
    // retired the first. A save that named the retired one would look up nobody.
    // ⚠️ AND IT IS NOT IN THE REGISTRY, WHICH IS WHERE THE CHANGE SET EXPECTED IT. Measured across all sixteen
    // saves: three entries, all in QUESTS — `quests[].giver` and `quests[].outcomes[].effects[].npc`. A quest
    // whose giver resolves to nobody is a quest that cannot be handed in.
    // ⛑ SO IT WALKS THE SAVE INSTEAD OF NAMING THE PLACES. Measured the other way round — tracking an id that
    // IS on the saves — a person lives in twenty-five distinct shapes: `npcRegistry`, `codex.topics`,
    // `worldState.wantProgress`, `offscreenBacklog`, `establishedFacts`, `bondLog`, `gallery`, `generated.npc`,
    // `company`, `personalArc.stages[].anchors`, `newsLog[].figureId` and on. Any hand-written list is a list of
    // the ones I thought of, which is how a migration leaves a save half-renamed.
    // ⚠️ EXACT MATCHES ONLY, on strings and on object KEYS: `the_high_luminary` contains `high_luminary`, so a
    // substring rename would produce `the_the_high_luminary` everywhere the survivor is already named.
    apply: (c, ctx) => {
      const RENAMED = { high_luminary: "the_high_luminary" };
      const npcs = ctx?.content?.npcs;
      if (!npcs) return {};                                  // no content — nothing to check against
      let moved = 0;
      const rename = (node) => {
        if (Array.isArray(node)) { for (let i = 0; i < node.length; i++) {
          const v = node[i];
          if (typeof v === "string" && RENAMED[v]) { node[i] = RENAMED[v]; moved++; }
          else rename(v);
        } return; }
        if (!node || typeof node !== "object") return;
        for (const k of Object.keys(node)) {
          const v = node[k];
          if (typeof v === "string" && RENAMED[v]) { node[k] = RENAMED[v]; moved++; }
          else rename(v);
          // ⛑ a KEY that is the id — a registry, a codex topic, a progress map are all keyed by person
          if (RENAMED[k]) {
            const to = RENAMED[k];
            if (node[to] === undefined) node[to] = node[k];   // ⚠️ never clobber a record already under the new id
            delete node[k];
            moved++;
          }
        }
      };
      // ⚠️ ONLY WHEN THE OLD ID IS GENUINELY GONE AND THE NEW ONE IS GENUINELY THERE, so a content pass that
      // brings the old record back makes this do nothing rather than rewrite a live reference.
      for (const from of Object.keys(RENAMED)) if (npcs[from] || !npcs[RENAMED[from]]) return {};
      rename(c);
      if (!moved) return {};
      console.log(`[reconcile] ccode-488: ${moved} reference(s) moved to the surviving High Luminary`);
      return { warnings: [`${moved} reference(s) renamed: high_luminary → the_high_luminary (one office, one person)`] };
    }
  },
  {
    version: 82, id: "who-your-nemesis-is", playerFacing: false,
    // ⛔ SNG-648 §3.5 (ERIK: "I want you to make sure the game engine and GM know to do this") — EVERY EXISTING
    // CHARACTER GETS THE SHORTLIST. Aevi: "a reconcile step runs the choice for every existing character."
    // ⚠️ AND IT STOPS AT THE SHORTLIST, WHICH IS THE HALF A RECONCILE STEP CAN HONESTLY DO. The choice itself is a
    // model call — it judges the one signal a score cannot, whether the figure and the arc answer each other — and
    // a reconcile step runs on load, synchronously, with no key and no network. A step that pretended to choose
    // would be binding a nemesis by score alone and calling it the judgement.
    // ⛑ So the pure half lands here and `maybeChooseNemesis` in app.js does the rest off the play loop, the same
    // seam `maybeSummariseTopics` uses. A character whose shortlist is staked has a nemesis the moment they play.
    apply: (c, ctx) => {
      const content = ctx?.content;
      if (!content?.rules?.nemesis) return {};                 // dials not loaded — nothing to run
      if (c?.nemesis?.figureId) return {};                     // already bound, by this or by the choosing call
      const out = nemesisCandidates(c, { content });
      if (!out.candidates.length) return {};
      c.nemesis = { figureId: null, pending: true, shortlist: out.candidates.map(x => ({ id: x.id, score: x.score, why: x.hits.map(h => h.why) })),
        unreadable: out.unreadable, considered: out.considered, since: ctx?.day ?? null, lastSurfacedDay: null };
      console.log(`[reconcile] ccode-491: nemesis shortlist for ${c.name || c.id}: ${out.candidates.map(x => `${x.id} (${x.score})`).join(", ")}`);
      return {};
    }
  },
  {
    // ⚠️ 84, NOT 83. I wrote 83 because the step above it is 82 — and `the-vow-nobody-wrote-down` already
    // holds 83 from 136 lines further up, where the list stops being in order. A save already stamped 83
    // would have skipped this step forever, silently, which is how a repair goes missing. §363 gates it.
    version: 84, id: "a-party-member-points-at-a-person", playerFacing: true,
    // ⛔ CCODE-524 · ERIK, IN PLAY: "Right now Loki ONLY has Orly."
    //
    // His company carries THREE people. Two of the ids are in no registry — the people are there under
    // `taken-person` (Sable) and `steady-voice-woman` (Ravel) — so `jobPersonFor` answers null and the party
    // screen's `.filter(x => x.p)` drops them without a word. Orla's id happens to match, so she is the one
    // he sees.
    //
    // ⚠️ CCODE-514 FIXED THE WRITE DOOR AN HOUR EARLIER AND STOPPED THERE. Its own comment in
    // `applyPartyOps` names sable and ravel as "three orphans in the live saves" — the sentence was written
    // and the orphans were left. Fixing the producer is not fixing what the producer already wrote.
    //
    // ⛑ The same resolver the write door uses, so a repair and a join can never disagree about who somebody
    // is. A row that still resolves to nobody is LEFT ALONE and reported — renaming it to a guess would be
    // inventing a person.
    apply: (c, ctx) => {
      const reg = c?.npcRegistry || {};
      const content = ctx?.content || {};
      // ⛔ THE SAME QUESTION THE READER ASKS. `jobPersonFor` resolves an id through the registry, then the
      // authored npcs, then the authored companions — so an id any of those three answer is NOT an orphan.
      // ⚠️ My first cut checked the registry alone, and Loki's `companions: ["coil"]` would have been hunted
      // for a replacement: `coil` is one of the nine AUTHORED companions and the game finds him perfectly.
      // A repair must ask the same question as the reader whose failure it is repairing.
      const resolves = (id) => !!(reg[id] || content?.npcs?.[id] || content?.companions?.[id]);
      const fixed = [];
      const seen = new Set();
      for (const key of ["company", "companions"]) {
        const list = c?.[key];
        if (!Array.isArray(list)) continue;
        for (const row of list) {
          const isRow = row && typeof row === "object";
          const id = String(isRow ? (row.npcId || "") : (row || ""));
          if (!id || resolves(id)) continue;                         // already points at somebody
          // ⛑ AND THE ID IS OFFERED AS THE NAME. A company row carries no `name`, so the resolver would have
          // an id matching no key and nothing else to go on — `findExistingNpc(reg, "sable", "")` finds
          // nobody while `(reg, "sable", "Sable")` lands on `taken-person`. An orphan id IS the name the GM
          // used, lowercased; that is what "add Sable to my party" writes.
          const named = (isRow ? String(row.name || "") : String(c?.companionNames?.[id] || "")) || id;
          const hit = findExistingNpc(reg, id, named) || findExistingNpc(reg, id, id.replace(/[-_]+/g, " "));
          if (!hit?.id || String(hit.id) === id) continue;
          // ⚠️ AND NEVER ONTO SOMEBODY WHO IS ALREADY IN THE LIST — two orphans resolving to one person
          // would merge two party members into one and lose the other for good.
          if (seen.has(String(hit.id)) || list.some(r => String((r && typeof r === "object") ? r.npcId : r) === String(hit.id))) continue;
          seen.add(String(hit.id));
          if (isRow) row.npcId = String(hit.id); else list[list.indexOf(row)] = String(hit.id);
          if (key === "companions" && c?.companionNames?.[id]) { c.companionNames[String(hit.id)] = c.companionNames[id]; delete c.companionNames[id]; }
          fixed.push(`${id} → ${hit.id} (${hit.name || hit.id})`);
        }
      }
      if (!fixed.length) return {};
      console.log(`[reconcile] ccode-524: ${fixed.length} party member(s) now point at a person — ${fixed.join(", ")}`);
      return { said: `Your record of who walks with you was repaired — ${fixed.length === 1 ? "one person was" : `${fixed.length} people were`} filed under a name the rest of the game did not know.` };
    }
  },
  {
    version: 85, id: "a-war-you-never-fought", playerFacing: true,
    // ⛔ CCODE-525 · ERIK, WITH THE SCREEN: "why is the news now saying I'm killing the Cairnhold's and the
    // Slaying Hands people? … I'm not doing anything different." The news read *"The Wardens of Cairnhold has
    // taken an interest in you — you have killed 32 of theirs"* to a level-10 character with one hold, no
    // band, and no battles: 102 kills across four powers, none of them his.
    //
    // ⚠️ TWO WRITERS, ONE FIELD. `notePowerLoss` writes `st.lost[at]` when the player's side kills raiders;
    // `powerPass`'s feud shrink writes `s.lost[0]` when two powers grind each other down on the world tick.
    // `contingentsOf` subtracts both — correctly, those heads are gone — and `noticesYou` summed the same
    // field and called all of it the player's doing. The field was right as "heads this power no longer has"
    // and wrong as "heads you took off them", which is why the collision survived.
    //
    // ⛑ The reader now counts `lostToYou`, written only where the player actually kills. This step withdraws
    // the notices already standing on the collision so the next `noticePass` can decide again from scratch.
    apply: (c, ctx) => {
      const ps = c?.powerState;
      if (!ps || typeof ps !== "object") return {};
      const dropped = [];
      for (const [id, st] of Object.entries(ps)) {
        if (!st || typeof st !== "object" || !st.noticed) continue;
        if (st.noticed.trigger !== "crossed") continue;                       // only a kill-count notice
        if (!/you have killed \d+ of theirs/.test(String(st.noticed.why || ""))) continue;
        if (Math.max(0, Number(st.lostToYou) || 0) > 0) continue;             // they really did kill some
        // ⚠️ AND NEVER OVER A NOTICE THAT HAS SOMETHING ELSE UNDER IT: taking their ground or finishing them
        // are `crossed` too, and both leave their own evidence on the save.
        if (st.broken || (Array.isArray(st.holdsTaken) && st.holdsTaken.length)) continue;
        dropped.push(`${id} (${st.noticed.why})`);
        delete st.noticed;
      }
      if (!dropped.length) return {};
      console.log(`[reconcile] ccode-525: ${dropped.length} notice(s) withdrawn — ${dropped.join(", ")}`);
      return { said: `${dropped.length === 1 ? "A power" : `${dropped.length} powers`} had taken an interest in you over people you never killed — their own feuds, counted against you. That is withdrawn; whatever they have a real reason to notice, they will notice again.` };
    }
  },
  {
    version: 86, id: "you-are-standing-nowhere", playerFacing: true,
    // ⛔ CCODE-526 · ERIK: "I can't travel most places via the map because it claims they aren't connected."
    // Measured on Loki: he stands at `gen-whistling-woman-post`, and that record is on SILAS'S save. His own
    // `generated.location` holds four places and that is not one of them. A position that names nothing has no
    // connections and no route — `planJourney` answered for 0 of 40 destinations, and every place on the map
    // read "not directly reachable". The other fifteen characters sit in a graph of 142–146.
    //
    // ⚠️ HOW: `hydrateGeneratedIntoContent` merges a character's grown world into the SHARED `CONTENT` and
    // never took it out again, so one character's places stayed live for the next one in the same session. That
    // is sealed at the source; this is for the saves already holding a borrowed address.
    //
    // ⛑ A POSITION IS NOT GUESSED. Somewhere THEY have a record of, in a stated order, or nothing at all.
    apply: (c, ctx) => {
      const here = c?.currentLocationId;
      if (!here) return {};
      const known = (id) => !!(id && ((c?.generated?.location || {})[id] || (ctx?.content?.locations || {})[id]));
      if (known(here)) return {};                                   // they are somewhere
      const name = (id) => (c?.generated?.location?.[id]?.name) || (ctx?.content?.locations?.[id]?.name) || id;
      // ⚠️ THE FIELDS ARE `knownPlaces` (an ARRAY of ids) AND `placeMemory` (a map) — checked on a real save,
      // because a fallback list of names I merely expected to exist would find nothing and leave the character
      // exactly where they were, while the step reported success. Loki carries 86 known places, all authored.
      const mem = (c?.placeMemory && typeof c.placeMemory === "object") ? Object.keys(c.placeMemory) : [];
      const tries = [
        ...(Array.isArray(c?.holdings) ? c.holdings.map(h => h?.locationId) : []),
        ...mem.reverse(),
        ...(Array.isArray(c?.knownPlaces) ? [...c.knownPlaces].reverse() : []),
        c?.origin?.homeLocation,
      ];
      const to = tries.find(known);
      if (!to) {
        console.log(`[reconcile] ccode-526: ${c?.name || c?.id} stands at ${here}, which is on no record — and nowhere of their own to put them`);
        return {};                                                  // ⛔ never invent a place for them
      }
      c.currentLocationId = to;
      // ⛑ AND A HOLD AT A MISSING ADDRESS IS SAID, NEVER MOVED. Where a place stands is not a thing a repair
      // gets to decide — Loki's own hold sits at `gen-the-made-gate`, which is on no record of his either.
      const lostHolds = (Array.isArray(c?.holdings) ? c.holdings : []).filter(h => h?.locationId && !known(h.locationId)).map(h => h.name || h.id);
      if (lostHolds.length) console.log(`[reconcile] ccode-526: …and ${lostHolds.length} holding(s) sit at an address on no record either: ${lostHolds.join(", ")}`);
      console.log(`[reconcile] ccode-526: ${c?.name || c?.id} was standing at ${here} (a place on no record of theirs) — moved to ${to}`);
      return { said: `You were recorded as standing somewhere your own map does not have — a place grown on another character's world. You are at ${name(to)}.` };
    }
  },
  {
    version: 97, id: "dials-on-one-scale", playerFacing: false,   // ⚠️ the array is not sorted: 96 was the top when this was written (§378)
    // ✅ AEVI, Q5 (2026-10-16): the four dials are 0..1 with 0.5 the middle. ⛔ EVERY PERSON A SAVE GREW BEFORE THIS WAS WRITTEN ON
    // −1..1: the schema the model wrote against said "each roughly −1..1", and the derived dials were clamped to it. Measured on the
    // saves: Silas's 19 grown people with dials run −0.40..0.90, Brynjar's −0.50..0.85. Brought over once, (x + 1) / 2 — the map her
    // ruling names — so a grown person's temper means on the new scale what it meant on the old one.
    apply: (c) => {
      let moved = 0;
      for (const rec of Object.values(c?.generated?.npc || {})) {
        const p = rec?.personality;
        if (!p || typeof p !== "object") continue;
        for (const [k, v] of Object.entries(p)) {
          if (typeof v !== "number" || !Number.isFinite(v)) continue;
          p[k] = Math.round(Math.max(0, Math.min(1, (v + 1) / 2)) * 100) / 100;
        }
        moved++;
      }
      return moved ? { notes: [`dials-on-one-scale: ${moved} grown person(s) brought onto 0..1`] } : {};
    }
  },
  {
    version: 98, id: "made-up-copy-into-its-real-place", playerFacing: true,
    // ⛔ CCODE-763 (Aevi's F83). The GM sent Vell to `harmonic_heights`; the name lookup missed, and a second Harmonic Heights was made a day's walk from the town she
    // left. Version 19 folds a copy into the real place whose file `supersedes` it, but it ran once per save, carried no rooms, and marked every place it touched as a
    // claim won back. This folds that one copy, whole: the rooms, the notes, the people last seen there, the quests that point at it.
    // ⚠️ NAMED, NOT GENERAL: run over every declared copy it also took Silas's old "Center", and with it roads he has walked. Another copy is another decision.
    // ⚠️ THE ROAD TO THE COPY DOES NOT COME WITH IT. It ran to a place that was never there, and kept, it would join two towns a season apart by a day's walk.
    apply: (c, ctx) => {
      const locs = ctx.content?.locations || {}, joined = [];
      for (const [canonId, loc] of Object.entries(locs)) for (const genId of (loc?.supersedes || [])) {
        const rec = c.generated?.location?.[genId];
        if (genId !== "gen-harmonic-heights" || c.locationAliases?.[genId] === canonId || !(rec || c.placeMemory?.[genId] || c.currentLocationId === genId)) continue;
        foldPlace(c, genId, canonId);
        joined.push(loc.name || canonId);
      }
      return joined.length ? { notes: joined.map(n => `The game had made a second ${n}, in the wrong part of the world. There is one again. What you did there is kept.`) } : {};
    }
  },
  {
    version: 99, id: "the-bark-giant-is-usnea-beard", playerFacing: true,
    // ⛔ CCODE-777 (Aevi's F127). Vell's telling of 2026-12-12 met another player's character before it was told who that was, and wrote down "Tamsin Oakhollow
    // Ruhn", a stranger she could ask along. Nothing in the two records matches by name, so this one is named. The rule for every other save is `foldPlayers`.
    apply: (c, ctx) => {
      if (c?.id !== "char-mxkh6igz" || c.npcRegistry?.["the-bark-giant"]?.name !== "Tamsin Oakhollow Ruhn") return {};
      foldPlayer(c, "the-bark-giant", { characterId: "char-mr6eq1a5", name: "Usnea Beard" }, { day: ctx?.day ?? null });
      return { notes: ["The bark-giant at the drainage cut was Usnea Beard, who is played by somebody else. Your records hold Usnea once now, by name."] };
    }
  },
  {
    version: 100, id: "one-journey-once", playerFacing: true,
    // ⛔ CCODE-794 (Aevi's F85/P36). Vell's log held "Journey to Harmonic Heights" twice: the one she walked, and a plan made after she had arrived, under the same id.
    // ⛑ Nothing leaves a save unsaid: what goes is named to the player (the save fixtures hold every step to that).
    apply: (c) => { const { closed, dropped } = tidyJourneys(c);
      return { ...(closed.length ? { applied: [`journeys closed: ${closed.join(", ")}`] } : {}), ...(dropped.length ? { notes: dropped.map(t => `"${t}" stood twice in your log. The copy you never walked has been removed; the one you did is still there.`) } : {}) }; }
  },
  {
    version: 101, id: "the-place-that-had-no-name", playerFacing: true,
    // ⛔ CCODE-831 (Aevi's F104). Version 23 took the made-up place "[Object Object]" off three saves and left everything that pointed at it: its page in the Codex, its picture, the
    // deeds done there, where Cevaine was met. ⛑ Where it really was is read from the save: the place the story was filed under that beat, else where the deeds around it on the
    // same day were done. ⚠️ With neither, nothing is guessed. What was written there stays, and only the page and the picture of a place that never was are dropped.
    apply: (c, ctx) => {
      const bad = "gen-object-object", gen = c.generated?.location || {}, locs = { ...(ctx.content?.locations || {}), ...gen };
      if (c.locationAliases?.[bad] || !(c.placeMemory?.[bad] || c.codex?.topics?.[bad] || c.locationImages?.[bad] || (c.deeds || []).some(d => d?.locationId === bad))) return {};
      const real = (id) => (id && id !== bad && locs[id]?.name && !isCoercedObjectArtefact(locs[id].name) ? id : null);
      const mem = c.placeMemory?.[bad], deeds = c.deeds || [], at = deeds.findLastIndex(d => d?.locationId === bad), day = deeds[at]?.day;
      const filed = (mem?._containmentNotes || []).map(n => real((/placed in ([\w-]+) \(/.exec(String(n)) || [])[1])).find(Boolean);
      const near = at < 0 ? null : real(deeds.slice(at + 1).find(d => d?.day === day && real(d.locationId))?.locationId) || real(deeds.slice(0, at).findLast(d => d?.day === day && real(d.locationId))?.locationId);
      const to = filed || near || null, page = !!c.codex?.topics?.[bad], picture = !!c.locationImages?.[bad];
      if (page && isCoercedObjectArtefact(c.codex.topics[bad].label)) delete c.codex.topics[bad];
      if (picture) delete c.locationImages[bad];
      if (mem?._containmentNotes) { mem._containmentNotes = mem._containmentNotes.filter(n => !String(n).includes(bad)); if (!mem._containmentNotes.length) delete mem._containmentNotes; }
      for (const rec of Object.values(gen)) if (Array.isArray(rec?.connections) && rec.connections.includes(bad)) rec.connections = [...new Set(rec.connections.map(x => (x === bad ? to : x)).filter(x => x && x !== rec.id))];
      if (to) {
        // ⚠️ a note carries its day and a flag doesn't: Splarf's "the veil is sealed", from day 1, would have been said again of the veil that opened on day 3
        if (mem?.flags && (Number(c.placeMemory[to]?.lastVisit) || 0) > (Number(mem.lastVisit) || 0)) delete mem.flags;
        foldPlace(c, bad, to);
        const p = c.placeMemory?.[to], dayOf = (n) => Number((/^\[d(\d+)\]/.exec(String(n)) || [])[1]) || 0;
        if (Array.isArray(p?.notes)) p.notes = p.notes.map((n, i) => [n, i]).sort((a, b) => dayOf(a[0]) - dayOf(b[0]) || a[1] - b[1]).map(x => x[0]);
        return { notes: [`Your records held a place called "[Object Object]". That was never its name. What happened there is written under ${locs[to].name} now.`] };
      }
      return page || picture ? { notes: [`Your records held a place called "[Object Object]". That was never a name, so its ${page && picture ? "page and picture are" : page ? "page is" : "picture is"} gone. What you did there is kept.`] } : {};
    }
  },
  {
    version: 102, id: "insight-skill-points", playerFacing: true,
    // ⛔ CCODE-873 (Erik, D11: "+1 at Insight 7 and +1 at 14."). A character already past those ranks is paid now, once, against the same mark a raise pays against.
    apply: (c, ctx) => {
      const ladder = ctx?.rules?.subAttributeLadder || ctx?.content?.rules?.subAttributeLadder;
      if (!ladder) return {};
      const paid = applyLadderBonuses(c, ladder);
      if (!paid.length) return {};
      const n = paid.filter(g => g.field === "skillPoints").reduce((s, g) => s + g.amount, 0);
      return { applied: paid.map(g => `${g.sub} ${g.at} → +${g.amount} ${g.field}`),
        notes: n ? [`Your Insight has earned you ${n === 1 ? "a skill point" : `${n} skill points`}: one comes at Insight 7, and one at 14.`] : [] };
    }
  },
  {
    version: 106, id: "an-aura-that-cant-be-stilled-works", playerFacing: true,
    // ⛔ CCODE-998 (Q52 §7.1, Erik 12-17 08:20: "not all auras can be suppressed by action or direction"): a save that stilled a strong companion's aura,
    // or switched off a thing with no switch, has it working again, and is told once, by name.
    apply: (c, ctx) => { const named = wakeTheStuck(c, ctx?.content || {});
      return named.length ? { applied: named.map(n => `${n} works again`), notes: [`${named.join(", ")} can't be stilled, so ${named.length === 1 ? "it works" : "they work"} again.`] } : {}; }
  },
  {
    version: 105, id: "a-push-under-a-name-no-arc-has", playerFacing: false,
    // ⛔ CCODE-980 (§33.8, Aevi's measure): The Reaching Light and The Second Thread pushed `the_second_manifestation` and `the_poles_pull`, and the arcs are
    // `arc_manifestation_storm` (named "The Second Manifestation") and `arc_the_poles_pull`. Silas's +1 went to the shared store under an id no arc has, every
    // save took it as `othersPush`, and the real arc never moved. Aevi fixed the content; this moves what a save already pushed to the arc it meant.
    // ⛑ Matched, never guessed: only an id no arc has, whose arc is `arc_<id>` or whose name says the id. A personal arc's id matches neither and is left alone.
    // ⛑ AND THE SHARED STORE MENDS ITSELF: the old entry keeps `push: 0`, so the next publish writes this player's 0 under the dead id, and every other save's
    // `othersPush` there falls to 0 at its next sync (the store is a projection of the saves; see version 62).
    apply: (c, ctx) => {
      const stages = c?.worldState?.arcStages, arcs = ctx?.content?.greaterArcs || [];
      if (!stages || !arcs.length) return {};
      const known = new Set(arcs.map(a => a?.id).filter(Boolean));
      const slug = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
      const moved = [];
      for (const [id, st] of Object.entries(stages)) {
        if (known.has(id) || !st || !Number.isFinite(st.push) || !st.push) continue;
        const real = arcs.find(a => a?.id === `arc_${id}`) || arcs.find(a => slug(a?.name) === slug(id));
        if (!real) continue;
        const to = stages[real.id] || {};
        stages[real.id] = { ...to, push: (Number.isFinite(to.push) ? to.push : 0) + st.push, ...(to.byQuest || !st.byQuest ? {} : { byQuest: st.byQuest }), ...(to.sinceDay != null || st.sinceDay == null ? {} : { sinceDay: st.sinceDay }) };
        moved.push(`${id} → ${real.id} (${st.push > 0 ? "+" : ""}${st.push})`);
        stages[id] = { ...st, push: 0, movedTo: real.id };
      }
      return moved.length ? { applied: moved } : {};
    }
  },
  {
    version: 104, id: "a-companions-gift-takes-no-room", playerFacing: true,
    // ⛔ CCODE-884 (Aevi's P117/F317): a craft a companion gave before 2.39.27 was written as if it were chosen, and took a learned place
    // ("10 of 9"). A craft the catalogue says a companion teaches (`companionTaught`, `companionId`) is marked `bond` once, and takes none.
    apply: (c, ctx) => {
      const catalog = ctx?.content?.abilities || {};
      const given = (c?.abilities || []).filter(a => a?.abilityId && !a.bond && !a.native && !a.baseline && (catalog[a.abilityId]?.companionTaught || catalog[a.abilityId]?.companionId));
      for (const a of given) a.bond = true;
      return given.length ? { applied: given.map(a => `${a.abilityId} is a companion's gift`),
        notes: [`${given.map(a => catalog[a.abilityId]?.name || a.abilityId).join(", ")} ${given.length === 1 ? "was a companion's gift, so it no longer takes" : "were companions' gifts, so they no longer take"} one of your learned places.`] } : {};
    }
  },
  {
    version: 103, id: "meetings-on-the-world-clock",
    // ⛔ CCODE-878 (Erik, 2026-12-15: "once people are minted... they should grow like anyone else... so a calendar growth makes sense and the floor should be the world clock, but if they accelerate through player story that is fine.")
    // A meeting written before 2.39.23 carries only the day on the character's own clock, and a person's time known is counted on the
    // world's. It is dated ONCE, from what this save already pairs (every deed and every companion's bond is written on both clocks): a
    // meeting on clock day d gets the last moment of play on that day, kept between the days around it (worldtime.js
    // `worldDayOfClockDay`), so nobody is credited more time than the record shows. Silent: what the player meets is the right level.
    apply: (c) => {
      const pairs = clockWorldPairs(c), now = clockNowPair(c);
      if (!pairs.length && !now) return {};
      let dated = 0;
      for (const n of Object.values(c?.npcRegistry || {})) {
        const fm = n?.firstMet;
        if (!fm || typeof fm !== "object" || fm.worldDay != null || fm.day == null || !Number.isFinite(Number(fm.day))) continue;
        const wd = worldDayOfClockDay(pairs, Number(fm.day), { now });
        if (wd == null) continue;
        fm.worldDay = wd; dated++;
      }
      return dated ? { applied: [`${dated} meeting(s) dated on the world clock`] } : {};
    }
  },
  {
    version: 107, id: "a-companion-who-is-part-of-a-legend", playerFacing: true,
    // ⛔ CCODE-1130 (Erik, 12-18: "Cellaceron's aevi is also part of the legendary Aevi... so we need to tie that up"). Step 68 made Cellaceron's Aevi one
    // record with Aevi the Watcher by renaming every `aevi` in the save, and that renamed his COMPANION too: his party has listed `aevi_the_watcher`, which
    // no companion is, so she has been missing from it since. The person stays the legend (the registry, the codex, the facts); the companion goes back to
    // its own id with its bond, and the person carries the link (`companionId`), so the bond with one is the bond with the other. Generic: any companion
    // whose record names the legend it is part of (`legendId`).
    apply: (c, ctx) => {
      const comps = ctx?.content?.companions || {}, list = Array.isArray(c?.companions) ? c.companions : null;
      if (!list) return {};
      const idOf = (e) => (typeof e === "string" ? e : e?.id), notes = [];
      for (const def of Object.values(comps)) {
        const L = def?.legendId; if (!L || !def.id) continue;
        const at = list.findIndex(e => idOf(e) === L);
        if (at < 0 || list.some(e => idOf(e) === def.id)) continue;
        list[at] = typeof list[at] === "string" ? def.id : { ...list[at], id: def.id };
        for (const k of ["companionBonds", "companionNames", "companionGenders"]) { const m = c[k]; if (m && typeof m === "object" && m[L] !== undefined && m[def.id] === undefined) { m[def.id] = m[L]; delete m[L]; } }
        for (const e of Array.isArray(c.bondLog) ? c.bondLog : []) if (e && e.companionId === L) e.companionId = def.id;
        const p = c.npcRegistry?.[L], rec = ctx?.content?.npcs?.[L];
        if (p) {
          p.companionId = def.id;
          // one record (Erik, 09-18), and the rulings of 12-18: what the world's record says they are, they are here ("Aevi is a woman"; no non-binary)
          if (rec?.sex && p.sex !== rec.sex) { p.sex = rec.sex; if (rec.gender) p.gender = rec.gender; if (rec.pronouns) p.pronouns = rec.pronouns; }
        }
        notes.push(`${def.name || def.id} travels with you again, part of the ${c.npcRegistry?.[L]?.name || def.name || "legend"} the world knows, and your bond is kept.`);
      }
      return notes.length ? { applied: notes } : {};
    }
  },
  {
    version: 108, id: "a-person-warmed-as-a-people", playerFacing: false,
    // ⛔ CCODE-1159 (Aevi's P189, F443): endings had warmed a PEOPLE called by a person's id, so nothing reached the person, and the false people stood in the standings and was offered to the next story. The number goes to
    // the person it was meant for, and the endings not yet reached name them as a person.
    apply: (c) => {
      const reg = c?.npcRegistry || {}, pd = c?.peopleDisposition || {}, notes = [];
      for (const [id, v] of Object.entries(pd)) { const p = reg[id]; if (!p?.name) continue; const d = Number(v) || 0; if (d) movedBecause(p, d, "how a story of yours ended"); delete pd[id]; notes.push(`${p.name}'s regard of you (${d > 0 ? "+" : ""}${d}) is theirs again`); }
      const fix = (o) => { for (const e of Array.isArray(o?.effects) ? o.effects : []) if (e?.type === "disposition" && reg[e.people]?.name) { e.type = "person"; e.npc = e.people; delete e.people; delete e._unknownPeople; } };
      for (const q of [...(Array.isArray(c?.quests) ? c.quests : []), c?.personalArc]) for (const o of Array.isArray(q?.outcomes) ? q.outcomes : []) fix(o);
      return notes.length ? { applied: notes } : {};
    }
  },
  {
    version: 109, id: "a-hired-horse-is-a-horse-you-have", playerFacing: true,
    // ⛔ CCODE-1160 (Erik, 12-18; Aevi's P192): a ride standing as an offer for one road becomes the animal itself, with its terms. Paid, it is covered for a hire's usual days from today; nothing says what day it was paid to
    apply: (c, ctx) => {
      const p = c?.passage; if (p?.carrier?.how !== "ride") return {};
      const who = Object.entries(c.npcRegistry || {}).find(([, n]) => n?.name && p.by && String(n.name).toLowerCase() === String(p.by).toLowerCase()), name = String(p.carrier.name || ""), lent = /\blent\b/i.test(name) && !/\bhired\b/i.test(name);
      const h = takeHire(c, { what: lent && /^what\b/i.test(name) ? "" : name, by: p.by, byId: who?.[0] || null, placeId: p.placeId || null, placeName: ctx?.content?.locations?.[p.placeId]?.name || null, day: Number(c.clock?.day) || 0, paid: lent ? null : "as agreed" });
      c.passage = null; return { applied: [`${h.what.charAt(0).toUpperCase()}${h.what.slice(1)} is with you until you give it back, ${h.terms === "hired" ? `paid for to day ${h.paidTo}` : "lent"}: it is in your inventory, with its terms.`] };
    }
  },
  // Future steps register here — e.g. innate-talent GRANT (offers[], when talent content
  // lands with SNG-017), Reach-tradition eligibility surfacing, universal-role tagging.
];

/** ⛔ CCODE-763 — ONE PLACE WAS WRITTEN DOWN UNDER TWO IDS: everything this save says of `genId` is said of `canonId`. Where both have something to say, notes and rooms
 *  are joined and the fuller value stays. The copy's own record is kept, marked, so nothing that still holds the old id is left pointing at nothing. Mutates `c`. */
export function foldPlace(c, genId, canonId) {
  const merge = (a, b) => {
    if (a == null) return b;
    if (b == null) return a;
    if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b.filter(x => !a.some(y => JSON.stringify(y) === JSON.stringify(x)))];
    if (typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b)) { const o = { ...a }; for (const [k, v] of Object.entries(b)) o[k] = merge(a[k], v); return o; }
    return typeof a === "number" && typeof b === "number" ? Math.max(a, b) : a;
  };
  for (const [from, to] of Object.entries(c.placeEdges || {})) c.placeEdges[from] = (to || []).filter(x => x !== genId);
  if (c.placeEdges) delete c.placeEdges[genId];
  if (c.localLayouts) delete c.localLayouts[genId];   // drawn for a stopping place on a road; the real place has its own
  // a plan to walk to the copy is a plan along a road that was never there: done if they are standing at it, and gone if they never set out
  if (c.journey?.destId === genId) c.journey = null;
  const there = [genId, canonId].includes(c.currentLocationId), toCopy = (q) => q?.journeyDestId === genId && q.status === "active";
  if (there) for (const q of (c.quests || []).filter(toCopy)) q.status = "completed";
  else if (Array.isArray(c.quests)) c.quests = c.quests.filter(q => !toCopy(q));
  const walk = (o) => {
    if (!o || typeof o !== "object") return;
    for (const k of Object.keys(o)) {
      if (o[k] === genId) o[k] = canonId; else walk(o[k]);
      if (k === genId) { const v = o[genId]; delete o[genId]; o[canonId] = merge(o[canonId], v); }
    }
  };
  for (const [k, v] of Object.entries(c)) {
    if (k === "generated" || k === "locationAliases" || k === "placeEdges") continue;
    if (v === genId) c[k] = canonId; else walk(v);
  }
  for (const [kind, recs] of Object.entries(c.generated || {})) if (kind !== "location") walk(recs);
  if (Array.isArray(c.knownPlaces)) c.knownPlaces = [...new Set(c.knownPlaces)];
  if (c.generated?.location?.[genId]) c.generated.location[genId].supersededBy = canonId;
  c.locationAliases = { ...(c.locationAliases || {}), [genId]: canonId };
}

/** Highest registered step version for a kind — a freshly-created entity stamps this so
 *  no migration step (e.g. seed-from-aggregate) fires on something born current. */
export function topReconcileVersion(kind) {
  const reg = kind === "character" ? CHARACTER_STEPS : CONTENT_STEPS[kind] || [];
  return reg.reduce((m, s) => Math.max(m, s.version), 0);
}

// ---------- content migration steps (run on content-load, per kind) ----------

export const CONTENT_STEPS = {
  location: [
    {
      version: 1, id: "pole-intensity", playerFacing: false,
      // Any location with spectrum but no poleIntensity derives it: axis "neg_pos": v
      // → { pos: v } when v>0, { neg: |v| } when v<0. Matches the hand-authored shape
      // (verified against archive_hollow / dw_the_moot / millbrook). Uses spectrums.json
      // pole names when available; falls back to splitting the axis id.
      apply: (loc, ctx) => {
        if (loc.poleIntensity || !loc.spectrum) return {};
        const byId = {};
        for (const a of ctx.spectrums?.spectrums || []) byId[a.id] = a;
        const pi = {};
        for (const [axis, v] of Object.entries(loc.spectrum)) {
          if (!v) continue;
          const a = byId[axis];
          const neg = a?.negPole ?? axis.split("_")[0];
          const pos = a?.posPole ?? axis.split("_").slice(1).join("_");
          pi[v > 0 ? pos : neg] = Math.round(Math.abs(v) * 100) / 100;
        }
        if (!Object.keys(pi).length) return {};
        loc.poleIntensity = pi;
        return { notes: [`${loc.id}: derived poleIntensity from spectrum`] };
      }
    },
    {
      version: 2, id: "crossref-integrity", playerFacing: false,
      // Connections pointing at locations that aren't loaded get FLAGGED (never removed —
      // they may be content awaiting manifest registration).
      apply: (loc, ctx) => {
        const known = ctx.knownLocationIds;
        if (!known) return {};
        const dangling = (loc.connections || []).filter(id => !known.has(id));
        return dangling.length ? { warnings: [`${loc.id}: connections reference unloaded locations: ${dangling.join(", ")}`] } : {};
      }
    }
  ],
  npc: [
    {
      version: 1, id: "dials-on-one-scale", playerFacing: false,
      // ✅ AEVI, Q5 (2026-10-16): *"0 to 1, with 0.5 as the middle … Keep a load-time guard that brings anything above 1 down by 10 and
      // warns, so it can't come back."* ⚠️ And a NEGATIVE dial is from the −1..1 scale, which cannot be told from 0..1 by its positive
      // values — so it is WARNED, never guessed at (13 authored people carried one when this was written: hers to judge).
      apply: (npc) => {
        const p = npc?.personality;
        if (!p || typeof p !== "object") return {};
        const big = Object.entries(p).filter(([, v]) => typeof v === "number" && v > 1);
        for (const [k, v] of big) p[k] = Math.round((v / 10) * 100) / 100;
        const neg = Object.entries(p).filter(([, v]) => typeof v === "number" && v < 0).map(([k]) => k);
        const warnings = [
          ...(big.length ? [`${npc.id}: personality ${big.map(([k, v]) => `${k} ${v}`).join(", ")} is on the 0–10 scale — brought down by 10`] : []),
          ...(neg.length ? [`${npc.id}: personality ${neg.join(", ")} below 0 — that is the −1..1 scale, and the dials are 0..1 (0.5 the middle)`] : []),
        ];
        return warnings.length ? { warnings } : {};
      }
    }
  ]
};

// ---------- the single pass ----------

/** Run every registered step whose version exceeds the entity's reconcileVersion.
 *  Returns { applied[], notes[], offers[], warnings[], playerFacing } and bumps the
 *  entity's reconcileVersion to the highest step version — the idempotence gate. */
export function reconcile(entity, kind, ctx = {}, steps = null) {
  const registry = steps || (kind === "character" ? CHARACTER_STEPS : CONTENT_STEPS[kind] || []);
  const seen = entity.reconcileVersion || 0;
  const out = { applied: [], notes: [], offers: [], warnings: [], playerFacing: false };
  let top = seen;
  // CCODE-23: a THROWN step must NOT advance reconcileVersion past itself, or the owed migration never retries
  // and its grant is lost permanently + silently (the warning is console-only). Stamp only BELOW the lowest
  // throw, so a step that failed on a transient (e.g. momentarily-partial CONTENT) runs again next load. Steps
  // are asserted order-independent + idempotent, so re-running the succeeded ones above it is safe.
  let lowestThrow = Infinity;
  for (const step of registry) {
    if (step.version <= seen) { top = Math.max(top, step.version); continue; } // already applied — safe to keep
    let r = {};
    try { r = step.apply(entity, ctx) || {}; }
    catch (err) { out.warnings.push(`${step.id}: ${err.message}`); lowestThrow = Math.min(lowestThrow, step.version); continue; } // a broken step never blocks load — and is never stamped as done
    top = Math.max(top, step.version);
    if (r.notes?.length || r.offers?.length) {
      out.applied.push(step.id);
      if (r.notes) out.notes.push(...r.notes);
      if (r.offers) out.offers.push(...r.offers); // GRANTS: surfaced, never auto-imposed
      if (step.playerFacing) out.playerFacing = true;
    }
    if (r.warnings) out.warnings.push(...r.warnings);
  }
  entity.reconcileVersion = Math.min(top, lowestThrow - 1);
  return out;
}

/** Content-load reconcile: bring every loaded record up to current. Mutates the
 *  in-memory CONTENT only (Pages content files are static — authored files get fixed
 *  upstream; this keeps the RUNTIME self-consistent either way). */
export function reconcileContent(content) {
  const summary = { applied: 0, notes: [], warnings: [] };
  const ctx = {
    spectrums: content.spectrums,
    knownLocationIds: new Set(Object.keys(content.locations || {}))
  };
  for (const loc of Object.values(content.locations || {})) {
    const r = reconcile(loc, "location", ctx);
    summary.applied += r.applied.length;
    summary.notes.push(...r.notes);
    summary.warnings.push(...r.warnings);
  }
  // ✅ CCODE-736: and the people — the dials' guard. ⚠️ A PLAIN PASS, NOT `reconcile()`: that stamps `reconcileVersion` on the record,
  // and an authored figure is also validated as a `legend`, whose schema is closed (§378). The guard is idempotent, so it needs no stamp.
  for (const npc of Object.values(content.npcs || {})) {
    if (!npc || typeof npc !== "object") continue;
    for (const step of CONTENT_STEPS.npc) {
      let r = {};
      try { r = step.apply(npc, ctx) || {}; } catch (err) { summary.warnings.push(`${step.id}: ${err.message}`); continue; }
      if (r.notes) summary.notes.push(...r.notes);
      if (r.warnings) summary.warnings.push(...r.warnings);
    }
  }
  if (summary.notes.length) console.log(`[reconcile] content: ${summary.notes.length} derivations`, summary.notes);
  if (summary.warnings.length) console.warn(`[reconcile] content warnings:`, summary.warnings);
  return summary;
}
