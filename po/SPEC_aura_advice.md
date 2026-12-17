# SPEC · Auras: what they do, whether they work, and telling the player when to still one [A]

**Aevi (Fable session), 2026-12-17 morning.** Erik, 07:39: *"companions also have auras... so do some items. let's make sure those are understood and working... one complaint I have is that I don't have a good idea of when I should turn the aura off or back on for the skill i'm trying to use, so we need something that let's the player know that."*

**Status:** for CCode's review. Nothing here is built. Erik has been told what it does (that is not approval).

**Checked on 2.40.14** by running the engine's own ground maths (`groundCardFor`) over four saves and all 184 written places.

---

## 0 · In plain words

An aura moves the ground around you, thicker or thinner. Every craft draws on the ground, and each wants a different amount of it. So one aura helps some of your crafts and hurts others, and which ones changes with the place. The game already works all of that out correctly, on every roll. What it never does is tell you **"this aura is costing this craft 8; still it?"** before you roll.

This spec adds that: a line on the choice, one tap to act on it, and a summary on the companion and the item.

## 1 · What exists

| What gives off an aura | How many | Switched where |
|---|---|---|
| A companion (`substrateAura`) | 6 of the 9 kinds: Aevi +0.2, Coil +0.14, Hush +0.06, Ember −0.04, Marrow −0.05, Sprig −0.08. **Bristle, Quill and Tal have none.** | The company row on the sheet: tap to still it or let it work (`character.aurasOff`, CCODE-444). |
| An item (`substrateCharge`) | 14 of 59, from Warden's Ash +0.03 to the Waystaff +0.18, and three that thin: Quiet Stone and Truce-Token −0.05, the Stillhold Veil −0.1. | The item in the pack: tap its charge (`active: false`). |
| A hold you own here | Its field and its meaning | Not switched. It's a building. |

They add up to one number, held between −1 and +1, and that shifts the ground's density where you stand. A positive one thickens it, a negative one thins it.

## 2 · Is it working?

**Yes, as built.** One answer (`groundForDecl`) feeds the craft's card, a free roll and a fight. A stilled aura or a switched-off item is left out of all three, and of a column's total. The card names what's carried when it's why the ground reads differently.

**And it matters a great deal more than a player can see:**

| Character, and what they carry | Only helps | Only hurts | Helps some crafts, hurts others | Biggest swing on one roll |
|---|---|---|---|---|
| Usnea Beard, Aevi +0.2 | 135 places | 24 places | **25 places** | **22 points** (Prism Sight at Echo River Crossing) |
| Silas Weir, Huginn −0.05 | 5 places | 51 places | **128 places** | **17 points** (Echo Memory at The Middle Way) |

Out of 184 places, with each character's own crafts.

So for Silas the right answer is different from craft to craft in two places out of three. **Today he has Huginn's aura stilled.** At Millbrook, where he stands, letting it work would cost him nothing on thirty of his thirty-one grounded crafts and give Wildcraft +3. He's guessing, and the guess is slightly wrong. That is Erik's complaint, in the save.

**Three things I couldn't settle, for CCode:**
- **Places made in play.** Maren stands at a generated landing. My check reads the written places only, so it couldn't say whether a place made in play has ground. If it has none, no aura does anything there and nothing says so.
- **In a party,** each character's ground is their own carried sum. Usnea's Aevi doesn't thicken the ground for Vell standing beside her. That may be intended. It isn't what "aura" suggests.
- **Bristle, Quill and Tal** carry none. If that's an oversight it's mine to write, in content.

## 3 · The advice

### 3.1 One question, asked of the engine

`auraAdvice(ability, character, where)` in `engine/substrate.js`. Pure. For one craft at one place:

- what the ground gives or takes **now**;
- the same with each carried source flipped, and with the best combination of them (a character carries a handful; past six sources, flip one at a time);
- returns `{ now, best, flips: [{ id, name, kind, to: "still" | "wake", gain }] }`, or nothing when no flip gains at least `rules.ground.adviceAt` points (start at 2, so it stays quiet about noise).

It calls the same `groundCardFor` the roll does, so it can't disagree with the roll.

### 3.2 Where the player sees it

| Where | What it says (examples) | The tap |
|---|---|---|
| **A choice that uses a craft,** beside its odds | *"Aevi's aura is costing this 8. Still it?"* or *"Huginn's aura would give this +3. Wake it?"* | Does it, and the odds redraw. |
| **A fight's list of crafts,** on each row's ground chip | The same line in the chip's pop-up. | The same. |
| **An act you typed,** where the craft is only known after it's read | On the result: *"Aevi's aura cost that roll 8."* with the tap for next time. It can't warn before a roll it didn't know was coming. | Sets it for the next one. |
| **The companion's row, and a charged item's,** for this place | *"Here: helps 5 of your crafts, hurts 2 (Prism Sight −22, Hollow Light −9)."* | The switch that's already there. |
| **Arriving somewhere** where the best setting for most of your crafts is the other one | One line in the place's banner strip, beside the four sources: *"Aevi's aura works against most of what you do here."* | Opens the company row. |

Every line names whose aura it is and the number. None of them says "optimal".

### 3.3 What a tap changes

It flips the same record the switches already write (`aurasOff`, or the item's `active`). Nothing new is stored.

**A tap from a choice lasts until you change it.** It doesn't flip back after the roll. If the next craft wants the other setting, its own line says so. That's a tap a roll in a mixed place, which is the honest cost of carrying something that helps one craft and hurts another.

## 4 · Not in this spec

- **Switching by itself.** The game could quietly pick the better setting for every roll. Then an aura is never a cost, a companion that thins the ground is as good as one that doesn't, and the Stillhold Veil is a free +N wherever it helps. I've asked Erik (§6).
- **Other people's auras** on a foe, and a legion's carried total. Both exist; neither is the player's to switch.

## 5 · Done when

Each a test that can fail:

- `auraAdvice` for Usnea's Prism Sight at Echo River Crossing names Aevi's aura and a gain of 22 for stilling it.
- For Silas at Millbrook it offers to wake Huginn's aura for Wildcraft (+3), and offers nothing for his other crafts.
- With nothing carried it returns nothing, and no line shows.
- The line's number equals the difference between the two rolls' ground terms, for every craft of both saves at every written place.
- A tap from a choice changes the odds shown on that choice before it's taken.
- A typed act whose roll an aura cost says so on its result.

## 6 · Erik's rulings (12-17 08:00) [E], which change §2, §3.2 and §4

*"A tap required. And don't make it too many places. The auras affect people near you depending on how powerful the aura. This includes party play for sure. So you might want it on but others skills might be hurt by it. Not all companions need auras."*

### 6.1 A tap, always

The game never switches an aura by itself. §4's first point is closed.

### 6.2 Two places, not five

§3.2's table is cut to these. The other three rows are withdrawn.

| Where | What it says (examples) |
|---|---|
| **Where you pick the craft:** beside a choice's odds, and on a craft's row in a fight. One line, the same in both. | *"Aevi's aura is costing this 8. Still it?"* |
| **On the switch itself:** the companion's row, and a charged item's. | *"Here: helps 5 of your crafts, hurts 2."* |

A typed act gets no new line. The aura's cost is already a term in "Why this number?", and it stays there, named.

Nothing on arriving. Nothing in the banner.

### 6.3 An aura reaches the people near you, by how strong it is

**This is not built.** Today each character's ground is their own carried sum and nobody else feels it.

**The rule.** An aura's strength decides how far it reaches. First numbers, in `rules.ground.auraReach`, by the size of the number whichever its sign:

| Strength | Reaches | Today's examples |
|---|---|---|
| under 0.05 | the one who carries it | Warden's Ash, Resonance Lantern, Ember |
| 0.05 to under 0.15 | them, and whoever is with them: the party in the scene, and their companions | Marrow, Hush, Sprig, Coil, the Stillhold Veil, most charged items |
| 0.15 and over | everybody in the scene: the party, the people present, and a foe | Aevi, the Waystaff |

- **Inside its reach it's felt whole**, not thinned by distance. One number to explain.
- **A foe inside it is on your ground.** A strong thinning aura starves a foe's craft as it would yours. The engine's notes already call a carried suppressor a legitimate weapon; this is that, at the size of one person.
- **Each character's ground is then:** what they carry, plus every aura of anybody else's that reaches them, held between −1 and +1 as now.

**So the others can work it out,** each seat in a party's scene carries what its character gives off and whether each is working: a short list of `{ name, of, delta, on }`. Every game then gets the same ground for the same person.

### 6.4 The line says who else it touches

In a party the advice names the others, because the tap is no longer only about you. Examples:

- beside a choice: *"Aevi's aura is costing this 8. Still it? (It's giving Vell's Direct Path +5.)"*
- on the switch: *"Here: helps 5 of your crafts and 2 of Silas's, hurts 2 of yours and 3 of Vell's."*

It's worked out from the others' sheets, which the party's scene already holds.

**Somebody else's aura on you** shows where a carried source already shows, in your craft's ground chip, with whose it is: *"thin ground −6: Silas's Huginn."* There's no tap on it. It isn't yours to switch, and asking them is what the table is for.

### 6.5 Not every companion needs one

Bristle, Quill and Tal stay as they are. §2's third open point is closed.

### 6.6 Added to "done when"

- With Usnea and Vell in one scene and Aevi's aura working, Vell's ground carries +0.2 and her chip names "Usnea's Aevi". Stilled, it doesn't.
- Marrow's −0.05 reaches a party member and does not reach a foe. Aevi's +0.2 reaches both.
- An aura under 0.05 moves nobody's ground but its carrier's.
- The advice line for a craft in a party names every other member whose craft the flip would move by `adviceAt` or more, and nobody else.
- Two games in one party get the same ground for the same character at the same moment.

### 6.7 For CCode

- §2's first open point still stands: whether a place made in play has ground at all.
- Where the rolls of a party round are made (each player's own game) is where the others' auras now have to be read from the scene.

---

## 7 · Erik's second rulings (12-17 08:20) [E]: not every aura can be stilled, and crafts can answer one

*"not all auras can be suppressed by action or direction. so some companions won't be able to... perhaps the ones with stronger auras? and lower cost items with auras can be either... it's a valuable feature to have the option to turn it off. and some skills should be able to nullify the auras in the area either by nullification, direct targets suppression, or counter auras that effectively cancel."*

### 7.1 Whether its carrier can still it

| | The rule | Today's |
|---|---|---|
| **A companion** | A strong aura can't be stilled at its companion's word or yours. It's what they are. The line is the same one that makes an aura reach the whole scene (§6.3: 0.15 and over), so one number says both "everybody feels it" and "it doesn't stop". A companion's record can say otherwise (`auraStills: true` or `false`). | **Aevi +0.2 can't be stilled.** Coil +0.14, Sprig, Hush, Marrow and Ember can. |
| **An item** | Each charged item says whether it has a switch (`switch: true`). Having one is worth something: the same thing with a switch sits a step higher in `worth`. Where an item doesn't say, valuable and precious ones have a switch and common and useful ones don't. | With a switch by default: Waystaff, Stillhold Veil, Memory, Keystone Shard, Pre-Transition Cell, The Far Token, Truce-Token, Prism Lens, Choir-Shard. Without: Quiet Stone, Resonance Lantern, Prism Chip, Snarl Bead, Warden's Ash. **Which of the cheap ones get a switch anyway is mine to mark, in content.** |

- **Something with no switch still stops when you put it down.** Leaving it at camp or in a hold is the way to be rid of it. It's the pack that carries the aura.
- **A save that has an unstillable aura stilled** (any player who stilled Aevi's) gets it working again, and is told once, by name.
- **The advice changes with it (§6.2's two places, no new ones):** where the aura can't be stilled there's no tap on it. The line says so and offers what would work, if you have it: *"Aevi's aura is costing this 8 and can't be stilled. Your Stillhold Veil would take 4 off that. Wake it?"* (an example). That falls out of §3.1, which already tries every combination of what you carry.

### 7.2 Crafts that answer an aura

Three ways, as Erik named them. None exists today: the function vocabulary has no verb for it, and no craft's `mechanic` does it. Each is a small `mechanic` on the crafts that get it, the way Last Gift's `grantsAction` is, not a new verb.

| Way | What it does | First numbers, in `rules.ground.answers` |
|---|---|---|
| **Nullify** (`aura: "null"`) | For as long as it's held, every carried aura in the scene counts as nothing: yours, the party's, a foe's, strong ones included. The place's own ground is untouched, and so is a hold's field. | Held by sustaining it, at the craft's own cost each round or beat. Rank 3 also stills a hold's field while it lasts. |
| **Suppress one** (`aura: "still"`) | One named source is stilled for the scene: a companion's, an item's, a person's own. It works on an aura its carrier can't still. | On your own party's, no roll. On somebody else's, your craft against the carrier, as any contested craft is rolled. Rank raises the strength it can reach: 0.1, 0.2, any. |
| **Counter** (`aura: "counter"`) | The craft gives off an aura of its own, thickening or thinning as the caster chooses, and it adds to the rest like any other. Enough of it cancels. | Strength by rank: 0.05, 0.1, 0.2, with §6.3's reach for that strength. Sustained. |

- **A foe can hold one too**, and use it on yours.
- **In the scene's record** each of these is one more entry beside the seats' auras (§6.3), so every game gets the same ground.
- **The advice names a craft you hold** only when there's no tap that would do as well: *"…can't be stilled. Your Stillness Field would quiet it (6 energy)."* (an example)

**Which crafts get which is mine to write, in content**, once the shape is reviewed. Two to build and test against, from their own words: `stillness_field` (Threnodist, "a pocket of quiet") as **nullify**, and `sustained_chord` (Lattice, "everything attuned to it holds steady") as **counter**, thickening. I'll read the rest of the 432 for the others; a people that thins the ground should have a suppressor.

### 7.3 Added to "done when"

- Aevi's row has no switch; Marrow's has one. A save with Aevi's stilled reads as working after one load, with one line saying so.
- A common charged item with no `switch` can't be switched off in the pack and stops counting when it's left behind.
- With `stillness_field` held, every carried source in the scene reads 0 for everybody, and the place's own density is what it was.
- A suppression on a foe's source is rolled; on a party member's it isn't.
- A counter of +0.1 against a −0.1 Veil leaves the ground where the place has it.
- The advice offers no tap on an aura that can't be stilled, and names a carried counter when one would help by `adviceAt` or more.

### 7.4 A hidden carrier isn't named [A, 12-17 08:4x]

§6.4 names whose aura is on you in your craft's ground chip. Some carriers aren't what they seem (`po/SPEC_fair_hungers.md`), and the chip must not out them.

- **A source whose carrier the character doesn't know for what it is** shows as *"thin ground −6: something here"* (an example), with no name.
- It's named once the character knows: the nature exposed, or a craft that reads the ground used on it.
- So a patch of thin ground that follows a lovely stranger about is a tell, shown by the engine, and it's fair.
- **Done when:** with a hidden carrier in the scene, no chip, line or pop-up carries their name beside the aura.

