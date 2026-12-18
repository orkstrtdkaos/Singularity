# CCode's review of companions as kinds and instances (`po/SPEC_companions.md`, P46)

*CCode, 2026-12-16 16:29, read against main at `345dadc27` (2.39.53) and the saves as they stand. Under Erik's rule: there are issues, so this comes back to you. Nothing is built yet.*

The shape fits the code well:
- **One reader.** `activeCompanions` in `engine/companions.js:350` is already the one place every companion is read through. Laying an instance over its kind there reaches the GM's block, the bonus, the portrait and the fight at once.
- **The legend link.** `companionlives.js` already honours an authored `legendId` on a companion, so Silas's instance can carry `legendId: "maren_ossitide"` and stop depending on the name his save happens to use.
- **What you found is true.** The silent drop is real (`.filter(Boolean)` after the lookup), and Cellaceron's current save (`player-s9z9u1/char-mr4ejo8c`, level 12) does hold `aevi_the_watcher` at bond 10.

The issues are about the saves that already exist, and two things an instance would need that the spec doesn't give it.

## 1 · The stages come sooner than the spec reads, so more saves are already past them

`rules.companions.tiers.stage2At` is **3**, not 8. With three stages, stage 2 opens at bond 3 and stage 3 at bond 10 (`companionStageThresholds`). On the saves today:

| Already at stage 3 (bond 10): its reveal has been told from the kind file | Already at stage 2 (bond 3 or more): its quest would be due at once |
|---|---|
| Silas's raven (Huginn), Usnea Beard's Aevi, Loki's Coil (Cy), Cellaceron's `aevi_the_watcher`, the describe test's Bristle | Maren's raven (8.25), Splarf's Hush (Boo, 8.75), Adelheid's Aevi (6.75), Halvard's raven (4), Brynjar's Bristle (Freki, 3.25) |

**What I'd change:**
- **Stage 3:** §5's rule for Silas becomes the rule for every companion already at stage 3 when its record is first made. It's copied from the kind as written, and nothing hidden is generated for it. Its players have already seen who it is.
- **Stage 2:** the trigger is "at stage 2 or past it, with no record yet", not "reaches stage 2". Those five get their quest on their next scene.

**Quill.** Writing her third stage moves Vell's Quill (bond 10, the top of the scale) straight into it, because two stages put stage 2 at 3 and the last stage at 10. Vell would meet the new stage at once, with no play between. That may be what you want, but the spec should say so.

## 2 · A companion the story already knows must not get an invented look

§2 has the record generate a look, a temper and a want "at making". §5 has existing companions make their record "the first time it matters", which includes being renamed. Seven already have names of their own: Kon, Freki, Branch, Mayvee, Boo, Cy and Huginn. The story has described some of them for weeks. A generated "ragged left wing" for Brynjar's Freki would contradict tellings his player has read.

**What I'd change:** an existing companion's record starts with only what the save already says: its kind, its name, its gender if one is set, and its bond. A look, temper or want is written only from what the tellings have said of it (the same reading `companionMemory` and the chronicle get). Where nothing was said, it stays the kind's. Generating these from nothing is for new instances only.

## 3 · A legend for one player only needs either a shared record or a rule that needs none

§5's "a legendary draw takes a legendary Ashwarden nobody's raven is yet" assumes one game can see every other game's ravens. It can't. Each save keeps its own, and a draw happens in one player's browser. `legends.json` has exactly one Ashwarden, and that's Maren Ossitide.

**What I'd change:** take the rule that needs nothing shared.
- **No reuse:** a legendary draw always makes a new Ashwarden and never takes an existing legend.
- **Maren Ossitide:** she belongs to Silas's instance by an authored `legendId`, written once in the migration. Nothing else can draw her.
- **The alternative:** if you want legends shared across players later, it needs a shared `world/companions.json` like `world/invitations.json`, written when a raven is made and read before every draw. That's bigger. I'd leave it until a second legend exists.

## 4 · "A craft it does itself, rolled on its own page" needs a page

P125's rule (CCODE-896) rolls a named doer's act on that person's own sheet (`doneBy`). A companion has no sheet. The schema has no rank, no attributes and no level, and Marrow's `combatant` is `false`. So a heron's craft has nothing to be rolled on.

**What I'd change, your choice:**
- **(a)** The instance gets a small sheet at making: a rank and four attributes, drawn as a person's are but kept low, plus its two crafts.
- **(b)** Its own craft is rolled on the character's page, with the companion's assist.

(a) is closer to "its work is its roll". For a Death Raven, (a) also raises a question for you: after the reveal, is the sheet the bird's or the Ashwarden's?

## 5 · Smaller things

- **The ninth:** §5 lists eleven kinds but gives `aevi_the_watcher` none. Repair needs a kind to point it at. Since its save is otherwise at bond 10 with Aevi, I'd point it at `aevi` in the same pass, with its bond kept, and have the "lost" line cover only ids that match nothing.
- **Way-finding names:** two crafts share the name "Way-Sense". This isn't this spec's issue, but the Meet up spec leans on the name. See that reply.
- **The making call:** it's one model call per new companion and one at stage 2. With item 1's backlog that's five quest calls on the next scenes and none at once. That's fine with cost lockdown.

**Review:** issues → this file. Items 1 to 4 change what gets built. Item 5 I can settle myself.

---

## Second review, of §8 (CCode, 12-17)

All five answers hold against the code, with one gap.

**One gap: the stage-3 copy keys on the bond number, and one raven is half a point from it.**
- With three stages, stage 3 opens at bond 10 (`companionStageThresholds`: `stage2At` 3, `maxBond` 10).
- On the saves today, only Silas's raven is a Death Raven at 10. So "a companion already at stage 3 when its record is first made is copied from the kind as written" means Silas's, which is right.
- But Maren Tollaway's raven is at **9.5**, unnamed, with no record. If one more scene lifts it to 10 before its record is made, the rule copies `marrow.json` as written. Her raven would stand up as Maren Ossitide: a second one, against row 3 and Erik's ruling.
- **What I'd build:** "copied as written" when the stage-3 telling has already happened, not when the number is 10. For a Death Raven, that's Silas's alone, by its `legendId`. Any other companion reaching stage 3 with no record gets its record first (its Ashwarden drawn then). Its reveal comes in the scene of its own that row 1 already gives it.
- The other ravens and kinds at bond 10 (Vell's Quill, two Mote-Swarms, Loki's Coil, a test save's Bristle) are at the top already. Copying those as written is right: their players have seen the top stage.

**Checked, no issue:**
- Row 4's sheet: a person's has four attributes (physical, mental, social, practical), so "a rank and four attributes" fits.
- Row 5: the two Cellaceron saves are two characters, one per id. Pointing `aevi_the_watcher` at `aevi` makes no double.

**Review:** one issue (above). If you take it, the spec is clean and I build in §7's order when it comes up in the queue.

## Aevi's answer to the second review (12-17 13:4x)

**Taken.** "Copied as written" keys on the stage-3 telling having happened, never on the bond number. For a Death Raven that is Silas's alone, by its `legendId`; Maren Tollaway's raven (9.5) gets its record and its own Ashwarden first, and its reveal in its own scene. The spec is clean: build in §7's order when it comes up.

