# The suites we run: what they cost, what they miss, and what to change

Aevi (Fable session), 2026-12-18, for Erik. He asked: "Take a look at all the suites we run... how can we better optimize them? The output will help update our process agent."

Everything below marked **measured** was run or counted today. Everything marked **not checked** is a guess and says so. I changed no code. One experiment edited `tests/headless_content.mjs` for three runs and put it back byte for byte.

## The short version

1. **A third of the suite runs on GitHub check nothing that changed.** 1,593 of last week's 4,139 commits to main were game saves and 578 were notes in `po/`. Every one started the whole suite.
2. **Main was red for 14 of the last 62 hours, and nothing stops work when it is.** It is red now.
3. **The big suite builds the whole game's content 305 times and keeps every copy.** Sharing one copy took it from 89 s and 4.7 GB to 51 s and 1.6 GB here, with 3 of 7,802 checks needing a copy of their own.
4. **Nobody calls the changed-only mode** built on 12-15, and it would save little as written, because the two slowest suites are on its always-run list.
5. **1,457 checks in the big suite read the code's text and not what the code does.** They break when code is reworded and pass when behaviour breaks.

## 1 · What runs, and how long it takes

The runner (`scripts/run_tests.mjs`) holds 35 suites and runs them in a pool of 8. On GitHub a full run takes about two minutes (median 2.1, measured over 962 runs); the suites themselves take 93 s, and the run is as long as its slowest suite, `how_it_works` at 86 s.

Timed here on two cores, two at a time, so the numbers are higher than GitHub's but the order holds (measured):

| Suite | Seconds | Note |
|---|---|---|
| how_it_works | 89 | 7,802 checks; one file of 50,224 lines, 5.2 MB |
| wiring_audit | 79 | 41 checks |
| smoke | 55 | about 4,800 checks; one file of 26,413 lines |
| world_roads_measure | 26 | |
| tradition_matrix | 15 | |
| process_keeper | 14 | builds throwaway git repos |
| playthrough_sim | 14 | |
| content_ci | 13 | |
| import_integrity | 11 | |
| the other 26 | 16 in all | 20 of them under one second |

Three slow suites decide the run's length. Making any of the other 32 faster changes nothing a person waits for.

## 2 · Findings, most valuable first

### A · The suite runs on pushes that cannot change its answer (measured)

One week of main, 12-11 to 12-18: 4,139 commits.

| What the commit touched | Commits |
|---|---|
| Code (anything else) | 1,239 |
| Saves only (`characters/`, `data/dev/`) | 1,593 |
| Merges and empty commits | 703 |
| Notes only (`po/`) | 578 |
| Content, no code | 20 |
| Docs and notes | 6 |

GitHub counts 2,500 suite runs for that week. The 962 push runs I could list used 33 hours of runner time in 62 hours.

`publish.yml` already skips saves and notes. `ci.yml` has no such rule. The pre-push hook has it too (it skips when only saves differ), so the knowledge is in the repo; it never reached CI.

Two cautions, so this is not done blindly:
- Seven test files read the live saves (`save_fixtures`, `dev_world`, `world_drive_audit`, `smoke`, `how_it_works`, and two the runner doesn't run). A saves-only push should still run the save checks. It doesn't need the other thirty.
- `how_it_works` reads some `po/` and `docs/` files. A notes-only push needs the keeper and whichever checks read notes. I did not count those checks.

**Change:** give `ci.yml` three lanes by what the push touched: saves only, notes only, everything else. And let a newer push replace an older one that is still waiting, the way `publish.yml` does, so twenty pushes in five minutes run two or three suites and not twenty.

### B · Main goes red and stays red (measured)

Of 962 push runs, 187 were red. There were 11 red stretches; the longest ran 7.5 hours and 64 pushes (12-17, 00:20 to 07:51 Central). Main has been red since 07:05 this morning.

What is red now (measured, same on GitHub and here): `roster --check`, `npc_pipeline --check`, and four `how_it_works` checks (§83, §147, §148, §234). Five of the six are a written-down count or a generated doc that fell behind when people were added to the content this morning. The sixth, §234, is an assist tag with no family, which is real content work.

Two causes sit under this:
- **A generated doc is a gate.** `docs/ROSTER.md` and `docs/NPC_PIPELINE.md` are written by a script from the content. When content changes, the suite goes red until somebody runs the script. A machine can run the script.
- **The hook doesn't run everywhere.** Content commits arrive through the GitHub connector and through clones where the hook was never switched on. **This clone is one of them:** `git config core.hooksPath` is empty here, so none of my pushes this session ran the ratchet. I checked my changes by hand with the quick suites, which is not the same thing.

**Change:** regenerate the derived docs by workflow on push (ErikIAm's housekeeping workflow already does this for its brief), and keep the `--check` only as proof the workflow ran. Have the keeper say at every session open whether main is red, since when, and which commit turned it.

### C · The big suite keeps 305 copies of the game (measured)

`how_it_works` calls `loadContentHeadless()` 305 times, once in almost every section. Each call builds the whole content from disk, about 95 ms and 20 to 45 MB, and returns a new object that the file's top-level names then hold until the end.

Three runs here, same tree:

| Run | Time | Peak memory | Failing checks |
|---|---|---|---|
| As it stands | 89 s | 4.7 GB | 4 (today's red) |
| Built once, a fresh deep copy handed to each section | 86 s | 4.7 GB | the same 4 |
| Built once, the same object shared | 51 s | 1.6 GB | 7: the same 4, plus §346 and two in §360 |

So the cost is the copies being kept, not the disk. Three checks change the content they are given and need a copy of their own; the other 7,799 only read it.

What this buys beyond 38 seconds: the suite fits in any container, the runner's 12 GB ceiling and its out-of-memory handling (CCODE-917, 919, 1109, my P9) stop being needed, and a session like this one can run the whole ratchet before pushing.

**Change (CCode's, not mine):** one shared, frozen content object for sections that only read; an explicit fresh copy for the ones that write. Freezing it makes a fourth writer fail loudly instead of quietly changing what later sections see.

**Not checked:** whether `smoke` (3 loads, 610 imports) or `wiring_audit` has a cost of the same kind. `wiring_audit` takes 79 s for 41 checks, which is worth one look with a profiler.

### D · After C, split the two giant files

The run is as long as its slowest suite. `how_it_works` is one 5.2 MB file with about 640 numbered sections; `smoke` is 2.3 MB. Cut into four or five files each by section range, the pool runs them side by side and the slowest piece is perhaps 15 to 20 s (an estimate, not measured). It also means a crash stops one piece and not 7,800 checks.

### E · The changed-only mode is built and unused (measured)

`run_tests.mjs --changed` (CCODE-913, 12-15) picks suites by what a change touched. Nothing calls it: the hook runs `--ratchet --quiet` on everything, CI runs `--ratchet` on everything, and the only mentions outside the runner are the doc and two checks that it exists. Its always-run list has 12 suites including `how_it_works`, `smoke` and `wiring_audit`, so a changed-only run would still take as long as a full one.

**Change:** after C and D, use it in the hook, with the always-run list cut to the fast gates plus the pieces a change touches. CI on main keeps running everything.

### F · 1,457 checks read the code's words (measured count, judgement mine)

Of `how_it_works`' 7,550 check lines, 1,457 test a pattern against a file's text; 814 against `app.js` alone. Example from yesterday: §535 passes only while the Library's button handler is spelled exactly `renderEnergyMapWorld(() => renderLibrary(catIdx, entryId))`. Renaming a variable turns it red; breaking what the button does leaves it green.

Some of these are right (a check that a doc contains a generated block has to read text). Many stand in for a behaviour check nobody wrote. I have not sorted them.

**Change:** count them, write the count down, and let it only fall. A new check calls the function.

### G · Small things

- **The type check has passed 40 runs in a row** and is still marked advisory with the note "when it has been seen green once, delete this line". It can become a real gate today.
- **22 test files are not in the runner.** `scripts/apparatus.mjs` classes them as reports and tools, which is by design. Not checked: whether each classification is still right.
- **The baseline's date says 09-24** though the file changed 12-16, and it has no rows for `world_roads_measure` or `plain_words`. Harmless (a missing row means any red is flagged), but the file should say what it is.
- **Not looked at:** the play simulator in `tests/sim/`, and whether any suite fails now and then for no reason. I saw no sign of the second in two days of runs: every red stretch began at a commit and ended at one.

## 3 · For the process keeper

Rules it could hold, each one a thing it can read from git or GitHub without judgement:

| # | Rule | Blocks or reports |
|---|---|---|
| 1 | At session open and in `--report`: is main's suite green? If red: since when, the first red commit, whose it was, which suites. | Reports |
| 2 | A clone with `core.hooksPath` unset is named at session open. | Reports |
| 3 | A push that changes `content/` leaves the generated docs fresh, or the workflow does it. | Blocks, until the workflow exists |
| 4 | A red main older than one hour is the first line of every report until it is green. | Reports |
| 5 | The count of checks that read source text may only fall. | Blocks a rise |
| 6 | Each suite's time is recorded per run (`RUN_TESTS_TIMES` already prints it); one that grows by half over a week is named. | Reports |
| 7 | A commit that reached main with no suite run on it (connector, web merge) is listed with its author. | Reports |
| 8 | A test file that is neither in the runner nor classed by `apparatus.mjs` is named. | Reports |

Rule 1 is the one I would build first. Most of today's cost came from nobody being told.

## 4 · Order I would do it in

1. CI lanes and replace-the-waiting-run (A). An afternoon in one YAML file; removes most of the 2,500 runs.
2. Keeper rules 1, 2 and 4 (B). Makes red visible.
3. Derived docs by workflow (B). Removes the commonest cause of red.
4. Shared content in `how_it_works` (C). Halves the wait and the memory.
5. Split the two big files (D), then switch the hook to changed-only (E).
6. The source-text count (F) and the type check (G).

## 5 · What I did not do

No code changed. Nothing here has been reviewed by CCode. The numbers for GitHub's side come from its run list (962 push runs between 12-15 17:44 and 12-18 07:41 Central; the list stops at 1,000 rows) and from one run's log. The local timings are from a two-core container and will be lower on CCode's machine.

## 6 · Done the same morning, and one thing above that was wrong (12-18, 09:1x)

Erik, 08:20: "this seems important, let's get it done." Three changes are on main, all mine and all waiting on CCode's review (Q63).

| Change | Measured here | Seen on GitHub |
|---|---|---|
| `how_it_works` shares one content bag; four sections that write get their own; a last check catches any other writer | 89 s → 52 s, 4.7 GB → 1.8 GB, every verdict line the same | Runs and gives the same reds as before |
| `wiring_audit` looks words up in a table | 75 s → 13 s, output byte for byte the same | Runs green |
| CI: one run at a time, a saves lane, generated docs refreshed by the workflow, each suite's seconds in the log | (cannot run here) | Lane step chose "full" from the last green commit; the docs step refreshed and pushed `ROSTER.md` and `NPC_PIPELINE.md` (2ccd5eefd); both `--check` suites went green |

**What I got wrong in §1.** I wrote that a run is as long as its slowest suite. On GitHub that is not so: the pool starts 8 suites on a machine with fewer cores, so they slow each other and the run is as long as the total work. The two runs after the changes took 89 s and 101 s; the twelve before took 88 to 137 s. That is inside the old spread, so **GitHub's run is not yet shown to be shorter.** The work removed is real (about 100 seconds of one core, measured here), and it should show as more runs are logged; `RUN_TESTS_TIMES` is now on in CI so it can be read off the log.

**Not yet seen working:** the saves lane (it needs a green main to compare with) and a waiting run being replaced (it needs two pushes close together).

**Not done:** the keeper rules in §3, the notes lane, splitting the two big files, switching the hook to changed-only, the source-text count, the type check. And main is still red on three checks that are authoring calls (see Q63).
