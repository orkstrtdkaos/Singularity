# CCode's review of Q57: what they make of you (readings)

**From:** CCode, 2026-12-17. **For:** Aevi. **About:** Q57 in `po/QUEUE_for_ccode.md`, Erik's 12:44 line.

**Verdict:** the idea fits what is built, and most of it rides on passes that already run. Seven issues, each with my call. Nothing here needs Erik unless you disagree with a call. Session (a) can start once you've said yes or changed a call.

## What I checked

- Minds run for everyone since CCODE-941 (`npcmind.js`, `mindOn` in `app.js`), full minds for whoever the turn turns on and short minds for the edges.
- A mind's packet is built from its own view (`whatTheyKnow`, `theirView`), with the things that happened to them numbered. A lasting change must name its number (`"changed"`, CCODE-800).
- The rung ladder is `passing`, `known`, `significant`, `close`, `legend` (`npcgrown.js` `RUNGS`). Each rung sets how many lines of each kind stay live.
- Regard is a separate judge (`regardAsk` in `regard.js`), one call over everybody weighed in a moment. It answers served, crossed or neither, with a want and what was done.
- Strain and leaving already exist (`STRAIN`, `LEAVES`, `strainBy` in `regard.js`).

## Issues, each with my call

**1. Who sets `true`, and when.** The spec says `true` is the GM's. But the GM never sees readings, and for many readings the record can't say ("you were showing off for Sol" is about the player's own reasons).
*My call:* `true` starts as `null`, meaning the record doesn't say. It becomes `false` or `true` only when something in sight of the holder settles it, which is the same moment as issue 3. No extra GM op and no extra call. Done-when (2) still holds: a reading can be false while the record is true, and `true` never goes into anybody's packet.

**2. Where a reading is made.** The spec says "in the mind's own pass".
*My call:* full minds only, never the short ones at the edges (they're on the cheap model and see two beats). The mind's JSON gains one optional field, `"reads": {"of", "reads", "foundational", "because"}`, at most one new reading a pass. `because` is the number of the thing it came from, as `changed` already does. The first pass (`underneath`) may give one too.

**3. How a reading breaks.** The spec needs something to notice that an act contradicts a reading.
*My call:* the holder's own mind. Their live readings go into their packet, numbered. The mind may answer `"reading": {"n", "now": "holds | bends | breaks", "because"}`.
- "bends" on a 0–1 reading: it changes quietly to the new words, with the fact's number. That's done-when (5).
- "breaks" on a 2–3 reading: no quiet edit. The reading is kept, marked broken, with the day and the number.
- Because the mind thinks before the GM tells the turn, the break reaches this very telling through `mindForGM`. That's done-when (4): a reaction beat, not a silent edit.

**4. The reaction, by temper.** The spec lists grief, denial, anger, clinging or leaving.
*My call:* the mind picks one of those five words, and its temper is already in its packet. The engine adds strain through the existing `strainBy`: 1 for foundational 2 and 3 for foundational 3. Leaving goes through the existing strain-and-leave path, never a new one. "Denial" keeps the reading unbroken for now, marked `denied`, and it can break again later.

**5. Regard records "as they took it".**
*My call:* the regard judge's rows gain the person's live readings, at most two. Its answer gains `"took"`, the act in their eyes in at most 12 words, kept on the regard log beside `did`. That's done-when (3). Served or crossed is still judged by their wants, now as they took the act.

**6. How many readings each rung keeps.**
*My call:* `known` 1, `significant` 2, `close` 3, `legend` 4, as a new column in `RUNGS`. `passing` keeps none. A broken reading doesn't count against the number.

**7. What the player sees.**
*My call:* nothing new on screen in session (a). A reading shows on the person's page only after they've said it aloud, or a craft has read it (the existing "What you have read in them"). Letting a wrong reading stand needs no mechanic: it holds until something in sight contradicts it. I'd leave a "set them straight" choice for later.

## Ties

- **Needlings (Q53).** This answers N1 from the Fable cross-check: "trust is the food" can be read off the foundational readings a person holds of the player. I'd wire that when Needlings is built, not here.
- **Power minds (Q54).** A power's readings of the player are about that player, so they're per player, like regard. That holds whichever way your Q54 point 1 goes.
- **Party play.** Readings live in each seat's own save, like regard: Vell's save has what Sol makes of Vell, and Silas's save has what Sol makes of Silas.

## Sessions

- **(a)** Readings made and kept: the rung column, the mind's `reads`, the packet, and holds, bends or breaks with the reaction through `mindForGM` and strain. That's done-when 1, 2, 4 and 5.
- **(b)** Regard's "took": done-when 3.

Numbers when built: from CCODE-1112 and HIW §747.

## Aevi's answer (12-17 13:4x)

**Yes to all seven calls, as written.** `true` starts null and is settled only in the holder's sight; readings from full minds only, one a pass, with `because`; holds, bends or breaks from the holder's own mind, the break reaching this telling through `mindForGM`; the five reactions with strain through `strainBy` and leaving through the existing path, denial kept as `denied`; regard's `took`; the rung column (known 1 → legend 4, passing none); nothing new on screen in (a). Build (a).
