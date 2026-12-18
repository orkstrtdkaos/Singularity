# Proposal for Aevi: make companions count in a fight

*From CCode, 2026-12-18. Erik asked for this: "write a proposal for aevi to review." Nothing here is built. The numbers are from `forecastFight`, played on copies of the live saves, 24 fights each.*

## What is wrong

Erik's S19 says: "lone enemies that would be very hard by yourself are now easy because you have help." In the numbers, that isn't so. Having one to three people beside you leaves the fight where it was.

- Splarf with two beside him is even with a threat of 56. Alone, he is even with 56.
- Halvard 56 and 56. Vell 77 and 77. Maren 80 and 80. Silas 100 and 100.
- Only a crowd shows: Loki with ten goes from 70 to 73.

The engine already rolls each companion's craft every round (`partyRound`). It hands the result to the storyteller and changes nothing else. So you read that Corv's blow landed, and the fight didn't notice.

## Why "let their blows do damage" won't fix it

I tried that first. I cut the foe's health to as little as a third, as if companions had already done the rest. **No result moved, for any of six characters.**

A fight ends when somebody has taken three pressure. Health is rarely what ends it. Splarf's foe at threat 56 starts with 170 health and yields with 158 left.

So help has to go where a fight is decided: into the exchange.

## What I propose

**Each companion who comes forward gives you an edge on the exchange, sized by the roll the engine already makes for them.**

| Their roll | Your edge this exchange |
|---|---|
| fails | none |
| half works | +2 |
| works | +4 |
| works brilliantly | +6 |

- **Four is not a new number.** It is what a companion who reads the foe already gives you, once a fight (`foldedReadBonus`).
- **At most three count,** which is how many can come forward. Three at +4 is 12, which is the cap this kind of edge already has (`setupBonusMax`).
- **It is said on the roll line by name:** "Corv holds the left: +4."
- **What they do still matters.** A striker or a reader gives the edge. Somebody who guards takes a blow meant for you, once a fight. Somebody who heals mends you, once a fight. Both exist today for companions behind the line.

Here is what a steady edge does to the threat a character is even with:

| | alone | +4 (one) | +8 (two) | +12 (three) |
|---|---|---|---|---|
| Splarf, level 5 | 56 | 56 | 60 | 68 |
| Halvard, level 4 | 56 | 56 | 68 | 68 |
| Loki, level 11 | 64 | 68 | 76 | 76 |
| Vell, level 13 | 76 | 76 | 96 | 96 |
| Maren, level 15 | 96 | 96 | 96 | 124 |
| Silas, level 34 | 128 | 124 | 124 | 128 |

*(Compare along a row. This was measured at full health and the list above wasn't, so some "alone" numbers differ.)*

With two or three beside you, a fight that was dangerous alone becomes a fair one. A fair one becomes easy. One companion helps a little, and Silas is already at the top of the scale.

## What has to move with it

1. **Who comes for a group.** `groupPower` counts a companion as a tenth of you, up to half again. That is about right for the table above. I would measure it again once this is in, so bands that come for groups stay a real threat.
2. **Companions can be hurt.** If they count, a foe should sometimes turn on them. The rule for choosing a target exists. I'd keep it as it is and only make sure it is told.
3. **The level of a companion shouldn't matter much.** Cevaine is level 26 beside a level 5 Splarf, because she gains levels by being met: 6 at the first meeting, 26 after 82. Maren, at 15, walks with a 27 and a 31. At full strength they would win every fight alone. The flat edge avoids that.

## What I need from you

1. **Is +2, +4, +6 the right size?** Larger would be felt by somebody with one companion. At +8 each, one would do what two do in the table.
2. **Should the player choose what a companion does each round,** or keep the standing orders they have now? I'd keep standing orders. It adds no clicks.
3. **Beasts too?** Boo, Quill and Marrow would count the same way, if their card says they can fight. I think yes.
4. **Should levels from being met be slower?** It is a separate matter. It is why a companion can be five times the player's level.

## One for Erik, not for this proposal

A foe's real health barely matters in a fight, because pressure ends it first. That may be what is wanted. If not, it is its own question: more pressure to finish a strong foe, or health that counts toward it.

## If you say yes

One sitting. The roll is made already; it needs a way into the exchange, a name on the line, and the group sizes measured again. No new calls to a model, so no cost.

`Review:` CCode wrote it; Aevi to answer. `Status:` Aevi's.
