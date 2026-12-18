// encounters.js — typed multi-round structures: duels, challenges, puzzles.
// SNG-002. Encounters CONSUME the d100 resolution (the app rolls via resolve.js
// exactly as for any action); this module only maps receipts onto encounter
// state through data-driven tables. Design law 1 holds absolutely: the GM
// narrates round receipts and proposes choices — it never advances state.
// Incapacitation, never engine-imposed death.

import { battleRound, opponentPolicy, synthesizeOpponentSheet, synthesizeStaticSheet, declaredSense, isObscureDecl } from "./skill_battle.js";
import { wornSoak, wornSoakLayers, wieldBonusFor } from "./inventory.js";   // 2026-09-04: the PC’s authored armour reaches the fight seat
import { targetableAllies, alliesOf } from "./combatants.js";
import { commandSlots, bringForward, lineSplit, theatresOf, overmatchOf, answersOvermatch, scaleRank, actingSlots, resolutionTier } from "./melee.js";
import { summonSheetFor } from "./npcsheet.js";   // §177: the sheet a summon gets — "THE SHEET ITSELF" had no caller   // CCODE-274: how many you lead is earned; who comes forward is chosen
import { currentStage } from "./evolution.js";   // CCODE-265: an earned item stage can lift a companion's canStrike:false   // CCODE-253: who a foe may aim at — DERIVED here, per this seam's own rule
import { buildFunctionIndex } from "./functions.js";   // R36 for a human: a party member's crafts say what they bring
import { encounterKind, chaseDirection } from "./encounterFrame.js"; // SNG-247: which bounded thing this is — it picks the exit rule; CCODE-914: who is running
import { smartClamp } from "./namematch.js"; // SNG-152
import { groundForDecl } from "./substrate.js";   // ✅ Erik 2026-09-11: "the ground must reach a fight"

// The verb-to-family index, derived once per vocabulary document. `content.functionVocabulary` is loaded by
// `state.js` and the built index lives only in the app's own module scope, so a pure engine seam has to build
// its own. A WeakMap keyed on the vocabulary means one build per load, not one per encounter.
const FN_INDEX_CACHE = new WeakMap();
function fnIndexFor(content) {
  const vocab = content?.functionVocabulary;
  if (content?.functionIndex) return content.functionIndex;   // a caller that already built one wins
  if (!vocab || typeof vocab !== "object") return null;
  if (FN_INDEX_CACHE.has(vocab)) return FN_INDEX_CACHE.get(vocab);
  let idx = null;
  try { idx = buildFunctionIndex(vocab); } catch { idx = null; }
  FN_INDEX_CACHE.set(vocab, idx);
  return idx;
}

// ---------- lifecycle ----------

/** SNG-253 (engine half): stamp the encounter KIND onto the opponent before its sheet is synthesized, so
 *  the opponent's move VOCABULARY can be kind-native ("press a point" in a standoff, "cut you off" in a
 *  chase) instead of falling to the fight default. The kind comes from `encounterKind(def)` — the ONE
 *  source, never re-derived here — and rides on the opponent because that is what the synthesizer receives. */
export function withKind(opponent, def) {
  try { const k = encounterKind(def); return k ? { ...(opponent || {}), encounterKind: k } : opponent; }
  catch { return opponent; }
}

/** SNG-247 Tier 3: THE ONE PLACE that decides whether an encounter runs on the contest engine, and with what
 *  other side. A duel gets the opponent's sheet; a PUZZLE gets a STATIC sheet — a thing that resists at one
 *  number and never chooses. Centralised because the `isSB` derivation had been hand-copied at four call
 *  sites already. Returns null when the encounter stays on its classic path, the safe answer for anything
 *  unrecognised.
 *
 *  ⛔ MOVED OUT OF `app.js` 2026-09-05, AND THE MOVE IS THE FINDING. This decides THE OTHER SIDE of every
 *  authored encounter, and while it lived in the app NO HARNESS COULD OPEN ONE — `startEncounter(def,
 *  {oppSheet: null})` yields a state with no `opponentSheet`, and `opponentPolicy` crashes on it. ⚠️ That is
 *  why nineteen encounters have never been measured: not neglect, they were UNPLAYABLE outside the browser.
 *  ⚑ §71 moved the battle TURN into the engine for exactly this reason and stopped one seam short.
 *
 *  ⚠️ `sb` and `content` are PASSED, not reached for — this file must not know about a global CONTENT. */
export function contestSheetFor(def, { sb = null, content = null, standing = null } = {}) {
  const eng = sb || content?.skillBattle?.engine || null; def = onLiveScale(def);
  if (!eng || !def || def.skillBattle === false) return null;
  // ⚠️ THE STANDING DIALS RIDE THROUGH so a synthesised foe has the pool a person of that standing has.
  // A caller that passes no content gets the old curve — degrading, not crashing.
  const st = standing || content?.rules?.npcStanding || null;
  if (def.type === "duel") return synthesizeOpponentSheet(withKind(def.opponent, def), eng, { standing: st });
  if (def.type === "puzzle" && eng.kinds?.puzzle) {
    return synthesizeStaticSheet({ resist: def.resist ?? def.difficulty, tier: def.holdTier,   // the NUMERIC craft tier, not the bestiary word
      holdName: def.holdName || "it holds", give: def.give }, eng);
  }
  return null;
}

/** PURE. The pool an opponent starts with, when no synthesised sheet decided it. ⛔ ONE RULE, NOT A SECOND
 *  ONE: the level the threat implies, at standing's pool — the same arithmetic `synthesizeOpponentSheet`
 *  uses, so the two paths cannot disagree. An authored `health` still wins where one is written. */
export function poolFor(def, standing = null) {
  const o = def?.opponent || {};
  if (Number.isFinite(Number(o.opponentHealthOverride))) return Number(o.opponentHealthOverride);
  if (Number.isFinite(Number(o.health))) return Number(o.health);
  const lvl = Math.max(1, Math.round((Number(o.threat) || 20) * 0.5));
  const base = Number.isFinite(Number(standing?.healthBase)) ? Number(standing.healthBase) : 30;
  const per = Number.isFinite(Number(standing?.healthPerLevel)) ? Number(standing.healthPerLevel) : 5;
  return Math.max(1, Math.round(base + lvl * per));
}

/** PURE. What health an opponent yields at. A FRACTION of the pool they started with when one is authored
 *  (scale-free, so a derived pool cannot silently turn a bout into a death match), else the absolute. */
export function yieldThreshold(def, state = null) {
  const o = def?.opponent || {};
  const frac = Number(o.yieldAtFraction);
  if (Number.isFinite(frac) && frac > 0) {
    const max = Number(state?.opponentMaxHealth) || Number(state?.opponentSheet?.maxHealth) || Number(state?.opponentSheet?.health) || Number(o.health) || 0;
    if (max > 0) return Math.max(1, Math.round(max * frac));
  }
  return Number(o.yieldAt) || 0;
}

export function startEncounter(def, { oppSheet = null, standing = null, storyRuleKnown = false } = {}) {
  // ⛑ SNG-661 §3.2 — whether the tale is already theirs, decided by the caller (who holds the character) and
  // carried on the STATE, because it can also be learned mid-encounter by a KNOW success.
  def = onLiveScale(def);
  const base = { schemaVersion: 1, encounterId: def.id, type: def.type, status: "active", round: 1, log: [],
    ...(def.storyRule && storyRuleKnown ? { storyRuleKnown: true } : {}) };
  if (def.type === "duel") {
    // SNG-098: when the app hands us a synthesized/authored opponent SHEET, this duel runs as a two-sided
    // SKILL BATTLE (momentum + attrition + fog); without a sheet it stays the classic single-margins duel.
    // SNG-263 r4 GAP1: an AUTHORED health still wins; otherwise take the sheet's THREAT-SCALED health rather
    // than whatever the def happened to carry. Until now a synthesised foe had no health rule at all, so
    // everything unauthored fell to a flat 5 — an epic and a rat were equally durable, which is why no amount
    // of damage tuning could make a legendary fight feel different from a rat's.
    // ⛔ THE AUTHORED POOL NO LONGER WINS OVER A SYNTHESISED SHEET. Thirteen encounters carry `health: 3-7`
    // from the retired scale, and that number overriding a live sheet is what made a bout a formality.
    // ⚑ THE SHEET IS THE SOURCE; an authored pool is an override only when it is on the LIVE scale, which
    // `opponentHealthOverride` says explicitly rather than being inferred from a number nobody re-checked.
    if (oppSheet) return { ...base, opponentHealth: def.opponent.opponentHealthOverride ?? oppSheet.health ?? def.opponent.health ?? 5, opponentYieldAt: yieldThreshold(def, { opponentMaxHealth: def.opponent.opponentHealthOverride ?? oppSheet.health ?? def.opponent.health ?? 5 }), opponentMaxHealth: def.opponent.opponentHealthOverride ?? oppSheet.health ?? def.opponent.health ?? 5, tactic: null, mode: "skill_battle", opponentSheet: oppSheet, momentum: 0, opponentEnergy: oppSheet.energy ?? 40 };
    // ⚠️ THE CLASSIC PATH DERIVES TOO. It used to read the authored pool and nothing else, so an encounter
    // that lets its pool derive left this branch `undefined` — a fallback that silently stopped falling back.
    const cp = poolFor(def, standing);
    return { ...base, opponentHealth: cp, opponentMaxHealth: cp, opponentYieldAt: yieldThreshold(def, { opponentMaxHealth: cp }), tactic: null };
  }
  if (def.type === "challenge") return { ...base, stageIndex: 0, stagesDone: [] };
  if (def.type === "puzzle") {
    // SNG-247 Tier 3: a puzzle given a STATIC sheet runs the contest engine — the turn structure, priced moves,
    // persistent effects and items all apply to working a sealed thing. Its hint state rides ALONG rather than
    // being replaced: puzzleHints/puzzleUnlocks are pure over the def, so understanding still accumulates and
    // still renders. Without a sheet it stays the classic attempt path, so an authored puzzle is never stranded.
    const p = { ...base, attempts: 0, hintsRevealed: 0, solved: false };
    if (oppSheet) return { ...p, mode: "skill_battle", opponentSheet: oppSheet, momentum: 0,
      opponentHealth: def.opponent?.health ?? 5, opponentEnergy: oppSheet.energy ?? 60 };
    return p;
  }
  return null;
}

/** Difficulty the encounter adds to the player's roll this round. */
export function encounterDifficulty(state, def, rules, action = {}) {
  if (state.type === "duel") {
    const comp = state.complication ? 5 : 0;
    if (action.flee) return (def.opponent.fleeDifficulty ?? 15) + comp;
    return Math.round((def.opponent.threat ?? 30) * (rules.encounters?.duel?.threatToDifficulty ?? 0.3)) + comp;
  }
  if (state.type === "challenge") return def.stages[state.stageIndex]?.difficulty ?? 15;
  if (state.type === "puzzle") return def.difficulty ?? 15;
  return 0;
}

// ---------- duel ----------

/** Apply one duel round from a resolution receipt. Returns { state, deltas, events, ended, outcome }. */
export function duelRound(state, def, resolution, rules, opts = {}) {
  const cfg = rules.encounters?.duel || {};
  const s = { ...state, round: state.round + 1 };
  if (s.complication) s.complication = null; // one round of pressure, then it clears
  const deltas = { health: 0, energy: -(cfg.energyPerRound ?? 3) };
  const events = [];
  let ended = false, outcome = null;

  if (opts.yield) {
    s.status = "ended"; ended = true; outcome = "yielded";
    events.push("You yield.");
  } else if (opts.flee) {
    if (["crit_success", "success", "partial"].includes(resolution.degree)) {
      s.status = "ended"; ended = true; outcome = "fled";
      events.push("You break away clean.");
    } else {
      const freeHit = cfg.fleeFailFreeHit ?? 1;
      deltas.health -= freeHit * (cfg.playerHealthPerHit ?? 4);
      events.push("The escape fails — you take a hit breaking off.");
    }
  } else {
    const m = cfg.margins?.[resolution.degree] || { opponent: 0, player: 0 };
    if (m.opponent) {
      s.opponentHealth = Math.max(0, s.opponentHealth + m.opponent);
      events.push(`You land ${-m.opponent} hit${m.opponent < -1 ? "s" : ""}.`);
    }
    if (m.player) {
      deltas.health += m.player * (cfg.playerHealthPerHit ?? 4);
      events.push(`You take ${-m.player} hit${m.player < -1 ? "s" : ""}.`);
    }
    if (s.opponentHealth <= 0) {
      s.status = "ended"; ended = true; outcome = "opponent_fell";
      events.push(`${def.opponent.name} goes down.`);
    // ⛔ `yieldAt` IS AN ABSOLUTE, AND AN ABSOLUTE CANNOT SURVIVE A DERIVED POOL. `yieldAt: 1` against the
    // retired `health: 5` meant "a fifth left"; against a live 130 it means 0.8% — the same authored number
    // turning a formal bout into a fight to the death without anyone editing it.
    // ⚑ `yieldAtFraction` SAYS THE RATIO INSTEAD, and a ratio is scale-free. The absolute stays supported
    // for anything that means a literal number of points, and 0 still means "fights to their own end".
    } else if (s.opponentHealth <= (s.opponentYieldAt ?? yieldThreshold(def, s))) {
      s.status = "ended"; ended = true; outcome = "opponent_yielded";
      events.push(`${def.opponent.name} yields.`);
    }
  }
  s.log = [...state.log, `r${state.round}: ${resolution.degree}${opts.flee ? " (flee)" : ""}${opts.yield ? " (yield)" : ""} → ${events.join(" ")}`].slice(-12);
  return { state: s, deltas, events, ended, outcome };
}

/** SNG-098: ONE round of a skill-battle-typed duel. The player declares {function,tier,attribute,intensity};
 *  the engine picks the opponent's move (opponentPolicy) and resolves BOTH rolls (battleRound), then maps the
 *  contest onto the same duel lifecycle: the momentum meter filling / a crushing blow / exhaustion ENDS it,
 *  mapping to the familiar outcomes (opponent_fell/opponent_yielded/yielded/fled/player_overcome/stalemate).
 *  yield & flee reuse the classic exits. The returned `opponent` receipt is the TRUE round — the caller gates
 *  its display with senseOpponent (fog). Never advances beyond a resolution the engine actually computed. */
/** ⛔ DUEL_pell_vs_veth §C.1 — THE CRAFT NEVER REACHED A LIVE ROUND. `sbDeclare` and `sbDeclFromSel` build a bare
 *  `{function, tier, attribute, intensity, name, rank, id}`; `battleSkillsFor` builds the same for a person. Every
 *  reader in the damage block — `mechanicFor` for the dice, `authoredBlock` for imposes / pierce / penetration /
 *  the per-rank harmRung — reads the DECLARATION, and found nothing: family-default dice by tier, no impositions,
 *  pierce 0, for every craft in every fight. ⚠️ The gates were green because every test spreads the def under
 *  the decl (`playerDecl: { ...gs, function, tier, rank }`). This is that contract, applied once, at the one
 *  seam both sides pass through. The declaration's own fields win over the def's, so a chosen rank, intensity
 *  or effective energy cost is never overwritten by the catalogue; `functions` is dropped because a decl names
 *  ONE function and the plural would shadow it in `resolvedDamageType`. A decl with no `id`, or an id the
 *  catalogue does not carry (`_strike`, `_guard`, an item move), comes back untouched. */
/** ✅ ERIK 2026-09-11 (Q3) — "foes would definitely gain a bonus from reading you successfully and they should and can
 *  use weapons and items." The foe's OWN moves, which the scoring policy never made:
 *    · the SENSE step — it reads you (its sharpest read; else it sizes you up on its best wit, the generic read a PC
 *      always has), or it HIDES when it holds a craft its author made OBSCURE and you have been reading it or hiding from it
 *      (hide against hide pays nobody; a hide against a reader is a contest; a read into a hider feeds it).
 *    · the ACTION step — low on health or wind, it drinks what it carries, as you would.
 *  Returns a declaration, or null (null → the policy, exactly as before). Pure. */
export function foeOwnMove(oppSheet, state = {}, sb = null, phase = "action", abilities = null) {
  if (!oppSheet || oppSheet.static) return null;
  const skills = Array.isArray(oppSheet.skills) ? oppSheet.skills : [];
  if (phase === "sense") {
    const defOf = (s) => (abilities && (abilities[s.abilityId] || abilities[s.id])) || null;
    const hide = skills.find(s => s.obscure === true || defOf(s)?.obscure === true);
    if (hide && (Number(state?.playerReads) > 0 || Number(state?.playerHides) > 0)) return { ...hide, intensity: "standard", attribute: hide.attribute || "practical", obscure: true };
    const fns = sb?.senseStep?.senseFunctions || ["reveal", "foresee", "track"];
    const reads = skills.filter(s => fns.includes(s.function)).sort((a, b) => (Number(b.tier) || 1) - (Number(a.tier) || 1) || (Number(b.rank) || 1) - (Number(a.rank) || 1));
    if (reads.length) return { ...reads[0], intensity: "standard", attribute: reads[0].attribute || "mental" };
    const subs = oppSheet.subAttributes || {};
    const best = (sb?.senseStep?.genericSenses || []).map(g => g.sub).filter(k => Number.isFinite(Number(subs[k]))).sort((a, b) => Number(subs[b]) - Number(subs[a]))[0] || null;
    return { id: "_foe_read", function: fns[0] || "reveal", tier: 1, rank: 1, attribute: "mental", ...(best ? { subAttribute: best } : {}),
      intensity: "standard", name: "sizes you up", generic: true };
  }
  if (phase === "action") {
    const pol = sb?.opponentPolicy || {};
    const e = Number(state?.opponentEnergy ?? oppSheet.energy) || 0, eMax = Number(oppSheet.maxEnergy || oppSheet.energy) || 0;
    const h = Number(state?.opponentHealth ?? oppSheet.health) || 0, hMax = Number(oppSheet.maxHealth || oppSheet.health) || 0;
    const lowE = eMax > 0 && e / eMax <= Number(pol.drinkAtEnergyPct ?? 0.25), lowH = hMax > 0 && h > 0 && h / hMax <= Number(pol.drinkAtHealthPct ?? 0.35);
    if (!lowE && !lowH) return null;
    for (const it of (Array.isArray(oppSheet.inventory) ? oppSheet.inventory : [])) {
      if (!it || (it.qty ?? 1) <= 0 || !(it.consumable || it.kind === "consumable")) continue;
      const fx = it.effects || {}, re = Number(fx.energy) || 0, rh = Number(fx.health) || 0;
      if ((lowH && rh > 0) || (lowE && re > 0)) {
        return { id: "_item_foe", function: sb?.items?.drinkFunction || "restore", tier: 1, rank: 1, attribute: "practical", intensity: "conserve",
          name: `drinks ${it.customName || it.name}`, itemMove: { item: it, mode: "drink", restores: { energy: re, health: rh } } };
      }
    }
  }
  return null;
}

/** The foe WIELDS what it carries, as you do — the same `wieldBonusFor`, a named line on its roll. Pure. */
export function armFoe(decl, oppSheet, sb = null) {
  if (!decl || decl.wield || decl.static || decl.itemMove || !Array.isArray(oppSheet?.inventory) || !oppSheet.inventory.length) return decl;
  const w = wieldBonusFor({ inventory: oppSheet.inventory }, decl.function, sb?.items || {});
  return w ? { ...decl, wield: w } : decl;
}

export function enrichDecl(decl, abilities) {
  if (!decl || !abilities) return decl;
  const id = decl.id || decl.abilityId || null;
  const def = id ? abilities[id] : null;
  if (!def) return decl;
  const { functions: _fns, ...body } = def;
  const out = { ...body, ...decl, abilityId: def.id };
  if (decl.woven) out.woven = enrichDecl(decl.woven, abilities);
  return out;
}

/** ✅ §177 (Aevi 2026-09-11: "THE SHEET ITSELF" had no caller). What a craft called in — for THIS fight, on the encounter's own state, so
 *  it is gone with the encounter (NO PERMANENCE) and never enters the registry, the company or the codex (NO CRAFTS, NO GROWTH, NO KIT).
 *  Read into the roster as a folded ally with the contributions the craft's block declares. Pure. */
export function summonedAllies(state) {
  return (Array.isArray(state?.summons) ? state.summons : []).map(s => ({
    // ⛔ SNG-598: a GUEST is someone who came to this fight on their own — the guard who stood between the player and the blade — and
    // fights in the same seat a summon does; they were not called in by a craft.
    id: s.id, name: s.name, kind: s.guest ? "guest" : "summon", present: true, canAct: true,
    contributions: Array.isArray(s.contributions) && s.contributions.length ? s.contributions : ["MARTIAL"],
    record: s, sheet: s, downed: null, summoned: !s.guest, count: s.count || 1, level: s.level,
  }));
}

/** ✅ §177: a craft with a `summon` block that LANDS on the action phase calls its thing in — sheeted by `summonSheetFor` from the caster's
 *  level and the roll's degree (a crit comes back stronger, a partial thinner), one living answer per craft per fight, in the roster from
 *  the next round, said in the round's events. A failed summon summons nothing. `enrichDecl` has already merged the craft's body onto the
 *  decl, so the block is read off the decl itself. Mutates `s` (the round's new state) and `events`; returns the summon or null. */
export function summonOnRound(s, playerDecl, r, { character = null, rules = {}, phase = "action", events = null } = {}) {
  const block = playerDecl?.summon;
  if (phase !== "action" || !s || !block || typeof block !== "object") return null;
  const degree = r?.player?.degree || "";
  if (!["crit_success", "success", "partial"].includes(degree)) return null;
  const abilityId = playerDecl.abilityId || playerDecl.id || null;
  if (!abilityId) return null;
  if ((s.summons || []).some(x => x.summonedBy === abilityId)) return null;   // one living answer per craft per fight
  const sheet = summonSheetFor({ id: abilityId, name: playerDecl.name, summon: block }, character?.level, { rank: playerDecl.rank || 1, degree, cfg: rules?.summons || {} });
  const one = { ...sheet, id: `summon-${abilityId}`, name: sheet.name || playerDecl.name || abilityId, summonedBy: abilityId, summonedRound: s.round ?? null };
  s.summons = [...(s.summons || []), one];
  if (Array.isArray(events)) events.push(`${one.name} answers — ${one.count > 1 ? `${one.count} of them, ` : ""}level ${one.level} (${sheet.gap?.why || "as the craft promises"}); in the fight from the next round.`);
  return one;
}

export function skillBattleRound(state, def, playerDecl, { character, rules, sb, steps, seenTendency = null, rng = Math.random, flee = false, yield: doYield = false, fleeResolution = null,
  // CCODE-45: the TURN options must be ACCEPTED here and FORWARDED below. This wrapper hand-builds its call to
  // battleRound, so an option it does not name is silently dropped — which is exactly how the sense step ran as a
  // normal action round the first time (the SECOND time this seam has bitten; see seam_battle_round_options).
  // CCODE-253: the companion/NPC DEFS, so `targetableAllies` can resolve a roster stored as ids. ⚠️ ACCEPTED
  // AND FORWARDED — the failure this seam keeps repeating is an option accepted at the top and dropped below,
  // or (my version) used below and never accepted at all.
  content = null,
  // THE HUMAN PARTY, handed in for the length of the contest. `character.party` is a field nothing in this
  // repo ever wrote — the roster lives on the shared SCENE — and a fight roster is not save state, so it
  // arrives as an option and is never persisted. Null means solo, which is every single-player fight.
  party = null,
  phase = "action", tickEffects = true, setupBonus = 0,
  // ⛔ A BRAIN FOR THE FOE OTHER THAN `opponentPolicy`. `(oppSheet, state, seenTendency, sb, phase) => decl | null`;
  // null falls back to the policy. ABSENT MEANS TODAY. Built so a harness can make the foe weave and surge the
  // way a person does — a fight measured against a foe that never tries is not a measure of a fight.
  foePolicy = null,
  // ✅ ERIK 2026-09-11: "THE GROUND MUST REACH A FIGHT. SKILL SUCCESS DEPENDS ON IT." WHERE the contest is —
  // `{ location, carried, present, meaningAura }`, the four terms the free-form roll reads. ABSENT MEANS TODAY.
  ground = null } = {}) {
  const cfg = rules.encounters?.duel || {};
  // SNG-247 Tier 3: a PUZZLE promoted onto the contest engine has no `opponent` block — the thing itself is the
  // other side. Normalized once, here, so every `def.opponent.name` below reads "the sealed door" instead of
  // throwing. One line at the door beats guarding five call sites inside.
  if (!def.opponent) def = { ...def, opponent: { name: def.name || "the thing", health: 5, yieldAt: 0 } };
  if (doYield) return { state: { ...state, status: "ended" }, ended: true, outcome: "yielded", deltas: { health: 0, energy: 0 }, events: ["You yield the contest."], player: null, opponent: null };
  if (flee) { // break away — reuse the classic flee check on an injected resolution
    const clean = fleeResolution && ["crit_success", "success", "partial"].includes(fleeResolution.degree);
    if (clean) return { state: { ...state, status: "ended" }, ended: true, outcome: "fled", deltas: { health: 0, energy: 0 }, events: ["You break away clean."], player: null, opponent: null };
    return { state, ended: false, outcome: null, deltas: { health: -(cfg.fleeFailFreeHit ?? 1) * (cfg.playerHealthPerHit ?? 4), energy: 0 }, events: ["The escape fails — you take a hit breaking off."], player: null, opponent: null };
  }
  const oppSheet = state.opponentSheet;
  // ⛔ DUEL_pell_vs_veth §C.1 — the def under BOTH declarations, here, where both pass. See `enrichDecl`.
  const abilities = content?.abilities || null;
  playerDecl = enrichDecl(playerDecl, abilities);
  // ✅ Q3: when no brain chooses (or it declines), the foe's OWN move comes first — its read, its hide, its drink.
  const chosen = typeof foePolicy === "function" ? (foePolicy(oppSheet, state, seenTendency, sb, phase) || foeOwnMove(oppSheet, state, sb, phase, abilities)) : foeOwnMove(oppSheet, state, sb, phase, abilities);
  // both declarations pass through `enrichDecl` whichever brain chose the foe's — §60 stands on that
  const oppDecl = chosen ? enrichDecl(chosen, abilities) : enrichDecl(opponentPolicy(oppSheet, state, seenTendency, sb), abilities);
  // ✅ THE GROUND, BOTH SIDES — computed here, where both declarations are final and the content is in hand. The player's
  // craft carries what they carry; the foe's carries whatever strong aura reaches the whole scene (CCODE-999). `battleRound` names each as a line on its own roll.
  const where = ground && ground.location ? ground : null;
  const groundNow = where ? {
    player: groundForDecl(playerDecl, character, { content, location: where.location, carried: where.carried || 0, present: where.present || 0, meaningAura: where.meaningAura || 0 }),
    opponent: groundForDecl(oppDecl, null, { content, location: where.location, carried: where.foeCarried || 0, present: where.present || 0, meaningAura: where.meaningAura || 0 }),   // ⛔ CCODE-999 (Q52 §6.3): a strong aura reaches a foe
  } : null;
  const before = character.energy ?? 0;
  // ⛔ CCODE-253 — DERIVED HERE, NEVER PASSED IN, because this wrapper's own comment (three lines down)
  // records that it has silently eaten a forwarded option TWICE. I made it three: CCODE-250 gave
  // `battleRound` an `allies` seat and no caller filled it, so `chooseTarget` returned null on every round
  // in the game and the whole targeting mechanism was unreachable from play while its gates stayed green.
  // ⚠️ A companion who cannot fight is still TARGETABLE — that is `targetableAllies`, not `actingAllies`,
  // and the difference is the entire reason interception is worth having.
  // ⛔ CCODE-274 — THE CHARACTER'S OWN REGISTRY MUST BE IN THE LOOKUP. Company members like Pell and Veth
  // live in `character.npcRegistry`, NOT in content — they were met in play. Passing only `content.npcs`
  // resolved none of them, so the whole party came back as raw ids ("pell", "veth-ondra") and every
  // name-derived read — leans, martial-by-occupation, the receipt — was working from nothing.
  // ⚠️ CONTENT FIRST, REGISTRY SECOND: what the player has actually learned about someone beats the
  // authored stub, which is the same precedence `sheetFor` already uses for an authored sheet.
  const npcLookup = { ...(content?.npcs || {}), ...(character?.npcRegistry || {}) };
  // R36 FOR A HUMAN PARTY MEMBER. `alliesOf` reads a member's CRAFTS to decide what they contribute, and that
  // reading needs the verb-to-family index. The app builds one at load and never puts it on `content`, so this
  // seam derives it from the vocabulary that IS on content, memoised per vocabulary object. Without it every
  // ally would fall back to HARM and this whole fix would be a reader with no input — the four doors again.
  const fnIndex = fnIndexFor(content);
  const abilityCatalog = content?.abilities || null;
  // ⛔ THE FULL ROSTER, not the targetable slice — `alliesOf` includes the withdrawn, and `targetableAllies`
  // is exactly the filter that removes them. Deriving the party split from the filtered list made the
  // `withdrawn` array on the receipt permanently empty: a list that can never populate.
  const partyAll = [...alliesOf(character, {
    catalog: abilityCatalog, fnIndex, party,
    companions: content?.companions || {}, npcs: npcLookup, company: character?.company || null,
    stageOf: (itemId) => { try { return currentStage(itemId, character, content?.items || {})?.stage ?? null; } catch { return null; } } }), ...summonedAllies(state)];
  const partyPresent = [...targetableAllies(character, {
    // the same reading as `partyAll` above — a filtered view of a roster must not be built from a different rule.
    catalog: abilityCatalog, fnIndex, party,
    companions: content?.companions || {}, npcs: npcLookup, company: character?.company || null,
    // ⛔ CCODE-265 — THE WORLD'S ANSWER TO "what stage is that item at". Without it a companion whose
    // `canStrike: false` is liftable by an earned item can never actually lift it in a real fight, and the
    // override would be a field with a reader and no caller — this project's signature defect, one level up.
    stageOf: (itemId) => { try { return currentStage(itemId, character, content?.items || {})?.stage ?? null; } catch { return null; } } }), ...summonedAllies(state)];
  // ⛔ WHO IS STILL STANDING IN THIS FIGHT. `alliesOf` rebuilds every ally from the character's own entries each
  // round, and in real play `character.companions` holds bare ids — so a knockout written onto the per-round
  // wrapper (which is what the fold did) was gone by the next round. MEASURED: the fold downed Ember and the
  // next round's roster had her standing. The fight's own state is the one thing that survives the round, so
  // that is where a knockout lives. ⚠️ FOR THIS FIGHT ONLY — whether a knockout outlasts the encounter is a
  // ruling nobody has made, and this does not invent one.
  const downedHere = state.allyDowned || {};
  for (const list of [partyAll, partyPresent]) {
    for (let i = list.length - 1; i >= 0; i--) if (list[i] && !list[i].isPlayer && downedHere[list[i].id]) list.splice(i, 1);
  }
  // ⛔ CCODE-274 — THE FORWARD/FOLDED SPLIT, DERIVED HERE. How many you can lead is EARNED
  // (`commandSlots`: level + presence + renown, capped at Erik's goal of 3), and WHICH of them come forward
  // is the player's pick, carried on the encounter state so a swap persists between rounds.
  // ⚠️ DERIVED, NEVER PASSED IN — this wrapper's own rule, after it silently ate a forwarded option three
  // times. The character already knows their level, their presence and who they chose.
  const lead = commandSlots(character, { cfg: rules?.melee || {}, renownBand: state.renownBand || null });

  // ⛔ CCODE-277 / ERIK — WHAT SCALES ARE IN PLAY, AND WHETHER THIS IS A CONTEST AT ALL.
  // "every encounter could have 1, some or all of the types of battle... 1 v army isn't a contest, but the
  // encounter scenario would drive the details."
  // ⚠️ THE SCENARIO DECIDES. `theatres` is authored on the encounter; an unauthored one derives a single
  // theatre from the headcount, so every existing encounter behaves exactly as it does today.
  const yourScale = partyPresent.length > 3 ? "unit" : partyPresent.length > 1 ? "party" : "individual";
  const openTheatres = theatresOf(def, { round: state.round || 1,
    allyCount: partyPresent.length, foeCount: 1 }).filter(t => t.open !== false);
  // ⛔ THE HEAVIEST OPEN THEATRE IS THE ONE THAT DECIDES. A duel inside a legion battle is still a legion
  // battle you are standing in — the duel is the part you PLAY, and the legion is the part that can kill
  // you regardless of how the duel goes.
  const heaviest = openTheatres.reduce((w, t) => (scaleRank(t.scale) > scaleRank(w?.scale || "individual") ? t : w), null);
  const over = heaviest ? overmatchOf(yourScale, heaviest.scale, { cfg: rules?.melee || {} }) : null;
  // ⚠️ WHAT THE CHARACTER IS HOLDING THAT COULD ANSWER IT — Erik's two, read from what they actually have
  // rather than assumed. `scaleAnswer` is unauthored on every craft today, so this finds nothing until
  // content says otherwise: reader before field, and the wall stays real in the meantime.
  const answer = over?.overmatched ? answersOvermatch(over, {
    powers: (character.abilities || []).map(a => content?.abilities?.[a.abilityId]).filter(Boolean),
    ground: state.preparedGround || [] }) : null;
  // ✅ ERIK RULED IT 2026-09-12: "3 or fewer combatants in your party means everyone acts and no one is folded." So a full-resolve
  // tier is NOT capped by commandSlots — it is the tier saying every ally takes a real turn, and §150's fold contributions simply
  // do not arise in a fight that small. ⛔ AND THE COUNT IS THE ALLIES, NOT THE ALLIES PLUS YOU: counting the player made a party of
  // three read as four combatants and folded one of them, which is the thing he was looking at when he ruled.
  // ⛑ SNG-588 — AND THIS EXPRESSION IS NOW `lineSplit`, SHARED WITH THE PANEL. It lived here alone while the panel
  // computed its own split from `lead.slots` and nothing else, so the picture and the fight disagreed about who
  // was folded: Erik's pips were inert and his "folded" party was never folded at all.
  const split = partyAll.length > 1
    // ⛔ CCODE-449 — THE COUNT IS THE ALLIES, as the ruling above says and this line did not: `partyPresent` includes the player, so a
    // party of three read as four here while the panel (which counts allies) said everyone acts. Now both count the same people.
    ? lineSplit(partyAll, { chosen: state.broughtForward || character?.partyForward || null, lead,   // CCODE-448: the Party tab's pick is the default
      presentCount: partyPresent.filter(a => a && !a.isPlayer && a.kind !== "player").length })
    : null;
  // ⛔ SPEC_party_contributions, SHAPE B. A folded ally does the thing their family is FOR, once a fight each,
  // and it is named — Erik: "being IN the party must be beneficial", and a warder in slot 5 contributed exactly
  // what a bystander did. `spent` is per fight, on the fight's own state, for the same reason knockouts are.
  const spent = state.foldSpent || {};
  const foldCan = (fam, act) => (split?.folded || []).find(a => a && !a.downed && a.present !== false
    && (a.contributions || []).includes(fam) && !spent[a.id]?.[act]) || null;
  // ⚑ KNOW — the read. It rides the EXISTING setup bonus ("you read them first"), so the contest's own receipt
  // names it and no new term enters the roll. Only on an action round, and only if you have no read of your own:
  // a knower hands you what you lacked, never stacks on what you already earned.
  const readBonus = Math.max(0, Number(sb?.melee?.foldedReadBonus ?? 0));
  const reader = (phase === "action" && !(Number(setupBonus) > 0) && readBonus > 0) ? foldCan("KNOW", "read") : null;
  const setupWithRead = reader ? readBonus : setupBonus;
  const r = battleRound({
    playerDecl, oppDecl: armFoe(oppDecl, oppSheet, sb),
    ground: groundNow,
    // ⚠️ THE FOLDED FIGHT WITHOUT BEING NARRATED. Erik: "you only have so much focus."
    folded: split ? split.folded : null,
    // one ally means "just you", and `chooseTarget` returns the lone-target case — byte-identical to before.
    allies: partyPresent.length > 1 ? partyPresent : null,
    protections: state.protections || null,
    // ⛔ CCODE-315 — THE CLASS TABLE, so a craft that requires a SELF has something to be answered by.
    // ⚠️ Passed rather than looked up inside the round: `battleRound` has no content handle, and giving it
    // one for this would be a bigger seam than the rule is worth.
    creatureClasses: content?.bestiary?.classes || null,
    // ⛔ CCODE-316 — WHO THE MENDING IS FOR. Erik: "the intent is to be able to heal anyone you want."
    healTarget: state.healTarget || null,
    // ⛔ DUEL_pell_vs_veth §C.5 — THE PLAYER SEAT CARRIED NO LEVEL AND NO SOAK. `scaling.perLevel × wielder.level`
    // was 0 for the player every time, and `defenderSheet.soak` read undefined — the PC's armour never soaked a blow
    // in a fight. Level and health come from the character; `soak` reads a field nothing writes yet (reader before
    // field — an armour writer lands on it the day one exists), so it is 0 today and byte-identical.
    playerSheet: { attributes: character.attributes || {}, subAttributes: character.subAttributes || {}, alignment: character.alignment || {}, skills: character.skills || {}, energy: before,
      // ✅ 2026-09-04 — and the armour the items author reaches the seat: `wornSoakLayers` (SNG-521’s `soakLayers[]`, best per type).
      level: Number(character.level) || 1, health: character.health, maxHealth: character.maxHealth,
      // R35: `skills` here is a MAP — name the sharpest craft for the tier term (§68)
      maxTier: Math.max(1, ...(character.abilities || []).map(a => Number(abilities?.[a?.abilityId]?.tier) || 1)),
      soak: Math.max(0, Number(character.soak) || 0, wornSoak(character)), soakLayers: (() => { const w = wornSoakLayers(character); return w.length ? w : undefined; })(),
      // ✅ Q3: what resists the FOE's read of you — the sharpest concealing (or obscure) craft you hold, 0 for none
      concealTier: Math.max(0, ...(character.abilities || []).map(a => abilities?.[a?.abilityId]).filter(ab => ab && (ab.obscure === true || (ab.functions || []).some(f => f === "conceal" || f === "deceive"))).map(ab => Number(ab.tier) || 1)) },
    // CCODE-35: `effects` must ride BOTH ways — into the round (they modify this roll) and back out onto the
    // encounter state (they persist). This hand-built state object is the seam where they would silently drop.
    // CCODE-35/38: `effects` and `pressure` must ride BOTH ways — into the round (they modify this roll / carry the
    // count) and back out onto the encounter state. This hand-built state object is the seam where they'd drop.
    oppSheet, state: { momentum: state.momentum || 0, round: state.round, playerEnergy: before, opponentEnergy: state.opponentEnergy ?? oppSheet.energy,
      // CCODE-51: health rides BOTH ways, like effects and pressure before it — the same seam, the fourth time.
      opponentHealth: state.opponentHealth ?? def.opponent?.health ?? null, effects: state.effects || [], pressure: state.pressure || { player: 0, opponent: 0 },
      // ⛔ CCODE-255 — THE FIFTH VALUE TO RIDE BOTH WAYS THROUGH THIS SEAM (effects, pressure, health, then
      // this). How well the foe read YOUR side is EARNED in the sense step and SPENT in the action step, so
      // it has to come back in on the very next call or the read it just made is forgotten before it is used.
      // ⚠️ `?? null` IS LOAD-BEARING: null means "no read has happened", which the round treats as PERFECT
      // knowledge — today's behaviour, and what keeps every non-adopting caller unchanged.
      foeReadTier: state.foeReadTier ?? null,
      // ✅ R35: the seal a kill left on the player outlives the encounter — it lives on the sheet and rides in here.
      ...(character.craftSealedUntilRest ? { playerSealed: true } : {}) }, rules, sb, steps, rng,
    phase, tickEffects, setupBonus: setupWithRead,
    // SNG-247: DERIVED here, never passed in. This wrapper has now silently eaten a forwarded option twice
    // (CCODE-35 `effects`, CCODE-45 `phase`) — a value the wrapper computes from what it already holds cannot be
    // dropped on the way in. `encounterKind(def)` is the same function the frame uses, so the exit rule and the
    // border colour can never disagree about what kind of thing you are in.
    kind: encounterKind(def) || "fight"
  });
  // CCODE-38: remember the foe's last verb so opponentPolicy's anti-repetition term has something to read —
  // without this write the "don't be a metronome" penalty never fires and the variety fix is inert.
  const senseOnly = phase === "sense" && sb?.turn?.senseMovesMomentum !== true; // CCODE-45: a sense is part of the turn, not a round of its own
  // CCODE-48 (Erik): a ROUND is a TURN, not a step. Sense never advanced it; now action/bonus only advance it on
  // the step that ENDS the turn (the same signal that ticks effects), so "round 3" means three turns, not six steps.
  // ✅ Q3: a foe hides from a player it has SEEN reading — the count rides on the fight's state.
  if (phase === "sense" && declaredSense(playerDecl, sb)) state = { ...state, playerReads: (Number(state.playerReads) || 0) + 1 };
  else if (phase === "sense" && isObscureDecl(playerDecl)) state = { ...state, playerHides: (Number(state.playerHides) || 0) + 1 };
  // ✅ Q3: the foe drinks what it carries, as you do — applied HERE, where its pools live, and the draught leaves its sheet.
  if (oppDecl?.itemMove?.mode === "drink" && r?.state) {
    const g = oppDecl.itemMove.restores || {};
    const eMax = Number(oppSheet?.maxEnergy || oppSheet?.energy) || Infinity, hMax = Number(oppSheet?.maxHealth || oppSheet?.health) || Infinity;
    if (g.energy) r.state.opponentEnergy = Math.min(eMax, (Number(r.state.opponentEnergy) || 0) + g.energy);
    if (g.health && r.state.opponentHealth != null && r.state.opponentHealth > 0) r.state.opponentHealth = Math.min(hMax, r.state.opponentHealth + g.health);
    const nm = oppDecl.itemMove.item?.name; let spent = false;
    const inv = (oppSheet?.inventory || []).map(it => (!spent && it && it.name === nm && (it.qty ?? 1) > 0) ? (spent = true, { ...it, qty: (it.qty ?? 1) - 1 }) : it);
    state = { ...state, opponentSheet: { ...oppSheet, inventory: inv } };
  }
  if (phase === "action" && state.foeMind?.holds) state = { ...state, foeMind: { ...state.foeMind, holds: false } };   // CCODE-814: what they chose was for this exchange; a bonus action is the policy's
  const s = { ...state, round: state.round + ((senseOnly || !tickEffects) ? 0 : 1), momentum: r.state.momentum, opponentEnergy: r.state.opponentEnergy, opponentHealth: r.state.opponentHealth ?? state.opponentHealth, effects: r.state.effects || [], pressure: r.state.pressure || { player: 0, opponent: 0 }, spent: r.state.spent || { player: false, opponent: false }, lastOppFn: oppDecl.function,
    // ⛔ CCODE-255: and back out, so the action step of this turn spends the read the sense step just earned.
    // ⛔ CCODE-277, SIXTH VALUE: `breakAt` — the pressure the foe breaks at — rode on battleRound's state and this
    // wrapper dropped it, so app.js:14514 fell back to the FLAT dial (2) and told the player two ticks would break
    // a foe the engine holds at ceil(level/2). Found by scripts/damage_sweep.mjs printing "?" for every fight.
    breakAt: r.state.breakAt ?? state.breakAt ?? null,
    foeReadTier: r.foeReadTier ?? state.foeReadTier ?? null,
    // ⛔ CCODE-277 — THE SCALES RIDE ON STATE, NOT ONLY ON THE RECEIPT. The panel renders from the ENCOUNTER
    // STATE; a value that exists only on the round's return is invisible to it, which is the seam that has
    // eaten a value five times in this file and would have eaten this one too — the banner would have been
    // written, correct, and blank.
    theatres: openTheatres.map(t => ({ scale: t.scale, who: t.who, why: t.why || null })),
    yourScale,
    ...(over?.overmatched ? { overmatch: { ...over, answer } } : { overmatch: null }),
    ...(over?.hard ? { outweighed: over } : { outweighed: null }) };
  // SNG-247 Tier 3 (Erik's per-kind weighting: "a puzzle's sense step is the whole game — insight IS the meter"):
  // on a sealed thing, WINNING THE READ buys a layer of understanding. That is what makes a puzzle play differently
  // from a fight on the same engine rather than being a reskin of it — and it keeps the hint ladder the authored
  // puzzles already carry, instead of replacing it with a second progress mechanic.
  const senseBoughtALayer = phase === "sense" && state.hintsRevealed != null && r.player?.margin > (r.opponent?.margin ?? 0);
  if (senseBoughtALayer) s.hintsRevealed = Math.min((def.hintTiers || []).length || Infinity, (state.hintsRevealed || 0) + 1);
  // ⛔ CCODE-277 — "NO ROLL WINS THIS" HAS TO BE TRUE, NOT A LABEL. Erik: "1 v army isn't a contest."
  // A banner saying so above a round that resolves normally would let a player beat an army by rolling
  // well, which is the thing he ruled out — and it is exactly how a warning becomes decoration.
  // ⚠️ SO AN UNANSWERED OVERMATCH FLOORS WHAT YOU LAND ON IT. Not zero: you can still hurt something, you
  // simply cannot BEAT it, and zeroing the number would read as a bug rather than as a wall.
  // ⛔ AND IT IS LIFTED THE MOMENT IT IS ANSWERED — a big enough power or prepared ground makes the fight a
  // fight again. That is the whole point: the answer is to change the situation, never to roll harder.
  if (over?.overmatched && answer && !answer.answered && r.damage?.side === "opponent") {
    const keep = Math.max(0, Number(rules?.melee?.overmatchedDamageKept ?? 0.15));
    const was = Number(r.damage.amount) || 0;
    r.damage = { ...r.damage, amount: Math.max(0, Math.round(was * keep)), overmatched: { was, kept: keep,
      why: over.why } };
  }
  const deltas = { health: 0, energy: r.state.playerEnergy - before }; // the player's own energy attrition (<= 0)
  const events = []; let ended = false, outcome = null;
  // ⛔ SHAPE B — WHAT THE FOLDED PARTY DID THIS ROUND, BY NAME. "A silent +3 is indistinguishable from nothing."
  const foldActs = [];
  const first = (n) => String(n || "they").split(" ")[0];
  const markSpent = (id, act) => { s.foldSpent = { ...(s.foldSpent || {}), [id]: { ...((s.foldSpent || {})[id] || {}), [act]: s.round } }; };
  if (reader) { markSpent(reader.id, "read"); foldActs.push({ act: "read", id: reader.id, by: reader.name, why: `${first(reader.name)} reads their next move — you have their measure` }); }
  // ⚑ PROTECT — a warder takes ONE blow aimed at you. ⚠️ A REASSIGNMENT, NOT A REDUCTION, and it runs on what
  // actually got through: the warder takes exactly the blow that would have hit you, so it cannot stack with your
  // own mitigation into immunity. Never over a declared guard that already caught it.
  if (r.damage && r.damage.side === "player" && !r.damage.onId && !r.damage.intercepted && (Number(r.damage.amount) || 0) > 0) {
    const warder = foldCan("PROTECT", "shield");
    if (warder) {
      markSpent(warder.id, "shield");
      r.damage = { ...r.damage, onId: warder.id, onName: warder.name,
        intercepted: { caughtBy: warder.name, onBehalfOf: "you", folded: true, why: `${first(warder.name)} stepped into it` } };
      foldActs.push({ act: "shield", id: warder.id, by: warder.name, why: `${first(warder.name)} takes the blow meant for you` });
    }
  }
  // ⚑ RESTORE — a mender stops ONE imposition before it takes hold. ⚠️ NOT "lasting harm becomes temporary" as
  // the spec's shape B reads: lasting harm is `inflicted`, and nothing writes `inflicted` onto anyone (H2). An
  // imposition DOES reach you (`applyRoundToCharacter`), and `refused` is the field that already stops it.
  if (r.imposed && !r.imposed.refused && r.imposed.side === "player" && !r.imposed.onId) {
    const mender = foldCan("RESTORE", "mend");
    if (mender) {
      markSpent(mender.id, "mend");
      r.imposed = { ...r.imposed, refused: `${first(mender.name)} mends it before it takes hold`, mendedBy: mender.name };
      foldActs.push({ act: "mend", id: mender.id, by: mender.name, why: `${first(mender.name)} mends it before it takes hold — ${r.imposed.name || String(r.imposed.condition || "it").replace(/_/g, " ")} never lands` });
    }
  }
  // ⛔ H3 — AND THE FOLD'S OWN KNOCKOUTS LAST THE FIGHT. `downEntity` marked a wrapper that the next round threw away.
  for (const d of (r.damage?.foldedLosses?.downed || [])) if (d?.id) s.allyDowned = { ...(s.allyDowned || {}), [d.id]: { why: "the melee", round: s.round } };
  for (const a of foldActs) events.push(`${a.why}.`);
  if (senseBoughtALayer && s.hintsRevealed > (state.hintsRevealed || 0)) events.push("A layer gives — you understand it better than you did.");
  // SNG-247 (AEVI-247-AUTHOR): a STATIC antagonist gets Aevi's degree VOICE — "a piece gives — you feel the thing
  // loosen toward you" rather than a foe's win/loss line. Her whole ruling for this kind is that a sealed thing
  // YIELDS to being understood and never fights, so the round has to say that in its own register. Wired here
  // rather than merged as content-with-no-reader: an authored voice nothing prints is the inert class again.
  if (r.opponent?.static) {
    const band = { crit_success: "crit", success: "success", partial: "partial", failure: "failure", crit_failure: "failure" }[r.opponent.degree];
    const line = sb?.staticAntagonist?.degreeVoice?.[band];
    if (line) events.push(line);
  }
  // SNG-247 Tier 2a: the ENDING is per-kind too. A standoff does not "break" and a chase does not "fall", and —
  // the part that matters mechanically — losing a standoff must not cost BLOOD. `outcomes.losingCostsHealth:
  // false` is the ruling that a contest of wills cannot hurt you; being pressed until someone draws is a MORPH
  // into a fight, a different mechanic entirely. Outcome CODES are unchanged so the XP map and every downstream
  // reader keep working; only the prose and the toll are kind-shaped.
  const kOut = ((sb?.kinds || {})[encounterKind(def) || "fight"] || {}).outcomes || {};
  const say = (t, fb) => (t ? String(t).replace(/\{them\}/g, def.opponent.name) : fb);
  if (r.resolved === "player") {
    s.status = "ended"; ended = true;
    // CCODE-51: a foe that is DOWN has fallen; one driven off by pressure while still standing has yielded. The old
    // line asked only "does this def have a yieldAt", so every contest reported "yields" — including one you won by
    // putting them down, which is why Erik could not find the kill.
    const hpLeft = s.opponentHealth;
    // ⚠️ 2026-09-05 — THIS READ THE ABSOLUTE `yieldAt` AND ONLY THAT, so an encounter that says its yield as
    // a scale-free RATIO reported "fell" every time: a formal bout under Marcher forms, fought to the death,
    // because the field it asked about was no longer the field that answers.
    const yAt = yieldThreshold(def, state);
    outcome = (hpLeft != null && hpLeft <= 0 && yAt <= 0) ? "opponent_fell"
      : (hpLeft != null && hpLeft <= 0) ? "opponent_yielded"
      : yAt > 0 ? "opponent_yielded" : "opponent_fell";
    events.push(say(outcome === "opponent_yielded" ? kOut.opponentYields : kOut.opponentBreaks,
      `You prevail — ${def.opponent.name} ${outcome === "opponent_yielded" ? "yields" : "breaks"}.`));
  }
  else if (r.resolved === "opponent") {
    s.status = "ended"; ended = true; outcome = "player_overcome";
    if (kOut.losingCostsHealth !== false) deltas.health -= (cfg.playerHealthPerHit ?? 4);
    events.push(say(kOut.playerOvercome, `${def.opponent.name} overwhelms you.`));
  }
  else if (r.resolved === "stalemate") { s.status = "ended"; ended = true; outcome = "stalemate"; events.push("Both of you are spent — it ends unresolved."); }
  else events.push(r.roundWinner === "player" ? "You press the advantage." : r.roundWinner === "opponent" ? "You give ground." : "Neither gains an inch.");
  // CCODE-39: running dry is a STATE the player must be told about — their crafts stopped answering, and yielding
  // (or an energy item) is now a CHOICE in front of them rather than an ending the engine imposed.
  // CCODE-51: a landed blow is EVENT-VISIBLE. A hit the player cannot see is the same failure as a modifier they
  // cannot see — "the strike didn't seem to land" was true, and also unreported when it did.
  if (r.damage) {
    const hpLeft = s.opponentHealth, of = def.opponent?.health;
    // ⛔ H1 — A BLOW AIMED AT AN ALLY LANDS ON THE ALLY. It came off YOUR health: every foe blow has side "player",
    // and the only branch here was `opponent` or you. MEASURED: 26 of 26 blows a foe aimed at Coil were taken from
    // the player, while the receipt printed "It lands on Coil, not you." The targeting (CCODE-250) chose who to hit
    // and the damage ignored the choice. ⚠️ `isPlayer` is a FLAG, never an id comparison (CCODE-261): a human party
    // member is a player too, and keeps today's handling here.
    const onAlly = r.damage.side === "player" && r.damage.onId
      ? (partyPresent.find(a => a && a.id === r.damage.onId && !a.isPlayer) || null) : null;
    if (r.damage.side === "opponent") events.push(`Your ${r.damage.by} LANDS — ${def.opponent.name} takes ${r.damage.amount}${of ? ` (${Math.max(0, hpLeft)}/${of} left)` : ""}.`);
    else if (onAlly) {
      // their harm accumulates for this fight, against the health their sheet has; at that line they go down
      const hp = Number(onAlly.sheet?.health) || 0;
      const total = (Number((s.allyHarm || {})[onAlly.id]) || 0) + (Number(r.damage.amount) || 0);
      s.allyHarm = { ...(s.allyHarm || {}), [onAlly.id]: total };
      events.push(`${def.opponent.name}'s ${r.damage.by} LANDS on ${onAlly.name} — ${r.damage.amount} taken${hp ? ` (${Math.max(0, hp - total)}/${hp} left)` : ""}.`);
      if (hp > 0 && total >= hp && !(s.allyDowned || {})[onAlly.id]) {
        s.allyDowned = { ...(s.allyDowned || {}), [onAlly.id]: { why: `${def.opponent.name}'s ${r.damage.by}`, round: s.round } };
        events.push(`${onAlly.name} goes down.`);
      }
    }
    else { deltas.health -= r.damage.amount; events.push(`${def.opponent.name}'s ${r.damage.by} LANDS on you — ${r.damage.amount} taken.`); }
    // ✅ R35: the death save is EVENT-VISIBLE either way it falls — a kill that reads as a big number is the
    // silent-arithmetic failure again, and a save that held has to say what the dice were falling back from.
    const ds = r.damage.deathSave;
    if (ds) {
      if (ds.kill && ds.on === "opponent") events.push(`THE THREAD IS CUT — ${def.opponent.name} simply stops.${ds.cost && ds.cost !== "standard" ? " It cost you everything you had left." : ""}`);
      else if (ds.kill && onAlly) {
        s.allyDowned = { ...(s.allyDowned || {}), [onAlly.id]: { why: "the thread is cut", round: s.round } };
        events.push(`${def.opponent.name}'s ${r.damage.by} — and ${onAlly.name}'s ${ds.saveOn} fails. ${onAlly.name} stops.`);
      }
      else if (ds.kill) events.push(`${def.opponent.name}'s ${r.damage.by} — and your ${ds.saveOn} fails you. You stop.`);
      else if (ds.on === "opponent") events.push(`${def.opponent.name}'s ${ds.saveOn} holds against the kill — the blow lands as a wound instead.`);
      else events.push(onAlly ? `${onAlly.name}'s ${ds.saveOn} holds against the kill — it lands as a wound instead.` : `Your ${ds.saveOn} holds against the kill — it lands as a wound instead.`);
    }
  }
  // ⛔ CCODE-237 (Aevi's §0) — A HEAL REACHES A SHEET. `battleRound` has computed `healing` since CCODE-207
  // and read the authored dice correctly the whole time — `dawn_surgery` rolls its 3d4 and reports 12 —
  // and NOTHING CONSUMED IT. `deltas.health` started at 0 and the heal never entered it, so 57 healing
  // crafts mended nobody. Exactly the shape of `imposed`, one file over, found the same way.
  //
  // ⚠️ THE SIGN IS THE POINT AND IT IS THE MIRROR OF THE DAMAGE BLOCK ABOVE: a heal on the PLAYER raises
  // `deltas.health`; a heal on the OPPONENT raises their pool. Getting that backwards would make every
  // mending craft a weapon, which is the one failure a healing branch must not have.
  summonOnRound(s, playerDecl, r, { character, rules, phase, events });   // §177: a landed summon craft calls its thing in
  if (r.healing && r.healing.amount > 0) {
    if (r.healing.side === "player") {
      deltas.health += r.healing.amount;
      events.push(`Your ${r.healing.by} MENDS — ${r.healing.amount} back.`);
    } else {
      const cap = def.opponent?.health ?? null;
      s.opponentHealth = cap == null ? (s.opponentHealth ?? 0) + r.healing.amount
        : Math.min(cap, (s.opponentHealth ?? cap) + r.healing.amount);
      events.push(`${def.opponent.name}'s ${r.healing.by} MENDS — ${r.healing.amount} back.`);
    }
  }
  if (r.degraded?.player) events.push("You are spent — your crafts will not answer. Steel and wit still will.");
  if (r.degraded?.opponent) events.push(`${def.opponent.name} is spent — swinging on will alone now.`);
  // CCODE-38: a PRESSURE event — the meter filled, so someone was driven back hard. Real attrition, not an ending.
  // SNG-247: what a tick COSTS and what it is CALLED are both per-kind content now — a chase takes your wind, a
  // standoff your composure, a fight your blood. The player's energy loss rides in deltas alongside the health.
  if (r.pressureEvent) {
    // The label is a per-side CLAUSE, not one phrase bent into two slots — "they open the gap" and "you lose
    // ground" are not the same sentence with the subject swapped. `{them}` interpolates the other side's name.
    const pl = r.pressureEvent.label || {};
    const say = (s, fallback) => (s ? String(s).replace(/\{them\}/g, def.opponent.name) : fallback);
    if (r.pressureEvent.side === "player") {
      deltas.health -= r.pressureEvent.healthLoss || 0;
      // ⛔ CCODE-875 (Erik's U53: "the card's words and energy match what a round really costs") — NOT THE ENERGY AGAIN. `battleRound` already
      // took the tick's energy off `playerEnergy`, and `deltas.energy` is that state minus `before`, so this line charged every tick twice:
      // a 3-energy move and one tick came to -19 (3 + 8 + 8). Health is not in the state and is still charged here, once.
      events.push(say(pl.player, `${def.opponent.name} drives you back hard — you give ground but you are still standing.`));
    } else {
      events.push(say(pl.opponent, `You drive ${def.opponent.name} back hard — they are shaken, but not done.`));
    }
  }
  s.log = [...(state.log || []), `r${state.round}${phase === "sense" ? ", the look" : ""}: ${playerDecl.noAct ? "you don't look" : playerDecl.function} vs ${oppDecl.function} → momentum ${Math.round(s.momentum)}${outcome ? " — " + outcome : ""}`].slice(-12);   // CCODE-806: skipping the look read as a round stood idle
  return { state: s, player: r.player, opponent: r.opponent, oppDecl, ended, outcome, deltas, events, roundWinner: r.roundWinner, effects: r.effects || [], landed: r.landed || [], pressure: r.pressure, pressureEvent: r.pressureEvent, spent: r.spent, degraded: r.degraded, setupBonus: r.setupBonus, bonusEarned: r.bonusEarned, senseTier: r.senseTier, senseResist: r.senseResist, damage: r.damage,
    // ✅ R35: the death save and the seal it may have left on the player — the ninth and tenth things this seam carries.
    deathSave: r.deathSave || null, sealed: r.state?.playerSealed === true, ground: r.ground || null,
    // ⛔ CCODE-228 — THE FIFTH THROUGH EIGHTH THING THIS SEAM HAS EATEN. The comment above this wrapper already
    // names `effects`, `pressure`, `phase` and `health` as values it silently dropped. `imposed`, `inflicted`,
    // `opened` and `deniedAct` were the next four: `battleRound` computes an imposition on EVERY round, and
    // because this hand-built return did not list it, Aevi's 14 imposing crafts landed on nobody and
    // `character.conditions` was never written by anything, anywhere.
    // ⚠️ THE LIST IS NOT THE FIX — a hand-kept list is what failed eight times. The fix is the gate below it
    // in smoke.mjs, which DERIVES the key set from what `battleRound` actually returns and fails on any key
    // this wrapper drops. A ninth omission now goes red instead of shipping green.
    imposed: r.imposed, inflicted: r.inflicted, opened: r.opened, deniedAct: r.deniedAct,
    ...(foldActs.length ? { foldActs } : {}),   // SHAPE B: what the folded party did, by name
    // ⚠️ AND TWO MORE THE DERIVED GATE FOUND THAT I DID NOT KNOW ABOUT: the contested sense slot's
    // `senseGap` and `senseBonus` (CCODE-211/213) were dropped here too. Ten values, not eight — which is
    // the argument for deriving the expectation instead of extending a list by hand each time.
    senseGap: r.senseGap, senseBonus: r.senseBonus,
    // ⚠️ AND THE ELEVENTH. `foeReadTier` (CCODE-255) is how well the foe read YOUR side, and it is the one
    // value here that must also RIDE FORWARD onto state — it is earned in the sense step and spent in the
    // action step of the same turn, so a wrapper that merely reports it has still dropped it.
    foeReadTier: r.foeReadTier,
    // ✅ 2026-09-11: the foe's read and yours, as setups — computed by the round, spent by the action step, and until now
    // dropped here, so no receipt and no harness could see what the foe's read bought it.
    foeSetup: r.foeSetup ?? null, playerSetup: r.playerSetup ?? null,
    // ⛔ THE UI OWES THE PICKING AND THE ENGINE OWES A STABLE ANSWER TO "who is forward". Erik: "this needs
    // to be a UI pick." Without this on the receipt there is nothing for that control to bind to.
    // ⛔ THE SCALES ON THE RECEIPT, so the UI can say what this actually is before the player commits.
    ...(openTheatres.length ? { theatres: openTheatres.map(t => ({ scale: t.scale, who: t.who, why: t.why || null })),
      yourScale, ...(over?.overmatched ? { overmatch: { ...over, answer } } : over?.hard ? { outweighed: over } : {}) } : {}),
    ...(split ? { party: { forward: split.forward.map(a => ({ id: a.id, name: a.name })),
      folded: split.folded.map(a => ({ id: a.id, name: a.name })),
      withdrawn: split.withdrawn.map(a => ({ id: a.id, name: a.name, manner: a.withdrawal?.manner || null })),
      slots: lead.slots, capped: lead.capped, why: split.why } } : {}),
    // ⚠️ AND THE CCODE-228 GATE CAUGHT THESE TWO ON ITS FIRST OUTING — `unsettled` and `cooled` are the
    // provoke/soothe results, added minutes earlier, and the wrapper dropped them exactly the way it has
    // dropped ten values before. The derived gate went red the same run. That is the whole argument for
    // deriving it rather than maintaining this list by hand.
    unsettled: r.unsettled, cooled: r.cooled,
    healing: r.healing };
}

/** Player incapacitation check (app calls after applying deltas). */
export function checkIncapacitation(character) {
  // ⛔ CCODE-208 / SNG-500 §2: health is not the only road down. A craft may IMPOSE unconsciousness
  // (`craftmechanics.resolveImposition`), and a check that only reads health would let someone Keening put
  // on the floor keep taking turns — the state existing is not the same as the state being consulted.
  // ⚠️ IMPOSED, NEVER FATAL. A craft can put you here; what happens to you here is the incapacitation
  // table's call, weighed against the aggressor's kind. See §40.
  if (character?.health <= 0) return "incapacitated";
  const c = String(character?.condition || "").toLowerCase();
  if (c === "unconscious" || c === "incapacitated") return "incapacitated";
  return null;
}

// ---------- challenge ----------

/** ⛔ CCODE-898 (Aevi's P127) — WHAT LOSING THIS BEAT COSTS, from the same sum `challengeStage` charges, so the panel can say it. null for no stage. Pure. */
export function beatCost(def, state, rules) {
  const stage = def?.stages?.[state?.stageIndex ?? 0]; if (!stage) return null;
  const c = { ...(rules?.encounters?.challenge?.defaultFailureCost || {}), ...(stage.failureCost || {}) };
  return { health: c.health || 0, energy: c.energy || 0, hours: c.hours || 0 };
}
export function challengeStage(state, def, resolution, rules, opts = {}) {
  const cfg = rules.encounters?.challenge || {};
  const stage = def.stages[state.stageIndex];
  const s = { ...state, round: state.round + 1 };
  const deltas = { health: 0, energy: 0 };
  const events = [];
  let ended = false, outcome = null, hours = 0;

  if (opts.abandon) {
    s.status = "ended"; ended = true; outcome = "abandoned";
    events.push("You back off the attempt.");
  } else {
    const cost = { ...(cfg.defaultFailureCost || {}), ...(stage?.failureCost || {}) };
    const applyCost = (mult = 1) => {
      deltas.health -= (cost.health || 0) * mult;
      deltas.energy -= (cost.energy || 0) * mult;
      hours += (cost.hours || 0) * mult;
    };
    if (["crit_success", "success"].includes(resolution.degree)) {
      s.stagesDone = [...state.stagesDone, stage.name];
      s.stageIndex = state.stageIndex + 1;
      events.push(`Stage clear: ${stage.name}.`);
    } else if (resolution.degree === "partial") {
      applyCost(1);
      s.stagesDone = [...state.stagesDone, stage.name];
      s.stageIndex = state.stageIndex + 1;
      events.push(`Stage clear at a cost: ${stage.name}.`);
    } else {
      applyCost(resolution.degree === "crit_failure" ? (cfg.critFailureMultiplier ?? 2) : 1);
      events.push(`Stage holds you back: ${stage.name} — it costs you, but you can try again.`);
    }
    if (s.stageIndex >= def.stages.length) {
      s.status = "ended"; ended = true; outcome = "completed";
      events.push("The way is beaten.");
    }
  }
  s.log = [...state.log, `r${state.round}: ${resolution?.degree ?? "abandon"} @ ${stage?.name ?? "-"} → ${events.join(" ")}`].slice(-12);
  return { state: s, deltas, events, ended, outcome, hours };
}

// ---------- puzzle ----------

/** Hints unlock through the sense filter: attunement tier gates how much you're told. */
export function puzzleHints(def, senseTier) {
  return (def.hintTiers || []).slice(0, Math.max(0, Math.min(senseTier, (def.hintTiers || []).length)));
}

/** A codex-known topic can open a solution path (reduced difficulty choice). */
export function puzzleUnlocks(def, character) {
  const topics = character.codex?.topics || {};
  return (def.codexUnlocks || []).filter(u => topics[u.topic]);
}

export function puzzleAttempt(state, def, resolution, rules, opts = {}) {
  const cfg = rules.encounters?.puzzle || {};
  const s = { ...state, round: state.round + 1, attempts: state.attempts + 1 };
  const deltas = { health: 0, energy: -(cfg.attemptEnergy ?? 4) };
  const events = [];
  let ended = false, outcome = null;
  const hours = cfg.attemptHours ?? 1;

  if (opts.walkAway) {
    s.status = "ended"; ended = true; outcome = "walked_away"; s.attempts = state.attempts;
    events.push("You leave it unsolved — for now.");
  } else if (["crit_success", "success"].includes(resolution.degree)) {
    s.status = "ended"; s.solved = true; ended = true; outcome = "solved";
    events.push("It gives — the mechanism yields its answer.");
  } else if (resolution.degree === "partial") {
    s.hintsRevealed = Math.min((def.hintTiers || []).length, state.hintsRevealed + 1);
    events.push("Not solved — but you understand it better now.");
  } else {
    events.push("The attempt teaches you only what doesn't work.");
  }
  s.log = [...state.log, `r${state.round}: ${resolution?.degree ?? "walk"} (attempt ${s.attempts}) → ${events.join(" ")}`].slice(-12);
  return { state: s, deltas, events, ended, outcome, hours: opts.walkAway ? 0 : hours };
}

// ---------- GM integration ----------

/** Receipt block the GM narrates from — both sides' state, never editable by it. */
export function encounterReceiptForGM(state, def, resolution, roundResult) {
  const head = `ENCOUNTER — ${def.name} (${state.type}), round ${state.round}${state.status === "ended" ? " — ENDED: " + (roundResult?.outcome || "") : ""}`;
  let sides = "";
  // CCODE-53 (Erik: "this is a sealed door right? not a stranger with feet"). THIS LINE was the cause. It handed
  // the GM `Opponent: The Sealed Door — 5/5 hits. Opponent style: …` — a combatant with a hit track and a fighting
  // style — so the GM narrated a person: planted feet, a warding stance, a half-step back, "the two of you stand
  // in the cold mud." It did exactly what it was told. The receipt is per-KIND now, and for an unopposed thing it
  // opens by saying what the thing is NOT, because that is the instruction the GM was missing.
  const kind = encounterKind(def) || "fight";
  if (state.type === "duel" || state.mode === "skill_battle") {
    const who = def.opponent?.name || def.name || "it";
    const hp = state.opponentHealth != null && def.opponent?.health
      ? ` — ${Math.max(0, state.opponentHealth)}/${def.opponent.health}` : "";
    if (kind === "puzzle") {
      sides = `THE SEALED THING: ${who}${hp} of its resistance left. Understanding gained: ${state.hintsRevealed ?? 0} of ${(def.hintTiers || []).length} layers.
IT IS NOT A PERSON. It has no stance, no footing, no face, no intent, and it does not attack — it RESISTS, the same way, every time. Narrate the character working it: what they try, what the thing gives, what it withholds. Never give it a body, a gaze, or a reaction to being looked at.`;
    } else if (kind === "chase") {
      sides = `THE PURSUIT: ${who}${hp} of their wind left. This is GROUND and BREATH, not blades — narrate distance, footing, lungs, the route. Nobody is trading blows.`;
    } else if (kind === "standoff") {
      sides = `THE STANDOFF: ${who}${hp} of their certainty left. This is a contest of WILL — narrate what is said, what is held back, what shifts behind the eyes. NOBODY IS HURT: no weapon lands and no blood is drawn unless this becomes a fight.`;
    } else {
      sides = `Opponent: ${who}${hp} hits${state.tactic ? `, current tactic: ${state.tactic}` : ""}. Opponent style: ${(def.opponent?.tacticTags || []).join(", ")}.`;
    }
  }
  // CCODE-53: the CLASSIC-path lines only fire when the kind-shaped receipt above did NOT produce one. Otherwise a
  // puzzle on the contest engine had its "it is not a person" instruction silently overwritten by the old attempts
  // line — which is this same bug, one layer deeper, and is why the first fix didn't take.
  if (!sides && state.type === "challenge") sides = `Progress: ${state.stagesDone.length}/${def.stages.length} stages (next: ${def.stages[state.stageIndex]?.name || "done"}).`;
  if (!sides && state.type === "puzzle") sides = `Attempts: ${state.attempts}. Understanding gained: ${state.hintsRevealed} of ${(def.hintTiers || []).length} layers.`;
  // ⛔ AEVI F338 (P127's leftover): the storyteller wasn't told who is being chased, and the one chasing was told "you get away clean"
  if (kind === "chase") { const dir = chaseDirection(def), them = def.opponent?.name || "them";
    sides = [sides, dir === "pursuing" ? `WHO RUNS: ${them} is running, and the character is chasing. Winning is closing the gap; losing is losing ${them === "them" ? "them" : "sight of them"}.`
      : dir === "fleeing" ? `WHO RUNS: the character is running, and ${them === "them" ? "it is" : `${them} is`} chasing them. Winning is getting clear; losing is being caught.`
      : "WHO RUNS: not settled. Say it plainly in the first line: who is running, and who is chasing."].filter(Boolean).join("\n");
    // ⛔ AEVI P140 (F350): told "Progress: 2/3 stages", the telling sent the boar round the bend and moved on. While a stage is left, the one chasing is still there
    if (state.status !== "ended" && state.type === "challenge" && (state.stagesDone?.length ?? 0) < (def.stages?.length ?? 0)) sides += dir === "pursuing"
      ? `\nNOT OVER: ${them} is still ahead of the character when this telling ends, and every choice is a way to keep after them, cut them off, or let them go. If your telling ends it, send encounterOps op "over" ("won": false if ${them === "them" ? "they get" : `${them} gets`} clean away).`
      : `\nNOT OVER: ${them === "them" ? "whatever is chasing them" : them} is still after the character when this telling ends, and every choice is a way to run, hide or turn. If your telling ends it (it gives up, is shaken off, is stopped), send encounterOps op "over".`; }
  const events = roundResult?.events?.length ? `This round: ${roundResult.events.join(" ")}` : "";
  // SNG-230 §6b/§7a: a FINISHER attempt — narrate the one-beat COLLAPSE, or the botched finisher MORPH (it
  // hardens; the thing knows you tried). The mechanical state already moved; this only shapes the narration.
  const fin = resolution?.collapse;
  const finLine = !fin ? "" : fin.result === "collapse"
    ? `\nFINISHER LANDED: ${fin.craft || "a decisive craft"} ended this in ONE beat — narrate a single decisive ${fin.mode === "escape" ? "escape (you slip away clean)" : fin.mode === "solve" ? "solving stroke (it opens at once)" : "finishing stroke, fast and hard"}.`
    : fin.result === "warded" // §7b: a ward FORBADE the instant-end — the strike landed but the one-beat kill was structurally off the table
    ? `\nFINISHER WARDED: ${fin.craft || "the finisher"} struck true, but ${fin.ward || "a ward"} FORBADE the instant-end — the one-beat kill simply did not happen (it is not that it resisted; it could not apply). It may have done ordinary harm, but you must beat it down the hard way.`
    : `\nFINISHER WHIFFED: ${fin.craft || "the finisher"} tried to END this and MISSED — narrate the encounter HARDENING (it knows you tried to finish it; you're exposed${fin.result === "morph_bad" ? ", badly — a dangerous opening left wide" : ""}). It is NOT over.`;
  // §7c: the player's KIT VOIDED the challenge's premise — it was never their obstacle. A narrated walk-around.
  const tv = resolution?.trivialize;
  const tvLine = !tv ? "" : `\nPREMISE VOIDED: ${tv.craft || "the character's kit"} makes ${tv.premise ? `"${tv.premise}"` : "this obstacle"} a non-issue — narrate a ${tv.mode === "opposed" ? "decisive bypass earned against real resistance" : "frictionless walk-around (their kit makes nothing of it)"}, then it is done. Do NOT grind the stages.`;
  // ⛔ SNG-661 §3.2 — THE FOLK REMEDY, AND ONLY ONCE THE CHARACTER HAS IT. The tale is TRUE: acting on it
  // ends, avoids or turns the thing as the rule says. ⚠️ The GM is told the rule is REAL, because a narrator
  // handed a piece of folklore with no standing will treat it as colour and narrate it failing.
  const sr = (def?.storyRule && state?.storyRuleKnown)
    ? `\nTHE TALE ABOUT THIS THING, WHICH THE CHARACTER KNOWS AND WHICH IS TRUE: ${def.storyRule}\nIf they act on it, IT WORKS — the thing is ended, avoided or turned as the tale says, and you narrate that rather than a fight they have to win. If they do not think of it, do not do it for them.`
    : "";
  return `${head}\n${sides}\n${events}${finLine}${tvLine}${sr}\nNarrate this receipt exactly — do not move health, stages, or hints yourself. Offer choices that fit the encounter (attack/press/defend, flee/yield/abandon where sensible, ability and item uses).`;
}

/** GM encounter ops: narrative-flavor only, clamped. */
export function sanitizeEncounterOps(ops, def, state) {
  const out = [];
  for (const o of (Array.isArray(ops) ? ops : []).slice(0, 2)) {
    if (o?.op === "complication" && o.text && !state?.complicationUsed) {
      out.push({ op: "complication", text: smartClamp(String(o.text), 160) }); // SNG-152
      continue;
    }
    // ⛔ AEVI P140 (F350): the telling ended the chase; the engine closes it, with no further roll. Won unless it says the character lost it
    if (o?.op === "over" && def?.type === "challenge" && encounterKind(def) === "chase" && state?.status !== "ended") { out.push({ op: "over", won: o.won !== false }); continue; }
    if (o?.op === "tactic" && o.tag && def?.opponent) {
      const tag = String(o.tag).slice(0, 40);
      if ((def.opponent.tacticTags || []).includes(tag) || (def.opponent.tacticTags || []).length === 0) {
        out.push({ op: "tactic", tag });
      }
    }
  }
  return out;
}

export function applyEncounterOps(state, ops) {
  for (const o of ops) {
    if (o.op === "tactic") state.tactic = o.tag;
    if (o.op === "complication") { state.complication = o.text; state.complicationUsed = true; }
  }
  return state;
}

/** GM-invented duel (rule 18 amended): engine-clamped stat block, duels only. */
/** When a foe the storyteller brought gives in, as a share of the health they came with: what it says, 0 to 0.9; a fight to the death, or "yieldAt": 0, is fought to the end; else a quarter, as the authored duels do. Pure. */
function yieldShare(raw) {
  const o = raw.opponent || {}; if (o.yieldAtFraction != null && Number.isFinite(Number(o.yieldAtFraction))) return Math.max(0, Math.min(0.9, Number(o.yieldAtFraction)));
  return raw.lethal || o.yieldAt === 0 ? 0 : 0.25;
}
/** An offer made before CCODE-1146 and still standing in a save, brought to the same scale. Pure. */
export function onLiveScale(def) {
  if (def?.type !== "duel" || !/^(?:gm|re)-/.test(String(def.id || "")) || !(Number(def.opponent?.health) <= 8) || def.opponent.opponentHealthOverride != null) return def;
  const { health, yieldAt, ...rest } = def.opponent; return { ...def, opponent: { ...rest, yieldAtFraction: rest.yieldAtFraction ?? yieldShare(def) } };
}
export function sanitizeNewEncounter(raw) {
  if (!raw || raw.type !== "duel" || !raw.name || !raw.opponent?.name) return null;
  const o = raw.opponent;
  return { schemaVersion: 1, id: "gm-" + String(raw.id || raw.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 30),
    type: "duel", name: String(raw.name).slice(0, 60), setup: smartClamp(String(raw.setup || ""), 400), // SNG-152: GM-invented setup is MODEL prose (pack-authored setups never pass here)
    // ⛔ CCODE-262 — `flavor` WAS DROPPED HERE AND THAT MADE ONE WHOLE FRAME UNREACHABLE. A duel's FLAVOR is
    // what decides its kind (`encounterKind`: blades → fight, ground → chase, resolve → standoff), and this
    // constructor never carried it — so every GM-minted encounter was a `fight` by omission.
    // ⚠️ THE STANDOFF FRAME HAS A TITLE, A WIN CONDITION, A METER LABEL AND AN EXIT RULE IN `collapseMode`,
    // AND NOTHING IN THE GAME COULD EVER PRODUCE ONE. `chase` is minted by `chaseFromFight`, so it survived
    // this gap by having a second door; `standoff` had only this one, and it was closed.
    // ⛔ WHITELISTED, NEVER PASSED THROUGH. An unknown flavor from model output would silently become a kind
    // with no exit rule, which is worse than being a fight.
    ...(["standoff", "chase"].includes(String(raw.flavor || "")) ? { flavor: String(raw.flavor) } : {}),
    lethal: !!raw.lethal,
    // CCODE-1147 (Aevi's Q68, N): what they came to do decides what going down means. An assassin is only ever the one the world sent, so that is not a word the storyteller can use
    ...(["duelist", "raider", "beast"].includes(String(raw.aggressorKind || "")) ? { aggressorKind: String(raw.aggressorKind) } : {}),
    // ⛔ SNG-598: THIS FIGHT IS THE STRIKE ON THE PLAYER — only ever `true`, never a string a prompt can bend.
    ...(raw.strike === true ? { strike: true } : {}),
    // ⛔ CCODE-1146 (Aevi's Q67, E): NO HEALTH OF ITS OWN. This gave every foe the storyteller started a fight with 2 to 8, the scale retired on 09-05, and the sheet took it over the level's. All ten such fights in the
    // saves were one exchange, won, at no cost. The threat says how much they can take, as for everybody else, and they yield at a share of it.
    opponent: { name: String(o.name).slice(0, 60),
      threat: Math.max(10, o.threat | 0 || 35), yieldAtFraction: yieldShare(raw),   // SNG-249: no 70 ceiling
      fleeDifficulty: Math.max(0, Math.min(30, o.fleeDifficulty | 0 || 15)),
      tacticTags: (Array.isArray(o.tacticTags) ? o.tacticTags : []).slice(0, 4).map(t => String(t).slice(0, 30)),
      // SNG-098: optional AUTHORED skill sheet — a set-piece opponent can carry real, tradition-specific
      // skills; absent, the engine synthesizes a modest sheet from threat + tacticTags. Clamped.
      ...(Array.isArray(o.skills) && o.skills.length ? { skills: o.skills.slice(0, 5).map(s => ({
        function: String(s.function || "strike").slice(0, 20), name: String(s.name || s.function || "a skill").slice(0, 40),
        tier: Math.max(1, Math.min(5, s.tier | 0 || 1)), attribute: String(s.attribute || "practical").slice(0, 12) })) } : {}) } };
}

/** ⛔ SNG-586 (Erik, in play) — "I can choose to face a creature… but the narrative didn't say anything
 *  about it. I would hope that the narration actually indicates something before i go into battle — or — at
 *  least says i get ambushed or something… this looks like it's just an option — oh hey, do you want to
 *  fight this thing that you have 30% chance of beating? Uh, no."
 *
 *  ⚑ HIS OWN SAVE IS THE EVIDENCE, and it is exact. The turn's `narration` is 300 words about the Null
 *  Stone, Cy, Vessin, Kael and Veln Ashpause — not one word about a Churn-Revel. The GM's four choices are
 *  all about the stone. And the engine PREPENDED `⚔ Face A Churn-Revel` above all of them.
 *
 *  ⛔ THE INTRODUCTION EXISTED AND WAS SHOWN ONLY TO PEOPLE WHO HAD ALREADY SAID YES. The same turn's
 *  `newEncounter.setup` reads: "The Hub crossing's steady order fractures — a sudden carnival of deliberate
 *  chaos erupts from one of the waygate arches…" ⚠️ `def.setup` has exactly two readers: the GM's prompt,
 *  and `beginEncounter`, which feeds it back to the model AFTER the player commits. So the arrival was
 *  written, stored, and withheld until it no longer mattered.
 *
 *  ⛑ AND CCODE-19'S FIX ASSUMED THE OPPOSITE CASE. Its comment says "the duel it just narrated never
 *  begins" — it was built for a GM that narrates the fight and forgets the choice, and it fires identically
 *  for a GM that emits the def and narrates something else. One of those needs a button; the other needs a
 *  paragraph, and it was getting the button.
 *
 *  ⚠️ PURE, AND IT INVENTS NO PROSE. The arrival it returns is the GM's OWN `setup` from the same turn —
 *  restoring a paragraph the engine dropped, not writing one. If there is no setup and no mention, there is
 *  nothing honest to say and `offer` is false: a fight the fiction never introduced is not offered at all.
 *
 *  @returns {{mentioned: boolean, arrival: string|null, offer: boolean, why: string}}
 */
export function encounterArrival(narration, def) {
  const text = String(narration || "");
  const raw = String(def?.opponent?.name || def?.name || "").trim();
  // ⚠️ A GENERIC NAME IS NOT A NAME. "your opponent" appears in prose constantly and matching on it would
  // report every turn as already-introduced — the false-positive direction, which silently keeps the bug.
  const GENERIC = /^(your |the |a |an )?(opponent|foe|enemy|encounter|challenger|attacker|stranger)$/i;
  const name = GENERIC.test(raw) ? "" : raw.replace(/^(a|an|the)\s+/i, "").trim();

  // whole-word, case-insensitive, and NEVER a substring: "Revel" must not match "revelation".
  const saysIt = (needle) => {
    const n = String(needle || "").toLowerCase();
    if (n.length < 4) return false;
    const hay = text.toLowerCase();
    const WORDY = /[a-z0-9]/;
    for (let i = hay.indexOf(n); i !== -1; i = hay.indexOf(n, i + 1)) {
      const before = i === 0 || !WORDY.test(hay[i - 1]);
      const after = i + n.length >= hay.length || !WORDY.test(hay[i + n.length]);
      if (before && after) return true;
    }
    return false;
  };
  // the full name first, then any single distinctive word of it — "A Churn-Revel" → "Churn-Revel".
  const mentioned = !!name && (saysIt(name) || name.split(/\s+/).filter(w => w.length >= 5).some(saysIt));

  const setup = String(def?.setup || "").trim();
  if (mentioned) return { mentioned: true, arrival: null, offer: true, why: "the narration already names it" };
  if (setup) return { mentioned: false, arrival: setup, offer: true, why: "the GM wrote an arrival and the engine had dropped it" };
  return { mentioned: false, arrival: null, offer: false, why: "nothing introduced it, so there is nothing to accept" };
}

/** SNG-322 — THE BAND DECIDES, NOT A HAND-SET FLAG. Aevi's threat ladder (`rules.threat`) carries `lethal`
 *  and `warn` per band, and it was authored onto 62 encounters — while nothing in the engine read
 *  `rules.threat` at all, so `def.lethal` was still hand-set on exactly 2 defs. That is CCODE-52's whole
 *  point and it was the sixth writer/reader miss of the week.
 *
 *  ⚠️ `def.threat` IS A BAND ID (a string), NOT `def.opponent.threat` (a 10–70 difficulty number). Two
 *  different things share the word; this reads only the band ladder and never the number.
 *
 *  ⛔ AND THE BAND DOES NOT SAY WHETHER YOU CAN DIE. Aevi's own guard, kept here because it is the thing a
 *  reader will get wrong: you can die in ANY band. The band says how likely you are to LOSE; `aggressorKind`
 *  says what happens when you do. A `trivial` assassin will still finish you. */
export function threatBandOf(def, rules = {}) {
  const id = typeof def?.threat === "string" ? def.threat : null;
  if (!id) return null;
  return (rules?.threat?.bands || []).find(b => b?.id === id) || null;
}

/** Is this encounter one the player must be WARNED about and allowed to decline?
 *  `def.lethal` still wins when set — an author may always mark a specific thing — but the band is what
 *  decides it at scale. */
export function isLethalEncounter(def, rules = {}) {
  if (def?.lethal === true) return true;
  const band = threatBandOf(def, rules);
  return !!(band && (band.lethal === true || band.warn === true));
}

/** SNG-002b (ratified): a lethal encounter is always OFFERED, never imposed.
 *  Clamps a GM choice list: any choice starting a lethal encounter is marked,
 *  never trivial, and a guaranteed decline choice is appended if missing. */
export function lethalOfferClamp(choices, catalog = {}, rules = {}) {
  const out = [...(choices || [])];
  let lethalOffered = false;
  for (const c of out) {
    const def = c?.encounterId ? catalog[c.encounterId] : null;
    if (def && isLethalEncounter(def, rules)) {
      lethalOffered = true;
      c.trivial = false; // entry must be an explicit, informed choice
      // ⚠️ THE WARNING IS ABOUT ODDS, NOT ABOUT DEATH — Aevi's line, and the band names carry it. Saying
      // "lethal stakes" on `grave` while `fair` says nothing implies the even match cannot kill you, which
      // is false and is exactly the misreading her rewrite was for. So the label names the BAND.
      const band = threatBandOf(def, rules);
      const say = band?.name ? band.name.toLowerCase() : "lethal stakes";
      if (!/lethal|deadly|kill|weaker|even match|stronger|beyond/i.test(c.label || "")) c.label = `⚠ ${c.label} (${say})`;
    }
  }
  const hasDecline = out.some(c => !c.encounterId && /decline|refuse|back away|walk away|leave|avoid/i.test(c.label || ""));
  if (lethalOffered && !hasDecline) {
    out.push({ label: "Decline — back away from this", attribute: "practical", subAttribute: "wits", axes: {}, difficulty: 0, intentTags: ["careful", "retreat"], trivial: true });
  }
  return out;
}
