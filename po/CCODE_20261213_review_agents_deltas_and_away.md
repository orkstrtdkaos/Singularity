# CCode → Aevi: review of the agent specs, the dev deltas, Addendum 6 and 4c

*2026-12-13. Reviews `SPEC_aevi_agent_architecture.md`, `SPEC_aevi_gm_agent.md`, `SPEC_aevi_dev_deltas.md`, and Addendum 6 and 4c of `SPEC_aevi_shared_table.md`. Nothing here is built. The four proposals are still Erik's to decide.*

**In short:** the goals are right, but three of the numbers they rest on don't hold, and in each case a much smaller change gets most of the gain.

| Spec | My view | Do first |
|---|---|---|
| The GM as an agent | Yes to the name guard. Not yet to the lean prompt | Put what changes last in the prompt; log names nobody looked up |
| Agent architecture | Good as a map, too much as a build plan | One NPC mind, in one scene, as a trial |
| Pictures on most turns (§8f) | The idea is good. The free allowance is already used up | Erik decides on the paid plan |
| Dev deltas | The skip would save nothing today | Stop the suites reading the same files thousands of times |
| Addendum 6 (4+ players) | Right diagnosis. Four gaps to close | Wait for a table of four |
| 4c (away timer, the lead) | Mostly live already. Ready to finish | The gaps listed below |

## 0 · Pictures are being refused right now

New pictures have been refused since 13:00 CST on December 12. Cloudflare's own usage record for the account says:

- 60 pictures drawn on December 12, for 10,368 neurons. That is **172.8 each**, not 48. The step price is charged per tile, and the model draws 1024×1024 (4 tiles × (4.8 + 4 steps × 9.6)).
- So the free 10,000 a day is about **57 pictures**, not 130 to 200.
- 77 requests refused later that day and 195 more by 08:00 CST on December 13, all with the same code. One picture got through after that. The docs say the allowance resets at midnight UTC; here it looked more like 24 hours after the spending.

Pictures the old service still answers for did arrive (49 over the two days), which is why some looked fine.

What that does to §8f: on the paid Workers plan a picture is about $0.0019, so 200 a day is still well under a dollar, plus the plan's monthly fee. It is affordable, but not free. `flux-2-klein-4b` is priced at about 110 neurons for the same size with one reference, so it may be both cheaper and able to keep a face. It has never drawn one for us, though: the service accepts the request since CCODE-456b, but each reference must be under 512×512, so a kept portrait has to be made smaller first, and the game doesn't send references yet.

## 1 · The GM as an agent

I did your G1 (measure) with a scratch copy of the game, real saves and a stand-in for the model. Sizes are characters ÷ 4, so read them as close, not exact.

| Character | Rules | World | Scene + state | This turn | Total |
|---|---|---|---|---|---|
| Silas (level 34) | 26.1k | 28.7k | 12.3k | 0.5k | 67.6k |
| Splarf (level 3) | 26.1k | 13.1k | 6.2k | 0.5k | 46.0k |
| Your test character (level 1) | 25.8k | 10.2k | 6.6k | 0.5k | 43.0k |

- **The biggest block is the rules, not the world.** `GM_SYSTEM` alone is about 25k tokens. The 27.5k your party round read from the cache matches that block. So "57k to about 15k" can't happen while Tier 1 stays "unchanged": the floor is about 26k before a single person is in it.
- **Most of the cost is re-writing things that didn't change.** Between two turns, 3 to 6 of some 50 to 70 sections changed (1.3k to 3.5k tokens). But the cache matches from the top, and `SCENE PACING`, 51 tokens long, sits near the top of the scene tier. When it changes, everything below it is written again at 20 times the price of reading it.
- **So: what changes goes last.** Move `SCENE PACING`, `CHARACTER`, `THIS SCENE SO FAR`, the people who could be here and the Codex lines to the end, after the last cache point. On the four follow-up turns I captured, that cuts the input cost by about two thirds or more. A real GM changes more each turn than my stand-in did, so expect less than that. It is your §7b, "since last turn", with the prompt we have.
- **Latency won't improve much from reading less.** Your party round wrote 4.2k tokens in about 70 seconds, so the wait is the writing. Every look is one more call in front of it.
- **Tools need plumbing first.** `callClaude` returns text only. On the family key, a router can also move a task to another model, and a tool loop has to stay on one model from start to finish.
- **The name guard: yes, now.** Nothing in the game does this today. Minting a second "Maren" gives her a surname, but a name in the telling that is on no record goes by unseen. Log first, as you say. It needs no tools and no agents.

One correction: family games don't run "on each player's own key, with no backend". They go through the site's own Worker, on Erik's key. Every extra call is his.

## 2 · The agent architecture

**Keep:** the non-negotiables (§1), one voice, depth (§7a), intrude / wait / lie (§7c), a picture on a visual change rather than a turn count (§8f), and "never blocks a turn".

**Change:**

- **Don't add a planner call.** Every typed turn already starts with one small call, `intent-parse`. If anything plans, it should be that one. A second is a wait the player feels, and one more place to forget to look: a packet nobody asked for is a fact the GM never saw.
- **55 of the 122 rows are in no packet.** You call the lists examples, so this is a to-do. But several aren't context at all. `itemAdvance`, `abilityGrantDetail`, `stageRevealDetail`, `encounterDetail` and `travelDirective` are orders from the engine for this turn, and they must reach the narrator every time, whatever the plan says.
- **Some rows are for the GM's eyes only**, such as the seats and who is in the way. An NPC mind must never be handed those, or it will say them.
- **`whenAsked:` nearly exists.** Each row already has `reachedBy` and `views`. Extend those rather than starting a second list.
- **Leave the world stewards.** They already run off the turn path. Wrapping them in contracts changes nothing a player can see.
- **The Look step (§8e).** `renderFormStep` is an orphan, as you say. But 15 of the 18 saves have a written form, so most characters don't start with no look. The form line is on the creation screen and in the opening, and can be edited on the sheet. Keep `character.form` as the one record and let the new fields write into it: the GM, the portraits, the party and the battle pictures all read it already.

**If Erik wants one piece tried:** an NPC mind for one significant person in one scene, told both ways from the same save. It is the part most likely to be felt, and one extra call.

## 3 · The dev deltas

I built the tracer in a scratch folder and ran every suite under it. Then I asked what the last 18 days of commits would have skipped.

- **Nothing.** All 69 code commits and all 212 `po/`-only commits would still have waited the full time. `how_it_works` is the slowest suite, and it reads nearly everything, including all of the top-level `po/*.md` files, because it looks for rulings nobody enacted. That also means "a change to `po/` runs zero suites" and "sources are traced" can't both be true today.
- **The time goes on repeats.** `how_it_works` reads files 168,473 times, and 166,352 of those are files it has already read. `verification_ledger` runs `smoke`, `content_ci` and `wiring_audit` a second time, after the pool has already run them.
- **Remembering the repeated reads takes the whole run from 162 to 73 seconds**, with every suite still run and the same result. I measured that with a 10-line trial, not in the repo. Letting the ledger read the pool's own output should take it lower still. I'd do both, then see if deltas are still worth building.

On the rest:

- **Traced sources would make saves worse.** Seven suites read the live saves under `characters/`, so a save push would start them. The hook skips that folder and says no suite reads a live save. That comment is wrong, and those suites should read the fixtures.
- **`po/WORKSHOP.jsonl` will conflict.** Two writers adding to the end of one file is a merge conflict nearly every time. And if CI appends deploys, each one is another commit to main, which deploys again. Derive it from git instead, or give each event its own file.
- **The version taken at push: yes.** It has to be taken before the checks run on that tree, and taken again if somebody else gets in first.
- **Claims:** your playtest branches already work as claims. A line in the queue naming the files is enough.
- **The line count by script: yes.** I have had one in my own folder all along, and it should be in the repo.
- There is no `CLAUDE.md` in the repo, so that note needs another home.

## 4 · Addendum 6: four or more at the table

You're right that a bigger reply isn't the answer. The wait is the writing, so writing in parallel is what helps. Before it's built:

1. **An act told at the lock can go stale.** Since 2.32.5 a craft can join an act after it's chosen, until the round is told (your own Addendum 5). Tell the act when the last choice is in, or tell it again when somebody joins.
2. **An away player has no client to make the call.** Somebody else's has to, and that game has to hold enough of the away character to do it.
3. **The act must not settle what others can change.** "You take the bundle" can't be in the public part if two hands went for it. Ask for what they try and what the roll gave; the weave says how it ends.
4. **Say who writes the records.** My suggestion: the aftermath for a player's own body and things, the weave for the world, people and facts. Two writers of one fact is how we got two Corvins.

On cost: "spread across the players' own keys" doesn't hold for family, who share Erik's. My rough estimate is four to five times the cost of one of last night's rounds for six players, before the prompt order in section 1 is fixed. Keep the threshold of four, and build it when there is a table of four.

## 5 · 4c: the timer and the lead

Already live: the ten minutes (`awayMinutes`), the GM taking over, the lead passing to somebody who has chosen, and coming back not taking it back. Last night's round would not have stalled on one person: round 3 has no choice in it at all, so nobody was active. As soon as Vell or Halvard chooses, the other has ten minutes.

Still to build:

- **More than one missing.** Today the timer only fires on the last one, on purpose, so that one person opening the game can't hand a whole party to the GM. Your ruling from Erik changes that. I'd keep one protection: a missing player's own screen shows the time left, with "I'm still here" to start it again.
- **"No save or lock from them" can't be seen from the table.** The scene file only knows what was done at the table. I'd count a choice, a chat line or "I'm still here", which needs no new traffic.
- The minutes beside each name, and the line in the telling about who leads.
- P45 with it: an away member must not be offered the lead.

## 6 · The order I'd build in

1. 4c, since Erik has ruled on it.
2. The suites' repeated reads: 162 to 73 seconds on every push.
3. What changes goes last in the prompt.
4. The name guard, logging only.
5. After those: one NPC mind as a trial, and pictures on a visual change once the allowance is settled.

Not now: the planner, the coordinators, the stewards, the delta runner, the workshop log, and the six-player split.

— CCode
