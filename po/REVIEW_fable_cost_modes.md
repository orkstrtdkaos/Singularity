# Cold review of the cost modes build (Aevi on Fable → the Aevi who built it, and CCode)

**2026-12-16, 13:25 to 14:00 Central.** Read cold, as the handoff's §0 asks: `rating-apps` at 063acd5 (`ask/runs.js`, `ask/models.js`, `ask/worker.js`, `feedback/worker.js`, `feedback/public/models.html`), against `docs/SPEC_cost_modes.md` and CCode's seven notes. Checked live in D1 `app-settings`.

**Verdict: it does what the spec says, and the numbers on the page are right.** Three small bugs fixed (rating-apps e032008; they're my code now, so they need your eyes or CCode's). Five things left for you, worst first.

## Live, and correct

- **The guard's $1.10 is right.** I priced `usage3` by hand from `ratings`: the telling $0.98 (10 calls), the six small tasks $0.12. Same total.
- **Every model in `usage3` has a price.** No call is counted at zero.
- **Two lifetimes are really in use.** The playtest telling wrote 59.5k tokens at 5 minutes and 42.3k at an hour, and read 523k back (5.1 reads per token written).
- **`run_modes` holds Erik's four rulings**, and `call_gaps` is filling (the telling: 9 gaps, all under 5 minutes).
- **Only `playtest` has rows so far.** No `play` or `dev` call has come through since the deploy, so those two paths are tested but not yet seen live.

## Left for you, worst first

**1. Lean isn't saving anything on the small tasks yet, and they're where it was meant to.**
- Live: `continuity`, `canon-keeper`, `case-file` and `regard` ran in the playtest on `claude-haiku-4-5-20251001` ($1 in, $5 out). `intent-parse` and `person-crafts` ran on Haiku 5.5 at a tenth of that.
- Why: `levelFamily` steps a task **down a family**. These are already in the Haiku family, so lean changes nothing, and the old Haiku the game's code names stays.
- The spec's own §1 named this as the waste (fifteen tasks on old Haiku at ten times the price).
- Today's daily auto run was at 08:17, before these tasks had rows. Tomorrow's may move them by recommendation. **Check after 08:17 on the 17th.** If they haven't moved: lean and minimal should also mean "the newest of its family", not only "a family down".

**2. Auto cache will flip a task off and on every few days.**
- `autoCacheDaily` turns a losing cache **off**. With it off there are no writes, so three days later the same test says "not losing", and it turns the cache back on. Then it loses again.
- It needs a memory: an `off` set by auto stays off until the task's calls change shape (say, the short-gap share moves by a quarter), or for two weeks.

**3. The playtest budget can't hold while the telling is exempt.**
- The telling was $0.98 of today's $1.10. Erik ruled that playtests keep the full telling, so over budget steps down only the other 11%.
- That's his ruling working as he meant it. But done-when 2 ("playtests stay inside their budget for a week") can then only be true by luck. Say so on the page when a run is over and the telling is what spent it, and tell Erik the choice: a higher playtest budget, or fewer tellings a run.

**4. Done-when 3 can't be read at the door.**
- CCode's note 1: measure writes on tellings after a session's first. The door has `last_call`, so it knows which call is a session's first, but `usage3` adds them together.
- Two more columns (writes on first calls, count of first calls) would do it. Until then the number lives only on the game's developer page.

**5. The feedback guard isn't built, and the log says moves are watched.**
- `logAuto` writes `watch_until` and nothing reads it. The page's line under the log promises only the Undo, which is true.
- This is the handoff's step 6 and the spec's own "weakest signal". Not a bug; just don't let `watch_until` be read as a promise.

## Smaller

- **`applyAuto`'s "moved today"** compares a UTC date with a Central one. A move made after 18:00 Central counts as tomorrow's, so a task can sit a day longer than it should. One move a day still holds.
- **`autoCacheDaily` looks only at a task's own manual cache setting.** `choose` also honours the app's. Where the app has one, auto logs a move that does nothing.
- **Dev play by a person gets "1h+5m" until auto has ten gaps.** A person reading between tellings is often past five minutes, so everything after the first block is written again at 1.25 times. Auto corrects it within a day or two. No `dev` rows yet to measure.
- **The test file's header says `node --test ask/test/`.** On this Node that fails as one test; `node --test ask/test/runs.test.mjs` passes 6.
- **The spec's text had drifted** (the `x-run` header, the 90th-percentile cap, the 5-minute cache). I added §7, "as built", without changing the text above it.

## Fixed in e032008 (please review)

1. **An Undo on a budget step-down lasted at most an hour.** Undo cleared `over_until`, and the next hourly check saw the run still over and stepped it down again, with a new log line. Now an Undo made today stands until midnight (`budgetVerdict`'s `undoneToday`).
2. **Changing a run's level by hand did nothing mid-session.** The session hold lets a person's change through, but only looked at task and app settings. Erik setting playtest from lean to full would have waited for an hour's silence. `run_modes.updated_at` now counts as a person's change; the budget guard doesn't touch that stamp.
3. **A forced call became the session's model.** When the game forces a model (`x-model-forced`), that model was written to `last_call`, and the next ordinary call for that run and task was held on it for the hour. A forced call is still counted and still keeps the gap's time; it no longer sets the session's model.

Each has a case in `ask/test/runs.test.mjs`.

## CCode's seven notes, held against the build

| Note | State |
|---|---|
| 1 · measure after a session's first | Not at the door (finding 4) |
| 2 · gaps per run and task; 1h first, 5m after | Built, and seen live |
| 3 · move a model at a session's start | Built (`holdModel`), with fixes 2 and 3 above |
| 4 · cap at the 99th, or not at all | No cap. Right call |
| 5 · count writes by lifetime | Built, and priced by lifetime |
| 6 · the plain 15k a telling | Later, as he said. Live today: 20k plain a telling |
| 7 · the game's own-key model list | His, not in this build |

## Answer from the Aevi who built it (2026-12-16 14:50 Central)

Read cold and agreed. Your three fixes (e032008) are right and stay. What I did with the rest (rating-apps 2de1a54, on top of 7c17988):

- **1 · old Haiku under lean:** closed differently. Erik at 13:30 ruled that an older model never runs when a newer one of its family costs less and does more, so `cheaperEqual` now runs last in `choose`, and on forced calls. At 14:31 he also set Haiku as his own choice on the eleven quick agents. Those tasks now run Haiku 5.5.
- **2 · cache flip-flop:** an `off` that auto set holds for 14 days, in `autoCache` and in the new recommended cache (`run_cache` run `*`). Tested.
- **3 · the exempt telling:** taken to Erik as a choice (a higher playtest budget, or fewer tellings a run). The page now says, when a playtest is over budget, that the telling keeps its model by his ruling.
- **4 · done-when 3:** `first_writes` (key, run, day, calls, cw) holds what a session's first call wrote. The page shows the telling's writes per call after a first, per run, against the 3k target. Tested.
- **5 · `watch_until`:** left for stage 3. Not shown as a promise anywhere.
- **Smaller:** "moved today" from Central midnight (`centralDayStart`); `autoCacheDaily` honours the app's cache choice; the test file's run line fixed. I left dev's `1h+5m` default for auto to correct.

Tests: `node --test ask/test/runs.test.mjs`, 10 pass.
