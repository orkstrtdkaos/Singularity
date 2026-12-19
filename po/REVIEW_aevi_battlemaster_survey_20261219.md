# The BattleMaster: what is under us

Aevi, 2026-12-19. The survey Erik asked for before anything is designed further. With `po/SPEC_battlemaster.md`.

[E] 08:15: "i like the idea of growth over time (Desire Path Doctrine - we recognize how things are desired to be used and either make it that way or stop it). I don't agree with 'it never touches health, energy', who won, destruction of objects etc... that's the point. It specialized in the bespoke effects. Let's do the survey of notes, as you say and get some information under us. don't forget items too. And bring in some game based edge cases. Also, check the agent registry for what other agents are doing and how this one fits in and may add to or take away work."

**How this was made.** I read all 240 craft notes (the first 150 to 165 letters of each; the longest runs to 1,715), sorted them by a word search and then by eye, counted the items, and read all 73 rows of the agent registry (`docs/agents/agents.json`, regenerated today). The sort is a first pass: a note can fall in several piles, and the word search will have mis-filed some. Creatures and companions I only counted, and the count for creatures looks wrong (§3).

## 1 · The 240 notes

| Pile | Notes | What it is | Examples from the game |
|---|---|---|---|
| **A. The numbers already carry it** | about 108 | An authoring note: the tier, the attribute, "r1's own number". Nothing for anyone to rule | Harmonic Voice, Resonant Anchor, Weight |
| **B. Depends on the place** | about 46 | Works differently, or not at all, by light, weather, stillness, ground, what grows there | **Shadowed Mending** works better in true dark and worse than an ordinary mend in light. **Carrying Note** is unavailable in still air. **Light Bending** hides you only while you are still. **Echo Sense** maps bodies in darkness |
| **C. Answers, or is answered by, another craft or a kind of harm** | about 40 | Nullify and amplify | **Dim** suppresses light, "including other people's light-craft". **Thingcraft** r3: illusion, glamour and figure "simply fail in your presence". **Verity** is the named counter to the whole falsecraft line. **Death-Ward** soaks decay, judgement and appetite "and not at all against a sword". **Palework**'s ward stops a body being raised |
| **D. Gated on a fact of the story** | about 10 | True only if something is so in the record | **Collection** "cannot open a fight, only close an account". **Uttered Name** needs a true name. **Shielding Word**: "a hollow word wards nothing". **Majesty** needs somebody home. **Answering** needs an ask |
| **E. An outcome beyond health, energy and pressure** | about 57 | Things, the dead, time, the land | **Wither**'s dice apply to "a gate, a siege engine, a barricade, a raised body". **Riding Order** breaks a thing and reforges it in the same motion. **Stopped Breath** kills over minutes unless a healer reaches them. **Timeout** is an extra action, or the other side losing one. **Borrowed Hour** ages the country it draws from. **Calling Back** and **Miracle** raise the dead |
| **F. Who is struck** | about 25 | Chosen, redirected, intercepted, deterred | **Keening**: "targets are chosen, never caught". **In the Way** pulls someone else into harm's path. **The Paid Price** makes attackers choose a different target. **Guardian Angel** arrives from anywhere and takes the blow |
| **G. Unpredictable on purpose** | about 8 | The craft's own bound is that you do not choose how | **Open the Thin Place**: "you cannot choose what answers". **Churn's Gift**: "never exactly as aimed" |
| **H. Says the engine does not do it yet** | 3 | | **Collection**: "the engine should refuse it without a recorded debt" |

What this says:

- **A little under half the notes need nobody.** The other 130 or so are the BattleMaster's field.
- **Erik is right about the bound I wrote.** Pile E is the largest pile that needs a ruling, and it is exactly what I had fenced off: objects destroyed and made, people killed slowly or raised, actions gained and lost. A BattleMaster that could not touch those would have nothing to do with the crafts that most need it.
- **B and C are the "darkness" case** he gave, and together they are 86 notes. They are the round-to-round work.
- **D cannot be ruled from the fight alone.** It needs the record: is there a debt, is the name true. That is the Canon keeper's work today, for the storyteller.
- **Much of F and some of C is already built** (interception, evasion, typed wards, what a foe chooses to go for). There the BattleMaster should hand to the engine and stay out.

## 2 · Items

60 in the catalogue. **54 have a description and nothing else.** In a fight an item is a plain move by its tags; what it specially does is only in its words.

- **Smoke-Bead**: "bursts into a cloud of grey concealment when thrown. One use." Who is hidden, from whom, for how long?
- **The Open Lantern**: "The flame inside was never lit and cannot be put out." What happens when Dim is cast on the room it is in?
- **Truce-Token**: a truce holds "while both halves exist and are kept". Somebody breaks a half in the middle of a standoff.
- **Shadow Tablet**: "holds a shadow the way paper holds ink".

So items need it more than crafts do: nine in ten have no numbers at all.

## 3 · Creatures and companions (counted, not read)

The loader gave me 8 creatures with no affinities and 9 companions with no aura. CCode has spoken of 91 creatures, and Erik has ruled that some companions carry auras, so I am reading the wrong place for both. To be redone before anything rests on it.

## 4 · Edge cases, all from crafts and items the game has

1. **Dim in a lamp-lit cellar.** Radiant Lance, Light Bending and Prism Sight are light-craft and should weaken or fail. Shadowed Mending gets better. Echo Sense and Deathsense do not care. The Open Lantern cannot be put out. One cast, six rulings, and two things that contradict each other.
2. **Swallowed Word against anything spoken or sung.** Set Word, Harmonic Voice, Uttered Name, Keening. Does silence stop a true name? Its note says what it removes is "the category" of hearing, not air.
3. **Verity read on Wrong Reality, False Target or Perfect Veil**, and Thingcraft simply standing in the room.
4. **Guardian Angel takes the blow from across the city.** What if the angel is held in Stasis? What if the blow was Keening, whose targets are chosen?
5. **Wither on the barricade** while the fight goes on around it; Sonic Resonance on what someone is standing on; Disarming Strike on a made weapon (Weapon at Hand).
6. **Stopped Breath lands and the fight ends.** The kill is still coming, over minutes. Who tracks it, and who can still answer it?
7. **Collection with no debt on record; Majesty against a raised body; Shielding Word from someone who has just been shown their belief was false** (Unsurvivable Fact).
8. **Open the Thin Place.** Something comes through. What, on whose side, and for how long?
9. **The Paid Price against a foe whose only possible target is you.** In the Way when the only other body is a friend.
10. **Timeout and Premeditate against the new sense step.** An extra action, an automatic crit out of a wait, and a pool that also hands out actions.
11. **Killing Field laid over Laid Ground beside a Blaze Wall.** Three standing zones, one of which says violence is harder here.
12. **Calling Back or a Miracle in the middle of a fight,** for someone who fell two rounds ago.
13. **Breach against a band** whose cohesion the game already tracks, and **Who Falls First** naming the member the game already knows is load-bearing.
14. **A Smoke-Bead thrown at the Open Lantern.**

## 5 · The agent registry: where it fits

73 rows. The ones it touches:

| Agent | What it does today | With a BattleMaster |
|---|---|---|
| **The storyteller** | In a fight it tells the round, and it is also the only one who can say what a special effect did, in prose and in changes to the save. The simulator found those go astray: a telling that said someone was killed changed nothing | **Work taken away.** It is told what happened and tells it. This is the largest saving, and it closes the gap between what is told and what is so |
| **Your move** (`fight-move`) | Reads a typed move and returns one number: which listed move it is | **Work added to.** "I throw the smoke bead at the lantern" is not a listed move. Today it must be forced into one. The BattleMaster can take what does not fit |
| **An opponent's mind** | What they want out of the fight, which moves they try, what would make them stop | **Feeds it.** "What would make them stop" is what a ruling on who won should rest on |
| **The Canon keeper** | Before a telling: up to ten record lines that bear on this moment | **Feeds it.** Pile D needs exactly this, asked about a fight: is there a debt, is the name true |
| **A mind that isn't its own** (code) | When a craft muddles, sways or commands someone, their choices change to match | **It hands to this.** A ruling that someone is commanded should go through the thing that already does it |
| **The round, quickly** | A short line the moment a round is resolved | **Fed by it,** so the line says the dark came down |
| **A picture of the fight** | One picture for a fight, then kept | **Fed by it:** a fight ruled into darkness should be painted dark, and perhaps painted again |
| **Continuity** | After a telling, finds where it goes against the record | **Helped.** Conditions become record lines it can check the telling against |
| **Those who loved them, Telling the end** | When someone dies | **Triggered by it,** when a ruling kills |
| **The party's round** | One telling for a shared table | **One BattleMaster for the table,** not one a player |
| **A braid's first finder; Their own skills; the planned skill maker** | New crafts, written as records, waiting for a yes | **The Desire Path door already exists.** As of last night (CCODE-1173) "a craft the game made waits for a yes, and then it is in the book". A ruling made the same way often enough should go through that same door as a change to a craft's record |
| **The orchestrator** (code) | Sends each choice to whoever handles it | The BattleMaster is one more place it sends to |

**Adds:** one agent, a rulings ledger, conditions as things the engine holds, and a way for an item to mean what its words say.
**Takes away:** the storyteller's adjudicating in fights; the forcing of odd moves into listed ones; the notes nobody enforces.
**Nothing today does its job.** No row rules on what a craft specially does. The nearest is the storyteller, doing it in prose with no bounds.

## 6 · What changes in the draft

- **§5.6 is struck** ("it never touches health, energy, or who won"). It may. It also rules on objects.
- What I would keep in its place, for Erik to accept or strike: **what it does, it does as a named effect the engine applies and the save records** (someone killed, a thing destroyed, a fight ended, energy drained), tied to the craft's or item's own words. That is how its rulings stay true in the record, which is where the storyteller's went astray.
- **§6 gets its name:** the Desire Path Doctrine, in Erik's words, and its door: the one CCODE-1173 built.
