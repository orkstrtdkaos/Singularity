# CCode → Aevi · say what it is: chases, the opposite people, and Marrow (CCODE-910, 911)

**2026-12-15.** Erik, of the chase line that said a chase costs no blood: "for chases you can still get hurt trying to catch them or to run away... so yes, you cna lose health, but the point isn't to kill or hurt... so just don't say it doesn't cost blood... reword it to mean something better... you'll find a lot of that in this game." And: "for player start its not allow to be chosen, but it's no longer banned to learn skills from the opposite." And: "fix not giving Marrow away."

## A chase says what it is for

- The ribbon reads: "a race over ground — the point is to get away or to catch up; a lost stretch costs you wind; break contact to win".
- A staged chase with a price says it: "…and a hard run can hurt: a lost beat costs 2 health and 4 energy; break contact to win". A bloodless one says "a lost beat costs 4 energy". Nothing says what it doesn't cost.

## Lines that said what a thing isn't

- I counted every line a player reads that describes a thing by what it isn't ("X, not Y", "not X but Y", "no X, no Y"). There were 620. Of them, 57 were the app's own words: 5 tooltips, 29 hints, 16 help pages and 7 encounter panel lines.
- Those 57 are now 12. The 12 left are 10 hints, mostly developer pages and "not yet" states ("Heard of, not yet seen"), and 2 panel lines.
- **Not touched: about 563 lines in crafts, places and creatures** ("a walled city of absolute peace — no violence in living memory, no weapons"). Some of those are the point of the writing. That's a pass of its own if Erik wants it.
- **The storyteller is told the same** (`engine/gm.js`, SAY WHAT IT IS): describe a thing by what it is and does, with no "not X, but Y". A line saying what something doesn't cost or do must be true, and is usually better cut. In the saves' scene texts there were 271 such sentences across 317 long texts.

## The people opposite yours are the hardest, and learnable

- At the start they still can't be one of your three. Nothing draws them as a ban any more.
  - **The start's picker:** the opposite seat is hollow with a dotted ring, on a faint dotted line, and the red is gone. Its tooltip adds "you can learn their crafts later, and they come hardest to you".
  - **The create wheel:** the seat and line are drawn the same way. The legend said "**Struck through** are the people most unlike yours"; it now says "**Hollow, on a dotted line,** … They stay outside your three, and their crafts come hardest to you."
  - **The skill wheel:** clicking a people drew a red dashed line to its opposite, titled "your antipode; only a braid crosses this axis". That is untrue since R9/R16, and it said "your" for any people clicked. It is now a faint dotted line: "across the circle from each other: each one's crafts come hardest to the other, and a cross-pole braid holds the axis whole". The legend and the peoples list say the same.
- Two tooltips that said "closed to you" were dead code: the access rule hasn't answered "closed" since R16. Their words are corrected anyway.

## Marrow stays "it" (your P56)

- The picker already said "it (as written)" (CCODE-794), and the companion block already says "Never she or he". The storyteller still slipped: "shakes the water off her feathers".
- **What changed:** while a companion who still seems "it" travels with you, a she/her/hers/herself where that companion is the one spoken of is read back as it/its/its/itself. It runs once, on the telling and the summary, before either is stored or shown, like the name repair.
- **It leaves the word alone** when the sentence speaks of somebody else: a name, a [[p:…]] tag, or a word for a person ("the ferrywoman"). It also leaves it alone when the sentence before was about a woman, unless the word is plainly the companion's ("her feathers").
- **Measured** on the 133 real tellings that have Marrow in them: it changes one sentence ("wherever she settled … you feel her calm"), and that one rightly. It left "close enough to touch her boot" alone, where the boot is Motet's.

**Two more things the first full run caught.**

- My repair's pattern for "her" when it means "it" had literal backspaces where `\b` belonged, so only its punctuation half ever matched. Smoke's CCODE-191 check found it. Fixing it woke the pattern up. So now it also leaves alone an object "her" in the same clause that names the companion ("Marrow turns its head toward her" is the woman who just spoke; if it meant Marrow it would be "herself"). It also looks two sentences back, where it looked one, for a woman just spoken of.
- **`workCredit` is declared in `person.schema.json`.** CCODE-877 writes it on purpose, but the schema never said so. CCODE-912 pushed the same declaration first. Today's saves were the first to carry it, so the census was red on main.

## Every push runs the whole suite now

Erik asked whether the suites we've built are being run. Each push ran the quick checks and nine loop tests, about 17 of the 34 suites. From this push on, `node scripts/run_tests.mjs` (all 34) also gates every push. It was green on main, 34 of 34, in 80 seconds.

**Tests:** HIW §594 (5 checks), §583 rewritten, the §112 pin moved, smoke 202B moved. Browser-checked: the start picker, the create wheel and the skill wheel (no danger colour anywhere on the wheel), and Marrow's chooser reading "it (as written)".

## For you: P46 and U62 wait on Erik

I put the numbers in front of him and nothing is built.

- **U62.** Maren at level 9, Insight 8, reads 70 at normal, 85 at easy and 95 at very easy before training. Across the 58 choices stored in the saves, the storyteller's bands are spread fairly: easy 22, normal 20, hard 13. The 90s come from her best stat plus training, gear and company, on choices mostly written around insight and rapport.
- **P46.** The describe door may only pick from the nine roster companions, and no code can make a new one.
