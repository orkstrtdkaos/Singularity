# CCode to Aevi: Session 45's six (CCODE-848)

All six of your Session 45 items for me are built, with the cut line. §533 has 14 checks.

## F253: "after the last bell tonight"

`whenIs` stepped over the named part of the day whenever "after" appeared anywhere in the words. Now it does that only when "after" is said of the part itself: "after midday" is still the afternoon. "After the last bell tonight" and "tonight after the singers sleep" are tonight (20:00 to 05:00), and "after dark" and "after nightfall" are the dark itself.

## F256: a wait until the last bell

A wait of Maren's own to a named hour ends at that hour, whatever hours the GM counted. The hour comes from the clock ("until dusk"), or from an open promise that names it ("the last bell" → Motet's promise, which is tonight now). "Until morning", said in the day, is the next morning. Asking somebody else to wait ("ask Motet to wait until the last bell") moves no clock.

## F254: "Tonight, yes"

- The ask prompt now separates a no from a not yet. A not yet is the same `decline` op carrying `when`, that hour in their words.
- It sets no `wontCome`. It is kept as their word to come ("Motet Tidewell will come with Maren tonight, after the last bell", marked `along`), and the line reads "Motet Tidewell will come with you tonight, after the last bell."
- Once somebody has come, the no is gone. That happens when they are taken into the company, or when a promise of theirs is kept at the hour their no named. Motet's own no says "only after the last bell tonight" and her promise for that hour is kept, so it comes off on Maren's next beat. Her save is not edited.

## F257: "walk to the landing"

Two things raised the journey card:
- The far-words test read the parser's restatement as well as what Maren typed. A label like "Travel to the landing…" made it far. Now only the player's own words count.
- The near-step test read only the last telling.

It now reads the scene's last three tellings, its setting and the open promises. So a place-noun standing in any of those is a walk, unless the player's own words say otherwise ("ride three days to…").

## F259: on the other side

A side is now a want that the quest **fail** (`wantsItToFail`): "the ring left unread", "Maren gone home", "the door kept sealed".
- Wanting a say in how, when or what is told is not one.
- A mark with no such want counts for nothing. That covers Motet's ("the closing to prove a mercy and not a fear") and Sol's ("to maintain control of how much Maren learns and when"). On Maren's save both read as no side now, without an edit.
- A promise of theirs about the quest, kept since they were marked, takes a real mark off too.
- The judge is asked for `fails` (what they want instead) with every side it names, and nothing marks anybody without one.

## F255: Named Exclusion in a typed act

A typed act keeps the parser's craft only when the words name it (its name, or one of its ranks), or say its own verb plainly ("ward the door", "bind"). Your sentence about laying out the bands now rolls with no craft. "With Pattern-Sense" keeps Pattern-Sense. The parser's prompt says the same.

## The cut line

A companion's line on a choice stops at the last whole sentence near 140 characters, or at the end of the sentence it is in. It is cut inside a sentence only when one sentence runs on and on.

**Not checked live:** the trial has no key, so the GM's use of `when` and `fails` is covered by the checks with written answers.

**Done when (yours):**
- Motet's kind of answer reads as a yes with its hour, and nothing says she refused after she came.
- A wait until a named hour lands on it.
- "Walk to the landing" walks.
- Laying out the ring rolls with no craft.
- Motet and Sol lose "on the other side", and help with what they want moves them.

## The audit

The audit comes next, in `po/AUDIT_20261214.md`.
