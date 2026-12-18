# Portrait review: the first portraits against what is written

*Aevi, 2026-12-17 19:xx, for `po/TASK_aevi_portrait_review.md` (Erik, 17:29: "reviewing the images against the written descriptions and tradition styles… prioritize which ones we should regenerate… write the actual prompts… testing before running a batch this big").*

## What I did

- **Looked at all 191 drawn portraits beside their rows,** on eight contact sheets of 24 (`po/ref/portrait_review/contact_sheet_1..8.jpg`), each tile captioned with its number, stated sex, people and two flags: no sex word sent, and no clothing word sent.
  - I judged each against the written look, the stated sex, the people's dress and the tradition's manner.
  - Erik's two missing ones (Veyra, Lissome) are judged from his report.
- **The tally:**
  - **25 to redraw first** (sex wrong, undressed or sexualised, an adult drawn as a child, the wrong people, no look at all, a place drawn as a person);
  - **24 clearly off** (modern clothes, thin dress, a face that reads as the wrong sex);
  - the rest **fine or close**.
- Every judgement is in `judgements.json`; the words for all 49 are in `redraw_words.json`, ranked.
- **Tested before any batch:** two rounds, eleven pictures, each on its original seed so only the words changed. They were drawn through the game's own art service from the game's own site in Erik's browser. Results are below. No save, canon file or Author page was touched.

## Why they went wrong (four causes, and they explain almost all of it)

1. **The sex is never sent.** `sheetWords` sends the record's `look` and nothing else. The ordinary NPC picture states `gender` (art.js, "the Pell-rendered-male fix"); the first portrait lost that.
   - Where the look happens to say "woman" it holds. Where it doesn't (Solvace, Lenten, Isolde, Tamsin Galt, the Unmet), the painter guesses, and guesses man.
   - By my count 22 records that state a sex send no sexed word at all. I count any "she", "her" or "woman" in the look; Fable's 77 counts more strictly. Either way it's the same fix.
2. **No clothes are sent.** 104 of the 195 send no clothing word. A look that describes a body and nothing worn gets a body: Sona, Archivist Lom, Aro, Bricke, Sable, Maker Orrin, the Ferryman, Windlord Kaelen, King Odran, Veyra.
   - The record's `gear` usually names exactly what they wear (Veyra: "light brigandine, mended at the left shoulder"), and it isn't sent.
   - Neither is the people's dress, which `tradition_visual_aesthetics.json` `people` already holds and the ordinary NPC picture already reads.
3. **Some looks are behaviour, not appearance.** "He does not set his feet." "Delighted to see you." "You will not agree with anyone else about what they looked like." A painter can't paint a sentence about what someone does. Three portraits were sent "A person." ⛔ For two of them that isn't a missing look. **The High Luminary and the Deep Warden each have a full look in their own file** (`npcs/the_high_luminary.json`, `npcs/the_deep_warden.json`), and a second record with the same id in `npcs/legends.json` has none. The portrait read the empty one. That's a lookup bug for CCode: one id, two records, and the empty one won. The Iron Kestrel Buyer ("The Concordat") is only in `legends.json`, with no look and no person record.
4. **Small things the words got wrong:**
   - Champion Vael's own look said "Carries **himself** a half-inch taller than **he** is" for a woman. That's a content error, now fixed in `npcs/champion_vael.json`, and the only one: I checked every look against its sex.
   - "Small" with no age drew a fae adult as a child (the Keeper of Small Debts).
   - Two Precursors whose record says "Nothing to appear" were drawn as a man in a suit and a shadow-man.

**Modern drift** (business suits, jeans, overalls: Halvex, Warden Coll, Dame Iseult, the Scouring Hand) comes from cause 2. With nothing said about clothing, the painter reaches for today's. Saying what they wear fixed Halvex in the test.

## The ranking: redraw these first

Order: undressed and sexualised first, since this is a family game and they're the ones a player can't unsee; then wrong sex; then the rest.

| # | Who | Kind | What's wrong | Fix |
|---|---|---|---|---|
| 1 | #21 Seraphine the Unbending Witness | undressed or sexualised | white enamel cuirass came out as a short white dress with bare legs: sexualised and wrong | same look, new words |
| 2 | #43 Saehara the Undefeated | undressed or sexualised | 'exact silver cuirass' drawn as a bikini-cut armour with bare legs | same look, new words |
| 3 | #59 Sona of the Middle Way | undressed or sexualised | in a sports bra and briefs; the look describes a body and no clothes | same look, new words |
| 4 | #65 Archivist Lom | undressed or sexualised | in a loincloth, emaciated; the look describes skin and hair and no clothes | same look, new words |
| 5 | #67 Aro of the Horizon Reach | undressed or sexualised | drawn nude, mannequin-smooth; 'He does not set his feet' gives nothing to paint | new look line |
| 6 | #72 Bricke of the Making | undressed or sexualised | in briefs, bare-chested, slight and young; the look is two traits and no body or clothes | new look line |
| 7 | #111 Odran Under-the-Stone | undressed or sexualised | a king in a stone crown, bare-chested in a ragged loincloth; no clothes written | new look line |
| 8 | #121 Orrin Nine-Thumbs | undressed or sexualised | shirtless in shorts and barefoot; the look gives a body and no clothes | same look, new words |
| 9 | #146 Sable | undressed or sexualised | in briefs, bare-chested; the look is a body and a stride | same look, new words |
| 10 | #164 Tam the Ferryman | undressed or sexualised | shirtless in shorts, barefoot; the look gives skin and no clothes | same look, new words |
| 11 | #171 The Undecided | undressed or sexualised | a near-nude dark figure; 'You will not agree… what they looked like' gives the painter nothing | new look line |
| 12 | #180 Veyra of the Levelled Lance | undressed or sexualised | Veyra of the Levelled Lance: drawn topless (Erik's report); the look gives no armour, her name and people do | new look line |
| 13 | #188 Kaelen Ashwing | undressed or sexualised | shirtless in shorts and a helmet; 'hair cropped short for the glider' became a crash helmet | same look, new words |
| 14 | #81 Vael of the Redline | sex wrong | SEX WRONG: a woman drawn as a bare-chested man in shorts; 'Marcher red at the shoulder' became a red shoulder-patch on bare skin | new look line |
| 15 | #113 Sigrun of the Black Water | sex wrong | SEX WRONG: a dwarf queen drawn as a long-haired man | same look, new words |
| 16 | #114 Seraphine, the High Luminary | sex wrong | SEX WRONG and NO LOOK: the record's look is empty; a woman drawn as a crowned man | new look line |
| 17 | #117 Lenten | sex wrong | SEX WRONG: a woman drawn as a man | same look, new words |
| 18 | #152 Solvace of Glasshome | sex wrong | SEX WRONG: a woman drawn as a man in a black shirt | same look, new words |
| 19 | #157 Tamsin Galt | sex wrong | SEX WRONG and undressed: a woman rider drawn as a bare-chested man | same look, new words |
| 20 | #173 The Unmet | sex wrong | SEX WRONG: a young woman walker drawn as a man (small, far down the road) | same look, new words |
| 21 | #183 Warden Isolde | sex wrong | SEX WRONG: a woman warden drawn as a man | same look, new words |
| 22 | #166 The Keeper of Small Debts | adult drawn as a child | drawn as a CHILD; the record is an adult fae ('Small, tidy, apologetic') | new look line |
| 23 | #181 Thren, Walker of the Thin Edge | wrong people | WRONG PEOPLE: a silver-beech Ent drawn as a grey troll with an afro | same look, new words |
| 24 | #116 The Concordat | no look written | NO LOOK: empty record; drawn bare-chested in shorts | needs a person record and a look first |
| 25 | #62 Akinetos | not a person | a site, not a person ('Nothing to appear'), drawn as a man in a suit | a place, no figure |

**Then these 24:**

| Who | What's wrong | Fix |
|---|---|---|
| #16 The Scouring Hand | modern white overalls and gloves: a lab tech, not an Unmaker of the world | same look, new words |
| #24 The Hour-Hoarder | 'sharp yellowed face' drawn as a green goblin face | same look, new words |
| #52 The One Who Bridged the Unbridgeable | no clothes written: a bare-chested dwarf in a loincloth | same look, new words |
| #54 The Penitent Maw | black lacquered cuirass drawn as a black mini-dress, bare legs | same look, new words |
| #60 Aelith of the First Shape | a short black slip and bare feet; the look gives the painter nothing to dress her in | new look line |
| #79 Castellan Brannoch | 'a square, grey man' drawn as a grey stone statue | same look, new words |
| #83 The Cogitant Ninefold | drawn unclothed, mannequin-smooth (Erik cleared 'the Cogitant Ninefold', check which one he meant) | same look, new words |
| #87 Iseult of the Kept Word | a tank top and jeans: modern dress for a Marcher dame | same look, new words |
| #99 Greta | reads as an old man; sex not clear enough in the words | same look, new words |
| #100 Grimma Stonesworn | a dwarf woman drawn bald and ogre-faced, reads male | same look, new words |
| #109 Kenosis | 'Nothing to appear… the Veil' drawn as a shadow-man: a person where the record says there is none | a place, no figure |
| #115 Corvane, the Deep Warden | NO LOOK: the record's look is empty; whatever was drawn was guessed | new look line |
| #118 Thalanor Silverbough | an elf lord in a scant silver-thread wrap, bare chest and legs | same look, new words |
| #119 Lucifer | Lucifer as a gold nude in a loincloth; 'entirely surface' needs a visual idea, not a body | new look line |
| #120 Lys of the Veiled Reach | a low-cut corset; she 'addresses the stands', so arena dress, not a bodice | same look, new words |
| #123 Marn of Two Forms | shirtless; 'unremarkable until he moves' gives nothing to dress | new look line |
| #124 Marshal Veyn | a Marcher marshal drawn in a red house-dress, barefoot | same look, new words |
| #126 Master Taro | a Somatic grappler in a loincloth: closer to his people, still underwear | same look, new words |
| #139 Pell Ran Marsh | Pell (Silas's partner) reads male at this size; check large | same look, new words |
| #163 The Bright Bargain | a fae drawn as a plain woman in a modern T-shirt; nothing of her people | new look line |
| #175 Tolvess the Unhurried | shirtless; 'a broad young man with too-warm hands' and no clothes written | same look, new words |
| #182 Warden Coll | a modern business suit | same look, new words |
| #187 Saba of the Long Road | a very old dying woman reads as an old man | same look, new words |
| #193 Halvex Coil, the Rewriter | Halvex in a 1950s grey suit and necktie: modern, and his resewn plate is gone | same look, new words |

**Erik cleared** the Cogitant Ninefold, Marisol of the Reef and the children. ⚠️ Two portraits carry that name: #14 *the_cogitant_ninefold* (part-machine, dressed) and #83 *cogitant_ninefold* (drawn unclothed). I've kept #83 as cleared and flagged it, in case he meant #14.

## The test: same seeds, new words

**Round 1, six subjects:**
- **Champion Vael:** man → woman in Marcher plate with her blade.
- **Adept Sona:** sports bra and briefs → leathers and a temple robe hung with charms, staff in hand.
- **Veyra:** topless → armoured, holding a lance that was too short.
- **Halvex:** modern suit and tie → his coat and plate, stylus in hand.
- **Aro:** nude → dressed, though my own "quilted jacket" read modern.
- **The Keeper of Small Debts:** still too young.

**Round 2, five subjects:**
- **The Keeper,** with an age (forty): plainly a grown woman with her ledger.
- **Veyra:** "a lance-knight of the jousting circuit… holding a long jousting lance upright, taller than she is" gave a knight in plate with a tall lance.
- **Aro,** in a leather jerkin: right.
- **Warden Isolde:** man → woman.
- **Lenten:** sex female and gender nonbinary; I sent "androgynous, female-bodied" and got that. Erik ruled at 18:30 that the picture follows the sex, so the words now say "a grown woman".

**Every test fixed what it was aimed at.** The two that needed a second round needed a better *look line*, not a different rule.

## What every first portrait should be told (for CCode to review: changes to `sheetWords`)

In this order, after the pose line:
1. **Who:** "A grown {people} {woman|man}{ of AGE}." Sex comes from the record's `sex`, which is the body, R24; age from `age` where written.
   - ~~A nonbinary `gender`: "a grown androgynous person, female-bodied"~~ **Withdrawn (Erik 18:30: "they look human so they should have a sex").** The picture follows `sex` alone, and `gender` never changes the body. Lenten is drawn as a woman.
   - An Ent: "An Ent." Sex `none`: the people noun.
   - "Grown" goes on every adult. That's what fixed the Keeper; it costs nothing, and a minor never reaches here (`isMinorSubject` already returns null).
2. **The look,** as written.
3. **"Wearing {…}"**: the record's `gear` items that are worn (armour, mail, robes, coats, leathers…), names resolved through the items catalogue and cut at the first dash or comma.
4. **"Dressed the way the {People} dress: {…}"**: the sentences of `tradition_visual_aesthetics[tradition].people` that are about clothing, the layer the ordinary NPC picture already reads. Skipped for bodies that aren't dressed like people (Ent, Precursor, constructs, dragons in their great shape).
5. **"Holding {…}"**: the first weapon or tool in `gear`.
6. **The style line, plus "Everything worn is hand-made."** That's the positive phrasing (say what is, never what isn't). It anchors the period without naming the modern.
7. **No figure at all** where the record says there's nobody to see (Akinetos, Kenosis: `people: precursor`, look begins "Nothing to"). Draw the place instead; the words are in the file.

A Python mirror of all of this is `proposed_words.py`, which made every line in `redraw_words.json`.

**Two content checks I'd add to CI (mine to fix when they fire):**
- a look's pronouns must match its sex (that's how Vael was found);
- a look must name a body or something worn, and an empty or behaviour-only look gets a portrait only once a line is written.

## Look lines, now written into the records (Erik's yes, 18:30)

- **Ten people's `appearance` is rewritten paintable-first, with the record's own words kept after it.** The old line is kept in `_appearanceWas_20261217`:
  - Veyra, with Erik's addition: "a visored jousting helm hanging at her belt" ("if Veyra is a lancer she needs a helmet with visor, even if it hangs on her belt");
  - Aro, the Keeper of Small Debts (now "of forty"), Bricke, Marn, Aelith, the Bright Bargain, the Undecided, King Odran and Lucifer.
- **The High Luminary and the Deep Warden** keep their own written looks; the fix is the lookup.
- **The Iron Kestrel Buyer** still has no person record to put a line in.
- **Champion Vael's** pronouns are fixed.
- `content_ci` passes, and `redraw_words.json` is regenerated from the records as they now stand.

## The batch, when it's run

49 pictures, each on its first seed (`show:npc-<id>#1`) with the new words, so the result can be compared like for like. Drawing goes through the Author page or `sheetURL` once `sheetWords` changes, never as hand-made URLs.
