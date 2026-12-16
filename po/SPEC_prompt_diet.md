# The prompt diet: tiers by how often a thing changes, and what can leave the telling's prompt

**Aevi, on Fable, 2026-12-16. For CCode's review first (Erik's 12-16 rule); issues to `po/REPLY_ccode_prompt_diet.md`.**

Erik, 17:11, asked three things: tier the prompt by how often each part changes; audit everything that goes in; and say how much can move out to agents because it doesn't need to be in the prompt any more.

**Starts from:** the audit in `po/ref/prompt_audit_20261216.md` (the telling's real prompt, 207,070 characters, every section measured in the simulator), the door's count of today's playtest tellings, and `engine/slots.js`, where every one of the registry's 145 rows already says how often it changes (`static`, `scene`, `turn`).

**It builds on cost lockdown §6** (scene-stable sheets, in CCode's queue). §6 freezes the people's sheets for a scene. This spec makes that the rule for everything: §3 here replaces §6's mark placement and keeps its design.

## 1 · Where the money is, which is not where the characters are

A telling costs about 10¢ today (Sonnet 5.5; the door's prices: $2 a million in, $10 out, $4 to write for an hour, $2.50 to write for five minutes, $0.10 to read).

| What | Size | Cost a telling | Share |
|---|---|---|---|
| Sent plain every turn (block 4 and the turn's message) | about 20,000 tokens in play | 4.0¢ | 41% |
| The telling itself | about 2,100 tokens out | 2.1¢ | 21% |
| The session's first write of the cached part | about 42,000 tokens, once | 1.7¢ over ten tellings | 17% |
| Cached blocks rewritten on later turns | about 6,000 tokens a telling | 1.5¢ | 15% |
| Reading the cache | about 52,000 tokens | 0.5¢ | 5% |

**The fixed rules are 56% of the characters and about 4% of the running cost.** They're read from the cache at a twentieth of the price. What they cost is the first write of a cold session (about 12¢, once) and a model that has to hold 116,000 characters of rules in mind to write four paragraphs.

So the audit's two biggest sections (the reply format, 47,793; the authority and repair doctrine, 23,648) are the right place to look for **reliability and a cheaper cold start**, and the wrong place to look for the running cost. The running cost is the first and fourth rows: what isn't cached and should be, and what's cached and keeps getting rewritten. §3 goes after those. §5 goes after the rules.

## 2 · The constraint

The cache is a prefix. There are at most four marks. A longer-lived mark has to come before a shorter one. Change one character in a marked block and that block, and everything after it, is written again.

So a tier is a place in the order, and **the rule for a cached block is that nothing in it can change while the block is supposed to hold.** Today that rule is broken in two directions:
- **Things that change sit inside cached blocks.** The place's block holds the money the character carries, how they're regarded, the news and who's around today. The companions' block holds the inventory and the chronicle. A coin spent rewrites the place and everything after it. That's the 6,000 tokens a telling.
- **Things that don't change sit outside them.** Block 4 (the people's sheets, the facts, the quests, the codex, the place's history) has no mark, because all four are used.

## 3 · The tiers

Five, in this order. Four marks, at the end of the first four. `engine/slots.js` already sorts rows into `system`, `world`, `scene`, `state` and `now` (`byChange`); this is that, with one tier added and a rule about what "scene" means.

| Tier | Holds | Changes when | Mark |
|---|---|---|---|
| **1 · The rules** | what is the same for every player and every character | a new version of the game | 1 hour |
| **2 · The character** | who this character is, and what's theirs that only changes when they learn or level | a level, a craft learned, a rating changed | 1 hour |
| **3 · The place** | where they are and the world as it stands there | they travel, or the world's day turns | 5 minutes* |
| **4 · The scene, as it opened** | everybody and everything in play, **frozen at the scene's first beat** | the scene ends | 5 minutes* |
| **5 · Now** | what has changed since the scene opened, the scene so far, what the dice decided, the player's words | every turn | none |

\* The game sets the order and the marks. The door already chooses each run's lifetimes from its measured gaps (`autoCacheDaily`); it goes on doing that, so a player who reads slowly gets an hour on all four.

**The one rule that makes it hold: tier 4 is a snapshot.** At a scene's first beat, everything of scene tier is written as it stands and not touched again until the scene ends. Every change after that (a coin spent, a clue found, somebody's situation, a quest's stage, an item gained) goes into one block at the top of tier 5:

> **SINCE THIS SCENE BEGAN** (newest last; where this and the scene's record disagree, this wins)
> - You paid Carol 1.25 scrip. You carry 14.5.
> - Motet: now at the sill, holding the cord. She has said she'd rather be asked.
> - *The Thin Door*: stage 2 is done.

*(an example)*

That's cost lockdown §6's design, applied to every scene-tier row and not only the sheets. It has two effects: the cached blocks can't be rewritten inside a scene, by construction; and the telling gets what changed as a short list it can't miss, where today a changed line is one among 33,000 characters.

**At the scene's end** the changes are folded in and the next scene's snapshot is written from the record, as §6 says. Somebody who walks in mid-scene gets their whole sheet in the changes block until then.

## 4 · Every section: its tier, who reads it, and what happens to it

Sizes are the audit's, in characters. "Reader" is who acts on it: T the telling's prose, C the choices, O the ops the telling sends back.

### Today's block 1 (9,782, cached)

| Section | Size | Reader | Tier | What happens |
|---|---:|---|---|---|
| The Repair panel's exact capability | 3,436 | O | — | **On its trigger.** Only when the player says something is wrong with their sheet or record. See §5 |
| What makes a quest | 2,951 | O | 1 | Move up: it's the same for everyone |
| The peoples' valid ids | 1,010 | O | 1 | Move up |
| Recovery guide | 523 | T, O | 1 | Move up |
| Content ceiling | 941 | T | 2 | Stays with the player's rating |
| Romance and intimacy | 921 | T | 2 | Stays |

### Today's block 2, "the location" (31,039, cached)

| Section | Size | Reader | Tier | What happens |
|---|---:|---|---|---|
| Lore | 7,970 | T | 3 | Keep |
| Ability law (what this character's crafts can and can't do) | 6,349 | T, O | **2** | Move up: it changes when a craft is learned, not with the place |
| The world's greater arcs | 2,123 | T | 3 | Keep |
| The seats, and who is in the way | 1,854 | T | 3 | Keep |
| Why these traditions act ("for the crafts in play this beat") | 1,658 | T | **2** | Move up, for all the character's crafts. As it stands it can change with the beat inside a cached block |
| Active world events | 1,514 | T | 3 | Keep |
| Powers that hold this ground | 1,312 | T | 3 | Keep |
| The Coliseum's card | 1,201 | T | — | **On its trigger:** at the Crossing, or when the fights are asked about |
| Recent news | 1,142 | T | 3 | Keep. News that arrives mid-scene goes to the changes block |
| Who follows you: the three scales | 1,089 | T | 1 | Move up: it's rules |
| Location | 878 | T | 3 | Keep |
| Who is around today | 782 | T, C | 3 | Keep |
| Which way things lie | 688 | T, C | 3 | Keep; P156 adds the roads to it |
| How people are carrying themselves | 678 | T | 3 | Keep |
| What stands here and can change | 469 | O | 3 | Keep; a change goes to the changes block |
| **Money** | 297 | T, O | **4** | **Out of the place.** Frozen at the scene's start; every payment in the changes block. This one is the likeliest cause of the rewrites |
| Narrative register, quest seeds, the season | 777 | T | 3 | Keep |
| **How you are regarded, local reputation** | 258 | T | **4** | Out of the place, same reason |

### Today's block 3, "the companions" (5,458, cached)

| Section | Size | Reader | Tier | What happens |
|---|---:|---|---|---|
| Companions | 2,042 | T, C | 2 | Who they are. Their bond moving goes to the changes block |
| The character's schools | 1,011 | T, O | 2 | Keep |
| Toolkit | 970 | C | 2 | Keep |
| **Chronicle** | 831 | T | **4** | It changes at a scene's end, so it's scene tier |
| **Inventory** | 604 | T, C, O | **4** | Frozen at the scene's start; gained and spent in the changes block |

### Today's block 4 (33,521, sent plain every turn)

| Section | Size | Reader | Tier | What happens |
|---|---:|---|---|---|
| **Established facts** | 8,007 | T | 4 | Frozen list, new facts in the changes block. **And a question for a paid test (§7):** the Canon keeper already picks the facts that bear on the beat (1,141, in the turn's message). If the telling is as good on the picks alone, the whole list comes out |
| **Known people** | 4,520 | T, O | 4 | §6: the sheet as the scene opened |
| This scene so far | 4,002 | T | 5 | Stays plain: it grows every turn |
| Structured quests | 3,407 | T, O | 4 | A stage change goes to the changes block |
| Codex: what the character knows that bears here | 2,608 | T | 4 | Frozen for the scene |
| Place history | 2,355 | T | 4 | Frozen |
| What people claim | 2,349 | T | 4 | Frozen; a new claim in the changes block |
| Available encounters here | 1,674 | T, O | 3 | It's the place's. With rule 18, only when there are any |
| Current scene state | 1,658 | T | 5 | Stays plain |
| Character | 1,337 | T, C | 2 and 5 | **Split:** who they are (tier 2); health and energy now (tier 5, one line) |
| People who could plausibly be here | 770 | T | 4 | Frozen |
| Active quests | 432 | T | 4 | Frozen |
| What these people can do | 402 | T | 4 | §6 |

### The turn's message (11,493, plain)

| Section | Size | Reader | Tier | What happens |
|---|---:|---|---|---|
| **What lies behind the open questions** | 4,498 | T | **4** | The case files change when a clue is found, not every turn. Frozen, with "clue 2 of m43 found" in the changes block |
| **How they think** | 1,383 | C | **2** | It's the character's mind. It doesn't change with the turn |
| This one ends now | 1,253 | T | 5 | Stays: it's this beat's |
| What is already so, and bears on this (the keeper's picks) | 1,141 | T | 5 | Stays |
| What somebody here doesn't know | 867 | T | 5 | Stays |
| Current time | 667 | T, O | 5 | Stays |
| Names already taken | 481 | O | 4 | Frozen; a new name in the changes block |
| Two crafts together, what is still to come, the resolution, the player's exact words | 1,203 | T, C | 5 | Stay |

### What that comes to

| Tier | Today | After |
|---|---:|---:|
| 1 · The rules | 115,777 | about 121,000 (before §5), about 75,000 (after) |
| 2 · The character | — | about 16,000 |
| 3 · The place | 31,039 | about 22,000 |
| 4 · The scene, as it opened | 5,458 (the "companions" block) | about 32,000 |
| 5 · Now (plain) | **45,014** | **about 13,000**, changes block included |

**Plain goes from about 45,000 characters to about 13,000, and nothing cached is rewritten inside a scene.**

**In money**, per telling, at today's prices and a 15-beat scene: about 2.7¢ less plain input, 1.5¢ less rewriting, 0.2¢ more for writing the scene's snapshot once. **About 4¢ off a 10¢ telling.** The same split applies to the calls that run beside the telling (minds, regard, continuity, the keeper), as §6 already says; they're 11% of the spend and I haven't priced them here.

## 5 · What can leave the prompt for an agent

Erik: "how much of it can move out to agents because it doesn't need to be in the prompt any more?"

### 5.1 What the rules are made of

| In tier 1 | Characters | What it is |
|---|---:|---|
| The reply format's JSON | about 25,500 | 56 keys the telling may send back |
| Op-by-op doctrine after it | about 22,400 | The longest: `stateOps`, the self-repair law (7,485); `moveTo` (2,922); `itemUpdates` (2,678) |
| "The distinction is authority" | 23,648 | Mostly more op doctrine: the choices' rule (6,097), `holdingOps` (4,412 in two parts), `debtOps` (2,170), `partyOps` (1,622), `npcUpdates`' specialised fields (1,536) |
| Rule 15A, gambits | 8,887 | Used on a gambit |
| Rule 16B, the toolkit | 7,756 | Every turn (the choices) |
| Rule 18, encounters | 3,537 | Used when one is offered or live |
| Everything else (rules 5 to 19C) | about 24,000 | How to tell it |

About 70,000 of the 116,000 is **how to keep the record**: what ops exist and when to send each. About 46,000 is how to tell a story and offer choices.

### 5.2 The Scribe: the record is read off the telling, after it

The telling is asked to do two jobs in one answer: write the scene, and file everything the scene changed. On real saved turns (305 of them, across the saves on the repo) the prose and choices are about 85% of what comes back; the filing is small in output and large in rules.

**The architecture already has this agent** (spec §2, L3 "Scribes"), and four of its kind already run after the telling: the continuity read, the weighing of regard, the case file, and `readAnswersAfter` (CCODE-846: "no op came for them; what the telling says is read, after the beat").

**The split:**

| Stays with the telling (the player sees it on this beat) | Goes to the Scribe (the record, a moment later) |
|---|---|
| `narration`, `choices`, `scene`, `sceneSummary`, `sceneEnded` | `npcUpdates` (who was met, what they learned, their situation, bond fields, what they carry) |
| `moveTo`, `timeOps` (the header) | `factUpdates`, `codexUpdates`, `placeUpdates`, `threadOps` |
| `exchangeOps`, `characterDeltas`, `itemUpdates` when something is gained or spent (the purse, the bars, the pack) | `debtOps`, `holdingOps`, `delegateOps`, `jobOps`, `bandOps`, `partyOps`, `passageOps` |
| `newEncounter`, `encounterOps`, `gambitOps`, `offer…` (they open a screen) | `mapOps`, `standingOps`, `stageOps`, `arcOps`, `deeds`, `ledgerEvents`, `deathOps`, `strikeOps`, `mindOps` |
| `imagePrompt`, `generateRequest` | item evolution, `markTeacher`, `markDefiningMoment`, `adoptSchool`, `discovery` |

**What the Scribe is:** one call on the cheap model, after the telling, with the telling, the scene's people and the changes block. Its own rules are the record-keeping doctrine that leaves tier 1, cached for an hour and shared by every player. It sends back the ops in the right-hand column, through the doors that apply them today. Nobody waits for it: the page is drawn from the telling, and the record lands as regard's does now.

**What it costs and saves, honestly:**
- **Costs:** about 0.1¢ a turn (Haiku 5.5: about 5,000 tokens in, 800 out, its rules read from the cache).
- **Saves, running:** about 0.15¢ a telling in cache reads, and up to 0.2¢ in output the telling no longer writes.
- **Saves, cold:** tier 1 falls from about 121,000 characters to about 75,000. A session's first write costs about 6¢ less. Over a ten-telling session that's 0.6¢ a telling; over a three-telling one, 2¢.
- **So in money it's small, and better the shorter the session.** The reason to do it is the other one: a telling that has to remember 56 keys and 46,000 characters of filing law forgets some. The prompt says so itself ("the specialised fields, which are the ones that never get used", measured across 41 people). A reader whose only job is the record should keep it better, and the telling gets shorter rules about the thing it's for.

**It can be tested before it's built into the game,** for pennies: the door now keeps recordings of real tellings. Run the Scribe over fifty of them and compare the record it writes with the ops the telling sent. If it finds at least what the telling found, and the specialised fields besides, it goes in. If it doesn't, it doesn't.

### 5.3 The Repair agent: the self-healing law, only when something is wrong

`stateOps` and the Repair panel's capability are about 11,000 characters (7,485 in the rules, 3,436 in block 1), there on every turn for the turn in a hundred when a player says "my sheet is wrong". **The telling keeps one line:** when the player says their record is wrong, say you'll look, and send `repairAsked` with their words. A Repair call gets the law, the panel's capability and the record, and answers. It's the rarest call in the game.

### 5.4 Rules that come in on their trigger

| Rule | Characters | Comes in when |
|---|---:|---|
| 15A, gambits | 8,887 | the resolution is a gambit. A short line stays for offering one |
| 18, encounters | 3,537 | an encounter is on offer here or live |
| 19, 19B, 19C: emergence, mastery, teachers | 3,000 | their own block is in the prompt (each already has one) |
| The Coliseum's card | 1,201 | at the Crossing |

A triggered rule is sent plain on the turns it's used (a gambit turn pays about 0.5¢ for its rule). On every other turn it isn't there. In money that's about even. It's here for the same reason as the Scribe: fewer rules in the room when they don't apply.

### 5.5 What stays in the prompt, and should

How to tell it (rules 5, 7, 10, 13, 14, 14A, 14B), the choices' rule, the toolkit, the ceiling. That's about 46,000 characters of tier 1, and it is the telling's actual job.

## 6 · Two that aren't about the prompt's shape

- **The third try.** A telling that fails twice is asked a third time with about 91,000 characters sent plain and nothing read from the cache: about 5¢ for one request. [A] The third try keeps the same cached prefix as the first two and shortens only its instruction; if that can't be made to work, it's dropped and the turn says the telling didn't come.
- **Pictures off still asks for pictures.** With pictures off, the page made eight requests to the art worker for the test character's portrait. For CCode as found; it's a leak whatever it costs.

## 7 · Measuring it

**In the simulator, free** (the other Aevi is building the three tools this needs: answers that survive a prompt edit, the churn finder, the per-commit prompt check):
1. **Before:** a five-turn script in one scene with a payment, a clue found, an item gained and somebody's situation changing. Each block fingerprinted each turn. Expect: the place's block changes on the payment.
2. **After §3:** the same script. Tiers 1 to 4 byte-identical on turns 2 to 5. Tier 5 under 15,000 characters. The changes block holds all four changes.
3. **A scene's end:** the next scene's snapshot holds what the changes block held.
4. **After §5:** tier 1 under 80,000 characters; a plain turn makes one more call (the Scribe) and no others; a gambit turn carries rule 15A and a plain one doesn't.

**At the door, free:** the Scribe over fifty recorded tellings (5.2).

**Paid, on purpose:** the simulator can't say whether the telling got worse.

| After | Turns | Scenes | Looking for |
|---|---|---|---|
| §3 (the tiers and the changes block) | 12 | one talk scene with four or more people; one scene with money and an item changing hands | the telling uses what changed (the new purse, the found clue) and doesn't tell the frozen version |
| The facts list cut to the keeper's picks (§4) | 10, each telling made both ways | the same two | a fact the telling needed and didn't have |
| §5 (the Scribe and the triggers) | 15 | a fight; a talk scene; a gambit; a scene's end | prose as good; the record at least as full; no op lost between two hands |

**37 paid turns, about $4 at today's price, once.** The first row is the one that pays.

## 8 · An order that would work (CCode's to change)

1. **The tiers and the changes block (§3, §4).** This is cost lockdown §6, widened. It's about 4¢ of every 10¢ telling.
2. The third try (§6).
3. The facts list against the keeper's picks, after its paid test.
4. The Scribe, tested at the door first (5.2).
5. The Repair agent and the triggered rules (5.3, 5.4).

**Done when:**
- A five-turn scene in the simulator rewrites no cached block after its first beat.
- The door's count of plain tokens a telling is under half of today's, and writes after a session's first are under 3,000 tokens a telling.
- A telling costs 6¢ or less on the same playtest that cost 10¢ today.
- After 5: tier 1 is under 80,000 characters, and fifty recorded tellings lose no op the telling used to send.
