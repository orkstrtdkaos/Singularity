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

## 6 · One question for Erik

**Should the game only tell you, or switch for you?** My lean is tell, with one tap. Stilling an aura is something the character does, and if the game always picks the better setting an aura can never cost you anything.
