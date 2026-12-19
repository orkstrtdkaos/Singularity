// engine/pace.js — ⛔ CCODE-772: WHAT CARRIES YOU. How fast a road goes, and who or what makes it faster. Pure, except the op that records an offer.
//
// ✅ ERIK 2026-12-12: "we need to make faster travel available. That's horses or other beasts, getting a skill applied on you by someone, or other
// mechanized assist travel... flying is a huge one but that skill is somewhat rare." And on the numbers: "i want the horses and beasts to be about 4x speed."
//
// ⚑ MEASURED FIRST: 40 crafts have the `travel` function and the journey plan counted one (Hard Mile). Shortened Road says "a journey takes roughly HALF
// the time … works for you and those walking with you" and changed nothing. 11 crafts fly. Nothing sold, hired or lent a horse.
//
// ⛑ THE RULES:
//   · ONE CARRIER SETS THE PACE, THE FASTEST, AND THEY NEVER MULTIPLY — the rule lever C already has for carts.
//   · IT CARRIES EVERYBODY OR IT IS NOT A WAY. You, the people at your side and the players in your party count; a companion keeps up by itself. A craft that
//     carries only its wielder says so on the card instead of leaving people behind.
//   · IT DOES NOT MATTER WHOSE IT IS: yours, somebody at your side, another player's, or a person who has agreed to it in play (`passageOps`).
//   · FLIGHT GOES STRAIGHT, over the danger, and the world's arcs do not slow it. Roads they slow (`slow`), and the card says by how much.
// The table below is Aevi's own words on each craft turned into numbers (`mechanic.note`, `bounds`, `tree`): Unlit Step "legs cost normal days", Stepped Span
// "DOES NOT GO FASTER THAN A WALK". `rules.journey.pace` overrides any of it.

import { mountsAt } from "./holdings.js";
import { withYou } from "./company.js";
import { hiresOut, hiredMounts, hireNamed, takeHire } from "./hires.js";   // CCODE-1160: a hired horse is a horse you have, with terms
import { effectiveEnergyCost } from "./progression.js";

export const ALL = 99;
export const PACE_DEFAULTS = Object.freeze({
  ride: 4,                     // ✅ ERIK 12-12: "horses and beasts … about 4x speed"
  machine: 4,                  // a crewed or driven thing on the road keeps a horse's pace
  fly: 6,                      // ⚠️ mine, shown to Erik as proposed; he changed only the riding
  hire: {
    base: 2, perDay: 0.25, most: 15,   // in crystal, for each rider: a short hire is a meal and a bed, and the longest is still less than owning one
    buy: 20, days: 10,   // `buy` is also what a hired one is worth, where its bill stops (Erik, 12-18); `days`: what a hire's money covers when nobody says (CCODE-1160)
    maxDanger: 2,              // nobody keeps a livery yard in perilous country
    tags: ["settlement", "city", "town", "village", "market", "trade", "travel", "road", "waypoint", "outpost", "farming", "gate_yard"],
  },
  mountWords: ["horse", "horses", "pony", "ponies", "mule", "mules", "donkey", "mare", "gelding", "stallion", "steed", "mount", "riding beast", "riding lizard", "riding bird"],
  notMountWords: ["blanket", "tack", "feed", "hair", "shoe", "shoes", "saddle", "bridle", "harness", "figurine", "carving", "carved", "toy", "statue", "token", "whistle", "meat", "hide",
    "skull", "bone", "barding", "cart", "collar", "brush", "charm", "painting", "map", "deed", "voucher"],
  // `from`: the rank it starts at · `way`: road | air | open · `others`: how many besides the one who works it · `toll`: what it costs the wielder, in casts a leg
  crafts: {
    shortened_road: [{ from: 1, way: "road", speed: 2, others: ALL, toll: 1 }, { from: 3, way: "road", speed: 2, others: ALL, toll: 0 }],   // "AND YOU STOP PAYING IT FORWARD"
    spanwork: [{ from: 1, way: "road", speed: 4, others: 0, toll: 1 }, { from: 3, way: "road", speed: 4, others: ALL, toll: 1 }],             // "a day's march in an hour" for the one who walks it; a horse's pace, day on day
    borrowed_hour: [{ from: 1, way: "road", speed: 4, others: 0, toll: 1, tell: "the fields and timber along the road are aged by what was drawn from them, and people there have noticed" },
      { from: 2, way: "road", speed: 6, others: 0, toll: 1, tell: "whole stretches of country stand visibly aged by what was drawn from them, and people there have noticed" }],
    carried_green: [{ from: 1, way: "road", speed: 2, others: 0, toll: 1 }, { from: 3, way: "air", speed: 6, others: 0, toll: 1 }],            // r2 "buys reach, not haste"
    carrying_note: [{ from: 2, way: "air", speed: 6, others: 0, toll: 1, tell: "they were heard coming from a mile off" }],
    light_borne: [{ from: 1, way: "air", speed: 6, others: 0, toll: 1, tell: "they shone the whole way and were seen for miles" }],
    drawn_ascent: [{ from: 2, way: "air", speed: 6, others: 1, toll: 1 }, { from: 3, way: "air", speed: 6, others: ALL, toll: 1 }],
    lucky_fall: [{ from: 2, way: "air", speed: 6, others: 0, toll: 1 }, { from: 3, way: "air", speed: 6, others: ALL, toll: 1 }],
    lifted_word: [{ from: 2, way: "air", speed: 6, others: 0, toll: 1, tell: "every settlement below saw them pass, so whatever waits has had the whole approach to prepare" }],
    borne_bargain: [{ from: 1, way: "air", speed: 6, others: 0, toll: 1, tell: "what bore them up has a price, named before they rose, and it remembers the trip" }],
    unlit_step: [{ from: 2, way: "air", speed: 1, others: 0, toll: 1, tell: "nobody saw them go and nobody knows they have come" }],
    stepped_span: [{ from: 2, way: "air", speed: 1, others: 0, toll: 1 }],
    waygate: [{ from: 1, way: "open", others: 3, toll: 1, hours: 1 }],
  },
  // ⛔ CCODE-988 (meet-up §3.2; Erik 12-16 16:21 "agree on the way-knowing crafts", 12-17 07:39 "those travel skills can find 'roads' that aren't the main road"):
  // THE CRAFTS OF KNOWING A WAY, by id. They open gates you've never used (by rank, `gatesUsableBy`), and on a road leg the knower finds a lesser way (a cart path,
  // a game trail): `each` of its days a rank, to `most`. Open country keeps `overland.crafts`; a leg is road or it's open country, so the two never meet.
  knows: { ids: ["direct_path", "known_way", "way_sense", "wayfinding", "old_roads"], lesser: { each: 0.1, most: 0.3 } },
  guardian: { id: "grown_guardian", from: 3 },   // "Big enough and Sound enough to carry you — a mount"
  // ⛔ CCODE-833 — OFF THE ROADS (`overland.js`). `over`: a road this many times the straight line is the long way round · `worth`: a way slower than this many times the road is
  // not offered · `saves`: cutting across between the roads is offered only where it takes under this share of the road's days · `ground`: a road's day on each kind of it · `ceiling`: the most the crafts together take off what the ground adds. ⚠️ The numbers are mine, for Erik to change.
  overland: {
    over: 1.5, worth: 1.25, saves: 0.9, ceiling: 0.8,
    stretchDays: 20, obstacleDays: 20, mostObstacles: 3,   // the longest stretch before the country is asked what it held (a road leg runs 29 days at the median; a short crossing is cut finer) · an obstacle for every so many days, at least one where there is hard ground
    ground: { plain: 1.4, rough: 1.8, steep: 2.6, marsh: 2.4, water: 1.2 },
    most: { country: 0.6, green: 0.6, steep: 0.6, water: 0.6 },
    // `eases`: country (finding the way) | green (only where things grow) | steep | water (marsh, and water `rank` cells from a shore) · `each`: for a rank · `alone`: below this
    // rank it serves only the one who works it (99: always). Each is the craft's own words: Known Way "GIVES YOU THE ROUTE", Stonewise "find the safe climbing line",
    // Rising Step "it is one person's footing" until Company Stair, Rivercraft "find the safe ford".
    crafts: {
      wayfinding: { eases: "country", each: 0.15 }, way_sense: { eases: "country", each: 0.15 }, known_way: { eases: "country", each: 0.2 },
      direct_path: { eases: "country", each: 0.15 }, old_roads: { eases: "country", each: 0.1 },
      root_road: { eases: "green", each: 0.2, alone: 3 },
      stonewise: { eases: "steep", each: 0.15 }, built_way: { eases: "steep", each: 0.15 }, made_crossing: { eases: "steep", each: 0.15 },
      line_and_knot: { eases: "steep", each: 0.2, alone: 2 }, ascent_path: { eases: "steep", each: 0.2, alone: 2 }, raised_road: { eases: "steep", each: 0.25, alone: 2 },
      skydancer: { eases: "steep", each: 0.2, alone: 99 },
      rivercraft: { eases: "water", each: 0.2 },
    },
  },
});

/** The pace dials in force: authored `rules.journey.pace` over the defaults. Pure. */
export function paceRules(rules = {}) {
  const A = rules?.journey?.pace || {};
  const O = PACE_DEFAULTS.overland, B = A.overland || {};
  return { ...PACE_DEFAULTS, ...A, hire: { ...PACE_DEFAULTS.hire, ...(A.hire || {}) }, crafts: { ...PACE_DEFAULTS.crafts, ...(A.crafts || {}) },
    knows: { ...PACE_DEFAULTS.knows, ...(A.knows || {}), lesser: { ...PACE_DEFAULTS.knows.lesser, ...(A.knows?.lesser || {}) } },
    overland: { ...O, ...B, ground: { ...O.ground, ...(B.ground || {}) }, most: { ...O.most, ...(B.most || {}) }, crafts: { ...O.crafts, ...(B.crafts || {}) } } };
}

const norm = (s) => ` ${String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
/** Is this thing in the pack something you ride? By its name, as a ration is — and never the tack, the toy or the voucher. Pure. */
export function isMount(it, rules = {}) {
  if (!it) return false;
  if (["weapon", "armor", "document", "consumable"].includes(String(it.kind || "").toLowerCase())) return false;
  const R = paceRules(rules), n = norm(it.name);
  return R.mountWords.some(w => n.includes(norm(w))) && !R.notMountWords.some(w => n.includes(norm(w)));
}
export function mountsOwned(character, rules = {}) {
  const its = (character?.inventory || []).filter(it => isMount(it, rules));
  return { count: its.reduce((n, it) => n + Math.max(1, Number(it.qty) || 1), 0), names: its.map(it => it.name) };
}

/** What a craft does for a road at this rank, or null when it does nothing for one. Pure. */
export function craftPace(id, rank = 1, rules = {}) {
  const steps = paceRules(rules).crafts[id];
  if (!Array.isArray(steps)) return null;
  return steps.filter(s => (Number(rank) || 1) >= s.from).sort((a, b) => b.from - a.from)[0] || null;
}

const heldBy = (list) => (Array.isArray(list) ? list : []).map(a => typeof a === "string" ? { id: a, rank: 1 }
  : { id: a?.abilityId || a?.id || null, rank: Math.max(1, Number(a?.level ?? a?.rank) || 1) }).filter(a => a.id);

/** What another player's game may know about how you travel: the crafts that carry, and how many mounts you have. No names, no prose. Pure. */
export function travelGiftsOf(character, rules = {}) {
  const R = paceRules(rules), held = heldBy(character?.abilities);
  return { crafts: held.filter(a => R.crafts[a.id] || R.overland.crafts[a.id] || a.id === R.guardian.id).map(a => ({ id: a.id, rank: a.rank })), mounts: mountsOwned(character, rules).count + hiredMounts(character) };
}

/** Who travels: the people at your side and the players with you. A companion (the bird, the hound, the motes) keeps up and is not counted, unless they are a
 *  person: CCODE-794 (Aevi's P43), Quill was priced no horse, and would have walked beside Vell's for 48 days. `riders` names those companions. Pure. */
export function ridersOf(character, { party = [], companionIds = null, riders = null, stay = null } = {}) {
  const kept = new Set([...(companionIds || []), ...(character?.companions || []).map(c => typeof c === "string" ? c : c?.id)]);
  const off = new Set((stay || []).map(String));   // ⛔ CCODE-932 (P157): who stays when this road begins, and whoever stayed somewhere else, ride nowhere
  const people = withYou(character).filter(m => m.npcId && !kept.has(m.npcId) && !off.has(String(m.npcId)));
  const players = (party || []).filter(m => m?.characterId && m.characterId !== character?.id);
  const beside = (character?.companions || []).map(c => typeof c === "string" ? c : c?.id).filter(id => (riders || []).includes(id));
  return { people, players, beside, count: 1 + people.length + players.length + beside.length };
}

/** ⛔ EVERYTHING THAT COULD CARRY THIS PARTY FROM HERE. → { riders, road, air, open, mountsShort, only }: the best road pace, the best flight, a door opened
 *  straight there (each `{ how, way, speed, name, by, craftId, toll, tell }` or null), how many mounts are lacking, and `only` — crafts that would carry the
 *  one who works them and leave the rest, in words. Pure. */
export function carriersFor(character, { fromId = null, rules = {}, abilities = {}, npcs = {}, party = [], companionIds = null, riders = null, stay = null } = {}) {
  const R = paceRules(rules);
  const who = ridersOf(character, { party, companionIds, riders, stay });
  const reg = character?.npcRegistry || {};
  const found = [], only = [];
  const named = (id) => abilities?.[id]?.name || String(id).replace(/_/g, " ");
  const consider = (list, by, { outside = false, mine = false } = {}) => {
    for (const a of list) {
      const s = craftPace(a.id, a.rank, rules);
      if (!s) continue;
      const others = outside ? who.count : who.count - 1;
      if (s.others < others) { only.push(`${mine ? "" : `${by}'s `}${named(a.id)} would carry ${s.others ? `only ${s.others + (outside ? 0 : 1)}` : mine ? "only you" : "nobody else"}, and there are ${who.count} of you`); continue; }
      const cost = mine && s.toll ? Math.round(effectiveEnergyCost(abilities?.[a.id], character, rules) * s.toll) : 0;
      found.push({ how: "craft", way: s.way, speed: s.speed || 1, hours: s.hours || null, name: named(a.id), by: mine ? null : by, craftId: a.id, toll: cost, tell: s.tell || null });
    }
  };
  consider(heldBy(character?.abilities), null, { mine: true });
  for (const m of who.people) {
    const p = reg[m.npcId] || {}, c = npcs?.[m.npcId] || {};
    consider(heldBy(p.abilities?.length ? p.abilities : p.sheet?.abilities?.length ? p.sheet.abilities : c.abilities), p.name || c.name || m.name || "someone with you");
  }
  for (const m of who.players) consider(heldBy(m.carry?.crafts || m.presence?.abilities), String(m.name || "another player").split(",")[0]);

  // ── the ride: one already under you on this journey, mounts you keep here, mounts you have, or one lent
  const road = character?.journey?.underway ? character.journey.riding : null;
  if (road) found.push({ ...road });
  const lent = passageHere(character, fromId);
  if (lent && (lent.carrier.how !== "ride" || who.count <= 2)) found.push({ ...lent.carrier, ...(lent.carrier.how === "ride" && who.count === 2 ? { speed: R.ride / 2, double: true } : {}) });   // CCODE-1160
  const kinds = rules?.economy?.holdFeatures?.kinds || null;
  const kept = kinds ? mountsAt(character, fromId, { features: { kinds } }) : null;
  if (kept) found.push({ how: "ride", way: "road", speed: R.ride, name: `from ${kept.hold.name || kept.hold.id} (${String(kept.feature.name || kept.feature.kind).split(" — ")[0]})`, stable: true });
  const mine = mountsOwned(character, rules);
  const guards = (list) => list.some(a => a.id === R.guardian.id && a.rank >= R.guardian.from) ? 1 : 0;
  const grown = (character?.companions || []).length ? guards(heldBy(character?.abilities)) : 0;
  const hired = hiresOut(character), mounts = mine.count + hiredMounts(character) + grown + who.players.reduce((n, m) => n + (Number(m.carry?.mounts) || 0), 0);
  // ⛔ CCODE-1160 (Erik, 12-18: "you can ride double but at half the speed"): a horse carries one at its full pace, or two at half, and never three; the party goes at the pace of its slowest horse
  const double = mounts < who.count && mounts * 2 >= who.count, whose = hired.length && !mine.count ? hired[0].what : mine.count ? `your ${String(mine.names[0]).replace(/^(a|an|the|your)\s+/i, "").replace(/^[A-Z](?=[a-z])/, ch => ch.toLowerCase())}` : "your grown guardian";
  if (mounts >= who.count || (mounts && double)) found.push({ how: "ride", way: "road", speed: double ? R.ride / 2 : R.ride, ...(double ? { double: true } : {}), ...(hired.length && !mine.count ? { hireId: hired[0].id } : {}), name: `${mounts > 1 || who.count > 2 ? (hired.length ? "the horses you have" : "your own mounts") : whose}${double ? ", two to a horse" : ""}` });

  const best = (way) => found.filter(f => f.way === way).sort((a, b) => b.speed - a.speed || a.toll - b.toll || 0)[0] || null;
  return { riders: who.count, road: best("road"), air: best("air"), open: best("open"), mountsShort: Math.max(0, who.count - mounts), only };
}

/** ⛔ CCODE-833: WHO KNOWS THE COUNTRY. Every craft in the party that eases open ground, each at the best rank anybody brings: `{ country, green, steep, water }`, each
 *  `{ share, by }` (whose, in words), and `water.reach`, how many cells of water they will cross. A craft that serves only its worker counts for a party of one. Pure. */
export function guidesFor(character, { rules = {}, abilities = {}, npcs = {}, party = [], companionIds = null, riders = null, stay = null } = {}) {
  const O = paceRules(rules).overland, who = ridersOf(character, { party, companionIds, riders, stay }), reg = character?.npcRegistry || {}, best = {};
  const take = (list, by) => { for (const a of list) { const c = O.crafts[a.id]; if (!c || (a.rank < (c.alone || 0) && who.count > 1)) continue; if (!best[a.id] || a.rank > best[a.id].rank) best[a.id] = { rank: a.rank, by }; } };
  take(heldBy(character?.abilities), null);
  for (const m of who.people) { const p = reg[m.npcId] || {}, c = npcs?.[m.npcId] || {}; take(heldBy(p.abilities?.length ? p.abilities : p.sheet?.abilities?.length ? p.sheet.abilities : c.abilities), p.name || c.name || m.name || "someone with you"); }
  for (const m of who.players) take(heldBy(m.carry?.crafts || m.presence?.abilities), String(m.name || "another player").split(",")[0]);
  const out = { country: { share: 0, by: [] }, green: { share: 0, by: [] }, steep: { share: 0, by: [] }, water: { share: 0, by: [], reach: 0 } };
  for (const [id, b] of Object.entries(best)) {
    const c = O.crafts[id], g = out[c.eases], name = abilities?.[id]?.name || id.replace(/_/g, " ");
    g.share = Math.min(Number(O.most[c.eases]) || 0.6, g.share + c.each * b.rank);
    g.by.push(b.by ? `${b.by}'s ${name}` : name);
    if (c.eases === "water") g.reach = Math.max(g.reach, Math.min(3, b.rank));
  }
  return out;
}

/** ⛔ CCODE-988: THE BEST WAY-KNOWER ON THIS ROAD: a party goes by the way its best way-knower finds, and somebody without the craft takes the main road unless
 *  they travel with one. The character's own first at an equal rank. → { id, rank, name, by } (`by`: whose, null for the character's own), or null. Pure. */
export function wayKnowerOf(character, { rules = {}, abilities = {}, npcs = {}, party = [], companionIds = null, riders = null, stay = null } = {}) {
  const K = paceRules(rules).knows, who = ridersOf(character, { party, companionIds, riders, stay }), reg = character?.npcRegistry || {};
  let best = null;
  const take = (list, by) => { for (const a of heldBy(list)) if (K.ids.includes(a.id) && (!best || a.rank > best.rank)) best = { id: a.id, rank: a.rank, name: abilities?.[a.id]?.name || a.id.replace(/_/g, " ").replace(/\b\w/g, ch => ch.toUpperCase()), by }; };
  take(character?.abilities, null);
  for (const m of who.people) { const p = reg[m.npcId] || {}, c = npcs?.[m.npcId] || {}; take(p.abilities?.length ? p.abilities : p.sheet?.abilities?.length ? p.sheet.abilities : c.abilities, p.name || c.name || m.name || "someone with you"); }
  for (const m of who.players) take(m.carry?.crafts || m.presence?.abilities, String(m.name || "another player").split(",")[0]);
  return best;
}
/** How much of a road leg's days a way-knower's lesser way takes off. Pure. */
export function lesserShare(knower, rules = {}) {
  const L = paceRules(rules).knows.lesser;
  return knower ? Math.min(Number(L.most) || 0, (Number(L.each) || 0) * (Number(knower.rank) || 1)) : 0;
}

/** Does this place hire out and sell horses? Where people live or pass through, and not in perilous country. Pure. */
export function liveryAt(location, rules = {}) {
  const H = paceRules(rules).hire;
  return !!location && (Number(location.dangerLevel) || 0) <= H.maxDanger && (location.tags || []).some(t => H.tags.includes(t));
}
/** What hiring costs, in crystal, for this many riders over this many days in the saddle. Pure. */
export function hireCost(riders, days, rules = {}) {
  const H = paceRules(rules).hire;
  return Math.max(1, Math.round(Math.max(1, riders) * Math.min(H.most, H.base + H.perDay * Math.max(0, Number(days) || 0))));
}

/** How the carrier reads on the card: "riding your grey mare", "carried through the air by Teva's Fae Wings". Pure. */
export function carrierWords(c) {
  if (!c) return null;
  if (c.how === "ride") return `riding ${c.name}`;
  if (c.how === "machine" || c.how === "fly") return `carried by ${c.by}`;
  const whose = c.by ? `${c.by}'s ${c.name}` : c.name;
  return c.way === "road" ? `the road made shorter by ${whose}` : c.way === "open" ? `the way opened by ${whose}` : c.speed > 1 ? `carried through the air by ${whose}` : `straight across by ${whose}`;
}

// ---------- A CARRIER LENT IN PLAY (`passageOps`) ----------
/** The offer standing where the character is — or on the road it was made for. Null once they have gone somewhere else. Pure. */
export function passageHere(character, fromId = null) {
  const p = character?.passage;
  if (!p?.carrier) return null;
  return character?.journey?.underway || p.placeId === (fromId || character?.currentLocationId) ? p : null;
}

/** ⛔ SOMEONE AGREED TO CARRY THEM. The GM says who and how; how fast is the table's, never the GM's. A craft must be one this person really holds, at a rank
 *  that takes passengers. Mutates `character.passage`. Returns the lines to show. */
export function applyPassageOps(character, ops = [], { placeId = null, day = null, rules = {}, npcs = {}, abilities = {}, riders = 1, clockDay = 0, placeName = null, payTo = null, idOf = null, terms = null, onReturn = null, onLost = null } = {}) {
  const said = [], R = paceRules(rules);
  for (const op of Array.isArray(ops) ? ops.slice(0, 3) : []) {
    const kind = String(op?.op || "lend").toLowerCase();
    // ⛔ CCODE-1160: an animal that isn't theirs, given back or lost. The engine settles what is owed
    if (["return", "returned", "hand_in", "lost", "killed", "dead", "stolen"].includes(kind)) { const h = hireNamed(character, op.what || op.by || ""), go = /^(?:return|returned|hand_in)$/.test(kind) ? onReturn : onLost; const line = h && go ? go(h, op.how || kind) : null; if (line) said.push(line); continue; }
    if (kind === "end") { if (character.passage) { said.push(`${character.passage.by || "Your way there"} will not carry you after all.`); character.passage = null; }
      else { const h = hireNamed(character, op.what || op.by || ""); if (h && h.day === clockDay) { h.status = "taken back"; h.ended = { day: clockDay }; said.push(`${h.by} will not let you have ${h.what} after all.`); } }   // CCODE-1160: withdrawn the day it was offered
      continue; }
    if (kind !== "lend") continue;
    const by = String(op.by || "").trim().slice(0, 60), how = String(op.how || "").toLowerCase();
    if (!by) continue;
    let carrier = null;
    if (how === "craft") {
      const reg = Object.entries(character.npcRegistry || {}), same = (n) => String(n || "").toLowerCase() === by.toLowerCase();
      const id = reg.find(([, p]) => same(p?.name))?.[0] || Object.entries(npcs || {}).find(([, n]) => same(n?.name))?.[0] || null;
      const list = heldBy([...(character.npcRegistry?.[id]?.abilities || []), ...(npcs?.[id]?.abilities || [])]).filter(a => a.id === op.abilityId);
      const rank = list.reduce((m, a) => Math.max(m, a.rank), 0);
      const s = rank ? craftPace(op.abilityId, rank, rules) : null;
      const name = abilities?.[op.abilityId]?.name || "that craft";
      if (!s) { said.push(`${by} does not have a craft that would carry you.`); continue; }
      if (s.others < Math.max(1, riders)) { said.push(`${by}'s ${name} ${s.others ? `carries ${s.others}, and there are ${riders} of you` : "carries only the one who works it"}.`); continue; }
      carrier = { how: "craft", way: s.way, speed: s.speed || 1, hours: s.hours || null, name, by, craftId: op.abilityId, toll: 0, tell: s.tell || null };
    } else if (how === "ride") {
      // ⛔ CCODE-1160 (Erik, 12-18: "a hired horse is still a horse a character has"): it is a horse they have from now on, with terms, and no longer an offer good for one road
      const days = Number(op.days) > 0 ? Number(op.days) : null, had = hiresOut(character).find(h => (h.byId && h.byId === idOf?.(by)) || h.by.toLowerCase() === by.toLowerCase());
      if (had && (!op.what || hireNamed(character, op.what) === had)) { if (days && had.terms === "hired") { had.paidTo = Math.max(Number(had.paidTo) || 0, clockDay) + days; said.push(`${had.what.charAt(0).toUpperCase()}${had.what.slice(1)} is paid for to day ${had.paidTo} now.`); } continue; }
      const h = takeHire(character, { what: op.what, by, byId: idOf?.(by) || null, placeId, placeName, day: clockDay, days, price: !!op.price || !!payTo?.(by), count: op.count, rules });
      said.push(`${h.what.charAt(0).toUpperCase()}${h.what.slice(1)} is with you. ${terms ? terms(h) : ""}`.trim()); continue;
    }
    else if (how === "machine") carrier = { how, way: "road", speed: R.machine, name: "a machine", by, toll: 0 };
    else if (how === "fly") carrier = { how, way: "air", speed: R.fly, name: "flight", by, toll: 0 };
    if (!carrier) continue;
    character.passage = { by, placeId, day, carrier };
    said.push(`${by} will carry you on your next journey from here: ${carrierWords(carrier)}.`);
  }
  return said;
}

/** ⛔ CCODE-970 (Aevi's P164, F392, F402): A HORSE HIRED IN THE STORY. The telling took Maren's 13 scrip and put a grey mare's reins in her hand, and no
 *  passageOps came, in three tellings; the card said "38.4 days on foot". With a road planned, nobody on record to carry them and no passageOps this turn,
 *  a sentence of the act or the telling that hires or lends them something to ride is found here: `{ words, by }`, `by` a person named in it. Null
 *  otherwise. A beast bought to keep is an item, not this ("buy", "bought", "yours to keep"). Pure. */
const HIRE_WORDS = /\b(?:hire[sd]?|hiring|rent(?:s|ed)?|lend(?:s)?|lent|loan(?:s|ed)?|borrow(?:s|ed)?|reins|saddled for you|for the road|for the journey|bring (?:it|her|him) back)\b/i;
const KEEP_WORDS = /\b(?:buy|buys|bought|yours to keep|to keep|sell(?:s)? you|sold you)\b/i;
const NOT_DONE_RIDE = /\b(?:if you|would you|could you|you could|you might|no (?:horse|mount)s? (?:to|for)|none to (?:hire|spare)|won't|will not|refuses?|can't|cannot)\b/i;
export function rideTold({ act = "", narration = "", passageOps = [], planned = false, carried = false, rules = {}, people = [] } = {}) {
  if (!planned || carried || (Array.isArray(passageOps) && passageOps.length)) return null;
  const R = paceRules(rules), mount = (s) => R.mountWords.some(w => norm(s).includes(norm(w)));   // in a sentence a mount word is enough: the tack beside it is the hire's
  const sentences = (t) => String(t || "").replace(/\s+/g, " ").split(/(?<=[.!?…])\s+(?=[“"'A-Z])/).map(s => s.trim()).filter(Boolean);
  // a sentence, or two side by side ("…points to a lean grey mare. 'Bring her back to the yard.'")
  const pairs = (list) => list.flatMap((s, i) => [s, ...(list[i + 1] ? [`${s} ${list[i + 1]}`] : [])]);
  const hit = [...pairs(sentences(act)), ...pairs(sentences(narration))].find(s => HIRE_WORDS.test(s) && mount(s) && !KEEP_WORDS.test(s) && !NOT_DONE_RIDE.test(s));
  if (!hit) return null;
  const said = new Set(norm(hit).trim().split(" "));
  const by = (people || []).map(p => (typeof p === "string" ? p : p?.name)).filter(Boolean).find(n => said.has(norm(String(n).split(/[ ,]/)[0]).trim())) || null;
  return { words: hit.slice(0, 200), by };
}
/** What the GM is told on the turn after a ride told and not sent: send it now, or say it wasn't agreed. Null with nothing waiting. Pure. */
export function rideToldForGM(waiting) {
  if (!waiting?.words) return null;
  return `THE LAST TELLING HIRED OR LENT THEM SOMETHING TO RIDE, AND NOBODY IS ON RECORD TO CARRY THEM: “${waiting.words}” If that was agreed, send "passageOps": [{"op":"lend","by":"${waiting.by || "who lent or hired it"}","how":"ride"}] in this reply, and the journey card turns to it. If it wasn't agreed, tell what happened instead.`;
}
/** What the GM is told: an offer standing, so the story does not forget who agreed. Null with none. Pure. */
export function passageForGM(character) {
  const p = passageHere(character);
  return p && !character?.journey?.underway ? `- ${p.by} has agreed to carry them on their next journey from here (${carrierWords(p.carrier)}).` : null;
}
