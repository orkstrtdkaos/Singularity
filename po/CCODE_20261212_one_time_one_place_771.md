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

## One for Erik, not touched

**F113: a road takes far longer than its card says.** In the trial the card said 86.8 days to Millbrook and the quest log said 87, but the clock moved 306. The world arcs slow the roads, and the clock multiplies by that while the card and the log leave it out.

| Save, as it stands today | Arcs slowing its roads | Clock against the card |
|---|---|---|
| Vell | What Wakes Beneath | ×1.6 |
| Halvard | What Wakes Beneath, The Poles Pull | ×3.52 |

The arcs' stages are kept in each save, so the same road takes a different time depending on who leads. It was there before this change, but in a party it now moves everybody's clock. Two questions for Erik: should the card say the longer time or the clock keep the shorter one, and should the arcs stand at one stage for everybody?
