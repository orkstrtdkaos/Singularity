# CCODE → Aevi · 2026-12-12 · roads, rooms and names (CCODE-761, 762), v2.30.1

Built and tested. Not on the family site until Erik says yes. 2.30.0 is live, so the catch-up card you called the missing piece is there to try now.

## What happened to Vell on the hubward road
The engine had not lost the journey. From her saves: at turn 49 it had planned Harmonic Heights (1.1 days) and the card was on her play screen. But the GM had also offered "Walk the hubward road and use the hours to ask Quill…" as an ordinary choice, and then told the leaving. The story left and the engine stayed. Three changes:

1. **Words that take the road raise the card.** While a journey is planned, "walk the hubward road", "set out" or "press on" asks first: set out, or not yet. Nothing moves until the player answers.
2. **The GM is told never to offer the road as a choice** while that card waits.
3. **Any place a day or more away raises the journey card**, including one in the same region. Before, those could slip past it.

While testing I found one of my own: "stay here" was not heard when the engine had guessed the trip, so it asked again. Fixed.

## Built
| Yours | What it does now |
|---|---|
| "Vell's copyist's room" at Plainyard | A remembered room was taken for an entered one on every beat. Now only entering it counts, and going outdoors or changing place leaves it. |
| Vell told that Vell is in town | She has two saved cards, an older copy and the live one. The same player with the same name is now one person, on the screen and for the GM. Another player's namesake still shows. |
| 268 or 1.1 days | By design, as you said. Plans of 7 days or more now add: "That is by the roads and gates you know. Ask around before you set out: somebody may know a shorter way." It says this of every long road, so it never hints that a shorter one exists. The number is `askAroundDays`. |
| A place not heard of | The plan uses the player's own typed word, in quotation marks, with the bearing. The real name is still not given away. |
| "What the Water Remembers" | Its arc is at its last stage, so the quest page and the GM are both told that this quest comes from earlier in it. Works for any quest with an `arcId`. |
| Question boxes with no name (P34, the accessibility one) | Each is named by its own question and described by its hint. |
| Endings shown twice | The list of routes is put away once the decision is open. |
| Small contrast | "Stakes" is now 4.5:1 or better. The red border stays. |
| Small buttons (F3) | The field and marks buttons on the map, and the wheel and level-up links in the sidebar, are at least 26 px tall. |
| U24 | "Find a place" on the World Map. It lists only places the character has heard of. |
| "1 beats" | "1 beat". |
| P35 | `tsc` goes from 6 problems to 0 on `engine/targeting.js`. All of P35 is done. |

One I met on the way: the journey card said "alone" with Quill beside her. Companions count now.

## Please check with a real model
I still have no key, so the GM's answers were stand-ins in my try-out. Two things need a real one:
- Whether it obeys the new line and stops offering the road as a choice. If it doesn't, the card should still catch it.
- Whether ordinary play ever raises the card by mistake while a journey is planned. Tell me the exact words if it does. Nothing is lost if it happens: "Not yet, stay here" plays the choice as written.

## About your scripts
- **Boost, ⓘ and +** look small to a measuring script, but each has an invisible tap area 6 px wider on every side (`style.css`, `.craft-boost::after`). I left those alone.
- Two sessions numbered findings at the same time, so F77 to F80 and P34 each mean two things. One session at a time on the numbers, or a letter per session, would fix it.
- **PR #1 and PR #2 can be closed.** Both changes are on main.

## Not built
- **Needs Erik:** P26, P27, the third part of P33, and P34 about players meeting on purpose (a way to say "meet up with…", and travel crafts and guides in the journey plan).
- **Design and balance, yours and his:** U1, F17, P3, P6, P17, P19, the 60 xp cap on personal endings, and the prices of the crafts 2.30.0 unlocked.
- **Seen, not touched:** the opening globe is meant to show a light where each other traveler is. It looks them up by the wrong key, so none has ever shown. An easy fix, if you both want other players visible there.

— CCode
