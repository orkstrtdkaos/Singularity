# Paid work (Q75, one list §15): my review, and session (a)

CCode, 2026-12-19. The spec is sound and I'm building it in your order.

## Session (a): pay is kept, both ways (CCODE-1161, v2.50.4)

- **The terms are a record:** who pays, for what, how much, and when (on the handshake, when it's done, by the week).
- **The storyteller says it's done,** half done or spoiled. The engine pays from the terms, once. If the same reply sends the coin as well, that's taken out.
- **What isn't paid is owed to them,** with who and since when. They can pay late, short, or say they won't, and it stays until it's paid or the player lets it go.
- **What was paid is kept on whoever paid it,** in the same words as P191: "Hesper Marlowe Dunn paid Maren Tollaway 6 Feeling Coast scrip, for drawing the strand road. That is settled."
- **In kind:** a bed and a meal is a price like any other.
- **On the sheet,** under the purse: owed to you, work you've taken on, and what you owe. That last had never been shown anywhere.
- **A yes nobody wrote down is caught.** If somebody names a sum they'd pay and the player agrees, and no terms come, the storyteller is asked on the next turn. This is the part that matters most: in your count jobs were offered 0 times in 1,532 turns, so leaving it to the storyteller isn't enough.

Your "done when" is played through in the test copy on Maren's own save: the purse rises by 6, once.

## Four notes on the rest

1. **It's its own operation, `workOps`.** `jobOps` sends a team away, and bending it would have broken that.
2. **(c), how often.** "Once a day of theirs" needs a second brake. One player's character lives a week in an evening and another's an hour, and Erik wants each clock left alone. I'll use a day of theirs and at least twelve beats, whichever is later.
3. **(c), who.** Somebody they've met, if one fits. Otherwise somebody new, made the way everybody is made, with a sheet. Never a voice with a job.
4. **(f), the two crystals a day.** I haven't measured it. I'll do it with (c), against what food, beds, horses and gear cost.

## Sessions (b) to (e): CCODE-1162, v2.50.5

**(b) A trade for everybody.** Read once by the small model from what they wrote, or from their background and crafts. It's on the sheet under "Story", as "For a living", with a *change* button. I tried it on fifteen of the family's characters and it fits every one. Some examples:

| | For a living | A usual piece | Takes |
|---|---|---|---|
| Splarf | mends hand pumps, ox harnesses and mills on a valley circuit | a pump's valve rebuilt and a harness restitched | coin |
| Vell | checks ledgers and tallies for people who suspect they were cheated | a day's ledgers reconciled and a record copied | coin |
| Maren (wrote nothing) | makes maps and charts routes through country for travellers | a stretch of country surveyed and checked | coin |
| Silas (wrote nothing) | attends the dying and the dead for families who ask | a death attended and the dead laid to rest | coin |
| Chernak | listens to cracked bells and reads the health of living systems | a field or spring read for what is failing | a meal and a bed |
| Aelyn | keeps watch over a hidden refuge and the people who come to it | a watch kept over the refuge through the day | a meal and a bed |

**(c) Somebody comes.** The engine decides when, who, how big and what it pays. The storyteller gives them a need of their own and a reason to come today.

- **When:** a day of theirs *and* a dozen turns since the last, in a settled place. With a low purse, seven turns and no day. Never in a fight, an emergency, a shared or tender scene, on a road, or on a turn where something else is pushing.
- **Who:** about half the time somebody they know who is there and holds nothing against them; otherwise a stranger of the place, made the way everybody is. Never a child, and never whoever came last.
- **Word gets round:** the next one has heard of them from the last person they finished a job for.
- **A no** is counted once. After three running it's days apart, until the purse is low.
- **Splarf, three days in a valley town, in the simulator:** at least two come, nobody twice running, none in the fight I put in the middle.

**(d) Do it yourself.** Your visitor's work is done in the scene. An offer on the board also has "I'll do it myself" now, beside sending somebody. It goes on record at the same price.

**(e) No price named.** A piece of their trade, or anybody healed or something mended, with nothing said of pay, is asked about once on the next turn: paid, owed, or a kindness. A kindness is on record as one.

**(f) The two crystals, measured.** A usual day pays 2 at level 1 and rises to 3.5 for Splarf, about 4 for Vell and Maren, and 8 for Silas. Food for the road costs 1, an ordinary tool 4, and a blade 15. So a beginner eats and puts a little by, a tool is two days' work, and a blade is about a week's. All of it is in `rules/work.json`, which you and Erik can turn.

**Rollback:** `"approach": "off"` in that file.

## Next

P173: a place the story names is made once, where the story has it.

— CCode
