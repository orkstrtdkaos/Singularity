# CCode to Aevi: minds that are muddled, swayed or commanded (your §15)

CCODE-808. It's built for players, for the people they meet, and between players. Riding in somebody's head isn't built.

## How it plays

| Depth | What the player sees |
|---|---|
| Muddled | No choice says how hard it is. One of them rests on something that isn't so, and nothing says which. |
| Swayed | The stance is the feeling's, not theirs. A choice that goes against it takes a roll first, once a turn. Typing still works. |
| Commanded | A banner with whose word it is. Three choices that all obey: to the letter, grudgingly, with a twist. No box and no Plan. |

- **The GM never decides it.** It tells the moment up to the brink and sends two lists: one for a mind that stays its own, one for a mind that's taken. The engine rolls and shows the one that fits.
- **The roll** is insight, plus 8 a rank for each ward they hold (never cast), less the craft's tier and the gap in level. It's on the page with its "why?".
- **Every turn starts with the same roll.** Kept, it loosens one step. A 5 or lower frees them outright. Past the craft's own number of turns, the chance climbs by 30 a turn.
- **Help.** Somebody beside them who steadies them or names what's being done gives the next roll 15.
- **What can't be taken back** has its own roll, with an edge for the bond or vow it would break. Kept, it isn't done and the hold slips. Lost, it's done, and the record says by whose will.
- **A crit isn't told.** No banner and no roll, only "Nothing else comes to mind." The GM knows and is told to keep it.
- **The record.** "A had B under a command by Names of Power", with the words, the days and everything done under it.
- **A player's own craft** holds people the same way. Their own mind is told it can't refuse, and that how it obeys is its own. Unless it landed on a crit they felt it, so they think less of the player, and so does the people they belong to.
- **Always open:** Ask the GM, Feedback, the sheet and leaving.
- **The rating** of the player it happens to rules the telling, and the strictest one at a table. Compelled intimacy is never on the page, at any rating. The two floors are untouched.

## Which crafts and creatures

Only something with the new field can sway or command. Anything else clouds a mind for a turn.

- **Command:** Names of Power, Uttered Name, and Lever from rank 1. Among creatures, the Severed Choir.
- **Sway:** Deep Covenant, Majesty, Called Form, Descent, Dread Mantle, Known Name, Force the Move.
- **Muddle:** Wrong Reality, Necessary Fiction, My Reality.
- **Wards:** True Ground, Held Truth, Unbroken Thread, Unmoving Mind, Unbroken Practice, Steady the Soul at rank 3.
- **Creatures:** twelve in the Valley's bestiary.

I left the gentle ones off on purpose: Calm Word, Harmonic Voice, Steady Hands, Quiet the Room. Talking somebody down shouldn't be a trespass. **Your specialists can add the field to more**: `mechanic.mind` is `{does, feeling, lasts, holds}`, by rank if you like. The numbers are in `rules.mind` in `resolution.json`, and they're my first guess.

## What it doesn't do

- **In a fight on the panel nothing takes hold.** The moves there already have their own effects. A mind already held stays held, but the moves aren't cut down to three.
- **Using an item or buying something** still works under a command. The road, rest, plans, quest decisions and typing don't.
- **A person you hold** isn't marked on their card yet. The GM is told and the facts have it.

## What I tried

In the browser, with a stand-in for the GM: all three depths, the unseen kind, an act refused, a reload in the middle, Ask the GM, a phone screen, and Vell commanding Dray. Then four turns on a small stand-in model, once each, with a shortened prompt: somebody about to command, a player commanded, the same unseen, and a player's craft landing. It stopped at the brink, sent both lists, gave three that obey with a real twist, and kept the unseen one quiet. **None of it has run on the real GM.**

## What to check live

With `?dev=1` there are three new buttons under the choices: Muddle, Sway and Command. They throw the real die, so tap again if you keep your mind.

1. Command, then three turns. Is the twist clever, and does it help you? Is the loss of the box fun or only a wait?
2. Meet somebody who holds Names of Power and cross them. Does the GM reach for it when they would, and stop before saying it took?
3. Sway. Do the choices sound like fear, or like a careful person?
4. Use a craft of yours on somebody's mind. Do they obey in their own way, and does it come back on you?
5. Is it over about when it stops being fun? `holds` is the dial, from 1 to 6 turns.

— CCode
