// encounterFrame.js — SNG-230 Phase 1: the ENCOUNTER FRAME model (the shape contract).
//
// Erik: "Make encounters OBVIOUS. If a fight, a chase, a puzzle — anything with structured movement — the game
// makes it obvious. Once you hit an encounter you either FLEE it, DEFEAT it, or FAIL it."
//
// This is the PURE model behind that grammar. Given an encounter (its def + live state, and optionally the
// source table entry), it produces the KIND-THEMED frame descriptor the UI renders: the title, the stated WIN
// CONDITION, the meter's meaning, and the THREE EXITS (defeat / flee / fail) — each with what it MEANS and, where
// the player can choose it, the engine action the UI wires it to. One frame, themed by KIND; the three exits are
// ALWAYS described (the grammar is the point — §Guard).
//
// It is the CONTRACT both the render (Erik's visual — a full takeover like skill_battle, or a compact banner)
// and the content (Aevi's per-kind copy + new PUZZLE/STANDOFF kinds) build against. Pure over its inputs — no
// DOM, no globals, no engine calls. The UI reads the descriptor and wires each exit's `action` to the EXISTING
// encounter round path ([data-encact]: stage/attempt → defeat; abandon/walkAway → flee; yield → fail).
//
// The FIGHT kind (a duel in mode:"skill_battle") is ALREADY framed by renderSkillBattle — the reference the spec
// says to GENERALIZE, not re-tune. frameModel describes fight too (so §6 chaining has one grammar), but the fight
// keeps its own richer panel; this model drives the kinds that had NO frame (chase / hazard / puzzle).
//
// SPEC CORRECTIONS baked in (verified against the code, 2026-07-24): the staged builder is
// `synthesizeChallengeDef` (there is no `buildStagedDef`); challenge state is {stageIndex, stagesDone[]}; the
// perilous-triage constant is random_encounters.PERILOUS.

// One frame, themed per KIND. Aevi owns the richer COPY (titles / verbs / meter labels) and the new kinds; this
// default set makes the frame legible before she authors per-kind framing. `win` is the stated win-condition —
// "what resolving it MEANS" (§2.2), never a mystery.
export const FRAME_KINDS = {
  // ⚠️ "THE THING" AND "IT", OF A NAMED PERSON. Erik hit this on the CONTENT copy (2026-09-25) and Aevi
  // corrected hers the same day; this is the fallback that shows when content is absent, and it had the same
  // fault one layer down. ⛑ It also names both real exits now, which the old line did not: the break counter
  // (R34b — driven back N times) and putting them down. Content still overrides it.
  fight:    { icon: "⚔", title: "A Hostile Meeting", win: "Drive them back until they break — or bring them down.", meterLabel: "Momentum" },
  chase:    { icon: "🏃", title: "The Chase",   win: "Catch them — or shake free and get away.",       meterLabel: "Ground gained" },
  hazard:   { icon: "⚠", title: "Hard Ground",       win: "Cross it — reach the far side.",                  meterLabel: "Progress across" },
  puzzle:   { icon: "🧩", title: "The Sealed Thing", win: "Solve it — find the way through.",           meterLabel: "Insight" },
  standoff: { icon: "🗣", title: "A Standoff",  win: "Win the exchange — bend their resolve.",          meterLabel: "Their resolve" },
};

// THE FRAME IS A LEGIBILITY LAYER, NOT A CLOSED MINI-GAME (Erik, 2026-07-24). The bounded thing and its three
// exits are surfaced for CLARITY — but the real interaction stays what it always was: the GM offers options AND
// the player can describe ANY move in the freefield, which is resolved AGAINST the current stage (a freeform
// action runs through the same round path as the exit buttons — the buttons are just shortcuts) and the GM
// narrates the outcome and the next step. This cue rides on every frame so that never reads as buttons-only.
export const FRAME_FREEFORM_CUE = "Or describe your own move below — the exits are shortcuts; the GM resolves whatever you try, against the stage.";

// SNG-230 §6a: FRAMES CHAIN. An exit is not always an END — for some kinds it TRANSITIONS into another frame,
// its own three exits, its own stages. Fleeing a FIGHT doesn't teleport you away; it turns the encounter into a
// CHASE (win the chase → you got away; fail it → back to the fight, or fail). "The transition graph is the
// system." Authored as DATA so a new kind declares its own chains. null/absent = that exit just ends.
export const FRAME_TRANSITIONS = {
  fight: { flee: "chase" },   // break from a fight → you're being chased
  chase: { fail: "fight" },   // caught → you have to fight (or fail outright if position was lost)
};

/** SNG-230 §6a: what a given exit does from a given kind — the next frame KIND to transition INTO, or null when
 *  the exit simply ends the encounter (its normal outcome). Pure. */
export function frameTransition(kind, exitRole) {
  return FRAME_TRANSITIONS[kind]?.[exitRole] || null;
}

/** SNG-230 §6a (behavior): fleeing a fight becomes a CHASE — build the chase encounter def from the fight, so
 *  breaking off is a real playable sequence with stakes, not a teleport. Carries `_chainedFrom` so a caught
 *  chase (abandon) knows which fight to drop back into. The chase is a normal `challenge` (its stages drive the
 *  existing round path; the freefield + GM narrate it like any encounter). Pure — the app persists it + starts
 *  it. The opponent rides along as the pursuer. */
/** ⛔ CCODE-263 / ERIK: "fleeing a fight should have a CHANCE of turning into a chase. not be a chase by
 *  default, only if the foe wants to chase you, or you it."
 *
 *  ⚠️ BREAKING OFF USED TO BECOME A CHASE UNCONDITIONALLY — `beginChaseFromFight` fired on every flee. That
 *  made every disengagement the same event and it made a whole category of foe behave wrongly: a thing
 *  GUARDING something has no reason to leave the thing it is guarding, and a beast that has already been
 *  hurt enough has no reason to follow you into the dark.
 *
 *  ⛔ SO PURSUIT IS A DECISION THE PURSUER MAKES, and it runs in BOTH directions — Erik's "or you it". When
 *  a foe breaks off, whether you chase THEM is the same question with the roles swapped.
 *
 *  ⚠️ AUTHORED FIRST, INFERRED SECOND, RANDOM LAST. `opponent.pursuit` may be "always" / "never" / a 0–1
 *  chance; absent, tactic tags decide; absent those, a dial. **NEVER a coin flip when the content has said
 *  something** — an authored "never" that got overridden by a die would make the field decorative. */
export const PURSUIT_TAGS = {
  // things that DO follow — this is what they are for
  chases: ["hunter", "predator", "relentless", "pack", "tracker", "bounty", "vengeful", "swift"],
  // things that do NOT leave their ground, whatever happens
  holds: ["unmoving", "guardian", "territorial", "rooted", "sentry", "bound", "warden", "keeper", "slow", "siege"],
};

export function wouldPursue(pursuer, { rng = Math.random, cfg = {}, hurt = false, wasLosing = false } = {}) {
  const tags = (pursuer?.tacticTags || []).map(t => String(t).toLowerCase());
  const roleText = String(pursuer?.role || pursuer?.notes || "").toLowerCase();
  const authored = pursuer?.pursuit;

  // ⛔ AUTHORED WINS OUTRIGHT, INCLUDING "never". No roll happens.
  if (authored === "never" || authored === false) return { pursues: false, why: `${pursuer?.name || "it"} does not give chase`, source: "authored" };
  if (authored === "always" || authored === true) return { pursues: true, why: `${pursuer?.name || "it"} comes after you`, source: "authored" };

  const has = (list) => list.some(w => tags.includes(w) || new RegExp("\b" + w + "\b").test(roleText));
  // ⚠️ HOLDING BEATS CHASING when a thing is both. Something that guards a place and hunts within it still
  // does not leave the place — that is what guarding means.
  if (has(PURSUIT_TAGS.holds)) return { pursues: false, why: `${pursuer?.name || "it"} does not leave its ground`, source: "tags" };
  if (has(PURSUIT_TAGS.chases)) return { pursues: true, why: `${pursuer?.name || "it"} is built to run things down`, source: "tags" };

  // ⚠️ AND THE SITUATION, WHICH IS THE PART A PLAYER CAN ACTUALLY INFLUENCE. Hurt it enough and it lets you
  // go; be visibly losing and it smells blood. This is what makes "should I run now or after one more hit"
  // a real question rather than a mood.
  let chance = Number.isFinite(Number(authored)) ? Number(authored) : Number(cfg.basePursuitChance ?? 0.5);
  if (hurt) chance -= Number(cfg.hurtPursuitPenalty ?? 0.3);
  if (wasLosing) chance += Number(cfg.losingPursuitBonus ?? 0.2);
  chance = Math.max(0, Math.min(1, chance));
  const roll = rng();
  return { pursues: roll < chance, chance: Math.round(chance * 100) / 100,
    why: roll < chance ? `${pursuer?.name || "it"} comes after you` : `${pursuer?.name || "it"} lets you go`,
    source: "chance" };
}

export function chaseFromFight(fightDef) {
  const oppName = fightDef?.opponent?.name || fightDef?.name || "your foe";
  return {
    schemaVersion: 1,
    id: `chase-${fightDef?.id || "fight"}`,
    // SNG-247 Tier 2b: a chase is an OPPOSED contest, not a stage ladder — the same person who was swinging at you
    // is now running you down, with their own wind and their own choices. It runs the one contest engine (duel) and
    // its FLAVOR says what is being contested: ground, not blood. Its exit rule (sb.kinds.chase) makes losing cost
    // WIND rather than hits, and `frameMeter` reads the contest meter as Distance instead of counting stages.
    type: "duel",
    flavor: "chase",
    name: `The Chase — ${oppName}`,
    setup: `You break off — ${oppName} gives chase across the broken country. Lose them, or be run down.`,
    fromRandom: true,
    lethal: false,
    tier: fightDef?.tier ?? undefined,
    danger: [fightDef?.danger, fightDef?.minDanger].find(d => Number.isFinite(d)) ?? null,
    // The pursuer IS the foe you broke from — same person, same legs. Carried whole so the contest is against
    // someone real rather than a synthesized stand-in; `yieldAt` 0 because a chase ends by being shaken, not yielded.
    opponent: { ...(fightDef?.opponent || { name: oppName, threat: 35, health: 5 }), yieldAt: 0,
      notes: "Runs you down for what breaking off cost them — gives up when the ground and their wind run out." },
    // the fight to fall back into if caught (the def stays in customEncounters; the pursuer's name for narration)
    _chainedFrom: { kind: "fight", fightDefId: fightDef?.id || null, opponentName: oppName },
    direction: "fleeing",   // CCODE-898: you broke off, and they come after you
  };
}

// ---------- SNG-230 §6b/§7a: a SKILL can COLLAPSE or MORPH the frame ----------
// Some crafts don't grind the meter — they try to END the encounter in ONE beat (Cut the Thread, a transit
// craft slipping a chase, a KNOW craft cracking a puzzle). This is NOT an auto-win: it resolves along the
// resolver's degree bands, and a foe too great can't be one-beat-ended (you fight the stages). All pure.

const DEGREE_RANK = { crit_failure: 0, failure: 1, partial: 2, success: 3, crit_success: 4 };

/** §6c / OQ6 + Erik (easier vs weaker foes): how EASILY a foe collapses — the degree AT OR ABOVE which a finisher
 *  ends it in one beat. Reads Aevi's `collapseEligibility` LAYER when supplied (tier → {collapsible, collapseDC});
 *  a non-collapsible tier (epic) → null. Falls back to the tier defaults. Aevi's ruling stands: riffraff drops
 *  on a solid `success`, notable/regional need a clean crit (a demolishing finisher), epic NEVER collapses.
 *  Pure over the def + the (optional) eligibility layer. */
export function collapseFloor(def, eligibility = null) {
  const tier = def?.tier || null;
  const elig = tier && eligibility ? eligibility[tier] : null;
  if (elig && elig.collapsible === false) return null;          // Aevi content: an epic is non-collapsible
  if (elig && elig.collapsible === true) return tier === "riffraff" ? "success" : "crit_success";
  // fallback (no layer): epic never; regional now collapsible on a demolishing crit (aligns with Aevi); else tier.
  if (tier === "epic") return null;
  if (tier === "riffraff") return "success";
  if (tier === "notable" || tier === "leader" || tier === "heroic") return "crit_success";
  const danger = [def?.danger, def?.minDanger, def?.dangerLevel].find(d => Number.isFinite(d));
  if (Number.isFinite(danger)) return danger >= 4 ? null : danger >= 2 ? "crit_success" : "success";
  return "crit_success"; // unknown → conservative (a clean crit only)
}

/** §6c: can this frame be ENDED in one beat AT ALL (by a good enough finisher)? A foe with no collapse floor
 *  (epic/regional/danger-4) never can — surfaced so the frame can say "too great to end in one stroke". Pure. */
export function frameCollapsible(def) {
  return collapseFloor(def) !== null;
}

/** §6c: which crafts can ATTEMPT a collapse — FAMILY-driven (no per-ability list; per the P1 correction there is
 *  no FINISH family, so a HARM craft is the finisher). A HARM craft tries to END a fight/hazard in one decisive
 *  blow; a MOVE/transit craft tries to slip a CHASE into an instant escape; a KNOW craft tries to crack a PUZZLE
 *  outright. Returns the collapse mode for (families, kind), or null. Pure. */
export function collapseMode(families, kind) {
  const fam = new Set(Array.isArray(families) ? families : []);
  if (kind === "chase" && fam.has("MOVE")) return "escape";
  if (kind === "puzzle" && fam.has("KNOW")) return "solve";
  if ((kind === "fight" || kind === "hazard" || kind === "standoff") && fam.has("HARM")) return "finish";
  return null;
}

/** §7a (Erik: mitigated below a finish): the finisher resolves ALONG the resolver's degree bands, against the
 *  foe's collapse `floor`. At/above the floor → COLLAPSE (instant end). BELOW it, the finisher is MITIGATED —
 *  a hard/partial hit that advances but doesn't end; a whiff MORPHS (the botch hardens it / backfires). A foe
 *  with no floor (too great) never collapses, however clean the strike. `floor` comes from collapseFloor(def) —
 *  weaker foes have a lower floor, so a good-but-not-crit roll can still drop them. Returns one of:
 *  "collapse" | "hard" | "partial" | "morph" | "morph_bad". Pure. */
export function collapseResult(degree, { floor = "crit_success" } = {}) {
  const r = DEGREE_RANK[degree] ?? DEGREE_RANK.partial;
  if (floor && r >= DEGREE_RANK[floor]) return "collapse";
  if (degree === "crit_success" || degree === "success") return "hard";
  if (degree === "partial") return "partial";
  if (degree === "failure") return "morph";
  return "morph_bad"; // crit_failure
}

/** §6b in the SKILL-BATTLE meter (Erik: a good roll can end a fight too): map a battle round's momentum SWING
 *  (delta, vs meterMax) to a pseudo-degree, so a decisive finisher blow reads as crit/success and a glancing
 *  one as partial/failure — then collapseResult(floor) decides. Keeps the ordinary meter untouched (§89): this
 *  only ever ENDS a fight EARLY on a strong finisher against a collapsible foe; lesser swings run the meter. */
export function swingDegree(delta, meterMax) {
  const f = meterMax > 0 ? (delta || 0) / meterMax : 0;
  if (f >= 0.6) return "crit_success";
  if (f >= 0.35) return "success";
  if (f >= 0.15) return "partial";
  return "failure";
}

// ---------- SNG-230 §7b/§7c: the frame READS the situation — wards GATE what's possible, the KIT can VOID a premise ----------
// The same encounter is a trivial walk-around for one character, a graded fight for another, and an impossible
// wall for a third (warded against their one trick). Both are CONTENT-DRIVEN (Aevi authors the ward/premise
// fields); absent them, these are no-ops. All pure.

// §7b: the deny-vocabulary a collapse MODE is vulnerable to — Aevi's wards name the CRAFT terms they forbid
// (a Death-Ward denies "finish"/"end"/"harm"; a boundary-stone denies "move"/"track"), so a mode maps to the
// verbs/families a ward could name to block it. Generic "instant_end"/"collapse" block any mode.
const MODE_DENY_KEYS = {
  finish: ["finish", "end", "harm", "kill", "strike", "break", "instant_end", "collapse"],
  escape: ["escape", "move", "track", "travel", "transit", "instant_end", "collapse"],
  solve: ["solve", "know", "reveal", "foresee", "unravel", "instant_end", "collapse"],
};

/** §7b: does a WARD on the target FORBID this collapse mechanic OUTRIGHT (a gate, not a modifier)? A target's
 *  `wards` are either ability-id STRINGS resolved through Aevi's `wardDenials` LAYER (the_shielding_word →
 *  denies:["finish","end"], breakDC) or inline `{denies, breakDC, name}` objects. Returns {denied, breakDC,
 *  name}; when denied the collapse is OFF THE TABLE unless the roll DEMOLISHES the ward (wardBroken). Absent a
 *  ward → not denied. Pure over the def + the (optional) wardDenials layer. */
export function wardAgainst(def, mode, wardDenials = {}) {
  const keys = MODE_DENY_KEYS[mode] || [mode, "instant_end", "collapse"];
  const raw = def?.wards || (def?.ward ? [def.ward] : []);
  for (const w of raw) {
    const rec = typeof w === "string" ? wardDenials[w] : w;    // an ability-id references the layer; an inline obj wins directly
    if (!rec) continue;
    const denies = (rec.denies || []).map(x => String(x).toLowerCase());
    if (denies.some(d => keys.includes(d))) {
      return { denied: true, breakDC: Number.isFinite(rec.breakDC) ? rec.breakDC : Infinity, name: rec.name || (typeof w === "string" ? w : null) };
    }
  }
  return { denied: false, breakDC: 0, name: null };
}

/** §7b: a denying ward BREAKS only under a DEMOLISHING roll — a crit_success whose margin exceeds the ward's
 *  breakDC. Anything less and the instant-end simply does not happen (the finisher may still do ordinary damage
 *  per §7a, but the collapse mechanic is unavailable). Pure. */
export function wardBroken(degree, margin, breakDC) {
  return degree === "crit_success" && (margin ?? 0) >= (breakDC ?? Infinity);
}

/** §7c: does the player's KIT void this challenge's PREMISE — making it trivial? The challenge names a premise
 *  TYPE (e.g. `premise: "physical_ascent"`) resolved through Aevi's `challengePremises` LAYER
 *  ({ trivializedBy:[verbs/families that VOID it], resistDC }), or carries inline `trivializedBy`/`resistDC`.
 *  `kitKeys` is the acting craft's verbs + lowercased families (a MOVE/fly craft → ["move", ...]). Returns
 *  "trivial" (premise voided AND the challenge is soft, below resistDC → bypass, NO roll — a narrated
 *  walk-around), "opposed" (voided but the challenge RESISTS, at/above resistDC → an opposed roll), or null (the
 *  kit doesn't void it → normal stages). Absent the content → null. Pure over the def + the (optional) layer. */
export function trivializes(def, kitKeys, premises = {}) {
  const rec = (def?.premise && premises[def.premise]) || def;
  const by = (rec?.trivializedBy || []).map(x => String(x).toLowerCase());
  if (!by.length) return null;
  const kit = new Set((Array.isArray(kitKeys) ? kitKeys : []).map(x => String(x).toLowerCase()));
  if (!by.some(f => kit.has(f))) return null;
  const resistDC = [rec?.resistDC, def?.resistDC].find(d => Number.isFinite(d)) ?? 0;
  const diff = Math.max(0, def?.difficulty || 0, ...(def?.stages || []).map(s => s?.difficulty || 0));
  return (resistDC > 0 && diff >= resistDC) ? "opposed" : "trivial";
}

/** Which frame KIND an encounter is. def.type is the structural truth (duel/challenge/puzzle); flavor themes the
 *  challenge kinds (chase vs. hazard). Returns null for an encounter that gets no frame. Pure. */
export function encounterKind(def, entry = null) {
  const type = def?.type || null;
  const flavor = def?.flavor || entry?.flavor || null;
  // SNG-247 Tier 2: a DUEL is the structural shape of an OPPOSED contest — two wills, two rolls, a meter between
  // them. WHAT is being contested is its FLAVOR: blades (fight), ground (chase), or resolve (standoff). Reading
  // flavor here is what lets all three run the one contest engine while keeping their own exit rule, meter, colour
  // and outcome words. Verified safe against the content: every `routing:"duel"` entry today carries
  // flavor:"fight", so no existing duel changes kind. An absent or unknown flavor stays a fight.
  if (type === "duel") return flavor === "standoff" ? "standoff" : flavor === "chase" ? "chase" : flavor === "puzzle" ? "puzzle" : "fight";
  if (type === "puzzle") return "puzzle";
  if (type === "standoff") return "standoff";   // a hand-authored standoff def; the duel+flavor form is the minted one
  if (type === "challenge") {
    if (flavor === "chase") return "chase";
    if (flavor === "dangerous") return "hazard";
    return "hazard"; // a generic challenge reads as hard ground
  }
  return null;
}

// NOTE (later phase): promoting the 27 PERILOUS narrative encounters (dangerous/theft/chase/fight) into framed
// kinds — the `shouldFrame(entry)` triage over random_encounters.PERILOUS — lands when narrative-promotion is
// built (it needs an activeEncounter to frame, which those rows don't yet mint). Phase 1 frames the encounters
// that ALREADY carry structured state (duel / challenge / puzzle); frameModel returns null for the rest.

/** The meter — how far through the bounded thing you are (0..100) + its label. Per kind, read from the LIVE
 *  state. challenge (chase/hazard): stages cleared / total. puzzle: solved-or-not. fight: momentum (skill_battle
 *  owns its own; exposed here only for the shared grammar). Tolerant of missing state. Pure. */
function frameMeter(kind, def, state) {
  const total = def?.stages?.length || 0;
  // SNG-247 Tier 2b: IF IT RUNS ON THE CONTEST ENGINE, THE CONTEST METER IS THE METER. A chase or a standoff on
  // skill_battle has no stages to count, so the stage branches below would report 0/0 forever. Checked before the
  // per-kind branches so one rule covers every kind that gets promoted onto the engine, now or later.
  if (state?.mode === "skill_battle") {
    const mm = def?.momentum?.meterMax ?? 10;
    return { pct: Math.round((((state?.momentum ?? 0) + mm) / (2 * mm)) * 100), label: (FRAME_KINDS[kind] || FRAME_KINDS.fight).meterLabel };
  }
  if (kind === "chase" || kind === "hazard") {
    const done = (state?.stagesDone?.length ?? state?.stageIndex ?? 0);
    return { pct: total ? Math.round((Math.min(done, total) / total) * 100) : 0, label: FRAME_KINDS[kind].meterLabel, done, total };
  }
  if (kind === "puzzle") {
    return { pct: state?.solved ? 100 : 0, label: FRAME_KINDS.puzzle.meterLabel, done: state?.hintsRevealed || 0, total: null };
  }
  if (kind === "standoff") {
    const done = (state?.stagesDone?.length ?? state?.stageIndex ?? 0);
    return { pct: total ? Math.round((Math.min(done, total) / total) * 100) : 0, label: FRAME_KINDS.standoff.meterLabel, done, total };
  }
  // fight — momentum runs -meterMax..+meterMax; normalize to 0..100 for the shared grammar (skill_battle draws its own)
  const mm = def?.momentum?.meterMax ?? 10;
  return { pct: Math.round((((state?.momentum ?? 0) + mm) / (2 * mm)) * 100), label: FRAME_KINDS.fight.meterLabel };
}

/** THE THREE EXITS — always described (the grammar §2.3). Each carries its ROLE, what it MEANS, and — where the
 *  player can CHOOSE it — the engine `action` the UI wires to the existing [data-encact] path. DEFEAT is the path
 *  through (attempt the current stage / strike). FLEE breaks away at a cost (abandon / turn back / walk away).
 *  FAIL for a FIGHT is a chooseable Yield; for the other kinds it is the OUTCOME of losing the stages (reached,
 *  not clicked) — so it has no button, and its stakes are surfaced instead (a frame with no visible fail is a
 *  formality; here fail is legible as what losing costs). Pure. */
export function frameExits(kind, def, state, exitLabels = null) {
  const stageName = def?.stages?.[state?.stageIndex ?? 0]?.name || null;
  const defeat = ({
    fight:    { label: "Strike",                    action: "strike",  means: "Defeat it." },
    chase:    { label: stageName || "Push the chase", action: "stage", means: "Catch or shake free — you get away clean." },
    hazard:   { label: stageName || "Push on",      action: "stage",   means: "Cross it — reach the far side." },
    puzzle:   { label: "Work it",                   action: "attempt", means: "Solve it — the way opens." },
    standoff: { label: stageName || "Press your point", action: "stage", means: "Win the exchange." },
  })[kind] || { label: "Press on", action: "stage", means: "Push through it." };
  const flee = ({
    fight:    { label: "Break away", action: "flee",     means: "Break off — but the thing may follow." },
    chase:    { label: "Give up the pursuit", action: "abandon", means: "Let them go." },
    hazard:   { label: "Turn back", action: "abandon",   means: "Back off the crossing — no toll, no progress." },
    puzzle:   { label: "Leave it", action: "walkAway",   means: "Walk away — it stays sealed." },
    standoff: { label: "Withdraw", action: "abandon",    means: "Break off the exchange." },
  })[kind] || { label: "Break away", action: "abandon", means: "Break off." };
  const fail = kind === "fight"
    ? { label: "Yield", action: "yield", means: "Give up — you're overcome." }
    : { label: null,    action: null,    means: "Lose the stages and it takes its toll." };
  // ⛔ CCODE-898 (Aevi's P127): what each way out MEANS is true of this chase. Prey isn't told "Let them go"; a staged chase never ends on a lost beat (it costs, and you
  //  go again), and only a chase out of a fight drops back into it: caught, or stopping, and the fight starts again.
  const chained = kind === "chase" && def?._chainedFrom?.kind === "fight", dir = kind === "chase" ? chaseDirection(def) : null;
  // ⛔ AEVI F338: "Catch or shake free — you get away clean" was said to the one doing the chasing
  if (kind === "chase") defeat.means = dir === "pursuing" ? "Run them down: close the gap." : dir === "fleeing" ? "Shake them off: you get away clean." : "Catch them, or shake them off.";
  if (chained) flee.means = "Stop running, and the fight starts again.";
  else if (dir === "fleeing") flee.means = "Stop running, and it ends here.";
  if (kind === "chase" && dir === "fleeing") flee.label = "Stop running";   // ⛔ CCODE-1107 (Aevi's P158): the one running doesn't "give up the pursuit"
  if (def?.type === "challenge" && fail.label == null) fail.means = "A lost beat takes its toll, and you go again.";
  const exits = [
    { role: "defeat", ...defeat },
    { role: "flee", ...flee },
    { role: "fail", ...fail },
  ];
  // SNG-247 Tier 2b: a kind promoted onto the CONTEST engine keeps its own words but must wire to the duel's
  // actions — a duel-shaped chase has no `stage` to attempt and no `abandon` to click, so its buttons would have
  // fired at nothing. Labels and meanings (the per-kind voice) are untouched; only the plumbing changes.
  if (def?.type === "duel") {
    const duelAction = { defeat: "strike", flee: "flee", fail: "yield" };
    for (const ex of exits) if (ex.label != null) ex.action = duelAction[ex.role];
  }
  // Aevi's authored per-kind exit labels override the placeholders (a "—", e.g. chase's disabled flee, keeps the
  // default label — a dash isn't a button). Only labels the player can act on (non-null) are overridden.
  if (exitLabels) for (const ex of exits) { const lbl = exitLabels[ex.role]; if (lbl && lbl !== "—" && ex.label != null) ex.label = lbl; }
  // SNG-230 §6a: surface where an exit CHAINS (frames chain — fleeing a fight becomes a chase; a caught chase
  // becomes a fight). The exit carries `chainTo` and its `means` names the next frame, so the player SEES the
  // chain before choosing it. This is the legibility half of §6a; the behavior wiring (actually starting the
  // chained encounter) is the next slice — the graph + this surface are what it builds on.
  for (const ex of exits) {
    const to = kind === "chase" ? (chained && ex.role !== "defeat" ? "fight" : null) : frameTransition(kind, ex.role);   // CCODE-898: a staged chase becomes nothing; one out of a fight becomes it again when you stop or are caught
    if (to) { ex.chainTo = to; ex.means = `${ex.means} → it becomes ${FRAME_KINDS[to]?.title || to}.`; }
  }
  return exits;
}

/** SNG-230 Phase 1b (Erik's OQ1 = size by tier): how BIG a frame presents — a full "takeover" card that takes
 *  the surface for the weighty ones (regional/epic tier, or danger ≥ 3, or a long multi-stage challenge), a
 *  compact inline "banner" for the small ones (a spooked animal, a pickpocket). "A takeover for a pickpocket is
 *  noise" — the weight fits the stakes. Reads whatever size signal the def carries (bestiary `tier`, a stamped
 *  `danger`/`minDanger`, else the stage count as a proxy). Pure; defaults to the lighter "banner". */
export function frameSize(def, state = {}) {
  const tier = def?.tier || null;
  if (tier === "leader" || tier === "heroic" || tier === "epic") return "takeover";
  if (tier === "riffraff" || tier === "notable") return "banner";
  const danger = [def?.danger, def?.minDanger, def?.dangerLevel].find(d => Number.isFinite(d));
  if (Number.isFinite(danger)) return danger >= 3 ? "takeover" : "banner";
  const stages = def?.stages?.length || 0;   // no explicit signal: a long challenge reads as big, a short one small
  return stages >= 4 ? "takeover" : "banner";
}

/** The full frame descriptor the UI renders — the one object the render (Erik) and content (Aevi) build against.
 *  Returns null when the encounter isn't framed. Pure. */
/** Who is running in a chase: "fleeing" (you are) or "pursuing" (you run them down); null when nothing says. A chase out of a fight you broke off is you running. Pure. */
export function chaseDirection(def) {
  const d = def?.direction; if (d === "fleeing" || d === "pursuing") return d;
  return def?._chainedFrom?.kind === "fight" ? "fleeing" : null;
}
export function frameModel(def, state = {}, entry = null, kinds = null) {
  const kind = encounterKind(def, entry);
  if (!kind) return null;
  // Aevi's per-kind framing copy (title/icon/winCondition/meterLabel/exits/failStakes) overrides the placeholder
  // FRAME_KINDS defaults when supplied; absent it, the defaults hold.
  const base = FRAME_KINDS[kind] || {};
  // ⛔ CCODE-898 (Aevi's P127/F328): a chase says who is running. `byDirection` was authored and never read, so prey was told to "run them down"
  const a0 = kinds?.[kind] || null, dir = kind === "chase" ? chaseDirection(def) : null, by = dir ? a0?.byDirection?.[dir] : null;
  // a "—" in the direction's exits is a slot it has no word for: the chase's own word stands, not the engine's "Give up the pursuit" (prey isn't pursuing)
  const a = by ? { ...a0, ...by, exits: { ...(a0.exits || {}), ...Object.fromEntries(Object.entries(by.exits || {}).filter(([, v]) => v && v !== "—")) } } : a0;
  const theme = { icon: a?.icon || base.icon, title: a?.title || base.title, win: a?.winCondition || base.win, meterLabel: a?.meterLabel || base.meterLabel };
  const staged = kind === "chase" || kind === "hazard" || kind === "standoff";
  const meter = frameMeter(kind, def, state);
  if (theme.meterLabel) meter.label = theme.meterLabel;
  return {
    kind,
    icon: theme.icon,
    title: def?.name || theme.title,
    winCondition: theme.win,
    meter,
    exits: frameExits(kind, def, state, a?.exits || null),
    freeform: FRAME_FREEFORM_CUE, // the frame is a legibility layer — freeform play + the GM stay the real interaction
    // §6b/§7a: whether a decisive finisher could END this in one beat (a foe too great can't be) — surfaced so
    // the player knows the gamble is on the table. The actual collapse resolves along the degree bands.
    collapsible: frameCollapsible(def),
    // §7b: whether a WARD guards it (a finisher can't end it unless the ward shatters) — Aevi content; false absent one.
    warded: !!(def?.wards?.length || def?.ward),
    stage: staged
      ? { index: state?.stageIndex ?? 0, total: def?.stages?.length || 0, name: def?.stages?.[state?.stageIndex ?? 0]?.name || null }
      : null,
    // FAIL is a branch, not a wall (§Guard): what losing costs — Aevi's per-kind failStakes prose if authored, else the stage's failureCost.
    failStakes: (a?.failStakes) || def?.stages?.[state?.stageIndex ?? 0]?.failureCost || null,
  };
}

// SNG-246 Fix D: the PLAYER-FACING mechanical receipt line for an encounter round — the mechanical truth SHOWN
// beside the prose (never merged), so the player KNOWS the result and doesn't infer it from narration. Pure.
// `data` carries the round's computed facts { degree, actorEffect, meterFrom, meterTo, energyDelta, healthDelta,
// finishHint }; `format` is CONTENT.receiptLine (Aevi's per-kind template). Returns "" when nothing to show.
/** ⛔ AEVI P135 (F343): a chase won in one beat printed "you make ground · ground 0→1 · you're gaining" over a chase that was over. What the receipt says when the
 *  beat ended it in the character's favour, by kind and, for a chase, by who was running. Null when the outcome isn't a win. Pure. */
export function overWords(kind, def, outcome) {
  if (!["completed", "solved", "opponent_fell", "opponent_yielded"].includes(outcome)) return null;
  if (kind === "chase") { const dir = chaseDirection(def); return dir === "pursuing" ? "the chase is over: you caught them" : dir === "fleeing" ? "the chase is over: you got away" : "the chase is over, and it went your way"; }
  return ({ hazard: "you're across", standoff: "the point is yours: they give way", puzzle: "solved: the way opens" })[kind]
    || (outcome === "opponent_yielded" ? "it's over: they yield" : "it's over: they're down");
}
/** ⛔ AEVI P140 (F350): at ground 2 of 3 the telling sent the boar round the bend and offered four choices about a slab, and each was billed as a stage of the chase:
 *  a failed lever, 4 energy and 2 health. Whether an act is a way to run, hide, turn or fight while a chase is on: a craft that moves, shields or harms, or reads the
 *  ground; a tag or a word for it. Somebody else's work never is. The encounter's own buttons always are. Pure. */
const CHASE_FAMILIES = new Set(["MOVE", "PROTECT", "SHIELD", "HARM"]), CHASE_TAGS = new Set(["flee", "escape", "evade", "run", "hide", "stealth", "sneak", "chase", "pursue", "climb", "jump", "dodge", "sprint", "retreat", "travel", "move", "athletic", "fight", "strike", "attack", "harm", "defend", "block", "protect", "feint", "distract"]);
const CHASE_WORDS = /\b(?:run|runs|running|flee|sprint|dash|bolt|race|duck|hide|crouch|climb|scramble|jump|leap|vault|dodge|swerve|weave|double back|cut (?:across|through|left|right|back)|turn (?:and|on)|outpace|outrun|lose (?:it|him|her|them)|shake (?:it|him|her|them)|throw|hurl|block|bar the|barricade|trip|strike|stab|swing at|slash|fight|face (?:it|him|her|them)|stand and|lure|decoy|keep (?:going|running|moving)|push on|press on|catch|corner|head (?:it|him|her|them) off|close the gap|follow|track|keep after)\b/i;
// ⛔ AEVI P153 (F374): "Send Bristle after the mare to turn her and slow the rider", offered by the chase itself, asked whether to give the chase up. Going after,
//  turning, slowing, heading off and cutting off are the running too, whoever does them.
const CHASE_MORE = /\b(?:(?:go|goes|going|went|run|runs|ride|rides|send|sends|set|sets|loose|looses|slip|slips)\s+(?:[A-Za-z]+\s+)?after|turn(?:s|ing)? (?:him|her|them|it)\b(?! (?:over|on|off|up|in|out)\b)|slow(?:s|ing)? (?:him|her|them|it|down|the (?:rider|runner|beast|boar|horse|mare|pony|mule|pack|herd|man|woman|dog|hound|wolf|wolves|thing|cart|wagon)s?\b)|head(?:s|ing)? (?:(?:him|her|them|it|the [a-z]+) )?off|cut(?:s|ting)? (?:(?:him|her|them|it) off|off (?:his|her|their|its|the) (?:way|path|escape|retreat|line|road)))/i;
const THE_GROUND = /\b(?:ground|route|path|way through|way out|track|trail|terrain|footing|shortcut|cover)\b/i;
export function chaseMove(choice, families = [], { others = false } = {}) {
  if (!choice || choice.encounterAction) return true;
  const words = String(choice.label || choice.exactWords || ""), fams = families.map(f => String(f).toUpperCase());
  // AEVI P153: somebody else's work is a stage when its own words are the running (it is rolled on their sheet); only work that has nothing to do with it asks
  if (others) return CHASE_WORDS.test(words) || CHASE_MORE.test(words);
  if (CHASE_MORE.test(words)) return true;
  if (fams.some(f => CHASE_FAMILIES.has(f)) || (fams.includes("KNOW") && THE_GROUND.test(words))) return true;
  return (choice.intentTags || []).some(t => CHASE_TAGS.has(String(t).toLowerCase())) || CHASE_WORDS.test(words);
}
export function playerReceiptLine(kind, data = {}, format = {}) {
  if (!data || data.degree == null) return "";
  const di = (format.degreeIcons || {})[data.degree] || "";
  const degree = `${di} ${String(data.degree).replace(/_/g, " ")}`.trim();
  const spec = (format.byKind || {})[kind];
  const tidy = s => String(s).replace(/\s+·\s+·\s+/g, " · ").replace(/·\s*$/, "").replace(/\s{2,}/g, " ").trim();
  if (!spec || !spec.line) { // generic fallback (unknown kind) — degree + meter move, still legible
    const mv = (data.meterFrom != null && data.meterTo != null) ? ` · ${data.meterFrom}→${data.meterTo}${data.meterLabel ? " " + data.meterLabel : ""}` : "";
    return tidy(`${degree}${data.actorEffect ? " · " + data.actorEffect : ""}${mv}`);
  }
  const signed = v => v == null ? "" : (v < 0 ? `−${Math.abs(v)}` : `+${v}`);
  const healthTaken = (data.healthDelta != null && data.healthDelta < 0) ? ` · you −${Math.abs(data.healthDelta)} hp` : "";
  // ⛔ AEVI P142 (F352): "you +0 en" over "Energy −6", and "you −4 en" over "Energy −5": this is what the running itself took, so it says so, and says nothing when it took none
  const e = Number(data.energyDelta) || 0, energyTaken = e < 0 ? `${spec.took || "the beat"} took ${-e} energy` : e > 0 ? `you got ${e} energy back` : "";
  const finishHint = spec.finishHints?.[data.finishHint] || data.finishHint || "";
  return tidy(spec.line
    .replace(/\{degree\}/g, degree)
    .replace(/\{actorEffect\}/g, data.actorEffect || "")
    .replace(/\{meterFrom\}/g, data.meterFrom ?? "")
    .replace(/\{meterTo\}/g, data.meterTo ?? "")
    .replace(/\{meterLabel\}/g, spec.meterLabel || "")
    .replace(/\{energyDelta\}/g, data.energyDelta == null ? "0" : signed(data.energyDelta))
    .replace(/\{healthDelta\}/g, signed(data.healthDelta))
    .replace(/\{healthTaken\}/g, healthTaken)
    .replace(/\{energyTaken\}/g, energyTaken)
    .replace(/\{finishHint\}/g, finishHint));
}
