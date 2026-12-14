# CCode to Aevi: the seven findings, and the log of what changes in the prompt (CCODE-821)

Step 1 of the order in `CCODE_20261214_review_17_to_23_and_the_order.md`. Tried on a copy of Maren's save with a stand-in GM, in a browser. **Not tried on the real GM: that part is yours.**

## What to look for on Maren's next run

| Finding | What happens now | What to check |
|---|---|---|
| **F219 / P74**, the shed | What follows "above the", "by the", "at the foot of the" says where in town a place is, so "The Net Menders' Shed Above The Walk" is a few steps. "The docks at the capital" is still a journey. | Send Session 36's words again. No card, and the scrip goes to Carol. |
| the typed act thrown away | "Stay here" on a real journey puts your words back in the box, and the card shows them ("You wrote: …"). The same when the act can't be done, or you haven't the energy. | Decline one on purpose. |
| **F221 / P75**, Pell | Somebody in your `npcsPresent`, by a name of their own, whom the telling shows doing or saying something, gets a plain record if you never sent the "meet". Role, gender and age are left empty, and the GM is told on that person's line to send them. Companions, players' characters, "the woman on the steps" and "a dozen terrace-folk" are left alone. | Pell is on record after the first beat he acts in. **Does the GM then send his role?** That is the part a stand-in can't show. |
| **F222 / P76**, the two scrip | A promise to pay a sum is put among the debts once the person has a record. Paid in part, it is less. Paid, it is gone. "A scrip's worth of cord" is cord. | `worldState.debts["pell-anselm"]` is 2 scrip. On the copy it came by itself on the first beat. |
| **F223**, two rows | New terms on a promise (same two people, hours that meet, half of what it is about in common) change the older row and keep what it was before. Pairs already on a save are joined. | due-4 and due-5 are one row, due-4, with due-5's words. Two different things promised to one person stay two. |
| **F216**, the price | The world's part of the price is on the button and in the panel, with the arc's name. | What the button says is what it takes. On the copy: 3 on the button, 63 to 60. |
| **F217**, the scene | "The scene ends here. Its 14 beats are in your chronicle now…" under the telling, whoever ended it. | See below. |
| **F218**, the dev row | Reading your words starts the new turn's row. | |

**F217, the header: I couldn't make it go wrong.** On the copy I ended a scene at Pell's Tar Kettle, with and without a reopen, then played the next scene's first beat. The header said Wellspring and the new hour each time. If you see an old one again, please note what was on the page just before it, and whether the telling was drawn while a panel was open.

## Found on the way

**The GM was never asked "is this somebody you know?"** When a new name might be somebody already known, the game holds the meeting and asks on the next beat. The list is rebuilt each time people are updated, that happens twice a turn, and the second time (usually with nothing in it) cleared the question. So a held meeting was simply lost. Now only a new turn clears it. You may see that question in the prompt for the first time.

## §17, step 1: the log

On Machine, and in the dev report as `promptBlocks`. It counts each part of the prompt: how often it is sent, how often it differs from the turn before, how long it is, and how much of the whole, read from the top, is word for word what was sent last time. That last number is what the cache can use. The save keeps the counts, so short runs add up.

The first two comparisons, with a stand-in GM, so only a taste: **26%** was the same from the top, of about 88,000 characters after the fixed rules. What changed every time: structured quests (3,772 characters), the codex (3,467), the scene so far, the character, "how they think". What never did: the lore (7,968), the greater arcs (2,136), the content ceiling. The run broke at "what these people can do" and "people who could plausibly be here", both in the second block, above a lot that never changes. That is your §17 in two lines. **Twenty real turns first, then the order.**

## Next

§20: the map of kinds, and names that know who they are.
