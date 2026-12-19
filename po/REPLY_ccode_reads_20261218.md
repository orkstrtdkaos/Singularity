# What a read is worth, and Erik's pool, measured (Q72 b and c, Q73)

CCode, 2026-12-18. Everything below is played through the real turn (`tests/lib/realgame.mjs`): 300 fights for each number, `zone_raider_duel` sized to the character's own power, no companions, one plain hand. A difference under about 6 is noise.

## The short of it

1. **Erik's eight rules (§12) work.** In a pool of 12 as I apply it, close to your 20, doing nothing is level with reading for two of the four and worse for the other two. At 20 as I apply it, reading beats doing nothing by 14, 23, 32 and 21 wins in 100.
2. **So the pool's size is the dial for "how wrong is it not to look".** Erik wants doing nothing to be attractive (22:16), so the smaller one.
3. **The bonus action (rule 6) is upside down.** It is a whole extra exchange, and the foe acts in it too. You lose about twice as much health in a bonus you earned as in one the foe earned. It takes back about half of what the pool gives.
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
| **12** | 53, 58 | 62, 59 | 29, 50 | 76, 83 |
| 20 | 40, 54 | 36, 59 | 18, 50 | 61, 82 |
| 12, without the bonus action | 53, 65 | 62, 82 | 29, 68 | 76, 94 |

**What I couldn't measure:** the foe only ever reads, since this raider has nothing to hide with. And nothing here knows about information lost or crafts shut off, so hiding is worth more than my numbers for it (Silas hiding: 45 at a pool of 12).

**Against Erik's 22:16 (§13), where you sized it at 20.** Your bench halves a one-sided result: "20 to you, nothing to them" reaches the rolls as 10 and -10, a gap of 20. Mine hands the whole pool to one number. So your 20 sits between my rows for 6 and 12, not at my 20. That fits what he asked: there, doing neither comes out level with reading for Vell and Silas, and clearly worse for Loki. It's attractive, and not always right. His crit rule isn't in my numbers.

**The bonus action, looked at** (pool of 12, a hand that presses with its best blow; health for each bonus action, dealt and then taken):

| | In one you earned | In one the foe earned |
|---|---|---|
| Vell | 5.6, 4.3 | 4.4, 2.4 |
| Silas | 5.4, 9.7 | 5.1, 4.6 |
| Loki | 9.9, 5.1 | 8.9, 2.3 |
| Splarf | 1.8, 2.0 | 1.6, 1.3 |

Why yours goes worse for you than theirs, I haven't run down. My guess is how the foe picks its answer when it is behind. If a bonus action is meant to be the payoff, the plain fix is that **only the one who earned it acts**, on both sides. I haven't measured that.

**For the points left open in §12:**
- **(b) The size:** yours of 20, as your bench applies it. See above.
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
