#!/usr/bin/env node
/* plain_words.mjs — CCODE-825 (SPEC_aevi_agent_architecture §22): WHAT A PLAYER READS, READ FOR PLAIN WORDS.
 *
 * "The tooltip said the lattice was thin. What lattice?" Every line a player is shown to explain something (a tooltip, a hint, the ⓘ pages, what a craft, a thing, a place or a people says of itself) is read for three things:
 *   (a) a HOUSE WORD, one this game means something of its own by, with no plain word beside it to say what. The list, with the plain meaning of each, is content/packs/core/rules/house_words.json;
 *   (b) a sentence of more than 25 words;
 *   (c) a sentence with nobody in it: three or more of the -tion, -ness, -ment kind, and no person to do anything.
 * ⛔ THE COUNT CAN'T GO UP. What is there today is written down in po/PLAIN_WORDS.md, and a push that adds to it fails here and is told which line did it.
 *
 *   node tests/plain_words.mjs                    the check
 *   node tests/plain_words.mjs --write            …and write the page again. Refuses to write a higher count:
 *   node tests/plain_words.mjs --write --allow "why"
 *   node tests/plain_words.mjs --show '<regex>'   print the flags whose kind, word or place matches
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LONG = 25, NOBODY = 3, PAGE = "po/PLAIN_WORDS.md";
const rd = (p, root = ROOT) => readFileSync(join(root, p), "utf8").replace(/\r\n/g, "\n"), rj = (p, root) => JSON.parse(rd(p, root));
const clean = t => String(t ?? "").replace(/<[^>]*>/g, " ").replace(/&(?:#\d+|[a-z]+);/g, " ").replace(/\*\*/g, "").replace(/[⛔⚠⚑⛑⬜✅➡❌]\uFE0F? ?/gu, "").replace(/\s+/g, " ").trim();
const words = s => s.split(/\s+/).filter(w => /[\p{L}\d…]/u.test(w));

// ── what is read for ──
const SOMEBODY = /\b(?:you|your|yours|yourself|they|them|their|he|she|his|her|we|us|our|who|whose|whoever|nobody|somebody|someone|anyone|anybody|everyone|everybody|people|person|player|character|companion|GM)\b/i;
const IDEA = /\b\p{L}{3,}(?:tion|sion|ness|ity|ment|ance|ence|ism|ship)s?\b/giu;
/** The house words, ready to look for. `means` is what a writer is told to say; `with` is what counts as having said it. */
export const houseWords = (root = ROOT) => rj("content/packs/core/rules/house_words.json", root).list.map(w => ({ ...w, re: new RegExp(w.find, "i"), ok: new RegExp(w.with, "i") }));
/** What is wrong with one piece of text. → [{ why, of, s }]. Pure. */
export function flagsOf(text, house) {
  const t = clean(text), out = [];
  for (const w of house) if (w.re.test(t) && !w.ok.test(t)) out.push({ why: "house word", of: w.word, means: w.means, s: t });
  for (const s of t.split(/(?<=[.!?])\s+|\s·\s/)) {
    const n = words(s).length;
    if (n > LONG) out.push({ why: "long", of: `${n} words`, s });
    else if (n >= 6 && !SOMEBODY.test(s) && (s.match(IDEA) || []).length >= NOBODY) out.push({ why: "nobody in it", of: s.match(IDEA).join(", "), s });
  }
  return out;
}

// ── the app's own words, out of its source ──
/** past the `}` that closes an expression, whatever strings and comments are in it */
function past(s, i) {
  for (let d = 1; i < s.length && d; i++) {
    const c = s[i];
    if (c === "/" && s[i + 1] === "/" && /[\s;,{(]/.test(s[i - 1] || " ")) while (i < s.length && s[i] !== "\n") i++;
    else if (c === "/" && s[i + 1] === "*") i = s.indexOf("*/", i) + 1;
    else if (c === '"' || c === "'") { i++; while (i < s.length && s[i] !== c && s[i] !== "\n") i += s[i] === "\\" ? 2 : 1; }
    else if (c === "`") { i++; while (i < s.length && s[i] !== "`") i = s[i] === "\\" ? i + 2 : s[i] === "$" && s[i + 1] === "{" ? past(s, i + 2) : i + 1; }
    else if (c === "{") d++; else if (c === "}") d--;
  }
  return i;
}
/** the words from `i` on, up to where `end` says; what is worked out in between is a "…" in them, and its code is in `ex` */
function upTo(s, i, end) {
  let t = ""; const ex = [];
  while (i < s.length && !end(s, i)) {
    if (s[i] === "\\") { const u = /^\\u([0-9a-f]{4})/i.exec(s.slice(i, i + 6)); t += u ? String.fromCharCode(parseInt(u[1], 16)) : s[i + 1] === "n" ? " " : s[i + 1]; i += u ? 6 : 2; }
    else if (s[i] === "$" && s[i + 1] === "{") { const j = past(s, i + 2); ex.push(s.slice(i + 2, j - 1)); t += "…"; i = j; }
    else t += s[i++];
  }
  return { t, ex, i };
}
/** every string said inside an expression */
function said(ex) {
  const out = [];
  for (let i = 0; i < ex.length; i++) {
    const c = ex[i];
    if (c === "/" && ex[i + 1] === "/") { while (i < ex.length && ex[i] !== "\n") i++; }
    else if (c === "/" && ex[i + 1] === "*") i = ex.indexOf("*/", i) + 1;
    else if (c === '"' || c === "'" || c === "`") { const r = upTo(c === "`" ? ex : ex.replace(/\$\{/g, "$ {"), i + 1, (s, k) => s[k] === c); out.push(r.t, ...r.ex.flatMap(said)); if (c === "`") i = r.i; else { i++; while (i < ex.length && ex[i] !== c) i += ex[i] === "\\" ? 2 : 1; } }
  }
  return out;
}
/** The tooltips and hints of a source file: [{ where, kind, text }]. Pure. */
export function appWords(src, file = "app.js") {
  const out = [], seen = new Set(), nl = []; for (let i = src.indexOf("\n"); i >= 0; i = src.indexOf("\n", i + 1)) nl.push(i);
  const lineAt = i => { let a = 0, b = nl.length; while (a < b) { const m = (a + b) >> 1; if (nl[m] < i) a = m + 1; else b = m; } return a + 1; };
  const add = (kind, i, t) => { t = clean(t); if (words(t).length >= 4 && !seen.has(t)) { seen.add(t); out.push({ where: `${file}:${lineAt(i)}`, kind, text: t }); } };
  const take = (kind, i, r) => { add(kind, i, r.t); for (const x of r.ex.flatMap(said)) add(kind, i, x); };
  for (const m of src.matchAll(/(?<![\w-])title="/g)) take("tooltip", m.index, upTo(src, m.index + 7, (s, i) => s[i] === '"'));
  for (const m of src.matchAll(/<(span|p|div|small|li|em)\b[^<>]*?class="(?:hint|help-|work-note|map-details-desc|footer-note)[^"]*"[^<>]*>/g)) take("hint", m.index, upTo(src, m.index + m[0].length, (s, i) => s[i] === "`" || s.startsWith(`</${m[1]}>`, i)));
  return out;
}

// ── what the content says of itself ──
const folder = (root, d) => (existsSync(join(root, d)) ? readdirSync(join(root, d)).filter(f => f.endsWith(".json")).map(f => `${d}/${f}`) : []);
const each = x => (Array.isArray(x) ? x : x && typeof x === "object" ? Object.entries(x).filter(([k]) => !k.startsWith("_")).map(([k, v]) => (v && typeof v === "object" ? { id: k, ...v } : null)) : []).filter(x => x && typeof x === "object");
export function contentWords(root = ROOT) {
  const out = [], add = (kind, where, text) => { if (typeof text === "string" && words(clean(text)).length >= 4) out.push({ kind, where, text: clean(text) }); };
  for (const e of rj("content/packs/core/rules/helper_text.json", root).entries) for (const k of ["short", "more"]) add("help page", `${e.id} (${k})`, e[k]);
  for (const f of folder(root, "content/packs/core/abilities")) for (const a of each(rj(f, root).abilities)) { for (const k of ["plainly", "description", "notFor"]) add("craft", `${a.id} (${k})`, a[k]); for (const t of each(a.tree)) for (const k of ["grants", "cannot"]) add("craft", `${a.id} rank ${t.rank} (${k})`, t[k]); }
  for (const p of ["core", "valley"]) for (const f of folder(root, `content/packs/${p}/items`)) { const j = rj(f, root); for (const it of each(j.items || j.item || [])) add("thing", `${it.id} (description)`, it.description); }
  for (const f of folder(root, "content/packs/valley/locations")) { const j = rj(f, root), l = j.location || j; add("place", `${l.id || f.split("/").pop().slice(0, -5)} (description)`, l.descriptionSeed || l.description); }
  for (const b of each(rj("content/packs/valley/bestiary.json", root).roster)) for (const k of ["look", "danger"]) add("creature", `${b.id} (${k})`, b[k]);
  const O = rj("content/packs/core/rules/origins.json", root), B = rj("content/packs/core/rules/backgrounds.json", root);
  for (const o of each(O.origins)) for (const k of ["description", "whyYouAreHere"]) add("where you are from", `${o.id} (${k})`, o[k]);
  for (const b of each(B.backgrounds)) add("where you are from", `${b.id} (description)`, b.description);
  return out;
}
const MINE = new Set(["tooltip", "hint", "help page"]);
/** Everything that was read, and every flag on it. `mine`: the app's own words, which whoever builds it puts right; the rest is the world's, and Erik's to say. */
export function scan(root = ROOT) {
  const house = houseWords(root), read = [...appWords(rd("app.js", root)), ...contentWords(root)], flags = read.flatMap(x => flagsOf(x.text, house).map(f => ({ ...f, kind: x.kind, where: x.where, mine: MINE.has(x.kind) })));
  const counts = {}, total = {}; for (const x of read) { total[x.kind] = (total[x.kind] || 0) + 1; counts[x.kind] ??= 0; } for (const f of flags) counts[f.kind]++;
  return { read: read.length, total, flags, counts };
}
/** The counts as they were written down, or null. Pure. */
export function writtenDown(page) { const m = /<!-- counts (\{.*?\}) -->/.exec(String(page || "")); try { return m ? JSON.parse(m[1]) : null; } catch { return null; } }
/** Which kinds have more than was written down. Pure. */
export const over = (counts, was) => Object.entries(counts).filter(([k, n]) => n > (was?.[k] ?? 0)).map(([k, n]) => ({ kind: k, n, was: was?.[k] ?? 0 }));

function pageOf(s, house, note) {
  const by = (l, k) => Object.entries(l.reduce((m, f) => ({ ...m, [f[k]]: (m[f[k]] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]), mine = s.flags.filter(f => f.mine), world = s.flags.filter(f => !f.mine), cell = t => String(t).replace(/\|/g, "\\|");
  const row = f => `| ${cell(f.where)} | ${f.why === "house word" ? `**${f.of}**: ${cell(f.means)}` : f.why === "long" ? f.of : `nobody in it (${cell(f.of)})`} | ${cell(f.s.length > 260 ? `${f.s.slice(0, 260)}…` : f.s)} |`;   // prose-cap-ok: a list to work from; the whole line is where the first column says
  const worst = [...world].sort((a, b) => (a.why === "house word" ? 0 : 1) - (b.why === "house word" ? 0 : 1) || (parseInt(b.of) || 0) - (parseInt(a.of) || 0)), shown = [], perKind = {};
  for (const f of worst) if ((perKind[f.kind] = (perKind[f.kind] || 0) + 1) <= 15) shown.push(f);
  return `# What players read, in plain words

<!-- counts ${JSON.stringify(s.counts)} -->

*Written by \`node tests/plain_words.mjs --write\` (CCODE-825, SPEC_aevi_agent_architecture §22). Don't edit it by hand: the numbers are what the check holds the next push to.*${note ? `\n\n*Last let up because: ${note}*` : ""}

${s.read.toLocaleString("en-US")} lines were read. A line is flagged for a **house word** with no plain word beside it, for a **sentence over ${LONG} words**, or for a sentence with **nobody in it**.

| What | Lines | Flags |
|---|---:|---:|
${Object.entries(s.counts).map(([k, n]) => `| ${k}${MINE.has(k) ? "" : " *(needs Erik)*"} | ${s.total[k]} | ${n} |`).join("\n")}

House words met without a meaning: ${by(s.flags.filter(f => f.why === "house word"), "of").map(([w, n]) => `${w} ${n}`).join(" · ") || "none"}.

## The app's own words (CCode puts these right)

${mine.length ? `| Where | Why | The line |\n|---|---|---|\n${mine.map(row).join("\n")}` : "None left."}

## The world's words (needs Erik)

Crafts, things, places, creatures and where people are from are the world's voice, so nothing here was changed. The first fifteen of each kind, house words first; \`node tests/plain_words.mjs --show craft\` prints them all.

${shown.length ? `| Where | Why | The line |\n|---|---|---|\n${shown.sort((a, b) => a.kind.localeCompare(b.kind)).map(f => row({ ...f, where: `${f.kind}: ${f.where}` })).join("\n")}` : "None left."}

## The house words, and what to say

| Word | What it means, said plainly |
|---|---|
${house.map(w => `| ${w.word} | ${cell(w.means)} |`).join("\n")}
`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1] || ""; }, s = scan(), was = existsSync(join(ROOT, PAGE)) ? writtenDown(rd(PAGE)) : null, more = was ? over(s.counts, was) : [];
  const show = arg("--show"); if (show !== null) { const rx = new RegExp(show); for (const f of s.flags) if (rx.test(`${f.kind} ${f.why} ${f.of} ${f.where}`)) console.log(`${f.kind} · ${f.where} [${f.why}: ${f.of}] ${f.s}`); }
  console.log(`plain words: ${s.read} lines read · ${Object.entries(s.counts).map(([k, n]) => `${k} ${n}`).join(" · ")}`);
  if (process.argv.includes("--write")) {
    if (more.length && !arg("--allow")) { console.log(`FAIL  not written: ${more.map(m => `${m.kind} ${m.was} → ${m.n}`).join(", ")}. Put the lines right, or say why with --allow "why".`); process.exit(1); }
    const now = pageOf(s, houseWords(), arg("--allow") || null), at = join(ROOT, PAGE); if (!existsSync(at) || rd(PAGE) !== now) writeFileSync(at, now); process.exit(0);
  }
  if (!was) { console.log(`FAIL  ${PAGE} has no counts in it: run this with --write`); process.exit(1); }
  if (more.length) { for (const m of more) { console.log(`FAIL  ${m.kind}: ${m.was} flags were written down, and there are ${m.n} now`); const page = rd(PAGE); for (const f of s.flags.filter(f => f.kind === m.kind && !page.includes(f.s.slice(0, 120).replace(/\|/g, "\\|"))).slice(0, 8)) console.log(`        ${f.where} [${f.why}: ${f.of}] ${f.s.slice(0, 200)}`); } process.exit(1); }   // prose-cap-ok: a log
  const less = Object.entries(was).filter(([k, n]) => (s.counts[k] ?? 0) < n); if (less.length) console.log(`        fewer than were written down (${less.map(([k, n]) => `${k} ${n} → ${s.counts[k] ?? 0}`).join(", ")}): write it down with --write, or they can come back`);
  console.log("0 FAILURE(S)");
}
