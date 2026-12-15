// engine/energymap.js — CCODE-850 · THE ENERGY MAP (spec §27; Erik, 2026-12-14): where each craft's energy lives.
//
// ⛔ A CRAFT'S PLACE IS WORKED OUT, NEVER STORED AND NEVER SIMULATED. The wheel's rule: the same craft stands in the same spot for every player
// on every visit, because its place comes only from its tradition's seat on the ring, its tier, its rank in its tradition's list and the
// tradition's row in `energy_map.json`. Nothing here reads a character; the "Mine" lens is the wheel's own model laid over these places.
//
// ⚑ THE ISLAND. Radius 1 at the rim. A tradition's wedge is its ring seat, so an antipode stands across the island from its pole: Light up in
// the sky opposite the Dark under the rock. Height is `base + perTier × tier`: up for the sky and the floating, down for what is under.
// The crafts anybody can learn sit round the hearth at the centre, the precursor arts on a ring of old stones about it.
//
// Pure. No DOM. The drawing is engine/energymap_draw.js.

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
/** A fixed scatter in [0, 1) for an integer: the same on every machine. */
export const scatter = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
/** A tradition's hue round the ring, so neighbours shade into each other and an antipode is its opposite colour. */
export const hueOf = (pos, n = 24) => (pos >= 0 ? ((pos / n) * 360 + 200) % 360 : 38);
/** The radius of the island's underside at a depth (the rock is a squashed half-sphere); crafts under the ground stay inside it. */
export const domeR = y => Math.sqrt(Math.max(0, 1 - (y / 1.1) ** 2));
/** The angle of a ring seat. */
export const seatAngle = (pos, n = 24) => (pos / n) * TAU;

/** WHERE EVERYTHING STANDS. `crafts`: [{ id, name, tier (1–5), pos (ring seat, or -1), kind: "pole" | "folk" | "precursor" | "braid", from (a braid's two seats) }], in any order.
 *  `ring`: tradition ids by seat. `cfg`: energy_map.json. → the same list, each with { r, ang, y, layer } added, in a fresh object. Pure. */
export function placeCrafts(crafts = [], ring = [], cfg = {}) {
  const n = ring.length || 24, rows = cfg?.traditions || {}, out = crafts.map(c => ({ ...c }));
  const byPos = new Map();
  for (const c of out) if (c.kind === "pole" && c.pos >= 0) { if (!byPos.has(c.pos)) byPos.set(c.pos, []); byPos.get(c.pos).push(c); }
  for (const [pos, list] of byPos) {
    const row = rows[ring[pos]] || {}, base = num(row.base, 0.04), per = num(row.perTier, 0.05), a0 = seatAngle(pos, n);
    // ⚑ TIER, THEN NAME: the order is the catalogue's, so adding a craft moves only those after it in its own corner
    list.sort((a, b) => (a.tier - b.tier) || String(a.name).localeCompare(String(b.name)) || String(a.id).localeCompare(String(b.id)));
    list.forEach((c, i) => {
      let r = 0.36 + 0.56 * ((i * 0.618 + 0.1) % 1);
      const ang = a0 + ((i % 3) - 1) * 4.2 * DEG + (scatter(i + pos * 31) - 0.5) * 3 * DEG;
      const y = base + per * c.tier + (i % 2 ? 0.015 : -0.015);
      if (row.motif === "long_roads") r = 0.6 + 0.16 * c.tier + (i % 2) * 0.05;   // the roads run out to the rim
      if (y < 0) r = Math.min(r, 0.9 * domeR(y));
      Object.assign(c, { r, ang, y, layer: row.layer || (y < 0 ? "under" : "surface") });
    });
  }
  const folk = out.filter(c => c.kind === "folk").sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const pre = out.filter(c => c.kind === "precursor").sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const h = cfg?.hearth || {}, p = cfg?.precursor || {};
  folk.forEach((c, i) => Object.assign(c, { r: num(h.r, 0.1), ang: (i / Math.max(1, folk.length)) * TAU, y: num(h.y, 0.04), layer: "hearth" }));
  pre.forEach((c, i) => Object.assign(c, { r: num(p.r, 0.21), ang: ((i + 0.5) / Math.max(1, pre.length)) * TAU, y: num(p.y, 0.02), layer: "precursor" }));
  // a braid stands between its two traditions, nearer the hearth the further apart they are; an antipodal braid sits by the fire
  const b = cfg?.braid || {}, braids = out.filter(c => c.kind === "braid").sort((x, y) => String(x.id).localeCompare(String(y.id)));
  braids.forEach((c, i) => {
    const [pa, pb] = (c.from || []).map(Number).filter(p => p >= 0);
    if (pa == null) return;
    let ang = seatAngle(pa, n), r = num(b.r, 0.42);
    if (pb != null) { let d = ((pb - pa) % n + n) % n; if (d > n / 2) d -= n; ang = seatAngle(pa + d / 2, n); r = 0.2 + 0.55 * (1 - Math.abs(d) / (n / 2)); }
    Object.assign(c, { r, ang: ang + ((i % 3) - 1) * 2 * DEG, y: num(b.y, 0.08), layer: "braid" });
  });
  for (const c of out) if (c.r == null) Object.assign(c, { r: 0.1, ang: 0, y: 0.04, layer: "hearth" });   // a craft with nowhere else to be is at the hearth
  return out;
}

/** The point in space: x across, y up, z deep. */
export const at = c => [c.r * Math.cos(c.ang), c.y, c.r * Math.sin(c.ang)];

/** A CRAFT IN USE (§27.4, first pass): the first family in `cfg.inUse.order` its families fall in, with the word for it. Pure. */
export function inUseOf(families = [], cfg = {}) {
  const order = cfg?.inUse?.order || ["HARM", "PROTECT", "RESTORE", "MOVE", "INFLUENCE", "KNOW", "SHAPE", "SUSTAIN"], has = new Set((families || []).map(f => String(f).toUpperCase()));
  const fam = order.find(f => has.has(f)) || "SUSTAIN";
  return { family: fam, says: cfg?.inUse?.says?.[fam] || "holds steady" };
}

/** Which ring seats are under the ground: their corners are drawn first, and faded when they are on the far side. Pure. */
export const underSeats = (ring = [], cfg = {}) => new Set(ring.map((t, i) => (cfg?.traditions?.[t]?.layer === "under" ? i : -1)).filter(i => i >= 0));

/** THE LENS (§27.5): what a node is for the character open, from the wheel's own model (`buildWheelModel`), whose `reachable` is the real
 *  learn gate. "mine" (owned), "now" (could learn now), "later". With no character, every node is "world". Pure. */
export function lensOf(node, wheel = null) {
  if (!wheel) return "world";
  const w = wheel.get(node.id); if (!w) return "later";
  return w.owned ? "mine" : w.reachable ? "now" : "later";
}
