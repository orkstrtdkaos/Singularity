# CCode · 2026-12-15 · How hard, part 2 (2.39.11, CCODE-866)

Built from Erik's rulings of this morning (`po/RULINGS_erik_20261215_how_hard.md`). Each of the five is marked ✅ there.

| Row | What was built | Where |
|---|---|---|
| **P6** starting odds | An easy act with nobody against it lands at least **65**, and a very easy one at least **80**, however green the hand. Normal, hard and very hard keep what they are. An opponent's threat is never floored, and exhaustion still bites below the floor. The breakdown shows it as its own line: "easy work: at least 65". | `resolution.json` `easyFloor`; `engine/resolve.js` `successChance` |
| **P17** one's own work | Work the background taught, with nobody against it, is easy, or very easy when it's routine. The GM marks it `"ownWork": "trade"` or `"routine"` on a choice. The parser marks it on a typed act and on a plan step, and both are now told what the character's days are made of. The rules make it so: "easy: your own work". It never lowers a band, never applies with an opponent in it, and never to a new use of a craft. | `resolution.json` `ownWork`; `resolve.js` `ownWorkBand`; `gm.js`, `gambit.js`, `choosing.js` |
| **U48** a gut read | Sense tier 0 is no longer blind. It is a gut feeling that speaks at the ends: "Your gut says this is a long shot" below 20, "Your gut says you can do this" at 80 or more, and "Your gut can't call this one" between. Tier 1 (training) adds the middle (doable or risky) and keeps the same ends. It gives words, never a number. | `resolution.json` `senseTiers[0].intuition`; `engine/sense.js` `renderSense` |
| **U50** plan steps | A step that would be free and unrolled outside a plan is the same inside one. It isn't rolled, costs no energy, is never the weakest link, and is told as "done, no roll". The plan parser now marks `trivial` the way the typed-act parser does. | `engine/gambit.js`; `app.js` (the plan's energy, its rolls) |
| **F37** travel gear | A "travel" tag earns road gear's help only on a journey leg of a day or more. A waterskin no longer aids a walk down a causeway or a ferry crossing. "Weather" and "survival" still count wherever the GM names them, which covers dry country and bad weather. | `resolution.json` `baseChance.aid.longOnly`; `engine/inventory.js` `aidTags`; `app.js` `gambitCtx` (a leg's days) |

**Found on the way: a threat beside a band was lost.** In an encounter, the threat was added onto the act's difficulty, so a band and a threat together made a band called "easy12". The roll read that as an unknown band (normal), and the threat was lost. The threat now rides beside the band as its own line. This mattered more once easy acts are floored, because the floor must never reach a fought act.

**Choices I made** (change any):
- I set very easy's floor at **80**, one band step above easy's 65. Erik's target only named easy.
- I set the gut read's ends at **20** and **80**. They're in `senseTiers[0].intuition`.
- The gut read uses the true chance, coarsely. Insight already sharpens it, because the insight rank adds to attunement. I didn't add a separate attribute-only read, since that would be a second number saying something different from the first.

Checked: §552 (18 checks); smoke 346 (the bands' spread is read without the floor); §439, §440.
