#!/usr/bin/env node
/* ⛔ CCODE-1133 — IS MAIN RED? (Aevi's review of the suites, po/REVIEW_aevi_test_suites_20261218.md §3, keeper rules 1 and 4.) "At session open and in
 * --report: is main's suite green? If red: since when, the first red commit, whose it was." And: "A red main older than one hour is the first line of every
 * report until it is green." Her measure: main was red for 14 of 62 hours, in 11 stretches, and nothing stopped work, because nobody was told.
 *
 * ⚠️ IT ONLY READS, and not through git: the suite's results live on GitHub, not in the repo. So this is its own script, not the process keeper, which runs
 * only git that reads and whose suite proves it. It asks GitHub's public API for the `suite` workflow's runs on main (no token: the repo is public), or
 * `gh` when that is installed and signed in. A person is named by the commit's author NAME, never an address.
 *
 *   node scripts/main_status.mjs            one line, or a few when red
 *   node scripts/main_status.mjs --json     the same, as data
 * Exit 0 always: it reports, it never blocks. */
import { spawnSync } from "node:child_process";

const REPO = process.env.SINGULARITY_REPO || "orkstrtdkaos/Singularity", WORKFLOW = "ci.yml";

/** From a list of runs (newest first, as GitHub gives them): is main green, and if not, since which run. Each run: { status, conclusion, created_at,
 *  head_sha, name (the commit's first line), author (a name), url }. Only runs that FINISHED count, green or red; a cancelled one says nothing. Pure. */
export function mainStatus(runs = [], now = Date.now()) {
  const done = (runs || []).filter(r => r && r.status === "completed" && (r.conclusion === "success" || r.conclusion === "failure"));
  if (!done.length) return { known: false, said: "main: no finished run of the suite to read" };
  const last = done[0];
  if (last.conclusion === "success") return { known: true, red: false, said: `main is green (${short(last.head_sha)}, ${ago(now - Date.parse(last.created_at))} ago)` };
  let first = last;
  for (const r of done) { if (r.conclusion !== "failure") break; first = r; }
  const since = Date.parse(first.created_at), hours = (now - since) / 3600000, reds = done.findIndex(r => r.conclusion !== "failure");
  const lines = [`${hours >= 1 ? "⛔ " : ""}main is RED, since ${ago(now - since)} ago (${reds < 0 ? done.length : reds} red run${(reds < 0 ? done.length : reds) === 1 ? "" : "s"} in a row)`,
    `  first red: ${short(first.head_sha)} by ${first.author || "someone"}: ${String(first.name || "").slice(0, 100)}`,
    `  latest red: ${short(last.head_sha)}${last.url ? ` · ${last.url}` : ""}`];
  return { known: true, red: true, hours: Math.round(hours * 10) / 10, first: { sha: first.head_sha, author: first.author || null }, said: lines.join("\n"), lead: hours >= 1 };
}
const short = (s) => String(s || "").slice(0, 9);
const ago = (ms) => { const m = Math.max(0, Math.round(ms / 60000)); return m < 60 ? `${m} min` : m < 48 * 60 ? `${Math.round(m / 6) / 10} h` : `${Math.round(m / 144) / 10} days`; };

/** The runs, newest first: `gh` when it answers, else the public API. → [{ status, conclusion, created_at, head_sha, name, author, url }] or null */
async function readRuns() {
  const gh = spawnSync("gh", ["run", "list", "--repo", REPO, "--workflow", WORKFLOW, "--branch", "main", "--limit", "100", "--json", "status,conclusion,createdAt,headSha,displayTitle,url"], { encoding: "utf8" });
  if (gh.status === 0 && gh.stdout) {
    try { return JSON.parse(gh.stdout).map(r => ({ status: r.status, conclusion: r.conclusion, created_at: r.createdAt, head_sha: r.headSha, name: r.displayTitle, author: null, url: r.url })); } catch { /* fall through */ }
  }
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${WORKFLOW}/runs?branch=main&per_page=100`, { headers: { accept: "application/vnd.github+json", "user-agent": "singularity-main-status" } });
    if (!res.ok) return null;
    const j = await res.json();
    return (j.workflow_runs || []).map(r => ({ status: r.status, conclusion: r.conclusion, created_at: r.created_at, head_sha: r.head_sha, name: r.head_commit?.message?.split("\n")[0] || r.display_title, author: r.head_commit?.author?.name || null, url: r.html_url }));
  } catch { return null; }
}

if (String(process.argv[1] || "").replace(/\\/g, "/").endsWith("scripts/main_status.mjs")) {   // run, not imported by a test
  const runs = await readRuns(), s = runs ? mainStatus(runs) : { known: false, said: "main: GitHub could not be asked (no network, or the API said no)" };
  console.log(process.argv.includes("--json") ? JSON.stringify(s) : s.said);
  process.exit(0);
}
