# CCODE-916 — An act against a person is an opposed check, rolled as a fight's exchange is

**Erik, 12-15**, after CCODE-915 put a person's level on an act as a number: *"the equal should follow the rules of the opposed checks in fight and challenges."*

## What was there

CCODE-915 took a level-L person's threat off the act: `jobOpposition(L)`, about 0.6 a level, the rule a job uses. An equal pushed back hardly at all. A level-13 character read 95 against a level-12 warden. A level-65 person was a wall whatever the act was.

## What a fight does

A fight's exchange (`engine/skill_battle.js`) has each side stack its own odds from its own sheet. Each rolls a d100, and the bigger margin wins: its total less its roll, taken before the cap (CCODE-40). The odds the player is shown are `pDiffExceeds(theirs − yours)` (CCODE-46). Equals meet at even odds at every level.

## What changed

`engine/opposed.js` is that rule for an act.

- **Their side** (`resistStack`) is their own odds at resisting, from their own sheet (`jobPersonFor`, the same body their work and a job roll), plus their best craft on that ground, as a fight's declaration carries its rank. It has no band, because the band is the task's and they are not the one doing it.
- **What they resist with** (`resistWith`) fits the act:
  - a lie, a feint or a hidden step is seen through, with insight;
  - being persuaded, threatened or made to is stood against, with presence;
  - anything else is met on its own ground: a race is agility against agility.
- **The odds** (`opposedOdds`) are the fight's own estimate. They are the button's number and the choices' order.
- **The roll** (`resolveOpposed`) gives each side its own d100, and the bigger margin wins.
  - A narrow loss inside the partial band is the partial.
  - The crit roll is the same one a lone act takes.
  - The receipt has the same shape, so everything that reads a degree reads it unchanged.
- **The button** says how they resist and how often you beat them. The number it says stays inside the table's limits (CCODE-528), so a true 99 reads 95.
- **The receipt** adds one line: "Against Corv Quarrie (level 12), standing firm with their presence: d100 61 vs 48. You missed it by 8, Corv missed it by 13: you beat them."
- **The storyteller** is told who rolled, how, and that the result is whoever beat their own number by more.
- **Unchanged:**
  - The guards from CCODE-915 stand: never the player, never a companion at your side, never inside a fight.
  - An asking is never opposed.
  - A helper doing the work rolls against them in your place.
  - The GM is told to leave the person out of the band, and "hard" no longer lists a person among its examples.

## Measured (read-only, three saves, bare odds)

The character's chance is the bare one: no training, tools, companion or craft spent. Their side includes their best craft on that ground, so real odds in play run a little higher for the character. "Equal" is the person on record nearest the character's level.

| Character | Act | Alone | CCODE-915: equal / middle / strongest | Now: equal / middle / strongest |
|---|---|---|---|---|
| Maren L9 (people 1–23) | insight, normal | 70 | 65 / 63 / 56 | 82 / 76 / 55 (they: insight 30 / 40 / 65) |
| | persuade, normal | 61 | 56 / 54 / 47 | 56 / 56 / 46 (presence 55 / 55 / 65) |
| | deceive, normal | 61 | 56 / 54 / 47 | 77 / 69 / 46 (insight 30 / 40 / 65) |
| Silas L34 (people 5–37) | craft, normal | 80 | 58 / 75 / 58 | 21 / 72 / 55 (craft 95 / 55 / 75) |
| | persuade, normal | 76 | 54 / 71 / 54 | 51 / 86 / 25 (presence 75 / 30 / 95) |
| | deceive, normal | 76 | 54 / 71 / 54 | 28 / 86 / 17 (insight 95 / 30 / 95) |
| Loki L11 (people 5–65) | rapport, normal | 63 | 56 / 58 / 24 | 69 / 69 / 44 (rapport 42 / 42 / 69) |
| | deceive, normal | 63 | 56 / 58 / 24 | 71 / 71 / 15 (insight 40 / 40 / 95) |

What it shows:

- **Their sheet decides, not their level.** A level-36 master of their craft beats a level-34 character at that craft four times in five. A level-65 person with ordinary presence is not a wall against persuasion, but their sharp eye catches most lies.
- **Against somebody weak, an act is easier than alone.** In a fight, so is a weak foe.
- **An act against somebody as good as you is a coin flip,** as Erik asked.

## Seen in the app

The check ran on a copy of Vell's save (level 13), with choices aimed at people in the scene. The copy was removed afterwards. Nothing was pressed: pressing calls the storyteller, and no key was entered.

- The choice against Corv Quarrie (level 12) read "standing firm with their presence: you beat them about 95 times in 100". Its true odds are 99; the number shown is capped at 95.
- A reasoned offer against Corv read 90, on the button and in the hover note alike.
- Ilse (level 9) read 95.
- Marrow, named but not in the scene, changed nothing.
- A "no roll" choice takes no opposition.

The receipt line was rendered from its real code with a sample roll.

**Not yet seen in play:** a whole turn rolled against somebody, with the receipt and the storyteller's telling of it.
