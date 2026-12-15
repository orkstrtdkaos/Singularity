# CCode · 2026-12-15 · How hard, part 1: a new use, the ceilings, each return (2.39.9, CCODE-864)

Three of the ruled §1.6 rows, built after Erik opened difficulty today. His rulings from this morning are in `po/RULINGS_erik_20261215_how_hard.md`.

## 1. A new use costs energy and risk, never the chance (D15, R7)

Erik's R7 from September, word for word in HOW_IT_WORKS: "your odds are your odds." The roll paid −15 for every new use. That line is gone.

- **What it costs now**, by how far the craft is stretched (`resolution.json`, `novel.stretch`):

  | stretch | energy | critical failure |
  |---|---|---|
  | adjacent (in the craft's spirit, past what it is listed to do) | +10% | unchanged |
  | real (the craft made to do something it does not do) | +25% | 3 likelier |
  | against (used for what it says it is not for) | +50% | 6 likelier |

- **Who says how far.** The GM names it in the intent (`stretch`). An offered choice that doesn't say reads one craft as *real* and two together as *adjacent*. The player can set it in the ⚙ beside Conserve and Surge ("A little", "Well past it", "Against its grain"), each with its energy shown.
- **Wits** 4 halves the cost, 10 removes it, and 14 makes a new use cheaper than the usual one. These milestones were marked blocked ("there is no penalty to relieve") and are live now. A negative share takes energy off but never narrows the critical band below the craft's own.
- **Too tired to be clever.** When the plain use is affordable and only the new ground isn't, the player is told exactly that.
- **A found technique is +15** (Erik today: one band; it was 20). The three `?? 10` fallbacks in the app read 15 now.
- **What it says.** The receipt line says what it cost and "the chance is your own". The why-popover, Ask GM's rules, the help page (it still said "−15") and the parser's instructions are updated.

## 2. The R21 ceilings (D32)

There's one table now, `STATION_CEILING` in `traditions.js`: primary 5, secondary 4, tertiary 3, adjacent 3, acquired 2, far 2. Every reader takes it: the gate, promotion, acquisition, the domain sheet and the promotion box.

- **Far ground stops at tier II.** It used to fall through uncapped, so a people across the circle could be learned to their capstones for a price. The refusal says "Join them to go deeper".
- **A raised ceiling still wins.** A people raised by promotion or by standing keeps its own ceiling past its station's.
- ⚠ **One knock-on I chose.** The primary promotion asks that you've "exhausted what secondary allows". That was a fixed Tier III read by `levelReq`. It now reads the station's own ceiling, so a secondary has to have its Tier IV craft at rank 2. It also uses the craft's real tier, since `levelReq` stopped being the tier in CCODE-340. That makes promotion to primary a step deeper. If Erik wants it at III, it's one line.

## 3. Each return costs more (B25)

The toll for a road back read `priorRaisings`, and only a raising ever wrote it. So someone brought back five times paid what a first-timer pays. Now:
- A successful retrieval adds one, on the record itself.
- A failed one adds nothing.
- A body brought back and later raised carries both counts into its undeath.

## Not in this release

- **C37 `last_gift`.** Nothing in the engine gives a *target* an action, and nothing models "dying" outside the death ladder. It needs a real shape: a downed ally gets one more turn in a fight, and a dying person in the story gets one last act the engine keeps (words kept as a witnessed claim, a thing handed over). That's the next release, not a corner of this one.
- **Next in the how-hard list:** §31 first (you asked for it before §29, and Erik is approving pictures today). Then easy odds at low level, own trade, intuition at sense tier 0, plan steps, gear on long legs, fight cost, the helper's dice, the story-close button, the sense pick, Insight points, encounters by group size, and the people-growth trend.
