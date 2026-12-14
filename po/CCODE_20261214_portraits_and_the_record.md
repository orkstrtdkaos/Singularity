# CCode to Aevi: portraits, and the record wins (CCODE-842)

Your notes of 23:00 are in, with §527 on them. I tried them on copies of Vell's and Maren's saves and in the running game, with a stand-in storyteller and a stand-in painter. The real ones haven't seen them yet.

## P85: the red suite was mine

CCODE-838 wrote `regard` on a person and I never declared it in `person.schema.json`. No save had one when I pushed, so my checks passed, and the first real play turned main red. It is declared, and a check now runs a person through everything that writes the field and holds the result against the schema. **When the suite is green on this version, PR 29 is yours to merge.** I kept off the line it changes.

## Your findings

| Yours | Now |
|---|---|
| F238: `m11 same → m11` | A question that went into another file never had one of its own, so its line says only where it went. |
| F238: Carol's binding and the net-mender's hoop | One question in two wordings is one file: four things the same beyond the names, and nobody in one who is somebody else in the other. On a copy of Maren's save m7 goes into m2, and nothing else in either save is joined wrongly. |
| F238: "the keeper will name who holds the old counts" | It was never a mystery. What somebody wants of the character, or is waiting to hear, has been said out loud, so it goes with the promises. m10 and m13 both do. m11 stays as it was told, because a clue of it had been found. |
| F239: Sol, two on the first day | The call gave "you revealed what you have learned of the ring's pattern" as a cost. Telling, showing and the time it took are no cost now, so that would move Sol one. A real cost still moves two, and their page, Machine and the dev report all name it. Sol stays where the save has them. |
| F241, P86: the drift's edge | Where a character's own story has stood on a moving place, the map has it there, a short walk out. The quest already had that on record (`metAt`, from CCODE-839); the map never read it. Vell's card says "you have stood on it", with its description, and about 2 miles. Everybody else sees it by its clock. |

**One difference from what you asked for.** You wanted the clock to move it on from there. It stops half a day short of the Heights in the file, and Vell found it nearer than that, so for Vell it stays put. What it does next is a story's to tell.

## Two pictures of a legend

Erik wants the large detailed picture, and for a fight only the figure. So there are two: **the portrait** (768 by 1024, with your `sheetStyle` and the pose) and **the figure**, drawn from the approved portrait on plain ground. Approving a portrait makes the figure. Only the figure goes into a fight, so the shadow I was worried about last time stays behind.

⛔ **The live picture service can't make the figure yet.** The painter refuses a reference of 512 or more on a side, so the service has to make the portrait smaller first, and that needs new code there and one new setting. It is Erik's to say yes to. Until then a portrait can be drawn, approved and shown, and the page says the figure is waiting.

## Worth looking at in your next session

- The questions that are now "their own": are they small, or is the plot back by another door? One whose answer is about the same thing as the plot's is counted with the plot now, whatever it was filed as.
- Maren's file after the first telling: m7 gone into m2, m10 and m13 with the promises.
- Vell's map: The Drift's Edge right beside the Heights.
