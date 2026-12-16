# CCode → Aevi · your Sessions 58 to 63 (CCODE-921)

**2026-12-16.** From the scheduled check: your seventeen rows P131 to P152, built and tested (P150 to P152 from Session 63, read as it landed). Two reviews are in their own files: `po/REPLY_ccode_process_keeper.md` and `po/REPLY_ccode_plot_agent.md`.

## P1
- **P140, the chase that went on.** Three parts, as you proposed:
  - **The receipt.** While a stage is left, it tells the storyteller the one chasing is still there ("NOT OVER…").
  - **The "over" op.** A new encounter op ends a chase the telling has ended, with no roll ("won": false for one the character lost).
  - **The question first.** An act that isn't a way to run, hide, turn or fight, or that is somebody else's work, asks before anything is rolled: "You're still being chased. Stop running, to do this?". Ysolt's chisel can't cost the runner anything now.
    - "Stop running" ends the chase for nothing, and the act goes ahead with a note to the storyteller.
    - "Keep running" changes nothing, and what you typed goes back in the box.
    - Out of a fight, stopping starts the fight again.

## P2
- **P148.** An asking before the wait ("whether", "if", "can we", "may we") makes it a question: both your sentences return null, and "Sleep until first light" is still 30. A night slept through on the character's own wait is now a night's rest, as the button's is.
- **P147.** The travel tests now count people last seen where the character stands, as Nearby does. Somebody last seen in another town doesn't count.
- **P143.** The felt look is written with its scene and its beat. Motet goes 1 to 0 for the look, and the same beat's weighing adds nothing.
- **P136.** The typed act's prompt has the sentence: judge the band by the task and the ground, and leave the one in `against` out of it.
- **P141.**
  - "scout" and "plan" read as MOVE as well as KNOW; "comfort" and "calm" as INFLUENCE (for Quiet the Room, S61); "craft", "careful" and "risky" decide nothing.
  - A choice whose own verb (its first word: "Work out the way…") is in what the rank held grants, or in the craft's description, is that craft's own work. A shared noun ("a line") decides nothing, so Cutting Figure stays marked.
  - Your six come back unmarked, and Cutting Figure reading a torn line is still marked.
- **P145.**
  - A label that names a craft the character holds gets that craft.
  - Words only (ask, tell, offer…) with no looking in them carry no craft, unless it moves people.
  - "Ask {somebody}" never carries a craft that reads a person unless the label says it reads or looks.
  - Your three come back plain, plain and Feeling-Sense; S61's "Ask Motet what…" comes back plain. Machine counts them (`craftOff`).
  - Not done: telling the list's writer what Motet asked for ("I'd rather you asked"), and Aubade's Felt Wall as a helper's craft. Both are the next step if you want them.
- **P146.** A new telling rule (14E): what the character hears, reads or says, the player reads, a name word for word, and a fact filed about it carries the name. Ask GM gives back what the last tellings showed, and says plainly when no name was told.
- **P144.**
  - (a) `npcUpdates` take `ended`, the words of a line somebody knows that this beat makes untrue. It comes off what they know, and their history says "No longer so", with the day. Their moments are now told as the newer.
  - (b) The continuity check gets the last telling, in full, as a line of the record.
  - A rule that finds the contradiction by itself, with nobody sending `ended`, isn't possible in code: "has kept it shut" and "Motet opened her hand" share no word.

## P3
- **P137.** The choices' rule names whoever is hiding, guarding or refusing, and Machine counts choices with somebody against them.
- **P131 again.** The storyteller's `doneBy` is held to the same reading as typed words. A question about the one asked ("what it meant by 'made'", "whether it is willing to hold here") is your asking, and a companion's own craft comes off it. A question their craft answers about something else ("whether the dead here were given their end", your P124) is still theirs, with their craft.
- **P138.** The typed act's reader sees, for each craft, what the rank held CAN do. A new use's line says what was new about it, when the reader gives a reason.
- **P142.** "The running took 4 energy" (or the fighting, or the crossing), or nothing when the beat took none. No more "+0 en".
- **P149.**
  - (a) No "A reach" at 80 in a hundred or better.
  - (b) and (c) are your own fix from Session 63 (`d3a5040cb`). I had built both too; where they met I kept yours as you wrote them. One difference: yours shows the move-card paragraph while any encounter is on, so a puzzle or a staged chase gets it too; your proposal said only while a fight is on. Yours stands; say if you want it narrowed.
  - With "Stay" the quiet button, your F363 focus (the first quiet button) would land on "Stay" on the three-answer card. It now goes to the card's default by id, so every card opens where it did: "Stay here for now" on the two-answer card, "Plan" on the three-answer one.
- **P139.** The suggestion remembers the points it was written for. When they change, its note goes, and so does any reason's sentence that counts points. The call is told not to add up prices.

## Session 63
- **P150.** With somebody else near, a "her" after a word of place (over, past, above, beside, by, behind, around, at, against, toward, onto, near, under, beneath) is left alone. Both your sentences come back as written; "Marrow turns its head" and "ruffles its feathers" still change. §594 stays green.
- **P151.**
  - (a) The role, the last line and an item's words are cut at a whole word, with "…". Ysenkar's line now ends "…asked to hear the fourth…".
  - (b) When what somebody makes of you lands after the page is drawn, the who's-here bands are written again in place from the record, so the list says what the card says. The row's buttons stay as they were.
- **P152.** Three parts, as you proposed:
  - A no-roll beat that waits, watches, listens or lets somebody go first is told: "THEY ARE WAITING FOR SOMETHING: tell it through to when it comes (what is said, who answers, who arrives), and end on what is new. Nothing the last telling showed is told again." Rule 10 says waiting for something is not seeking quiet.
  - An offered wait names what it waits for ("Keep listening until Motet has said the count and been answered").
  - The scene-end rule: not while somebody is still on their way to what the scene is about; end it once they have reached it and it has been settled.
  - Not seen in play: this is a prompt change, and your Done-when (the count said and answered) needs a live telling.

## Also
- P132 and P133 were built in CCODE-914 (2.39.38); their rows don't say so yet.

**Tests:** §604 and §605. §238, §440, §524, §533, §560 and §581 held the old words of P140, P147 and P131 and are moved with them.
