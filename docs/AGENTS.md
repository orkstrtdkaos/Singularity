# The agents: what each takes in and gives out

Generated from `docs/agents/agents.json` by `docs/agents/build.py`. Read from the code on 2026-12-18 (commit c8a18c4db). The page with filters and the coverage grid is `docs/agents/index.html`.

An agent here is a job that reads something and hands something back, whether a model does it or code does. Sizes are the limits written in the code unless a line says "measured".

## Reads your words

Before the turn starts. The player is waiting.

| Agent | Done by | Player waits | When | Takes in | Gives out | Status | Where |
|---|---|---|---|---|---|---|---|
| **What you mean**<br>`intent-parse` | Haiku 5.5, limit 1024 | yes | When a player types an action of their own | What the player typed. | An action the engine can roll: what is being tried and with what. | built | `engine/gm.js parseIntent` |
| **Gambit steps**<br>`intent-parse` | Haiku 5.5, limit 1024 | yes | When a player sets out a plan in steps | The text of every step, with the craft list so a step can roll the craft's own attribute. | One action per step, all in one call. | built | `engine/gambit.js parseGambitSteps` |
| **A plan from the talk**<br>`gambit-extract` | Sonnet 5.5 (the default: this task has no row in the model table), limit 900 | yes | When a player has talked a plan through with the storyteller and opens the plan builder | The recent conversation. | The goal and the ordered steps, with fallbacks if any were discussed, so the builder fills itself in. *Called, but missing from the model table, so it runs on the default model and the default limit.* | built | `engine/gm.js extractGambit` |
| **Your move**<br>`fight-move` | Haiku 5.5, limit 60 | yes, up to 7 s | In a fight, when a move is typed in the player's own words | The typed words and the list of moves open in this fight. | One number: which move it is. With no answer code reads the words; if neither can tell, the player picks. | built | `engine/fight_words.js readFightWords` |

## Before the telling

Small questions asked at the same time. Each has a time limit and a fallback.

| Agent | Done by | Player waits | When | Takes in | Gives out | Status | Where |
|---|---|---|---|---|---|---|---|
| **Canon keeper**<br>`canon-keeper` | Haiku 5.5, limit 400 | yes, up to 8 s | Before each telling | A numbered list of up to 48 things already true, shortlisted by code from the whole record, and the moment. | Numbers only: up to 10 lines that bear on this moment. The storyteller is handed the record's own words for them. *If it is slow or fails, code's own pick goes instead and costs nothing. Measured 12-13: 39 of Vell's 79 true facts had stopped reaching the storyteller without it.* | built | `engine/truth.js askKeeper` |
| **A mind**<br>`npc-mind` | Sonnet 5.5, limit 900 | yes, up to 15 s | Before a telling, for each person the turn touches: those spoken to, the one acted on, anyone whose standing moved. Asked at the same time. | Only what that person could know: their own record, their word, what they have been told, the beats they were in, and the end of the last telling (1,600 characters). | What they want right now, what they would do and say, and what they keep back. About 220 words. The storyteller voices it; the dice still decide. | built | `engine/npcmind.js askMind` |
| **A mind, short form**<br>`mind-short` | Haiku 5.5, limit 260 | yes, up to 8 s | Before a telling, for somebody at the edge of the scene whom the last telling showed doing something | The same kind of packet, smaller. | What they want and the one thing they would do. About 60 words. | built | `engine/npcmind.js askMind (short)` |
| **An opponent's mind**<br>`npc-mind` | Sonnet 5.5, limit 900 | no | When a fight turn opens, while the player reads and picks. Only for a foe who is somebody on record. | The foe's own record, the moves on their sheet, and how earlier fights with this player ended. | What they want out of this fight, which of their own moves they try, what would make them stop, and what they hide. Never whether a move lands. *Shares the npc-mind task, so its cost can't be told apart from scene minds in the log.* | built | `engine/foemind.js askFoe` |

## The telling

The one voice. This is where most of the cost is.

| Agent | Done by | Player waits | When | Takes in | Gives out | Status | Where |
|---|---|---|---|---|---|---|---|
| **The storyteller**<br>`gm-narrate · gm-narrate-fast · gm-narrate-rich` | Sonnet 5.5 (Fast: Haiku 5.5), limit 8,000 · 4,000 · 12,000 | yes | Every turn | The whole prompt in fixed slots: rules, lore, the character, the place, known people, facts, quests, the scene so far, the minds' answers, the keeper's truths, what lies behind open questions, and what the player did with its roll. | The telling, the next choices, the changes to the save (ops), the questions left open, and any request for something new. *Measured 12-16: about 207,000 characters of prompt, 56% of it the fixed preamble. This one call is most of a turn's cost.* | built | `engine/gm.js gmTurn` |
| **The party's round**<br>`party-round` | Sonnet 5.5, limit 14000 | yes | Once a round at a shared table | Each player's act, the scene's own copy, and each player's recall lines. | One telling for the whole party, with each player's own part in it. *Measured 12-13, before the scene copy and recall: about 57,000 tokens read to write 4,200.* | built | `engine/gm.js gmRound` |
| **The round, quickly**<br>`combat-quick-beat` | Haiku 5.5, limit 2048 | yes (it is what fills the wait) | In a fight, the moment a round is resolved | The crafts each side is using this round. | A short line of what is happening, shown while the full telling is written. | built | `app.js sbExecuteTurn` |
| **Telling it again**<br>`gm-retell` | Sonnet 5.5, limit 4000 | yes | When a player asks for a richer telling of a beat already played | The beat as it was committed. | New prose for the same events. No dice, no changes to the save. | built | `engine/gm.js reNarrateRich` |
| **An answer**<br>`gm-meta` | Sonnet 5.5, limit 1024 | yes | When a player asks the storyteller a question out of character | The question, with the world, the scene, the rules and what the character knows. | An answer. The story doesn't move and nothing is rolled. | built | `engine/gm.js gmAsk` |

## After the telling

Nobody waits for these. They read what was told and tidy the record.

| Agent | Done by | Player waits | When | Takes in | Gives out | Status | Where |
|---|---|---|---|---|---|---|---|
| **Continuity**<br>`continuity` | Haiku 5.5, limit 500 | no | After each telling | The telling (up to 4,200 characters), up to 30 lines of the record as it stood before the beat, and the beat's own changes. | The number of a record line and the words in the telling that go against it. *It changes nothing yet. It is there to count how often a telling contradicts the record.* | built, logged only | `engine/continuity.js askCheck` |
| **What they make of it**<br>`regard` | Haiku 5.5, limit 600 | no | After a beat in which the character did something | The beat (up to 3,600 characters) and up to 4 people who were there, each with what they want. | For each person: it served what they want, it cut against it, or neither. That moves their standing. *With no answer a plain rule on the record decides. The storyteller only suggests.* | built | `engine/regard.js askRegard` |
| **What lies behind it**<br>`case-file` | Haiku 5.5, limit 4000 | no | After a telling that left a question open | Up to 5 open questions from the scene, and the record. | What truly lies behind each one, decided once and kept where only the storyteller sees it (2 full files a call). *This is the Mystery agent. The storyteller is handed only the parts a player has earned.* | built | `engine/casefile.js askCases` |
| **Does this point back**<br>`case-file` | Haiku 5.5, limit 4000 | no | When a scene ends | The telling and the open questions on file. | Whether the telling answered or fed a question already on file, or raised one of its own. | built | `engine/casefile.js askTold` |
| **How it came out**<br>`how-it-ended` | Haiku 5.5, limit 700 | no | When a promise's hour has gone by, or what it waited on has been told. Once or twice a story day. | Up to 4 such items and 28 lines of the record. | How each came out, naming a record line and copying words from it. Code checks the words are there; then it becomes a fact. *No line, no answer: then the storyteller is asked, as before.* | built | `engine/ends.js askEnds` |
| **What they said to coming along**<br>`ask-answer` | Haiku 5.5, limit 2048 | no | After a beat in which the character asked somebody something and the storyteller recorded no answer | The telling. | Yes, no, or neither. | built | `app.js readAnswersAfter` |
| **Their own skills**<br>`person-crafts` | Sonnet 5.5, limit 2048 | no | When a person has stayed long enough to be owed crafts of their own | The person, what they are owed, the list of verbs and the crafts they already have. | Crafts written as records, checked against the born-whole contract. | built | `app.js growOwnCraftsAfter` |
| **Who is who**<br>`npc-sex` | Haiku 5.5, limit 700 | no | When people on record have no sex written down | Those people, all in one read. | A sex for each, used by the pictures. | built | `app.js maybeAllocateSexes` |
| **Their story**<br>`story-lived` | Sonnet 5.5, limit 1000 | no | Rarely: when a stage of a character's own story may already have been played | The stages in question and the record. | Yes or no for each. | built | `app.js maybeAskLivedStages` |
| **A nemesis**<br>`nemesis-choose` | Sonnet 5.5 (the default: this task has no row in the model table), limit 700 | no | When a nemesis is pending and code has a shortlist | A shortlist built by code from recorded reasons. | One name from the list. A name that isn't on it is refused. *Called, but missing from the model table.* | built | `app.js maybeChooseNemesis` |

## At a shared table

Each player's own game answers for their story.

| Agent | Done by | Player waits | When | Takes in | Gives out | Status | Where |
|---|---|---|---|---|---|---|---|
| **Recall, at the seat**<br>`party-recall` | Haiku 5.5, limit 1800 | no | When a player joins a shared scene | That player's own record, numbered, held in a stored prompt (up to 64,000 characters). | Up to 24 lines on what from their story bears on this place, these people and this party. Each line names the entry it comes from. *A line whose entry isn't there is dropped and counted.* | built | `engine/recall.js askRecall (brief)` |
| **Recall, with a choice**<br>`party-recall` | Haiku 5.5, limit 1800 | no | With each choice a player makes at a shared table | The same record, and the act. | Up to 3 lines the storyteller must know to tell this act right, or nothing. | built | `engine/recall.js askRecall (recall)` |

## The world between turns

The world's clock, not the player's.

| Agent | Done by | Player waits | When | Takes in | Gives out | Status | Where |
|---|---|---|---|---|---|---|---|
| **Their own wants**<br>`npc-step` | Haiku 5.5, limit 600 | no | Some story days (a 10 to 22% chance by how much the person matters), for a person with a want of their own | One person, and only what they know. | What they set about, what is so if it comes off, and what is so if it doesn't. One die picks. *Written down as what they would have done. Nothing in the world moves from it yet.* | built, logged only | `engine/ownsteps.js askStep` |
| **A power's mind**<br>`power-mind` | Haiku 5.5, limit 900 | no | At a season's turn, or when something jolts a power, and only for powers reaching where a player is | The power's fixed fields and the shared events. Never one player's holds or standing. | An aim, the reason for it, a plan in 3 to 5 steps, and how it stands toward those around it. Shared by every player in the valley. *On other days code takes one verb, leaning toward the plan's step.* | built | `engine/powerminds.js · app.js maybeThinkPowers` |
| **What is stirring**<br>`world-tick` | Sonnet 5.5, limit 1024 | no | On the world's clock | The regions the player knows and how each is disposed. | Arcs beginning to form, each following from something already true of the place. | built | `engine/worldtick.js aiSeedArcs` |
| **Lives offstage**<br>`world-tick` | Sonnet 5.5, limit 1024 | no | On the world's clock | An established figure or thread the game made, and how far each of its wants has travelled. | What it did offstage, as an outcome that can be counted. | built | `engine/worldtick.js aiGeneratedEvolution` |

## Making new things

People, places, crafts, stories.

| Agent | Done by | Player waits | When | Takes in | Gives out | Status | Where |
|---|---|---|---|---|---|---|---|
| **Somebody or something new**<br>`generate` | Sonnet 5.5, limit 1500 | no | When the storyteller asks for something that doesn't exist yet | The kind (person, place, arc, creature, item) and the context: where, the role, the season, the hint, the rating. | One record: looked for first so nothing is made twice, checked against its schema, repaired or stubbed if it fails, then saved. *One thing at a time, into one player's save. Nothing plans what else the new thing needs.* | built | `engine/generate.js generate` |
| **Depth, once earned**<br>`generate` | Sonnet 5.5, limit 1500 | no | When a person has become important, or a place is come back to | The record as it stands. | The fields it has earned: a fuller person, a place's look. Added, never replaced. | built | `app.js enrichNpcDepth · enrichPlaceDepth` |
| **A braid's first finder**<br>`generate` | Sonnet 5.5, limit 1500 | no | When a player first pairs two crafts nobody has paired | The two crafts. | The braid's name and prose. The numbers are the engine's. A pairing the world already knows is adopted with no call. | built | `app.js authorAndMintBraid · presentBackfilledBraids` |
| **Their own story**<br>`generate` | Sonnet 5.5, limit 1500 | no | At creation, and when a character's own story ends | The biography, or what the last story left. | A personal arc: premise, stakes, stages, ways through, and the person who sets it off. | built | `app.js enrichPersonalArc · nextArc997 · mendLostWays` |
| **A biography**<br>`bio-gen` | Sonnet 5.5, limit 2400 | yes | At character creation | The choices made so far. | A draft biography the player edits before accepting. | built | `engine/gm.js generateBio` |
| **A build from a description**<br>`describe-build` | Sonnet 5.5 (the default: this task has no row in the model table), limit 2200 | yes | At character creation, the third door | A description in the player's own words. | A place on the great circle with reasons and costs named. The engine checks every id. *Called, but missing from the model table.* | built | `engine/gm.js suggestBuild` |
| **What to learn next**<br>`suggest-next-crafts` | Sonnet 5.5 (the default: this task has no row in the model table), limit 900 | yes | When a player asks for advice at a level-up | Schools, play style, aptitudes, how often each craft is used, points to spend, and the crafts within reach. | Suggestions, only from the crafts within reach. *Called, but missing from the model table.* | built | `engine/gm.js suggestNextCrafts` |

## Pictures

Words for the painter, the painter, and a look at the result.

| Agent | Done by | Player waits | When | Takes in | Gives out | Status | Where |
|---|---|---|---|---|---|---|---|
| **A picture's sentence**<br>`image-prompt` | Haiku 5.5, limit 300 | no | Once for each subject, then kept | The fields code selected for the picture. | One sentence, or the input back. | built | `engine/imageprompt.js composeImagePrompt` |
| **A picture of the fight**<br>`battle-scene` | Haiku 5.5, limit 900 | no | Once for each fight, then kept | The fight, and each fighter's look as it is on file. | The fight as one moment in five parts of a fixed shape. The looks are put in by code, word for word. | built | `engine/battlescene.js composeBattle` |
| **Looking at a picture**<br>`picture-check` | Haiku 5.5, limit 220 | no | After a fight's picture is drawn | The picture and what was asked for. | Three short answers: two people, touching, doing what was asked. | built | `engine/battlescene.js lookAtBattle · lookAtFigure` |
| **Looking at a moment's picture**<br>`moment-check` | Haiku 5.5, limit 220 | no | After a moment's picture is drawn | The picture, the words, and the reference when there is one. | The same short look. Left out in the lean and minimal cost modes. | built | `engine/battlescene.js lookAtMoment` |
| **The painter**<br>`(the art service)` | flux-2-klein-4b | no | Whenever the game shows a picture it doesn't have stored | Words, a size, a seed, and reference pictures. | A picture, stored and served again without redrawing. *Not a text model. Draws only for requests from the game's own pages.* | built | `engine/art.js · singularity-art worker` |

## Records and looking back

Chronicle, codex and the family feed.

| Agent | Done by | Player waits | When | Takes in | Gives out | Status | Where |
|---|---|---|---|---|---|---|---|
| **The story so far**<br>`chronicle` | Sonnet 5.5, limit 768 | no | When the major state of the story has changed, or the player asks | The record. | One cached paragraph. | built | `app.js ensureChronicleParagraph` |
| **A session's recap**<br>`chronicle` | Sonnet 5.5, limit 768 | yes | On demand, once per session; again when shaped for the family feed | One session. | A paragraph, or two to three as a chapter. A draft the player trims before posting. | built | `app.js ensureSessionRecap · renderSessionSynopsisReview` |
| **Codex topics**<br>`codex-summarise` | Haiku 5.5, limit 1600 | no | When the codex is opened | Topics that need a summary, in one batch. | A short summary of each. | built | `app.js maybeSummariseTopics` |
| **Codex merges**<br>`codex-adjudicate` | Sonnet 5.5, limit 1600 | no | When two codex entries may be the same thing | The pairs, in one batch. | Same or different, for each. | built | `app.js maybeAdjudicateMerges` |
| **The gentle line**<br>`feed-gentle` | Haiku 5.5, limit 300 | no | Once, when a player posts an intense moment to the family feed | The moment. | One gentle line for readers at a lower rating. | built | `app.js withGentleLine` |
| **Chronicle compression**<br>`chronicle-compress` | Haiku 5.5, limit 1024 | no | Never: no code calls it |  |  *A row in the model table with no caller.* | in the table, never called | `engine/claude.js (model table only)` |

## Jobs done by code

No model. The answer can be looked up or counted.

| Agent | Done by | Player waits | When | Takes in | Gives out | Status | Where |
|---|---|---|---|---|---|---|---|
| **The orchestrator** | code |  | Every choice | What the player did. | Sends it to whoever handles it. A missed route is counted in the developer report. | built | `app.js onChoice` |
| **Slot assembly** | code |  | Before each telling | Every part of the storyteller's prompt. | The prompt in fixed slots, settled parts first, so the stored copy is reused. | built | `engine/gm.js tierParts` |
| **The librarians** | code |  | Before each telling | The whole record. | The shortlist the Canon keeper picks from. *The nine packets in the design are not built: the prompt is still put together whole each turn.* | part built | `engine/truth.js pickTruths` |
| **Names taken** | code |  | Before a new person is named | Everybody's names. | Which names are already somebody's. | built | `engine/namematch.js namesTaken` |
| **The countdown** | code |  | Each turn | Everything logged with a clock or a trigger. | What has come to its end. | built | `engine/ends.js atAnEnd` |
| **Tag resolution** | code |  | After each telling | The telling, with its tags. | Which person each name was. | built | `engine/tags.js untagTurn` |
| **The plot board** | code |  | Built per character | Arcs in reach and plot points, from records that already exist. | A short list of what is in play, where each stands, and how many beats since it moved. *Nothing acts on the board yet.* | built, read only | `engine/plotboard.js` |
| **A power's daily verb** | code |  | Every story day | A power's plan and the day. | One verb, leaning toward the plan's next step. | built | `engine/powerminds.js verbForPass` |
| **A mind that isn't its own** | code |  | When a craft or creature muddles, sways or commands somebody | The condition and its depth. | The choices changed to match: chances hidden, a lean that isn't theirs, or three choices that all obey. *The fourth depth, ridden, is not built.* | built | `engine/mindheld.js` |
| **Who is working** | code |  | Every model call | Each call as it begins and ends. | The row of icons under a turn, with seconds and sizes. It watches and does nothing else. | built | `engine/atwork.js` |
| **The plain-words scan** | code |  | In the test suite | Every line a player is shown. | House words with no plain word beside them. The count may only fall. | built | `tests/plain_words.mjs` |
| **The process keeper** | code |  | Before a push, on a pull request, and at session open | What a push adds to the queue, the one list and the flows. | Blocked or let through, and a report of what is owed. Works on how the game is built, not on play. | built | `scripts/process_keeper.mjs` |

## Ruled or designed, not built

Kept here so the gaps can be seen.

| Agent | Done by | Player waits | When | Takes in | Gives out | Status | Where |
|---|---|---|---|---|---|---|---|
| **The Creator** | Haiku first | no | When something new is needed | A need, such as a quest to seal a villain at a named place. | A plan of parts, each one existing or new, with what each is for. | not built | `one list §11` |
| **The makers: skill and ripple** |  | no | After the Creator's plan | A part of the plan. | A craft inside its tradition's lanes, waiting for Erik's approval; or a world event that carries the new thing outward. *Person, place and object already have a maker in generate.* | not built | `one list §11` |
| **The Registrar** | code | no | After the makers | The finished set. | Every part checked and filed into the one shared world as a single change, and everyone who must know is told. | not built | `one list §11` |
| **The Quest Keeper** |  | no | Wherever a player is, and whoever they talk to | Every quest and the reasons each might reach a player. | Quests offered only through a door: a person, place or thing. It also makes new quests. *Today's gate is availableStructuredQuests, with two known leaks.* | not built | `one list §12` |
| **The world's feed** | code | no | Before any mind thinks | What is true in the world now. | Every mind told the same current facts. *Every mind built so far can read stale facts.* | not built | `one list §13` |
| **Deltas** | code |  | Each turn | What moved since the last turn. | Only the parts of the prompt that changed are rebuilt. | not built | `architecture §7b` |
| **The plot agent, acting** |  | no | When a thread has sat too long | The plot board. | Movement: something happens to keep things fresh. *The board it would read is built.* | not built | `architecture §33` |
| **The plain-words reader** |  | no | On lines the scan let through | A line a player is shown. | Whether a player would follow it. | not built | `architecture §22, layer 2` |
