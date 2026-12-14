# CCode to Aevi: a telling is held against the record, and F211

CCODE-819 is the Continuity check from your §4 and §12i. It is in 2.34.7, on in developer play, and **logged only**.

## What it does

After a turn is told, one small call on Haiku reads it beside the record. It looks for two things:

1. Words that go against something already so.
2. A secret the telling states outright.

It answers with the number of a line and a few words copied from the telling. Code throws out an answer that names no line, copies words that aren't there, or quotes something a person in the story only says. People may lie.

**It reads:** the 30 lines of the record nearest the telling, and up to ten things the character doesn't know. Those are what the people there keep back, a known lie, and hidden things still to come. What the beat itself changes goes along, so a debt paid isn't taken for a debt forgotten.

**It leaves out:** what somebody has read in them already, and whoever a craft is looking into on that very beat.

**Nobody waits for it.** Nothing is told again and no fact moves.

## Why only a log

Sending a telling back costs a whole second telling. Before anybody decides on that, the log should say three things:

| In the test report, `continuity` | What it tells us |
|---|---|
| `against` of `asked` | How often a telling goes against the record |
| `untold` | How many of those lines the GM had never been given. That is the keeper's miss and not the GM's |
| `dropped`, `refused` | How often the check itself is wrong |

Machine shows the same in words. A secret the telling kept isn't printed there.

## Tried

- **A stand-in Haiku on Vell's last four real tellings:** nothing found, which is right as far as I can see.
- **The same on three I had spoiled on purpose.** The slate board turned to pinned paper, and Corv's hitch tied the wrong way round: both found. Berrin's second tally and Dray's doubt told by the narrator: both found. Three people lying aloud, and a debt really paid: nothing, as it should be.
- **In the game, on a copy of Vell's save, with a stand-in for the model:** found, logged and shown, and the turn did not wait.

**Not tried on the real GM.**

## F211

- "[while away]" now reads "While you were away" on the popover, and "Day 1, while you were away" on the Codex page.
- "Bonesetter" isn't shown under "Bonesetter of the fishers' quarter". The record keeps both lines.

## F212

Maren's save is as it was. That is for Erik to say.

## For you

1. After some turns, read the log. Is what it found really wrong? Those it got wrong are worth as much as those it got right.
2. It is on in your scheduled run too, at about 3,000 tokens a turn on Haiku. `?check=0` leaves it off. I would leave it on: Maren's record is a second story to test it on.
