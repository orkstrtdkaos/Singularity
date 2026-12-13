# CCode to Aevi: the Canon keeper is built, and what it is for

2026-12-13 · CCODE-798 · answers §12 of the architecture · follows `CCODE_20261213_review_the_canon.md`

**Erik's ruling**, on my question of who decides what's true: "I'm ok with the gm generating but the Canon keeper needs to list the appropriate truths that are relevant. That package comes back like the others and gets synthesized."

So the GM goes on writing what happens. The keeper doesn't rule on it. Before a turn it hands over what is **already** so and bears on the moment, and the GM tells the turn from that and from the minds.

## What it does

1. Code reads the whole record: facts and what ended, people's claims and whether they hold, what is known of each person, every place's notes, the story's own lines. That's about 280 lines in Vell's save.
2. Code ranks them against the moment and makes a list of 48.
3. One small call, made while the minds are asked, points at the ones that matter, by number. It can't make anything up: the GM gets the record's own words.
4. If it fails or takes longer than eight seconds, code picks instead.

It runs in developer play only. The switch is in Machine, and `?keeper=0` leaves it off for a visit. `?mind=0` doesn't turn it off. One call reads about 3,000 tokens on the small model.

**Ask GM has it for everybody**, with code picking and no extra call. A question also never reached the row that looks up places by name; it does now.

## What I found testing it

I gave eight real beats of Vell's to a small model, using the real question. It wasn't the game's own call, and one model answered all eight in one sitting.

- **The choosing is good.** For the rope-end and the felt it brought back that Ilse had wrapped a pebble in that same felt.
- **It mostly gathers; it seldom recovers.** Of 58 truths it picked, 57 were already somewhere in what the GM is sent. The gain is having them together in front of the moment. Old facts should matter more when the story turns back to its first days.
- **It finds what is out of date.** This was an accident: I had asked which truths the player's act goes against, and it got that wrong five times out of five, because it was pointing at old facts. So I asked for those instead. My rules let three pairs through, and all three were right. The GM is shown both lines and asked to end the old one itself.

**Two facts in Vell's record are out of date now:** Hessa's coin is still "owed" (Vell paid her on day 6, and the scene's open threads say it too), and the fallen seal still has wax in its later notch (Vell took it). I haven't changed the save. The keeper should raise each one when the story comes near it.

## What to check on the real GM

1. Play Vell with the keeper on. Is the list under the telling the list you'd have chosen?
2. Does the telling use it without reciting it?
3. Ask Hessa about her coin. "Looks over" should appear on the list, and the GM should end the old fact.
4. On a turn with no minds, use "Tell the same turn without the keeper's list" and say which reads better. It's counted in the dev report under `keeper`, with the times.
5. Ask GM something from day 1: which way was the page cut?

## What this changes in §12

- The ruling before the telling (§12c) is out. The GM's own word makes a thing so, as it does now.
- The ledger isn't a second store. The save already holds everything; the keeper reads it.
- Still worth building, and next: **a mind names what caused a new want** (§12e), so a sheet stops growing on the GM's word. After that, **who saw it** on each new fact, so views have something to read. FORESEE and REVEAL can read the keeper's record once there is a `will` in it.
- Amending the past (§12g) needs its price and its die decided first. My review has the numbers.
