// gambit.js — declared multi-step plans. The player lays out a sequence of
// intended actions with optional fallbacks, sees what their experience lets them
// see about each step's odds, then executes. Steps resolve in order through the
// SAME deterministic resolver as everything else; a failed step blocks the run
// and forces a decision: fallback, spend an adaptation point to reroll, press on,
// or abandon. The GM narrates the whole run cinematically afterward from receipts.

import { smartClamp } from "./namematch.js";   // CCODE-866: a background's words, clamped at a word
import { normalizeDifficulty } from "./resolve.js";
import { callClaudeJSON } from "./claude.js";
import { resolveAction, successChance } from "./resolve.js";
import { senseAction } from "./sense.js";
import { rollForChoice } from "./progression.js";
import { cleanAxes } from "./spectrum.js";   // CCODE-436: a step's axes are the twelve, or nothing   // CCODE-379: a step that uses a craft rolls what the craft rolls

/** Parse all step texts into action specs in ONE cheap call. `catalog` and `table` (rules.craftSubAttributes) let a step that uses a
 *  craft roll the craft's own sub (CCODE-379, `rollForChoice`); without them the parser's pick stands, as before. */
export async function parseGambitSteps(stepTexts, character, location, { catalog = null, table = null, spectrumIds = null } = {}) {
  const sys = `Classify each step of an RPG player's declared plan into an action spec. Reply ONLY JSON:
{"steps": [{"label": "short restatement", "attribute": "physical|mental|social|practical", "subAttribute": "strength|agility|reason|insight|presence|rapport|craft|wits", "axes": {"<spectrum id>": <number -1..1>}, "difficulty": "very easy|easy|normal|hard|very hard", "intentTags": ["..."], "abilityId": "id-or-null", "comboAbilities": ["ids if deliberately combining two abilities, else []"], "novelUse": false, "noveltyHint": "2-4 words, only if novelUse", "trivial": false, "ownWork": null}]}
trivial=true when the step has no real chance of failure and no meaningful cost (ordinary talk with someone willing, safe movement, looking around): it is not rolled and costs nothing, as the same act chosen alone would be. Never trivial for ability use, risk, or contested acts.
ownWork="trade" when the step is work their own days are made of (below) with nobody against it, "routine" when it is what they do every day; else null.
One entry per input step, same order. subAttribute picks the finest fit: strength (force) / agility (speed, balance, stealth) / reason (analysis) / insight (perception, reading people) / presence (command) / rapport (charm) / craft (tool work) / wits (improvisation).
Spectrum ids — each axis a step sets is KEYED BY ITS ID and valued -1..1 (e.g. "axes": {"violence_peace": -0.6, "dark_light": 0.3}); set only the axes the step truly leans on, or {}: emotional_logical, falsehood_truth, demonic_angelic, violence_peace, concrete_abstract, mechanical_spiritual, chaos_order, dark_light, death_life, space_time, body_mind, destruction_creation.
Intent tags: plan, scout, prepare, attack, climb, force, persuade, charm, negotiate, comfort, study, investigate, analyze, gamble, drink, revel, risky, careful, retreat, help, give, rescue, heal, meditate, threaten, steal, rapport, finesse, discipline.
abilityId must be one the character actually has, or null. novelUse=true when an ability is pushed outside its normal envelope or two are braided together. Later steps in a plan are typically harder (guards alerted, time pressure) — reflect that by moving DOWN the band ladder ("easy" → "normal" → "hard"), not by inventing numbers.`;
  const days = [String(character.background || "").replace(/[-_]+/g, " "), character.bio?.livelihood].filter(Boolean).map(s => smartClamp(String(s), 170)).join("; ");
  const content = `Character abilities: ${(character.abilities || []).map(a => a.abilityId).join(", ") || "none"}. ` +
    (days ? `Their days are made of: ${days}. ` : "") +
    `Inventory: ${(character.inventory || []).map(i => i.name || i).join(", ") || "empty"}. ` +
    `Location: ${location.name} (${(location.tags || []).join(", ")}).\n` +
    `Plan steps:\n${stepTexts.map((s, i) => `${i + 1}. ${s}`).join("\n")}`;
  const out = await callClaudeJSON([{ role: "user", content }], { task: "intent-parse", system: sys, maxTokens: 2048 });
  const steps = Array.isArray(out.steps) ? out.steps : [];
  // pad/truncate defensively to match input count
  const SUBS = ["strength", "agility", "reason", "insight", "presence", "rapport", "craft", "wits"];
  return stepTexts.map((text, i) => {
    const owned = id => (character.abilities || []).some(a => a.abilityId === id);
    const rankOf = id => (character.abilities || []).find(a => a.abilityId === id)?.level ?? 1;
    const combo = (Array.isArray(steps[i]?.comboAbilities) ? steps[i].comboAbilities : []).filter(owned);
    const abilityId = owned(steps[i]?.abilityId) ? steps[i].abilityId : null;
    const step = {
      label: steps[i]?.label || text.slice(0, 60),
      attribute: ["physical", "mental", "social", "practical"].includes(steps[i]?.attribute) ? steps[i].attribute : "practical",
      subAttribute: SUBS.includes(steps[i]?.subAttribute) ? steps[i].subAttribute : null,
      // ⛔ CCODE-436: the twelve, or nothing — the prompt showed the placeholder `{"spectrumId": -1..1}` here too; a drop rides out to be counted
      ...(() => { const r = cleanAxes(steps[i]?.axes, spectrumIds || []); return { axes: r.axes, ...(r.dropped.length ? { axesDropped: r.dropped } : {}) }; })(),
      // SNG-346: the fourth door onto the same field. Left numeric-only, a gambit step could never be
      // "easy" — a multi-step plan would silently price every step at neutral while single actions used
      // the full ladder, and the two paths would quietly disagree about the same task.
      difficulty: normalizeDifficulty(steps[i]?.difficulty),
      intentTags: Array.isArray(steps[i]?.intentTags) ? steps[i].intentTags : [],
      abilityId,
      // ⛔ CCODE-390: A STEP'S CRAFT COUNTS ITS RANK, as the same craft chosen alone does (app.js onChoice: the rank held, the lowest of a
      // combination's). The declared plan was the one door where a rank-5 craft rolled like a rank-0 one.
      abilityLevel: combo.length > 1 ? Math.min(...combo.map(rankOf)) : abilityId ? rankOf(abilityId) : 0,
      comboAbilities: combo,
      novel: !!steps[i]?.novelUse || combo.length > 1,
      // ⛔ U50 (Erik, 2026-12-15: "free and unrolled") — a step that would be free and unrolled outside a plan is so inside it
      trivial: !!steps[i]?.trivial && !abilityId && !combo.length && !steps[i]?.novelUse,
      ownWork: ["trade", "routine"].includes(steps[i]?.ownWork) && !steps[i]?.novelUse ? steps[i].ownWork : null,   // ⛔ P17
      noveltyHint: steps[i]?.noveltyHint || "",
      planned: true,
      tags: Array.isArray(steps[i]?.intentTags) ? steps[i].intentTags : []
    };
    // ⛔ CCODE-379: a declared plan is the fourth door onto a roll — its crafts roll what they roll, as a single choice does
    const crafts = [step.abilityId, ...step.comboAbilities].filter((id, j, a) => id && a.indexOf(id) === j).map(id => catalog?.[id]).filter(Boolean);
    return crafts.length ? { ...step, ...rollForChoice(crafts, step, table) } : step;
  });
}

/** Per-step odds + what the character's attunement lets them perceive.
 *  bonuses: (action) => number — equipment/companion bonus resolver from the app. */
export function assessGambit(actions, { character, location, rules, aptitudeMods = {}, bonuses = () => 0 }) {
  const assessed = actions.map(action => {
    if (action?.trivial) return { action, chance: null, trivial: true, sense: { tier: null, text: "no roll — just do it" } };   // ⛔ U50
    const equipmentBonus = bonuses(action);
    const chance = successChance({ character, action, location, rules, aptitudeMods, equipmentBonus });
    const sense = senseAction({ character, action, location, rules, aptitudeMods }, chance);
    return { action, chance, sense };
  });
  // the weak link: visible to characters with a real read (tier >= 2)
  let weakIndex = null;
  const rolled = assessed.map((a, i) => ({ a, i })).filter(x => !x.a.trivial);   // ⛔ U50: a step that is not rolled is never the weakest
  if (rolled.length && rolled[0].a.sense.tier >= 2) {
    weakIndex = rolled.reduce((min, x) => x.a.chance < assessed[min].chance ? x.i : min, rolled[0].i);
    if (rolled.length > 1 && rolled.every(x => x.a.chance === rolled[0].a.chance)) weakIndex = null;   // CCODE-749 (U17): two steps at the same odds have no weakest
  }
  return { steps: assessed, weakIndex };
}

export function adaptationPointsFor(profile, rules) {
  const base = rules.gambit?.adaptationBase ?? 1;
  const bonus = profile?.aptitudes?.includes("strategist") ? (rules.gambit?.strategistBonusPoints ?? 1) : 0;
  return base + bonus;
}

/** Execute steps from startIndex until done or a step FAILS (blocks). Pure —
 *  rng injectable. Partial successes continue with a complication note.
 *  Returns { receipts, blockedAt, done } and mutates nothing. */
export function executeGambit(actions, { character, location, rules, aptitudeMods = {}, bonuses = () => 0 }, rng = Math.random, startIndex = 0) {
  const receipts = [];
  for (let i = startIndex; i < actions.length; i++) {
    const action = actions[i];
    if (action?.trivial) { receipts.push({ index: i, trivial: true, degree: "success", roll: null, chance: null }); continue; }   // ⛔ U50: done, not rolled
    const equipmentBonus = bonuses(action);
    const r = resolveAction({ character, action, location, rules, aptitudeMods, equipmentBonus }, rng);
    const receipt = { index: i, ...r };
    if (r.degree === "partial") receipt.complication = rules.gambit?.partialComplicationNote || "a complication";
    receipts.push(receipt);
    if (r.degree === "failure" || r.degree === "crit_failure") {
      return { receipts, blockedAt: i, done: false };
    }
  }
  return { receipts, blockedAt: null, done: true };
}

/** Reroll one blocked step (an adaptation point was spent). */
export function rerollStep(action, ctx, rng = Math.random) {
  const equipmentBonus = ctx.bonuses ? ctx.bonuses(action) : 0;
  return resolveAction({ character: ctx.character, action, location: ctx.location, rules: ctx.rules, aptitudeMods: ctx.aptitudeMods || {}, equipmentBonus }, rng);
}

/** Format the whole run as a resolution block the GM narrates from. */
export function gambitResolutionForGM(goal, allReceipts, actions, outcome) {
  const lines = allReceipts.map(r => {
    const a = actions[r.index];
    let line = r.trivial ? `Step ${r.index + 1}: ${a.label} — done (no roll)` : `Step ${r.index + 1}: ${a.label} — ${r.degree.replace("_", " ")} (rolled ${r.roll} vs ${r.chance})`;
    if (r.complication) line += ` [complication: ${r.complication}]`;
    if (r.viaFallback) line += ` [fallback used: ${r.viaFallback}]`;
    if (r.rerolled) line += ` [adaptation: rerolled from a failure]`;
    return line;
  });
  return {
    action: { label: `GAMBIT — ${goal}` },
    degree: outcome, // "completed" | "completed_rough" | "abandoned"
    roll: null, chance: null,
    gambit: { goal, outcome, steps: lines }
  };
}
