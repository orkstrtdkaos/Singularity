// scripts/world/open_ground.mjs — CCODE-833: THE OPEN GROUND, as a journey off the roads reads it. Derived from the world's own raster: one letter a cell, run
// lengths a row. `tests/world_roads_measure.mjs --write` writes `content/packs/core/world/open_ground.json`, and every push asks that the file IS this answer,
// for the reason `road_lengths.json` is filed: a journey priced from the globe's lazy asset would cost one thing before the map was opened and another after.
import { elevSmooth } from "../../engine/worldglobe.js";

const ROUGH = new Set(["forest", "broken_hills", "coast_karst", "badlands", "desert", "mountain_valley", "cavern"]);
const STEEP = new Set(["mountain", "scree", "volcanic", "deep_stone", "unexplored"]);
const BARE = new Set(["volcanic", "desert", "badlands", "scree", "deep_stone", "industrial_plain", "built_plain", "cavern", "unexplored"]);

/** The letters: p plain · r rough · s steep · m marsh (capital: nothing grows there) · a b c water one, two and three cells from land · ~ open water. Pure. */
export function openGroundOf(t) {
  const { w, h } = t, kind = new Array(w * h), land = new Uint8Array(w * h), RAD = Math.PI / 180;
  const lat = (y) => 90 - (y + 0.5) / h * 180, lon = (x) => -180 + (x + 0.5) / w * 360;
  const slope = new Float32Array(w * h), list = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, c0 = t.c0[i];
    if ((c0 & 3) === 0 || ((c0 >> 4) & 3) === 2) continue;   // the sea, and a lake
    land[i] = 1;
    const la = lat(y), lo = lon(x), dy = 360 / w, dx = dy / Math.max(0.2, Math.cos(la * RAD));
    const gx = (elevSmooth(t, lo + dx / 2, la) - elevSmooth(t, lo - dx / 2, la)), gy = (elevSmooth(t, lo, Math.min(89.9, la + dy / 2)) - elevSmooth(t, lo, Math.max(-89.9, la - dy / 2)));
    slope[i] = Math.hypot(gx, gy); list.push(slope[i]);
  }
  list.sort((a, b) => a - b);
  const q = (p) => list[Math.floor((list.length - 1) * p)] || 0, rough = q(0.8), steep = q(0.95);
  for (let i = 0; i < w * h; i++) if (land[i]) {
    const b = t.biomes[t.c1[i]] || "plain";
    const k = ((t.c0[i] >> 4) & 3) === 3 ? "m" : STEEP.has(b) || slope[i] > steep ? "s" : ROUGH.has(b) || slope[i] > rough ? "r" : "p";
    kind[i] = BARE.has(b) ? k.toUpperCase() : k;
  }
  // how far the water is from a shore: what somebody who knows boats will cross
  let edge = [];
  for (let i = 0; i < w * h; i++) if (land[i]) edge.push(i);
  const far = new Uint8Array(w * h);
  for (let d = 1; d <= 3; d++) {
    const next = [];
    for (const i of edge) { const y = Math.floor(i / w), x = i % w;
      for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const yy = y + ay; if (yy < 0 || yy >= h) continue; const j = yy * w + (x + ax + w) % w; if (!land[j] && !far[j]) { far[j] = d; next.push(j); } } }
    edge = next;
  }
  const rows = [];
  for (let y = 0; y < h; y++) {
    let s = "", run = 0, was = null;
    for (let x = 0; x <= w; x++) {
      const i = y * w + x, c = x === w ? null : land[i] ? kind[i] : far[i] ? String.fromCharCode(96 + far[i]) : "~";   // a b c: digits are the run lengths
      if (c === was) { run++; continue; }
      if (was !== null) s += (run > 1 ? run : "") + was;
      was = c; run = 1;
    }
    rows.push(s);
  }
  return { w, h, rows };
}
