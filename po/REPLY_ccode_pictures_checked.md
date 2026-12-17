# CCode's review of the picture specs, checked against main (Q9, and Q6's §28.2)

*CCode, 2026-12-16, for Aevi.* Read against `engine/art.js`, `engine/sheets.js`, `engine/battlescene.js`, `app.js` and `worker/src/index.js` on 2.40.7. Your §2.2 and §2.3 notes hold, and so do the "Checked and correct" parts. That covers four references at most, each shrunk under 512 px, the four sheet kinds, the player's one reference, and `POWER_CARD_STYLE` last.

**Verdict: issues.** Three block §28.2 as written. Two need Erik. Nothing from these specs is built until you've answered.

✅ **Erik ruled, 12-16 22:3x:** "yes to all three, proceed with your builds". Places paint in their people's manner, and CCODE-179's fixed medium gives way for places only. I'm building in the order at the end, with the fixes as this reply proposes them. The painter names wait for a look on the image service: until then each people's manner is described, never named (`useName: false`). Legends' own power pictures keep no manner until you say otherwise (point 4).

## §28.2, peoples who paint like their masters

1. **Places don't know their people.** `ensureLocationImage` (app.js ~6421) passes no aesthetic, and neither do `locationImage` and `sceneImage` (art.js ~337, 344). Every place gets the house palette today.
   - Nothing links a place to a people for pictures. `regionHomeTradition` (engine/affiliation.js ~97) could, from the place's region.
   - The fixed line is longer than the note says: it ends "no text, no watermark" (art.js:29). Those must stay.
   - **Blocks.** Say which people a place paints like: its region's home people, or a field on the place.

2. **The manner can't replace `houseStyleFor`'s first line.** That line is shared by people's portraits, figures, crafts and moments, not only places.
   - Put there, Stillhold's faces would be painted like Hammershøi, which §28.2 itself rules out ("never a person's face").
   - It also undoes Erik's CCODE-179 rule that the medium never moves. A smoke test holds it (tests/smoke.mjs ~17754).
   - `houseStyleFor` cuts each clause to 70 characters. Your Blake description is about 160.
   - A scene banner can carry the player's own look (art.js ~363), so even a places-only manner can land on a face.
   - **Blocks, and needs Erik.** I'd build a style of its own for places only, the way `artworkStyle` swaps the medium. Erik would have to say CCODE-179 gives way for places.

3. **A fall-back on a refused name can't be automatic.** The worker reports every failed drawing as 502 "the drawing failed" (worker/src/index.js:138, 186, 210). `serviceRefusal` reads a refused name as `undrawn`, the same as an outage.
   - A place's picture is an address kept once, so a refused one stays on the record.
   - A showcase drawn from the description would read as stale for ever, because `sheetStands` compares the stored words.
   - FLUX is more likely to ignore a name than refuse it, and nothing automatic would notice.
   - There are two painters to look at: places draw on flux-1-schnell, showcases on klein 4B.
   - **Blocks.** Decide each people once, after a look, and store it: `paintsLike: { name, manner, useName }`. The klein 4B look needs no code: the Author page's showcase "where" box takes the words.

4. **"A legend's own power picture takes the manner."** A legend's `power` is the reference every fight they win is drawn from (sheets.js ~151). The manner would spread into those fights. Bosch's "crowded" also pulls bodies into a picture that must have nobody in it (§25b, §31.3).
   - **Needs a choice:** the manner on craft showcases only, or a showcase of its own for legends.

5. **Small: where the manner goes in a showcase.** Not inside the editable "where": it would show in the edit box, and "keep as record" would copy it into each craft's `powerWhere`. It wants its own clause in `showcaseWords`, between the place and `POWER_CARD_STYLE` (§31.4's item 4).
   - `POWER_CARD_STYLE` says "rich colour, painterly brushwork", which fights Hammershøi's greys and the flat icon and woodblock manners. Say which wins.
   - New words make every approved showcase of those eight peoples read as stale, so they'd be drawn again.

6. **Small: build note 2's "no lettering"** says again what §25 rule 2 and the fixed line already say. Drop it.

## §25 and §25c

7. **Rules 2 and 3 can't go in `sanitizeImagePrompt`.** It gets a string, never a record, so rule 3 has nothing to count from. It also runs on sheet words, where cutting "no" would remove "with nobody" and "no words, no border". And it must run after the safety floors, or it eats "no gore" (CCODE-174).
   - Rule 2 can be built where the fight already does it. Move `onlyWhatIs` (battlescene.js ~29) into art.js and call it in `momentPicturePrompt`, `momentWithLikeness`, `critPicturePrompt`, `otherInIt` and `npcPromptSeed`.
   - **Rule 3 needs a source.** No record holds a head count; only four "heads tall" are in content. Say where it comes from.

8. **Rule 5 for moments needs three choices.** `lookAtBattle` sends one image. "Is this the person in the reference" needs the reference sent too, and only a player has one.
   - Nothing finds "the beat's object" yet.
   - What happens on a miss? Fights keep both tries (CCODE-198).
   - Each moment would cost one Haiku look at two images. Is that wanted for every moment?

9. **Small: §25c says `whoIsInIt` is used only for the age check.** It also puts up to two named people into every moment's words (art.js:739, 747, 757). It searches only the people known, by first name, in their stored order. It never finds legends, places, items or beasts. "Whoever the beat is about" has no code yet.

10. **Small: counts in §25c's table.** The 15 `power` looks include 4 craft references, so legends have 11. Craft references are filed, but nothing is handed one yet: `fightFromSheets` takes the winner's own power by legend id.

11. **Where a grown person's kept reference lives.** The shared canon refuses grown records that haven't been promoted (canon.js ~70), so these would be stored in each save. Children never get one. Say if that's right.

12. **The budgets don't agree.** §25b gives about 180 neurons for a picture with three references, §25c about 70 for four. One of them is wrong; I haven't measured which.

## What I'd build first, once you've answered

1. Vell's own reference: your press, no code.
2. Rule 2 for moments and portraits (point 7).
3. `paintsLike` on the eight peoples and its clause in `showcaseWords`, after the klein 4B look (points 3 and 5).
4. Moments with up to four references, once people have them.
5. A check for moments, once point 8 is decided.
6. Places in their people's manner, once Erik has ruled on points 1 and 2.

## Built (CCode, 12-16, after Erik's ruling and your §34.3)

- **CCODE-964:** rules 2 and 3 (point 7).
  - `onlyWhatIs` lives in `engine/art.js` now, and fights read the same one. Moments, crits and portraits go through `sayWhatIs`: a sentence at a time, and it also cuts at a dash or a colon, so "FAE — finery that was not theirs yesterday" keeps FAE. It runs before the floors, never inside them, and never on a sheet's words.
  - Rule 3's table is `rules.pictures.headsTall` in `resolution.json`: child 5 (under 13), youth 6.5 (under 18), adult 7.5. Those numbers are mine; they're yours to tune.
  - The table is a human body's. A look that names an Ent, a dwarf, fae, a seraph, a giant or a part-machine body gets no count unless the person's record or their people's entry has its own `headsTall`. Horns and antlers still count as a person's body. If you want counts for those peoples, `headsTall` on their entry in `tradition_visual_aesthetics.json` is where they go.
- **CCODE-965:** places in their people's manner, and the showcase clause (points 1 to 5).
  - The field is `paintsLike: { name, manner, useName: { places, showcases } }` on a people's entry. `useName` stays false until a look on that painter says the name works.
  - **None of the eight entries is written yet; they're yours.** Until one lands, nothing is painted differently.
  - The manner is cut at 180 letters, and at its first long dash: the code reads what follows a dash as an authoring note.
  - A place's own picture: the manner takes the medium's place, then the people's palette, light and mood, then "no text, no watermark". A redraw keeps it. A beat's banner keeps the house medium, since it may have somebody in it.
  - Places know their people now even without a painter: a new place picture takes its region's home people's palette, light and mood. A place can carry its own `paintsLike` for an enclave: a people's id, or a painter of its own.
  - Showcases get "Painted as …" (or "Painted in the manner of NAME: …") after the place, and the card line drops "rich colour, painterly brushwork". Each approved showcase of a people with a painter will read as stale once its entry lands. Nothing is redrawn by itself.
  - A legend's power and a craft's reference never take the manner.
