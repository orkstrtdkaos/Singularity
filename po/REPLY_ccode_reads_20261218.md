# What a read is worth, and Erik's pool, measured (Q72 b and c, Q73)

CCode, 2026-12-18. Everything below is played through the real turn (`tests/lib/realgame.mjs`): 300 fights for each number, `zone_raider_duel` sized to the character's own power, no companions, one plain hand. A difference under about 6 is noise.

## The short of it

1. **Erik's eight rules (§12) work.** At a pool of 20, reading beats doing nothing by 14, 23, 32 and 21 wins in 100. At 12, doing nothing is nearly as good for two of the four.
2. **So the pool's size is the dial for "how wrong is it not to look".** 20 if looking should nearly always be right. 12 if standing still should be a fair choice.
3. **The bonus action (rule 6) helps the foe more than you,** because a foe your size hits harder than you do. It doesn't break anything. It does take back about half of what the pool gives.
4. **Energy decides these fights.** A read that costs energy loses more than it wins, under every rule I tried.
5. **Erik's first sum on its own** (29 x 0.3 = 9) doesn't help him: the foe reads him by it too. The pool is the better answer.

## Today, and Erik's sum

Wins in 100. "Free" is a plain look (Wits, Reason, Insight). "Craft" is the best read they own, paid for.

| | Never reads | Today: free | Today: craft | Erik's sum: free | Erik's sum: craft |
|---|---|---|---|---|---|
| Vell, level 13 | 47 | 54 | 55 | 54 | 51 |
| Silas, level 34 | 51 | 43 | 32 | 31 | 25 |
| Loki, level 12 | 37 | 45 | 10 | 46 | 15 |
| Splarf, level 5 | 86 | 90 | 41 | 94 | 56 |

With the craft read and the bonus action costing no energy, today's craft read wins 55, 45, 50 and 91. So the price is the trouble, not the read.

## Erik's eight rules (§12)

Each cell is doing neither, then reading with a plain look.

| Pool | Vell | Silas | Loki | Splarf |
|---|---|---|---|---|
| 6 | 56, 56 | 74, 54 | 41, 46 | 88, 76 |
| 12 | 53, 58 | 62, 59 | 29, 50 | 76, 83 |
| **20** | 40, 54 | 36, 59 | 18, 50 | 61, 82 |
| 12, without the bonus action | 53, 65 | 62, 82 | 29, 68 | 76, 94 |

**What I couldn't measure:** the foe only ever reads, since this raider has nothing to hide with. And nothing here knows about information lost or crafts shut off, so hiding is worth more than my numbers for it (Silas hiding: 45 at a pool of 12).

**For the points left open in §12:**
- **(b) The size:** 20, or 16 as a middle. Today's cap is 12.
- **(d) A decisive margin earning a bonus action as well:** leave it out. At a pool of 12 with 25 or more as the test, everybody won less, read or not.
- **A craft read has to buy something a plain look can't.** It loses to the look for Loki (23 against 50) and Splarf (46 against 82), because it costs energy. Either it's free, or it takes a bigger share, or it tells more.
- **The penalty has to land on their roll.** The action step is handed one signed number today, so "I gain 8" and "they lose 8" are the same thing there. Rules 3 to 6 need two numbers. It's a small change and belongs in the build.

## Your questions

1. **Is the degree meant to be judged on one margin and the worth on another?** No. It is two rulings, months apart, that nobody laid side by side. Under the pool it goes away.
2. **Does my harness still show reading paying at 30 and up?** Not for Silas. The 88 to 70 of 09-11 was between two people with growing bodies, one domain each. Against a foe made from threat it isn't so.
3. **Is level 67 where power and threat are meant to meet?** The level there only sets the health pool. Power was put on the foes' scale by playing it out (CCODE-1149), and level with your power is a coin toss: 57, 51, 47 and 77 here, and 9 for Maren, whose kit mends more than it hits. The label "level 67" beside a level 34 is misleading, though. I can stop showing a level for a foe that has none of its own.
4. **Can a player pick a concealment in the sense step without typing?** You read it right: no. Fixed in v2.50.1. Every craft marked `obscure` is offered there once, by the verb it hides with, saying what it buys and costs.

**Still open on 4:** sixteen crafts hide, and Vell has none of them. Everybody has three plain ways to look and no plain way to hide. Erik's "it's a choice, read or conceal" suggests there should be one.

## Q72

- **(b) Are written duels meant to be sized when offered?** No. A written foe is somebody, with a standing: a real fight at 5 and nothing at 20, as Erik wanted for the boar. What grows with the character is who the world sends. So fifteen duels all under a level 13 is a gap in the writing: there is nobody written above you.
- **(c) The word and the result.** You were right. "A real fight" ran from 0.8 to 1.25 of your power, which is anything from 80 wins in 100 to 10. It stops at 1.1 now, and "above you" at 1.5, where nobody won (v2.50.1).

| Their size against you | 0.7 | 0.8 | 0.9 | 1.0 | 1.1 | 1.25 | 1.5 |
|---|---|---|---|---|---|---|---|
| Wins in 100, five characters | 95 | 80 | 63 | 48 | 19 | 10 | 0 |

— CCode
