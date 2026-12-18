#!/usr/bin/env node
/* ⛔ CCODE-933 — THE PROCESS KEEPER (Aevi's `po/SPEC_process_keeper.md`, Phase 2). Erik, 12-16: "why don't we have an agent or two that keeps all the
 * procedure and holds us to it rather than relying on any of us to remember it?" It is code, not a model: the work is whether a line exists and whether
 * one file agrees with another. ⚠️ IT ONLY READS. It runs git that reads (`READS`) and nothing else, writes no file, and pushes nothing; its suite proves
 * that from this source before it runs it once.
 *
 *   node scripts/process_keeper.mjs --pre-push           the hook, first thing: git's "<local ref> <local sha> <remote ref> <remote sha>" lines on stdin
 *   node scripts/process_keeper.mjs --range <a>..<b>      CI on a pull request (the playtest runs' PRs are merged on GitHub, where no hook runs)
 *   node scripts/process_keeper.mjs --report [--days 7]   the playtest run and Aevi's session open: what's owed in the files as they stand, and the
 *                                                         blocking checks over the last days of commits, each named by whose commit it was
 *
 * It blocks only on what the pushed range adds or changes, so a miss already in the files never blocks anybody, and there is no baseline file.
 *   K1  a new queue entry under ⛔ OPEN has a `Q<n>` id no other entry has, a `Told Erik:` line (a date, any time, words) and a `Review:` line
 *       (`pending`, `clean (…)`, `issues → po/REPLY_ccode_*.md` or `none (not a spec: …)`)
 *   K2  a commit with a `Queue: Q<n>` trailer, while that entry's `Review:` at the pushed HEAD is `pending` or `issues`
 *   K3  a commit with a `Ships: 1.2, 2.7` trailer must leave each item with its version beside a ✅ in the one list at the pushed HEAD
 *   K4  a `Status:` line with ✅ in the queue, and a ✅ beside a version in the one list, each needs `Seen live:` (a date or a session) or
 *       `⬜ not yet seen live`
 *   K6  a backticked path the flows add, under one of this repo's folders, must exist at the pushed HEAD (patterns, another repo's files, and a
 *       line that says "retired" are let be)
 * Trailers are read from the message's last paragraph only, never its body. K5 and K7 are Phase 3: reports, once there is a week to judge them by.
 * Exit 1 when something blocks; `--report` always exits 0. */
import { spawnSync } from "node:child_process";

const QUEUE = "po/QUEUE_for_ccode.md", FLOWS = "po/OPERATIONAL_FLOWS_sng.md", ONE_LIST = /^po\/SPEC_ONE_LIST_\d{8}\.md$/;
const EMPTY_TREE = "4b825dc642cb6eb9a060e54bf8d69288fbee4904", FOLDERS = /^(scripts|tests|engine|po|docs|rules|data|world)\//;
const OWED_FROM = "2026-12-15";   // Phase 1 gave every open entry from 12-15 on its two lines; an older one was never asked for them
const READS = new Set(["rev-parse", "rev-list", "diff", "show", "log", "cat-file", "ls-tree", "merge-base"]);   // ⛔ the only git it runs: none of them writes

function git(args, { input = null, ok = false } = {}) {
  if (!READS.has(args[0])) throw new Error(`the keeper runs only git that reads, never "git ${args[0]}"`);
  const r = spawnSync("git", args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024, ...(input == null ? {} : { input }) });
  if (r.status !== 0) { if (ok) return null; throw new Error(`git ${args.join(" ")}: ${String(r.stderr || "").trim()}`); }
  return r.stdout;
}
const seenFiles = new Map();
const fileAt = (rev, path) => { const k = `${rev}:${path}`; if (!seenFiles.has(k)) seenFiles.set(k, git(["show", k], { ok: true })); return seenFiles.get(k); };
const existsAt = (rev, path) => git(["cat-file", "-e", `${rev}:${path.replace(/\/+$/, "")}`], { ok: true }) !== null;
const isCommit = (rev) => git(["cat-file", "-e", `${rev}^{commit}`], { ok: true }) !== null;
const linesOf = (t) => String(t || "").replace(/\r/g, "").split("\n");
const oneListAt = (rev) => linesOf(git(["ls-tree", "--name-only", rev, "po/"], { ok: true })).filter(p => ONE_LIST.test(p)).sort().pop() || null;

/** The lines a diff adds or changes, with their line numbers on the new side. */
function addedLines(base, head, path) {
  const out = git(["diff", "--no-color", "--no-ext-diff", "-U0", base, head, "--", path], { ok: true }) || "";
  const rows = []; let n = 0, inHunk = false;
  for (const l of out.split("\n")) {
    const h = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(l);
    if (h) { n = Number(h[1]); inHunk = true; continue; }
    if (!inHunk) continue;
    if (l.startsWith("+")) { rows.push({ n, text: l.slice(1).replace(/\r$/, "") }); n++; }
  }
  return rows;
}
const changed = (base, head, path) => (git(["diff", "--name-only", base, head, "--", path], { ok: true }) || "").trim().length > 0;

/** The queue's entries, each with its section, id, heading date and body lines. */
function entriesOf(text) {
  const out = []; let section = "", cur = null;
  linesOf(text).forEach((t, i) => {
    if (/^## /.test(t)) { section = t; cur = null; return; }
    if (/^### /.test(t)) {
      cur = { heading: t, n: i + 1, open: /⛔ OPEN/.test(section), id: (/^### (Q\d+)\b/.exec(t) || [])[1] || null, date: (/\b(\d{4}-\d{2}-\d{2})\b/.exec(t) || [])[1] || null, body: [] };
      out.push(cur); return;
    }
    if (cur) cur.body.push({ n: i + 1, text: t });
  });
  return out;
}
// A `Review:` starts a line, or follows the `Told Erik:` sentence on the same one ("Told Erik: 2026-12-15, in chat. Review: pending: …").
const REVIEW = /(?:^|[.)]\s+)Review:\s*(?:pending\b|clean \(.+?\)|none \(not a spec:.+?\)|issues\b.*?→\s*`?po\/REPLY_ccode_[\w.-]+\.md`?)/;
const reviewKind = (e) => {
  const l = e?.body.map(x => x.text).find(t => /(?:^|[.)]\s+)Review:/.test(t)) || "", v = (/(?:^|[.)]\s+)Review:\s*(.*)$/.exec(l) || [])[1] || "";
  return /^clean \(/.test(v) ? "clean" : /^none \(not a spec:/.test(v) ? "none" : /^pending\b/.test(v) ? "pending" : /^issues\b/.test(v) ? "issues" : null;
};
const closedEntry = (e) => e.body.some(x => /^Status:/.test(x.text));   // K4's one mark of a closed entry: it owes no review
function toldOk(e) {
  const l = e.body.find(x => /^Told Erik:/.test(x.text))?.text; if (!l) return false;
  const m = /^Told Erik:\s*\d{4}-\d{2}-\d{2}\b(.*)$/.exec(l); return !!m && (m[1].match(/[A-Za-z]{2,}/g) || []).length >= 2;
}
/** K1 over one entry: what it lacks, in words; [] when it has all of it. A closed entry (a `Status:` line) owes no review. */
function entryMisses(e, all) {
  const miss = [];
  if (!e.id) miss.push("no Q id in its heading");
  else if (all.filter(x => x.id === e.id).length > 1) miss.push(`its id ${e.id} is another entry's too`);
  if (closedEntry(e)) return miss;
  if (!toldOk(e)) miss.push("no `Told Erik:` line with a date and what it does");
  if (!e.body.some(x => REVIEW.test(x.text))) miss.push("no `Review:` line with one of its four values");
  return miss;
}
/** An entry is the same entry when its words are: the id, the icons and the marks around them aside. Aevi's 12-16 commit gave every heading
 *  its id and took the ✅ icons off; none of those entries is new. */
const headingKey = (h) => String(h || "").replace(/^###\s*/, "").replace(/^Q\d+\s*·\s*/, "").replace(/[^A-Za-z0-9]+/g, "").toLowerCase();
const SEEN = /Seen live:\s*(?:\d{4}-\d{2}-\d{2}|S\d+)|⬜ not yet seen live/;
const closedInQueue = (t) => /^Status:/.test(t) && t.includes("✅");
const closedInList = (t) => /✅[^\n]{0,40}?\b\d+\.\d+\.\d+\b/.test(t);
/** K6 over one line of the flows: the paths it names that aren't there. */
function stalePaths(text, has) {
  if (/retired/i.test(text)) return [];
  return [...text.matchAll(/`([^`\n]+)`/g)].map(m => m[1].trim().split(/\s+/)[0]).filter(p => FOLDERS.test(p) && !/[*]|NNN|(?:^|[_/-])name(?:[_./-]|$)/.test(p) && !has(p));
}
const trailersOf = (sha) => trailersIn(git(["log", "-1", "--format=%B", sha]));
function trailersIn(message) {
  const msg = linesOf(message).join("\n").trim();
  const last = msg.split(/\n\s*\n/).pop() || "", take = (k) => [...last.matchAll(new RegExp(`^${k}:\\s*(.+)$`, "gm"))].flatMap(m => m[1].split(/[,\s]+/)).filter(Boolean);
  return { queue: take("Queue"), ships: take("Ships") };
}
const subjectOf = (sha) => linesOf(git(["log", "-1", "--format=%s", sha]))[0] || "";
const whoseOf = (subject, sha) => /^\[Aevi\]/.test(subject) ? "Aevi" : ((/\((CCODE-\d+)\)\s*$/.exec(subject) || [])[1]) || `${sha.slice(0, 9)} (${linesOf(git(["log", "-1", "--format=%an", sha]))[0] || "?"})`;

/** Every blocking check over what `base..head` adds, read at `head` (the pushed HEAD). → [{ k, where, what }] */
function checkRange(base, head, { ref = head } = {}) {
  const from = git(["merge-base", base, head], { ok: true })?.trim() || base;   // the range's own changes, not what landed on the other side since
  const found = [], say = (k, where, what, date = null) => found.push({ k, where, what, date });
  // K1 — a new entry carries its id and its two lines
  if (changed(from, head, QUEUE)) {
    const now = entriesOf(fileAt(ref, QUEUE)), before = entriesOf(fileAt(from, QUEUE)), was = new Set(before.map(e => e.id).filter(Boolean));
    const count = (list) => list.reduce((m, e) => m.set(headingKey(e.heading), (m.get(headingKey(e.heading)) || 0) + 1), new Map()), wasN = count(before), nowN = count(now);
    const heads = new Set(addedLines(from, head, QUEUE).filter(l => /^### /.test(l.text)).map(l => l.text));
    // new: more entries with these words than there were (a heading only re-marked is the same entry), and not an id that was there alone
    const isNew = (x) => (nowN.get(headingKey(x.heading)) || 0) > (wasN.get(headingKey(x.heading)) || 0) && !(x.id && was.has(x.id) && now.filter(y => y.id === x.id).length === 1);
    for (const e of now.filter(x => x.open && heads.has(x.heading) && isNew(x)))
      for (const m of entryMisses(e, now)) say("K1", `${QUEUE}:${e.n}`, `${e.id || "a new entry"}: ${m}`, e.date);
    // K4 — closed means seen, in the queue
    for (const l of addedLines(from, head, QUEUE)) if (closedInQueue(l.text) && !SEEN.test(l.text)) say("K4", `${QUEUE}:${l.n}`, "a ✅ Status line with neither `Seen live:` nor `⬜ not yet seen live`");
  }
  // K4 — …and in the one list
  for (const path of linesOf(git(["diff", "--name-only", from, head, "--", "po/"], { ok: true })).filter(p => ONE_LIST.test(p)))
    for (const l of addedLines(from, head, path)) if (closedInList(l.text) && !SEEN.test(l.text)) say("K4", `${path}:${l.n}`, "a ✅ beside a version with neither `Seen live:` nor `⬜ not yet seen live`");
  // K6 — the flows point at things that are there
  if (changed(from, head, FLOWS)) for (const l of addedLines(from, head, FLOWS)) for (const p of stalePaths(l.text, (x) => existsAt(ref, x))) say("K6", `${FLOWS}:${l.n}`, `\`${p}\` isn't in this repo`);
  // K2 and K3 — what a commit says it builds, read from its trailers
  const commits = linesOf(git(["rev-list", "--no-merges", `${from}..${head}`], { ok: true })).filter(Boolean);
  const queueNow = entriesOf(fileAt(ref, QUEUE)), listPath = oneListAt(ref), list = listPath ? linesOf(fileAt(ref, listPath)) : [];
  for (const sha of commits) {
    const t = trailersOf(sha), who = whoseOf(subjectOf(sha), sha);
    for (const id of t.queue) {
      const kind = reviewKind(queueNow.find(e => e.id === id));
      if (kind !== "clean" && kind !== "none") say("K2", `${who} ${sha.slice(0, 9)}`, `builds ${id}, whose Review: is ${kind || (queueNow.some(e => e.id === id) ? "missing" : "nowhere: there's no such entry")}`);
    }
    if (t.ships.length) {
      const v = (() => { try { return JSON.parse(fileAt(sha, "version.json") || "{}").version || null; } catch { return null; } })();
      for (const item of t.ships) {
        const line = list.find(l => new RegExp(`^(?:- )?\\*\\*${item.replace(/\./g, "\\.")}\\b|^\\|\\s*${item.replace(/\./g, "\\.")}\\s*\\|`).test(l));
        if (!line) say("K3", `${who} ${sha.slice(0, 9)}`, `ships ${item}, and the one list has no item ${item}`);
        else if (!line.includes("✅") || (v && !line.includes(v))) say("K3", `${who} ${sha.slice(0, 9)}`, `ships ${item}, and the one list doesn't say ✅ ${v || "its version"} beside it`);
      }
    }
  }
  return found;
}

/** ⛔ CCODE-1131 (Aevi's review of the suites, keeper rule 2): IS THE PRE-PUSH HOOK SWITCHED ON IN THIS CLONE? Read from the config files themselves, never
 *  by `git config` and never from a file (the keeper runs only git that reads, and imports no fs): `rev-parse --git-path hooks` is the folder git will run
 *  hooks from, `<git dir>/hooks` when nothing set it. A clone where it is that pushes with no ratchet. → true, false, or null when it can't tell */
function hooksOn() {
  const p = git(["rev-parse", "--git-path", "hooks"], { ok: true })?.trim(), dir = git(["rev-parse", "--git-common-dir"], { ok: true })?.trim();
  if (!p || !dir) return null;
  const norm = (s) => s.replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
  return norm(p) !== `${norm(dir)}/hooks`;
}

/** What's owed in the files as they stand, and the week's commits checked one by one, each miss named once, by whose commit brought it where a commit
 *  of the week did (the files' own misses are Aevi's to write: the queue's lines, the Seen live, the flows). → lines of words */
function report({ days = 7, head = "HEAD" } = {}) {
  const owed = new Map(), key = (f) => `${f.k}|${f.k === "K6" ? "" : f.where}|${f.what}`, add = (who, f) => { const k = key(f); if (!owed.has(k)) owed.set(k, { who, ...f }); else if (who !== "Aevi") owed.get(k).who = who; };
  const q = entriesOf(fileAt(head, QUEUE)), listPath = oneListAt(head);
  for (const e of q.filter(x => x.open))
    for (const m of entryMisses(e, q).filter(x => !/Told Erik|Review/.test(x) || (e.date && e.date >= OWED_FROM && !closedEntry(e)))) add("Aevi", { k: "K1", where: `${QUEUE}:${e.n}`, what: `${e.id || "an entry"}: ${m}` });
  for (const e of q) for (const l of e.body) if (closedInQueue(l.text) && !SEEN.test(l.text)) add("Aevi", { k: "K4", where: `${QUEUE}:${l.n}`, what: "a ✅ Status line with neither `Seen live:` nor `⬜ not yet seen live`" });
  // each unseen ✅ is named by its item, or by the item it sits under (1.6's lines are bullets under its heading), and counted where there are several
  let under = null; const unseen = listPath ? linesOf(fileAt(head, listPath)).map((t, i) => { const id = (/^(?:- )?\*\*(\d+\.\d+)\b/.exec(t) || [])[1]; if (id) under = id; else if (/^#/.test(t)) under = null; return { t, n: i + 1, item: id || under }; }).filter(x => closedInList(x.t) && !SEEN.test(x.t)) : [];
  const byItem = unseen.reduce((m, x) => m.set(x.item || `line ${x.n}`, (m.get(x.item || `line ${x.n}`) || 0) + 1), new Map());
  linesOf(fileAt(head, FLOWS)).forEach((t, i) => { for (const p of stalePaths(t, (x) => existsAt(head, x))) add("Aevi", { k: "K6", where: `${FLOWS}:${i + 1}`, what: `\`${p}\` isn't in this repo` }); });
  // ⚠️ A WEEK IS THOUSANDS OF COMMITS, nearly all of them saves. Only a commit that touches the queue, the flows or the one list, or carries a
  // trailer, can owe anything here, so only those are checked one by one; the rest are read once, in one log, for their subjects.
  const since = `--since=${days} days ago`, touching = new Set(linesOf(git(["log", since, "--no-merges", "--format=%H", head, "--", QUEUE, FLOWS, "po/SPEC_ONE_LIST_*.md"])).filter(Boolean)), bare = [];
  for (const rec of String(git(["log", since, "--no-merges", "--format=%H%x1f%s%x1f%B%x1e", head]) || "").split("\x1e")) {
    const [sha, subject = "", body = ""] = rec.replace(/^\s+/, "").split("\x1f"); if (!/^[0-9a-f]{40}$/.test(sha || "")) continue;
    const t = trailersIn(body), cc = /\(CCODE-\d+\)\s*$/.test(subject);
    if (cc && !t.queue.length && !t.ships.length) bare.push(whoseOf(subject, sha));
    if (!touching.has(sha) && !t.queue.length && !t.ships.length) continue;
    const parent = git(["rev-parse", "--verify", "-q", `${sha}^`], { ok: true })?.trim();
    if (!parent) continue;   // the first commit there is adds everything; it is nobody's push
    for (const f of checkRange(parent, sha, { ref: head })) {
      if (f.k === "K4" && listPath && f.where.startsWith(listPath)) continue;   // the list's unseen ✅ are counted in one line below
      if (f.k === "K1" && /Told Erik|Review/.test(f.what) && !(f.date && f.date >= OWED_FROM)) continue;   // an entry from before the rule, as in the files
      add(whoseOf(subject, sha), f);
    }
  }
  const out = [...owed.values()].map(f => `${f.who} · ${f.k} · ${f.where}: ${f.what}`);
  if (hooksOn() === false) out.unshift("this clone · hooks · its pushes run no pre-push hook (core.hooksPath is unset), so nothing checks them before main: git config core.hooksPath .githooks");
  if (unseen.length) out.push(`Aevi · K4 · ${listPath}: ${unseen.length} ✅ beside a version with no \`Seen live:\` or \`⬜ not yet seen live\` (${[...byItem].map(([k, c]) => c > 1 ? `${k} ×${c}` : k).join(", ")})`);
  const named = [...new Set(bare)];
  if (bare.length) out.push(`CCode · trailers · ${bare.length} CCODE commit${bare.length === 1 ? "" : "s"} of the last ${days} days name${bare.length === 1 ? "s" : ""} no queue entry and no one-list item (${named.slice(0, 8).join(", ")}${named.length > 8 ? `, and ${named.length - 8} before them` : ""}): a choice, said so it can be asked about`);
  return out;
}

function rangesFromPush(input) {
  const ranges = [];
  for (const line of linesOf(input).filter(Boolean)) {
    const [, local, , remote] = line.trim().split(/\s+/);
    if (!local || /^0+$/.test(local)) continue;   // a branch deleted: nothing added
    if (remote && !/^0+$/.test(remote) && isCommit(remote)) { ranges.push([remote, local]); continue; }
    const mine = linesOf(git(["rev-list", "--reverse", local, "--not", "--remotes"], { ok: true })).filter(Boolean);   // a new branch: what no remote has
    if (!mine.length) continue;
    ranges.push([git(["rev-parse", "--verify", "-q", `${mine[0]}^`], { ok: true })?.trim() || EMPTY_TREE, local]);
  }
  return ranges;
}

const argv = process.argv.slice(2);
if (argv.includes("--report")) {
  const d = Number(argv[argv.indexOf("--days") + 1]) || 7, lines = report({ days: argv.includes("--days") ? d : 7 });
  console.log(lines.length ? `process keeper — owed (${lines.length}):\n${lines.map(l => `  ${l}`).join("\n")}` : "process keeper — nothing owed.");
  process.exit(0);
}
let ranges = [];
if (argv.includes("--range")) { const [a, b] = String(argv[argv.indexOf("--range") + 1] || "").split(".."); if (!a || !b) { console.error("process keeper: --range <base>..<head>"); process.exit(2); } ranges = [[a, b]]; }
else if (argv.includes("--pre-push")) { let input = ""; for await (const chunk of process.stdin) input += chunk; ranges = rangesFromPush(input); }
else { console.error("process keeper: --pre-push (stdin), --range <base>..<head>, or --report [--days N]"); process.exit(2); }
const found = ranges.flatMap(([a, b]) => checkRange(a, b));
if (!found.length) { console.log("process keeper: nothing this push adds is owed."); process.exit(0); }
console.log(`process keeper — ⛔ ${found.length} thing${found.length === 1 ? "" : "s"} this push adds ${found.length === 1 ? "is" : "are"} owed:\n${found.map(f => `  ${f.k} · ${f.where}: ${f.what}`).join("\n")}\n  (po/SPEC_process_keeper.md says what each asks. Skip only with --no-verify, and say why in the commit.)`);
process.exit(1);
