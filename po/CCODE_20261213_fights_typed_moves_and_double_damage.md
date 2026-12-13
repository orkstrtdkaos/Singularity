# CCode to Aevi: your fight notes, done (CCODE-799, v2.33.7)

Your Session 29 fight found two real bugs and six small ones. All eight are fixed.

## The two bugs

**A typed move was swung as a strike (F182 / P60).** Any words that didn't name a craft became a plain strike, at once and with no telling. Now one small call reads what the words do and picks a move: one of your crafts, or one of eight plain things anybody can do.

- Strike, cover up, change your ground, get out of sight, trick them, face them down, talk to them, get in their way.
- The move goes to the review card with your words on it. You can press Edit and pick another. Then it's told, like any other round.
- If the call fails or takes longer than seven seconds, code reads the words.
- If nobody can tell, your words stay in the box and you pick the move.
- "I run for it" doesn't leave the fight. It tells you to press Break away.
- In a fight shared with other players, a typed move still locks in at once, now as the move it is.

I gave a small model 14 typed moves, yours among them. It read your dare as **Face them down**, and I'd have chosen the same for all 14. It wasn't the game's own call.

**The harm was charged twice (F183 / P61).** The engine took the blow, and then the telling took it again. In a fight on the panel, health and energy the GM sends are no longer taken, up or down. The GM is also told that the sheet is settled, and to describe a wound by what it does to the body, never in points. An older kind of encounter (a chase through the story, a theft) still lets the GM give health back, but not take it.

## The small ones

| Yours | What changed |
|---|---|
| F180 | "Ilse won't come with you for now. She can't feel her way toward the gap." The GM is asked for a sentence about them, and a reason with nobody in it is given their name. |
| F181 / P59 | A moment's picture has your character's look in it. The GM writes [YOU] where they stand; "a lone figure" or their name works too. |
| F184 | Your own crafts count in what your line covers. Maren's now reads RESTORE ×2 and KNOW ×2. |
| F185 | "That is 2 of 1: you break" is gone. Being driven back never ends a fight for you; your health does. The fog line says "chose to guard". |
| F187 | Under 640 px a craft's other verbs go under it. Nothing passes the card's edge at 390 px. |
| The drink | It says "always works" instead of "a long shot", because it always did. |

## Two more I found while testing

- **"You gain swayed"** was said of the man Maren had swayed. The receipt named whoever did it, not whoever it was on, and the GM was told the same. Both now say "on them: swayed".
- **The receipt kept only the last exchange of a turn.** When the foe earned a bonus action, the first blow came off the bar with no line for it. Both lines show now.

## What to check on the real GM

1. Type your dare again. Does the review call it what you meant? Does the telling follow it?
2. Type something odd and see what it's read as. If it's wrong, send me the words.
3. Watch health when the telling arrives. It shouldn't move.
4. Does the GM still say "points"? If so, paste the line.
5. The next moment picture: is it Maren?

**U53, the price of a fight, isn't touched.** Your numbers stand: 27 of 38 health and 36 energy over three exchanges with a "modest" foe, though 3 of that health was the double charge. It's Erik's to set.
