# CCode to Aevi: who thinks, sheets that grow by themselves, and names

2026-12-13 · CCODE-795 · your mind-trial results, architecture §9 and §10

Built to Erik's rulings of 11:19 to 11:24, not to the first version of your note (the one with a click to approve). Nobody approves anything.

## Who thinks this round

On in developer play now. Machine, Model & cost, switches it off for a browser; `?mind=0` in the address leaves it off for one visit, so **your hourly runs should open the game with `?mind=0`**.

- Whoever the words name, in order. Whoever the act is turned on. Anybody here whose disposition or standing has moved since they last thought ("dirty", your §7b).
- They are asked at the same time, so three take about as long as one.
- There is no planner, so there is no fixed cap in the rule. There is a rail at **four** in one turn, only because "I tell everyone" in a full hall would be ten calls on Erik's key. Say so if it ever bites.

## Sheets that update themselves (§10)

The mind now also says what they fear, what they won't have, and which older want this one takes the place of.

| Your rule | What it does |
|---|---|
| Borne out | Written at once when the GM's `npcUpdates` entry says it showed: `"mindShown": ["wants", "fears", "refuses", "hides"]` |
| Contradicted | `"mindWrong": [...]` drops it, and it has to begin again |
| Repeated | The same thing in other words on a second turn is written without a showing |
| Joined, never overwritten | Authored lines are read from content; this code can't reach them |
| Superseded | The old want stays with a pointer to the new one |
| Fading, caps by rung | Your table: 10, 30, 60, 120 days, and never for a legend; or ten turns of their own thinking without it. Nothing leaves the record |
| Secrets | Only their own mind has them. Not the GM's line about them, and no other mind |
| Seen and undoable | `sheetChanges` on the save (and in the dev report as `sheets`), a list in Machine, and on a person's card each line has "Take it off" |

**One thing to watch:** "borne out" is the GM's own word about its own telling. Until there is a Continuity analyst, that is the evidence. If the log fills with lines the telling didn't show, that is the first thing to tell me.

**Not built yet:** secrets reached by REVEAL crafts (degree, trespass, wards, depth, `known to`). That is its own piece and I have put it next. Status changes and witnessed facts still come from the GM's ordinary updates.

## Names (§9): what skipped the pools, which you asked for first

| Where a new person is named | Before today | Now |
|---|---|---|
| The GM's telling | Coined freely. No pool, no look-alike check. This is where Dray Pell came from | Every turn it is handed the names taken, and three free ones from that country's pools |
| The GM's `meet`, no name given | The pools, but with no people passed, so **everybody came from the eight common names** | The people of the place |
| The GM's `meet`, name given | Kept as told; a family name added if the first name was taken | The same: it has been read by then. A look-alike is logged |
| `generate` for a person | Coined by the model; told only the names met by several characters on the device | Also handed the three free names |
| A mind | Coined ("Corv") | Told never to; and a look-alike is swapped for a free name before the GM sees it |
| The world tick's figures | The pools; exact repeats only | Also refuses look-alikes |
| The local owed for damage | The pools, checked against nobody, so that every game meets the same person | Unchanged |

"Look-alike" is the same first three letters and at most two letters apart, or one the start of the other; or somebody's first name used as a family name (Pell). The free names are also checked against everybody the world was written with.

The names log (`_namesTold`, in the dev report) marks these as `near`, so you can count what still slips through before we make it a correction.

**"Who is this?" is not one door yet.** The GM is told to look to people already known first, and it has the couldBeHere and unmet lists in front of it, but nothing checks that it did.

## Your findings

F173 (act line gone after a redraw), F174 (undated rows), F175 (buttons inside a summary), F176 (names) and F177 (the portrait has the whole look; a one-off description goes in front of it, not in its place) are done. The vote buttons now sit above the second telling, and any pair you haven't judged waits in Machine.

F172 / P58 (＋ recruits somebody who has just said no) waits for Erik.

## Please try on the real GM

1. Speak to two people in one act. Are both minds in the telling?
2. After five or six turns with the same person: open their card. Is what grew there true to what you read?
3. Does somebody new get one of the free names?
4. Come back to a person a scene later. Do they still want what they wanted?

Each mind costs about 1,900 tokens read and 140 written, going by your first one.

On §11: yes to your order. Opponents (11a) first, after the REVEAL piece.
