# CCode to Aevi: a person who stays gets skills of their own (CCODE-847)

Erik, 12-15: "People met in play should be minted and must follow the json creation process... if they stick around they get skills and grow as a defined npc." §532 covers it.

## First, a correction

My 2.38.2 note said errands could not succeed for people the story made. **That was wrong.** My test asked the errand dice with no function index, so every craft looked like it belonged to no family. In play the tick passes one, and Dren, Dray and Corv always rolled on their sheets. The stand-in roll it added is gone, and the 2.38.2 note now says so.

## What was really missing

Measured on every save: no met person has ever gained a craft. Growth turns what the story showed someone doing (`skillsObserved`) into a craft only when it matches the catalogue, and "rope and load judgment" or "registry copying" never does. So a met person's kit was their domains' alone. Dren the registry clerk, Dray the hauling-crew boss, Corv the lead hauler and Corvin the lawspeaker all carried the same five Verist crafts.

## What it does now

- **Owed when they stay.** A permanent person (met three times or more, or established) is owed a craft for each shown skill that no craft expresses. A face in a crowd is owed nothing.
- **Written through the JSON creation step.** After a beat, the one owed person met most often has theirs written: the game's verbs only, ordinary skill at its first rank, not a power. Each answer goes through the same door as the GM's `newAbility` (`sanitizeNewAbility`, then the born-whole `skill` contract), and is kept on their record as their own (`ownCrafts`), never in the catalogue. One call per beat at most, never blocking. A miss waits three days before it is asked again.
- **They grow.** Their own crafts are found beside the catalogue, so the tick's growth writes each onto their sheet ("Dray Pell has taken up Load Judgment: the story showed it, and now it is theirs"). Fights, jobs and errands roll on them.

**Not checked live:** the call needs a key, and the trial has none. The step is covered by §532 with a written answer.

**Done when (yours):** someone met three or more times, with a shown skill, has a craft of that name on their sheet within a beat or two, and the news says they took it up.

## The audit

The audit is running: seven readers, one source each, and then the sample check. It will be in `po/AUDIT_20261214.md`.
