// engine/overland.js — ⛔ CCODE-833: OFF THE ROADS. Where the road goes the long way round, a journey can leave it and cross the country. Pure.
//
// ✅ ERIK 2026-12-14: "in the cases where the road send them the long way around the journey should offer overland travel. a players skills can help with that,
// and some would even prefer it."
//
// ⚑ MEASURED FIRST, every pair of the 152 placed places a day or more apart: for 68% the road is at least half as long again as the straight line, and for half of
// those it is 2.3 times as long or more. A water's edge lies across two in three of the straight lines, so a straight line is not a way and this walks round.
//
// ⛑ THE RULES:
//   · IT IS OFFERED BESIDE THE ROAD, never chosen for the player, where the road is `over` times the straight line — and to anybody who has a craft for it, always.
//   · OPEN COUNTRY IS SLOWER THAN A ROAD (`ground`), and steep ground and marsh slower again. It goes round the sea and the lakes.
//   · A CRAFT TAKES OFF WHAT THE GROUND ADDS, never more: a guide makes open country as good as a road and not better. Whoever in the party holds it, the party has it
//     — unless the craft carries only the one who works it (`alone`). `pace.js` keeps the crafts, beside the ones that carry.
//   · WHAT SLOWS THE ROADS DOES NOT SLOW IT (watched roads, closed borders), and a horse does well until the ground is steep, where it is led.
//   · WHERE THE SEA LIES BETWEEN, IT CUTS ACROSS TO A BETTER ROAD: off the roads to where one begins to go their way, along it, and off it again at the far end.
//   · ✅ ERIK, the same day: "cross country journeys should be just like road based journey's. The player will get to certain obsticals or events they will need to play
//     through." So the way is walked in STRETCHES, as a road is in legs: each asks what it held, and the hardest ground on it (steep, marsh, water, broken country) is an
//     OBSTACLE, taken as a plan with the crafts the party holds (`journeyroad.js`). Where the way stops is a place they stand (`standIn`), and the world keeps it.
//   · THERE ARE NO ROOFS OUT THERE and nobody to sell food: the nights are in the open except where the way passes a place they know.

import { DAYS_PER_RADIUS } from "./worldmap.js";
import { guidesFor, paceRules } from "./pace.js";
import { roadDistances } from "./journey.js";

const RAD = Math.PI / 180, DAYS_PER_DEGREE = DAYS_PER_RADIUS * RAD;
const CODE = { p: 1, r: 2, s: 3, m: 4, P: 5, R: 6, S: 7, M: 8, a: 9, b: 10, c: 11, "~": 12 };
const GROUND = ["", "plain", "rough", "steep", "marsh", "plain", "rough", "steep", "marsh"];
const _maps = new WeakMap();

/** The filed ground, unpacked once: `{ w, h, cell }`, a code a cell. Null when there is none. Pure. */
export function openGround(doc) {
  if (!doc || !Array.isArray(doc.rows) || !doc.w || !doc.h) return null;
  if (_maps.has(doc)) return _maps.get(doc);
  const cell = new Uint8Array(doc.w * doc.h).fill(12);
  doc.rows.forEach((row, y) => { let x = 0; for (const m of String(row).matchAll(/(\d*)([a-zA-Z~])/g)) { const n = Number(m[1]) || 1; cell.fill(CODE[m[2]] || 12, y * doc.w + x, y * doc.w + x + n); x += n; } });
  const out = { w: doc.w, h: doc.h, cell };
  _maps.set(doc, out);
  return out;
}

const at = (loc) => { const p = loc?.worldPos; return p && Number.isFinite(Number(p.colatitude)) && Number.isFinite(Number(p.longitude)) ? [Number(p.colatitude) - 90, Number(p.longitude)] : null; };
const vec = ([la, lo]) => [Math.cos(la * RAD) * Math.cos(lo * RAD), Math.cos(la * RAD) * Math.sin(lo * RAD), Math.sin(la * RAD)];
const apart = (a, b) => { const p = vec(a), q = vec(b); return Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))) / RAD; };
const cellOf = (G, [la, lo]) => Math.max(0, Math.min(G.h - 1, Math.floor((90 - la) / 180 * G.h))) * G.w + ((Math.floor((lo + 180) / 360 * G.w) % G.w) + G.w) % G.w;
const middle = (G, i) => [90 - (Math.floor(i / G.w) + 0.5) / G.h * 180, -180 + (i % G.w + 0.5) / G.w * 360];

/** How many times a road's day each kind of ground costs this party: Infinity where they cannot go. Pure. */
function costs(R, guides, { speed = 1, led = false, avoid = null } = {}) {
  const O = R.overland, top = Number(O.ceiling) || 0.8;
  const out = new Float64Array(13).fill(Infinity);
  for (let c = 1; c <= 8; c++) {
    const g = GROUND[c], ease = Math.min(top, guides.country.share + (c <= 4 ? guides.green.share : 0) + (g === "steep" ? guides.steep.share : 0) + (g === "marsh" ? guides.water.share : 0));
    const f = 1 + (Math.max(1, Number(O.ground[g]) || 1) - 1) * (1 - ease);
    out[c] = f / (led && (g === "steep" || g === "marsh") ? 1 : speed);
  }
  if (avoid && avoid !== "water") for (let c = 1; c <= 8; c++) if (GROUND[c] === avoid) out[c] = Infinity;
  for (let d = 1; d <= 3; d++) if (avoid !== "water" && guides.water.reach >= d) out[8 + d] = (Number(O.ground.water) || 1.2) / (led ? 1 : speed);
  return out;
}

/** The days of a straight stretch, sampled, with the days on each kind of ground added to `seen`. Infinity when it meets what they cannot cross. `ends` are the cells
 *  of the two ends: a village on a shore may stand in a cell the raster calls sea, so an end's own cell is ground. `step1` is a
 *  step between two cells the search joined: near the pole the line between them bends through a third, and the search is right. Pure. */
function stretch(G, f, a, b, ends, seen = null, step1 = false) {
  const d = apart(a, b);
  if (!(d > 0)) return 0;
  const n = 2 * Math.max(1, Math.ceil(d / (180 / G.h))), p = vec(a), q = vec(b), o = d * RAD, s = Math.sin(o);
  let days = 0;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, u = s > 1e-9 ? Math.sin((1 - t) * o) / s : 1 - t, v = s > 1e-9 ? Math.sin(t * o) / s : t;
    const x = p.map((c, k) => c * u + q[k] * v), ll = [Math.asin(Math.max(-1, Math.min(1, x[2]))) / RAD, Math.atan2(x[1], x[0]) / RAD];
    const i2 = cellOf(G, ll); let c = G.cell[i2];
    if (!Number.isFinite(f[c])) { if (!step1 && !ends.includes(i2)) return Infinity; c = 0; } else if (seen) seen.land = true;
    const step = d / n * DAYS_PER_DEGREE * (c ? f[c] : Number.isFinite(f[1]) ? f[1] : 1);
    days += step;
    if (seen) { const k = c > 8 ? "water" : GROUND[c] || "plain"; seen[k] = (seen[k] || 0) + step; if (c >= 1 && c <= 4) seen.green = (seen.green || 0) + step; }
  }
  return days;
}

/** The cheapest way over the ground, cell by cell. To `b`: its points, or null when the land does not join the two ends for this party. With no `b`: what it costs to
 *  reach every cell, in degrees of road. Pure. */
function walkRound(G, f, a, b = null) {
  const { w, h, cell } = G, N = w * h, from = cellOf(G, a), to = b ? cellOf(G, b) : -1;
  const own = Number.isFinite(f[1]) ? f[1] : 1, least = Math.min(own, ...f.filter(Number.isFinite));
  const dy = 180 / h, dx = new Float64Array(h), dg = new Float64Array(h);
  for (let y = 0; y < h; y++) { dx[y] = 360 / w * Math.cos((90 - (y + 0.5) / h * 180) * RAD); dg[y] = Math.hypot(dx[y], dy); }
  const go = new Float64Array(N).fill(Infinity), back = new Int32Array(N).fill(-1), done = new Uint8Array(N);
  const cost = (i) => { const c = f[cell[i]]; return Number.isFinite(c) ? c : i === from || i === to ? own : Infinity; };
  const heap = [[0, from]];
  const push = (e) => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  go[from] = 0;
  while (heap.length) {
    const u = pop()[1];
    if (done[u]) continue;
    if (u === to) break;
    done[u] = 1;
    const y = Math.floor(u / w), x = u % w, cu = cost(u);
    for (let ay = -1; ay <= 1; ay++) for (let ax = -1; ax <= 1; ax++) {
      if (!ax && !ay) continue;
      let yy = y + ay, xx = (x + ax + w) % w;
      if (yy < 0 || yy >= h) { yy = y; xx = (x + (w >> 1) + ax + w) % w; }   // over the pole, which is where the Crossing stands
      const v = yy * w + xx;
      if (done[v]) continue;
      const cv = cost(v);
      if (!Number.isFinite(cv)) continue;
      const g = go[u] + (ay ? ax ? dg[y] : dy : dx[y]) * (cu + cv) / 2;
      if (g < go[v]) { go[v] = g; back[v] = u; push([b ? g + apart(middle(G, v), b) * least : g, v]); }
    }
  }
  if (!b) return go;
  if (!Number.isFinite(go[to])) return null;
  const cells = [];
  for (let i = to; i !== -1; i = back[i]) cells.push(i);
  return [a, ...cells.reverse().slice(1, -1).map(i => middle(G, i)), b];
}

/** A cell-by-cell way pulled straight wherever the ground allows it, so it is not charged for the corners of the grid. Pure. */
function pulled(G, f, pts, ends) {
  if (pts.length < 3) return pts;
  let along = 0;
  for (let i = 1; i < pts.length; i++) along += stretch(G, f, pts[i - 1], pts[i], ends, null, true);
  if (stretch(G, f, pts[0], pts[pts.length - 1], ends) <= along * 1.0001) return [pts[0], pts[pts.length - 1]];
  let far = -1, k = Math.floor(pts.length / 2);
  const ab = apart(pts[0], pts[pts.length - 1]);
  for (let i = 1; i < pts.length - 1; i++) { const off = apart(pts[0], pts[i]) + apart(pts[i], pts[pts.length - 1]) - ab; if (off > far) { far = off; k = i; } }
  return [...pulled(G, f, pts.slice(0, k + 1), ends).slice(0, -1), ...pulled(G, f, pts.slice(k), ends)];
}

const _ways = new Map();
/** ⛔ THE WAY ACROSS COUNTRY between two places for a party with these guides: `{ days, straight, track, seen }` — the days it takes, the days a straight road would,
 *  the turns it makes as [lat, lon], and the days on each kind of ground. Null when the ground does not join them, or either end is under it. Pure. */
export function acrossCountry(from, to, { ground = null, rules = {}, guides = null, speed = 1, led = false, avoid = null } = {}) {
  const G = openGround(ground), a = at(from), b = at(to);
  if (!G || !a || !b || Number(from.worldPos.depth) || Number(to.worldPos.depth)) return null;
  const R = paceRules(rules), f = costs(R, guides || NO_GUIDE, { speed, led, avoid });
  const key = `${a}|${b}|${[...f].map(x => Number.isFinite(x) ? x.toFixed(4) : "-")}`, kept = _ways.get(key);
  if (kept && kept.G === G) return kept.out;
  const ends = [cellOf(G, a), cellOf(G, b)], straight = apart(a, b) * DAYS_PER_DEGREE;
  let track = [a, b], days = stretch(G, f, a, b, ends);
  if (straight > 1.5 || !Number.isFinite(days)) {   // under that, both ends are inside a cell or two and the raster has nothing finer to say
    const round = walkRound(G, f, a, b), line = round ? pulled(G, f, round, ends) : null;
    const d = line ? line.slice(1).reduce((n, p, i) => n + stretch(G, f, line[i], p, ends, null, true), 0) : Infinity;
    if (d < days) { days = d; track = line; }
  }
  let out = null;
  if (Number.isFinite(days)) { const seen = {}; track.slice(1).forEach((p, i) => stretch(G, f, track[i], p, ends, seen, true)); if (seen.land || ends[0] === ends[1]) out = { days, straight, track, seen }; }   // two shores with nothing but sea between are not joined
  if (_ways.size > 60) _ways.clear();
  _ways.set(key, { G, out });
  return out;
}
const _floods = new Map();
/** Days off the roads from here to every place on the same ground. A place on a shore is reached from the land beside it. Pure. */
function reachedFrom(from, locations, { G, f }) {
  const a = at(from);
  if (!a) return {};
  const key = `${a}|${[...f].map(x => Number.isFinite(x) ? x.toFixed(4) : "-")}`;
  let go = _floods.get(key);
  if (!go || go.G !== G) { if (_floods.size > 5) _floods.clear(); go = { G, cost: walkRound(G, f, a) }; _floods.set(key, go); }
  const out = {};
  for (const [id, l] of Object.entries(locations)) {
    const p = at(l);
    if (!p || l.supersededBy || Number(l.worldPos.depth) || !(l.connections || []).length) continue;
    const i = cellOf(G, p), y = Math.floor(i / G.w), x = i % G.w;
    let d = go.cost[i];
    if (!Number.isFinite(d)) for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const yy = y + ay; if (yy >= 0 && yy < G.h) d = Math.min(d, go.cost[yy * G.w + (x + ax + G.w) % G.w] + apart(p, middle(G, yy * G.w + (x + ax + G.w) % G.w)) * f[1]); }
    if (Number.isFinite(d)) out[id] = Math.max(d, apart(a, p) * Math.min(...f)) * DAYS_PER_DEGREE;
  }
  return out;
}

/** ⛔ OFF THE ROADS, ALONG THEM, AND OFF AGAIN: the stretches of the quickest way that may leave the road at either end. `roadPace` is what a road's day costs this party.
 *  Returns `[{ fromId, toId, days, open }]`, or null when nothing is gained by leaving the road. Pure. */
function cutAcross(fromId, destId, locations, { ground, rules, guides, speed, led, roadPace, character, content }) {
  const G = openGround(ground), f = costs(paceRules(rules), guides, { speed, led });
  const out = reachedFrom(locations[fromId], locations, { G, f }), home = reachedFrom(locations[destId], locations, { G, f });
  const seeds = Object.fromEntries(Object.entries(out).map(([id, d]) => [id, d / roadPace])); seeds[fromId] = 0;
  const { dist, prev } = roadDistances(fromId, locations, { character, content, seeds });
  let last = null, best = (dist[destId] ?? Infinity) * roadPace;
  if (Number.isFinite(best)) last = destId;
  for (const [id, d] of Object.entries(home)) if (id !== destId && dist[id] != null && dist[id] * roadPace + d < best) { best = dist[id] * roadPace + d; last = id; }
  if (!last) return null;
  const road = [last];
  while (prev[road[0]] != null && road.length < 400) road.unshift(prev[road[0]]);
  const legs = [], open = (x, y) => { const w = acrossCountry(locations[x], locations[y], { ground, rules, guides, speed, led }); return w ? { fromId: x, toId: y, days: w.days, open: true, way: w } : null; };
  if (road[0] !== fromId) legs.push(open(fromId, road[0]));
  for (let i = 1; i < road.length; i++) legs.push({ fromId: road[i - 1], toId: road[i], days: (dist[road[i]] - dist[road[i - 1]]) * roadPace, open: false });
  if (last !== destId) legs.push(open(last, destId));
  return legs.length && legs.every(Boolean) && legs.some(l => l.open) ? legs : null;
}
const none = () => ({ share: 0, by: [] });
const NO_GUIDE = { country: none(), green: none(), steep: none(), water: { ...none(), reach: 0 } };

/** The places they know that the way goes by, in order, each `{ id, at, off }`: the days along the way and the days aside. Nearest first where two crowd. Pure. */
function passedBy(way, fromId, destId, locations, knows, { aside = 0.5, gap = 2 } = {}) {
  const legs = way.track.slice(1).map((p, i) => ({ a: way.track[i], b: p, d: apart(way.track[i], p) })), whole = legs.reduce((n, l) => n + l.d, 0) || 1;
  const found = [];
  for (const [id, l] of Object.entries(locations || {})) {
    if (id === fromId || id === destId || !l || l.supersededBy || Number(l.worldPos?.depth) || !knows(id)) continue;
    const p = at(l);
    if (!p) continue;
    let gone = 0, best = null;
    for (const s of legs) {
      const x = apart(s.a, p), y = apart(s.b, p);
      if (Math.min(x, y) <= s.d + 1) {
        const t = Math.max(0, Math.min(1, (x * x - y * y + s.d * s.d) / (2 * s.d * s.d || 1))), off = Math.sqrt(Math.max(0, x * x - (t * s.d) ** 2)) * DAYS_PER_DEGREE;
        if (!best || off < best.off) best = { id, off, share: (gone + t * s.d) / whole };
      }
      gone += s.d;
    }
    if (best && best.off <= aside) found.push({ id, off: best.off, at: best.share * way.days });
  }
  const kept = [];
  for (const s of found.sort((x, y) => x.off - y.off)) if (s.at >= gap && way.days - s.at >= gap && kept.every(k => Math.abs(k.at - s.at) >= gap)) kept.push(s);
  return kept.sort((x, y) => x.at - y.at);
}

/** What each kind of open ground is called where a journey stops on it, so two stops on one way are never called the same. */
export const GROUND_NAMES = Object.freeze({
  plain: ["the open country", "the empty miles", "the long flat", "the wide ground", "the bare miles"],
  rough: ["the broken country", "the tangled ground", "the folded hills", "the rough miles", "the close country"],
  steep: ["the high ground", "the steep country", "the bare heights", "the ridges", "the crags"],
  marsh: ["the wet ground", "the marsh", "the sinking ground", "the reeds", "the fen"],
  water: ["the narrow water", "the open crossing", "the cold water", "the far shallows", "the strait"],
});
/** What that ground is, for whoever tells or draws it. */
export const GROUND_WORDS = Object.freeze({ plain: "Open ground, easy to walk and hard to hide on.", rough: "Broken country: thick growth, gullies and bad footing.", steep: "High, steep ground, slow to climb and slow to come down.",
  marsh: "Wet ground, with few places that will bear a weight.", water: "A stretch of water with no bridge and no ferry." });
const HARD = { water: { least: 0, weight: 4 }, marsh: { least: 0.2, weight: 3 }, steep: { least: 0.3, weight: 2 }, rough: { least: 0.5, weight: 1 } };

/** The ground along a way, sampled: `[{ at, kind, ll }]`, `at` in days from its start. Pure. */
function groundAlong(G, f, way) {
  const ends = [cellOf(G, way.track[0]), cellOf(G, way.track[way.track.length - 1])], out = [];
  let gone = 0;
  way.track.slice(1).forEach((b, i) => {
    const a = way.track[i], days = stretch(G, f, a, b, ends, null, true), n = Math.max(4, Math.ceil(days * 3)), p = vec(a), q = vec(b), o = apart(a, b) * RAD, s = Math.sin(o);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, u = s > 1e-9 ? Math.sin((1 - t) * o) / s : 1 - t, v = s > 1e-9 ? Math.sin(t * o) / s : t, x = p.map((c, m) => c * u + q[m] * v);
      const ll = [Math.asin(Math.max(-1, Math.min(1, x[2]))) / RAD, Math.atan2(x[1], x[0]) / RAD], c = G.cell[cellOf(G, ll)];
      out.push({ at: gone + days * t, kind: Number.isFinite(f[c]) ? c > 8 ? "water" : GROUND[c] : "plain", ll });
    }
    gone += days;
  });
  return out;
}

/** ⛔ A WAY ACROSS COUNTRY AS THE STRETCHES IT IS WALKED IN. It breaks at the places they know (`stops`), at the hardest ground on it, and wherever a stretch would run longer
 *  than a road's leg does. Returns `[{ toId, days, open, obstacle?, wild? }]`; `wild` is the ground to stand on where no place is: `{ name, pos, ground, near, danger }`. Pure. */
function stretchesOf(way, toId, { G, f, O, stops, nameFrom, nameTo, locations, used, standing = null }) {
  const along = groundAlong(G, f, way), D = way.days, runs = [];
  for (const s of along) { const last = runs[runs.length - 1]; if (last && last.kind === s.kind) last.to = s.at; else runs.push({ kind: s.kind, from: s.at, to: s.at }); }
  const apartBy = Math.max(0.5, Math.min(3, D / 6)), marks = stops.map(s => ({ at: s.at, id: s.id, off: s.off })), clear = (at) => at > Math.min(0.5, D / 4) && D - at > Math.min(0.4, D / 5) && marks.every(m => Math.abs(m.at - at) >= apartBy);
  const want = Math.max(1, Math.min(O.mostObstacles, Math.round(D / O.obstacleDays)));
  const hard = runs.map(x => ({ ...x, days: x.to - x.from, mid: (x.from + x.to) / 2 })).filter((x, i) => HARD[x.kind] && x.days >= HARD[x.kind].least && !(i === 0 && x.kind === standing))   // the hard ground they already stand on is behind them
    .sort((x, y) => HARD[y.kind].weight * Math.min(5, y.days + 1) - HARD[x.kind].weight * Math.min(5, x.days + 1));
  let n = 0;
  for (const h of hard) if (n < want && clear(h.mid)) { marks.push({ at: h.mid, obstacle: h.kind }); n++; }
  const longest = Math.min(O.stretchDays, Math.max(3, D / 3));   // a short crossing is asked as often as a short road is, whose legs are short too
  if (!marks.length && D >= 2) marks.push({ at: D / 2 });
  for (const [x, y] of [0, ...marks.map(m => m.at).sort((p, q) => p - q), D].map((v, i, all) => [v, all[i + 1]]).slice(0, -1)) { const k = Math.ceil((y - x) / longest - 0.01); for (let i = 1; i < k; i++) marks.push({ at: x + (y - x) * i / k }); }
  marks.sort((p, q) => p.at - q.at);
  const legs = [];
  let gone = 0, off = 0;
  for (const m of [...marks, { at: D, id: toId, off: 0 }]) {
    const leg = { toId: m.id || null, days: m.at - gone + off + (m.off || 0), open: true, ...(m.obstacle ? { obstacle: m.obstacle } : {}) };
    if (!m.id) {
      const s = along.reduce((b, x) => Math.abs(x.at - m.at) < Math.abs(b.at - m.at) ? x : b, along[0]), kind = m.obstacle || s.kind, t = m.at / D;
      const where = !nameTo ? `past ${nameFrom}` : t < 0.34 ? `past ${nameFrom}` : t > 0.66 ? `short of ${nameTo}` : `between ${nameFrom} and ${nameTo}`;
      const words = GROUND_NAMES[kind], name = [...words, ...words.map(g => g.replace(/^the /, "the farther ")), ...words.map(g => g.replace(/^the /, "the last of the "))].map(g => `${g} ${where}`).find(x => !used.has(x)) || `${words[0]} ${where}`;
      used.add(name);
      let near = null, far = Infinity;
      for (const [id, l] of Object.entries(locations)) { const p = at(l); if (!p || l.supersededBy || Number(l.worldPos.depth) || l._mintedAs === "open_country") continue; const d = apart(p, s.ll); if (d < far) { far = d; near = id; } }
      leg.toId = `gen-way-${Math.round((s.ll[0] + 90) * 10)}-${((Math.round(s.ll[1] * 10) % 3600) + 3600) % 3600}`;
      leg.wild = { name, ground: kind, near, pos: { colatitude: Math.round((s.ll[0] + 90) * 1000) / 1000, longitude: Math.round((((s.ll[1] % 360) + 360) % 360) * 1000) / 1000, depth: 0 },
        danger: far * DAYS_PER_DEGREE <= 5 ? Math.min(5, Number(locations[near]?.dangerLevel) || 0) : 1, from: nameFrom, to: nameTo };
    }
    legs.push(leg);
    gone = m.at; off = m.off || 0;
  }
  return legs;
}

/** ⛔ THE WAY OFF THE ROADS A PLAN MAY OFFER. `roadDays` is the quickest road's, before anybody's pace (null with no road); `roadPace` is what a road's day costs this party;
 *  `avoid` is a kind of ground to keep off (the way round an obstacle). Returns an option as `planJourney` takes one, with `stretches`, `guides` (whose crafts ease it) and
 *  `round` (how many times the straight line the road is), or null. Pure. */
export function overlandOption({ character, fromId, destId, locations = {}, content = null, ground = content?.openGround || null, rules = {}, abilities = {}, npcs = {}, party = [],
  companionIds = null, riders = null, stay = null, roadDays = null, roadPace = 1, carrier = null, march = 0, avoid = null, knows = () => false } = {}) {
  const O = paceRules(rules).overland, from = locations[fromId], to = locations[destId], G = openGround(ground);
  if (!G || !at(from) || !at(to) || Number(from.worldPos.depth) || Number(to.worldPos.depth)) return null;
  const by = carrier && carrier.how !== "machine" ? carrier : null;   // a machine keeps to the road
  const guides = guidesFor(character, { rules, abilities, npcs, party, companionIds, riders, stay });
  const straight = apart(at(from), at(to)) * DAYS_PER_DEGREE, road = Number(roadDays) > 0 ? Number(roadDays) : null, round = road && straight > 0 ? road / straight : null;
  const skilled = Object.values(guides).some(g => g.share > 0);
  if (round != null && round < O.over && !skilled) return null;   // the road is no long way round, and nobody here would sooner leave it
  const gait = { ground, rules, guides, avoid, speed: by ? by.speed : 1 / (1 - Math.min(0.9, Math.max(0, march))), led: by?.how === "ride" }, f = costs(paceRules(rules), guides, gait);
  const way = acrossCountry(from, to, gait), pace = road ? road * roadPace : Infinity, sum = (xs) => xs.reduce((n, l) => n + l.days, 0);
  const direct = !!way && way.days <= pace * O.worth;
  const cut = !avoid && carrier?.how !== "machine" && (road == null || (round >= O.over && !(way && way.days < pace * 0.5))) ? cutAcross(fromId, destId, locations, { ...gait, roadPace, character, content }) : null;
  const joined = !!cut && sum(cut) < pace * O.saves && sum(cut) < (direct ? way.days * O.saves : Infinity);
  if (!joined && !direct) return null;
  const onRoad = new Set(), nameOf = (id, end) => { const l = locations[id]; return l?._mintedAs === "open_country" ? l.wild?.[end] || null : l && (id === fromId || onRoad.has(id) || knows(id)) ? String(l.name || "").split(" — ")[0] || null : null; };
  const stood = from._mintedAs === "open_country" ? from : null, used = new Set(stood?.name ? [stood.name.charAt(0).toLowerCase() + stood.name.slice(1)] : []), stretches = [];
  if (joined) for (const l of cut) if (!l.open) { onRoad.add(l.fromId); onRoad.add(l.toId); }   // a road's stops are named on the way along it
  for (const l of joined ? cut : [{ fromId, toId: destId, open: true, way, days: way.days }]) {
    if (!l.open) { stretches.push({ toId: l.toId, days: l.days, open: false }); continue; }
    const nameFrom = nameOf(l.fromId, "from") || nameOf(fromId, "from") || "the road", stops = passedBy(l.way, l.fromId, l.toId, locations, knows);
    stretches.push(...stretchesOf(l.way, l.toId, { G, f, O, stops, nameFrom, nameTo: nameOf(l.toId, "to"), locations, used, standing: l.fromId === fromId ? stood?.wild?.ground || null : null }));
  }
  const seen = {}, names = [];
  for (const w of joined ? cut.filter(l => l.open).map(l => l.way) : [way]) for (const [k, d] of Object.entries(w.seen)) seen[k] = (seen[k] || 0) + d;
  const met = { country: true, green: seen.green > 0, steep: seen.steep > 0, water: seen.water > 0 || seen.marsh > 0 };
  for (const [k, g] of Object.entries(guides)) if (met[k]) for (const b of g.by) if (!names.includes(b)) names.push(b);
  return { kind: "country", label: joined ? "on foot, cutting across open country between the roads" : "on foot, across open country", days: sum(stretches), path: [fromId, ...stretches.map(l => l.toId)],
    stretches, guides: names, joined, ...(round != null && round >= O.over ? { round: Math.round(round * 10) / 10 } : {}) };
}

/** ⛔ GO ROUND HARD GROUND: the way from where an obstacle's stretch begins to the journey's end that keeps off that kind of ground, offered only when it is a real way round (no more
 *  than `altFactor` of what is left). `{ days, avoids, option }` as `aroundLeg` gives for a road, or null. Pure. */
export function aroundGround(leg, ahead, opts, { altFactor = 1.6 } = {}) {
  if (!leg?.obstacle || !(ahead > 0)) return null;
  const option = overlandOption({ ...opts, fromId: leg.fromId, avoid: leg.obstacle, roadDays: null });
  if (!option || option.days > ahead * altFactor) return null;
  return { days: Math.round(option.days * 10) / 10, avoids: leg.toId, option };
}

/** ⛔ THE GROUND A JOURNEY STANDS ON WHERE NO PLACE IS — the record the app's one mint door takes. It has no roads (the way out is the way across), and it is wild: what it
 *  may hold is what wild country of that danger holds. Pure. */
export function standIn(leg, { locations = {}, gen = null } = {}) {
  const w = leg?.wild;
  if (!w) return null;
  const near = locations[w.near] || null;
  return { id: leg.toId, name: w.name.charAt(0).toUpperCase() + w.name.slice(1), regionId: near?.regionId || near?.region || null, tier: "site", kind: "waste", tags: ["wild", "open_country", w.ground], connections: [],
    worldPos: { ...w.pos }, dangerLevel: w.danger, descriptionSeed: `${GROUND_WORDS[w.ground] || GROUND_WORDS.plain} No road runs here and nobody lives here.`, appearance: "", wild: { ground: w.ground, from: w.from, to: w.to }, _mintedAs: "open_country", ...(gen ? { _gen: gen } : {}) };
}

/** A stretch walked through and nothing came of it: the ground goes back to being ground. Never where something happened, or where they stand. Mutates both. Returns whether it went. */
export function walkedPast(character, locations, id) {
  const rec = character?.generated?.location?.[id];
  if (rec?._mintedAs !== "open_country" || character.currentLocationId === id || character.placeMemory?.[id] || (character.knownPlaces || []).includes(id)) return false;
  delete character.generated.location[id];
  if (locations?.[id]?._mintedAs === "open_country") delete locations[id];
  return true;
}

/** Do these words ask to leave the road? "overland", "across country", "straight there", "stay off the roads". Pure. */
export function asksOffRoad(text) {
  return /\b(over ?land|cross[- ]country|(across|over) (the )?(open )?country|off the (beaten )?(road|roads|path|track)|(avoid|avoiding|leave|leaving|shun|shunning) the roads?|as the crow flies|through the (wild|wilds|wilderness)|straight across)\b/i.test(String(text || ""));
}
