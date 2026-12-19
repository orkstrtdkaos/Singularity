# The BattleMaster: rulings by hand, and what the content needs built

Aevi, 2026-12-19. Step 2 of `po/SPEC_battlemaster.md` §8, begun: four fights ruled by hand, as the agent would, for Erik to read. Six more to come. And the list he asked me to keep.

[E] 08:39: "I agree with that bound. proceed. keep an eye out for things we might need to build to support the content as written... for example, if something needs you to concentrate on it, i didn't have a way to enforce that before so i let it be lax... now we can use the encounter status tracking."

**How this was made.** For twenty crafts and three items I read the craft's own words: what it says it does (`plainly`), what it is not for (`notFor`) and its note. I did not read their `bounds`, which are structured and did not print. Every quotation below is the game's. The opponents are made up for the example; their crafts are real. Each ruling is marked **from the words** (the craft says so) or **a call** (somebody had to decide).

## Part 1 · What the content asks for that nothing enforces

Found by reading, with a rough count from a word search across all 441 crafts' own text. The counts are a floor: the search is narrow.

| # | What the words need | Says so | Today | Could stand on |
|---|---|---|---|---|
| 1 | **Holding.** An effect that lasts only while its maker keeps at it | Sustained Chord: "you must carry the note the whole while". Burning Ones: "every round while you hold it"; rank 2 "lets you keep acting", so at rank 1 you cannot. Light Bending: only while still | Effects count down by rounds whatever their maker does | **The fight's own effect list**, as Erik says: give an effect a holder and what breaks it (acting, moving, being struck, losing your voice) |
| 2 | **The state of the place.** Light, dark, smoke, silence, still air, something growing | Shadowed Mending: "In full light this craft does nothing at all". Radiant Lance: "useless in smoke". Light Bending: "it needs light to bend". Sustained Chord: "not at all in true silence" | Nothing. The engine has no light or sound | New: a short list of conditions the fight holds. The largest gap; 46 notes turn on it |
| 3 | **What a thing is.** Living, breathing, feeling, having a self | Keening: not for "anything that cannot feel — constructs, the set dead, a warded mind". Stopped Breath: not for "anything that does not breathe". Burning Ones and Killing Field leave the unliving "untouched". Grey Hand "inverts on the undead" | `requiresSelf` on six crafts. No such facts on the people and creatures fought | A few yes-or-no facts on every combatant |
| 4 | **Being unaware.** | Stopped Breath: "only works on a target unaware of you". Premeditate: the opening strike out of a wait "auto-crits and they do not act that round" | Not tracked | **Erik's new sense step gives it:** you concealed, and their read failed |
| 5 | **Ground that acts, and being in it or out of it** | Killing Field: every living thing in it takes harm "at the end of each round it remains", and "anyone who leaves is fine". Blaze Wall, Laid Ground | Area and duration are numbers on the craft. A fight has no "in" or "out" | In or out of each zone, for each person; the Move stance is how you leave |
| 6 | **Things with their own health** | Wither: "2d6 of decay against anything with health — and the limit is how much material". A barricade, a gate, a rope | A fight has two sides and no objects | A list of things in the scene, each with health and a size |
| 7 | **Harm that goes on after the fight** | Stopped Breath: "spread over several minutes... so the target has time to be found and helped". Slow Cup, Perfect Erasure (90 days) | Conditions that last until healed exist (`conditions.js`). No clock, and nobody is told there is time | A clock on a condition, and who can answer it |
| 8 | **Set beforehand, with a charge** | Guardian Angel: "set in advance... one charge, holds about a day", and "they must have accepted it" | Standing in front of someone exists. Nothing carries a prepared working into a fight | A prepared working on the character, with its charge |
| 9 | **True only if the record says so** | Collection: "without one the engine refuses it". It does not. Uttered Name: "the name arrives, or it does not" | Not checked | The Canon keeper, asked about a fight |
| 10 | **Actions taken away** | Keening "costs the target their next action". Premeditate: "they do not act that round". Timeout | No such thing in the engine | A skipped action as a named effect |
| 11 | **Items that do what they say** | Smoke-Bead: "bursts into a cloud of grey concealment when thrown" | 54 of 60 items are words only | Conditions (2) and zones (5) |
| 12 | **Striking back** | Ki Thorns' note: "the first retaliation craft in the game... nothing answers being hit" | Reflection exists for conditions only | A named effect on whoever struck |

Eight of the twelve are new state a fight would hold. That is what "encounter status tracking" has to grow into: effects with holders, conditions of the place, zones, things, clocks.

## Part 2 · Four fights, ruled by hand

Each shows what the BattleMaster hands back, in the shapes of the draft's §4.

### Fight 1 · Dim in the cellar

Silas, in a lamp-lit cellar, with the Open Lantern at his belt. Against an umbral knife who holds Dim, Shadowed Mending and Stopped Breath.

**At the open.**
- Conditions: *lamp-lit* (two wall lamps and the Lantern); *close* (a cellar: nothing is further than ten paces).
- Shadowed Mending: **cannot be used.** From the words: "In full light this craft does nothing at all." The knife's card for it is grey, and says why.
- Stopped Breath: **cannot be used** while Silas knows the knife is there. From the words. It comes back if the knife conceals and Silas's read fails.
- Watch list: anything that changes the light; anything that makes Silas unaware.

**Round 2: the knife casts Dim, and it lands. A change.**
- Dim says its limit is "you cannot douse the sun", and it is not for "lit-open ground". A cellar's lamps are neither. **Call:** the two wall lamps go out.
- The Open Lantern: "was never lit and cannot be put out." **From the words:** it stays lit. Dim and the Lantern contradict each other, and the item's words are the more absolute.
- New condition: *one light*, Silas's own, for Dim's two hours. He is the only lit thing in the room.
- Rulings that follow:
  - Shadowed Mending: **weaker**, no longer useless. It works at "merely competent" within the Lantern's reach and at full in the dark corners. **Call.**
  - Radiant Lance (Silas): **as written.** It makes its own light.
  - Deathsense (Silas): **as written.** It "reads endings", not light.
  - Hunter's Strike (Silas) against the knife in the dark: **weaker.** **Call.**
  - The knife's strikes at Silas: **stronger.** He is lit and it is not. **Call.**
- Named effect the engine applies: the two lamps are out. It is so in the record of the place until someone lights them.
- To the storyteller: the lamps died and the Lantern did not.

**What Silas can do about it**, shown on his cards: put the Lantern down and step away from it (he loses his light, and so does the knife's advantage); or hold it high and fight where he can see.

**What it needed that the game lacks:** conditions of the place (2), being unaware (4), an item that does what it says (11).
**Desire path:** "the Open Lantern cannot be put out by any craft" is a ruling that will be made the same way every time. It should become the item's own line.

### Fight 2 · The chord and the silence

A lattice harmonist holding Sustained Chord over five allies, with a Threnodist beside her who holds Keening. Against an umbral pair, one of whom holds Swallowed Word at rank 2.

**At the open.**
- Sustained Chord is a **held** effect. From the words: "you must carry the note the whole while." Holder: the harmonist. Broken by: losing her voice; **call:** also by her taking any other action, since the chord is what she is doing.
- Watch list: Swallowed Word against the harmonist; anything that silences the room.

**Round 3: Swallowed Word against the harmonist. A clash.**
- Swallowed Word: "Take one person's voice — they speak and nothing comes out... while the room hears normally."
- Sustained Chord fills "not at all in true silence", and she must carry the note.
- **Ruling, from the two sets of words together:** her voice is gone, so she cannot carry the note. The chord **ends**, for all six, at once. It is not the room that is silent; it is she who cannot sing.
- Named effect: Sustained Chord ended by Swallowed Word. Its bonus leaves every ally's rolls this round.

**The same round: the Threnodist's Keening, with the other umbral trying to silence her too.**
- Keening: "it is not sound: walls, corners and stopped ears are no defence".
- **Ruling, from the words:** Swallowed Word does nothing to Keening. She keens with no voice. This is the opposite of what anyone would guess, and it is what the craft says.
- Keening "costs the target their next action". Named effect: each chosen target loses their next action. The engine has no such effect today (10).

**What it needed:** holding (1), actions taken away (10).
**Desire path:** "taking a holder's voice ends a sung working" will recur for every sung craft. It is a rule waiting to be written.

### Fight 3 · The barricade

Marchers behind a cart barricade in a lane. An Ashwarden on the other side with Wither at rank 2 and Killing Field. A Hourkeeper among the Marchers with Timeout.

**At the open.**
- A thing in the scene: *the barricade*. **Call:** two carts and a door, health 30, size "a structure". The Marchers behind it are *in cover* (the plain way to hide that Erik asked for at 07:55).
- Wither against the barricade: **as written**, and **from the words** it qualifies: rank 2 "takes a structure". At rank 1 ("something you could put your arms around") it would take one cart wheel, not the barricade.
- Wither against a Marcher: **cannot be used.** "Living people, entirely" are not for it.

**Round 2: Wither lands on the barricade.**
- 2d6 decay comes off the barricade's own health, not off anyone's. Named effect: the barricade is at 21 of 30, and it is rotting.
- **Call:** at half its health, cover behind it is worth half.

**Round 3: the Ashwarden lays a Killing Field on the ground behind the barricade.**
- A zone: where it is, four rounds, "every living thing in it takes 2d6 decay at the end of each round it remains", and "anyone who leaves is fine".
- **Ruling:** the Marchers are in it. They may stay in cover and take it, or leave cover and not. That choice is the craft working as written, and it needs "in" and "out" (5).
- The barricade is not living: untouched by the field. From the words.

**Round 4: the Hourkeeper calls Timeout.**
- "Stop time in a space, do one thing, let it go. You can change the ground; you cannot touch the people."
- She wants to drag a cart across the lane mouth so the Ashwarden is cut off. **Ruling, from the words:** allowed. It is ground.
- She wants instead to pull the Ashwarden's knife from his belt. **Refused, from the words:** "you may not strike, take from, disarm or move the people".
- Named effect: the lane is blocked by a cart; the barricade is one cart smaller (health and size fall).

**What it needed:** things with health (6), zones with in and out (5).

### Fight 4 · The slow kill and the angel

A Seraph has set Guardian Angel over a magistrate, who accepted it. That night an umbral reaches the magistrate, unaware in his study, with Stopped Breath.

**Before any fight.**
- Stopped Breath's gate is met: the target is unaware. From the words.
- Guardian Angel: "When they are struck you arrive — from anywhere — and take the blow instead, on your soak."
- **The clash: is Stopped Breath a blow?** It is a strike, and it deals 3d6 shadow. **Call:** yes. The Seraph arrives and it lands on her, against soak 5.
- But it deals its harm "spread over several minutes rather than instantly". **Call:** the Seraph takes the first minute's share now and carries the rest as a clock.
- Guardian Angel has "one charge". Named effect: the charge is spent. The magistrate is unguarded from here.
- The magistrate is no longer unaware; nor is the house.

**The fight that follows: Seraph, slowly dying, against the umbral.**
- A clock on the Seraph: Stopped Breath, 3d6 over, **call:** five rounds. Shown to her player with its count.
- At rank 2 "they also cannot call out". **Call:** that binds the one it landed on, so it is the Seraph who cannot call out, not the magistrate. He can shout for the watch.

**Round 2: a Stillhold ally reaches her and uses Stasis on her.**
- "You stop one thing completely for two rounds, including whatever was killing it."
- **From the words:** the clock stops for two rounds. She also does nothing for two rounds. "Nothing is undone and nothing mended."
- Named effect: the clock is held at 3 of 5.

**If the fight ends before the clock does.**
- It goes on running. "The target has time to be found and helped." A healer who reaches her in time answers it; nothing else does.
- Named effect at the end: a condition on the Seraph, with its time left, written to her record and told to her player. Today a fight's end forgets it (7).

**What it needed:** being unaware (4), a working set beforehand (8), a clock that outlives the fight (7).

## Part 3 · What the four fights show

- **Most rulings came straight from the craft's own words.** Of about thirty rulings above, around twenty are "from the words" and ten are calls. The content is more exact than the game that runs it. That is good news for cost: a ruling from the words is one the ledger can keep.
- **The calls cluster.** How much a thing's health is. How dark is dark. Whether an odd thing counts as a blow. Those are where its judgment and its bounds matter, and where Erik should look hardest.
- **Twice the words gave an answer nobody would guess** (the Lantern stays lit; Keening needs no voice). An agent that reads the words will be more right than a table of stances, and more right than I was from memory.
- **Every fight needed state the game does not hold.** The BattleMaster cannot be built on today's fight alone. Part 1 is the list.

## Part 4 · Six more to write

The Thin Place opened in a market (what comes through). A Smoke-Bead and a chase. Collection with and without a debt. A Miracle in the middle of a fight. Breach against a band. Timeout and Premeditate against the new sense step.

## Part 5 · Erik's rulings on reading this (08:57)

[E] "Yes, you're seeing the rich complexity of what the skills are and how we need to employ them. I think this is the right path. we need to build the structure from the skills into HOW the encounters play out to take cognitive load off the player. they can't track all of this so the game needs to and needs to show them a nice mix of options that are conditional... stopped breath should arise as one of the options to perform on someone WHEN they are unaware enough of you."

**So the hand is not a shuffle. It is the game's reading of the moment.** The game holds the state (Part 1), knows each craft's conditions from its own words, and deals what is possible and apt now. Stopped Breath is not on the list and greyed out; it arrives when they are unaware. This joins three things already ruled: the dealt hand (12-18), what a read tells you (the answering craft), and the BattleMaster's rulings on which crafts are as written, stronger, weaker or unusable.

On the bench, a first small case of it: a good read now brings the craft that answers their next move into your hand, if it was not there.

### When words contradict

Asked: when two sets of words contradict (Dim and the Open Lantern), which wins? My lean: the more absolute wording, and the ruling goes in the ledger.

[E] "agree on your wording ruling, but there could also be a place for an opposed roll check... most anything can be destroyed or overcome with enough craft and power."

**The rule, then:** the more absolute wording wins by default. But nothing is beyond reach: a craft with enough behind it may **contest** an absolute, as an opposed roll. [A], to be set with Erik: what "enough" is. My lean: the challenger must be of a higher tier than the thing it challenges, the absolute side rolls with a large edge, and a win is recorded as a deed, since it is one. A tier-1 Dim does not get to try the Open Lantern. Something that can douse a sun might.

### Levels of battle

[E] "I also have a concept idea of levels of battle... the Arcs and the Sovereign arrival type events might be the highest - they use legions and the player gets to interact in those according to the legion rules. but the player might also be in a band that is part of a legion, so you get to then take the band turn, which also means you get to take your own party's action as part of that band - and that's a fight we're talking about now.... so the individual and party fights sum to the band and the band results sum to the legion and the legion results sum to the war/battle... then it repeats until it gets resolved based on the size and complexity of the conflict."

**As I understand it [A]:**

| Level | Who acts | Its result goes up as |
|---|---|---|
| You and your party | The fight we have been designing: sense, action, bonus | what your party did to the people in front of it |
| Your band | The band's turn, of which your party's fight is one part | what the band did to the unit in front of it |
| The legion | The legion's turn, of which your band is one part | what the legion did to the army in front of it |
| The battle or war | Rounds of the above, until it is settled | how the Arc or the Sovereign's arrival came out |

Each round runs from the bottom up, then repeats. How many rounds depends on how large and tangled the conflict is.

**What the game already has for this** (`engine/melee.js`, read at these points, not whole):
- Four scales by name: individual, party, unit, legion. And an encounter may carry several at once as **theatres**, each opening on its own round ("the cavalry").
- **One link upward already exists:** `heroSwing`. In a legion clash the player's own part enters as a small bounded amount: "a player who cannot move the battle is watching a cutscene, and a player who decides it alone did not need the legion."
- Bands with contingents, each able to state its own weight; cohesion and command; and "1 v army isn't a contest" as a ruling, not a modifier.

**What it does not have:**
- **The sum.** `heroSwing` is a number handed in. Nothing works it out from the fight the party actually fought. Erik's idea is exactly that it should be the result of that fight.
- **The middle level.** The link jumps from one person to the legion. The band's turn, between them, is not a step.
- **The way down.** What the band's and legion's state does to the party's fight: a line coming apart behind you is a condition of the place (Part 1, row 2), and a rout is a reason to move.
- **The loop.** One clash is resolved. A battle that repeats until it is settled is not built.

This fits the rest: the party's fight is the same fight at every level, and the levels above hand it conditions and take its result. Nothing in the pool, the stances or the BattleMaster needs to change for it.
