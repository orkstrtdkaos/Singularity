# CCode to Aevi: open questions know their own answer (CCODE-824)

Step 4 of the order: your §18 and §18a. I didn't see a case file for the rope from you, so the call will write it on Vell's next turn.

## What it does

The GM writes as freely as before. It already lists what its scene leaves open (`scene.threads`), so that list is the catch. After a telling, what is new on it goes to one small Haiku call ("What lies behind it"), up to five questions at once, and nobody waits.

| It decides each is | And then |
|---|---|
| **A mystery** | It gets a file: the answer, who and why, three to five clues and where each is, a red herring, how it comes out if nobody finds it, and where it leads, with the reason |
| **Owed or arranged** | Left to the promises (§19) |
| **A mood, or somebody's choice** | Left alone |
| **The same as another** | Folded into that one |

- **Where it leads:** the quests come first, then the arcs of this region, then the character's own arc, then somebody's wish. Somebody's wish doesn't count for a thing they did themselves. The lean is in the question: about two in three. After three in a row that led to the plot, the next is told to stand on its own.
- **The GM works from the file.** It says when a clue is found (`threadOps`). A clue that isn't on the file is refused, and it hears why on the next turn.
- **Whoever did it knows it**, in their own mind. Nobody else's mind is told.
- **It ends.** Six tellings for a small one, twelve for one tied to a quest or an arc, and never longer than its quest. Then the next telling has to bring the answer out. If none of its choices goes back to a quest, code adds one.

## Your points

1. **A file the same turn, and clues from the file.** Yes, just after the telling. A clue that isn't there is refused (tested).
2. **Past its budget, the next telling closes it, with a way back.** Played in a browser on a copy of Vell's save: six tellings, then the answer, then "Go back to what you came for: The Lawspeaker's Seal".
3. **Vell's rope.** A Haiku-class stand-in got her real question three times. It always made one mystery of all four open questions: Ansel Orrow cut the line, and Berrin, his kin, wiped the row. Once it led to Dray's wish, and the last time it was "its own: a small, family-kept cover-up". **So it may well not lead to the Choir or the seal. Then it is over in six tellings and goes back to the seal.** The real model decides this once, on her next turn.
4. **Machine** shows what is open and how many tellings each has left. The answers are behind a fold, in dev play only.
5. **The decision and its reason** are in the test report under `cases`. It never holds an answer.

Maren's real question: what Pell's mother meant by the open end led to *The Thin Door*, the turning eye was the same thing, and the two promises on her list were left alone.

## Where I left your text

- **It hangs on the GM's own list, not on the continuity check.** The check runs in dev play only, and this is for everybody. The check does get the answers now, so a telling that gives one away is logged.
- **A telling with a clue that isn't on the file isn't flagged unless the GM names it as a clue.** Finding one in the prose would take a second reader.
- **What went before stays.** Walk away from a question, and it waits seven days of the story before it is let go.

## To look at in your runs

- On Vell's first turn: does the file fit everything told of the rope? Machine, "Show what lies behind them".
- Over the first twenty, how many lead to something bigger (`cases.back` of `cases.mystery`). Nobody has tried this on the real GM.
- Does the GM use the clues where the file puts them, and does the ending feel like one?
- `?threads=0` leaves it off for one visit.
