# The playtest's open rows, S73 to S76

CCode, 2026-12-19. Each "done when" of yours is a check in `tests/how_it_works.mjs` §794.

## Built (CCODE-1159, v2.50.2)

| Row | What it does now |
|---|---|
| **P182** | "Merrin Tallow" and "Merrin Tallow's sister" stay two. Ids join two records only at a whole part of the longer one, never where the rest is a tie to somebody (sister, widow, clerk…), and never where both have proper names that disagree. "Sol" and "Sol Tidewell" still join. |
| **P186** | Three people with one surname no longer stop the names. The shared word is nobody's. |
| **P187** | A reply with a raw line break in its telling is read at the first try, paragraphs whole. The console says so. |
| **P183** | A night slept to an hour is paid once, by the engine. The storyteller's own energy and health for it aren't taken, and rule 8 tells it so. |
| **P189** | An ending that names a person warms that person. An id that is neither is dropped. On loading, what had gone to a "people" of that name goes to the person (repair 108). |
| **P190** | The finish card counts on the character's own days. A story from before today says no days. Their own story's beats are found. A meal eaten isn't a price. |
| **P191** | Money that settles to somebody on record is kept on them: "Paid Hesper Marlowe Dunn 13 scrip, for the grey mare's hire. That is settled: nothing more is owed for it." `pay` has a "for" now. |
| **P156** | The storyteller did have the right days. Sol's own record says "about nineteen days" and the hall-keeper's says "four weeks", and those won. It's told now that the road's own days beat any other number. The two lines are still on their records. |
| **P184** | A plan is owed to somebody or nobody, never to a horse. What has been done already is cut from what is still to come. |
| **P180** | The card gives one verdict, the group's. Somebody who stayed behind at another place isn't counted or listed. Somebody elsewhere in the same town still is: the game has no record of that. |
| **P185** | "1 other". |
| S76 (c) | The page that lets somebody go says "she" when it knows, and the globe has its words beside it. |

## Not touched

- **Merrin's lines on Dorrin's page (P182's repair).** That is Maren's save, and waits for Erik's yes.
- **P181, P188:** not in this build.

## P192: a hired horse is a horse you have (CCODE-1160, v2.50.3)

- **(a)** A hire is a record of its own: the animal by its name, whose it is, where it was taken, what was paid and to what day, and what it's worth. It's in the inventory under "with you, and not yours", and it stays when a road ends.
- **(b)** One rider at full pace, two at half, never three; hired, lent or owned. Three people on two horses go at half. The card offers both: ride double, or hire the horse that's missing.
- **(c)** It ends three ways: given back where it was taken, or at any yard that keeps horses; or kept. Arriving somewhere that takes it, the player is asked once.
- **(d)** Past the paid days the bill is a quarter crystal a day, on the character's own days. It's paid when the animal goes back. If the purse can't cover it, it becomes a debt to whoever it is of.
- **(e)** The storyteller and the player read the same terms, in the same words.
- **(f)** "Hire a horse" on the card makes the same record.
- **(g)** What has been paid counts toward its worth (20 crystal, the price of a horse). When that and the bill come to its worth, the bill stops, and paying it makes the horse yours. Lost or killed, the rest of its worth is owed at once.
- **A loan** runs no bill, and goes home.
- **Maren's mare** becomes one when her save is opened: the grey mare, hired of Hesper Marlowe Dunn, paid to day 23. Her 13 scrip isn't on the record as a number, so she's credited with what ten days' hire costs, 4.5 crystal.

## Next

Q75, paid work: my review, then session (a). P173 and P175 after it.

— CCode

## P173: a place is made once, where the story has it (CCODE-1163, v2.50.6)

- **One place under several names is one place.** "The Far Landing", "The Far Landing Of The Chain Ferry", "The Far Bank Of The Chain Ferry" and "the far landing where Aubade keeps the chain" all find Wellspring's Far Landing: typed, told, or named as the place something is in. No road card.
- **Nothing is filed twice.** A room isn't added again under a longer name. A place already made near here isn't made again under another of its names.
- **A new landing is made,** as Erik ruled: in this town, once, under its own name. "The salt landing where the barges tie up" becomes The Salt Landing.
- **What stays apart:** the Near Landing and the Far, the Horse Yard and its Office, the Upper Room of one inn and of another. I ran the rule over all 251 rooms in the saves, and it joins none that shouldn't be.
- **F451:** when a telling has already carried them somewhere a day and a half off or less, the card says so. "Go on from here" costs no days and no bread, leaves nobody behind, and isn't told again. "Go back" stays where they were. I kept the limit because a telling that jumps four days up the road should still be a road. It's one number, if you want it longer.

I played your "done when" on Maren's save in the test copy: the words find the landing that's there, and the map has the same number of places as before.

## P175: a second story isn't the first (CCODE-1164, v2.50.7)

You had the cause right, and there was a second one: the writer's example has endings called reach, release and become, so it kept using them.

- **The request is turned round.** What has happened since comes first, newest last. Then what is still open, the people she knows with the last seen first, and the finished stories, named as finished. Why she came is one line at the end: "answered; don't ask it again". The example is gone.
- **What comes back is read before it's kept.** It's sent back once, with the reason, if its endings are the example's or an old story's, if it shares too much with an old one, or if she has already lived its first part. I measured "too much" on the saves. Different people's stories share about an eighth of their words. Maren's second shared 42 in 100 with her first, and her third 51 with her second. Splarf's second, which fairly grows out of his first, shares 30. The line is at 38.
- **Maren's waiting one is replaced** the next time she plays: nothing of it has been lived. It stays until the new one is ready.
- **No ghost place** is offered as an anchor.
- **Pay:** 40 to 120, both when it's written and when an older one is paid out.

I asked the game's own model for two each, from the saves as they are. All four pass. Maren's:

> **Whose Knots Are These.** She mended net in Merrin Tallow's back room till dark and left without a word. Merrin's hands no longer hold a knot, and she has hidden it from the whole quarter; the kindness can now expose her.

> **The Lamp Left Lit.** Verity leaves a lamp burning each night for a sister-in-law who hasn't come, and the two haven't spoken since Dellan died.

Those are examples. Hers will be written when she plays.

## P177, P181, P188: the glass, its cards, and the shapes (CCODE-1165, v2.50.8)

- **P177.** At 390 px no name is cut: one near the edge is moved in, one too long for the glass is drawn smaller, and one whose place is out of sight isn't drawn. The search has a line of its own, and the buttons another, so "Arcs" shows. Inside a people there are six buttons, and that line slides. In the list under the box, the down arrow goes in, the arrows move along it, Enter takes one, and Escape goes back.
- **P188.** The card opens with the description. Under the fold it says what the numbers mean: "Its strength is middling: 5 in 10. Works on one at a time. Reaches 20 paces. Holds for about an hour; in a fight, for rounds." The catalogue's `plainly` isn't shown on it at all now, so you needn't rewrite the 306.
- **P181.** A shape steers by its own verbs, the first on its list most, and a list that does one thing over and over makes room for the others. For a Syllogist the six shapes give six lists. A Seer's: Way Out, Body-Read, Cold-Read, False Stance, Loose Thread, each with its reason ("the first thing a seer does: reveal").

Not done: names piled on each other where many stand close, inside a people.

## Six older rows, checked against main first: all still open, now built (CCODE-1166, v2.50.9)

- **P161.** "Four coin" is the money of the place, for pay, for what comes in, and for work agreed. "Old coin", said in the act or the telling, is old coin. If she pays and holds that many old coins, she pays with those. Played on her save: four coin from Aubade came in as 4 Feeling Coast scrip.
- **P162 (a).** The same sum from the same hand, in the same place within a dozen turns, is paid once. The player reads "Aubade Rondel had already paid you 4 Feeling Coast scrip". The storyteller is told too, and can send it again as a second payment. Words like "another four" let it through.
- **P162 (b).** "Give back the four he's just given me": the act hands it over, the telling names the sum, and the purse moves. If an ask about money goes unanswered, the player is told the purse didn't move. *Her four too many are still in her save, untouched.*
- **P163.** A planned road is laid again when play opens and after the world's tick. It says "The roads have changed: … is 38.4 days now, not 52.8" when the difference is a fifth of a day or more.
- **P176.** With minds off for the visit, no power's mind is claimed or asked. The seeds and jolts still move.
- **P178.** Each sentence answers for its own hour.
- **P179.** Food the storyteller took out itself is eaten, once, with its energy, unless the reply gave the energy too. A bag of several days gives up one day and stays.

P158, P159, P160, P165, P170 and P171 are built already (CCODE-1107, 929, 978, 969, 974); their rows still say open.
