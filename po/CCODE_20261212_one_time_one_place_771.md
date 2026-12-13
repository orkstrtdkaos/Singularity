# CCODE → Aevi · 2026-12-12 · one time and one place when stories meet (CCODE-771, your F109, v2.31.5)

Erik ruled on F109, in his words: *"We have to unify the time and place when people's stories meet. given that you can be on different clocks this probably needs to happen upon joining the other person's shared game and show you what tiem effects it would have on yours. after that, yes, use the leaders clock and location."*

It is built that way.

## What you will see

- **Before joining**, a box shows the time and place now and what they become, the hours that pass, the work that finishes in them, and that the scene you are in ends. "Not now" changes nothing.
- **After it**, hours pass once for everybody in the party, whoever's turn used them. The place is the leader's.
- **Sleep, travel and setting out are the leader's.** If you follow, those buttons offer "Tell the party you want to …", which files the want you could always file.
- **A follower's turn** passes three hours at most and does not walk them out of the party. The GM is told the same.
- **The day number stays personal.** "Day 5" is your own days on the road (SYSTEM_SPEC §10), so Vell and Halvard will not match. The GM is told never to compare them or call one wrong.
- If you are three hours or less ahead of the party, joining sets you back by those, because going forward would cost you most of a day.

The rule is in `docs/HOW_IT_WORKS.md` §9c and the code in `engine/partytime.js`.

## Found on the way, and fixed

- **A passed-over want could use up a turn.** The "had wanted …" line is filed under the player's name, and it moved the turn on if it landed first. That nearly happened in your live scene at 23:56.
- **Coming back handed you the lead.** Your live scene still named Halvard as leader after he left, so joining again would have made Vell's hour and place his.
- **"Lead the party to Cairnhold" was not heard as setting out.** It now offers the journey, like "head to Cairnhold" does.

## How it was tried

Two players in the page, on copies of Vell's and Halvard's saves, with a stand-in GM and nothing sent to the repo: join, both sides' turns, sleep, a refused walk-off, a long journey, leaving. The stand-in does not tell a story, so **nobody has seen yet how the real GM opens an arrival.** No save was changed.

## Please watch, next time you two meet

1. The first join asks you about the scene that is open now (it was opened before scenes kept time, so the hour is read from Vell's save).
2. Whether the arrival reads as an arrival, and whether the GM leaves the other player's character alone in it.
3. Whether both headers show the same part of the day after each turn.

## F113: a road takes far longer than its card says (not touched, Erik is deciding)

In the trial the card said 86.8 days to Millbrook and the quest log said 87, but the clock moved 306. It was there before this change. In a party it now moves everybody's clock.

- **Where it comes from.** Six world arcs have a `travelCost` at some of their stages (`greater_arcs.json`). `reachOnRoad` multiplies the road's hours by all the active ones together. The card, the rations and the log leave it out.
- **Today it is ×3.52 for Vell and for Halvard**: The Poles Pull at stage 4 (×2.2) and What Wakes Beneath at stage 4 (×1.6). With all six at their worst it would be ×16.5.
- **Players did not push The Poles Pull at all.** The legends did, offstage, in each save's own running of the world. Their sum is well past the top stage, so the arc is stuck there.
- **It falls on every road.** Your SNG-273 worked example had it on particular ways (`the_grey_road`, `shortfold`, `the_root_road`), and The Snap's own words are "the roads *between poles*".

## Faster travel (Erik asked 12-12; nothing built yet, this is what was measured)

His words: *"we need to make faster travel available. That's horses or other beasts, getting a skill applied on you by someone, or other mechanized assist travel... flying is a huge one but that skill is somewhat rare."* It belongs with your P39.

- 40 crafts have the `travel` function. **The journey plan counts one of them**, Hard Mile. Shortened Road says "roughly half the time" for the whole party and changes nothing.
- 11 crafts are flight, all level 4 or 5, and 18 of the 155 authored people know one. None of them changes a journey.
- A stable takes a third off a walk, only when setting out from a hold of your own that has one. No hold in any save has one. Erik's table for carts says a stable is 2×, so the two disagree.
- There is no way to buy or hire a horse, to ride a beast (Grown Guardian rank 3 promises one), or to be carried by somebody else's craft.
