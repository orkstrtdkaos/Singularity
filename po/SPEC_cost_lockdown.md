# Cost lockdown: test without the API, replay what's been paid for, and the expensive habits

*Aevi, 2026-12-16 16:10 Central. For CCode's review first (Erik's 12-16 rule); issues to `po/REPLY_ccode_cost_lockdown.md`.*

## Why

Erik, 15:51: *"I'm worried that at these prices the game is too expensive to play. We really need to lock down the retelling and caching practices to drive unnecessary costs out of our practice."* The telling cost about $88 from 12-12 to 12-16, three quarters of it cache writes, and most of it was our own dev play and hourly playtests. Today's fixes (CCODE-923, cost modes, nights-only playtests at $7 a day, dev at $5) cut that. This spec removes the API from the testing that doesn't need it, and fixes three habits.

Erik's answers, 15:58: the simulator, yes (§1, his idea); replay, yes (§2); retelling and Rich to Sonnet by default, yes (§3, already done on the models page); a daily cap per player, **skip for now**.

## 1 · The simulator: run the game's code here, answer its calls here [E idea, A design]

Erik: *"run parts of the game code that we're testing but cut it off at determined input and output points that we fill in with what is needed instead of taking it from the game's channels... that way we build a prompt and run it here to see the results without ever using the API for the test."*

**What it is.** A Node harness, `tests/sim/run.mjs`, that imports the engine (as `tests/live_gm.mjs` already does), stubs `localStorage`, and replaces `globalThis.fetch` so **no request leaves the machine**. Every call to the model is cut at one point, the request body `engine/claude.js` builds:

1. The harness hashes the request (system blocks and messages, not the model name) and looks for `tests/sim/cassettes/<hash>.json`.
2. Found: it returns that file as the model's answer, in the Messages API's shape, and the game's own code goes on: parsing, validation, state changes, the next call.
3. Not found: it writes `<hash>.request.json` beside it, says `PENDING <hash>` with the task, model, allowance, cache marks and size, and stops that call with an error the code under test already handles.
4. Aevi (in a Claude session on Erik's plan) reads the pending request and writes the answer file. Run again. Repeat until nothing is pending.

**What it's for:** how a prompt is built (blocks, order, cache marks, size), what the game does with an answer (parsing, the retry path, state, saves), the shape of a turn end to end, and regressions, all at no API cost. Fixed inputs (a save, the player's words, the dice) come from a scenario file, so a run is repeatable.

**What it isn't.** The answers are written by the session model, not the one the game uses in play (Sonnet or Haiku 5.5), so it can't judge the production voice or quality. A story-quality question still needs a real call, made on purpose.

**Proved today (a probe, not committed):** `gmTurn` ran in Node with fetch stubbed. It cut three calls and wrote their requests: the structured telling (claude-sonnet-5-5, max 10,800, three system blocks with two 1-hour marks, about 121k characters), its retry, and a fallback. Nothing reached the network. **Then the full loop (16:30):** Aevi wrote the telling's answer by hand into the cassette, the probe ran again, and `gmTurn` took it: `[callClaude] task=gm-narrate ... stop=end_turn`, `{ok: true, turn: {narration, choices…}}`. The probe is `po/ref/sim_probe_20261216.mjs`, a reference for the real harness, not the harness.

**Build notes.**
- Seed the dice and stub `Date` from the scenario, or the hash changes every run.
- The hash leaves out `model`, `max_tokens` and `cache_control`, so a cassette survives a model change and a cache-mark change. A change to the prompt's own text is a new hash, which is the point.
- A size report per run (characters and an estimated token count per block, which blocks are marked) replaces "estimated" in cost reviews. Note 1's "writes after a session's first" can be read offline from the block sizes.
- Scenario files and cassettes live in `tests/sim/`; cassettes can be committed (no keys, no family content: scenarios use test characters only).
- Not in the pre-push ratchet at first. Once a few scenarios are stable, one runs in CI as a test.

### 1b · Revised after CCode's review (2026-12-16 16:5x): the real game, in a browser, with no API [A]

CCode is right (`po/REPLY_ccode_cost_lockdown.md`): a turn built from a hand-made context leaves empty most of the ~30 per-turn slots `gmEnv` fills, and those slots are where the cache costs come from. So the simulator runs **the real game**, and §1's Node harness above is replaced.

**How, with no change to the game:** headless Chrome (Playwright, as the playtests' UI checks already use) opens a local copy of the site, served from the repo. The harness answers the network itself:
- `/api/me` → a signed-in test player, so the game takes the family-door path it takes in play;
- `/api/claude` → the simulator. On a run that isn't play the game already sends `x-request-hash` (CCODE-930), so the cassette is `tests/sim/cassettes/<hash>.json`. Found: it's the answer. Not found: the harness writes `<hash>.request.json` and **holds the request open**, the way a slow model would, until the answer file appears; then it answers and the game goes on. So the run stops at the first pending call by itself (CCode's point: no retries or fallbacks get answered that play wouldn't send);
- every other outside request is refused.

**Setup:** a frozen copy of a test character's save seeded into the page, `?run=replay&dice=<seed>&mind=0&art=off`, and the player's words from a scenario file (`tests/sim/scenarios/*.json`: the save, the seed, the acts in order). Same scenario, same seed, same prompts: a second run is all cassettes and costs nothing.

**What it gives:** the real prompt `app.js` sends (the size report reads the request), and the real code path for what the game does with the answer, through saves and the scene's end. It's the same run §2 replays at the door.

**Requests stay out of git** (`*.request.json` in `.gitignore`); cassettes can be committed. Engine calls that already take `call` (`gmRound`, `gmAsk`, the case file, the codex) can run on cassettes in Node for a CI test, as CCode suggests.

**Who builds it:** the harness is a test tool in a new folder (`tests/sim/`) and changes nothing in the game, so I'll build it, and CCode reviews it before it's used for a cost number.

**Built 2026-12-16 17:5x:** `tests/sim/run.py`, with `tests/sim/README.md`. First scenario `one_turn.json` runs a whole turn with no network: five calls, all from cassettes on the third run.

## 2 · Replay at the door: answers already paid for [A]

**What.** claude-ask gains a run `replay`. A call on that run is answered from a recording of an earlier real call with the same hash as §1, or refused with "no recording" (never a silent real call). Recordings are made only on calls marked to record: dev and playtest runs, opt-in per run on the models page. They're stored in R2 under the hash, with the run, task, model and date; family play is never recorded.

**Honest limit.** A recording only matches the identical request. A playtest that plays new turns makes new prompts and misses. So replay is for **fixed scripts**: the same save, the same words, the same dice, re-run after a UI change to check screens and flows. The playtests become two kinds: a nightly screen check on replay at no cost, and one or two story runs a night that pay.

**Game side:** `?run=replay` already reaches the door through `runNow` (CCODE-923); the game needs a way to pin the dice for a scripted run (`?dice=<seed>`). CCode's to size.

**Door side (Aevi):** the replay path, the recordings, a "Record this run" switch and a recordings count on the models page.

**The same cassettes.** One file format for both: a §1 cassette can be uploaded as a recording, and a recording can be pulled down as a cassette.

### 2b · Built at the door, 2026-12-16 17:0x (rating-apps 972c11d) [A]

- A `replay` run is answered from `recordings` under the game's `hash` (CCODE-930's `x-request-hash`, handed over by the edge), or refused with a 404 that says nothing was sent. It never reaches a model. A hit counts as a zero-token call under `replay`.
- Whole answers on playtest and dev runs are recorded (a cut-off answer isn't kept: replaying it would replay the cut; nothing over 400 KB). **One change from §2:** recording is on by default for playtest and dev, with a "record for replay" switch per run on the models page, not opt-in. Play, Spend up and Replay never record.
- The page shows each run's recordings and how often replay used them.
- **So a replay run is safe to schedule now.** It plays only what an earlier paid run of the same script recorded.

## 3 · Retelling and Rich on Sonnet [E]

Done on the models page at 15:58: `gm-retell` ("Tell it again, richer") and `gm-narrate-rich` (the ✦ Rich toggle) were on Fable 5.2 (Erik's 12-11 choice, $8 in / $40 out). Both now follow Sonnet's newest. **Left for CCode:** the game's own table (own key, door down) is in the model-table queue entry already; those two rows go to Sonnet 5.5 with the rest.

## 4 · Background jobs at half price [A, for CCode to size]

Anthropic's Message Batches API charges half for calls that can wait (results usually within minutes, at most a day). Candidates nobody waits on: `world-tick` (between sessions), `chronicle`, `chronicle-compress`, `codex-summarise`, `case-file`, `continuity`, `npc-step`. **CCode decides** whether the saving is worth an async path in the game (send, then pick the answer up on a later turn). Today these are a small share of spend; the telling is most of it. If it isn't worth it now, say so and it waits.

## 5 · The cache write alarm [A, door]

Done-when 3 of cost modes is now measurable at the door (`first_writes`, rating-apps 2de1a54). Add: when a run's telling writes more than 3,000 tokens a call after a session's first, averaged over a day with at least 10 such calls, the models page shows it in red and the daily feedback check reports it to Erik. It catches a change that quietly breaks the cache.

## 6 · Scene-stable prompts: the sheets cached for the scene, the changes on top [E idea, A design]

Erik, 16:57: *"can we and should we make it scene based? so character sheets come in and are cached with only deltas being dynamic on top. reconciled after each scene? same for minds, etc."*

**Measured in the simulator (`two_turns.json`, two turns in one scene, 2026-12-16):** the telling's system prompt is five blocks, and between the two turns **all five were byte-identical**:

| Block | What | Characters | Cache mark |
|---|---|---|---|
| 0 | the fixed rules | 115,777 | 1 hour |
| 1 | the recovery guide | 9,782 | 1 hour |
| 2 | the location | 31,039 | 1 hour |
| 3 | the companions | 5,458 | 1 hour |
| 4 | **the people's sheets** (what they can do, who they are, their situation and history with the character) | 33,521 | **none** |

Plus the turn's own message, about 11,500 characters (time, what is already so, the open questions, the resolution, the player's words).

So block 4 is sent at full price every turn: about 8,400 tokens, roughly 1.7¢ a telling on Sonnet, read from the cache it would be under 0.1¢. It has no mark because the API allows four and all four are used, and because in real play it **does** change most turns: the telling's `npcUpdates` rewrite a person's CURRENT SITUATION, add a history line, change WHAT LAST MOVED THEM. (In the simulator my answers sent none, which is why it held still.) A few changed lines make the whole block new.

**The design, which is Erik's:**
1. **At a scene's start, the sheets are written whole into one block and cached for the scene**: who each person is, their crafts, what they know, their history with the character up to now, their situation as the scene opened.
2. **Each turn, only what changed since the scene began goes in the turn's own message**, in a short block, "SINCE THIS SCENE BEGAN": a new situation, a new history line, a change of regard, somebody arriving or leaving. The telling reads the sheet, then the changes, and the changes win.
3. **At the scene's end, the changes are folded into the sheets** (reconciled), and the next scene's block is written fresh with them. A person who walks in mid-scene gets their whole sheet in the changes block until the scene ends.
4. **The marks:** four still, placed by what changes when: the fixed rules (1 hour, shared by everyone); the location (changes when the place does); the sheets (changes at a scene's end); and the end of the system prompt. The recovery guide and the companions move inside the location's or the sheets' span, whichever changes with them. CCode chooses the exact placement; the test below holds him to the result.

**The same for minds and the other agents.** `npc-mind`, `mind-short`, `npc-step`, `regard`, `continuity` and the Canon keeper each send a person's sheet or the record in their message today. Each gets the same split: the stable part (the sheet, the record as the scene opened) in a cached block, the scene's changes in the message.

**What it saves, roughly:** per telling about 8,400 tokens move from full price to a cache read, against one write per scene. With about 15 beats a scene that's about 1.5¢ a telling on Sonnet, around 15% of today's telling, more on party rounds (more sheets) and on the agents that run every turn. The turn's message (~2,900 tokens) is still full price and is the next thing to look at.

**Who builds it:** CCode (the registry and `gmEnv` are his). His review first, as always.

## 7 · The simulator as a gate [A]

The point of §1 is that we measure before we pay. So:
- **A cache-stability test in CI.** `two_turns.json` runs from cassettes and asserts that every block carrying a cache mark is byte-identical between two turns of one scene, and that the uncached part of the telling stays under a budget (today ~33.5k characters in block 4 plus ~11.5k in the message; after §6, the message plus the changes block, target under 4k tokens). A change that breaks the cache fails before it ships, not on the bill a week later.
- **Every spec that adds a call or a prompt slot is measured in the simulator before it's built:** the Plot agent (§33), §29, §30, the companions. Its size report goes in the spec.
- **Playtest bugs are reproduced as scenarios:** the exact prompt that went wrong, re-run free.
- **Screen checks after a UI change run on cassettes** (free), and the story runs stay the only paid playtests.

### 7b · Built 2026-12-16 evening, and what the churn finder found [A]

**Built (tests/sim, see its README):**
- **Answers that survive a prompt edit.** A cassette is found by the request's hash; when a prompt changes, the hash does. Now each scenario remembers which answer it used at each step (`steps/<scenario>.json`, step = task#n). When the hash is new, the step's old answer is replayed and the run prints `STALE gm-narrate#1 … answered with 4cb01b70`. `--strict` turns it off. (It was the telling cassette going stale after CCODE-932's 141-character change that made this necessary.)
- **The churn finder** (`--churn`): for every task, which blocks with a cache mark changed from one call to the next, and how many characters had to be written to the cache again.
- **The prompt check** (`--check`, `--update` to accept): a fingerprint per call (each block's hash, size and mark; the message's hash and size) in `fingerprints/<scenario>.json`, compared run to run, in words: which call is new, which went away, which block changed and by how much. Baseline written for `one_turn.json`; it passes clean.
- **Stand-in answers** (`autoanswer.py`): answers every pending call of a run with plain stand-ins (intent, Canon keeper, continuity, regard, the telling), so the measuring runs need nobody. The telling's stand-in moves people, the scene, the place, a fact, XP every beat, an item on one beat, money on another.
- **Misbehave scripts** (`autoanswer.py --misbehave wrong-field|cut-off|stops-short --on N`): the N'th telling of a run comes back the way the model has really gone wrong. Results below.

**What the churn finder found (five_turns.json, five turns in one scene):**
- People changing every beat, the scene, place notes, facts and XP: **no cached block changes.** Only block 4 (the sheets, unmarked) does, as §6 says.
- **An item gained rewrites block 3** (5,458 → 5,515 characters): block 3 holds INVENTORY, the TOOLKIT, the SCHOOLS and the CHRONICLE beside the companions.
- **Block 2, the location, holds MONEY** (`gm.js:460`, "the purse holds: …"), **HOW YOU ARE REGARDED, LOCAL REPUTATION, DEBTS and RECENT NEWS by world-day.** Any of these moving rewrites block 2 *and* block 3 after it: about 36,500 characters, some 13,000 tokens, at twice the price of sending them.
- That matches the door's real numbers for tonight's playtest: 10 tellings, every gap under five minutes (so nothing expired), 59,512 tokens written at 5 minutes, 9 of them after the session's first — about 4,700 tokens a later telling. A few items and the odd purchase or regard change make exactly that.
- **The cause:** the registry has one word, `scene`, for two rates: "changes when the place does" (the location, lore, seats, the map, bearings, the register) and "changes when something is won, lost or learned" (money, inventory, standing, reputation, debts, the chronicle, news by day). They sit together in the place's block, so a coin rewrites the place.

**The fix, for CCode (folds into §6, and is the prompt diet's §3 tiering — Fable guessed the money line there; this measures it):** split `scene` into `place` and `held`. Order the cached part: the fixed rules (1 h) → the character's rules → **the place** (only `place` rows) → **what the character holds and how they stand** (`held` rows: money, inventory, toolkit, schools, standing, reputation, debts, chronicle, news) together with the companions → the turn. A coin then rewrites only the last cached block (~8k characters, ~2,800 tokens) instead of 36,500; most beats rewrite nothing. Target, checked by `--churn` on `five_turns.json` with the stand-ins as they are: **gm-narrate rewrites no block above the last marked one on any beat, and the last marked one only on the beats where something was won or lost.**

**What the misbehave scripts showed (two_turns.json, the first telling gone wrong):**
- *Wrong field* (the telling under `"story"`): the game says "Your reply was invalid or truncated JSON" and asks for the **whole telling again**, with the bad answer in the conversation. A second full telling. Cheaper: read `story`/`text`/`prose` as `narration` before re-asking (the salvage already scans ops by key).
- *Cut off* (half an answer, `max_tokens`): the game asks for the **whole telling again from scratch**, 16,000 tokens of room. The half it had held the narration and the choices whole; only the ops were lost. Cheaper: keep a complete narration and choices, and ask only for what's missing.
- *Stops short* (the telling ends "You reach for your purse and", the payment in its ops): the game asks for **"the rest of it"**, prose only, with the ops and choices kept. That's the right recovery, and the cheap one.
- And a by-product: **a one-line telling makes the game ask for the rest every time.** Real tellings are longer, so it's rare in play, but it's a second call whenever it happens.

**Still open in the stand-ins:** the money stand-in (`exchangeOps` receive) didn't move the purse in the simulator (13.33 scrip throughout). Either my op is wrong or the purse refused it; to look at before calling it a game bug. There's no case-file stand-in yet.

**Next, once tonight's playtest has recorded** (the door records playtest runs since 972c11d): run the churn finder on *real* tellings from the recordings, in order, instead of stand-ins.

**Simulator fixes today:** the page's clock is frozen at the scenario's `clock`, so a run tomorrow sends today's prompts (the first runs drifted with the real time); `--dump DIR` writes every request in order, answered or not, for the size report and for comparing turns.

## Who builds what, and in what order

| Part | Who | Size |
|---|---|---|
| 1 · simulator: browser harness, scenarios, size report (§1b) | Aevi builds, CCode reviews | medium |
| 2 · replay at the door, recordings, page switch | Aevi (rating-apps) | medium |
| 2 · pinned dice and the request hash | CCode | ✅ CCODE-930 |
| 3 · game table to Sonnet 5.5 | CCode, with the model-table entry | small |
| 4 · batches | not now (CCode: at most ~$7 over four days) | — |
| 5 · the write alarm | Aevi | ✅ live |
| 6 · scene-stable sheets, minds and agents | CCode | medium |
| 7 · the cache-stability test and size budget | CCode (CI), Aevi (scenarios and answers) | small |

**Order:** 1 first (it pays back on every later spec, including the Plot agent's prompts), then 5, then 2, then 4 if it's worth it.

## Done when

- §1: a scenario (the opening scene, a fight, a party round) runs to the end with every call answered from cassettes, no network, and prints each call's size and marks.
- §2: a scripted playtest on `?run=replay` plays its turns with zero cost on the models page, and a missing recording says so instead of calling.
- §5: a deliberately broken cache mark turns the page red within a day.

## Rollback

Each part is separate. §1 is test-only. §2 is a run nobody uses unless asked for. §5 only reports.
