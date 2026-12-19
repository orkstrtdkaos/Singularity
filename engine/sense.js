// sense.js — the graduated "sense of success" filter.
// The engine always knows the true odds; the CHARACTER only perceives what
// their attunement earns them. Pure functions; no I/O.

import { spectrumAlignment, outcomeOdds } from "./resolve.js";   // CCODE-415: the bar, as the character can read it
import { characterPower, threatBand } from "./threat.js"; // CCODE-52: the band is RELATIVE — the same foe reads differently at level 5 and level 20

/** Determine the character's sense tier for this action.
 *  Attunement grows with level/ability use; matching the local spectrum sharpens the read;
 *  the Strategist aptitude grants +1 tier on planned actions. */
import { rateValue } from "./ladder.js";   // SNG-365
import { revealTarget, canInterveneFor } from "./targeting.js";   // CCODE-250: who the blow is aimed at is a tiered reveal like any other

export function senseTier({ character, action, location, rules, aptitudeMods = {} }) {
  let att = character.attunement || 0;
  // ⛔ SNG-365 — `insight` SUMS WITH EARNED ATTUNEMENT. Erik ratified the addition rather than a max:
  // attunement is what practice gave you and insight is what you are, and a character who has both should
  // read a room better than one with either. A max() would have made the smaller of the two free.
  att += rateValue(rules?.subAttributeLadder, character, "insight");
  // Reading a place whose energies match your own fingerprint is easier
  if (spectrumAlignment(character.alignment, location?.spectrum) > 0.3) att += 1;
  if (action?.planned && aptitudeMods.senseTierBonus) att += aptitudeMods.senseTierBonus * 3;

  let tier = 0;
  for (const t of rules.senseTiers) if (att >= t.minAttunement) tier = t.tier;
  return tier;
}

/** Render what the character perceives about their odds. Returns { tier, text }.
 *  text is diegetic — a feeling, not a number — until mastery. */
export function renderSense(trueChance, tier, rules = null) {
  // ⛔ U48 (Erik, 2026-12-15): "it needs to not be a completely masked 5% chance on an offered simple looking act. the characters mind should
  // give them some intuition as a basic read from their attributes. as they gain skills and training that shifts from intuition to training to
  // active skills based insights." Tier 0 is a gut feeling that speaks at the ends (`senseTiers[0].intuition`); training (tier 1) splits the
  // middle as well; insight names five bands, then numbers. Words, never a number, below the precise tier.
  const gut = (Array.isArray(rules?.senseTiers) ? rules.senseTiers.find(t => t?.tier === 0)?.intuition : null) || {};
  const sure = Number(gut.sure ?? 80), longShot = Number(gut.longShot ?? 20);
  if (tier <= 0) return { tier, gut: true, text: trueChance >= sure ? "Your gut says you can do this." : trueChance < longShot ? "Your gut says this is a long shot." : "Your gut can’t call this one." };
  if (tier === 1) {
    return { tier, text: trueChance >= sure ? "Something in you settles — this feels sure." : trueChance >= 50 ? "Something in you settles — this feels doable."
      : trueChance >= longShot ? "A prickle of doubt — this feels risky." : "A cold prickle — this feels like a long shot." };
  }
  if (tier === 2) {
    const bands = [
      [80, "You can all but feel it succeeding already."],
      [60, "This feels within your reach."],
      [40, "This could go either way."],
      [20, "This feels reckless."],
      [0,  "Every instinct says this will fail."]
    ];
    for (const [min, text] of bands) if (trueChance >= min) return { tier, text };
  }
  // tier 3: near-precise, with the confidence of mastery
  const approx = sensedChance(trueChance, rules);
  return { tier, text: `Your practiced sense reads this at roughly ${approx} in a hundred.` };
}

/** ⛔ CCODE-415 — the tier at which a character's sense reads NUMBERS (`senseTiers`: 3 is "precise — close numeric read plus reasons"),
 *  and the number it reads: the true chance rounded to the nearest ten, "roughly 60 in a hundred". One rounding for the words and the bar.
 *  ⛔ CCODE-843 (Erik): the rules let nothing be surer than 95 or more hopeless than 5, and 95 rounded to the nearest ten was "100 in a hundred". What is said
 *  stops where the roll stops. */
export const PRECISE_SENSE_TIER = 3;
export function sensedChance(trueChance, rules = null) {
  const least = rules?.d100?.floorChance ?? 5, most = rules?.d100?.ceilingChance ?? 95;
  return Math.max(least, Math.min(most, Math.round((Number(trueChance) || 0) / 10) * 10));
}

/** ⛔ CCODE-415 (Erik: "yes, the choice buttons should show the bar when the sense is sharp enough") — THE FIVE WAYS A CHOICE LANDS,
 *  AS THE CHARACTER CAN READ THEM: nothing below the precise tier, and at it the bar is drawn from the SAME rounded chance the words
 *  give, so the picture never tells more than the sense does. The crit dials are the character's own — rank, wits, the craft's own
 *  critical — and ride as they are. Null when the sense does not reach. Pure. */
export function sensedOdds(trueChance, tier, { crit = null, partialBand = 15, rules = null } = {}) {
  if (!(Number(tier) >= PRECISE_SENSE_TIER)) return null;
  return outcomeOdds({ chance: sensedChance(trueChance, rules), critSuccess: crit?.successChance || 0, critFail: crit?.failChance || 0, partialBand });
}

/** Convenience: full sense pass in one call. */
export function senseAction(ctx, trueChance) {
  return renderSense(trueChance, senseTier(ctx), ctx?.rules || null);
}

/** SNG-098: FOG OF WAR against an opponent's skill-battle round. senseTier is a function of the VIEWER
 *  (attunement + Strategist-on-scout + a bought tier from a "read them" action), never of the thing sensed —
 *  so it points at the adversary unchanged. Returns exactly the slice of the opponent's TRUE round the
 *  viewer's tier earns (per sb.senseVisibility): tier 0 outcome-only, tier 3 the full SNG-106 breakdown.
 *  THE ENGINE ALREADY KNOWS THE WHOLE ROUND — this gates DISPLAY only; it never fabricates a number.
 *  `oppRound` is the `opponent` receipt from battleRound. Pure. */
export function senseOpponent(viewer, oppRound, rules, sb, { scouting = false, buyTier = 0, aptitudeMods = {}, earnedTier = null } = {}) {
  const maxTier = (rules?.senseTiers || []).reduce((m, t) => Math.max(m, t.tier), 0);
  // CCODE-51 (Erik's ladder): when a READ was actually rolled, its DEGREE sets what you learned — fail 0, partial
  // 1, success 2, crit/decisive 3. It REPLACES the stat-derived tier rather than adding to it: a read is a thing
  // you DO, and a botched one should leave you blinder than not looking — which a floor would hide.
  let tier;
  if (Number.isFinite(earnedTier)) tier = Math.max(0, Math.min(maxTier, earnedTier));
  else {
    tier = senseTier({ character: viewer, action: { planned: scouting }, location: null, rules, aptitudeMods });
    tier = Math.max(0, Math.min(maxTier, tier + (buyTier || 0)));
  }
  const vis = (sb?.senseVisibility && sb.senseVisibility[String(tier)]) || { reveals: ["outcome"] };
  const reveals = new Set(vis.reveals || ["outcome"]);
  const revealed = {};
  if (reveals.has("outcome")) revealed.outcome = (oppRound?.margin ?? 0) >= 0 ? "pressed the advantage" : "faltered";
  if (reveals.has("intent")) revealed.intent = oppRound?.function || null;
  if (reveals.has("band")) revealed.band = marginBand(oppRound?.margin ?? 0);
  if (reveals.has("skill")) revealed.skill = oppRound?.name || oppRound?.function || null;
  if (reveals.has("intensity")) revealed.intensity = oppRound?.intensity || null;
  // CCODE-250 (Erik): "you need to sense who's getting attacked so you can intervene if you want.... if you
  // obscure yourself you aren't going to know that information." WHO A BLOW IS AIMED AT is one more thing on
  // this ladder, and it is the one that makes interception a decision rather than a coin flip. The GRANULARITY
  // is the tier itself, exactly as `band` and `breakdown` already work: a weak read tells you it is not you, a
  // real read names them, a decisive read says WHY — which is what lets you bait it next round.
  // The obscurer earns tier 0, whose authored reveals do NOT include "target", so they learn nothing.
  if (reveals.has("target") && oppRound?.targetChoice) {
    revealed.target = revealTarget(oppRound.targetChoice, tier, { viewerId: viewer?.id ?? "player", cfg: sb?.targetReveal || {} });
    // ⚠️ AND THE ANSWER THE UI ACTUALLY NEEDS, computed here rather than re-derived at the call site: may
    // this viewer step in front of what they just saw? A read that names the mark earns the option; a read
    // that does not, and the obscurer's non-read, do not.
    revealed.target.canIntervene = canInterveneFor(revealed.target);
  }
  if (reveals.has("breakdown")) revealed.breakdown = oppRound?.breakdown || null; // the tier-3 "see their math" view (SNG-106 popup)
  return { tier, label: vis.label || null, revealed };
}

/** A qualitative band on a contest roll's margin — never the number (that's tier 3 only). */
function marginBand(margin) {
  if (margin >= 25) return "a crushing move";
  if (margin >= 10) return "a strong move";
  if (margin >= -5) return "an even move";
  if (margin >= -20) return "a weak move";
  return "a faltering move";
}

// ---------- CCODE-44: sizing up a fight BEFORE you take it ----------
// Erik: "When a fight offer is given… stand and fight, or run away. You should be able to tell something about how
// hard the opponent will be to beat - perhaps even a breakdown of why (relative skill level to yours = high, same,
// low, - relative Physical prowess = high, same, low, - disposition: out to kill/steal/harm/flee - overall threat
// level)." Rule 18 OFFERS a lethal fight rather than imposing it — but a decline you cannot inform is not really a
// choice. This is the read that makes "back away" a decision instead of a coin flip.
//
// RELATIVE, always: every line is measured against THIS character, so the same raider reads "outmatches you" to a
// novice and "beneath you" to a veteran. Pure — no I/O, no rng; app.js owns where it renders.

const APPR_REL = (mine, theirs, tol) => {
  const d = (theirs || 0) - (mine || 0);
  if (d > tol) return "high";
  if (d < -tol) return "low";
  return "same";
};
const APPR_WORD = { high: "outmatches you", same: "a match for you", low: "beneath you" };
// ⛔ CCODE-879 (Aevi's F319): with company, the band weighs the foe against the whole group and these two against the player alone, so say so
const APPR_ALONE = { high: "better than yours", same: "a match for yours", low: "beneath yours" };
const apprPeak = (attrs = {}, keys) => Math.max(0, ...keys.map(k => Number(attrs[k]) || 0));

/** ⛔ CCODE-880 (Aevi's P122/F321, under Erik's U53: "make the card honest") — THE RUNG THE FIGHT ITSELF PUTS IT ON. The card said "Not a fight"
 *  over "a third of your health when it goes badly", and "You should win this" over "3 times in 10, it puts you down": the word came from a
 *  power ratio and the price from the fight played out 24 times (`forecastFight`), and they argued. Where there is a forecast, its usual cost,
 *  its bad case and how often it puts you down choose the rung (`appraisal.forecastRungs`, the first whose any bar is met; one with no bars
 *  catches the rest), and the rung's own label and counsel are said. Null with no forecast, no authored rungs or no ratio ladder to name them
 *  from: then the power ratio speaks, as before. Pure. */
export function forecastRung(f, rungs, bands) {
  if (!f || !Array.isArray(rungs) || !rungs.length) return null;
  const ladder = Array.isArray(bands) && bands.some(b => Number.isFinite(Number(b?.atRatio))) ? bands : null;
  if (!ladder) return null;
  const max = Math.max(1, Number(f.health?.max) || 1);
  const at = { usual: (Number(f.health?.median) || 0) / max, bad: (Number(f.health?.bad) || 0) / max, down: Number(f.down) || 0 };
  const bars = ["down", "usual", "bad"];
  const hit = rungs.find(r => !bars.some(k => r?.[k] != null) || bars.some(k => r?.[k] != null && at[k] >= Number(r[k])));
  const band = hit && ladder.find(b => b.key === hit.key);
  return band ? { ...band, byForecast: true, at: { usual: Math.round(at.usual * 100) / 100, bad: Math.round(at.bad * 100) / 100, down: Math.round(at.down * 100) / 100 } } : null;
}

/** What is this opponent AFTER? Read from the def's own tags — never invented. */
export function dispositionOf(def = {}, content = {}) {
  const tags = (def.opponent?.tacticTags || []).map(t => String(t).toLowerCase());
  const map = content.dispositionByTag || {};
  for (const t of tags) if (map[t]) return map[t];
  if (def.lethal) return "out to kill";
  if (def.flavor === "theft" || tags.includes("thief")) return "out to take what you carry";
  if (def.type === "chase") return "looking to run you down";
  return "out to hurt you";
}

/** The pre-fight read: relative craft, relative prowess, disposition, and an overall threat band.
 *  `oppSheet` is the synthesized battle sheet, so the numbers are the ones the fight will actually use. */
export function appraiseOpponent(character, def, oppSheet, rules, sb, content = {}) {
  const tol = content.relativeTolerance ?? 1;
  const prowess = APPR_REL(apprPeak(character?.attributes || {}, ["physical", "practical"]),
                           apprPeak(oppSheet?.attributes || {}, ["physical", "practical"]), tol);
  // "craft" is depth: the best rank you can bring vs the best tier they can.
  const myTier = Math.max(0, ...(character?.abilities || []).map(a => Number(a.level) || 0));
  const theirTier = Math.max(0, ...((oppSheet?.skills || []).map(s => Number(s.tier) || 0)));
  const skill = APPR_REL(myTier, theirTier, tol);
  const threat = Number(def?.opponent?.threat) || 0;
  // CCODE-52 (Erik's model): the band is RELATIVE, not absolute. The old ladder read `threat >= 80 = deadly` for
  // everyone — so the same warpling was "deadly" to a level-20 character, and the world could never tell you that
  // you had outgrown a thing, nor that what is in front of you is far beyond you. "Your level sets the mean about
  // which the encounters revolve": the rung is threat ÷ YOUR power. Labels are Aevi's once authored (CCODE-52).
  // ⛔ CCODE-876 (Erik, S19: "lone enemies that would be very hard by yourself are now easy because you have help") — the companions fight beside
  // you, and the fight forecast already counts them; the band is read against the same group, or the card would call "deadly" what the forecast
  // prices as a third of your health. `content.group` is `groupNow()`; alone, it is your own power as before.
  const solo = characterPower(character, content.power || {});
  const group = Number(content.group?.size) > 1 && Number(content.group?.power) > solo ? content.group : null;
  const power = group ? Math.round(Number(group.power)) : solo;
  const byPower = threatBand(power, threat, content.threatBands || null);
  // ⛔ CCODE-880 (P122): the fight played out speaks first; the power ratio is the fallback
  const byForecast = forecastRung(content.forecast || null, content.forecastRungs, content.threatBands);
  const rung = byForecast ? { ...byForecast, ratio: byPower.ratio, power: byPower.power, threat: byPower.threat } : byPower;
  const band = rung.label;
  const against = [skill, prowess].filter(r => r === "high").length;
  const counsel = against === 2 ? "They have the better of you on both counts — this is a fight you may not win."
    : against === 1 ? "They have an edge on you. Winnable, but it will cost."
    : (skill === "low" && prowess === "low") ? "You have the better of them on both counts."
    : "An even contest.";
  // CCODE-52: on the hard rungs the BAND's counsel wins — "do not fight this" outranks a craft-vs-prowess compare,
  // and this is the line that has to stop a player walking into a death.
  //
  // ⛔ SNG-586 — AND IT HAS TO WIN AT THE OTHER END TOO. With the ratio ladder finally readable, Erik's
  // Churn-Revel came out "beneath notice" while this line still said "An even contest" — the panel
  // contradicting itself in two adjacent rows, which is the same defect the always-deadly band had, seen from
  // the easy side. ⚠️ The craft-vs-prowess compare is the interesting reading in the MIDDLE, where the fight
  // is genuinely in doubt; at either extreme the power gap is the whole story and the band should say it.
  // ⛔ CCODE-875 (Erik, U53: "make the card honest") — AND AT EVERY RUNG BUT THE MIDDLE. "Modest" sat beside "this is a fight you may not
  // win", and "serious" beside "An even contest": a level-1 holds rank 1, so any foe of tier 2 or more reads as out-crafting them, while the
  // band, which weighs the whole of both, says otherwise. The band speaks for itself everywhere but "even", where the fight really is in
  // doubt and the craft-and-body compare is the reading. The compare's own two lines stay on the card either way.
  // ⛔ CCODE-1159 (Aevi's P180, F427): …and with people beside you, "even" is the group's word, so a compare of you alone can't be its advice: "an even match against you and the 3 with you", then "they have an edge on you"
  const finalCounsel = rung.key !== "even" ? (rung.counsel || counsel) : !group ? counsel : against === 2 ? "Alone you would likely lose this. Together it is even." : against === 1 ? "Alone, they'd have the edge. Together it is even." : rung.counsel || counsel;
  return { skill, prowess, disposition: dispositionOf(def, content), threat: band, threatScore: threat,
    power, band: rung, counsel: finalCounsel,
    solo, group: group ? { size: group.size, power } : null, byForecast: !!byForecast, byPower: byPower.key,
    // ⛔ CCODE-879 (Aevi's F319: "'407' is nobody's word"). The power a foe is weighed against is the engine's sum, not anybody's measure, so
    // the band names WHO it is weighed against and drops the sum; the foe's own threat stays. `power` stays on the result for the code.
    lines: [{ label: "how they stand to you", rel: rung.key, text: `${rung.label} — threat ${threat} against ${group ? `you and the ${group.size - 1} with you` : "you"}` },
            { label: "craft", rel: skill, text: group ? `Against you alone, their craft is ${APPR_ALONE[skill]}` : `Their craft ${APPR_WORD[skill]}` },
            { label: "prowess", rel: prowess, text: group ? `Against you alone, their physical prowess is ${APPR_ALONE[prowess]}` : `Their physical prowess ${APPR_WORD[prowess]}` }] };
}
