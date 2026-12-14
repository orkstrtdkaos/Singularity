// import_integrity.mjs — SNG-353b. EVERY ENGINE SYMBOL app.js CALLS MUST BE IMPORTED.
//
// ⛔ THIS EXISTS BECAUSE I SHIPPED A REFERENCEERROR TO ERIK'S LIVE GAME. My SNG-355 §1d change used
// `formerCompany` in the company roster, and the edit that was supposed to add it to the import line
// silently matched nothing — the real line begins `import { ensureCompany, companyRoster, recruit, …`
// and I pattern-matched on `import { recruit, partCompany,`. The replace was a NO-OP, no error, and the
// suite stayed green because THE TEST HARNESSES IMPORT FROM engine/ DIRECTLY AND NEVER LOAD app.js.
//
// ⚠️ THE WHOLE SUITE IS BLIND TO THIS CLASS. 428 gates, three harnesses, every one exiting 0, and none of
// them evaluates app.js as a module — so any undefined reference in the largest file in the project
// reaches the player before it reaches a test. "Your characters aren't loading" is what that looks like
// from Erik's side.
//
// Cheap, exact, and it runs in milliseconds: for each `import { … } from "./engine/x.js"`, every symbol
// that module EXPORTS and app.js CALLS must appear in the import list.

import { readFileSync, readdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const app = readFileSync(join(root, "app.js"), "utf8");

// ⛔ THE CALL TEST MUST READ CODE, NOT COMMENTARY. This file had no comment stripping at all, so a symbol
// merely NAMED in a comment — "`formOf()` never returns falsy" — was reported as an unimported call.
// The tool built to catch silent breakage was itself flagging the note that EXPLAINS a breakage, which is
// the copy-inventory mistake a second time. Line comments, trailing comments, and block comments all go.
const LF = String.fromCharCode(10);   // no escape in this file survives the tooling intact
const code = app.split(LF)
  .filter(l => { const t = l.trim(); return !(t.startsWith("//") || t.startsWith("*") || t.startsWith("/*")); })
  .map(l => { const i = l.search(/(^|[^:"'`])\/\//); return i === -1 ? l : l.slice(0, i); })
  .join(LF)
  .replace(/\/\*[\s\S]*?\*\//g, " ");

let failures = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "ok  " : "FAIL"}  ${name}${ok || !detail ? "" : " — " + detail}`);
  if (!ok) failures++;
};

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ⚠️ THE QUESTION IS GLOBAL, NOT PER-MODULE, and my first version got this wrong in the direction that
// wastes someone's afternoon. It asked "is this symbol in THIS module's import line", which flags `tierOf`
// (imported from skilltree.js, also exported by worldtick.js) and any symbol brought in on a separate
// statement. Two false positives out of three findings — a checker that cries wolf gets muted, and then it
// is worth less than nothing. So: collect every name app.js imports from ANYWHERE, and every name it
// declares locally, then flag only what is called and comes from nowhere.
const allImported = new Set();
for (const m of app.matchAll(/import\s*\{([^}]*)\}\s*from\s*["'][^"']+["']/g)) {
  for (const part of m[1].split(",")) {
    const name = part.trim().split(/\s+as\s+/).pop().trim();
    if (name) allImported.add(name);
  }
}
for (const m of app.matchAll(/import\s+([A-Za-z_$][\w$]*)\s+from/g)) allImported.add(m[1]);   // default imports
const declaredLocally = new Set([
  ...[...app.matchAll(/(?:^|\s)(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/g)].map(m => m[1]),
  ...[...app.matchAll(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/g)].map(m => m[1]),
]);

const problems = [];
for (const f of readdirSync(join(root, "engine")).filter(x => x.endsWith(".js"))) {
  const mod = f.replace(/\.js$/, "");
  const src = readFileSync(join(root, "engine", f), "utf8");
  const exported = [...src.matchAll(/export\s+(?:async\s+)?(?:function|const|class)\s+([A-Za-z_$][\w$]*)/g)].map(m => m[1]);
  // ⛔ SNG-390 — THIS SKIP WAS THE GUARD'S OWN BLIND SPOT, and it hid exactly the bug this file
  // exists to catch. It read "app.js does not reference this module at all, so nothing to check" — but
  // the FIRST symbol used from a NEW module is precisely the case with no import line yet, which is a
  // ReferenceError at runtime and invisible here. `companyPlaces` shipped exactly that way: called in
  // app.js, imported nowhere, and this checker reported all clear.
  // ⚠️ So an unreferenced module is still SCANNED. The cost is a wider net over symbol names that
  // might collide with a local; that is what `declaredLocally` and the global import set already handle.

  for (const sym of exported) {
    if (allImported.has(sym) || declaredLocally.has(sym)) continue;
    // Called as a bare function, not as `something.sym(` — a property access is a different symbol.
    const called = new RegExp("(^|[^.\\w$])" + escapeRe(sym) + "\\s*\\(", "m");
    // ⛔ SNG-390 — THE SECOND BLIND SPOT IN THIS GUARD, FOUND THE SAME WAY AS THE FIRST: by shipping
    // straight through it. It only ever looked for `sym(` — a CALL — so a symbol passed as a VALUE was
    // invisible. `bandFactor` went in as `{ bandFn: bandFactor }`, unimported, and this file reported all
    // clear; it would have been a ReferenceError the moment anyone opened the "whose ground" layer.
    // ⚠️ A REFERENCE IS AS BINDING AS A CALL, so both forms are checked: `sym(`, and a bare `sym` that is
    // not a property access and is followed by a comma, bracket or line end.
    const passed = new RegExp("(^|[^.\\w$])" + escapeRe(sym) + "\\s*(?=[,)\\]}]|$)", "m");
    // ⛔ TEST THE STRIPPED SOURCE, NOT THE RAW FILE. This built `code` with comments removed and then
    // tested `app` — so a symbol merely NAMED in a comment ("`formOf()` never returns falsy") was reported
    // as an unimported call. A checker that flags the note explaining a defect is the copy-inventory
    // mistake again, inside the tool built to catch this very class.
    if (called.test(code) || passed.test(code)) problems.push(`${mod}.js :: ${sym}`);
  }
}

// ⛔ SNG-391 — THE THIRD BLIND SPOT, AND THE WORST OF THE THREE: a symbol that is not exported by
// ANY module cannot appear in an export list, so the scan above never considers it — yet app.js can
// still call it and die. `fetchJSON` is a PRIVATE helper inside engine/state.js; `loadTerrain` called it
// as if it were global, every open of the world map threw, and my own catch dressed the ReferenceError
// as the polite "could not be read" fallback. Erik reported "doesn't load"; the console knew why and the
// screen did not. ⚠️ A fallback that catches its own author's crash is the one failure mode of
// graceful degradation, and only a guard that knows the PRIVATE names can see through it.
const privateEngine = new Set();
for (const f of readdirSync(join(root, "engine")).filter((x) => x.endsWith(".js"))) {
  const src = readFileSync(join(root, "engine", f), "utf8");
  const exported = new Set([...src.matchAll(/export\s+(?:async\s+)?(?:function|const|class)\s+([A-Za-z_$][\w$]*)/g)].map((m) => m[1]));
  // ⚠️ the m-flag ^ instead of an alternation with a newline — this file's header warns that no escape
  // survives the authoring tooling, and the previous form of this line proved it again (a \n became a
  // literal line break inside the regex and the whole harness failed to parse).
  for (const m of src.matchAll(/^\s*(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/gm)) {
    if (!exported.has(m[1])) privateEngine.add(m[1]);
  }
}
const phantoms = [];
for (const sym of privateEngine) {
  if (allImported.has(sym) || declaredLocally.has(sym)) continue;
  const called = new RegExp("(^|[^.\\w$])" + escapeRe(sym) + "\\s*\\(", "m");
  if (called.test(code)) phantoms.push(sym);
}
check(`353b: app.js never calls a PRIVATE engine helper as if it were global (${phantoms.length ? phantoms.join(", ") : "none"})`,
  phantoms.length === 0,
  phantoms.map((s2) => `${s2} exists only inside an engine module and is not exported — ReferenceError at the call site`).join(" · "));

for (const p of problems) console.log(`      called in app.js but NOT imported: ${p}`);
check(`353b: every engine symbol app.js CALLS is imported (${problems.length ? problems.length + " missing" : "none missing"})`,
  problems.length === 0, problems.join(" · "));

// ⚠️ AND THE BROADER GUARD: app.js must at least PARSE. A syntax error there is invisible to a suite that
// only ever imports from engine/, and it is total — nothing renders at all.
let parses = true, why = "";
try {
  // Strip module syntax so it can be parsed as a plain function body; this catches structural breakage
  // (unbalanced braces, a mangled template literal) without executing any browser-dependent code.
  // ⛔ AN IMPORT MAY SPAN LINES, AND THIS STRIPPER ASSUMED IT COULD NOT (2026-09-07). A legal multi-line import left
  // its continuation lines behind, `new Function` choked on them, and the report read "app.js parses: Unexpected
  // identifier 'from'" while `node --check app.js` exited 0 — a failing check wearing a real defect's clothes.
  // ⚠️ Non-greedy to the first `from "…";` so two imports are never swallowed as one.
  new Function(app.replace(/^import\s[\s\S]*?from\s*["'][^"']+["'];?/gm, "").replace(/^import\s+["'][^"']+["'];?/gm, "").replace(/^export /gm, ""));
} catch (e) { parses = false; why = e.message; }
check("353b: app.js parses — a syntax error there renders NOTHING and no engine test would see it", parses, why);

// ⛔ CCODE-378 — A MERGE CONFLICT COMMITTED WITH ITS MARKERS IN. 6f9370fb3 (2026-09-16) carried `<<<<<<< HEAD` blocks into app.js,
// engine/version.js, engine/worldtick.js and index.html. The check above named app.js ("Unexpected token '<<'"), which is the symptom
// and one file of four: index.html is parsed by no test at all, and a marker in a content file or a doc would read as data. So every
// tracked text file is scanned for the two unambiguous markers at the start of a line (a bare `=======` is also a Markdown heading rule,
// so it is not one of them). Saves are skipped: they are the players' own writes, not code.
{
  const { execFileSync } = await import("node:child_process");
  let hits = [], ran = true;
  try {
    hits = execFileSync("git", ["grep", "-n", "-I", "-E", "^(<{7} |>{7} )", "--", ".", ":!characters"],
      { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).split(LF).filter(Boolean);
  } catch (e) {
    // git grep exits 1 when NOTHING matches — the passing case; anything else means the scan did not run
    if (e?.status !== 1) { ran = false; hits = [String(e?.message || e).split(LF)[0]]; }
  }
  check(`CCODE-378: no tracked file carries a merge-conflict marker (${ran ? (hits.length ? hits.length + " — " + hits.slice(0, 4).join(" · ") : "none") : "the scan could not run: " + hits[0]})`,
    ran && hits.length === 0, hits.slice(0, 8).join(" · "));
}

// ⛔ CCODE-425 — EVERY NAME A FILE READS IS A NAME IN SCOPE, OR A GLOBAL THE RUNTIME REALLY HAS. The checks above close the IMPORTED
// half of the class; a name deleted from its own function was still invisible. CCODE-415 deleted the line declaring `disc` and left the
// line reading it, and every rolled action threw between the intent parse and the GM call (CCODE-424: Erik, "The game seems to be having
// trouble with the GM"). The fifth of its kind to reach play — `formerCompany`, `pinFact`, `companyPlaces`, `opts`, `disc`. ⚠️ A file-wide
// list of names would not have caught it: `disc` IS declared in app.js, as `queueDiscoveryMoment`'s parameter. Only scope sees it.
// ⚑ First run, 2026-09-18: three more, all live — `num` (every project sabotage threw), `currentDay` (every project the fiction opened
// threw) and `verified` (the Legs copy button). ⛑ A real parser: tests/scope_scan.mjs borrows the acorn Node ships for its own REPL.
{
  const { execFileSync } = await import("node:child_process");
  const scanFiles = ["app.js", ...readdirSync(join(root, "engine")).filter(f => f.endsWith(".js")).sort().map(f => "engine/" + f)];
  const runScan = (args, input) => JSON.parse(execFileSync(process.execPath, ["--expose-internals", join(root, "tests", "scope_scan.mjs"), ...args],
    { cwd: root, encoding: "utf8", input, maxBuffer: 256 * 1024 * 1024, stdio: [input == null ? "ignore" : "pipe", "pipe", "pipe"] }));
  // ⚑ Each browser-only name checked present on a live `window` (2026-09-18). Node supplies the language's own globals; the names only
  // Node has are REMOVED, because app.js runs in a browser and a `process` there is a ReferenceError.
  const BROWSER_GLOBALS = ["window", "document", "localStorage", "sessionStorage", "location", "navigator", "history", "screen", "alert", "confirm",
    "prompt", "open", "print", "requestAnimationFrame", "cancelAnimationFrame", "requestIdleCallback", "cancelIdleCallback", "MutationObserver",
    "ResizeObserver", "IntersectionObserver", "NodeFilter", "Node", "Element", "HTMLElement", "Event", "CustomEvent", "KeyboardEvent", "DOMParser",
    "Image", "Audio", "SpeechSynthesisUtterance", "speechSynthesis", "getComputedStyle", "getSelection", "matchMedia", "innerWidth", "innerHeight",
    "devicePixelRatio", "scrollTo", "FileReader", "createImageBitmap", "indexedDB", "caches", "WebSocket", "Worker", "FormData"];
  const NODE_ONLY = new Set(["process", "Buffer", "global", "setImmediate", "clearImmediate", "require", "module", "exports", "__filename", "__dirname"]);
  const allowed = new Set([...Object.getOwnPropertyNames(globalThis).filter(n => !NODE_ONLY.has(n)), ...BROWSER_GLOBALS]);
  // ⚠️ A READ THAT IS SAFE ONLY BECAUSE OF A GUARD names the guard here, one site at a time.
  const EXEMPT = [{ file: "engine/worldglobe.js", name: "Buffer", why: "b64() reaches it only when `atob` is absent — the Node path, behind a typeof test" }];
  let scan = null, fixture = null, why = "";
  try {
    scan = runScan(scanFiles);
    fixture = runScan(["-"], "function queueMoment(disc) { return disc.name; }\nasync function onChoice(choice) { const nv = choice.nv; if (typeof later === 'undefined') {} if (disc) return disc.name; return { nv }; }\n")["-"];
  } catch (e) { why = String(e?.message || e).split(LF)[0]; }
  check(`CCODE-425: the scope scan RAN — Node's own parser, ${scanFiles.length} files${why ? "" : ", every one parsed"}`,
    !!scan && Object.values(scan).every(r => Array.isArray(r)), why || Object.entries(scan || {}).filter(([, r]) => !Array.isArray(r)).map(([f, r]) => `${f}: ${r.parseError}`).join(" · "));
  check("CCODE-425: ⛔ it reads SCOPE, not a list of names — the CCODE-424 shape is caught though another function's parameter is called `disc`, and `typeof` of an absent name is not a read",
    Array.isArray(fixture) && fixture.length === 2 && fixture.every(x => x.name === "disc" && x.line === 2), JSON.stringify(fixture));
  const unresolved = [];
  for (const [f, reads] of Object.entries(scan || {})) for (const r of Array.isArray(reads) ? reads : []) {
    if (allowed.has(r.name) || EXEMPT.some(x => x.file === f && x.name === r.name)) continue;
    unresolved.push(`${r.name} @ ${f}:${r.line}`);
  }
  check(`CCODE-425: ⛔ every name app.js and the engine read is declared in a scope that encloses the read, or is a global the runtime has (${unresolved.length ? unresolved.length + " not" : "all"})`,
    !!scan && unresolved.length === 0, unresolved.slice(0, 12).join(" · "));
}

console.log(failures ? `\nIMPORT INTEGRITY: ${failures} failure(s)` : "\nImport integrity: all checks passed.");
process.exit(failures ? 1 : 0);
