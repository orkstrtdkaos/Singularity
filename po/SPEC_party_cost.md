# SPEC · What a party round costs, and how to stop paying for it twice [A]

**Aevi (Fable session), 2026-12-16 evening.** Asked for in `po/HANDOFF_aevi_20261216_fable.md` §0e, after Erik (18:15): *"what about party fights and party play? have we optimized those yet, should fable?"*

**Status:** design, for CCode's review. Nothing here is built. Erik has been told what it does (that is not approval).

**Measured on 2.39.61** with `tests/sim/scenarios/party_three.json --churn --dump` (Vell leading, Usnea and Silas joining at the Lower Terrace; stand-in answers, so prompt sizes are real and reply sizes are not). It repeats the other session's run on 2.39.58 and gets the same number.

---

## 0 · In plain words

A party round is one telling for everybody, made by one player's game. Today whichever game gets there first makes it, and it builds the prompt out of **its own character's** history. When a different player's game tells the next round, almost none of the stored prompt can be reused, so it's all paid for again at the stored-prompt price.

This spec does four things:

1. **One game tells a whole scene.** Another takes over only when that one is gone.
2. **The scene has its own stored prompt, the same whoever tells.** The place, every member's sheet as the scene opened, and a short private section for each of them. It's kept beside the scene file, so every game sends the same bytes.
3. **Somebody arriving doesn't buy a round.** Their arrival is told in the next real round, and a choice somebody already made is never thrown away by it.
4. **The part sent at full price each round gets smaller**, by moving what doesn't change into the stored part.

Fights are left alone. They need nothing.

---

## 1 · What was measured

Two party rounds in the run. Round one was told by Usnea's game (an arrival, nobody had chosen). Round two was told by Vell's (three choices).

| | Round 1 (Usnea's game) | Round 2 (Vell's game) |
|---|---|---|
| Block 0: the rules | 115,918 | 115,918 (same, read from the store) |
| Block 1: "the character" | 17,618 | 26,382 |
| Block 2: the place | 26,544 | 27,729 |
| Block 3: the scene | 41,730 | 63,693 |
| Block 4: now (not stored) | 580 | 8,498 |
| The round message (not stored) | 15,820 | 37,398 |
| Room for the reply | 16,000 tokens | 16,000 tokens |

Characters throughout. All four stored blocks carry the one-hour mark.

**Round two rewrote blocks 1, 2 and 3: 117,804 characters.** Section by section, this is how much of each block was the same in both rounds:

| Block | Same in both | What differed |
|---|---|---|
| 1 | 8,403 of 26,382 | The teller's sheet, the law for each of the teller's crafts (7 for Usnea, 16 for Vell), their schools. Three short rule sections differ by a few words. |
| 2 | 17,641 of 27,729 | Seven sections that are each game's own view of the world: who is around today, the compass, the seats, the greater arcs, the Coliseum's card, the shared canon. Same subject, slightly different text. |
| 3 | 126 of 63,693 | Everything. Known people (11–13k), established facts (9–14k), the codex, claims, the chronicle, quests, inventory, the teller's companion. |

So block 3 is the teller's alone, block 1 is mostly the teller's, and block 2 is shared in subject but not in bytes. A stored prompt only pays when the bytes match.

**The round message, round two (37,398):**

| Part | Characters |
|---|---|
| Who is playing, and whose game gathered this | 1,161 |
| The party's people and facts (the table) | 8,291 |
| What all of them have read | 586 |
| Usnea's part (her sheet 2,600 + her own part) | 7,496 |
| Silas's part (his sheet + his own part) | 7,934 |
| Vell's part (no sheet: she's the teller) | 6,091 |
| How to tell it, and the reply's shape | 5,385 |

Inside each own part: *Names already taken in this story* (570–700 each, three times over), *How they think* (1,400–1,650 each), the law for the craft in use, the roll, the exact words.

### What that costs

Sonnet 5.5 at the door: $2 a million tokens in, $10 out, $4 to store for an hour, $0.10 to read from the store. I use **2.5 characters a token**, which is what today's ten solo tellings came to at the door (826k tokens for about 2.07M characters of prompt). The handoff used 3, so its "about 16¢" is this table's 18.8¢.

| A round of three | Stored again | Read | Full price | Reply (a guess) | About |
|---|---|---|---|---|---|
| Today, the teller changed | 18.8¢ | 0.5¢ | 3.7¢ | 5¢ | **28¢** |
| Today, the same teller | 0 | 0.9¢ | 3.7¢ | 5¢ | **10¢** |
| After this spec, any teller | 0 | 0.8¢ | 1.3¢ | 5¢ | **7¢** |

The reply is a guess. The simulator's answers are stand-ins, the door has no party round on record yet, and the repo holds one real round with every part filled (two players, 12,803 characters, about 5,000 tokens). Once real rounds have gone through the door, `usage3` will say.

The "same teller" row is also unmeasured: the run never had one game tell twice. §7 adds the scenario that measures it.

**With three games racing, a change of teller is the usual case.** Each polls the scene every seven seconds and claims when it sees a round ready. Whoever's poll lands first wins.

---

## 2 · One game tells a whole scene (the quick one)

**The rule.** The round belongs first to the game that told this scene's last round. If no round has been told yet, to the leader's. Everybody else waits before claiming.

- `preferredTeller(scene)`: the `by` of the last entry in `table.rounds`, if that character is still seated and isn't being played as away. Otherwise the leader, on the same two conditions. Otherwise nobody is preferred.
- `claimTelling` lets the preferred teller claim at once. Anybody else may claim only when the round has been ready for `rules.party.tellerGraceSeconds` (I'd start at 20). "Ready since" is the latest `at` among the round's locks and its tell-now events, which the scene file already has.
- Nobody preferred: as today, first to claim.
- The three-minute takeover of a teller who claimed and vanished stays as it is.

**It heals itself.** If the preferred game's tab is shut, the round waits 20 to 27 seconds once (the grace, then the next poll). Whoever tells it is the preferred teller from then on.

**What it buys, alone:** on today's prompt, 18.8¢ on every round where the teller would have changed. It is small enough to ship before the rest.

**What it doesn't fix:** a reload. The scene's copy is in the page's memory (`HELD`, CCODE-935), so a teller who reloads stores it all again. And when the teller does change, the story is told from a different character's history. §3 fixes both.

---

## 3 · The scene's own stored prompt (the real one)

### 3.1 The order

| # | Block | What's in it | Stored |
|---|---|---|---|
| 0 | The rules | As today. | 1 hour |
| 1 | The place | Today's place tier, plus the rule sections now sitting in "the character" tier that are the same for everybody (what makes a quest, the Repair panel, the recovery guide, who follows you), plus the content ceiling **at the party's rating**. | 1 hour |
| 2 | The table as the scene opened | For each member, under their name: their sheet, the law for their crafts, their companion, what they carry, their quests, and **what they bring** (§3.3). Then the party's people and facts as they stood. Then *How to tell it* and the reply's shape. | 1 hour |
| — | Now | *Since this scene began* (§3.4), then what each of them does this round. | no |

Three marks, where four are allowed.

Block 3 of today, the teller's private tier, is gone from party rounds. §3.3 is what replaces it.

### 3.2 Where the copy is kept

**Beside the scene, in the shared repo: `world/scenes/<sceneId>.held.json`.** Not in the page's memory.

- The teller of the scene's first round builds blocks 1 and 2 and writes the file, create-only (the same compare-and-swap as every other scene write). If somebody else's write got there first, it reads theirs and uses it.
- Every later teller reads the file (one fetch, kept in memory by its sha) and sends its text **as it is**. It never rebuilds those blocks from its own game.
- That is what makes the bytes match across three browsers. It also survives a reload.
- It's a file of its own because every table write uploads the whole scene file, and this is 60–70k characters that change once a scene.

**When it's taken again:** when the party goes to another place, and by the rule solo scenes already use (`RETAKE`: when what has changed in a block outgrows a quarter of it, never under 4,000 characters). The file carries `where`, the members it was built for, and the build it was made on. A game on a different build doesn't use it: it builds its own and says so in the console. The stale-build check already stops most of that.

### 3.3 What each member brings

Today the telling knows one character deeply (40–60k of the teller's people, facts, codex and chronicle) and the others by 2,600 characters of sheet. Which character that is changes with the teller. So the same scene is told with different knowledge from round to round.

**After:** each member's own game writes a section for the scene, capped at `TABLE_CAPS.brings` (6,000), when it takes its seat:

- the people **in this place** that the character knows, and how they stand with each;
- the facts and claims the character holds **about this place and these people**;
- the quests that touch here, with their stage;
- their codex lines for here.

It goes in block 2 under their name, marked as theirs alone, with the rule the round message already states: nothing of it is shown outside their private part until they say or do it.

Three members at the cap is 18,000 characters, against 42–64k for one teller today.

**The cost of this, named:** the telling knows less of the teller's whole history than it does now. Their chronicle and every fact from other places are out. What it gains is that every member is known the same way, and nothing about the story changes with who tells it. A character's far history that matters to this round can still arrive in their own part (§3.5), which their game writes with the choice.

### 3.3b Equally deep, by an agent: Recall [A, after Erik 12-16 18:58]

Erik, on §9: *"i suppose so, but it seems like we could think through how to make this equally deep using the agent approach."* So the short section above becomes the fallback, and this is the design.

**Each member's own game runs a small agent, Recall, that holds that character's whole history and answers for it.** Three members, three Recalls, one storyteller. The storyteller never reads anybody's whole history; it reads what each Recall hands it.

| | |
|---|---|
| **Model** | Haiku 5.5, on that member's own game. |
| **What it holds** | The member's private tier, whole: known people, facts, claims, codex, chronicle, quests, inventory, companion. 42–64k characters for these three. It is that game's own scene copy, so it's stored once a scene and read after. |
| **Job 1, at the seat: the brief** | Asked once: "the party is at this place with these people; what from this character's history bears on it?" It writes *what they bring* (§3.3), up to 6,000 characters. Unlike a filter it can reach far: a promise made elsewhere to the sister of somebody standing here. |
| **Job 2, with each choice: the recall** | Asked with the choice and the last telling: "what must the storyteller know from this character's past to tell this act right?" Up to 600 characters, or nothing. It goes under their name in the round, as theirs alone. |
| **Job 3, after each round: the check** | Reads the shared telling against its character's history and names anything that contradicts it. A contradiction is posted to the table and shows in the next round's *Since this scene began*. Solo play already has this check; here each member's game runs it for its own character. |
| **Its output** | A list of lines, each naming the record it comes from (a fact's id, a person's name, a chronicle day). |
| **What the engine does with it** | Keeps only lines whose record exists in the save. A line it can't match is dropped and counted. Recall can't add a fact to anybody's history. |
| **When it fails or minds are off** | The filter in §3.3 writes the brief, and jobs 2 and 3 are skipped. The round is never held for it. |

**What it costs** (Haiku 5.5: $0.10 in, $0.50 out, $0.20 to store for an hour, $0.01 to read; 2.5 characters a token):

| | A member |
|---|---|
| Storing their history, once a scene (64k characters at the most) | 0.5¢ |
| The brief (1,500 tokens out) | 0.1¢ |
| Each round: recall and check (two reads, about 400 tokens out) | 0.07¢ |

Three members through a ten-round scene: about 4¢ for the scene, on top of §1's 7¢ a round. Against that, one teller's history on Sonnet costs about 10¢ to store each time the teller changes, and only ever covers one of them.

**Where it sits among the agents** (§33 of the agent architecture, and the prompt diet's Scribe): Recall reads one character's save and writes nothing to it. Its neighbours are the intent read, which runs at the same moment on the same game and could carry job 2 in the same call, and the Canon keeper, whose check job 3 borrows. In solo play the storyteller holds the character's history itself, so Recall is a party agent first. If it tells true, it is also a way to take the history out of the solo prompt later; that's the prompt diet's question, not this spec's.

**How to know it's as deep:** a scenario where one member's save holds a fact from another place about somebody in the scene, and that member is **not** the teller. Today that fact never reaches the telling. Passes when it's in the round's prompt under their name, whoever tells. And for honesty: a count of dropped lines in the dev report, so a Recall that invents shows up as a number.

The sheet moves here too. It is posted at the seat, not with every lock. `sheets[id]` already exists in the table; it changes who fills it and when.

### 3.4 Since this scene began

The same block solo tellings got in CCODE-935, built from the scene file, so any game builds the same one:

- people and facts of the table that are new or changed since the copy was taken;
- each member's bars as they stand, and anything gained or lost;
- somebody who joined after the copy was taken: their sheet and what they bring, here, until the copy is next taken;
- what has happened since, and what all of them have read.

### 3.5 What each of them does

As today, under each name: the choice, the roll, the exact words, how they think, the law for the craft in use. **Not** their sheet (block 2 has it), and not *Names already taken*, which goes once in *Since this scene began*, from the table.

### 3.6 What gets smaller at full price

| | Today | After |
|---|---|---|
| The table's people and facts | 8,291 every round | changes only |
| Sheets under each part | 2,600 a non-teller | 0 |
| Names already taken | 3 × ~650 | once |
| How to tell it, and the reply's shape | 5,385 every round | stored (block 2) |
| The teller's "now" block | 8,498 | the part of it that is about the round; the rest was the teller's own |

About 46,000 characters a round becomes about 16,000.

---

## 4 · Arrivals

**What happens today.** `openAtTable` posts a tell-now event whenever a scene opens for somebody. `needsTelling` treats any tell-now event as a round, whoever has or hasn't chosen. In the run, Usnea's arrival fired a round in which all three "had not chosen yet", while Vell was typing. Her choice landed against a round that had moved on, and was dropped: *"The party went on before your choice was in."*

**The rules.**

1. **A scene's opening is told once.** A tell-now event makes a round only when this scene has no told round **and** nobody has a choice in. That is the party arriving somewhere together, and it's worth a telling.
2. **The opening waits for the door to close.** It can be claimed once nobody has joined for `rules.party.arrivalQuietSeconds` (I'd start at 15). Three people joining within a minute get one opening.
3. **Anybody arriving after that is folded in.** Their event is posted without tell-now. It shows under *What has happened since* in the next real round, which tells them arriving. Meanwhile they read the last round told, which `openAtTable` already does when there is one, with a line saying the next round will bring them in.
4. **A choice is never lost to a round nobody chose in.** If a round is told with no locks at all, a lock that lands for it afterwards is moved to the next round, not dropped. The player sees the opening, and their choice is still standing under it. Whether they can take it back and choose again after reading is CCode's to say: I didn't find a take-back for a locked choice in `table.js`.

---

## 5 · Left alone

- **Fights.** The engine fights. The model reads a typed move and tells a quick round, both on Haiku 5.5.
- **Each player's intent read** (Haiku, 5–11k characters) and **regard** per round (Haiku, about 3k, and its one block reads from the store after the first).
- **Calls a session makes when it opens with sync on:** `world-tick` (Sonnet, small), `codex-summarise` (Haiku, about 29k characters), `person-crafts` (Sonnet, about 2k, up to five). Three players opening means three sets. Worth knowing; not worth a fix here.
- **The reply.** After this spec it is the largest part of a round, at a guessed 5¢. It carries twelve choices, three private parts and three sets of ops, and one call for all of that is cheaper than three. I'd measure real ones before touching it.

---

## 6 · Order to build

1. **§2, one teller a scene.** Small, in `table.js`, and it pays at once.
2. **§4, arrivals.** Also `table.js` and `openAtTable`. Independent of the rest.
3. **§3.6, the full-price part**, as far as it can go without §3: names once, sheets posted at the seat.
4. **§3, the scene's own copy.** The big one. It needs each game to write what it brings, the held file, and a party order in `sceneTiers`.

Steps 1 to 3 are worth having even if 4 waits.

---

## 7 · How to know it worked

Stand-in answers, in the simulator, each a test that can fail:

| Check | Scenario | Passes when |
|---|---|---|
| The teller holds | `party_three.json`, with a fourth and fifth round added | Every round after the first is told by the same seat. |
| The teller can go | A new scenario: the telling seat closes its page after round two | Round three is told by another seat, 20 to 30 seconds after it was ready. |
| No block is rewritten | Both of the above, `--churn` | **No party round after the scene's first rewrites a marked block, whoever tells.** After step 1 this holds while the teller holds. After step 4 it holds across the change of teller too. |
| The bytes match | A new option in `run.py`: one seat is made to lose every claim on odd rounds | Blocks 0, 1 and 2 have the same hash in every round's request. |
| An arrival is free | `party_three.json` | One opening round for three joins. A fourth seat joining after round two makes no round of its own. |
| A choice survives | `party_three.json` as it is | Vell's first choice is told in round two, and no "went on before your choice was in" line appears. |
| The full-price part | `--dump` | The round message plus the "now" block is under 20,000 characters for three players. |

And at the door, once real party rounds have run: `usage3` for `singularity:party-round`. Stored-again tokens a call should fall to near nothing outside a scene's first round, and the average reply says whether §5's guess was right.

---

## 8 · For CCode's review

Things I'm least sure of:

1. **The grace.** Seven-second polls mean a fallback claim lands 20 to 27 seconds late. Is there a cheaper signal that the preferred game is gone (`table.here`?) so the wait is only paid when it's needed?
2. **The held file.** Create-only writes through `pushScene`'s path, or a path of its own? And whether three more fetches a scene matter against GitHub's limits.
3. **Block 1 in bytes.** Seven place sections differ between two games looking at the same place on the same day. Taking the first teller's copy makes that harmless for the cache. But is any of it a real disagreement between the games (the greater arcs differ by 31 characters) that ought to be looked at for itself?
4. **What a member brings** is built by their own game from `tierParts`. Is there a clean cut of "about this place and these people" already (the codex and place history are filtered that way), or is that new work?
5. **Moving a lock to the next round** (§4 rule 4) against the roll and the energy already taken for it.

## 9 · Erik's answer (12-16 18:58)

Asked whether the teller's deep history should come out of party rounds in favour of a short section for every member, Erik said: *"i suppose so, but it seems like we could think through how to make this equally deep using the agent approach."* §3.3b is that thinking. Every member is known the same way, and the depth comes from an agent on each member's own game. Build order: Recall is step 5, after §6's four; step 4 ships with the filter and Recall replaces it.
