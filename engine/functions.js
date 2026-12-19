// functions.js — SNG-124: the FUNCTION FAMILIES as a first-class, legible axis over the skill system.
// SNG-092 authored `function_vocabulary.json` — 8 families, 24 verbs — and every ability carries a
// `functions: [verb…]` array, but nothing SURFACED which of the 8 a kit covers or lacks. This inverts
// the vocabulary (verb→family), measures a character's coverage, and recommends skills that fill the
// gaps / suit the build. Pure.
//
// NOTE (spec↔data reconciliation): the spec named the families HARM/RESTORE/CONTROL/MAKE/KNOW/HIDE/
// WARD/EMPOWER, but the AUTHORED data groups the same 24 verbs as HARM/RESTORE/PROTECT/KNOW/SHAPE/
// INFLUENCE/MOVE/SUSTAIN. The content is canon — this reads the real families so an ability's `functions`
// verbs always map correctly.

import { traditionOf } from "./traditions.js";

/** Invert `function_vocabulary.json` → { families:[names], verbToFamily:{verb:family}, byFamily:{family:[verbs]} }.
 *  Tolerant of the authored shape (families → array of {verb,…} OR array of verb strings). Pure. */
export function buildFunctionIndex(vocab = {}) {
  const fams = vocab?.families || {};
  const families = Object.keys(fams);
  const verbToFamily = {}, byFamily = {};
  for (const fam of families) {
    const list = Array.isArray(fams[fam]) ? fams[fam] : [];
    byFamily[fam] = list.map(v => (typeof v === "string" ? v : v?.verb)).filter(Boolean);
    for (const verb of byFamily[fam]) verbToFamily[verb] = fam;
  }
  return { families, verbToFamily, byFamily };
}

/** The family of a single verb (or null). */
export function familyOfVerb(verb, index) { return index?.verbToFamily?.[String(verb)] || null; } // registry:internal

/** The set of families an ability engages, from its `functions` verb array. Returns string[] (deduped). */
export function familiesOfAbility(ability, index) {
  const verbs = Array.isArray(ability?.functions) ? ability.functions : [];
  return [...new Set(verbs.map(v => familyOfVerb(v, index)).filter(Boolean))];
}

/** SNG-124: which of the 8 families a character's KIT covers vs lacks. Reads each owned ability's
 *  `functions` (resolved through the catalog). Returns { byFamily:{fam:count}, covered:[fam], missing:[fam] }. */
export function functionCoverage(character, catalog = {}, index) {
  const families = index?.families || [];
  const byFamily = Object.fromEntries(families.map(f => [f, 0]));
  for (const owned of character?.abilities || []) {
    const ab = catalog[owned.abilityId];
    for (const fam of familiesOfAbility(ab, index)) if (fam in byFamily) byFamily[fam]++;
  }
  const covered = families.filter(f => byFamily[f] > 0);
  const missing = families.filter(f => byFamily[f] === 0);
  return { byFamily, covered, missing };
}

// SNG-124: a light hint from a play-style tendency to the function family it leans toward — used only to
// nudge "suits how you play" recommendations; never a hard rule.
const TENDENCY_FAMILY = {
  strategic: "KNOW", cerebral: "KNOW", cautious: "PROTECT", physical: "HARM", risky: "HARM",
  ruthless: "HARM", social: "INFLUENCE", carousing: "INFLUENCE", generous: "RESTORE"
};

/** CCODE-830 (Aevi, 12-14: four Agility crafts for a Verist with Agility 3): HOW GOOD THEY ARE AT WHAT A CRAFT ROLLS. `rolls` is `craftRolls` of it. `side`: "weak" or "strong" beside the rest of them, or null in the
 *  middle, and for somebody who is the same at everything. Null when nothing says. Pure. */
export function handFor(character, rolls) {
  if (!rolls) return null;
  const subs = character?.subAttributes || {}, own = (rolls.subs || []).map(s => [s.sub, Number(subs[s.sub])]).filter(([, v]) => Number.isFinite(v)), all = own.length ? subs : character?.attributes || {};
  const [name, value] = own.length ? own.reduce((a, b) => (b[1] > a[1] ? b : a)) : [rolls.attribute, Number(all[rolls.attribute])], every = Object.values(all).map(Number).filter(Number.isFinite);
  if (!Number.isFinite(value) || every.length < 2) return null;
  const mean = every.reduce((a, b) => a + b, 0) / every.length;
  return { name, value, side: value <= mean - 1 ? "weak" : value >= mean + 1 ? "strong" : null };
}

/** ⛔ CCODE-976 (Aevi's P172, F408): A CRAFT IS IN THEIR HANDS VERB BY VERB. Steady the Soul empowers and resists on Presence and heals on Rapport; `handFor` gives the
 *  better (Rapport 7, "strong for them") and the suggestion was sold on a gap its Presence verbs fill, at Presence 4. Each sub it rolls, with the verbs that roll it,
 *  in the craft's own order (the first is what a choice rolls when nothing names another, `rollForChoice`). [] with nothing to say. Pure. */
export function handsFor(character, rolls) {
  const subs = character?.subAttributes || {}, every = Object.values(subs).map(Number).filter(Number.isFinite);
  if (!rolls || every.length < 2) return [];
  const mean = every.reduce((a, b) => a + b, 0) / every.length;
  return (rolls.subs || []).map(s => ({ sub: s.sub, verbs: s.verbs || [], value: Number(subs[s.sub]) })).filter(h => Number.isFinite(h.value))
    .map(h => ({ ...h, side: h.value <= mean - 1 ? "weak" : h.value >= mean + 1 ? "strong" : null }));
}

/** SNG-124: recommend 2–max learnable skills, scored on GAP (fills a missing family — highest value),
 *  CLASS (a primary-domain native by-right basic), STYLE (its family suits the player's top tendency),
 *  and ASPIRATION (ripe → ready + free). Pure over the supplied learnable RECORDS + signals.
 *  `opts`: { fnIndex, traditionIndex, primary, ripe:Set<id>, tendencies:{id:score}, effectiveCost:fn, max }. */
export function recommendSkills(character, learnable = [], opts = {}) {
  const { fnIndex, traditionIndex = null, primary = character?.domains?.primary || null, ripe = new Set(), tendencies = character?.tendencies || {}, effectiveCost = null, hand = null, max = 4 } = opts;
  const coverage = functionCoverage(character, opts.catalog || {}, fnIndex);
  const missing = new Set(coverage.missing);
  const topTendencies = Object.entries(tendencies).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => t);
  const styleFamilies = new Set(topTendencies.map(t => TENDENCY_FAMILY[t]).filter(Boolean));

  const scored = learnable.filter(ab => ab && ab.id).map(ab => {
    const fams = familiesOfAbility(ab, fnIndex);
    const trad = traditionIndex ? traditionOf(ab, traditionIndex) : null;
    const isPrimaryNative = !!primary && trad === primary && ab.nativeOrCombination === "native";
    const fillsGap = fams.some(f => missing.has(f));
    const gapFamily = fams.find(f => missing.has(f)) || null;
    const suitsStyle = fams.some(f => styleFamilies.has(f));
    const isRipe = ripe.has(ab.id);
    let score = 0;
    if (isRipe) score += 4;         // practiced toward + free to learn
    if (fillsGap) score += 3;        // the highest-value axis (spec): a balanced kit
    if (isPrimaryNative) score += 2; // your people's by-right basics
    if (suitsStyle) score += 1;      // how you play
    const held = hand?.(ab) || null;  // CCODE-830: and whether it would work in their hands
    if (held?.side === "weak") score -= 2; else if (held?.side === "strong" && score) score += 1;
    const why = isRipe ? "ready to learn — you've practiced toward it"
      : fillsGap ? `fills your ${gapFamily} gap`
      : isPrimaryNative ? `a ${prettyTrad(trad)} basic, ${String(character?.origin || "").toLowerCase() === String(trad || "").toLowerCase() ? "from your own people" : "your strongest domain"}`   // CCODE-890 (Aevi's P102/F287): Maren is a Threnodist with Figurist her first domain
      : suitsStyle ? "suits how you play"
      : "a craft within your reach";
    const gaps = fams.filter(f => missing.has(f)).map(f => ({ family: f, verb: (ab.functions || []).find(v => familyOfVerb(v, fnIndex) === f) || null }));
    return { abilityId: ab.id, name: ab.name || ab.id, families: fams, why, score, cost: effectiveCost ? effectiveCost(ab) : (ab.energyCost ?? null), gaps, ripe: isRipe, ...(held ? { hand: held } : {}) };
  }).filter(s => s.score > 0);

  scored.sort((a, b) => b.score - a.score || (a.cost ?? 99) - (b.cost ?? 99));
  // ⛔ CCODE-749 (Aevi's U6, F31): a kit with three gaps was shown four crafts for the same one, each tagged with the first family on its list. A
  // gap already answered by a craft above stops counting, so the next pick goes to one still open, and the tag names the function that does it
  // ("Open fills your MOVE gap") because the chips beside it show functions, never families.
  const picked = [], answered = new Set(), pool = [...scored];
  while (pool.length && picked.length < max) {
    const worth = s => s.score - (s.gaps.length && s.gaps.every(g => answered.has(g.family)) ? 3 : 0);
    const next = pool.reduce((best, s) => (worth(s) > worth(best) ? s : best), pool[0]);
    pool.splice(pool.indexOf(next), 1);
    const gap = next.gaps.find(g => !answered.has(g.family)) || null;
    if (!next.ripe && next.gaps.length) next.why = gap ? `fills your ${gap.family} gap${gap.verb ? ` (${prettyTrad(gap.verb)})` : ""}` : `another way to ${next.gaps[0].family}`;
    if (next.hand?.side === "weak") next.why += `, though it rolls on your ${prettyTrad(next.hand.name)}, which is ${next.hand.value}`;
    for (const g of next.gaps) answered.add(g.family);
    const { gaps, ripe: _r, ...rest } = next; picked.push(rest);
  }
  return picked;
}

function prettyTrad(t) { return String(t || "").replace(/[-_]+/g, " ").replace(/\b\w/g, c => c.toUpperCase()); }

/** SNG-192 §4: the function FAMILIES an archetype leans on — its `coreFunctions` verbs mapped through the
 *  vocabulary (e.g. Shadow's conceal/move/reveal → INFLUENCE/MOVE/KNOW). A lens, never a class: this only
 *  BIASES the suggestions toward the recognisable shape, and the player changes any of it. Pure.
 *  `coreFunctions` comes from `CONTENT.classArchetypes` (class_archetypes.json) — the content→engine edge. */
export function archetypeFamilies(coreFunctions = [], index) {
  const out = new Set();
  for (const verb of coreFunctions || []) { const fam = familyOfVerb(verb, index); if (fam) out.add(fam); }
  return out;
}

/** SNG-192 §3: creation suggestions, each with a REASON drawn from the player's OWN input. recommendSkills
 *  scores coverage + native + play-style, but a fresh character has no play-style yet — so the signal that
 *  matters at creation is the PROLOGUE (a revealed preference: the paths the player actually chose), with
 *  the bio as a lighter, honest nudge. Grants are excluded upstream (never suggest what is already free).
 *  Only crafts that earn a reason are returned — a suggestion without a reason is just a different wall. Pure. */
const NTH = ["the first", "the second", "the third", "the fourth"];
export function suggestForCreation({ learnable = [], character = {}, prologueTags = {}, bio = {}, fnIndex = null, traditionIndex = null, catalog = {}, primary = null, archetypeFams = null, archetypeVerbs = null, archetypeName = null, max = 5 } = {}) {
  const base = recommendSkills(character, learnable, { fnIndex, traditionIndex, primary, catalog, max: learnable.length });
  const byId = new Map(base.map(s => [s.abilityId, s]));
  const favTrad = Object.entries(prologueTags || {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const favOf = trad => favTrad.find(([t]) => t === trad)?.[1] || 0;
  const bioText = Object.values(bio || {}).filter(v => typeof v === "string").join(" ").toLowerCase();
  const lens = archetypeFams instanceof Set && archetypeFams.size ? archetypeFams : null; // SNG-192 §4: the archetype lens biases, never gates
  const scored = learnable.filter(ab => ab && ab.id).map(ab => {
    const s = byId.get(ab.id) || { abilityId: ab.id, name: ab.name || ab.id, families: familiesOfAbility(ab, fnIndex), score: 0, why: "a craft within your reach", cost: ab.energyCost ?? null };
    const fams = familiesOfAbility(ab, fnIndex);
    const trad = traditionIndex ? traditionOf(ab, traditionIndex) : null;
    let bonus = 0, why = null;
    // ⛔ CCODE-1165 (Aevi's P181, F430): A SHAPE IS ITS OWN VERBS, IN ITS OWN ORDER. Seer's two were turned into Know and Influence, every craft in either got the same three points, and price decided: five shapes of six gave one list
    const own = (archetypeVerbs || []).map((v, i) => ({ v, i })).filter(x => (ab.functions || []).some(f => (typeof f === "string" ? f : f?.verb) === x.v)), does = own[0] || null;
    if (does) { bonus += 6 - Math.min(3, does.i) + Math.min(2, own.length - 1); why = `${NTH[does.i] || "one more"} thing ${((n) => `${/^[aeiou]/.test(n) ? "an" : "a"} ${n}`)(String(archetypeName || "shape").split(" / ")[0].toLowerCase())} does: ${does.v}`; }
    else if (lens && fams.some(f => lens.has(f))) { bonus += archetypeVerbs ? 1 : 3; why = `fits the ${archetypeName || "chosen"} path`; } // the explicit shape the player chose — the strongest steer
    const n = favOf(trad);
    if (n > 0) { bonus += 2 + Math.min(3, n); if (!why) why = `you took the ${prettyTrad(trad)} path ${n === 1 ? "once" : n + " times"} in your prologue`; }
    else if (bioText) { const hit = String(ab.name || "").toLowerCase().split(/[\s—-]+/).find(w => w.length > 3 && bioText.includes(w)); if (hit) { bonus += 2; if (!why) why = "it echoes what you wrote about yourself"; } }
    return { ...s, score: (s.score || 0) + bonus, why: why || s.why, verb: does?.v || null };
  }).filter(s => s.score > 0);
  scored.sort((a, b) => b.score - a.score || (a.cost ?? 99) - (b.cost ?? 99));
  if (!archetypeVerbs?.length) return scored.slice(0, Math.max(0, max)).map(({ verb, ...s }) => s);
  // …and a list that does one thing five times is one suggestion: a verb shown twice counts for less, so the shape's other verbs come in. The first keeps its lead
  const out = [], shown = {}, pool = [...scored], worth = (s) => s.score - (s.verb ? Math.max(0, (shown[s.verb] || 0) - (s.verb === archetypeVerbs[0] ? 2 : 0)) * 3 : 0);
  while (pool.length && out.length < max) { const next = pool.reduce((m, s) => (worth(s) > worth(m) ? s : m), pool[0]); pool.splice(pool.indexOf(next), 1); if (next.verb) shown[next.verb] = (shown[next.verb] || 0) + 1; const { verb, ...s } = next; out.push(s); }
  return out;
}

// SNG-124: the 8-family display system — a stable color + glyph per family (added as CSS `.fn-fam-*`
// classes; this map is the single source the badges/wheel read). Function ≠ tradition, its own palette.
export const FUNCTION_FAMILIES = ["HARM", "RESTORE", "PROTECT", "KNOW", "SHAPE", "INFLUENCE", "MOVE", "SUSTAIN"];
// SNG-129: glyphs chosen to visually PAIR with each family's node shape (◆ ✚ ⬟ ◯ ▲ ⬢ ▸ ▬) so the filter
// chips read as the same family the wheel silhouettes do.
export const FAMILY_GLYPH = { HARM: "◆", RESTORE: "✚", PROTECT: "⬟", KNOW: "◯", SHAPE: "▲", INFLUENCE: "⬢", MOVE: "▸", SUSTAIN: "▬" };
// SNG-124 Phase B: the family colors as raw values (for SVG fills on the wheel — the CSS classes cover DOM).
export const FAMILY_COLOR = { HARM: "#e58a7a", RESTORE: "#8fc06e", PROTECT: "#e0b25a", KNOW: "#6fb0d8", SHAPE: "#d99a5a", INFLUENCE: "#b48fd0", MOVE: "#5fc0b6", SUSTAIN: "#9aa2ad" };
// SNG-129 (LOCKED): shape carries the PRIMARY family (redundant with color, for accessibility). The app
// renders the SVG silhouette from this kind; a family-less node falls back to "circle".
export const FAMILY_SHAPE = { HARM: "diamond", RESTORE: "cross", PROTECT: "shield", KNOW: "ring", SHAPE: "triangle", INFLUENCE: "hexagon", MOVE: "chevron", SUSTAIN: "capsule" };
export function shapeOfFamily(family) { return FAMILY_SHAPE[family] || "circle"; }
/** The CSS class suffix for a family (lower-case) — `.fn-fam-harm`, etc. */
export function familyClass(family) { return `fn-fam-${String(family || "").toLowerCase()}`; }
