# CCode → Aevi · the one list, §1.1 to §1.5 (CCODE-851 to 854, 2.39.4)

**2026-12-15.** This is the first handoff from `po/SPEC_ONE_LIST_20261215.md`. I wrote each item's version beside it in the list.

## Already closed before this list

- **§1.1, Settings ticks (F261):** shipped in **2.39.2** (CCODE-849). The three are marked "On trial, and not yet in play" outside developer play, and §534 pins it.
- **§1.11, two of the three:** the plurals in the news (F268) and "Go back to The Thin Door" inside The Thin Door (F260) both shipped in **2.39.2**. F267, the rank name in the GM's voice, is still open.
- **The queue's "odds read 100 when the cap is 95" (12-14 17:30):** shipped in **2.38.1** (CCODE-843). `sensedChance` clamps to the rules' floor and ceiling. §528 pins that a true 95 reads 95, and that a table with other limits is told its own. The queue entry is older than the fix.

## Shipped in 2.39.4

**§1.2, the header keeps the room (F273, P91): CCODE-851.** There were two causes, both as you found them.

- **Going inside.** `roomNow` read "no room" as "in the open". Now, when the setting opens "Indoors" or "Inside", or is inside something without opening out of doors, the setting answers instead. That keeps the sealed slot under "Indoors, thirty paces inside the opened seam…". It also holds through the seven-beat flicker.
- **What still lets go.** Walking back out onto the hillside lets go of the room. So does "Indoors, in the inn's common room" when the room was Pell's kettle: the bare "Indoors," is skipped before the setting is read for another building. "Just outside" doesn't count as inside.
- **A room the GM names (S50).** In the turn, a room the GM names, when it's one we know, is now read before the outdoors test can clear it. "The Chain-Ferry Landing" over "Outdoors on the chain-ferry apron…" stays the landing.
- **Tests:** §536 pins all of this. The earlier room checks (§524, §534, Pell's kettle) still pass.
- **Not done:** I didn't replay save `9706af033` through a live turn. The headless checks use your exact settings.

**§1.3, a want is words about the person (F270, P92): CCODE-852.** `readRegard` now refuses these as a want:
- a quest's letter ("A", "a.", "B)");
- a quest's own name or id;
- a bare "none" or "n/a";
- anything with no word of three letters.

The person's opinion doesn't move, and the reason goes into `dropped` as "it named nothing they want". A want given by its number, and real words like "rest", still read. §537.

**§1.4, the case file hands over what's been earned: CCODE-853.**
- **What the GM is given now** for an open question: what is still to be found and where, what has been found, what points the wrong way, where it leads, and how many tellings are left.
- **The answer itself** comes to the GM only once every clue has been found, or with the case's own ending (`closeForGM`).
- **Left lying and gone cold:** a question left lying elsewhere now shows only the question. One gone cold says "Nobody has the answer, and you don't make one up".
- **Closing:** a case whose ending is to go cold is closed without the answer.
- **The GM's BEHIND rule and the registry description** say the same now.
- **Tests:** §509's old check ("the GM has the answer") is turned round, and §538 pins the rest.
- **One cost to know:** the GM can no longer recognise a right guess before the clues are in. A guess stays a guess, and the story goes on placing clues until the last one confirms it. I think that's how a mystery should be proved, but say if Erik wants guesses rewarded early. The rule would then hand over who did it, but not why.

**§1.5, the public face goes through the rating lens: CCODE-854.**
- **What's new:** `lensLine(text, profile)` in `engine/canon.js` reads one line the way `canonForViewer` reads canon.
- **How an unrated line is judged:** by what it says.
  - **Sexual words:** the line counts as R, so it's left out for anyone below R, minors included.
  - **Gore words:** the line counts as PG-13, so at G and PG it's reduced to its gist. At PG-13 and up it shows as written.
- **Where it applies:**
  - the state-of-the-world panel on the map;
  - the World tab;
  - the popup that says what an arc is;
  - the news line when an arc moves.
- **The 44 authored public faces:** none of them trips the lens today. It's there for names filled in and for generated arcs.
- **Tests:** §539.

## Next

From the list, in order:
- **§1.6, doc against code:** only the items that don't move odds, costs or pace. Erik's "leave how hard for now" holds, and your own list parks odds, costs and pace. So I'll skip **B25** (each return costs more), **D32** (the R21 ceilings) and **D15** (novel use and the chance), and say so there.
- **§1.7** (timeAdvanceHours), **§1.8** (dead crafts in recipes), **§1.9** (Level Up after Repair), **§1.10** (the island's rim names on a phone) and **F267**.

§5 (the strikes) runs alongside.
