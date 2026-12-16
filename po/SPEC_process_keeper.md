# The process keeper: how we work, kept by a job, not by memory

*Aevi (PO), 2026-12-16. Asked by Erik by voice, 07:27–07:32, on the drive back from school.*

> Erik: *"why don't we have an agent or two that keeps all the procedure and holds us to it rather than relying on any of us to remember it?"*
>
> Then, on how specs move: *"I don't think that I need to approve a spec completely. It's just that I would want you to take an idea that we're talking about, and if you write a spec about it before you put it to CCode's queue, tell me what the spec does. And the other thing that I would want is I want CCode to review it first, and let you know if there's any issues. If they don't find issues, then they can proceed with it. But if they find issues, I'd want CCode to let you know about that so you can change the spec. Because you often don't have as much context in mind and you forget how the game works. And I don't want you to have to dig into every little thing necessarily."*

**This spec goes through its own rule.** I told Erik what it does (below, and in chat at 08:1x). CCode reviews it before building and sends issues back to me in `po/`.

---

## 1 · The problem, measured (2026-12-16)

The process exists on paper: `po/OPERATIONAL_FLOWS_sng.md`. It drifted, and each drift was one of us forgetting, not one of us disagreeing.

| What the process says | What actually happened | Where it shows |
|---|---|---|
| A spec gets CCode's ROUND 2 (he checks it against the code) before it is promoted (`OpFlow_EngineSpecShipCycle` steps 3–4) | §28 to §32 of the agent spec went into the queue the same hour they were written, marked "build". There was no ROUND 2. | `po/QUEUE_for_ccode.md`, entries from 12-15 08:40 to 20:20 |
| CCode writes the version beside a one-list item when it ships (`SPEC_ONE_LIST_20261215.md`, "How to work it") | The list was last touched 12-15 11:41. CCODE-903 to 918 shipped after that, and §2.7 and §5 sat unmarked until Aevi marked them on 12-16 at 08:0x. | git log of the list file |
| Only Aevi closes, after a live check (`OpFlow_AeviShipReview`) | Some queue entries carry ✅ from the ship report alone, with nothing to show Aevi saw them working. | `QUEUE_for_ccode.md` headers |
| Verify before claiming (Lower Layer Wins) | This week Aevi said a file didn't exist (it was at another path), slipped units on a distance, and went around the Repair tab. | `PLAYTEST_aevi.md`, 12-14 and 12-15 |
| Session open runs the Gist bootstrap | That bootstrap retired on 11-29 (S3). The flow still tells whoever reads it to run it. | `OPERATIONAL_FLOWS_sng.md` §SessionOpen step 1 |

The lesson is already written in this repo, in the pre-push hook's own header (CCODE-342): *"A shared gate beats an agreed protocol… That depends on both of us remembering, every time, forever. This depends on nobody doing anything."* This spec points that lesson at how we work, not only at the content.

## 2 · Erik's rule for specs (ruled 2026-12-16 07:32)

1. **Aevi tells Erik what a spec does** before it goes in CCode's queue, in a few plain sentences. **This is not approval.** He hears it, and can say stop or change it, but he doesn't have to answer.
2. **CCode reviews it first.** He has the code in his head; Aevi often doesn't. He reads the spec against the code and the game as they are now.
3. **If CCode finds no issues, he builds it.** There is no second round trip and no waiting on Aevi or Erik.
4. **If he finds issues, they go back to Aevi** in a reply file in `po/`. Aevi changes the spec and it returns to step 2. She doesn't have to dig through every detail herself; that is what his review is for.
5. **Rulings stay Erik's.** Anything that changes what the game is still goes to him as a ruling request (`OpFlow_RulingRequest`). CCode's review is about whether the spec fits the code, not whether it is a good idea.

This replaces steps 3 and 4 of `OpFlow_EngineSpecShipCycle` ("Request CCode ROUND 2" / "Promote spec"). Steps 3 and 4 used to need Aevi to promote the spec after a clean review. Now a clean review is the go.

## 3 · The keeper

The keeper is a job (§21: "agent" means a job, not a model call). It is **code**: `scripts/process_keeper.mjs`, with no model call. The work is checking that fields exist and that one file agrees with another, and code does that more reliably than a model.

It runs in three places:
- **Before a push**, in `.githooks/pre-push` next to the ratchet. It **blocks** only on new misses that the push itself introduces.
- **In CI** (`ci.yml`), the same check, reporting only.
- **In the 2-hourly playtest run** and Aevi's session open, with `--report`. The output is a short list of what's owed and by whom.

**It blocks, it doesn't remind.** A reminder is what we have now, and we forget reminders. Like the suite ratchet, it blocks on regressions only. Old misses go on a baseline list (`tests/process_baseline.json`) that only shrinks, so the first run doesn't stop everybody.

### 3a · The checks

| # | Gate | When it fires | Blocks? |
|---|---|---|---|
| K1 | **Every new queue entry carries its two lines.** `Told Erik:` gives a time and one sentence of what it does. `Review:` is `pending`, `clean (CCODE-n or reply file)`, or `issues → po/REPLY_ccode_*.md`. | A push that adds a `###` entry under ⛔ OPEN in `QUEUE_for_ccode.md` | Yes, for the push that adds it |
| K2 | **Nothing is built before its review is clean.** A commit whose message names a queue entry or spec § (by its § number or entry date) while that entry's `Review:` is still `pending` or `issues` | CCode's push | Yes |
| K3 | **A ship writes itself down.** A commit that says it builds a one-list item (§ number, audit row or F/P number listed in the one list) must also change the one list, putting the version beside that item in the same push. | CCode's push | Yes |
| K4 | **Closed means seen.** An item marked ✅ in the queue or the one list needs either a live-check line (`Seen live:` with a date and where: a playtest session number or Erik) or the marker `⬜ not yet seen live`. | Any push touching those files | Yes, for lines that push changes |
| K5 | **Findings carry units.** A new F/U/P row in `PLAYTEST_aevi.md` that has a number with no unit beside it (distance, time, money, count of what) | Any push touching the log | Warn only. It's a regex and will misfire; it gets promoted to blocking only once it's quiet. |
| K6 | **The flows don't point at things that are gone.** `OPERATIONAL_FLOWS_sng.md` names a script, file or tool that doesn't exist at HEAD (the Gist bootstrap, `update.bat`, `session_open.py`) | Any push | Yes, for lines that push adds. Existing ones go on the baseline for Aevi to fix. |
| K7 | **A ruling reaches its doc.** A queue or spec line quoting Erik with a ruling word ("ruled", "Erik decided", "Erik:" plus a yes) must have a matching row in HOW_IT_WORKS or SYSTEM_SPEC within three days (`OpFlow_RulingEnacted`) | `--report` only | No, it's reported to Aevi |

### 3b · What it doesn't do

- **It doesn't judge content or design.** It doesn't say whether a spec is good. That's CCode's review and Erik's rulings.
- **It doesn't check Erik.** Whether Erik actually heard the `Told Erik:` line is between him and Aevi. The keeper only checks that the line exists, so skipping it is a visible choice and not a lapse of memory.
- **It doesn't reach into ErikIAm.** The session log and active-situations mirrors are checked by Aevi's nightly close. Phase 3 asks whether the keeper should read them too.

### 3c · Escape hatch

`git push --no-verify` still works, as it does for the ratchet. The commit message has to say why. A K-check skipped that way shows up in the next `--report`, with whoever skipped it.

## 4 · Phases

**Phase 1 · The rule, written down.**
- Aevi rewrites `OpFlow_EngineSpecShipCycle` steps 2 to 4 to match §2. This is done in the same commit as this spec, since it is a ruling and `OpFlow_RulingEnacted` applies.
- She fixes the stale SessionOpen step (K6's first case) and adds the `Told Erik:` and `Review:` lines to every OPEN queue entry from 12-15 on.
- Docs only.

**Phase 2 · K1 to K4 and K6, blocking on new misses, plus the baseline.**
- The keeper runs with `--report` in the playtest run and in Aevi's session open.
- Done when:
  - a test push that adds a queue entry without `Review:` is blocked;
  - a CCode-style commit naming a one-list item without touching the list is blocked;
  - both pass once the lines are added;
  - `process_baseline.json` holds today's misses and nothing new.

**Phase 3 · K5 and K7 as reports, then decide.**
- After a week of `--report` output, Erik and Aevi look at what K5 caught and what it got wrong.
- Then decide whether to promote it to blocking.
- Then decide whether the keeper should check the ErikIAm mirrors too.

## 5 · Tests

- `tests/process_keeper.mjs` builds fixture repos in a temp dir: a queue with and without the two lines, a one-list item with and without its version, a ✅ with and without `Seen live:`.
- It asserts block and pass for each K-check.
- It proves statically that the keeper writes nothing and pushes nothing (ErikIAm CLAUDE.md gotcha: a test that runs a script first proves the script can't push).
- The keeper itself is read-only. It exits non-zero and prints what's owed, nothing else.

## 6 · Rollback

- Remove the keeper's line from `.githooks/pre-push`. The ratchet runs as before.
- The baseline file and the queue's extra lines are harmless if left in place.

## 7 · For CCode's review (please answer in `po/REPLY_ccode_process_keeper.md`)

1. Does K2 work with how you name things in commits? It needs a reliable way to tie a commit to a queue entry. If the entry date or § number isn't reliable, name what is, for example a `Queue:` trailer.
2. K3's matching of one-list items: is the § or row number in your commit messages enough, or should the one list carry ids?
3. Is the pre-push hook the right place, given the save traffic that rebases under every push? The ratchet's skip for `characters/` and `data/dev/` should cover it. Check.
4. Anything in §1 I've got wrong about what happened. You were there for half of it.

If you find no issues, build Phase 2 after I land Phase 1.
