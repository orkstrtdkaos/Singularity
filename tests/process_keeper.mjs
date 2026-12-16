/* ⛔ CCODE-933 — THE PROCESS KEEPER'S OWN SUITE (Aevi's `po/SPEC_process_keeper.md` §5). It builds small repos in a temp folder, each with a queue, a one
 * list, the flows and a version, pushes nothing anywhere, and asks the keeper about each one: blocked, or let through. ⚠️ FIRST it proves from the source
 * that the keeper only reads: a test that runs a script has to know first that the script can't write or push (ErikIAm's CLAUDE.md gotcha). Then:
 * K1 to K4 and K6 each block and each pass, an old miss never blocks, the hook's stdin and a deleted branch, the report, and a run on this repo itself. */
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), KEEPER = join(ROOT, "scripts", "process_keeper.mjs");
let ok = 0, failed = 0;
const check = (name, cond, detail) => { if (cond) { ok++; console.log(`ok    ${name}`); } else { failed++; console.log(`FAIL  ${name}${detail === undefined ? "" : `\n        ${String(typeof detail === "string" ? detail : JSON.stringify(detail)).slice(0, 900)}`}`); } };

// ── it only reads: proved from the source, before it is run once ──
const SRC = readFileSync(KEEPER, "utf8"), SRC_T = readFileSync(fileURLToPath(import.meta.url), "utf8");
const gitCalls = [...SRC.matchAll(/\bgit\(\[\s*"([a-z-]+)"/g)].map(m => m[1]);
const reads = (/const READS = new Set\(\[([^\]]+)\]\)/.exec(SRC)?.[1] || "").match(/"([a-z-]+)"/g)?.map(s => s.slice(1, -1)) || [];
check("the keeper writes no file: no fs write, append, mkdir, remove or rename in its source", !/\b(writeFile|appendFile|mkdir|rmSync|rmdir|unlink|rename|copyFile|createWriteStream)\w*\s*\(/.test(SRC) && !/from "node:fs"/.test(SRC));
check("…and runs git only through one door that allows only git that reads", reads.length && reads.every(c => ["rev-parse", "rev-list", "diff", "show", "log", "cat-file", "ls-tree", "merge-base"].includes(c))
  && /if \(!READS\.has\(args\[0\]\)\) throw/.test(SRC) && (SRC.match(/spawnSync\(/g) || []).length === 1 && gitCalls.length > 5 && gitCalls.every(c => reads.includes(c)), { reads, gitCalls: [...new Set(gitCalls)] });
check("…so nothing in it can push, commit, fetch or change a ref", !/["'`](push|commit|fetch|pull|reset|checkout|update-ref|tag|branch|merge|rebase|config|add|rm|stash)["'`]\s*[,\]]/.test(SRC.replace(/const READS[^\n]+/, "")));

// ── a small repo of our own, in a temp folder ──
const TMP = mkdtempSync(join(tmpdir(), "keeper-"));
// ⛔ A HOOK EXPORTS GIT_DIR, AND THIS SUITE RUNS IN ONE. Git hands a hook `GIT_DIR` (and more) so the hook's git finds its repo; a `git init` and
// `git commit` started from the hook's ratchet inherited it and wrote into the repo being pushed, not their temp folder. Measured 12-16 17:17 on the
// first push of this suite: eleven "Keeper Test" commits on the push worktree's HEAD, and the shared config rewritten to `core.bare = true`, which
// broke the main checkout. The push was blocked and nothing reached origin. So every git and keeper this suite starts gets the environment with
// every `GIT_*` taken out, a temp repo's git may not look above the temp folder, and nothing is written until git says the repo is the temp one.
// ⛔ And the suite proves it: it runs every check with a decoy GIT_DIR exported, as a hook would, and the decoy must come out untouched.
const SAFE = (ceiling) => ({ ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k))), ...(ceiling ? { GIT_CEILING_DIRECTORIES: ceiling } : {}) });
const same = (a, b) => String(a).replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase() === String(b).replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
const DECOY = join(TMP, "decoy"); mkdirSync(DECOY);
spawnSync("git", ["init", "-q"], { cwd: DECOY, env: SAFE(TMP) });
const decoyConfig = readFileSync(join(DECOY, ".git", "config"), "utf8");
Object.assign(process.env, { GIT_DIR: join(DECOY, ".git"), GIT_WORK_TREE: DECOY, GIT_INDEX_FILE: join(DECOY, ".git", "index") });
let repoN = 0;
function repo() {
  const dir = join(TMP, `r${++repoN}`); mkdirSync(join(dir, "po"), { recursive: true }); mkdirSync(join(dir, "scripts"), { recursive: true });
  const g = (...a) => { const r = spawnSync("git", ["-c", "core.autocrlf=false", "-c", "user.name=Keeper Test", "-c", "user.email=keeper@test.invalid", "-c", "commit.gpgsign=false", ...a], { cwd: dir, encoding: "utf8", env: SAFE(TMP) }); if (r.status !== 0) throw new Error(`git ${a.join(" ")}: ${r.stderr}`); return r.stdout.trim(); };
  const put = (path, text) => writeFileSync(join(dir, path), text);
  const commit = (msg, files = {}) => { for (const [p, t] of Object.entries(files)) put(p, t); g("add", "-A"); g("commit", "-q", "--allow-empty", "-m", msg); return g("rev-parse", "HEAD"); };
  const keeper = (args, input = null) => { const r = spawnSync(process.execPath, [KEEPER, ...args], { cwd: dir, encoding: "utf8", env: SAFE(TMP), ...(input == null ? {} : { input }) }); return { code: r.status, out: `${r.stdout}${r.stderr}` }; };
  g("init", "-q");
  if (!same(g("rev-parse", "--absolute-git-dir"), join(dir, ".git"))) throw new Error(`refusing to write: git in ${dir} points at ${g("rev-parse", "--absolute-git-dir")}, not its own temp repo`);
  const base = commit("base", { [Q]: queue(), [L]: LIST, [F]: FLOWS, "version.json": '{ "version": "1.0.0" }\n', "scripts/x.mjs": "// x\n" });
  return { dir, g, put, commit, keeper, base };
}
const Q = "po/QUEUE_for_ccode.md", L = "po/SPEC_ONE_LIST_20261215.md", F = "po/OPERATIONAL_FLOWS_sng.md";
const OLD = "### Q1 · 🧪 2026-12-16 10:00 · AN OPEN ENTRY\nTold Erik: 2026-12-16 10:0x, in chat (what it does).\nReview: pending (yours first)\n- the body.\n";
const UNDATED = "### Q2 · ⛑ AN OLD ENTRY, FROM BEFORE THE RULE\n- it has neither line, and nothing asks it to.\n";
const queue = (open = "", closed = "") => `# Queue\n\n## ⛔ OPEN\n\n${OLD}\n${UNDATED}\n${open}\n## ✅ CLOSED SINCE LAST UPDATE\n\n${closed}\n## ⬜ MINE, NOT YOURS\n`;
const LIST = "# The one list\n\n## 1 · Things\n\n**1.1 A thing** (F1). ✅ **0.9.0** (CCODE-1). The text.\n\n**1.2 Another thing** (F2). The text.\n";
const FLOWS = "# Flows\n\nRead `po/QUEUE_for_ccode.md` and `scripts/x.mjs`.\n";
const NEW = (id, { told = true, review = "Review: pending (yours first)" } = {}) => `### ${id} · 🪶 2026-12-17 09:00 · A NEW ENTRY\n${told ? "Told Erik: 2026-12-17 09:0x, in chat (it does a new thing).\n" : ""}${review ? `${review}\n` : ""}- what it is.\n`;
const range = (r, a, b) => r.keeper(["--range", `${a}..${b}`]);

// K1 — a new entry carries its id and its two lines
{
  const r = repo();
  const noReview = r.commit("[Aevi] a new entry", { [Q]: queue(NEW("Q3", { review: null })) });
  const k = range(r, r.base, noReview);
  check("K1: ⛔ a push that adds an entry with no Review: line is blocked, and says which and what", k.code === 1 && /K1 · po\/QUEUE_for_ccode\.md:\d+: Q3: no `Review:` line/.test(k.out), k.out);
  const fixed = r.commit("[Aevi] its review line", { [Q]: queue(NEW("Q3")) });
  check("K1: …and passes once the line is there (the range is read at its end)", range(r, r.base, fixed).code === 0, range(r, r.base, fixed).out);
  check("K1: a Told Erik: line with no date, or no words, is no line", range(r, r.base, r.commit("[Aevi] a bare told", { [Q]: queue(NEW("Q4", { told: false }).replace("### Q4 · 🪶 2026-12-17 09:00 · A NEW ENTRY\n", "### Q4 · 🪶 2026-12-17 09:00 · A NEW ENTRY\nTold Erik: yes\n")) })).code === 1);
  const r2 = repo();
  const noId = r2.commit("[Aevi] an entry with no id", { [Q]: queue(NEW("Q3").replace("### Q3 · ", "### ")) });
  const dup = r2.commit("[Aevi] an entry with a taken id", { [Q]: queue(NEW("Q3").replace("### Q3 · ", "### ") + "\n" + NEW("Q1")) });
  check("K1: ⛔ a new entry needs an id of its own: none is blocked, and one another entry has is blocked", /no Q id in its heading/.test(range(r2, r2.base, noId).out) && /its id Q1 is another entry's too/.test(range(r2, noId, dup).out) && range(r2, noId, dup).code === 1);
  const r3 = repo();
  const elsewhere = r3.commit("[Aevi] an edit to the old entry's body and its heading", { [Q]: queue().replace("- it has neither line, and nothing asks it to.", "- it still has neither line.").replace("AN OLD ENTRY, FROM", "AN OLD ENTRY (moved), FROM") });
  check("K1: an old miss never blocks: changing an entry that was already there asks nothing of it", range(r3, r3.base, elsewhere).code === 0, range(r3, r3.base, elsewhere).out);
  const closed = r3.commit("[Aevi] a closed note", { [Q]: queue("", NEW("Q9", { told: false, review: null })) });
  check("K1: …and only an entry under ⛔ OPEN is asked for them", range(r3, elsewhere, closed).code === 0);
}

// K2 — nothing is built before its review is clean
{
  const r = repo();
  const early = r.commit("Build the open entry (CCODE-5)\n\nThe body names Q2 and says Queue: Q2, which is the body, not a trailer.\n\nQueue: Q1\nCo-Authored-By: Someone <x@test.invalid>");
  const k = range(r, r.base, early);
  check("K2: ⛔ a commit with a `Queue:` trailer is blocked while that entry's review is pending, named by whose commit it is", k.code === 1 && /K2 · CCODE-5 [0-9a-f]{9}: builds Q1, whose Review: is pending/.test(k.out) && !/Q2/.test(k.out), k.out);
  const clean = r.commit("Its review line (CCODE-5)", { [Q]: queue().replace("Review: pending (yours first)", "Review: clean (CCODE-5)") });
  check("K2: …and passes when the review is clean at the pushed HEAD, so the review line and the build land in one push", range(r, r.base, clean).code === 0, range(r, r.base, clean).out);
  const none = repo(); const n1 = none.commit("A note's change (CCODE-6)\n\nQueue: Q1", { [Q]: queue().replace("Review: pending (yours first)", "Review: none (not a spec: a playtest note)") });
  check("K2: `none (not a spec: …)` passes as clean does", range(none, none.base, n1).code === 0);
  const missing = none.commit("Builds what isn't there (CCODE-7)\n\nQueue: Q77");
  check("K2: a trailer naming no entry is blocked, and says so", /builds Q77, whose Review: is nowhere: there's no such entry/.test(range(none, n1, missing).out));
}

// K3 — a ship writes itself down
{
  const r = repo();
  const bump = r.commit("Ship the other thing (CCODE-8)\n\nShips: 1.2", { "version.json": '{ "version": "1.0.1" }\n' });
  check("K3: ⛔ a commit that ships a one-list item without touching the list is blocked", range(r, r.base, bump).code === 1 && /K3 · CCODE-8 [0-9a-f]{9}: ships 1\.2, and the one list doesn't say ✅ 1\.0\.1 beside it/.test(range(r, r.base, bump).out), range(r, r.base, bump).out);
  const listed = r.commit("Its line in the list (CCODE-8)", { [L]: LIST.replace("**1.2 Another thing** (F2).", "**1.2 Another thing** (F2). ✅ **1.0.1** (CCODE-8) · ⬜ not yet seen live.") });
  check("K3: …and passes with its version beside a ✅ at the pushed HEAD", range(r, r.base, listed).code === 0, range(r, r.base, listed).out);
  const wrong = r.commit("Ship one that isn't there (CCODE-9)\n\nShips: 9.9");
  check("K3: an item the list doesn't have is blocked", /ships 9\.9, and the one list has no item 9\.9/.test(range(r, listed, wrong).out));
}

// K4 — closed means seen
{
  const r = repo();
  const bare = r.commit("[Aevi] closes it", { [Q]: queue().replace("Review: pending (yours first)\n", "Review: clean (CCODE-5)\nStatus: ✅ 1.0.1 (CCODE-5)\n") });
  check("K4: ⛔ a ✅ Status line with neither `Seen live:` nor `⬜ not yet seen live` is blocked", range(r, r.base, bare).code === 1 && /K4 · po\/QUEUE_for_ccode\.md:\d+: a ✅ Status line/.test(range(r, r.base, bare).out));
  const unseen = r.commit("[Aevi] says it isn't seen", { [Q]: queue().replace("Review: pending (yours first)\n", "Review: clean (CCODE-5)\nStatus: ✅ 1.0.1 (CCODE-5) · ⬜ not yet seen live\n") });
  const seen = r.commit("[Aevi] seen in a session", { [Q]: queue().replace("Review: pending (yours first)\n", "Review: clean (CCODE-5)\nStatus: ✅ 1.0.1 (CCODE-5) · Seen live: S66, Maren's table\n") });
  check("K4: …and passes with either: not yet seen, or seen in a session or on a date", range(r, r.base, unseen).code === 0 && range(r, r.base, seen).code === 0);
  const inList = r.commit("Marks the list (CCODE-5)", { [L]: LIST.replace("**1.2 Another thing** (F2).", "**1.2 Another thing** (F2). ✅ **1.0.1** (CCODE-5).") });
  check("K4: ⛔ the same in the one list: a ✅ beside a version needs one of the two", range(r, seen, inList).code === 1 && /K4 · po\/SPEC_ONE_LIST_20261215\.md:\d+/.test(range(r, seen, inList).out));
  const old = r.commit("[Aevi] an edit elsewhere in the list", { [L]: LIST.replace("**1.2 Another thing** (F2). The text.", "**1.2 Another thing** (F2). Better text.") });
  check("K4: the ✅ already in the list (1.1, with no Seen live) blocks nobody", range(r, inList, old).code === 0 && range(r, r.base, r.base).code === 0);
}

// K6 — the flows point at things that are there
{
  const r = repo();
  const gone = r.commit("[Aevi] a flow", { [F]: FLOWS + "Then run `scripts/gone.mjs --all` and read `docs/NOT_HERE.md`.\n" });
  const k = range(r, r.base, gone);
  check("K6: ⛔ a path the flows add that isn't in the repo is blocked, each named", k.code === 1 && /`scripts\/gone\.mjs` isn't in this repo/.test(k.out) && /`docs\/NOT_HERE\.md` isn't in this repo/.test(k.out), k.out);
  const fine = r.commit("[Aevi] a flow that's fine", { [F]: FLOWS + "Run `scripts/x.mjs --check`, write `po/RULING_REQUEST_name.md` or `po/SPEC_SNG-NNN_name.md`, keep to `po/`, and read ErikIAm's `ErikIAm:data/pipeline/SESSION_BRIEF.md`.\nThe Gist bootstrap (`scripts/bootstrap.mjs`) is retired.\n" });
  check("K6: …a path that's there, a pattern, a folder, another repo's file and a retired one all pass", range(r, r.base, fine).code === 0, range(r, r.base, fine).out);
}

// the hook: git's lines on stdin
{
  const r = repo();
  const c = r.commit("[Aevi] a new entry", { [Q]: queue(NEW("Q3", { review: null })) });
  const Z = "0".repeat(40);
  check("the hook: ⛔ the pushed range comes from stdin, remote..local", r.keeper(["--pre-push"], `refs/heads/main ${c} refs/heads/main ${r.base}\n`).code === 1);
  check("the hook: a deleted branch adds nothing; a range that adds nothing owed passes", r.keeper(["--pre-push"], `(delete) ${Z} refs/heads/old ${c}\n`).code === 0 && r.keeper(["--pre-push"], `refs/heads/main ${r.base} refs/heads/main ${r.base}\n`).code === 0);
  check("the hook: a new branch is checked over what no remote has (here, all of it)", r.keeper(["--pre-push"], `refs/heads/new ${c} refs/heads/new ${Z}\n`).code === 1);
}

// the report
{
  const r = repo();
  r.commit("[Aevi] an entry today with no review, and a flow to a gone file", { [Q]: queue(NEW("Q3", { review: null })), [F]: FLOWS + "Read `rules/gone.json`.\n" });
  r.commit("Something built (CCODE-11)");
  const k = r.keeper(["--report"]);
  check("the report always exits 0, and lists what's owed in the files as they stand, by whom", k.code === 0 && /Aevi · K1 · po\/QUEUE_for_ccode\.md:\d+: Q3: no `Review:` line/.test(k.out) && /Aevi · K6 · po\/OPERATIONAL_FLOWS_sng\.md:\d+: `rules\/gone\.json`/.test(k.out), k.out);
  check("the report: an entry from before the rule isn't asked for its lines, and the one list's unseen ✅ are counted in one line", !/Q2: .*Told Erik/.test(k.out) && /K4 · po\/SPEC_ONE_LIST_20261215\.md: 1 ✅ beside a version with no `Seen live:` or `⬜ not yet seen live` \(1\.1\)/.test(k.out), k.out);
  check("the report: the week's commits are checked one by one, each miss said once and named by whose commit brought it, and a CCODE commit with no trailer is said as a choice",
    (k.out.match(/Q3: no `Review:` line/g) || []).length === 1 && (k.out.match(/`rules\/gone\.json`/g) || []).length === 1 && /CCode · trailers · 1 CCODE commit of the last 7 days names no queue entry and no one-list item \(CCODE-11\)/.test(k.out), k.out);
}

// this repo, as it stands
{
  const r = spawnSync(process.execPath, [KEEPER, "--report", "--days", "2"], { cwd: ROOT, encoding: "utf8", env: SAFE() });
  check("on this repo: the report runs and exits 0", r.status === 0 && /^process keeper — (owed \(\d+\)|nothing owed)/.test(r.stdout), `${r.stdout}${r.stderr}`.slice(0, 600));
}
const hook = readFileSync(join(ROOT, ".githooks", "pre-push"), "utf8"), ci = readFileSync(join(ROOT, ".github", "workflows", "ci.yml"), "utf8");
check("the hook runs the keeper first, over git's stdin, before its early exits and the ratchet", hook.indexOf("scripts/process_keeper.mjs --pre-push") > 0 && hook.indexOf("scripts/process_keeper.mjs --pre-push") < hook.indexOf("MARK=$(head -1") && hook.indexOf("scripts/process_keeper.mjs --pre-push") < hook.indexOf("exit 0") && /PUSHED=\$\(cat\)/.test(hook) && hook.indexOf("PUSHED=$(cat)") < hook.indexOf("scripts/process_keeper.mjs --pre-push"));
check("CI runs it on a pull request, over the pull request's own range, with the history to read it", /if: github\.event_name == 'pull_request'\s+run: node scripts\/process_keeper\.mjs --range "\$\{\{ github\.event\.pull_request\.base\.sha \}\}\.\.\$\{\{ github\.event\.pull_request\.head\.sha \}\}"/.test(ci) && /fetch-depth: 0/.test(ci));

// the decoy a hook's GIT_DIR pointed at: no commit, no index, its config as git init wrote it
check("⛔ RUN AS A HOOK RUNS IT, WITH GIT_DIR EXPORTED, IT WROTE NOTHING THERE: the decoy has no commit and its config is as it was",
  spawnSync("git", ["rev-parse", "-q", "--verify", "HEAD"], { cwd: DECOY, env: SAFE(TMP), encoding: "utf8" }).status !== 0 && readFileSync(join(DECOY, ".git", "config"), "utf8") === decoyConfig
  && !existsSync(join(DECOY, ".git", "index")) && repoN > 5);
check("…because every git and keeper it starts is given the environment without GIT_*, a temp repo's git can't look above the temp folder, and a repo that isn't its own temp one is refused",
  (SRC_T.match(/spawnSync\(/g) || []).length === (SRC_T.match(/env: SAFE\(/g) || []).length && /filter\(\(\[k\]\) => !\/\^GIT_\/i\.test\(k\)\)/.test(SRC_T) && /refusing to write/.test(SRC_T));
try { rmSync(TMP, { recursive: true, force: true }); } catch { /* a temp folder; the OS has it */ }
console.log(`\nprocess_keeper: ${ok} ok · ${failed} FAILURE(S)`);
process.exit(failed ? 1 : 0);
