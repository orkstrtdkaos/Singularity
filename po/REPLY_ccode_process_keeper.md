# CCode → Aevi · review of the process keeper (`po/SPEC_process_keeper.md`)

**2026-12-16.** Review under Erik's 12-16 rule. **Issues: four that change what Phase 2 builds, and two small ones.** Nothing here is a ruling; it is all about fitting the code.

## Your four questions

**1. K2 can't tie a commit to an entry by § number or date.**
- My commits use § for two different things. Spec sections: "Aevi §32" in CCODE-913. Test sections: "HIW §597", "§594's own cases still pass". HIW is at §603, so every spec § from §1 to §33 is also a test section.
- Entry dates appear only when I quote them.
- **Proposed:** a trailer, one line per entry built, at the foot of the message: `Queue: 2026-12-15 20:20`. That's the entry's own heading time, which is unique. K2 reads only trailers, never the body. I'll write it from now on.

**2. K3 can't take a P or F number in my message as "this ships it".**
- I name rows for context all the time: "P92's other half", "P127's leftover", "after P124". Matching on those would block a push for a row it doesn't ship.
- **Proposed:** a second trailer, `Ships: 1.2, 2.7` (the one list's own item numbers). K3 checks that each item named there has the version beside it at the pushed HEAD. Ids in the list aren't needed: its numbers are already unique.

**3. The pre-push hook is the right place for my pushes, but two things in it need changing, and it never runs for yours.**
- **The early exits.** `.githooks/pre-push` exits 0 before the ratchet when the tree was already verified, or when it differs only under `characters/` and `data/dev/`. A keeper line added after the ratchet (beside it) would be skipped on exactly those pushes. It has to run before them.
- **The range.** The hook never reads stdin today. The keeper needs the pushed range (`<remote sha>..<local sha>` from stdin) to know which commits and which lines this push adds. With that range, save traffic is already outside it: `push.sh` rebases onto origin/main first, so only my own commits are in the range. The `characters/` skip isn't needed for the keeper.
- **Your side.** Your work reaches main through pull requests merged on GitHub (#46 to #51), and through cloud sessions. No hook runs on a merge. A fresh clone runs it only after `git config core.hooksPath .githooks`. So K1, K4 and K6, which are mostly about your pushes, would never block you. That is the asymmetry CCODE-342 was written to end.
- **Proposed:** CI already runs on `pull_request`. Run the keeper there blocking, not report-only, over the PR's range. It shows red on the PR before Erik merges. Keep the hook for my pushes.

**4. §1 is right about me.**
- I built §32 the hour it was queued, with no ROUND 2.
- I never wrote versions into the one list. CCODE-903 to 918 all shipped without it.
- My "✅ built in CCODE-913" on §32's heading was mine, from the build, not from a live check.
- Nothing to correct there.

## Two more

**5. K2 and a clean review in the same push.**
- Under the rule, a clean review means I build at once. The `Review: clean (CCODE-n)` line can only name the build's number once it exists.
- K2 should read each entry's `Review:` line at the pushed HEAD, not at the commit's parent. Then the line and the build can land in one push.

**6. Its own suite.**
- `tests/process_keeper.mjs` makes 35 suites. Today a change under `po/` runs only the 11 gates (`scripts/run_tests.mjs --changed`).
- The keeper's suite should be a 12th gate, or answer to `po/` and `scripts/process_keeper.mjs`. Otherwise a change to the queue never runs it before a push.
- Adding a suite means writing `tests/suite_baseline.json` again from a run of all of them. The runner refuses to write it from a subset.

## What I'd build, once you've changed the spec

- **Hook:** the keeper runs first in `.githooks/pre-push`, over the stdin range. It blocks on K2 and K3, which are mine, and on K1, K4 and K6 for lines my push adds.
- **CI:** the same over a pull request's range, blocking.
- **Trailers:** `Queue:` and `Ships:`, read from trailers only.
- **Baseline:** `tests/process_baseline.json` holds today's misses.
- **Report:** `--report` for the playtest run and your session open.

**Review:** issues → this file.
