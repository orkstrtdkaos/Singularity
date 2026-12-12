// intensity.js — SNG-015 Part A. An ability use resolves at one of three intensities:
// Conserve / Standard / Surge. Energy scales, effect scales, and Surge alone carries a
// backlash risk. `spendFor` says which one an action is spent at, for the roll, the
// preview on the button and the tune panel alike.
//
// Pure functions (rng injectable). Intensity scales the ROLL/effect and energy only —
// it never bypasses attribute gates or levelReq (those are enforced at learn/rank time;
// a use only ever involves an already-owned ability).

import { tierOf, abilityTier } from "./skilltree.js";

export const INTENSITIES = ["conserve", "standard", "surge"];

export function intensityStep(rules = {}, key = "standard") { // registry:internal
  return (rules.steps && rules.steps[key]) || (rules.steps && rules.steps.standard) || { energyMult: 1, effectMod: 0, backlashChance: 0 };
}

/** Scale an ability's base energy by intensity, honoring the content floors:
 *  Conserve can't drop below 2; Surge can't exceed 2× standard. */
export function scaledEnergy(baseCost, intensity, rules = {}) {
  const step = intensityStep(rules, intensity);
  let e = Math.round((baseCost || 0) * (step.energyMult ?? 1));
  if (intensity === "conserve") e = Math.max(2, e);
  if (intensity === "surge") e = Math.min((baseCost || 0) * 2, e);
  return Math.max(0, e);
}

/** Chance modifier an intensity adds to the roll (surge +, conserve −). */
export function effectMod(intensity, rules = {}) {
  return intensityStep(rules, intensity).effectMod ?? 0;
}

/** ⛔ CCODE-746 (ERIK, 2026-12-12, through Aevi's F27) — HOW HARD A CRAFT IS SPENT WHEN THE PLAYER HAS NOT SAID: THE GM READS IT FROM WHAT IS
 *  AT STAKE. It replaces `autoIntensity`, which asked only "would a conserved roll still clear 70?" — so a character good at their craft was
 *  conserved at every turning point they had. ⚑ MEASURED: forty untuned turns by Vell and Klee, forty of them conserved, the ending of a
 *  stay of the dead among them. ⚠️ And the tune panel opened on Standard for the same choice, so there were two answers to one question.
 *
 *  ⛑ ONE ANSWER, in this order: what the PLAYER set; what the GM marked the choice with (`spend`); else the craft as written.
 *  ⛑ SURGE IS STILL NEVER SPRUNG ON ANYONE. It can turn on you, so it is the player's own act: a choice marked surge says so on its button,
 *  with its price, before it is tapped, and a typed action is read as one only when the player's own words give it everything.
 *  ⛑ `refused`: what the craft's author says it cannot be (a last light "cannot be half-given"). It is then spent as written. */
export function spendFor(choice = {}, { refused = [] } = {}) {
  for (const [key, by] of [[choice?.intensity, "you"], [choice?.spend, choice?.spendBy || "stakes"]]) {
    if (INTENSITIES.includes(key)) return refused.includes(key) ? { key: "standard", by: "craft" } : { key, by };
  }
  return { key: "standard", by: "craft" };
}

// ⛔ `tierNum` WENT WITH THE FUNCTIONS THAT USED IT. R18 merged surge backlash into
// `progression.applyBacklash`, which removed `surgeBacklash`/`applySurgeBacklash` — and `tierNum` was
// their private helper. ⚠️ The wiring audit caught it immediately: a `registry:internal` marker with no
// same-module caller is the marker LOWERING THE RATCHET rather than describing the code.



/** ⛔ CCODE-401 (ERIK, IN PLAY, LOOKING AT IT HAPPEN) — "i think the surge and backlash is broken. it's not supposed to fire unless i
 *  fail." ⚑ HIS SCREEN: `d100: 54 vs 89 — success · surge (5 energy)` and under it `⚡ surge backlash: -4 health, -10 energy`. 54 ≤ 89
 *  is a clean `success`, and a clean success took a **0.3** multiplier — 0.25 × 0.3 = a **7.5% chance of being bitten for doing
 *  everything right**, once every thirteen surges.
 *
 *  ⚠️ AND EVERY NAME AROUND IT ALREADY SAID SO. The trigger this fires is called `surgedSlip`; the call site in app.js says "a Surge
 *  that SLIPS can bite"; the docstring on this very function said "near-nil on a clean success — a surge that lands clean is mostly
 *  safe; one that SLIPS bites". Three statements of the rule, and the fourth line — the arithmetic — did something else. A comment is a
 *  claim about a mechanism, and when the claim and the number disagree it is the number that the player feels.
 *
 *  ⛔ SO A CLEAN SUCCESS NEVER BACKLASHES: not "near-nil", zero. What remains is a slip, in three grades — a partial landed short, a
 *  failure missed, a critical failure turned on you — and that is the fiction the whole system is named for. `backlashChance` (0.25,
 *  authored) still decides IF, and `progression.applyBacklash` still decides how much. */
export function shouldBacklash(intensity, degree, rules = {}, rng = Math.random) {
  if (intensity !== "surge") return false;
  const base = intensityStep(rules, "surge").backlashChance ?? 0;
  const mult = degree === "crit_failure" ? 2 : degree === "failure" ? 1.5 : degree === "partial" ? 1 : 0;
  if (!mult) return false;                      // ⚠️ and never ask the rng at all, so a surge that lands cannot be unlucky
  return rng() < Math.min(1, base * mult);
}


/** A dial descriptor for the UI: each step's label, scaled energy, and surge warning. */
// ⛔ R18 (ERIK 2026-09-01) — `surgeBacklash` AND `applySurgeBacklash` WERE REMOVED, NOT DEPRECATED.
// They scaled a surged slip's harm by TIER off `intensity_scaling.surgeBacklashByTier`, while the
// crit-failure door beside them scaled by RUNG off `resolution.novel.backlashByRung` — two tables for
// one fiction. ⚠️ R18b: tier drops out ENTIRELY, surge included. Both doors now call
// `progression.applyBacklash`, which takes rung × rank × intensity × pool and a `trigger` that keeps a
// surged slip milder than an outright critical failure. `intensity.backlashChance` still decides IF.

export function intensityOptions(baseCost, rules = {}) {
  return INTENSITIES.map(key => {
    const step = intensityStep(rules, key);
    return {
      key,
      label: key[0].toUpperCase() + key.slice(1),
      energy: scaledEnergy(baseCost, key, rules),
      effectMod: step.effectMod ?? 0,
      backlashChance: step.backlashChance ?? 0,
      warn: key === "surge" ? "if it slips, it can turn on you" : null,
      says: key === "conserve" ? `held back: cheaper, and ${Math.abs(step.effectMod ?? 0)} harder to land`
        : key === "surge" ? `everything you have: ${step.effectMod ?? 0} likelier to land, dearer, and if it slips it can turn on you`
        : "the craft as written"
    };
  });
}
