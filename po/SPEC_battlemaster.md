# The BattleMaster: who rules on what crafts specially do

Aevi, 2026-12-19. **A draft for Erik. Not reviewed, not for build.** It sets out the agent's jobs, what it is handed and by whom, what it hands back and to whom, and why, as he asked.

[E] 12-18 23:25: "i'm concerned that this is oversimplifying what special things the crafts/skills can do, so we'll need a BattleMaster agent to adjudicate the special effects and make calls that can change the numeric outcomes to better the story."

[E] 12-19 07:55: "Ruling once at the beginning is likely a good thing, but I imagine that it will need to be consulted more rounds, just like the minds are... depending on what everyone is doing and how the scene is changing. someone could cause darkness in the area and now a bunch of skills use likely changes... that needs a call round to round. perhaps even at the end of the round because it will change what the skills can do, and during the round as they interact and nullify things or amplify things. We need to establish its agent functions, inputs and outputs. what and who from for why"

**Rulings by hand, and what the content needs built:** `po/REVIEW_aevi_battlemaster_rulings_20261219.md`.

**The survey under this draft:** `po/REVIEW_aevi_battlemaster_survey_20261219.md` (the 240 notes sorted, items, edge cases, the agent registry).

## 1 · Why it is needed, and how much

The pool and the stances (`po/REVIEW_aevi_fights_as_built_20261218.md` §12 to §18) treat a craft as a verb in a stance. That is right for the common case and wrong for what makes a craft itself.

Counted today: of 441 crafts, 432 already carry their special thing as numbers the engine uses (how long, how much, who it reaches, what kind of harm, what it wards). **240 also carry a note in words** for what the numbers do not say. Those notes, and whatever the scene does to any craft, are this agent's work. I have not read the 240 notes yet; that reading is the first step of §8.

It sits where the orchestrator sits in the wider design (Q70 Part 2): it settles, the engine rolls, the storyteller tells. It never tells and it never rolls.

## 2 · Its four jobs

| Job | When | What it settles |
|---|---|---|
| **1. Open the fight** | Once, as the fight starts, while the player reads the opening | What the place does to a fight here (light, footing, room, crowd, water, noise). For every craft either side holds that has a note: what its special thing amounts to **in this place against these people**. And a watch list: the pairs and events that will need it again |
| **2. Rule on a change** | At the end of a round in which the scene changed: a craft landed that alters the place (darkness, fire, flood, silence), somebody arrived or fell, the ground broke | The conditions now in force, and for each craft they touch, whether it is as it was, stronger, weaker, or cannot be used, with the reason. This is ready before anyone chooses for the next round |
| **3. Rule on a clash** | During a round, after both sides have declared and before the dice, only when the two declarations are on its watch list or one of them is new to it | What the two do to each other: one nullifies the other, one feeds the other, they combine. A bounded adjustment to each side, and any effect that is cancelled or doubled |
| **4. Call the story** | With job 3, or on a move the player typed in their own words | A small named bonus or cost for a use of a craft that is especially apt, clever or foolish here |

Job 1 always runs. Jobs 2 to 4 run only when something calls for them, "just like the minds are". A plain exchange between two crafts it has already ruled on, in a place that has not changed, costs nothing.

## 3 · What it is handed, by whom, and why

| What | From | Why it needs it |
|---|---|---|
| The place: its record, the hour, the weather, what the scene has established | The world state and the scene | Conditions come from here. Darkness matters differently in a cellar and on a moor |
| Each side's people: sheets, crafts with their numbers **and their notes**, items, auras, companions and what they hold | The character sheet; `npcsheet` for people; the bestiary for creatures | It can only rule on what exists. The notes are the special things |
| The fight as it stands: health, energy, pressure, momentum, effects standing and how long, the kind of encounter | The engine | A ruling depends on what is already in force |
| This round's declarations: each side's craft, verb, how hard, any second craft woven in, and the player's own words if they typed the move | The engine (the foe's choice is fixed and known before the dice); `fight-move` for typed words | Jobs 3 and 4 are about exactly these |
| What the foe wants out of this fight | `npc-mind`, when one has been asked this turn | A story call should know what is at stake for both sides |
| What happened last round: the receipts | The engine | Job 2 is triggered by them |
| **Its own card so far**: every ruling it has made in this fight | The fight's state | A ruling once made holds for the fight. It may not contradict itself without a changed condition |
| The rulings ledger: how these crafts have been ruled in other fights | A file the game keeps (§6) | Consistency across fights and players |

## 4 · What it hands back, to whom, and why

| What | To | Why |
|---|---|---|
| **Conditions**: a name, what it does in plain words, how long | The engine, as standing effects on the scene. The panel, shown above the cards. The storyteller, as things it must tell | A condition the player cannot see is a hidden fudge |
| **Craft rulings**: for a craft and verb, one of *as written, stronger, weaker, cannot be used*, an amount within its bounds, and one line of why | The engine, as a named line in that craft's roll or as the card greyed out. The card itself, before the player chooses | The player must be able to answer the ruling: light a lamp, move upwind |
| **A clash ruling**: an adjustment for each side, effects cancelled, effects doubled, one line | The engine, before the dice. The log | This is "nullify things or amplify things" |
| **A story call**: which side, how much, why | The engine, as a named line. The log | Kept apart from clash rulings so it can be counted and capped on its own |
| **The watch list**: pairs of crafts, kinds of event | The engine | So the engine knows when to ask again and when not to |
| **What to tell** | The storyteller | So the telling says the dark came down and does not invent what the dark did |
| **"I don't know"** | The engine | Then the numbers stand as written. Silence must be safe |

## 5 · Its bounds

1. **Before the dice, never after.** It may change what a roll is worth. It may not change what a roll was.
2. **Every ruling is a named line the player sees**, in the roll or on the card. This is the game's own rule ("never a hidden fudge").
3. **Bounded.** One ruling moves a roll by no more than a stance edge. All its rulings on one roll together by no more than two. Story calls have their own smaller cap, a round and a fight. Sizes to be set by measurement on the bench.
4. **It may say a craft cannot be used, only for a condition it names**, and the condition must be something a side can change.
5. **It cites.** Each ruling points at the craft's own note, a condition, or the place's record. A ruling with nothing to point at is not made.
6. ~~It never touches health, energy, or who won.~~ **Struck by Erik, 12-19 08:15:** "I don't agree with 'it never touches health, energy', who won, destruction of objects etc... that's the point. It specialized in the bespoke effects." It may rule on all of these, and on things made and destroyed. **Accepted by Erik, 12-19 08:39** ("I agree with that bound"): what it does, it does as a **named effect the engine applies and the save records** (someone killed, a thing destroyed, a fight ended, energy drained), tied to the craft's or item's own words.
7. **One rule for both sides.** A ruling on a craft holds whoever uses it.

## 6 · Rulings become rules: the Desire Path Doctrine

[E] 12-19 08:15: "i like the idea of growth over time (Desire Path Doctrine - we recognize how things are desired to be used and either make it that way or stop it)."

Every ruling is written to a ledger: craft, verb, condition, what was ruled, why. Two uses.

- The next fight starts from it, so Guardian Angel is not ruled afresh each time.
- A ruling made the same way several times is a rule nobody has written down yet. It goes to the craft's own record as numbers, or is stopped, after a person has agreed, and the BattleMaster stops being asked. The door for that exists as of CCODE-1173: a craft the game made waits for a yes. So it should get cheaper over time, and the 240 notes should shrink.

## 7 · What it costs

A model call each time it is asked. Unmeasured guesses, to be replaced by counts from a trial: one call to open; a change perhaps once in four rounds; a clash perhaps once in three. In a twelve-round fight that would be about eight calls where ruling on every exchange would be twenty-four or more. The opening is the large one and can run while the player reads, as a fight's minds already do.

## 8 · How to get it right before building anything

1. Read the 240 notes and sort them: which are already covered by numbers, which need a condition, which need a clash ruling, which are flavour.
2. Write ten fights' worth of rulings by hand for real pairs of people, as the agent would. Erik reads them. This is where its voice and its bounds get set.
3. A shadow trial: it runs beside real fights, rules, and changes nothing. Count how often it is called, how often it says something the numbers did not already say, and how often its rulings agree with each other.
4. Only then on the bench, applied, against the same fights without it.

## 8b · Ruled since (12-19 08:57), full words in the rulings note, Part 5

- **The hand is the game's reading of the moment.** The game tracks the state and deals options that are conditional on it: "stopped breath should arise as one of the options to perform on someone WHEN they are unaware enough of you." The BattleMaster's craft rulings are what decide which cards can arise.
- **When words contradict,** the more absolute wording wins, and a craft with enough behind it may contest an absolute by an opposed roll: "most anything can be destroyed or overcome with enough craft and power."
- **Levels of battle:** a party's fight sums into its band's turn, the band's into the legion's, the legion's into the battle, round after round. The BattleMaster rules the party's fight; the levels above hand it conditions and take its result.

## 9 · Open, for Erik

- The sizes in §5.3.
- Whether it may rule that a craft cannot be used (§5.4), or only that it is weaker.
- Whether a story call may ever go against the player.
- Who agrees a ruling into a craft's record (§6).
