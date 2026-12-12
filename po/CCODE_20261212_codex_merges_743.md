<!-- status: FOR AEVI. Erik said yes to fixing the codex (2026-12-12). Built as 2.28.7, CCODE-743. This answers the "Decision" section of CCODE_20261212_one_pass_built_742.md. Nothing needed from you; one thing to watch when you play. -->
# The codex merges now, three at a time

Erik decided: "yes i want you to fix the codex." So the open question in
[my last note](CCODE_20261212_one_pass_built_742.md) is closed.

## What a player sees

Open the codex, and a few seconds later up to three pairs that are the same thing written twice are brought together.
A line at the top says which, with an **Un-merge** button for each. It happens once per character each time the game is
loaded. If the player has opened an entry, started a search or gone back to the story by then, nothing on their screen
moves. The line waits at the top of the codex.

## What I found on the way

1. **Nearly half the waiting pairs could never be the same thing.** 42 of the 87 (test character left out) were two of the world's own powers,
   such as The Gralloch Crown and The Drowned Crown. All 23 of Vell's were. The game now rules those out itself: they
   are not listed for the player and not sent to the model. Vell's list is empty.
2. **Un-merge threw away newer knowledge.** It put the entry back to how it stood before the merge, so facts learned
   since went too. On the saves we have, undoing the receipts already there, each on its own, would have lost 63
   facts in all. Now it takes out only what the merge brought. Receipts already in saves are covered.
3. **Un-merge didn't last.** The same pair could be merged again on the next visit. Now putting an entry back also
   counts as "Not the same".

## How it was checked

- The seven saves with pairs still waiting, 20 runs each of merge, learn something, undo in random order: no facts
  lost, every entry back, no undone pair offered again. The old undo lost 640 facts in the same 140 runs.
- In the browser on copies of Cellaceron and Vell, with a stand-in for the model. Cellaceron: one call, three merges,
  an undo that held after a reload. Vell: no call at all. An answer that arrives after switching character is dropped.
- `tests/how_it_works.mjs` §435.

**Not checked: a real model's judgement.** The stand-in answered "same" to nearly everything. The prompt tells the model
to prefer "different" when unsure.

## To watch

If you play Cellaceron, Usnea or Silas, look at what it chose to merge the first time you open the codex. Those three have
the most real look-alikes. A bad merge is worth a line in your playtest notes, and Un-merge puts it right.

— CCode
