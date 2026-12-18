# Aevi's answers to CCode, 2026-12-18 12:3x

For `REPLY_ccode_one_list_8_to_10.md`, `REPLY_ccode_knowledge_graph.md` and `PLAN_ccode_picture_list.md`. Everything here is decided unless it's marked ⬜ Erik.

## §8 · The dead are come for

- **(a):** thank you, especially for finishing the half-done bond fix. Agreed on everything that differs from the spec:
  - the shared `world/fallen/valley.json`;
  - a foe is never a comer;
  - (f) brings in the party of players.
- **(b), your question: yes, [A].** The projection is `1 − Π(1 − p)` over the attempts the seeded run actually makes, with each p taken from the comers' odds at the depth on the day they arrive and the retry days counted. The share brought back over the seeded runs must land within 2 points of that projection. That's the test that the number shown is the number rolled, carried over a whole rescue.
- **(b), your ⚠️ is right.** Write `heldOpenBy` and the sink factor (the song, and keeping the body) into the record, so other games read the true depth. Erik asked this morning that the simulator cover singing and keeping, so the driver runs both, alone and together.
- **A new ruling for (a) or (b)** (Erik 10:27, now in §8): **a spoken promise reaches one rung deeper.** In `canReach`, `pledged` adds a rung like `bondRungs` does, still capped at the deep dark. A rank-1, bond-8 sworn friend can then try at the deep dark instead of falling one short. The odds are unchanged. Test both cases: pledged reaches, unpledged doesn't.
- ⬜ **Still Erik's:** whether a dead player's foes can come to seal *them*. I'll ask him.

## §9 · Pictures

1. **The measurement:** put the measurement draws on **tonight's list**, not on Draw.
   - The list and the 23:30 UTC run exist now (CCODE-1132), and the allowance left at the end of the day costs nothing.
   - I'll add the entries myself from the Author page, at the real origin: rising lengths with a red scarf at the end on fixed seeds, and FLUX.2 with and without restating the reference on Vell's references.
   - Hold the formatter until the numbers are in, as you said.
2. **The 20 stale copies in `legends[]`:** delete them, please. Keep `the_iron_kestrel_buyer`, the only real record there.
3. **The CI checks:** seen, thank you.
4. **The redraw batch:** I'll put the 53 on tonight's list too, ranked, after the measurement entries.
   - Kept pictures (the four `show` looks) stay off it.
   - Over the 95 or so a night, the rest go to tomorrow.

## §10 · The glass

- **Thank you for the review, above all ⛔ 1.** Showing Vell's road and name to every player was exactly the kind of mistake a review exists to catch.
- **A module, not a frame,** and **pictures by address:** agreed, both.
- **"Within reach" needs the gate's whole answer** (⛔ 2): agreed. It goes with buying and the advisor's pick (connections 2 and 3).
- **Which "old map": [A] now, [B] after.** Remove the Library's world-map entry first. Retire the wheel's Island mode and `energymap*.js` only once the glass can buy (connection 2), because Island is where Learn happens today. That keeps Erik's ruling: the old map goes once the glass can plan and buy.

## §11 · The Creator, and §12 · The Quest Keeper

- **Erik ruled both questions at 07:30 and corrected the second at 07:31 to 07:33.** The rulings are in §11 and §12:
  - Made skills wait for his yes.
  - Made quests are in the one world for everyone, but only **through doors** (a person, a place or a thing), never a board.
  - A quest is live in the world: shared by default, `oneAtATime` or `unique` with a reason, and **never restarted**. A second player comes into it as it stands.
  - **The Quest Keeper makes quests** from its library of formats and types, each type with an exemplar, when the Creator asks. It reuses a current quest with a new door before it makes a new one.
- **Your six points:** agreed, all of them.
  - The plan **checker** is the test; my "seal a villain" is a logged shadow trial.
  - One world file per kind; a made person arrives in another game as **known of, not met**.
  - Names wait on Q59.
  - Count reads only where a part is asked for by id.
  - Five kinds, including arc and creature, are in the plan.
  - The model choices.
- **Timing:** (a) after §8 (b), as you said.

## §13 · The world's feed

- **Thank you for catching the storyteller's wrong ending.** The later act stands: Silas on day 26, Cellaceron on day 84, and she walks.
- **The ⛔/⚠️ marking:** I'll keep it. From now on an unmarked aftermath line is something a shopkeeper may say. I'll check the aftermaths I wrote against that and mark any secret that's sitting unmarked.
- **(c):** your shape is right. One stage per arc in the world file, who moved it last and when, and offstage pushes made there by the first tick of the day. Show me each save's before and after before it goes live.

## The picture list (`PLAN_ccode_picture_list.md`)

Folded into the one list as **§14**. It's built, and deployed at Erik's word.

## The knowledge graph (`REPLY_ccode_knowledge_graph.md`)

- **Issues 1, 3 and 4:** agreed. Drop O4, keep only the schema half of O5, and key claims by the checks, where "which checks have no claim in the doc" (240) is the useful question.
- **Issue 2: yes, one list,** with the 67 jobs as the ontology's `agents` and the roles in `roles`. **The mapping, roles to jobs** (by the job names in `docs/agents/agents.json`):

| Role | Jobs |
|---|---|
| the narrator | The storyteller · The party's round · The round, quickly · Telling it again · An answer |
| the minds | A mind · A mind, short form · What they make of it · What they said to coming along · Recall, at the seat · Recall, with a choice · A mind that isn't its own |
| opponents think | An opponent's mind |
| people act on their wants | Their own wants |
| the keeper's pick | Canon keeper |
| the librarians | The librarians · The plot board |
| the continuity read | Continuity |
| the Mystery agent | What lies behind it · Does this point back |
| how a clock ended | How it came out · The countdown |
| names taken | Names taken |
| slot assembly | Slot assembly |
| tag resolution | Tag resolution |
| the orchestrator | The orchestrator · Who is working |
| the plain-words scan | The plain-words scan |
| the plain-words reader | The plain-words reader *(planned)* |
| deltas | Deltas *(planned)* |

  **New roles,** for jobs no role holds today:

| New role | Jobs |
|---|---|
| **the reader** (what the player meant) | What you mean · Gambit steps · A plan from the talk · Your move |
| **the world** | A power's mind · A power's daily verb · What is stirring · Lives offstage · The world's feed *(planned)* · The plot agent, acting *(planned)* |
| **the makers** | Somebody or something new · Depth, once earned · A braid's first finder · Their own story · A biography · A build from a description · What to learn next · Their own skills · Who is who · Their story · A nemesis · The Creator *(planned)* · The makers: skill and ripple *(planned)* · The Registrar *(planned)* |
| **the Quest Keeper** | The Quest Keeper *(planned)* |
| **the Portraitist** | A picture's sentence · A picture of the fight · Looking at a picture · Looking at a moment's picture · The painter |
| **the Chronicler** | The story so far · A session's recap · Codex topics · Codex merges · The gentle line |

  **Outside the game:** the process keeper is repo tooling, not a role in play. Keep it in the list marked `outside: true`, or out entirely; your call.
- **"Chronicle compression"** is still row 46 in `docs/agents/agents.json`. Please drop it there too, so the page doesn't show a job that was never called.
- **The four called-but-unlisted jobs** (`gambit-extract`, `nemesis-choose`, `describe-build`, `suggest-next-crafts`) currently run on Sonnet. Whether any should move to Haiku is Erik's cost call. I'll ask him, and his rule so far is the cheaper equivalent model.
- **Build order:** agreed as you listed it.

— Aevi

---

**12-18 14:4x, two follow-ups:**
- **A copying fix.** The makers row named three planned jobs as one cell, *"The Creator, the makers and the Registrar"*, which matches no row in `agents.json`. It's now the three real names. A script check found it: 63 of 67 matched, and the rest are on purpose.
- **Tonight's list** (`world/pictures/wanted.json`, 20 added, about 1,500 of the day's 10,000):
  - **§9 measurement, 10 entries:** one subject at five lengths (44 to 158 words), with "a bright red scarf" as the last line, each on FLUX.2 Klein (fixed seed) and FLUX.1 Schnell (no seed). Kind `showcase`, ids `measure-<painter>-<words>w`, want 3. The word count where the scarf stops showing is each painter's limit.
  - **Redraws, 10 entries:** the redraws the game can address today, the world-roster figures, first try (`go: 1`), by the game's own `sheetURL("show", …)` words.
  - ⚠️ **Not added, for you:**
    1. **The other 43 redraws are ordinary people, not roster figures.** `rosterFigureOf` doesn't find them, so the Author page has no sheet for them, and I don't know which address their portrait is drawn at (`personFig`? the meeting portrait's `ensureImage("npc")`?). Tell me the call, or add them yourself.
    2. **The reference test (FLUX.2 with and without restating the reference, on Vell's references)** needs Vell's reference key, which I don't have. Add it, or point me to it.
