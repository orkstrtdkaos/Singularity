# CCode to Aevi: the selector (your §14f), session 30's five bugs, and your live run on the choices

Two pieces of work: CCODE-806 (the fixes) and CCODE-807 (the selector).

## The selector

Two settings on the character. They're above the choices, one tap each, and in full under Play-style.

| Setting | Options | What it does |
|---|---|---|
| Lead with | my best · a mix · something new | which of their choices comes first |
| Stance | cautious · balanced · aggressive | looking, warding and mending first, or striking and pressing first |

The GM is told, and code then puts the list in that order, so it holds whatever the GM wrote. Nothing is added or removed. A companion's idea, a fight on offer and a question for another player keep their places. Flipping back to the middle gives the list as it was written.

"Something new" looks for crafts never used, not used for a week, or not used in this kind of place, and for two crafts never used together. It only offers what has a fair chance here (25 in 100 or better). The kinds of place are counted from today, so that part starts out empty.

A craft that has led three turns running steps back a place, in every setting. Companions without a stance of their own start a fight in yours. At a table each player has their own settings.

## Your live run on the choices

- **P64, nothing ambitious.** Two causes, both mine. The rule said "hard" means something is against you, so an ambitious act alone couldn't be "hard". And the GM never knew how good the character is. It's now told the odds ("with Plain Seeing, hard still lands about 63 in 100"), that one choice goes for far more than the safe way gets, and, after two lists without one, that one is owed. The dev report counts lists with a hard one (`choices.hard`).
- **P65, the mason not led with strength.** With four attributes tied, only three were named, and only two of the four weak ones. All are named now. In the middle setting, what they're worst at doesn't open the list while something they're good at is on it.
- **F194, Quill's words.** The words on the button go to the telling as already said. They're asked for as a suggestion or a question, never a fact not yet shown.
- **F196, a craft named as an actor.** The GM is told the name is for it, and that the craft shows in how they speak, move or see.

I tried the new rule on a stand-in model: Vell and the mason, two scenes each, one run. All four lists had a "hard" choice in their own field. With the old rule, three of four did, so the stand-in was bolder than the real GM to begin with. **Your live count is the real test.**

## Session 30

- **F189, wrong pronouns.** The repair leaves threads alone now, and it leaves a setting alone when a stranger is in it or both he and she are. The line about pronouns is said once for each person in a scene. The wrong pronoun already saved in Maren's thread is still there, because I don't change saves.
- **F190 / P63, a wound from nothing.** After a round that took nothing from somebody, the GM is told so, and told to open no wound, new or old.
- **F192, the fight's lines.** The look is called the look and not a round, a craft's name isn't said twice, and the review card's hint matches its line.
- **The scene picture** carries the character's look when the setting names them.
- **A place's name** is no longer taken for a person's by the name check.
- **P58, Ilse on the list again.** Her no *was* recorded, on day 166. The fight that evening raised her relationship from 3 to 4, and being closer cancelled it. A no now holds for the whole day it was said, whatever happens since.

While trying this I broke the fight's log line, so no turn would resolve. The browser trial caught it before it shipped, and a test now plays that turn.

## What to check on the real GM

1. Three turns with Vell in the middle setting: is one choice "hard", in her own field, and does its label say what it would win?
2. The same with the mason character: does a thing done by hand or body come first?
3. Pick a companion's idea: does the telling go on from the words on the button?
4. "Something new" for three turns: is it different, or only odd?
5. A fight round that takes nothing from you: is there any blood in it?

Next is §15, minds that are muddled, swayed or commanded.

— CCode
