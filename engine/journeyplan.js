// journeyplan.js — ⛔ CCODE-387 (Erik 2026-09-16): A JOURNEY IS AGREED, THEN READIED, THEN WALKED.
//
// Erik: "setting up a journey, or agreeing to travel somewhere needs to not be instantaneous all the time - it should be that you can
// agree to go on a journey and it logs it as a task... like a one step quest... that gives you time to stock up, collect your people,
// organize the trip, then begin the journey." — the plan he and Aevi specced as SNG-331 (the journey panel, "a plan you accept") and
// SNG-333 (a leg as a gambit).
//
// ⚑ MEASURED: every trip cost `ADVANCE.travel` — THREE HOURS — whatever the distance. The map printed "about 74 days on foot" under a
// "Travel here (+3h)" button; `routeBetween` measured the real ways there and only a note to the GM ever read it; `dried_rations` were
// eaten by nothing.
//
// ⛑ A TRIP OF A DAY'S WALK OR MORE IS A JOURNEY:
//   · agreeing to it LOGS A PLAN (`planJourney`) — a one-step quest and a card on the play screen: the ways there as `routeBetween`
//     measures them (never invented), the days, the rations it needs against what is carried, the nights under a roof and in the open,
//     the worst of the road, and who walks with them;
//   · the character STAYS where they are — to buy rations, gather their people, settle what they are leaving;
//   · SETTING OUT (`journeyOutcome`) spends the road: the days pass on the character's own clock, the rations are eaten, a shortfall costs
//     energy and health on arrival — a forage roll finds some of it, and running out costs, it never kills (SNG-331 §2) — a gate's toll
//     is paid, and every place on the path becomes known.
// A shorter walk stays a step, as it was. ⛑ CCODE-390: the road is walked LEG BY LEG — a dangerous leg is a gambit, and a journey stopped on
// the road is taken up again — in `engine/journeyroad.js`; every way here carries its legs, and the hunger below is counted a day at a time
// so the whole road and each leg of it cost exactly the same.
//
// The dials sit in `rules.journey` when authored; the fallbacks below are the item's own words ("Two days if you're honest with
// yourself") and SNG-331's rule that hunger is attrition.

import { routeBetween, roadDays, roadIsStraight } from "./journey.js";
import { walkingDays, isPlaceKnown, bearingBetween } from "./worldmap.js";
import { removeItem } from "./inventory.js";
import { mountsAt } from "./holdings.js";   // ⛔ CCODE-432: set out from where you keep mounts, and you ride
import { paceRules, carriersFor, carrierWords, liveryAt, hireCost, wayKnowerOf, lesserShare } from "./pace.js";   // ⛔ CCODE-772: what carries you, and how fast
import { overlandOption } from "./overland.js";   // ⛔ CCODE-833: the way off the roads

export const JOURNEY_DEFAULTS = Object.freeze({
  minDays: 1,                          // under a day's walk is a step, not a journey
  askAroundDays: 7,                    // CCODE-762: from here the plan says whose roads it is measuring by
  // ⛔ CCODE-518 — how much longer than the GROUND a routed road may be before the graph is not to be believed.
  // A real detour is often two or three times the crow's flight; 249 times is a map from somebody else's world.
  routeSanityFactor: 4,
  daysPerProvision: 2,                 // dried_rations: "Two days if you're honest with yourself"
  provisionItems: ["dried_rations"],
  // ⛔ CCODE-518 — what a ration is CALLED, since the food a player buys is named by the GM and the shops
  // rather than drawn from one authored id. Whole-word matched, so "operation" is not lunch.
  provisionWords: ["ration", "rations", "provision", "provisions", "hardtack", "trail food", "travel food", "foodstuffs"],
  hungryEnergyPerDay: 0.08,            // each day with nothing to eat takes this share off the energy you arrive with…
  hungryEnergyMax: 0.6,                // …never more than this
  hungryHealthGraceDays: 2,            // and after this many hungry days, a point of health a day…
  hungryHealthMaxShare: 0.3,           // …never more than this share of the body: running out COSTS, it never kills (SNG-331 §2)
  forageBase: 0.15, foragePerWits: 0.05, forageMax: 0.6,
  // ⛔ ERIK, on hunger: "there are travel and gathering skills that would be more useful with it." AEVI's staged `journey_skills`
  // (SNG-331) says what each one DOES on the road; these read it, by the rank the character holds. The ids are hers.
  crafts: {
    forage: { greenlore: 0.15, lifesense: 0.1, beastfriend: 0.08 },   // + to each hungry day's forage roll, per rank — "forage on the move"
    march: { long_road: 0.08 },                                         // − a share of the road's days, per rank — "marches further per day"
    endureHealth: { staunch: 0.25 },                                    // − a share of what hunger takes from the body, per rank — "the road hurts you"
    endureEnergy: { second_wind: 0.25 },                                // − a share of what hunger takes from energy, per rank — "one more leg"
    // ⚠️ `laid_ground`, not `the_laid_ground`: the staged list predates the rename (ability_rename_map), and the old id is a craft nobody can hold
    shelter: { wildcraft: 1, safe_ground: 1, laid_ground: 1 },          // a night in the open made into a camp worth the name — told, not yet counted
  },
  craftCeiling: { forage: 0.9, march: 0.3, endureHealth: 0.75, endureEnergy: 0.75 },
  // ⛔ CCODE-432 (SNG-627 `mounts`): a journey set out from a place where you keep mounts is ridden. ✅ ERIK 2026-12-12: "horses and beasts … about 4x speed" —
  // the number is `pace.js`'s `ride`, with every other way to be carried; the third off that stood in for it is gone.
});

/** ⛔ CCODE-432 — THE SHARE A MOUNT TAKES OFF THE WALKED DAYS FROM THIS PLACE, and what carries it: a hold of yours here with a standing
 *  `mounts` feature. `rules` is the whole rules bag (the feature kinds live in its economy). → { share, hold, feature } or null. Pure. */
export function mountedFrom(character, locationId, rules = {}) {
  const kinds = rules?.economy?.holdFeatures?.kinds || null;
  const m = kinds ? mountsAt(character, locationId, { features: { kinds } }) : null;
  if (!m) return null;
  const share = 1 - 1 / Math.max(1, Number(paceRules(rules).ride) || 1);
  return share > 0 ? { share, hold: m.hold.name || m.hold.id, feature: String(m.feature.name || m.feature.kind).split(" — ")[0] } : null;
}

/** The journey dials in force: authored `rules.journey` over the defaults. Pure. */
export function journeyRules(rules = {}) {
  return { ...JOURNEY_DEFAULTS, ...((rules && rules.journey && typeof rules.journey === "object") ? rules.journey : {}) };
}

const round1 = (n) => Math.round(Number(n) * 10) / 10;
const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** How many rations a stretch of days eats. Pure. */
export function rationsFor(days, rules = {}) {
  const d = Math.max(0, Number(days) || 0);
  return d <= 0 ? 0 : Math.ceil(d / Math.max(0.1, Number(journeyRules(rules).daysPerProvision) || 2));
}

/** Is this inventory stack a ration for the road: its id is a provision, or — for an item with no id — its name is one. Pure. */
export function isProvision(it, rules = {}, catalog = {}) {
  if (!it) return false;
  const R = journeyRules(rules);
  const ids = new Set(R.provisionItems || []);
  // ⛔ THE AUTHORED ID ALWAYS COUNTS — that part was never wrong.
  if (it.id && ids.has(it.id)) return true;
  const names = new Set([...ids].map(id => norm(catalog?.[id]?.name || id.replace(/_/g, " "))));
  const nm = norm(it.name);
  if (nm && names.has(nm)) return true;
  // ⛔ CCODE-518 (ERIK, IN PLAY): "I also bought 4 road rations and it doesn't think i have any."
  // ⚠️ THIS USED TO READ `if (it.id) return ids.has(it.id)` — so an item WITH an id never reached the name
  // test at all, and an item without one had to match a single authored name EXACTLY. Measured across every
  // save: 5 of the 6 road provisions in the game were invisible — "Trail Provisions", "Road Rations (4 days)",
  // "Dried Fish (wrapped)", "Waystation Provision Bundle". Food the GM and the shops actually sell.
  // ⛑ A RATION IS RECOGNISED BY WHAT IT IS. The words are a dial (`provisionWords`) so the vocabulary is
  // content's to widen, and they are matched as whole words so "operation" is not lunch.
  const words = R.provisionWords || JOURNEY_DEFAULTS.provisionWords;
  return !!nm && words.some(w => new RegExp(`(^| )${norm(w).replace(/ /g, " ")}( |$)`).test(nm));
}

/** ⛔ HOW MANY DAYS ONE OF THESE FEEDS YOU. An item that NAMES its own days is worth them: "Road Rations
 *  (4 days)" is four, and two of them is eight days of food rather than two rations. Anything that does not say
 *  falls to the rule's own `daysPerProvision`.
 *  ⛔ CCODE-969 (Aevi's P170, F400): AND IN WORDS. "Ten Days' Provisions" was worth the two days of any ration, because only figures were read.
 *  Number words count ("ten days'", "a week's", "a fortnight's", "two weeks'"), from the name and then from the description, where only what it
 *  says it feeds counts ("enough for ten days"), never how long it keeps. Pure. */
const NUM_WORDS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, half: 0.5 };
const SPAN_DAYS = { day: 1, days: 1, week: 7, weeks: 7, fortnight: 14, fortnights: 14, month: 30, months: 30 };
const SPAN_RE = String.raw`(\d+(?:\.\d+)?|${Object.keys(NUM_WORDS).join("|")})[\s-]+(days?|weeks?|fortnights?|months?)\b`;
function daysSaid(text, { fed = false } = {}) {
  const re = new RegExp(fed ? String.raw`\b(?:enough|food|rations?|provisions?|feeds?(?:\s+\w+){0,6}|supplies)\s+for\s+(?:about\s+)?` + SPAN_RE : String.raw`\b` + SPAN_RE, "i");
  const m = re.exec(String(text || ""));
  if (!m) return NaN;
  const n = /^\d/.test(m[1]) ? Number(m[1]) : NUM_WORDS[m[1].toLowerCase()];
  return n * (SPAN_DAYS[m[2].toLowerCase()] || NaN);
}
export function provisionDays(it, rules = {}) {
  const R = journeyRules(rules);
  const per = Math.max(0.1, Number(R.daysPerProvision) || 2);
  const said = [daysSaid(it?.name), daysSaid(it?.description, { fed: true })].find(n => Number.isFinite(n) && n > 0);
  return said || per;
}
/** ⛔ CCODE-969: THE DAYS OF FOOD A STACK HOLDS NOW. An opened one keeps what is left in it (`daysLeft`); the rest of the stack is whole. Pure. */
export function provisionDaysHeld(it, rules = {}) {
  const full = provisionDays(it, rules), qty = Math.max(0, Number(it?.qty) || 1);
  const open = Number(it?.daysLeft);
  return qty <= 0 ? 0 : (qty - 1) * full + (Number.isFinite(open) && open > 0 && open < full ? open : full);
}

/** The rations a character carries — in RATIONS, which is the unit `rationsFor` answers in. Pure. */
export function provisionsCarried(character, rules = {}, catalog = {}) {
  const per = Math.max(0.1, Number(journeyRules(rules).daysPerProvision) || 2);
  let days = 0;
  for (const it of character?.inventory || []) {
    if (!isProvision(it, rules, catalog)) continue;
    days += provisionDaysHeld(it, rules);   // CCODE-969: an opened bag counts what is left in it
  }
  // ⚠️ DAYS IN, RATIONS OUT. The card compares this against `rationsFor(days)`, so the two must be in one
  // unit — a count of items would have said "2" for eight days of food.
  return Math.floor(days / per);
}

/** ⛔ THE CRAFTS THAT CARRY A ROAD — the character's own, by what they do on it: `{ forage, march, endureHealth, endureEnergy, shelter }`,
 *  each `{ share, by: [{ id, name, rank }] }` with the share capped. `abilities` names them. Pure. */
export function journeyCraftsOf(character, rules = {}, abilities = {}) {
  const R = journeyRules(rules);
  const held = new Map((character?.abilities || []).filter(a => a?.abilityId).map(a => [a.abilityId, Math.max(1, Number(a.level) || 1)]));
  const out = {};
  for (const [use, table] of Object.entries(R.crafts || {})) {
    const by = [];
    let share = 0;
    for (const [id, per] of Object.entries(table || {})) {
      if (!held.has(id)) continue;
      const rank = held.get(id);
      share += (Number(per) || 0) * rank;
      by.push({ id, name: abilities?.[id]?.name || id.replace(/_/g, " "), rank });
    }
    const cap = Number(R.craftCeiling?.[use]);
    out[use] = { share: Number.isFinite(cap) ? Math.min(cap, share) : share, by };
  }
  return out;
}

/** Is a measured route a journey — its quickest way a day's walk or more? Pure. */
export function isJourneyRoute(route, rules = {}) {
  const quickest = (route?.options || [])[0];
  return !!quickest && Number(quickest.days) >= (Number(journeyRules(rules).minDays) || 1);
}

/** ⛔ A WAY'S LEGS — each stretch of its path between two places: the days it takes (a marcher's shorter, a gate's hop never), the danger of
 *  the place it reaches, and whether people live there. The days are kept unrounded, so the legs of a way add up to the way. Pure. */
export function legsOfWay(o, locations = {}, { march = 0, content = null, slow = 1, lesser = 0 } = {}) {
  const path = Array.isArray(o?.path) ? o.path : [];
  const legs = [];
  // ⛔ CCODE-833: a way across open country comes measured, in the stretches it is walked in; where a stretch ends at no place, it ends on the ground itself (`wild`)
  if (o?.kind === "country") {
    const name = (id, s) => s?.wild?.name || locations?.[id]?.name || id;
    (o.stretches || []).forEach((s, k) => legs.push({ i: k, fromId: path[k], toId: s.toId, fromName: name(path[k], o.stretches[k - 1]), toName: name(s.toId, s), days: s.days,
      danger: s.wild ? Number(s.wild.danger) || 0 : Number(locations?.[s.toId]?.dangerLevel) || 0, roof: !!locations?.[s.toId]?.communityId, gate: null, ...(o.toll ? { toll: Number(o.toll) } : {}),
      ...(s.open ? { open: true } : {}), ...(s.obstacle ? { obstacle: s.obstacle } : {}), ...(s.wild ? { wild: s.wild } : {}) }));
    return legs;
  }
  for (let k = 1; k < path.length; k++) {
    const a = path[k - 1], b = path[k], la = locations?.[a], lb = locations?.[b];
    const gate = (o.kind === "gate" || o.kind === "open") && o.gate && a === o.gate.from && b === o.gate.to;
    // ✅ ERIK (2026-10-08): a passage by water is the road's distance at the water speed, and a marcher's pace does not row the boat
    // ✅ J1 (Erik 2026-10-09): a road leg is the road's own length; water stays the crow's line at the water speed
    const days = gate ? (Number(o.gate.hours) || 0) / 24
      : o.kind === "water" || o.kind === "air" ? (Number(walkingDays(la, lb)) || 0) / (Number(o.speed) || 3)   // ✅ CCODE-772: flight is the crow's line
      : (Number(roadDays(locations, a, b, { content })) || 0) * (1 - (Number(march) || 0)) * (Number(slow) || 1) * (1 - (Number(lesser) || 0));   // ✅ …and what slows the roads is IN the leg · CCODE-988: a lesser way shortens it
    const straight = !gate && o.kind !== "water" && o.kind !== "air" && roadIsStraight(content, a, b);   // ✅ "says so": a road with no route keeps the line
    legs.push({ i: k - 1, fromId: a, toId: b, fromName: la?.name || a, toName: lb?.name || b, days, danger: Number(lb?.dangerLevel) || 0,
      roof: !!lb?.communityId, gate: gate ? { hours: Number(o.gate.hours) || 0, energy: Number(o.energy) || 0 } : null, ...(!gate && o.toll ? { toll: Number(o.toll) } : {}), ...(straight ? { straight: true } : {}) });
  }
  return legs;
}

/** A way there, as the plan shows it: the days, the worst danger on the path, and the nights — under a roof where a stop on the way is
 *  a place people live, in the open otherwise. Pure. */
function wayOf(o, i, locations, march = 0, content = null, slow = 1, lesser = 0) {
  const path = Array.isArray(o.path) ? o.path : [];
  let worst = null;
  for (const id of path.slice(1)) {
    const l = locations?.[id], wild = (o.stretches || []).find(s => s.toId === id)?.wild || null;
    const dl = Number(wild ? wild.danger : l?.dangerLevel) || 0;
    if (dl > 0 && (!worst || dl > worst.level)) worst = { id, name: wild?.name || l?.name || id, level: dl };
  }
  const nights = Math.max(0, Math.floor(Number(o.days) || 0));
  const stops = path.slice(1, -1).filter(id => !!locations?.[id]?.communityId).length;
  const roofs = Math.min(nights, stops);
  return { key: `${o.kind}-${i}`, kind: o.kind, label: o.label, days: round1(o.days), energy: Number(o.energy) || 0, path, gate: o.gate || null, ...(o.speed ? { speed: Number(o.speed) } : {}),
    ...(o.carrier ? { carrier: o.carrier } : {}), ...(o.toll ? { toll: o.toll } : {}), ...(march ? { march } : {}), ...(slow !== 1 && (o.kind === "road" || o.kind === "gate") ? { slowed: true } : {}),
    ...(o.kind === "country" ? { guides: o.guides || [], ...(o.round ? { round: o.round } : {}), ...(o.joined ? { joined: true } : {}) } : {}),
    ...(lesser && (o.kind === "road" || o.kind === "gate") ? { lesser: Math.round(lesser * 100) / 100 } : {}), ...(o.unknownGate ? { unknownGate: true } : {}),   // CCODE-988
    worst, nights, roofs, camps: nights - roofs, legs: legsOfWay(o, locations, { march, content, slow, lesser: o.kind === "road" || o.kind === "gate" ? lesser : 0 }) };
}

/** ⛔ AGREEING TO A JOURNEY: the plan it logs. Null when the way cannot be measured, or the trip is a step rather than a journey. Pure. */
/** ✅ AEVI (REPLY_aevi_ccode_the_ground_reads_the_record, 2026-10-07): *"Is laying the plan how one hears of it? No. Erik's
 *  ruling has the name come from hearing of a place or arriving at it, and choosing a road is neither."* So a plan to a
 *  place the character has not heard of names it *"a place you have not heard of"* — with the world's own bearing when
 *  there is one — in the plan, the quest line and the aside, until the name comes the way it comes for any place. PURE. */
/** ⛑ CCODE-762 (Aevi's U25): …and where the player NAMED it, their own word is kept, in quotation marks: a name they have, for a place nobody has told
 *  them of. `said` is what they typed. It is never the record's name handed over, because it was theirs first. */
export function journeyDestName(character, destId, locations = {}, fromId = null, said = null) {
  const dest = locations[destId];
  if (!dest) return String(destId);
  if (isPlaceKnown(character, destId, locations)) return dest.name || String(destId);
  const from = locations[fromId || character?.currentLocationId] || null;
  const b = from ? bearingBetween(from, dest) : null;
  const word = String(said || "").trim().replace(/^["“”']+|["“”'.]+$/g, "");
  if (word) return `“${word}”${b?.phrase ? `, ${b.phrase} from here` : ""}`;
  return b?.phrase ? `a place you have not heard of, ${b.phrase} from here` : "a place you have not heard of";
}

/** ⛔ CCODE-762 (Erik, 2026-12-12, by way of Aevi's F81): THE PLAN ROUTES BY WHAT THE CHARACTER KNOWS, AND SAYS SO. Vell was told 268 days, asked a gate-keeper,
 *  and was told 1.1. That is the design; the first number read as a wall because nothing said whose roads they were. Said of every long road alike, so it
 *  never gives away whether a shorter one is there. Null under `askAroundDays`. PURE. */
export function roadsYouKnowLine(plan, rules = {}) {
  const w = chosenWay(plan);
  return w && w.kind !== "country" && Number(w.days) >= (Number(journeyRules(rules).askAroundDays) || 7) ? "That is by the roads and gates you know. Ask around before you set out: somebody may know a shorter way." : null;
}

/** ✅ AEVI's words for the two ways (world words, hers — po/REPLY_aevi_ccode_rulings_roads_and_films.md); content may carry its
 *  own under `rules.journey.byWater` the day she moves them, and these are the fallback. */
export const SEA_WAY_WORDS = Object.freeze({ road: "By road, the long way round", water: "By water, if a boat will take you", taken: "You find a boat going your way." });
export function seaWayWords(rules = {}) { return { ...SEA_WAY_WORDS, ...(rules?.journey?.byWater || {}) }; }

export function planJourney({ character, destId, content = null, locations = {}, rules = {}, catalog = {}, worldDay = null, route = null, companyNames = [], abilities = {}, said = null,
  slow = null, npcs = {}, party = [], companionIds = null, riders = null, priced = null, prefer = null, stay = null, picked = null } = {}) {
  const fromId = character?.currentLocationId;
  if (!fromId || !destId || fromId === destId || !locations[fromId] || !locations[destId]) return null;
  // ⛔ CCODE-988 (meet-up §3.2): the best way-knower on the road finds gates never used and lesser ways along the roads
  const knower = wayKnowerOf(character, { rules, abilities, npcs, party, companionIds, riders, stay }), lesser = lesserShare(knower, rules);
  const r = route || routeBetween(fromId, destId, locations, { traveller: character, rules, character, content, knows: knower ? Math.max(1, Number(knower.rank) || 1) : 0 }) || { options: [], soleOption: true };
  if ((r.options || []).length && !isJourneyRoute(r, rules)) return null;
  // ⛔ CCODE-518 — THE LAND IS THE ARBITER, AND A GRAPH CAN BE WRONG ABOUT IT.
  // Erik, in play: "why is the journey to Whistling woman Post popping up as 36.1 days when everyone literally
  // just agreed it was 2 hours walk???" ⚠️ Measured on that pair: `walkingDays` between their `worldPos` is
  // 0.145 days — three and a half hours — and the route said 36.1 days, 249 times the ground. The destination
  // is a SHARED place carrying the connections of the world it was minted in, so `routeBetween` walked another
  // character's map. Meanwhile `holdsNear`, which reads `worldPos`, called the same place "(here)" on the very
  // same screen.
  // ⛑ A ROAD MAY BE LONGER THAN THE CROW FLIES — a chasm, a river, a mountain — so this does not second-guess
  // an honest detour. It only refuses the absurd: when the ground between two places is under a day's walk,
  // no graph makes that a journey, and `planJourney` already has the right answer for a trip that short.
  const overland = (() => { try { return walkingDays(locations[fromId], locations[destId]); } catch { return null; } })();
  const R518 = journeyRules(rules);
  if (Number.isFinite(overland) && overland > 0 && overland < (Number(R518.minDays) || 1)) {
    const routed = Number((r.options || [])[0]?.days) || 0;
    if (routed > overland * (Number(R518.routeSanityFactor) || 4)) return null;   // a step, whatever the graph says
  }
  // a marcher's road is shorter: the WALKED days shrink, a gate's hours do not
  const crafts = journeyCraftsOf(character, rules, abilities);
  // ⛔ CCODE-432: and a rider's is — set out from where you keep mounts, and the better of the two carries the pace
  // ⛔ CCODE-772: …and so is anybody's who is carried — by a beast, a craft of theirs, or somebody else's. The fastest sets the pace and nothing multiplies.
  const by = carriersFor(character, { fromId, rules, abilities, npcs, party, companionIds, riders, stay });
  const carried = by.road && 1 - 1 / by.road.speed > (crafts.march?.share || 0) ? by.road : null;
  const march = carried ? 1 - 1 / carried.speed : (crafts.march?.share || 0);
  // ✅ ERIK 12-12, on F118 (the card said 87 days and the clock moved 306): what slows the roads is IN the days, so the card, the food and the clock agree
  const arc = slow && Number(slow.mult) > 0 && Number(slow.mult) !== 1 ? { mult: Number(slow.mult), arcName: slow.reasons?.[0]?.arcName || null, why: slow.reasons?.[0]?.why || null } : null;
  const s = arc?.mult || 1;
  const pace = (o, m) => ({ ...o, days: o.kind === "gate"
    ? (Number(o.walkIn || 0) + Number(o.walkOut || 0)) * (1 - m) * s * (1 - lesser) + (Number(o.gate?.hours) || 0) / 24
    : Number(o.days) * (1 - m) * s * (o.kind === "road" ? 1 - lesser : 1) });
  const onFoot = (label, c) => !c ? label : String(label || "").replace(/^on foot/, c.how === "ride" ? "in the saddle" : c.how === "machine" ? "by machine" : `by ${c.name}`);
  const options = (r.options || []).map((o, i) => wayOf(o.kind === "country" ? { ...o, label: onFoot(o.label, carried), ...(carried ? { carrier: carried, toll: carried.toll || 0 } : {}) } : march || s !== 1 || lesser ? { ...pace(o, march), label: onFoot(o.label, carried), ...(carried ? { carrier: carried, toll: carried.toll || 0 } : {}) } : o, i, locations, march, content, s, lesser));
  /* ✅ ERIK (2026-10-08, via Aevi): *"A plan between two ends joined by a sea lane offers two ways: the road, as now; by water,
   * a passage taken at the coastal end. It moves at the 'by water' speed already in Erik's lever-C table (3×,
   * `trade.waterSpeed`), so there is one number for water and not two."* The lanes are `content.seaLanes` — the derived list
   * the map draws from — so the boat is offered exactly where the map shows one. */
  const laneKey = fromId < destId ? `${fromId}|${destId}` : `${destId}|${fromId}`;
  if ((content?.seaLanes || []).includes(laneKey)) {
    const words = seaWayWords(rules);
    const speed = Number(rules?.economy?.holdStore?.trade?.waterSpeed) || 3;
    for (const o of options) if (o.kind !== "gate" && !o.choice) o.choice = words.road;
    const boat = { kind: "water", label: "by water", days: (Number(walkingDays(locations[fromId], locations[destId])) || 0) / speed, path: [fromId, destId], speed };
    options.push({ ...wayOf(boat, options.length, locations, 0, content), choice: words.water, speed });
  }
  /* ⛔ CCODE-772 — THE WAYS THAT ARE NOT THE ROAD YOU WOULD WALK. Horses hired here for the quickest road; flight, straight over what the road goes through; a door
   * opened there by somebody who can, to a place the character has stood in. Each is offered beside the road, and none is chosen for the player. */
  const P = paceRules(rules);
  const ground = (r.options || []).find(o => o.kind === "road");
  if (ground && liveryAt(locations[fromId], rules) && by.mountsShort && 1 - 1 / P.ride > march) {
    const m = 1 - 1 / P.ride, o = pace(ground, m), fee = hireCost(by.mountsShort, o.days, rules);
    const hired = { how: "ride", way: "road", speed: P.ride, name: by.mountsShort > 1 ? "hired horses" : "a hired horse", hired: true };
    options.push({ ...wayOf({ ...o, label: onFoot(o.label, hired), carrier: hired }, options.length, locations, m, content, s, lesser), fee, horses: by.mountsShort,
      choice: `${by.mountsShort > 1 ? `Hire ${by.mountsShort} horses` : "Hire a horse"} for ${priced ? priced(fee) : `${fee} crystal`}` });
  }
  if (by.air) {
    const o = { kind: "air", label: by.air.speed > 1 ? "through the air" : "straight across", days: (Number(walkingDays(locations[fromId], locations[destId])) || 0) / by.air.speed, path: [fromId, destId], speed: by.air.speed,
      carrier: by.air, toll: by.air.toll || 0 };
    const c = by.air, whose = c.by ? `${c.by}'s ` : "";
    options.push({ ...wayOf(o, options.length, locations, 0, content), choice: c.how === "fly" ? `Fly with ${c.by}` : c.speed > 1 ? `Fly by ${whose}${c.name}` : `Straight across by ${whose}${c.name}` });
  }
  if (by.open && Number(character?.placeMemory?.[destId]?.visits) > 0) {
    const c = by.open;
    options.push({ ...wayOf({ kind: "open", label: `through a way opened by ${c.by ? `${c.by}'s ` : ""}${c.name}`, days: (c.hours || 1) / 24, path: [fromId, destId], energy: c.toll || 0,
      gate: { from: fromId, to: destId, hours: c.hours || 1 }, carrier: c }, options.length, locations, 0, content), choice: `Go by ${c.by ? `${c.by}'s ` : ""}${c.name}` });
  }
  /* ⛔ CCODE-833 · ERIK 2026-12-14: "in the cases where the road send them the long way around the journey should offer overland travel. a players skills can help with that, and
   * some would even prefer it." Beside the road, last of the ways; the only way where no road goes; and the one the plan is set to when they said they would leave the road. */
  if (!route) {
    const off = overlandOption({ character, fromId, destId, locations, content, rules, abilities, npcs, party, companionIds, riders, stay, roadDays: ground?.days ?? null, roadPace: (1 - march) * s * (1 - lesser),
      carrier: carried, march: crafts.march?.share || 0, knows: (id) => isPlaceKnown(character, id, locations) });
    if (off && (options.length || off.days >= (Number(R518.minDays) || 1))) {
      const first = options.find(o => o.kind === "road" && !o.fee);
      if (off.round && first && !first.choice) first.choice = seaWayWords(rules).road;
      options.push({ ...wayOf({ ...off, label: onFoot(off.label, carried), ...(carried && carried.how !== "machine" ? { carrier: carried, toll: carried.toll || 0 } : {}) }, options.length, locations, 0, content), choice: off.joined ? "Cut across open country" : "Go across open country" });
    }
  }
  if (!options.length) return null;
  const chosen = (prefer && options.find(o => o.kind === prefer)) || options[0];
  return {
    id: `journey-${destId}-${worldDay ?? "x"}`, destId, destName: journeyDestName(character, destId, locations, fromId, said), ...(said ? { said } : {}), fromId, fromName: locations[fromId]?.name || fromId,
    createdWorldDay: worldDay, options, chosenKey: chosen.key, soleWay: !!r.soleOption,
    rations: { needed: rationsFor(chosen.days, rules), carried: provisionsCarried(character, rules, catalog) },
    company: (companyNames || []).filter(Boolean),
    // ⛔ CCODE-932 (Aevi's P157): who stays when this road begins, by id and by name, and the player's own ticks; the horses, the rations and "with…" are for the rest
    ...(stay?.length ? { stay: stay.map(String), stayNames: stay.map(id => character?.npcRegistry?.[id]?.name || npcs?.[id]?.name || String(id)) } : {}),
    ...(picked && Object.keys(picked).length ? { picked: { ...picked } } : {}),
    // who carries the road, by name — the card and the arrival both say it
    crafts: Object.fromEntries(Object.entries(crafts).filter(([, v]) => v.by.length && !(carried && v === crafts.march)).map(([k, v]) => [k, v.by.map(b => b.name)])),
    slow: arc, riders: by.riders, only: by.only.slice(0, 2),
    ...(knower ? { knows: { name: knower.name, by: knower.by, rank: knower.rank, lesser: Math.round(lesser * 100) / 100 } } : {}),   // ⛔ CCODE-988: who knows the way, and what it takes off   // `slow` is on every plan from CCODE-772: an older one has no such key, and the road still slows it
    ...(ground && liveryAt(locations[fromId], rules) && by.mountsShort ? { buy: { count: by.mountsShort, value: P.hire.buy * by.mountsShort } } : {}),
  };
}

/** The way the plan is set to take. Pure. */
export function chosenWay(plan) {
  return (plan?.options || []).find(o => o.key === plan.chosenKey) || (plan?.options || [])[0] || null;
}

/** ⛔ CCODE-833: the way off the roads a plan holds, or null. Pure. */
export function countryWay(plan) { return (plan?.options || []).find(o => o.kind === "country") || null; }

/** The road and the country in one phrase, for a button and the words before a card: `{ road, country }` in days, or null where the plan does not hold both. Pure. */
export function roadAndCountry(plan) {
  const road = (plan?.options || []).find(o => (o.kind === "road" || o.kind === "gate") && !o.fee), country = countryWay(plan);
  return road && country ? { road: road.days, country: country.days, shorter: country.days < road.days } : null;
}

/** ⛔ CCODE-833: what leaving the road means, said where both are offered — and, once it is chosen, what they go without. Null with no way off the roads. Pure. */
export function openCountryLine(plan) {
  const c = countryWay(plan), w = chosenWay(plan);
  if (!c) return null;
  if (w === c) return `${c.joined ? "Part of this way has no road, so there are few roofs there" : "There is no road this way, so there are few roofs"} and nobody to buy food from. Hard ground on the way is played through when you reach it.`;
  if (!c.round) return null;
  return `The road goes the long way round: about ${c.round >= 3 ? Math.round(c.round) : c.round} times as far as a straight line. You could leave it and cross open country instead.`;
}

/** ⛔ CCODE-772: A WAY AS A BUTTON SAYS IT — "Hire a horse for 14 crystal — 48 days", "through the Axis gate — 21 days". Pure. */
export function wayWords(w) {
  const days = w?.kind === "open" ? "about an hour" : `${w?.days} day${Number(w?.days) === 1 ? "" : "s"}`;
  return w?.choice ? `${w.choice} — ${days}` : `${days} ${w?.label || ""}`.trim();
}

/** Choose another of the plan's ways; the rations it needs follow. Returns the plan. */
export function chooseWay(plan, key, rules = {}) {
  if (!plan || !(plan.options || []).some(o => o.key === key)) return plan;
  plan.chosenKey = key;
  plan.rations = { ...(plan.rations || {}), needed: rationsFor(chosenWay(plan).days, rules) };
  return plan;
}

const dangerWord = (lvl) => lvl >= 4 ? "deadly" : lvl >= 3 ? "perilous" : lvl >= 2 ? "dangerous" : "uneasy";
const listed = (xs) => xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs.join("");

/** ⛔ CCODE-772 (F118): WHY THE ROAD IS LONGER THAN THE MAP, on the way that is chosen: a road is slowed, a boat or a wing is not. Null when nothing slows it. Pure. */
export function slowLine(plan) {
  const s = plan?.slow;
  if (!s || !(s.mult > 1) || !chosenWay(plan)?.slowed) return null;
  return `${s.arcName || "the world"} makes every road about ${round1(s.mult)} times as long${s.why ? `: ${s.why}` : ""}`;
}

/** The plan in one line — the card, the quest log and the GM all read this. Pure. */
export function journeyLine(plan, { carried = null, rules = {} } = {}) {
  const w = chosenWay(plan);
  if (!w) return "";
  const have = carried ?? plan.rations?.carried ?? 0, need = plan.rations?.needed ?? 0;
  const bits = [`${w.kind === "open" ? "about an hour" : `about ${w.days} day${w.days === 1 ? "" : "s"}`} ${w.label}${w.energy ? ` (${w.energy} energy${w.kind === "open" ? "" : " at the gate"})` : ""}`];
  bits.push(need ? `${need} ration${need === 1 ? "" : "s"} for the road — you carry ${have}${have < need ? ` (${need - have} short)` : ""}; ${rationWords(rules)}` : "no rations needed");   // CCODE-969: say what a ration is
  if (w.nights) bits.push(w.roofs ? `${w.camps} night${w.camps === 1 ? "" : "s"} in the open, ${w.roofs} under a roof` : `${w.nights} night${w.nights === 1 ? "" : "s"} in the open`);
  const hard = (w.legs || []).filter(l => l.obstacle).map(l => l.toName);   // ⛔ CCODE-833
  if (hard.length) bits.push(`hard ground on the way: ${listed(hard)}`);
  if (w.worst) bits.push(`the worst of the ${w.kind === "country" ? "way" : "road"}: ${w.worst.name} (${dangerWord(w.worst.level)})`);
  bits.push(plan.company?.length ? `with ${listed(plan.company)}` : "alone");
  if (plan.stayNames?.length) bits.push(`${listed(plan.stayNames)} ${plan.stayNames.length === 1 ? "stays" : "stay"} here`);   // ⛔ CCODE-932
  const c = plan.crafts || {};
  const carriedBy = [c.march?.length ? `${listed(c.march)} shortens the road` : null, c.forage?.length ? `${listed(c.forage)} forages on the move` : null,
    c.shelter?.length ? `${listed(c.shelter)} makes camp` : null, c.endureHealth?.length || c.endureEnergy?.length ? `${listed([...(c.endureHealth || []), ...(c.endureEnergy || [])])} bears the hunger` : null].filter(Boolean);
  if (w.kind === "country" && w.guides?.length) carriedBy.unshift(`${listed(w.guides)} make${w.guides.length === 1 ? "s" : ""} the country easier`);   // ⛔ CCODE-833
  if (w.carrier) carriedBy.unshift(`${carrierWords(w.carrier)}${w.toll ? ` (${w.toll} energy a leg)` : ""}`);   // ⛔ CCODE-432, CCODE-772
  const k988 = plan.knows, knower988 = k988 ? `${k988.by ? `${k988.by}'s ` : ""}${k988.name}` : "";   // ⛔ CCODE-988: says why, for each
  if (k988 && w.unknownGate) carriedBy.push(`through a gate you've never used: ${knower988}`);
  if (k988 && w.lesser) carriedBy.push(`by cart paths and game trails, not the main road: ${knower988}`);
  if (carriedBy.length) bits.push(carriedBy.join("; "));
  const slow = slowLine(plan);
  if (slow) bits.push(slow);
  return bits.join(" · ");
}

/** ⛔ THE ONE-STEP QUEST a journey is logged as. Pure. */
export function journeyQuest(plan, { nowISO = null, day = null, carried = null } = {}) {
  return { id: plan.id, kind: "journey", structured: false, status: "active", title: `Journey to ${plan.destName}`,
    summary: `${journeyLine(plan, { carried })}. Ready yourself — rations, your people, what you leave behind — and set out when you are ready.`,
    progress: [], giver: null, startedAt: nowISO, startedAtDay: day, journeyDestId: plan.destId };
}

/** ⛔ THE QUEST'S DOORS, in one place — the app never reaches into the quest list (§189 counts that). Log a journey: the plan on the
 *  character and its one-step quest; a new plan replaces the active one. Mutates. */
export function logJourneyOn(character, plan, { nowISO = null, day = null, carried = null } = {}) {
  if (!character || !plan) return null;
  const quests = Array.isArray(character.quests) ? character.quests : (character.quests = []);
  // ⛔ CCODE-390: A JOURNEY ALREADY ON THE ROAD IS NOT THROWN AWAY BY A NEW PLAN. To the same place, the new plan is the road from where
  // they stand, and what was walked stays walked; to somewhere else, the old journey is set down with the record of how far it got.
  const prior = character.journey;
  if (prior === plan) return plan;   // the journey already logged — nothing to re-plan, and its road is not walked again
  if (prior?.underway) {
    if (prior.destId === plan.destId) {
      const u = prior.underway;
      plan.id = prior.id;
      plan.underway = { ...u, legIndex: 0, wayKey: plan.chosenKey, replanned: (Number(u.replanned) || 0) + 1 };
      if (prior.riding) plan.riding = prior.riding;   // ⛔ CCODE-772: the horse is still under them after a detour
      const q = quests.find(x => x && x.id === prior.id);
      if (q) q.summary = journeyQuest(plan, { carried }).summary;
      character.journey = plan;
      character._pendingArrival = null;
      return plan;
    }
    const q = quests.find(x => x && x.id === prior.id && x.status === "active");
    if (q) {
      q.status = "resolved";
      q.progress = [...(q.progress || []), `Set down at ${plan.fromName} for a journey to ${plan.destName} — ${(prior.underway.legs || []).length} leg${(prior.underway.legs || []).length === 1 ? "" : "s"} walked, ${Math.round(Number(prior.underway.daysWalked) || 0)} days on the road.`].slice(-8);
    }
  }
  for (let i = quests.length - 1; i >= 0; i--) if (quests[i]?.kind === "journey" && quests[i].status === "active") quests.splice(i, 1);
  // CCODE-794 (Aevi's P36): a second journey to the same place on the same day took the finished one's id, and two quests answered to it
  if (quests.some(q => q?.id === plan.id)) { const base = plan.id; let n = 2; while (quests.some(q => q?.id === `${base}-${n}`)) n++; plan.id = `${base}-${n}`; }
  quests.push(journeyQuest(plan, { nowISO, day, carried }));
  character.journey = plan;
  character._pendingArrival = null;
  return plan;
}

/** ⛔ CCODE-794 (Aevi's P36) — THE JOURNEYS A SAVE SAYS IT HAS. A journey still open to the place they stand in, or that no plan stands behind, is over; and where a
 *  finished one has a twin under its id that was never walked, the twin goes. Returns the titles: `closed`, and `dropped`, which the player is told. Mutates. */
export function tidyJourneys(character) {
  const quests = character?.quests;
  if (!Array.isArray(quests)) return [];
  const road = (q) => q?.kind === "journey" || !!q?.journeyDestId, walked = (q) => (q.progress || []).length > 0, out = { closed: [], dropped: [] };
  for (const q of quests) if (road(q) && q.status === "active" && q.id !== character.journey?.id) {
    q.status = q.journeyDestId === character.currentLocationId ? "completed" : "resolved"; out.closed.push(q.title);
  }
  character.quests = quests.filter(q => {
    if (!road(q) || walked(q) || q.id === character.journey?.id) return true;
    const twin = quests.find(x => x !== q && road(x) && x.id === q.id && (walked(x) || quests.indexOf(x) < quests.indexOf(q)));
    if (twin) out.dropped.push(q.title);
    return !twin;
  });
  return out;
}

/** The quest's line follows the plan — a way chosen, rations bought. Mutates. */
export function refreshJourneyOn(character, { carried = null, locations = null } = {}) {
  const plan = character?.journey;
  const q = plan && (character.quests || []).find(x => x && x.id === plan.id);
  // ✅ AEVI: *"If the character hears of it on the way, the plan's line takes the name from then on, the same as the map does."*
  if (plan && locations && locations[plan.destId]) {
    const nm = journeyDestName(character, plan.destId, locations, plan.fromId, plan.said);
    if (nm !== plan.destName) { plan.destName = nm; if (q) q.title = `Journey to ${nm}`; }
  }
  if (q) q.summary = journeyQuest(plan, { carried }).summary;
  return q || null;
}

/** Stay: the plan and its quest go. Returns the plan that was dropped. Mutates. */
export function dropJourneyOn(character) {
  const plan = character?.journey || null;
  if (!plan) return null;
  character.journey = null;
  if (Array.isArray(character.quests)) character.quests = character.quests.filter(q => !(q && q.id === plan.id));
  return plan;
}

/** Arrived: the quest is completed with what the road was, and the plan is spent — with whoever had agreed to carry them on it. Mutates. */
export function completeJourneyOn(character, plan, note = null) {
  if (character && plan?.underway) character.passage = null;
  const q = plan && (character?.quests || []).find(x => x && x.id === plan.id);
  if (q) { q.status = "completed"; if (note) q.progress = [...(q.progress || []), note]; }
  if (character) character.journey = null;
  return q || null;
}

/** The chance a hungry day's foraging finds food: the wits of the one who walks, and — above what wits alone can find — the gathering crafts
 *  they hold. Pure. */
export function forageChanceOf(character, rules = {}, crafts = null) {
  const R = journeyRules(rules);
  const wits = Number(character?.subAttributes?.wits ?? character?.attributes?.practical ?? 2) || 0;
  const byWits = Math.min(Number(R.forageMax) || 0.6, (Number(R.forageBase) || 0) + (Number(R.foragePerWits) || 0) * wits);
  return Math.max(0, Math.min(Number(R.craftCeiling?.forage) || 0.9, byWits + ((crafts || {}).forage?.share || 0)));
}

/** ⛔ THE ROAD'S DAYS, EATEN ONE AT A TIME — the one hunger model the whole road and each leg of it share. `state` carries from leg to leg:
 *  `{ daysWalked, countedDays, foodDaysLeft, rationsEaten, foraged, hungryDays }`. A day is counted once, when the road first reaches into it;
 *  it is fed from a ration already opened, then by opening another of the `rations` still carried, then by foraging — or it is walked
 *  hungry. Mutates `state`; returns this stretch's share: `{ counted, rations, foraged, hungry }`. */
export function walkRoadDays(state, days, { rations = 0, daysPerProvision = 2, forageChance = 0, rng = Math.random } = {}) {
  const per = Math.max(0.1, Number(daysPerProvision) || 2);
  const before = { counted: Number(state.countedDays) || 0, foraged: Number(state.foraged) || 0, hungry: Number(state.hungryDays) || 0 };
  state.daysWalked = (Number(state.daysWalked) || 0) + Math.max(0, Number(days) || 0);
  // float noise must never count a day twice: 3 legs of a third of a day are one day, not two
  const counted = Math.max(before.counted, Math.ceil(Math.round(state.daysWalked * 1e6) / 1e6));
  state.foodDaysLeft = Number(state.foodDaysLeft) || 0;
  state.rationsEaten = Number(state.rationsEaten) || 0;
  state.foraged = before.foraged; state.hungryDays = before.hungry;
  let opened = 0;
  for (let d = before.counted; d < counted; d++) {
    if (state.foodDaysLeft >= 1) { state.foodDaysLeft -= 1; continue; }
    if (opened < rations) { opened++; state.rationsEaten++; state.foodDaysLeft += per - 1; continue; }
    if (rng() < forageChance) state.foraged++; else state.hungryDays++;
  }
  state.countedDays = counted;
  return { counted: counted - before.counted, rations: opened, foraged: state.foraged - before.foraged, hungry: state.hungryDays - before.hungry };
}

/** What hunger has cost by now, over the whole road so far — the caps hold across every leg: the share of energy left to arrive with, and
 *  the health taken. Running out COSTS; it never kills (SNG-331 §2). Pure. */
export function hungerCost(hungryDays, character, rules = {}, crafts = null) {
  const R = journeyRules(rules), c = crafts || {};
  const h = Math.max(0, Number(hungryDays) || 0);
  return {
    energyShare: 1 - Math.min(Number(R.hungryEnergyMax) || 0.6, (Number(R.hungryEnergyPerDay) || 0) * h) * (1 - (c.endureEnergy?.share || 0)),
    healthLoss: Math.floor(Math.min(Math.max(0, h - (Number(R.hungryHealthGraceDays) || 0)),
      Number(character?.maxHealth) > 0 ? Math.floor(Number(character.maxHealth) * (Number(R.hungryHealthMaxShare) || 0.3)) : Infinity) * (1 - (c.endureHealth?.share || 0))),
  };
}

/** Take `n` rations out of the pack, stack by stack. Mutates. Returns how many were taken.
 *  ⛔ CCODE-969 (Aevi's P170, F400): IN DAYS, NOT IN ITEMS. One ration took one whole item, so the first meal ate a ten-day bag. Now `n` rations are
 *  `n × daysPerProvision` days, taken off what each stack holds; a bag holding more keeps the rest (`daysLeft`), and goes when it is empty. */
export function eatProvisionsOn(character, n, rules = {}, catalog = {}) {
  const per = Math.max(0.1, Number(journeyRules(rules).daysPerProvision) || 2), want = Math.max(0, Math.floor(Number(n) || 0));
  let left = want * per;
  for (const it of [...(character?.inventory || [])]) {
    if (left <= 1e-9) break;
    if (!isProvision(it, rules, catalog)) continue;
    left -= takeDaysFrom(character, it, left, rules);
  }
  return Math.min(want, Math.round((want * per - Math.max(0, left)) / per));
}
/** Take up to `days` of food out of one stack: whole items first from the top, then the opened one keeps what is left. Mutates. → days taken. */
function takeDaysFrom(character, it, days, rules = {}) {
  const full = provisionDays(it, rules), held = provisionDaysHeld(it, rules), take = Math.min(held, Math.max(0, days));
  const rest = Math.round((held - take) * 1000) / 1000, qty = Math.max(0, Number(it.qty) || 1);
  const keep = rest <= 1e-9 ? 0 : Math.ceil(rest / full - 1e-9);
  if (qty - keep > 0) removeItem(character, it.customName || it.name, qty - keep);
  if (keep > 0) { const open = Math.round((rest - (keep - 1) * full) * 1000) / 1000; if (open < full) it.daysLeft = open; else delete it.daysLeft; }
  return take;
}
/** ⛔ CCODE-969 (P170's third door): EATING FROM A BAG THAT HOLDS SEVERAL DAYS EATS ONE OF THEM. The pack's Consume took the whole bag for one meal. One
 *  day comes off it, the meal's own effects are had once, and the bag says what is left. Null for a thing that holds a day or less (eaten whole, as
 *  before). Mutates. → { fx, daysLeft } */
export function eatADayFrom(character, it, rules = {}, catalog = {}) {
  if (!it || !it.consumable || !isProvision(it, rules, catalog) || provisionDaysHeld(it, rules) <= 1) return null;
  const fx = it.effects || {};
  if (fx.health) character.health = Math.max(0, Math.min(character.maxHealth, character.health + fx.health));
  if (fx.energy) character.energy = Math.max(0, Math.min(character.maxEnergy, character.energy + fx.energy));
  takeDaysFrom(character, it, 1, rules);
  return { fx, daysLeft: character.inventory.includes(it) ? provisionDaysHeld(it, rules) : 0 };
}
/** What a ration is, in words, for the card: "a ration is 2 days' food". Pure. */
export function rationWords(rules = {}) {
  const per = Math.max(0.1, Number(journeyRules(rules).daysPerProvision) || 2);
  return `a ration is ${per === 1 ? "a day's" : `${per} days'`} food`;
}

/** ⛔ SETTING OUT: what the whole road costs, walked without a stop — the same days, rations and hunger the legs cost one by one. `rng` for
 *  the forage rolls. Pure. */
export function journeyOutcome(plan, character, { rules = {}, catalog = {}, rng = Math.random, abilities = {} } = {}) {
  const w = chosenWay(plan);
  if (!w) return null;
  const R = journeyRules(rules);
  const crafts = journeyCraftsOf(character, rules, abilities);
  const chance = forageChanceOf(character, rules, crafts);
  const road = {};
  walkRoadDays(road, w.days, { rations: provisionsCarried(character, rules, catalog), daysPerProvision: R.daysPerProvision, forageChance: chance, rng });
  const cost = hungerCost(road.hungryDays, character, rules, crafts);
  return {
    destId: plan.destId, wayKey: w.key, days: w.days, hours: Math.round(w.days * 24), gateEnergy: w.energy || 0, path: w.path,
    rationsEaten: road.rationsEaten, rationsShort: Math.max(0, rationsFor(w.days, rules) - road.rationsEaten), foraged: road.foraged, hungryDays: road.hungryDays,
    energyShare: cost.energyShare, healthLoss: cost.healthLoss,
    forageChance: Math.round(chance * 100) / 100,
    carriedBy: Object.fromEntries(Object.entries(crafts).filter(([, v]) => v.by.length).map(([k, v]) => [k, v.by.map(b => b.name)])),
  };
}

/** What the GM is told while a journey is planned and the character has not set out. Null with none — and null once it is on the road,
 *  which `journeyroad.journeyUnderwayForGM` tells instead. Pure. */
export function journeyForGM(character) {
  const plan = character?.journey;
  if (!plan?.destId || plan.underway) return null;
  return `- ${plan.fromName} → ${plan.destName}: ${journeyLine(plan)}.`;
}

/** The instruction that opens the arrival scene, with what the road was — and, walked leg by leg (CCODE-390), the nights it really had,
 *  how each perilous leg came through and where the road stopped. Pure. */
export function journeyArrivalPrompt(plan, outcome, { names = [] } = {}) {
  const w = chosenWay(plan);
  const nights = outcome?.nights ?? w?.nights, roofs = outcome?.roofs ?? w?.roofs, camps = outcome?.camps ?? w?.camps;
  const via = (outcome?.path || []).slice(1, -1).map(id => names[id] || null).filter(Boolean);
  const food = outcome?.rationsShort
    ? ` The rations ran short: ${outcome.foraged ? `foraging found ${outcome.foraged} day${outcome.foraged === 1 ? "" : "s"} of food, and ` : ""}${outcome.hungryDays} day${outcome.hungryDays === 1 ? "" : "s"} went hungry — let it show in how they arrive; the engine has already taken its cost.`
    : " They ate on the road as they planned.";
  const cb = outcome?.carriedBy || {};
  const crafts = [cb.march?.length ? `${listed(cb.march)} kept the pace` : null, cb.forage?.length && outcome?.foraged ? `${listed(cb.forage)} found food along the way` : null,
    cb.shelter?.length ? `${listed(cb.shelter)} made the camps` : null].filter(Boolean);
  const OUT = { clean: "came through as planned", rough: "came through, roughly" };
  const came = w?.carrier ? ` They came ${/^the /.test(carrierWords(w.carrier)) ? "with " : ""}${carrierWords(w.carrier)}${w.carrier.tell ? `, and ${w.carrier.tell}` : ""}.` : "";   // ⛔ CCODE-772: how they came, and what that left behind
  const perils = (outcome?.legGambits || []).filter(g => OUT[g.outcome]).map(g => `the way into ${g.toName} ${OUT[g.outcome]}`);
  const stops = (outcome?.stops || []).filter(s => s.atName).map(s => s.atName);
  const from = plan.underway?.fromName || plan.fromName;
  return `(The character has arrived at the end of a journey: ${Number(outcome.days) >= 0.1 ? `${outcome.days} days` : "an hour"} from ${from} to ${plan.destName}, ${w?.label || "on foot"}${via.length ? `, through ${listed(via)}` : ""}${plan.company?.length ? `, with ${listed(plan.company)}` : ""}.${plan.left?.length ? ` ${listed(plan.left)} stayed behind at ${from} and ${plan.left.length === 1 ? "is" : "are"} not here.` : ""} ${nights ? `${camps} night${camps === 1 ? "" : "s"} were spent in the open${roofs ? ` and ${roofs} under a roof` : ""}.` : ""}${came}${food}${crafts.length ? ` Their crafts carried the road: ${crafts.join("; ")}.` : ""}${perils.length ? ` ${w?.kind === "country" ? "Hard" : "Perilous"} country on the way: ${listed(perils)}.` : ""}${w?.kind === "country" ? " No road runs the way they came: they crossed open country and found their own way." : ""}${stops.length ? ` The road stopped at ${listed([...new Set(stops)])} and was taken up again.` : ""} Open the scene with the arrival; the road itself can be a short passage, never a new danger — the engine has already asked what the road held.)`;
}
