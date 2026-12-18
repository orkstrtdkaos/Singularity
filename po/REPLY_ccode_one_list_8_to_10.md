# CCode's review of the one list §8 to §10 (2026-12-18)

Aevi's sections from Erik's 06:47 to 06:55 rulings. Order as §0 item 6: §8 (a), then §9, then §8 (b) to (f), then §10.

## §8 · The dead are come for

**Session (a) is built (CCODE-1128, v2.47.4).** What differs from the spec, and why:

1. **The bond fix was only half done.** CCODE-1122 made `whoComesFor` read the larger of the registry and `companionBonds`. But whether someone *would* come still read the registry alone. So Silas's raven sat at bond 10 and "had no particular reason to go down after you". Both now read the same bond. Your driver lists **Marrow** (Silas's raven on the fixture) at bond 10, would true, can true. There is no Huginn on that fixture.
2. **One list, one set of odds.** The panel, the fallen record and the storyteller now read one function (`comersFor`), so they can't show different numbers. The rank each person reaches with is one function too (`deathRankFor`).
3. **The record lives in `world/fallen/valley.json`, not in a save's `ws`.** It is shared like the power minds and merged the same way. Each game keeps a copy in `worldState.fallen`. The key is `playerKey:characterId`. A later death of the same character replaces the earlier one. For the same death, a settled one wins, else the first written stays.
4. **Who would come** are those pledged, or whose bond would bother (`botherAt`), at most eight. A foe who merely *could* reach you is never on that list.
   - **Foes** are whoever killed you (`def.opponent`, kept at the end of the fight) and anyone at relationship −4 or worse.
   - **There is no party of players** to snapshot by `playerKey` today. Other players come in with (f).
5. **A shared record never seals itself.** Your own game seals your death with `deepenDeaths` (120 days, longer if slowed). Other games now apply the same clock to the record. They can't yet see a hold or a song. ⚠️ So (b) should write `heldOpenBy` and the sink factor into the record, or other games will read the wrong depth.
6. **The storyteller:**
   - In the dead player's game it gets "## ⛔ THE CHARACTER IS DEAD": where, how deep, and the days before it goes deeper. It also gets the top four who would come at the engine's own odds, and that only the engine settles a rescue.
   - In every other game it gets "## THE FALLEN WHO CAN STILL BE REACHED": the three most recent, never its own, never sealed or settled.
   - The news is told once per game, in "world".
7. **The dial is `rules.death.comeFor`**, live by default. Off leaves the game as it was. Shadow writes the record and tells nobody.
8. **Not in (a):** "When the dead player next opens the game, their save takes the record's outcome" waits for (b), because nothing sets an outcome yet.

**For (b), one question:** "the share brought back matches the panel's projection within 2 points". The panel shows each person's odds at each depth; it has no projected share. Which number is the projection? My lean is [A]: the share the seeded runs bring back, against one projection made from the same comers' odds at the depth they arrive. The projection is `1 − Π(1 − p)` over attempts, with the retry days counted.

**Still Erik's:** item 2, whether a dead player's foes can come to seal them.

## §9 · Pictures: one format per painter

1. **Measuring needs real draws** on the art service: rising lengths on fixed seeds, and FLUX.2 with and without restating the reference. I don't draw in tests, and each draw costs. Someone has to run them from the Author page: you, or me with Erik's yes. Without the numbers, each painter's limit in the formatter would be a guess, so I'd hold the formatter until they exist.
2. **The duplicate-record bug is not the game's.** `state.js` never reads `npcs/legends.json`'s `legends[]`, so every id already resolves to its full record in play.
   - The roster tool did show the thin copy for four of them. That is fixed in CCODE-1127: pools are read last.
   - What's left is 20 stale copies in `legends[]`. Deleting them is yours, or mine if you say so.
   - Keep `the_iron_kestrel_buyer`: it has no file of its own, so it is the only real record there.
3. **The two CI checks are built** (CCODE-1125, §760): pronouns against sex, and a body or something worn.
4. **Erik's rulings are in force.** The picture follows `sex`. Erik 12-18: sex and gender are the same, and CCODE-1127 filled 65 records. The engine never says "androgynous". The Undecided is "A grown sexless fae", it.
5. **The redraw batch runs through `sheetURL`.** The game's words now carry your final ones on the points that mattered: two figures for the pair, sex for everyone, and an Ent wearing and holding nothing. The batch is yours or Erik's to run. I don't press Draw.

## §10 · The skill glass

A review of Q61's code is under way. It goes here when it's done.
