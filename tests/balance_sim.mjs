// balance_sim.mjs — the headless balance harness (owed since SNG-078; required before SNG-090's
// substrate curves are trusted). Two jobs:
//   (1) SNG-090 — validate the substrate BAND curves against the design anchors (a real pass/fail
//       gate: the numbers are tuned HERE, never eyeballed in the engine), and print the factor table.
//   (2) SNG-078 — report the success-chance ceiling by attribute × difficulty so the level-5
//       flattening is visible (a report, not yet a gate — Erik's balance call is pending).
//   (3) CCODE-877, Erik's Ruling 5 — the people-growth trend: who serves, how high, and from what
//       (a report, never a gate: "we need to keep an eye on the trend to keep some sort of balance").
//
// Run: node tests/balance_sim.mjs   (exit 1 if a substrate anchor drifts)

import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { substrateVerdict, SUBSTRATE_TUNING } from "../engine/substrate.js";
import { successChance } from "../engine/resolve.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const rj = rel => JSON.parse(readFileSync(join(root, rel), "utf8"));
const substrate = rj("content/packs/core/rules/the_substrate.json");
const rules = rj("content/packs/core/rules/resolution.json");
const D = substrate.substrateDensity;

let failures = 0;
const ok = m => console.log("ok    " + m);
const fail = m => { console.log("FAIL  " + m); failures++; };
const near = (v, lo, hi, label) => (v >= lo && v <= hi) ? ok(`${label}: ${v}% (in ${lo}–${hi})`) : fail(`${label}: ${v}% — expected ${lo}–${hi}`);

const pct = (tradition, region, carried = 0) =>
  substrateVerdict({ tradition, density: D[region], carried, data: substrate }).percent;

// ---------- (1) SNG-090 substrate anchors ----------
console.log("\n=== SNG-090 substrate — design anchors ===");
near(pct("seraphic", "the_quickwood"), 5, 20, "Seraph in the Quickwood (starved, near-off)");
near(pct("rootkin", "the_gearlands"), 60, 78, "Rootkin in the Gearlands (crowded, impaired not off)");
near(pct("rootkin", "the_quickwood"), 100, 125, "Rootkin in the Quickwood (tuned to thin ground — full, or the empowered core up to its 125% peak since v1.9.449)");
near(pct("seraphic", "the_lattice_cities"), 100, 125, "Seraph in the Lattice-Cities (at home — full, or the empowered core up to its 125% peak since v1.9.449)");
near(pct("mason", "the_given_land"), 100, 125, "Mason in the Given Land (at home — full, or the empowered core up to its 125% peak since v1.9.449)");

console.log("\n--- carried substrate: rescues the starved, worsens the crowded ---");
{
  const seraphAlone = pct("seraphic", "the_quickwood", 0);
  const seraphCarry = pct("seraphic", "the_quickwood", 0.6); // a charged Waystaff
  (seraphCarry > seraphAlone) ? ok(`Seraph+Waystaff in Quickwood: ${seraphAlone}% → ${seraphCarry}% (battery rescues)`) : fail(`carried charge did not rescue a starved Seraph (${seraphAlone}→${seraphCarry})`);
  const rootAlone = pct("rootkin", "the_gearlands", 0);
  const rootCarry = pct("rootkin", "the_gearlands", 0.3);
  (rootCarry <= rootAlone) ? ok(`Rootkin+charge in Gearlands: ${rootAlone}% → ${rootCarry}% (battery cannot help — worsens)`) : fail(`carried charge helped a crowded Rootkin (${rootAlone}→${rootCarry}) — should not`);
}

// ---------- factor table (tuning visibility) ----------
console.log("\n--- substrate factor table (tradition × place) ---");
const traditions = ["seraphic", "enginewright", "cogitant", "wright", "ashwarden", "rootkin"];
const places = ["the_gearlands", "the_center", "valley", "the_given_land", "the_quickwood"];
console.log("tradition".padEnd(14) + places.map(p => p.replace("the_", "").slice(0, 9).padStart(10)).join(""));
for (const t of traditions) {
  console.log(t.padEnd(14) + places.map(p => {
    const v = substrateVerdict({ tradition: t, density: D[p], data: substrate });
    return `${v.percent}%${v.off ? "✗" : v.side === "starved" ? "↓" : v.side === "crowded" ? "↑" : " "}`.padStart(10);
  }).join(""));
}
console.log(`(tuning: starveExp ${SUBSTRATE_TUNING.starveExp}, crowdSlope ${SUBSTRATE_TUNING.crowdSlope}, crowdFloor ${SUBSTRATE_TUNING.crowdFloor}; ↓ starved ↑ crowded ✗ off)`);

// ---------- (2) SNG-078 ceiling report ----------
console.log("\n=== SNG-078 — success-chance ceiling (report; Erik's balance call pending) ===");
const mkChar = attr => ({ attributes: { practical: Math.min(4, attr) }, subAttributes: { craft: attr }, alignment: {}, energy: 40, skills: {} });
const diffs = [0, 15, 30];
console.log("attr".padEnd(6) + diffs.map(d => `diff ${d}`.padStart(9)).join(""));
for (const attr of [2, 3, 4, 5, 6]) {
  console.log(String(attr).padEnd(6) + diffs.map(diff => {
    const c = successChance({ character: mkChar(attr), action: { subAttribute: "craft", attribute: "practical", axes: {}, difficulty: diff }, location: {}, rules });
    return `${c}%`.padStart(9);
  }).join(""));
}
console.log("(a 'very hard' (diff 30) roll should still bite a maxed character — if attr 4–6 all sit ≥90% at diff 30, the game has ceilinged: SNG-078.)");

// ---------- (3) Ruling 5 — the people-growth trend (report) ----------
// ⛔ CCODE-877, ERIK'S RULING 5 (2026-12-15): "It seems like it should depend on what they do. But we need to keep an eye on the
// trend to keep some sort of balance." Growth now follows the weight of the work (engine/workcredit.js); this is the eye on it. For
// every played save: those who serve (companions, people standing in a unit, keepers, people on a charge), their levels against the
// player's, and where the levels came from: the calendar, meetings, work. ⛔ CCODE-878 (Erik, 2026-12-15: "the floor should be the world
// clock, but if they accelerate through player story that is fine") — the calendar is the FLOOR everyone grows on, and meetings and
// work are the story's acceleration on top, so the line to watch is how far the story outruns the floor, and which way. Each save is
// read as its next load will see it (old meetings dated on the world clock, step 103). ⚠️ The merged rules, never the raw file.
console.log("\n=== Ruling 5 — who serves, how high, and from what (report) ===");
{
  const { readdirSync, existsSync } = await import("node:fs");
  const { loadContentHeadless } = await import("./headless_content.mjs");
  const { levelOfPerson, unitsOf } = await import("../engine/fellowship.js");
  const { workLevels } = await import("../engine/workcredit.js"), { levelsMet } = await import("../engine/npcsheet.js");
  const { absoluteWorldDay, clockWorldPairs, clockNowPair, worldDayOfClockDay } = await import("../engine/worldtime.js");
  // what step 103 does on load, done to the copy this report reads
  const dated = (s) => { const pairs = clockWorldPairs(s), now = clockNowPair(s); for (const n of Object.values(s.npcRegistry || {})) { const fm = n?.firstMet; if (fm && typeof fm === "object" && fm.worldDay == null && fm.day != null) { const wd = worldDayOfClockDay(pairs, Number(fm.day), { now }); if (wd != null) fm.worldDay = wd; } } return s; };
  const quiet = [console.log, console.warn]; console.log = console.warn = () => {};   // the loader narrates; this report should not
  let C; try { C = await loadContentHeadless(); } finally { [console.log, console.warn] = quiet; }
  const cfg = C.rules?.npcStanding || {};
  const today = absoluteWorldDay();
  const n0 = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const saves = [];
  const dir = join(root, "characters");
  if (existsSync(dir)) for (const d of readdirSync(dir)) {
    let files = []; try { files = readdirSync(join(dir, d)).filter(f => f.endsWith(".json")); } catch { continue; }
    for (const f of files) { try { const j = JSON.parse(readFileSync(join(dir, d, f), "utf8")); saves.push(dated(j.character || j)); } catch { /* not this report's problem */ } }
  }
  const all = { people: 0, cal: 0, meet: 0, work: 0, drift: 0 };
  for (const s of saves.filter(x => Number(x.actionCount) > 0 && x.name !== "Test Hero (dev)")) {
    const ids = new Set();
    for (const c of s.companions || []) ids.add(String(c?.id || c));
    try { for (const u of unitsOf(s)) for (const g of (u?.unit?.contingents || [])) if (g?.npcId) ids.add(String(g.npcId)); } catch { /* an old shape */ }
    for (const h of s.holdings || []) if (h?.steward) ids.add(String(h.steward));
    for (const a of Object.values(s.worldState?.assignments || {})) if (a?.npcId) ids.add(String(a.npcId));
    const rows = [...ids].map(id => {
      const n = s.npcRegistry?.[id] || {};
      const lvl = n0(levelOfPerson(s, id, { content: C, worldDay: today, cfg }));
      const later = n0(levelOfPerson(s, id, { content: C, worldDay: today + 96, cfg }));
      const timeless = n0(levelOfPerson(s, id, { content: C, worldDay: null, cfg }));
      return { lvl, later, cal: Math.max(0, lvl - timeless), meet: levelsMet(n, cfg), work: workLevels(n, cfg) };
    }).filter(r => r.lvl > 0);
    if (!rows.length) continue;
    const lv = rows.map(r => r.lvl).sort((a, b) => a - b), med = lv[Math.floor(lv.length / 2)];
    const cal = rows.reduce((t, r) => t + r.cal, 0), meet = rows.reduce((t, r) => t + r.meet, 0), work = rows.reduce((t, r) => t + r.work, 0), drift = rows.filter(r => r.later > r.lvl).length;
    all.people += rows.length; all.cal += cal; all.meet += meet; all.work += work; all.drift += drift;
    console.log(`${String(s.name || s.id).slice(0, 22).padEnd(23)} L${String(s.level || 1).padEnd(3)} ${String(rows.length).padStart(3)} serving · levels ${lv[0]}–${lv[lv.length - 1]}, median ${med} (${med - n0(s.level) >= 0 ? "+" : ""}${med - n0(s.level)} on the player) · from the calendar ${cal}, meetings ${meet}, work ${work} · a season from now on the calendar: ${drift} rise`);
  }
  console.log(`(all saves: ${all.people} people; ${all.cal} levels from the calendar, ${all.meet} from meetings, ${all.work} from work; ${all.drift} rise a season from now on the calendar alone. The calendar is the floor (Erik, 2026-12-15); meetings and work are the story on top. Watch which of those two carries the growth, and how far it outruns the floor.)`);
}

console.log(failures === 0 ? "\nBalance sim: substrate anchors hold." : `\nBalance sim: ${failures} ANCHOR FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
