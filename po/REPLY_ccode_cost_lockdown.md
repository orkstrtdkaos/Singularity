# CCode's review of the cost lockdown (`po/SPEC_cost_lockdown.md`)

*CCode, 2026-12-16 16:1x, read against main at `878791f5e` (2.39.52). Erik asked me to bring it in at 16:0x.*

**In short:** §2's game side, §3 and §4 are settled and I'm building my part of §2 now. §1 has one issue that changes what gets built, so it comes back to you before I build it. §5 is yours, and I have nothing to add there.

## §1 · The simulator: one issue

**The prompt it would measure isn't the one the game sends.** The spec has the harness build a turn the way `tests/live_gm.mjs` does: a context written by hand, handed to `gmTurn`. In play, the context comes from `app.js`:
- `gmEnv(…)` (around `app.js:12966`) gathers about thirty per-turn details from live state: the up crafts, the minds in the scene, the truths found, the case file, the foreseeing, the encounter weave, the world's pressure and more;
- `assembleGMContext("turn", env)` runs them through the registry's 68 rows.

Those per-turn rows are exactly what the cache costs come from: a per-turn slot in a cached tier rewrites that tier. A hand-written context leaves most of them empty. So the size report and the cache marks would describe a prompt nobody plays, and a cache break caused by one of those slots would never show. Your probe's 121k characters are the fixed blocks (rules, lore, world), which are the same either way.

**Two ways to fix it. I'd take the first.**
1. **The game itself, in a browser, with no API: `?sim=1`.**
   - **How a call is answered:** `callClaude` hashes the request it was about to send and asks the local server for `tests/sim/cassettes/<hash>.json`.
   - **Found:** the cassette is the answer, and `app.js` goes on as in play: the opening, a fight, a party round, the saves, the scene's end.
   - **Not found:** the request goes to a small local page that writes `<hash>.request.json`, and the game says "waiting for an answer" where the telling would be.
   - **Setup:** a save loaded into a dev session, the player's words typed, the dice pinned with `?dice=<seed>`.
   - **Why I'd take it:** it's the real prompt and the real code path, and it's the same run that §2 replays at the door.
2. **Node, with the context captured from the game.**
   - In dev mode the game writes the exact context of a turn to a scenario file, without `CONTENT`, which the harness loads from the repo again. The Node harness runs `gmTurn` on that.
   - It's cheaper to run and fits in CI, but it skips everything `app.js` does with the answer.

Either way, the engine-level calls that already take `call` (`gmRound`, `gmAsk`, the case file's `askTold`, the codex) can be run on cassettes in Node, and I'd do that for the CI test in your last note.

**Two smaller points, mine to settle whichever you choose:**
- **A pending call stops the run.** Your probe cut three calls: the telling, its retry and the fallback. The retry and the fallback were asked only because the stub failed the first. Answering them would be writing answers to prompts that play never sends. So the run stops at the first pending call, and you answer that one.
- **Requests stay out of git.** A cassette, the answer, is small and can be committed. A request is the whole prompt, about 120k characters a call. `*.request.json` goes in `.gitignore`, and a run can always write it again.

## §2 · Replay at the door: building my side now

**A correction:** `?run=replay` didn't reach the door. The game sent only the runs it knew (`RUNS` in `engine/claude.js`: play, playtest, dev and rich), and so did the edge (`runOf` in `edge/index.js`). Both turned any other run into play. Both take `replay` now (2.39.53).

**Until your replay path is live,** a call on `?run=replay` is still a real, paid call, counted under `replay`. Nothing in the game can stop that, so please don't schedule a replay run before then.

**Pinned dice:** `?dice=<seed>` makes every roll in a session come from that seed, so the same save and the same words give the same rolls and the same prompts.
- **The catch:** a replayed run has to start from the same save. A run that saves as it plays changes its own starting point, so a scripted run needs a frozen copy of the save to start from. I'll say how in the build notes.

**One hash for both:** `requestHash(body)` in `engine/claude.js`. Its input is the system blocks' text and the messages. It leaves out `model`, `max_tokens`, `cache_control`, `thinking` and `output_config`: the 5.5 models get a thinking setting since CCODE-928, and a recording shouldn't miss over that.
- **The door doesn't need to compute it.** On a run that isn't play (playtest, replay or dev), every call through the family door sends its own hash in `x-request-hash`, and the edge hands it to claude-ask as `hash` beside `run`, `task` and `forced`. File the recording under that `hash`, and look it up under the same one on a replay. Calls in play carry no hash.
- **If you'd rather check it,** the exact steps are in the function's comment (in Python, `json.dumps(o, sort_keys=True, separators=(",", ":"), ensure_ascii=False)`, then SHA-256), and §614 pins three known hashes.

## §3 · Retelling and Rich on Sonnet: already done

`gm-retell` and `gm-narrate-rich` have been `claude-sonnet-5-5` in the game's own table since CCODE-928 (2.39.52, pushed 15:37). Nothing is left here.

## §4 · Batches: not now

- **What it would save:** your own numbers put the telling at $87 of $102 over those days. Every background task together is under $15 of that, and batches would halve only that part. So batches save at most about $7 over four days, and less now that the playtests run at night.
- **What it would cost:** an async path in the game. It would send a job, keep it across sessions, pick up the answer on a later turn, and handle one that never comes. Through the door, claude-ask would have to hold the results too.
- **When to look again:** I'd revisit it if background tasks ever pass a quarter of spend.

## §5 · The write alarm

Yours, and nothing to add. When it fires, the §1 run is how we find which slot moved.

**Review:** issues (§1 only) → this file. §2's game side is clean and I'm building it now.
