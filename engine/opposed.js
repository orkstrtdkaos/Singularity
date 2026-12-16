// engine/opposed.js — ⛔ CCODE-916: AN ACT AGAINST A PERSON IS AN OPPOSED CHECK, rolled as a fight's exchange is.
//
// Erik, 12-15: "the equal should follow the rules of the opposed checks in fight and challenges." CCODE-915 took a level-L person's
// threat off the act (about 0.6 a level), which made a strong person a wall and an equal almost nothing: a level-13 character read 95
// with a level-12 against them. A fight does not price its foe that way. Each side stacks its own odds, rolls its own d100, and the
// bigger margin (its total less its roll, taken BEFORE the cap, CCODE-40) wins the exchange; equals meet at even odds at any level.
// This is that rule for an act: the character's odds against their own d100, the person's odds at resisting against theirs.
//
// The five ways it lands keep their meaning, so the receipt, the storyteller and everything that reads a degree read this unchanged:
// the character's margin beats theirs = success; a narrow loss, within the partial band = partial; anything worse = failure; and the
// same second roll a lone act takes turns a success or a failure critical. Pure, `rng` injected.

import { successChance, critProfile, resolveAction } from "./resolve.js";
import { pDiffExceeds } from "./skill_battle.js";
import { equipmentBonus } from "./inventory.js";   // ⛔ CCODE-922: their gear helps them as yours helps you

const PARENT = { insight: "mental", reason: "mental", rapport: "social", presence: "social", strength: "physical", agility: "physical", craft: "practical", wits: "practical" };
const SEE_THROUGH = /^(?:deceive|lie|feint|bluff|trick|sneak|hide|stealth|steal|disguise|pickpocket)$/;
const STAND_FIRM = /^(?:persuade|charm|negotiate|threaten|intimidate|coerce|command|order|plead|appeal|request|ask|seduce|flirt|woo|haggle|bargain|demand|menace|extort)$/;

/** What they resist WITH: a lie or a hidden step is seen through (their insight), being moved or made to is stood against (their
 *  presence), and anything else is met on its own ground: a race is agility against agility, a shove strength against strength. Pure. */
export function resistWith(action = {}) {
  const tags = [...(action.tags || []), ...(action.intentTags || [])].map(t => String(t).toLowerCase());
  if (tags.some(t => SEE_THROUGH.test(t))) return { key: "see", attribute: "mental", subAttribute: "insight", how: "seeing through it" };
  if (tags.some(t => STAND_FIRM.test(t))) return { key: "firm", attribute: "social", subAttribute: "presence", how: "standing firm" };
  const sub = PARENT[action.subAttribute] ? action.subAttribute : null;
  return { key: "ground", attribute: sub ? PARENT[sub] : (action.attribute || "practical"), subAttribute: sub, how: "meeting it on its own ground" };
}

/** ⛔ CCODE-922 — THE CRAFT THEY RESIST WITH IS ONE FOR RESISTING, chosen as a fight chooses it: by what it is FOR. Erik: "make sure the
 *  active skills and worn gear are accounted for in the opposed rolls." CCODE-916 took their best craft on that attribute, so a strike on
 *  presence helped somebody stand against being persuaded. A fight reads a foe's resistance by function (`senseResistOf`: their concealing
 *  craft, CCODE-51), and so does this, from the fight's own lists (`sb`, `skill_battle_system.json` engine):
 *    seeing through it — a craft that reads (`senseStep.senseFunctions`: reveal, foresee, track);
 *    standing firm     — a craft that guards (`functionMatchup.defensiveFunctions`: shield, ward, resist);
 *    its own ground    — a craft on that attribute that is not an attack (`persistentEffects.attackFunctions`).
 *  The best rank among them. Null when none fits. Pure. */
export function resistCraft(person, r = {}, sb = null) {
  const e = sb?.engine || sb || {};
  const see = e.senseStep?.senseFunctions || ["reveal", "foresee", "track"], firm = e.functionMatchup?.defensiveFunctions || ["shield", "ward", "resist"];
  const attack = e.persistentEffects?.attackFunctions || ["strike", "break"];
  const fn = s => String(s?.function || "").toLowerCase();
  const fits = r.key === "see" ? s => see.includes(fn(s)) : r.key === "firm" ? s => firm.includes(fn(s))
    : s => (r.subAttribute ? s.subAttribute === r.subAttribute : s.attribute === r.attribute) && !attack.includes(fn(s));
  const best = (person?.skills || []).filter(s => s && fits(s)).sort((a, b) => (Number(b.rank) || 1) - (Number(a.rank) || 1))[0];
  return best ? { id: best.id || null, name: best.name || best.id || fn(best), function: fn(best), rank: Math.max(1, Number(best.rank) || 1) } : null;
}

/** ⛔ CCODE-922 — THE TAGS THEIR GEAR IS WEIGHED BY. On its own ground it is the act's own work, so their tools for it help them as yours help
 *  you (a racer's boots, a climber's rope). Seeing through it is noticing (a lens, a ledger to check against); standing firm is keeping
 *  one's footing (a calming draught, a token of office). The words are the catalogue's own `bonusTags`. Pure. */
const GEAR_FOR = { see: ["investigate", "read", "analyze", "scout", "attend", "focus"], firm: ["calm", "discipline", "focus", "meditate", "negotiate", "bargain"] };   // not "ward": a warded brigandine guards a body, not a mind
export function resistGearTags(action = {}, r = resistWith(action)) {
  return r.key === "ground" ? [...(action.tags || []), ...(action.intentTags || [])].map(t => String(t).toLowerCase()) : GEAR_FOR[r.key] || [];
}

/** THEIR SIDE: their own odds at resisting, from their own sheet and their best craft on that ground, as a fight's declaration
 *  carries its rank. No band: a band is how hard the task is, and they are not the one doing it. `person` is a body with `sheet`
 *  and `skills` (`jobPersonFor`). Returns their capped chance, their total before the cap, and how they resist. Pure. */
export function resistStack(person, action = {}, rules = {}, sb = null) {
  const r = resistWith(action);
  const body = { attributes: person?.sheet?.attributes || {}, subAttributes: person?.sheet?.subAttributes || {}, energy: 100, alignment: {}, skills: {}, inventory: Array.isArray(person?.inventory) ? person.inventory : [] };
  const craft = resistCraft(person, r, sb), rank = craft?.rank || 0;   // ⛔ CCODE-922: the craft they resist WITH, chosen by what it is for
  const gear = rules?.baseChance ? equipmentBonus(body, resistGearTags(action, r), rules, r.attribute) : { bonus: 0, helpers: [] };   // ⛔ CCODE-922: and what they wear and carry
  const ctx = { character: body, action: { label: `${person?.short || person?.name || "they"} resist`, attribute: r.attribute, subAttribute: r.subAttribute, abilityLevel: rank, tags: [], axes: {} }, location: null, rules, aptitudeMods: {}, equipmentBonus: gear.bonus };
  const chance = successChance(ctx);
  return { chance, raw: ctx._breakdown?.clampedFrom ?? chance, ...r, rank, craft, gear: gear.bonus ? { bonus: gear.bonus, items: gear.helpers } : null, breakdown: ctx._breakdown || null };
}

/** THE ODDS, as a fight prices an exchange (`estimateExchange`): the chance the character's margin beats theirs, from both totals
 *  before the cap. `partial` is the narrow loss inside the partial band. Pure. */
export function opposedOdds(myRaw, theirRaw, rules = {}) {
  const band = Math.max(0, Number(rules?.d100?.partialBand ?? 15)), g = Math.round((Number(theirRaw) || 0) - (Number(myRaw) || 0));
  const win = pDiffExceeds(g), partial = Math.max(0, pDiffExceeds(g - band) - win);
  return { win, partial, lose: Math.max(0, 1 - win - partial), pct: Math.round(win * 100), partialPct: Math.round(partial * 100) };
}

/** ⛔ CCODE-920 — THE ODDS OF DOING IT ALONE ARE THE CEILING. Erik, 12-16, shown that a weak person made an act easier than doing it with nobody
 *  there (Maren reading a careless Carol went from 70 to 82): "Use the ceiling." A person against an act can only make it harder. When the contest
 *  would be better for the character than their own number, they roll their own number, as if the person were not there; when it would be worse,
 *  the contest decides. `myChance` is the character's own chance for this act (capped, with the person named, so an easy act's floor and the
 *  own-work band stay off, P6/P17). The button, its order and the roll all ask this one question. Pure. */
export function againstOdds(myChance, myRaw, theirRaw, rules = {}) {
  const odds = opposedOdds(myRaw, theirRaw, rules), mine = Math.round(Number(myChance) || 0);
  if (odds.win * 100 < mine) return { ...odds, contest: true };
  return { ...odds, contest: false, pct: mine, partialPct: Math.max(0, Math.min(Math.round(Number(rules?.d100?.partialBand ?? 15)), 100 - mine)) };
}

/** ROLL IT AGAINST THEM, WITH THE CEILING (CCODE-920): the contest when they are a match for it, else the character's own roll, with who was in the
 *  way beside it (`opposed.noMatch`). Same receipt either way. Pure, `rng` injected. */
export function resolveAgainst(ctx, them = {}, rng = Math.random) {
  const probe = { ...ctx }, chance = successChance(probe), myRaw = probe._breakdown?.clampedFrom ?? chance;
  const pick = againstOdds(chance, myRaw, them.raw, ctx.rules);
  if (pick.contest) return resolveOpposed(ctx, them, rng);
  const r = resolveAction(ctx, rng);
  return { ...r, opposed: { id: them.id ?? null, name: them.name || "they", level: them.level ?? null, resist: them.subAttribute || them.attribute || null, how: them.how || null,
    craft: them.craft?.name || null, gear: them.gear?.items?.[0] || null, chance: them.chance ?? null, raw: them.raw ?? null, myRaw, noMatch: true, odds: pick.pct } };
}

/** ROLL IT. `ctx` is the character's (or whoever does the work), exactly as `resolveAction` takes it; `them` is `resistStack`'s answer
 *  plus who they are. Returns `resolveAction`'s receipt (roll, chance, degree, breakdown, crit) with `opposed` beside it: their roll,
 *  their chance, both margins and the odds it was at. Pure, `rng` injected. */
export function resolveOpposed(ctx, them = {}, rng = Math.random) {
  const { rules } = ctx;
  const chance = successChance(ctx), myRaw = ctx._breakdown?.clampedFrom ?? chance;
  const roll = Math.floor(rng() * 100) + 1, theirRoll = Math.floor(rng() * 100) + 1;
  const myMargin = myRaw - roll, theirMargin = (Number(them.raw) || 0) - theirRoll, gap = myMargin - theirMargin;
  const band = Math.max(0, Number(rules?.d100?.partialBand ?? 15));
  let degree = gap > 0 ? "success" : gap > -band ? "partial" : "failure";
  const crit = critProfile(ctx);
  let critRoll = null;
  if (degree === "success" || degree === "failure") {
    critRoll = Math.floor(rng() * 100) + 1;
    if (critRoll <= (degree === "success" ? crit.successChance : crit.failChance)) degree = degree === "success" ? "crit_success" : "crit_failure";
  }
  const cc = ctx.action?.craftCrit, said = side => (Array.isArray(cc) ? cc : (cc ? [cc] : [])).map(x => x?.[side]?.text).find(Boolean) || null;
  const critText = degree === "crit_success" ? said("success") : degree === "crit_failure" ? said("failure") : null;
  const odds = opposedOdds(myRaw, them.raw, rules);
  return { roll, chance, degree, action: ctx.action, breakdown: ctx._breakdown || null, critRoll, crit, ...(critText ? { critText } : {}),
    opposed: { id: them.id ?? null, name: them.name || "they", level: them.level ?? null, resist: them.subAttribute || them.attribute || null, how: them.how || null,
      craft: them.craft?.name || null, gear: them.gear?.items?.[0] || null,   // CCODE-922: what they resisted with
      roll: theirRoll, chance: them.chance ?? null, raw: them.raw ?? null, margin: theirMargin, myRaw, myMargin, odds: odds.pct } };
}
