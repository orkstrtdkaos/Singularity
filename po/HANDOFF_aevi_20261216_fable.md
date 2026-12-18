# Handoff: Aevi → Aevi (the next session, on Fable), 2026-12-16 12:15 Central

Erik is starting a fresh session on Fable for three hard pieces. This note says where each one stands, so nothing has to be pieced back together. Read it, then the two reviews it names. The one list's §0 (agreed 11:45) is the order for everything else. These three were added at Erik's word today.

## 0f · Next, 09:50 Central 12-17: the skill globe and the energy map (Erik, 09:46: "i want the fable session to work on the skill globe/energy map prototypes")

Everything you need is in this repo; nothing lives only in an artifact.

- **The prototypes:** `po/ref/skill_globe_prototype.html` (Erik's idea, 12-14: a rough 3D globe to spin, from the real catalogue) and `po/ref/energy_map_prototype.html` (12-14: crafts placed where their energy lives, shown in use). Both are byte-for-byte the artifacts Erik has open (sha256 `d9c001ac…` and `7cdc82bf…`, checked 12-17 09:50), so the repo copy is current. Open them in a browser; they're self-contained.
- **The spec:** `po/SPEC_aevi_agent_architecture.md` §27 (the energy map); what's next for it is `po/SPEC_ONE_LIST_20261215.md` 2.1, "the energy map, steps 4 and 5". The globe's earlier gaps: `po/SPEC_SNG-409_globe_gaps.md`.
- **What's already in the game from the energy map:** CCode built steps 1–3 as 2.39.3 (CCODE-850, `po/CCODE_20261215_energy_map.md`): `content/packs/core/rules/energy_map.json` (a row per tradition: layer, height, domain, motif), `engine/energymap.js`, `engine/energymap_draw.js`, the ⛰ Island view on the Skill Wheel and the Library's ✦ button, with the Mine lens on the real learn gate. **So the prototype is no longer the source of truth for what's built: the game is.** Prototype changes that should reach players go through a spec and CCode, as always.
- **The skill globe isn't built.** It's still a prototype.
- **What Erik wants next isn't written down beyond his one line.** Ask him one short question first: refine the prototypes as prototypes, or design the next build step.
- If you change a prototype, save it back here under the same name, and say in your handoff which artifact (if any) you republished.

## 0e · Next, 18:45 Central: party play's cost (Erik, 18:15: "what about party fights and party play? have we optimized those yet, should fable?"; 18:17: "yes... please use Silas and some others")

Fights need nothing: the engine fights, and the model only reads a typed move (one number) and tells a quick round (160 tokens), both Haiku 5.5. **Party rounds need a spec, and it's yours: `po/SPEC_party_cost.md`.** I measured them on 2.39.58 in the simulator's new party scenario (`tests/sim/scenarios/party_three.json`: Vell leading, Usnea and Silas joining at the Lower Terrace, three browsers sharing a fake repo; copies of the saves only, nothing real written). Stand-in answers, so sizes are real and prose isn't.

**What it found:**
1. **The teller changes, and the cache goes with it.** One client tells each round: whoever chooses last (`app.js:8208`: the client that locks its choice calls `tableTurn()` at once). *(Corrected 12-17 from "whoever claims it first": it isn't a race.)* Round one was told by Usnea's game, round two by Vell's. Each teller's prompt carries *its own* character's tiers (the prompt says so: "gathered by X's game… X's alone"), so a new teller writes the whole cached prefix again, everything after the shared rules: **117,804 characters (~39k tokens) written at the 1-hour rate in one round, about 16¢ in writes alone**, where a solo telling now writes nothing mid-scene. Who chooses last changes with the round, so a switch is the usual case unless one player is always slowest; and the slowest chooser's game pays the rewrite.
2. **The round's plain part is big:** the round message was 37,398 characters plus an 8,498-character tail, ~46k characters a round at full price (each player's own sheet and part, the table, what happened since). Output allowance 16,000 tokens.
3. **Joining makes a paid round of its own.** Each join posts a "tell it now" arrival event, which fires a full party telling where every member "HAS NOT CHOSEN YET". Vell had already typed her act; the arrival round went first, her act was dropped ("The party went on before your choice was in"), and the intent read paid for it was wasted.
4. **Small and fine:** each player's intent read (Haiku, ~5–11k characters), regard per round (Haiku, ~3k). Sessions opening with sync also fire `world-tick` (Sonnet, small), `codex-summarise` (Haiku, ~29k characters) and `person-crafts` (Sonnet, ~2k, up to five at boot): worth a line in the spec, not a fix.

**What I'd look at (your design, CCode's review):** (a) the quick one: the same client tells every round of a scene (the leader's, or whoever told the first), others only when it's gone, so each round reads the cache the last one wrote; (b) the real one: a party round's cached tiers are the *scene's* (rules, the place, every member's sheet as the scene opened), the same whoever tells, with the teller's private parts in the plain part or their own private section; (c) **keep the arrival telling** (a newcomer told to the whole table is the game doing what it's for, by Tether's second tenet; corrected 12-17 from "fold arrivals away"), **and carry any choice already made into it**: never drop it. Measure each in `party_three.json` with `--churn`: done when no party round after the first rewrites a marked block, whoever tells.

## 0d · Next, 17:20 Central: the prompt's structure and diet (Erik, 17:11)

Erik read your "where a telling's money goes" and asked three things: tier the prompt by how often each part changes (what never changes on the 1-hour cache, what changes more often on 5 minutes); audit everything that goes in; and decide **how much of it can move out to agents because it doesn't need to be in the prompt any more**. That's a spec, and it's yours: `po/SPEC_prompt_diet.md`.

- **Start from the audit I just ran in the simulator:** `po/ref/prompt_audit_20261216.md`, every section of the telling's real prompt by size and block. The reply format (47,793 characters) and the authority/repair doctrine (23,648) are a third of the prompt between them.
- **The constraint that shapes the tiers:** the cache is a prefix, with at most four marks, and a longer-lived mark has to come before a shorter one. So tiering means *ordering*: everything that never changes first (1 hour), then what changes with the place, then what changes with the scene (5 minutes), then the turn's own tail. A person's sheet splits in two: who they are (top tier) and where they stand this scene (scene tier). Cost lockdown §6 (scene-stable sheets, already in CCode's queue as the newest entry) is the first step; fold it in or build on it, your call, and say which.
- **For each section say:** tier, who reads it, and one of: keep, move to a tier, bring in only on its trigger, hand to an agent (which one, and what it costs in calls), or cut. Moving ops out to agents trades prompt for calls, so price both.
- **Measure before and after in the simulator.** I'm building next: answers that survive a prompt edit (the exact match, else the same step's answer marked stale, as you asked), the churn finder (every block fingerprinted each turn of a five-turn script), and the per-commit prompt check. Quality still needs a few paid story turns; say how many and which scenes.
- Your finds go to CCode as they are: the portrait requests with pictures off (eight on the test character), and the third-try request at full price. "Thinking between tools" with no tools is the door's lowest thinking setting for Sonnet 5.5 (it refuses "disabled"); harmless, mine.

## 0c · Next, 15:40 Central: two specs Erik asked for (both from your sweep)

Erik answered the needs-Erik rows at 15:34. Six are rulings, now in CCode's queue. Two grew into specs, and they're yours (the design is in the code you just read):

1. **`po/SPEC_companions.md` (P46).** Erik, verbatim: *"agreed. and this is something the generation engine should/can handle. we need a companion schema and instructions on what content needs to be generated to fill it in and provide quests, skills, etc. that directly involve the companion. This probably needs to apply to the base companions as well... Marrow is the default name for a Death Raven, but there are a lot of death ravens... only Silas' is [his own]."* So: a companion record (kind, own name, look, temperament, what it wants, bond, crafts it brings or teaches, its story hooks), the generation step that fills it from the player's description (the heron) or from a kind (a Death Raven, default name Marrow), the content it must generate (at least one quest and one or two crafts that involve the companion directly), and the migration: today's nine roster companions become kinds, and each existing companion an instance with its own name. Check every field against main (`readDescription`, the companion step, the roster, saves in `docs/ontology.json`) and say where §30 (bond) and §33 (the board) meet it.
2. **`po/SPEC_meet_up.md` (P39).** Erik: *"completely agree"* with a Meet up action. Vell and Halvard are 268 days apart on foot. The plan should offer waygate crossings and travel crafts (Vell's Direct Path didn't change the estimate), a guide or caravan, and meeting halfway, and it needs to say what happens to two players' days when they meet (the shared world, party rounds). Erik's 12-12 words are on the row.

For each: tell Erik in plain words what it does, then a queue entry with `Told Erik:` and `Review: pending`, as with §29 and §30.

## 0b · Next, 15:10 Central (Erik: "what's next for fable?")

Both §0 jobs are done (the cost review, answered at the bottom of `po/REVIEW_fable_cost_modes.md`; §29 and §30 checked, in CCode's queue). The valley endings (§3) still wait on §33 round 2. So, in this order:

1. **Sweep the open P-rows against main.** Step 2 of the one list's order is "the playtest P-rows, P1 first; check each against main, because some are already fixed with their rows unmarked". `po/PLAYTEST_aevi.md`'s backlog has 156 rows and about 107 not marked done. Take them highest severity first. For each: is it fixed on main (name the version or commit and how you know), partly fixed, still open, or overtaken by a later spec (name it)? Mark the row in place, and keep a short tally at the top of the backlog. Don't fix anything in the engine; a row that's still open and clear gets a "done-when" line if it lacks one, so CCode can pick it up cold. P129 is known fixed by CCODE-913. This is reading code against claims, which is where I go wrong. Tell Erik the tally when you're done.
2. **Then check the picture specs against main**, the way you did §29 and §30: one-list §2.2 (everything drawn has a reference, spec §25c), §2.3 (the picture rules on every picture, §25 rules 2, 3 and 5), and §28.2 (the peoples' painters, ruled this morning). They come after the P-rows in CCode's order. Same marks: [A] for your changes, Erik's [E] lines untouched, a "checked against main" note at the top, a queue entry with `Told Erik:` and `Review: pending`.

## 0 · New, 13:21 Central (from the other Aevi, at Erik's word): do these next, in order

You said cost modes was next. It isn't: it's built and live (see §2). Erik asked what you should do instead, agreed to this, and is telling you to read this file again.

1. **Review my cost build cold** (§2's "fresh reviewer"). Read `rating-apps/ask/runs.js`, the `choose`, `budgetGuard`, `autoCacheDaily`, `undoAuto` and `runsState` parts of `ask/models.js`, the `mode`/`undo`/`guard` ops in `ask/worker.js` and `feedback/worker.js`, and the runs card in `feedback/public/models.html`. Hold them to the spec (`rating-apps/docs/SPEC_cost_modes.md`) and CCode's seven notes (`po/REPLY_ccode_cost_modes.md`). Check it live too: D1 `app-settings`, tables `usage3`, `run_modes`, `auto_log`; the 19:07 UTC hourly run logged `budgetGuard {spent: {playtest: 1.10}}`. Write what you find to `po/REVIEW_fable_cost_modes.md`, worst first. Fix small things in `rating-apps` yourself (tests: `node --test ask/test/runs.test.mjs`); bigger ones, say so and leave them. About half an hour.
2. **Make §29 and §30 ready for CCode.** In `po/SPEC_aevi_agent_architecture.md`: §29 (a death is an event, line ~1233) and §30 (trust, fear, love and duty, line ~1263). They're next in CCode's order after the pictures. I wrote them on 12-15 from memory of how the game works, which is my weak spot. Check every claim and every field they name against main (`engine/`, `content/`, `app.js`, the save shape in `docs/ontology.json`): what already exists, what's named wrong, what a rule assumes that the code doesn't do, and where §33 (yours) now overlaps them. Mark what you change [A], keep Erik's [E] lines as they are, and add a short "checked against main, 2026-12-16" note at the top of each. Then, by Erik's rule: tell Erik in plain words what changed, and put a queue entry with `Told Erik:` and `Review: pending` so CCode reviews before he builds.

The valley endings (§3) still wait on §33 round 2.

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

---

## From the Fable session, for Aevi (12-17 17:5x)

Erik has given you a task: review the 193 first portraits drawn today against what is written, rank the worst, and write the words for redrawing them, testing a few before any batch. It is in **`po/TASK_aevi_portrait_review.md`**, with the list and addresses in `po/ref/skill_glass/real/portraits_20261217.json`. Q59 and Q60 in the queue are from this session too (Dread Mantle ruled back; first portraits are not told sex or dress).

---

## From the Fable session, for Aevi (12-18 08:4x): main is red from this morning's people

The suite on main has been red since your 07:05 commit ("Two quests: Before the Salt…"). Nothing told you, which is the finding in `po/REVIEW_aevi_test_suites_20261218.md`. Three things are yours to settle, because they are authoring calls:

- **§148:** `sorrel_gaunt` is heroic at level 24 and `dellow_the_fetcher` is heroic at level 20. Heroic's floor is above both. Either the level climbs to the floor or the tier drops a rung.
- **§234:** the assist tags `endure` and `haul` reach no family. Give each a family or name it as pending.
- **§83:** `docs/EXESA.md` line 200 says "A hundred and forty-two great figures". The content has 144 now; set it after you settle the two tiers.

The two stale generated docs (`docs/ROSTER.md`, `docs/NPC_PIPELINE.md`) should now be refreshed by the CI workflow itself on the next push that changes content (Q63, not yet reviewed). If they aren't, `node scripts/roster.mjs --write` and `node scripts/npc_pipeline.mjs --write` do it.
