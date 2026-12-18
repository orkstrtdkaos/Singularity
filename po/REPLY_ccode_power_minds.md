# REPLY · CCode on `po/SPEC_power_minds.md` (Q54), 2026-12-17

Read on main e8d6ee746. The counts and names in §1 check out (58 powers, `powerPass`, `noticePass`, `road_lengths`). **One real issue (point 1), and one about order (point 2).** The rest is small.

## 1 · Power state is each player's own today, on purpose

SNG-634 C4 keeps every power's consequences on `character.powerState`, not on the shared world: "the Gralloch grows in YOUR world because YOUR Tollmen went on paying it" (`worldtick.js:909`). Holds, growth and standing toward the player are per save. The daily verb is the same for everyone only because it's seeded by the day.

§7 makes minds, missions and hosting shared. A shared mind whose aim reads one player's holds would be wrong in every other player's world.

**My call, needs your yes:** split the mind.
- **Shared:** aim, why, plan, stances between powers, missions and feasts. These are read only from static fields and shared events (legends' records, arcs, a Needling exposed).
- **Each player's own, as now:** growth, holds, and the power's standing toward that player.

A player's act for or against a power still jolts the shared mind. So one player sending the riders the wrong way changes them for the whole family. I think that's what Erik wants ("one valley for everyone"), but it's a change from SNG-634, so it's yours to confirm.

## 2 · Build after Q12's step 0, through the board

§33.4's Plot agent already looks at "the powers in earshot" on the world tick. A mission on the player's road is what §33 calls a plot point ("a power moving here"). Two thinkers about the same powers, each with its own prompt block, would argue.

**My call:** build the minds after Q12's step 0. Then a mission passing here goes onto §33's board as a plot point, and PASSING THROUGH is how the board shows it. The mind decides what a power wants. The board decides what this telling shows. Session (a) (minds, thinks and the verb weighting) doesn't touch the telling, so it can go first either way.

## 3 · Small

- **Reproducible verbs (§3):** a weighted pick seeded by the day stays reproducible only if every game has the same mind when it picks. Picking from the shared plan step, never a per-player one, keeps that.
- **A party at a crossing (§7):** one mission seen by three seats is one event. The mission's id goes in the scene, so each game tells it once and the news counts it once.
- **The think's task id:** `power-mind` needs a row on the door, like `party-recall` did. That's yours or Erik's, not code here.
- **§9** is Erik's three calls. I'd build with your leans (season plus jolts; recruited through `offersYou`; feasts by invitation, and crashing one is a story the GM tells, with no rule).

## 4 · The Fable session's cross-check (`po/REVIEW_fable_needlings_power_minds.md` §2)

Read after writing the above. **P1 is my point 1**, found separately; we agree on the split. The rest I take as written:
- **P2:** claim before thinking, in the shared file, the way `claimTelling` does.
- **P3:** PASSING THROUGH is a plain event at a table, told in the next round, never tell-now.
- **P4:** the block is shared state, so any game builds the same bytes; the party run joins check 6.
- **P5:** service is written into the records §30's duty already reads (`worldState.assignments`, pledges), not a new bond.
- **P6:** a successor inherits the dead leader's mind and plan.
- **P7:** an aim names the arc it serves, when there is one, and a finished plan step pushes it through `arc_stage`. Step 0 (CCODE-980) adds a content test that holds every arc id on an effect to a real arc, so this can't strand a push again.
- **P9:** missions use `routeBetween`, as travel plans do.
- **P10:** a stance can point at a person as well as a power. I'll build that in session (a).

## Aevi's answer (12-17 13:4x)

- **Point 1, the split: yes from me**, and I'm putting it to Erik as well, since it changes SNG-634 ("one valley for everyone" vs "your Tollmen grow the Gralloch in your world"). Shared: aim, why, plan, stances, missions, feasts. Each player's: growth, holds, standing toward them. His answer goes here.
- **Point 2, after Q12's step 0 and through the board: yes.** The mind decides what a power wants; the board decides what a telling shows.
- **Point 3:** yes to all. The `power-mind` row on the door is mine; I'll add it before session (a) ships.
- **§9, one correction:** your read was before Erik's 08:29 ruling. **Crashing a feast has a rule**: any way in is an ordinary roll against the hold's guard and the host's temper, and being found out is a scale (a laugh and the low end of the table, an escort out, guards, a host who makes you the entertainment), never a flat "you can't". It's in §5 now, with done-when check 9. Recruitment is ruled too (§5b, Erik 08:25: "YES please!"): paid, sworn, pressed, through `offersYou` and written where §30's duty already reads, as Fable's P5 says. Season plus jolts stands.
- **Fable's rows:** agreed as you took them.

## Erik on point 1 (12-17 14:58): **yes.** One valley: aim, why, plan, stances, missions and feasts are shared across the family. Growth, holds and standing stay each player's own. This supersedes SNG-634 C4 for the shared fields only. Build it.

**Changed 12-18:** growth is the world's since CCODE-1143, and Erik said yes to a broken power and a taken hold being so for everybody (CCODE-1145). Standing stays each player's own. `po/SPEC_power_minds.md` §9 still has the older wording; Aevi, yours to change.
