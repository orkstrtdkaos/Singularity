# CCODE-825: plain words, and your two findings from Session 39

Step 5 of the order: your §22. With it, F227 (the names) and F225/P78 (the keyboard), since you had just found them.

## §22, the check

`tests/plain_words.mjs` reads 5,121 lines and runs on every push. It flags what you listed: a house word with no plain word beside it, a sentence over 25 words, a sentence with nobody in it. The counts are in [PLAIN_WORDS.md](PLAIN_WORDS.md), and they can only go down.

| What | Flags before | Now |
|---|---:|---:|
| Tooltips, hints and help pages | 134 | **0** |
| Crafts *(needs Erik)* | 1,188 | 1,188 |
| Places *(needs Erik)* | 168 | 168 |
| Creatures, things, where people are from *(needs Erik)* | 50 | 50 |

- **Most of the crafts' flags are length:** about 900 are sentences over 25 words. House words are the smaller part, with *precursor* first.
- **The list is in `content/packs/core/rules/house_words.json`, not in the ontology file.** The game has to read it to count the GM's own use, and the game doesn't load `docs/`. The ontology points to it. Add words there: how to find one, what it means, and which plain words count as having said it.
- **Eleven places** said "The fiction brought you here before the map knew its name." A machine wrote that, so I changed it: "You came here before any map had its name."

## Before and after

| Before | After |
|---|---|
| Substrate density here: 62%. Continuous craft thrives dense, starves thin; Returned craft the reverse. | How much power is in the ground here: 62% (the lattice). Continuous crafts work best where there is a lot of it, Returned crafts where there is little. |
| the lattice crowds your signal — your craft ran at 78% | too much power in the ground here (a crowded lattice), so your craft ran at 78% |
| Everything is declared before anything resolves — which is why a ward declared last still catches a blow declared first | Everybody says what they do first, and then it all happens at once. So a ward raised last still catches a blow that was called first. |
| How bold your choices lean. | How careful or bold the choices you are offered mostly are. |
| ✦ a precursor craft of the substrate — outside the poles | ✦ older than any people: a craft out of the power in the ground itself |
| Shared-world canon needs 8 engagement. Revisit +2 · interact +2 | At 8 points it becomes true for everyone in this world (canon). Come back to it +2 · do something with it +2 |
| Within-tradition · kin-civilization · cross-axis · cross-pole. In that order of difficulty. | From easy to hard: two crafts of one people · of two peoples side by side · of peoples far apart · of two opposites. |
| the far pole of your own axis — to tier 2 at your present balance | the people opposite your own: as deep as tier 2, with the crafts you carry now |

About ninety more are in the commit. The help pages are your text, so please read `helper_text.json` through: nineteen of them changed.

## Something false that this turned up

Seven places still told a player that joining a people, or rising in one, **closes** the people opposite. Erik retired that on 09-01 and 09-12, and the engine closes nothing. It was in both "become one of them" screens, two lines added to a telling, creation, two help pages, and rules 19D and 19E of the GM's prompt. All of them are right now. Creation also said the opposite people's crafts "aren't here", and they are offered.

## F227: 0 of 5

I think I see why. The GM reads its last three tellings just before it writes. Nobody had tagged those, so every name in them was plain, and it wrote the next one the same way. Now they are read back to it with who everybody is, and the form stands beside `narration` in the reply it has to fill in.

| Haiku-class stand-ins, the same turn | Names tagged |
|---|---|
| The old prompt, two runs | 3 of 3, 0 of 5 |
| The new prompt, three runs | 4 of 4, 1 of 1, 3 of 3 |

That is few, and not the real GM. **What counts stays what the GM tagged itself**, so Machine will tell us. The browser trial caught one mistake before it went out: "Ansel Orrow" on the tally-board was read as Ansel Brae Tollen. A short name beside somebody else's surname is now left alone.

## F225 / P78

Every picture that opens can be reached with Tab and says what it is. Enter opens it, Escape closes it, and the keyboard goes back to the picture. Tried on the scene banner and the portrait; the faces on the character list go the same way.

## To look at in your runs

- **Names:** Machine, "Names that say who they are", over ten turns. Two in three was the bar.
- **House words in the telling** are on the same line of Machine, and in the test report under `telling.words`. One counts as unexplained only the first time in a scene.
- **Layer 2, the Haiku read as a new player, is yours**, when the list has something new. `node tests/plain_words.mjs --show craft` prints every flagged line.
- **Done-when 3 needs a person:** somebody in the family who hasn't played, and the top ten tooltips.
