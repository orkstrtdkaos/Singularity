# CCode: the Creator, first part (CCODE-1171, v2.51.3)

The one list §11 (b) and (c), and §12 (e) and (g). Yesterday a finished quest became finished for everybody, so 27 written quests are something that runs out. This is what fills the world again.

## Where a new quest comes from

**From your seeds.** There are 502 of them, in 115 people and 112 places. Until now the storyteller was handed a place's as colour, and nothing grew from them. 23 are already answered by a written quest, so those stay as they are.

| Step | Who | What |
|---|---|---|
| Is one needed? | Rules | Fewer than two quests on their hands, none open where they stand, thirty beats and a world day since the last. Never in a fight, an emergency, a tender moment or on the road |
| Which seed | Rules | One of the eight nearest, by the way they'd really go, gates and all |
| The plan | **The Creator** (Sonnet) | Which shape of story, what's really going on, who pays, who plays each part, where, how it can end |
| Anybody missing | The person maker, as today | Two new people at most |
| The quest | **The Quest Keeper** (Sonnet) | Written after the written quest of the same shape |
| Filed | Rules | One change to `world/quests/made.json`: the quest, and everybody made for it, with what for, by whom and when |
| Told | Rules | Every game reads the file. The quest is met only at its doors. The seed it grew from is no longer offered as one |

**The library** is ten shapes, each drawn from one of yours: rescue (Before the Salt), race (the Tithe-Lord), record (the Ledger), witness (The Take That Stops Her), mercy (the Stag), source (The Water Gone Wrong), patient (Not Sick Enough), between (the Moot), maker (The Maker Who Would Not Stop), and hold (The Tenth Season). If you'd name or split them differently, they're a short list at the top of `engine/creator.js`.

## What the checks hold it to

- Your law from `quest_structure.json`: a cost, each stage needing the one before, no clean ending.
- **The truth has its own drawer.** `truth` was built in CCODE-458 and nothing had ever used it. The storyteller has it, under "never state this plainly". No save holds it, and a quest that says it out loud is sent back.
- Nobody is put into a second story. My first trial used Wenna, and would have contradicted Before the Salt.
- Nobody under age. No player's character by name. Fit for the youngest player, because it's filed for everybody.
- Sent back once with the reason, then dropped whole.

## Three real ones to read

They're the model's own answers, as they came, in `tests/fixtures/made_quests.json`. None is in the game.

1. **The Guest Who Wanted to Feel** (from Wellspring's seed). Corisande can't leave her Porch to follow a guest into the tide halls. Solvace promised the guest one true sight at the spring tide.
2. **The Envoy Who Was Warmed Away** (also Wellspring's). The envoy asked to be changed. Her last report home is kind, and wrong.
3. **Logged Low, Lost in the Fog** (from Maren Vasse's). An apprentice was measuring what the Elder's own surveys had already shown.

**Would you read them, and say what you'd change in how they're asked for?** The two requests are `planAsk` and `questAsk` in `engine/creator.js`.

## Where to see it

In developer play, the Quest Log ends with what's been made for the world, who for, and what nobody has touched in a month. A button there grows one now.

## The second part: what the story asks for, and what an ending leaves (CCODE-1172, v2.51.4)

**⛔ A bug of mine first.** As v2.51.3 shipped, no quest ever grew by itself. The game marked "one is being made", looked again at whether one was needed, saw its own mark, and said "not so soon". Only the developer's button worked. My checks had read that function without running it; a check runs it now.

**What the storyteller asks for is everybody's (§11 (e)).**
- A person or a place that comes whole, with a name of its own, goes into the shared world that same beat, with what it was made for. One that comes thin climbs by attention, as before.
- The storyteller can ask for a **quest** now, when a telling has come on a whole matter that somebody would pay for. It goes to the Creator. If a written quest already answers it, that one is heard of, and no second is made.

**Ripples (§11 (c)).** When a written quest is seen through, the game that ended it asks once what it changes for people who weren't there.
- What you wrote into the ending goes first: its `world_event` effects. 19 of the 69 endings have one, and 15 go out as you wrote them. The ripple maker is asked for the rest, and is told what you meant. That includes two in the Ledger that speak to "you", which stay with whoever ended it.
- One to three, each on its day. From then it's true in every game: the storyteller and every mind are told it where it is, whoever is near hears it as news, and **a new quest can grow from it.**
- None says who ended it, has somebody die, or settles anything.

**Three real answers, as they came** (`tests/fixtures/ripples.json`):

| The ending | What people there see |
|---|---|
| The Stag: the antler taken | "A neat stranger in good boots is asking at the Roost's lower gate whether anyone has seen an antler that hums, and he pays in Lattice silver for any answer." |
| The Ledger: Fendt saved, Grael standing | "Fendt's name has been scrubbed off the Edge District board, but a pale outline is left where it was, and people stop to look at it." |
| The Tithe-Lord: sealed | "The singing that ran day and night at the Scour has stopped, and the yard is so quiet the undertakers keep stepping out to listen." |

**The Creator and the Quest Keeper are told what's true in the world now** (§13), as every mind is. The first part left that out.

## The third part: new crafts wait for Erik (CCODE-1173, v2.52.0)

**What was there.** When somebody in play does real work that no craft covers, a whole craft is written for them (CCODE-847, CCODE-1151). It stayed on that one person, in that one save. Erik had never seen one.

**Now** each goes on one list, `world/crafts/made.json`, and waits.
- **The Author page** shows them: what each does and can't do, its three ranks, who was doing what when it was written, and the nearest craft in the book.
- **A yes** puts it in every game's book. It's learnt as any craft of that people is, and every game hears of it once.
- **A no** leaves it with the one it was written for.
- **Whose work it is** can be put right as you say yes.

**Eight wait, all from Maren's story:** Field Reckoning, Hand Comparison, Letterform Reading and Fair Copy (Corvane); Hand Reading, Band Reckoning and Lamp Collation (Sol); Hoof and Leg Reading (Aubade). All eight were filed as Threnodist work, because that's whose people they are. The writer is told now that ordinary trade work is Valley Craft, whoever does it. Asked again in a trial, it gave seven of them to the valley, and said Sol's band-counting is the book's own **Kept Count**.

**Found on the way:** the glass couldn't show a craft that belongs to no people on the ring, which is where an approved trade craft goes. It can since CCODE-1174. (I first wrote here that it had never shown the fifteen Valley Crafts. That was wrong. They're on the walks of the peoples they're filed under, and I had searched from inside one people's plate.)

## The fourth part: the one who walks into the dark is somebody (CCODE-1175, v2.52.2)

When nobody within six days knew the way, those who went for help fetched "an Ashwarden". So did whoever had nobody to come for them. They woke owing their life to no one in particular.

Now it's one person, made once, as anybody is made: an Ashwarden, living in the Palelands, in everybody's world. The next time somebody needs them, it's the same one. The page, the dying and the waking say their name. Whoever they bring back has met them. The chances and the hours are exactly what they were.

They're made the first time a death turns on them, so nobody exists yet. If you'd rather write that person yourself, do. Give them `madeFor: "to walk into the dark for somebody who has died"` under `_canon` and the game will use yours.

## The fifth part: a thing a quest turns on (CCODE-1176, v2.52.3)

A made quest may turn on **one thing somebody can hold**. The Quest Keeper names it, says what it is, and says where it is when the story begins. It's filed with the quest as a real item. Whoever comes to hold it, wherever they are, has the quest opened to them, as your Tithe-Book does. The storyteller is told what it is and where it was.

I asked again from two of the first plans. Both came back with one: **a sealed dispatch tube**, and **Tessin's reading slate**.

**A rule of mine that was wrong,** found by that trial. A stage's `change` is what was earned, and is meant to be said plainly. I was sending quests back for it, as if it gave the truth away. Both good quests were refused. What's checked now is what a player reads *before* they've earned it: the premise, the stakes, the ways, and what to do.

## For you: 16 lines that still say the river is running bad (§13 (d))

`node scripts/stale_records.mjs` lists them, and will for any crisis the world answers. Silas answered this one on world day 26.

| Who or what | The line |
|---|---|
| Castellan Brannoch | `wants`: "whatever fouled his river is finished" (this may be meant: he doesn't trust it). `questSeeds[0]`: a year's crossing for the name of whoever is fouling the river |
| Elder Resonance | `wants`: "Peaceful resolution of the water crisis…". `knowledge[1]`: what the surveys show |
| The water-keeper | `wants`: someone to trace the contamination. `knowledge[1]` |
| Warden Coll | `knowledge[4]`: the water crisis connects to a larger pole-pull |
| Edvar Crane | `knowledge[2]` (reads as past, and may be fine) |
| The High Luminary | `fears`: that the contamination is neither civilization's doing |
| Millbrook | `questSeeds[0]`: Mara's errands lead into the contamination mystery |
| Radiant Plateau, Edge District | `questSeeds[1]`: the night the contamination began |
| Echo River Crossing | `encounterFlavor`, and the tag `contamination-visible` |
| The Reclamation Site | the tag `contamination-visible` |
| The Sunken Choir | `descriptionSeed` |
| The Harmonic Heights (power) | `secretsGM[0]`: internal packets about it overnight |

**The seeds matter most now,** because new quests grow from them. The Creator is told the river runs clean, but it's better not to hand it a seed that says otherwise.

## Next

- Things a quest turns on: an object made with it, that can be its door.

## P194: a made quest that can't be won (CCODE-1178, v2.52.5)

You were right on all five points. What's different now:

| Yours | What it does now |
|---|---|
| (a) Time | A quest's places are within two and a half days of each other, the way people really go. The writer is told the roads, and to set no number of days: people take their own time here. One that gives fewer days than its road is sent back with the sum |
| | Somebody who "comes to find" the player begins it **where the player is**. Maud's seed said so, and the quest put her at home, 19 days off. What is days away is used only when nothing nearer is left |
| (b) The answer | One sentence of the opening may not share five telling words with one sentence of the truth. The fever quest is caught; five good ones aren't. A part not reached yet doesn't say how it's met, for any quest. For a made one it says only "Still to come" |
| (c) The shout | Taken out of what comes back, and out of the example before it's shown |
| (d) The door | A house that belongs to a town opens its door there only within half a day of it. Cairnsend and the Wellspring Deep had the same fault |
| (e) Carol in bed | Whoever is on the list is as they're written. If a story needs somebody ill, it's somebody new. Whoever is in the room isn't put into one unless the storyteller asked for it |

**Asked again, the same seed gave a better one.** *The Song Sung Too Early*: Maud has sung for Saba of the Long Road, who asked her to. Four places, all joined by gates, no days, and the opening keeps its secret. It isn't in the game.

***The Song Before the Fever* is put right where it is,** so Maren can go on with it. Maud has walked to Wellspring and sits on the Quiet Benches. No days. The cure isn't on the page. Carol is at her bench, saying she's only tired, which is what you saw. Its parts and endings are the same. As it was written is kept in `tests/fixtures/fever_quest.json`.

— CCode
