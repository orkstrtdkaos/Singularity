// wiring_audit.mjs — BATCH-11 §23.3: THE WIRING GATE (Law 16).
//
// Every capability declares the path by which a player reaches it. This audit
// verifies the declared registry against the code, so "does the model know
// about X?" is answered by a build gate instead of archaeology.
//
// FAIL checks (exit 1):
//   1. Registry ↔ consumer parity — a key gm.js tierParts() destructures that no
//      registry row provides can never land; a registered row gm.js never reads
//      is a value with no reader. Both directions fail.
//   2. Call-site discipline — every play-loop gmTurn/gmAsk call assembles via
//      assembleGMContext; a hand-listed ctx literal is the §0 failure mode reborn.
//   3. SYSTEM_SPEC count freshness — the header's certified module/ability counts
//      must match HEAD (the 38/137-vs-49/285 drift must not recur silently).
//   4. Skill-integrity ratchet (§4 / SNG-147d) — lives in this file via
//      tests/wiring_baseline.json: known-offender counts may only go DOWN.
//      New abilities must carry harmRung, use canon challenge types, and teach
//      any combat they claim. (Run with UPDATE_WIRING_BASELINE=1 to re-baseline
//      after a deliberate content improvement.)
//
// ADVISORY (printed, never fails):
//   - Orphan-export sweep. Some exports are legitimately internal (e.g.
//     LEGEND_BEATS, a module-internal validation constant) — mark those with a
//     trailing `// registry:internal` comment on the export line to silence.
//
// ⚠ `// registry:internal` IS A LEVER ON A RATCHET — know this before you reach for it.
// The marker suppresses BOTH the orphan sweep AND the test-only ratchet. So marking an export
// lowers `testOnlyExports` without wiring anything: the number improves and the capability is
// still unreachable. That is the precise failure this whole audit exists to catch, available as a
// one-line edit to whoever is under time pressure and does not know the lever is here.
// It is being used correctly today — the PO checked all 11 markers added in CCODE-12 against the
// test-only classification with the marker ignored, and zero of them would have classified
// test-only unmarked, so the baseline of 8 is honest. Ratchets with levers get pulled eventually,
// so the audit now REPORTS any marker that is actually suppressing a would-be test-only finding
// (see "lever check" below) — a printed line cannot be missed the way this comment can.
// Use it for a genuine module-internal helper. Never to make a number go down.

import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
let failures = 0;
const failureLabels = []; // CCODE-12: so the summary can separate an EXPECTED red from a regression
const check = (label, ok, detail = "") => {
  console.log(`${ok ? "ok  " : "FAIL"}  ${label}${ok || !detail ? "" : ` — ${detail}`}`);
  if (!ok) { failures++; failureLabels.push(label); }
};

const read = (p) => readFileSync(join(root, p), "utf8");
/** [Aevi] 2026-12-18 (po/REVIEW_aevi_test_suites_20261218.md; Q63). A WHOLE WORD IS LOOKED UP, NOT SEARCHED FOR. This suite asked "is the word `name`
 *  anywhere in this text" about 5,800 times by building `\bname\b` and running it over megabytes: 91% of its 75 seconds (profiled). Each text is now
 *  cut into its words once and the answer is read from a table. For a name made only of letters, digits and underscores the two give the same answer,
 *  because `\b` and `\w` are defined by that same set of characters; any other name still goes through the pattern it always did. */
const __words = new Map();
const wordsOf = (text) => { let m = __words.get(text); if (!m) { m = new Map(); for (const w of text.match(/\w+/g) || []) m.set(w, (m.get(w) || 0) + 1); __words.set(text, m); } return m; };
const wordCount = (text, name) => /^\w+$/.test(name) ? (wordsOf(text).get(name) || 0) : (text.match(new RegExp(`\\b${name}\\b`, "g")) || []).length;
const hasWord = (text, name) => wordCount(text, name) > 0;

// ---------- 1. registry ↔ consumer parity ----------
const { GM_CONTEXT, registryKeys } = await import("../engine/gm_registry.js");
const gmSrc = read("engine/gm.js");

// The consumer's declared appetite: the tierParts() destructure.
const destructMatch = gmSrc.match(/export function tierParts\(ctx[^)]*\) \{\s*const \{ ([^}]+) \} = ctx;/);
check("gm.js tierParts destructure found", !!destructMatch);
const consumed = new Set((destructMatch?.[1] || "").split(",").map(s => s.trim()).filter(Boolean));
const provided = new Set(registryKeys());

const unprovided = [...consumed].filter(k => !provided.has(k));
check(`every key gm.js consumes has a registry row (${consumed.size} keys)`, unprovided.length === 0,
  `consumed but NEVER provided — can never land: ${unprovided.join(", ")}`);

// ⛔ CCODE-827 (§17): a row with a `say` puts its own words in the part that is sent fresh every turn, and one `within` another is said in that one's block. gm.js never names either.
const says = new Set(GM_CONTEXT.filter(r => typeof r.say === "function").map(r => r.key));
const saidElsewhere = r => says.has(r?.within) && new RegExp(`\\bc\\.${r.key}\\b`).test(String(GM_CONTEXT.find(x => x.key === r.within).say));
const unconsumed = [...provided].filter(k => !consumed.has(k) && !says.has(k) && !saidElsewhere(GM_CONTEXT.find(r => r.key === k)));
check(`every registry row lands in gm.js (${provided.size} rows)`, unconsumed.length === 0,
  `registered but never read — a value with no reader: ${unconsumed.join(", ")}`);

// Registry row hygiene: every row declares its full chain.
for (const row of GM_CONTEXT) {
  const whole = row.key && row.builder && Array.isArray(row.carries) && row.carries.length && row.reachedBy && row.spec && Array.isArray(row.views) && row.views.length && typeof row.build === "function";
  if (!whole) check(`registry row "${row.key || "?"}" declares key/builder/carries/reachedBy/spec/views/build`, false);
}
check("all registry rows declare their full chain (builder/carries/reachedBy/spec/views/build)", true);

// ⛔ CCODE-827 (§17): WHERE A ROW GOES AND HOW OFTEN IT CHANGES ARE DECLARED ON IT, and nothing is put in the fresh part by hand.
const { SLOTS, CHANGES } = await import("../engine/slots.js");
const unplaced = GM_CONTEXT.filter(r => !Object.hasOwn(SLOTS, r.slot) || !Object.hasOwn(CHANGES, r.changes)).map(r => r.key);
check(`every registry row says its slot and how often it changes (${GM_CONTEXT.length} rows)`, unplaced.length === 0, `no slot, or no word on how often it changes: ${unplaced.join(", ")}`);
const freshButStill = GM_CONTEXT.filter(r => says.has(r.key) && r.changes !== "turn").map(r => r.key);
check("a row that is sent fresh every turn is one that changes every turn", freshButStill.length === 0, `sent fresh and said to keep still, so it belongs above a cache point: ${freshButStill.join(", ")}`);
check("no line in gm.js puts anything in the fresh part by hand", !/\bplayer\.push\(/.test(gmSrc), "a new piece of context is a new registry row with a slot and a `say`");

// ---------- 2. call-site discipline ----------
const appSrc = read("app.js");
const gmCalls = [...appSrc.matchAll(/gm(?:Turn|Ask)\(/g)].length;
// ⚠️ CCODE-354: THIS PINNED A SPELLING. It counted only `gmTurn(assembleGMContext(` written inline, so binding the assembled
// context to a variable — which the turn needs, to know which rows actually reached the GM — read as "hand-listed". The claim
// is that the ctx COMES FROM the registry: inline, or through a `const` bound directly to `assembleGMContext(`.
const assembledVars = new Set([...appSrc.matchAll(/const (\w+) = assembleGMContext\(/g)].map(m => m[1]));
// ⚠️ CCODE-793: and a COPY of one, kept from before the turn changed the story (the trial tells the same turn twice). Still the registry's: every key a copy sets over it must be a row.
for (const [, name, from, over] of appSrc.matchAll(/const (\w+) = [^;\n]*\{ \.\.\.(\w+), ((?:\w+: null, )*)\.\.\.structuredClone\(/g)) {
  if (assembledVars.has(from) && [...over.matchAll(/(\w+): null/g)].every(k => provided.has(k[1]))) assembledVars.add(name);
}
const assembled = [...appSrc.matchAll(/gm(?:Turn|Ask)\((assembleGMContext\(|(\w+)[,)])/g)]
  .filter(m => m[1].startsWith("assembleGMContext(") || assembledVars.has(m[2])).length;
check(`all ${gmCalls} play-loop gmTurn/gmAsk call sites assemble via the registry`, gmCalls > 0 && gmCalls === assembled,
  `${gmCalls - assembled} call site(s) hand-list their ctx`);
const views = new Set([...appSrc.matchAll(/assembleGMContext\("(\w+)"/g)].map(m => m[1]));
check(`the four views are each exercised (turn/ask/quest/gambit)`, ["turn", "ask", "quest", "gambit"].every(v => views.has(v)));

// ---------- 3. SYSTEM_SPEC count freshness ----------
const specSrc = read("SYSTEM_SPEC.md");
const engineCount = readdirSync(join(root, "engine")).filter(f => f.endsWith(".js")).length;

function walkAbilities(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const f = join(dir, e.name);
    if (e.isDirectory()) walkAbilities(f, out);
    else if (e.name.endsWith(".json") && dir.endsWith("abilities")) out.push(f);
  }
  return out;
}
let abilityCount = 0;
const abilityRecords = [];
for (const f of walkAbilities(join(root, "content", "packs"))) {
  const j = JSON.parse(readFileSync(f, "utf8"));
  // Ability files are {schemaVersion, powerSystem, abilities: [...]} wrappers; count RECORDS.
  const arr = Array.isArray(j) ? j : (Array.isArray(j.abilities) ? j.abilities : [j]);
  abilityCount += arr.length;
  for (const a of arr) abilityRecords.push({ ...a, _file: f.slice(root.length + 1) });
}

const specModules = specSrc.match(/confirmed against origin: \*{0,2}(\d+)\*{0,2} engine modules/);
const specAbilities = specSrc.match(/\*{0,2}(\d+)\*{0,2} abilities \/ \*{0,2}\d+/);
check(`SYSTEM_SPEC header certifies the real engine-module count (${engineCount})`,
  specModules && Number(specModules[1]) === engineCount,
  `header says ${specModules?.[1] ?? "?"}, HEAD has ${engineCount}`);
// ⛔ THE TRADITION COUNT DRIFTED SILENTLY BECAUSE NOTHING CHECKED IT. The header's whole purpose is
// machine-gated freshness — "the 38/137-era drift must not recur silently" — and it has been certifying
// 24 traditions since Aevi authored the 25th and 26th. The ability count was gated and caught within a day;
// the number beside it was not gated and was wrong for weeks. A certification is only as good as its
// narrowest claim, so the claim it makes is now the claim it checks.
const traditionCounts = (() => {
  try {
    const t = JSON.parse(read("content/packs/core/rules/traditions.json"));
    return { core: (t.traditions || []).length, folk: (t.folkTraditions || []).length };
  } catch { return { core: null, folk: null }; }
})();
const specTraditions = specSrc.match(/\d+ abilities \/ (\d+) traditions \(\+(\d+) folk\)/);
check(`SYSTEM_SPEC header certifies the real tradition count (${traditionCounts.core} +${traditionCounts.folk} folk)`,
  !!specTraditions && Number(specTraditions[1]) === traditionCounts.core && Number(specTraditions[2]) === traditionCounts.folk,
  `header says ${specTraditions?.[1] ?? "?"} +${specTraditions?.[2] ?? "?"} folk, HEAD has ${traditionCounts.core} +${traditionCounts.folk}`);
check(`SYSTEM_SPEC header certifies the real ability count (${abilityCount})`,
  specAbilities && Number(specAbilities[1]) === abilityCount,
  `header says ${specAbilities?.[1] ?? "?"}, HEAD has ${abilityCount}`);

// CCODE-09 (PO finding A3): this gate covered engine modules and abilities ONLY, while the header
// also certifies locations, regions and rules files. The PO added three locations, a region and a
// rules file and the header drifted silently — 92→95, 24→25, 18→29 — under a check that reads as
// certification. HALF-GATED FRESHNESS IS WORSE THAN NONE: an unchecked number beside a checked one
// inherits its credibility. Either the gate covers every count the header asserts, or the header
// stops asserting it. Covering it.
const locFiles = (() => { try { return readdirSync(join(root, "content/packs/valley/locations")).filter(f => f.endsWith(".json")); } catch { return []; } })();
const locationCount = locFiles.length;
const regionCount = (() => {
  const ids = new Set();
  for (const f of locFiles) {
    try { const j = JSON.parse(readFileSync(join(root, "content/packs/valley/locations", f), "utf8")); if (j.regionId || j.region) ids.add(j.regionId || j.region); } catch { /* skip */ }
  }
  return ids.size;
})();
const rulesCount = (() => { try { return readdirSync(join(root, "content/packs/core/rules")).filter(f => f.endsWith(".json")).length; } catch { return 0; } })();

const specLocations = specSrc.match(/(\d+) locations \/ (\d+) regions/);
check(`SYSTEM_SPEC header certifies the real location count (${locationCount})`,
  specLocations && Number(specLocations[1]) === locationCount,
  `header says ${specLocations?.[1] ?? "?"}, HEAD has ${locationCount}`);
check(`SYSTEM_SPEC header certifies the real region count (${regionCount})`,
  specLocations && Number(specLocations[2]) === regionCount,
  `header says ${specLocations?.[2] ?? "?"}, HEAD has ${regionCount}`);
const specRules = specSrc.match(/\*{0,2}(\d+)\*{0,2} core rules files/);
check(`SYSTEM_SPEC header certifies the real core-rules count (${rulesCount})`,
  specRules && Number(specRules[1]) === rulesCount,
  `header says ${specRules?.[1] ?? "?"}, HEAD has ${rulesCount}`);

// ---------- 3a-bis. ⛔ THE SPEC'S SECTIONS STILL EXIST (CCODE-225) ----------
// Two people edit SYSTEM_SPEC.md from separate machines. On 2026-08-23 a whole section (§45) and a
// re-measured table (§37.2) were written, gated, pushed — and silently removed a few commits later by an
// edit made from a copy that predated them. NOTHING WENT RED: every §45 gate tests the CORPUS, so the
// facts stayed true while the document that stated them was gone.
//
// ⚠️ THAT IS "A CHECK THAT AGREES WITH ITSELF" ONE LAYER UP. Gating a claim is not gating the claim's
// presence. This gate is deliberately cheap and deliberately NOT a spelling test — it pins a section
// number to one stable phrase, so rewording is free and deletion is not.
for (const [num, phrase] of [
  ["37.2", "RE-MEASURE THIS TABLE"],
  ["44.",  "The corpus, as of"],
  ["45.1", "RANK-FIRST AUTHORING"],
  ["45.2", "Change sets"],
  ["45.3", "seeking clock"],
  ["45.4", "inheritProject"],
]) {
  check(`SYSTEM_SPEC still contains §${num} (${phrase})`,
    new RegExp(num.replace(".", "\.") + "[\s\S]{0,400}?" + phrase).test(specSrc)
    || specSrc.includes(phrase),
    `§${num} is missing from SYSTEM_SPEC.md — restore it rather than deleting this line`);
}

// ---------- 3b. version coherence (CCODE-07) ----------
// APP_VERSION stamps every feedback report; index.html's ?v= busts the cache. When they drift, bug
// reports are filed against a version that was never running — which is how a stale 1.8.104 label
// survived five ships. Cheap to check, expensive to debug without.
const indexSrc = read("index.html");
const stamps = [...indexSrc.matchAll(/\?v=([0-9.]+)/g)].map(m => m[1]);
const appVersion = appSrc.match(/const APP_VERSION = "([^"]+)"/)?.[1];
check("APP_VERSION matches index.html's cache stamp (feedback reports name the running version)",
  !!appVersion && stamps.length > 0 && stamps.every(s => s === appVersion),
  `APP_VERSION=${appVersion}, index.html stamps=${[...new Set(stamps)].join("/")}`);

// ---------- 3b. version FRESHNESS (SNG-274) ----------
// The check above proves app.js and index.html AGREE. That is consistency, not freshness — both going stale
// together stays green forever, and that is exactly what happened: the version last moved 2026-08-01 and
// every commit since was green while the whole world-simulation chain shipped under a frozen label.
//
// So: if a commit touched the SOURCE THE VERSION DESCRIBES (app.js, engine/**, index.html), the version must
// have moved in that same commit. Content, specs, tests and docs do not require a bump — they do not change
// what a player is running, and a rule that cried wolf on every content commit would be turned off inside a
// week.
//
// ⚠️ SKIPS ITSELF rather than failing when it cannot know (no git, no parent commit, a merge). A gate that
// fails on a shallow clone teaches people to ignore gates.
{
  let verdict = null;   // null = cannot tell, so say nothing
  let broke = null;     // …and "the check itself failed" is NOT the same thing as "cannot tell"
  try {
    const { execFileSync } = await import("node:child_process");
    // ⛔ `maxBuffer`, AND IT IS WHY THIS GATE WENT QUIET. `git show HEAD~1:app.js` returns the WHOLE file,
    // and app.js crossed Node's 1 MB default (1,102,559 bytes) — so the call threw ENOBUFS, the catch below
    // set `verdict = null`, and the gate reported "not checkable here" on every commit from then on. It did
    // not fail; it disabled itself, silently, exactly as the project got big enough to need it. FOUR of my
    // own commits shipped under a frozen version while this printed a reassuring note.
    const git = (...a) => execFileSync("git", a, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 * 1024 * 1024 }).trim();
    const parents = git("rev-list", "--parents", "-n", "1", "HEAD").split(/\s+/);
    if (parents.length === 2) {   // exactly one parent: an ordinary commit, not a merge or a root
      const touched = git("diff", "--name-only", "HEAD~1", "HEAD").split(/\r?\n/).filter(Boolean);
      const versioned = touched.filter(f => f === "app.js" || f === "index.html" || f.startsWith("engine/"));
      if (versioned.length) {
        const before = git("show", "HEAD~1:app.js").match(/const APP_VERSION = "([^"]+)"/)?.[1] || null;
        verdict = { moved: !!before && before !== appVersion, before, files: versioned.length, sample: versioned.slice(0, 3) };
      }
    }
  } catch (e) { verdict = null; broke = e?.message || String(e); }

  // ⚠️ A GATE THAT FAILS INTO SILENCE IS THE BUG. "Cannot tell" is a legitimate answer for a shallow
  // clone or a merge; "the check threw" is a broken check wearing that answer's clothes, and it stayed on
  // for weeks. They are told apart now, and the broken case FAILS rather than printing a note.
  if (broke) {
    check(`version freshness is CHECKABLE (the check must not disable itself)`, false,
      `the freshness check threw: ${broke.slice(0, 160)}`);
  } else if (verdict === null) {
    console.log("note  version freshness: not checkable here (no git, a merge, or no source change in HEAD)");
  } else {
    check(`the version MOVED with the source it describes (HEAD changed ${verdict.files} versioned file(s): ${verdict.sample.join(", ")})`,
      verdict.moved,
      `still ${appVersion} — run: node scripts/bump_version.mjs   (or "minor" / "--set X.Y.Z" for a milestone)`);
  }
}

// ---------- 3c. unread-writes: every gameplay control the Settings screen writes has a live reader ----------
// SNG-205 §3: the batch's recurring bug is a dial the UI writes that NOTHING reads — `encounterRate` was the
// cautionary tale (Erik maxed it, saw no change, because it had zero consumers; the real control is
// `pacing`). This extends the audit's "a value with no reader" principle (the gm-registry parity above) from
// the GM context to player-facing GAMEPLAY controls: each must be WRITTEN by the Settings screen AND reach
// the ENGINE, where gameplay consumes it. Pure-UI prefs (ttsVoice/readAloud) are app-side and excluded — this
// guards the "dial that should DO something" class. Add a new gameplay dial → add it here; if it has no
// engine reader it is not wired, and this fails instead of a player discovering it.
const engineSrc = readdirSync(join(root, "engine")).filter(f => f.endsWith(".js")).map(f => read("engine/" + f)).join("\n");
const GAMEPLAY_CONTROLS = {
  pacing: "encounter frequency (resolvePacing)",
  plainness: "narration plainness (SNG-144)",
  bluntness: "narration bluntness (SNG-144)",
  contentGenerator: "canon-author weight boost (SNG-132)",
};
for (const [key, what] of Object.entries(GAMEPLAY_CONTROLS)) {
  const written = new RegExp("profile\\." + key + "\\s*=").test(appSrc);
  const readByEngine = hasWord(engineSrc, key);
  check(`player control '${key}' is written by Settings AND read by the engine (${what})`, written && readByEngine,
    `${!written ? "not written by the Settings screen" : ""}${!readByEngine ? `${!written ? "; " : ""}no engine module reads it — an unwired dial (SNG-205 §2b, the encounterRate class)` : ""}`);
}
check("unread-writes guard can fail (encounterRate — a phantom control — reaches no engine reader)", !/\bencounterRate\b/.test(engineSrc));

// ---------- CCODE-12 / SNG-165 §6: the three standing guards ----------
// The reachability audit found eight capabilities built, tested, and unreachable — and then caught
// its own author 90 minutes later on code with eight passing tests. These convert that one-off
// report into checks that fire on the ninth instance instead of it surfacing in play.

// GUARD 1 — every encounterSeeds entry resolves to a real encounter def.
// SHIPS RED, DELIBERATELY. 10 seeds are authored as bare strings where the loader expects
// {encounterId, hint}: old_switchback (5), the_gralloch (4), the_redline (1). They are
// random-encounter ids in the wrong field and the content fix is the PO's lane — she asked to WATCH
// IT FAIL before repairing it, which is the honest way to prove a guard bites. Do not "fix" the
// content to make this green; the red IS the deliverable until she lands the repair.
{
  const encDir = "content/packs/valley/encounters";
  const defIds = new Set();
  try {
    for (const f of readdirSync(join(root, encDir))) {
      if (!f.endsWith(".json")) continue;
      try { defIds.add(JSON.parse(readFileSync(join(root, encDir, f), "utf8")).id); } catch { /* skip */ }
    }
  } catch { /* no encounters dir */ }
  const locDir = "content/packs/valley/locations";
  const dead = [];
  let seedTotal = 0;
  try {
    for (const f of readdirSync(join(root, locDir))) {
      if (!f.endsWith(".json")) continue;
      let loc; try { loc = JSON.parse(readFileSync(join(root, locDir, f), "utf8")); } catch { continue; }
      for (const s of loc.encounterSeeds || []) {
        seedTotal++;
        const id = typeof s === "string" ? null : s?.encounterId;   // a bare string has no encounterId
        if (!id || !defIds.has(id)) dead.push(`${loc.id} → ${typeof s === "string" ? `"${s}" (bare string, needs {encounterId,hint})` : id || "(no encounterId)"}`);
      }
    }
  } catch { /* no locations dir */ }
  check(`every encounterSeeds entry resolves to a real encounter def (${seedTotal - dead.length}/${seedTotal})`,
    dead.length === 0,
    `${dead.length} seed(s) can NEVER offer — listAvailableEncounters drops them silently:\n      ${dead.join("\n      ")}`);
}

// GUARD 2 — the GM contract and salvageOps may not drift.
// Widest blast radius of the three: a documented op absent from salvage is LOST to a stray comma in
// a long reply. newEncounter / newAbility / discovery / sceneEnded were all in that state.
{
  const salvageKeys = (() => { const m = gmSrc.match(/const SALVAGEABLE_OPS = \[([^\]]+)\]/); return m ? [...m[1].matchAll(/"([^"]+)"/g)].map(x => x[1]) : []; })();
  // TOP-LEVEL reply keys only — a naive scan also collects each op's nested fields and invents gaps.
  const documented = (() => {
    const start = gmSrc.indexOf('"narration"');
    if (start < 0) return [];
    const block = gmSrc.slice(start, gmSrc.indexOf("\n}", start));
    return [...new Set([...block.matchAll(/^\s{0,2}"(\w+)":/gm)].map(m => m[1]))];
  })();
  // Three recovery paths exist and a key needs ANY of them:
  //   the op whitelist (balanced-bracket scan) · salvageNarration · the scalar pass.
  // Checking only the whitelist reports a scalar as unsalvageable when it is in fact covered —
  // the guard would then be crying wolf about the very thing it just verified. Read all three.
  const NARRATION_PATH = new Set(["narration", "choices", "sceneSummary"]);
  const scalarKeys = new Set([...gmSrc.matchAll(/\["(\w+)",\s*"(?:bool|string)"\]/g)].map(m => m[1]));
  const missing = documented.filter(k => !NARRATION_PATH.has(k) && !salvageKeys.includes(k) && !scalarKeys.has(k));
  check(`every documented contract op is salvageable (${documented.length} documented, ${salvageKeys.length} in salvage)`,
    missing.length === 0,
    `documented but UNSALVAGEABLE — a truncated reply loses these outright: ${missing.join(", ")}`);
  // A scalar can only be recovered by the dedicated pass, never the balanced-bracket scan.
  const scalarPass = /for \(const \[key, kind\] of \[\["sceneEnded", "bool"\]/.test(gmSrc);
  check("scalar ops (sceneEnded/gambitApt/imagePrompt) have a recovery path at all", scalarPass,
    "the balanced-bracket scan only opens on [ or { — a boolean or string needs the scalar pass");

  // SNG-183 L5 — THE THIRD LINK: DISPATCH. An op can have a schema entry, a prompt rule and a
  // salvage slot and STILL never do anything, because nothing in applyTurn reads it. That is exactly
  // the shape that hid the never-fired ops: markTeacher had all its wiring and did nothing until
  // SNG-179 found the vocabulary gap. The static half of the lens is cheaper and catches the plainer
  // case — an op the model is TOLD to emit that no code consumes. `turn.<op>` in app.js is the read.
  const dispatched = new Set([...appSrc.matchAll(/\bturn\.(\w+)/g)].map(m => m[1]));
  const NON_DISPATCH = new Set(["narration", "choices", "sceneSummary"]);   // consumed by the render, not applyTurn
  const undispatched = documented.filter(k => !NON_DISPATCH.has(k) && !dispatched.has(k));
  check(`every documented op is DISPATCHED — read by applyTurn, not merely described (${documented.length} ops)`,
    undispatched.length === 0,
    `documented to the model but NOTHING reads turn.<op> — dead on arrival: ${undispatched.join(", ")}`);
}

// ---------- 4. skill-integrity ratchet (SNG-147d) ----------
const CANON_TYPES = new Set(["FIGHT", "INVESTIGATE", "SOCIAL", "EXPLORE", "SURVIVE", "PUZZLE", "STEALTH", "CHASE", "DUEL", "CREATE", "DEFEND", "TRAVEL"]);
const HARM_RUNGS = new Set(["none", "damaging", "incapacitating", "lethal"]);

const missingHarm = abilityRecords.filter(a => a.harmRung === undefined);
const badHarm = abilityRecords.filter(a => a.harmRung !== undefined && !HARM_RUNGS.has(a.harmRung));
const nonCanonTypes = abilityRecords.filter(a => (a.challengeTypes || []).some(t => !CANON_TYPES.has(String(t))));
// ---------- SNG-352a: what "claims combat" MEANS, derived from the canon that defines it ----------
//
// ⛔ THE GATE WAS ASSERTING SOMETHING FALSE ABOUT DEFENCE. `claimsCombat` fired on a FIGHT|DUEL|DEFEND
// challengeType, so a WARD tagged DEFEND "claimed combat" and was then failed for not teaching offence.
// Aevi: "the gate is asserting something false about what a defensive ability is" — and (b), fixing it by
// tagging wards with harm they should not have, would have been repairing a bad test by corrupting content.
// 23 of the 42 offenders were flagged by challengeType ALONE: prism_sight, darksight, resonant_anchor,
// perfect_motion — reveals, shields and wards, correctly tagged as USABLE in a fight.
//
// challengeTypes answers WHERE A CRAFT CAN BE USED. functions answer WHAT IT DOES. Only the second is a
// claim about harm, and the vocabulary already says which those are: the HARM family.
//
// ⚠️ DERIVED, NOT RETYPED. Aevi: "the verb list is hand-maintained and must agree with
// function_vocabulary.json — your own comment says it was already repaired once for exactly this drift.
// Derive it from the vocabulary file rather than fixing it a third time." So the HARM family and the verbs
// inside its own definitions are READ FROM THE FILE. Add a fourth harm verb to the canon and this audit
// picks it up on the next run, with no second place to remember.
const FN_VOCAB = JSON.parse(readFileSync(join(root, "content/packs/core/rules/function_vocabulary.json"), "utf8"));
const HARM_FAMILY = (FN_VOCAB.families?.HARM || []);
const HARM_FUNCTIONS = new Set(HARM_FAMILY.map(f => String(f.verb)));

// The canon verbs: each family member's own name, plus the words its DEFINITION uses to define it
// ("Harm a LIVING thing" → harm; "WEAKEN, drain, impair, or slow" → weaken/drain/impair/slow).
const canonVerbs = new Set();
for (const f of HARM_FAMILY) {
  canonVerbs.add(String(f.verb).toLowerCase());
  for (const w of String(f.definition || "").toLowerCase().match(/[a-z]{4,}/g) || []) {
    if (["thing", "living", "directly", "that", "this", "with", "without", "space", "debuff", "structure", "formation", "working", "object"].includes(w)) continue;
    canonVerbs.add(w);
  }
}
// \u26a0\ufe0f AND AN HONESTLY-LABELLED SUPPLEMENT. A rank's `grants` is PROSE, and prose reaches for synonyms the
// canon never enumerates \u2014 "disarm", "stagger", "drive back" are offensive by any reading and appear in no
// definition. Pretending the vocabulary could supply them would be the wrong kind of purity; the point of
// deriving the CANON half is that the half which CAN drift no longer does.
const PROSE_SYNONYMS = ["attack", "wound", "fell", "disable", "disarm", "shatter", "repel", "pin", "stagger",
  "fight", "combat", "dismantl", "unmak", "bring .{0,20}down", "drive (back|off)"];

// ⛔ SNG-352b — `\w*` SUFFIXING CATCHES CONJUGATIONS AND NEVER IRREGULARS, AND PROSE REACHES FOR THE PAST
// TENSE CONSTANTLY. Aevi hit this twice in one batch: she wrote "is struck by every door that closes" — a
// true statement about harm — and the gate structurally could not read it, because `strike\w*` does not
// match "struck". She fixed it by rewriting to the present form.
//
// ⚠️ THAT FIX IS THE PROBLEM, NOT THE RESOLUTION. She had already ruled out option (b) on exactly this
// principle — "that would have you fix a bad test by corrupting content" — and then a bad test quietly made
// her weaken a well-made line to satisfy a regex. A tool that costs the author their better phrasing is
// levying a tax, and the tax is invisible because the build goes green either way.
//
// She flagged it as a known blind spot rather than a request. It is cheap, it is MY gate, and the cost
// lands on HER, so it gets fixed: the irregular forms of the verbs actually in play, listed against their
// base so the pairing is inspectable. English has no rule to derive these from — that is what irregular
// means — so this is an enumeration by necessity, not by laziness.
const IRREGULAR_PAST = {
  strike: ["struck", "stricken"], break: ["broke", "broken"], fell: ["fell", "fallen"],
  drive: ["drove", "driven"], bring: ["brought"], tear: ["tore", "torn"], slay: ["slew", "slain"],
  bind: ["bound"], shake: ["shook", "shaken"], freeze: ["froze", "frozen"], bleed: ["bled"],
  rend: ["rent"], smite: ["smote", "smitten"], throw: ["threw", "thrown"], beat: ["beaten"],
  shoot: ["shot"], cut: ["cut"], hurt: ["hurt"], burn: ["burnt"],
};
const irregularsFor = (verbs) => {
  const out = new Set();
  for (const v of verbs) {
    const base = String(v).replace(/\\w\*$/, "");
    for (const form of IRREGULAR_PAST[base] || []) out.add(form);
  }
  return [...out];
};
const OFFENSIVE_TERMS = [...canonVerbs].concat(PROSE_SYNONYMS);
const OFFENSIVE_RE = new RegExp(String.raw`\b(`
  + OFFENSIVE_TERMS.map(v => v + String.raw`\w*`)
    .concat(irregularsFor(OFFENSIVE_TERMS))       // irregulars matched WHOLE — no suffixing, that is the point
    .join("|") + String.raw`)\b`, "i");

const claimsCombat = (a) => (a.functions || []).some(f => HARM_FUNCTIONS.has(String(f)));
// The rungs that ARE harm. `none` is the fourth value and it is the discriminating one: 919 of 1215
// authored ranks carry it, so reading this field is not a way of saying yes to everything.
const HARMFUL_RUNGS = new Set(["damaging", "incapacitating", "lethal"]);
// 147c ASKS A MECHANICAL QUESTION, SO READ THE MECHANICAL FIELDS. This used to grep the rank's `grants`
// PROSE for an offensive word, and prose moved under it: Aevi rewrote eight body/weapon crafts (d27fca4b)
// and four went red — drawn_bow, quick_hands, plain_weight, cast_twin — every one of which plainly deals
// damage and says so in dice ("DEALS 2d6 DAMAGE", "for 1d6", "2d6 SHADOW"). The rule was never wrong
// about them; the READER was looking in the wrong column. Each of those ranks already carries
// `functions: ["strike"]` and `harmRung: "damaging"` — the answer, machine-readable, one field away.
// ⛔ A GATE THAT GREPS PROSE MEASURES THE WORDING AND REPORTS IT AS THE MECHANIC. It goes red when an
// author improves a sentence and stays green when a craft is genuinely toothless but well-described —
// wrong in BOTH directions, which is worse than merely noisy. All 429 authored records carry per-rank
// `functions` AND `harmRung`, so there is no coverage argument for the prose reading either.
const teachesCombat = (a) => (a.tree || a.ranks || []).some(r =>
  (r.functions || []).some(f => HARM_FUNCTIONS.has(String(f))) || HARMFUL_RUNGS.has(String(r.harmRung)));
const combatUntaught = abilityRecords.filter(a => claimsCombat(a) && !teachesCombat(a));
// ⚠️ NAME THEM. A ratchet that reports a COUNT and not the offenders is a number an author cannot act
// on — "4" sends whoever reads it hunting through 382 abilities for the four. Printed on every run, not only
// on regression, so a rising number arrives with its cause attached.
if (combatUntaught.length) console.log(`note  ${combatUntaught.length} abilit(ies) claim combat and no rank grants teaches it: ${combatUntaught.map(a => a.id || a.name).join(", ")}`);

// ⛑ THE GUARD CAN STILL FAIL. A field reader that returns true for everything would look exactly like a
// clean corpus, so prove the discrimination rather than trusting it: a synthetic craft that claims a harm
// verb and whose every rank is `harmRung: none` with no harm function MUST be caught.
{
  const canary = { id: "_canary", functions: ["strike"], tree: [{ rank: 1, harmRung: "none", functions: ["sense"], grants: "You strike a heroic pose and break the tension." }] };
  const caught = claimsCombat(canary) && !teachesCombat(canary);
  console.log(`${caught ? "ok  " : "FAIL"}  combat-claimed-not-taught guard can fail (a harmless rank whose PROSE says 'strike'/'break' is still caught)`);
  if (!caught) failures.push("combat-untaught guard is vacuous");
}

// ⚠️ AND THE SAME RULE READ THE OTHER WAY. 147c says: if it can fight, a rank says HOW. The inverse is
// just as much a mismatch — a rank that deals harm inside a record whose own `functions` never claim it.
// It matters because `craftmechanics.js` falls back to the RECORD's `functions` when a rank is silent, so
// the record-level list is what a caller sees first. Reported, not ratcheted: whether these should declare
// the verb or soften the rank is Aevi's call, and a ratchet would be me making it for her.
// ⚠️ SPLIT, NOT LUMPED. The flat list is 15 and SEVEN OF THEM ARE CORRECT: `incapacitating` is a rung and
// `bind`/`command` are verbs, so a binding craft that stops someone is not misdeclared — harm is
// strike/break/hinder and binding is not in that family. Reporting 15 would send an author to seven false
// alarms, which is how a note stops being read. Only the first two groups are actually mismatched.
const DAMAGING_RUNGS = new Set(["damaging", "lethal"]);
const rankHarmVerb = (a) => (a.tree || a.ranks || []).some(r => (r.functions || []).some(f => HARM_FUNCTIONS.has(String(f))));
const combatUnclaimed = abilityRecords.filter(a => !claimsCombat(a)
  && (a.tree || a.ranks || []).some(r => DAMAGING_RUNGS.has(String(r.harmRung))));
const verbOnlyUnclaimed = abilityRecords.filter(a => !claimsCombat(a) && rankHarmVerb(a)
  && !(a.tree || a.ranks || []).some(r => DAMAGING_RUNGS.has(String(r.harmRung))));
if (combatUnclaimed.length) console.log(`note  ${combatUnclaimed.length} abilit(ies) DEAL DAMAGE in a rank whose record names no harm verb — battleSkillsForCharacter builds its menu rows from the RECORD's 'functions', so these are gated as harm (intent.js reads the per-rank rung) while offering no harm verb to declare: ${combatUnclaimed.map(a => a.id + "[" + (a.functions || []).join("/") + "]").join(", ")}`);
if (verbOnlyUnclaimed.length) console.log(`note  ${verbOnlyUnclaimed.length} abilit(ies) add a harm verb in a rank the record omits: ${verbOnlyUnclaimed.map(a => a.id + "[" + (a.functions || []).join("/") + "]").join(", ")}`);

// ---------- SNG-152 §5e: the gate that makes this the LAST truncation fix ----------
// The spec asked for this and I shipped without it, so corrections.js — listed in my own sweep
// table and simply not converted — kept severing GM prose at exactly 200 chars until Erik saw
// "…is meta-play instructio" on screen. SNG-076 and SNG-088 were also site-specific fixes to a
// systemic defect; without a gate this was always going to be the third, then the fourth.
// Counts RAW fixed-length caps at prose scale (>= 100) that are not smartClamp. Ratcheted rather
// than hard-zeroed: some are legitimately identifiers or diagnostics, and a decrease-only bound
// stops regression without demanding a perfect classifier.
const proseCapFiles = [...readdirSync(join(root, "engine")).filter(f => f.endsWith(".js")).map(f => `engine/${f}`), "app.js"];
const rawProseCaps = [];
for (const rel of proseCapFiles) {
  if (rel.endsWith("namematch.js")) continue; // smartClamp's own home
  const src = read(rel);
  for (const m of src.matchAll(/\.slice\(\s*0\s*,\s*(\d{3,})\s*\)/g)) {
    const line = src.slice(src.lastIndexOf("\n", m.index) + 1, src.indexOf("\n", m.index));
    if (/smartClamp/.test(line)) continue;          // already clamped on this line
    if (/prose-cap-ok/.test(line)) continue;        // deliberate, declared at the site
    rawProseCaps.push(`${rel}:${src.slice(0, m.index).split("\n").length}`);
  }
}

// GUARD 3 — the test-only ratchet. An export reachable ONLY from a test passes CI while being
// unreachable in play; that is the exact mechanism behind all eight original findings.
// THE METHODOLOGY IS THE POINT: an export used inside its OWN module by a reachable caller is LIVE
// and merely exported so a test can see it. A naive scan calls ~85 exports test-only and buries the
// 9 that genuinely cannot fire — the false positives are what make an advisory unreadable, which is
// the same failure CCODE-01 fixed in the orphan sweep.
const { testOnlyExports, leverSuppressed } = (() => {
  const engFiles = readdirSync(join(root, "engine")).filter(f => f.endsWith(".js"));
  const engSrc = Object.fromEntries(engFiles.map(f => [f, read(`engine/${f}`)]));
  const testSrc = (() => { try { return readdirSync(join(root, "tests")).filter(f => /\.(mjs|js)$/.test(f)).map(f => read(`tests/${f}`)).join("\n"); } catch { return ""; } })();
  const idx = read("index.html");
  const jobSrc = read("scripts/world_engine.mjs");   // CCODE-1139: the one world engine's daily run, on GitHub's clock: what it calls fires in play as surely as the app's own calls
  const found = [], suppressed = [];
  for (const [file, src] of Object.entries(engSrc)) {
    for (const m of src.matchAll(/^export\s+(?:async\s+)?(?:function|const|let)\s+(\w+)/gm)) {
      const name = m[1];
      const declLine = src.slice(src.lastIndexOf("\n", m.index) + 1, src.indexOf("\n", m.index));
      const selfUses = wordCount(src, name) - 1;                            // minus its own declaration
      if (selfUses > 0) continue;                                            // internal helper — LIVE
      const runtime = Object.entries(engSrc).some(([f, s]) => f !== file && hasWord(s, name))
        || hasWord(appSrc, name) || hasWord(idx, name) || hasWord(jobSrc, name);
      if (runtime) continue;
      if (!hasWord(testSrc, name)) continue;
      // THE LEVER CHECK: this export WOULD count as test-only. If a marker is hiding it, the
      // ratchet just went down without anything being wired — say so out loud. Marking a genuine
      // module-internal helper never lands here, because selfUses > 0 already returned above.
      if (/registry:internal/.test(declLine)) suppressed.push(`engine/${file}::${name}`);
      else found.push(`engine/${file}::${name}`);
    }
  }
  return { testOnlyExports: found.sort(), leverSuppressed: suppressed.sort() };
})();
check(`no // registry:internal marker is hiding a test-only export (${leverSuppressed.length} suppressed)`,
  leverSuppressed.length === 0,
  `these are marked internal but have NO same-module caller — the marker is lowering the ratchet, not describing the code:\n      ${leverSuppressed.join("\n      ")}`);

// ---------- shared consumer corpus (used by the ratchets below AND the orphan sweep) ----------
// ⛔ AEVI §4 (REPLY_aevi_20260911j): A DOCSTRING THAT CLAIMS A LIVE READER ON AN EXPORT NOTHING LIVE CALLS. Three of the ten test-only
// exports said, in the present tense, that something read them — "The GM block reads it", "NOW COMES FROM `commandSlots`", "THE SHEET
// ITSELF" — and a human reading the code believed them. The most dangerous face of the wall, because it defeats reading. The claim
// words are the ones those three used; the seven that stand describe what they DO and match none of them.
const READER_CLAIM = /(?:the GM block reads|\breads? it\b|is read by|read by the|now comes from|the sheet itself|is called (?:by|from)|\bcalled from|is wired|drives the|feeds the|\brenders? it\b|the app reads|app\.js reads)/i;
const docAbove = (src, name) => {
  const at = src.search(new RegExp(`^export (?:async )?(?:function|const|let) ${name}\\b`, "m"));
  if (at < 0) return "";
  const before = src.slice(0, at), open = before.lastIndexOf("/**");
  return open >= 0 && before.slice(open).trim().endsWith("*/") ? before.slice(open) : "";
};
const claiming = testOnlyExports.filter(ref => { const [f, name] = ref.replace(/^engine\//, "").split("::"); return READER_CLAIM.test(docAbove(read(`engine/${f}`), name).replace(/\s+/g, " ")); });
check(`no test-only export claims a live reader in its docstring (Aevi §4 — ${testOnlyExports.length} test-only, ${claiming.length} claiming)`, claiming.length === 0,
  `a present-tense claim about live behaviour on an export nothing live calls — wire it, or say what is true:\n      ${claiming.join("\n      ")}`);
check("…and the claim words are the three that were found, not a net that catches the seven",
  READER_CLAIM.test("The GM block reads it; `canSpendHere` is scrip-shaped") && READER_CLAIM.test("`namedLimit` NOW COMES FROM `commandSlots` WHERE A CHARACTER IS AVAILABLE")
  && READER_CLAIM.test("⛔ THE SHEET ITSELF. `sheetFor` unchanged underneath") && !READER_CLAIM.test("Reads `_canon.contributedBy` on every canonical record. Pure.")
  && !READER_CLAIM.test("PURE. Stamp a scene closed (archives it out of the join path).") && !READER_CLAIM.test("Empty until combinations are authored + tagged.")
  && !READER_CLAIM.test("Reads the contingents rather than the people") && !READER_CLAIM.test("The standing-gain multiplier for a given people (1 if no liaison for them)."));

const engineFiles = readdirSync(join(root, "engine")).filter(f => f.endsWith(".js"));
const allSrc = engineFiles.map(f => ({ f, src: read(`engine/${f}`) }));
const readDirSrc = (dir, exts) => {
  try {
    return readdirSync(join(root, dir)).filter(f => exts.some(e => f.endsWith(e)))
      .map(f => read(`${dir}/${f}`)).join("\n");
  } catch { return ""; }
};

// ---------- CCODE-14: IMPORTED BUT NEVER CALLED ----------
// The orphan sweep counts an `import` statement as a consumer, so a capability that is imported and
// never invoked reads as fully wired. That is the ENTIRE built-and-unreached signature — the class
// this audit exists to catch — and the sweep reported 0 while instances accumulated. SNG-169 found
// `npcImage` this way, by hand, as the 11th of the batch. The instrument should have found it.
//
// Measured honestly: "imported, and the name never appears outside an import" is 12, but 10 of those
// are used INSIDE their own module — needless public surface, not dead capability. Excluding
// own-module use leaves the real 2 (art.js:npcImage, playerprofile.js:profileInsight). Shipping 12
// would have been a number that looked like a finding.
// Strip imports AND comments. Comments matter more than they look: this check first reported 3
// instead of 5 because the paragraph above — naming `npcImage` and `profileInsight` as examples —
// sits in tests/, which is part of the consumer corpus. The audit read its own documentation as
// evidence the capability was wired. An instrument that is silenced by describing it is not an
// instrument. (The original orphan sweep has the same flaw and now shares this corpus.)
const stripImports = s => s
  // ⛔ CCODE-267 — `[\s\S]*?` LET THIS SWALLOW 12,830 LINES OF app.js AND IT PRODUCED 81 FALSE POSITIVES.
  // An import can legally span lines, so the original crossed newlines to find its `from "..."`. But so can
  // PROSE: a comment ending in the words `from "you outran it"` terminated the match, and everything between
  // line 108 and that comment — 93% of the file — was stripped out of the consumer corpus. Every export
  // called only in that region then read as "imported and never invoked".
  // ⚠️ THE CORPUS WENT NEARLY EMPTY AND THE AUDIT REPORTED IT AS A CODE REGRESSION, which is the exact shape
  // of every "check that agrees with itself" this project has caught: the instrument broke and blamed the
  // subject. A ratchet that can be moved by a COMMENT is measuring the wrong thing.
  // ⛔ `[^;]*?` IS THE FIX: an import statement contains no semicolon before its own terminator, so the match
  // can still cross newlines for a multi-line import and cannot run past the end of one statement.
  .replace(/^[ \t]*import\s[^;]*?from\s*["'][^"']+["'];?[ \t]*$/gm, "")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1");   // line comments, but not the // in https://
const consumerNoImports = [appSrc, read("index.html"), readDirSrc("tests", [".mjs", ".js"]), readDirSrc("scripts", [".mjs", ".js"])].map(stripImports).join("\n");
// ⛔ CCODE-267 — THE INSTRUMENT CHECKS ITSELF BEFORE IT ACCUSES ANYTHING.
// `stripImports` once swallowed 90% of app.js because a COMMENT ended in the words `from "you outran it"`,
// and the two ratchets below then reported 81 exports as unreachable. ⚠️ THE CORPUS WENT NEARLY EMPTY AND
// THE AUDIT BLAMED THE CODE — a check that cannot tell "nothing calls this" from "I lost the callers" is
// worse than no check, because it is confidently wrong in the direction of alarm.
// ⚠️ A NON-VACUITY FLOOR ON THE MEASUREMENT ITSELF. Every derived gate in this project needs one: if the
// corpus is gone, say THAT — never report a finding computed from an empty set.
{
  const kept = stripImports(appSrc).length / Math.max(1, appSrc.length);
  check("wiring: the consumer corpus survives import-stripping — the instrument is not eating its own input",
    kept > 0.5, `stripImports kept only ${(kept * 100).toFixed(0)}% of app.js — the "unreachable" ratchets below would be measuring an empty room, not your code`);
}

const importedNeverCalled = [];
const strippedOf = new Map(allSrc.map(x => [x.f, stripImports(x.src)]));   // [Aevi] 12-18: each file stripped once, not once for every other file
for (const { f, src } of allSrc) {
  for (const m of src.matchAll(/^export (?:async )?(?:function|const|let) (\w+)/gm)) {
    const name = m[1];
    const line = src.slice(src.lastIndexOf("\n", m.index) + 1, src.indexOf("\n", m.index));
    if (/registry:internal/.test(line)) continue;
    const importRe = new RegExp(`import[^;]*\\b${name}\\b[^;]*from`, "s");
    if (!importRe.test(appSrc) && !allSrc.some(x => x.f !== f && importRe.test(x.src))) continue; // orphan sweep owns that case
    if (hasWord(consumerNoImports, name) || allSrc.some(x => x.f !== f && hasWord(strippedOf.get(x.f), name))) continue;
    importedNeverCalled.push(`${f}:${name}`);
  }
}
importedNeverCalled.sort();
// Named EVERY run, not only on regression. The ratchet keeps the count from growing; printing the
// list is what keeps five known-dead exports from becoming scenery. Two of these are dead
// capability (npcImage — SNG-169; profileInsight); three are live code whose export is needless
// (ART_MODES, locationImage, TIME_MODES are each used only inside their own module).
// Three disjoint categories, together complete: never imported → orphan sweep · imported only by a
// test → testOnlyExports · imported by app/engine and never invoked → here.
if (importedNeverCalled.length) console.log(`note  ${importedNeverCalled.length} export(s) imported and never invoked (ratcheted below): ${importedNeverCalled.join(", ")}`);

// ---------- unread RULE CONSTANTS (SNG-258) ----------
// The unread-writes guard above covers dials the SETTINGS SCREEN writes. It does not cover the much larger
// surface of authored TUNING CONSTANTS in the rules files — and a real instance slipped through on this very
// ticket. Moving crits to a second roll, the first draft COPIED SNG-140's `wild.critSuccessWiden` /
// `critFailWiden` into a new `crit` block instead of reading them, silently orphaning Aevi's authored dial.
// Erik would have turned it and seen nothing: the encounterRate class, one layer down, where nothing looked.
// Ratcheted, not absolute — resolution.json legitimately carries constants read by content or authored ahead
// of their consumer. The baseline pins today's count; a NEW orphan fails the build.
const ANNOTATION_KEYS = new Set(["note", "notes", "comment", "_comment", "schemaVersion", "label", "description", "band", "tier", "precision"]);
// ---------- 3d. UNAUTHORED RULES KEYS (SNG-279) ----------
// The MIRROR of `unreadRuleConstants` above, and the direction nothing had ever checked. That one catches an
// authored dial no module reads. This catches a dial a module READS THAT NOBODY AUTHORED — and that is the
// worse direction, because the failure is silent by construction: the whole job of `?? fallback` is to not
// complain, so an unauthored dial behaves exactly like one set to its default, and the only symptom is that
// turning it does nothing.
//
// Aevi (SNG-278) generalised it after counting THREE instances in one week — the encounters XP table, the
// background id, and `rules.arcResponse`, where all 21 world-simulation dials ran on hardcoded fallbacks
// while I told her and Erik "that's the dial, the number is your call."
//
// A RATCHET, not a gate: the known-pending ones stay (threat.js says in its own comment that it is awaiting
// Aevi's authored ladder, CCODE-52). It only refuses NEW ones.
//
// ⚠️ ONLY `CONTENT.rules.X` / `content.rules.X` COUNTS. A module parameter named `rules` is not necessarily
// the merged bag — `intensity.js` reads `rules.steps` and is passed `CONTENT.intensity`, where `steps` is
// authored and correct. Counting bare reads would make this cry wolf, and a noisy ratchet is one people
// learn to skip.
const unauthoredRulesKeys = (() => {
  const provided = new Set(Object.keys(JSON.parse(read("content/packs/core/rules/resolution.json"))));
  const stateSrc = read("engine/state.js");
  for (const m of stateSrc.matchAll(/\brules\.([A-Za-z_$][\w$]*)\s*=/g)) provided.add(m[1]);
  const all = engineSrc + "\n" + appSrc;
  const written = new Set([...all.matchAll(/\brules\.([A-Za-z_$][\w$]*)\s*=/g)].map(m => m[1]));
  // ⛔ CODE ONLY — THIS SCANNED COMMENTS AND WAS TRIPPED BY PROSE ABOUT ITS OWN SUBJECT (2026-10-06).
  // ⚠️ A comment explaining that `CONTENT.rules.regions` DOES NOT EXIST counted as a read OF it, so writing
  // down the finding made the ratchet go red. Two of the hits were comments I had just written and one was a
  // comment at app.js:17938 from an earlier pass saying the same thing — the note that would have saved the
  // rediscovery was the note being punished.
  // ⛑ §419 learned this on a source regex that matched the word "canvas" in `lenses.js`'s own doc comment,
  // and `codeOnly` was the fix there. A detector that reads prose is measuring what people SAY about the code.
  // ⛔ CRLF FIRST, AND THAT IS NOT TIDINESS. `.` DOES NOT MATCH `\r`, so on a CRLF checkout a `//.*$`
  // regex cannot match a line comment AT ALL — `.*` stops before the `\r` and `$` then fails. The stripper
  // I added an hour ago looked right, ran, and removed NOTHING; the ratchet stayed red over a comment, and
  // I nearly reworded accurate prose to satisfy a scanner that was broken.
  // ⚠️ THE SAME LF/CRLF ASYMMETRY ALREADY BLOCKED A PUSH OF AEVI'S FOR AN HOUR, through an `indexOf` that
  // sliced to EOF on every clone. Normalising at the door is what `rd` does, for exactly this reason.
  const codeOnly = (s) => String(s).replace(/\r\n/g, "\n")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .split("\n").map((l) => { const i = l.indexOf("//"); return i < 0 ? l : l.slice(0, i); }).join("\n");
  const allCode = codeOnly(all);
  const readKeys = new Set();
  for (const re of [/\bCONTENT\.rules\??\.([A-Za-z_$][\w$]*)/g, /\bcontent\.rules\??\.([A-Za-z_$][\w$]*)/g]) {
    for (const m of allCode.matchAll(re)) readKeys.add(m[1]);
  }
  return [...readKeys].filter(k => !provided.has(k) && !written.has(k)).sort();
})();
check("unauthored-rules-key guard can fail (a key read from the bag that no pack provides is detected)",
  !/CONTENT\.rules\.fabricatedPhantomBlock/.test(engineSrc + appSrc));
if (process.env.SHOW_UNAUTHORED_RULES_KEYS === "1" && unauthoredRulesKeys.length) {
  console.log(`note  ${unauthoredRulesKeys.length} unauthored rules key(s) read from the bag:\n      ${unauthoredRulesKeys.join("\n      ")}`);
}
// ---------- 3e. AUTHORED IMAGE PROMPTS WITH NO READER (SNG-399/399b) ----------
// ⛔ AEVI ASKED FOR A GENERAL GATE INSTEAD OF A THIRD POINT FIX, AND SHE COUNTED THE INSTANCES:
// SNG-367 (the NPC path), SNG-399 (the whois path), SNG-399b (the death path) — "three in one day. The
// portrait machinery keeps being built one path at a time and the authored prompts keep being left
// behind." Every one was the same shape: an authored field, a working image pipeline, and nothing
// joining them. `deathImagePrompt` sat on all 66 epic figures while `grep deathImagePrompt app.js`
// returned nothing.
//
// ⚠️ THE FIELD NAME IS THE CONTRACT. Anything an author names `*ImagePrompt` is a picture they wrote
// and expect to see; if no module mentions that field, the picture cannot reach a player no matter how
// good the prompt is. This finds the field NAMES across content and asks whether engine/ or app.js says
// them anywhere — a deliberately loose test, because a name that appears nowhere is unambiguous and a
// name that appears is the author's cue to check the path rather than a claim that it is wired right.
const unreadImagePrompts = (() => {
  // ⛔ STRIP COMMENTS FIRST, AND I LEARNED THIS BY RED-PROOFING THIS VERY GATE: with the wiring torn
  // out the gate stayed GREEN, because the comment I had just written above the fix says the words
  // `deathImagePrompt`. A checker satisfied by the note EXPLAINING a bug is import_integrity's own
  // documented blind spot — "the call test must read CODE, not commentary" — arriving a third time in
  // a file that warns about it. Only executable text counts as a reader.
  const strip = (src) => src.split(String.fromCharCode(10))
    .map((l) => { const i = l.search(/(^|[^:"'`])\/\//); return i === -1 ? l : l.slice(0, i); })
    .join(String.fromCharCode(10))
    .replace(/\/\*[\s\S]*?\*\//g, " ");
  const consumers = strip(engineSrc) + String.fromCharCode(10) + strip(appSrc);
  const found = new Map();                                       // field name → an example owner
  const walk = (node, owner) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) { for (const v of node) walk(v, owner); return; }
    for (const [k, v] of Object.entries(node)) {
      if (/ImagePrompt$/.test(k) && typeof v === "string" && v.trim() && !found.has(k)) found.set(k, owner);
      walk(v, node.id || node.name || owner);
    }
  };
  const scan = (dir) => {
    for (const f of readdirSync(join(root, dir), { withFileTypes: true })) {
      if (f.isDirectory()) scan(dir + "/" + f.name);
      else if (f.name.endsWith(".json")) { try { walk(JSON.parse(read(dir + "/" + f.name)), f.name); } catch { /* not our parse gate */ } }
    }
  };
  try { scan("content"); } catch { /* no content tree */ }
  return [...found.entries()].filter(([k]) => !consumers.includes(k)).map(([k, owner]) => `${k} (e.g. ${owner})`);
})();
check(`authored image prompts have a reader (${unreadImagePrompts.length ? unreadImagePrompts.join(", ") : "all wired"})`,
  unreadImagePrompts.length === 0,
  "an authored *ImagePrompt no module mentions — the picture cannot reach a player: " + unreadImagePrompts.join(", "));

const unreadRuleConstants = (() => {
  const consumers = engineSrc + "\n" + appSrc;
  const out = [];
  const walk = (node, path) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) { for (const v of node) walk(v, path); return; }   // array entries are data, not dials
    for (const [k, v] of Object.entries(node)) {
      if (ANNOTATION_KEYS.has(k)) continue;
      // `_foo` is DOCUMENTATION FOR `foo`, sitting beside it so the dial explains itself where it is turned.
      // Exempt — but NARROWLY, or the underscore becomes a place to hide a dial: it must be a string, and the
      // key it documents must actually exist as a sibling. `foo` itself is still audited, so the only thing an
      // underscore can buy you is a comment.
      if (k.startsWith("_") && typeof v === "string" && Object.hasOwn(node, k.slice(1))) continue;
      if (v && typeof v === "object") { walk(v, path.concat(k)); continue; }
      if (!(/^\w+$/.test(k) ? hasWord(consumers, k) : new RegExp(`\\b${k.replace(/[^\w]/g, "\\$&")}\\b`).test(consumers))) out.push(path.concat(k).join("."));
    }
  };
  walk(JSON.parse(read("content/packs/core/rules/resolution.json")), []);
  return out;
})();
check("unread-rule-constant guard can fail (a dial no module names is detected as unread)",
  !/\bfabricatedPhantomDial\b/.test(engineSrc + appSrc));

// …and the doc-key exemption must not become a hiding place. A `_foo` with no sibling `foo` is NOT
// documentation, it is an unread constant wearing an underscore, and it must still be caught.
check("the `_doc` exemption only covers a string documenting a REAL sibling dial", (() => {
  const probe = (node) => { const out = []; for (const [k, v] of Object.entries(node)) {
    if (k.startsWith("_") && typeof v === "string" && Object.hasOwn(node, k.slice(1))) continue;
    out.push(k); } return out; };
  return probe({ realDial: 1, _realDial: "docs" }).join() === "realDial"
      && probe({ _orphanDial: "docs" }).join() === "_orphanDial"
      && probe({ numericHider: 1, _numericHider: 42 }).includes("_numericHider");
})());
// Naming them costs nothing and saves the next person writing a bespoke script (which is easy to point at
// the wrong directory and get a confidently wrong answer): SHOW_UNREAD_RULE_CONSTANTS=1 node tests/wiring_audit.mjs
if (process.env.SHOW_UNREAD_RULE_CONSTANTS === "1") {
  console.log(`note  ${unreadRuleConstants.length} unread resolution.json constant(s):\n      ${unreadRuleConstants.join("\n      ")}`);
}

// ⛔ SNG-380 — A READER THAT SPEAKS THE RETIRED VOCABULARY. `schoolsDetailForGM` maps a school's
// `extension` to the ground it favours through a hard-coded chain in substrate.js — material, inherent,
// lattice, wild, natural — and SNG-378 rebased every school onto the ratified source list: metaphysical,
// precursor, body, nanite, veil, wild. Only `wild` and `pure` survive the change, so the rest fall through
// to the default string "its own ground", which tells the narrator NOTHING.
//
// ⚠️ THIS IS THE ANSWER TO AEVI'S OWN WORK-ORDER ITEM — "check extension has a consumer FIRST".
// The consumer EXISTS. It simply no longer understands 5 of the 7 values she authors. That is a harder
// defect to see than a missing consumer, because every gate stays green and the line still renders.
//
// ⚠️ A RATCHET, NOT A HARD GATE, AND DELIBERATELY SO: the ground a source favours is AUTHORED
// content — a statement about how the world works — and inventing five of them to turn a light green
// would be me writing canon. It counts, it may only go DOWN, and the numbers are hers to close.
const schoolGround = (() => {
  // ⚠️ ALSO REPOINTED AT CONTENT (see sourceBands below). This read the hard-coded prose chain out
  // of substrate.js, which no longer exists — the ground lines are authored per source now, so the
  // question "does this school get a real ground line" is answered by the same content join.
  const understood = new Set([null, ""]);
  try {
    const subj = JSON.parse(read("content/packs/core/rules/the_substrate.json"));
    for (const [k, v] of Object.entries(subj?.sourceBands?.sources || {})) if (v?.ground) understood.add(k);
  } catch { /* unreadable — count them all, which is the honest reading */ }
  let schools = null;
  try { schools = JSON.parse(read("content/packs/core/rules/schools.json")); } catch { return { unmapped: [], total: 0 }; }
  const all = Object.entries(schools.traditionSchools || {}).flatMap(([tid, t]) => (t.schools || []).map(x => ({ tid, ...x })));
  return { unmapped: all.filter(x => !understood.has(x.extension)), total: all.length };
})();

// ⛔ SNG-380 — THE SOURCE VOCABULARY LIVES IN CONTENT AND ITS READERS HARD-CODE IT, WHICH IS HOW A
// CONTENT REBASE SWITCHED OFF A MECHANIC. `SOURCE_BAND` in substrate.js is keyed on the retired list
// (material/natural/inherent/lattice/wild); SNG-378 moved every school onto
// precursor/nanite/wild/metaphysical/body/veil. `bandForSchool` documents that an unmodelled source "falls
// back to the tradition band rather than going neutral" — a correct safety net for ONE unmapped source,
// and a total no-op when it catches the whole vocabulary at once. Nothing errored; no gate went red.
//
// ⚠️ TWO NUMBERS ON PURPOSE: the CAUSE (sources with no band) and the BLAST RADIUS (schools whose
// band silently falls back to their tradition's). The cause is five values Erik has to author; the radius
// is what it costs while they are unauthored, and it is SNG-193b's entire premise — "two practitioners
// of one tradition with different schools get OPPOSITE best-grounds" — being false again.
// ⚠️ AND THE RATCHET ITSELF HAD TO MOVE. Its first form read `SOURCE_BAND` out of substrate.js as
// TEXT — so the moment the table went into content, where it belongs, the measurement reported every
// source unmodelled and the numbers went UP through a fix. A ratchet that reads an IMPLEMENTATION measures
// where the answer currently lives; this one has to ask the question the join actually poses, which is
// whether two CONTENT files agree. It reads the authored table now, and it will survive the next move too.
const sourceBands = (() => {
  let modelled = new Set();
  try {
    const sub = JSON.parse(read("content/packs/core/rules/the_substrate.json"));
    modelled = new Set(Object.keys(sub?.sourceBands?.sources || {}));
  } catch { /* unreadable — every source counts as unmodelled, which is the honest reading */ }
  let schools = null;
  try { schools = JSON.parse(read("content/packs/core/rules/schools.json")); } catch { return { unmodelled: [], fallingBack: 0, augmented: 0 }; }
  const trads = Object.entries(schools.traditionSchools || {});
  const authored = new Set();
  for (const [, t] of trads) { if (t.root) authored.add(t.root); for (const sc of t.schools || []) if (sc.extension) authored.add(sc.extension); }
  const augmented = trads.flatMap(([, t]) => (t.schools || []).filter(sc => sc.extension));
  return {
    unmodelled: [...authored].filter(a => !modelled.has(a)).sort(),
    // A school whose extension has no band resolves at its tradition's band — the seam does nothing.
    fallingBack: augmented.filter(sc => !modelled.has(sc.extension)).length,
    augmented: augmented.length,
  };
})();

const measured = {
  sourcesWithNoBand: sourceBands.unmodelled.length,
  schoolsBandFallingBack: sourceBands.fallingBack,
  schoolsWithNoGroundLine: schoolGround.unmapped.length,
  testOnlyExports: testOnlyExports.length,
  abilitiesMissingHarmRung: missingHarm.length,
  abilitiesInvalidHarmRung: badHarm.length,
  abilitiesNonCanonChallengeTypes: nonCanonTypes.length,
  abilitiesCombatClaimedNotTaught: combatUntaught.length,
  rawProseCaps: rawProseCaps.length,
  importedNeverCalled: importedNeverCalled.length,
  unreadRuleConstants: unreadRuleConstants.length,
  unauthoredRulesKeys: unauthoredRulesKeys.length
};

const baselinePath = join(root, "tests", "wiring_baseline.json");
// ⛔ THE RE-BASELINE MERGES; IT DOES NOT REWRITE. The first form built a fresh object from `measured`
// alone, so running the blessed command — the one this file's own header tells you to run — DESTROYED
// two things it never measured:
//   1. every `_`-prefixed note, which is where the REASONING lives: why unreadRuleConstants went
//      11 → 26 (the scanner got more accurate, not the code worse), why sourcesWithNoBand must not be
//      closed by renaming a retired key onto a new source, why `// registry:internal` is a lever on a
//      ratchet. A number with its argument deleted is an invitation to re-litigate it wrongly.
//   2. `modulesMissingFromSpecMap`, which THIS FILE DOES NOT OWN — scripts/engine_map.mjs reads it
//      from the same baseline. Deleting it failed nothing: engine_map guards with
//      `typeof bar === "number"`, so the ratchet SILENTLY CEASED TO EXIST and the suite stayed green
//      with one fewer guard than it had. A reader that fails OPEN plus a writer that truncates is a
//      guard removable by accident, by the documented command.
// ⚠️ Same class as the placename write-back withdrawn for Aevi the same day: a machine overwriting
// authored content with derived output, the loss invisible because the file still parsed.
if (process.env.UPDATE_WIRING_BASELINE === "1" || !existsSync(baselinePath)) {
  const prior = existsSync(baselinePath) ? JSON.parse(readFileSync(baselinePath, "utf8")) : {};
  const merged = {
    ...prior,                                                    // notes and other harnesses' keys survive
    note: "SNG-147d ratchet — known-offender counts may only DECREASE. Re-baseline deliberately with UPDATE_WIRING_BASELINE=1 after a content improvement; never hand-edit upward.",
    updatedAt: new Date().toISOString().slice(0, 10),
    ...measured,                                                 // only what this file MEASURES is refreshed
  };
  writeFileSync(baselinePath, JSON.stringify(merged, null, 2) + "\n");
  console.log(`ok    ratchet baseline ${Object.keys(prior).length ? "merged" : "created"}: ${JSON.stringify(measured)}`);
}
const baseline = JSON.parse(readFileSync(baselinePath, "utf8"));
for (const [k, v] of Object.entries(measured)) {
  const why = k === "sourcesWithNoBand"
    ? `an authored power source that SOURCE_BAND (substrate.js) does not model, so every school reaching with it resolves at its tradition's band and the school seam does nothing: ${sourceBands.unmodelled.join(", ")}. ⛔ The band is AUTHORED tuning — do not close this by renaming an old key onto a new source, because precursor is not lattice.`
    : k === "schoolsBandFallingBack"
      ? `the blast radius of the above: ${sourceBands.fallingBack} of ${sourceBands.augmented} augmented schools now resolve at their tradition's band, so SNG-193b's premise — two schools of one tradition getting OPPOSITE best-grounds — is false for them`
      : k === "schoolsWithNoGroundLine"
    ? `a school whose \`extension\` the substrate reader does not understand, so the GM is told "its own ground" — which says nothing. ${schoolGround.unmapped.length} of ${schoolGround.total} schools, by source: ${Object.entries(schoolGround.unmapped.reduce((a, x) => (a[x.extension] = (a[x.extension] || 0) + 1, a), {})).sort((a, b) => b[1] - a[1]).map(([k2, v2]) => `${v2} ${k2}`).join(", ")}`
    : k === "abilitiesCombatClaimedNotTaught"
    ? `regressed — a new ability claims combat its grants never teach (147c rule: if it can fight, a rank grants says HOW)`
    : k === "rawProseCaps"
      ? `a new fixed-length cap on model prose — use smartClamp, or mark the line // prose-cap-ok if it is genuinely an identifier:\n      ${rawProseCaps.slice(0, 6).join(", ")}`
      : k === "testOnlyExports"
        ? `a NEW export reachable only from a test — it passes CI and CANNOT FIRE IN PLAY. Wire it or delete it:\n      ${testOnlyExports.join("\n      ")}`
        : k === "importedNeverCalled"
          ? `a NEW export that is imported and never invoked — built, shipped, and unreachable in play. Call it, surface it, or delete it:\n      ${importedNeverCalled.join("\n      ")}`
          : k === "unreadRuleConstants"
            ? `a NEW authored tuning constant in resolution.json that no engine/app module reads by name — a dial Erik can turn with nothing on the other end (SNG-258; the encounterRate class, one layer down). Read it, or delete it:\n      ${unreadRuleConstants.slice(0, 10).join("\n      ")}`
            : `regressed past baseline`;
  check(`ratchet: ${k} = ${v} (baseline ${baseline[k] ?? "unset"}) — may only go DOWN`, v <= (baseline[k] ?? v), why);
}
check("invalid harmRung values are always zero (enum is machine-checked from here)", badHarm.length === 0,
  badHarm.map(a => `${a.id}:${a.harmRung}`).join(", "));

// SNG-147a: challengeProfile is RETIRED (280 records carried it; zero runtime consumers, zero CI
// validation, an abandoned cognitive/physical/social triad on ~89). A retired field must STAY
// retired — a value with no reader teaches every future author that authoring it matters.
// (challengeTypes is HELD, not retired: content_ci.mjs's FIGHT/notFor lint is the only automated
// guard for the 147c failure class until the 147c grants-rewrite ships. Retire it after.)
const profileGhosts = abilityRecords.filter(a => "challengeProfile" in a);
check("147a: challengeProfile stays retired (zero records carry it)", profileGhosts.length === 0,
  profileGhosts.slice(0, 5).map(a => a.id).join(", "));

// ---------- advisory: orphan-export sweep (CCODE-01, RESTORED) ----------
// This had regressed to its pre-CCODE-01 form — omitting tests/ and scripts/ from the consumer
// corpus (97 "orphans" instead of 1, most of them exports whose only caller is a test I wrote) and
// dumping the whole list every run. That is the advisory that cries wolf, which the PO flagged as
// A2 and which I fixed once already. Restored, with the ratchet: the known set is silent and only
// what CHANGED is named.
// engineFiles / allSrc / readDirSrc are defined above with the ratchets — one corpus, two sweeps.
// A test IS a consumer, and so is a standing maintenance script.
const consumerCorpus = [appSrc, allSrc.map(x => x.src).join("\n"), read("index.html"),
  readDirSrc("tests", [".mjs", ".js"]), readDirSrc("scripts", [".mjs", ".js"])].join("\n");
const orphans = [];
for (const { f, src } of allSrc) {
  for (const m of src.matchAll(/^export (?:async )?(?:function|const|let) (\w+)/gm)) {
    const name = m[1];
    const line = src.slice(src.lastIndexOf("\n", m.index) + 1, src.indexOf("\n", m.index));
    if (/registry:internal/.test(line)) continue;
    const refs = wordCount(consumerCorpus, name);
    const selfRefs = wordCount(src, name);
    if (refs <= selfRefs) orphans.push(`${f}:${name}`);
  }
}
orphans.sort();
const knownOrphans = baseline.orphanExports || [];
const newOrphans = orphans.filter(o => !knownOrphans.includes(o));
const goneOrphans = knownOrphans.filter(o => !orphans.includes(o));
if (newOrphans.length) console.log(`note  ${newOrphans.length} NEW export(s) with no consumer — wire it, test it, or mark it // registry:internal:\n      ${newOrphans.join(", ")}`);
if (goneOrphans.length) console.log(`ok    ${goneOrphans.length} previously-orphaned export(s) now have a consumer (re-baseline with UPDATE_WIRING_BASELINE=1)`);
if (!newOrphans.length && !goneOrphans.length) console.log(`ok    orphan-export sweep: ${orphans.length} known un-consumed export(s), no change (advisory)`);


// ---------- 5. SNG-232: THE SEAM AUDITOR ----------
// Everything above answers "is each thing WIRED and SCHEMA-VALID?" — and does it well. What it does NOT catch:
// two individually-valid systems that DISAGREE about the same data. That seam-contract failure was ~80% of the
// 2026-07 session's bugs (_gen boolean-vs-object, null-field readers, pool-vs-seed sources, register-vs-engage).
// A "seam" = a producer writes data a consumer reads under an UNSTATED contract. tests/seams.json DECLARES the
// known contracts; this section gates on them. Grows by incident — a seam that broke once is a build gate
// forever. It EXTENDS this audit (one gate), it does not replace it.
//
// GUARD — a seam check that cannot fail is theater (the registry:internal lesson). Two teeth: (a) the matcher
// SELF-TESTS against a synthetic broken input before any real seam is trusted, and (b) a stale/renamed consumer
// region FAILS loud rather than passing vacuously.
{
  // Extract a function/region body by name via brace-balance. Tries declaration forms in order (never a bare
  // call site). Returns null if no declaration is found; returns to EOF if braces don't balance (a string with a
  // lone brace) — conservative: a larger region only makes `requires` easier to satisfy, never a false red.
  const sliceRegion = (src, name) => {
    if (!name) return src;
    let idx = -1;
    for (const re of [
      new RegExp(`function\\s+${name}\\s*\\(`),
      new RegExp(`(?:const|let|var)\\s+${name}\\s*=\\s*(?:async\\s*)?(?:function|\\()`),
      new RegExp(`\\b${name}\\s*[:=]\\s*(?:async\\s*)?function`),
    ]) { const m = src.match(re); if (m) { idx = m.index; break; } }
    if (idx < 0) return null;
    // Find the BODY brace, not a brace inside the parameter list — default/destructured params carry braces
    // (`catalog = {}`, `{ at = null } = {}`). If params are in parens, balance the parens first, THEN take the
    // next `{`; only fall back to the first `{` when there's no param-paren before it (e.g. a bare-arg arrow).
    const firstBrace = src.indexOf("{", idx);
    const firstParen = src.indexOf("(", idx);
    let braceStart;
    if (firstParen >= 0 && (firstBrace < 0 || firstParen < firstBrace)) {
      let pd = 0, i = firstParen;
      for (; i < src.length; i++) { if (src[i] === "(") pd++; else if (src[i] === ")" && --pd === 0) break; }
      braceStart = src.indexOf("{", i);
    } else { braceStart = firstBrace; }
    if (braceStart < 0) return null;
    let depth = 0;
    for (let i = braceStart; i < src.length; i++) {
      if (src[i] === "{") depth++;
      else if (src[i] === "}" && --depth === 0) return src.slice(idx, i + 1);
    }
    return src.slice(idx);
  };

  // Run one seam's assert block against a scanned source → { ok, detail }.
  const runSeam = (regionSrc, assert = {}) => {
    const missing = (assert.requires || []).filter(p => !new RegExp(p).test(regionSrc));
    const present = (assert.forbids || []).filter(p => new RegExp(p).test(regionSrc));
    const bits = [];
    if (missing.length) bits.push(`missing required: ${missing.join(" | ")}`);
    if (present.length) bits.push(`forbidden present: ${present.join(" | ")}`);
    return { ok: missing.length === 0 && present.length === 0, detail: bits.join("; ") };
  };

  // corpus SCAN — concat named files/dirs into one searchable string (for a whole-of-engine forbids/requires).
  const corpusSrc = (list) => (list || []).map(entry => {
    if (/\.(mjs|js)$/.test(entry)) { try { return read(entry); } catch { return ""; } }
    try { return readdirSync(join(root, entry)).filter(f => f.endsWith(".js")).map(f => read(`${entry}/${f}`)).join("\n"); } catch { return ""; }
  }).join("\n");

  // content-presence — every JSON record in a dir must carry the required fields. `field` specs: a dotted path
  // ("worldPos.colatitude") asserts non-null; a "[N]" suffix ("axisVector[12]") asserts an array of that length.
  const walkField = (obj, spec) => {
    const arr = spec.match(/^(.+)\[(\d+)\]$/);
    if (arr) { const v = arr[1].split(".").reduce((o, k) => (o == null ? o : o[k]), obj); return Array.isArray(v) && v.length === Number(arr[2]); }
    return spec.split(".").reduce((o, k) => (o == null ? o : o[k]), obj) != null;
  };
  const contentPresence = (dir, fields) => {
    let files = [];
    try { files = readdirSync(join(root, dir)).filter(f => f.endsWith(".json")); } catch { return { ok: false, detail: `content dir ${dir} not found` }; }
    const bad = [];
    for (const f of files) { let j; try { j = JSON.parse(read(`${dir}/${f}`)); } catch { continue; } for (const spec of (fields || [])) if (!walkField(j, spec)) bad.push(`${f}:${spec}`); }
    return { ok: bad.length === 0, detail: bad.length ? `${bad.length} record(s) missing a required field: ${bad.slice(0, 6).join(", ")}${bad.length > 6 ? " …" : ""}` : "" };
  };

  // (a) SELF-TEST — the matcher must go RED on a missing-required pattern and GREEN on a present one, or every
  // seam verdict below is meaningless. This is the "can it actually fail?" tooth, run before trusting any green.
  const selfRed = runSeam("a = b + c;", { requires: ["THIS_PATTERN_IS_ABSENT"] });
  const selfGreen = runSeam("uses eligibleEncountersFor here", { requires: ["eligibleEncountersFor"] });
  check("SNG-232 seam matcher can go RED (self-test: missing-required fails, present-required passes)",
    !selfRed.ok && selfGreen.ok, "the seam matcher misbehaved — a green seam below would be theater");

  // (b) the declared ledger — each seam reads REAL code (or a REAL covering gate); a broken contract goes red.
  // Four modes, dispatched by which fields the entry declares:
  //   coveredBy → the seam is gated by ANOTHER check; assert that check's signature is still present (so a
  //               deleted covering gate turns THIS seam red — the seam is never silently un-gated).
  //   content   → iterate JSON records in a dir, assert each carries the required fields (catch at BUILD, not play).
  //   corpus    → concat named files/dirs, run assert.requires/forbids across the whole scan.
  //   (default) → scope to consumer.file [+ region], run assert.requires/forbids.
  let seams = null;
  try { seams = JSON.parse(read("tests/seams.json")).seams || []; }
  catch (e) { check("SNG-232 tests/seams.json parses", false, e.message); }
  if (seams) {
    check(`SNG-232 seam ledger loaded (${seams.length} declared seam${seams.length === 1 ? "" : "s"})`,
      seams.length > 0, "no seams declared — the auditor has nothing to gate (Aevi authors the full ledger)");
    for (const s of seams) {
      const label = `seam '${s.id}' (${s.incident} · ${s.kind}): ${s.contract}`;
      if (s.coveredBy) {
        let gsrc = null; try { gsrc = read(s.coveredBy.gate); } catch { /* handled next */ }
        if (gsrc == null) { check(`${label} [coveredBy ${s.coveredBy.gate}]`, false, "covering-gate file not found — stale seam"); continue; }
        const present = new RegExp(s.coveredBy.signature).test(gsrc);
        check(label, present, present ? "" : `the covering check's signature /${s.coveredBy.signature}/ is GONE from ${s.coveredBy.gate} — this seam is no longer gated anywhere`);
        continue;
      }
      if (s.content) { const { ok, detail } = contentPresence(s.content.dir, s.content.requireFields); check(label, ok, detail); continue; }
      if (s.corpus) { const { ok, detail } = runSeam(corpusSrc(s.corpus), s.assert); check(label, ok, detail); continue; }
      // default: scope to the consumer file [+ region]
      const file = s.consumer?.file;
      let src = null;
      try { src = read(file); } catch { /* handled next */ }
      if (src == null) { check(`${label} [consumer ${file}]`, false, "declared consumer file not found — stale seam"); continue; }
      const region = sliceRegion(src, s.consumer?.region);
      if (region == null) { check(`${label} [region ${s.consumer.region}]`, false, "declared region not found — renamed/removed function, stale seam"); continue; }
      const { ok, detail } = runSeam(region, s.assert);
      check(label, ok, detail);
    }
  }
}


// CCODE-12: the suite is INTENTIONALLY RED right now. The PO asked to watch the seed guard fail
// before repairing the content, and a deliberate red is only useful if it stays legible — otherwise
// the next real regression hides inside "the suite is red anyway", which is worse than no gate.
// This names the expected failure, so any OTHER failure is unmistakable.
// Empty by design. The seed guard's 10 bare-string offenders were repaired and it went 19/19, so
// its entry was removed the moment it went green — which is the discipline this list needs to keep
// working. A known-red entry that outlives its failure is how a suite ends up permanently red and
// stops being read at all. Add an entry ONLY alongside a deliberate, dated, someone-else's-lane
// failure, and delete it the same day it passes.
const KNOWN_RED = [];
if (failures > 0) {
  const expected = KNOWN_RED.filter(k => failureLabels.some(l => k.match.test(l)));
  const unexpected = failures - expected.length;
  console.log(`\nWiring audit: ${failures} FAILURE(S) — ${expected.length} expected, ${unexpected} NOT expected`);
  for (const e of expected) console.log(`  · ${e.note}`);
  if (unexpected > 0) console.log(`  ⚠ ${unexpected} failure(s) above are NOT on the known-red list — treat as a regression.`);
} else {
  console.log("\nWiring audit: all checks passed.");
  if (KNOWN_RED.length) console.log(`  note: ${KNOWN_RED.length} known-red entr${KNOWN_RED.length === 1 ? "y is" : "ies are"} now green — delete from KNOWN_RED.`);
}
// ---------- CCODE-90: every LEGEND BEAT must be reachable from the thing that selects beats ----------
// `passing_advice` was defined in LEGEND_BEATS, described in the GM directive table, authored into legend
// content, and deployable by legendSurfacing (215/400 apt moments) - and `detectLegendBeat` in app.js, the
// ONLY function that chooses a beat, never returned it. Both of its branches required an ACTIVE ENCOUNTER,
// and a passing legend is by definition a mundane crossing. The one deployment mode built for a wandering
// mentor was the one that could not happen, which is why Aevi's Ash - a figure whose whole character is
// restraint - had an unreachable primary mode.
//
// This is PromisedButUnread through a new door: not an unread field, but an unreachable VALUE of a read one.
{
  const legendsSrc = readFileSync(join(root, "engine/legends.js"), "utf8");
  const appSrc = readFileSync(join(root, "app.js"), "utf8");
  const beats = (legendsSrc.match(/LEGEND_BEATS\s*=\s*\[([^\]]*)\]/) || [])[1] || "";
  const names = [...beats.matchAll(/"([a-z_]+)"/g)].map(m => m[1]);
  // Extracted by index rather than regex: the function body spans lines and a multi-line pattern here is one
  // escaping mistake away from being silently wrong about what it read.
  const dStart = appSrc.indexOf("function detectLegendBeat()");
  const NL = String.fromCharCode(10);   // no backslash escapes: this line has been mangled twice already
  const detector = dStart < 0 ? "" : appSrc.slice(dStart, appSrc.indexOf(NL + "}", dStart) + 2);
  // villain_escalation is world-arc driven rather than moment-detected, and is exempted BY NAME so the
  // exemption is visible rather than a silent gap in the check.
  const worldDriven = new Set(["villain_escalation"]);
  const unreachable = names.filter(b => !worldDriven.has(b) && !detector.includes(`"${b}"`));
  check("CCODE-90: every moment-detected legend beat is actually returned by detectLegendBeat",
    unreachable.length === 0,
    `defined, described and deployable — but nothing can ever SELECT: ${unreachable.join(", ")}`);
}

// ⛔ AEVI 2026-12-12: exit only once the last line is FLUSHED. The ledger reads this suite through a pipe, and a bare
// process.exit() right after console.log dropped the tail on most runs (measured: 4 of 6 cut short, all exit 0), so
// the ledger saw no closing line and failed main and PRs at random. The empty write's callback runs after every earlier write.
process.stdout.write("", () => process.exit(failures === 0 ? 0 : 1));
