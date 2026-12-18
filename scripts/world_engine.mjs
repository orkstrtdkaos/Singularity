#!/usr/bin/env node
/* ⛔ CCODE-1139 — THE ONE OFFSTAGE WORLD ENGINE'S DAILY RUN. Erik, 12-18: "there needs to be only 1 offstage world engine and it's effects. the players can add to that, but their own game
 * doesn't control and run it." GitHub runs this once a day (.github/workflows/world_engine.yml); it counts the offstage world's lean on every arc for each day since it last ran, makes the
 * month's turn when one has come, and writes world/arcs/world.json. It calls no model and reads no player's save: only the content and the shared files. A day is counted once, so running it
 * twice does nothing.
 *
 *   node scripts/world_engine.mjs            say what it would do
 *   node scripts/world_engine.mjs --write    do it */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { OFFSTAGE_FILE, PLAYERS_FILE, figuresOn, wholeOffstage, playersSeen, worldActor, keepDay, dayDice } from "../engine/offstage.js";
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

/* ⛔ CCODE-1142 — AND THE FIGURES' LIVES (build (b)): the same pass each game ran (`advanceGeneratedOffscreen`), once for each day, with the day's own dice. It starts from the shared fates, so what a player
 * did to somebody stands; it ends by writing them, and the new people, where every game already reads them. Who sits on a throne is settled here too (SNG-663), once for everybody. */
const SEATS_FILE = "world/seats/valley.json", files = {};
if (figuresOn(C.rules)) {
  // ⛔ CCODE-1143 (build (c)): and the powers' day: their verbs, their missions settled and sent by the road, their gatherings. The minds file is the games' too: a mind thinks by a game's key, for whoever is near
  const PW = await import("../engine/powers.js"), PM = await import("../engine/powerminds.js"), { routeBetween } = await import("../engine/journey.js"), hadMinds = read(PM.MINDS_FILE) || { schemaVersion: 1, region: "valley", minds: {} };
  const { DEEDS_FILE, othersDeeds } = await import("../engine/powerdeeds.js"), deeds = read(DEEDS_FILE);
  let minds = JSON.parse(JSON.stringify(hadMinds.minds || {})); const route = (a, b) => { try { return routeBetween(a, b, C.locations, { rules: C.rules, content: C }); } catch { return null; } };
  const V = await import("../engine/sovereign.js"), hadOff = read(OFFSTAGE_FILE), players = (read(PLAYERS_FILE) || {}).players || {};
  let off = wholeOffstage(hadOff, today - 1), people = shared, seats = read(SEATS_FILE) || { schemaVersion: 1, region: "valley", seats: {} };
  const ms = (d) => Date.now() - (today - d) * 86400000, WORLD = { characterId: "world", name: "the world" };
  for (let day = off.lastDay + 1; day <= today; day++) {
    const pushes = Object.fromEntries(Object.entries(state.arcs).map(([id, a]) => [id, a.pushes])), seen = playersSeen(players, { day, pushes });
    const names = Object.fromEntries(roster.map(f => [f.id, f.name])), actor = worldActor(off, { seen, names, worldArcs: state, day }), w = actor.worldState;
    w.seatsTaken = { ...(seats.seats || {}) }; w.powerMinds = minds; w.worldDeeds = othersDeeds(deeds);   // ⛔ CCODE-1145: and what players have done to the powers
    F.adoptPeople(w, people.people || {}); const ids = () => W.worldRoster(w, C).map(f => f.id); F.adoptFates(w, people.fates || {}, ids(), { by: WORLD });
    const dice = dayDice(day), news = await W.advanceGeneratedOffscreen({ character: actor, content: C, now: ms(day), rng: dice, asWorld: seen });
    if (PW.powersOn(C.rules)) news.push(...PW.powersDay(actor, { content: C, day, route }));
    minds = w.powerMinds;
    const claims = V.seatClaims(actor, { seats: C.sovereignSeats, npcs: C.npcs, stageOf: (id) => W.arcStageNow(C, actor, id), totalOf: (id) => (arcs.find(a => a.id === id)?.stages || []).length });
    for (const line of V.applySeatClaims(actor, claims, { day })) news.push({ text: line, section: "world", tier: "event", worldDay: day });
    off = keepDay(off, actor, { day, news, seen, stamp: (n) => W.stampNews(n, { worldDay: day, section: "world" }) });
    people = F.foldFates(F.foldPeople(people, F.sharedPeopleOf(w)).store, F.fatesOfWorld(w, ids(), { by: WORLD })).store;
    seats = { ...seats, seats: { ...(w.seatsTaken || {}) } };
    const said = off.news.filter(n => n.worldDay === day); say(`  day ${day}: ${said.filter(n => !n.home).length} told, ${said.filter(n => n.home).length} ordinary · people ${Object.keys(people.people || {}).length}${seen.bound.size ? ` · ${seen.bound.size} with a player` : ""}`);
    for (const n of said.filter(n => !n.home)) say(`     ${n.text.slice(0, 150)}`);
  }
  const at = new Date().toISOString();
  if (!hadOff || off.lastDay !== hadOff.lastDay) files[OFFSTAGE_FILE] = { _note: "CCODE-1142: the offstage world, lived once a day for everybody by scripts/world_engine.mjs. `ws` is what the pass keeps, `news` the last three weeks', `forYou` what was aimed at one of them. See engine/offstage.js.", ...off, lastTick: at };
  if (JSON.stringify(minds) !== JSON.stringify(hadMinds.minds || {})) files[PM.MINDS_FILE] = { ...hadMinds, minds, lastTick: at };
  if (JSON.stringify(people) !== JSON.stringify(shared)) files[F.FATES_PATH] = people;
  if (JSON.stringify(seats.seats) !== JSON.stringify((read(SEATS_FILE) || {}).seats || {})) files[SEATS_FILE] = { ...seats, lastTick: at };
}
if (process.argv.includes("--write")) {
  const next = { _note: "CCODE-1139: where every world arc stands, for everybody. Kept by the daily job (scripts/world_engine.mjs); a game only adds its character's pushes. See engine/worldengine.js.", ...state, lastTick: new Date().toISOString() };
  if (!(had && JSON.stringify(had.arcs) === JSON.stringify(next.arcs) && had.lastDay === next.lastDay)) files[ARCS_FILE] = next;
  if (!Object.keys(files).length) { say("nothing new to count"); process.exit(0); }
  for (const [f, doc] of Object.entries(files)) { mkdirSync(dirname(join(root, f)), { recursive: true }); writeFileSync(join(root, f), JSON.stringify(doc, null, f === OFFSTAGE_FILE ? 0 : 1) + "\n"); say(`wrote ${f}`); }
}
