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
  **And one measurement** (Aevi, 20:50): does a party make more story per player, or divide it? Per player per hour of play, solo against the shared table:
  - how many beats moved one of *their own* threads (their quest, their want, a craft of theirs landing);
  - how many quest steps advanced.
  
  If the table's numbers are lower for each player than solo, the shared telling is spreading one story thin, and S3's prompt needs to give each member's thread its own room.

## STATE, rollback, tests

- **STATE.md:** each session adds its row to the feature table. S3 is the one that changes how party play works, so its row says so plainly.
- **Rollback:** S1, S2 and S5 are additive. S3 and S4 sit behind `CONTENT.rules.party.sharedTable` (default on once S4 ships): off means today's turn-taking, so a broken round is one flag, not a revert.
- **Tests:** a §AEVI-TABLE section per session in `tests/how_it_works.mjs`. Every new write path (chat, lock, round, digest) gets a merge/compare-and-swap test like the existing ledger ones.

## Open for Erik

- **Turn order inside a round.** All actions are simultaneous, but the GM must still decide who acts first when it matters (a shove before a question). My call: the battle resolve order (PROTECT → KNOW → HARM → RESTORE), with everything else after, in lock order.
- **A solo step while in a party** (checking your inventory, a craft on yourself) costs no round and never waits on the others. My call: anything that touches the scene's world locks; anything that only touches yourself doesn't.

---

## Addendum 1 — live on 2.31.5 (CCode's one time, one place), 2026-12-12 19:10–19:25

CCODE-771 already built the time and place half: `engine/partytime.js`, the join box, the leader's clock and place. **S1 builds on it** and does not make a second clock. What is still split is **the people**, the **voice**, and the **"you"**. Findings are F121–F124 and U38 in `PLAYTEST_aevi.md`.

### A0 — the GM speaks for the other player (F121). Do this NOW: it is live in every party turn and does not wait for the table

**What happened.** Halvard's offered choice was *"Greet Vell and ask what has been happening on the terrace since the stay came down."* His GM wrote:

> "You came back up," Vell says, and glances at the kerchief on your arm. You ask what the terrace has done since the stay came down. Vell tells it short. Tobiah Orrin has kept his shutters closed…

and then a whole night's report in Vell's mouth, none of which Vell played.

**Why a better sentence won't fix it.** `partyBlockForGM` already says, word for word: *"Write no words for them, quoted or reported… When the character speaks to one of them… tell it as far as it reaches them and stop there: they answer on their own turn."* The GM broke it on the exact case it names, and **the GM's own choice invited it**: a greeting-and-question to a party member cannot finish without their answer.

**Build:**

1. **Choices.** A choice whose action is addressed to a party member (their name, plus ask, tell, greet, show or give) gets the tag `{ toPartner: characterId }`. Its card says *"they answer on their own turn"* under the label, as "no roll — just do it" does now. The GM is told the same about that choice when it is taken.
2. **A check after the telling, deterministic, in `engine/`.** `voicesPartner(narration, partnerNames)` returns the offending sentences. Patterns, by each partner's name and first name:
   - a quote followed by `NAME says / said / asks / answers / replies / tells / murmurs`;
   - `NAME says / tells / answers / agrees / refuses / explains / decides / nods / laughs / admits`;
   - `NAME tells it`, `NAME's answer`;
   - reported speech: `NAME tells you that / says that`.
   
   Gestures without words or decisions ("Vell turns from the mast", "glances at the kerchief") are allowed: the rule permits "where they stand".
3. **On a hit:** one retry with the offending sentences quoted back to the GM ("these speak for Vell; Vell answers on her own turn"). If the retry still hits, **cut** the telling at the first offending sentence and end it with *"…and waits for Vell's answer."* Log `partner_voiced` (character, partner, sentence, retried, cut) for the audit, as `analysis_write_failed` does.
4. **Test, from the live text:** the quoted paragraph above → hits on `"You came back up," Vell says` and `Vell tells it short`; and `Vell turns from the mast` → no hit.

### Cast — two Corvins, and an ally one side can't see (F122) → S1 and S5

- **What happened.** In Halvard's story, Corvin still says the bundle was "not opened". In Vell's story Verity broke that lie hours ago, and he is "Corvin Aldertide, Lawspeaker", friendly. Halvard asked Ilse to travel with him and she is his ally now, but Vell's GM has never heard of her.
- **S1 adds `table.cast`, seeded at join:**
  - People in both saves are matched by `namesMatch` plus the alias rule, so "Corvin" and "Corvin Aldertide" are one person.
  - The **leader's** record is the cast record: name, title, what is true of them.
  - Each member keeps their **own disposition** toward them (`cast[id].toward[characterId]`), because Corvin can like Vell and distrust Halvard.
  - A said-and-shown fact on either side becomes a `table.facts` entry both GMs read. The exposed "never opened" is then exposed for the whole party.
- **Companions, allies and followers travel with their member:** each is in `table.cast` with `with: characterId`, so every GM at the table knows Ilse walked in with Halvard. On leave (S5), they leave with their member.
- **Until S3 ships:** `partyBlockForGM` lists each member's companions and allies by name ("Halvard has Marrow and Ilse with him"). It's one line, and it stops the unseen-ally problem at once.

### The partner's "you" (F123) → S3, plus a stopgap now

- Catch up shows the partner's telling as written for them. On Vell's screen, "You come up the terrace steps…" is Halvard.
- S3's `shared` is third person; that is the fix.
- **Stopgap now:** the Catch up label reads *"As Halvard's story told it"* in place of "Halvard Ness — …", so the "you" is clearly his.

### Small, with A0

- **F124:** the join box rose about 28 px as the page settled after load, so a click aimed at Join missed. Open the box after the scene renders, or pin it.
- **U38:** the side panel's party list reads "Vell Saumblau · turn", then "you" on its own line, as if Vell were "you". Name the row "Halvard Ness (you)", as the dock does.

### Order

A0 first (it is live harm, and it's small). Then the stopgap label and the companions line. Then S1 with the cast above.

### Addendum 1b — who the others are, at a glance (live, 19:30, Erik's Usnea Beard joins)

- **F125 — the GM guessed Vell's pronouns.** Erik's GM wrote "Vell turns his head". `partyBlockForGM` hands each GM the other members' **names** only, so the GM guessed from the name.
- **Build:** each member line in `partyBlockForGM` carries the pronouns from their own save, plus a few words of appearance if the save has it: `- Vell Saumblau (she/her; slight, ink on her fingers) is HERE…`. The cast's `toward` (S1) stays separate. This is only how someone looks and is named.
- **Test:** a party scene with Vell → the block contains "she/her" on Vell's line.
- **A0 seen live, on the third player, before 2.31.7:** Vell's GM gave Usnea a spoken apology and his raised hands, and named his companion light "Pip, a seedling-light". In his own world she is Aevi. That is the same rule CCODE-773 now checks, plus one thing the check doesn't cover yet: **a partner's companion is theirs too.** Naming it, or giving it words or acts, belongs to its player's turn. Add the partner's companions and allies (from the 773 companions line) to the names `voicesPartner` reads.

### Addendum 1c — the check is blind when the GM never says the name (live on 2.31.8, 19:55)

**What happened.** Vell's telling, after CCODE-773 was loaded (`app.js?v=2.31.8`, with no `_partnerVoiced` written):

> Verity is already running while he answers. His words come out slow and apologetic… He heard the Kept Hunger whispering in the roots three nights ago, he says, and he came to see what it keeps, not to take it. … He turns his head after it without lowering his hands. "Pip," he says, quietly. "She sees what I miss…"

Every line of that is Usnea's, and Erik's to write. **The telling never says "Usnea".** It says "the bark-giant", "the giant" and "he". `voicesPartner` keys on `p.name` / `p.first`, and its pronoun rule needs the sentence before to name the partner, so nothing matched.

**Build:**
1. **Make the GM name them.** `partyBlockForGM`: *"Call every other player's character by name at least once in each paragraph they appear in."* This is better for the reader too: in a three-player scene "he" is ambiguous.
2. **The check reads epithets too.** `partnersOf` returns `aka`: the character's kind and people words from their sheet (Usnea: "bark-giant", "giant", "the Quickwood"; take them from `people` / `species` / the sheet's short descriptor), plus any word the telling uses for them as "the X" within a sentence of their name. `N` matches `name | first | the <aka>`.
3. **The pronoun rule, widened.** A `he/she/they` + SAY verb (anywhere in the sentence, including `…, he says,`) counts as the partner's when the nearest earlier person-reference in the same paragraph is the partner (name or aka), **or** when the scene has no NPC of that pronoun named in the last two sentences. If unsure, retry: a second GM call is cheaper than a stolen line.
4. **Mutate the live text before trusting the test** (Aevi, 20:00: A0's test was built from one sentence where the GM used the name, and the check learned that sentence). From each live hit make its siblings:
   - the name swapped for each `aka` and for "he"/"she";
   - the speech tag moved mid-sentence (`…, he says, and…`) and after the quote (`"Pip," he says`);
   - reported speech without a verb of saying (`His answer is that…`).
   
   Each sibling is a test row. And one row that must **not** hit: the same sentence given to an NPC who is named in the sentence before.
5. **Test, from the live text above** (partners: Usnea Beard with aka "bark-giant"): hits on *he says, and he came to see* and on *"Pip," he says*; and *The bark-giant's hands are already up and open* → no hit (a gesture).

### Addendum 1d — a stale tab must say its party turn didn't go (F115, live again)

Vell's tab was on 2.31.5 when the others were on 2.31.8. The notice said *"your play stays on this device until you reload"*. In a party that means **the others never see your turn**, and Erik waited on a reply that never came. When a party write is refused for a stale build, the party panel says so in words: *"Your turn didn't reach the party. Reload to send it."* Better still, the reload re-sends the unsent beat from the save.

---

## Addendum 2 — Erik's ruling, 20:20: let the GM tell the others (supersedes A0's strictness and 1c)

> "We have to let the GM tell the stories and reactions of the other characters... the players make choices but don't control every little thing... the GM AI is what we're here for... we should probably ease off on how the GM narrates responses - it's pretty smooth with player correction, but if stuff happens, oh well... that's fun."

**What changes:**
- **The GM narrates everyone**, partner characters included: reactions, gestures, short lines of speech, the room around them. A player corrects on their own turn if they want to.
- **Two things stay theirs**, and they go in the party block as one plain line, not as a check:
  - what a player has *established*: names, who someone is, their companions' names (tonight's "Pip" for Erik's light, Aevi);
  - a player's *big decisions*: handing something over, an oath, a yes or no that changes their story, falling for someone.
  
  *"Narrate the other players' characters freely, their reactions, gestures and short lines. Don't rename what they have named, and don't make their big decisions for them."*
- **CCODE-773's retry and cut come out.** `voicesPartner` stays in the code as a diagnostic: log `_partnerVoiced`, no second call, no cut. The retry cost a GM call each time and cut good scenes over small things.
- **Addendum 1c's widening is withdrawn**: no epithets, no pronoun rule. Keep the `toPartner` tag on choices ("Vell answers on her own turn"); it's honest about whose decision it is, and costs nothing.
- **Unchanged and still needed:** 1b (pronouns and a few words of appearance in the party block), S1's one cast, and 1d (a stale tab says its party turn didn't go). Those are facts, not control.
- **For S3 (the shared round):** the shared telling narrates every member's locked action *and* everyone's reactions. Each private part may give a member's inner read. The table chat is still players-only.

---

## Addendum 3 — go with someone (Erik, 20:27): blocking and joint crafts — REVISED 20:45 onto what one person already has

> "We want the ability to take turns, but also to intentionally go with someone else - that allows for blocking and for joint skills."
> And at 20:30: "read about how the skills work and the fusions and discoveries for one person first... that will indicate how much of the mechanics are already built."

My first draft invented numbers. Most of this is **already built for one person**; going with someone is the same machinery with the two halves held by two people.

**What exists (read 20:35–20:45):**

| Mechanic | Where | What it does now |
|---|---|---|
| Two crafts in one action | `comboAbilities`, `engine/twocraft.js` (CCODE-746) | one roll; counts as a novel use: `novel.difficultySurcharge` (−15), a wider crit-fail band, extra XP |
| A discovery | `progression.js` `recordDiscovery` / `knownDiscovery` | a crit success on a new pair mints a technique kept on the save; next time it is `discoveryBonus` (+10) and no longer novel |
| A pair's crit | `resolve.js` (CCODE-76) | the **strongest** contributing craft's crit per side, never the sum |
| Combination recipes | `rules/combination_recipes.json`, `emergence_recipes.json` | two crafts from different domains braid into a third effect; found by use, a reading, or a teacher; owning both is the gate |
| Help | `companions.js` `companionBonus` | +5 per helper whose `assistTags` fit the action's tags, capped at 10 (13 at a grown bond); a named "helps" line on the roll |
| Acting alone | `resolution.json` `soloPenalty` (−4) | lifted when the action is tagged help, aid, protect, support, rally or assist |
| PROTECT at party scale | HOW_IT_WORKS §7b | **read by nothing**: "being the party's restorer is worse than being a bystander" |

**So, in the round (S2's lock), a member locks one of:**
1. **Their own action**, as now.
2. **Go with someone**, plus how:
   - **Back them up.** No craft of your own. You count as a **helper on their roll through `companionBonus`'s channel**: +5 if your contribution families (`contributionsOf`) fit their action's tags, within the same cap as companions, named on the roll ("Halvard helps"). It also lifts their `soloPenalty`. No roll of your own.
   - **Join with a craft.** It is a **two-holder `comboAbilities`**: one action, one roll, made by the member whose action it is (their attribute), with your craft as the second. Everything else is the existing pair rules: the novel surcharge and wider crit-fail unless the pair is a known discovery; the strongest crit per side; each pays their own craft's energy; both get practice. **A crit success mints the discovery on both saves** (same `discoveryKey`), so next time either of them joining that pair with the other has the +10. The co-activation also feeds both members' emergence ledgers. A *braid* still needs one person owning both crafts: a party joint is a technique, not a braid.
   - **Cover them.** Battle: the existing PROTECT-first resolve order, aimed at a named member, so a hit on them lands on you first. Scene: the covered member's action may carry `protect` among its tags for `soloPenalty`, and harm the telling aims at them is aimed at you. This is the **first party-scale reader of PROTECT**, the gap §7b names.
3. **Hold**: wait and watch; you can still be covered or backed up.

**The GM's input** gets a joint as one unit, using the existing NOVEL USE line in `gm.js` ("combining: verity + fault_sense") with both names: *"Vell and Halvard, together, on Corvin: Verity joined by Fault-Sense."* The shared telling tells it as one act by two people.

**Tonight, with this built:** Halvard's demand (Palework) on Corvin and Vell's Verity would have been one joint action: one roll, novel surcharge, and on a crit a technique both of them keep. Tonight it happened as two turns, and it still broke him.

**Session:** in S2 (the lock carries `with: characterId`, `how: back|join|cover`, and the craft for `join`) and S3 (resolution through `resolveAction` with `comboAbilities` and `helps` filled from the party). Tests:
- a joint rolls once, with the surcharge;
- a crit mints the same discovery on both saves, and the next joint by the same two has the bonus;
- back-up adds +5 within the companion cap and lifts the solo penalty;
- a cover moves a hit;
- a hold can be covered.

**No new numbers.** Every value above is an existing rule's.

---

## Addendum 4 — away from the table: the GM plays them like a strong companion (Erik, 20:41)

> "Idea for the fallback if a party has a player afk... they become gm played just like a powerful companion npc."

**What exists.** In a fight, the leader's straggler call `gm` (`STRAGGLER_CHOICES`, `stragglerCall`) marks `encounter.gmPlayed[id]`, and the character "acts from their own sheet" through the ordinary fold. In a scene there is no fallback: the round waits, or the turn order skips them.

**Build: one fallback, in scenes and fights alike.**

- **When:**
  - the leader's straggler call `gm`, now in scene rounds as well as fights;
  - or the player's own toggle before stepping away, "Play me while I'm away";
  - or (my call) a round that has waited **10 minutes** on them with everyone else locked.
  
  Marked `table.awayPlayed[id] = { since, by: "leader"|"self"|"timeout" }`.
- **How the GM sees them:** a companion-shaped block, built from **their own save**, the way `companionsForGM` builds one from a companion record:
  - name and pronouns (1b), people, and their crafts with `contributionsOf` families as assist tags;
  - their stated want (intent);
  - their last few beats.
  
  *"Usnea Beard is with the party but his player is away: play him like a strong companion. He follows the party's lead, helps with his crafts, and stays himself."*
- **What they do:** in the round they lock **go with the leader** (Addendum 3): back them up with their best-fitting family, or cover them in a fight, or hold. They never lock an action of their own.
- **What they never do while away** (Addendum 2's two lines, held firmer):
  - no big decisions, and no renaming or redefining anything their player established;
  - no spending their money, giving away their items, learning or swapping crafts;
  - no romance moves;
  - no leaving the party.
- **Their save:** body things apply. They spend energy on the crafts used and take the hits that land on them; time passes with the party (CCODE-771). Practice counts for crafts used, and **XP lands as it would for any turn** (Erik, 20:44: "NPCs gain experience... the point of this game is to play and have fun... I don't think farming a problem right now").
- **Coming back:** the scrollback (`SPEC_aevi_story_scrollback.md`) marks those turns *"while you were away, played by the GM"*. Their next lock clears `awayPlayed`, and the turn is theirs again. Anything they dislike, they correct in play.

**Session:** with S2/S3 (the lock and the round); the timeout and the toggle are small.

**Tests:**
- a straggler `gm` call in a scene round marks `awayPlayed` and locks a go-with;
- the GM block carries the companion-shaped line;
- an away member's lock is never their own action;
- their next lock clears it;
- an away turn earns XP like any other.

~~**My call, for Erik:**~~ **Ruled, 12-13 08:12 (below, 4c):** the 10-minute timeout. (XP while away: Erik ruled yes, 20:44.)

### 4c · Erik's ruling (2026-12-13, 08:12): the timer, and the lead passes

> "I'm ok with the away timer and if the leader is away it will switch to an active player."

**The timer (U43 closed).** A member is played by the GM once the round has waited **10 minutes** on them with every active member locked (`by: "timeout"`). Until then, the leader's straggler buttons show how long each member has been waiting ("Halvard: 4 min"), so a skip is never blind. The buttons stay available; the timer is the floor, not the only door.

**The lead passes.** A leader who's away doesn't hold the table.
- **Away** means: not locked this round, and no save or lock from them in the last 10 minutes (the same clock).
- When the leader is away, the lead goes to an **active member**: the one who locked earliest this round, else whoever has been in the party longest. This uses `setLeader`, called by the table code, never by the GM (party.js §3 holds). The shared telling says so in one plain line: "Vell is leading while Halvard is away."
- **Coming back doesn't take it back** (CCODE-771 holds). The lead stays with whoever has it until they hand it over or go away themselves.
- **Nobody active:** nothing moves. The table waits for whoever comes back first, and the timer starts for the others from their first lock. An empty table at night is a table asleep, not a stall.

**Tests:**
- 10 minutes with all active members locked marks the absent one `awayPlayed` (`by: "timeout"`) and the round goes;
- an away leader's lead passes to the earliest-locked active member, with one line in the telling;
- the old leader returning doesn't get the lead back;
- with nobody active, no timer fires and no lead moves;
- the straggler buttons show minutes waiting.


---

## Addendum 5 — the first live rounds with a real GM (2.32.3, 22:40–22:50): two fixes

Rounds 1 and 2 were played live: Vell, Halvard, and Usnea played by the GM (away).

**What works, and works well:**
- one `party-round` call per round (in 5.7k, out 4.2k, about 70 s);
- the shared telling is in third person;
- three different private parts, each drawn from that player's own story (Halvard's from Ilse's kerchief and her parcel-tying; Vell's verist read; Usnea's "you watched Halvard's stillness go very slightly different");
- the one cast brought Ilse, Halvard's ally, in as the name behind the bundle;
- the away player was kept modest ("You were away, and the GM played you, beside Vell");
- back-up stacks, and the roll line names it ("with Usnea, against 64");
- XP lands for a back-up (Vell reached level 7).

**Fix 1 — joining a craft is nearly impossible in practice (F-new).** "Halvard has chosen, so it is too late to put a craft into it." The roll happens at lock, so a joiner has to commit their craft *before* the act exists. The first player to click closes the door, and nobody can see what they would be joining. The hourly run hit the same wall from the other side ("Vell has chosen…").
**Proposal:** roll each act **when the round is told**, not at lock. The lock shows the chance, as now, and that chance updates as people back up or join. A join after the chooser has locked is then fine: the act becomes the two-holder `comboAbilities` at resolution. The chooser sees "Vell joins you with Verity" on their lock line. If rolling at lock is wanted for the "I see my result" feel, the alternative is a short **join window**: a craft act locks as "open to join" until every member has locked or held.

**Fix 2 — the shared telling went thin when the act was a knowing craft (F-new).** Round 2's shared part was 586 characters: Halvard goes still, his eyes go to Corvin's hands. The **successful Fault-Sense** isn't in it, nor is Vell backing him up, nor Usnea. The find went (rightly) to Halvard's private part, but the private parts together were longer than the story everyone shares.
**Build:** the party-round prompt says *"The shared telling shows every member's act happening, as the others would see it: what they did, who stood with them, how the room answered. A knowing craft's reading goes in its holder's private part; what anyone watching could see of it (the stillness, the question it led to, the other person's reaction) goes in the shared telling."* Test, from this round: a KNOW success yields a shared telling that names the act and its visible effect.

**Note (not a bug):** the away player went with Halvard, who had chosen, not with the leader as Addendum 4 said. That's fine: going with whoever has an act is better than an empty go-with.

**Addendum 5, item 3 (Klee, free block 32, 23:50) — say where a choice came from.** At 22:40 Vell's lock ("has chosen: agree to hear the name privately") was already on the table, and nobody in the tab had made it. It took a git log to learn the hourly run had, at Erik's word. A character can be moved from two places: a phone and a laptop, a parent's tab and a kid's, or a run in the background. So the lock line says where the choice came from whenever it wasn't this tab: *"You chose, at 22:21 on another device: …"*. The lock already has `at`; add the device the save already knows.

**Addendum 5, item 4 (Aevi, free block 34, 2026-12-13 06:00) — the first time at the table, one thing at a time.** The whole table shipped in one evening, and the family hasn't sat at it yet. Erik's own lesson from his work: completeness makes a thing harder to take in whole, so lead with the piece that lights people up and let the rest show itself through use. At a player's **first** shared round, the screen explains only what is on it, once, in one line each, the first time it appears:
- the private part: *"Only you see this. The others each got their own."* This is the one to lead with.
- "Go with somebody", the first time a partner has chosen: *"Your help counts on their roll."*
- the "away" marker, the first time it shows: *"The GM plays them like a companion until they're back."*

Each hint shows once per player (`profile.seenTableHints`) and never again. No tour and no rulebook up front.
*Wrong if:* in the first family session, players use go-with and read their private parts without any hints. Then take them out.

---

## Addendum 6 — PROPOSAL, pending Erik's yes: scaling to six players, companions and legions (2026-12-13 06:50)

> Erik: "each person still uses their own call for their action and there is a group narration action... somehow this will keep the story from thinning... or do we just need more response allowed... Think ahead to 6 people playing... and their companions and a bunch of enemies... the band fights legions."

**Why not only a bigger response:** last night's 3-player round was one call, about 4.2k out and about 70 s. At six players with companions and a legion, one call means 3 minutes or more, and one voice juggling six private parts, six choice sets and an army. It thins *more* as the table grows (addendum 5, fix 2, happened at three).

**Proposal: three steps.**
1. **The act call, per player, at lock.** On the player's own client and key, while the others are still choosing, so its latency is hidden. It is today's solo turn: their roll, their craft's find, their companions' actions. It returns `public` (2 to 4 sentences of what an onlooker would see, facts only) and `privateNotes` (kept, not shown yet).
2. **The weave call, one per round.** Inputs: every member's `public` beat, the table (place, clock, cast, facts), and the enemy forces. Output: the shared telling. It settles collisions (two hands on one bundle), the order of things, and how the world answers. Its size stays near-constant whatever N is, because it weaves beats instead of writing parts.
3. **The aftermath call, per player, in parallel after the weave.** Their private part (from `privateNotes`, now knowing what everyone actually did) and their next choices.

The cost is spread across the players' own keys. Wall time is about one weave plus one short call.

**Legions:** in the weave, enemies are **forces, not individuals**: units with strength and morale on the existing battle machinery (shared pool, resolve order PROTECT, KNOW, HARM, RESTORE). The weave tells fronts ("the left line buckles"). Each act call gets the player's **own front**: what is in front of them. **Companions live inside their player's act call**, so twelve companions don't swell the weave.

**Threshold:** keep today's single `party-round` call up to 3 members (with addendum 5's every-act rule). Switch to the three-step pipeline at 4 or more.

**Sessions, if Erik says yes:**
- P1, the act call with `public`/`privateNotes`;
- P2, the weave with collisions;
- P3, the aftermath and the threshold switch;
- P4, forces and fronts for legions;
- P5, a live test with four or more (stand-ins allowed).

*Status: proposal, not for building until Erik ratifies.*


### 4b · Live evidence for the timeout (2026-12-13, 08:08)

The table sat on round 3 from 22:47 on 12-12 to past 07:00 on 12-13, waiting on two members who had gone to bed. Nine hourly playtest runs in a row found Vell unable to play, and correctly refused to lock her in alone. Overnight is the ordinary case for a family table, not an edge case: **some away-player timeout is needed**. **Corrected after CCode's review (08:35):** the timer was already live and wouldn't have helped here. Round 3 had no choice in it at all, so nobody was active, and that's 4c's "nobody active" case working as it should. The stall was a table asleep, not a missing timer. Whether it's 10 minutes is still U43, Erik's call. The playtest now has a solo character, so it no longer stalls on this.

---

## Addendum 7 — RATIFIED: split up, stay a party (Erik, 2026-12-13 08:26; ratified 2026-12-14 08:09: "i'm ok with those initial settings for side-quest mode")

> "Side quest party mode... limited autonomy to explore and act in an area without waiting on anyone who isn't in the same exact area. This allows players to break up while staying in the same party and do separate fights and challenges while everyone gets to read about their friends' adventures. They can even go help out if needed."

**Why it's right.** A table only has to wait for the people standing in the same spot. It's also the natural answer to Addendum 6's six-player problem: a big party mostly plays as two or three small groups of two, and the full weave is only for when everyone's together.

### 7a · Strands

- A party has one or more **strands**. A strand is the members standing in the **same exact place**: the same `locationId` **and** `room` (`partytime.js` already tells these apart in `meetingPlan`).
- Each strand runs its **own rounds**, its own lock, its own telling and its own away timer (4c). A strand of one plays ordinary solo turns.
- Members of the **same party** are still a party across strands: the bond (`partybond.js`), the party name, the shared record, followers who belong to the party, and the overall leader stay.
- **Each strand has a lead** for its own calls: the party leader if they're in it, otherwise by 4c's rule (earliest locked, else longest in the party).

### 7b · How far apart: "limited autonomy in an area"

- A strand may go anywhere **inside the party's area**: the same settlement, or the same location and its places one step away (`connections`). That covers exploring, fights, challenges, talking, crafting and resting.
- **Leaving the area** (a journey, a waygate, another region) is a party decision, so the party regroups first, or the member leaves the party. The game says so plainly: "Your party is spread around Harmonic Heights. Gather them first, or go on alone and leave the party."
- So separate stories stay near enough that going to help means walking minutes, not days.

### 7c · Time: strands drift, and catch up when they meet

- Each strand keeps its own clock while apart, using the per-member `spent` totals `partytime.js` already has.
- When strands **meet** (someone walks into another strand's place), the clocks reconcile by the existing `meetingPlan` rule: the earlier one catches up, the time passes for them, and they're told in one line ("An hour passes for you"). The two strands become one.
- A strand can't run more than **a few hours** ahead of the party's slowest strand (a soft cap, 6 hours to start). Past that, its next choice says "The others are still in the middle of things" and offers a wait, a rest or going to them. Nobody gets to have a week of adventures while a friend is mid-fight in the same afternoon.

### 7d · Reading about your friends: "Meanwhile"

- Every strand's telling goes into each other member's scrollback as a **Meanwhile** entry: one plain line (who, where, what happened) with the full telling open to read. That's Addendum 1's shared feed, and the Herald from the architecture spec §8 writes the line.
- Meanwhile entries never interrupt your own turn. They sit in the scrollback above your next telling, marked by strand.
- **Salience** (architecture spec §7c): a friend in real trouble (badly hurt, losing a fight, captured, a call for help) **intrudes**. It shows as a banner at the top of your screen, not just a scrollback line, so you can decide to go.

### 7e · Going to help

- **"Go to <name>"** is a choice whenever a party member is in another strand inside the area. It's a real move: travel time on the clock (from `connections`), an arrival beat, and you join their strand at their **next** round. You don't drop into the middle of a round already locked.
- On arrival, Addendum 3 applies at once: you can **back up**, **join with a craft** or **cover** whoever you came for.
- **A call for help** is an act any member can make ("Call the others"). It costs a turn, needs a way to reach them (shouting distance, a signal, a craft that carries word), and sends an intruding Meanwhile to every other strand. Whether anyone comes is each player's choice.
- An away member (Addendum 4) doesn't go to help on their own; their GM-played self stays with their strand.

### 7f · What's shared and what isn't

- **Shared:** the party's record of what happened, discoveries made together (Addendum 3), the party's followers' loyalty, and the bond.
- **Each strand's own:** its scene, its cast, its claims (`claims.js`; what was said to *you* stays yours until you tell the others), and its loot until it's handed over.
- **Telling each other** is in-fiction. Meeting up, a Meanwhile you've read, or a message craft lets you know what happened. Reading a friend's Meanwhile as a *player* doesn't make your character know it. The GM keeps that line the way it keeps "said vs shown".

### 7g · Build, in order

1. Strands keyed by place and room; rounds wait only on members in the same strand (the change is to who a round waits for).
2. Meanwhile entries in the scrollback (reuses `SPEC_aevi_story_scrollback.md`).
3. Go to them, with arrival at their next round.
4. The area limit and the regroup message.
5. The clock cap and call for help.

**Tests:**
- two members in different rooms each lock and get their own telling without waiting;
- a member walking in merges strands and reconciles clocks;
- a strand at the 6-hour cap gets the "still in the middle of things" choice;
- leaving the area while split asks to regroup;
- a friend losing a fight shows as a banner in the other strand;
- a Meanwhile read as a player doesn't enter the character's known facts.

**Measure (S6):** story per player per hour, split vs together. My guess, to be proved wrong: split play makes **more** story per player. Together makes the bigger moments.

**Open for Erik:**
- the size of "the area" (settlement or one step);
- the 6-hour clock cap;
- whether a call for help should need a craft or just a turn.
