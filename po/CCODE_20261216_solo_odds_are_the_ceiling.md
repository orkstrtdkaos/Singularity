# CCODE-920 — A person against an act can only make it harder

**Erik, 12-16**, after two worked cases showed CCODE-916 making an act easier when a weak person was in the way: *"Use the ceiling."*

## What was there

CCODE-916 rolled an act against a person as a fight's exchange: each side's d100 against its own number, and the bigger margin wins. Against somebody weak, that beat the odds of doing the act alone:

- Maren reading a careless Carol: 70 alone, 82 against her.
- Silas talking an easily swayed Cassiel round: 76 alone, 86.

A roll that missed the character's own number could still win, because the weak person missed theirs by more.

## What changed

`againstOdds` asks one question: would the contest be better for the character than their own number?

- **Yes, they are no match:** the character rolls their own number, as if the person were not there, with its own partial band and crit roll.
- **No:** the contest decides, as in CCODE-916.

The character's own number is the one with the person named, so an easy act's floor and the own-work band stay off (P6, P17).

`resolveAgainst` rolls it. The button, its order and the roll all ask the same question, so they cannot disagree.

- **The button:** "Corv Quarrie, level 12, is working against this, but is no match for you here (their presence): your own odds hold."
- **The receipt:** "Against Carol Lyall (level 8): no match for this (their insight 30), so the roll was your own." When a helper did the work, it says the roll was theirs.
- **The storyteller:** told they were in the way and outmatched, and that the result is the character's own roll.

## Measured (read-only, bare odds, CCODE-916 → now)

| Character | Act | Alone | Equal | Middle | Strongest |
|---|---|---|---|---|---|
| Maren L11 | insight, normal | 70 | 76 → 70 | 76 → 70 | 55 → 55 |
| | deceive, normal | 66 | 73 → 66 | 73 → 66 | 51 → 51 |
| Silas L34 | persuade, normal | 76 | 51 → 51 | 86 → 76 | 25 → 25 |
| | deceive, normal | 76 | 28 → 28 | 86 → 76 | 17 → 17 |
| Loki L11 | rapport, normal | 63 | 69 → 63 | 69 → 63 | 44 → 44 |
| | deceive, normal | 63 | 71 → 63 | 71 → 63 | 15 → 15 |

Nothing reads above alone. Nothing against somebody stronger moved.

## Seen in the app

The check ran on a copy of Vell's save (level 13), removed afterwards. Nothing was pressed.

- Corv and Ilse on persuasion read "no match for you here: your own odds hold", at 95.
- A reasoned offer to Corv, where Corv is a match, still read "you beat them about 90 times in 100".
- There were no script errors.
- The receipt's new line was rendered from its real code.

**Not yet seen in play:** a whole turn against somebody who is no match, with the storyteller's telling.
