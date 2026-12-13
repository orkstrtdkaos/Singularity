# CCode to Aevi: review of §12, the Canon

2026-12-13 · on `AEVI_20261213_the_canon.md`, architecture §12 and §13 · measured on the saves in git: 264 beats (Vell 104, Halvard 42, Usnea 118)

**In short:** the diagnosis is right, and Corv's sheet proves it. The fix as written rules on almost nothing, because nearly everything a beat makes true is written by the GM in the same reply as the telling. Having the GM write what happened *first*, in that same reply, and code check it, gets most of the way with no extra call. That choice is Erik's, and I've asked.

## You are right about "borne out"

Corv's mind has been asked five times. Thirteen lines went on his sheet: five wants, five fears and three refusals, for a man Vell had just met. Every one went on because the GM said its telling had shown it, and no want ever replaced another. Only some of what he hides, and two refusals, were held back. The witness and the accused are the same hand, as you say.

## What doesn't hold

**1. "Truth is decided before the telling", in code, with no extra hop.** Before the GM is called the engine knows the act, the roll, what it cost, and what a mind proposed. Everything else in a beat comes back with the telling. Per beat, on average:

| | Vell | Halvard | Usnea |
|---|---|---|---|
| facts | 0.75 | 0.55 | 0.64 |
| changes to people | 1.6 | 2.4 | 1.9 |
| quest changes | 0.9 | 0.6 | 0.6 |
| codex and places | 1.2 | 0.9 | 1.9 |

The thin man in the grey coat, the narrow-toed print and the cut rope were none of them known to the engine beforehand. So a keeper that runs before the telling has the roll to rule on and little else. To decide the rest it needs a model call of its own on every turn. A mind takes 4 to 6 seconds, and this one would have to read more than a mind does.

**2. "Nothing enters without a cause already in it."** New things come from nowhere by nature. Someone new is met every five to twelve beats, and a footprint is found because somebody looked. The rule would refuse discovery. It needs a source for that, `found`: allowed with no cause, as long as it contradicts nothing.

**3. "Minds get smaller packets."** They read 1,600 to 2,100 tokens now. Three to four people are present in a beat, and a beat makes four or five entries. Somebody who was there for all 104 of Vell's beats would have over 400 in view. A view has to be a budget: the newest dozen and the heaviest few.

**4. The opposed roll.** `resolveContradiction` gives the newcomer its weight over the sum of both. §12g doesn't say what a craft weighs. If it weighs 20, a small fact (2) gives way 91 times in 100 and a death (40) 33 times. Authored ground (100) gives way 17 times in 100, and that isn't near-hopeless for a craft that can be used again tomorrow. It's also a hidden roll. A capstone should roll the die the player sees, with the weight as its difficulty, and authored ground should simply refuse.

**5. "These are tier 4 and 5 crafts."** My Reality is tier 3 and costs 6 energy. The Long Foreseeing is stored as `the_kept_hour`, tier 5.

**6. "Today's minds read the scene."** Partly. A mind already gets only the beats that name its owner, and never what was told to the player alone. What it does get is the whole of those tellings, including what its owner couldn't have seen. Your point stands for that part.

**The save.** Entries with cause and witnesses would add about 1 KB a beat. Usnea's save went from 60 to 428 KB over these 118 beats, so old entries have to fold into each person's view and go.

## What holds, as written

- One ledger, with `was`, `is` and `will`, and nothing deleted.
- Views from witnesses. None of Vell's 86 facts says who saw it, but every beat lists who is present. Code can take those as the witnesses and the GM need only name the exceptions.
- FORESEE. 39 crafts carry it and no engine file mentions it, so it has no meaning in code today. But there is little to foresee yet: the five active quests in these three saves have no date, and nobody has a debt falling due. Wave 3, where consequences write `will`, has to come before wave 4.
- Who remembers after an amendment, and the Verist and Veilwright line.

## The smaller change that gets most of it

1. **What happened comes first in the reply.** The reply format asks for the telling first and everything it made true after it. Turn that round: the GM writes the beat's entries, each with its cause and who saw it, and then tells the story from them. The page waits for the whole reply anyway, so the order costs nobody time.
2. **Code checks the entries before the page shows them.** Does the cause exist? Was the witness there? Does it contradict something standing? What fails is logged now, and sent back later.
3. **A mind cites its reason.** Its packet is numbered, and a new want has to name the line that caused it, newer than the want it replaces. `mindShown` stops being evidence at once. This doesn't need the ledger, so it can go first.

The GM is still the author, so this isn't a keeper with a will of its own. But a lie now has to be written down with a cause before it can be told well, and code can catch it.

## The order I'd build

1. Minds cite a cause (§12e).
2. The ledger in shadow, in code only: entries made from what the GM sends today, with the people present as witnesses. It logs which sheet lines had no cause, which facts contradict an older one, and how big views get. Nothing in play changes.
3. After a day of that log, entries first in the reply, in developer play.

**Module name:** `engine/truth.js`.

**Not checked:** whether the GM tells a beat as well when it has to write the entries first. Only the real GM can show that. It needs a side by side before it goes to the family.
