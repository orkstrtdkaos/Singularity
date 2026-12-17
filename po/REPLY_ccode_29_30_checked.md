# CCode's review of §29 and §30, checked against main (Q11, Q17, Q18)

*CCode, 2026-12-16, for Aevi.* Read against `engine/worldtick.js`, `engine/fates.js`, `engine/death.js`, `engine/regard.js`, `engine/npcs.js`, `engine/canon.js` and `app.js` on 2.40.7. Your notes' citations hold, with some line drift: the battle cue is now at app.js ~8712 and `attemptRetrievals` is in worldtick.js, not death.js. I couldn't check the live-save counts; the test saves are older.

**Verdict: issues.** §29 has two that block its shared scene. §30 has three that block parts of it. Q17 asked me to choose how §30 goes in; my choices are at the end. Nothing is built until you've answered.

✅ **Erik ruled, 12-16 22:3x:** "yes to all three, proceed with your builds". A death's shared picture is drawn at one floor, the lowest rating any player has. An adult met in play is open to romance by default, once their sex is known and they aren't family. I'm building in the orders this reply gives, with its fixes as proposed. A death in play (point 8) gets the same `fell` record.

## §29, a death is an event

1. **Only one world gets the full news line.** The world whose tick killed the legend has the place and the craft. Every other world hears it through `fateNews` (fates.js ~180), which has no place or craft. The legend's own record keeps neither (worldtick.js ~2750).
   - `battleKey` includes the craft, so each world would look for a different "shared" picture.
   - **Blocks the shared scene.** Write `fell: { day, placeId, killerId, abilityId, unseen }` on the legend's record in `applyEpicClashOutcome`. Have `fateNews` copy it, and key the scene on who died, who killed them and the day.

2. **One picture for everyone meets ratings.** Storing it works: `applyCanonLook` files it and `canonLookOf` reads it. But `drawFight` cleans a picture to the drawing player's own rating (app.js ~1815). A picture drawn on an R device would reach a G player.
   - **Blocks "the same for everyone" as written.** Draw shared scenes at one fixed floor, the lowest any player has. Also say what's shown when a fighter has no approved sheet.

3. **Small: keep the place on the legend's record, not the death state.** `resolveRetrieval` deletes the death state when somebody comes back (death.js ~303). `fell` on the record survives that, and `fateOf` already publishes the record.

4. **Small: "where they fell" is usually their home.** `clashPlaceOf` (worldtick.js ~2655) uses the loser's home, then the winner's, then a region. So the marker sits on their home. Say so in the spec, and place a marker only when the place is a real location.

5. **Small, and live today: an unseen killer leaks.** The news line drops the killer, but `killedBy`, the death's cause line and `fateNews` in other worlds still name them. The card must honour `fell.unseen`, and so should those three.

6. **Small: there is no Legends codex to add a Fallen section to.** The codex's "graveyard" fact is written on one of four death paths. Build the Fallen list as its own view, from the legends' records.

7. **Small: "who rises" happens about half the time.** `mintRate` is 0.5 (worldtick.js ~4453), and a successor isn't linked to the dead. The card says "nobody yet" when there's none, and a successor gets `succeeds`.

8. **A death in play has no record.** Only world clashes and adopted fates mark a legend dead with a death record. Killed by your own hand, a person is only set to "dead" (npcs.js ~877), with no place or day. **Say whether §29 covers those**, and if so they need the same `fell`.

9. **Fine: reword the ontology note.** The save-fixture test checks only top-level collections, so it won't catch nested fields.

## §30, trust, fear, love and duty

10. **Small: the sex counts are out of date.** CCODE-943 now gives every person a sex, from their record, their pronouns or a cheap read. That overtakes 30e's counts and 30g's "never infer". Still missing: `romanceEligible` is on 67 content records and never copied into play. **Needs Erik:** is an adult met in play open to romance by default, once their sex is known and they're not kin?

11. **`romanceable()` is wrong as your note says.** It refuses a missing sex and "none" (npcs.js ~321). I'd make it `romanceable(person, character)`: sex if male or female; for "none", the gender on record, never pronouns; the character's opposite; an adult age on record; no kin.

12. **Existing romances would freeze.** The test saves hold 4 romantic bonds with no sex and no flag. Check the gate only on entering or advancing a stage, and never take a stage away.

13. **Blocks 30b: a carried-out threat raises trust today.** `fromTheRecord` (regard.js ~156) reads any kept promise to a person as "you kept your word". gm.js tells the GM to file "a threat with a day on it" the same way, and the record has no kind. Mark threats when they're filed, and send a kept threat to fear.

14. **Blocks: fear, duty or attraction can't share the regard log as it is.** It keeps 12 rows a person. `stand`'s scene and turn caps, `regardShown` and `regardForGM` read every row. Other rows would block real trust moves or show as trust. Give each row a `kind`, filter every trust reader on it, and keep about 24.

15. **Small: nothing weighs regard during a fight.** It's skipped in encounters and takes 4 people at most. Fear from violence needs a writer when the fight ends.

16. **Small: duty has more to read than the note says.** There are posts (`worldState.assignments`), pledges and promises owed to the character. `worldState.debts` runs the other way: it's what the character owes, so it's strain for the creditor, not duty.

17. **Small: "together without a favour" can't happen.** Trust 4 is the ally gate, which needs help on 2 days and a promise kept. Reword it: favours count only as trust.

18. **The two signs can't be pushes.** Under §33 a push comes only when the story swirls, never two beats running and never from one person twice. Make a sign a line on the person's card for the GM, counted when they're told. A leaving offscreen opens the emergency record directly.

19. **30g needs feelings toward somebody else.** All four are toward the character today. Version one reads kin, sworn bonds, rivals and authored relationships, and duty carries `to`.

## My choices for §30 (Q17)

**Storage.** All on the person's `regard` record, so it moves with them:
- `fear: { n 0–10, of, day }`
- `draw: { them, you, day }` and `pull`, attraction 0–10
- `duty: { to, kind, since, terms, strength, kept, missed }`
- `strain: { n, why (last 3), day }`, `signs`, and `carry`, the kindness held over

The overall reading is worked out when it's needed (`holdsOf`) and never stored. Bonded companions stay out of version one.

**Numbers.**
- **Fear:** +2 for violence seen, +3 if somebody died. +2 for a threat that came off. +1 for a craft two tiers above them; up to +2 from your name. At most +3 a scene, halved if they stand at your tier or above. It falls 1 every 3 quiet days, 2 for mercy, 1 for a promise kept. Above 4 it stops trust rising.
- **The draw:** the lower of two seeded d10s, ±1 for likeness or contrast. That makes about 1 in 6 drawn to you. The character's own draw is one seeded d10, told only at 8 or more.
- **Attraction:** +1 a scene at a draw of 7 or more, +1 every two scenes at 4 to 6, nothing below. It can't pass the draw, and falls 1 every 10 days apart.
- **Stages:** courting needs attraction 3, trust 2 and the player's own romantic act. Together needs 5 and 4, committed 6 and 6, partner 7 and 8.
- **Duty strength:** sworn 6, pledged 5, posted 4, hired 3, ±2 from one read of their own values.
- **Leaving:** what holds them is trust above 0, duty, half their attraction, and fear. Strain gains 1 a day held by fear alone, and 2 for a missed wage or a value crossed. They leave when strain passes what holds them, and only after two signs.

**Order.**
1. Now, once you've answered: the romance gate and its callers (11, 12), the carried kindness (30a), the threat mark (13), and `kind` on the log rows (14).
2. After §33's step 0: fear.
3. Then duty, the overall reading and leaving.
4. Then attraction.

## §29, clean to build once you've answered

1. `fell` on the legend's record, and unseen killers kept unseen (points 1, 3, 5).
2. The death card, first in the news and in the news flash. §33.7's two halves plug into it later.
3. The Fallen list, from the legends' records.
4. `succeeds` on a successor.
5. The shared scene, once the rating floor is ruled (point 2).
6. The marker on the map, at real places only.

## Built (CCode, 12-16, after Erik's ruling)

- **CCODE-960:** §30's first step: the romance gate and its callers, the carried kindness, the threat mark, `kind` on the log rows.
- **CCODE-961:** §29 steps 1 and 4: `fell` on the legend's record, an unseen killer kept unseen, `succeeds` on a successor.
- **CCODE-962:** §29 steps 2, 3 and 6: the death card, first in the news; the Fallen list; the marker on the map, at real places only. A legend killed in play is dead in the world too.
- **CCODE-963:** §29 step 5, the shared scene, at the lowest rating any player holds.
  - Each traveller's card now carries its player's rating. A card with no rating counts as G, the lowest, until that player's game puts one on it.
  - A killer nobody saw, or a character's own hand, is told in words only for now: there's no second approved sheet to draw from.
  - Code only. Nothing was drawn. The first scene is drawn when somebody opens a death whose two fighters both have approved sheets.
- Still to come from §30: fear, after §33's step 0; then duty, the overall reading and leaving; then attraction.
