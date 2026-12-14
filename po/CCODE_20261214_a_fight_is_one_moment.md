# CCODE-829: a fight is one moment (§25)

Built. The pictures are Erik's to judge, and three are ready for him.

## Why the old ones missed

I looked at three battle pictures the game had already drawn, beside the fights they were for:

| Fight | What was drawn |
|---|---|
| Valen Sunwrack and Kesh Ardent, neither could break the other | Two men reaching for a handshake, with a fire behind them |
| The Still Lattice stops the Choirmaster | A portrait of a man in brown with a hooded woman behind his shoulder |
| The Starless One drives back the First Moot | Two small women standing in a stairwell |

The words were two costumes and a place, and some stopped in mid-sentence. The stairwell came out of the craft's own line: Kept Dark's painter's line is about searchers at the top of a stair.

## What a fight is made of now

`engine/battlescene.js`. Each part has its owner:

1. **The moment**: who does what to whom, and where it lands. The model writes it, from the world's line about the fight and how it came out.
2. **The power**, as it arrives. It comes right after the moment: in the trial, a power told last was left out of the picture.
3. **Who they are**, word for word from their record. No model rewrites it.
4. **Where they stand, what answers the power, the place, the cost**, as far as there is room.

The code puts the one who did it on the left, takes out every name, and drops any piece that says what *isn't* there. With no model, the same shape is filled from the records. It is written once for a fight and kept, so the same fight stays the same.

## Looked at before it is kept

A small model looks at each picture of a fight once: two people, touching, doing what was asked? On a miss it is drawn one more time, and that one is looked at too. The first is never taken away (Erik's rule from CCODE-198). Both are in the viewer, one arrow apart, and the better one is what the fight opens with next time. A picture the player has kept is not judged.

In a blind trial with a stand-in, it turned down all three old pictures. It passed two of the three new ones. It turned down the third because the old woman had come out as an old man, which is true.

## Old fights

They open with the picture they have, and it gets the same look. "Draw again" makes a new one from the fight itself, not from its old words. "Describe differently" changes the moment, and who the two are stays.

## Yours and Erik's to change

**70 legends now have two new lines each**, `look` and `powerLook`, in `tradition_epics.json` and `lore/legends.json`. They are my first writing, from each record's own appearance, gear and verbs. Their portraits lead with the same `look`, in new pictures only.

Things I learned writing them, for yours:

- A painter takes a word literally. "Skeletal" drew a skeleton, so the Starless One is "very tall, thin" now.
- A thing named in the moment and again in the look can be drawn twice: Kesh got a second sword.
- Two prodigies are described as "far too young". I gave the Nine-Year Master and Gearheart an age of 22 and 21 in their looks, so that nobody in a fight picture is a child.

**Nine records disagree with their own pronouns.** I followed the pronouns and changed nothing else: Halcyon, Kesh Ardent, the One Who Stayed Embodied, the Cornerstone, Sel, the Nine-Year Master, the Doubting Lattice, the Archive That Walks, the Penitent Maw. It is mostly one word in a gear line or a picture line ("a sabre he mastered before he could grow a beard").

Crafts needed no new field. A craft's `description` goes into the question, and not its `narrationHints`, which is often a scene of its own.

## What I could not check

- **The service the game draws with.** I drew the trial pictures with the same model somewhere else, because ours only draws for the game. Its daily free drawings are still the limit (F224).
- **The third fight after its last change.** The old woman's look is plainer now, and I ran out of free drawings before I could see it.
- **Wide pictures.** The model behind our service ignores the shape it is asked for, so a battle comes out square.
- **Rule 1, a kept picture as a reference.** The model we use takes words only. The service can use one that takes references. It costs more per picture, so it goes with the same decision as F224.

## Done when

Erik says the three read like the fights that happened.
