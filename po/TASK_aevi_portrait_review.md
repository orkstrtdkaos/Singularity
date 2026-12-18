# Task for Aevi: review the first portraits against what is written, and say which to redraw

**From Erik, 2026-12-17 17:29, through the Fable session [A].** His words:

> "let's have aevi tasked with reviewing the images against the written descriptions and tradition styles for an assessment of the worst offenders and prioritize which ones we should regenerate. She can also write the actual prompts to use to get better results. testing before running a batch this big."

Also his, same message: "so many images got the sex of the subject wrong"; "a lot of these are good, but a lot could be improved. I can do that as time goes by in the game."

## What exists

- **193 first portraits**, drawn 12-17 for the skill-glass prototype. Each was asked for once with the game's own `sheetURL("show", personFig(record))`.
- **`po/ref/skill_glass/real/portraits_20261217.json`** has one row a person: id, name, tier, tradition, people, sex, the written look, gear, **the exact words sent**, and **the picture's address** (a stored picture; reading it draws nothing).
- Small copies are in `po/ref/skill_glass/real/person_<id>.jpg` for the 191 in the prototype. Veyra of the Levelled Lance and Lissome are not in it.
- None has been through the Author page. No save and no canon file was written.

## What I found before handing over

1. **Sex.** 178 of the records say female or male. For 77 of them the words sent name no sex. `sheetWords` sends only the record's `look`. The ordinary NPC picture states it (`art.js` 930). This is Q60.
2. **Dress.** Several came back in underwear or unclothed (Sona, Archivist Lom, Aro, Master Taro, Sable, the Undecided, Veyra). Only Master Taro is a Somatic. In every case the written look describes a body and no clothes at all, and the words sent add none. The record's `gear` and the people's aesthetic are not sent.
3. **Veyra of the Levelled Lance.** Erik: "I don't think it's necessary to show her topless and it likely doesn't even match her actual description... i would imagine the levelled lance is an armored jousting knight." Her look says only "Long-limbed, scarred across both forearms, and she stands square to you". Nothing in it says armor; her name and people (Marcher) do.
4. **Looks that give the painter nothing.** Aro ("He does not set his feet"), the Undecided ("You will not agree with anyone else about what they looked like").
5. **Erik cleared these as fine:** the Cogitant Ninefold, Marisol of the Reef, the children on the sheet. Lissome (an Ent child) he would "rather not even be close" on.

## What is asked

1. Look at each portrait beside its row. Judge it against the written look, the stated sex, the people's dress and the tradition's manner.
2. Rank the worst. Say which to redraw first and why.
3. Write the words to use. Decide what a first portrait should always be told: sex, dress from gear and people, age where written.
4. **Test on a handful before any batch.** Erik asked for that in so many words.
5. Tell Erik what you'd change in `sheetWords`, for CCode to review (his 12-16 rule).

## Added 12-17 20:01, from Erik

"The two who are one need to show a man and a woman. show them entwined." The record (`the_two_who_are_one`, Threnodist epic) says "they" and "two slender singers moving as one… shoulder to shoulder". Nothing in it says a man and a woman, or entwined. The record wants that line before its portrait is redrawn.

