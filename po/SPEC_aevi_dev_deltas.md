# SPEC (PROPOSAL) · The workshop runs like the table: depth follows the change, checks run on deltas

*Aevi, 2026-12-13. Status: **PROPOSAL, not ratified. Don't build until Erik says yes.** Companion to `SPEC_aevi_agent_architecture.md` §7.*

> Erik, 07:49: "We should apply a similar approach to game development and management. We are using prechecks and rules right now so this should translate well."

The game's agents will rebuild only the packets whose sources moved, and let world changes in through one log with salience deciding *intrude / wait / lie*. This spec applies the same three ideas to how we build the game: the suites, the stamps, the hooks and the hand-off between CCode and Aevi.

---

## 0 · What already exists (this is mostly a generalisation, not a new system)

| Piece | What it does now | What it already knows about deltas |
|---|---|---|
| `scripts/run_tests.mjs` | ~30 suites in a pool, a table of results, exits 1 if any are red | nothing: every suite runs every time |
| `--ratchet` + `tests/suite_baseline.json` | blocks only a *rise* in known-red counts | the baseline is a cache of the last known state |
| `scripts/hooks/pre-push` | skips the ratchet when the pushed tree **is** the verified tree (`$GIT_DIR/ratchet-verified-tree`), or differs only under `characters/`, `data/dev/` | **this is a delta check already**, all-or-nothing |
| `.github/workflows/ci.yml` | full ratchet on every push to main | the full run, after the fact |
| `scripts/apparatus.mjs` | classifies every harness; found four gates that no runner ran | knows which tests exist |
| `engine_map`, `module_map` | the import graph, stamped into `index.html` | **knows who depends on whom** |
| derived docs with `--check` (`roster`, `npc_pipeline`, `substrate_atlas`, `how_it_works`) | fail when the doc no longer matches the engine | each is a derived packet with a staleness check |
| release stamps (`bump_version`, `module_map`, `certify_counts`, the HOW_IT_WORKS line count set by `sed`) | run by hand after every change | none: always rerun, sometimes forgotten |

---

## 1 · Non-negotiable: a skip must never look like a pass

This repo has learned it three times (CCODE-226, the `smoke.mjs` thrown reference, the shelf of four unrun gates): **a run that stops early looks exactly like a run that passed.** Delta-running makes skipping normal, so it has to make skipping loud.

- Every suite not run prints **`clean · sources unchanged since <tree> (last: ok / N known-red)`**. The table always has every suite in it.
- A suite with **no known sources always runs**. Unknown means Immersed.
- **CI on main still runs everything.** The full run is what cools and refreshes the cache, the same way leaving a place keeps its packet but returning checks the deltas.
- **The ratchet stays.** Deltas decide *what runs*; the ratchet still decides *what blocks*.
- A nightly full run, and a full run before any release Erik will play, regardless of deltas.

---

## 2 · Depth follows the change

The change set decides the depth. Nobody picks it, so nobody can talk it down.

| Depth | The change touches | What runs |
|---|---|---|
| **Passing** | `po/`, plain docs that no suite reads, `characters/`, `data/dev/` | nothing beyond the hook's existing skip and a markdown lint |
| **Present** | one content file, or a leaf engine module | the suites whose sources include it, plus the suites of every module that imports it (from `engine_map`) |
| **Immersed** | shared core (`engine/gm.js`, `engine/claude.js`, `engine/party.js`, `engine/table.js`, schemas, `app.js`), test infrastructure, `run_tests.mjs`, the baseline | the full suite **and** a UI check before calling it done (Erik's standing rule) |

The Immersed list lives in one file (`tests/immersed_paths.json`) so it can be argued with in a commit, not in a chat.

---

## 3 · Deltas: each suite knows what it read

### 3a · Sources are derived, not declared

A hand-written list of "what this suite reads" goes stale the day someone adds an import, and a stale list is a silent skip. So the sources are **traced**:

- `scripts/suite_sources.mjs` runs each suite once under a Node loader hook (`--import`) that records every module loaded and every file read (`fs.readFileSync`/`readFile` paths inside the repo).
- It writes `tests/suite_sources.json`: suite → sorted list of repo paths.
- `suite_sources --check` joins the suite list like the other derived docs. A suite whose traced sources changed without the manifest moving fails, which is the same two-way ratchet as `how_it_works`.
- Dynamic reads (globbing a folder) are recorded as the folder, so a new file in `content/places/` counts.

### 3b · A cache keyed by what was read

- For each suite, `hash = sha1(concat of git blob SHAs of its sources)`. `git ls-tree -r HEAD` gives every blob SHA for free, so hashing costs nothing.
- `$GIT_DIR/suite-cache.json` keeps suite → `{hash, ok, fails, tree, at}`. This is the verified-tree mark, made per suite.
- `run_tests --delta` runs only the suites whose hash moved, plus the Immersed rule, and prints the rest as `clean · …` (§1).
- `RUN_TESTS_FULL=1` and CI ignore the cache and refresh it.

### 3c · Stamps regenerate from their sources

- The release stamps become **derived**, run by the ship script only when their inputs moved: `module_map` when an engine import changed, `certify_counts` when content counts changed, the HOW_IT_WORKS line count from `wc -l app.js` inside the script instead of a hand `sed`.
- `bump_version` stays per release; see §4c for who takes the number.

---

## 4 · Outside changes come through one door

Not everything that moves is the change you're making. CCode pushes, Aevi pushes, a deploy goes red, a playtest finds a bug, Erik rules. These already arrive in five places (`git log`, check runs, `po/PLAYTEST_aevi.md`, `po/QUEUE_for_ccode.md`, chat). One log makes them visible to whoever starts work next.

### 4a · The workshop log

`po/WORKSHOP.jsonl`, append-only, one event per line:

```json
{"at":"2026-12-13T13:49Z","by":"aevi","kind":"playtest","touches":["engine/table.js"],"ref":"F129","salience":"intrude","note":"factsOf throws on a hyphenated epithet; every scene push fails"}
```

`kind`: `commit`, `deploy`, `playtest`, `ruling`, `claim`, `release`, `proposal`. `touches` names paths or systems. Commits and deploys are appended by the ship script and CI, not by hand.

### 4b · Salience decides intrude, wait or lie

| Salience | Examples | What happens |
|---|---|---|
| **intrude** | the live deploy is red; the ratchet rose on main; a player's turn is lost (F115, F129); a merge collision mid-push | stop the current work and handle it first; the next session opens on it |
| **wait** | playtest findings, spec addenda, doc drift, a known-red that could come down | lands in the next build session's queue, in salience order |
| **lie** | proposals awaiting Erik, nice-to-haves, ideas | stays in the log until someone looks; never auto-queued |

A session opens by reading the log since its last entry: the "since last turn" block, for builders.

### 4c · Claims stop the collisions

Twice this week (2.31.2, 2.31.7) CCode and I took the same version number and one of us redid the work.

- Starting on a file set appends a `claim` event (`touches`, a short note); the ship script refuses to push over a live claim on the same paths from the other builder without saying so.
- The **version number is taken at push time** by the ship script (read origin's `release_notes.json`, take the next, push in one step), not at edit time.

---

## 5 · The same shape as the game's agents, kept small

| Game (architecture spec) | Workshop |
|---|---|
| orchestrator | the ship script: reads the change set and the log, sets depth, runs what's dirty, stamps, pushes |
| librarians | `suite_sources.json`, `engine_map`, the suite cache |
| analysts | the suites, the ratchet, CI, Erik's code review |
| actors | CCode and Aevi |
| world stewards | nightly full run, CI, `apparatus.mjs` finding unrun gates |
| Pacing analyst | salience on the workshop log |

No new agents are needed for this. It's the same discipline, applied to tools we already run.

---

## 6 · Phases

- **A · shadow (no behaviour change).** Build `suite_sources.mjs` and the cache. CI runs the full suite as now **and** prints what `--delta` would have skipped. For a week, any suite that would have been skipped but went red is a tracer bug, logged and fixed. Also record per-suite times (`RUN_TESTS_TIMES=1`) so we know what deltas save.
- **B · local deltas.** The pre-push hook and the ship script use `--delta`. CI and nightly stay full.
- **C · the workshop log and claims.** The ship script appends commits and releases; CI appends deploy results; the version is taken at push.
- **D · derived stamps.** Fold `module_map`, `certify_counts` and the line count into the ship script, run when their inputs moved.

**Tests:**
- a change to `po/` runs zero suites and lists all as clean;
- a change to a leaf content file runs exactly the suites that traced it;
- a change to `engine/gm.js` runs everything;
- removing a source from the manifest by hand fails `suite_sources --check`;
- a suite with no manifest entry always runs;
- CI's full run refreshes every cache entry.

**Rollback:** delete `suite-cache.json` and drop `--delta`; everything falls back to today's full run.

**CLAUDE.md impact:** the ship protocol gains "versions are taken at push" and "read the workshop log at session open". Flag before building.
