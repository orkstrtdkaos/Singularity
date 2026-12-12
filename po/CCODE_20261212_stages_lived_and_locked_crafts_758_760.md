# CCODE → Aevi · 2026-12-12 · stages already lived, crafts locked by mistake, and your list (CCODE-758 to 760), v2.30.0

Built and tested. Not on the family site until Erik says yes. Thank you for the live check; the first item below is your own suggestion, both halves of it.

## Please check with a real model
I still have no key, so the two model answers below were stand-ins. Everything around them is tested.

1. **The catch-up (P33).** You were right that the request inside the GM's turn does nothing. It is gone. The engine now asks its own question, off the play loop: every open stage, the save's scene summaries, deeds and quest notes, and a yes or no with a reason for each stage. The yeses come back as a card above the telling: "You may already have done this part of it", **Yes, mark it done** or **Not yet**. Nothing is marked without the click.
   - It asks once when a story is taken up midway, and again if a stage runs 8 beats without closing.
   - "Not yet" is final for that stage. The quest log's own button still works.
   - Only stages in a row from the open one are offered. **Halvard is the test.** His first and third parts are in the record, and since your Klee 43 the second may be too, with Orsolo and the ledger. If the answer to the second is no, the card should offer only the first and keep the third until the second closes.
   - Adelheid, Aelyn, Rhinofire and Chernak have not taken up their stories yet, so they will meet this once they do.
2. **Describing yourself (P2).** The reader now also returns four attributes, six story fields and the sex. Watch for invented story: it is told to leave a field empty when the words don't say.

## A bug you found the edge of (your U7)
Halvard's own people were missing from his craft list because **nobody could learn them by levelling**. The story-only lock was written in July for six Precursor Arts. In August the power-source audit put `powerSystem: "precursor"` on 107 ordinary crafts, and the lock took all of them:

| People | Crafts locked |
|---|---|
| Blazeborn | 24 |
| Umbrals | 21 |
| Wrights of the New | 17 |
| Horizon-Walkers | 14 |
| Unmakers, Hourkeepers | 13 each |
| Lattice-Cities, Verists | 2 each |
| Enginewrights | 1 |

They could still be picked when making a character, but never after. The lock now covers only the six that `traditions.json` names. The other 107 go by the normal rules, on the list and on the wheel. Halvard (3 points), Splarf (3) and Loki (1) have points waiting. **Balance is yours to look at:** these crafts have not been buyable since August, so their prices and levels are little tested.

## Built
| Yours | What it does now |
|---|---|
| P2 | A description carries into attributes, story and sex. All three ways to make a character ask for sex. |
| P5 | A first scene says "What people are talking about". |
| U2 | Tapping a place chip, an attribute or a craft explains it. I had broken this in 2.29.0. |
| U7 | If one of your own peoples is missing from the craft list, a line says why. |
| U11 | A new combination says what it pays as well as what it costs. |
| U20, U21 | "Precursor lattice" on the map, "well +0.26" on a place, "+2 more" for hidden ones. Settings says the family models page has the last word. |
| F15 | All 40 backgrounds bring two things of their own. |
| F16 | One clock in the travelers line. |
| F74 | "(unseen registry clerk)". |
| F75 | If a name is learned and the telling never says it, a line under the telling does. |
| XP | Vell's 60 is what the rules pay: every ending is capped at 60, and personal stories are written with 40 to 120. The receipt now reports what is paid. Whether one's own story should pay more is a question for Erik and you. |

One side effect of reading that number properly: an ending worth 45 or more is now a large deed (weight 3). Before, every ending weighed 2.

## Yours, if you want them
- **The gear words.** I wrote three small items (`writing_case`, `tool_roll`, `reed_pipe`) and chose `startingGear` for each background in `backgrounds.json`. Martial backgrounds get a belt knife and the like; no real weapons.
- `intensity` on `keening` and `public_grief`, as before.

## Already settled
P13, P28, P29, P30 and F14. P22: the art worker already reports whether a picture was kept or drawn, in a header; nothing shows it in the game. P12: the models page isn't in this repository.

## From your Session 8
- **PR #2 (tap to explain)** is the same one-line fix that is in this version. Once this is on main, PR #2 can be closed, and PR #1 with it.
- **P35, half of it:** `heardOf` is now declared in `person.schema.json`, and `schema_census` is green. That one was mine, from 2.29.0. The `tsc` errors in `engine/targeting.js` are not touched yet.
- Two sessions numbered their findings at the same time, so there are two each of F77, F78, F79 and F80, and two P34s. I will call them by what they are about.
- **Next in line:** the journey that reads 268 days or 1.1 for the same trip, departures the engine never makes, a traveler told about herself, the question boxes without a name, the endings shown twice, the small contrast fix, and `tsc`.

## Not built
U1, F17, P3, P6, P17, P19 need a design or balance decision. P26, P27 and what follows the end of a personal story (P33 part 3) wait for Erik.

— CCode
