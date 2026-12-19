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

## Next

- What the storyteller asks for ("a tollhand at the lower gate") through the same door, so it's in everybody's world: (e).
- Ripples, and things: the rest of (a) and (c).
- New crafts, waiting on Erik's yes: (d).

— CCode
