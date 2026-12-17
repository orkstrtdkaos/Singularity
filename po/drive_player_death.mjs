// po/drive_player_death.mjs — Erik 2026-12-17 17:32: "I want you to run a simulation on what happens when you die."
// Aevi. Drives the game's own death code on COPIES (a fixture copy of Silas, Erik's, allowed for sims; and a fresh character
// built from an authored person). No model calls, no saves touched. Run: node po/drive_player_death.mjs
import { readFileSync } from "fs";
import { loadContentHeadless } from "../tests/headless_content.mjs";
import * as D from "../engine/death.js";
import { incapacitationOutcome } from "../engine/incapacitation.js";
import { derivedLevel } from "../engine/npcsheet.js";
import { mulberry32 } from "../tests/lib/fightharness.mjs";
import { characterFromPerson } from "../tests/lib/realgame.mjs";

const C = await loadContentHeadless();
const rules = C.rules || {};
const out = (s = "") => console.log(s);
const pct = (x) => `${Math.round(x * 100)}%`;

/* ── 1 · GOING DOWN: how often "down" is death ── */
out("══ 1 · When you go down, how often is it death? (incapacitationOutcome, 20,000 draws each) ══");
const kinds = ["beast", "duelist", "raider", "assassin", "hazard", "_default"];
const N = 20000;
for (const lethal of [false, true]) for (const alone of [true, false]) {
  const row = [];
  for (const k of kinds) {
    const rng = mulberry32(7); let slain = 0;
    for (let i = 0; i < N; i++) {
      const p = incapacitationOutcome({ character: { inventory: [] }, aggressor: { aggressorKind: k }, encounter: { lethal },
        companions: alone ? [] : [{ id: "c", down: false }], rules, rng });
      if (p.slain || p.outcome === "slain") slain++;
    }
    row.push(`${k} ${pct(slain / N)}`);
  }
  out(`  ${lethal ? "lethal " : "ordinary"} · ${alone ? "alone        " : "with a friend"} · ${row.join(" · ")}`);
}

/* ── 2 · THE DESCENT: depth by day, and when it seals ── */
out("\n══ 2 · The descent (deathDepth + deepenDeaths, by world day) ══");
const cases = [
  ["killed in a fight, body intact", { bodyStatus: "intact" }],
  ["assassinated, body lost", { bodyStatus: "lost" }],
  ["intact, someone sings your name (slowSink ×2)", { bodyStatus: "intact", slow: 2 }],
  ["intact, lying in an infirmary (tended ×2)", { bodyStatus: "intact", tended: true }],
  ["intact, slowed AND tended", { bodyStatus: "intact", slow: 2, tended: true }],
];
for (const [label, o] of cases) {
  const e = { name: "you", status: "dead" };
  D.enterDeathState(e, { diedDay: 0, bodyStatus: o.bodyStatus });
  if (o.slow) D.slowSink(e, o.slow);
  if (o.tended) e.deathState.tendedBy = { hold: "an infirmary" };
  const marks = []; let last = -1, sealedOn = null;
  for (let day = 0; day <= 400 && sealedOn == null; day++) {
    const d = D.deathDepth(e, day, rules);
    if (d !== last) { marks.push(`day ${day}: ${D.DEATH_DEPTH_NAMES[d]}`); last = d; }
    if (D.deepenDeaths([e], day, rules).length) sealedOn = day;
  }
  out(`  ${label.padEnd(48)} ${marks.join(" → ")} → sealed day ${sealedOn ?? ">400"}`);
}

/* ── 3 · WHO WOULD COME, and at what odds ── */
const rankFor = (day) => (n) => { try { return Math.max(1, Math.round((derivedLevel(n, { day, cfg: rules.npcStanding }) || 1) / 5)); } catch { return 1; } };
function whoFor(character, day) {
  const people = Object.fromEntries(Object.entries(character.npcRegistry || {}).filter(([, n]) => n && n.status !== "dead" && n.status !== "departed"));
  return D.whoComesFor(character, people, { rules, rankFor: rankFor(day), currentDay: day });
}
function oddsAt(r, depth, day) {
  return D.retrievalOdds({ status: "dead", deathState: { diedDay: day - 1, depthOverride: depth } },
    { rank: r.rank, bond: r.bond, rules, currentDay: day, pledged: !!r.pledge }).pct || 0;
}
function report(label, character, day) {
  const rows = whoFor(character, day);
  const willing = rows.filter(r => (r.would || r.pledge) && r.canAtAll);
  out(`\n  ${label}: ${rows.length} people known · ${rows.filter(r => r.would).length} would bother (bond ≥ ${rules.death?.botherAt ?? 5}) · ${rows.filter(r => r.pledge).length} pledged · ${willing.length} would AND can`);
  for (const r of willing.slice(0, 6)) {
    const by = [0, 1, 2].map(d => { const c = r.reach.find(x => x.depth === d)?.can; return c ? `${oddsAt(r, d, day)}%` : "—"; });
    out(`    ${String(r.name).padEnd(22)} bond ${String(r.bond).padStart(2)} rank ${r.rank} · threshold ${by[0]} · near dark ${by[1]} · deep dark ${by[2]}`);
  }
  return { rows, willing };
}
out("\n══ 3 · Who would come for you (whoComesFor + retrievalOdds, the panel's own numbers) ══");
const silasSave = JSON.parse(readFileSync("tests/fixtures/saves/player-s9z9u1__char-mrhs8286.json", "utf8"));
const silas = silasSave.character || silasSave;
const day = 30;
const S = report(`Silas Weir (level ${silas.level}, a copy)`, silas, day);
{ const m = S.rows.find(r => /marrow|maren/i.test(r.id + r.name));
  out(`    the companion on the save: ${JSON.stringify(silas.companions)} · ${m ? `${m.name}: bond ${m.bond}, rank ${m.rank}, would ${m.would}, can ${m.canAtAll} · threshold ${oddsAt(m,0,day)}% · near ${oddsAt(m,1,day)}% · deep ${m.reach.find(x=>x.depth===2)?.can ? oddsAt(m,2,day)+"%" : "—"}` : "not in the registry"}`); }
const fresh = characterFromPerson(Object.values(C.npcs || {}).find(n => n.tier === "riffraff" || n.level <= 3) || Object.values(C.npcs)[0], { catalog: C.abilities || {}, day: 1 });
fresh.npcRegistry = {};
report("A new character on day one (built from an authored person, empty registry)", fresh, 1);

/* ── 4 · WHAT ACTUALLY HAPPENS: does anything roll for a dead player? ── */
out("\n══ 4 · What the game does next (read from the code paths, then driven) ══");
out("  · battle_turn.endBattle → enterDeathState(character, playerDeathState(plan)); health 0. Nothing else.");
out("  · the world tick (character-scoped) sinks the player and seals at the day above. It rolls retrievals only for");
out("    epic figures (attemptRetrievals reads ws.epicStatus); no path rolls one FOR a dead player.");
out("  · app.js 'retrieve' op: the reacher is always the living character; the dead player cannot be the target of their own game.");
out("  · gm.js reads no deathState: the storyteller is never told the player is dead.");

/* ── 5 · IF SOMEONE DID COME: Monte Carlo of the road back ── */
out("\n══ 5 · If someone did come (rollRetrieval + resolveRetrieval, 20,000 runs per row) ══");
function campaign({ attemptDays, rank, bond, pledged = false, bodyStatus = "intact", runs = 20000, seed = 11 }) {
  const rng = mulberry32(seed); let back = 0, sealed = 0, never = 0; const backOn = [];
  for (let i = 0; i < runs; i++) {
    const e = { name: "you", status: "dead" }; D.enterDeathState(e, { diedDay: 0, bodyStatus });
    let done = false;
    for (const t of attemptDays) {
      D.deepenDeaths([e], t, rules);
      if (e.deathState?.sealed) { sealed++; done = true; break; }
      const r = D.rollRetrieval(e, { rank, bond, pledged, currentDay: t, rules, rng });
      if (!r.pct) continue;
      const res = D.resolveRetrieval(e, r.outcome === "return" ? "return" : "fail", { currentDay: t });
      if (res.outcome === "return") { back++; backOn.push(t); done = true; break; }
      if (res.sealed) { sealed++; done = true; break; }
    }
    if (!done) never++;
  }
  return { back: back / runs, sealed: sealed / runs, still: never / runs };
}
const plans = [
  ["a stranger with Calling Back r1, tries on day 1", { attemptDays: [1], rank: 1, bond: 0 }],
  ["a stranger r1, tries day 1, again day 5", { attemptDays: [1, 5], rank: 1, bond: 0 }],
  ["a friend (bond 10) r1, day 2 then weekly to day 30", { attemptDays: [2, 9, 16, 23, 30], rank: 1, bond: 10 }],
  ["a partner (bond 10, pledged) r2, day 3 then weekly", { attemptDays: [3, 10, 17, 24, 31], rank: 2, bond: 10, pledged: true }],
  ["a master (r3), no bond, arrives day 40", { attemptDays: [40, 47, 54], rank: 3, bond: 0 }],
  ["assassinated (body lost): partner r2 pledged, day 3 on", { attemptDays: [3, 10, 17], rank: 2, bond: 10, pledged: true, bodyStatus: "lost" }],
];
for (const [label, p] of plans) {
  const r = campaign(p);
  out(`  ${label.padEnd(54)} back ${pct(r.back).padStart(4)} · sealed by a failed reach ${pct(r.sealed).padStart(4)} · still in the dark ${pct(r.still).padStart(4)}`);
}
