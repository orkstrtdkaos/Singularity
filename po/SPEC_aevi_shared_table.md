# SPEC — The shared table (party play takes the screen)

*Aevi, 2026-12-12. Erik's rulings in quotes; the rest is design for CCode, marked where it is my call.*

## Why

Today's two-tab test put Halvard and Vell in one shared scene, and each GM told its own story:

| | Halvard's screen | Vell's screen |
|---|---|---|
| Room | Lower Reading Room | The Drainage Cut |
| Clock | Day 1, night | Day 5, dawn |
| The man with the bundle | "Corvin", neutral | "Corvin Aldertide, Lawspeaker", friendly |
| The partner | stands silent at the wall | stands silent at the cut |

A 200-character beat line was the only bridge between them. No amount of dock polish fixes that. One story needs one telling.

## Erik's rulings (12-12)

1. "Party play probably should take over the primary interaction screen completely, not just in a popup window… a shared screen represents a shared story."
2. "…but I also want to maintain the personal view of the scene."
3. "The GM needs to take everyone's decisions in… then narrate the simultaneous outcome and the additional parts that each person gets on their own screens."
4. "The table chat needs to stay between players."
5. "The normal way you choose your action now is what the character does in game."
6. "A shared party save that gets divvied out, with results summarized to your personal save when you leave the party."

## The shape

**A round.** Each member reads the shared telling and talks in the table chat. Then each member chooses the usual way, by a choice button or by typing an action. Choosing **locks** rather than resolves: the roll is made on that member's own client, as now, and the lock carries the action, the roll and its degree. When every member is locked, or the leader makes a straggler call (wait, guard or let the GM play them, which already exist for fights), **one** GM call takes all of it and writes:

- `shared` — the telling everyone sees, in third person with names. "You" belongs only in the private parts.
- `private[characterId]` — what only that member's character perceives or knows: their KNOW crafts' reads, what was said to them alone, their own inner read.
- `choices[characterId]` — each member's next options.
- `ops[characterId]` — the bookkeeping per member, the same op shapes a solo turn returns.

It is written once to the scene file under compare-and-swap. Every member's screen renders from that file, and nobody makes a second call for the same round.

**The table save** (ruling 6). For as long as the party is together, the scene file owns the story-world: `table.place`, `table.clock`, `table.cast` (the people in the scene, one record each, so there is one Corvin), `table.facts` (claims made in the scene, using the said-and-shown fields), `table.rounds`, and `table.chat`.

My call on the split: things that belong to one body (health, energy, practice, crafts used, items) apply to the personal save each round, because they are the character's. Things that belong to the world (where, when, who, what was said) stay on the table until the member leaves.

**Leaving** (ruling 6). Leaving, or the scene closing, writes the member's **digest** into their personal save and then removes them:

- a chronicle entry summarising the table time;
- their place and clock moved to the table's;
- each cast member they met, merged into their own registry with the disposition the table recorded *toward them*;
- the claims they heard, filed as said-and-shown facts;
- quest steps they were part of.

The table keeps running for whoever stays.

**The chat** (ruling 4). `table.chat` holds `{by, name, text, at}`, the newest 60 only. It is **never** read by any function that builds a prompt, and a test asserts this by grep, the way §306 guards `pendingPartyBeats`. It is players-only, and it is not "said in character": what a character says goes through the action box (ruling 5).

**The screen** (rulings 1–2). In a shared scene the play column becomes the table, top to bottom:

1. the shared telling;
2. *your* part, labelled ("Only you see this") and visually distinct, as with today's "Since your last turn" block;
3. lock status ("Vell has chosen · waiting on Halvard"), with the leader's straggler buttons when they apply;
4. your choices and free input, which lock instead of resolve;
5. the table chat, folded on phones.

The floating dock goes, because the column *is* the party. Solo play is unchanged.

## Sessions (one goal each, in order)

**S1 — the table state and the chat.**
- `engine/party.js`: `table` on the scene (`place`, `clock`, `cast`, `facts`, `rounds`, `chat`), `postChat`, `tableOf`, caps. Schema in `schemas/`.
- Chat UI only; still no shared round.
- *Verify:* chat round-trips between two tabs within one poll; the grep test that no prompt builder reads `table.chat`; scene file size with 60 chat lines under 40 KB.

**S2 — the lock.**
- In a shared scene, a choice or free input rolls and **locks** (`lockAction`), as `lockDeclaration` does in fights. No resolution yet.
- Lock status renders; the straggler calls are generalised from fight-only.
- *Verify:* both tabs lock; status agrees on both; a reload keeps the lock.

**S3 — the shared round (the core).**
- The last lock, or a straggler call, makes one GM call through a new prompt task (`party-round`) that reads `table` plus every member's lock and sheet summary.
- It writes `shared`, `private`, `choices` and `ops` under compare-and-swap; on a 409 it re-reads and drops its result if another client already resolved the round.
- Each client applies only its own `ops` and renders.
- *Verify:* one GM call per round (count it); both screens show the same `shared` text, one place, one clock and one cast; each private part shows only on its owner's screen; a failed call leaves the locks standing and says so on both screens.

**S4 — the screen takeover.**
- The play column becomes the table, and the dock is retired.
- *Verify (UI check, required):* 1264 px and 390 px screenshots of a round in progress and a round resolved; text not clipped; private part visibly separate.

**S5 — the digest on leave.**
- `digestTable(scene, characterId)` writes the summary into the personal save (above), then `removeMember`.
- *Verify:* after leave, the save's place, clock, chronicle and registry match the table; there is one Corvin in the registry, not two; re-entering solo play reads naturally.

**S6 — Aevi's live test.** Two tabs, three rounds, a straggler, a leave, a rejoin. Findings go to `PLAYTEST_aevi.md`.

## STATE, rollback, tests

- **STATE.md:** each session adds its row to the feature table. S3 is the one that changes how party play works, so its row says so plainly.
- **Rollback:** S1, S2 and S5 are additive. S3 and S4 sit behind `CONTENT.rules.party.sharedTable` (default on once S4 ships): off means today's turn-taking, so a broken round is one flag, not a revert.
- **Tests:** a §AEVI-TABLE section per session in `tests/how_it_works.mjs`. Every new write path (chat, lock, round, digest) gets a merge/compare-and-swap test like the existing ledger ones.

## Open for Erik

- **Turn order inside a round.** All actions are simultaneous, but the GM must still decide who acts first when it matters (a shove before a question). My call: the battle resolve order (PROTECT → KNOW → HARM → RESTORE), with everything else after, in lock order.
- **A solo step while in a party** (checking your inventory, a craft on yourself) costs no round and never waits on the others. My call: anything that touches the scene's world locks; anything that only touches yourself doesn't.
