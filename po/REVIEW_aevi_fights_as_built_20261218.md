# What a fight does today

Aevi, 2026-12-18, 20:25 to 21:00. The anchor Erik asked for at 20:19 before any more is tried: "This artifact would need to be anchored by how the game works, then intentionally try new things out."

**How this was made.** By running the game's own fight path and reading the code it runs, in that order: `tests/lib/realgame.mjs` (the harness that drives the same functions the app drives), `scripts/silas_battle.mjs`, `engine/battle_turn.js` `playTurn` whole, `engine/group.js` whole, the dials in `content/packs/core/rules/skill_battle_system.json`, and the heads of `targeting.js`, `sense.js`, `intercept.js`. **Not yet read whole:** `skill_battle.js` (2,206 lines), `melee.js` (1,530), `encounters.js`, `combatants.js`. Anything below about those is from their notes and the dials, and is marked.

## 0 · The rule I broke

`docs/HOW_IT_WORKS.md`, Rule 4, Erik 2026-09-05: **"A harness drives the production path, never a simpler fight beside it."** "I want our test harnesses to simulate the real game as much as possible so we can get it right." Two real defects once lived in exactly that gap. `po/ref/fronts_fight/` is a simpler fight beside it. That is why it lost so much, and it is why its numbers mean nothing about the game.

## 1 · One turn, as the game plays it

A turn is three steps (CCODE-45): **sense, action, bonus.**

1. **Sense.** Optional. You declare a reading craft, or you do not look. It is a contest: your read against what resists being read, which is their concealing craft if they have one and otherwise their sharpest attribute. The result is a tier, 0 to 3.
   - Tier 0: you fight by feel and see only the aftermath. Tier 1: their intent, the craft's name, whether they are looking at you. Tier 2: a band on their roll, and **who they are going for by name**. Tier 3: nearly everything, and **why** they chose that target, "which is what makes baiting possible".
   - A decisive read earns you a **bonus action**. So does obscuring successfully against their active read.
   - **They read you whether or not you look** (Erik, 09-11). If their read earns it, they get a bonus action.
   - A good read also buys a named bonus on your action roll.
2. **Action.** You declare one craft at an intensity (conserve, standard, surge). They declare theirs: the engine picks it, never the storyteller, by what matches best against the last thing it saw you do. Both roll. The function matchup decides edges: knowing sees through deceiving, breaking beats shields and bindings, and so on. Only the winner of the exchange deals harm, and only with a harming verb.
   - You may **weave** a second craft in (CCODE-37, "this is where braids really shine"): it adds a named bonus, its lasting effect lands too, it costs both energies, and it records the pair toward a braid.
   - A move that lands **leaves something standing** for a few rounds (a guard up, an insight held), shown as a named line in the next roll.
3. **Bonus.** Yours if you earned it, then theirs if they did.

## 2 · What moves, and how it ends

There are already three tracks, each with its own ending:

| Track | What it is | How it ends a fight |
|---|---|---|
| **Health** | injury | at zero they are finished; whether that reads as fell or yielded is the encounter's call (`yieldAt`). At a lethal rung, a landed hit offers a kill, settled by a death save |
| **Pressure** | position, being driven back | a break, at a threshold set by level, which eases the longer the fight runs (Erik, 09-11) |
| **Energy** | what you have left | a side at zero forfeits, even if ahead |

**Momentum is not an ending** (CCODE-38, Erik: "momentum should be a MODIFIER mechanic, not the primary exit encounter metric"). Whoever is ahead carries a roll bonus.

Each **kind** of encounter (fight, chase, hazard, puzzle, standoff) has its own words and its own cost per pressure tick: "a chase takes wind, not blood; a standoff takes composure". A fight fled becomes a chase; a chase failed becomes a fight.

When you go down, the incapacitation table decides by who put you there.

## 3 · More than one of you

- **A foe picks who to go for** (`targeting.js`): by threat dealt, the weakest, the healer, or mindlessly. The better policies need the foe to have read your side well enough. Your people can be hidden from it.
- **You only know who if you looked.** From the Silas run: "hiding kept Silas safe and cost him the sight of the blow going somewhere else."
- **Standing in front of someone** exists (`intercept.js`, `canInterveneFor`). The honest gap its own runner names: the only intercept craft today eats *conditions*; "the craft that takes a cut for someone is unwritten, and the engine is ready for it."
- **A group is a set of capabilities, not a pool of hit points** (`group.js`, Erik's design). Losing the only healer is a cliff; losing one of six spears is a slope. `loadBearing` names the one whose loss costs most.
- **Cohesion** is how much of what a group has it can bring. Attrition thins it; a leader down cuts it sharply; **officers raise it, above 1.0**, by tier; a fallen commander halves it and caps it at 0.8. The fight multiplies the group's contribution by it.
- **The order of battle** picks each ally's act by stance (cautious, balanced, aggressive).
- **Sizes** (from `melee.js`'s notes, not read whole): duel, skirmish, melee, legion; bands with contingents and conditions; captains and commanders who lift their people's strength by level; a plan a delegate drafts.

## 4 · Two real fights, run today

**Silas and his company against a reaver** (`node scripts/silas_battle.mjs`, three rounds, every name from the save). Round 1 he reads with Deathsense at tier 2: "IT IS GOING FOR SILAS"; his own braid lands for 5. Round 2 he hides instead of looking, beats its read, earns a bonus action, and does not see where the blow goes. Round 3 he reads again: it is going for Marrow; Veth steps in front, and the cut lands on Marrow anyway, because that guard catches conditions. Note that runner predates Rule 4 and calls the round function directly.

Also from that file, Erik correcting CCode: "just because silas isn't physical doesn't mean he doesn't fight... he's lethal." His killing goes through mental and practical. **I made the same mistake about Vell** when I called her "no fighter". Her Weight of Truth is a breaking craft on mental.

**Vell against Hollin Marsk**, through the real path, 300 times with the harness's stand-in hand:

| | |
|---|---|
| Vell wins | 300 of 300 |
| Turns | 3.6 |
| Health she loses | 3 of 85 |
| Energy she spends | 18 |
| What she does | Weight of Truth 1,042 times, anything else 33 times |
| Reads she takes | 1.2 a fight |
| Bonus actions | hers 0.4, his 2.0 a fight |

What that says, and what it does not: this fight is one craft pressed until he falls, and nothing is ever at risk. But the stand-in hand only knows how to press its sharpest harm, and Hollin is a nobody (threat 14, health 60) against a level-13. It does not show the fight is shallow for a player who uses the sense step, weaves, and faces something her size.

**One thing to check, for CCode.** Hollin's record has no tradition, no background and no crafts. The game built him a kit of Ascent, Bark and Briar, Afterimage and Advance. A thin man in a grey coat sent to fetch a parcel fights with bark and briar. Is that the intended fallback for a person with nothing on their sheet?

## 5 · So what was the fronts idea actually adding?

Almost everything Erik asked for after playing my sketch was already in the game: contested reads in tiers, the foe choosing a target and you knowing only if you looked, standing in front of someone, the captain holding a line, allies acting by stance. And the game already has three tracks with three endings, which is most of what I meant by "fronts".

What is left that the game may not have, each to be checked against the code before it is claimed:

1. **Something to fight over that is not a body.** The night book, the ford. Today every track is about the two sides themselves.
2. **An ending the other side chooses.** He runs, he yields because his nerve went, they break. `yieldAt` exists on health; I have not found a will that speech can move in a fight. In the Vell run her truth-telling is simply harm.
3. **The player calling one ally's act**, where today stance chooses for all of them.
4. **Pairs offered on the card**, with the count toward the braid shown. Weaving exists; whether the panel offers it this way I have not looked.
5. **A fight over in three to five decisions.** The Vell fight already is. Whether a hard one is, I have not measured.

## 6 · Next

1. Finish the reading: `skill_battle.js` and `melee.js` whole.
2. Rebuild the page on the game's own modules through `playTurn`, so that with nothing switched on it is the game. Check each of the five above against the code first, and drop any the game already does.
3. Then one switch at a time, each measured against the unswitched game with the same harness.

## 7 · Second sitting (Erik, 20:41), with corrections

**A correction to §3 and §4.** I repeated the Silas runner's line that "the craft that takes a cut for someone is unwritten". Erik: "there are skills that take blows for others - you have to read them more fully." He is right; that runner's note is stale. From the catalogue, crafts that author `interceptDamage`:

| Craft | People | Tier | Takes |
|---|---|---|---|
| Step Between | Stillhold | 2 | blows and conditions |
| In the Way | Marchers | 3 | blows |
| Shieldwork | Marchers | 3 | blows |
| Guardian Angel | Seraphic | 4 | blows, from anywhere |
| Shared Weight | Threnodists | 1 | conditions only |

He suggested asking the craft agent. I cannot call a model job from this session, so I read the catalogue itself. Neither Vell nor Silas holds one of the five.

**Cooldowns.** There is none in a fight today (`charges.json` is about banking upkeep, and `cooled` in a round is the soothe effect). What the game does have against repeating: the foe picks what matches best against the last thing it saw you do.

**The opponents are not easy. The written ones are small.** Through the real path, harness hand, one written foe (Vess, hook-pole raider) set to several strengths, 100 fights each:

| Foe's threat ÷ your power | The game's word | Vell (13) wins | health lost of 85 | turns | Silas (34) wins | health lost of 206 | turns |
|---|---|---|---|---|---|---|---|
| 0.6 | beneath you | 100 | 18 | 10 | 98 | 111 | 16 |
| 0.8 | beneath you | 81 | 55 | 12 | 72 | 164 | 17 |
| 1.0 | a real fight | 59 | 67 | 12 | 42 | 186 | 20 |
| 1.25 | a real fight | 17 | 82 | 10 | 16 | 201 | 20 |
| 1.75 | far above you | 1 | 84 | 8 | 0 | 205 | 19 |

And every written duel as written (threat 26 to 45; Vell's power is 73, Silas's 133): both win 40 of 40 against all fifteen, Vell losing 0 to 19 health.

Three things this says:
1. A foe your own size is a coin toss that takes nearly all your health and 12 to 20 turns. The game is not soft.
2. The fifteen written duels are all beneath a level 13. Whether they are meant to be sized to the player when offered, I have not checked.
3. The word and the result disagree at two rows: at 0.8 the card says "beneath you" and Vell goes down 1 time in 5; at 1.25 it says "a real fight" and she loses 5 in 6. This is with the harness's simple hand, which a player should beat. For CCode.

**The bench.** `po/ref/fight_real/`: a page that plays the game's own `playTurn` with the game's content and the two saves. 120 fights on its trimmed data match the whole data move for move. Health, energy and their health go **down** as they are lost. Two switches, labelled as not in the game: a hand dealt each round (two reads, five actions, different every round) and a craft sitting out the round after it is used. Not in it yet: your people.

## 8 · Third sitting (Erik, 21:08): what a read is worth, and what a matchup is worth

[E] "some of my successful reads are still giving me -12 or -6 on my action... shouldn't success give me a bonus? and the thing that seems to be missing here is the matchup of movement or action to their action. a shield would more likely win against a strike, a move would get me out of range, etc... none of what the things do are taken into account. plus it's not showing the rolls... still, it's a pretty good way to test things. I kind of like the dealt cards... perhaps we can make an encounter system out of it."

**The read.** The page worded it wrongly; the game's rule is this (`skill_battle.js`, the sense phase):
- Your part = (how far your roll beat your chance, minus their guardedness) × 0.3, capped at 12, and never below 0 against a foe who is not actively hiding (Erik 09-11: "I don't want sensing to be a loss on average").
- **They read you in the same step**, whether you look or not, and their part is worked out the same way.
- What reaches your action is yours minus theirs. The game's own label for a negative is "they read you first".

So a read that only just succeeds against guardedness 18 is worth 0, and if their read of you was worth 8 or 12, the line says −8 or −12. That minus is theirs, not a cost of your reading; not looking would have left it the same or worse. The page now shows the two parts and the net. **A question for Erik, not answered here:** should a plain success always be worth something, so the word and the number agree?

**The matchup.** It is in the game and it is small. `functionMatchup.edges` is a table of one function against another, added straight to the chance out of 100. Its own note: "Range ~-3..+4". Against an attribute worth 60 and a rank worth 5 to 30, a matchup is 1 to 3 points. And two of Erik's examples:
- **Shield against strike: no entry.** A defensive function only caps the attacker's edge at 0 to 3; it gains none of its own. (What a guard does do is leave a standing effect and soak harm.)
- **Move against strike:** +1 for the mover, −2 for the striker, so 3 points.

So he is right that what the things do barely decides an exchange. I wrote that table (SNG-254, 08-01) and its relationships are the design; its size is a dial.

**On the bench now:** every roll with its parts for both sides; each card shows its edge against each function the foe has; a dial for what a matchup is worth (as the game has it, ×3, ×5) and a switch giving shield and ward an edge on a strike. Both change only the page's copy of the dials. Not measured yet: what ×3 or ×5 does to win rates. The harness's hand does not choose by matchup, so it cannot answer that; a hand that does is needed first.

[E] likes the dealt hand and sees an encounter system in it. Noted as the direction; nothing is specified.

## 9 · Fourth sitting (Erik, 21:24): "this math is wrong"

[E] "this math is wrong. I should have +9 from my success and more from their failure... Also, i'm supposed to get information I can use to counter them... that information should show up on the cards as counters if known. plus i should have gotten a bonus action... no point in my continuing with faulty math."

His read: rolled 46 against 75, success by 29, against guardedness 27. The page showed +1, no bonus action. Their read of him failed by 18 and gave him nothing.

**The page is reporting the game's own numbers.** The sum is in `skill_battle.js`, the sense phase, and the dials in `skill_battle_system.json`:

| | The game today | What Erik expects |
|---|---|---|
| What his read is worth | (29 − 27) × 0.3 = **+1**. Their "natural guardedness" is 3 × their sharpest attribute, and it comes off his margin | 29 × 0.3 = **+9** |
| Bonus action | A crit, or a read that is decisive: 25 or more **after** guardedness. His was 2 | Success by 29 is past 25: **yes** |
| Their failed read of him | Floored at 0 for them, so **nothing** for him | **more** for him |

Each row traces to a ruling: guardedness to SNG-248 and CCODE-51 ("a Read/Sense should NOT depend on out-sensing them. It should depend on your sense skill and all modifiers vs their relevant attribute/conceal skill"); the floor to 09-11 ("I don't want sensing to be a loss on average"); the bonus to 08-26 and 09-11. So nothing is miscomputed. But the word and the worth are judged on different things: **"success" is your roll against your own chance; the worth and "decisive" are that margin after their guardedness.** A reader sees "success by 29" and is paid for 2. That is what looks like wrong math, and I think he is right that it is wrong as a rule.

It also grows with level. Guardedness is 3 × the sharpest attribute: 18 for the foe sized to Vell, 27 for the one sized to Silas.

**Measured**, 150 fights each through `playTurn`, a foe the character's own size, the same simple hand throughout:

| | Never reads | Reads every turn with a free read | Reads every turn with his best read (7 energy) |
|---|---|---|---|
| Silas wins | 33 | 26 | 7 |
| Turns | 22 | 18 | 15 |

For Vell, reading every turn and never reading both win 45. Across Silas's reads as the game has it: a plain success is worth 4.5 on average; the net after their read of him is above zero 29% of the time, zero 28%, below 42%, averaging −1.2. The gap between 33 and 26 is inside the noise at this count; the 7 is not. Energy is what runs out in a fight this long, and a read that costs 7 a turn loses it. So against a foe his size, reading does not pay for Silas, which is not what the 09-11 note intended ("It makes skipping the read never right"). One hand, one foe; it wants CCode's own harness before anyone leans on it.

**On the bench now:** the read box prints the sum with its numbers. A switch, off by default and labelled as not the game, sets the guardedness weight to 0 for both sides: his example then pays +9 and earns the bonus action. Nothing on the bench gives him anything for their failed read; that needs a rule, not a dial.

**Not done:** what a read reveals (their craft, who they are going for) is not shown on the cards as counters. The game has it (`senseVisibility`, `revealTarget`); I have not wired it.

**Also from his third example.** The foe sized to Silas (threat 133, his power) is built at level 67 with attributes of 9 and rank-6 crafts: chance 112 against Silas's 76 with a rank-1 Radiant Lance. That is `opponentSheetSynthesis` turning threat into rank. Whether "power" and "threat" should meet there is a question for CCode.

## 10 · Concealing in the sense step, and what a read tells you (Erik, 21:28)

[E] "you're supposed to be able to choose to conceal during the read step too.. it's a choice, read or conceal. look it up."

Looked up. He is right, and the bench was missing it. The sense step is a choice of three (SNG-500 §4, CCODE-211, SNG-517, CCODE-78):

| You spend the step | What it does |
|---|---|
| **Reading** | The contest in §9. Earns a tier of knowledge and a bonus on your action |
| **Concealing** | Only a craft its author tagged `obscure` (16 in the catalogue). You do not look, so you learn nothing. Their read is opposed by the roll you made, never less than your passive guardedness, and **a tie is yours**. Beat their read cleanly and **you** earn the bonus action. Their beaten read comes off them and onto your action |
| **Guarding early** | A ward, shield or resist. You do not look. The guard is standing before your action and for the round after |

Silas holds two obscure crafts, Afterimage and Soul Stare. Vell holds none. Tried through the real turn: Silas concealing with Afterimage against the foe his size earned the bonus action 53 times in 100, and their read of him came to nothing 105 times in 200. So this is also where "more from their failure" lives: in one run their failed read against his concealment was worth +9 to his action.

**A question for CCode.** The app's panel builds the sense step's list from `senseFunctions` and `guardFunctions` only (`app.js`, near line 32880). Afterimage's rows are conceal, deceive and move, so as far as I can see the panel never offers it in that step, and the choice Erik describes is reachable only by typing. Have I misread it?

**What a read tells you.** Also in the game and missing from the bench until now. From the action step, at tier 1 the panel names what they are set to do next; at tier 2 it names the craft and how hard, and which of your crafts answers it best, scored on the matchup table. It can do this honestly because the foe's choice is the engine's and is fixed by the state. Checked: the move shown matched the move they then made 791 times in 791.

**On the bench now:** the sense hand deals reads, one concealment if you hold one, and one early guard. After a read, a box says what they are set to do next, and each card shows its edge against that move and which one answers it best.

**This is the piece that makes the matchup weight matter** (§8). You are told their next move and which card answers it, and the answer is worth 1 to 3 points in 100.

## 11 · Erik's idea for the sense step: a shared pool (21:41)

[E] "idea. there is a bonus pool available that give you bonus (or penalty) to your action roll. If you both read and succeed you both get some of the bonus (apportioned by percent compared - same success margin is 50/50 split) - plus you get certain information depending on how much margin you have. If you both conceal it's the same but reversed (penalty). The interesting part is when you do opposite things. if you succeed a reveal/sense and their conceal fails, you don't get any of the penalty half and you get all the benefits if you both success the margins determine the net benefit/penalty, and any information. if you conceal and they do nothing it gives them penalty and removes basic information they need (nullifying certain actions). you get it? i didnt' go into every case."

**As I understand it [A].** Each side spends the step reading, concealing, or on neither. Each rolls. There is one pool of fixed size. Reading claims it as a bonus for yourself; concealing turns it into a penalty on the other side. Shares go by success margin. What you learn goes by your own margin.

| You | They | Result | Whose |
|---|---|---|---|
| read, succeed | read, succeed | each takes a share of the bonus by margin; equal margins, half each. Each learns by their own margin | [E] |
| read, succeed | read, fail | you take all of it | [A] |
| conceal, succeed | conceal, succeed | the same, as a penalty: each lays a share on the other by margin. Nobody learns anything | [E] shape, [A] reading |
| read, succeed | conceal, fail | you take the whole bonus, none of the penalty, and everything there is to learn | [E] |
| read, succeed | conceal, succeed | the margins settle it: ahead, you keep a net bonus and learn a little; behind, you carry a net penalty and learn nothing | [E] |
| read, fail | conceal, succeed | you take the whole penalty and learn nothing | [A] |
| conceal, succeed | neither | they take the penalty and lose the basics they need, which shuts off some of what they could do | [E] |
| read, succeed | neither | you take all the bonus and learn by your margin | [A] |
| either fails | either fails | nothing moves | [A] |

**What it changes from today.** Passive guardedness goes: nothing comes off a read unless the other side is actively concealing. Their failure becomes your gain. Concealing stops being a rare specialist move and becomes the direct answer to a read. And the foe doing nothing in the step is punishable.

**Not settled:** the pool's size (today's cap on a read is 12); the margins at which information comes (today: tier 1 on a partial, 2 on a success, 3 at 25 or more); whether a bonus action still exists and what earns it; which actions "the basics they need" shuts off.

**Can the bench try it?** Yes. The game hands the action step one signed number from the sense step, and the bench can replace that number with the pool's. One limit: with one signed number, "we each got 5" arrives as 0, which is the same for who wins the exchange but not for how well each roll lands.

## 12 · The pool, cleaned up by rule (Erik, 21:56). This replaces §11's table.

[E] "let's clean up the table by rules. on opposed margin comparison cases, it should only be about the bonus/penalty amount. on same action success margin comparisons as you have it. opposite you read and success they fail, you get all the bonus AND they suffer the penalty (you see them when they think they concealed). Both concealed gives margin based penalty AND incremental info loss/skill blocks. you read success but they fail the read, you get all the bonus and the extra knowledge per your margin. any time you succeed and they fail you get a bonus action... this applies both ways. so a sure way to not give up a bonus is to not read or conceal. the opposites of these cases are true too, the rules aren't different for the enemy. i agree with your instinct on which skills shut off - we'll ahve to specify that in detail because tehre's lots of types of concealment and commands limit actions too."

**The rules.**

1. **One rule for both sides.** Every line below holds with "you" and "they" swapped.
2. **The step is a choice: read, conceal, or neither.** Whoever reads or conceals rolls.
3. **There is one pool.** A read claims it as a bonus on your own action. A concealment turns it into a penalty on the other side's action.
4. **Same choice, both succeed: split by margin.** Equal margins, half each.
   - Both read: each takes their share of the bonus, and each learns by their own margin.
   - Both conceal: each lays their share of the penalty on the other, and each loses information and has skills shut off, in steps, by the other's margin.
5. **Opposite choices, both succeed: the margins set the amount, and only the amount.** The reader ahead keeps a net bonus; the concealer ahead leaves a net penalty.
6. **One succeeds and the other fails: the one who succeeded takes everything and earns a bonus action.**
   - Read beats a failed read: all the bonus, and what you learn goes by your margin.
   - Read beats a failed concealment: all the bonus, **and** they carry the penalty too. "You see them when they think they concealed."
   - Concealment beats a failed read: they carry the whole penalty and learn nothing.
   - Concealment beats a failed concealment: they carry the whole penalty and the information loss and skill blocks.
7. **Doing neither cannot fail,** so it never hands the other side a bonus action. It still leaves them free to succeed alone: their read takes the whole bonus and learns by its margin; their concealment lays the whole penalty and shuts off what needs the basics.
8. **Both fail: nothing moves.** [A], unstated.

**As a table** (your choice down, theirs across; "S" succeeded, "F" failed):

| | They read S | They read F | They conceal S | They conceal F | They do neither |
|---|---|---|---|---|---|
| **You read S** | bonus split by margin; each learns by own margin | all the bonus; you learn by margin; **bonus action** | amount by margins, nothing else | all the bonus **and** they carry the penalty; **bonus action** | all the bonus; you learn by margin |
| **You conceal S** | amount by margins, nothing else | they carry the whole penalty, learn nothing; **bonus action** | penalty split by margin; both lose information and skills in steps | they carry the whole penalty and the losses; **bonus action** | they carry the penalty and lose what needs the basics |
| **You do neither** | they take the whole bonus and learn by margin | nothing | you carry the penalty and lose what needs the basics | nothing | nothing |

(The rows for your own failure are the mirror of the columns for theirs.)

**What shuts off [E agrees with the instinct, detail owed]:** what has to be aimed at the hidden one. To be specified craft by craft, "because there's lots of types of concealment and commands limit actions too."

**Still open [A]:** (a) under rule 5, whether a reader who is ahead learns anything, or a successful concealment always hides; (b) the pool's size; (c) the margins at which information comes and at which skills shut off; (d) whether a decisive margin still earns a bonus action on its own, now that rule 6 gives one.

**Rule 5 settled (Erik, 22:12).** [E] "No. They basically cancel eachother's information out and just give the small penalty or bonus (depending on who has the greater margin)." So when a read and a concealment both succeed: the reader learns nothing, the concealer shuts nothing off, and all that is left is a small bonus or penalty, by whose margin is greater. Open point (a) in §12 is closed.

## 13 · The pool's size, and the pool on the bench (Erik, 22:16)

[E] "Pick a pool size that makes sense... i want the bounding case to be opposite action fail vs succeed. That has to really shift the odds in favor of the successful side. I dont know that 12 and 12 is enough. All bonus when the sensor succeeds and concealer fails. All penalty when conceal succeeds and read fails. yes decisive action can win a bonus action on its own. For both sides... but perhaps only on a crit. I want doing nothing to be attractive."

**Rulings taken from that:** a crit earns a bonus action on its own, for either side (open point (d) of §12, closed). The bounding case is opposite choices, one succeeding and one failing.

**The size: 20 [A], from measurement.** One action through the real `playTurn`, a foe the character's own size, 1,500 tries each, with the sense step handing over a fixed amount. In the bounding case you carry +pool and they carry −pool:

| Bonus to you and the same penalty to them | Vell wins the exchange | harm she deals : takes | Silas wins the exchange | harm he deals : takes |
|---|---|---|---|---|
| nothing | 43 | 4.7 : 10.0 | 18 | 3.6 : 26.7 |
| 12 and 12 | 66 | 7.6 : 5.7 | 38 | 7.6 : 19.7 |
| **20 and 20** | **77** | **9.3 : 3.7** | **53** | **10.9 : 14.5** |
| 30 and 30 | 90 | 11.5 : 1.6 | 70 | 14.8 : 9.1 |

And the same the other way: at 20 against her, Vell wins 14 in 100; at 30, 5.

At 12 an even exchange goes to two in three: a help, short of what he asked. At 30 one roll in the sense step has all but decided the exchange. At 20 an even exchange becomes three in four and the harm ratio turns over, and Silas against a foe who beats him four times in five comes up to even. That is "really shifts the odds" without the sense step being the fight.

**Is doing nothing attractive at 20?** What each choice risks, from the rules:

| You | The worst that can follow | 
|---|---|
| Do neither | They succeed alone: 20 one way, no bonus action for them. Costs no energy |
| Read, and fail against their read | 20 one way, and they earn a bonus action |
| Read or conceal, and fail against the opposite | 20 and 20, and they earn a bonus action |

So doing neither caps the loss at half the bounding case, never hands over a bonus action, and is free. It is the right choice when your chance at the read is poor or your energy is short, which is what Silas's 33 against 26 and 7 in §9 was already saying. Whether it is attractive enough against a foe who reads every turn is for play to show.

**On the bench:** a switch, "The shared pool", at 20. It replaces what the sense step hands the action step with the pool's result, and the bonus actions with rule 6 and the crit. "Do not look" becomes the third choice and rolls nothing. Not in it: skills shutting off, and information lost when both conceal. One limit stated on the page: the game carries one number between the steps, so "+20 to you, nothing to them" reaches the rolls as +10 and −10, the same gap.

## 14 · A third choice in the sense step: press (Erik, 22:37)

[E] "maybe we should make the third option something that gives a guaranteed small bonus (+5?) and a larger potential to seize the initiative (+10? on a success) and a bonus surprise action on a crit? thoughts? this could nicely complicate our matrix but also allow for the more headstrong aggressive style, and feinting."

**My view [A]: yes, with two conditions.**

For it:
- It gives the step to characters who have no reading or concealing craft. A Marcher should not have to choose between a weak read and standing still.
- It keeps his 21:56 principle: pressing cannot "fail" in rule 6's sense, so it never hands over a bonus action.
- The sizes are right against a pool of 20. From §13's table one point of gap is worth about one exchange in a hundred, so +5 is a nudge and +10 is real without rivalling a won read.

Conditions:
1. **It must not defend.** A presser has committed, so their successful read takes the whole pool and learns everything, and their successful concealment lands its whole penalty. Otherwise a free guaranteed bonus is simply better than doing nothing and nobody stands still again.
2. **It should cost what the game already charges for showing your hand.** It is rolled with the craft you mean to use, costs that craft's energy, and the foe has then seen what you do, which its choice of answer already reads (`seenTendency`).

Rough worth against a foe who reads and succeeds three times in four: pressing comes out about 7 behind, doing nothing about 15 behind, reading back about level. So press sits where he wants it: better than standing still, worse than a good read, and the natural choice for someone with no read to make.

**Feinting [A], as a second step if he wants it:** a press made with a deceiving craft that succeeds makes their successful read learn the wrong thing: it shows them a next move you are not going to make. That gives a real triangle (a read beats a concealment that fails; a concealment beats a press; a feint spoils a read) and uses the foe's own preview against it.

Not on the bench yet.

## 15 · Press on the bench; being driven back when nobody attacked (Erik, 22:43 and 22:45)

[E] 22:43: "in the case where i warded and they resisted, and had a greater margin, i shouldn't get driven back. I like this paper, rock, scissors triangle. a successful press should reduce the bonus of a read (time is cut down) or penalty by 50%? let's try it in the test page."

[E] 22:45: "i want this same kind of thinking to apply to the actions as well... so ask me questions on how we do that - we'll need to take into account the multiple tags and types of action a skill can have."

**Press, as built on the bench** (under the pool switch only):
- Rolled with a craft you could act with (a strike, break, move or deceive), at that craft's own chance, worked out by the game's code on a copy so nothing else is disturbed. It costs that craft's energy, and the foe has then seen what you do.
- Always +5 on your action; +10 in place of that if it lands [A's reading; Erik has not said "in place of" or "on top of"]; a crit earns a surprise bonus action.
- It does not defend: their read or concealment still lands. **If your press landed, theirs is halved** [E].
- The foe never presses on the bench; the game chooses its sense act and has no such choice.

**Driven back when nobody attacked: a finding for CCode.** In `skill_battle.js` a side is driven back when momentum fills the meter or one exchange is won by a crushing margin. Neither test looks at what was declared. So a ward against a resist moves momentum by the gap in margins like any other exchange and can drive the loser back, costing health. Erik: it should not. The bench cannot switch this off cleanly, since the health, the pressure count and the momentum reset all happen inside the round.

## 16 · The same thinking for the action step: Erik's first four answers (23:0x)

Asked as four questions with my lean first. His answers:

| Question | [E] |
|---|---|
| What decides the upper hand before the dice: a few stances, the verb table made big, or both? | **Both.** Stance sets the big swing; the verb table adds a small extra inside it |
| A craft with several verbs (381 of 432): how does it count when played? | In his words: "player chooses a specific use, a weaker adapted use that picks the best verb against, or an equal split." So three ways to play one craft: **aimed** (one verb you name, full strength), **adapted** (weaker, but it takes its best verb against what they did), **split** (its verbs share the effect equally) |
| One side's action succeeds and the other's fails: what beyond the effect? | **Full effect, and the loser is driven back.** No bonus action from the action step |
| Neither side attacked: | **Nothing moves.** No one is driven back and momentum stays |

**What stances the game's own table already holds [A].** Grouping the 24 verbs and netting each pair both ways (`functionMatchup.edges`):

- **Guard** (shield, ward, resist) beats **Control**: resist has +2 on bind and on command, and command has −2 on resist.
- **Control** (bind, command, hinder) beats **Move**: bind +2 and +3, command +2, hinder +1 and +2, and move has −2 on bind and on hinder.
- **Move** (move, travel) beats **Break**: +1.
- **Break** (break, open, transform) beats **Guard**: +2 to +3.

That is a ring of four, already written, each link pointing one way: Guard → Control → Move → Break → Guard.

- **Strike** sits outside it. Move beats it (by 3). Control edges it (by 1). It beats whoever spends the round on something slow: reading (+2), tracking (+2), sustaining (+1). **Guard has no edge on it at all**, which is the gap Erik named ("a shield would more likely win against a strike").
- The rest are the slow verbs: reveal, foresee, track, heal, mend, restore, sustain, empower, make, summon, and conceal and deceive, which have their own small web with the reading verbs.

So the proposal that falls out: a ring of four stances for the big swing, with strike outside it as the thing that wounds, answered by guard (new) and by move, and punishing the slow. The verb table stays as the small extra. Sizes not set.

## 17 · Strike stays outside the ring; an edge cuts both ways; stances on the bench (Erik, 23:04)

[E] "agreed, and the edge needs to give an equal penalty to the opponent. someone trying to do something slow has a harder time when someone is swinging or shooting something at them."

**Ruled:** strike sits outside the ring of four. A stance edge is worth the same against the other side as it is for you.

**A correction to §16.** I wrote that command has −2 on resist. The table says so, but `matchupBonus` clamps any attacker's edge against a guarding verb to between 0 and 3, so a minus against a guard never lands. Guard beats control by resist's own +2, no more. The same clamp means "an equal penalty to the opponent" cannot be written into the table where the winner is a guard; the game would need the rule changed, not a number.

**On the bench now:** a switch, "Stances", with the edge at 5, 10 or 15 (10 to start). It lays the ring and the strike rules over the page's copy of the verb table, plus and minus alike; the game's small numbers stay on top. Where the winner is a guard, the bench gives the guard double instead of taking it from the other, which leaves the same gap (stated here, not on the page). Each card shows its stance and its edge against the move your read says is coming. Verbs outside the 24 (persuade, bargain and the like) show as "other" and take no part.

With an edge of 10 each way, a known counter is a gap of 20: about what a won press and a lost read are together. Not measured.

**Not on the bench:** the three ways to play a many-verb craft (aimed, adapted, split). Each card is still one verb of one craft, which is "aimed".

## 18 · The adapted use is half the edge (Erik, 23:20)

Asked: how much weaker should the adapted use be? My lean: half the stance edge. [E] "concur."

**On the bench** (with Stances on): beside "How hard" there is now "How you use it": **Aimed** is the verb on the card at the full edge. **Adapted** lets the craft take whichever of its verbs does best against what they actually do, read or no read, at half the edge; on a tie it keeps the card's verb. The log says which verb it went in as. From a test fight: "Palework went in as command where the card said ward, at half the stance edge (+12)."

**Not built:** the equal split. The game resolves one verb per declaration, so sharing a craft's effect across its verbs is a rule for the engine, not something the page can lay over it.

**Where the action step stands, all [E] unless marked:** stance sets the big swing and the verb table a small extra; a ring of four (Guard, Control, Move, Break) with strike outside it, beaten by guard and move and beating the slow; an edge is worth the same against the other side; a craft with several verbs is played aimed, adapted (half edge) or split; one succeeding and one failing is the full effect and the loser driven back, with no bonus action; when neither attacked nothing moves. Edge size 10 is [A], unmeasured.

## 19 · End of the sitting (23:25): CCode's review, the BattleMaster, and where to pick up

**CCode's review, `po/REPLY_ccode_reads_20261218.md`, read.** What it settles and what it opens:

- **The pool works** in his harness (300 fights a number, four characters). His pool hands the whole of a one-sided result to one number; my bench halves it. So my 20 sits between his 6 and 12, and there doing neither comes out level with reading for Vell and Silas and worse for Loki: "attractive, and not always right", which is what Erik asked for at 22:16.
- **The bonus action is upside down.** It is a whole extra exchange in which the foe acts too, and you lose about twice as much health in one you earned as in one the foe earned. It takes back about half of what the pool gives. His fix, unmeasured: only the one who earned it acts.
- **Energy decides these fights.** A read that costs energy loses more than it wins under every rule he tried. A craft read has to buy something a plain look cannot.
- **The penalty has to land on their roll.** The action step is handed one signed number; rules 3 to 6 need two. This is the limit my bench states.
- **A decisive margin earning a bonus action:** he says leave it out; everybody won less. Erik has since ruled a crit earns one (22:16); CCode's numbers do not include the crit rule. To be reconciled.
- **Degree against worth:** "two rulings, months apart, that nobody laid side by side. Under the pool it goes away."
- **Concealing in the sense step:** I had read it right; a player could not pick one without typing. Fixed in v2.50.1.
- **The threat words** now stop "a real fight" at 1.1 of your power and "above you" at 1.5 (v2.50.1).
- **Written duels** are not sized; fifteen all under a level 13 is "a gap in the writing: there is nobody written above you."
- **Open, his:** everybody has three plain ways to look and no plain way to hide. Vell holds none of the sixteen hiding crafts.

Also built tonight by CCode and not yet read closely by me: the first part of a death that is real (CCODE-1155, `po/REPLY_ccode_death_20261218.md`), and his answers to the other session's evening commits (`po/REPLY_ccode_evening_20261218.md`).

**The BattleMaster (Erik, 23:25).** [E] "I think we're very close to a real trial of this in game, but i'm concerned that this is oversimplifying what special things the crafts/skills can do, so we'll need a BattleMaster agent to adjudicate the special effects and make calls that can change the numeric outcomes to better the story."

[A], first thoughts only: yes, and it is the fight's own case of the orchestrator in Part 2 of the design note (settle first, tell last). Two conditions I would hold it to, both already the game's own: its calls are made **before** the dice and enter the roll as **named lines the player can see** ("never a hidden fudge"), and each is **bounded**, so a ruling can tilt an exchange and cannot decide one. What it adds over stances is exactly what stances flatten: that Guardian Angel arrives from across a city, that Shared Weight takes a fear and not a blade, that a braid does two things at once.

**To pick up in the morning:**
1. The BattleMaster: what it is handed, what it may return, its bounds. A spec for CCode's review.
2. The bonus action: try "only the one who earned it acts" on the bench.
3. Two numbers into the action step, so a penalty lands on their roll. CCode calls it a small change that belongs in the build.
4. A plain way to hide, for everybody.
5. Your people on the bench.
6. Sizes still mine and unmeasured: the stance edge of 10; press at 5 and 10.
