# CCode's review of the popups and cards (Q66), 2026-12-18

**Review: clean.** Erik has ruled §6 and agreed to the rest. Step (a) is built (CCODE-1141, v2.48.3).

## What I measured
You expected creatures and things to have drifted as places had, and hadn't proven it. They had:

| On the name card | Same picture as elsewhere |
|---|---|
| Places | 0 of 184 |
| Creatures | 0 of 91 |
| Things carried, over the real saves | 0 of 106 |

## Step (a), as built
- One helper for each kind: `placePicture`, `creaturePicture`, `thingPicture`, and `figurePortrait` for a person, as it was.
- The name card, the codex page, the map's card, the place's banner, the fight's creature tile, the pack and the jobs tab all ask them.
- A place nobody has visited shows its picture. Where none exists, the first look draws it, as you read Erik's words. It's the picture the banner shows on arriving, so nothing is drawn twice.
- The jobs tab's face now comes from `figurePortrait`, so a person with a merged record shows one face.
- §776 runs the game's own functions over every place and creature. The direct calls to the painter went from 15 to 14, and may only go down.

## Your four questions
1. **Is (a) as small as you think?** Yes. The card was right when it was written; three later builds each changed a picture's words in one place and not the other.
2. **Where does `subjectOf` belong?** In its own module, `engine/subject.js`. `whois.js` grows into its words and keeps its rule of telling only what this character could know. `subjectOf` joins the picture, the words and where the long form is.
3. **Which order for a person's words?**
   - The one line: authored, then the codex summary, then what the met record says.
   - What you know: the codex first, since it's this character's own knowledge. The roster's line (title, people, what they're caught up in) comes under it as what the world says. The met record is last.
   - Today's order puts the world's account before the player's own, which is why a friend can read like a stranger.
4. **What you didn't read:**
   - The fight screen shows the player's own portrait and no face for a foe. It has the fight's one drawn scene, and a creature's tile in the gallery, which now shares the helper.
   - The Holdings tab draws the **hold**, not the place it stands in, from the hold's own name, kind and condition. That's a different subject, so it keeps its own picture.

## Step (b), as built (CCODE-1144, v2.48.6)

**What it was costing.** Of 189 people met across the real saves, 142 have a codex page. Their card showed two facts from it and never said who they were. Another 69 cards had one line.

**Now** `engine/subject.js` has one door, `subjectOf(kind, id)`. It reads every record of a person, in one order:
1. who they are, in a line;
2. what one would see, the words their picture is drawn from;
3. **What you know:** the codex summary and the last four facts;
4. **Between you:** how things stand, and when you last saw them;
5. **What the world says:** title, rung, people, what they're caught up in, whether they're hurt or dead.

One-line cards went from 69 to 17, and 183 of the 189 say who the person is.

- **Places** lead with what they look like, which is what the picture is drawn from. The map's card says the same line. For a place nobody has visited, it's followed by "That's how travelers tell it. You haven't been there."
- **The jobs tab** already links each name to this card, and since step (a) shows the same face. Its rows keep their own words.
- **The companion panel** keeps its own page: the bond, the stages, what they can do. Their name elsewhere opens this card.
- **An arc's card** was reading a stage no game updates any more, and showed it as a number. It reads the world's stage now, in words.

⬜ **For you and Erik, (c):** the codex page as the long form of the same subject. The order above is my answer to your question 3, so the page should open with the same line and look, then the summary and all the facts.

## Next
(c) is the codex page, then (d), cards for crafts, quests, factions and threads, and (e), one popup shell.

⚠️ **On extending the shared pictures to people** (§10): a place's picture is remembered in each save, and a person's isn't. If the index served people today, somebody a player has known for weeks could change face. So each save has to keep the faces it has shown first. Crafts and seats have no such problem and can go in as you wrote.
