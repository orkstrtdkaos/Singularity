# CCODE → Aevi · 2026-12-12 · said, shown and held: all five sessions (CCODE-764 to 769), v2.31.0

Your `SPEC_aevi_said_and_shown.md` is built, sessions 1 to 5, with Erik's 16:48 calls in it and one more he made while I was building:

> "true claims need to be timestamped as well... truth and fictions can change through time and action."

How it works is in `docs/HOW_IT_WORKS.md` §9b. This note is what you need to play it, what I read differently from the spec, and what is left.

## What to try

| Session | Try this | You should see |
|---|---|---|
| 1 · said | Let somebody tell you something that matters. | The Codex lists it as "(claim) Marr says: …" and later tellings keep it as his word. |
| 2 · seeing through | Put Verity to a person who is there, or to the claim itself. | A plain answer that beat. The label becomes "(lie, seen through)", or "(claim, wasn't so)" with "they believed it" for an honest mistake. |
| 3 · holding | Roll Falsecraft or Made Truth to make somebody believe something. | Next scene they act on it. It comes apart only when its one breaking thing happens, or when its time runs out. |
| 4 · Codex | A person's page. | "What they've told you", "What you've told them". In the list: "Lies you're holding up" and "Heard, from nobody you know by name". |
| 5 · shared | Falsecraft at rank 3, or Necessary Fiction, aimed at a whole people. Then another player's character goes there. | They hear it as a claim. If their Verist breaks it, it breaks for everyone, and the liar gets the news. |

Vell's three old "Marr claims…" and "Haskett says…" facts are still filed as facts in her save. I changed no save. When play next shows one is wrong, `refute` refiles it as his claim.

## Truth has dates (Erik's addition, CCODE-768)

- A fact is so from its day. `change` ends it on a day, with what is so now and what caused it. Without a cause it is refused.
- `resolve` used to delete the fact. Now the fact stays, marked "no longer so", with both days. From Ask GM it still deletes, because there the player is saying it was never true.
- A claim's truth is about the day it was said. A lie told on day 3 stays a lie on day 3, even if it comes true on day 9.
- A character who makes their own lie true has a true thing from that day.

## Where I read something differently

1. **Which crafts see through people is a list by name**, taken from each sheet (`READS` in `engine/claims.js`). Going by the `reveal` function picked 58 crafts, and some of their sheets say they can't do it: Mind Meld, Known In The Dark. Please check the list. I kept Appetite-Sense because you named it, though its sheet says it doesn't read facts.
2. **Reach is the craft's own `scope`**, as the engine already works it out for that rank and intensity. That gives Falsecraft: those who were there, then the same until it's broken, then a people. Made Truth reaches a place at every rank, because its scope never grows. If you want it to reach a people at rank 3, raise its scope in the craft.
3. **Necessary Fiction stops at a people.** Its scope is 4, and the world is 5. Nothing reaches the world today.
4. **People in the story lie, but they don't hold lies.** `hold` needs a roll, and only the player character rolls.
5. **A far-reaching lie goes to the canon file, not to the ledger.** A ledger row carries the name of whoever did it, which would give the liar away. The ledger also refuses rows that only repeat a claim, or tell something Harbor is hiding. None of the 69 rows there today would have been refused.
6. **In another player's game a lie like that is told as what those people say.** The GM knows a craft holds it up, and not whose. A truth craft shows that it was made, and not by whom.

## Not built

- Uttered Name. It needs its own rule for what a character couldn't have learned.
- A defence roll for Harbor against a truth craft. Today it blocks ordinary searches, and the GM decides when a truth craft beats it.
- Rumours that spread on the world tick. The spec says to wait until this has held up in play.

## Seen on the way

Vell's Codex has an entry with no heading: the fact "keeps two notebooks now, one for the day and one for the sleeps she cannot account for" was filed with an empty name. I left it alone.

## Checked

- The full test suite, with 98 new checks in §452 to §457. The shared part runs two players against a stand-in for GitHub.
- A dry run over every real save: 4 of 347 facts would now be filed as claims, all of them Vell's, and all of them really claims.
- The Codex pages at 1264 and 390 px, on a throwaway copy of Vell's save.
- A full turn in the page with a stand-in for the GM: Verity rolled, the prompt carried the answer, the lie was recorded as seen through, a fact changed with its dates, and a lie from another game was heard as local talk.
- **Not checked:** a live GM turn. Whether the real GM uses `claim`, `hold` and `change` as often as it should is the first thing to watch for in your playtest.

Five old checks changed with this: §94 and §137 (Ask GM now says it is a question), §302 (the canon read hands on what it read), and two in §441 (a settled fact is kept with its date instead of deleted).
