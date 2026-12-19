// skillglass.js — CCODE-1150 · THE WORLD IN A GLASS, READ FROM THE GAME (one list §10, Q61). Erik, 12-18 15:07, playing Splarf: "the new glass globe doesn't show up when i click into his level up path...
// i want ccode to take the full fix and integration of that next."
//
// The glass was one built page with the world baked into it on the day it was built. This reads the same things from what the game has loaded, so a craft, a person or a place that changes is changed in
// the glass, and nothing has to be rebuilt. `skillglass_draw.js` draws it; the game hands it the character, the gate, the plan and the pictures.
// Ported from po/ref/skill_glass/build.py and checked against what it had baked (§785). Pure.

import { smartClamp } from "./namematch.js";

const cl = (s) => String(s ?? "").replace(/\s+/g, " ").replace(/\*\*/g, "").trim();
const first = (s) => String(s || "").replace(/\s+/g, " ").replace(/\*\*/g, "").split(/(?<=[.!?])\s/)[0];
const norm = (s) => String(s || "").toLowerCase().replace(/^the /, "").replace(/[^a-z]/g, "");
const arr = (x) => (Array.isArray(x) ? x : []);
const vals = (x) => (Array.isArray(x) ? x : Object.values(x || {}));
const RANK = { riffraff: 0, notable: 0, regional: 0, leader: 0, heroic: 1, epic: 2, legendary: 3, mythic: 4 };
const AXES = [["death", "life"], ["chaos", "order"], ["dark", "light"], ["violence", "peace"], ["body", "mind"], ["mechanical", "spiritual"], ["emotional", "logical"], ["falsehood", "truth"], ["demonic", "angelic"], ["concrete", "abstract"], ["space", "time"], ["destruction", "creation"]];
const NO_TOWN = { god_named: "the God-named (no town is written for it)", bargainers: "the Bargainers (no town is written for it)" };
const angle = (a) => (((a + 180) % 360) + 360) % 360 - 180;
const by = (f) => (a, b) => { const x = f(a), y = f(b); for (let i = 0; i < x.length; i++) { if (x[i] < y[i]) return -1; if (x[i] > y[i]) return 1; } return 0; };

/** Everything the glass shows of the world, from `CONTENT`: the peoples round the ring with their seats, their great figures and their folk, the crafts, the roads, the arcs, and the Crossing. `stageOf(arcId)`
 *  is where the world has an arc now. `lore` is the three files the game keeps as prose for the storyteller and the glass reads by field (`GLASS_LORE`); without them the glass says less. Pure. */
export const GLASS_LORE = { profiles: "content/packs/valley/lore/tradition_profiles.json", reaches: "content/packs/valley/lore/the_twelve_reaches.json", wards: "content/packs/valley/lore/crossing_wards.json" };
const PLAIN_VERBS = new Set(["mend", "restore", "heal"]), FEW = ["", "one", "two", "three", "four", "five", "six"];
const spanOf = (h) => (h < 1 ? "a few minutes" : h === 1 ? "about an hour" : h < 24 ? `about ${h} hours` : h < 36 ? "about a day" : h < 24 * 14 ? `about ${Math.round(h / 24)} days` : h < 24 * 60 ? `about ${Math.round(h / 168)} weeks` : `about ${Math.round(h / 730)} months`);
/** ⛔ CCODE-1165 (Aevi's P188, F442): WHAT A CRAFT'S NUMBERS MEAN, IN WORDS. The card opened with the catalogue's own shorthand ("Rated 5 of 10 across a scope of 2 for about six hours"), on 306 of 432 crafts, with the good description
 *  folded under it. The description opens the card now, and these stand under the fold. `a`: the craft as authored. Pure → a list of short sentences. */
export function craftInWords(a) {
  const m = a?.mechanic || {}, n = (v) => (v !== null && v !== "" && typeof v !== "object" && Number.isFinite(Number(v)) ? Number(v) : null), out = [], verbs = arr(a?.functions).map(f => (typeof f === "string" ? f : f?.verb)), mends = verbs.some(v => PLAIN_VERBS.has(v)), d = m.dice && n(m.dice.n) && n(m.dice.d) ? `${m.dice.n}d${m.dice.d}${n(m.plus) ? `+${n(m.plus)}` : ""}` : null;
  if (d) out.push(mends ? `Gives back ${d} health.` : `Does ${d} harm${typeof m.damageType === "string" && m.damageType !== "none" ? ` (${m.damageType})` : ""}.`);
  if (n(m.soak)) out.push(`Takes ${n(m.soak)} off each blow that lands.`);
  if (n(m.magnitude)) out.push(`Its strength is ${n(m.magnitude) <= 3 ? "slight" : n(m.magnitude) <= 6 ? "middling" : n(m.magnitude) <= 8 ? "strong" : "as strong as a craft's gets"}: ${n(m.magnitude)} in 10.`);
  if (n(m.targets) != null && n(m.targets) > 0) out.push(n(m.targets) === 1 ? "Works on one at a time." : `Works on up to ${FEW[n(m.targets)] || n(m.targets)} at once.`);
  if (n(m.range) != null) out.push(n(m.range) <= 1 ? "Needs to be within arm's reach." : `Reaches ${n(m.range)} paces.`);
  if (n(m.duration)) out.push(`Holds for ${spanOf(n(m.duration))}; in a fight, for rounds.`);
  return out;
}
export function glassData(content = {}, { stageOf = null, lore = {} } = {}) {
  const locs = content.locations || {}, places = Object.values(locs), idx = content.traditionIndex?.byId || {}, em = content.rules?.energyMap?.traditions || {}, fv = content.functionVocabulary?.families || {};
  const verbs = (vs) => arr(Array.isArray(vs) ? vs : vs?.verbs).map(v => (typeof v === "string" ? v : v?.verb)), v2f = {}; for (const [f, vs] of Object.entries(fv)) for (const v of verbs(vs)) v2f[v] = f;
  const byName = {}; for (const [k, l] of Object.entries(locs)) byName[norm(l?.name)] = k;
  const kids = {}; for (const l of places) if (l?.parentId && !String(l.id).endsWith("_gate_yard")) (kids[l.parentId] ||= []).push(l.name);
  const gates = {}; for (const l of places) if (String(l?.id).endsWith("_gate_yard")) gates[l.regionId] = { name: l.name, at: locs[l.parentId]?.name || "", parent: l.parentId };
  const hub = gates.the_center?.name || null;
  const ring = Object.values(idx).filter(t => t?.ring?.position != null).map(t => ({ id: t.traditionId, name: t.name, craft: t.craft ?? null, axis: t.axis, pole: t.pole, region: t.region, bearing: t.ring.degrees, opposite: t.opposite ?? null, aesthetic: t.aesthetic ?? null, seat: t.locus, seatId: byName[norm(t.locus)] || null, ...Object.fromEntries(["domain", "layer", "motif", "expresses", "brief"].map(k => [k, em[t.traditionId]?.[k] ?? null])) }));
  const tids = new Set(ring.map(t => t.id)), tname = Object.fromEntries(ring.map(t => [t.id, t.name])), pole2t = Object.fromEntries(ring.map(t => [t.pole, t.id])), seatIds = new Set(ring.map(t => t.seatId));
  const roster = arr(content.legends?.roster), epics = roster.filter(e => e.tradition), epicIds = new Set(epics.map(e => e.id)), greatNames = new Set(epics.map(e => e.name));
  const npcs = Object.values(content.npcs || {}).filter(x => x?.id && x.name && !epicIds.has(x.id) && !x._gen && !x._canon), everyone = [...epics, ...npcs], pname = Object.fromEntries(everyone.map(x => [x.id, x.name])), byId = Object.fromEntries([...epics, ...npcs].map(x => [x.id, x]));
  const person = (x, great) => ({ id: x.id, n: x.name, tier: x.tier || "notable", k: RANK[x.tier || "notable"] || 0, al: x.alignment || "", role: smartClamp(cl(x.role), 140), kind: cl(x.people), w: cl(x.signature || x.legend?.signature || x.placing || ""), wants: cl(Array.isArray(x.wants) ? x.wants.join("; ") : x.wants),
    home: locs[x.homeLocation]?.name || "", homeId: x.homeLocation || "", rv: arr(x.rivals).filter(r => pname[r]).map(r => pname[r]), g: great ? 1 : 0, pc: x.people === "precursor" && (x.tier || "") === "mythic" ? 1 : 0, arc: x.wantArcId || x.arcAffinity?.arcId || "" });
  const folk = {}; for (const e of epics) (folk[tids.has(e.tradition) ? e.tradition : "crossing"] ||= []).push(person(e, true));
  for (const x of npcs) { if (greatNames.has(x.name)) continue; const t = x.domains?.primary || x.tradition; (folk[tids.has(t) ? t : "crossing"] ||= []).push(person(x, false)); }
  const standing = (l) => l.sort(by(q => [q.k, q.n || ""]));
  const fh = Object.entries(content.foothills?.foothills || {}).filter(([k]) => !k.startsWith("_") && k !== "valley_craft").map(([id, v]) => ({ id, parents: v.parents || {}, place: v.place, name: locs[v.place]?.name || null }));
  const tp = lore.profiles || {}, prof = Object.fromEntries(arr(tp.traditions).filter(x => x?.id).map(x => [x.id, x])), side = Object.fromEntries([...arr(tp.foothills), ...arr(tp.folkCrafts)].filter(x => x?.id).map(x => [x.id, x]));
  const twelve = lore.reaches || {}, reaches = Object.fromEntries(arr(twelve.reaches).map(x => [x.axis, x]));
  const footName = (f) => { const n = f.name || NO_TOWN[f.id] || f.id; return n.includes("no town") && side[f.id] ? cl(side[f.id].name) : n; };
  const traditions = ring.map(t => {
    const g = gates[t.region], pr = prof[t.id] || {}, dist = pr.distribution || {}, rc = reaches[t.axis], st = locs[t.seatId] || {}, pi = Object.entries(st.poleIntensity || {});
    return { id: t.id, name: t.name, craft: t.craft, domain: t.domain, bearing: t.bearing, layer: t.layer, motif: t.motif, expresses: t.expresses, aesthetic: t.aesthetic, seat: t.seat, seatId: t.seatId, opposite: t.opposite, brief: t.brief || "", kids: kids[t.seatId] || [],
      greats: epics.filter(e => e.tradition === t.id).map(e => ({ n: e.name, sig: first(e.signature || e.legend?.signature), role: e.role || "" })), gate: g ? { name: g.name, at: g.at, atSeat: g.parent === t.seatId } : null,
      foots: fh.filter(f => f.parents[t.id] != null).sort((a, b) => b.parents[t.id] - a.parents[t.id]).slice(0, 2).map(f => { const sp = side[f.id], say = first(locs[f.place]?.descriptionSeed); return { id: f.id, name: footName(f), say: say || (sp ? cl(sp.oneLine) : ""), with: Object.keys(f.parents).filter(o => o !== t.id && tname[o]).map(o => tname[o].replace("The ", "the ")), ...(sp ? { one: cl(sp.oneLine), trade: cl(sp.theTrade) } : {}) }; }),
      prof: { one: cl(pr.oneLine), craft: cl(pr.theCraft), create: cl(pr.atCreation), master: cl(pr.withMastery), trade: cl(pr.theTrade), who: cl(pr.whoPractices), across: cl(pr.acrossTheAxis), modes: arr(dist.modes).map(cl), tail: [cl(dist.tail?.name), cl(dist.tail?.what)], cover: pr.functionCoverage || [] },
      reach: rc ? { name: cl(rc.name), crisis: cl(rc.crisis), environs: cl(rc.environs) } : null, peril: st.dangerLevel ?? null,
      rides: pi.filter(([pl]) => pole2t[pl] && pole2t[pl] !== t.id).map(([pl, v]) => [pl, v, pole2t[pl]]).sort((a, b) => b[1] - a[1]), pure: Math.max(0, ...pi.filter(([pl]) => pole2t[pl] === t.id).map(([, v]) => v)), jewels: [], folk: standing(folk[t.id] || []) };
  });
  // the places where more than one pole runs hot, each on the plate whose bearing is nearest its own
  for (const l of places) {
    const pi = l?.poleIntensity, wp = l?.worldPos || {}; if (!pi || seatIds.has(l.id) || seatIds.has(l.parentId) || !wp.colatitude) continue;
    const both = AXES.find(([a, b]) => (pi[a] || 0) >= 0.5 && (pi[b] || 0) >= 0.5) || null, hot = Object.entries(pi).filter(([pl, v]) => v >= (both ? 0.5 : 0.6) && pole2t[pl]).sort((a, b) => b[1] - a[1]); if (hot.length < 2) continue;
    const off = (t) => angle((wp.longitude || 0) - t.bearing), t = traditions.reduce((m, x) => (Math.abs(off(x)) < Math.abs(off(m)) ? x : m));
    t.jewels.push({ id: l.id, n: l.name, say: first(l.descriptionSeed), poles: hot.slice(0, 4).map(([pl, v]) => [pl, v, pole2t[pl]]), both: both ? [...both] : null, at: wp.colatitude / 90, lat: off(t) * 3.14159265 / 180 });
  }
  const crafts = Object.values(content.abilities || {}).filter(a => a?.id && a.tradition && !a._gen).map(a => {
    const fns = arr(a.functions).map(f => (typeof f === "string" ? f : f?.verb)), p = cl(a.plainly);
    return { id: a.id, n: a.name, t: a.tier, tr: a.tradition, f: v2f[fns.find(f => v2f[f])] ?? null, at: a.learnedAt ?? null, fn: fns, p: smartClamp(p, 220), d: cl(a.description), pl: cl(a.plainly), num: craftInWords(a), e: a.energyCost ?? null, lv: a.levelReq ?? null, nf: cl(a.notFor),
      rk: arr(a.tree).filter(r => r && typeof r === "object").map(r => [cl(r.name), cl(r.grants), cl(r.cannot), r.functions || []]) }; });
  const wards = lore.wards?.wards || lore.wards || {};
  const roads = Object.entries(locs).filter(([, l]) => l?.betweenCrossingAnd).map(([id, l]) => ({ town: l.name, bearing: l.worldPos?.longitude, ward: (wards[id] && typeof wards[id] === "object" ? wards[id].name : wards[id]) ?? null }));
  // the world's arcs, who each is tied to, and where the world has it now
  const mot = content.traditionMotivations?.traditions || {}, reg2t = {}; for (const t of ring) if (t.region) reg2t[t.region] = t.id;
  const leans = (e) => arr(e.arcAffinities).length ? e.arcAffinities : e.arcAffinity ? [e.arcAffinity] : [];
  const arcs = arr(content.greaterArcs).map(a => {
    const w = {}, push = {}, add = (k, n) => { if (tids.has(k)) w[k] = (w[k] || 0) + n; }, who = epics.filter(e => e.wantArcId === a.id).map(e => e.name);
    for (const e of epics) for (const af of leans(e)) if (af.arcId === a.id && tids.has(e.tradition)) { add(e.tradition, af.weight ?? 1); push[e.tradition] = (push[e.tradition] || 0) + (af.dir ?? 1) * (af.weight ?? 1); }
    const stakes = Object.fromEntries(Object.entries(mot).filter(([k, v]) => v?.stakeArc === a.id && tids.has(k)).map(([k, v]) => [k, cl(v.stake)])); for (const k of Object.keys(stakes)) add(k, 4);
    for (const pl of arr(a.places)) add(reg2t[locs[pl]?.regionId], 2);
    const hinge = []; for (const h of arr(a.hingeNpcs)) { const x = byId[h]; if (!x) continue; hinge.push(x.name); add(x.tradition || x.domains?.primary, 2); }
    const stages = arr(a.stages).filter(s => s && typeof s === "object").map(s => [cl(s.name), cl(s.publicFace)]), now = stageOf ? Number(stageOf(a.id)) : NaN;
    return { id: a.id, n: a.name, scale: a.scale ?? null, stage: Number.isFinite(now) && now > 0 ? now : a.currentStage || 1, stages, say: first(a.tendency), pace: cl(a.pressure), where: a.crossesRegions || [], links: Object.entries(w).sort((p, q) => q[1] - p[1]).slice(0, 6), stakes, who: who.slice(0, 8), hinge, push };
  });
  const inside = places.filter(l => l?.parentId === "the_crossing" || locs[l?.parentId]?.parentId === "the_crossing"), council = vals(content.powers).find(p => p?.id === "power_council_of_mavens"), cp = [...inside.map(l => ({ id: l.id, n: l.name, say: first(l.descriptionSeed) })), ...(council ? [{ id: "council", n: council.name, say: first(council.plainly) }] : [])], cids = new Set([...cp.map(x => x.id), "the_crossing"]);
  /* ⛔ CCODE-1174: EVERY WRITTEN PLACE IS IN THE GLASS. It knew a people's seat, its town's parts, its foothills, its gate and its Reach, and nobody typing "Cairnhold" or "Millbrook" found anything: 92 of 169. Each has its own bearing and its own
   * distance from the Crossing, so each stands on the people's walk nearest its own, as the jewels do. */
  const known = new Set(traditions.flatMap(t => [t.seat, ...t.kids, ...t.foots.map(f => f.name), ...(t.gate ? [t.gate.name] : []), ...t.jewels.map(j => j.n)]).concat(cp.map(x => x.n)).filter(Boolean)), byBearing = [...traditions].sort((a, b) => a.bearing - b.bearing);
  const spots = places.filter(l => l?.id && l.name && !l._gen && l.worldPos?.longitude != null).map(l => {
    const off = (t) => angle((l.worldPos.longitude || 0) - t.bearing), t = traditions.reduce((m, x) => (Math.abs(off(x)) < Math.abs(off(m)) ? x : m)), at = (l.worldPos.colatitude || 0) / 90;
    return { id: l.id, n: l.name, in: locs[l.parentId]?.name || null, say: first(l.descriptionSeed) || first(l.appearance), t: t.id, at, lat: off(t) * Math.PI / 180, long: l.worldPos.longitude, hub: at <= .05, known: known.has(l.name) }; });
  // …and what lies between two peoples' walks: the March, with the places in it and who lives there
  const marches = byBearing.map((a, i) => { const b = byBearing[(i + 1) % byBearing.length], half = angle(b.bearing - a.bearing) / 2, mid = a.bearing + half, inIt = spots.filter(p => !p.hub && p.at < 1.1 && Math.abs(angle(p.long - mid)) <= Math.abs(half) * .4), ids = new Set(inIt.map(p => p.id));
    return { a: a.id, b: b.id, places: inIt.map(p => p.id), who: everyone.filter(x => x.name && ids.has(x.homeLocation)).map(x => x.id) }; });
  return { traditions, crafts, places: spots, marches, march: first(twelve.marches), folkCrafts: Object.fromEntries(Object.values(idx).filter(t => t?.traditionId && !tids.has(t.traditionId)).map(t => [t.traditionId, t.name])), roads, hub, fams: Object.entries(fv).map(([f, vs]) => [f, verbs(vs)]), fam: v2f, valley: first(twelve.the_valley_placement), arcs,
    crossing: { hub, folk: standing(folk.crossing || []), foothills: fh.map(f => ({ name: footName(f), say: first(locs[f.place]?.descriptionSeed) || (side[f.id] && !f.name ? cl(side[f.id].oneLine) : ""), parents: Object.keys(f.parents).filter(o => tname[o]) })), say: first(locs.the_crossing?.descriptionSeed), places: cp,
      residents: everyone.filter(x => cids.has(x.homeLocation) && x.name).map(x => [x.id, x.homeLocation]) } };
}

/** What the glass lights as within reach, from the wheel's own model of the character: what the one gate lets them learn now, and what it holds back only for points or for room. Pure. */
export const glassNext = (nodes = []) => arr(nodes).filter(n => n && !n.owned && (n.reachable || n.learnGate === "cost" || n.learnGate === "capacity")).map(n => n.id);
/** The plan kept in the save (`character.craftPlan`): what they mean to learn, in the order they chose it; one they have learned is off it. Changes `character`. → the plan. */
export function planCraft(character, id = null, on = true) {
  const held = new Set(arr(character?.abilities).map(a => a?.abilityId)), was = arr(character?.craftPlan).filter(x => typeof x === "string" && x !== id && !held.has(x));
  const next = id && on && !held.has(id) ? [...was, id].slice(-24) : was;
  if (next.length) character.craftPlan = next; else delete character.craftPlan;
  return next;
}
