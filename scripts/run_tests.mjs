#!/usr/bin/env node
// ⛔ CCODE-226 — EVERY SUITE RUNS, EVEN AFTER ONE GOES RED.
//
// `npm test` chained 18 suites with `&&`. `content_ci` sits fourth and exits 1, so THE FOURTEEN AFTER IT
// NEVER RAN — balance_sim, tradition_matrix, craft_crit, damage_sensitivity, wiring_audit and
// engine_map --check among them. Aevi ran `tradition_matrix` by hand and it reported a failure nobody had
// seen, because nothing had reached it in weeks.
//
// ⚠️ THIS IS THE SAME LESSON THIS REPO HAS LEARNED THREE TIMES, ONE LAYER UP: a run that stops early looks
// exactly like a run that passed. Inside smoke.mjs a thrown reference deletes every gate after it and
// reports zero failures; here a non-zero exit deletes every SUITE after it and reports one failure. The
// tell is identical — the count of things that ran drops, and the count of failures does not rise.
//
// So: run all of them, always. Report a table. Exit 1 if ANY failed, naming every one.
import { spawnSync, spawn } from "node:child_process";
import { mkdtempSync, writeFileSync as writeOut, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";

const SUITES = [
  ["import_integrity", "node", ["tests/import_integrity.mjs"]],
  ["smoke", "node", ["tests/smoke.mjs"]],
  ["parse_probe", "node", ["tests/parse_probe.mjs"]],
  ["content_ci", "node", ["tests/content_ci.mjs"]],
  ["balance_sim", "node", ["tests/balance_sim.mjs"]],
  ["skill_battle_sim", "node", ["tests/skill_battle_sim.mjs"]],
  ["contest_sim", "node", ["tests/contest_sim.mjs"]],
  ["growth_sim", "node", ["tests/growth_sim.mjs"]],
  ["tradition_matrix", "node", ["tests/tradition_matrix.mjs"]],
  ["roll_sensitivity", "node", ["tests/roll_sensitivity.mjs"]],
  ["breadth_currency_sweep", "node", ["tests/breadth_currency_sweep.mjs"]],
  ["endgame_scaling", "node", ["tests/endgame_scaling.mjs"]],
  ["damage_sensitivity", "node", ["tests/damage_sensitivity.mjs"]],
  ["staged_crafts_check", "node", ["tests/staged_crafts_check.mjs"]],
  ["craft_crit", "node", ["tests/craft_crit.mjs"]],
  ["world_drive_audit", "node", ["tests/world_drive_audit.mjs"]],
  ["wiring_audit", "node", ["tests/wiring_audit.mjs"]],
  ["world_roads_measure", "node", ["tests/world_roads_measure.mjs"]],   // SNG-682: Aevi's road measurement, ratcheted
  // ✅ SNG-658 §3 (ERIK): "check every single type of thing against the latest schema … then make the
  // checks standard". Every type, both layers, ratcheted — counts may only go DOWN.
  ["schema_census", "node", ["tests/schema_census.mjs"]],
  // ⛔ CCODE-285 — docs/HOW_IT_WORKS.md EXECUTED. The doc states what the game does in present tense and
  // marks every claim BUILT or PROPOSED, which makes it a specification. This asserts the BUILT claims
  // against the live engine AND asserts the PROPOSED ones are still unbuilt — a two-way ratchet, because a
  // feature shipping without the doc moving is the same silent drift as a field authored and never read.
  ["how_it_works", "node", ["tests/how_it_works.mjs"]],
  // ⛔ CCODE-288 — THE REAL SAVES. 1,788 turns of played history that cannot be regenerated, reconciled on
  // every run so a vocabulary rename cannot quietly drop an ability out of somebody's character.
  ["save_fixtures", "node", ["tests/save_fixtures.mjs"]],
  // ⛔ CCODE-933 — THE PROCESS KEEPER'S OWN SUITE (po/SPEC_process_keeper.md). It builds throwaway repos in a temp folder and asks the keeper about
  // each: blocked or let through. Always run, because nothing imports the keeper: the hook and CI run it, and a change that breaks it breaks every push.
  ["process_keeper", "node", ["tests/process_keeper.mjs"]],
  // ⛔ CCODE-301 — FOUR GATE SUITES WERE SITTING ON THE SHELF. `scripts/apparatus.mjs` classifies every
  // harness and found these: assertions that existed, passed, and were run by nobody. ⚠️ A GATE THAT DOES
  // NOT RUN IS WORSE THAN NO GATE — it reads as coverage. All four verified green before wiring.
  ["changeset_check", "node", ["tests/changeset_check.mjs"]],
  ["dev_world", "node", ["tests/dev_world.mjs"]],
  ["playthrough_sim", "node", ["tests/playthrough_sim.mjs"]],
  ["verification_ledger", "node", ["tests/verification_ledger.mjs"]],
  // ⛔ CCODE-306 — THE TAUNT REACHES THE PICK. A wiring gate, not a module gate: both halves were green
  // and the live path connected neither. It asserts where the blow ACTUALLY LANDS across two real rounds.
  ["taunt_wiring", "node", ["tests/taunt_wiring.mjs"]],
  // ⛔ CCODE-307 — A GROUP IS A CAPABILITY SET, NOT A POOL. §5 is the load-bearing one: it invents a
  // family the module has never heard of and asserts it flows through UNTOUCHED — Erik's "easily updated
  // as we evolve the game" made mechanical, so a sixth capability cannot require an engine edit.
  ["group_capability", "node", ["tests/group_capability.mjs"]],
  // ⛔ CCODE-311 — THE TANK ACTUALLY TAKES THE BLOW. A WIRING gate: `interceptorFor` and
  // `protectionFromCraft` both passed their own tests the whole time the chain was unreachable, so §4 runs a
  // real round and asks who is holding the wound afterwards.
  ["interpose_wiring", "node", ["tests/interpose_wiring.mjs"]],
  // CCODE-825 (§22): every line a player is shown to explain something, read for house words, long sentences and sentences with nobody in them. The counts in po/PLAIN_WORDS.md may only go DOWN.
  ["plain_words", "node", ["tests/plain_words.mjs"]],
  ["engine_map --check", "node", ["scripts/engine_map.mjs", "--check"]],
  // ⛔ WORK ORDER 2026-09-07 — the roster is DERIVED, and a derived doc with no gate is a stale doc carrying a promise.
  ["roster --check", "node", ["scripts/roster.mjs", "--check"]],
  // ⛔ ERIK 2026-09-08: "document HOW to pipeline new NPCs (authored and game generated) through to full in game
  // capability." ⚠️ The doc is DRIVEN — every row calls the production function — so it goes stale the moment a
  // door moves, and a pipeline doc that lies is worse than none.
  ["npc_pipeline --check", "node", ["scripts/npc_pipeline.mjs", "--check"]],
  // ⛔ ERIK: "Spec a review of the world power source distribution." ⚠️ The atlas is a document Erik
  // DECIDES FROM — whether veil working in 5 of 39 regions is design or accident is his ruling — so a stale
  // one is worse than none: it would be a table of numbers that no longer describe the world.
  ["substrate_atlas --check", "node", ["scripts/substrate_atlas.mjs", "--check"]],
  // ⛔ THIS ASKED "does the committed terrain still match the generator that claims to produce it", and
  // ERIK RETIRED THE QUESTION (2026-09-14): "I don't intend to ever regenerate the world again… so the new
  // normal are authored locations and mods to what we have."
  //
  // ⚠️ Under that ruling the old gate could only ever answer NO, and fixing it meant running the command the
  // ruling forbids — so it sat baselined as an accepted failure, which is how a gate dies quietly. ⚑ The
  // reformulated one asks what the ruling makes real: is the FROZEN asset intact, and does it still know
  // every place canon has? It did not — three placed locations had no row and therefore no pin on the map.
  // ⛑ It also stopped rebuilding the world to answer a question about a file, so it runs in under a second
  // instead of nine.
  ["world --check", "node", ["scripts/world/generate_world.mjs", "--check"]],
];

const only = process.argv.slice(2).filter(a => !a.startsWith("-"));
const quiet = process.argv.includes("--quiet");
// ✅ ERIK 12-15 (CCODE-913): "we might consider only runing the tests that make sense." `--changed[=<base>]` (base: origin/main) runs the gates
// every change answers to, and the other suites only when a changed file is one they import, or one their engine modules import. A change to
// content, schemas or the world adds every suite that loads content; a change to this runner or the baseline runs them all.
const changedArg = process.argv.find(a => a === "--changed" || a.startsWith("--changed="));
const ALWAYS = ["import_integrity", "smoke", "parse_probe", "content_ci", "wiring_audit", "schema_census", "how_it_works", "save_fixtures", "process_keeper", "changeset_check", "plain_words", "engine_map --check"];
async function suitesForChange(base) {
  const { readFileSync, existsSync } = await import("node:fs");
  const from = spawnSync("git", ["merge-base", base, "HEAD"], { encoding: "utf8" }).stdout.trim() || base;   // what this work changed, not what landed on main since
  const files = spawnSync("git", ["diff", "--name-only", from], { encoding: "utf8" }).stdout.split(/\r?\n/).filter(Boolean)
    .concat(spawnSync("git", ["ls-files", "--others", "--exclude-standard"], { encoding: "utf8" }).stdout.split(/\r?\n/).filter(Boolean));
  const named = (f) => { let t; try { t = readFileSync(f, "utf8"); } catch { return []; }
    return [...new Set([...t.matchAll(/["`]((?:\.\.?\/)*(?:engine|scripts|tests)\/[\w./-]+\.m?js|(?:\.\.\/)?app\.js)["`]/g)].map(m => m[1].replace(/^(\.\.?\/)+/, ""))
      .concat([...t.matchAll(/from\s+["`]\.\/([\w-]+\.js)["`]|import\(["`]\.\/([\w-]+\.js)["`]\)/g)].map(m => `engine/${m[1] || m[2]}`)))]; };
  const all = files.some(f => /^(scripts\/run_tests\.mjs|tests\/suite_baseline\.json|package\.json)$/.test(f)), data = files.some(f => /^(content|schemas|world)\//.test(f));
  const picked = SUITES.filter(([name, , args]) => {
    if (all || ALWAYS.includes(name) || files.includes(args[0])) return true;
    const own = named(args[0]), reach = new Set(own);
    for (const f of own) if (f.startsWith("engine/") && existsSync(f)) for (const g of named(f)) if (g !== "app.js") reach.add(g);   // app.js named by an engine module is a comment, not an import
    if (files.some(f => reach.has(f))) return true;
    return data && /content|headless_content/.test(readFileSync(args[0], "utf8"));
  });
  if (!quiet) process.stdout.write(`      --changed against ${base}: ${files.length} file(s) changed, ${picked.length} of ${SUITES.length} suites answer to them\n`);
  return picked;
}
const run = changedArg ? await suitesForChange(changedArg.split("=")[1] || "origin/main") : only.length ? SUITES.filter(s => only.some(o => s[0].includes(o))) : SUITES;
if (process.argv.includes("--list")) { console.log(run.map(s => s[0]).join("\n")); process.exit(0); }   // which suites a run would be, without running them
if (process.argv.includes("--rebaseline") && run.length < SUITES.length) { console.log("⛔ a baseline is written from a run of every suite: drop --changed and the names"); process.exit(1); }

const results = [];
// ✅ 2026-09-12 (Erik: "please explain the 5 minute ratchet necessity... this seems to be slowing us down quite a bit" — "do the plan"):
// the 31 suites ran ONE AFTER ANOTHER, so five minutes was their sum. They run in a pool now — bounded by the slowest suite, not the
// total — and the report is printed in SUITES order once every one has finished, so nothing about what is checked, or how it reads,
// changes. RUN_TESTS_SERIAL=1 restores the old loop (kept verbatim below) for a flaky-in-parallel suspicion; RUN_TESTS_JOBS=n sets the pool.
// ⛔ CCODE-785 — A SUITE THAT READS OTHER SUITES' REPORTS IS HANDED THEM. The ledger ran smoke, content_ci and wiring_audit again, two minutes of
// work the pool had just done on the same tree. It now waits for those three and reads what they printed, from a folder that exists for this
// run only. ⚠️ It waits for them to FINISH, red or green; whether one finished at all is still the ledger's own question.
const READS = { verification_ledger: ["smoke", "content_ci", "wiring_audit"] };
const handover = mkdtempSync(joinPath(tmpdir(), "suites-"));
process.on("exit", () => { try { rmSync(handover, { recursive: true, force: true }); } catch { /* the system clears its own temp folder */ } });
// ⛔ CCODE-919 — EVERY SUITE GETS THE MEMORY IT NEEDS FROM THE RUNNER, NOT FROM WHOEVER REMEMBERS TO ASK FOR IT.
// how_it_works peaks near 5.8 GB of heap (measured 12-16, 7,063 checks) and Node's default limit on this machine is 4.3 GB. So every push
// that did not set NODE_OPTIONS=--max-old-space-size=12000 by hand ran it out of memory, and the hook read the crash as a REGRESSION and
// blocked the push (CCODE-917, 12-16; P9). Sessions had been passing the number along in notes. ⛑ The runner now puts it on every suite it
// starts. A larger limit the caller already set is kept; RUN_TESTS_HEAP_MB changes the default. It is a ceiling, not an allocation:
// a suite that needs 200 MB still takes 200 MB.
const HEAP_MB = Math.max(1, Math.round(Number(process.env.RUN_TESTS_HEAP_MB) || 12000));
function heapOptions(given = process.env.NODE_OPTIONS, mb = HEAP_MB) {
  const opts = String(given || ""), set = [...opts.matchAll(/--max-old-space-size=(\d+)/g)].map(m => Number(m[1]));
  if (set.length && Math.max(...set) >= mb) return opts;
  return `${opts.replace(/--max-old-space-size=\d+/g, " ").replace(/\s+/g, " ").trim()} --max-old-space-size=${mb}`.trim();
}
const suiteEnv = (env = {}) => ({ ...process.env, ...env, NODE_OPTIONS: heapOptions(env.NODE_OPTIONS ?? process.env.NODE_OPTIONS) });
// ⛔ CCODE-1109 (Aevi's P9): A SUITE THAT RAN OUT OF MEMORY SAYS SO. On a small machine how_it_works dies at Node's heap limit, or the system kills it
//  with no word at all, and the run read "FAIL" like any red suite. Either is named now, with what it needs, so nobody goes looking for a broken check.
const OUT_OF_MEMORY = /JavaScript heap out of memory|Reached heap limit|ERR_WORKER_OUT_OF_MEMORY|Allocation failed - process out of memory/;
const outOfMemory = (out, signal = null) => OUT_OF_MEMORY.test(String(out || "")) || signal === "SIGKILL";
const memoryLine = (name) => `      ⛔ ${name}: RAN OUT OF MEMORY (its ceiling here is ${HEAP_MB} MB). Nothing in it failed; it couldn't finish. how_it_works peaks near 6 GB of heap: run it where there is that much room, or set RUN_TESTS_HEAP_MB.\n`;
const runOne = ([name, cmd, args], env = {}) => new Promise((resolve) => {
  const t0 = Date.now(); let out = "", said = "", done = false, killedBy = null;
  const finish = (status, err) => {
    if (done) return; done = true;
    if (err) out += "\n" + String(err);
    const ok = status === 0 && !err;
    const all = [...out.matchAll(/(\d+)\s+FAILURE\(S\)/gi)];
    const lineCount = (out.match(/^FAIL/gm) || []).length;
    const fails = all.length ? Number(all[all.length - 1][1]) : (ok ? 0 : lineCount || null);
    // ⛔ A CRASH IS NOT A FAILED CHECK, and it used to read like one. A suite that THREW stops dead, so `fails`
    // falls back to counting the FAIL lines it managed to print first — on 2026-10-04 that reported "1 failure(s)"
    // for a suite whose section had died nine checks early, and nothing in the run said the rest were never asked.
    // ⚠️ THE MARKER IS NODE'S OWN STACK FRAME, not a missing report line: several suites legitimately never print
    // a total, so their absence proves nothing, while `    at …:12:34` only appears when something threw uncaught.
    const crashed = !ok && /^\s+at .+:\d+:\d+\)?\s*$/m.test(out), memory = !ok && outOfMemory(out, killedBy);
    resolve({ name, ok, fails, lineCount, crashed, memory, ms: Date.now() - t0, out, said });
  };
  let p;
  try { p = spawn(cmd, args, { shell: false, windowsHide: true, env: suiteEnv(env) }); } catch (err) { return finish(1, err); }
  p.stdout.setEncoding("utf8"); p.stderr.setEncoding("utf8");   // a letter split between two chunks is one letter
  p.stdout.on("data", (d) => { out += d; said += d; }); p.stderr.on("data", (d) => { out += d; });
  p.on("error", (err) => finish(1, err));
  p.on("close", (status, signal) => { killedBy = signal || null; finish(status ?? 1); });
});
const serial = process.env.RUN_TESTS_SERIAL === "1";
const jobs = serial ? 1 : Math.max(1, Math.min(Number(process.env.RUN_TESTS_JOBS) || 8, run.length));
if (!serial) {
  const tAll = Date.now();
  const pooled = new Array(run.length);
  let cursor = 0;
  const finished = new Map(run.map(([name]) => { let tell; const p = new Promise(r => { tell = r; }); return [name, { p, tell }]; }));
  const handed = async ([name]) => {   // what it reads is ahead of it in SUITES, so already started, and the wait ends
    const reads = READS[name] || [], at = (n) => run.findIndex(s => s[0] === n);
    if (!reads.length || !reads.every(n => at(n) >= 0 && at(n) < at(name))) return {};   // one of them isn't in this run: the suite does its own running
    for (const n of reads) writeOut(joinPath(handover, `${n}.txt`), (await finished.get(n).p).said);
    return { SUITE_OUTPUT_DIR: handover };
  };
  await Promise.all(Array.from({ length: jobs }, async () => { while (cursor < run.length) { const i = cursor++; const env = await handed(run[i]); pooled[i] = await runOne(run[i], env); finished.get(run[i][0]).tell(pooled[i]); } }));
  results.push(...pooled);
  for (const { name, ok, fails, lineCount, crashed, memory, ms } of results) {
    if (memory && !quiet) process.stdout.write(memoryLine(name));   // CCODE-1109
    // ⛔ SAID FIRST AND SAID PLAINLY: everything after the throw was never asked, so the count beside it is a floor
    // and not a total.
    if (crashed && !quiet)
      process.stdout.write(`      ⛔ ${name}: THREW — it stopped where it threw, so every check after that point was never asked. The count below is a floor, not a total.\n`);
    if (fails != null && lineCount && fails !== lineCount && !quiet)
      process.stdout.write(`      ⚠ ${name}: reported total ${fails} ≠ ${lineCount} FAIL lines — read the suite directly\n`);
    if (!quiet) process.stdout.write(`${ok ? "ok  " : "FAIL"}  ${name}${fails ? ` — ${fails} failure(s)` : ""}${process.env.RUN_TESTS_TIMES ? ` (${(ms / 1000).toFixed(1)}s)` : ""}\n`);
  }
  const longest = results.reduce((a, b) => (b.ms > a.ms ? b : a), results[0]);
  if (!quiet) process.stdout.write(`      ${results.length} suites · pool of ${jobs} · ${((Date.now() - tAll) / 1000).toFixed(0)}s wall (longest ${longest?.name} ${((longest?.ms || 0) / 1000).toFixed(0)}s)\n`);
}
for (const [name, cmd, args] of (serial ? run : [])) {
  const t0 = Date.now();
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, env: suiteEnv() });
  const out = (r.stdout || "") + (r.stderr || "");
  const ok = r.status === 0;
  // ⚠️ THE FAILURE COUNT IS READ FROM THE SUITE'S OWN OUTPUT where it prints one, so the table says HOW
  // BADLY rather than just "red" — one red suite among eighteen is a very different morning from six.
  // ⚠️ THE LAST ONE, NOT THE FIRST. A suite prints a per-section "N FAILURE(S)" as it goes and its TOTAL
  // at the end; taking the first match reported content_ci as 24 when the suite's own total was 19, and I
  // repeated that 24 to Erik. A runner that restates a suite's number must restate the number the suite
  // ends on. Cross-checked against the FAIL lines so the two can never quietly disagree again.
  const all = [...out.matchAll(/(\d+)\s+FAILURE\(S\)/gi)];
  const lineCount = (out.match(/^FAIL/gm) || []).length;
  const fails = all.length ? Number(all[all.length - 1][1]) : (ok ? 0 : lineCount || null);
  results.push({ name, ok, fails, lineCount, ms: Date.now() - t0, out });
  if (!ok && outOfMemory(out, r.signal) && !quiet) process.stdout.write(memoryLine(name));   // CCODE-1109
  // ⛔ AND IF THE SUITE'S TOTAL DISAGREES WITH ITS OWN FAIL LINES, SAY SO rather than picking one.
  if (fails != null && lineCount && fails !== lineCount && !quiet)
    process.stdout.write(`      ⚠ ${name}: reported total ${fails} ≠ ${lineCount} FAIL lines — read the suite directly
`);
  if (!quiet) process.stdout.write(`${ok ? "ok  " : "FAIL"}  ${name}${fails ? ` — ${fails} failure(s)` : ""}\n`);
}

/* ══ CCODE-288b — THE RATCHET. ⛔ MY FIRST PRE-PUSH HOOK DEMANDED ALL-GREEN AND BLOCKED EVERY PUSH FOREVER,
   including its own author's, on its first run. This suite carries ~22 KNOWN-RED assertions — content_ci
   17, wiring 4, damage_sensitivity 1, smoke 1 — which are the project's open gaps, tracked deliberately.
   ⚠️ A GATE THAT CAN NEVER PASS IS A GATE EVERYONE LEARNS TO BYPASS, which is worse than no gate: it trains
   the habit of --no-verify. So it blocks on REGRESSION, never on the standing count — the same one-way
   ratchet `wiring_audit` already uses, applied to the whole suite. ══ */
const ratchet = process.argv.includes("--ratchet");
const rebase = process.argv.includes("--rebaseline");
const BASELINE = new URL("../tests/suite_baseline.json", import.meta.url);
// ⛔ A CRASH COUNTED AS ZERO. `tradition_matrix` died on a null at HEAD for a day: a suite that throws prints no
// "N FAILURE(S)" and no FAIL line, so `fails` was null, `lineCount` was 0, and `null ?? 0 ?? 1` is 0 — a dead suite
// read as a green one, and the ratchet waved it through. A non-zero exit is AT LEAST one failure, whatever it printed.
const countOf = (r) => (r.ok ? 0 : Math.max(1, r.fails ?? r.lineCount ?? 0));
if (rebase) {
  const { writeFileSync } = await import("node:fs");
  const out = {
    _note: "⛔ KNOWN-RED COUNTS PER SUITE. `run_tests --ratchet` blocks only when a count RISES or a new suite goes red. ⚠️ Numbers may only go DOWN — lower one by FIXING something, then re-baseline deliberately with `--rebaseline` so the improvement lands as a visible commit.",
    _updatedAt: new Date().toISOString().slice(0, 10),
    suites: Object.fromEntries(results.map(r => [r.name, countOf(r)])),
  };
  writeFileSync(BASELINE, JSON.stringify(out, null, 1) + "\n");
  console.log(`\nbaseline written — known red: ${Object.entries(out.suites).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(" · ") || "none, all green"}`);
  process.exit(0);
}
if (ratchet) {
  const { readFileSync, existsSync } = await import("node:fs");
  if (!existsSync(BASELINE)) {
    console.log("\n⛔ no tests/suite_baseline.json — run: node scripts/run_tests.mjs --rebaseline");
    process.exit(1);
  }
  const base = JSON.parse(readFileSync(BASELINE, "utf8")).suites || {};
  const worse = [], better = [];
  for (const r of results) {
    const now = countOf(r), was = base[r.name];
    if (was === undefined) { if (now > 0) worse.push(`${r.name}: NEW red suite (${now})`); continue; }
    if (now > was) worse.push(`${r.name}: ${was} → ${now}`);
    else if (now < was) better.push(`${r.name}: ${was} → ${now}`);
  }
  console.log("\n" + "-".repeat(64));
  if (better.length) {
    console.log("✅ IMPROVED — re-baseline to lock it in (node scripts/run_tests.mjs --rebaseline):");
    better.forEach(b => console.log("   " + b));
  }
  if (worse.length) {
    console.log("\n⛔ REGRESSION — a count went UP:");
    worse.forEach(w => console.log("   " + w));
    console.log("\n   Fix it, or push with --no-verify if you know why.");
    process.exit(1);
  }
  console.log(`✅ no regression against the baseline · ${results.length} suites ran.`);
  process.exit(0);
}

const bad = results.filter(r => !r.ok);
console.log("\n" + "-".repeat(64));
console.log(`${results.length} suites ran · ${results.length - bad.length} green · ${bad.length} red`);
if (bad.length) {
  console.log("\n⛔ RED, AND EVERY ONE OF THEM RAN — no suite was skipped because an earlier one failed:");
  for (const b of bad) {
    console.log(`\n=== ${b.name}${b.fails ? ` (${b.fails} failure(s))` : ""} ===`);
    const lines = b.out.split("\n").filter(l => /^(FAIL|✗|\s*⚠|Error|.*FAILURE\(S\))/.test(l));
    console.log(lines.slice(0, 12).map(l => "  " + l.slice(0, 160)).join("\n") || "  (exit " + "non-zero" + ", no FAIL lines — read the suite directly)");
    if (lines.length > 12) console.log(`  … and ${lines.length - 12} more`);
  }
  process.exit(1);
}
console.log("All suites green.");
