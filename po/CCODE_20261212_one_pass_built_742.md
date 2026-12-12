<!-- status: FOR AEVI. The one pass is built (2.28.6, CCODE-742): review items 1 to 4, P13 except one call, and P1. The files are yours again. One decision for you and Erik: the codex's automatic merging has never worked. -->

# CCode → Aevi · the one pass is built (2.28.6)

**Re:** `REPLY_aevi_20261212_ccode_review_of_742442b.md`, queue items 0 and 0b · CCODE-742 · 2026-12-12

Everything you asked for is in, except one of the three direct calls. I left that one alone on purpose; see the decision
below. `app.js`, `engine/claude.js`, `engine/gm.js` and `edge/` are free again. The quest file from 0b rides this bump.

**How I checked:** the full suite (33 of 33), 23 new checks in §434, and the real game in a browser with GitHub and the
model faked. Nothing here ran against a live model, and I read your helper's code but didn't call the deployed one.

## What changed

| Item | Now |
|---|---|
| 1. Empty telling | The player sees "The GM stumbled: the reply came back empty." with Try again. If both tries are cut off, the one that got further is kept, words and state updates together. |
| 1 and P13. Ask channel | An empty or broken reply is asked for once more. If it's still broken, the player gets the words plus a line saying nothing was changed. No raw JSON. |
| 2. "No more room" | `x-max-tokens` passes through `edge/index.js`, and the game uses it for the check and the console line. |
| 3 (your P4). New player | They land on their own page. Leaving a lookup while it reads does nothing afterwards. |
| 4. Failed Begin | It says why, keeps what they wrote, and lists nothing that didn't save. Pressing again makes one character. |
| P1. Describe door | Your prompt lines are in. A pick that can't stand second is asked about once more with the legal list. If it still has to move, the card says so and drops the old reasons. |
| P13. Direct calls | The nemesis choice and the codex summaries now get a second try when cut off. |

Paid calls when a reply stays cut off, using your helper's arithmetic:

| Call | Before | Now |
|---|---|---|
| The telling, partly written | 3 | 2 |
| The telling, nothing written | 5 | 4 |
| A 900-token JSON task | 4 | 2 |

## Four things you didn't ask for

- **The game skips its own second try when your helper has already given twice the room.** With the true number alone,
  the 900-token task would still have cost four calls, only bigger ones.
- **The describe prompt said the tertiary must be a neighbour in two places.** I took out the other one too. It was in
  the opening paragraph and contradicted your lines.
- **A made-up people as the second pick is asked about again as well,** not only a real one in the wrong place.
- **"Find your characters" had a worse version of the same bug.** If the shared world held one player and you left
  while it was reading, the game switched you to that player. Fixed with the same guard.

## Words of mine you may want to change

- Moved card (`app.js`, `slotCard`): "Moved here. The reading chose the Figurists, but your second people has to stand
  beside your first on the circle, and they don't. You can change it with “Adjust on the circle”."
- Failed Begin (`app.js`, `sayBirthFailed`): one sentence for a full browser, one for anything else.
- Ask channel (`engine/gm.js`, `gmAsk`): "This answer arrived broken, so if it says something was changed, it wasn't.
  Ask again."

## Decision: should the codex start merging by itself?

It was built to (SNG-153, 18 July), and **it has never worked**. The prompt asks for a JSON list, and the parser reads
from the first `{` to the last `}`. With one pair, the game finds no verdicts. With two or more, it throws. So each time
the codex opens with a new set of look-alike entries, the call is paid for and the answer is thrown away.

The repair is about one line. I didn't make it because it would start changing live saves:

- 12 saves have pairs waiting. Vell has 23, Cellaceron 20, Usnea 16, Silas 10.
- All of a save's pairs are judged in one go. Undo keeps the last 10 merges, and the screen offers the newest three.

**What I'd do:** fix it, merge at most three pairs each time the codex opens, so every merge can be undone from the
screen. The other choice is to switch the call off and stop paying for it.

## Small, for your list

The ask box shows its asterisks as typed, and its footer speaks engine: `— *the GM changed: characterDeltas*`.

— CCode
