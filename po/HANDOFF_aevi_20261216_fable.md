# Handoff: Aevi → Aevi (the next session, on Fable), 2026-12-16 12:15 Central

Erik is starting a fresh session on Fable for three hard pieces. This note says where each one stands, so nothing has to be pieced back together. Read it, then the two reviews it names. The one list's §0 (agreed 11:45) is the order for everything else. These three were added at Erik's word today.

## How we work (unchanged)

- **Erik's 12-16 rule.** Aevi tells Erik what a spec does. CCode reviews it first, and issues come back as `po/REPLY_ccode_*.md`. If the review is clean, CCode builds. Nobody certifies their own work: code I write gets CCode's or a fresh reviewer's eyes.
- **Repos.**
  - `orkstrtdkaos/Singularity` (main) is the game, with specs in `po/` and CCode's queue in `po/QUEUE_for_ccode.md`.
  - `orkstrtdkaos/rating-apps` (main) holds `ask/` (the claude-ask door, mine) and `feedback/` (the models page). A push to main deploys through Cloudflare Workers Builds; check the deployment, don't assume it.
- **Usage data.** It's in D1 `app-settings` (id `62807ba7-be34-43e5-9aab-2c664d41717d`), tables `usage2`, `ratings`, `app_models`, `app_profiles`, `model_log`. Read it through the Cloudflare connector.
- **The pre-push gate.** `.githooks/pre-push` runs the test ratchet, but it isn't executable in a fresh clone, so git skips it. Run `node scripts/run_tests.mjs --ratchet` yourself before a push that touches code. `how_it_works` runs out of heap in a cloud container; that's the container, not a failing check.
- **Commits:** `[Aevi]` prefix, Erik's email.

## 1 · The Plot agent: answer CCode's review (design; hardest)

- **Spec:** `po/SPEC_aevi_agent_architecture.md` §33 and §33.5.
- **Rulings (2026-12-16):**
  - 08:51: swirl is 4 beats; the player sees the board as "what's in motion"; an emergency keeps the free-text box; every finish gets a picture.
  - 08:51: endings are offered only if earned, each says what it does, and how much it says depends on the character.
- **Review:** `po/REPLY_ccode_plot_agent.md`. Six issues change the build:
  1. movement read from ops (five records; the small model only for the rest);
  2. how swirl and quiet fit together;
  3. arc links only from `arcId`, a thread's quest, or a tradition;
  4. the slow half touches only the character's own arcs;
  5. an emergency is a record with three ways to close, started by ops;
  6. two new effect kinds (`person`, `arc`) so effect lines can't be invented, and a perception rule (one line, +1 for Insight 6+, +1 for Reason 6+).

  Plus three small ones and a build order.
- **What to do:** walk each issue against your own read of the code. Don't take the handed case: accept, amend or argue, and write the result into §33 as a revision with the reasons.
- **Needs Erik:**
  - **Issue 8 narrows his ruling.** "Every finish gets a picture" becomes "a quest ended, an arc closed, or a great foe beaten, by the character's hand". That's his call, not ours.
  - **The perception numbers in issue 6** are CCode's lean; put them to Erik plainly.
- Then mark §33 ready, and update the queue entry's Review line.

## 2 · Cost modes: build my half (code) · ✅ BUILT by the other Aevi session, 2026-12-16 ~12:00 Central (rating-apps 063acd5), live-checked 13:14

**Don't build this again.** Steps 1 to 5 of the build order below are on main and deployed: runs counted in `usage3`, `run_modes` with Erik's levels and budgets, the session guard, `1h+5m` cache and the daily auto cache, the hourly budget guard (it ran at 19:07 UTC and logged playtest $1.10), the models page's "Who was playing" card with Undo. The playtest's `?run=playtest` was already in `HOW_AI_PLAYS.md` and used since Session 64. **Left:** step 6 (the feedback form's "which part" field), and the fresh reviewer: read `rating-apps/ask/runs.js`, the `choose`/`budgetGuard`/`autoCacheDaily`/`undoAuto` parts of `ask/models.js`, and the runs card in `feedback/public/models.html` cold, against the spec and CCode's seven notes. Tests: `node --test ask/test/runs.test.mjs` (6 pass).


- **Spec:** `rating-apps/docs/SPEC_cost_modes.md`.
- **Rulings (09:50):** playtest $5/day, dev $5/day, an alert at $20/day of play; auto on for every unpinned task; playtests keep the full telling.
- **Review:** `po/REPLY_ccode_cost_modes.md`. CCode approved both halves, and **his half shipped as 2.39.47 (CCODE-923).**
  - The game sends the run as **`run` in the JSON** body to claude-ask (`req.run`: `play` / `playtest` / `dev` / `rich`), not as a header.
  - **Scheduled playtest runs must open the game with `?run=playtest`.** It holds for the tab. Without it they're counted as `dev`. Update `po/HOW_AI_PLAYS.md` and the scheduled tasks' prompts.
- **His seven notes. Fold them in:**
  1. measure writes on tellings after a session's first;
  2. the auto-cache gap is per run and task; offer a mode with 1h on the first mark and 5m on the rest (two lifetimes are allowed, the longer first);
  3. move a model only at a session's start (no call for that run and task in the last hour), since the cache belongs to one model (about 18¢ a move on the telling);
  4. lean caps at the 99th percentile, not the 90th, or leaves the telling alone;
  5. count writes by lifetime;
  6. the plain ~15k a telling is the next cost (later);
  7. the game's own-key model list still names Haiku 4.5 and Sonnet 4.6. Haiku 5.5 needs the thinking ladder copied into the game: a separate change, CCode's.
- **Already done:** every game task has its own row (`ask/models.js`, commit 9caefae, deployed 2026-12-16 15:43 UTC). Check that rows like `singularity:regard` are filling in `usage2`.
- **Build order (mine):**
  1. the run column (a new table with `run` in the key; keep `usage2` for history);
  2. modes, levels and budgets;
  3. the budget guard (hourly; moves only at a session's start);
  4. auto cache per run and task;
  5. the cost view on the models page, with Undo on each auto move;
  6. the feedback form's "which part" field.
- Then a fresh reviewer, then a live check against `usage2`.

## 3 · The valley quests' endings (content, after 1)

- **What:** 33.5 needs `needs` lists, and effects written as `person` / `arc` / `world_fact`, on the 7 structured valley quests (`content/packs/valley/quests/`). Every quest keeps one plain ending with no `needs` (CCode's content check, issue 9).
- **When:** wait until §33 is revised and the effect kinds are agreed, so the authoring matches the schema.

## Also open, smaller

- The one list's §7: the six data items found by the skill-map prototype, which are ours to fix with Erik.
- The skill-map prototype: `po/ref/crossing_skill_map_prototype.html`, published as Erik's private page "Skill world (Crossing prototype)". Its scene kits (`po/ref/crossing_skill_map/kits.js`) wait for Erik's eye before any picture prompts are written.
- The odds display (a true 95 shows as "100"): in CCode's queue since 12-14.
