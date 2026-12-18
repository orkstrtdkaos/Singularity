#!/usr/bin/env node
/* ⛔ CCODE-1139 — THE ONE OFFSTAGE WORLD ENGINE'S DAILY RUN. Erik, 12-18: "there needs to be only 1 offstage world engine and it's effects. the players can add to that, but their own game
 * doesn't control and run it." GitHub runs this once a day (.github/workflows/world_engine.yml); it counts the offstage world's lean on every arc for each day since it last ran, makes the
 * month's turn when one has come, and writes world/arcs/world.json. It calls no model and reads no player's save: only the content and the shared files. A day is counted once, so running it
 * twice does nothing.
 *
 *   node scripts/world_engine.mjs            say what it would do
 *   node scripts/world_engine.mjs --write    do it */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { ARCS_FILE, engineOn, wholeState, runDays, leanOf, countOf } from "../engine/worldengine.js";

const root = join(dirname(fileURLToPath(import.meta.url)), ".."), read = (p) => (existsSync(join(root, p)) ? JSON.parse(readFileSync(join(root, p), "utf8")) : null);
const say = console.log; console.log = () => {}; console.warn = () => {};   // the content loader's own lines
const { loadContentHeadless } = await import("../tests/headless_content.mjs"), C = await loadContentHeadless();
const W = await import("../engine/worldtick.js"), F = await import("../engine/fates.js"), T = await import("../engine/worldtime.js");
console.log = say;
if (!engineOn(C.rules)) { say("the one engine is off (rules.worldEngine)"); process.exit(0); }

const today = T.absoluteWorldDay(), arcs = C.greaterArcs || [], had = read(ARCS_FILE), shared = read(F.FATES_PATH) || {};
// everyone offstage: the authored figures and the people the world has made, as the shared world has them now
const ws = W.initWorldState({}) || {}; F.adoptPeople(ws, shared.people || {}); const roster = W.worldRoster(ws, C); F.adoptFates(ws, shared.fates || {}, roster.map(f => f.id));
const leans = Object.fromEntries(arcs.map(a => [a.id, leanOf(a.id, roster, { affinities: W.affinitiesOf, sign: W.dirSign, statusOf: (id) => W.effectiveEpicStatus(ws, id, today) })]));
const before = wholeState(had, arcs, today), { state, turned } = runDays(had, { arcs, leans, today });
say(`world day ${today} · counted from day ${before.lastDay} · ${roster.length} offstage figures · next turn day ${state.turn}`);
for (const a of arcs) { const x = state.arcs[a.id]; say(`  ${a.name}: ${a.stages.find(s => s.stage === x.stage)?.name} · offstage ${leans[a.id] == null ? "nobody leans on it" : `lean ${leans[a.id].toFixed(2)}`} · this month's count ${countOf(x).toFixed(2)}${x.pushes.length ? ` · pushed by ${x.pushes.map(p => p.name).join(", ")}` : ""}`); }
for (const t of turned) say(`  ⟳ ${t.arcId}: ${t.from} → ${t.to} on day ${t.day}`);
if (process.argv.includes("--write")) {
  const next = { _note: "CCODE-1139: where every world arc stands, for everybody. Kept by the daily job (scripts/world_engine.mjs); a game only adds its character's pushes. See engine/worldengine.js.", ...state, lastTick: new Date().toISOString() };
  if (had && JSON.stringify(had.arcs) === JSON.stringify(next.arcs) && had.lastDay === next.lastDay) { say("nothing new to count"); process.exit(0); }
  writeFileSync(join(root, ARCS_FILE), JSON.stringify(next, null, 1) + "\n"); say(`wrote ${ARCS_FILE}`);
}
