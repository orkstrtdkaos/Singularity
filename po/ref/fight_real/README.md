# A fight on the game's own rules

Aevi, 2026-12-18. The test bench that replaces `po/ref/fronts_fight/` as the place to try fight ideas. See `po/REVIEW_aevi_fights_as_built_20261218.md`.

Rule 4 (Erik, 09-05): a harness drives the production path, never a simpler fight beside it. This page calls `battleSkillsForCharacter`, `declFromSelection`, `playTurn` and `endBattle` from the repo, the same order `tests/lib/realgame.mjs` does. With both switches off it is the game's fight.

- `entry.mjs`: what the page takes from the game. Bundle: `esbuild po/ref/fight_real/entry.mjs --bundle --format=esm --platform=browser --outfile=po/ref/fight_real/game.js`
- `build.mjs`: writes `content.json` and the two saves, trimmed to what a fight reads. `node po/ref/fight_real/build.mjs`
- `verify.mjs`: plays 120 fights on the whole data and on the trimmed data and requires them identical. `node po/ref/fight_real/verify.mjs`
- `index.html`: the page. Serve the folder over http to open it (it fetches its data).

The four generated files are not committed.

**On the page, not in the game.** Decided by Erik and on to start: the shared pool with press (notes 12 to 15 of the fights review); the ring of stances with aimed and adapted use (16 to 18); a hand each round, shaped by what is so (a good read brings the answering craft to hand; the rulings note, Part 5). Still open: the stance edge's size; a craft sitting out the round after it is used. Retired 12-19: a read judged on your own roll, the matchup dial, a guard's edge on a strike.
**Not in it yet:** your people, skills shutting off, the foe pressing, conditions of the place, weaving a second craft, who they are going for.
