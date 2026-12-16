# CCODE-924 — What is up: a craft held running until it runs out, and a ward thrown up by reflex

**Erik, 12-16:** *"carried is enough for now but note the equipped idea for later. items and skills should have indications on what they're for and what they ward against... make sure you fully understand that. Also, just because someone HAS a skill doesn't mean they have it active. so using a skill on someone usually doesn't get a skill as part of the resist. worn items would be a constant effect and some skills are meant to be active long duration, so we'll need a status tracker (similar to the fights tracking active skills). well trained people might have a good chance ad throwing up a ward reflexively on sensing a skill being used on them."*

Then: *"Yes, build it."*

The equipped idea is in `po/BACKLOG.md` (2.39.46's follow-up).

## What items and crafts already say

| Says | Where | Read by |
|---|---|---|
| what an item is for | `bonusTags` | `equipmentBonus` (CCODE-922) |
| what an item wards against | `soakLayers` [{type, value}] | `resistGear`: one that answers the working's kind counts |
| what a craft is for | `functions` (function_vocabulary.json: shield, one blow now; ward, lasting; resist, "withstand an EFFECT") | the tracker, the reflex |
| what a craft wards against | `mechanic.wardTypes` (55 crafts) | `answers`, by Erik's ladder (`wardAnswer`, CCODE-281) |
| what a working deals | `damageType` / `damageMix` (110 crafts; most social crafts name none) | `workingOf` |
| always on | `mind.resists` (5 crafts) | `standingAnswers` |
| how long it holds | `mechanic.duration` at its rank, in hours out of a fight | `craftHours` |

## What changed

**1. A craft they only know is not in their roll.** CCODE-922 picked their best craft for resisting by what it was for, whether or not it was running. That pick is gone (`resistCraft`). Their side is their sheet and what they carry. A craft counts only when:

- it is **always on**: written to keep a mind its own (`mind.resists`), against a working that reaches into one;
- it is **up**: on their tracker, and it answers the working;
- it was **thrown up by reflex** this roll.

**2. The tracker** (`engine/activecrafts.js`). A craft that is up sits on its holder: `character.upCrafts` for the player, `npcRegistry[id].upCrafts` for anybody else. Each entry is `{id, name, function, rank, wardTypes, since, until, source}`, in hours on the world clock (`clockHours`). It holds for the craft's own duration at its rank. Three at most, as a fight keeps three; the same craft refreshes; the oldest is let go. Four things put a craft up:

- the storyteller's new **`craftOps`** (`up` / `down`, only a craft they have, for its hours or less);
- **you**, spending a guarding craft (shield, ward, resist) on your own act, when it works;
- **a reflex** that went up (below), which stays up on them;
- **a fight's end**: a guard still standing stays up on whoever raised it (`carryGuardsOut`; `effectFrom` now records the craft).

**3. What answers what.** Resist withstands any working. A ward or a shield answers the kinds it names, one kind at low rank and a family at rank 3. One that names no kind answers any. A plain act (no craft on it) meets their body and gear alone.

**4. The reflex.** When you work a craft on somebody and they have a guarding craft that answers it, better than what already stands:

- they **feel it**: 40 + their sharpest attribute × 3, less the working's tier × 6 when it is made to hide (conceal, deceive);
- it **goes up**: 20 a rank.

The chance is the two multiplied. It is rolled first; if it goes up, it counts this roll and stays up. The button gives both ways and its number is the two weighed by how likely the ward is.

**5. Found on the way (since 2.39.39).** `choicesHeld` (mindheld.js) took `against` off every choice whenever nobody's mind was swayed. A swayed mind uses `against: true` for its own mark. CCODE-915 uses `against` for the person in the way. So a person the storyteller named against a choice never reached the button or the roll. Now only the true-or-false mark is taken off.

## Measured

Read-only, 19 saves, 156 people, 4 acts each (persuade, deceive, Majesty on them, Necessary Fiction on them), against 2.39.46:

- 624 resisting totals: **510 lower**, 113 the same, 1 higher;
- 78 with a craft always on (a working that reaches a mind);
- 142 with a reflex to try.

Examples:

- Mara Wells (L14) against a lie: 90 → 75 (Keen Appraisal r3 no longer counts for being known).
- Doss Halveck (L8) against Necessary Fiction (tier 5, made to hide): 35 → 30, reflex Stand 28 × 20 = 6%.

## In the app (stand-in storyteller, Vell's save read-only)

- Choices against Ilse: plain, "you beat them about 91 times in 100" (no Held Truth); with Weight of Truth, "about 87… If they feel your working coming and get Held Truth up in time (about 12 in 100), it is about 84."
- Receipt: "Ilse felt it coming but couldn't get Held Truth up in time."
- `craftOps` raised Held Truth on Ilse for 24 hours. Her page: "What they have up: Held Truth (rank 1): withstands any working, about a day more". The button: "and Held Truth, which they have up (about a day more)".
- The next prompt: "CRAFTS THAT ARE UP … Ilse Corvane Hathe: Held Truth (rank 1): withstands any working, about a day more".
- Vell set True Ground: "True Ground is up (about 6 more hours)", on her sheet under "What you have up".

## For Aevi and Erik to tune

`opposed` in `content/packs/core/rules/resolution.json`:

- `max` (3);
- `minHours` (1);
- `guardFunctions` (ward, shield, resist);
- `reflex`: `senseBase` 40, `attributeWeight` 3, `concealTierWeight` 6, `perRank` 20, `floor` 5, `ceiling` 95.

## Gates

HIW §608 (15 checks). §599, §603 and §606 follow the new rule (a craft only known is not counted).

## CCODE-925 — against plain words too (2.39.49)

**Erik, asked whether a craft that is up should also help somebody resist plain persuasion:** *"Yes, add it."*

A plain act (no craft on it) now deals a kind by how it is resisted (`plainWorking`, `opposed.plainKinds`):

- being talked round or pushed: **feeling** ("emotion delivered as force", warded by "a steadied mind");
- a lie or a hidden step: **deception** ("a falsehood made structural");
- met on its own ground (a race, a shove): **none**, so nothing that is up helps.

The same `answers` decides. A resist that is up stands against both; a ward or shield only when it names that kind. There is no reflex against plain words (nothing is worked on them to feel coming). A craft always on against a mind's working stays a guard against workings only.

In the app, with Held Truth up on Ilse:

- plain persuasion went from "no match for you here" to "standing firm with their presence and Held Truth, which they have up … about 88 times in 100";
- a lie: "seeing through it with their insight and Held Truth";
- a race: her agility alone.

No save holds a craft up yet, so nothing moves today. HIW §609 (5 checks).
