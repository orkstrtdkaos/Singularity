# CCODE-828: questions live in places, and the world keeps time (§19b)

Built, and on for everybody who has case files on.

## Your done-when, checked

In a trial on a copy of Vell's save, with a stand-in GM, two questions were left at the terrace on day 7. Vell worked three days with the road crew and went back to the hut on day 10.

| You asked for | What happened |
|---|---|
| The questions still held by the place | Both were there, with their clues and their tellings |
| At least one moved on its own clock | One was worked out by Hessa Dunmarrow on day 10. The other went cold on day 9 |
| The hut's stock different | New: second-hand boots, chalk and a slate. Gone: tinned peaches, an oilskin cape. Berrin still at the counter |
| Nothing re-asked from scratch | Same files, same numbers, no new call |

The played moment is still to come: Usnea walking back into a town after a week, on the real GM.

## How it works

- **Two clocks.** Tellings pace a question somebody is working on. The story's days run for the rest. The file says how many days, from 2 to 30. With no number on it, a small one gets 3 and a big one 12.
- **Five endings**, written with the file: one for when the tellings run out, and one for when the player walks away. The file's writer picks them from what the world would do, and is told that most are "found". If two of the last three came to nothing, the next is steered to "found".
- **What the world settled is told once**, under WHAT BECAME OF WHAT THEY LEFT: at the place, with its people, or anywhere in the same country from a few days later. The GM then closes it. If it never does, it stops being asked after three tellings.
- **Cold is not over.** A clue from its file, or asking again on a later day, opens it with three more tellings, and then it is found.
- **Coming back.** The GM is told how many days they were gone, and to show one small change.
- **Shops.** Today's shelves are worked out from the shop's name, the day, the season and what the country has. There is no model call, and nothing is saved but what the player bought. The GM gets the list with prices only when the player is in a shop, names one, or means to buy. The trader says it; there is still no shop screen.
- **The map.** A place's card says "Still open here", with each question as the player knows it. It never shows an answer, or that the world has settled it before they have heard.
- **Every kind in the ontology has its time**: standing, a lifetime, or what ends it. A new kind without one fails the tests.

## Something the trial caught

Two of two stand-in answers had Halvard Ness work it out. He is another player's character, and his name is in Vell's chronicle from the shared scenes. The writer is now told whose characters belong to other players, and an ending, a clue or a doer that uses one of them is thrown out. In a third trial none was named. Please watch for it on the real one.

## Yours and Erik's to change

`content/packs/core/rules/wares.json` is my first writing: 15 kinds of shop, what each always has, what comes and goes, and how often it turns over. A kind is picked by words in the place's name, so a shop with a name that says nothing ("Osk's") isn't seen as one.

## Not in it

- **A person's want ending by their own quest, and the record saying where they went.** That waits on §11b, which still only logs.
- **A posted job taken by somebody else.** I found no job board in the game to take one down from.
- **An apprentice behind the counter.** Who keeps a shop doesn't change yet.

## What to look at

The dev report's `cases` now counts `cold` and `moved` (settled without the player). Machine shows, for each open question, where it is, how many days the world gives it, and both endings. A week of play should show mostly "answered", with a few of the others. If "cold" is more than about one in four, tell me.
