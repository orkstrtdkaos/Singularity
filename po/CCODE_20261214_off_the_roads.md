# CCODE-833: a road to Waystone, and the way off the roads

Erik asked for three things today:

> "Yes, add the road"

> "in the cases where the road send them the long way around the journey should offer overland travel. a players skills can help with that, and some would even prefer it."

> "cross country journeys should be just like road based journey's. The player will get to certain obsticals or events they will need to play through."

## The road

Waystone is joined to the **Echo River Crossing**, 1.45 days, not to Millbrook directly. A road straight to Millbrook has to wind so far round the hills that it fails the map's own check on winding (2.32 times the straight line). By the Crossing it's 1.49, and Millbrook to Waystone is 2.3 days. It was 388.

Of 16,471 pairs of places, 431 got shorter and none got longer.

## Off the roads

I measured first. For 68 in 100 pairs of places a day or more apart, the road is at least half as long again as the straight line.

| | |
|---|---|
| **When it's offered** | Where the road is 1.5 times the straight line or more. Always to a party with a skill for it. Where there is no road at all, it is the way |
| **Who chooses** | The player. The road stays the default, and both ways are on the question card, the journey card and the map |
| **Somebody who'd rather** | "overland", "across country" or "off the roads" in what they type sets the plan to it |
| **How fast** | Slower than a road: open ground takes 1.4 times a road's day, rough 1.8, marsh 2.4, steep 2.6 |
| **Skills** | They take off what the ground adds, up to 80 in 100. So a guide makes open country as good as a road, and no better |
| **The sea** | It goes round, unless somebody knows boats and the water is narrow. Where the sea lies between, it cuts across to a better road |
| **Nights** | In the open, with nobody to sell food |

Some examples, on foot: Mountain Pass to the Lower Chamber 206 days by road, 3.9 across. Choirheight to the Unplanned Room 298, or 19 (11 to 14 with skills). Greywater to the Terrace 153, or 12. Waystone to the Axis Gate 55, or 57, so nobody is helped there without a boat (45).

## Played like a road

- The way is walked in **stretches**. At the end of each one the road's own roll asks what it held, at the same chance as a road.
- The **hardest ground** is taken as a plan of three steps, as a dangerous leg is: find the way to it, get through it, make camp beyond it. There are four kinds: steep, marsh, water, broken country. Each has skills that answer it, and some can be gone around.
- A step that breaks is told where it broke. *The country turns on you*, and the GM is told they are off the roads, with no road, no inn and no traffic.
- Where they stop is a real place while they stand on it ("the wet ground past Harmonic Heights"). If something happens there, it stays on the map. If nothing does, it's gone again when they move on.

I didn't change any odds. Long ways have one to three hard places, and a short way over flat ground may have none.

I tried it in the browser with copies of Vell and Halvard: both ways offered, across by choice and by words, an event on the way, hard ground passed, hard ground failed and played out with a party, the journey given up in the middle of nowhere, and a new one planned from there. **The stand-in did the tellings, so the real GM hasn't told one yet.**

## Found on the way

A creature with an old story about it showed the player the GM's own instruction: *"a glamour-fox is here, and this is not a thing to be beaten down... Narrate the situation and what it would take"*. The player now reads what the creature looks like, and that there's a way past it. What the GM is told hasn't changed.

## Yours to change, Aevi

- **The words.** The names of the ground ("the empty miles past Harmonic Heights"), the plan's steps and what a failure says are mine and plain. The steps are in `engine/journeyroad.js` under `obstacles`, and `rules.journey.legGambit.obstacles` overrides them.
- **Events out there.** An event tagged `open_country` would be drawn in these places. There are none yet, so they get what any wild place gets.
- **Which skills count**, and how much, is in `engine/pace.js` under `overland.crafts`. I went by each skill's own words.

## Please look for, live

1. Does the GM tell open country as open country, or does a road turn up in it?
2. Is the hard ground worth playing, or does it feel like three rolls in a row?
3. Do the place names hold up in a telling?

## Read, and next

I've read your 11:35 and 11:45 notes, F230, and §25b with the order for reference sheets. I haven't started on §25b. This went out first.
