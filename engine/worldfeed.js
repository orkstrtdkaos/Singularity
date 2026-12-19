// worldfeed.js — CCODE-1138 · EVERY MIND IS TOLD WHAT IS TRUE NOW (one list §13, sessions (a) and (b)). Erik, 12-18 07:37: "One major thing that is probably something we need to
// make sure is fixed everywhere, and that is that the river poisoning was resolved... all of these powers and minds need to have a feed in from the world, that gives
// them that information."
//
// The world knew: the shared region file has the water crisis answered. The storyteller was told. The minds were not: a power read its own fields and the arcs' tendencies, and a person
// read their own sheet, so the Castellany's mind was told of a river "going bad, worse every week" long after it ran clean.
//
// ⛔ ONE DIGEST, BUILT BY CODE from the shared world, never written by hand: crises answered (with the ending that stands now), arcs that have moved, the recently fallen, and who
//  is on the road or holding a table. Each mind gets the part it would know, and is told it is newer than anything else written about them.
// ⛔ COMMON KNOWLEDGE ONLY. An authored aftermath carries secrets beside what everybody can see; its lines marked ⛔ or ⚠️ are the storyteller's and never reach a mind. A rival's party on
//  the road is seen, never what it is for. Nothing here is read from a player's own save beyond its copy of the shared world.
// `rules.worldFeed` "off" is the game before this.

import { ripplesNow } from "./ripples.js";   // CCODE-1172
import { aftermathOf, standingAnswer } from "./worldevents.js";

/** How much each is told: lines for a power, for a person, for somebody at the edge of a scene; how long a line runs; how long a death is news. */
export const FEED = { power: 8, person: 3, edge: 1, line: 460, fallenDays: 40, moving: 4 };
export const feedOn = (rules = {}) => String(rules?.worldFeed || "live") !== "off";
const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
const num = (x) => (x != null && Number.isFinite(Number(x)) ? Number(x) : null);
const GM_EYES = /^\s*(?:[⚠⛔⚑⛑‼]|\*\*)/u;
/** How long ago, as somebody would say it: the days for a fortnight, then weeks, then months of the valley's own (36 days). */
export function agoSaid(day, now) {
  const d = num(day), n = num(now); if (d == null || n == null || d > n) return "";
  const k = Math.round(n - d);
  return k === 0 ? "today" : k === 1 ? "yesterday" : k < 14 ? `${k} days ago` : k < 60 ? `about ${Math.round(k / 7)} weeks ago` : `about ${Math.round(k / 36)} months ago`;
}
/** Whole lines, in order, as many as fit: a fact is never cut in the middle, and none is skipped for a later one that leans on it. */
function fit(head, lines, most = FEED.line) { let s = head; for (const l of lines) { if (s.length + l.length + 1 > most) break; s = `${s} ${l}`; } return s; }

/** Where an arc stands for the WHOLE world: its authored stage and every player's push. ⚠️ One game's own offstage pushes are left out, because no other game has them. Pure. */
export function sharedArcStage(arc, ws = {}) {
  const shared = num(ws?.worldArcs?.arcs?.[arc?.id]?.stage); if (shared != null) return shared;   // CCODE-1139: the one engine's word
  const st = ws?.arcStages?.[arc?.id] || {}, base = num(arc?.currentStage) ?? 1, top = arr(arc?.stages).length || base;
  return Math.max(1, Math.min(top, Math.round(base + (num(st.push) ?? 0) + (num(st.othersPush) ?? 0))));
}

/** ⛔ WHAT IS TRUE NOW, as items: `{ kind, id, text, short, day, wide, places, regions, powers }`. `wide` is news everywhere; the rest is known where it is. Pure. */
export function worldDigest({ ws = {}, events = {}, quests = [], arcs = [], locations = {}, powers = [], worldDay = null } = {}) {
  const out = [], place = (id) => locations?.[id]?.name || String(id || "").replace(/_/g, " "), region = (id) => locations?.[id]?.regionId || locations?.[id]?.region || null;
  const items = (o) => ({ day: null, wide: false, places: [], regions: [], powers: [], short: null, ...o });
  for (const [id, st] of Object.entries(ws?.eventStages || {})) {
    const ev = events?.[id]; if (!st?.resolved || !ev) continue;
    const { now, later } = standingAnswer(st.resolved, ws.questOutcomes), known = aftermathOf(ev, now, { quests }).changes.filter(l => !GM_EYES.test(l));
    const ended = [st.resolved.by?.name, agoSaid(st.resolved.worldDay, worldDay)].filter(Boolean).join(", "), head = `${ev.name} is over${ended ? ` (ended by ${ended})` : ""}.`;
    const since = later?.by?.name ? ` ${later.by.name} has changed what came of it since${agoSaid(later.worldDay, worldDay) ? `, ${agoSaid(later.worldDay, worldDay)}` : ""}.` : "";
    out.push(items({ kind: "crisis", id, text: fit(`${head}${since}`, known), short: head, day: num(later?.worldDay) ?? num(st.resolved.worldDay), wide: true, regions: [ev.regionId].filter(Boolean) }));
  }
  for (const a of arr(arcs)) {
    const at = sharedArcStage(a, ws), def = arr(a.stages).find(s => s.stage === at); if (!def || at === (num(a.currentStage) ?? 1) || !def.publicFace) continue;
    out.push(items({ kind: "arc", id: a.id, text: fit("", [String(def.publicFace)]).trim(), wide: !arr(a.places).length, places: arr(a.places), regions: [...new Set(arr(a.places).map(region).filter(Boolean))] }));
  }
  for (const [id, f] of Object.entries(ws?.fallen || {})) {
    const ago = num(worldDay) != null && num(f?.day) != null ? worldDay - f.day : null; if (!f?.name || f.outcome || ago == null || ago < 0 || ago > FEED.fallenDays) continue;
    out.push(items({ kind: "fallen", id, text: `${f.name} died${f.where?.name ? ` at ${f.where.name}` : ""}, ${agoSaid(f.day, worldDay)}.`, day: num(f.day), places: [f.where?.id].filter(Boolean), regions: [region(f.where?.id)].filter(Boolean) }));
  }
  // CCODE-1172: what an ending has changed for people who weren't there
  for (const x of ripplesNow(ws?.quests || {}, num(worldDay) ?? 0)) out.push(items({ kind: "ripple", id: x.id, text: x.text, day: x.day, wide: x.size >= 3, places: [x.at], regions: x.size >= 2 ? [region(x.at)].filter(Boolean) : [] }));
  const name = (pid) => arr(powers).find(p => p.id === pid)?.name || "a power";
  for (const m of Object.values(ws?.powerMinds || {})) {
    for (const x of arr(m?.missions)) if (!x.outcome && num(worldDay) != null && worldDay >= x.leave && worldDay <= x.arrive)
      out.push(items({ kind: "moving", id: x.id, text: `${x.n} of ${name(x.powerId)}'s ${x.what} are on the road toward ${place(x.to)}.`, places: [...new Set([x.from, x.to, ...arr(x.path)].filter(Boolean))], powers: [x.powerId] }));
    for (const g of arr(m?.gatherings)) if (!g.over && num(worldDay) != null && g.day >= worldDay && g.day - worldDay <= 8)
      out.push(items({ kind: "moving", id: g.id, text: `${name(g.powerId)} is holding ${g.what} at ${place(g.at)} ${g.day === worldDay ? "today" : g.day - worldDay === 1 ? "tomorrow" : `in ${g.day - worldDay} days`}.`, places: [g.at], regions: [region(g.at)].filter(Boolean), powers: [g.powerId] }));
  }
  return out;
}

const ORDER = { crisis: 0, fallen: 1, ripple: 2, arc: 3, moving: 4 };
/** Whether something is where this mind is: in one of its places, or in the region of one. A party on the road is known only along its road. */
function nearTo(item, places, regions) { return item.places.some(p => places.has(p)) || item.regions.some(r => regions.has(r)); }
/** ⛔ THE PART ONE MIND WOULD KNOW, as lines: what is so where it is in full, the world's news in short elsewhere, and never its own doings back to it. `reach` is a power's places, or
 *  the one place a person lives; `without`, kinds it is told another way (a power's arcs are in its own list). Pure. */
export function feedFor(digest, { reach = [], locations = {}, self = null, most = FEED.person, without = [] } = {}) {
  const places = new Set(arr(reach)), regions = new Set(arr(reach).map(id => locations?.[id]?.regionId || locations?.[id]?.region).filter(Boolean));
  const mine = arr(digest).filter(i => !without.includes(i.kind) && !(self && i.powers.includes(self))).map(i => ({ i, near: nearTo(i, places, regions) })).filter(x => x.near || x.i.wide);
  let moving = 0;
  return mine.sort((a, b) => (Number(b.near) - Number(a.near)) * 10 + (ORDER[a.i.kind] - ORDER[b.i.kind]) || (b.i.day ?? -1) - (a.i.day ?? -1))
    .filter(x => x.i.kind !== "moving" || ++moving <= FEED.moving).slice(0, most).map(x => (x.near || !x.i.short ? x.i.text : x.i.short));
}
/** The last day something happened that this mind would know of, so a mind that thought before it thinks again. Null when nothing dated reaches it. Pure. */
export function newsDayFor(digest, { reach = [], locations = {}, self = null } = {}) {
  const places = new Set(arr(reach)), regions = new Set(arr(reach).map(id => locations?.[id]?.regionId || locations?.[id]?.region).filter(Boolean));
  const days = arr(digest).filter(i => i.day != null && i.kind !== "moving" && !(self && i.powers.includes(self)) && nearTo(i, places, regions)).map(i => i.day);
  return days.length ? Math.max(...days) : null;
}
