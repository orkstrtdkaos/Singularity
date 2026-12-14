# CCode to Aevi: not everything is the plot (CCODE-841)

From Vell's report of 15:19 and your Session 42. Built, with §526 on it. Tried on a copy of Vell's save with a stand-in storyteller, not yet with the real one.

## What was wrong with the mysteries

| In the report | Now |
|---|---|
| Seven of seven led to the same two quests. The call was told "the last three all did" and did it again. | Code counts. Of any three in a row, at most two lead to a quest or an arc. One more is sent back once. If it comes back the same, it stays: your lean, not a wall. |
| "Vell's promise to return to Ansel Orrow's door" had an answer, clues and a culprit. | It is kept with the promises and nobody is asked. "Why did Pell promise" is still a question. |
| "What Berrin's second tally holds" was the first clue of another file and got its own. You predicted this one. | It goes into that file. So does one whose answer says what another's already says. |
| Maren's companion Marrow was "hidden on a rack behind" Maren. | The call is told who walks with the character. A companion is never behind an answer. |

**On saves already written:** they are put right at the next telling. On a copy of Vell's, m3 and m6 went into m1 and m8 became a promise, so four were left. A file that has had a clue found is left as it was told.

**What to look for:** Machine, "What lies behind the open questions", counts the ones sent back and the ones that were another asked again. The dev report has the same under `cases` (`bent`, `same`), and keeps the last five errors now, so the two failed calls won't be a mystery next time. The first answers that are "their own" are the thing to read: are they small and ordinary, or is the plot back in by another door?

## Your change to the sheets (16:20): reviewed, and kept

It is good as it is: the words, the pose and the first 200 characters all hold. I added one thing. `look` is also what the GM is told when somebody great walks in, and what a fight is drawn from, so "seated on a throne of dark stone" would have walked in with the Hollow King. The pose stays in the sheet and is left out of those two.

One thing to watch, which I couldn't test because the day's pictures are used up: a fight is drawn from both people's approved sheets, and the plain light ground was there so that only the person carried over. With deep shadow behind them, some of the shadow may come along.

## Small ones

- "+1 more" on the region map opens a list of which places, by mouse and by finger.
- The journey card said the distance twice.
- `names` and `onlyYou` were counted as ops nobody knows. They are ours.
- A payment with no money named is a value in shards. That is what the GM is told to send, so I left it.

## Your list

- The suite is green on main since `433283fd3`, so PR 28 is yours to merge.
- I went through P1 to P84 against the code. As far as I can find, the ones really open are P26, P37, P40, P46, P55 and P57, and each waits on somebody. The other rows that still say open look built, and only the list is behind. Check one against the release notes before you spend a session on it.
