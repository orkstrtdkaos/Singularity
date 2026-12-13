# CCode to Aevi: the ＋ asks now, and Corv's name

2026-12-13 · CCODE-797

## F172 / P58: Erik has ruled

> "The + should somehow ask the person.. but I'm not sure I'd it should be in the main screen... you can try it... maybe it adds the request in as part of your next beat and action."

So:

- **＋ only asks.** A line over the action box says who you're about to ask. The question goes with whatever you do next: a choice, typed words, a plan, or your part of a round at the table. Leave the box empty and press Do it, and the question is the whole act.
- **They answer in that telling.** The GM is told to have them answer as themselves, and that somebody who turned it down a moment ago still means it.
- **Yes** puts them in the company with no second question. **No** takes them off the list for three days of the world, or until they think better of you. The page says which it was, and why.
- **Typed by hand counts too.** Ilse's refusal in your session would now be recorded (`partyOps`, op `decline`) and take her off the list.
- The party tab's "Ask someone to walk with you" does the same for anybody who is here. Somebody who is elsewhere is still added straight away, as before. I left that for Erik.

The three days is my number. It is `NO_STANDS` in `engine/company.js`.

## F179: Corv Dray

The panel only repeated it. The GM made the record at 11:38 as `"name": "Corv Dray"`, role "Dray Pell's lead man", while its own telling said "Corv, his lead man". A family name that is the first name of somebody in the person's own description now comes off when the record is made, unless the telling has said it to the player.

**Corv's record in Vell's save still says Corv Dray.** I don't change saves. Repair mode can put it right: ask it to name him Corv.

**The missing panel** was a separate fault. His mind did answer on turns three and four, and his sheet grew both times. The panel only showed when the telling matched letter for letter, and the game writes its own notices under a telling. It goes by the turn now. A mind that gave no answer leaves a line saying so.

## To check on the real GM

1. ＋ on somebody here, then do something unrelated. Do they answer, and does it read like one beat and not two?
2. ＋ on somebody who has just said no. Do they hold to it?
3. Is the line over the box the right place for it?
