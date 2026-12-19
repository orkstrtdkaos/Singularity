// traditions.js — SNG-055/059: THE GREAT CIRCLE domain-access model. All geometry (the 24-station
// ring, neighbours, antipodes, distances) is READ from content/packs/core/rules/traditions.json —
// NEVER hardcoded here. Pure + headless-testable: build an index once, then ask it questions.
//
// The model (traditions.json → domainAccessModel), by ring distance steps = min(|i-j|, 24-|i-j|):
//   0  primary   — full access, all tiers, no penalty
//   1  adjacent to primary — free (no penalty) EXCEPT capstones (tier IV–V): near a people ≠ of it
//      secondary (chosen) — up to tier III
//      tertiary (chosen, must be a ring-neighbour of secondary) — up to tier II
//   1+ adjacent to a chosen (secondary/tertiary) or 2+ steps away — allowed, SKILL-POINT PENALTY
//   12 antipode of primary or secondary — CLOSED (you can't hold both ends of your own axis)
//   folk traditions — OPEN to anyone in the Valley (the near-centre holds a little of everything)
// Braids/artifacts are the only sanctioned crossings (handled as combinations elsewhere).

import { abilityTier } from "./skilltree.js";
const romanTier = (n) => ["", "I", "II", "III", "IV", "V"][n] || n;   // a tier is said to a player the one way, on every line of a craft's card
/** Build the query index from the loaded traditions.json. Reads the ring from `theGreatCircle`
 *  + per-tradition `ring`/`distances`/`opposite`, and the ability→tradition reverse map from each
 *  tradition's `abilities` list. Folk traditions are marked OPEN. */
// ⛔ CCODE-333 — THE DOMAIN LAYER, AND `traditionOf` DOES NOT MOVE. Erik ruled READING B: the POLES REMAIN
// THE TRADITIONS and the 14 domains sit ABOVE them. So this is ADDITIVE — a Cogitant is still a Cogitant,
// and Cogitant is in the Mind domain. Nothing a content file names stops existing.
//
// ⚠️ `v2` DEFAULTS TO NULL AND EVERY EXISTING CALLER IS UNCHANGED. The reader ships before the field is
// depended on: with no v2 doc the index carries an empty domain map and `domainOf` returns null, which is
// exactly what every consumer written before today already handles.
export function buildTraditionIndex(file = {}, v2 = null) {
  const traditions = file.traditions || [];
  const folk = file.folkTraditions || [];
  const stations = file.theGreatCircle?.stations || [];
  const byId = {};
  const ringPos = {};
  const distances = {};
  const abilityToTradition = {};
  const folkIds = new Set(folk.map(f => f.traditionId));
  // SNG-202B: the ring is a projection of 12 bipolar axes — a tradition at position p and p+12 are the two
  // poles of one axis (umbral/dark at 0, blazeborn/light at 12). This map lets a craft's `axes` composition
  // (weights in that same abstract space) be projected onto the great circle: axisKey → the ring position of
  // each pole. `neg` = the FIRST-named pole (dark_light → dark), `pos` = the second (→ light).
  const axisPoles = {};
  for (const s of stations) if (s.traditionId != null && Number.isFinite(s.position)) ringPos[s.traditionId] = s.position;
  for (const t of traditions) {
    byId[t.traditionId] = t;
    if (t.ring && Number.isFinite(t.ring.position)) ringPos[t.traditionId] = t.ring.position;
    if (t.distances) distances[t.traditionId] = t.distances;
    for (const ab of t.abilities || []) abilityToTradition[ab] = t.traditionId;
    const pos = t.ring?.position ?? ringPos[t.traditionId];
    if (typeof t.axis === "string" && t.axis.includes("_") && typeof t.pole === "string" && Number.isFinite(pos)) {
      const [A, B] = t.axis.split("_");
      axisPoles[t.axis] = axisPoles[t.axis] || {};
      if (t.pole === A) axisPoles[t.axis].neg = pos;
      else if (t.pole === B) axisPoles[t.axis].pos = pos;
    }
  }
  for (const f of folk) { byId[f.traditionId] = f; for (const ab of f.abilities || []) abilityToTradition[ab] = f.traditionId; }
  // ⚠️ THE SECT TABLE IS THE ONE SOURCE. `traditions_v2.json` names each domain's sects as
  // [sectName, poleTraditionId, powerSource], so tradition→domain is DERIVED from it and never stored
  // per-ability. ⛔ 412 copies of a lookup is the defect this project pays for most; the 21 abilities that
  // carry `traditionV2` are a CROSS-CHECK against this table, not a second source of truth.
  const domainOfTrad = {}, domainById = {}, sectName = {};
  for (const [dom, rec] of Object.entries(v2?.traditions || {})) {
    domainById[dom] = rec;
    for (const s of (rec.sects || [])) {
      const [name, pole] = Array.isArray(s) ? s : [s?.name, s?.tradition];
      if (!pole) continue;
      domainOfTrad[pole] = dom;
      sectName[pole] = name || null;
    }
  }
  return { byId, ringPos, distances, abilityToTradition, folkIds, axisPoles, size: stations.length || 24, model: file.domainAccessModel || {}, stations,
    domainOfTrad, domainById, sectName, domainCount: Object.keys(domainById).length };
}

/** The tradition an ability belongs to: its own `tradition` field wins; else the reverse map. */
export function traditionOf(ability, index) {
  return ability?.tradition || index?.abilityToTradition?.[ability?.id] || null;
}

/** CCODE-333: the DOMAIN a tradition belongs to — the layer above the pole. Null when unmapped, which is
 *  the honest answer for the five records outside the wheel (god_named, bargainers, and the folk kits). */
// ⛔ CCODE-339b — `canCast` WAS DELETED, NOT WIRED. I exported it as a named reader and then every call
// site used `domainVerdict(ability).castable` instead, because the app already holds the character and
// the extra helper only re-asked what the verdict had answered. The `testOnlyExports` ratchet caught it
// at 18 and it was MINE.
//
// ⚠️ THE RATCHET SAYS "wire it or delete it" AND DELETE WAS THE HONEST ANSWER. Wiring a redundant helper
// to clear a ratchet is how a codebase grows two ways to ask one question. `castable` is read straight
// off the verdict — see `domainAccess`.
export function domainOfTradition(traditionId, index) { return index?.domainOfTrad?.[traditionId] || null; }

/** The domain an ABILITY belongs to, via its tradition. ⚠️ DERIVED THROUGH `traditionOf` ON PURPOSE, so a
 *  craft can never disagree with its own people about which domain it is in. */
export function domainOf(ability, index) { return domainOfTradition(traditionOf(ability, index), index); }

/** The sect NAME a pole carries inside its domain — `cogitant` is "Noesis" of Mind. */
export function sectOf(traditionId, index) { return index?.sectName?.[traditionId] || null; }

/** Every pole in a domain. */
export function polesInDomain(domain, index) {
  return Object.keys(index?.domainOfTrad || {}).filter(t => index.domainOfTrad[t] === domain);
}

/** ⛔ ERIK 2026-08-30, VERBATIM: "There is no folk tradition. ONLY THE POLES ARE TRADITIONS."
 *
 * ⚠️ SO "IS THIS A TRADITION" IS RING MEMBERSHIP, AND NOTHING ELSE. `byId` is a bag of 29: 24 poles,
 * 3 folk (`harmonic`, `radiant_folk`, `valley_craft`) and 2 others (`god_named`, `bargainers`).
 * ⛔ TESTING `byId` ANSWERS A DIFFERENT QUESTION and answers it wrong — I did exactly that while
 * "correcting" Aevi about `valley_craft`, and her original claim was right.
 *
 * ⚠️ THE NEGATIVE FORM ALREADY EXISTED (`isFolkTradition`) AND I DID NOT USE IT. This is the positive
 * one, because a caller asking "is this a real sect" should not have to know that the answer is phrased
 * as "not folk" — that phrasing carries a ruling the caller may not have read.
 *
 * ✅ DERIVED FROM `ringPos`, so it cannot go stale: a tradition that gains or loses its place on the
 * ring changes this answer without anyone remembering to. */
export function isPoleTradition(traditionId, index) {
  return !!traditionId && index?.ringPos?.[traditionId] !== undefined;
}

export function isFolkTradition(traditionId, index) { return !!index?.folkIds?.has(traditionId); }

/** Ring distance in steps: `min(|i-j|, size-|i-j|)`. Prefers the authored per-tradition `distances`
 *  table, falls back to the ring positions. Unknown → null. */
// ⛔ CCODE-334 — THE RING IS THE SOURCE. This preferred the AUTHORED `distances` table and fell back to the
// ring, which made 552 stored entries the primary answer to a question the ring already answers.
//
// ⚠️ MEASURED BEFORE CHANGING IT: the derivation `min(|i−j|, size−|i−j|)` reproduces ALL 552 stored entries
// EXACTLY — zero mismatches. So this cannot alter behaviour: the derived value already IS the stored value
// everywhere. ⛔ THAT PROOF IS WHAT MAKES THIS SAFE, and `how_it_works` keeps it standing.
//
// ⚠️ THE TABLE IS STILL READ — as a FALLBACK for a tradition with no ring position, which is the one case
// the ring genuinely cannot answer. It is no longer the authority, so a stale entry can no longer quietly
// close a door that should be open.
export function ringDistance(a, b, index) {
  if (!a || !b) return null;
  if (a === b) return 0;
  const pa = index?.ringPos?.[a], pb = index?.ringPos?.[b];
  if (pa != null && pb != null) {
    const d = Math.abs(pa - pb), size = index.size || 24;
    return Math.min(d, size - d);
  }
  const tbl = index?.distances?.[a];
  if (tbl && tbl[b] != null) return tbl[b];
  return null;
}

/** The antipode (axis-opposite) of a tradition. */
export function antipodeOf(traditionId, index) {
  const t = index?.byId?.[traditionId];
  return t?.opposite || t?.ring?.antipode || null;
}

/** The ring-neighbours (steps === 1) of a tradition — the kin band (SNG-125 secondary), and historically
 *  the tertiary constraint (now freed). */
export function neighborsOf(traditionId, index) {
  const t = index?.byId?.[traditionId];
  if (t?.ring?.neighbors) return t.ring.neighbors;
  if (Array.isArray(t?.adjacent)) return t.adjacent.filter(a => a.steps === 1).map(a => a.traditionId);
  return [];
}

/** SNG-125: is `candidate` KIN-ADJACENT to `primary` — the existing ring-neighbour / step-1 band the
 *  access model already uses (domainAccess "adjacent"). A secondary domain must be kin to the primary,
 *  giving a build a concentrated CORE (primary + kin secondary) rather than three free picks. Reuses the
 *  ring geometry; invents no second distance (Erik ruling 1). Pure. */
export function isKinAdjacent(candidate, primary, index) {
  if (!candidate || !primary || candidate === primary) return false;
  return ringDistance(candidate, primary, index) === 1 || (neighborsOf(primary, index) || []).includes(candidate);
}

/** SNG-125: the legal SECONDARY options for a primary — kin-adjacent, non-folk, not the primary or its
 *  antipode. (Tertiary stays free — anywhere legal — so it isn't enumerated here.) Pure. */
export function kinSecondaryOptions(primary, index) {
  if (!primary || !index) return [];
  const anti = antipodeOf(primary, index);
  return ringOrder(index).filter(t => t !== primary && t !== anti && !isFolkTradition(t, index) && isKinAdjacent(t, primary, index));
}

/** SNG-086 · THE DESCRIBE DOOR'S PICKS, HELD TO THE RING. The model proposes peoples; here every id is checked and the
 *  geometry is the engine's (Design Law 1). SNG-125: the secondary must be kin to the primary; the tertiary is free, barred
 *  only from the other two and their closed poles. An unlawful secondary is moved to the first kin people in ring order —
 *  ⚠️ nothing is weighed, so `moved` says it happened and the card must not keep the old pick's reasons (CCODE-742: Vell was
 *  shown one people's name over another's). `missed` is the id that could not stand there, real people or not. PURE. */
export function settleSuggestedDomains(sug, index) {
  const ok = id => (id && index?.byId?.[id] && !isFolkTradition(id, index) ? id : null);
  const primary = ok(sug?.primary?.traditionId);
  const named = sug?.secondary?.traditionId || null;
  let secondary = ok(named), tertiary = ok(sug?.tertiary?.traditionId), moved = null;
  const antiP = primary ? antipodeOf(primary, index) : null;
  const missed = primary && named && !(secondary && secondary !== antiP && isKinAdjacent(secondary, primary, index)) ? named : null;
  if (secondary && (missed || !primary)) {
    const to = primary ? (kinSecondaryOptions(primary, index)[0] || null) : null;
    if (to) moved = { from: secondary, to };
    secondary = to;
  }
  const antiS = secondary ? antipodeOf(secondary, index) : null;
  if (tertiary && [primary, secondary, antiP, antiS].includes(tertiary)) tertiary = null;
  return { primary, secondary, tertiary, moved, missed };
}

/** SNG-125: are these built domains legal under the new axis model? GRANDFATHER-TOLERANT (Erik ruling 2):
 *  the adjacency constraint gates a NEW builder selection only (`enforce:true`); loaded saves are never
 *  re-validated, so an existing non-adjacent secondary (Silas: cogitant) stays fully legal. Access math
 *  (caps/foreclosure/promotion) is untouched — this is a SELECTION predicate, not an access rewrite. Pure. */
export function domainsLegal(domains = {}, index, { enforce = false } = {}) {
  if (!enforce) return { legal: true, reason: "grandfathered — the kin constraint gates new selection only" };
  const { primary, secondary } = domains || {};
  if (primary && secondary && !isKinAdjacent(secondary, primary, index))
    return { legal: false, reason: "your secondary must be kin-adjacent to your primary" };
  return { legal: true, reason: "" };
}

/** All non-folk tradition ids in ring order (for the great-circle picker). */
export function ringOrder(index) {
  return (index?.stations || []).slice().sort((a, b) => a.position - b.position).map(s => s.traditionId);
}

const CAPSTONE_TIER = 4; // tier IV–V are the single-mastery capstones
/** ⛔ R10 + R21 (D32, built CCODE-864) — HOW DEEP EACH STANDING REACHES, the one table every reader takes it from. The code had kept an older one
 *  (secondary 3, tertiary 2, acquired 1, far without any) while HOW_IT_WORKS printed the ruling; the domain sheet, the promotion and the gate now
 *  read this. `adjacent` is the capstone rule below (all but tier IV and V), which is already 3. A promotion, or an acquired people raised by
 *  standing, still lifts a people's own ceiling past its station's (`domainCeilings`). */
export const STATION_CEILING = Object.freeze({ primary: 5, secondary: 4, tertiary: 3, adjacent: CAPSTONE_TIER - 1, acquired: 2, far: 2 });

/** The access verdict for an ability of numeric tier T (1–5) given the character's chosen domains.
 *  Returns { allowed, penalty (skill-point multiplier), band, reason }. Pure. */
/** SNG-101: `opts` (all optional, absent-tolerant — absent ⇒ exactly today's behaviour):
 *   foreclosed: [traditionId]      — antipodes closed by promotion/acquisition (NATIVES only; braids cross)
 *   domainCeilings: {[trad]: tier} — per-domain ceiling override (promotion raises it); else station default
 *   domainsAcquired: [traditionId] — SNG-102 domains beyond the built three, entering at Tier I */
// ⚠️ THE PUBLIC ENTRY MARKS THE VERDICT. `domainAccess` has a dozen return points and the antipode rule cuts
// across all of them, so the mark is applied ONCE here rather than at each `return` — which is how one of
// them would eventually be added without it.
function num(v, d) { const n = Number(v); return Number.isFinite(n) ? n : d; }

/** ⛔ R9/R16 — HOW FAR THIS CHARACTER HAS LEANED ALONG ONE AXIS, from the weights domainOpts supplies.
 *  weight = Σ (tier × rank) per tradition — breadth as the number of terms, depth as tier and rank.
 *  ⚠️ ABSENT WEIGHTS READ AS 1.0, which is not a guess: it is the true value for a character who has
 *  never touched the far pole, and the conservative reading if the catalog was not supplied. */
export function antipodeLean(homeTrad, antiTrad, opts = {}) {
  const w = opts.axisWeights;
  if (!w) return 1;
  const h = num(w[homeTrad], 0), a = num(w[antiTrad], 0);
  // ⛔ BALANCE MUST BE EARNED. `lean` is a RATIO, so at low weight it is noise: one home craft and one
  // antipode craft reads as PERFECT balance and would hand a level-1 character the primary's own
  // ceiling in their far pole. ⚠️ The CCODE-224 gate warned of this before R16 existed. Below the
  // authored floor the character is a novice on this axis and the far pole stays far.
  const floor = num(opts.skillCapacity?.minAxisWeight, 20);
  if (h + a < floor) return 1;
  return Math.max(0, Math.min(1, (h - a) / (h + a)));
}

/** ⛔ R16 — the ceiling the lean has earned. The table is AUTHORED (`skill_capacity.antipodeCeilingByLean`)
 *  so the curve is Erik's to move without a code change. Defaults mirror the authored table. */
export function antipodeCeiling(lean, skillCapacity) {
  const table = skillCapacity?.antipodeCeilingByLean
    || [{ maxLean: 0.15, ceiling: 5 }, { maxLean: 0.45, ceiling: 4 }, { maxLean: 0.75, ceiling: 3 }, { maxLean: 1, ceiling: 2 }];
  for (const row of table) if (lean <= num(row.maxLean, 1)) return num(row.ceiling, 2);
  return num(table[table.length - 1]?.ceiling, 2);
}

export function domainAccess(ability, tier, domains, index, opts = {}) {
  const v = domainAccessInner(ability, tier, domains, index, opts);
  // ⛔ `castable` is TRUE unless the verdict says otherwise, so every existing caller that ignores it reads
  // exactly as it did. A craft you cannot reach at all is not "uncastable" — it is unreachable, and the two
  // must not be confused: `allowed` answers "may I hold this", `castable` answers "may I use it".
  return { castable: v.castable !== false, ...v, castable: v.castable !== false };
}

function domainAccessInner(ability, tier, domains, index, opts = {}) {
  const trad = traditionOf(ability, index);
  // ⛔ CCODE-341c — THE TIER ARGUMENT WAS A TRAP. Four callers passed `ability.levelReq` here, because
  // the parameter is called `tier` and the two fields were the same thing until CCODE-340. A caller
  // that must restate a fact the ability already carries WILL eventually restate it wrongly.
  // ⚠️ NOW OPTIONAL: pass null/undefined and the craft's own tier is used. An explicit tier still wins,
  // which the probes and §36 rely on.
  const T = tier == null ? abilityTier(ability) : Math.max(1, Math.min(5, Number(tier) || 1));
  if (!trad || !index) return { allowed: true, penalty: 1, band: "open", reason: "ungoverned" };
  if (isFolkTradition(trad, index)) return { allowed: true, penalty: 1, band: "folk", reason: "folk tradition — open in the Valley" };
  const primary = domains?.primary, secondary = domains?.secondary, tertiary = domains?.tertiary;
  if (!primary) return { allowed: true, penalty: 1, band: "open", reason: "no domain chosen yet" }; // pre-domain / legacy
  const acquired = opts.domainsAcquired || [];
  const cap = def => opts.domainCeilings?.[trad] ?? def; // promotion raises the station's default ceiling

  // SNG-101 FORECLOSED — a pole you committed against by promoting its opposite. NATIVES only; a braid
  // (nativeOrCombination === "combination") is the sanctioned road across the axis and is NEVER foreclosed.
  // ⛔ R9/R16 REMOVED THE FORECLOSURE. Promotion used to CLOSE the antipode of the domain you raised, and
  // this branch enforced it. The axis is now governed by a price and a ceiling that both move with `lean`,
  // so nothing needs to be shut, and this module has ignored the array since.
  //
  // ⛔ SNG-548 — THIS COMMENT SAID "`opts.foreclosed` IS STILL READ NOWHERE ELSE" AND IT WAS NOT TRUE. Two other
  // readers were enforcing the retired rule the whole time: `skilltree.js` rendered the antipode's nodes as
  // FORECLOSED to the player, and `quests.js:practicedTraditions` struck it from the set a teacher can reach.
  // ⚠️ THE MODULE THAT RETIRED A RULE ASSERTED THE SWEEP HAD BEEN DONE WITHOUT DOING IT — which is CCode's own
  // note of 2026-09-01, quoted back by Aevi in this ticket: "a ruling that updates one reader leaves the others
  // speaking the old law. I changed `domainAccess` and never asked who else enforced the same rule."
  // ⛑ All three are corrected now, nothing writes the field, and reconcile 60 clears it from the saves.

  // ⛔ CCODE-339 / ERIK’S RULING: "we need to rework the domain access model SO WE NO LONGER LOSE ACCESS TO
  // THE ANTIPOLES… you can't use the skill itself, ONLY THE BRAIDABLE PART."
  //
  // ⛔ LEARNABLE, AND SINCE 2026-09-12 CASTABLE. The antipode used to return `allowed: false` — a WALL, and the only gate in
  // the model that was not a price. Measured before removing it (CCODE-332): it accounted for **67% of all
  // access denials in the game**, and it was not even-handed — stillhold lost 50 crafts to it and threnodist
  // 17, because a pole’s antipode may be richly authored or thin. An ACCESS rule was doing BALANCE work.
  //
  // ⚠️ IT IS NOW A MARK, NOT A RETURN. The craft falls through to the ordinary bands — `far` at the
  // cross-class penalty — so it is reached by the gates that already exist (a teacher, or standing in their
  // region). What it CANNOT do is be cast, and that is carried on the verdict for the caller to honour.
  //
  // ⚠️ AND THE DESIGN NOTE SURVIVES WORD FOR WORD: "holding an axis WHOLE is forbidden to you by ordinary
  // means and reachable only by braiding." You may learn it; you still cannot use it. ✅ THE BRAID IS STILL
  // THE ONLY WAY TO SPEND WHAT YOU LEARNED — and it is now the thing that turns dead knowledge into a craft,
  // which is a better reason to carry one than "it is the only road".
  //
  // ⛔ THE STAIRS ARE DELIBERATELY NOT BUILT. Erik: "we can figure out the stairs later." What tier it counts
  // as, whether ranks can be bought in it, and what exactly a braid needs from it are OPEN — and building a
  // ladder against stub text is how a stub becomes load-bearing.
  const antipodal = trad === antipodeOf(primary, index)
    || (secondary && trad === antipodeOf(secondary, index));

  if (trad === primary) return T <= cap(5)
    ? { allowed: true, penalty: 1, band: "primary", reason: "your primary domain — all tiers" }
    : { allowed: false, penalty: 1, band: "primary", reason: "beyond this domain's ceiling" };
  const SC = STATION_CEILING;   // ⛔ R21 (CCODE-864)
  if (trad === secondary) return T <= cap(SC.secondary)
    ? { allowed: true, penalty: 1, band: "secondary", reason: `secondary domain — to tier ${cap(SC.secondary)}` }
    : { allowed: false, penalty: 1, band: "secondary", reason: `your secondary tops out at Tier ${romanTier(cap(SC.secondary))}` };
  if (trad === tertiary) return T <= cap(SC.tertiary)
    ? { allowed: true, penalty: 1, band: "tertiary", reason: `tertiary domain — to tier ${cap(SC.tertiary)}` }
    : { allowed: false, penalty: 1, band: "tertiary", reason: `your tertiary tops out at Tier ${romanTier(cap(SC.tertiary))}` };
  // SNG-102: an acquired domain — a people you joined mid-play, promotable like any other. ⛔ R21: it enters to tier II, not I.
  if (acquired.includes(trad)) return T <= cap(SC.acquired)
    ? { allowed: true, penalty: 1, band: "acquired", reason: `an acquired people — to tier ${cap(SC.acquired)}` }
    : { allowed: false, penalty: 1, band: "acquired", reason: `you are still new to this acquired people (to tier ${cap(SC.acquired)})` };

  // adjacent to primary (kin): free, but not the capstones
  if (ringDistance(trad, primary, index) === 1) return T < CAPSTONE_TIER
    ? { allowed: true, penalty: 1, band: "adjacent", reason: "a people beside your own: free, all but their highest crafts (the capstones)" }
    : { allowed: false, penalty: 1, band: "adjacent", reason: "their highest crafts (the capstones) are for their own, and you only stand beside them" };

  // anything else reachable costs more (the existing cross-class penalty), scaling a little with distance
  const chosen = [primary, secondary, tertiary, ...acquired].filter(Boolean);
  const steps = Math.min(...chosen.map(d => { const s = ringDistance(trad, d, index); return s == null ? 99 : s; }));
  const penalty = steps <= 1 ? 2 : steps <= 4 ? 2 : 3;
  // ⚠️ THE ANTIPODE IS A `far` CRAFT THAT CANNOT BE CAST. It is reached the ordinary way and priced the
  // ordinary way; the only thing that differs is what you may do with it once held.
  // ⛔ R16 (ERIK 2026-09-01) — THE ANTIPODE'S CEILING RISES WITH LEAN, and R9 prices it by the same lean.
  //
  // ⚠️ R9 AND R10 CANCELLED EACH OTHER. R10 capped `far` at tier II; R9 said sustained balance earns
  // price parity. If the antipode were merely `far`, a balanced cross-pole character would pay parity for
  // crafts they could never take past novice depth — R9 would buy nothing. Erik: make them ONE mechanism.
  //
  // ✅ So the lean a character earns buys BOTH: the price relief AND the depth. Dabble and you are capped
  // shallow and pay the surcharge; commit and both barriers recede together. The barrier is to DABBLING.
  //
  // ⚠️ `castable: false` IS GONE. CCODE-339 made the antipode learnable-but-not-castable as a halfway
  // step; R9/R16 replace that with a price and a ceiling, which is what Erik asked for: "I'd like to allow
  // the use of the learned skills in the antipole."
  if (antipodal) {
    const home = trad === antipodeOf(primary, index) ? primary : secondary;
    const lean = antipodeLean(home, trad, opts);
    const ceiling = opts.domainCeilings?.[trad] ?? antipodeCeiling(lean, opts.skillCapacity);
    const surcharge = Math.round((num(opts.skillCapacity?.antipodeLeanSurcharge, 2)) * lean);
    return T <= ceiling
      ? { allowed: true, penalty, band: "antipode", lean, leanSurcharge: surcharge,
          reason: `the people opposite your own: as deep as tier ${ceiling}, with the crafts you carry now` }
      : { allowed: false, penalty, band: "antipode", lean, leanSurcharge: surcharge,
          reason: `the people opposite your own: with the crafts you carry now you reach tier ${ceiling} of theirs, not ${T}. Carry more of theirs and you go deeper` };
  }
  // ⛔ R10 (D32, CCODE-864): FAR GROUND REACHES TO TIER II. It fell through uncapped, so a people across the circle could be learned to their capstones
  // at a price; the ruling has been "far 2" since September. Joining them (acquiring) is how to go deeper.
  const far = cap(STATION_CEILING.far);
  const onRing = Number.isFinite(steps) && steps <= 24;   // CCODE-1174: what has no seat on the ring is no number of steps away ("a people 99 steps from yours")
  return T <= far
    ? { allowed: true, penalty, band: "far", reason: onRing ? `${steps} steps from your nearest domain — costs more, to tier ${far}` : `a braid between peoples — costs more, to tier ${far}` }
    : { allowed: false, penalty, band: "far", reason: onRing ? `a people ${steps} steps from yours: their crafts reach you to Tier ${romanTier(far)}. Join them to go deeper` : `it comes of braiding the crafts of two peoples, and nobody teaches it whole. What is between peoples reaches you to Tier ${romanTier(far)}` };
}

/** SNG-062 + SNG-125: crystallize domains from the tradition-tags a player ACCRUED by how they played
 *  the prologue. The heaviest tag is the PRIMARY; the SECONDARY is the heaviest tag that is KIN-ADJACENT
 *  to the primary (Erik ruling 1 — a concentrated core), snapped to a kin option so the prologue never
 *  produces an illegal build; the TERTIARY is now FREE (ruling 4) — the heaviest remaining legal pole
 *  (not the primary/secondary or a closed antipode), no longer bound to the secondary.
 *  Pure. Returns { primary, secondary, tertiary } or null if no pole tags. */
export function crystallizeDomains(tags = {}, index) {
  if (!index) return null;
  const ranked = Object.entries(tags)
    .filter(([t]) => !isFolkTradition(t, index) && index.byId?.[t])
    .sort((a, b) => b[1] - a[1]).map(([t]) => t);
  if (!ranked.length) return null;
  const primary = ranked[0];
  const antiP = antipodeOf(primary, index);
  // SNG-125: secondary must be KIN-ADJACENT to primary — the heaviest-tagged kin, else the first kin option.
  const kin = kinSecondaryOptions(primary, index);
  const kinSet = new Set(kin);
  let secondary = ranked.find(t => t !== primary && kinSet.has(t)) || kin[0] || null;
  // SNG-125: tertiary is FREE — the heaviest remaining legal pole, not bound to the secondary's neighbours.
  let tertiary = null;
  if (secondary) {
    const antiS = antipodeOf(secondary, index);
    tertiary = ranked.find(t => t !== primary && t !== secondary && t !== antiP && t !== antiS && !isFolkTradition(t, index)) || null;
  }
  return { primary, secondary, tertiary };
}

/** SNG-068A: reconcile a prologue character's STARTING abilities against their CONFIRMED domains.
 *  Keeps every earned ability ("you did this, so you know this") — nothing is stripped — but:
 *   - flags any that fall OUTSIDE the confirmed domains as `grandfathered` (the player is told),
 *   - grants ONE ability from the CONFIRMED PRIMARY if the character has none there (a wright must
 *     know something wright — the missing step that produced the Silas bug).
 *  Pure. Returns { abilities:[ids], grantedFromPrimary:id|null, grandfathered:[ids] }. */
export function reconcileStartingAbilities(earnedIds = [], domains = {}, catalog = {}, index) {
  const earned = earnedIds.filter(id => catalog[id]);
  if (!index || !domains?.primary) return { abilities: [...earned], grantedFromPrimary: null, grandfathered: [] };
  const grandfathered = earned.filter(id => !domainAccess(catalog[id], abilityTier(catalog[id]), domains, index).allowed);
  const hasPrimary = earned.some(id => traditionOf(catalog[id], index) === domains.primary);
  let grantedFromPrimary = null;
  if (!hasPrimary) {
    const cand = Object.values(catalog)
      .filter(ab => traditionOf(ab, index) === domains.primary && !earned.includes(ab.id))
      .sort((a, b) => abilityTier(a) - abilityTier(b))[0];
    if (cand) grantedFromPrimary = cand.id;
  }
  return { abilities: [...earned, ...(grantedFromPrimary ? [grantedFromPrimary] : [])], grantedFromPrimary, grandfathered };
}

/** ⛔ CCODE-939 (Aevi's P57; Erik, 12-16: "both doors start at two counted crafts"). THE OPENING STARTS WHERE THE OTHER DOOR DOES. Its four problems each teach a
 *  craft, and depending on the way through, from none to four of them took room: "3 of 2 learned crafts… at capacity" on a level-1 sheet, half the time.
 *  A craft that is the character's by right (`free`) takes no room and is never touched. Of the rest, `cap` are kept, in this order: their own people's craft
 *  first (a wright knows something wright, SNG-068A), then what they did outside their people's craft (it can't be learned any other way), then the others, each
 *  in the order the day taught them. `left`: crafts of their own peoples not kept, which they can learn when there is room; `faded`: ones outside them not kept.
 *  Pure. Returns `{ abilities, left, faded }`, `abilities` in the order they came. */
export function withinTheStartingCap({ abilities = [], grantedFromPrimary = null, grandfathered = [] } = {}, { free = new Set(), cap = 2, primary = null, catalog = {}, index } = {}) {
  const counted = abilities.filter(id => !free.has(id));
  if (counted.length <= cap) return { abilities: [...abilities], left: [], faded: [] };
  const outside = new Set(grandfathered), own = (id) => id === grantedFromPrimary || (primary && index && traditionOf(catalog[id], index) === primary);
  const first = counted.find(own) || null;
  const order = [first, ...counted.filter(id => id !== first && outside.has(id)), ...counted.filter(id => id !== first && !outside.has(id))].filter(Boolean);
  const keep = new Set(order.slice(0, cap)), gone = order.slice(cap);
  return { abilities: abilities.filter(id => free.has(id) || keep.has(id)), left: gone.filter(id => !outside.has(id)), faded: gone.filter(id => outside.has(id)) };
}

/** SNG-059 migration: infer a legacy character's domains from the traditions of the abilities they
 *  already hold. Most-represented tradition → primary; next distinct → secondary; a ring-neighbour
 *  of the secondary (if held) → tertiary. Folk-only characters get no domain (stay open). Nobody
 *  loses an ability — out-of-domain holdings are grandfathered by the gate's legacy branch. */
export function inferDomains(abilityRecords = [], catalog = {}, index) {
  if (!index) return null;
  const count = {};
  for (const rec of abilityRecords) {
    const ab = catalog[rec.abilityId] || rec;
    const trad = traditionOf(ab, index);
    if (!trad || isFolkTradition(trad, index)) continue;
    count[trad] = (count[trad] || 0) + 1;
  }
  const ranked = Object.entries(count).sort((a, b) => b[1] - a[1]).map(([t]) => t);
  if (!ranked.length) return null; // folk-only / no pole abilities → open
  const primary = ranked[0];
  const secondary = ranked.find(t => t !== primary && t !== antipodeOf(primary, index)) || null;
  let tertiary = null;
  if (secondary) {
    const nbrs = new Set(neighborsOf(secondary, index));
    tertiary = ranked.find(t => t !== primary && t !== secondary && nbrs.has(t)) || nbrs.values().next().value || null;
  }
  return { primary, secondary, tertiary, inferred: true };
}
