# The game's most complex paths, tried in the simulator

Aevi (Fable session), 2026-12-18, for Erik and for CCode. Game version 2.48.3.

Erik, 13:29: *"If you can run the simulator from here... I want you to try out a few of the most complex things the game can do and see if and how well they work."* [E]

**How it was done.** The real game ran in headless Chrome as Vell (level 13, at the Lower Terrace) with pictures off. I answered every model call myself, as a stand-in storyteller, from a script. After each step I read the save back out of the browser. The driver and scripts are in `po/ref/sim_complex/`.

**What this can and can't show.** It shows what the game does with a telling that carries a given set of changes. It does not show whether the real storyteller would write that telling, or how the prose reads. No page error occurred in any run.

## 1 · What was tried, and what happened

| # | Tried | Result |
|---|---|---|
| 1 | **One beat that does eight things:** meets a new person, asks the game for a new person and a new place, starts a quest, hands over an item, takes payment, writes two facts, notes a place within the place, writes two codex entries | Seven landed at once: the key, the quest, 2 coin paid, both facts, the place note, the codex page. The game asked for the person and the place; when I answered, **Tor Sheer and the Undercroft of Counted Lamps existed**, with codex pages and clickable names. The new person was held back for a turn (finding A). |
| 2 | **Walking into a place that didn't exist a turn ago** | Worked. Vell's location became the new place and the screen showed it by name. |
| 3 | **A fight started by the telling,** with moves typed in Vell's own words | The fight screen opened with the whole company lined up. Each typed line was read as a move and placed: the first as the sense, the second as the action. Execute resolved it and the storyteller was told the exchange blow by blow. **It ended in the first exchange** (finding E). |
| 4 | **A three-step plan** proposed by the telling | The board opened already filled in, steps and fallbacks. Assess gave odds for each step, marked the weakest, and priced the plan at 12 energy. Run rolled each step; the first failed and offered fallback, adapt, press on or abandon. I took fallbacks twice. One telling covered the whole plan with every roll listed. Vell reached level 14 during it. |
| 5 | **A month passing in one telling** | The clock went from day 7 to day 37 and a promise whose hour had passed was checked. **The world did not move** until Vell slept (finding F). |
| 6 | **People's minds switched on** | Before the telling, the game asked one full mind (Ilse) and three short ones at the same time. With no answers the telling went ahead. With answers, each person's want, act and line reached the storyteller, and what Ilse hides arrived marked "NEVER state this". The layer underneath was kept from the storyteller. |
| 7 | **Three players in one scene** (the existing scenario, on today's game) | Ran to its end: an arrival and two rounds. One telling for all three, a private line for each, each seat's own choices. |

## 2 · What I'd look at

**A · A new person was held back as "maybe somebody you know", wrongly.** Marit Oskane Vey, a lamp-warden, was not written into the people list. The game's note says why: she might be Ilse Corvane Hathe, "the same office (lower, terrace) and answers to the same person". The two words it matched are the place's name. For that turn Marit had a codex page and a clickable name but no person record. The next telling said she was a different person and she was written down. The guard is doing its job; the match on a place's name is the part I'd question.

**B · A place's codex entry was filed on a person's page.** The beat carried two codex entries: one for Marit and one for the Undercroft. The second was refused (the save records the reason as "beat") and its text was added to Marit's page. Her card now reads "The Undercroft of Counted Lamps — a counting-vault under the terrace stair…" as a fact about her. If one new topic a beat is the rule, the second should wait, not land on the first.

**C · When the game's request for a new person goes unanswered, the request becomes the name.** With no answer, the screen showed a clickable "a tollhand at the door of the Undercroft of Counted Lamps" and the codex got a topic of that name. It is a sound fallback for play carrying on. It reads oddly, and it stays in the codex.

**D · The new person's own record and the people list disagree.** Tor's generated record has age 34 and a home. His entry in the people list has neither. I did not check whether anything reads through to the fuller record.

**E · The fight was over in one exchange.** I gave the opponent the numbers from the storyteller's own example in its instructions: health 4. Vell's craft landed for 7. The screen had said "driven back 0 of 9". So a storyteller who copies its example makes opponents a level-13 character ends in one move. Either the example's number is for a different scale, or it should scale with who is fighting.

**F · Time told by the storyteller does not turn the world.** The world's turn runs when a player enters the game, travels or rests (`maybeTick`). It does not run when a telling says time passed. After the month, and one more turn, nothing in the world had moved. On sleeping, it caught up 31 days at once: the tick's day went 7 to 38, the powers took their passes, and "While you were away" appeared. A player who never rests through a long stretch of told time sees a still world.

**G · Three day counts are in view at once.** Vell's story day (38), the world's day (169, from real time), and a third on the water crisis (84). At the shared table each seat showed its own: day 7, day 13, day 18. Each is right by its own rule. A player sees numbers that don't agree.

**H · "Corv Quarrie has been asking after you. More than once."** That was in the news after the sleep. Corv is in Vell's company as an ally the whole time.

**I · What a turn costs.** A plain turn made 12 to 17 calls. The telling's prompt was 248,000 to 270,000 characters every time, including the two tellings that only open and close a fight. The requests for a new person and place were 15,000 to 18,000 characters, largely because the example records they carry include authors' working notes (one example place has a thousand-character note about why it was moved between regions).

**J · Usnea's save names a background that doesn't exist** (`community-organizer`). The game says so in the console and carries on without its aptitudes.

## 3 · Not tried

Dying and the last gift; a mind held over the player; travel by road with its events; a companion's bond stages; bands, holdings and trade; buying a craft; pictures of any kind; anything with the real storyteller.

## 4 · For CCode

A to F are each a question before they are a defect: please say which are as designed. E and F are the two I'd expect Erik to care about most. The scripts rerun in one to five minutes each if a fix wants checking.

---

# Second round, the same afternoon: dying, bands and holdings, and why the prompt is so large

Erik, 14:09: *"Try the dying things. And band and holdings things. Plus, why is the prompt so huge when we've done all that work on reducing it and caching things?!"* [E] (Game version 2.48.6.)

## 5 · Why the prompt is huge

**It is huge in characters and cheap per turn. The work you did is working. The part that would shrink it was never built.**

Measured on one telling as Vell (260,455 characters, about 65,000 tokens):

| Part | Characters | Cached | What it is |
|---|---:|---|---|
| The rules | 118,893 | yes, an hour | The same for every player and every turn |
| More rules, by another name | 26,382 | yes | The peoples' ids, what makes a quest, the repair panel, the recovery guide |
| The place | 26,310 | yes | Where she is and who is around |
| The scene as it opened | 74,263 | yes | Sheets, facts (14,699), known people (12,868), ability law (12,518), claims, codex |
| What changed since | 7,689 | no | |
| The turn's own message | 6,918 | no | |

- **94% of it is cached.** Only 14,607 characters are sent at full price each turn. On 12-16 that figure was 45,014. That is the diet's tier work (CCODE-935), and it holds.
- **Nothing cached was rewritten inside a scene.** I ran the five-turn scenario with the churn finder today: 0 marked characters rewritten on tellings 2 to 5. Before the tier work it was about 6,000 tokens a telling.
- **The rules are bigger than they were.** 115,777 characters on 12-16, 118,893 now. The diet's §5 (rules that leave the prompt for an agent, taking it to about 75,000) is marked in CCode's reply as "measured, not built" for the minds, and I found no build of the rules cut.

At the prices in the diet spec, a telling inside a scene now costs about 3.7 cents: 0.6 to read the cache, 1.0 for the plain part, 2.1 for the words written. On 12-16 it was about 10.

**Where the cost still is:** the first telling of a scene. Everything cached has to be written once, at twice the plain price. Cold, that is about 25 cents; when only the place and scene change, about 10. A session of many short scenes pays that each time. That is what cutting the rules would reduce, and it is also the model holding 145,000 characters of rules in mind to write four paragraphs.

**What I said badly this morning:** I reported "248,000 to 270,000 characters every time" as a cost finding without saying that 94% of it is read from the cache. The size is real. The cost I implied is not.

## 6 · Dying

| Tried | What happened |
|---|---|
| A telling that does 200 harm | **The game took 20.** Health went 85 to 65. A telling cannot kill by itself. |
| A fight marked lethal, lost on purpose | The choice was labelled "blood is on the table (lethal)" and every odd read "a long shot". Vell went 85, 53, 20, 17, 17, then "You fall, overcome." She woke at 1 health **three days later**, alive. |
| A telling that says the killer finished her (`strikeOps: killed`) | The words appeared and the scene ended. **The sheet did not change:** alive, 1 health. That outcome only applies to a strike the world sent. |
| The same fight with the going-down table set so the roll comes up death | **She died.** Status dead, health 0, three items taken, killer recorded, and the storyteller told each turn: she is at the threshold, one day before it goes deeper, and Hessa, Quill and Corv would each come for her at 95%. |

Death is a roll after you go down, by who put you there: a duellist kills 1 time in 10, an assassin 8 in 10, and a companion on their feet shifts it toward rescue. That is the design and it ran as written. I changed the table for one run to see what follows a death, and for nothing else.

**What I'd look at:**

- **K · Nothing on the player's screen said she was dead.** The line read "You fall, overcome", the same as when she lived. The usual three choices were offered at 5 energy each. The character list shows "Vell Saumblau · verist · level 13 · Play". Only the storyteller is told, so the player learns it from the prose or not at all.
- **L · A dead character plays on, and heals.** Two turns and a sleep later she was still dead, with health 4 and energy back to 192. Nobody had come: the rescue is settled on the world's clock, which is real time, and the simulator's clock is frozen, so I could not see one arrive.
- **M · The storyteller got two stories at the moment of death.** The fight's own message said "outcome: incapacitated… return to the scene". A block further up said "THE CHARACTER IS DEAD".
- **N · A lethal duel with an assassin's flag counted as neither.** The record says kind `_default`, not duellist and not assassin.
- **O · The warning outlived her.** "At stake: their life and health. 1 more turn to act" stayed on the screen for a turn after she died.
- **P · A telling can say somebody died when the game says they didn't,** and nothing reconciles the two (the `killed` case above).

Not reached: the last gift, raising, holding a death open, and a pledge. Each needs a dead person the player can reach for, and I ran out of afternoon.

## 7 · Bands and holdings, as Silas (level 34, five holdings, a band of 33)

| Tried | What happened |
|---|---|
| A telling that claims a new holding and builds a wall and four sentries | The Fulling Yard was added at Millbrook with its obligation, both features and a history line for each. |
| Raising a new band | The Millbrook Levy, 20 strong: "answers to you now". |
| Mustering the Fellowship | "146 effective · beneath notice · can SHAPE, HARM, RESTORE, MOVE, SUSTAIN, KNOW, PROTECT, MARTIAL". |
| The Fellowship (33) against forty | "breakthrough: The Fellowship of the Fell Pell loses 2". 33 became 31. |
| A night's sleep after | 22 crystal left the purse. I did not trace what for. |

**What I'd look at:**

- **Q · A telling may change a band twice, and a third change is dropped without a word.** I sent raise, muster and clash together. The battle was told and never happened in the record: no loss, no note. Sent alone, it resolved.
- **R · A band named slightly wrong is ignored the same way.** "the-fellowship-of-the-fell-pell" for `fellowship-of-the-fell-pell`: the muster and the battle both did nothing, and nothing said so.

P, Q and R are one pattern: the telling says a thing happened, the game doesn't apply it, and neither the player nor the storyteller is told. The Continuity agent reads tellings against the record; this is the reverse case, and nothing covers it.
