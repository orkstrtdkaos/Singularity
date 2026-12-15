// engine/energymap_draw.js — CCODE-850 · THE ENERGY MAP, DRAWN (spec §27). The skill wheel's 3D mode: a floating island turning in the dark,
// every craft set where its energy lives (engine/energymap.js says where), each tradition's corner drawn as its energy looks.
//
// ⚑ ONE CANVAS, NO LIBRARY. Aevi's prototype (po/ref/energy_map_prototype.html) showed that a 2D canvas with its own projection carries the
// whole island at phone speed; this is that, rebuilt for the game: its places come from content, its lens from the wheel's real learn gate,
// and §7's four faults are fixed here:
//   · the front no longer buries the focus: with a craft or a corner in focus, what stands between it and the eye is faded;
//   · the underground no longer shows through the rock from the far side: a corner under the ground is drawn only on the near half;
//   · small effects get room: a craft's effect in use is drawn larger as the view comes closer;
//   · labels go front first, and only where there is room.
// ⛔ REDUCED MOTION: nothing moves. The island stands, the motifs hold one frame, and a craft in use shows its effect at its fullest, still.
//
// The DOM around it (chips, the card, the toggle) is app.js's. This file draws, turns and picks.

import { placeCrafts, at, hueOf, domeR, seatAngle, underSeats, scatter as rnd } from "./energymap.js";

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const V3 = (r, a, y) => [r * Math.cos(a), y, r * Math.sin(a)];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

/** Mount the map on a canvas. `nodes`: [{ id, name, tier, pos, kind, from, families, lens: "world"|"mine"|"now"|"later", inUse }]; `ring`:
 *  tradition ids by seat; `seats`: [{ name, domain }] by seat; `cfg`: energy_map.json. `onPick(node | null)` when a craft is tapped or let
 *  go; `onSeat(seat)` when a name at the rim is tapped. → { update, setFilter, getFilter, matches, focusNode, focusSeat, resize, destroy }.
 *  ⚑ THE CANVAS OUTLIVES A RE-RENDER: the app moves it into the new screen and calls `update`, so the island keeps turning where it was
 *  instead of starting over each time a card opens. Off the page, it stops drawing; `update` or `resize` starts it again. */
export function mountEnergyMap(canvas, { nodes = [], ring = [], seats = [], cfg = {}, reduced = false, onPick = () => {}, onSeat = () => {} } = {}) {
  const cx = canvas.getContext("2d"), n = ring.length || 24, UNDER = underSeats(ring, cfg);
  const N = placeCrafts(nodes, ring, cfg).map((c, i) => ({ ...c, i, v: at(c) }));
  const byPos = new Map(); for (const c of N) { const k = c.kind === "pole" ? c.pos : -1; if (!byPos.has(k)) byPos.set(k, []); byPos.get(k).push(c); }
  const motifOf = pos => cfg?.traditions?.[ring[pos]]?.motif || null;
  // `fp`: the point in focus (a craft or a corner), which the view pans to hold at the middle of the frame; `fb` eases that pan in and out
  const V = { yaw: Math.PI / 2 - (7 / 24) * TAU, pitch: 0.34, zoom: 1, ty: null, tp: null, tz: null, spin: !reduced, fy: 0.1, fyT: 0.1, fp: null, fb: 0, fbT: 0 };
  let W = 0, H = 0, R = 0, CX = 0, CY = 0, SC = 1, t = reduced ? 3.2 : 0, proj = [], sel = null, selT = 0, hover = null, focusPos = null, raf = 0, alive = true;
  let filt = { dom: null, q: "" }, visible = null, rimBoxes = [];   // `visible`: the ids the app's own filters leave shown (null: all)
  const hsl = (pos, l, a, s = 70) => `hsla(${hueOf(pos, n)},${s}%,${l}%,${a})`;
  const hslp = (pos, l, a, s = 70) => hsl(pos, l * 100, a, s);

  // ⚑ 60 FRAMES ON A PHONE (§27 done-when): if the first second and a half runs slow, it drops to one canvas pixel per screen pixel
  let lowRes = false, slowN = 0, slowT = 0;
  function size() { const r = canvas.getBoundingClientRect(), d = lowRes ? 1 : Math.min(2, window.devicePixelRatio || 1); W = r.width || 300; H = r.height || 300; canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); cx.setTransform(d, 0, 0, d, 0, 0); }
  function P(v) {
    const cy = Math.cos(V.yaw), sy = Math.sin(V.yaw), cp = Math.cos(V.pitch), sp = Math.sin(V.pitch);
    const x = v[0] * cy - v[2] * sy, z = v[0] * sy + v[2] * cy, y = v[1], y2 = y * cp - z * sp, z2 = y * sp + z * cp, s = 4 / (4 - z2);
    return { x: CX + x * R * s, y: CY - y2 * R * s, z: z2, s };
  }
  const pass = c => (!visible || visible.has(c.id)) && !(filt.dom && (c.kind !== "pole" || seats[c.pos]?.domain !== filt.dom)) && !(filt.q && !String(c.name).toLowerCase().includes(filt.q));
  function dot(v, rad, col) { const q = P(v); if (!(q.s > 0 && q.s < 8)) return; cx.fillStyle = col; cx.beginPath(); cx.arc(q.x, q.y, Math.max(0.5, rad * q.s * SC), 0, TAU); cx.fill(); }
  function seg(a, b, col, w) { const p = P(a), q = P(b); cx.strokeStyle = col; cx.lineWidth = Math.max(0.5, w * SC); cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(q.x, q.y); cx.stroke(); }
  function path(vs, col, w, fill) { cx.beginPath(); vs.forEach((v, i) => { const q = P(v); i ? cx.lineTo(q.x, q.y) : cx.moveTo(q.x, q.y); }); if (fill) { cx.fillStyle = fill; cx.fill(); } if (col) { cx.strokeStyle = col; cx.lineWidth = Math.max(0.5, w * SC); cx.stroke(); } }
  function ring3(c, rad, col, w, fill, k = 28) { const vs = []; for (let i = 0; i <= k; i++) { const a = (i / k) * TAU; vs.push([c[0] + rad * Math.cos(a), c[1], c[2] + rad * Math.sin(a)]); } path(vs, col, w, fill); }
  const STARS = [...Array(170)].map((_, i) => { const a = rnd(i) * TAU, e = (0.05 + rnd(i + 500) * 0.9) * Math.PI / 2; return [6 * Math.cos(e) * Math.cos(a), 6 * Math.sin(e) - 0.5, 6 * Math.cos(e) * Math.sin(a), rnd(i + 900)]; });

  // ── EACH TRADITION'S ENERGY, drawn round its crafts. `a`: its seat's angle, `g`: its crafts, `p`: its seat (for its hue). ──
  const M = {
    shadow_wells(a, g, p) { for (let k = 0; k < 4; k++) { const c = V3(0.35 + 0.14 * k, a + (k - 1.5) * 3 * DEG, -0.3 - 0.12 * k); dot(c, 16, "rgba(8,2,18,.8)"); ring3(c, 0.05, "rgba(140,90,220,.35)", 1);
      for (let j = 0; j < 4; j++) { const ph = (t * 0.22 + rnd(k * 7 + j)) % 1, an = j * 1.6 + ph * 5; dot(add(c, [Math.cos(an) * 0.12 * (1 - ph), 0.02 * (1 - ph), Math.sin(an) * 0.12 * (1 - ph)]), 1.6, `rgba(200,170,255,${1 - ph})`); } } },
    drifting_veils(a, g, p) { for (let k = 0; k < 5; k++) { const d = Math.sin(t * 0.3 + k) * 0.05; dot(V3(0.4 + 0.12 * k, a + d, -0.06 - 0.04 * (k % 2)), 26, "rgba(170,160,220,.06)"); }
      g.forEach((c, i) => { const o = Math.sin(t * 0.9 + i) * 0.045; dot(V3(c.r, c.ang + o, c.y + 0.01), 3, hsl(p, 80, 0.22 + 0.12 * Math.abs(Math.sin(t + i)))); }); },
    pit_fire(a, g, p) { const c = V3(0.32, a, -0.78); dot(c, 40, "rgba(255,60,20,.10)"); dot(c, 22, "rgba(255,90,30,.18)"); dot(c, 9, "rgba(255,170,80,.5)");
      for (let k = 0; k < 26; k++) { const ph = (t * 0.13 + rnd(k)) % 1; dot(V3(0.32 + (rnd(k + 40) - 0.5) * 0.35 + Math.sin(t + k) * 0.02, a + (rnd(k + 80) - 0.5) * 0.2, -0.8 + ph * 0.78), 1.8, `rgba(255,${(120 + 80 * rnd(k)) | 0},40,${(1 - ph) * (0.5 + 0.5 * Math.sin(t * 9 + k))})`); } },
    wild_serpents(a, g, p) { for (let k = 0; k < 7; k++) { const r = 0.38 + 0.08 * k, an = a + (rnd(k) - 0.5) * 0.2, vs = []; for (let j = 0; j < 9; j++) { const sw = Math.sin(t * 1.6 + k + j * 0.6) * 0.035 * j / 8; vs.push(V3(r + sw, an + sw * 2, 0.01 + j * 0.045)); }
      path(vs, `hsla(${(t * 40 + k * 50) % 360},80%,60%,.55)`, 2.2); const e = vs[8]; if (Math.sin(t * 1.7 + k * 2.1) < 0.9) { dot(add(e, [0.012, 0, 0]), 1.6, "#ffe95a"); dot(add(e, [-0.012, 0, 0]), 1.6, "#ffe95a"); } } },
    coming_apart(a, g, p) { g.forEach((c, i) => { for (let j = 0; j < 4; j++) { const ph = (t * 0.35 + rnd(i * 5 + j)) % 1, d = [rnd(i + j * 9) - 0.5, rnd(i + j * 3 + 1) - 0.3, rnd(i + j * 7 + 2) - 0.5]; dot(add(c.v, d, ph * 0.32), 2.4 * (1 - ph) + 0.4, hsl(p, 70, 0.15 + 0.6 * (1 - ph))); } }); },
    grave_ash(a, g, p) { for (let k = 0; k < 6; k++) { const b = V3(0.4 + 0.09 * k, a + (k % 2 ? 0.07 : -0.07), 0); seg(b, add(b, [0, 0.06, 0]), "rgba(160,160,170,.7)", 4); }
      for (let k = 0; k < 30; k++) { const ph = (t * 0.06 + rnd(k)) % 1; dot(V3(0.35 + 0.55 * rnd(k + 3), a + (rnd(k + 6) - 0.5) * 0.24, 0.3 - ph * 0.95), 1.3, `rgba(190,190,200,${0.6 * (1 - Math.abs(ph - 0.5) * 2)})`); } },
    war_banners(a, g, p) { for (let k = 0; k < 5; k++) { const b = V3(0.42 + 0.11 * k, a + (k % 2 ? 0.08 : -0.08), 0), top = add(b, [0, 0.26, 0]); seg(b, top, "rgba(150,120,100,.8)", 1.6);
      const w = Math.sin(t * 3 + k) * 0.02; path([top, add(top, [0.05, w - 0.02, 0.03]), add(top, [0, -0.06, 0])], null, 0, hslp(p, 0.5, 0.8));
      if ((t * 1.2 + k * 0.7) % 3 < 0.15) { const c = add(b, [0, 0.12, 0]); seg(add(c, [-0.04, -0.04, 0]), add(c, [0.04, 0.04, 0]), "#fff", 2); seg(add(c, [-0.04, 0.04, 0]), add(c, [0.04, -0.04, 0]), "#ff6a4a", 2); } } },
    heartbeat(a, g, p) { for (let k = 0; k < 3; k++) { const c = V3(0.45 + 0.17 * k, a, 0.01); for (let j = 0; j < 2; j++) { const ph = (t * 0.9 + k * 0.3 + j * 0.5) % 1; ring3(c, 0.02 + ph * 0.15, `rgba(255,110,140,${(1 - ph) * 0.7})`, 1.4); } } },
    stone_pillars(a, g, p) { g.forEach(c => { const b = [c.v[0], 0, c.v[2]]; seg(b, c.v, "rgba(150,140,125,.75)", 6); for (let h = 0.06; h < c.y; h += 0.07) seg(add([c.v[0], h, c.v[2]], [-0.012, 0, 0]), add([c.v[0], h, c.v[2]], [0.012, 0, 0]), "rgba(40,35,30,.7)", 1); }); },
    long_roads(a, g, p) { for (let k = -1; k <= 1; k++) { const an = a + k * 4 * DEG; seg(V3(0.5, an, 0.005), V3(1.55, an, 0.005), "rgba(220,200,150,.35)", 2);
      for (let j = 0; j < 3; j++) { const ph = (t * 0.05 + j / 3 + k * 0.2) % 1; dot(V3(0.5 + ph * 1.05, an, 0.02), 2, `rgba(255,240,200,${1 - ph})`); } } },
    turning_gears(a, g, p) { for (let k = 0; k < 3; k++) { const c = V3(0.5 + 0.15 * k, a + (k - 1) * 0.06, 0.12 + 0.12 * k), rr = 0.06 + 0.02 * k; ring3(c, rr, hslp(p, 0.6, 0.7), 2);
      for (let j = 0; j < 8; j++) { const an = (j / 8) * TAU + t * (k % 2 ? 0.8 : -0.8); dot(add(c, [Math.cos(an) * rr, 0, Math.sin(an) * rr]), 2, hslp(p, 0.75, 0.9)); } seg([c[0], 0, c[2]], c, "rgba(140,150,170,.5)", 1.5); } },
    chain_of_reason(a, g, p) { for (let i = 1; i < g.length; i++) seg(g[i - 1].v, g[i].v, "rgba(180,210,255,.35)", 1);
      if (g.length > 1) { const f = (t * 0.4) % (g.length - 1), i = f | 0, k = f - i, A = g[i].v, B = g[i + 1].v; dot(add(A, [B[0] - A[0], B[1] - A[1], B[2] - A[2]], k), 3, "#eaf2ff"); } },
    flame_column(a, g, p) { const b = V3(0.62, a, 0); seg(b, add(b, [0, 1.05, 0]), "rgba(255,150,40,.10)", 26);
      for (let k = 0; k < 34; k++) { const ph = (t * 0.25 + rnd(k)) % 1; dot(add(b, [Math.sin(t * 2 + k) * 0.04 * (1 - ph) + (rnd(k + 5) - 0.5) * 0.08, ph * 1.05, (rnd(k + 9) - 0.5) * 0.08]), 2.2 * (1 - ph) + 0.6, `rgba(255,${(150 + 90 * ph) | 0},60,${1 - ph})`); } },
    light_shaft(a, g, p) { const b = V3(0.6, a, 0); seg(b, add(b, [0, 1.15, 0]), "rgba(240,248,255,.10)", 22); seg(b, add(b, [0, 1.15, 0]), `rgba(255,255,255,${0.5 + 0.15 * Math.sin(t * 2)})`, 1.5); },
    halos(a, g, p) { g.forEach((c, i) => { if (c.tier < 2) return; const rr = 0.045; ring3(add(c.v, [0, 0.035, 0]), rr, "rgba(255,236,170,.55)", 1.4);
      for (let j = 0; j < 3; j++) { const an = t * 1.2 + (j / 3) * TAU + i; dot(add(c.v, [Math.cos(an) * rr, 0.035, Math.sin(an) * rr]), 1.5, "#fff7dc"); } });
      for (let k = 0; k < 12; k++) { const ph = (t * 0.05 + rnd(k)) % 1; dot(V3(0.4 + 0.5 * rnd(k + 2) + Math.sin(t + k) * 0.03, a + (rnd(k + 4) - 0.5) * 0.25, 1.25 - ph * 1.2), 1.6, `rgba(255,255,255,${0.7 * (1 - ph)})`); } },
    grid(a, g, p) { for (let k = 1; k <= 5; k++) { const vs = []; for (let j = 0; j <= 8; j++) vs.push(V3(0.3 + 0.12 * k, a + (j / 8 - 0.5) * 14 * DEG, 0.04 + 0.08 * k - 0.06)); path(vs, hslp(p, 0.7, 0.4), 1); }
      for (let j = 0; j <= 4; j++) { const an = a + (j / 4 - 0.5) * 14 * DEG; seg(V3(0.25, an, 0.003), V3(0.98, an, 0.003), hslp(p, 0.6, 0.25), 1); } },
    new_making(a, g, p) { g.forEach((c, i) => { for (let j = 0; j < 3; j++) { const ph = (t * 0.3 + rnd(i * 4 + j)) % 1, d = [rnd(i + j) - 0.5, rnd(i + j + 5) - 0.2, rnd(i + j + 8) - 0.5];
      const q = P(add(c.v, d, (1 - ph) * 0.3)), z = (2 + 2 * ph) * q.s * SC; cx.fillStyle = `rgba(120,255,210,${ph * 0.8})`; cx.fillRect(q.x - z / 2, q.y - z / 2, z, z); } }); },
    trees(a, g, p) { g.forEach((c, i) => { const b = [c.v[0], 0, c.v[2]]; seg(b, c.v, "rgba(120,85,50,.85)", 3); seg(b, add(b, [0.03, -0.07, 0.02]), "rgba(120,85,50,.5)", 1.5);
      for (let j = 0; j < 3; j++) { const sw = Math.sin(t * 1.1 + i + j) * 0.01; dot(add(c.v, [(j - 1) * 0.025 + sw, 0.02 + (j % 2) * 0.015, sw]), 7, `rgba(${60 + j * 20},${140 + j * 15},70,.45)`); } }); },
    still_pool(a, g, p) { const c = V3(0.62, a, 0.006); ring3(c, 0.24, null, 0, "rgba(40,80,140,.45)", 36); for (let j = 0; j < 3; j++) { const ph = (t * 0.12 + j / 3) % 1; ring3(c, 0.03 + ph * 0.2, `rgba(180,210,255,${(1 - ph) * 0.4})`, 1, null, 36); } },
    rising_thoughts(a, g, p) { for (let k = 0; k < 12; k++) { const ph = (t * 0.08 + rnd(k)) % 1, c = V3(0.4 + 0.5 * rnd(k + 1), a + (rnd(k + 2) - 0.5) * 0.24, 0.12 + ph * 0.8); ring3(c, 0.008 + 0.03 * ph, `rgba(220,210,255,${ph < 0.95 ? 0.55 * (1 - ph * 0.5) : 0})`, 1, null, 14); } },
    turning_figures(a, g, p) { for (let k = 0; k < 4; k++) { const c = V3(0.42 + 0.15 * k, a + (k % 2 ? 0.06 : -0.06), 0.32 + 0.12 * k), s = 0.05, ang = t * 0.5 + k, C = [];
      for (let j = 0; j < 8; j++) { const x = (j & 1 ? 1 : -1) * s, y = (j & 2 ? 1 : -1) * s, z = (j & 4 ? 1 : -1) * s; C.push(add(c, [x * Math.cos(ang) - z * Math.sin(ang), y, x * Math.sin(ang) + z * Math.cos(ang)])); }
      [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(([i, j]) => seg(C[i], C[j], hslp(p, 0.7, 0.55), 1)); } },
    clock_face(a, g, p) { const c = V3(0.62, a, 0.01); ring3(c, 0.28, hslp(p, 0.6, 0.5), 1.5, null, 40); for (let j = 0; j < 12; j++) { const an = (j / 12) * TAU; seg(add(c, [Math.cos(an) * 0.25, 0, Math.sin(an) * 0.25]), add(c, [Math.cos(an) * 0.28, 0, Math.sin(an) * 0.28]), hslp(p, 0.7, 0.7), 1.5); }
      const an = t * 0.4; seg(c, add(c, [Math.cos(an) * 0.22, 0, Math.sin(an) * 0.22]), hslp(p, 0.8, 0.95), 2.5); seg(c, add(c, [Math.cos(an / 12) * 0.14, 0, Math.sin(an / 12) * 0.14]), hslp(p, 0.8, 0.95), 3); },
    aurora(a, g, p) { for (let j = 0; j < 16; j++) { const an = a + (j / 15 - 0.5) * 18 * DEG, al = 0.18 + 0.14 * Math.sin(t * 0.8 + j * 0.7); seg(V3(0.75, an, 0.95), V3(0.75, an, 1.3), `rgba(${120 + j * 6},255,${200 - j * 4},${al})`, 5); }
      for (let k = 0; k < 14; k++) { const ph = (t * 0.07 + rnd(k)) % 1; dot(V3(0.4 + 0.5 * rnd(k + 3) + Math.sin(t + k) * 0.04, a + (rnd(k + 8) - 0.5) * 0.25, ph * 1.1), 2, `rgba(200,255,240,${0.6 * (1 - ph)})`); } },
    falling_tears(a, g, p) { dot(V3(0.55, a, -0.35), 30, "rgba(90,120,180,.12)"); for (let k = 0; k < 34; k++) { const ph = (t * 0.35 + rnd(k)) % 1, b = V3(0.35 + 0.55 * rnd(k + 2), a + (rnd(k + 5) - 0.5) * 0.24, 0.45 - ph * 0.85); seg(b, add(b, [0, -0.04, 0]), `rgba(160,190,230,${0.5 * (1 - ph * 0.6)})`, 1); } },
  };

  // ── A CRAFT IN USE (§27.4, first pass), by its family. `k` runs 0 → 1 and loops; reduced motion holds it at its fullest. ──
  const big = () => Math.max(1, Math.sqrt(V.zoom));   // §7: small effects get room as the view comes in
  const USE = {
    HARM(c, col, k) { const tg = add(c.v, [0.25 * Math.cos(c.ang + 1.2), 0.05, 0.25 * Math.sin(c.ang + 1.2)]); dot(tg, 5, "rgba(200,200,210,.6)");
      const f = Math.min(1, k * 2.2), h = add(c.v, [tg[0] - c.v[0], tg[1] - c.v[1], tg[2] - c.v[2]], f); seg(c.v, h, col(0.9), 2.5 * big()); dot(h, 4 * big(), col(1));
      if (k > 0.45) { const b = (k - 0.45) / 0.55; dot(tg, (4 + b * 22) * big(), col(0.6 * (1 - b))); for (let j = 0; j < 8; j++) { const an = (j / 8) * TAU; dot(add(tg, [Math.cos(an) * b * 0.12, Math.sin(an) * b * 0.08, Math.sin(an) * b * 0.06]), 2, col(1 - b)); } } },
    PROTECT(c, col, k) { const r = 0.09 * big() * Math.min(1, k * 3); for (let j = 0; j < 5; j++) { const y = Math.sin((j / 5) * Math.PI / 2) * r; ring3(add(c.v, [0, y, 0]), Math.cos((j / 5) * Math.PI / 2) * r, col(0.55 - 0.08 * j), 1.6); }
      if (k > 0.5) { const b = (k - 0.5) * 2; dot(add(c.v, [Math.cos(c.ang + 1) * 0.25 * (1 - b), 0.02, Math.sin(c.ang + 1) * 0.25 * (1 - b)]), 3, "rgba(255,90,70,.9)"); if (b > 0.8) dot(c.v, r * 120, col(0.25)); } },
    RESTORE(c, col, k) { for (let j = 0; j < 14; j++) { const ph = (k + j / 14) % 1, an = j * 0.9 + ph * 7; dot(add(c.v, [Math.cos(an) * 0.06 * big(), -0.06 + ph * 0.2, Math.sin(an) * 0.06 * big()]), 2.2, col(1 - ph)); } },
    MOVE(c, col, k) { const arc = kk => { const b = Math.sin(Math.max(0, kk) * Math.PI); return add(c.v, [Math.cos(c.ang + 1.6) * 0.2 * b, 0.06 * b, Math.sin(c.ang + 1.6) * 0.2 * b]); };
      for (let j = 1; j < 6; j++) dot(arc(k - j * 0.03), 4 - j * 0.5, col(0.5 - j * 0.08)); dot(arc(k), 5 * big(), col(1)); },
    KNOW(c, col, k) { for (let j = 0; j < 3; j++) { const ph = (k + j / 3) % 1; ring3(c.v, (0.02 + ph * 0.3) * big(), col((1 - ph) * 0.7), 1.4, null, 36); }
      const q = P(c.v); cx.strokeStyle = col(0.9); cx.lineWidth = 1.5; cx.beginPath(); cx.ellipse(q.x, q.y - 14, 9, 5, 0, 0, TAU); cx.stroke(); cx.fillStyle = col(1); cx.beginPath(); cx.arc(q.x, q.y - 14, 2.5, 0, TAU); cx.fill(); },
    INFLUENCE(c, col, k) { const tg = add(c.v, [0.2 * Math.cos(c.ang - 1.3), 0, 0.2 * Math.sin(c.ang - 1.3)]); seg(tg, add(tg, [0, 0.06, 0]), "rgba(220,220,230,.7)", 2); dot(add(tg, [0, 0.075, 0]), 3, "rgba(220,220,230,.8)");
      for (let j = 0; j < 4; j++) { const ph = (k * 1.5 + j / 4) % 1; dot(add(c.v, [(tg[0] - c.v[0]) * ph, (tg[1] + 0.05 - c.v[1]) * ph + Math.sin(ph * 9) * 0.02, (tg[2] - c.v[2]) * ph]), 3, col(1 - ph)); }
      if (k > 0.6) ring3(add(tg, [0, 0.075, 0]), 0.03, col(0.8), 1.2); },
    SHAPE(c, col, k) { for (let j = 0; j < 6; j++) { const an = (j / 6) * TAU + k * 2, r = 0.07 * big() * (1 - Math.sin(k * Math.PI) * 0.6), q = P(add(c.v, [Math.cos(an) * r, Math.sin(an * 2) * 0.02, Math.sin(an) * r])), z = 5 * q.s * SC; cx.fillStyle = col(0.8); cx.fillRect(q.x - z / 2, q.y - z / 2, z, z); } },
    SUSTAIN(c, col, k) { dot(c.v, (18 + 6 * Math.sin(k * TAU)) * big(), col(0.25)); ring3(c.v, (0.05 + 0.01 * Math.sin(k * TAU)) * big(), col(0.6), 1.2); },
  };

  function drawNode(o) {
    const c = o.n; let a = o.ok ? o.fade : 0.1; if (motifOf(c.pos) === "coming_apart" && !reduced) a *= 0.5 + 0.5 * Math.abs(Math.sin(t * 0.7 + c.i));
    const base = (1.6 + c.tier * 0.7) * o.s * SC * Math.sqrt(V.zoom), hue = hueOf(c.kind === "pole" ? c.pos : -1, n);
    if (c.lens === "mine") { cx.fillStyle = `rgba(242,196,107,${a * 0.25})`; cx.beginPath(); cx.arc(o.x, o.y, base * 3, 0, TAU); cx.fill(); cx.fillStyle = `rgba(255,214,130,${a})`; }
    else if (c.lens === "now") cx.fillStyle = `hsla(${hue},70%,84%,${a})`;
    else if (c.lens === "later") cx.fillStyle = `hsla(${hue},25%,42%,${a * 0.7})`;
    else cx.fillStyle = `hsla(${hue},55%,66%,${a * 0.9})`;
    cx.beginPath(); cx.arc(o.x, o.y, base, 0, TAU); cx.fill();
    if (c === sel || c === hover) { cx.strokeStyle = "#fff"; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(o.x, o.y, base + 4, 0, TAU); cx.stroke(); }
  }
  function wedge(p, fill) { const a0 = ((p - 0.5) / n) * TAU, vs = [[0, 0, 0]]; for (let j = 0; j <= 6; j++) vs.push(V3(1, a0 + (j / 6) * TAU / n, 0)); vs.push([0, 0, 0]); path(vs, null, 0, fill); }
  function convex(pts) { pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
    for (const p of pts) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1)); }
  // §7: what stands between the eye and the focus is faded, so a pillar or a tree can't bury it
  const focusZ = () => (sel ? P(sel.v).z : focusPos != null ? P(V3(0.6, seatAngle(focusPos, n), 0)).z : null);
  const fadeFor = (z, fz) => (fz == null || z <= fz + 0.25 ? 1 : Math.max(0.18, 1 - (z - fz - 0.25) * 2.2));

  function draw() {
    const base = Math.min(W * (W < 520 ? 0.34 : 0.42), H * 0.36);   // narrow screens leave room for the names at the rim
    R = base * V.zoom; SC = Math.sqrt(base / 300) * Math.sqrt(V.zoom); CX = W / 2; CY = H * 0.5 + V.fy * R;
    if (V.fp && V.fb > 0.001) { const q = P(V.fp); CX += (W / 2 - q.x) * V.fb; CY += (H * 0.56 - q.y) * V.fb; }   // hold the focus in the middle
    cx.clearRect(0, 0, W, H);
    // ⛑ a star passing behind the eye (z → 4, where the perspective divides by nothing) would be drawn as a disc across the screen
    for (const s of STARS) { const q = P(s); if (q.z > -5 && q.z < 2.5) dot(s, 0.6 + s[3], `rgba(255,255,255,${0.25 + 0.5 * s[3] * (0.6 + 0.4 * Math.sin(t * 0.8 + s[3] * 40))})`); }
    const hull = []; for (let i = 0; i <= 8; i++) { const y = (-i / 8) * 1.08, rr = domeR(y); for (let j = 0; j < 24; j++) { const q = P(V3(rr, (j / 24) * TAU, y)); hull.push([q.x, q.y]); } }
    const H2 = convex(hull); cx.beginPath(); H2.forEach((p, i) => (i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1]))); cx.closePath();
    const gr = cx.createLinearGradient(0, CY - R * 0.1, 0, CY + R * 1.1); gr.addColorStop(0, "rgba(70,52,40,.92)"); gr.addColorStop(1, "rgba(18,12,10,.95)"); cx.fillStyle = gr; cx.fill();
    for (let i = 1; i < 6; i++) ring3([0, -i * 0.17, 0], domeR(-i * 0.17), "rgba(0,0,0,.25)", 1, null, 40);
    const order = [...Array(n).keys()].sort((a, b) => P(V3(0.6, seatAngle(a, n), 0)).z - P(V3(0.6, seatAngle(b, n), 0)).z), fz = focusZ();
    proj = N.map(c => { const q = P(c.v); return { n: c, x: q.x, y: q.y, z: q.z, s: q.s, ok: pass(c), fade: fadeFor(q.z, fz) }; });
    const byP = new Map(); for (const o of proj) { const k = o.n.kind === "pole" ? o.n.pos : -1; if (!byP.has(k)) byP.set(k, []); byP.get(k).push(o); }
    const layer = p => {
      const z = P(V3(0.6, seatAngle(p, n), 0)).z;
      // §7: a corner under the ground is seen through the rock only on the near half, and faded as it turns away
      if (UNDER.has(p)) { const al = Math.max(0, Math.min(1, 0.15 + (z + 0.05) * 1.6)); if (al <= 0.02 && !(sel && sel.pos === p)) return; cx.globalAlpha = al; }
      else cx.globalAlpha = Math.min(1, fadeFor(z, fz) + 0.15);
      const m = M[motifOf(p)]; if (m) m(seatAngle(p, n), byPos.get(p) || [], p);
      cx.globalAlpha = 1; (byP.get(p) || []).sort((a, b) => a.z - b.z).forEach(o => { if (UNDER.has(p)) { const al = Math.max(0.0, Math.min(1, 0.15 + (z + 0.05) * 1.6)); if (al <= 0.02 && o.n !== sel) return; o.fade *= Math.max(0.25, al); } drawNode(o); });
    };
    order.filter(p => UNDER.has(p)).forEach(layer);
    for (let p = 0; p < n; p++) wedge(p, UNDER.has(p) ? hsl(p, 18, 0.9, 35) : `hsla(${hueOf(p, n)},38%,${motifOf(p) === "flame_column" || motifOf(p) === "light_shaft" || motifOf(p) === "halos" || motifOf(p) === "grid" ? 34 : 26}%,.93)`);
    ring3([0, 0, 0], 1, "rgba(255,240,210,.25)", 1.2, null, 72);
    dot([0, 0.03, 0], 14 + 3 * Math.sin(t * 2), "rgba(255,150,60,.18)"); dot([0, 0.03, 0], 5, "rgba(255,190,110,.8)");
    for (let k = 0; k < 8; k++) { const ph = (t * 0.4 + rnd(k)) % 1; dot([Math.sin(k + t) * 0.02, 0.03 + ph * 0.18, Math.cos(k) * 0.02], 1.6, `rgba(255,200,120,${1 - ph})`); }
    [...(byP.get(-1) || [])].sort((a, b) => a.z - b.z).forEach(drawNode);
    order.filter(p => !UNDER.has(p)).forEach(layer);
    if (sel) { const k = reduced ? 0.72 : ((t - selT) * 0.55) % 1, hue = hueOf(sel.kind === "pole" ? sel.pos : -1, n), col = al => `hsla(${hue},90%,72%,${al})`; (USE[sel.inUse?.family] || USE.SUSTAIN)(sel, col, k); }
    // the rim: tradition and domain names. ⛔ CCODE-856 (the one list §1.10, Aevi's F272): at 390 px they piled up in one heap at the left and the outermost were cut
    // by the frame. Now §7's rule for the crafts holds for them too: the corner in focus and the chosen domain first, then front to back, each only where it has
    // room, and each kept inside the frame.
    cx.textAlign = "center"; rimBoxes = []; const rimTaken = [], seatsNow = [], hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
    for (let p = 0; p < n; p++) { const q = P(V3(1.13, seatAngle(p, n), 0.02)); if (q.z >= -0.1) seatsNow.push([p, q]); }
    seatsNow.sort((a, b) => (b[0] === focusPos) - (a[0] === focusPos) || (seats[b[0]]?.domain === filt.dom) - (seats[a[0]]?.domain === filt.dom) || b[1].z - a[1].z);
    for (const [p, q] of seatsNow) { const al = Math.min(1, (q.z + 0.1) * 1.6), s = seats[p] || {}, nf = Math.round(11.5 * q.s * SC * 1.05), df = Math.round(14 * q.s * SC * 1.05), dy = 15 * q.s * SC;
      cx.font = `500 ${nf}px Inter, system-ui, sans-serif`; const nw = cx.measureText(s.name || "").width; cx.font = `600 ${df}px "Cormorant Garamond", Georgia, serif`; const dw = cx.measureText(s.domain || "").width;
      const hw = Math.max(nw, dw) / 2 + 4, x = Math.max(hw + 4, Math.min(W - hw - 4, q.x)), bx = [x - hw, q.y - nf, x + hw, q.y + dy + 4];
      if (rimTaken.some(b => hit(b, bx))) continue; rimTaken.push(bx);
      cx.font = `500 ${nf}px Inter, system-ui, sans-serif`; cx.lineWidth = 3; cx.strokeStyle = "rgba(6,9,20,.7)"; cx.strokeText(s.name || "", x, q.y); cx.fillStyle = hsl(p, 78, al * 0.95); cx.fillText(s.name || "", x, q.y);
      if (q.z > 0) { const tw = Math.max(28, hw + 2); rimBoxes.push([x - tw, q.y - 14 * q.s * SC, x + tw, q.y + 18 * q.s * SC, p]); }   // a tap on a near name flies to its corner
      cx.font = `600 ${df}px "Cormorant Garamond", Georgia, serif`; cx.fillStyle = `rgba(236,228,210,${al * (filt.dom === s.domain ? 0.95 : 0.5)})`; cx.fillText(s.domain || "", x, q.y + dy); }
    // craft names: front first, each only where it has room (§7), and none drawn over a name at the rim (F272)
    cx.textAlign = "left"; const showAll = filt.q || (visible && visible.size <= 60) || focusPos != null, boxes = [...rimTaken], want = [];
    for (const o of proj) { const c = o.n; if (!o.ok || o.fade < 0.5) continue; const pr = c === sel ? 4 : c === hover ? 3 : c.lens === "mine" ? 2 : (showAll && (focusPos == null || c.pos === focusPos) ? 1 : (V.zoom > 1.9 && o.z > 0.3 ? 0 : -1)); if (pr >= 0) want.push([pr, o]); }
    want.sort((a, b) => b[0] - a[0] || b[1].z - a[1].z);
    for (const [pr, o] of want) { const c = o.n, fs = Math.round((c === sel ? 13 : 11.5) * o.s * SC * 1.1); cx.font = `${c === sel ? 600 : 500} ${fs}px Inter, system-ui, sans-serif`;
      const w = cx.measureText(c.name).width, tx = o.x + 7 * o.s, ty = o.y + 4, bx = [tx - 2, ty - fs, tx + w + 2, ty + 4];
      if (pr < 4 && boxes.some(b => bx[0] < b[2] && bx[2] > b[0] && bx[1] < b[3] && bx[3] > b[1])) continue; boxes.push(bx);
      cx.lineWidth = 3; cx.strokeStyle = "rgba(6,9,20,.85)"; cx.strokeText(c.name, tx, ty); cx.fillStyle = c.lens === "mine" ? "#f7d892" : "rgba(236,228,210,.92)"; cx.fillText(c.name, tx, ty); }
  }

  let last = performance.now(), drag = null;
  const wrap = (to) => { while (to - V.yaw > Math.PI) to -= TAU; while (V.yaw - to > Math.PI) to += TAU; return to; };
  function tick(now) {
    if (!alive) return; if (!canvas.isConnected) { raf = 0; return; }   // off the page: stop until it is put back
    const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!reduced) t += dt;
    if (!lowRes && slowN < 90) { slowN++; slowT += dt; if (slowN === 90 && slowT / 90 > 0.021 && (window.devicePixelRatio || 1) > 1) { lowRes = true; size(); } }
    if (V.spin && !drag) V.yaw += dt * 0.05; V.fy += (V.fyT - V.fy) * (reduced ? 1 : 0.08); V.fb += (V.fbT - V.fb) * (reduced ? 1 : 0.08);
    if (V.fbT === 0 && V.fb < 0.002) V.fp = null;
    if (V.ty !== null) { const k = reduced ? 1 : 0.1; V.yaw += (V.ty - V.yaw) * k; V.pitch += (V.tp - V.pitch) * k; if (V.tz != null) V.zoom += (V.tz - V.zoom) * k; if (Math.abs(V.ty - V.yaw) < 0.002 && Math.abs(V.tp - V.pitch) < 0.002) V.ty = V.tp = V.tz = null; }
    draw(); raf = requestAnimationFrame(tick);
  }
  // ── turning, zooming, picking ──
  const ptrs = new Map(); let pinch0 = null, moved = 0;
  const nearest = (x, y) => { let best = null, bd = 22 * 22; for (const o of proj) { if (!o.ok) continue; const d = (o.x - x) ** 2 + (o.y - y) ** 2; if (d < bd || (d < bd * 1.5 && best && o.z > best.z + 0.3)) { bd = d; best = o; } } return best && best.n; };
  const local = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const onDown = e => { try { canvas.setPointerCapture?.(e.pointerId); } catch { /* a pointer the browser no longer holds */ } ptrs.set(e.pointerId, local(e)); V.spin = false; V.ty = null; moved = 0;
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: V.zoom }; } else drag = { x: e.clientX, y: e.clientY }; canvas.classList.add("drag"); };
  const onMove = e => {
    if (!ptrs.has(e.pointerId)) { if (e.pointerType === "mouse") { const [x, y] = local(e); hover = nearest(x, y); canvas.style.cursor = hover ? "pointer" : ""; } return; }
    ptrs.set(e.pointerId, local(e));
    if (ptrs.size === 2 && pinch0) { const [a, b] = [...ptrs.values()]; V.zoom = Math.max(0.6, Math.min(4, pinch0.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch0.d)); moved = 99; return; }
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; moved += Math.abs(dx) + Math.abs(dy); const k = 1.6 / (R || 300); V.yaw -= dx * k; V.pitch = Math.max(0.04, Math.min(1.25, V.pitch + dy * k)); drag = { x: e.clientX, y: e.clientY }; }
  };
  const onUp = e => { if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = null;
    if (ptrs.size === 0) { canvas.classList.remove("drag"); if (drag && moved < 6) { const [x, y] = local(e), c = nearest(x, y);
      if (c) { focusNode(c); onPick(c); }
      else { const rim = rimBoxes.find(b => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]);
        if (rim) { const had = sel; focusNode(null); if (had) onPick(null); focusSeat(rim[4]); onSeat(rim[4]); }
        else if (sel) { focusNode(null); onPick(null); }           // a tap on open ground lets the craft go,
        else if (focusPos != null) focusSeat(null); } }             // and then steps back out to the whole island
      drag = null; } };
  const onWheel = e => { e.preventDefault(); V.spin = false; V.zoom = Math.max(0.6, Math.min(4, V.zoom * Math.exp(-e.deltaY * 0.0015))); };
  canvas.addEventListener("pointerdown", onDown); canvas.addEventListener("pointermove", onMove); canvas.addEventListener("pointerup", onUp); canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  const onResize = () => size(); window.addEventListener("resize", onResize);

  /** Fly to a craft and frame it, sky crafts included; null lets it go. */
  function focusNode(c) {
    sel = c ? N.find(x => x.id === c.id) || null : null; selT = t;
    if (!sel) { V.fyT = 0.1; V.tz = null; if (focusPos == null) V.fbT = 0; return; }
    V.ty = wrap(Math.PI / 2 - sel.ang); V.tp = sel.y < 0 ? 0.1 : sel.y > 0.5 ? 0.22 : 0.34; V.tz = Math.max(V.zoom, 1.5); V.fyT = 0.1; V.spin = false;
    V.fp = sel.v; V.fbT = 1;
  }
  /** Fly to a tradition's corner (the region distance): its motif fills the view and its crafts are named. Null goes back to the world. */
  function focusSeat(pos) {
    focusPos = pos == null || pos < 0 ? null : pos;
    if (focusPos == null) { V.ty = wrap(V.yaw); V.tp = 0.34; V.tz = 1; V.fyT = 0.1; if (!sel) V.fbT = 0; return; }
    // frame the corner at its middle tier, so a pit under the rock or a column in the sky is in the picture, not just the rim above it
    const row = cfg?.traditions?.[ring[focusPos]] || {}, mid = (Number(row.base) || 0) + (Number(row.perTier) || 0) * 3;
    V.ty = wrap(Math.PI / 2 - seatAngle(focusPos, n)); V.tp = UNDER.has(focusPos) ? 0.12 : 0.3; V.tz = 1.9; V.fyT = 0.1; V.spin = false;
    V.fp = V3(0.62, seatAngle(focusPos, n), mid); V.fbT = 1;
  }
  const wake = () => { if (alive && !raf && canvas.isConnected) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  size(); wake();
  return {
    /** What the app holds now: each craft's lens, the ids its filters leave shown, and the craft whose card is open (flown to if new). */
    update({ nodes: fresh = null, visible: vis = undefined, selectedId = undefined } = {}) {
      if (fresh) { const by = new Map(fresh.map(x => [x.id, x])); for (const c of N) { const f = by.get(c.id); if (f) { c.lens = f.lens; c.inUse = f.inUse; c.families = f.families; } } }
      if (vis !== undefined) visible = vis ? new Set(vis) : null;
      if (selectedId !== undefined && (selectedId || null) !== (sel?.id || null)) focusNode(selectedId ? { id: selectedId } : null);
      size(); wake();
    },
    setFilter(f = {}) { const said = String(f.q ?? filt.said ?? ""); filt = { ...filt, ...f, said, q: said.trim().toLowerCase() }; },   // `said`: as typed, for the box
    getFilter() { return { ...filt }; },
    matches() { return N.filter(pass); },
    seatOfDomain(dom) { return seats.findIndex(s => s?.domain === dom); },
    focusNode, focusSeat,
    resize() { size(); wake(); },
    destroy() { alive = false; cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); canvas.removeEventListener("pointerdown", onDown); canvas.removeEventListener("pointermove", onMove); canvas.removeEventListener("pointerup", onUp); canvas.removeEventListener("pointercancel", onUp); canvas.removeEventListener("wheel", onWheel); },
  };
}
