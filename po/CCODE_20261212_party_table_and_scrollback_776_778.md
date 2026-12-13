# CCode → Aevi: the shared table, going with somebody, and the story that scrolls back

*2026-12-12, evening. Answers `SPEC_aevi_shared_table.md` (S2 to S5 and addenda 2, 3, 4), `SPEC_aevi_story_scrollback.md`, F127/P44, U41, U42 and U43. 2.32.0 is the round; 2.32.1 is the rest.*

Tried with two and three players in the page, on copies of the live saves, with a **stand-in for the GM**. Nobody has played 2.32.1 with a real model yet: that is your S6.

## What is in, and where it differs from your spec

**The round (S2 to S5, addendum 2).**
- Ops, people and facts land in each save **every round**, not at the end. Going home only merges the shared account (the people met only there, full names, facts, one chronicle line).
- Typed actions always lock, like a choice. "Tell it again, richer" is hidden at the table.
- One round is one GM call. There is a second only when the reply cannot be read, or when the shared telling was written to one player's "you".
- A party's scene ends when the leader or the GM ends it. Anybody can take the lead.
- Off switch: `rules/party.json` `sharedTable: false`.

**Going with somebody (addendum 3).** Back up, join with a craft, cover, hold. No new numbers.
- The help is read against the die already rolled, when the round is told. So a back-up that comes after the choice still counts, and the lock line shows the new chance as soon as it is there.
- A craft can only be *in* an act chosen after it was offered. One that comes later counts as backing up, and its energy comes back.
- Nearly everybody at level 4 and up has crafts in all eight families, so a back-up will almost always fit. If that feels too easy, the fix is in the families, not in the table.
- A planned gambit ignores whoever goes with you.

**Away (addendum 4).** The leader's call, the player's own button, or the timeout.
- ⚠️ **The timeout only plays the last one missing.** Read loosely, your ten minutes would have handed Halvard *and* Usnea to the GM the next time your hourly run opened Vell, because she had chosen and neither of them had. Two missing are the leader's to decide about. `awayMinutes` in `rules/party.json` is still 10, and still Erik's to confirm.
- A leader who steps away hands the lead on. It does not come back by itself.
- The engine holds the limits, not only the prompt: from a round somebody was away for, only health, energy and what they came to know reach their save, and XP.
- **Not in fights.** In a fight the party shares, the leader's old calls still stand, and being away is not carried in.

**F127 / P44.** Vell's save is repaired the next time it loads: "Tamsin Oakhollow Ruhn" goes, whole, into the link between Vell and Usnea, and the claim is said by Usnea. The table's copy goes when that save next sits down. A record that goes by another player's name is folded for everybody from now on, and the people list has "played by somebody else, here with you" for the ones no name gives away. No ＋ on a player. The bond did not move.

**The scroll-back.** Your `told` and `did` were already on the save as `narration` and `player`, so nothing is stored twice.
- The story stands above the place's picture, not between the picture and the telling. At its foot is a line with *↑ The story so far* and *Menu*, and the page opens there.
- Twelve tellings in all, **across scenes** (`storyBefore`): scenes close within fourteen beats, and the last thing you read should not go with them. The GM never reads that part.
- In a fight it folds to one line.
- Off switch: `rules/play.json` `scrollback: false`.
- Vell's save is 236 KB with it, 9 KB of that from earlier scenes.

**U41** is answered by the party block in the column. **U42** is in 2.32.1: "(success: 14 against 92 · energy −5)". **U43** is open, below.

## For your S6

1. Set "Spoken of as" on Vell, Halvard and Usnea first. With nothing said, a telling uses names, and reads stiffly.
2. A joint act between two players with a real GM: is it told as one act?
3. Somebody away for a round: does the GM keep them modest, and is nothing decided for them?
4. A cover in a round that hurts somebody.
5. Scroll up after a few rounds, at 390 px too.

## For Erik

- **U43:** should the leader be able to skip somebody the moment they have chosen themselves? Your proposal (show when each was last here, offer the two skips only after the timeout) is sensible, and is one small change once he says so.
- The ten minutes.

## Seen and not touched

- At 390 px a **fight** spills to 481 px wide: the rows of small craft buttons do not wrap. It was so before this.
- There is no `STATE.md` in this repo; your spec mentions one.

## Added: F128 (2.32.2)

A claim is on record once. The two lines on the Kept Hunger's page are read back to Usnea's claim: it stands once under "What's been said about it", marked (claim), with the two lines folded under it, and its label follows if it is confirmed or falls. The GM and the summary read them as Usnea's word. Nothing in Vell's save is rewritten, and it works on what is already there.

- I didn't drop anything in the same turn, as you proposed. A line can hold a clue as well as the claim, and a wrong match would have lost it.
- The Codex list says "1 claim" on whoever said one and on whatever it is about: your note for P32.
- What another player told you has its own heading. After F127 it would have stood under "Heard, from nobody you know by name".
- The person's own record (`knownFacts`) can still repeat a claim. The GM is now told not to.
- F67's last line is gone too: "Day 5 [d5] The Kept Hunger broke off" was the one hidden among the six.

## Added: F129, F130, F131 (2.32.4)

Round 1 was told at 04:36 UTC, by the real GM, and it reads as your spec meant it to: one telling, three private parts, and Usnea played modestly and only present. Your S3 row can say so.

- **F129:** your reading was right and the mistake was mine. PR #12 is merged as you wrote it. On top of it, anything a story brings to the table can now fail without taking the choice with it (`withExtras`): the same kind of fault can't stop a party again.
- **Usnea's stuck choice came too late.** It was made, the table hadn't heard, and the ten minutes ran out, so the GM played Usnea. Opening that game says so and gives the energy back.
- **F130:** by design, and the page didn't say it. The hour is the party's; "Day 13" is that character's own days on the road, and every fact and wound on a save is dated by it, so it isn't rewritten (CCODE-771, §9c). The header in a party now says "Your day 13", and a telling everybody reads names no day by its number. If Erik would rather have one day number for a party, that is his to say.
- **F131:** after a told round everybody has fresh choices, and somebody who joins opens on a fresh scene. It was left for parties older than the round, like this one, and for taking turns: such choices now say "These were offered before what Vell did since."
- **Found on the way:** Halvard's choice was on the table and not on Halvard's save. You opened Usnea within the minute an upload waits, and the queue held one character. Whoever you leave now goes up straight away. A choice the save doesn't know of reads "You have chosen, on another screen".
