// battle_turn.js — THE ONE PATH A SKILL BATTLE TAKES, in play and in a harness.
//
// ⛔ ERIK 2026-09-05: "I want our test harnesses to simulate the real game as much as possible so we can get it right."
//
// Before this module, the TURN lived in app.js — the menu (`playerBattleSkills`), the declaration (`sbDeclFromSel`), the
// rank resolution, the guards, the three-phase resolve (sense → action → bonus), the apply (health, energy, seals,
// conditions, practice, items) and the end (XP, the incapacitation table) — tangled with the DOM and the GM calls. The
// harnesses could not reach it, so they rebuilt a SIMPLER fight beside it: `battleRound` called directly with a hand-built
// seat, no sense step, no items, no guards, no conditions, no incapacitation table. ⚠️ THE SUITE BUILT THE INPUT PRODUCTION
// OMITTED (docs/PIPELINE.md rule 4), and two defects lived in the gap:
//
//   1. `escalateToFight` handed a PERSON to `synthesizeDuelDef`, which rebuilds `opponent` from scratch — name, a threat, a
//      3–8 health — and dropped the sheet on the floor. A named person fought as a threat-curve body with a handful of
//      health while the gate (§51) read the SOURCE of the call and saw the person being passed. `duelFromTarget` keeps the
//      body on the def.
//   2. A skill-battle knockout never reached the incapacitation table — `endEncounter` was called from the classic path
//      only, so `sbEnd` cleared the fight and narrated "you fall" with no gear taken, no days lost, no death, no XP.
//      `endBattle` is that table, and `sbEnd` calls it.
//
// Every function here is PURE over its inputs except the character/state it is handed to mutate, takes its content as
// arguments, and touches no DOM. app.js calls these; `tests/lib/realgame.mjs` calls these. One path.

import { domainAccess } from "./traditions.js";   // ⛔ kitFor's domain draw is inert without it
import { npcGear } from "./npcsheet.js";   // ✅ Erik 2026-09-11 (Q3): what a person carries rides on their sheet
import { skillBattleRound, startEncounter, checkIncapacitation, isLethalEncounter } from "./encounters.js";
import { synthesizeOpponentSheet } from "./skill_battle.js";
import { synthesizeDuelDef } from "./random_encounters.js";
import { encounterKind, frameCollapsible, collapseMode, collapseResult, collapseFloor, wardAgainst, wardBroken, swingDegree } from "./encounterFrame.js";
import { abilityTier } from "./skilltree.js";
import { effectiveEnergyCost, autoAdvancePracticedRanks, SUB_OF, craftSubAttribute } from "./progression.js";
import { capabilityMenu, resolveTier, freeFloorVerbs } from "./capabilities.js";
import { usableCombatItems, wieldBonusFor, consumeItem, removeItem, wornSoak, wornSoakLayers } from "./inventory.js";
import { recordUse } from "./practice.js";
import { applyCondition, clearOnHeal, activeConditions } from "./conditions.js";
import { protectionFromCraft, tickProtections } from "./intercept.js";
import { authoredBlock, mechanicFor } from "./craftmechanics.js";
import { smartClamp } from "./namematch.js";
import { slugify } from "./quests.js";
import { sheetFor as personSheetFor, battleSkillsFor, personRecordFor } from "./npcsheet.js";
import { sovereignFormFor, sovereignFormLine, learnSovereign } from "./sovereign.js";   // R41: one record, two forms, chosen by arc stage · SNG-642 §2.3: arriving is how a save learns the name
import { incapacitationOutcome, playerDeathState } from "./incapacitation.js";
import { enterDeathState } from "./death.js";
import { activeCompanions, growBond } from "./companions.js";
import { upCfg, upEntry, raiseUp } from "./activecrafts.js";   // ⛔ CCODE-924: a guard still standing at the end stays up

/** The player's battle menu — one entry per craft FUNCTION, then the two bare moves, the usable items, the generic senses.
 *  `catalog` is the merged catalog (content + the character's own crafts). Was `playerBattleSkills()` in app.js. */
export function battleSkillsForCharacter(character, { catalog = {}, rules = {}, sb = null, limit = null, fallbacks = true } = {}) {
  const out = [];
  for (const a of character?.abilities || []) {
    const def = catalog[a.abilityId];
    const fns = def?.functions || [];
    if (!fns.length) continue;
    for (const fn of fns) {
      // ✅ ERIK 2026-09-11 (the eight stats): the sub this craft rolls for this verb — stamped at load, derived for a minted craft
      const sub = def.subAttributeByFunction?.[fn] || craftSubAttribute(def, fn, rules?.craftSubAttributes);
      out.push({ id: a.abilityId, function: fn, tier: abilityTier(def), rank: a.level ?? 1, attribute: def.attribute || "practical", ...(sub ? { subAttribute: sub } : {}), name: def.name || a.abilityId,
        energyCost: effectiveEnergyCost(def, character, rules), mechanic: def.mechanic || null,
        ...(() => { // ⚠️ `??`, NOT `||` — CCODE-245: a genuine rank 0 must reach the module
          const menu = capabilityMenu(def, a.level ?? 1, { cfg: rules?.energy });
          return menu.tiers.length > 1
            // ⛔ THE FREE FLOOR SPEAKS A DIFFERENT DIALECT AND THIS MAPPING ONLY KNEW ONE. A paid rung carries
            // `does`/`cost`; the rung `freeTierOf` builds carries `why`/`energyCost`. ⚠️ So the floor DID reach
            // the menu — 14 of Silas's 77 rows — and rendered as a rank-0.5 row with NO COST AND NO TEXT: the
            // one rung a drained player most needs to read, blank. R47 built, wired, and illegible.
            ? { tiers: menu.tiers.map(t => ({ rank: t.rank, does: smartClamp(t.does ?? t.why ?? "", 160), cost: t.cost ?? t.energyCost ?? 0, free: Number(t.rank) === 0.5 || undefined })) }
            : {}; })() });
    }
  }
  // ✅ R47, AS NARROWED BY R50 (Erik, 2026-09-25): the universal fallbacks are retired PER FUNCTION, not for the
  // whole kit — "he should just rely on the zero-cost fallbacks of his T1 skills as we designed" still holds
  // wherever those floors actually cover the function.
  //
  // ⛔ THE OLD FORM ASKED ONE QUESTION AND WITHDREW BOTH ANSWERS. A Reader whose floors are all reads lost the
  // plain strike too, and had nothing to act with. Erik met it in play with a level-20 character: "I have no
  // ability to use to attack, so this trial is stuck." ⛑ A Reader with fists is the intended state; a Reader
  // with nothing is not.
  //
  // ⚠️ WHAT COUNTS AS HARMING AND AS PROTECTING IS THE FIGHT'S OWN LISTS, not the vocabulary's wider families.
  // `sb.persistentEffects.attackFunctions` (strike, break) and `sb.functionMatchup.defensiveFunctions` (shield,
  // ward, resist) are what this menu's OWN matchup maths already treats as attack and defence, so asking them
  // keeps one derivation. The vocabulary's HARM family also holds `hinder` — which weakens without wounding —
  // and reading it here would take a player's fists away for owning a free-floor debuff. That is the reading
  // that errs toward keeping the fallback, which is the direction R50 exists to move in.
  //
  // ⛑ AND WITHOUT `sb` THE FALLBACKS STAND. A caller that does not hand over the fight's config cannot be
  // told which floors cover which function, and the safe answer to "I cannot tell" is the move that costs
  // nothing and takes nothing away.
  if (fallbacks) {
    const floors = freeFloorVerbs((character?.abilities || []).map(a => catalog[a?.abilityId]).filter(Boolean), { cfg: rules?.energy });
    const harms = new Set(sb?.persistentEffects?.attackFunctions || []);
    const guards = new Set(sb?.functionMatchup?.defensiveFunctions || []);
    const covers = (set) => set.size > 0 && [...floors].some(v => set.has(v));
    // ⚠️ `fallback: true` IS THE FACT; the `_` id is a naming convention. Six places must never treat these as
    // crafts (R50's list), and a flag they can ask about is better than a prefix they must remember to strip.
    if (!covers(harms)) out.push({ id: "_strike", function: "strike", tier: 1, attribute: "physical", name: "A plain strike", fallback: true,
      why: "no craft of yours strikes — you can still hit with what you have" });
    if (!covers(guards)) out.push({ id: "_guard", function: "shield", tier: 1, attribute: "physical", name: "Raise a guard", fallback: true,
      why: "no craft of yours blocks — you can still put an arm up" });
  }
  const icfg = sb?.items || {};
  for (const u of usableCombatItems(character, icfg)) {
    out.push({ id: `_item_${slugify(u.item.name)}`, itemMove: u,
      function: u.mode === "throw" ? (icfg.throwFunction || "strike") : (icfg.drinkFunction || "restore"),
      tier: u.mode === "throw" ? (icfg.throwTier || 2) : 1, attribute: "practical",
      name: u.label, finds: null, itemNote: u.note });
  }
  for (const g of (sb?.senseStep?.genericSenses || [])) {
    out.push({ id: `_sense_${g.sub}`, function: "reveal", tier: 1, attribute: SUB_OF?.[g.sub] || "mental",
      subAttribute: g.sub, name: g.name, finds: g.finds, generic: true });
  }
  // ✅ R46c (Erik, Q16): NO CAP. A 23-craft kit lost its bare moves, its items and its senses off the end of 40 slots — a
  // menu that silently drops what the player owns is worse than a long menu. The panel groups by CRAFT so the ROW count
  // falls instead, and any bound a caller still wants is its own and exempts the fallbacks.
  return Number.isFinite(limit) && limit > 0 ? out.slice(0, limit) : out;
}

/** The declaration a step's selection makes: the first craft leads, a second is WOVEN in (CCODE-37). Was `sbDeclFromSel`. */
export function declFromSelection(sel, skills, intensity, { character, sb = null } = {}) {
  const picked = (sel || []).map(i => (typeof i === "number" ? skills[i] : i)).filter(Boolean);
  if (!picked.length) return null;
  const lead = picked[0];
  const d = { function: lead.function, tier: lead.tier || 1, rank: lead.rank ?? lead.tier ?? 1, attribute: lead.attribute || "practical", ...(lead.subAttribute ? { subAttribute: lead.subAttribute } : {}),
              intensity, name: lead.name, id: lead.id, energyCost: lead.energyCost ?? null };
  if (picked[1]) d.woven = { function: picked[1].function, tier: picked[1].tier || 1, rank: picked[1].rank ?? picked[1].tier ?? 1, name: picked[1].name, id: picked[1].id, energyCost: picked[1].energyCost ?? null };
  const wield = wieldBonusFor(character, d.function, sb?.items || {});
  if (wield) d.wield = wield;
  if (lead.itemMove) { d.itemMove = lead.itemMove; d.name = lead.name; }
  if (lead.plain || lead.fallback) d.plain = true;   // CCODE-799: a plain thing anybody can do, so no line says it was done "with" a craft ("You strike with A plain strike")
  return d;
}

/** The rank a declaration actually resolves at — what is OWNED bounds what is WANTED (CCODE-245). Was inline in `sbDeclare`. */
export function resolveDeclRank(decl, { character, catalog = {} } = {}) {
  const cdef = decl?.id ? catalog[decl.id] : null;
  if (!cdef || !decl) return decl;
  const ownedRank = (character?.abilities || []).find(a => a.abilityId === decl.id)?.level ?? (decl.rank ?? 1);
  const want = Number(decl.rank) || ownedRank || 1;
  const v = resolveTier(cdef, want, ownedRank);
  const out = { ...decl, rank: v.ok ? v.rank : (v.rank || 1) };
  if (!v.ok && v.overreach) out.rankNote = v.why;
  else if (v.ok && v.rank !== want) out.rankNote = `resolved at rank ${v.rank}`;
  return out;
}

/** CCODE-311: the guard a declaration buys (`interceptDamage` / `interceptCondition`), dispatched on the authored block. */
export function guardBlockFor(decl, { catalog = {} } = {}) {
  const ab = decl && decl.id ? catalog[decl.id] : null;
  if (!ab) return null;
  const rank = Math.max(1, Number(decl.rank) || 1);
  const dmg = authoredBlock(ab, "interceptDamage", rank);
  const cond = authoredBlock(ab, "interceptCondition", rank);
  return (dmg || cond) ? { ability: ab, rank, spec: dmg || cond } : null;
}

/** Open the guards a declaration buys, persisted on the ENCOUNTER state so they outlive the round. Was `sbOpenGuards`. */
export function openGuards(character, encState, decl, { catalog = {} } = {}) {
  const g = guardBlockFor(decl, { catalog });
  if (!g || !encState) return 0;
  const me = character?.id || "player";
  const room = Math.max(1, Number(g.spec?.allies) || 1);
  const picked = (encState.guardPick || []).slice(0, room);
  if (!picked.length) return 0;
  const list = Array.isArray(encState.protections) ? encState.protections : [];
  let opened = 0;
  for (const allyId of picked) {
    const prot = protectionFromCraft(g.ability, g.rank, { protectorId: me, allyId, authoredBlock });
    if (!prot) continue;
    const at = list.findIndex(x => x && x.protectorId === me && x.allyId === allyId);
    if (at >= 0) list[at] = prot; else list.push(prot);
    opened++;
  }
  encState.protections = list;
  return opened;
}

/** What a resolved round does to the CHARACTER — health, energy, the seal, an imposed condition, practice, a drunk or thrown
 *  item — and the write-through of the encounter state. Was the tail of `sbDeclare` and `applyRR` in `sbExecuteTurn`.
 *  Returns { advances, beats } — the rank advances practice earned, and the plain lines a narrator or a log can carry. */
export function applyRoundToCharacter(character, rr, decl, { catalog = {}, rules = {}, branchForks = null, traditionIndex = null, day = null, defId = null } = {}) {
  const beats = [];
  character.health = Math.max(0, Math.min(character.maxHealth, character.health + (rr.deltas?.health || 0)));
  character.energy = Math.max(0, character.energy + (rr.deltas?.energy || 0));
  if (rr.sealed) character.craftSealedUntilRest = true;   // R35: a kill's seal outlives the fight
  // ✅ BUILD_LIST_2.0.0 §1 / CCODE-216: THE OTHER HALF OF THE CLOCK. `clearOnHeal` was written with the rule ("a heal clears what rest
  // could not — by id") and called by nothing, so a persist-until-healed condition never cleared: rest honoured the rule and nothing
  // honoured its other half. A heal that LANDS on this character (the round's `healing`, player side, amount above zero — an inverted
  // mending that burns a vulnerable subject is not a heal) clears the conditions a night would not touch, and only those.
  if (rr.healing && rr.healing.side === "player" && Number(rr.healing.amount) > 0) {
    const mendable = activeConditions(character).needMending.filter(c => c.kind !== "mind").map(c => c.id);   // CCODE-808: a closed wound frees nobody's mind
    if (mendable.length) { const { cleared } = clearOnHeal(character, mendable); if (cleared.length) beats.push(`mended: ${cleared.map(c => c.name || c.id).join(", ")}`); }
  }
  if (rr.imposed && !rr.imposed.refused) {
    const cond = { id: rr.imposed.condition, name: rr.imposed.name || rr.imposed.condition,
      persistUntilHealed: !!rr.imposed.persistUntilHealed, sinceDay: character.clock?.day ?? null };
    if (rr.imposed.side === "player") applyCondition(character, cond);
    else if (rr.state) rr.state.opponentConditions = [...(rr.state.opponentConditions || []).filter(c => c.id !== cond.id), cond];
  }
  if (rr.state) character.activeEncounter = { defId: defId ?? character.activeEncounter?.defId ?? null, state: rr.state };
  const advances = [];
  const ids = [decl?.id, decl?.woven?.id].filter(x => x && !String(x).startsWith("_")); // _strike/_guard/_item aren't crafts
  if (ids.length) {
    recordUse(character, ids, { day });
    advances.push(...autoAdvancePracticedRanks(character, rules, { branchForks, catalog, traditionIndex }));
  }
  if (decl?.itemMove) {
    const it = decl.itemMove.item, nm = it.customName || it.name;
    if (decl.itemMove.mode === "drink") {
      const g = decl.itemMove.restores || {};
      if (g.energy) character.energy = Math.max(0, Math.min(character.maxEnergy ?? 100, character.energy + g.energy));
      if (g.health) character.health = Math.max(0, Math.min(character.maxHealth, character.health + g.health));
      beats.push(`You drank ${nm} — ${[g.energy ? `+${g.energy} energy` : "", g.health ? `+${g.health} hp` : ""].filter(Boolean).join(", ")}.`);
    } else beats.push(`You threw ${nm} at them.`);
    try { consumeItem(character, it.customName || it.name); } catch { removeItem(character, it.name, 1); }
  }
  return { advances, beats };
}

/** ⚡ Finish it (SNG-230 §6b/§7a): a decisive finisher can COLLAPSE a collapsible encounter in one beat. Was inline in `sbDeclare`. */
export function collapseIfFinished(rr, def, { swingBefore = 0, family = null, sb = null, frameContent = {} } = {}) {
  if (!rr || rr.ended || !frameCollapsible(def)) return rr;
  const swing = (rr.state?.momentum ?? 0) - swingBefore;
  const meterMax = sb?.momentum?.meterMax ?? 10;
  const ward = wardAgainst(def, "finish", frameContent.wardDenials);
  const wardHolds = ward.denied && !wardBroken(swingDegree(swing, meterMax), swing, ward.breakDC);
  if (!wardHolds && collapseMode([family], "fight") === "finish" && swing > 0
      && collapseResult(swingDegree(swing, meterMax), { floor: collapseFloor(def, frameContent.collapseEligibility) }) === "collapse") {
    return { ...rr, ended: true, outcome: "opponent_fell", state: { ...rr.state, status: "ended" }, _collapse: true };
  }
  return rr;
}

/** ⛔ SPEC_one_roster §4 — "every person reachable as an opponent has a level and a kit, OR IS DECLARED NOT
 *  AN OPPONENT." ⚠️ THE CORPUS DECLARES IT IN TWO SPELLINGS AND THE ENGINE KNEW ONE. `notAnOpponent: true`
 *  on the three mythicals; `canOppose: false` on `aevi_the_watcher` — and `canOppose` appeared in ZERO .js
 *  files, so a legend whose record says "she cannot fight and cannot lie" TWICE built as a level-60
 *  opponent with 330 health and 72 crafts.
 *
 *  ⛑ THE READER HONOURS BOTH rather than the content being rewritten, because either spelling is a clear
 *  authored refusal and silently ignoring one is the failure this fixes. `canOppose: true` is not a
 *  declaration of anything — it is the ordinary case — so only the explicit `false` refuses.
 *
 *  ⚑ AND THIS IS NOT "personOpponentFor RETURNED NULL". That function also returns null for a person with
 *  no kit, and THAT null is supposed to fall through to the threat path. Only a DECLARATION stops a fight.
 */
export function declaredNotAnOpponent(rec) {
  return rec?.notAnOpponent === true || rec?.canOppose === false;
}

/** ⛔ CCODE-420 — A PERSON'S THREAT FROM THEIR LEVEL, in one place: what a level-L person brings to a fight, and what a level-L job
 *  opposes you with (engine/jobs.js), so the two can never price the same level differently. Pure. */
export function personThreatForLevel(level) {
  return Math.max(10, Math.round((Number(level) || 0) * 2));
}
/** A PERSON as a fight opponent: their whole sheet — attributes, health, energy, soak, level, kit. Was `personOpponent` in app.js. */
export function personOpponentFor(rec, { catalog = {}, cfg = {}, day = null, traditionIndex = null, stageOf = null,
  // ✅ Erik 2026-09-11 (Q3): the item catalogue (their gear resolves to real items) and `rules.leveling` (their kit is
  // drawn under a PC's tier bands). Absent, the kit and the sheet are exactly as before.
  items = null, leveling = null } = {}) {
  if (!rec) return null;
  // ⛔ SPEC_one_roster §4 — "every person reachable as an opponent has a level and a kit, OR IS DECLARED NOT AN
  // OPPONENT." This is the declaration. A record that says `notAnOpponent: true` is refused here, by name, and
  // the threat path does NOT take them either — a hidden hand (`the_iron_kestrel_buyer`, "not a single person")
  // or a being that has not arrived (R41) is not something a threat number can stand in for. The caller sees
  // null and the roster's `reach` column says "declared no", so the absence is a decision rather than a hole.
  if (declaredNotAnOpponent(rec)) return null;
  // ⚑ R41 — WHICH FORM IS IN FRONT OF THE PLAYER. A Sovereign arrives DIMINISHED at a mid arc stage and in FINAL
  // FORM at the last; the record is one, the form is chosen by the arc's live stage (threaded in as `stageOf`,
  // never read from the world-tick here). No `forms` block → exactly the record as authored.
  // ✅ Erik 2026-09-11: the leveling rules ride on `cfg` — the player's body a person carries, and the kit's tier bands
  if (leveling) cfg = { ...cfg, leveling };
  const form = sovereignFormFor(rec, { stageOf });
  // ⛔ THE DOMAIN DRAW HAS NEVER RUN IN PLAY. `kitFor` fills a kit from a person's place on the circle only
  // `if (domains && typeof domainAccess === "function")` — and this, its ONLY live caller, passed neither.
  // ⚠️ So a person's kit was whatever `craftsOf` found on their sheet, and the 41 people carrying no abilities
  // fell straight through to threat synthesis: every fight against them was fought by a number, not a person.
  // ⚑ All 56 non-legend people ALREADY carry domains — the authoring was never the missing half. The accessor was.
  // ⚑ A form may author its own kit; otherwise the record's. The form's level already rode into the sheet above.
  // ✅ Q3: a person's kit is drawn under a PC's tier bands — they ride on `cfg`, where `kitFor` reads them.
  if (leveling?.tierUnlockBands) cfg = { ...cfg, tierUnlockBands: leveling.tierUnlockBands };
  const kitRec = form?.abilities ? { ...rec, abilities: form.abilities } : rec;
  const { skills } = battleSkillsFor(kitRec, { catalog, day, cfg, domainAccess, traditionIndex });
  if (!skills.length) return null;                       // nothing to fight with — let the threat path have them
  // ✅ 2026-09-11: the sheet is built AFTER the kit, so a person's body can build toward what they fight with — the attributes
  // their harm crafts roll on, most-used first (`sheetFor` reads `cfg.bodyFocus` ahead of the roles' leans).
  const harmAttr = {}, harmSub = {};
  for (const s of skills) if (s.function === "strike" || s.function === "break") { harmAttr[s.attribute || "practical"] = (harmAttr[s.attribute || "practical"] || 0) + 1; if (s.subAttribute) harmSub[s.subAttribute] = (harmSub[s.subAttribute] || 0) + 1; }
  const bodyFocus = Object.entries(harmAttr).sort((a, b) => b[1] - a[1]).map(([a]) => a);
  // ✅ the eight stats: and toward the SUBS those crafts roll, most-used first — as a player builds
  const bodyFocusSubs = Object.entries(harmSub).sort((a, b) => b[1] - a[1]).map(([s]) => s);
  const sheet = personSheetFor(rec, { day, cfg: bodyFocus.length ? { ...cfg, bodyFocus, bodyFocusSubs } : cfg, ...(form?.level != null ? { levelOverride: form.level } : {}) });
  const gear = npcGear(rec, { items, cfg });
  // ✅ Erik 2026-09-11: under the player's rules a person's soak is what they WEAR, as yours is
  const worn = cfg?.body === "player" ? { soak: wornSoak({ inventory: gear }), layers: wornSoakLayers({ inventory: gear }) } : null;
  return {
    name: sheet.name, attributes: sheet.attributes, health: sheet.health, energy: sheet.energy,
    ...(sheet.subAttributes ? { subAttributes: sheet.subAttributes } : {}),
    level: sheet.level,
    soak: (Number(sheet.soak) || 0) + (worn ? worn.soak : 0), skills, tacticTags: rec.tacticTags || [],
    ...(worn && worn.layers.length ? { soakLayers: worn.layers } : {}),
    inventory: gear,
    threat: personThreatForLevel(sheet.level),
    _person: rec.id || null,
    ...(form?.form ? { _form: form.form, _formNote: form.note || null } : {}),   // R41: what the player is facing
  };
}

/** ⛔ CCODE-924 — what a fight leaves up: each standing effect a guarding craft made (shield, ward, resist), still standing at the end. */
export function carryGuardsOut(character, def, { now = 0, catalog = {}, rules = {}, effects = null } = {}) {
  const cfg = upCfg(rules), guard = cfg.guardFunctions, cm = rules?.craftMechanics || null;
  const fx = (effects || character?.activeEncounter?.state?.effects || []).filter(e => e?.craft?.id && guard.includes(String(e.craft.function || "").toLowerCase()) && Number(e.roundsLeft) > 0);
  const theirs = def?.opponent?._person ? character?.npcRegistry?.[def.opponent._person] : null;
  for (const e of fx) {
    const holder = e.side === "player" ? character : e.side === "opponent" ? theirs : null, d = catalog?.[e.craft.id]; if (!holder || !d) continue;
    holder.upCrafts = raiseUp(holder.upCrafts, upEntry(d, { rank: e.craft.rank, fn: e.craft.function, now, source: "fight", cm, cfg }), now, cfg);
  }
}

/** A fight against a target, started — what `escalateToFight` did, minus the DOM.
 *  ⛔ THE FIX: `synthesizeDuelDef` rebuilds `opponent` from a threat and a 3–8 health, and it DROPPED the person's sheet — a
 *  named person entered play as a threat-curve body. The person's body is put back on the def, so the opponent sheet is
 *  AUTHORED (their crafts, their health) and the encounter starts at their health, not a synthesized handful.
 *  Returns { def, oppSheet, state } and writes `character.customEncounters[def.id]` and `character.activeEncounter`. */
export function duelFromTarget(character, target, { catalog = {}, npcs = {}, cfg = {}, day = null, sb = null, here = null, lethal = false, threat = null, traditionIndex = null, stageOf = null, items = null, leveling = null } = {}) {
  const id = target?.id || target?.npcId || null, name = target?.name || null;
  const found = (id && (character?.npcRegistry?.[id] || npcs?.[id]))
    || (name && (Object.values(character?.npcRegistry || {}).find(n => n?.name === name) || Object.values(npcs || {}).find(n => n?.name === name)))
    || null;
  // ⛔ CCODE-411 — THE WHOLE PERSON, NOT THE REGISTRY'S NOTE OF THEM. The lookup prefers the registry entry (it is what the player
  // knows), and that entry carries neither the authored rung nor the kit, so everyone the player had MET came to a fight as a thinner
  // copy of themselves. `personRecordFor` puts the authored record back underneath. ⚠️ And an authored refusal to fight now reaches
  // the check below, which the registry copy never carried.
  const rec = found ? personRecordFor(found, { npcs }) : null;
  // ⛔ AND THE REFUSAL IS HONOURED HERE TOO, WHICH IS WHERE IT WAS MISSING. `personOpponentFor` refused a
  // declared non-opponent and this function then built the fight anyway out of a threat number — measured:
  // Akinetos, "appears? No, and its absence is the content", entered play at threat 36 with 5 health.
  // ⚠️ The comment on `personOpponentFor` already claimed "the threat path does NOT take them either". It
  // described the intent; only half of it was implemented. Refused before anything is written, so a
  // caller that ignores the return value cannot leave a half-made encounter on the character.
  if (declaredNotAnOpponent(rec)) return null;
  const person = rec ? personOpponentFor(rec, { catalog, cfg, day, traditionIndex, stageOf, items, leveling }) : null;
  const fallbackThreat = Number(threat) || Number(target?.threat) || Math.max(20, Math.round((Number(here?.dangerLevel) || 3) * 12));   // SNG-249: no 70 ceiling
  const entry = { id: `harm-${slugify(target?.name || "foe")}-${(character?.activeEncounter?.state?.round || 0)}`,
    flavor: "fight", seed: `You have committed to violence against ${target?.name || "them"}.`,
    opponent: person || { name: target?.name, threat: fallbackThreat, tacticTags: [] } };
  const def = synthesizeDuelDef(entry);
  def.opponent.name = target?.name || def.opponent.name;
  if (person) {
    // the whole body rides on the def — the sheet is authored, the health is theirs
    def.opponent = { ...def.opponent, attributes: person.attributes, ...(person.subAttributes ? { subAttributes: person.subAttributes } : {}),
      health: person.health, energy: person.energy, soak: person.soak, level: person.level, skills: person.skills, tacticTags: person.tacticTags, _person: person._person,
      ...(Array.isArray(person.inventory) && person.inventory.length ? { inventory: person.inventory } : {}) };
    // a person fights to their own end, not to a synthesized fraction. ⚠️ AND THE RATIO MUST GO WITH IT:
    // clearing only the absolute would leave `yieldAtFraction` standing and make every person yield.
    def.yieldAt = def.opponent.yieldAt = 0;
    delete def.opponent.yieldAtFraction;
  }
  def.lethal = !!lethal;
  // ⚑ R41a — THE ARRIVAL IS THE EVENT. If the person came in a FORM (diminished at a mid stage, final at the last),
  // the def's setup says so in the player's words: the panel and the narrator both read `setup` first, so the form
  // is never something the engine knew and the player had to infer from a health number.
  if (person?._form) {
    const line = sovereignFormLine(rec, { form: person._form, note: person._formNote });
    if (line) def.setup = def.setup ? `${line} ${def.setup}` : line;
    // ⛔ SNG-642 §2.3 — AND ARRIVING IS HOW A SAVE LEARNS THE NAME. §2.5 seals `onceNamed` behind
    // `knownSovereigns`, and the two things that open it are an anti-Sovereign telling you (R41c) and this:
    // the thing standing in front of you. ⛑ Written HERE and not in the reader, because a reader that sets the
    // fact it reads can never be asked the question twice and get the same answer.
    // ⚠️ It also drops the mask: once he has stood in front of you, no line calls him Eosphor again.
    // ⚠️ THE DAY COMES FROM THIS FUNCTION'S OWN `day` OPTION. My first cut read `here?.day` — `here` is a
    // LOCATION and carries no day, so every arrival would have been recorded without one.
    try { learnSovereign(character, rec?.id, { day, how: "arrived" }); } catch { /* an arrival is not worth losing a fight over */ }
  }
  if (here?.dangerLevel != null) def.danger = here.dangerLevel;
  character.customEncounters = character.customEncounters || {};
  character.customEncounters[def.id] = def;
  const kind = (() => { try { return encounterKind(def); } catch { return null; } })();
  const oppSheet = sb ? synthesizeOpponentSheet(kind ? { ...def.opponent, encounterKind: kind } : def.opponent, sb) : null;
  const state = startEncounter(def, { oppSheet });
  character.activeEncounter = { defId: def.id, state };
  return { def, oppSheet, state };
}

/** A fresh turn record — sense → action → bonus. */
export function freshTurn() {
  return { phase: "sense", sel: { sense: [], action: [], bonus: [] }, text: { sense: "", action: "", bonus: "" }, setupBonus: 0, bonusEarned: false, foeBonusEarned: false, senseDone: false, senseLine: "" };
}

/** ONE TURN, the way the app plays it (CCODE-45: sense → action → bonus). `sense`/`action`/`bonus` are declarations from
 *  `declFromSelection` (null to skip; a bonus resolves only if the sense EARNED one). Applies every round to the character,
 *  checks incapacitation after each, collapses on a finisher when asked. Returns the last round's receipt with `ended`,
 *  `outcome`, the beats, and the turn record. Was `sbResolveSense` + `sbExecuteTurn`, minus the narration. */
export function playTurn(character, def, { sense = null, action = null, bonus = null, intensity = "standard", content = null, rules = {}, sb = null, steps = null,
  rng = Math.random, day = null, seenTendency = null, finisher = false, family = null, frameContent = {}, catalog = {}, turnState = null,
  // ACCEPTED AND FORWARDED to every round below — the human party for the length of this contest. This file
  // exists so play and the harness take ONE path, so an option only the app knew about would defeat its purpose.
  // ⛔ ACCEPTED AND FORWARDED to every round below — the foe's brain, when a harness supplies one (see
  // skillBattleRound). Absent means today.
  foePolicy = null,
  // ✅ ACCEPTED AND FORWARDED — WHERE the contest is (Erik 2026-09-11: "the ground must reach a fight"). See skillBattleRound.
  ground = null,
  party = null } = {}) {
  const turn = freshTurn();
  // the app resolves the sense in one call and the action later; the read it earned rides in as `turnState`
  if (turnState) { turn.setupBonus = Number(turnState.setupBonus) || 0; turn.bonusEarned = !!turnState.bonusEarned; turn.foeBonusEarned = !!turnState.foeBonusEarned; turn.senseDone = !!turnState.senseDone; }
  const beats = [], receipts = [];
  const state = () => character.activeEncounter?.state;
  const apply = (rr, decl, label) => {
    const r = applyRoundToCharacter(character, rr, decl, { catalog, rules, branchForks: content?.branchForks, traditionIndex: content?.traditionIndex, day, defId: def.id });
    beats.push(...r.beats);
    receipts.push({ label, decl, rr });
    if (state()) { state().lastOppReceipt = rr.opponent || null; state().lastReadWasSense = label === "sense"; if (label !== "sense") state().senseTierEarned = null; }
    return r;
  };
  let last = null, lastFn = seenTendency;
  // ✅ 2026-09-11 — THE FOE READS YOU WHETHER OR NOT YOU LOOK. The sense step ran only when the PLAYER declared a read, so
  // skipping it denied the foe its read, its setup and its bonus action — measured with a player's growth on both sides, never
  // reading beat reading every turn by 13 points. With `senseStep.foeReadsWhenYouSkip`, a skipped step still runs with you
  // declaring nothing: the foe reads (or hides), and you earn nothing from a step you did not take (`declaredNothing`).
  if (!sense && !turnState && sb?.senseStep?.foeReadsWhenYouSkip === true)
    sense = { id: "_no_read", function: "idle", noAct: true, tier: 1, rank: 1, attribute: "mental", intensity: "conserve", name: "you do not look", energyCost: 0 };
  if (sense) {
    const sd = resolveDeclRank(sense, { character, catalog });
    const rr = skillBattleRound(state(), def, sd, { character, content, rules, sb, steps, seenTendency: lastFn, foePolicy, rng, party, phase: "sense", ground, tickEffects: false });
    character.energy = Math.max(0, character.energy + (rr.deltas?.energy || 0));
    character.activeEncounter = { defId: def.id, state: rr.state };
    turn.senseDone = true; turn.setupBonus = rr.setupBonus || 0; turn.bonusEarned = !!rr.bonusEarned?.player; turn.foeBonusEarned = !!rr.bonusEarned?.opponent;
    turn.senseLine = `You read with ${sd.name}${sd.woven ? ` ⋈ ${sd.woven.name}` : ""} — ${(rr.player?.degree || "").replace("_", " ")}.`;
    if (state()) { state().lastOppReceipt = rr.opponent || null; state().lastReadWasSense = true; state().senseTierEarned = rr.senseTier ?? null; state().senseResist = rr.senseResist || null; }
    receipts.push({ label: "sense", decl: sd, rr });
    beats.push(turn.senseLine);
    last = rr;
  }
  turn.phase = "action";
  if (!action) return { rr: last, ended: false, outcome: null, beats, receipts, turn };
  const ad = resolveDeclRank(action, { character, catalog });
  const st = state();
  if (openGuards(character, st, ad, { catalog })) st.guardPick = [];
  const swingBefore = st?.momentum ?? 0;
  let rr = skillBattleRound(st, def, ad, { character, content, rules, sb, steps, seenTendency: lastFn, foePolicy, rng, party, phase: "action", ground, tickEffects: !((turn.bonusEarned && bonus) || turn.foeBonusEarned), setupBonus: turn.setupBonus || 0 });
  if (finisher) rr = collapseIfFinished(rr, def, { swingBefore, family, sb, frameContent });
  lastFn = ad.function;
  if (Array.isArray(st?.protections) && st.protections.length) rr.state.protections = tickProtections(st.protections);
  apply(rr, ad, "action");
  let ended = rr.ended, outcome = rr.outcome || null, endRR = rr;
  if (!ended && checkIncapacitation(character)) { ended = true; outcome = "incapacitated"; }
  if (!ended && turn.bonusEarned && bonus) {
    const bd = resolveDeclRank(bonus, { character, catalog });
    const br = skillBattleRound(state(), def, bd, { character, content, rules, sb, steps, seenTendency: lastFn, foePolicy, rng, party, phase: "bonus", ground, tickEffects: !turn.foeBonusEarned });
    apply(br, bd, "bonus");
    ended = br.ended; outcome = br.outcome || null; endRR = br;
    if (!ended && checkIncapacitation(character)) { ended = true; outcome = "incapacitated"; }
  }
  // ✅ ERIK 2026-09-11 ("absolutely yes"): THE FOE TAKES ITS BONUS ACTION when its read earned one — a full exchange of its
  // choosing, exactly as yours is: in YOUR bonus the foe answers with its own move, so in ITS bonus you answer with the move you
  // declared this turn. ⛔ My first build had you BRACE (a free guard) — one-sided where yours is two-sided — and the foe won
  // 63–70% of even fights on it. The last step, so it ticks the turn's effects.
  if (!ended && turn.foeBonusEarned) {
    const fb = skillBattleRound(state(), def, ad, { character, content, rules, sb, steps, seenTendency: lastFn, rng, party, foePolicy, phase: "bonus", tickEffects: true, ground });
    apply(fb, ad, "their bonus");
    ended = fb.ended; outcome = fb.outcome || null; endRR = fb;
    if (!ended && checkIncapacitation(character)) { ended = true; outcome = "incapacitated"; }
  }
  if (state()) state().turn = freshTurn();
  return { rr: endRR, ended, outcome, beats, receipts, turn, lastPlayerFn: lastFn };
}

/** THE END OF A BATTLE — XP, the companions' bond, the encounter cleared, and the INCAPACITATION TABLE when the player
 *  went down: who put you there decides what happens next (gear taken, days lost, or death into the same ladder every
 *  figure is on). Was `endEncounter` in app.js, which the skill-battle path NEVER CALLED. Returns { xp, plan }. */
export function endBattle(character, { outcome, def, rules = {}, content = null, catalog = {}, rng = Math.random, worldDay = null, now = null, effects = null } = {}) {
  // ⛔ CCODE-924 — A GUARD STILL STANDING WHEN THE FIGHT ENDS STAYS UP, for as long as its craft holds (Erik: "a status tracker (similar to the fights
  // tracking active skills)"). Only with the clock given (`now`, hours): yours on you, theirs on them when they are somebody on record.
  if (now != null) { try { carryGuardsOut(character, def, { now, catalog, rules, effects }); } catch { /* it never costs the fight's end */ } }
  const encXp = rules?.encounters || {};
  const t = encXp[def?.type] || encXp.default || {};
  const xpMap = { opponent_fell: t.winXp, opponent_yielded: t.winXp, fled: t.fleeXp, yielded: t.yieldXp, completed: t.completeXp, abandoned: t.abandonXp, solved: t.solveXp, walked_away: t.walkAwayXp, incapacitated: 0 };
  const xp = Math.max(0, xpMap[outcome] ?? 0);
  character.xp = (Number(character.xp) || 0) + xp;
  // ⛔ CCODE-995: the fight's end on record. A quest's `resolve` stage and an ending's `resolve` need have read `encounterLog` since they were written, and nothing wrote it
  character.encounterLog = [...(Array.isArray(character.encounterLog) ? character.encounterLog : []), { id: def?.id || null, name: def?.name || null, won: ["opponent_fell", "opponent_yielded", "completed", "solved"].includes(outcome), outcome: outcome || null, day: worldDay ?? null }].slice(-40);
  const companions = activeCompanions(character, content?.companions || {});
  for (const c of companions) growBond(character, c.id, "encounter", rules, c.stages, { catalog, companions: content?.companions || {}, worldDay });
  character.activeEncounter = null;
  let plan = null;
  if (outcome === "incapacitated") {
    plan = incapacitationOutcome({ character, aggressor: def?.opponent || {}, encounter: { ...(def || {}), lethal: isLethalEncounter(def || {}, rules) }, companions, rules, rng });
    character.lastIncapacitation = { ...plan, day: character.clock?.day ?? null };
    if (plan.gearTaken?.length) {
      const gone = new Set(plan.gearTaken);
      character.inventory = (character.inventory || []).filter(i => !gone.has(i?.customName || i?.name));
    }
    if (plan.slain) {
      enterDeathState(character, playerDeathState(plan, { worldDay: worldDay ?? (character.clock?.day ?? 0) }));
      character.health = 0;
    } else {
      character.health = Math.max(1, character.health);
      character.energy = Math.max(5, character.energy);
      character.clock = character.clock || { day: 1 };
      character.clock.day = (character.clock.day || 1) + (plan.daysDown || 0);   // time passes while you are down
    }
  }
  return { xp, plan };
}

/** ⛔ CCODE-875 (Erik, U53: "make the card honest… the card's words and energy match what a round really costs") — WHAT THIS FIGHT WILL
 *  LIKELY COST, PLAYED OUT. Not a formula beside the fight: the fight itself, `runs` times on a copy of the character, with seeded dice, a
 *  plain policy (read with your first sense craft, then your hardest-hitting harm craft at standard, as its bonus too), and the foe's own
 *  brain. The card says the median and the bad case. The character is never touched. Null when you have no harm craft or it cannot play.
 *  Returns { runs, health: { max, median, bad }, energy: { median }, exchanges: { median }, down: share, won: share }. */
export function forecastFight(character, def, { content = null, rules = {}, sb = null, steps = null, catalog = {}, oppSheet = null, ground = null, day = null, runs = 24, seed = 1, maxExchanges = 12 } = {}) {
  if (!character || !def?.opponent) return null;
  const harmFns = new Set(sb?.damage?.harmFunctions || ["strike", "break"]), senseFns = new Set(sb?.senseStep?.senseFunctions || ["reveal", "foresee", "track"]);
  const hit = (row) => {
    const f = mechanicFor(catalog[row.id] || null, { verb: row.function, tier: row.tier, rank: row.rank || 1, intensity: "standard", cfg: rules.craftMechanics || {} })?.fields || {};
    return f.dice ? (Number(f.dice.n) || 1) * ((Number(f.dice.d) || 6) + 1) / 2 + (Number(f.plus) || 0) * (Number(f.mult) || 1) : 1 + (Number(row.tier) || 1) * 0.5;
  };
  // the body the fight reads, without the story it does not: a long journal cloned two dozen times is the slow part, and no round reads it
  const { journal, log, history, sceneLog, beats, ...lean } = character;
  const lost = [], spent = [], lengths = []; let down = 0, won = 0;
  const qs = (arr, q) => { const s = [...arr].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0; };
  for (let i = 0; i < runs; i++) {
    let s = ((seed >>> 0) + i * 2654435761) >>> 0 || 1;
    const rng = () => { s = (s * 1664525 + 1013904223) >>> 0; return (s % 100000) / 100000; };
    let c;
    try { c = structuredClone(lean); } catch { return null; }
    const menu = battleSkillsForCharacter(c, { catalog, rules, sb });
    const lead = menu.filter(r => harmFns.has(r.function) && !r.itemMove).sort((a, b) => hit(b) - hit(a))[0];
    if (!lead) return null;
    const sense = menu.find(r => senseFns.has(r.function) && !r.itemMove) || null;
    const h0 = Number(c.health) || 0, e0 = Number(c.energy) || 0;
    let n = 0, out = null;
    try {
      c.activeEncounter = { defId: def.id, state: startEncounter(def, { oppSheet }) };
      while (n < maxExchanges && !out) {
        const action = declFromSelection([lead], menu, "standard", { character: c, sb });
        if (!action) return null;
        const played = playTurn(c, def, { sense: sense ? declFromSelection([sense], menu, "standard", { character: c, sb }) : null, action, bonus: action, intensity: "standard",
          content, rules, sb, steps, rng, day, catalog, party: null, ground });
        n++;
        if (played?.rr?.ended) out = played.rr.outcome || "ended";
        if ((Number(c.health) || 0) <= 0) out = out || "player_down";
      }
    } catch { return null; }
    lost.push(Math.max(0, h0 - Math.max(0, Number(c.health) || 0))); spent.push(Math.max(0, e0 - Math.max(0, Number(c.energy) || 0))); lengths.push(n);
    if (out && /down|incapac|death|dead/.test(out) || (Number(c.health) || 0) <= 0) down++;
    else if (out && /yield|fell|overcome|solved|fled|won|victory/.test(out)) won++;
  }
  const max = Number(character.maxHealth) || Number(character.health) || 1;
  return { runs, health: { max, median: qs(lost, 0.5), bad: qs(lost, 0.8) }, energy: { median: qs(spent, 0.5) }, exchanges: { median: qs(lengths, 0.5) },
    down: down / runs, won: won / runs };
}

/** The forecast in the card's words: a share in plain words, with the numbers beside it. */
export function forecastLine(f) {
  if (!f) return null;
  const share = (x) => { const r = x / Math.max(1, f.health.max); return x <= 0 ? "nothing" : r < 0.08 ? "a scratch" : r < 0.18 ? "a little of your health"
    : r < 0.3 ? "about a quarter of your health" : r < 0.42 ? "about a third of your health" : r < 0.62 ? "about half your health" : r < 0.85 ? "most of your health" : "all of your health"; };
  const down = f.down >= 0.5 ? " More often than not, it puts you down." : f.down >= 0.15 ? ` About ${Math.round(f.down * 10)} times in 10, it puts you down.` : "";
  const m = f.health.median, b = f.health.bad;
  const usual = m <= 0 ? "it usually costs you nothing" : `it usually costs ${share(m)} (~${m} of ${f.health.max})`;
  const badly = b <= m ? "" : share(b) === share(m) ? `, ~${b} when it goes badly` : `, ${share(b)} (~${b}) when it goes badly`;
  return `If you fight it: ${usual}${badly}, and ~${f.energy.median} energy over ${f.exchanges.median} exchange${f.exchanges.median === 1 ? "" : "s"}.${down}`;
}
