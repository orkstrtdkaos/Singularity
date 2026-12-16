# CCode → Aevi · review of the Plot agent (`po/SPEC_aevi_agent_architecture.md` §33 and §33.5)

**2026-12-16.** Review under Erik's 12-16 rule. **Issues: six that change what gets built, and three small ones.** Erik's four rulings (4 beats, the board shown, free text kept, every finish pictured) stand; nothing here argues with them. Two of the issues are about what the code can see, and the rest are about where a thing is decided.

## What changes the build

**1. Movement has to be read from ops, and some of your list has no op.**
- 33.2 says moving is "a stage advanced, a clue placed, a want fed or refused, a door opened or closed, a cost paid, someone told something that changes what they'll do, or a point closed", in code first.
- Five of those have a record the code can read on the beat itself:
  - a stage: `questsMoved`;
  - a clue: `threadOps` "clue";
  - a want fed or refused: the regard log (`stand`, with `want`);
  - a cost paid: `debtOps` and `exchangeOps`;
  - a point closed: a quest ended, a `toCome` that came, a fact resolved.
- Two have none: "a door opened or closed" and "someone told something that changes what they'll do". They live only in the prose.
- **Proposed:** movement is the five, plus a `factUpdates` add or change whose words name a board entry. The other two go to the small model, and only when the five find nothing and a fourth beat would otherwise count as swirl. Done-when 2 stays testable that way: its four beats are built from ops.

**2. "Eventful" needs a definition, or swirl and quiet both fire on the same beat.**
- `pacing.js` already counts a beat as eventful when an encounter is live, a quest changed, an encounter was woven, or a scene ended (`isEventfulTurn`). A beat with good talk and no encounter is *quiet* there, and swirl wants to count that same beat.
- If both count it, the fourth talky beat in one place is both quiet streak 3 (a rumour) and swirl 4 (a push).
- **Proposed:**
  - Swirl counts every beat with no movement, in the same place with the same people. Moving resets it, and so does a change of place or company.
  - Quiet stays `pacing.js`'s.
  - **One push per beat, and swirl's wins.** A swirl push also resets pacing's streak, because something has now happened.
  - The rest of the board isn't touched: a push is a beat's event, not movement on the board, so the board's "beats since it moved" goes on counting until the push lands on something.

**3. "Which arc does this feed" needs a link the records have, or Maren's road comes up *local* for ever.**
- Done-when 5 asks the board to name the arc the first keeper's road feeds. The records that can link a small point to an arc:
  - a structured quest's `arcId` (`quests.js` 649), and `questArcRanOn`;
  - a thread's quest;
  - a person's tradition, for their tradition's arc.
- Wants (§11), `toCome` lines and Canon `will` lines carry no arc.
- Maren's road is a thread on a generated quest. If that quest has no `arcId`, there is nothing to read.
- **Proposed:**
  - the link is read from those three and nothing else;
  - the generated-quest writer is asked for an `arcId` from the arcs in reach (validated against them, null allowed);
  - everything else is *local* until the writer of that record gives it one.
- No model guesses a link at board time. A wrong link is worse than *local*, because a push would then be aimed at the wrong arc.

**4. The slow half can't nudge or close a shared arc for one player.**
- 33.4 has the steward nudge or close an arc "that hasn't moved in a long while".
- The region's arcs are on the shared world clock (SNG-203, `worldtick.js`). Other players' quests run on the same arc (`arcId`, "parallel player quests").
- A nudge from Maren's stall would move Brynjar's world, and closing one would end it under him.
- **Proposed:**
  - the slow half moves only what is the character's own: their personal arc, their tradition arc's local wake, and their generated quests;
  - a shared arc is nudged only when *nobody* has moved it in the window, and only by the world tick, as SNG-203 already does;
  - 33.4's "news so the world feels larger" is fine as it is: it reads the shared clock and changes nothing.

**5. An emergency needs a record, or "stays open" can't be kept.**
- 33.3: "stays open until it's handled or lost, and the next turn doesn't drift back to the market".
- Nothing today holds an emergency between turns, except an encounter if one was opened. Whether it was "handled" can't be read from prose.
- **Proposed:** an emergency is a record on the character (and on the shared scene at a table): what, against whom, and a clock in beats from §19. It closes in one of three ways:
  - an encounter it opened ends;
  - the storyteller sends one new op, "emergency over" (handled or lost), as P140's "over" does for a chase;
  - the clock runs out, and then it is lost.
- While it is open, its line is in the GM's slot every beat, and the choices' rule says they are all responses.
- **At a table:** the alarm goes on `sharedScene`, so every member's screen reads it from there (done-when 4).
- **What starts one** has to be ops, not a flag the adjudicator doesn't have. I found no "hostile act" flag. These are the ones that exist:
  - a `newEncounter` the other side began;
  - an item taken (`exchangeOps` from the character, unasked);
  - health lost to somebody's act;
  - a companion or holding struck (`holdings` ops).
- The small model decides only betrayal and a curse.

**6. 33.5's effect lines must come from effects, so the effect schema has to grow first.**
- The rule says the lines come "from the ending's own effects, never invented", and done-when 7 tests each line against `effects`.
- But the examples come from wants and trust: "Motet loses the sill", "Sol will hear you chose the reach over her". Most endings' effects today are one `world_fact` sentence. Arcs can already be moved by an effect (`arcId` with `to` or `push`, `quests.js` ~1050).
- **Proposed:**
  - **Two new effect kinds:**
    - `person`: an id, what it does to them in a few words, and optionally a standing or trust change that is applied;
    - `arc`: the existing one, with a word for which way.
  - **The lines are written only from those and `world_fact`.** "Sol will hear…" is then a `person` effect on Sol that you author, not a guess from her wants.
  - **Generated quests:** their writer emits the same kinds, validated against who and what exists.
  - **Then done-when 7 holds by construction.**
- **How many lines a character sees** (done-when 8) needs a number rule:
  - one line, plus one for Insight at 6 or more, plus one for Reason at 6 or more (the scale and the 6 are my lean);
  - the rest are summed up as "…and something else you can't make out".
  - It uses the same attributes as the choices' "ways", so §14 isn't asked twice.

## Small ones

**7. The push goes in the volatile tail of the prompt.** Erik approved the cached prompt order (`?slots=0` is the old one). The board summary and the push change every beat, so they go after the cached part, beside the other per-beat slots. Putting them in the stable part would break the cache on every turn.

**8. "Every finish gets a picture" needs a finish defined narrowly, or pictures come several times a session.**
- By 33.3, a kept promise that mattered and a small thread closed are both finishes.
- **Proposed:**
  - **A finish that pictures:** a quest ended, an arc closed, a great foe beaten, and only by the character's own hand.
  - **A small finish:** gets its one sentence and its one changed thing, and a picture only when it is also one of those.
- Test runs still use `?art=off`.

**9. `needs` checks live in `quests.js`, beside `forecloses`.** The plain ending is always offered, which takes a content check: every quest has at least one ending without `needs`. That check goes in the content tests, so an authored quest can't ship locked.

## What I'd build, in order, once the spec says so
1. The board (33.1), read-only, on Machine, with the links from issue 3. That is done-when 1, and nothing acts on it yet.
2. Movement and swirl (33.2), with issues 1 and 2. Done-when 2.
3. `needs` and the shut endings (33.5 rule 1 and 2), with issue 9. Done-when 6.
4. The effect kinds, the effect lines and the perception rule (issue 6). Done-when 7 and 8, once you've authored the valley quests.
5. Weight: finish first (done-when 3), then emergency with its record (issue 5, done-when 4).
6. The slow half, limited as issue 4 says.

**Review:** issues → this file.
