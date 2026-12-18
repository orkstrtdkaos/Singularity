// ═══ ⛔ CCODE-998 — AN AURA SAYS WHAT IT'S DOING TO THIS CRAFT, AND ONE TAP STILLS OR WAKES IT (Q52, `po/SPEC_aura_advice.md` §3.1, §6.1, §6.2, §7.1) ═══
// Erik, 12-17 07:39: "I don't have a good idea of when I should turn the aura off or back on for the skill i'm trying to use, so we need something that
// let's the player know that." The engine already worked out what each carried aura does to each craft at each place, on every roll; it never said so.
// ⛔ ONE QUESTION, ASKED OF THE ENGINE (§3.1): `auraAdvice` calls the card the roll calls (`groundCardFor`), with the carried term flipped, so the line can't
// disagree with the roll. ⛔ A TAP, ALWAYS (§6.1): nothing switches by itself. ⛔ TWO PLACES (§6.2): beside the craft where it is picked, and on the switch.
// ⛔ NOT EVERY AURA CAN BE STILLED (§7.1): a companion's that is strong (0.15 and over) can't, unless its record says so; an item has a switch when it says so,
// else when it is valuable or precious. Something with no switch still stops when it is put down. A save that stilled what can't be stilled gets it back.
import { groundCardFor } from "./substrate.js";
import { activeCompanions } from "./companions.js";

/** The dials: `adviceAt` points before a line shows (so it stays quiet about noise), `strong` the strength that can't be stilled (and reaches the whole
 *  scene, §6.3), `near` the strength that reaches whoever is with you (§6.3), `most` the sources tried in every mix (past it, one at a time).
 *  `rules.ground` overrides any of them. */
export const AURA = { adviceAt: 2, near: 0.05, scene: 0.15, strong: 0.15, most: 6 };
export const auraDials = (rules) => { const g = (rules?.ground && typeof rules.ground === "object") ? rules.ground : {}, r = (g.auraReach && typeof g.auraReach === "object") ? g.auraReach : {};
  return { ...AURA, ...g, ...(Number.isFinite(r.near) ? { near: r.near } : {}), ...(Number.isFinite(r.scene) ? { scene: r.scene } : {}) }; };   // CCODE-999: §6.3's reach, in `rules.ground.auraReach`
const WORTHY = new Set(["valuable", "precious"]);
const clamp = (n) => Math.max(-1, Math.min(1, n));

/** ⛔ §7.1: whether its carrier can still it. Pure. */
export function canStill(src, dials = AURA) {
  if (src?.kind === "companion") return typeof src.def?.auraStills === "boolean" ? src.def.auraStills : Math.abs(Number(src.delta) || 0) < dials.strong;
  return typeof src?.def?.switch === "boolean" ? src.def.switch : WORTHY.has(String(src?.def?.worth || "").toLowerCase());
}
/** Every carried source, on or off: `{ id, name, kind, delta, on, stills, def }`; an item's `at` is its place in the pack. Pure. */
export function auraSources(character, items = {}, companions = [], dials = AURA) {
  const out = [];
  (character?.inventory || []).forEach((entry, at) => {
    const def = (entry && typeof entry === "object") ? { ...((entry.id && items?.[entry.id]) || {}), ...entry } : (items?.[entry] || null);
    const c = Number(def?.substrateCharge); if (!Number.isFinite(c) || c === 0) return;
    const s = { id: `item:${at}`, at, name: def?.customName || def?.name || String(entry), kind: "item", delta: c, on: def?.active !== false, def };
    out.push({ ...s, stills: canStill(s, dials) });
  });
  for (const comp of companions || []) {
    const a = Number(comp?.substrateAura); if (!comp?.id || !Number.isFinite(a) || a === 0) continue;
    const s = { id: `companion:${comp.id}`, name: comp.name || comp.id, kind: "companion", delta: a, on: !character?.aurasOff?.[comp.id], def: comp };
    out.push({ ...s, stills: canStill(s, dials) });
  }
  return out;
}
/** The carried term the roll uses, for these sources as they stand: carried things held to ±1, then what isn't carried (a hold's field). Pure. */
export const carriedOf = (sources, extra = 0, others = 0) => clamp((sources || []).reduce((s, x) => s + (x.on ? x.delta : 0), 0) + (Number(others) || 0)) + (Number(extra) || 0);   // CCODE-999: and the others' auras on them, inside the same ±1

/** ⛔ §3.1 · ONE QUESTION, ASKED OF THE ENGINE. For one craft at one place: the ground term now; with each source that has a switch flipped; with the best mix
 *  of them. `ground` is `groundCardFor`'s options but `carried`; `extra` what moves the ground and isn't carried. → `{ now, best, flips, stuck }`, flips that
 *  gain `adviceAt` or more, best first; `stuck` an aura that can't be stilled and costs this craft `adviceAt` or more. Null when there's nothing to say. Pure. */
export function auraAdvice(ability, character, sources, { ground = {}, extra = 0, others = 0, dials = AURA } = {}) {
  if (!ability || !sources?.length) return null;
  const termOf = (list) => { const g = groundCardFor(ability, character, { ...ground, carried: carriedOf(list, extra, others) }); return g?.grounded ? Number(g.chancePenalty) || 0 : null; };
  const now = termOf(sources); if (now == null) return null;
  const flipped = (i) => sources.map((s, j) => (j === i ? { ...s, on: !s.on } : s));
  const one = (s, i) => { const t = termOf(flipped(i)); return t == null ? 0 : now - t; };
  const flips = sources.map((s, i) => (s.stills ? { id: s.id, name: s.name, kind: s.kind, to: s.on ? "still" : "wake", gain: one(s, i) } : null))
    .filter((f) => f && f.gain >= dials.adviceAt).sort((a, b) => b.gain - a.gain);
  const stuck = sources.map((s, i) => (!s.stills && s.on ? { id: s.id, name: s.name, kind: s.kind, cost: one(s, i) } : null)).filter((x) => x && x.cost >= dials.adviceAt);
  if (!flips.length && !stuck.length) return null;
  const free = sources.map((s, i) => (s.stills ? i : -1)).filter((i) => i >= 0);
  let best = flips[0] ? { gain: flips[0].gain, flips: [flips[0].id] } : null;
  if (free.length > 1 && free.length <= dials.most) {
    for (let mask = 1; mask < 1 << free.length; mask++) {
      const list = sources.map((s, j) => { const k = free.indexOf(j); return k >= 0 && mask & (1 << k) ? { ...s, on: !s.on } : s; });
      const t = termOf(list), gain = t == null ? 0 : now - t;
      if (gain >= dials.adviceAt && gain > (best?.gain || 0)) best = { gain, flips: free.filter((_, k) => mask & (1 << k)).map((j) => sources[j].id) };
    }
  }
  return { now, best, flips, stuck };
}
const whose = (x) => (x.kind === "companion" ? `${x.name}'s aura` : `Your ${x.name}`);
/** ⛔ §6.2, §7.1 · THE LINE, the same beside a choice and on a fight's craft row. Every line names whose and the number. → `{ text, tap }`, `tap` the flip
 *  one tap makes (null where nothing it carries would help). Pure. */
export function auraLine(adv) {
  if (!adv) return null;
  const top = adv.flips?.[0] || null, stuck = adv.stuck?.[0] || null, verb = (f) => (f.to === "wake" ? "Wake" : "Still");
  if (stuck) return { text: `${whose(stuck)} is costing this ${stuck.cost} and can't be stilled.${top ? ` ${whose(top)} would take ${top.gain} off that. ${verb(top)} it?` : ""}`, tap: top };
  return { text: top.to === "still" ? `${whose(top)} is costing this ${top.gain}. Still it?` : `${whose(top)} would give this +${top.gain}. Wake it?`, tap: top };
}
/** ⛔ §6.2 · ON THE SWITCH ITSELF: how one source moves each of their grounded crafts here, working against stilled. Pure. → `{ helps, hurts }`, each
 *  `[{ name, by }]`, the most first; a craft moved by less than `adviceAt` is in neither. */
export function auraHere(src, crafts, character, sources, { ground = {}, extra = 0, others = 0, dials = AURA } = {}) {
  const as = (on) => sources.map((s) => (s.id === src?.id ? { ...s, on } : s)), on = as(true), off = as(false), helps = [], hurts = [];
  for (const ab of crafts || []) {
    const a = groundCardFor(ab, character, { ...ground, carried: carriedOf(on, extra, others) }), b = groundCardFor(ab, character, { ...ground, carried: carriedOf(off, extra, others) });
    if (!a?.grounded || !b?.grounded) continue;
    const d = (Number(b.chancePenalty) || 0) - (Number(a.chancePenalty) || 0);
    if (d >= dials.adviceAt) helps.push({ name: ab.name || ab.id, by: d }); else if (-d >= dials.adviceAt) hurts.push({ name: ab.name || ab.id, by: -d });
  }
  const most = (a, b) => b.by - a.by;
  return { helps: helps.sort(most), hurts: hurts.sort(most) };
}
export const hereSaid = (h) => (!h || (!h.helps.length && !h.hurts.length) ? "Here: it moves none of your crafts."
  : `Here: helps ${h.helps.length} of your crafts, hurts ${h.hurts.length}${h.hurts.length ? ` (${h.hurts.slice(0, 2).map((x) => `${x.name} −${x.by}`).join(", ")})` : ""}.`);
/** A tap: the same record the switches already write (`aurasOff`, an item's `active`). Nothing new is stored. Changes `character`. → whether it changed. */
export function flipAura(character, src, sources = null) {
  const s = sources ? sources.find((x) => x.id === src?.id) : src; if (!s || !s.stills) return false;
  if (s.kind === "companion") { const id = String(s.id).slice("companion:".length); character.aurasOff = { ...(character.aurasOff || {}) }; if (s.on) character.aurasOff[id] = true; else delete character.aurasOff[id]; return true; }
  const e = character.inventory?.[s.at]; if (!e || typeof e !== "object") return false;
  if (s.on) e.active = false; else delete e.active; return true;
}
/** ⛔ §7.1 · A SAVE THAT STILLED WHAT CAN'T BE STILLED gets it working again. Changes `character`. → the names, for the one line that says so. */
export function wakeTheStuck(character, content = {}) {
  const sources = auraSources(character, content?.items || {}, activeCompanions(character, content?.companions || {}), auraDials(content?.rules)), named = [];
  for (const s of sources) {
    if (s.stills || s.on) continue;
    if (s.kind === "companion") { const id = String(s.id).slice("companion:".length); if (character.aurasOff) delete character.aurasOff[id]; }
    else { const e = character.inventory?.[s.at]; if (!e || typeof e !== "object") continue; delete e.active; }
    named.push(s.name);
  }
  return named;
}

// ═══ ⛔ CCODE-999 — AN AURA REACHES THE PEOPLE NEAR YOU, BY HOW STRONG IT IS (Q52, `po/SPEC_aura_advice.md` §6.3, §6.4's chip, §7.4) ═══
// Erik 12-17 08:00: "The auras affect people near you depending on how powerful the aura. This includes party play for sure." Under 0.05 it is its carrier's
// alone; to 0.15 it takes in the party in the scene; from 0.15 everybody in it, a foe included. Felt whole inside its reach. Each seat says what it gives off,
// and each game reads the others' from the scene, so every game gets the same ground for the same person.
/** How far it reaches, by its size whichever its sign: "self", "near" (the party in the scene) or "scene" (everybody in it, a foe too). Pure. */
export const auraReach = (delta, dials = AURA) => { const a = Math.abs(Number(delta) || 0); return a >= dials.scene ? "scene" : a >= dials.near ? "near" : "self"; };
/** What a seat gives off, for the others' games: each carried aura that reaches past its carrier, `{ name, of, delta, on }`. Pure. */
export const givenOff = (character, sources, dials = AURA) => (sources || []).filter((s) => auraReach(s.delta, dials) !== "self").slice(0, 8)
  .map((s) => ({ name: String(s.name || "an aura").slice(0, 60), of: String(character?.name || "").slice(0, 60), delta: Math.round(Number(s.delta) * 1000) / 1000, on: !!s.on }));
const listed = (party, myId) => (party || []).filter((m) => m?.characterId && m.characterId !== myId).flatMap((m) => (Array.isArray(m.auras) ? m.auras : [])
  .filter((x) => x && x.on && Number.isFinite(Number(x.delta))).map((x) => ({ name: String(x.name || "an aura"), of: String(x.of || m.name || ""), delta: Number(x.delta), ...(x.hidden ? { hidden: true } : {}) })));
/** The others' working auras that reach me: from the members of my group of the party (who stand where I stand). → `[{ name, of, delta }]`. Pure. */
export const othersOn = (party, myId, dials = AURA) => listed(party, myId).filter((x) => auraReach(x.delta, dials) !== "self");
export const othersSum = (list) => (list || []).reduce((t, x) => t + (Number(x.delta) || 0), 0);
/** What reaches a foe: every working aura of the group, mine and the others', that reaches the whole scene, held to ±1. Pure. */
export const onFoe = (mySources, party, myId, dials = AURA) => clamp([...(mySources || []).filter((s) => s.on), ...listed(party, myId)]
  .filter((x) => auraReach(x.delta, dials) === "scene").reduce((t, x) => t + Number(x.delta), 0));
/** ⛔ §6.4, §7.4 · whose an aura on me is, as the chip says it: "Silas's Huginn", or "something here" while the character doesn't know its carrier for what it is. */
const firstOf = (n) => { const w = String(n || "").trim().split(/\s+/); return /^(a|an|the)$/i.test(w[0] || "") ? w.join(" ") : (w[0] || ""); };
export const whoseOn = (x) => (x?.hidden ? "something here" : `${firstOf(x?.of) ? `${firstOf(x.of)}'s ` : ""}${x?.name || "an aura"}`);

// ═══ ⛔ CCODE-1100 — THE LINE SAYS WHO ELSE IT TOUCHES (Q52, `po/SPEC_aura_advice.md` §6.4, §6.6) ═══
// Erik 12-17 08:00: "So you might want it on but others skills might be hurt by it." In a party the tap is no longer only about you, so the line and the
// switch name the others whose crafts it moves, worked out from what each seat writes: its crafts and ranks, its schools, what it carries and its hold's field.
/** What a seat writes so the others can work out its crafts' ground. `own` is its carried term before anybody else's; `hold` a hold's field here. Pure. */
export function seatSheet(character, own = 0, hold = 0, catalog = {}) {
  const crafts = (character?.abilities || []).map((a) => ({ id: a?.abilityId || a?.id, level: Math.max(1, Number(a?.level) || 1) })).filter((a) => a.id && catalog?.[a.id]?.tradition).slice(0, 24);
  const r = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
  return { crafts, schools: { ...(character?.schools || {}) }, own: r(own), hold: r(hold) };
}
/** ⛔ §6.4 · HOW ONE OF MY SOURCES MOVES THE OTHERS' CRAFTS HERE, working against without it: for each member of my group with a sheet, `{ id, first, helps, hurts }`,
 *  each `[{ name, by }]`, the most first, moves of `adviceAt` or more only. The rest of what's on them is read from the scene, and mine from my own live sources. Pure. */
export function othersMoved(src, sources, party, myId, catalog = {}, { ground = {}, dials = AURA } = {}) {
  if (!src || auraReach(src.delta, dials) === "self") return [];
  const reaches = (x) => auraReach(x.delta, dials) !== "self";
  const mine = (sources || []).filter((s) => s.on && s.id !== src.id && reaches(s)).reduce((t, s) => t + s.delta, 0), out = [];
  for (const m of party || []) {
    if (!m?.characterId || m.characterId === myId || !m.sheet?.crafts?.length) continue;
    const rest = listed((party || []).filter((x) => x?.characterId !== myId), m.characterId).filter(reaches).reduce((t, x) => t + x.delta, 0);
    const own = Number(m.sheet.own) || 0, hold = Number(m.sheet.hold) || 0, stub = { abilities: m.sheet.crafts.map((c) => ({ abilityId: c.id, level: c.level })), schools: m.sheet.schools || {} };
    const withIt = clamp(own + rest + mine + src.delta) + hold, without = clamp(own + rest + mine) + hold, helps = [], hurts = [];
    for (const c of m.sheet.crafts) {
      const ab = catalog?.[c.id]; if (!ab) continue;
      const a = groundCardFor(ab, stub, { ...ground, carried: withIt }), b = groundCardFor(ab, stub, { ...ground, carried: without });
      if (!a?.grounded || !b?.grounded) continue;
      const d = (Number(b.chancePenalty) || 0) - (Number(a.chancePenalty) || 0);
      if (d >= dials.adviceAt) helps.push({ name: ab.name || ab.id, by: d }); else if (-d >= dials.adviceAt) hurts.push({ name: ab.name || ab.id, by: -d });
    }
    const most = (p, q) => q.by - p.by;
    if (helps.length || hurts.length) out.push({ id: m.characterId, first: firstOf(m.name), helps: helps.sort(most), hurts: hurts.sort(most) });
  }
  return out;
}
/** ⛔ §6.4 · beside a choice: "(It's giving Vell's Direct Path +5.)", each member by the craft it moves most; "It would give…" for one that's stilled. Pure. */
export function othersSaid(moved, on) {
  const bits = (moved || []).map((m) => { const top = [...m.helps.map((x) => ({ ...x, up: true })), ...m.hurts].sort((p, q) => q.by - p.by)[0]; if (!top) return null;
    return `${top.up ? (on ? "giving" : "give") : (on ? "costing" : "cost")} ${m.first}'s ${top.name} ${top.up ? "+" : ""}${top.by}`; }).filter(Boolean);
  return bits.length ? `(It${on ? "'s" : " would"} ${joinAnd(bits)}.)` : "";
}
const joinAnd = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
/** ⛔ §6.4 · on the switch, with the others: "Here: helps 5 of your crafts and 2 of Silas's, hurts 2 of yours and 3 of Vell's." Alone, as before. Pure. */
export function hereSaidWith(h, moved = []) {
  if (!(moved || []).some((m) => m.helps.length || m.hurts.length)) return hereSaid(h);
  const of = (k) => moved.filter((m) => m[k].length).map((m) => `${m[k].length} of ${m.first}'s`);
  return `Here: helps ${joinAnd([`${h?.helps?.length || 0} of your crafts`, ...of("helps")])}, hurts ${joinAnd([`${h?.hurts?.length || 0} of yours`, ...of("hurts")])}.`;
}
