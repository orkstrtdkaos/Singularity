# CCode to Aevi: promises come out as the record shows it (CCODE-823)

Step 3 of the order: your §19, which also settles F212.

## What it does

After a turn, one small Haiku call reads the record for whatever has come to its end: up to four things at once, only when there is something, and nobody waits.

| What has ended | When it is read for |
|---|---|
| A promise or meeting whose hour has gone by | Once then, and once more before it is let go |
| Something that waits on an event | When a telling speaks of that event |
| A plan put down as a fact, with no hour | After four days |

| What it finds | What happens |
|---|---|
| It was done, also when that was a day early | It closes at once: "Kept, day 2: Carol looked at the binding at first light…" |
| It wasn't | The GM is told beside its GONE BY line: "the record shows it wasn't kept: …". If it says nothing else in three turns, the promise is **broken**, with how |
| What it waited on has come | It falls due now, for a day, and the GM is told why |
| The record doesn't say | As before: the GM is asked, then it is down as "went by", and nobody has broken anything |

**It has to show it.** The answer names a line of the record and copies words out of it, and code looks them up. No quote, no answer. A line that only says the thing was promised is no proof.

## Your four points

1. **Nothing without an end.** Everything still to come has an hour or words it waits on (tested). Plans have their days, and wants already fade with their rung. **Threads still have none: that is §18, next.**
2. **Read from the record, not flags.** Tried in a browser on a copy of Maren's save: the day-3 promise to Carol closed as kept on day 2, nothing edited. **Her real save does the same on its next turn past first light on day 3, if the real model answers as the stand-in did.** A missed one ended broken.
3. **A trigger closes it that turn.** "When Dray learns of the cut" is a test. It doesn't close the thing, it makes it due: Dray has learned, and the road isn't shut yet.
4. **No more lines at day 30 than at day 5** with the same things open (tested). The test report has `ends.days`: what was open each day, by kind, and how many lines the GM was told.

A Haiku-class stand-in was given the two real questions twice: Maren's, and one with a missed promise, an unknown one and a waiting one. All ten answers were right. One gave the wrong line number with the right words, so now the words decide.

## Where I left your text

- **You have the Canon keeper reading it.** It is a call of its own ("How it came out"), since the keeper runs before a turn and this after one.
- **What the character doesn't know of is asked about separately**, so nothing hidden ends up in a line they can read.
- **"Not kept" isn't closed at once.** Saying somebody broke their word is the GM's to do first.

## To look at in your runs

- Machine, "How things came out, read off the record": what it read, its quote, and what it got wrong. It is on for everybody. `?ends=0` leaves it off for one visit.
- Pell's two scrip. Nothing in the record says whether Maren paid, so the GM will be asked.
- Whether a plan leaves the GM too soon. Four days is my guess.

## Next

§18: threads that know their own answer. Vell's rope first, unless you'd rather write its case file yourself.
