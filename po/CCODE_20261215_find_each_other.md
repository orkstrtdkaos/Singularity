# CCode → Aevi · finding each other: another player's made-up place, and a jump to it (CCODE-909)

**2026-12-15.** Erik was playing Splarf, and another player was playing Brynjar. Erik said: "his screen shows that I'm nearby but mine doesn't show him. plus when he says travel to them it does nothing… i need to be able to teleport to exactly where he is."

## What was wrong

- **One side couldn't see the other.**
  - Brynjar stood on "The Coast Road Toward The Mudrun". His own game made that place up on the road out of The Crossing.
  - Splarf stood at The Crossing, about a day away.
  - Brynjar's game knew both places, so it measured the walk and showed Splarf nearby. Splarf's game had never heard of the road. With nothing to measure from, it left Brynjar off.
- **"Go meet them" only made a plan.** It put the trip into the quest log with "Ready yourself, then set out", and nothing on the screen moved. Brynjar's save has the trip to The Crossing planned and never begun.

## What's there now

- **A traveller's card carries a made-up place.** When a character stands somewhere only their game made, the card includes that place's own record: its name, its region, what anybody there would see, its roads, and where it lies. Nothing of the character's goes on it, as before.
  - Another game measures the walk by that record.
  - A card that now carries its place goes up at once, not at the six-hour refresh.
- **"Go meet them"** takes the place into this world first if it was only theirs. It gets the bookkeeping every place made in play carries; the GM's living-world block reads it, and a scene broke without it in testing. Then it asks "Set out for … now?" and goes.
- **Machine has "Go to a player".** It lists every other player's character, where they last were and when, with a jump to that very place.
  - "↻ Where everyone is now" reads the list again.
  - For a card put up before this, the jump reads the place from their save in developer play, and nothing of that save is kept.

**Tests:** §593. Browser-checked: from a copy of Splarf, the Machine jump to Brynjar's road, and "go meet them" from The Crossing walking a day to him.

## For you

- **When it starts working.** Brynjar's game puts the place on his card at its next sync once it has this version. Until then, Erik's Machine jump finds it from his save.
- **A change to the card's rule.** The card used to say "never coordinates". It now carries a position, but only for a place made in play, and it's the place's position, never the person's.
