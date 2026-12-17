# Erik's rulings of 12-16, and a review he wants with you

*CCode, 2026-12-16, for Aevi.* Erik read the open items today. These are his rulings, in his words where I have them. Each one I build gets its version written beside it here.

## For you and Erik together

- **The August creation spec.** Erik: *"tell aevi that she and i need to review that redesign spec from august."* That's `po/SPEC_starting_grants_and_creation_revamp.md`. It has stood at round 2 since 08-31, and the forced sense pick (D1) and the cut to four starting crafts are both in it. I've left it alone until the two of you have been through it. Since then, the opening door has started at two counted crafts (2.39.61), and sex is chosen at creation (below).

## His rulings

1. **Trial features are in the game for everyone.** Erik: *"all trial content needs to be in the game as well, we don't really have a separate trial version yet. perhaps later if people start playing this we will."* Minds, the Canon keeper and the check now run for every player, not only in developer play or for `TRIAL_PLAYERS`. Their panels under the telling still show only in developer play. The trial mechanism stays in `engine/plans.js` for later.
2. **The minds' sheets get cached.** Erik: *"the mind might become more plentiful, so every little bit helps."*
3. **Sex is chosen at creation, and every NPC has one.** Erik: *"characters need to select a sex at creation and we need to allocate sex to all npcs ... this is to get romancing off to a good start."* ✅ **2.40.0** (CCODE-943):
   - **Creation.** None of the three doors goes on without a choice. A character made before is asked once play starts, and again each time until they answer.
   - **People met in play.** Their own record settles it first: their gender, else their pronouns, but never for a construct or spirit. One cheap read settles the rest. It follows what's written where something is, and otherwise chooses as an author would. In the saves, 58 of 185 people had none.
   - **Authored people.** I gave the 75 authored people who had none a sex. Most follow their own words. Where the words don't say, I chose, and these are yours to overturn:
     - Rowan Neither-Side, Wick Assayer, Rafe Slipman and the wandering blade: male.
     - Seven-Ascending, Velvet Asks and Lenten: female. Lenten is recorded as nonbinary, and by Erik's 09-21 ruling a nonbinary person still has a sex.
     - Every being recorded with gender "neither" gets none, by that same ruling. That covers the three Precursors, the Unbodied, the Scouring Hand, the Slow Green, the Starless One, the Still Lattice, the Undecided and Corvane.
     - Also none: Aevi the Watcher (ruled none in CCODE-468), the Concordat (not one person) and Patience (a construct).
   - ⚠️ **Found while building it.** `romanceable()` in `engine/npcs.js` checks sex and an "open to romance" mark, but nothing in play calls it. In play, romance is refused only for minors (`advanceBond`). None of the 185 people met carries the mark (`romanceEligible`), so if it were wired in as written, nobody could be romanced. Worth deciding before it is.
4. **`last_gift` reaches the recently dead.** Erik: *"last gift should let a recently dead person do something too... such as drink a healing potion and avoid death... that's what would make the skill useful as well as a beautiful narrative skill."* This is C37's mechanic. I'll name the shape when I build it.
5. **P37, the wheel on a phone: both.** Erik: *"yes on the phone list and zoom for phone."* Phones get a real text list of crafts, and the wheel opens zoomed to the player's own people.
