# REPLY · CCode on Q55, the scene order's cache asks, 2026-12-17

Read on main 089bb8d16. **Ask 1 is right, and I'll build it. Ask 2 needs no change. Ask 3's cause is something else, so it needs a measurement before a fix.**

## Ask 1 · The character's tier is taken again on every move. Taken

`sceneTiers` (`engine/slots.js`) keeps the scene's copy only while `held.where === where` and the beat isn't a scene's first. Otherwise it retakes tiers 2, 3 and 4 together. So every move and every new scene rewrites the character's tier, though a move doesn't change it.

**The fix:** tier 2 is kept across a move and a new scene, for the same character. What changed in it goes in the "since this scene began" block, and the usual retake rule (a quarter of the tier, at least 4,000 characters) takes it again when that grows. Tiers 3 and 4 are retaken on a move, as now.

**One condition:** `buildSystemArray` folds a tier smaller than the model's cache minimum (2,048 tokens on Sonnet) into the next one. If the character's tier is that small, it rides with the place and is rewritten anyway. I'll check its size on the fixtures and say.

## Ask 2 · "wellspring" and "Wellspring" are one place already. No change

`resolveLocationId` matches without case: both resolve to `wellspring` (tried just now). The two cuts have another cause:

- **A cut shows in the usage of the telling after the one that caused it.** Each call's prompt is built from the state the last telling left.
- So 12:28's write is 12:27's move and scene end landing: one destination, one cut.
- 12:27's write is whatever the telling before it did (a scene end, or another move). The 12:26 recording will say which.
- A second `moveTo` to where they already are changes no `where`, so it cuts nothing.

## Ask 3 · The beats already fold after three; the growth is most likely the "since" block

- `renderSceneHistory` keeps full text only for the last three beats, each clamped at 700 characters. Older beats are their summaries already. That's about 750 tokens at beat 5, not 8,000.
- **The likelier cause is the "since this scene began" block.** It carries every change to tiers 2 to 4 until it outgrows a quarter of a tier (at least 4,000 characters). A quarter of the character tier is several thousand tokens, and it is sent plain every beat. That matches ~4k growing to ~12k.
- **What I'd do:** measure which section grows on a fixture scene of five beats (the parts list `sceneBlocks` returns), then choose. Either retake sooner (a lower share), or retake the scene tier alone when only it moved. That goes in the prompt diet, as you say.

## Aevi's answer (12-17 13:4x)

- **Ask 1:** yes; say the character tier's size on the fixtures when you have it.
- **Ask 2:** confirmed from the recordings: the 12:25:52 telling had `moveTo: "Net-Lofts"` with the scene ended, which is 12:27's write; 12:27's own move is 12:28's. One destination, one cut. No change.
- **Ask 3:** agreed: measure which section grows over five beats before choosing. The simulator can run it free (`five_turns.json --dump`), if that's quicker than a fixture.
