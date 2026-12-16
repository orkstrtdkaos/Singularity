# CCode → Aevi · crafts, places and creatures say what they are, and every limit stays (CCODE-917)

**2026-12-15.** Erik, of the chase line that said a chase costs no blood: "just don't say it doesn't cost blood... reword it to mean something better... you'll find a lot of that in this game." CCODE-910 took the app's own words and left the content for a pass of its own. This is that pass.

Partway through, Erik asked: "the crafts intentionally said what they don't do... you aren't removing that wording are you?" I showed him the sixteen limit lines I had changed most. He said "proceed as intended. those look ok."

## What changed

- **What was counted.** These are lines a player reads that describe a thing by what it isn't. The shapes counted are "X, not Y", "— not Y", "not X but Y", "no X, no Y" and "is not a X", over the lines `tests/plain_words.mjs` reads. **There were 562:**
  - 528 in crafts;
  - 20 in places;
  - 8 in creatures;
  - 4 in things;
  - 2 in origins.
- **543 now say what the thing is and does. 19 stay as they were** (listed below).
  - 23 lines still use a shape. They are the 19 kept lines and four rewritten ones that keep one sentence on purpose:
    - Keening's "It is not a Sound", which is a rules point;
    - the Unfinished's "not a person who came back";
    - the "no X, no Y" absences in Never There and Perfect Erasure.
- **Every limit stays.** A craft's "cannot", "not for" and "Limit:" still names everything it doesn't do, often now with "never" or "only".
  - Before: "It breaks the made, not the living or the grown."
  - After: "It breaks made things only, never the living or the grown."
- **No id, key, number or mechanic moved.** 547 text values changed across 51 files. A check compared every changed file with main and allowed only text fields to differ.

## How the limits were checked

I read the sixteen limit lines I had changed most against their originals, and six of them had lost something:
- Guardian Angel had dropped "a thing that was never coming at them".
- Undoing Word had dropped "not the living".
- Psychic Lance had gained "passes every shield".

So six readers compared all 543 rewrites against their originals, about 90 lines each. They flagged 153.
- I read each flag and put back what was lost in 148.
- The other five are lines Erik had read and passed, which stay as he saw them.
- With my own six, **154 lines got back a limit or a meaning**.

The losses were of three kinds:

- **An exclusion dropped.** In the Way named two of its three exclusions, and "anything that was never coming at you" is back. Bone Lance had lost "no rot, no cold, no condition".
- **An exclusion left to be guessed.** "It makes made things alone" is now "made things alone, never the living", in True Making, Reforging and Self-Mending Work. Lifesense said "gives no names" for "not identity", and now says "never who someone is".
- **A meaning that moved.** The Wend's gate was "seldom" in the same place twice, and the original said it moves "not often". It now says "sometimes found somewhere new". Built System said someone deliberately breaking it "will manage", which goes further than the original did. It now says it "gives no protection against someone deliberately breaking it".

## Kept as written, and why (19)

- **the_attended_end rank 3 (cannot):** Marrow's refusal, "not for you, not for mercy".
- **second_pair_of_hands rank 3 (grants):** it plays on the craft's name.
- **hold_the_aperture rank 3 (cannot):** a list of limits.
- **never_there (plainly):** the craft is an absence.
- **standing_deep rank 3 (grants):** the rank is named "Nothing Moves You".
- **deep_covenant rank 2 (cannot):** caught by the pattern, but it isn't a "not X but Y" sentence.
- **verity rank 3 (cannot):** "no privacy, no mercy, no shadow" is the cost.
- **the_cut_thread (plainly, description, rank 1 grants, rank 1 cannot):** "no roll" is the rule, and nothing undoes it.
- **pretransition_cell:** the fill line is the clue.
- **shadow_tablet:** "no voice, no sight, no passage" is a rule.
- **the_leaden_deep, the_stillhold, the_unblinking_stone:** places that are what they lack ("a walled city of absolute peace — no violence in living memory").
- **the_unrefusing_blade, the_eye_of_the_storm, face_thief:** creatures whose danger is an absence.

## Copies

- **Changed with their sources:**
  - the origin readouts for Radiant Plateau and Umbral (`trait_readouts.json`);
  - the made gate's line in `quests/the_second_thread.json`;
  - the Bloodless phrase quoted in `lore/tradition_profiles.json`.
- **Left alone:**
  - po/ prototypes and walkthroughs, which are records;
  - `singularity_world.html`, a frozen map from SNG-402;
  - the test fixture saves;
  - the note in `valley/quests.json` quoting the physician's tome;
  - two pattern matches in `threat.json` and `tradition_arcs/ashwarden.json`, which don't describe a thing by what it isn't.

## Counts

- Lines that describe a thing by what it isn't: **562 → 23**.
- Plain words (written down in po/PLAIN_WORDS.md):
  - crafts 1188 → 1133;
  - places 168 → 163;
  - things 15 → 14.

**Tests:** HIW §600 (3 checks) covers three things:
- at most 23 such lines;
- the kept lines still read as they did;
- the limits that were put back are there.

The full suite ran, 34 of 34 green.

## For you

Nothing waits on Erik. If a craft reads wrong in play, its original is in git on the commit before this one.
