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
import { upCfg, standingAnswers, reflexFor, rollReflex, plainWorking } from "./activecrafts.js";   // ⛔ CCODE-924: what is up, and the ward thrown up by reflex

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

/** ⛔ CCODE-922 — THE TAGS THEIR GEAR IS WEIGHED BY. On its own ground it is the act's own work, so their tools for it help them as yours help
 *  you (a racer's boots, a climber's rope). Seeing through it is noticing (a lens, a ledger to check against); standing firm is keeping
 *  one's footing (a calming draught, a token of office). The words are the catalogue's own `bonusTags`. Pure. */
const GEAR_FOR = { see: ["investigate", "read", "analyze", "scout", "attend", "focus"], firm: ["calm", "discipline", "focus", "meditate", "negotiate", "bargain"] };   // not "ward": a warded brigandine guards a body, not a mind
export function resistGearTags(action = {}, r = resistWith(action)) {
  return r.key === "ground" ? [...(action.tags || []), ...(action.intentTags || [])].map(t => String(t).toLowerCase()) : GEAR_FOR[r.key] || [];
}

/** ⛔ CCODE-924 — WHAT THEY WEAR IS ALWAYS ON (Erik: "worn items would be a constant effect"). Two ways a thing they carry helps, the best one
 *  counting, as two coats are not two coats (`equipmentBonus`, `wornSoakLayers`):
 *    it fits the work   its `bonusTags` fit how they resist (CCODE-922);
 *    it wards it off    a `soakLayers` kind that answers the kind of harm the working deals (oiled leathers against decay). A ward's first rank
 *                       moves the roll (Erik's ladder, `wardLadder` r1 "resist"), and an item has no rank, so it is the same step a tool is.
 *  Carried counts until items are marked worn (po/BACKLOG.md, 12-16). Returns `{bonus, items, why}`. Pure. */
export function resistGear(body, action = {}, r = resistWith(action), working = [], rules = {}) {
  const fits = rules?.baseChance ? equipmentBonus(body, resistGearTags(action, r), rules, r.attribute) : { bonus: 0, helpers: [] };
  const kinds = new Set(working.flatMap(w => w.kinds || [])), per = Number(rules?.baseChance?.equipmentBonus ?? 5);
  const warding = kinds.size ? (body?.inventory || []).find(it => (Array.isArray(it?.soakLayers) ? it.soakLayers : []).some(l => Number(l?.value) > 0
    && (Array.isArray(l.types) ? l.types : [l.type]).some(t => t && kinds.has(String(t))))) : null;
  if (warding && per > (fits.bonus || 0)) return { bonus: per, items: [warding.customName || warding.name], why: "wards" };
  return fits.bonus ? { bonus: fits.bonus, items: fits.helpers, why: "fits" } : { bonus: 0, items: [], why: null };
}

/** THEIR SIDE: their own odds at resisting, from their own sheet and what they wear and carry. No band: a band is how hard the task is, and
 *  they are not the one doing it. ⛔ CCODE-924 (Erik: "just because someone HAS a skill doesn't mean they have it active. so using a skill on
 *  someone usually doesn't get a skill as part of the resist"): no craft counts for being known. One counts only when it stands against the
 *  working (`counted`, from activecrafts.js: always on, up, or thrown up by reflex), the best rank, as a fight's declaration carries its rank.
 *  `person` is a body with `sheet` and `inventory` (`jobPersonFor`). Returns their capped chance, their total before the cap, and how. Pure. */
export function resistStack(person, action = {}, rules = {}, sb = null, { working = [], counted = [] } = {}) {
  const r = resistWith(action);
  const body = { attributes: person?.sheet?.attributes || {}, subAttributes: person?.sheet?.subAttributes || {}, energy: 100, alignment: {}, skills: {}, inventory: Array.isArray(person?.inventory) ? person.inventory : [] };
  const top = [...(counted || [])].filter(Boolean).sort((a, b) => (Number(b.rank) || 1) - (Number(a.rank) || 1))[0] || null, rank = top ? Math.max(1, Number(top.rank) || 1) : 0;
  const gear = resistGear(body, action, r, working, rules);
  const ctx = { character: body, action: { label: `${person?.short || person?.name || "they"} resist`, attribute: r.attribute, subAttribute: r.subAttribute, abilityLevel: rank, tags: [], axes: {} }, location: null, rules, aptitudeMods: {}, equipmentBonus: gear.bonus };
  const chance = successChance(ctx);
  return { chance, raw: ctx._breakdown?.clampedFrom ?? chance, ...r, rank, craft: top ? { id: top.id || null, name: top.name || top.id, rank, why: top.why || null, until: top.until ?? null } : null,
    gear: gear.bonus ? { bonus: gear.bonus, items: gear.items, why: gear.why } : null, breakdown: ctx._breakdown || null };
}

/** ⛔ CCODE-924 — THEIR WHOLE SIDE OF A WORKING: what stands against it now (always on, or up), and what a reflex may add: a craft for guarding
 *  that answers it, better than what stands, thrown up if they feel it coming (`reflexFor`). `working` is `workingOf(...)`, empty for a plain
 *  act. ⛔ CCODE-925 (Erik: "Yes, add it"): a plain act meets a craft they have up too, when it answers what the act deals (`plainWorking`:
 *  talked round, feeling; fooled, deception; on its own ground, nothing); never a reflex, as there is no working to feel coming.
 *  Returns `resistStack`'s answer with `reflex: {craft, sense, raise, chance, entry, with}` or null. */
export function resistAgainst(person, action = {}, rules = {}, sb = null, { working = [], catalog = {}, now = 0, families = null, cm = null } = {}) {
  const cfg = upCfg(rules), meets = working.length ? working : plainWorking(resistWith(action).key, cfg), standing = standingAnswers(person, meets, { catalog, now, families });
  const base = resistStack(person, action, rules, sb, { working: meets, counted: standing });
  const rf = working.length ? reflexFor(person, working, { catalog, families, now, cm, cfg }) : null;
  const better = rf && rf.craft.rank > (base.craft?.rank || 0) ? rf : null;
  return { ...base, reflex: better ? { ...better, with: resistStack(person, action, rules, sb, { working, counted: [{ ...better.craft, why: "reflex" }] }) } : null };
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
/** ⛔ AEVI P155 (F378: "no match for this" over Egan, 40 against Ysenkar's 35). The ceiling leaves a low number its own whoever is in the way, so the roll
 *  being the character's own says nothing about who is stronger. Outmatched is only somebody whose number is under the character's. A save's old receipt
 *  without the two numbers reads as before. Pure. */
export function outmatched(theirRaw, myRaw) {
  const t = Number(theirRaw), m = Number(myRaw);
  return theirRaw == null || myRaw == null || !Number.isFinite(t) || !Number.isFinite(m) ? true : t < m;
}
export function againstOdds(myChance, myRaw, theirRaw, rules = {}) {
  const odds = opposedOdds(myRaw, theirRaw, rules), mine = Math.round(Number(myChance) || 0);
  if (odds.win * 100 < mine) return { ...odds, contest: true };
  return { ...odds, contest: false, pct: mine, partialPct: Math.max(0, Math.min(Math.round(Number(rules?.d100?.partialBand ?? 15)), 100 - mine)) };
}

/** ROLL IT AGAINST THEM, WITH THE CEILING (CCODE-920): the contest when they are a match for it, else the character's own roll, with who was in the
 *  way beside it (`opposed.noMatch`). Same receipt either way. ⛔ CCODE-924: the reflex is rolled first, when there is one: whether they felt the
 *  working, and whether their ward went up in time (`opposed.reflex`); if it did, they resist with it. Pure, `rng` injected. */
export function resolveAgainst(ctx, them = {}, rng = Math.random) {
  const rolled = them.reflex ? rollReflex(them.reflex, rng) : null;
  const side = rolled?.raised && them.reflex.with ? { ...them, ...them.reflex.with } : them, reflex = rolled ? { ...rolled, until: rolled.raised ? them.reflex.entry?.until ?? null : null } : null;
  const probe = { ...ctx }, chance = successChance(probe), myRaw = probe._breakdown?.clampedFrom ?? chance;
  const pick = againstOdds(chance, myRaw, side.raw, ctx.rules);
  if (pick.contest) { const r = resolveOpposed(ctx, side, rng); return reflex ? { ...r, opposed: { ...r.opposed, reflex } } : r; }
  const r = resolveAction(ctx, rng);
  return { ...r, opposed: { id: side.id ?? null, name: side.name || "they", level: side.level ?? null, resist: side.subAttribute || side.attribute || null, how: side.how || null,
    craft: side.craft?.name || null, craftWhy: side.craft?.why || null, gear: side.gear?.items?.[0] || null, chance: side.chance ?? null, raw: side.raw ?? null, myRaw, noMatch: true, odds: pick.pct,
    outmatched: outmatched(side.raw, myRaw),   // ⛔ AEVI P155 (F378): only somebody under the character's number is "no match"; one at or over it holds, and it was hard enough already
    ...(reflex ? { reflex } : {}) } };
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
      craft: them.craft?.name || null, craftWhy: them.craft?.why || null, gear: them.gear?.items?.[0] || null,   // CCODE-922/923: what they resisted with, and why that craft
      roll: theirRoll, chance: them.chance ?? null, raw: them.raw ?? null, margin: theirMargin, myRaw, myMargin, odds: odds.pct } };
}
