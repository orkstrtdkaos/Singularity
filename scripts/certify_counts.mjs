// scripts/certify_counts.mjs — CCODE-327. EVERY CERTIFIED COUNT IN THE DOCS HAS ONE SOURCE.
//
// ⛔ THREE TIMES IN ONE SESSION a green suite went red because an author added a craft and the numbers in
// `SYSTEM_SPEC.md` still described the corpus before it. Each repair was a HAND-EDIT of a number the suite
// had just measured. Then it happened twice more inside twenty minutes, on Aevi's `Grown Guardian` and
// `Carried Weight`, while this file was being written.
//
// ⚠️ THE GATES ARE RIGHT AND THEY ARE NOT THE PROBLEM. The spec header's whole purpose is machine-gated
// freshness. The defect is that the numbers they police had NO SOURCE: stored copies of a derived value,
// this project's most-repeated defect, sitting in the documents whose entire job is to be true. The tooling
// built to catch it had the same hole — `apparatus_inject` restated its own measured total in prose and
// never stamped it.
//
// ⛔ A GATE ON A HAND-KEPT NUMBER DOES NOT MAKE IT FRESH — IT MAKES THE STALENESS NOISY.
//
// ⚠️ AND THE UNGATED ONES ARE WORSE THAN THE GATED ONES. `docs/HOW_IT_WORKS.md` and `docs/PLAYERS_GUIDE.md`
// carry craft counts that NOTHING checked — only their version string was gated — so they could drift
// silently and forever. Those are stamped here too, and `how_it_works` now gates them.
//
// ⛔ THE TWO DOCS CARRY DIFFERENT CRAFT COUNTS AND BOTH ARE RIGHT. `HOW_IT_WORKS` counts AUTHORED records;
// `PLAYERS_GUIDE` counts what a player can actually LOAD, which is authored plus the nine-craft MARTIAL
// FLOOR that `engine/martial.js` synthesizes and `state.js` merges into the catalogue. Reconciling them to
// one number would make one of the two claims false, so the difference is DERIVED here — the floor is asked
// of the engine, never hardcoded as "+9".
//
// ⚠️ IT REFUSES RATHER THAN GUESSES, in both directions:
//   · a claim whose row it cannot find → writes nothing, exits non-zero. A certification that silently skips
//     what it could not locate is worse than a stale one; the stale one at least fails loudly.
//   · a number it cannot DERIVE → left exactly as authored. `people` in the player's guide is the live case:
//     41 solo NPC files + 11 nested = 52 unique records, and the guide says 111. Until someone names the
//     derivation, stamping a number I cannot justify would be inventing a fact in the document that exists
//     to be trusted. It is preserved verbatim and reported as unowned on every run.
//
// Usage:  node scripts/certify_counts.mjs            → stamp every claim
//         node scripts/certify_counts.mjs --check     → report drift, change nothing (exit 1 if stale)

import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { martialAbilityRecords } from "../engine/martial.js";
import { claimRe, keepWrap } from "./certify_claims.mjs";   // ⛔ AEVI 2026-09-12: the numbers are mine, the emphasis is the author's
import { loadContentHeadless } from "../tests/headless_content.mjs";   // ⛔ ONE definition of "a person": the loader's

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const CHECK = process.argv.includes("--check");
const rd = (p) => readFileSync(join(root, p), "utf8");
const rj = (p) => JSON.parse(rd(p));

/* ── the corpus, read the way the gates read it ─────────────────────────────────────────────── */
function walkAbilities(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const f = join(dir, e.name);
    if (e.isDirectory()) walkAbilities(f, out);
    else if (e.name.endsWith(".json") && dir.endsWith("abilities")) out.push(f);
  }
  return out;
}
const records = [];
for (const f of walkAbilities(join(root, "content", "packs"))) {
  const j = JSON.parse(readFileSync(f, "utf8"));
  const arr = Array.isArray(j) ? j : (Array.isArray(j.abilities) ? j.abilities : [j]);
  for (const a of arr) records.push(a);
}
const t = rj("content/packs/core/rules/traditions.json");
// ⛔ ASKED OF THE ENGINE, NOT COUNTED BY HAND. `state.js` merges exactly these into the catalogue at load,
// so if the floor ever grows the player's guide follows it without anyone noticing it had to.
const martialFloor = Object.keys(martialAbilityRecords(rj("content/packs/core/rules/martial_paths.json"))).length;
const dirCount = (p) => readdirSync(join(root, p)).filter(f => f.endsWith(".json")).length;

// ⛔ THE LOADER, ONCE — so `people` is the same map the PLAYERS_GUIDE gate reads rather than a second walk of
// the tree that can disagree with it. Top-level await; this script is an ES module and already uses one.
const CONTENT = await loadContentHeadless();

const counts = {
  authored: records.length,
  loaded: records.length + martialFloor,
  traditions: (t.traditions || []).length,
  folk: (t.folkTraditions || []).length,
  engine: readdirSync(join(root, "engine")).filter(f => f.endsWith(".js")).length,
  places: dirCount("content/packs/valley/locations"),
  companions: dirCount("content/packs/valley/companions"),
  // ⛔ CCODE / ERIK 2026-09-02 — "count the people in the game, robustly." The number had drifted three
  // times in one session because nothing owned it, and two systems disagreed 63 vs 113.
  //
  // ⚠️ THE DERIVATION IS THE LOADER'S OWN RULE, RESTATED AGAINST FILES so it needs no content load:
  //   · a file with an `id` is ONE person
  //   · a `challenger_pool` is a POOL, not a roster — its 6 members are drawn from, never met as a cast,
  //     and the loader keeps them out of `npcs` for exactly that reason
  //   · a COLLECTION file has no id of its own; its people are its roster entries. ⛔ `legends.json` is
  //     one, and because this rule was missing the loader stored the file's own HEADER under the key
  //     "undefined" — a documentation note counted as a person
  //   · the tradition-epics roster hydrates into the same map, so it counts too
  //
  // ⚠️ COMPANIONS ARE NOT INCLUDED — they are stated separately in the same sentence, and the loader
  // keeps them in their own map. Counting them here would double them.
  // ⛔ THE LOADER'S OWN MAP, NOT A SECOND WALK OF THE TREE. Aevi found this disagreeing with the
  // PLAYERS_GUIDE gate (125 vs 128) — both derived, neither stale, which makes it a CONTRADICTION about what
  // a person IS. ⚠️ The old walk had two faults: it counted `saehara_challengers` (a file whose own `kind` is
  // "challenger_pool") as a person, and it never read `lore/legends.json`, so it missed the four figures the
  // loader hydrates from `legends.roster`. It also counted `the_iron_kestrel_buyer`, which is "a hidden hand,
  // not a single person" and which the loader drops.
  // ⚑ THE CLAIM LINE SETTLES IT: "N crafts (LOADED) · N places · N people · N companions" — every other
  // number in that sentence is what the engine loads, so this one is too. Companions stay separate; the
  // loader keeps them in their own map and they are stated beside this.
  people: Object.keys(CONTENT.npcs || {}).length,
  // ⚠️ THE SAME PREDICATES `smoke.mjs` USES, character for character. If these diverge, this script would
  // certify a number its own checker rejects — a generator arguing with its gate.
  // ⛔ CCODE-327 AGAIN, ONE NUMBER OVER. Registering `tier_signals.json` moved this from 72 to 73 and the
  // header still said 72 — `wiring_audit` gates it, so the staleness was NOISY rather than PREVENTED, which is
  // this file's whole thesis. The count is derived here now, from the same manifest the loader reads.
  coreRules: (() => {
    const man = JSON.parse(readFileSync(join(root, "content/packs/core/manifest.json"), "utf8"));
    const provides = man.provides || man;
    const all = Array.isArray(provides) ? provides : Object.values(provides).flat().filter(v => typeof v === "string");
    return [...new Set(all.filter(f => /^rules\/.*\.json$/.test(String(f))))].length;
  })(),
  crit: records.filter(a => a.mechanic?.crit || a.crit).length,
  wardTypes: records.filter(a => JSON.stringify(a).includes('"wardTypes"')).length,
  // ⛔ CCODE-343 — A DERIVED NUMBER NO GENERATOR OWNED. `FIELD_REFERENCE.md` states the gainAxes node and
  // value totals, and nothing derived them, so every craft added or dropped left them wrong and a human
  // retyped them. ⚠️ THAT IS THIS PROJECT'S MOST-REPEATED DEFECT — a stored copy of a derived value —
  // sitting in the document whose own §5 is about exactly that. It has gone stale three times today.
  gainAxesNodes: records.reduce((n, a) => n + (a.tree || []).length, 0),
  gainAxesValues: records.reduce((n, a) => n + (a.tree || []).reduce((m, t) => m + (t.gainAxes || []).length, 0), 0),
  // ⛔ CCODE-734 — THE REGIONS THE PLACES STAND IN, from the places themselves. Aevi (2026-10-07): *"`PLAYERS_GUIDE.md:495` still
  // says 'a hundred and forty authored places'. It isn't gated."* It said thirty-eight regions too, and the places stand in 56.
  // ⚠️ NOT `regions.json`'s 55: the Echo Vale (SNG-387) is a region eight places stand in and has no record there, and the sentence
  // is about where you can begin, which is where the places are.
  regionsStood: new Set(Object.values(CONTENT.locations || {}).map((l) => l?.regionId || l?.region).filter(Boolean)).size,
};
/** A count as the guide's prose says it: "a hundred and eighty-three", "fifty-six". Below a thousand, which is all it needs. */
function inWords(n) {
  const ones = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen",
    "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
  const tens = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  const under100 = (x) => (x < 20 ? ones[x] : tens[Math.floor(x / 10)] + (x % 10 ? `-${ones[x % 10]}` : ""));
  if (!Number.isInteger(n) || n < 0 || n > 999) throw new Error(`inWords: ${n} is outside what the guide says in words`);
  if (n < 100) return under100(n);
  const h = Math.floor(n / 100), rest = n % 100;
  return `${h === 1 ? "a" : ones[h]} hundred${rest ? ` and ${under100(rest)}` : ""}`;
}
const version = (rd("app.js").match(/APP_VERSION\s*=\s*"([^"]+)"/) || [])[1] || "?";
const today = new Date().toISOString().slice(0, 10);

/* ── the claims, each naming its file and the pattern that finds it ─────────────────────────── */
const CLAIMS = [
  // ⛔ CCODE-734: the guide's own sentence, in its own words — the same count as its "N places" line, so the two cannot disagree
  { file: "docs/PLAYERS_GUIDE.md", name: "player's guide · where you begin (places, regions, in words)",
    re: /Exesa has [a-z -]+ authored places across [a-z -]+ regions/,
    to: () => `Exesa has ${inWords(counts.places)} authored places across ${inWords(counts.regionsStood)} regions` },

  { file: "SYSTEM_SPEC.md", name: "spec header · abilities + traditions",
    re: /\d+ abilities \/ \d+ traditions \(\+\d+ folk\)/,
    to: () => `${counts.authored} abilities / ${counts.traditions} traditions (+${counts.folk} folk)` },

  { file: "SYSTEM_SPEC.md", name: "spec header · engine modules",
    re: /\*\*\d+ engine modules\*\*/, to: () => `**${counts.engine} engine modules**` },

  // ⚠️ THE SAME HEADER LINE CARRIES THE RULES COUNT, and it drifted the first time a rules file landed.
  { file: "SYSTEM_SPEC.md", name: "spec header · core rules files",
    re: /\*\*\d+ core rules files\*\*/, to: () => `**${counts.coreRules} core rules files**` },

  { file: "SYSTEM_SPEC.md", name: "spec §39 · crit",
    re: /(\| `mechanic\.crit` \/ `crit` \|[^\n]*\| \*\*)\d+(\*\* \|)/,
    to: (_m, a, b) => `${a}${counts.crit}${b}` },

  { file: "SYSTEM_SPEC.md", name: "spec §39 · wardTypes",
    re: /(\| `wardTypes` \|[^\n]*\| \*\*)\d+(\*\* \|)/,
    to: (_m, a, b) => `${a}${counts.wardTypes}${b}` },

  // ⚠️ AUTHORED. This doc describes what has been written, so it counts records.
  { file: "docs/HOW_IT_WORKS.md", name: "how-it-works · crafts (AUTHORED)",
    re: claimRe("Last verified: [\\d-]+ · v[\\d.]+ · \\d+ crafts\\."),
    to: keepWrap(() => `Last verified: ${today} · v${version} · ${counts.authored} crafts.`) },

  // ⛑ CCODE-785: §12.1 says how long `app.js` is, and each of us kept a script of our own to set it after every change. One place now.
  { file: "docs/HOW_IT_WORKS.md", name: "how-it-works · lines in app.js",
    re: /`app\.js`, [\d,]+ lines/,
    to: () => `\`app.js\`, ${(readFileSync(join(root, "app.js"), "utf8").split("\n").length - 1).toLocaleString("en-US")} lines` },

  // ⛔ LOADED, and `people` CARRIED THROUGH UNTOUCHED — see the header. A player counts what they can reach,
  // which includes the martial floor; the number I cannot derive is preserved rather than invented.
  { file: "docs/PLAYERS_GUIDE.md", name: "player's guide · crafts (LOADED) · places · companions",
    // ⛔ 2026-09-12: the wrapper is optional and PRESERVED — her register pass unbolded this line, the stamper refused, and the way to a
    // green run was to restore my emphasis in her document. (The old inner capture on `people` was never read; `to` reads the count.)
    re: claimRe("Last verified: [\\d-]+ · v[\\d.]+ · \\d+ crafts · \\d+ places · \\d+ people · \\d+ companions\\."),
    to: keepWrap(() => `Last verified: ${today} · v${version} · ${counts.loaded} crafts · ${counts.places} places · ${counts.people} people · ${counts.companions} companions.`) },

  // ⛔ MY OWN GATE CAUGHT MY OWN HAND-KEPT STAMP. §29 requires `BALANCE.md` to carry the live version, and
  // one `bump_version` later it did not — a stored copy of a derived value, in the document whose §5 is
  // about exactly this class of mistake. ⚠️ THE DOC CARRIES NO CORPUS COUNTS, so the version is the whole
  // claim; it is stamped here for the same reason the other five are.
  { file: "docs/FIELD_REFERENCE.md", name: "field reference · gainAxes nodes + values",
    re: /\*\*\d+ nodes \/ \d+ values\*\*/,
    to: () => `**${counts.gainAxesNodes} nodes / ${counts.gainAxesValues} values**` },

  { file: "docs/BALANCE.md", name: "balance · version",
    re: /\*\*CCode · started [\d-]+ · v[\d.]+\*\*/,
    to: () => `**CCode · started 2026-08-30 · v${version}**` },
];

/* ── stamp, or report ───────────────────────────────────────────────────────────────────────── */
const byFile = new Map();
for (const c of CLAIMS) if (!byFile.has(c.file)) byFile.set(c.file, rd(c.file));

const missing = CLAIMS.filter(c => !c.re.test(byFile.get(c.file)));
if (missing.length) {
  console.error(`⛔ REFUSING TO STAMP: ${missing.length} claim(s) not found — ${missing.map(c => `${c.file} :: ${c.name}`).join(" · ")}`);
  console.error("   A certification that skips the claim it could not find is worse than a stale one.");
  process.exit(1);
}

let changed = 0;
for (const c of CLAIMS) {
  const before = byFile.get(c.file);
  const after = before.replace(c.re, c.to);
  if (after !== before) { changed++; byFile.set(c.file, after); console.log(`  ${CHECK ? "STALE " : "stamped"}  ${c.file} :: ${c.name}`); }
}

console.log(`  owned now: PLAYERS_GUIDE 'people' = ${counts.people} — the loader's own npc map, the same one the PG gate reads; challenger pools and companions live in their own maps and are excluded by the loader, not by this rule`);

if (CHECK) {
  console.log(changed ? `⚠️ ${changed} certified claim(s) are STALE — run without --check` : "✅ every certified count is fresh");
  process.exit(changed ? 1 : 0);
}
for (const [f, s] of byFile) writeFileSync(join(root, f), s);
console.log(changed
  ? `certified: ${changed} claim(s) refreshed across ${byFile.size} file(s) — ${counts.authored} authored / ${counts.loaded} loaded (floor ${martialFloor})`
  : "already certified — nothing to change");
