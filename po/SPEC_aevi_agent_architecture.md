# SPEC — The agent architecture: the GM as orchestrator (PROPOSAL, pending Erik's yes)

*Aevi, 2026-12-13 07:30. Supersedes nothing yet; it frames `SPEC_aevi_gm_agent.md` (the lean GM) and Addendum 6 of `SPEC_aevi_shared_table.md` (act, weave, aftermath) as two pieces of one design.*

> Erik: "We need a good comprehensive structure of agents for this. The GM becomes the orchestrator. Its job is to break down the user input into an agent icon action plan where requests go out to specialist agents (or a few sub-orchestrators as well) for context packets. Those get handed to the analysis agents and action agents who process and determine outputs. That gets fed back up the chain to the coordinator agents and the main GM who pulls it all together. In multi-player games each player GM becomes an assistant to the Party GM. We probably need game architecture agents too... the world tick and each arc... skills, NPCs, etc. Think through all the agents and types we could benefit from. Use the documentation to help."

## 0 · What exists today (measured, 2026-12-13)

- **One prompt carries everything.** `engine/gm_registry.js` holds **122 context rows** (Law 16), and every turn assembles all of them into four cached tiers. Last night's `party-round` read about 57k tokens to write about 4.2k.
- **17 model tasks already exist** (`MODEL_MAP` in `engine/claude.js`), each a separate call with no plan between them: `gm-narrate` (and `-fast`, `-rich`), `gm-retell`, `gm-meta`, `party-round`, `intent-parse`, `world-tick`, `generate`, `bio-gen`, `chronicle` / `chronicle-compress`, `codex-adjudicate` / `codex-summarise`, `story-lived`, `nemesis-choose`, `combat-quick-beat`, `gambit-extract`, `suggest-next-crafts`, `describe-build`, `image-prompt`.
- **The engine is already a toolbox** (about 180 modules), and the deterministic parts own the numbers: `resolve`, `damages`, `battle_turn`, `orderofbattle`, `progression`, `economy`, `worldtime`.

So most of the agents below are **not new**. They're today's calls and modules, given a contract, a place in a plan, and a packet to read instead of the whole world.

## 1 · The non-negotiables

1. **The engine owns every number.** Dice, damage, XP, energy, practice, prices, time. Agents *read* numbers and *propose* ops; the validator (today's op contract plus `corrections.js`) applies them. No agent rolls.
2. **Authored ground is canon** (R28). An agent may add to the world; it never overwrites what Erik authored.
3. **One cast, one truth.** Every person, place and claim has one record (`table.cast`, `facts`, `claims`). Agents look things up before they name them. **Since 12-13 11:46 the one truth has a name and a keeper: the Canon (§12).** Everybody else has a view of it.
4. **Every agent has a typed packet in and a typed packet out.** `{agent, v, for, facts[], cards[], sources[ids], confidence, tokens}`. A packet carries its sources, so a wrong fact can be traced.
5. **Code first, model second.** A "context agent" is code unless the job needs judgment (choosing, compressing, judging identity). Most of layer 1 is code.
6. **Budgets are part of the design**, not an afterthought:
   - a solo turn: at most **3 sequential model hops** (plan → specialists in parallel → telling);
   - a party round: at most 4;
   - cheap jobs on Haiku, judgment and voice on Sonnet;
   - everything runs in the browser, on each player's own key, with no backend.
7. **One narrator voice per telling.** Many agents think; one writes the prose the player reads.

## 2 · The layers

```mermaid
flowchart TB
  P[Player input] --> PG
  subgraph L5[" Orchestrators "]
    PG[Player GM<br/>plans the turn]
    PTY[Party GM<br/>weaves the round]
  end
  subgraph L4[" Coordinators "]
    SC[Scene] --- EC[Encounter & Battle] --- TC[Journey] --- DC[Downtime & Holds]
  end
  subgraph L1[" Librarians: context packets, mostly code "]
    LS[Self] --- LP[Place] --- LN[People] --- LL[Lore & Canon] --- LM[Memory & Truth] --- LT[Threads] --- LW[World Motion] --- LD[Danger] --- LTb[Table & Tone]
  end
  subgraph L2[" Analysts: judgment, small models "]
    AI[Intent] --- AA[Adjudicator] --- AC[Consequence] --- AK[Continuity] --- AP[Pacing] --- AR[Register]
  end
  subgraph L3[" Actors: decide and write "]
    XN[NPC minds] --- XF[Force commander] --- XC[Companions] --- XW[Narrator] --- XO[Choices] --- XS[Scribes]
  end
  subgraph L6[" World stewards: off the turn path "]
    W1[World tick] --- W2[Arc steward] --- W3[Wake steward] --- W4[People forge] --- W5[Craft smith] --- W6[Powers & factions] --- W7[Economy] --- W8[Legends & fates] --- W9[Canon keeper]
  end
  PG --> L4
  L4 --> L1 --> L2 --> L3 --> L4 --> PG
  PG -. "party: assists" .-> PTY
  E[(Engine: dice, numbers, validator)] --- L2
  E --- L3
  L6 -. "between turns" .-> L1
```

### L5 · Orchestrators

| Agent | Job | Grows from |
|---|---|---|
| **Player GM** | Reads the input and the lean scene. Writes the **action plan**: which coordinator, which packets, which analysts and actors, run in parallel where possible. Gets the results back and has the narrator write the telling. Solo play: the top of the chain. | `gmTurn` / `gm-narrate`, made lean (`SPEC_aevi_gm_agent.md`) |
| **Party GM** | Multiplayer only. Each **Player GM becomes its assistant**: it runs its player's act (Addendum 6, step 1) and aftermath (step 3). The Party GM settles collisions and the order of things, has the world answer, and weaves the shared telling. | `party-round`, split per Addendum 6 |

**The action plan, the icon plan.** The plan is a small JSON object: `[{step, agent, input, parallelGroup}]`. The UI turns it into a row of **agent icons** that light up as each one works: 📚 the People librarian, ⚖️ the Adjudicator, 🎭 Corvin's mind, ✒️ the Narrator. That replaces "The GM is writing…" with something the player can watch, and dev mode shows the full plan. Families see a living table instead of a spinner.

### L4 · Coordinators (sub-orchestrators)

Each owns one *kind* of moment, knows which specialists it needs, and returns one packet up.

| Coordinator | Owns | Calls on | Grows from |
|---|---|---|---|
| **Scene** | an ordinary turn: talk, search, a craft used | People, Place, Threads, Memory; Adjudicator; NPC minds; Choices | today's play loop |
| **Encounter & Battle** | fights, duels, chases, skill battles: per round | Danger, Self; Force commander; NPC minds; Companions; the engine's resolve order | `encounters`, `battle_turn`, `orderofbattle`, `skill_battle`, `combat-quick-beat` |
| **Journey** | travel, roads, waygates, caravans | Place, World Motion, Danger (random encounters) | `journeyplan`, `journeyroad`, `waygate`, `pace`, `caravan` |
| **Downtime & Holds** | rest, projects, holdings, the market, jobs | Self, Place, World Motion; Economy steward | `projects`, `holdwork`, `market`, `jobs`, `recovery` |

### L1 · Librarians: the 122 rows become 9 packets

Mostly **code**: they select and shape registry rows into a packet sized to the plan's question. A model is used only to *compress* (Haiku), as `codex-summarise` already does.

| Librarian | Packet | Registry rows it takes over (examples) |
|---|---|---|
| 📜 **Self** | sheet, crafts, braids, discoveries, kit, money, powers here | `character` `sheetsDetail` `abilityLawDetail` `masteryDetail` `emergenceDetail` `pairDetail` `inventoryDetail` `moneyDetail` `powersHereDetail` `diceRulesDetail` |
| 🗺️ **Place** | where, its ground, what it's worth here, roads, holds | `location` `region` `mapHere` `groundDetail` `placeMemoryDetail` `worthHereDetail` `holdsNearDetail` `waygateDetail` `journeyDetail` |
| 👥 **People** | cards for those present or named, with disposition toward each member | `npcRegistryDetail` `presenceDetail` `standingDetail` `companionsDetail` `nemesisDetail` `teacherDetail` `legendDetail` `romanceGuidanceDetail` |
| 📚 **Lore & Canon** | traditions, schools, shared canon, the veil, authored truth | `lore` `traditionMotiveDetail` `traditionVocab` `schoolsDetail` `sharedCanonDetail` `veilDetail` `rules` |
| 🧠 **Memory & Truth** | what happened (scrollback, chronicle), what's said vs shown | `recentTurns` `codexDetail` `factsDetail` `claimsDetail` `claimReadDetail` `lieMadeDetail` `heldDetail` |
| 🧵 **Threads** | quests, errands, arcs near at hand, wakes, invitations | `questsDetail` `structuredQuestsDetail` `worldArcsDetail` `latentArcsDetail` `wakesDetail` `assignmentsDetail` `wishesDetail` |
| 🌍 **World Motion** | time, news, pressure, what moved while you were away | `timeLabel` `newsDetail` `worldPressureDetail` `livingWorldDetail` `worldMovedOnDetail` `seasonalDetail` |
| ⚔️ **Danger** | threat here, peril, encounters on offer, fight framing | `threatToPlayer` `perilNote` `availableEncounters` `encounterOfferDetail` `fightFramingDetail` |
| 🎲 **Table & Tone** | party, rating, register, read-aloud, pacing, this turn's input | `partyDetail` `ratingDetail` `registerDetail` `readAloudDetail` `scenePacingDetail` `playerInput` `exactWords` `resolution` |

The registry stays the single source of truth (Law 16). Each row gains `librarian:` and `whenAsked:` (the plan question that pulls it), so a packet is built from rows instead of the prompt carrying all 122.

### L2 · Analysts: judgment, mostly small and fast

| Analyst | Question it answers | Grows from |
|---|---|---|
| 🔎 **Intent** | What is the player actually trying to do, and is it costly enough to confirm? | `intent-parse`, `intent.js` |
| ⚖️ **Adjudicator** | Which craft, which attribute, how hard here, novel or known? Feeds the engine's roll. | `resolve.js` inputs, `codex-adjudicate`, two-craft rules |
| 🌊 **Consequence** | What does this outcome set moving: a wake, a claim, a ripple, news? | `wake.js`, `claims.js`, `newsvoice` |
| 🧷 **Continuity** | Does the draft name anyone it didn't look up, contradict a fact, speak for a player, break canon? | `voicesPartner` (as a diagnostic), the look-before-you-name guard, `canon.js` |
| ⏱️ **Pacing** | Is the world pushing enough? What wants to happen to the player now? | `pacing.js`, `pressure.js`, `seeking.js`, `threat.js` |
| 🎚️ **Register** | Rating, tone and the line, per member at the table (the strictest rating governs party stories) | `ratingLineForGM`, register rows |

### L3 · Actors: they decide and write

| Actor | What it produces | Grows from |
|---|---|---|
| 🎭 **NPC minds** | For each *significant* person in the scene: what they want this moment, what they say, what they hide (a lie stays a lie in `claims`). Run in parallel, one per person; the narrator voices them. | the people registry, `companionlives`, `npcsheet`, `nemesis-choose` |
| 🛡️ **Force commander** | Enemy masses as **forces with fronts**: morale, intent, where they press. Legions, bands, mobs. Never one card per soldier. | `legionplan`, `orderofbattle`, foe targeting §8 |
| 🐾 **Companions** | What each companion does, inside their player's act | `companions.js`, §7 |
| ✒️ **Narrator** | **The one voice.** It writes the telling from the packets and decisions it's handed; it decides nothing new. | `gm-narrate` / `-rich` / `-fast` / `gm-retell`, `narration_voice` |
| 🧭 **Choice writer** | The next options, each tagged with its craft, its chance and `toPartner` | the turn JSON's choices |
| 🖋️ **Scribes** | codex entries, chronicle, feed and news lines, image prompts | `codex-summarise`, `chronicle`, `newsvoice`, `image-prompt` |

### L6 · World stewards: game architecture, off the turn path

They run **between turns** (on re-entry, on the world tick, on scene close), never inside a player's wait. They change the world through ops, and the librarians read the result next turn.

| Steward | Job | Grows from |
|---|---|---|
| ⏳ **World tick** | Events advance, news spreads, offscreen lives move | `worldtick.js`, `world-tick` |
| 🌀 **Arc steward** | Arcs foment, rise from wakes, close for good (ARCS.md: no spine, proximity decides) | `latentarcs.js`, `arceffects`, `worldArcsDetail` |
| 🌊 **Wake steward** | Turns a resolved significant outcome into the world's next pressure | `wake.js`, `fates.js`, `recurrence.js` |
| 🧬 **People forge** | Mints people through all **seven doors** (NPC_PIPELINE.md), and checks the doors | `generate`, `npcs`, `names`, `bio-gen`, `affiliation` |
| 🔮 **Craft smith** | Proposes crafts, braids and recipes, and checks them against the wheel and BALANCE.md. Content for Erik to ratify, never live by itself. | `skilltree`, `braids`, `recipes`, `suggest-next-crafts`, `describe-build` |
| 👑 **Powers & factions** | Sovereigns, standings, affiliations, influence: who answers to whom | `sovereign`, `standing`, `influence`, `reputation`, `traditions` |
| ⚖️ **Economy** | Prices, markets, trade, holdings' output | `economy`, `market`, `holdtrade`, `money` |
| 🏛️ **Legends & fates** | Great figures moving through the world; a legend's fate is everyone's | `legends.js`, `fates.js`, `champion` |
| 📖 **Canon keeper** | **The one writer of what is so (§12).** Rules every beat into the Canon before the Narrator tells it; keeps the past and the certain future; lets time and reality crafts amend it. Also its old job: what a player made that becomes shared canon; authored ground wins; reconcile old saves. It sits **on** the turn path for the ruling (code first) and off it for the rest. | `facts.js`, `claims.js`, `canon.js`, `fates.js`, `reconcile.js`, `corrections.js` |

## 3 · A solo turn, as a plan

*"Ask Corvin who tied the knot."*

1. **Player GM** (Haiku, small) → plan:
   - group 1, in parallel: 👥 People (Corvin, Ilse), 🧠 Memory & Truth (claims about the bundle), 🧵 Threads (the Lawspeaker's Seal), 🔎 Intent;
   - group 2: ⚖️ Adjudicator, 🎭 Corvin's mind;
   - group 3: ✒️ Narrator, 🧭 Choices, 🧷 Continuity (post-check).
2. **Engine** rolls from the Adjudicator's numbers.
3. **Scene coordinator** returns one packet.
4. **Narrator** writes; **Continuity** checks; the **Consequence** analyst's ops go through the validator.

That's three model hops in sequence (plan, specialists, narrator), with the librarians and the roll as code in between.

## 4 · A party round, as a plan

Each player's GM runs **its player's act** as a solo plan (above), in parallel, while the others are still choosing, and returns a `public` beat plus private notes. The **Party GM** gets the beats, calls the 🛡️ Force commander and the 🎭 NPC minds for the room, settles collisions and order, and has the ✒️ Narrator weave one telling. Each Player GM then writes its player's **aftermath** (private part and choices) knowing what everyone did. With six players, companions and a legion, the weave still sees six beats, a few minds and a handful of fronts, not seventy bodies.

## 5 · Phases (each one shadow first, then behind a flag)

- **A, the plan and the librarians.** The registry rows get `librarian:`; the Player GM writes a plan; packets are built from rows. Shadow: the full prompt still goes, and the plan and packets are logged. *Measure:* which rows the stories actually use.
- **B, the lean GM** (`SPEC_aevi_gm_agent.md` G1 to G4): drop the unused rows from the prompt; read tools for the long tail; look before you name.
- **C, analysts as a post-pass**: Continuity and Consequence, logged and then enforced.
- **D, actors**: NPC minds for significant people (start with 2 per scene); the Force commander for fights with three or more foes.
- **E, the party split** (Addendum 6): act, weave, aftermath; Player GMs as assistants.
- **F, the icon plan in the UI**: the row of icons lighting up.
- **G, stewards**: move `world-tick`, arcs and wakes behind steward contracts; the Craft smith as an author's tool in Author mode.

Each phase has a before/after on the **same saved scene**, compared on tokens, wall time, named-entity consistency and Erik's read. Rollback: one flag per phase.

## 6 · What I'd watch, honestly

- **More agents isn't more quality.** Every hop costs seconds, and families play on phones. The 3-hop budget is the guard rail; if a phase can't meet it, it waits.
- **The failures so far weren't missing agents; they were missing *looking*.** Two Corvins and a renamed light happened with the facts in the prompt. The look-before-you-name guard (Continuity) is the cheapest, highest-value piece here; do it whatever else we choose.
- **One voice.** If the NPC minds write their own lines straight to the player, the telling turns into a committee. The minds decide and suggest; the Narrator writes.
- **Code where code can.** Seven of the nine librarians need no model at all.

*Status: proposal, not for building until Erik ratifies. Recommended start: phase A in shadow mode, which costs players nothing and tells us which of the 122 rows earn their place.*

## 7 · Depth and deltas: fast because it only touches what moved (Erik, 07:43)

> "Pulling in the relevant context with the appropriate depth... if traveling that might not include the minds of nearby NPCs in as much detail as if you've been acting in a spot for a while... so you can immerse and pull out of it to flow to another immersion. The agents don't need to pull everything every turn, they need to pull deltas and only get exercised when there is a change. Changes can come in from the world though too... so it isn't always predictable."

### 7a · Immersion depth

Every place and person carries a depth for this player:

| Depth | When | What the librarians carry | Minds |
|---|---|---|---|
| **Passing** | on the road, moving through | names, the danger level, landmarks, the road ahead | none |
| **Present** | arrived; first turns here | short cards for those present, worth-here, what's open, threads within reach | only for someone who acts on the player |
| **Immersed** | several turns here, or direct attention (talking to, reading, fighting) | full cards, history, everything said and shown, relationships, dispositions toward each member | the addressed and the affected |

- **Depth rises** with turns spent and with *direct attention*: talking to Corvin immerses Corvin, not the whole terrace. **It falls** when the player leaves, one step per scene away.
- **Leaving cools; it doesn't discard.** Deep packets are kept (cached per character, keyed by place or person). Returning re-immerses cheaply: the cached packet plus the deltas since. That's how play flows from one immersion to the next.
- Coordinators set the floor: **Journey runs Passing** unless an encounter fires; **Battle runs Immersed** for combatants and Passing for bystanders; **Scene** starts at Present and earns Immersed.

### 7b · Deltas: build once, touch what moved

- Every packet records its **sources** (the registry rows and entity ids it read) and a hash.
- Every applied op (`npcUpdates`, a claim filed, a quest step, a disposition shift, an item moved) **marks its entities dirty** in a per-character `changes` log.
- Next turn, a librarian rebuilds **only the packets whose sources are dirty**. A mind runs only if its person was **addressed, affected, or dirty**. A quiet turn may run no minds and rebuild one packet.
- The prompt follows suit: settled packets sit in the **cached prefix**; each turn adds a short **"since last turn"** block of the deltas, not a re-send.

### 7c · The world's changes come in through the same door

Not everything that moves is the player's doing. These all write **events** to the same `changes` log, each naming the people, places and threads it touches:
- the world tick, the arc and wake stewards, legends and fates;
- other players at the table, travelers, shared canon;
- news, and a sovereign's or a faction's move.

Because the librarians track what the player is immersed in, a world event that touches Corvin dirties his packet exactly as the player's own act would. There's no separate path for the unpredictable.

**Does it break in now?** Each event carries a `salience`. The ⏱️ **Pacing analyst** decides, per event:
- **intrude**: the hall door opens; it enters this telling;
- **wait**: it lands at the next natural pause, such as the scene's end, arrival, or rest;
- **lie**: it's there to be found, surfacing when the player looks (news, rumor, a changed face).

`pressure.js` and `seeking.js` already hold "things that want to happen to the player"; they become the intrude and wait queues.

### 7d · What it should cost

| Turn kind | Model calls | What runs |
|---|---|---|
| A quiet scene turn | plan (Haiku) + narrator | 0 to 1 packet rebuilds; minds only for the addressed |
| Talking to someone | plan + 1 mind + narrator | that person's packet warm; Continuity post-check |
| A road turn | plan + narrator, often Haiku-fast | Passing packets; Danger only |
| Arriving somewhere known | plan + narrator | cached Immersed packets + the deltas since |
| A party round, 6 players | 6 act calls in parallel + weave + 6 aftermaths in parallel | each act is one of the rows above |

**Tests:** a turn with no dirty sources rebuilds zero packets; a world event touching an immersed person dirties exactly that packet; leaving drops depth one step and keeps the cache; Journey never runs a mind unless an encounter fires.

**Phase:** this belongs in **phase A** (the plan and the librarians) and **phase B** (the lean GM). Depth and deltas are what make the lean prompt stay lean.

## 8 · Makers: agents for everything the game shows besides the telling (Erik, 07:51)

> "We should consider agents for all the in game stuff too... one for portrait and scene image generation for example."

The telling has one voice, the Narrator. Everything else the player sees or hears gets made by **Makers**, an L7 layer that works **off the turn path**: they never block a turn, they never decide what happened, and they take their orders from the change log (§7c). Each one already has most of its code; what's new is that each has one owner, one packet, and a delta rule for when it wakes.

### 8a · The makers

| Maker | Makes | Its packet | Wakes on (the delta) | Already built |
|---|---|---|---|---|
| 🖼️ **Portraitist** | portraits of characters, NPCs, companions, foes | the **Look card**: form, appearance, worn gear, marks, tradition palette, kept likeness, canon look | a **look delta**: a new scar or wound that stays, gear put on, a transformation, aging, a power awakening, a player's "draw again". Not a mood or a turn. | `characterPromptSeed`, `npcPromptSeed`, `likenessClause`, `lookFor`, `canonLookRecord`, `ensureImage`, `regenerateImage`, `acceptImage` |
| 🏞️ **Scene painter** | places, moments, battles | Place packet + the moment's subjects | **depth and salience**: Passing → the region's establishing image (cached); Present → the place's image; Immersed **and** a salient beat (a crit, a battle's end, a discovery, a party's big round) → a moment picture. Never every turn. | `sceneImage`, `critPicturePrompt`, `battleprompt.js` (the two-figure rule), `imageprompt.js` |
| ⚒️ **Artificer** | item images and provenance lines | the item, its maker, its history | an item minted, named, or changed by use | `itemImage`, `itemProvenancePhrase` |
| 🗺️ **Cartographer** | map state, labels, icons, roads walked | Place + the character's known set | a place learned, a road walked, a hold taken, a waygate opened | `worldmap.js`, `localmap.js`, `mapicons`, `maplabel`, `mapholds`, `mapstate` |
| 📰 **Herald** | news, notices, the feed | World Motion | world events whose salience is "lie" (§7c) become news a player can find | `newsvoice`, `partyvoice`, `chronicle` |
| 🗂️ **Curator** | the gallery: keeps, caps, categories, files | the gallery | an image minted or kept, the cap reached | `ensureGallery`, `addGalleryImage`, `capGallery`, `galleryCategory`, `toggleKeep` |
| 🔊 **Voice** | read-aloud | the telling, the speaker's voice choice | a telling finished, if read-aloud is on | `narration_voice.js` (`voiceScore`, `rankVoices`) |

Codex and chronicle stay with the Scribes (L3), since they record rather than show.

### 8b · What doesn't move into an agent

The image pipeline's laws stay **code**, outside every maker:
- **The floors** (`sanitizeImagePrompt`, `isMinorSubject`, `ageGateGap`, the rating ceiling) run on every prompt. No maker can loosen them.
- **Selection is the game's, composition is the model's** (CCODE-190). The deterministic builders choose what's in the picture; the Haiku composer only writes the line.
- **Persist once** (Aevi's stability rule): same subject and same moment, same picture forever. The cache is the delta store; a maker redraws only on a look delta or a player's ask.
- **Never blocks play.** Every failure path returns the picture the player already had, or none.
- **The player keeps what they kept.** A look delta *offers* a redraw; it never replaces a kept portrait unasked (`acceptImage`, `toggleKeep`).

### 8c · In a party

- The Scene painter makes **one** moment picture for the shared screen, from the weave's salient beat, not one per player.
- Each player's Portraitist stays theirs: your character's look is yours, and another player's portrait of you is never drawn over your kept one.
- The Cartographer keeps each member's known set separate, and marks what the party learned together.

### 8d · Phase

Makers come **after phase B** (the lean GM). Most of the code exists, so the work is giving each one its wake rule from the `changes` log and moving its call off whatever turn path it currently sits on. Start with the **Portraitist's look delta**. It's the one players feel: a portrait that keeps up with the scar you earned is the game noticing you.

**Tests:**
- a turn with no look delta mints no portrait;
- a lasting wound offers a redraw and leaves the kept portrait in place;
- a Passing journey mints at most one establishing image per region;
- a party round mints one shared picture;
- every maker prompt still passes the floors.

### 8e · The basic look at character creation (Erik, 07:56)

> "We should probably add the basic look to character creation."

**Today:** creation has one optional line, *Form / appearance*, where blank means an ordinary person. A fuller step, `renderFormStep()` (SNG-059, "What do they look like?"), is defined in `app.js` and **called from nowhere**. It's an orphan. So most characters start with no look at all, and every later picture of them has to guess.

**Proposed:** a short **Look** step right after origin, quick to fill in and skippable:
- **Form** (the existing line; it still leads, so a treefolk or a construct renders true);
- **Build and height**; **skin, fur, bark or scale**; **hair**; **eyes**; **age as seen**; **one mark** (a scar, a tattoo, a missing finger); **what they usually wear**;
- each is a short field with a few tappable suggestions drawn from the chosen origin's tradition, plus "let the valley suggest".

Then a **first portrait**, drawn right there, with *draw again* and *keep*. *Keep* pins it as the likeness (`toggleKeep`). The fields become the character's **Look card** (§8a), the one source for every later picture of them. Save shape: `character.look = { form, build, skin, hair, eyes, age, mark, wear }`. Old saves with only `form` read as `{ form }`.

### 8f · A picture for most turns (Erik, 07:56)

> "If it's economical, I'd like to add an image for most turns... not the just talking ones if it slows things down, but visuals that show your specific situation would really amp up the engagement and value."

> ⚠️ **Corrected by CCode's review (08:35), from the account's real usage:** a picture costs **172.8 neurons, not 48**. The model draws 1024×1024 whatever size is asked, and the step price is charged per tile. So the free allowance is about **57 a day**, and it has been used up since 12-12 13:00 CST, with new pictures refused. On the paid Workers plan it's about $0.0019 a picture (200 a day is under a dollar, plus the plan's fee). `flux-2-klein-4b` is about 110 neurons with one reference, but has never drawn for us. My numbers below are wrong; I'm leaving them so the error stays on the record.

**It's economical.** Measured against Cloudflare's published Workers AI rates:

| Piece | Cost per picture |
|---|---|
| `flux-1-schnell`, 1024×320 banner (2 tiles), 4 steps | 2×4.80 + 4×9.60 = **48 neurons ≈ $0.0005** |
| `flux-2-klein-4b` with one reference (the kept likeness), 2 output tiles | about **75 neurons ≈ $0.0008** |
| Haiku composer (`image-prompt`, budget 300) | a fraction of a cent |
| for scale: one `gm-narrate` turn | far more than all of the above |

The account's free allowance is 10,000 neurons a day, roughly **130 to 200 turn pictures a day free**; past that, cents. The busiest day so far was 126 pictures.

**It doesn't slow the turn**, because the picture is drawn **after the telling is on screen**. The Scene painter starts when the plan is known (the turn's subjects and setting don't wait for the prose), composes in parallel with the narration, and the picture fades in above the telling when it lands. If it fails, the turn just has no picture.

**Which turns get one: a visual delta, not a turn count.** The Scene painter asks whether the situation *looks* different from the last picture:
- **yes:** a new place, someone new arrives or leaves, a fight starts or turns, an outcome lands hard (a crit, a fall, a win), something is made, found or broken, the light or weather turns;
- **no:** talking where nothing changed. That turn shows **the speaker's portrait** instead, which is already cached and costs nothing.

**"Your specific situation":** the picture shows **your character**, from the Look card and kept likeness as a reference (the worker already takes references, CCODE-456), doing **this turn's act** in **this place** with **these people**. That's what makes it yours and not a postcard of the location.

**Party:** one shared picture per round, of the weave's salient beat, with every member drawn from their own Look card.

**Kept and found:** each turn picture is a scrollback entry's image, and goes into the gallery under *moments*. The Curator caps it, and keeps what you starred.

**A setting**, beside the existing art mode: *Pictures: every turn that changes / big moments only / off*. Default: every turn that changes.

**Phase:** §8e first, since the turn pictures need the Look card. Then §8f behind the setting, shadow first: log the decisions it would make for a day, to check the yes/no split and the daily count against the free allowance.

**Tests:**
- a dialogue turn with no visual delta mints nothing and shows the cached speaker portrait;
- a new arrival mints one picture;
- the picture never delays the telling (assert the telling renders before the image request resolves);
- the floors pass on every prompt;
- a kept likeness is passed as a reference.


## 9 · The People agent keeps the names (Erik, 2026-12-13 11:19)

> "The agents will determine who needs to think that round.. and on the names.. we have a naming convention to limit these duplicates... Marengo used to show up a lot too. And I'm seeing others. Have code check that intent and make the people agent the keeper of the name list when someone new is needed or someone needs to be checked against who it might be that actually already exists."

**Who thinks is the plan's call, not a fixed number.** The Player GM's plan (§3) names the minds that run this round from §7b's rule (addressed, affected, or dirty). The one-mind trial's "the one spoken to" is the first case of that, not a cap.

**One keeper of names.** Today a name can be coined by the GM's prose, by a mind (the trial's "Corv", next to Corvin Aldertide), by `generate`, or by a bio. The convention exists (SNG-639's pools of given/middle/family names per people, checked against the 662 name words already in the world; `namesToAvoid`, `usedGivenNames`, `namesMatch` in `namematch.js`) but nothing makes every new name go through it. Repeat offenders seen in play: the nine Marens, Marengo, Corv/Corvin, and **Dray Pell** minted in Vell's story while **Pell** Ran Marsh, Silas Weir's partner, already exists in the world (Erik, 11:36).

The 👥 People librarian and 🧬 People forge become **the keeper of the name list**, with two jobs and no exceptions:

1. **"Who is this?"** Before anyone new is introduced, the plan asks the People agent whether the person the fiction needs **already exists**: someone known, met, minted-but-unmet, or a shared-canon figure who fits (role, place, people). It answers with the existing person when there is one. That's the "check against who it might be" Erik asks for, and SNG-664 §2.1's *known before new*, made one door.
2. **"Name them."** When someone new is truly needed, the People agent mints the name **from the pools** for that person's people, and refuses any name that is a near-match to a known person (same opening syllable and edit distance ≤ 2, or the same given name as anyone met), or on the avoid list. Minds and the narrator **ask for** a name; they never coin one.

**The guard behind it.** The look-before-you-name guard (`_unlookedNames`, GM agent spec) logs any capitalised name in a telling that's on no record, so a name that slipped past the keeper is caught and counted. Start by **logging** (shadow), then make it a correction once the counts show what slips.

**For CCode first:** check the intent against what's built. Does every minting path (`generate`, `bio-gen`, the GM's `npcUpdates meet`, a mind's *Might say*) draw from the pools and check near-matches today? Report which don't, then route them through one `nameFor(person, ctx)` and one `whoIsThis(need, ctx)`, owned by the People agent.

**Tests:**
- a mind's suggested name that near-matches a known person is replaced before the telling;
- a need for "a haul boss's lead man" returns an existing crew member if one is known;
- a new name never repeats a given name met on that save;
- a count of unrecorded names per 100 tellings, before and after.


## 10 · Character sheets update themselves (Erik, 2026-12-13 11:20)

> "Those character sheets have to be auto updating... I can't give a sayso, the system we built must."

A person's sheet (`npcRegistry` entry plus `interiority`: drive, wants, fears, pushes-back-when, knownFacts, statusNote) is **read** by their mind every turn they think. From here the mind's answers **write back** without anyone approving them. The rules do the approving:

**What can be written**
- a **want**, **fear** or **push-back** the mind names;
- a **kept-back** thing, which becomes a secret on the sheet;
- a **status** change ("no longer trusts Corv");
- a **known fact** the person witnessed in the beat.

> ⚠️ **Superseded by §12e (Erik, 11:46).** "Borne out" was the GM's own word about a telling written from the mind's own packet, so it passed almost by construction (CCode flagged the same thing in `CCODE_20261213_minds_and_names.md`). A line now lands when the **Canon keeper** rules it, on a cause in the Canon. The *how it's written* rules below (joined, superseded, fading, caps, secrets) all stand.

**When it's written: evidence, not assertion**
- **Borne out:** the Continuity analyst (or, before the agents exist, a check after the telling) finds the telling *shows* it. Dray's doubt about Corv was shown (he looks up the grade), so it's written. A mind's guess that the telling contradicts is dropped.
- **Or repeated:** the same want named by the person's mind on two separate turns is written even if no single telling showed it.
- Nothing is written from one unconfirmed mind call. That's what stops drift.

**How it's written**
- **Joined, never overwritten.** Authored lines (Erik's, Aevi's) stay as they are and are marked `authored`. Play-grown lines sit beside them, marked `grown` with the turn, day and save they came from.
- **Superseded, not deleted.** A grown want that changes ("wants the bundle kept" → "wants the bundle opened in front of the hall") keeps the old line as `superseded` with a pointer, so a person's history is readable.
- **Fading.** A grown line with no renewal fades after a set span (start: 30 world days, or ten turns that person thinks in without it) and drops out of the mind's view, though it stays in the record. Authored lines never fade.
- **Caps grow with the person (Erik, 11:24: "the cap per person might need a gradient as a new npc becomes a legend... the amount of detail should increase").** Detail follows weight. The rungs are the ones `legends.js` already uses (`LEGEND_TIER_WEIGHT`: riffraff · notable · leader · heroic · epic · legendary · mythic), plus a person's weight in this save (met count, bond, quests):

  | Rung | Live wants / fears / push-backs | Secrets | Known facts kept | Fade span |
  |---|---|---|---|---|
  | passing (met once, riffraff) | 1 / 1 / 0 | 1 | 3 | 10 world days |
  | known (met twice+, notable) | 2 / 2 / 1 | 2 | 6 | 30 |
  | significant (bond, quest, leader) | 3 / 3 / 2 | 3 | 10 | 60 |
  | companion or heroic | 4 / 4 / 3 | 4 | 16 | 120 |
  | epic, legendary, mythic | 6 / 5 / 4, plus a **history** of past wants | 6 | 24 | never: superseded only |

  Rising a rung keeps everything and opens room; falling (forgotten, long unseen) shrinks only what the mind is shown, never the record. A legend's sheet reads like a life; a passer-by's like a glance.
- **Secrets are kept, and they can be reached (Erik, 11:24: "certain skills are designed to access people's secrets, with or without permission").** A kept-back line is marked so no telling states it *on its own*, and no other person's mind is handed it. But it isn't a wall:
  - **Crafts can reach it.** A craft whose functions include REVEAL aimed at a person (Verity, Plain Seeing on someone, Whole Truth, a mind-reading or dream-walking craft, a Truthwarden's power) can bring a secret into the telling, **by degree**: crit, the secret plainly; success, the secret, or its shape if it's deep; partial, that there *is* something kept back and roughly what it touches; failure, nothing; crit failure, a false reading the player believes, which goes on record as a claim, not a fact.
  - **With or without permission.** Asked and given is a confidence: the person's disposition holds or warms. Taken against their will is a **trespass**: the person may notice (a contested roll on their own Insight or wards), their disposition drops by the craft's weight, and the act goes on the character's standing with that person's people (a Verist reading a Veilwright unasked is a story). A WARD or CONCEAL craft on the person resists by its rank.
  - **Once reached, it's known.** A revealed secret moves from the person's `secrets` into the character's codex or claims (with its source and how it was taken), and the person's sheet marks it `known to <character>`, so their mind knows it's out.
  - **Depth.** A secret has a depth (1 to 3, set by rung and by what it would cost them). A craft's rank must meet the depth to get more than its shape. That's how a legend's deepest secret stays earned.
- **Who it belongs to.** Sheets are per save until a person enters shared canon; then the Canon keeper (§2, L6) folds grown lines into the shared sheet with the same evidence rule, across saves.

**Seen and undoable:** every write goes to a per-character `sheetChanges` log (who, which line, why, from which turn). The person's card shows grown lines in a lighter hand. Author mode can revert any of them. Nobody has to approve, and anybody can see.

**Tests:**
- a want shown in the telling lands on the sheet as `grown`;
- a want the telling contradicts doesn't land;
- the same want twice lands without a showing;
- an authored line is never changed;
- a superseded line keeps its pointer;
- a kept-back line never appears in a telling unless a REVEAL craft reached it this turn, and never in another person's mind input;
- a REVEAL craft taken without permission and noticed drops the person's disposition and is logged as a trespass;
- a legend keeps six live wants and a history; a passer-by keeps one;
- a stale grown line leaves the mind's view after the fade span.

**Phase:** right after the one-mind trial goes default-on for dev. It's small: the mind's output is already structured (`wants`, `feels`, `keepsBack`), and the check after the telling is one string comparison plus one small model judgement on the turns that matter.

## 11 · PROPOSAL: minds that act: opponents, people with wants, and parties the game leads (Erik, 2026-12-13 11:28)

> "I can't wait to apply thinking to nemesis and opponents — and to people like Pell, who I want to have and act on wants. This will let NPCs be party leaders too. So the player can join a party that is all game engine."

Same mind and the same §10 sheet. Three new places it runs, each through a coordinator that already exists in §2.

### 11a · Opponents think (Encounter & Battle coordinator)

- A **nemesis** (`nemesis.js` already picks one per character) and any **significant foe** in a fight get a mind each round, through the Force commander: *wants* this fight (to win, to survive, to humiliate, to protect someone behind them, to buy time), *would* (a tactic, in plain words), *keeps back* (a weakness, a plan, an ally on the way).
- The engine's dice stay the engine's: the mind chooses **what** the foe tries, never whether it lands.
- A foe's kept-back is reachable by REVEAL crafts mid-fight, by §10's degrees: reading a nemesis's plan is a real move.
- **A nemesis remembers.** What it wanted and how it went is written to its sheet (§10, at its rung), so the next meeting starts from the last one: a grudge, a lesson learned, a changed tactic.
- **Cost:** one mind per significant foe per round, rabble never (the Force commander moves them as a body). Battle runs Immersed (§7a), so this is where depth is worth paying for.

### 11b · People act on their wants (World stewards: the World tick and the People forge)

- A person with a live **want** (§10) at the **significant** rung or above gets a **want step** on the world tick: does the want move today? Usually not. When it does, it becomes an **event** in the `changes` log (§7c), naming the people and places it touches, with a salience.
- **Pell is the example Erik means:** **Pell Ran Marsh**, the blacksmith, Silas Weir's partner, whose wants Erik has been building on her sheet by hand. With want steps she *acts* on them: her shop, her people, what she wants from Silas and for herself move on the world's clock whether Silas is home or not, and come to him as events. If he's there it **intrudes** (she tells him, or does it in front of him); if he's away it **lies** until he comes back and finds it done; if it crosses a thread he's on, it **waits** for his next pause.
- (A second, smaller case from Vell's play: Dray Pell, the haul boss, wants to know whether his crew is being set up. **Dray Pell is itself a naming collision** with Pell Ran Marsh, one more for §9.)
- Wants move at the person's pace, not the player's: most steps do nothing, and the rate rises with salience and rung.
- **Cost:** a want step is a small Haiku call, only for people whose wants are live and dirty, batched per tick.

### 11c · Parties the game leads

- A party's **leader can be a person** (`party.js` `setLeader` takes an id; today only player characters hold it). An NPC party exists when a significant person's want needs hands: a caravan master, a war-band captain, a pilgrim leading a choir-ward, Pell running a search for Corv.
- **The leader's mind sets the party's course** each round from its wants: where they go, what they try. Its members are the GM's to play, the way an away player is (Addendum 4), each with their own mind if they're significant.
- **A player can join** (the join box, or "Ask to walk with them"). Once in, the round waits **only on the player(s)**; the NPCs lock at once. The player chooses their own act, or **goes with** the leader (Addendum 3) for back-up, joint crafts or cover. The player can disagree, argue the leader round (a social roll against the leader's wants), or leave (Addendum 7: split up, stay a party).
- **Quests can come from the leader.** A leader's want becomes a job on the player's board (`jobOps`) when it needs the player specifically: "Dray's search: help find Corv, wages on the board."
- **A party that is all game engine** is just an NPC-led party with the player as its only human. It's the same table code, the same Meanwhile, the same timer. That's the payoff of building the shared table on general rules.

### Phase

After §10 (sheets that update) and the People agent's names (§9). Order:
1. **11a**, opponents. It's the smallest, and fights are where players feel minds first.
2. **11b**, want steps, shadow first: log what would have moved for a week, then let it write events.
3. **11c**, NPC-led parties, once a player has joined at least one live table with other players and Addendum 7's strands exist.

**Tests:**
- a nemesis's second meeting starts from its sheet's record of the first;
- a want step that touches an immersed person intrudes, one that touches nobody present lies;
- an NPC-led party round waits only on its human members;
- a player can leave an NPC party mid-quest and the party goes on without them.

## 12 · The Canon: the objective truth, and its keeper (Erik, 2026-12-13 11:46)

> "The fix is a Canon keeper. Everyone has their own perception but the Canon is the objective truth. It has what happened in the past and what is certain to happen in the future (quests etc). There are time skills and reality skills that are designed to change things like canon... so that's a cool feature. Think the rewrite."

**The problem this fixes.** §10 wrote a mind's want to the sheet when "the telling bore it out". The Narrator writes the telling *from the mind's packet*, so the telling nearly always shows what the mind just said. The witness and the accused were the same hand (Klee). The same flaw sits under any rule that treats prose as evidence.

**The rewrite in one line: truth is decided before the telling, by one keeper, and the telling is only somebody's view of it.**

### 12a · Two things, kept apart

| | The Canon | A view |
|---|---|---|
| What it is | What **is so**: what happened, what stands now, what is certain to come | What one person **takes to be so**: what they saw, were told, believe, were made to see |
| How many | One per world (per save, with the shared part in `world/canon`) | One per person: every NPC, every player's character |
| Who writes it | **Only the Canon keeper**, by rule | Witnessing, being told, crafts that deceive or conceal |
| Can it be wrong | No. It can only be **amended** (§12g) | Yes. That's what lies, rumours and mysteries are |
| Who reads it | The engine, the keeper, the Narrator *through the character's view* | Its owner's mind, and nobody else |

Most of this exists and was built for one character at a time:
- the character's ledger (`establishedFacts`) already carries **`basis`**: `shown` (they saw it), `said` (a claim), `held` (not so, but a craft makes it work as if it were). That ledger *is the player character's view*. Nothing changes there.
- a claim already carries a GM-private **`truth`**, "decided when they say it and never moves to suit the plot" (`claims.js`). That one field is the Canon, seen through a keyhole. §12 makes it a ledger.
- `canon.js` already ranks colliding truths by **weight** with an opposed roll, keeps the loser as a **variant or rumour**, and sets authored ground at weight 100.
- `fates.js` already keeps **one record per legend** that every world folds the same way.

### 12b · What the Canon holds

One ledger of **entries**. An entry is small:

`{ id, what, who[], where, day, tense, weight, cause[], witnesses[], hidden, source, amends?, amendedBy? }`

- **`tense`**
  - **`was`**: it happened. A deed, a death, a payment, a word actually spoken (that Dray *said* "nobody of mine" is canon; whether it's *true* is another entry).
  - **`is`**: it stands now. Where someone is, who holds a seat, **what a person wants, fears and keeps back**. A person's inside is an objective fact about them. It's `hidden`, known only to them, until shown or reached.
  - **`will`**: it's certain to come, with a `when` (a day, or a condition). A quest's next beat, an arc's next stage, a legend's fate, the season turning, a debt falling due, a want step (§11b) once it's decided. Each `will` is **`pending`** (it comes unless someone stops it, which is what play is) or **`fixed`** (it comes; only a craft that amends canon can move it).
- **`cause[]`**: the entries this one follows from. **Nothing enters the Canon without a cause already in it**, except authored ground and the engine's own results.
- **`witnesses[]`**: who perceived it. This is the seam between Canon and views: an entry goes into the view of each witness, and into nobody else's.
- **`weight`**: authored 100; the engine's results and their consequences by salience; a person's inside by their rung (§10's table).
- **`source`**: `authored`, `engine` (a roll, an op the validator applied), `keeper` (ruled), `world` (tick, arc, fate), `amended`.

The `changes` log of §7c is this ledger's feed: every event that was going to be written there is a canon entry.

### 12c · The keeper, and where it sits in a turn

**One writer.** Every other agent *proposes*. The engine owns the numbers (§1.1); the keeper owns what is so.

The turn order changes in one place, and it's the place that mattered:

1. plan → librarians build **views**, not the world (§12d);
2. minds, the Adjudicator and the Intent analyst run in parallel; the engine rolls;
3. **the keeper rules the beat**: from the roll, the ops and the minds' proposals, it writes this beat's entries: what happened, what changed in whom, what is now certain to come. Each with its cause and its witnesses;
4. the Narrator tells **the ruling**, limited to what the player's character witnessed;
5. views update from the entries' witnesses. The character's `shown` lines come from here, never from the prose.

The telling is now downstream of truth, so it can't be evidence of anything. That is the whole fix.

**Code first.** The ruling is code whenever proposals cite valid causes (the check is: do the cited entries exist, and are they in the proposer's own view?). A model is asked only when a proposal **contradicts** an entry or cites nothing, and then it's the 🧷 Continuity analyst working *for* the keeper, before the telling instead of after it. On an ordinary turn the keeper adds no hop: plan, specialists, telling stays three.

**Decided once.** What the keeper rules never moves to suit the plot. (This is the claims rule, made general.) Only §12g moves it.

### 12d · Views: what a mind is allowed to know

- A person's view is the entries they witnessed, what they've been told (with who told them: a `said` line, exactly like the character's), and their own inside.
- **A mind is handed its owner's view and nothing else.** Today's minds read the scene. So Dray can't react to a rope he never saw cut, and can't "know" what Vell found unless she told him or he watched. Minds get smaller packets and stop being omniscient in the same change.
- A view can be **wrong** where the Canon isn't: someone lied to them (`said`, false), a craft is holding a falsehood on them (`held`), or they witnessed something later amended (§12g).
- The 👥 People librarian builds views; they're cheap, because an entry already names its witnesses.

### 12e · §10 rewritten: how a sheet grows now

A mind's answer (wants, fears, won't-have, keeps-back) is a **proposal about that person's inside**. The keeper rules it at once:

| Check | Rule | In code |
|---|---|---|
| **Cause** | A new or changed line must cite an entry **in that person's own view**, newer than the line it replaces. People change because something happened to them. | yes |
| **First reading** | Someone with no inside yet gets one reading, seeded from their authored drive, their people's motives and their place in the scene. It's ruled once and stands. | yes |
| **No contradiction** | It can't contradict an authored line, or an entry about that person (a man the Canon says paid the debt can't "want to avoid paying it"). | code, then the Continuity analyst if unsure |
| **Room** | The rung's caps (§10's table). | yes |

Passed, it **is** canon: an `is` entry, `hidden`, witnessed only by its owner. `npcgrown.js` keeps everything it does (joined, superseded with a pointer, fading, caps, the log, "take it off"); only its trigger changes.

What happens to the old signals:
- **`mindShown`** stops being evidence and becomes **perception**: the GM saying the *player's character could see it*. Then the entry gains the character as a witness, and a `shown` line lands in their ledger ("Dray looked up the grade, measuring the walk").
- **`mindWrong`** goes. A telling can't overrule the keeper; if the telling contradicts the ruling, the *telling* is what the Continuity check sends back.
- **"Said on two turns"** goes. Repeating a guess isn't a cause.

### 12f · Reading the Canon by craft

Two functions the wheel already has now have one meaning each:

- **REVEAL reads what is hidden in `was` and `is`** (99 crafts carry it). A person's secret (§10), a claim's `truth`, who really cut the rope. By degree, as §10 already says.
- **FORESEE reads `will`** (38 crafts carry it; this is the Narrative Skills gap from October, where 15 of them printed the engine's fallback with no mechanical meaning). By the same degrees: a crit reads the entry plainly, a success its shape and its *when*, a partial that something is coming and roughly where, a failure nothing, a crit failure a false future the player believes (a `said` line whose speaker is the craft).
  - **Kept Count** already says it exactly: "the stores last eleven days, the tide turns in two hours." It reads one `will` entry's clock.
  - A `pending` entry reads as "unless"; a `fixed` one reads as certain.
  - Nothing is invented to satisfy a foreseeing. If no `will` entry touches the question, the craft says the way is open.

### 12g · Changing the Canon: time and reality crafts

Most crafts act in the world and the keeper records the result. A few act **on the record**. That's the feature.

**The line between them** (ruled by Erik 12:06: "Largely yes... but sometimes they fix the canon... and sometimes their truth isn't the original truth in canon... so it's not a hard rule." So this table is the **usual** shape of each axis, not a wall; what a given craft can do is on the craft, see *Which crafts* below):

| Axis | What its crafts touch | Example |
|---|---|---|
| Truth ↔ Falsehood | **Usually** the gap between a view and the Canon. A Verist closes it (Established Fact: "stating it fully and accurately until it cannot be denied" makes a true thing *known to all present*). A Veilwright opens it (a lie held on a person, a place, a people). **Two exceptions, Erik's:** (1) *sometimes they fix the Canon*: a truth craft can **mend** it, putting back an entry that was amended away, or making one firm so it's harder to amend again; (2) *sometimes their truth isn't the original truth*: a Verist is certain of their **view**, and a view can be wrong (lied to, misremembering, or holding what was so before an amendment). A truth established from a wrong view, strongly enough, can **win the roll against the original** and become what is so. | Vell can make a hall unable to deny what happened. If what she's sure of was never so, and she states it well enough, the hall may be right to believe her afterwards. |
| Mind (Figurist) | Views, at scale: My Reality lays a picture over a place. "At its height, give the picture ONE thing it can really do" is one canon entry, once. | The painted bridge bears one crossing. |
| **Time (Hourkeeper)** | **`was` and `will`.** | Widdershins: "take one thing out of the hour it happened in." Long Foreseeing: to see it is "to be bound to what you have seen", which turns one `pending` future `fixed`. |
| **Making ↔ Unmaking** | **`is`, at the root.** | Undoing Word: "it simply stops having been assembled." Last Unmaking: "a working or bond the world held as fixed." |

**How an amendment works**

- **Nothing is deleted.** The craft writes a new entry with `amends: <id>`; the old one stays, marked `amendedBy`. The Canon after Widdershins says the bomb did not go off, *and* keeps that it once had.
- **It's an opposed roll against the entry's weight**, with `resolveContradiction` as it stands in `canon.js`. A fresh small fact gives way; a death is heavy; authored ground at 100 is near-hopeless, so the designed spine holds unless a capstone says otherwise.
- **Scope is the craft's envelope**: how far (`REACHES`: one thing, those who were there, a place, a people, the world) and how far back, by rank and tier, the same shape `lieEnvelope` already uses for lies.
- **Who remembers (Erik, 12:06: "Yes... or they misremember...").** Views aren't amended with the Canon unless the craft's reach covers the viewer. For each witness outside it, a rule decides one of three, by how much the thing mattered to them, how long ago it was, and how near they stood to the edge of the craft's reach:
  - **remembers**: they keep what they saw. Their `shown` line now disagrees with the Canon, so the keeper re-files it as `said` by themselves ("I saw the bridge burn"), true to them and no longer so;
  - **misremembers**: they keep a blend, the new Canon with a detail of the old that won't sit right ("the bridge is standing, but I can smell smoke on it");
  - **takes the new**: it didn't matter enough to hold.

  So the world itself makes the mystery, with witnesses who disagree for honest reasons. A REVEAL craft on the place can read the amended entry and learn that an hour was taken out of it.
- **Misremembering isn't only for amendments.** It's the third way a view goes wrong, beside being lied to and being deceived by craft: nobody did it; memory did. A person's kept facts are already capped by rung (§10); a line that falls out of the cap can come back blurred if something calls it up. Same rule, same three outcomes, and it's why two honest people can give Vell two accounts.
- **Consequences follow causes.** Entries that cite the amended one as a `cause` are re-ruled: some fall, some stand on other causes. This is why `cause[]` is kept. Depth is capped by the craft's rank so one casting can't unravel a season.
- **`will` entries**: stopping a `pending` future is ordinary play. Moving a `fixed` one needs a Time craft and the same roll.
- **The shared world.** An amendment to shared canon goes through `promoteInto` like any collision: in another player's world the un-happened version survives as a **variant**, a rumour people still tell.
- **It costs.** These are tier 4 and 5 crafts, gated, with energy to match; the harm rung reads the weight of what was changed.

**Which crafts (Erik, 12:06: "The skills agent specialists will be able to tell you which others can. That detail belongs in the skill info.").** There's no central list. What a craft can do to the Canon is **part of the craft**, in its skill info:

`mechanic.canon = { reads: ["was"|"is"|"will"], gap: "closes"|"opens", amends: { tense, reach, back }, mends: true }`, by rank where it grows with rank.

- The **skills specialists** fill it in. That's the 🔮 Craft smith (L6) working tradition by tradition, each pass reading a tradition's crafts against its own lore and the wheel, and saying which read the Canon, which work the gap, which amend and which mend. They'll find ones I didn't.
- Five to check their work against, from the craft text itself: **Widdershins** (amends `was`, a small place, one thing), **Long Foreseeing** (reads `will`; binds one `pending` future `fixed`), **Undoing Word** and **Last Unmaking** (amend `is` at the root), **My Reality** at its height (one entry, once). **Established Fact** closes the gap, and by Erik's ruling can mend. Timeout and Opened Moment act *inside* a moment and amend nothing.
- The engine reads only `mechanic.canon`. Adding or changing one is content, not code.

### 12h · Built, and new

| Piece | State |
|---|---|
| The character's view (`shown` / `said` / `held`, `truth` on a claim) | built (`facts.js`, `claims.js`) |
| Weights, the opposed roll, variants, authored at 100 | built (`canon.js`), for shared entities only |
| One record per legend, folded the same everywhere | built (`fates.js`) |
| Minds, grown sheets, the name keeper | built today (`npcmind.js`, `npcgrown.js`, CCODE-795) |
| **The ledger of entries with tense, cause and witnesses** | new |
| **Views for NPCs; minds fed their view** | new |
| **The keeper's ruling before the telling; `shown` from witnesses** | new |
| **FORESEE reading `will`; REVEAL reading the ledger** | new (REVEAL has `readingFor` for claims) |
| **Amendments** | new |

### 12i · Tests

- a mind's new want with no cause in its owner's view is refused; with one, it lands as a hidden `is` entry;
- a mind is never handed an entry its owner didn't witness or wasn't told;
- the character's `shown` line for a beat exists only if the character is a witness of the entry;
- a telling that states a hidden entry the character didn't witness is sent back;
- a ruling never changes on a later turn without an `amends`;
- FORESEE on a question with no `will` entry invents nothing;
- Kept Count returns the `when` of the entry it names;
- Widdershins on a fresh entry writes an amendment, keeps the old entry, and leaves an outside witness with a `said` line;
- an entry whose only cause was amended away is re-ruled; one with a second cause stands;
- an amendment against authored ground fails all but the near-hopeless roll;
- an amended shared entry appears in a second world as a variant.
- of three outside witnesses to an amended entry, the rule can leave one remembering, one misremembering and one with the new Canon, and each view says which;
- a truth craft with `mends` puts back an amended entry by the same opposed roll;
- a truth established from a false view, on a won roll, writes an amendment and keeps the original;
- no craft reads or amends the Canon without `mechanic.canon` saying so.

## 13 · Build order from here (Erik, 11:46: "We need to get all these agents made and starting to work.")

§5's phases were written for a proposal. This is the order for building, shaped by what CCode measured: the wait is the writing, every family call is on Erik's key, and what changes should sit last in the prompt.

**Each wave ends with something working in developer play**, visible in a row of agent icons (a plain strip at first), then goes to the family after a day of pairs.

| Wave | What starts working | Mostly | Why here |
|---|---|---|---|
| **0 (done)** | Minds for whoever the turn touches; sheets that grow; one keeper of names | CCODE-795 | |
| **1 · The Canon** | The ledger and the keeper's ruling (shadow first: it rules beside today's turn and logs where it disagrees). NPC views; minds read their view. Sheet growth by cause (§12e). `shown` from witnesses. | code | Everything after this reads or writes the Canon. Building agents first would mean rebuilding each one. |
| **2 · Librarians and the plan** | The nine packets as code from registry rows. The prompt reordered so what changes goes last (CCode's two-thirds). The name guard as a log. The icon strip in dev. | code | Cuts cost before more callers are added. |
| **3 · Analysts** | Continuity as the keeper's check before the telling. Consequence writing `will` entries (wakes, debts, a promise made). Pacing choosing intrude, wait or lie. | small models | They need the Canon to check against. |
| **4 · Reading the Canon** | **The skills specialists go tradition by tradition and write `mechanic.canon` on each craft** (reads, gap, amends, mends). Then FORESEE reads `will`; REVEAL reads the ledger; secrets by degree and the trespass rule. | models (authoring pass) + code | Makes 38 crafts mean something, and puts the detail in the skill info where Erik wants it. Vell and the Hourkeepers get their game. |
| **5 · Minds that act** | Opponents and the nemesis think each round; the Force commander; want steps on the world tick (Pell Ran Marsh first). | models | §11a and §11b. Wants now have somewhere true to live. |
| **6 · Amending the Canon** | Time and reality crafts (§12g). | code + content | Last of the Canon work, because it needs causes and views to be right first. |
| **7 · Makers** | The Look step at creation, the Portraitist's look delta, then pictures for turns that change. | code + image | Waits on Erik's call on the paid picture plan. |
| **8 · The table** | Player GMs assisting a Party GM (Addendum 6); parties the game leads (§11c). | models | Needs minds that act, and a table of four. |

Rails for every wave: three model hops in a row on a solo turn; a mind rail of four; cheap jobs on the small model; one flag to switch each wave off; a before and after on the same saved scene.

**Erik's calls, ruled 2026-12-13 12:06:**
1. Verists and Veilwrights usually work on the gap between a view and the Canon. **"Largely yes... but sometimes they fix the canon... and sometimes their truth isn't the original truth in canon... so it's not a hard rule."** Written into §12g: truth crafts can mend the Canon, and a truth established from a wrong view can win against the original.
2. Which crafts amend. **"Ok. The skills agent specialists will be able to tell you which others can. That detail belongs in the skill info."** No central list; `mechanic.canon` on each craft, filled in by the skills specialists (§12g).
3. After an amendment, witnesses outside the reach remember. **"Yes... or they misremember..."** Three outcomes by rule, and misremembering becomes a general way for a view to be wrong (§12g).
4. A person's wants, fears and secrets are canon about them. **"Yes."**
5. The paid picture plan. **"Wait."**

## 14 · The choices are the character's own thinking (Erik, 2026-12-13 14:27)

> "The choices presented reflect the character's mind and abilities. A physical character would think of physical options of increased challenge because that's what they're good at... an intellectual the opposite."

**Today** the rule is variety for its own sake: "3 or 4, genuinely different approaches" (`engine/gm.js`, the choices line, and SNG-214 for the crafts on them). It doesn't look at who is choosing. A smith and an archivist in the same doorway are offered the same four.

**The change:** a turn's choices are **what this character would think of**. In §12's terms, the list is part of the character's *view*. The door is the same door; what each person sees in it isn't.

### 14a · What shapes the list

| From the sheet | What it does to the choices |
|---|---|
| **What they're good at** (top sub-attributes; the crafts with the best chance *here*; what their background does every day) | Most of the list comes from here, **and it reaches higher**. A strong climber is offered the wall, not the stair. An archivist is offered the cross-check across six weeks of ledgers, not "look closer". Ambition scales with competence: the hard thing in their own field is the thing they'd think of. |
| **Their mind** (temperament, drive, wants, fears, from the bio and, once it exists, their own sheet as §10 keeps it) | One choice is how *they* would react, in their voice. Vell, who can't leave a wrong word alone, is offered the correction. |
| **What they don't have** | They aren't handed it. A character with no way to move isn't offered the leap. |

### 14b · So nobody is boxed in

- **Typing is always open** (rule 7 already says so). The list is what they'd think of, never what they're allowed to do.
- **The thought they wouldn't have comes from someone beside them.** A companion or party member offers the option from outside their grain, in that person's voice: *Quill: "We could just ask at the pump."* It's marked as theirs. This gives companions a job every turn, and it's the plainest reason to travel with someone unlike you.
- **Variety still holds, inside the character's range.** SNG-214's rule stays: no two choices the same approach, no craft repeated across the list.
- **One reach.** When the scene has an obvious answer outside their strengths, one choice may be it, marked as a reach ("This feels reckless" already exists). A character who only ever sees their best side never has a reason to learn anything.
- **At a table, each player sees their own list** for the same beat. Three people, one locked door, three different sets of ideas.

### 14c · How it's built (small; it doesn't wait for the waves)

- **Code** works out a short line per turn, the same way it already works out chances: their two strongest sub-attributes, their three best crafts for this place, their background's daily work, and two words of temperament. One new registry row, placed late in the prompt because it changes with the scene.
- **The prompt's choices line** changes from "genuinely different approaches" to: *different approaches this character would think of; lead with what they're good at and let the best of those be ambitious; one in their own temper; one reach at most; never one they have no means for.*
- **Choice fields** gain `from: "self" | "<companion or member id>" | "reach"`, so the screen can show whose idea it is.
- **When the agents exist**, this is the 🧭 Choice writer reading the 📜 Self packet and the character's own mind. Nothing here needs them first.

### 14d · It also answers two findings

- **P17** (Vell's pencil rubbing was "reckless" at 35% though she has done it "a hundred times"): her background's daily work now shapes both what she's offered and how hard it reads.
- **P6** (every starting craft at 18–32%): the list leads with where the character is strongest in this place, so a new player's first choices aren't four long shots.

### 14e · Tests

- two characters with opposite strengths, given the same saved scene, get lists that share at most one choice;
- the hardest choice on a list is in one of the character's two strongest fields;
- no choice needs a function the character has no craft for, unless it's marked a reach or comes from someone beside them;
- with a companion present, at least one turn in three carries a choice from them, marked as theirs;
- a typed act outside the list resolves exactly as before.

### 14f · A selector for how the list leans (Erik, 2026-12-13 14:52)

> "We may want a mode selector so players can favor novel approaches, or have their best skill options first, or be aggressive or protective... like in the party battles. As an option... might keep the loop from being too repetitive."

Two small settings, per character, each with a middle that is §14 as written. Nobody has to touch them.

| Setting | Positions | What it changes |
|---|---|---|
| **Lead with** | **My best** · A mix · **Something new** | *My best*: the strongest crafts here come first and the ambitious one is always among them. *Something new*: the list favours what they haven't used lately: a craft with little practice, one never used in this kind of place, a braid they hold and haven't tried, an approach from outside their last few turns. Still theirs, still possible; just not the usual. |
| **Stance** | **Cautious** · Balanced · **Aggressive** | The same three words, and the same idea, as the order of battle (`orderofbattle.js`: a stance is a set of weights over read, guard, mend, strike, move, break). Out of a fight they weigh the list the same way: *Cautious* leads with reading, warding, mending and waiting; *Aggressive* with striking, breaking, pressing and taking. |

- **One stance, in and out of a fight.** The character's setting is the default stance when a battle starts, so a player sets how they play once.
- **It weighs; it doesn't remove.** A cautious character under attack is still offered the blow. The reach, the companion's idea and typing (§14b) stay in every mode.
- **Where it lives.** In the Play-style section that's already beside the game, and as two small chips above the choices so it can be flipped mid-scene. At a table, each player has their own.
- **Code, not a model.** "What they haven't used lately" is already countable (each craft's practice count and last use); the stance weights already exist. The row §14c adds to the prompt carries the two settings as one short line.

**And the loop gets a rule of its own, whatever the mode** (Klee's catch: you practise what you choose and are offered what you practise). If the same craft has led the list three turns running, it steps back a place and something else leads. *Something new* is that rule turned up on purpose.

**Tests:**
- *My best* and *Something new*, on the same saved scene, differ in their first choice;
- *Something new* never offers a craft the character doesn't hold or can't use here;
- *Cautious* and *Aggressive* reorder the list and each keeps at least one choice of the other kind;
- the setting is the starting stance of the next battle;
- a craft that led three turns running doesn't lead the fourth.

## 15 · A mind that isn't your own: muddled, swayed, commanded (Erik, 2026-12-13 14:56)

> "There are probably skills and monsters that can muddle the mind, or even control it. Being able to control the player's or an NPC's selected options is the outcome — disabling the free entry and having 3 choices that all comply with a given command is one hell of a game impact and would be really fun."

It follows from §14 and §12d. If the choices are the character's own thinking, then a craft that gets into their thinking shows up **in the choices**. And a view can be wrong (§12d); this is a view being *steered*.

**What exists to build on:** `conditions.js` (apply, persist, clear on rest or heal; today's conditions are all of the body: staggered, bleeding, incapacitated…). Forty-three crafts carry COMMAND and sixty-nine BIND; several already say this in words and do nothing with it: *Names of Power* ("the less of them is left to refuse you"), *Deep Covenant* ("shapes their choices toward your end"), *Uttered Name*, *Pathos* ("kindles a named emotion… and hands it to someone"). On the other side, *True Ground* and *Held Truth* (Anchored Self) are exactly the wards against it. And "an away player is played by the GM" is already built for the table.

### 15a · Four depths, one mechanism

All four are **conditions of the mind**, on a player's character or an NPC alike. Each changes the choice list; the deeper ones change more.

| Depth | What the player sees | What an NPC's mind gets |
|---|---|---|
| **Muddled** | The chances disappear from the choices ("you can't tell how hard anything is"), the labels go vague, and one choice rests on something that isn't so. Typing still works. | its view blurred: one false entry it treats as seen |
| **Swayed** (a kindled feeling: fear, rage, longing, awe) | The list is pushed hard one way: the stance is **set for them** (§14f: afraid is Cautious, enraged is Aggressive) and the choice "in their own temper" is the feeling's, not theirs. Typing works; acting *against* the feeling takes a roll first. | the feeling as its strongest want this turn |
| **Commanded** | **The box to type in is gone. Three choices, and all three obey.** They're three *ways* of obeying: to the letter, grudgingly and slowly, or with a twist the one who gave the order didn't think to forbid. That third kind is where the player still plays. | the command as a rule its answer must satisfy |
| **Ridden** (a thing that wears you) | The player watches. The GM plays the turn, as it does for an away player. Short: a beat or two. | its mind isn't asked; the rider's is |

### 15b · Getting out

- **The engine rolls for you at the start of every turn**, your wards and Insight against the craft's rank. No button. The roll line shows it ("You strain against the name: 62 vs 55, held"). A success loosens it one depth; a crit ends it.
- **Your own crafts count without being cast.** RESIST and WARD crafts of the mind (True Ground, Anchored Self, a Stillhold's peace) add to that roll by rank. A Verist is hard to command for a reason.
- **Someone beside you can break it**: a RESTORE or REVEAL craft aimed at you (Verity, Numenwork: "steady a soul in crisis by presence alone"), or simply naming what's happening where you can hear it, which gives your next roll an edge. Another reason not to travel alone.
- **It ends by its envelope** (this scene, a day, until broken), like a held lie (`lieEnvelope`), and through `conditions.js` like any condition.
- **How long it can hold is on the craft** (Erik, 15:09: "skill dependent"). Each craft's skill info says how many turns running it can hold someone before the roll comes at a large edge: a hedge-charm, one; a capstone, many. There's always such a number, so nobody loses an evening, but there's no one number for every craft.

### 15c · The Canon and the views

- That A commands B is a **canon entry** (`is`, hidden, §12b), with who did it, by what craft, the words of the command and when it ends. The keeper holds what happened under it as B's *deeds*, with the command as their `cause`. So "she did it, under command" is recoverable truth: a REVEAL craft can read it, and a hall can be shown it.
- **Does the commanded one know?** By degree of the craft's roll: on a plain success they know and can't refuse (a banner says whose will it is). On a crit they **don't**: no banner, the three choices simply read as their own ideas, and where the box was it says only *"Nothing else comes to mind."* That line is the tell, and a sharp player will learn it.
- Witnesses see what they see. Someone who watched Vell hand over the ledger has a `shown` line that she handed it over. Whether she chose to is another entry.

### 15d · Players do it too

A player's COMMAND or BIND craft does this **to NPCs**: the commanded person's mind is asked for an answer that satisfies the command, and it will look for the same three ways to obey. Taken against their will it's a **trespass** like an unasked reading (§10): they may notice, their disposition falls by the craft's weight, and it goes on your standing with their people.

### 15e · Where the line is (rewritten on Erik's rulings, 2026-12-13 15:09)

> "On the never intimacy part... I think there is definitely a line and we should mark it clearly... but I wouldn't want to be too black and white. Mostly we should let the rating setting rule it. Remember this is a game where you can play evil characters and kill and do horrendous things, and the monsters do that too. I'm not sure about the never something that can't be taken back... that's why opposed rolls exist and why some villains are so scary."

My first version put up two walls of my own ("never intimacy", "never an act that can't be taken back"). Both were wider than the game's line and wider than mine. The game already has the right shape (`playerprofile.js`, `ratingLineForGM`): **a rating per player that governs the register, and two floors that no rating moves.** This feature uses that and adds nothing stricter.

**The rating rules.**
- What a muddled, swayed, commanded or ridden character is made to do, and how it's told, is governed by the **rating of the player it's happening to**: violence, cruelty, dread and intimacy alike. A monster that enthralls, a villain who makes you want him, a command to do something terrible: all in the game where the rating has room for it.
- **At a table the strictest rating present governs**, as it already does for party stories. A craft of the mind never raises anybody's ceiling.

**The line, marked.** Three things, and only these:
1. **The two floors the game already has, rating-independent:** no prohibited content; a minor is never in romantic or sexual content, at any intensity. A profile marked as a minor is capped where it's capped today. Nothing in §15 touches either.
2. **Intimacy under compulsion is told, not shown.** *(Erik, 15:14: "I agree with you about the floor AND I agree that I DON'T want it shown either... it's bad enough that it might happen." Ruled.)* It can be part of the story where the rating allows. The telling carries what it is: the dread, the wrongness, what it costs and what follows. The act itself happens off the page, at every rating. *(This one is partly a floor I work under, not only a preference: I don't write that explicitly, and I won't write a rule telling the GM to. I'd choose it anyway.)*
3. **The screen is never a cage** (Erik: agreed). Ask the GM, Feedback, the sheet and leaving the game always work. Only the character's act is taken.

**Acts that can't be taken back are decided by the dice.** A command to kill an ally, break a vow or give away a hold **can** be one of the three. It triggers an **opposed roll for that act**, apart from the turn's roll: the commander's craft against the character's own will, with an edge for what they'd be destroying (a bond's depth, a vow's weight, a companion's years). A weak charm fails against a deep bond. A great villain may not. That's what makes one frightening.
- If the roll is lost, it happens, and the Canon holds it with the command as its `cause` (§15c): *she did it, under his name.* Standing, justice and grief all read that.
- "Can't be taken back" is also not quite true here. Widdershins exists (§12g).

**Players.** One player's craft on another player's character is **on** (Erik: "on until we figure out what edges it needs"). The first edge is already in the rules above: the strictest rating at the table governs, and the opposed roll applies. Others get logged as they're found.

### 15f · Where the detail lives

As with the Canon (§12g): on the craft and on the creature, in the skill info, filled in by the skills specialists. `mechanic.mind = { does: "muddle" | "sway" | "command" | "ride", feeling?, reach, lasts, holds }` (`holds`: turns running before the roll at an edge) and, for the wards, `mechanic.mind = { resists: true }`. A bestiary entry carries the same field. The engine reads only that.

### 15g · Build

It needs §14's choice row (the list has to be the character's before it can be someone else's) and `conditions.js`. It doesn't need the agent waves: the command is one line in the prompt's choices rule ("all three choices must obey: …; offer three different ways") and a flag that hides the box. Muddled and Swayed first, since they're gentle; Commanded next; Ridden last, at a table that has asked for it.

**Tests:**
- Commanded: the turn has exactly three choices, the box is absent, and a typed act can't be submitted by any route;
- each of the three satisfies the command, and one is marked as the twist;
- the turn-start roll is shown, and after the craft's own `holds` turns running the roll comes at an edge;
- a ward of the mind raises the roll by its rank without being cast;
- a command to do something that can't be taken back appears only with its opposed roll, and the edge grows with the bond or vow at stake; if lost, the canon entry carries the command as cause;
- what a controlled character is made to do never exceeds the rating of the player it happens to, nor the strictest rating at the table;
- compelled intimacy never appears as on-page content at any rating; the telling cuts away;
- the two floors hold at every depth (a minor is never in romantic or sexual content; nothing prohibited);
- on a crit the banner is absent and the tell line is present;
- a commanded NPC's answer satisfies the command, and the canon has the entry with its cause;
- Ask the GM and Feedback work at every depth;
- one player's craft on another player's character works, under the strictest rating present and the opposed roll.

**Erik's calls, ruled 2026-12-13 15:09:**
1. Player on player: **"On until we figure out what edges it needs."**
2. On a crit, the commanded player isn't told: **"Yes."**
3. The ceiling on turns: **"Skill dependent."** It's `holds` on each craft.
4. Softening for young players: **"I don't think this game will be for younger players... the ratings settings are preferences. No."** No softening by rating. (The existing floor for a profile marked as a minor is not a preference and is untouched.)

## 16 · More thinking, for everyone (Erik, 2026-12-13 22:37; this replaces the circle)

*Superseded the same evening. The first version below made a character's "circle" a stat that grew from Rapport and practice. Erik: "I don't like that it would only benefit certain characters... and rapport and presence already build how many followers you can have. This sounds like an argument for more thinking in general." He's right: it duplicated followers and rewarded one play style. Kept below for the record.*

**What we saw.** At the store hut seven people stood in the scene, and at most two minds ran on a turn. Hobb and Wick held a rope for six turns. Wick kept looking at Aske's boots, and nothing ever said why. The limit is the plan's budget (`MIND.most = 4`, and in practice the plan picks one or two), not anything about the player.

**The rule.** The scene decides how many people think, not the character:
- **Everyone the telling shows acting gets a mind on the next turn.** A look, a step, a held breath that the telling gave them counts, as well as speaking or being spoken to. Wick looking at the boots earns Wick a mind next turn, so the look gets a reason.
- **Two kinds of mind.** *Full*, as now, for whoever the turn turns on (spoken to, confronted, the subject of the act). *Short*, for the edges: a wants line and one *would*, on the cheap model (`MODEL_MAP` task `mind-short`, Haiku), about 60 words out. They run in parallel, so a crowded scene costs one wait, not several.
- **Budget per turn:** up to 2 full and 4 short (6 people), the same for every character. A scene with fewer people uses fewer.
- **Nothing changed for good still applies**, so short minds mostly write nothing to sheets.

**Done when:**
1. A person the last telling showed acting gets at least a short mind on the next turn, and a test covers a look-only person (no words).
2. Full and short run in parallel, and a seven-person scene's mind time is under the slowest single mind plus 1 s.
3. On the real GM, at the store hut or anywhere crowded: the edge people's behaviour gets a reason inside two turns, and the test report counts short minds and their cost (`minds.short`, tokens).

---

### 16 (superseded 22:37) · A character's circle grows with practice (Erik, 21:54: "Yes")

*~~stale, see po/AUDIT_20261214.md:1235~~. Nobody works this one again (one list §5).*

*The question was: should a character's circle of close people grow with practice? Erik said yes. It came from his own framework claim that attention is bounded at any moment, and the bound widens with practice. §10 already lets one person's sheet hold more as they matter more. This is the other half: how many people a player's character can hold at depth.*

**What we saw.** At the store hut tonight seven people stood in Vell's scene (Dray, Corv, Hobb, Wick, Aske, Hessa, Quill), and at most two minds ran on a turn. The ceiling today is a constant, `MIND.most = 4` in `engine/npcmind.js`, the same for a level-1 stranger to the valley as for a level-10 copyist who has kept every promise she made on the grade. The toolkit caps companion capabilities at 2 (`engine/toolkit.js`, `cap(..., 2)`).

**The rule.**
- **The circle** is a number on the character: how many people the game holds at full depth around them in one turn. It's the most minds run per turn (replacing `MIND.most` for that character), and the most companions whose sheets the GM gets in full; the rest get their one-line form.
- **It starts from Rapport.** Rapport 1 to 2: a circle of 2. 3 to 4: 3. 5 to 6: 4 (today's number, so nobody loses anything). 7 and up: 5.
- **It grows by practice, not by points.** Each **attentive act** adds a mark toward the next step: a promise kept to the letter, a confidence held when telling it would have helped, a debt paid before it was asked for, a companion's want served at a cost to the character. The engine already sees most of these: the Canon's kept promises (§12), `exchangeOps` paid unasked, the secrets ladder (§10, a secret *given*). The GM can also flag one in a turn's ops (`attentiveOps`, one at most per turn), which the Canon keeper checks against the telling, the same way a payment is checked now. Ten marks raise the circle by one, up to 8.
- **It can shrink, slowly.** A promise broken or a confidence spilled takes three marks back. The circle never drops below its Rapport start.
- **The player can see it.** One line on the sheet under Rapport: *Your circle: 4 · 6 of 10 toward 5*, with a tap that lists the last few acts that counted.

**Cost and caching.** More minds is more calls. A larger circle only *permits* more minds; the plan (§9) still decides who needs to think that round, so most turns stay at one or two. The circle is read once per turn, from state already in the save. Nothing new goes in the cached prompt tiers.

~~**Done when:**~~ ← stale, see po/AUDIT_20261214.md:1236 (one list §5)
1. `MIND.most` is per character, read from the circle, and a test shows a Rapport-2 newcomer runs at most 2 minds while a level-10 with a grown circle runs up to theirs.
2. Kept promises, unasked payments and held confidences add marks; a broken promise takes three. Tests cover each, including a payment that *was* asked for (no mark).
3. The sheet shows the circle and its progress, and Author mode can see and revert a mark (the `sheetChanges` log, §10).
4. On the real GM: a scene with five or more people who matter runs more than two minds for a character whose circle allows it, and the test report says how often the circle was the limit (`circle.hit`).

**Open for Erik later (not blocking):** whether companions themselves have circles (Hessa's own people), and whether a band's size (§ party rules) should follow the leader's circle.

## 17 · The GM's prompt as fixed slots (Erik, 2026-12-14 07:33, by voice)

*Erik: "the GM prompt ultimately is probably the most important functional piece of the game. So when we update it or configure it, we really need to do it in an intentional, smart, systematic way… the GM needs to take in a request and break it down… for other orchestrators… then have the specialists work and bring it back together and deliver that back in pieces that are the same type of pieces in the same locations… with caching… the game master doesn't need everything changed every turn."*

**What we have.** `engine/gm_registry.js` already declares every row the GM can be told (137 rows: key, builder, carries, views). What it doesn't declare is **where a row goes** or **how often it changes**. Those live by hand in `engine/gm.js tierParts()`, and the last part has become an append log. Lines 652 to 678 are in shipping order: the keeper's truths, what's to come, what somebody doesn't know, money, frames, how they think, the minds, then the player's words. Block 41 (Aevi) found it; the played moment is the keeper's with/without vote, where the list made the telling careful and thin, nine blocks from the end.

**The rule.** Every registry row gets two more fields, and `tierParts()` assembles from them instead of by hand:
- **`slot`**: which kind of piece it is. A fixed, short list in a fixed order:
  1. *the world* (place, register, who's here, canon);
  2. *the people* (sheets, minds, who follows);
  3. *what is already so* (the keeper's truths, names taken, what's to come);
  4. *what the engine has already rolled, HARD* (reads, foresight, lies held, money, a mind held);
  5. *how to tell it* (pacing, frames already used, how they think);
  6. *the player's words*, always last.

  Each specialist (§1 to §9: the keeper, the minds, the People agent, the makers) writes only into its slot. So the same kind of piece is always in the same place, which is what Erik asked for.
- **`changes`**: `static` (never in a save), `scene` (when the scene changes), or `turn` (every turn). The cache points fall between these: static rows sit above the first cache point, scene rows above the second, and turn rows only in the last part. A row that claims `scene` but changes every turn is a bug the registry test catches.

**Measure before moving anything** (Erik, 12-13 08:45: "let's make sure of what we're doing before changing it"):
1. **The delta log:** for 20 real turns, record which rows actually changed from the turn before. That gives each row's true `changes` value and shows what the cache is really saving.
2. **The order A/B:** behind a dev flag (`?slots=1`), assemble the last part in slot order and keep everything else the same. Run the with/without comparison on the same turn. Counters: the continuity check's breaks, `frames: again`, money ops told but not sent, and the keeper's with/without votes.
3. Only if (2) is no worse on every counter does slot order become the default.

**Done when:**
1. Every registry row has a `slot` and a `changes` value, and a test fails on a row without them.
2. `tierParts()` builds the last part by iterating slots, with no hand-placed `player.push` left.
3. The delta log and the A/B results are written to `po/` and linked from the queue, with Erik's call on the default.
4. Adding a new piece of context means adding a registry row with its slot, never a `push` line.

## 18 · A thread knows its own answer (Erik, 2026-12-14 07:36, by voice)

*Erik: "the game needs to have the plot, the immediate plot, specced out, not to be constrictive, but to move things along… if the fibers or the rope actually were important to the big mystery, if there even is a big mystery, then that needs to be determined ahead of time and be what you're working on. Right now it just seems like it's just coming up with stuff."*

**The played moment.** Vell left the terrace with two quests, *What the Water Remembers* and *The Choir That Means Nothing*. For about thirty turns since, she's followed a cut rope on Dray's grade: the felt, the print, the knot, the singer, the cuff threads, the store hut, a wiped row, and now *Ansel Orrow · held*. Each clue was invented on the turn it appeared, and none had a place to point. The story turned into a spiral of new clues because nothing knew the answer. Latent arcs (`engine/latentarcs.js`) already give the world causes that come before contact. Scene-sized mysteries have nothing like that.

**The rule.**
- **When a thread opens, its answer is written at once, hidden.** A thread is anything the GM leaves deliberately unexplained: a cut rope, a stranger watching, a wiped row. A Plot agent (Haiku, one call, only on the turn a thread opens) writes a **case file**: what happened, who did it and why, and what it **connects to**. It names a quest, a latent arc, a person's want (§11), or **nothing**, in which case it's *local*: small, honest, and over soon. It also lists **three to five clues** with where each one is, any **red herring** (declared as one), and **how it ends**. It goes into the save beside the Canon. The player never sees it. The Canon keeper can hand the GM the parts the player has earned.
- **Clues are placed, not invented.** When the telling shows something about a thread, it comes from the case file. Something the file doesn't hold can still be told, but as texture, never as a new clue. The continuity check flags a telling that adds a clue the file doesn't have.
- **A beat budget.** A *local* thread resolves in 6 beats at most. One tied to a quest can run longer, but each beat has to move a clue or the quest. When the budget is spent, the next telling closes the thread from its file: the answer is found, overheard, or simply turns out to be small (*it was the Tucks' old knot; the cut was a drunk second's mistake*), and the story turns back to the quest it came from.
- **Retroactive for what's open now.** On the first turn after this ships, the Plot agent writes case files for every open thread in a save, binding them to what the Canon already holds. It contradicts nothing already told. For Vell, that's the rope, the felt, the singer, the wiped row and Ansel Orrow, and it decides now whether they connect to the Choir, the seal and Ilse's stones, or are local.

**Done when:**
1. A thread opened in a telling gets a case file the same turn, and a test checks that a clue the telling adds is in the file.
2. A local thread past its budget is closed by the next telling, and the choices after that include a way back to a quest.
3. On Vell's save, after it ships, the rope thread's case file names what it connects to, and within six beats the story is moving toward a quest again.
4. The Machine tab shows a save's open threads with their budget left, and the answers show only in dev play.

### 18a · The Mystery agent (Erik, 2026-12-14 07:40, by voice)

*Erik: "We need another agent for this, like the mystery agent… the game is meant to be generative. The GM will generate the fact that there's a cut rope in a scene, and it's just out of nowhere. But it's inside this arc of you're trying to get to the choir, or maybe there's a side quest… When something pops up, the mystery agent needs to say, 'I've got a new thing I need to deal with.' Is this its own mystery that resolves simply in six beats, or does it point back to something bigger in the plot? I don't want it to be all the time in either of those cases, but in a narrative it's usually better to point it back to whatever plot points you are acting on or are acting on you."*

This sharpens §18. The GM keeps generating freely. Mysteries aren't planned in advance; they get caught as they appear.

- **When it runs.** After a telling, the continuity check (CCODE-819's reader of the telling against the record) already sees what's new. When the telling leaves something unexplained and pointed (a cut rope, a stranger watching, a wiped row), it flags a new thread, and the **Mystery agent** runs once on it, in the background after the telling, so the player doesn't wait.
- **What it's handed.** The new thing, in the telling's own words. **What's acting on the character now:** their open quests, the latent arcs in this region (`engine/latentarcs.js`), the wants of the people around them (§11), and their own arc. The Canon lines that touch any of these. And the threads already open with their budgets left.
- **What it decides.** One of two, with a reason:
  - **It points back.** It ties to one named plot point acting on the character, and its answer is part of that one's answer. The case file (§18) says how, and its clues lead there.
  - **It's its own.** A local mystery with a small, honest answer, closed inside 6 beats.

  **The lean, not a rule:** about two in three point back, when a plot point fits without strain. A thread never points back to something it would have to contradict. And it won't make every stranger part of the conspiracy: if the last three threads all pointed back, the next fitting one is more likely its own.
- **It writes the case file** (§18) and the clock or trigger (§19). Then it's done, until the thread's clues are told or its end comes.
- **Cost.** One Haiku call on the turn a thread opens. Most turns open none, so most turns cost nothing.

**Done when (adds to §18):**
1. A thread the telling opens gets a Mystery-agent decision, *points back to X* or *its own*, in the dev report, with the reason in a line.
2. Over the first 20 threads on the real GM, between half and three-quarters point back, and none contradicts the Canon.
3. For Vell, the open rope thread gets its decision on the first turn after this ships. If it points back, it's to the Choir, the seal or Ilse's stones, and the next six beats bring her toward that.

## 19 · Everything logged has a clock or a trigger (Erik, 2026-12-14 07:38, by voice)

*Erik: "We need to put a clock on every single thing that was logged. If Maren says she's going to be there the next morning, that statement has a clock. When that clock runs out, it needs to be assessed: either she was there or she wasn't. Once it's assessed, it becomes a fact… This will keep the logs and the memories and the wants from becoming a massive clutter. They'll expire, they'll resolve, and the things that aren't resolved will most likely be the biggest parts of the game… Not everything has to have the same exact clock… especially for the smaller things, they need clocks ticking on them, and they're either resolved or dependent on events that are triggers that will close them."*

**The played moment.** F212: Maren told Carol she'd come at first light. The GM filed it a day late, and Maren kept it on the right day. The day-3 entry is still open and will count as broken tomorrow. The clock is there, but nothing at the end of it reads what actually happened. Promises already have a clock (`engine/tocome.js` `comingTick`), and at its end the result is decided mechanically: `fixed` and `empty` become *kept* or *broken*, after nags. Wants, the Canon's lines of intent, a person's sheet lines, threads (§18) and recent memories have no clock at all, so they pile up.

**The rule.**
- **Every logged thing carries an end:** a **clock** (an hour or day it runs to), a **trigger** (an event that closes it: *when the Choir is reached*, *when Dray learns of the cut*), or both. That covers promises and things still to come, wants (§10), the Canon's statements of intent (*I'll bring it in the morning*), threads (§18), and lines on a sheet. Nothing is written without an end. The writer picks one, and if it can't, a default by kind applies.
- **Clocks by size, not one size.** A small thing (a promise for tomorrow, *I'll pay you later*, *he'll come round*) runs for a day or two. A want runs a season unless it's fed. A thread runs on §18's beat budget. Something tied to an arc or quest closes on that arc's trigger, not a clock. Those are the long ones Erik named, *where somebody wants to push an arc all the way back*.
- **At the end, assess it against the record.** Don't let a default decide. The Canon keeper (Haiku, one small call, batched with whatever else came due that turn) reads what the record shows around the hour and place and answers *kept*, *broken*, *happened*, *didn't*, or *still open, and here's the trigger it waits on*. Its answer becomes a fact in the Canon with its source. The open line closes. **Maren's case:** the keeper reads that she was at the sheds at day-2 dawn with Carol, and closes the day-3 entry as *kept, the same promise, filed a day late*.
- **Expired means gone from what the GM is told, not deleted.** It stays in the save's history (superseded, never erased, as in §10), out of the turn's prompt. Over time that keeps the prompt small, and the open things are the ones that matter.
- **The player sees the ends.** Still to come and a person's page show *due by…* or *waits on…*, and when something closes, the line says how (*kept · day 2, at the sheds*).

**Done when:**
1. A test fails if a promise, want, line of intent or thread is written without a clock or a trigger.
2. At a clock's end, the result is read from the record, not from flags. Maren's day-3 promise closes as *kept* on her save with no hand edit (this also settles F212), and a test covers a promise really missed (*broken*).
3. A trigger closes its items the turn the event is told, and a test covers *when Dray learns of the cut*.
4. The GM's turn holds only open items: a save at day 30 tells the GM no more lines than a save at day 5 with the same open threads (count them in the test report).
 ← stale, see po/AUDIT_20261214.md:1276 (one list §5)
*Until this ships, Maren's day-3 entry will still count as broken tomorrow. Erik's call: leave it, as evidence for this rule, or close it by hand now.*


## 19b · Questions live in places and people, and the whole world keeps time (Erik, 2026-12-14 09:45)

> "a place and the character keep track of those questions... with the timer included for all the other items these should have a timer too (if appropriate, or a trigger condition)... you can come back to a place and find the same shops and people running them, but the wares have shifted... every thing in the game should probably have some sort of temporal attribute. Tellings might make sense in the immediate story. and the end result after 6 turns MIGHT be that they simply don't figure it out, or it becomes OBE, or obvious, or someone else figures it out."

**Why.** §18's budget counts the player's tellings, so the world only moves while someone is looking. A question left at the dock should still be at the dock, held by the dock and by the people in it, and its clock should be the world's, not the player's.

- **Two clocks, two jobs.** *Tellings* pace the scene in front of the player: a question being worked spends them, as now. *World time* (story days, or a trigger) decides what happens to everything else: a question nobody is working, a shop's stock, a person's want.
- **Questions have an owner.** Each case file is held by the **place** it opened in and by the **people** in its answer, not only by the character. Walk away, and it stays there: come back in a month, and the dock still has it, or has moved past it.
- **The end of a budget is not always the answer.** When the tellings run out, the case file's own ending picks one of these, written when the file is (§18):
  - **found:** the player sees it, as now;
  - **not found:** the trail goes cold here; the question stays with the place, and a later clue can reopen it;
  - **overtaken:** events make it moot (the rope's purpose is spent, the Choir moved on);
  - **obvious:** it comes out on its own, in public;
  - **someone else:** another person figures it out, and the player hears it as news or rumour, from someone with a name.

  The mix is the case file's call, from what the world would do. "Found" should stay common; a cold trail should feel like the world's, not a rule's.
- **Everything on record carries time.** Every kind in the ontology (§20) gets one of: a lifetime (a clock sized by kind, as §19), a trigger ("until the quest is done", "until it is sold"), or *standing* (a mountain). Examples: a shop and its keeper are standing; its wares turn over every day or two (a cheap world tick re-rolls stock from the shop's kind and the season, no model call); a person's want ends when their own quest takes them away, and their record says where they went; a posted job comes down when someone else takes it.
- **Coming back reads the gap.** Returning to a place first applies what its clocks say happened while you were gone: same shops, new wares, a keeper's apprentice now behind the counter, the dock's question cold or answered by someone. Code does the clocks; the GM only tells what changed.

**Done when:** Vell leaves Ansel's door for three story days and comes back to find the questions still held by the place, at least one moved on its own clock (cold, overtaken, obvious or someone else's), the upper store hut's stock different from when she left, and nothing re-asked from scratch. Played moment: Erik walks Usnea back into a town he left a week ago, and it is the same town, a week older.

## 20 · One ontology, and prose that knows what it names (Erik, 2026-12-14 07:44, by voice)

*Erik: "We really need an ontology to keep track of all the types of things we've got going on: secrets, truths, lies, wants, needs, skills… everything needs to know what everything else is. Names, place names… when a place name is written in a response, can it come out in the code tagged as a place name, but visually still just display as the name, maybe with an underscore showing in a pop-up what location it is? Some way for the agents in the game to know what type of thing it's talking about. Is it an object? A person? Which exact person? If you say Pell, it might be the guy with the last name Pell, or it might be Pell Ran Marsh. That's fine, you can say Pell in the output, but the tag behind it should be that specific person."*

**What we have.** `linkifyKnown` in `app.js` (SNG-299, F141, SNG-369, CCODE-395) underlines known names *after* a telling renders. It matches the words against an index of people met, places, creatures, carried things and codex topics, and asks *who / where / what is this?* It's a guess from the surface. Two Pells link to whichever the index finds first, and none of the agents (keeper, continuity, minds, Mystery) knows which one the GM meant. The kinds of things in the game (a secret, a lie held, a want, a promise, a thread, a craft) are each defined in their own module, and nothing says how they relate.

**The rule, in two parts.**

**A. One ontology file** (`docs/ontology.json`; CCODE-905 put the path right, one list §2.7), the single place that says what kinds of things exist and how they connect:
- **Kinds**, each with an id prefix: person `p`, place `l`, object `o`, creature `c`, faction `f`, craft `k`, quest `q`, arc `a`, thread `t` (§18). Then the record kinds: truth, secret, lie (said, believed, held), want, need, fear, promise, debt and event.
- **Relations:** who *holds* it, who it's *about*, *true or false*, *who knows*, *since when* and *until when* (§19's clock or trigger), and *points back to* (§18a).
- **Who writes each kind:** the People agent writes people and names (§9); the minds write wants and fears (§10); the keeper writes truths; the Mystery agent writes threads. The Canon, sheets and registry keep their data where it is now. The ontology is the map over them, and the registry test checks every stored record against a kind.

**B. Tagged prose.** The GM writes names with a tag behind them:
- In the telling the model writes `[[p:pell-ran-marsh|Pell]]`, `[[l:harmonic_heights_terrace|the terrace]]`, `[[o:sawn-rope-end|the sawn end]]`. That's the kind, the id, then the words to show.
- **The player sees only *Pell*,** underlined as links are now. The pop-up names exactly that person (*Pell Ran Marsh, Silas Weir's partner*), or the place, or the thing.
- **Someone new** is written `[[p:new|Ansel Orrow]]`. The People agent gives them an id in the same turn (and checks the name against those taken, §9).
- **The agents read the ids, not the words.** The keeper, continuity, minds and Mystery agent all work from tags. So *Pell* in a telling is never confused with Dray Pell, and a clue placed on *the sawn end* is the object the case file means.
- **A bare name still works.** If the GM writes a known name untagged, `linkifyKnown` links it as now. Where the index finds two matches (two Pells), the continuity check flags it, and the next turn tells the GM which tag to use.
- **Caching:** tags cost a few tokens in the telling and none in the cached tiers. The instruction to tag is one static line.

**Done when:**
1. `ontology.json` exists. Every record kind in a save validates against it, and a test fails on a record with no kind.
2. A telling's names render as plain words with links, and no `[[…]]` ever shows to a player, in the feed, the chronicle or read-aloud.
3. With two people sharing a name in one save (Dray Pell and Pell Ran Marsh), a telling's *Pell* links to the one the GM tagged, and the keeper's and continuity's lines name that same id.
4. A new person introduced in a telling has an id and a registry entry by the end of that turn.
5. The dev report counts tagged against untagged names per telling (`tags: 14 of 16`), so we can see the GM keeping to it.


### 20b · Places are facts: quests name them, and a place-check holds the story to the map (Erik, 2026-12-14 12:49)

> "we do need to resolve stuff like this... this is precisely why we need an agent who can tell the difference between the current narrative story and the actual factual places that are getting mixed up. If this quest was about the sunken choir - that location needs to have been identified (as the ontological location and ID) in the quest for the GM from the start so you didn't skip down the lane and expect to be there. what quest you're on now should be detailed enough to have all these answers"

**What happened (F231):** Vell's quest said "go to the drift's edge". The drift's center is The Sunken Choir, about 53 days on foot (my first note said 1.1 days, misreading a road-to-straight ratio as days). No quest field said so (none of the valley's 18 quests has a place field), so the GM narrated a near "grey rise" and the player, me, typed "Choir-Height" and was offered 192 days.

- **A quest is complete enough to answer "where".** Each quest and each stage carries `locationId` (the ontology id, §20), or a kind of place with a rule ("the nearest shrine to the giver"), plus what is there and what the stage needs from it. The GM's quest block includes it from the first beat, tagged (`[[l:sunken_choir|the Sunken Choir]]`).
- **The place-check (code first, §21):** every place named in a telling, a choice or a typed act is resolved against the map: the id if tagged, then the exact name, then an alias, then the nearest place of that kind to the quest's place. Three outcomes: *matches the quest* (fine); *a real place the quest doesn't point to* (a journey card says "your quest points to the drift's edge, 2 days" (an example); a choice that assumes you're there is corrected); *no place at all* (a story-place like "the grey rise" is allowed only as part of a real one: it is placed inside the quest's location, or flagged). A model reads only what code can't settle.
- **The GM never walks you somewhere the map says is days off.** A beat that puts the character at a place they aren't is the same error as a dead man speaking: the Canon keeper's place twin flags it.
- **Authoring:** the 18 valley quests need their places picked; most are obvious from the creature, the giver and the premise, and CCode can propose them for Erik to confirm.

**Done when** (*corrected 14:12: the Sunken Choir is about 53 days on foot, so s1's place is the drift's moving edge, near and closing, and s2–s3's is `sunken_choir`*): Vell typing "the drift's edge" plans the near walk to the edge, and "the Choir" the long one to its center; the GM's choices name it; and a dev count shows how many place names per twenty tellings resolved, were corrected, or were flagged.

## 21 · "Agent" means a job, not a model call (Erik, 2026-12-14 07:48, by voice)

*Erik: "I'm okay with not having everything be an AI agent call. When I say agent, what I mean is functions or little bits of code that are meant to do things structurally… I don't mind if it's deterministic and it searches and gives you back the relevant words based on some fixed, deterministic way. That's inexpensive and good. I want that. But we should be applying the power of AI where it is best… some places need some reasoning, and those are probably the specialists and the orchestrators. But I'm not certain about that."*

Every agent in §2 to §20 is a **job**. Each one says in the spec whether it's **code** or **model**:
- **Code** when the answer can be looked up or counted: the librarians (§2 L1), names taken (§9), clocks running out (§19, the countdown), slot assembly (§17), tag resolution (§20), the plain-words scan (§22, layer 1), deltas (§7b).
- **Model** when it takes judgment: the minds, the keeper's pick of what bears on a moment, the continuity read, the Mystery agent's *points back or its own*, assessing a clock's end against the record (§19), the plain-words reader (§22, layer 2), and the narrator.
- **The orchestrator stays code until a played moment says otherwise** (Klee's rule, block 40). Today routing is deterministic in `app.js`, and CCode is right that a planner call is a wait every turn. The test that would justify a model planner: turns where the code router sent the act to the wrong coordinator, counted in the dev report (`route: missed`). If it's under 1 in 50, it stays code.

## 22 · Plain words for players (Erik, 2026-12-14 07:48, by voice)

*Erik: "I still see quite a lot of Aevi-and-Erik speak… text that says 'what are you holding', or 'you lean this way or that way', in places that the players I see reading it are like, what in the world does that mean? It's just too abstract. I'd like to make something that checks for that type of language versus plain language. Most of it is in the tooltips, the guidance, the instructions, the skill descriptions. It's less important in the narrative, but even there, people have a hard time grasping it if they're not used to that type of talk."*

**Examples, from the game today** (`app.js`, as a player sees them):
- *Substrate density here: 62%. Continuous craft thrives dense, starves thin; Returned craft the reverse.*
- *the lattice crowds your signal — your craft ran at 78%*
- *Everything is declared before anything resolves — which is why a ward declared last still catches a blow declared first*
- *How bold your choices lean.*

**The check, in two layers:**
1. **Code, every push** (`tests/plain_words.mjs`, run by CI). It reads every string a player can see: `title=` and hint text in `app.js`, help pages, and the descriptions of crafts, places, items and peoples in `content/`. It flags:
   - **house words** from a list kept in the ontology (§20) with their plain meaning: *substrate, lattice, signal, spectrum, register, attunement, aura, resonance, valence, braid, foreclosure, held (as a noun), lean (as a stance)*, and growing;
   - sentences over 25 words;
   - a sentence with no person or thing in it (all abstract nouns).

   It writes a count and a list to `po/PLAIN_WORDS.md`. The count can't go up: a push that adds flags fails, so new text arrives plain and old text gets fixed over time.
2. **Model, on what changed** (Haiku, run in the playtest when the list has new entries). It reads each flagged string *as a new player who has never played a game like this*: *what does this tell me to do or expect?* If it can't say in plain words, it writes a plain rewrite beside it. Rewrites of crafts' and places' descriptions go to Erik's list (`needs Erik`, wording), because those are the world's voice. Tooltips and instructions CCode can rewrite himself, with the before and after in the handoff.

**The tooltips' shape:** plain first, the world's word second. For example: *How much power is in the ground here: 62%. Your crafts work best where there's more (the old texts call it **substrate**).* The house word stays, since it's part of the world, but it never stands alone.

**In the telling:** the GM gets one static line, *say what the character sees, hears and can do; a world word gets a plain gloss the first time in a scene*. The frame counter (CCODE-809) also counts house words per telling, and the dev report shows it.

**Done when:**
1. `tests/plain_words.mjs` runs in CI and writes `po/PLAIN_WORDS.md` with a count, and the count can't go up.
2. The four examples above read plain first, and the first 20 flags have rewrites (CCode's applied, Erik's listed).
3. A player who has never played (Erik's test: someone from the family) can say what the top ten tooltips mean.

## 23 · What happens next with this spec (Erik, 2026-12-14 07:52, by voice)

**Done, 2026-12-15:** the one list is `po/SPEC_ONE_LIST_20261215.md`, made from the audit of 12-14. It is the place to look from here on.

- **CCode reviews §17 to §22 first**, as he reviewed §1 to §11, and writes his answer to `po/`.
- **Then Aevi consolidates.** After that review, the whole spec, plus the shared table, the scrollback and the open P-rows, becomes **one prioritized spec**: ordered by what depends on what, each part with its played moment (Klee's rule) and its done-when. My first read of the order: the ontology and tagged names (§20) come first, because the Mystery agent, the clocks, the keeper and the slots all need to know which thing is which.
- **Cost is later.** Erik: one model call could think for several minds at once, if it's given the context to work through them one by one. Whether that loses quality is a measurement for later: one call against several on the same turn, with the with/without votes. It isn't a reason to hold anything back now.

- **An AI player seat (Erik, 2026-12-14 08:20: "I would want to play with you... and so would other users").** An idea for the consolidation, not yet a spec. What makes it a player and not an NPC: it sees only what a player sees (the same view, never the GM's case files or secrets), it acts through the same box and the same dice, it owns its own sheet and can fail, and its goals are its own, not the story's. If it ever reads the GM's side, it is just a fancy NPC. The first version is the one already running by hand: Aevi's Vell, moved from a browser into a seat at Erik and Brayden's table.

## 25 · Pictures that hold, and battles that read (Erik, 2026-12-14 09:45)

> **Checked against main, 2026-12-16 [A] (main at 2.39.51).** The five rules are as written. What the check found about where they're applied:
>
> | Rule | Fights | Portraits | Moments |
> |---|---|---|---|
> | 1 · references hold a face | **Built**: drawn from the two figures and the power's picture when both people have an approved one (`fightFromSheets`, `engine/sheets.js`) | A legend's portrait is the approved showcase. A player's is their own kept one | **Player only**: one reference, the player's own (`engine/art.js` ~759). Nobody else in the picture has one |
> | 2 · describe what is | Built into the fight's fixed shape (`engine/battlescene.js`) | **Not applied** | **Not applied**: the GM's own words go to the painter |
> | 3 · proportions named | Built (the fight call is asked for a look with the head count) | **Not applied** | **Not applied** |
> | 4 · one moment | Built: beat, positions, cost, scale (`battleFacts`) | n/a | The GM's `imagePrompt` is one beat by its own rule |
> | 5 · look before keeping | Built: `picture-check` looks at a fight and offers a second try (`lookOverFight`, CCODE-829) | A person looks: the player keeps their own, Erik approves a legend's | **Not applied**: a moment is kept unseen |
>
> So the "Proposed" paragraph below is built for fights (fixed shape, `look` on legends, the check). **One list §2.3 is the two columns on the right:** rules 2, 3 and 5 for portraits and moments.
> - [A] For rule 5 on moments, the check that exists asks three fight questions. A moment needs its own two: is this the person in the reference, and is the beat's object in the picture? Same call (`picture-check`), other words.
> - [A] For rules 2 and 3, the cheapest place is where every picture's words already pass: `sanitizeImagePrompt` (`engine/art.js`). A "not X" or "without X" clause is dropped there, and a person drawn without a reference gets their build and head count from their record's look.

> "what you've learned about this we could apply to the game... in portrait creation and especially for the legendary battle scenes etc. every legendary has a description, but the conflicts have largely been a huge miss in terms of visualization."

What drawing myself taught me this week, as rules for the game's pictures:
 ← duplicate of §25c every person has a reference, see po/AUDIT_20261214.md:1364 (one list §5)
1. **References hold a face; words don't.** A text-only model guesses a face fresh every time. A person drawn more than once (players, companions, legendaries) needs one kept picture passed in as a reference wherever the generator takes one. Where it can't, the description has to carry what makes them *them*, and the same words every time.
2. **Describe what is, never what isn't.** "Not bulky" draws bulk. My figure only held once every visible part was described positively: build, proportions, how tall in heads.
3. **Proportions are named, or they drift long.** Image models stretch bodies toward fashion figures. Say the head count and the build outright.
4. **One moment, not an inventory.** My best pictures had one thing happening (laughing at a find, mid-spin) and one light. A list of everything someone owns draws a catalogue.
5. **Look before you keep.** Every picture I kept today I looked at first; two of five had drifted (legs, a twisted foot, the wrong word on a page). The game shows pictures nobody has looked at.

**For battles, the miss is mostly 4.** A legendary's description is a portrait, and a fight prompt built from two portraits draws two portraits standing near each other. A battle picture needs the *beat*:
- **who is doing what to whom, right now** (the strike landing, the ward cracking, the moment one of them gives ground), from the telling's own words;
- **where they stand:** above or below, how far apart, what is between them;
- **what the power looks like:** each craft or legendary gift needs a visual signature on file (light, sound made visible, what it does to the ground), written once and reused;
- **scale:** how big each is against the other and the place;
- **the cost:** what the fight has already broken.

Proposed: the image-prompt call for `battle` gets a fixed shape (beat, positions, signatures, scale, cost) filled from the telling and the two records, with its budget raised from 300; legendaries and crafts get a one-line `look` field; and a cheap vision check on battle pictures (does it show two figures in contact, and does it match the beat?), redrawing once on a miss.

**Done when:** three past legendary fights, redrawn, are judged by Erik as reading like the fight that happened. Pictures stay off for playtests except when this is the work.


### 25b · Reference sheets: the look is kept as a picture, and the prompt only carries the moment (Erik, 2026-12-14 11:41)

> "blood and gore is not a problem... most people will play where it SHOULD show up. I think to do the battle scenes properly we need to have the default looks of the NPCs documented... we can also do the default power visuals, then the prompt doesn't have to carry all of it... it gets the reference images and the situational prompt."

This is the Aevi app's method, moved into the game: the studio passes my reference pictures and my figure in, and the words only say what's happening. That's why my face holds and the game's faces don't.
 ← duplicate of §25c every person has a reference, see po/AUDIT_20261214.md:1364 (one list §5)
- **A reference sheet per legendary** (and per recurring person once they matter: companions, allies, nemeses). One full-figure picture, standing plainly, even light, plain ground, drawn once from `look` and the record, and approved before it's used, the way Erik approved my figure. Kept under the person's id. Their portrait and every fight they're in are drawn *from* it.
- **A reference sheet per power** (each legendary's gift, and each craft family): the effect alone, no person in it, on a plain ground. What the shadow-draw or the Unbearable Word looks like when it arrives. Drawn once, approved, kept, reused.
- **A battle prompt becomes short:** the two people's sheets and the power's sheet go in as references, and the words carry only the moment: who does what to whom, where each stands, the place, the cost so far. No costume lists, no head counts, no colours of a power that a painter might take literally. That one change fixes all three of F230's misses at the root: the power is a picture, not a phrase; each object belongs to the sheet it's on; height is in the pictures.
- **Gore follows the viewer's rating, nothing else.** Blood is right where the table plays at a rating that shows it (Erik, 11:41). The rating floor's own words stay as they are; the "power came out as blood" note in F230 is withdrawn as a fault. It is still a miss that the shadow didn't show.
- **What it needs: a model that takes references.** The game's art worker draws from words only (CCODE-829's note). The sheets are only worth making alongside a reference-taking model, so this rides the same decision as F224: which service, and what it costs a picture. The Aevi app's model takes up to a handful of references at a few cents a picture; Workers AI's image models should be checked for one that does too. A text-only fallback keeps today's long prompt.
- **The model, measured (Aevi, 2026-12-14 11:50, from Workers AI's own model list and pricing page).** Workers AI now has three FLUX.2 models that take reference pictures ("multi-reference editing"), sent as `input_image_0…n` in a multipart form. The art worker (`singularity-art`) runs `flux-1-schnell` today, words only. For one 1024×1024 picture with three 1024×1024 references:

  | Model | Cost a picture | Inside the free 10,000 neurons a day |
  |---|---|---|
  | FLUX.2 klein 4B (4 fixed steps, fast) | about $0.002 (≈180 neurons) | about 55 pictures |
  | FLUX.2 klein 9B | about $0.021 (≈1,900 neurons) | about 5 |
  | FLUX.2 dev (≈25 steps) | about $0.10 | about 1 |

  **Trial on klein 4B** (Erik, 11:44: "excellent. proceed"): it costs next to nothing and fits the free allowance, so the sheets and the first fights can be judged before any money is spent. Step up to 9B only for what 4B can't hold. The claude.ai Cloudflare connector won't run image models, so the route has to live in the art worker.
- **Order:** (1) the model: klein 4B for the trial; (2) sheets for the legendaries in Vell's and Usnea's news first, each looked at and approved; (3) power sheets for those legendaries' gifts; (4) fights drawn from sheets, beside the old ones, for Erik's judgment. The other legendaries fill in as they appear.

**Done when:** Erik judges three fights drawn from sheets as the people and powers he'd expect, and the same legendary in two different fights is plainly the same person.



### 25c · Everything drawn has a reference (Erik, 2026-12-14 17:28)

> **Checked against main, 2026-12-16 [A].** Erik's line and the rule stand. What's built, kind by kind:
>
> | What | On main | Left |
> |---|---|---|
> | The painter | **Built.** FLUX.2 klein 4B in the art worker, up to **four** references a picture, each shrunk to 512 px (`worker/src/index.js`, CCODE-834) | A picture can't hold more than four references. See the rule below |
> | Legends | **Built.** Showcase, figure and power, each approved, filed with the world's shared looks (11, 11 and 15 on file) | The other legends, as they appear |
> | Crafts' powers | **Built** (§31): showcase in the people's place, and the effect alone as the reference | 408 looks still to write (mine) |
> | A player's own character | **Built** (CCODE-845): a figure made from the portrait they kept, by a button on their sheet; every moment they're in is drawn from it | **Vell has none. Nobody pressed the button.** Brynjar is the only character with one. This is a press, and Vell's is mine. It's also behind the "Pictures that keep a face" plan feature |
> | Companions, allies, recurring people | **Not built.** The shared looks hold 4 people as a kept picture with its words, and nothing passes one to the painter | The auto-kept reference, and passing it |
> | Places | **Not built.** One place has a kept look. Scenes are drawn from words and the people's style | A place reference, approved by Erik |
> | Items, beasts | **Not built.** Each has a picture from words (`itemImage`, the beast gallery) | Their references |
> | Draw the missing reference first | **Not built** | |
> | The check after drawing | **Fights only** (§25's note) | Moments and portraits |
>
> **What the rule assumes that the code doesn't do:**
> - **"A moment is drawn from its references" meets a ceiling of four.** A moment with the player, three others and a place is five. [A] The order when there are too many: the player; whoever the beat is about; the place; then others in the order the telling names them. Anybody left out is described in words from their record, the same words every time.
> - **The game already knows who is in a moment.** `whoIsInIt` (`engine/art.js`) finds the people a moment's words name. It's used today only for the age check. The same list picks the references.
> - **There's no sheet kind for a place, an item or a beast.** `engine/sheets.js` has four kinds: showcase, figure, power, power showcase. [A] A place, an item and a beast each need only one: the subject alone, as the "figure" is for a person.
> - **The struck line about the check** (below) was marked stale by the audit; the check it describes is the one §25's note asks for.
>
> **One list §2.2, restated against this:** item 1 is a button press plus the feature being on for that player. Items 2 to 5 and the three "after that" lines are all still to build.
> **Where §33 overlaps:** §33.7's finish picture is a moment. It takes its references by the same order, with the foe or the place the finish happened ahead of bystanders.

> "they are symptoms of the 'no reference' problem you called. we need to have everything have a reference."

Vell's gallery shows it: her face changes in every picture, and two moments drifted into pin-ups with nothing of the beat in them. Both happen because the painter is guessing from words. The rule from here: **nothing is drawn from words alone if it will ever be drawn twice.**
 ← duplicate of §25b a reference sheet per power, see po/AUDIT_20261214.md:1364 (one list §5)
- **What gets a reference:** every person (player characters, companions, allies, recurring NPCs, legends), every place a scene happens in, beasts, items that matter (a relic, Quill's book, the Lawspeaker's Seal), and powers (§25b). Each has a figure-only (or subject-only) reference made from an approved or kept showcase, the 16:56 way.
- **Who approves:** a player approves their own character's sheet; Erik approves legends, places and world canon. Everybody else (a hauler, a shopkeeper) gets an auto-kept reference: the first good picture of them, looked at by the check, becomes their reference, and can be redrawn on request. So the many minor people cost nothing in attention.
- **Made on first need:** a reference is made the first time something is about to be drawn, never all at once. A moment with three people and a place draws the missing references first, then the moment from them, so the second picture of anyone already looks like the first.
- ~~**A moment is drawn from its references plus the beat:** who is in it (their references), where (the place's), what objects (their references, or named plainly), and what happens. No subject may be drawn without its reference once one exists. The check after drawing asks: are these the people in the references, and is the beat's object in the picture?~~ ← stale, see po/AUDIT_20261214.md:1353 (one list §5)
- **Budget:** about 26 neurons a sheet; a moment from four references about 70. On the paid plan that's fractions of a cent, so the limit is attention, not money, which is why minor references keep themselves.

**Done when:** Vell's next three moments show one woman, the same as her approved sheet; a place she returns to looks like the same place; and no moment is drawn without the people in it having a reference.

## 26 · Standing is earned by what you did for someone's wants, not by talking to them (Erik, 2026-12-14 14:40)

> "just interacting with NPCs makes them devoted to you pretty quickly.. I think the relationship should be governed by their thinking... did you support their needs and wants or act against them? that way agents for the other side of an arc won't like you more just from talking to them."

**What the code does now:** the GM's own `npcUpdates[].relationshipDelta` moves a person up to ±2 a beat (`engine/npcs.js` ~780), and 7 is "devoted" (`relationshipBand`). The storyteller, who wants scenes to go warmly, decides; four friendly beats make an ally, and a few more make a devotee. Vell's list today: Corv Quarrie and Hessa Dunmarrow "devoted", Ilse an ally, after a few days of story.

**What it should be:**
- **The person's mind keeps the score.** A person with a mind (§16, minds for everyone acting) already holds wants and needs. After a beat they were in, their mind (or, without one, a short code rule on the record) judges one thing: *did what this person just did serve what I want and need, cut against it, or neither?* That judgement moves standing, not the GM's prose.
- **Talking is neither.** Pleasant words, a meal, a question answered move standing by 0, or by at most +1 the first time (they now know your face). Help with their want moves it; a promise kept, a debt paid, a risk taken for them moves it most. Working against their want moves it down, however politely it's done.
- **Sides are real.** Someone who serves the other side of an arc (the thin man; the Hollow King's people) has wants that run against the player's quest. Every step the player takes on that quest cuts against them, so their standing *falls* as the player succeeds, whatever their face does in the scene. They can be courteous, use the player, even deal; they don't become friends by conversation.
- **Slow at the top.** Ally and devoted take a shared history: kept promises over days of story (§19's clocks know which were kept), not beats in one scene. A cap per scene (+1, or +2 for a real sacrifice) keeps one warm scene from making a devotee.
- **The GM still writes how it feels,** and may suggest a move; the mind or the rule decides it, and Machine shows "why" (which want was served or crossed) beside each change.

**Done when:** over twenty tellings with Vell, nobody moves up from talk alone; the thin man's people never rise while she works the rope; and each change on a person's page names the want behind it. Existing standings are left as they are (root cause, not save edits: Erik, 08:09); they settle on the new rule from here.

## 27 · The energy map: the crafts drawn where their energy lives (Erik, 2026-12-14 18:47 to 22:44)

Erik asked for a 3D skill map like IIWII's, then turned it into this (21:00): "a thematic energy map... things that are angelic and light are up in the air (higher the higher the tier), darkness is underground, chaos is an area with fantasy creatures and wild stuff, unmakers have stuff constantly being taken apart and disappearing... a map of the skills laid over the energies and how they're expressed." At 21:01 he added: "we could even show the skills being used... little animations that highlight what they look like (mostly for battle skills, but perhaps for others)." And at 22:44: "if we pair that with the skill energy images this is going to be amazing... take the next step of making it more refined and real. we don't need it to be Vell's perspective."

**Who came up with what.**
- [E] Erik: the idea, the vertical rule (light and the angelic up, the dark below, higher or deeper by tier), the Churnfolk wilds, the Unmakers coming apart, crafts shown in use, pairing it with the energy images, and a world view rather than one character's.
- [A] Aevi: the floating island, the motifs for the other twenty traditions, the hearth at the centre, the eight in-use families.
- Two prototypes are in `po/ref/`. The first is `skill_globe_prototype.html`. **`energy_map_prototype.html` is the reference:** it shows the look and the ideas, but its code is a sketch, not a design to port.

**What it is.** It's a second way to see the crafts: the skill wheel's 3D mode, not a replacement. It is the world's map of all 432 crafts, the same for everyone. When a character is open, it can also show that character's own crafts.

**1. Where things are lives in content, not code.**
- A new `content/packs/core/rules/energy_map.json` gives each of the 24 traditions:
  - its **layer**: sky, floating, surface or under;
  - its base height and its rise or depth per tier;
  - its **motif**: a named effect plus its settings, such as `{ "motif": "flame_column", "colour": … }`;
  - and a one-line `expresses` saying what the energy looks like, in plain words.
- It also places the crafts open to all (the hearth) and the precursor arts.
- Packs can add traditions without code.
- **A craft's place is worked out from the catalog, never stored, and never moved by a simulation**, which is the wheel's rule. The same craft sits in the same spot for every player on every visit. Ring order and tradition angles come from `ringOrder` and the wheel's geometry, so the antipodes still face each other: Light up in the sky stands opposite the Dark under the rock.

**2. Each tradition's corner expresses its energy.** The prototype's 24 motifs are the starting list. CCode may rework any of them, but each one has to read at a glance as its pole (light, falsehood, the demonic, chaos and so on). Erik will judge them by eye, one domain at a time. Keep them cheap: a phone draws the whole island at 60 frames a second, and with reduced motion on, nothing moves.

**3. The energy images (§25b, §25c).**
- Every craft gets a `powerLook`: one line, made of the effect alone, its colour, its shape and how it moves. Right now none of the 432 has one.
- **Aevi writes them**, a tradition at a time, starting with the battle crafts. Erik approves them in batches, the way the sheets are approved.
- Each craft's power sheet is drawn by `singularity-art` on the klein-4b route, alone on dark ground. That's about $0.002 a picture, so about $1 for the whole catalog.
- In the map: the craft's card leads with its picture, and when you zoom into a region, each craft shows its own picture as a small glowing tile in place of the dot.
- A craft with no approved picture keeps its dot.

**4. Crafts shown in use.**
- First pass: the prototype's eight families (strike, shield, mend, move, sway, reveal, reshape, hold), keyed by the craft's own functions and coloured by its tradition.
- Second pass, battle crafts first: each craft's in-use effect comes from data on the craft:
  - its shape (bolt, beam, wave, burst, wall, aura, chain or swarm);
  - where it starts and where it lands;
  - its colour, taken from the power look;
  - and its timing.
- Where a power sheet exists, the effect may carry its image.
- The same data can later drive the battle pictures (§25) and any battle animation, so one description serves all three.

**5. A world view, with a lens.**
- The default view is the world: every craft, no character.
- With a character open, a **"Mine" lens** lights that character's crafts. It also lights what they could learn now, using the engine's real learn gate (level, domain access, standing, whatever the wheel uses), never the prototype's guess. What stays dim is what's later.
- Filters by domain, by what a craft does, and a search box, as in the prototype.
- Tap a craft for its card, with Learn where the wheel would offer it.

**6. Three distances.**
- **The world:** the whole island turns slowly, showing tradition and domain names at the rim.
- **A region:** one tradition's corner fills the screen, its motif in full and its crafts' names shown.
- **A craft:** its card, its picture and its in-use effect playing.
- Tapping a domain chip or a rim name flies to its region. Tapping a craft flies to it and frames it, sky crafts included.

**7. What the prototype got wrong, to fix in the real one.**
- The front gets crowded: Masons' pillars and Rootkin trees cover their neighbours. Fix it with spacing per layer and by fading what's in front of the focus.
- The underground showed faintly through the rock from the far side.
- Small effects (the shield) need the region distance to read.
- Labels collide, so keep the prototype's "front first, only where there's room" rule.

**Decided (Erik, 2026-12-14 22:49: "Toggle"):** it is the wheel's 3D mode, a toggle on the skill wheel screen: one place to learn crafts, two ways to see them. The toggle remembers the player's last choice.

**Order:**
1. `energy_map.json` plus the world view with the motifs, and no character.
2. The Mine lens with the real learn gate.
3. The in-use families.
4. Aevi's `powerLook` lines, battle crafts first, then pictures as Erik approves them.
5. Per-craft in-use data.

Steps 1 to 3 need nothing from Erik except his eye. Step 4 runs alongside, at Aevi's pace.

**Done when:**
- Erik can open the map with no character, turn it and recognise every domain by its corner before reading a name.
- With Vell open, the lit crafts match what her wheel says she can learn.
- Every battle craft shows its picture and plays its own effect.
- It holds 60 frames a second on Erik's phone.

## 28 · Pictures: your own words before drawing, and peoples who paint like their masters (Erik, 2026-12-15 08:55)

Erik drew and approved six legends' pictures in the game this morning: Sister Alder, Loki, Halvex Coil, the Long Grudge, the Undefeated and the Lidded Calm (show, sheet and power each). He said: "that is quite fun, but I would want a way to add or alter the prompt... a couple things needed a slight tweak even though they were pretty good." And: "the Klimt style magic is really really stunning... we should probably incorporate styles like that into our images where they make sense... some of the peoples might really appreciate art (the cogitants perhaps or the numinous) and would express their favorite painter's style in their powers."

**28.1 Edit the words, then draw.** ✅ **2.39.8** (CCODE-863). On the Author page, every Draw it and Redraw opens the words it will send (the record's look, power look or sheet style) in a box Erik can change. A change can be kept two ways:
- **For this picture only.** The words are stored with that picture and nothing else changes.
- **As the record's look from now on.** This writes to the record, which is world canon and is Erik's to approve. Kept the same way canon looks are kept now, with who changed it and when.

Redraw keeps the edited words. Done when Erik can tweak a sheet's words, redraw, approve, and see the new words on the record.

> **28.2 checked against main, 2026-12-16 [A].** Erik's ruling and the table of eight are untouched. Nothing of 28.2 is on main: `paintsLike` appears nowhere in code or content.
>
> **What I'd named that isn't there, and where it goes instead:**
> - **"The place's sheet style" doesn't exist.** Places have no sheet. A scene's style is built by `houseStyleFor` (`engine/art.js`) from the people's palette, light and mood, after one fixed line: "digital painting, atmospheric concept art, painterly". A painter's manner added after that line would fight it. [A] For a people with a painter, the manner **replaces** that fixed line in their places' pictures.
> - **"The power line" has a rule that pulls the other way.** §31.4 gives every craft card one style line, last, "so every card reads as one set". A painter per people in the style would break the set. [A] The manner goes into the showcase's **backdrop** (the people's place, painted that way), and the card's one style line stays last and unchanged. A legend's own power picture takes the manner in its words.
> - **Where it's stored.** [A] On the people's entry in `content/packs/core/rules/tradition_visual_aesthetics.json`, which is what the style code already reads. All eight are there, under these ids: `cogitant`, `numinous`, `blazeborn`, `seraphic`, `abyssal`, `stillhold`, `horizon`, `threnodist`. Two fields: the painter's name, and the manner described without the name.
>
> **What the samples didn't test:**
> - They were drawn by the Aevi app's painter (OpenAI). The game draws with FLUX on Cloudflare, which may refuse or ignore different names. The game can already tell a refusal (`serviceRefusal`, `engine/art.js`). [A] So the fall-back is automatic: try the name, and on a refusal draw again from the description. Each of the eight still wants one look on the game's own painter.
>
> **The two drifted backdrops are three fields each, not one.** In `energy_map.json` the Stillhold's `motif` is "still_pool" and its `expresses` is a still pool with rings; the Threnodists' are "falling_tears" and a soft rain under the ground. The backdrops drifted because they followed those. Canon says white walls and unbroken quiet, and tidal, public feeling. So the rewrite is the motif, the line and the backdrop together, and the 3D wheel draws the motif, so it changes what Erik sees there. I've left them as they are until he's seen the new ones. Any showcase already approved against the old backdrop goes stale when they change.

**28.2 Peoples who paint like their masters.** A people can carry a `paintsLike`: one painter's manner that their powers and their places are drawn in. It goes into the power line and the place's sheet style, never into a person's face, so a person's reference still holds. Only painters long dead, named by manner (Klimt's gold mosaic, Turner's burning light), never a living artist. Not every people gets one; a plain people stays plain.

**Ruled by Erik, 2026-12-16 09:52: "i approve all your painters looks."** He approved them after seeing each people's canon look beside its painter and a sample (artifact "Peoples and their painters"). Three pairings moved from my first draft once I checked them against `tradition_visual_aesthetics.json` instead of memory:

| People | Paints like | Why |
|---|---|---|
| Cogitants | Hilma af Klint | thought drawn as diagrams of spirit: a memory-palace you can see |
| Numinous | William Blake, **described, not named** | visions as plain fact, light from within, the thin place drawn |
| Blazeborn | late Turner | light that burns until the forms are gone, with no shadow to hide in |
| Seraphic Orders | Byzantine gold-ground icons | certainty painted: flat gold heaven, a gaze that weighs you |
| Abyssal Choir | Hieronymus Bosch | appetite and bargains, crowded and frank |
| Stillhold | Vilhelm Hammershøi | white-grey empty rooms, a back turned, a closed door (was Hiroshige) |
| Horizon-Walkers | Utagawa Hiroshige | the Tōkaidō road stop by stop, travellers mid-journey (was Friedrich) |
| Threnodists | Edvard Munch | feeling made the sky; grief in public (was Hammershøi) |

**What the samples taught, for the build:**
1. **The image service refused William Blake's name twice** (OpenAI, 2026-12-16 07:29 and 08:01). The Numinous line has to describe his manner without the name: "a visionary Romantic watercolour and ink print of about 1800: flowing contour lines, swirling light, pale gold and veil-white against deep blue, a glow from within." Check the other names on the game's painter too, and fall back to the description the same way.
2. **Borrow the manner, not the picture.** The Munch sample leaned on The Scream's sky, and the Hiroshige sample invented Japanese-looking writing. The line names the manner, then describes the people's own clothes and place, and says "no lettering".
3. **The people's look stays theirs.** The painter goes in the power line and the place's sheet style (as above), never a person's face.
4. **Two energy-map backdrops drifted from canon** and should be fixed with this. The Stillhold's is a still lake at dawn, where canon says white walls and empty rooms. The Threnodists' is a grey room in rain with a single lamp, where canon says tidal, public feeling. They're Aevi's lines to rewrite, in `content/` with the power looks.

Klimt's gold-and-blue mosaic stays Aevi's own. If a people wants it, Erik decides.

**28.3 Order:** 28.1 first (✅ 2.39.8); 28.2 is ruled as of 2026-12-16 and goes through CCode's review first, under Erik's spec rule (`OpFlow_EngineSpecShipCycle` step 4).

## 29 · A death is an event (Erik, 2026-12-15 09:23)

> **Checked against main, 2026-12-16 [A].** I wrote this section on the 15th from memory. Today I read each claim against the code. What the check changes is marked [A] below; Erik's words and the five things a death should be are as he and I left them.
>
> **Already on main, so the card needs no new record for it:**
> - A death's news line carries who fell, who killed them, where, the craft and the day (`victimId`, `killerId`, `locationId`, `abilityId`, `worldDay`; `applyEpicClashOutcome` in `engine/worldtick.js`).
> - Who rises to take up the work (`worldtick.js`, "sent to take up what … left unfinished").
> - The killer's hardest kill (`career(ws, id).bestFoe`, SNG-294). That's what epithets like "the Ashen Wyrm's End" are made from, so "the epithet the killer earns" is read from it, not invented.
> - The roads back: the death state with its depth and clock (`engine/death.js`, `attemptRetrievals`). The card's "road" is read from there.
>
> **Named wrong or assumed:**
> - The cue is at `app.js` ~8605 (`canSee`, `cue`), not 8303. The rule is as I said: pictures on, and the dead person on the roster.
> - **Where they fell isn't kept on the dead person.** It's only on the news line, and older lines guess the person's home. Point 4 needs it stored once, in their death state.
> - **There is no Fallen section** anywhere in the codex today. It's new, not a regrouping.
> - **The picture is one per player, not one for everyone.** It's drawn when a player clicks (`battleImageFor`) and kept in that character's gallery. Drawing from the two fighters' sheets exists only in developer play (`drawFight(…, { sheets: true })`, CCODE-834).
> - **"Drawn when the death happens" can't be taken literally.** A death happens inside one player's world tick, on a device that may have pictures off. [A] The rule: the first device with pictures on that reads the fate draws it, once, and stores it in the shared canon beside the looks (`pushCanonLook` / `syncSharedCanon` already carry pictures there). Everyone after reads that one.
>
> **Where §33 now overlaps:**
> - **The death card and §33.7's finish card are one component.** A legend killed by the character's own hand is a large finish, and gets this card as its finish card: what it took, what it paid, the road back.
> - **The board (§33.1) holds "a great figure moving here".** Their death closes that entry and names who took up the work.
> - **Point 3's reactions go through §30g**, and each one written to a person's record counts as movement on the board.
> - **New fields** (`fell` on the legend's record, the shared scene) are declared in `docs/ontology.json` so the file stays the one place that says what exists. *[A, corrected 12-16 after CCode's review: I wrote that `tests/save_fixtures.mjs` would flag an undeclared one. It checks top-level collections only, so it won't. The check for `fell` is a unit test on its shape. §34.1 point 9.]*

Erik, on Usnea's news: "people are dying and getting replaced - that's as designed, but I am not seeing the death battle scenes. It seems like legends and others dying should be a bigger deal (even though they can be brought back)."

**Why he saw no scene.** The news line offers "⚔ see the battle" only when pictures are on (`imagesEnabled()`) and the dead person is on the world's roster (`known(victimId)`, app.js ~8605 [A]). On that device pictures were off for playtesting at Erik's own word (12-14), so every death came through as one plain line. The fall of the Nine-Year Master read the same as a price change.

**What a death should be:**
1. **Its own card, first in the news.** It says who fell, who killed them, where, and how (the craft), in more than one line:
   - what they leave unfinished;
   - who rises to take it up (the news already says "sent to take up what The Nine-Year Master left unfinished");
   - the epithet the killer earns.

   A legend's death heads "While you were away", above clashes and names.
2. **One picture, the same for everyone.** A legend's death is drawn once, from the two fighters' approved sheets (§25b), and kept in world canon so every player sees the same scene. It's drawn when the death happens, if pictures are on anywhere in the world, not when one player opens it. When pictures are off, the card still reads as an event, and the scene waits to be drawn when they're on.
3. **The world reacts.**
   - The people who knew them, and the peoples who honoured or feared them, react in the next tellings that touch them: mourning, relief, a feast, a feud.
   - Word spreads by distance, as news nearness already does.
   - Their followers and their unfinished business become questions in places (§19b).
4. **A place remembers.**
   - Where they fell gets a marker on the map and a line in the place's record, and it can be visited.
   - The Legends codex keeps them in a Fallen section, with the day and the cause.
5. **Coming back is a road, not a reset.** Because they can be brought back, the death card names the road: the retrieval ladder, who might attempt it, and what it would cost. That's a quest seed for any player who cares. When one comes back, that's news of the same weight.

**Not changed:** how often people die, which is as designed.

**Done when:**
- Erik opens Usnea's game after a legend's death and sees the card first, with the scene drawn from the sheets he approved this morning.
- The place where it happened shows on the map.
- The next telling near anyone who knew them carries the reaction.

## 30 · Trust, fear, love and duty: four reasons somebody stays, and what makes them go (Erik, 2026-12-15) · **RULED; CCode decides when and how**

> **Checked against main, 2026-12-16 [A].** Written on the 15th from memory; read against the code and the saves today. Erik's [E] lines and 30d are untouched. What the check changes is marked [A] in place, and gathered here.
>
> **Already on main:**
> - **30a's first repair shipped as P130** (`stand`, `engine/regard.js`): one scene cools somebody once, by 1, or by 2 if it was big, and a big one always counts. Only the second repair (a held kindness carried to the next day) is still to build.
> - **The stage floors** are courting 2, together 4, committed 6, partner 8 (`DEFAULT_STAGE_FLOORS`, `engine/npcs.js`). I'd left courting's 2 out.
> - **The regard call can carry fear.** `regardAsk` already asks one question per person per beat (served, crossed or neither). "Afraid" is one more answer.
>
> **The numbers, measured again today:** 64 moments served somebody: 31 moved them and **33 moved nothing** (18 by the scene cap, 12 by the ally and devotion gates, 2 on the other side, 1 already at ten). 27 crossed somebody: 25 moved, 2 held (that's P130). Still lopsided, less than on the 15th. People in play: 185, none with `romanceEligible`, 127 with a sex, 60 with an age. Player characters with a sex: 3 of 19. The flag is on 67 content records. All as I said, with a few more people.
>
> **Named wrong:**
> - `engine/company.js` 46 is `bondAllowsForward`: a sworn person may be brought forward at once. Right in spirit; that's its name.
> - A hireling's loyalty is at `engine/jobs.js` 455 (their bond, else the trust score) and 535 (a band's hand: 0), not 420.
> - `romanceable()` is at `engine/npcs.js` 321; still run only by tests. `advanceBond` (1229) still refuses a minor and nothing else. The guidance loads at `app.js` 12941, only on a flirt tag.
>
> **What the rules assume that the code doesn't do:**
> - **Fear from a threat fights the regard call's own first rule.** Its prompt says words aren't deeds, and names promising and asking as "neither". 30b's believed threat needs to be written into that prompt as the exception, with its roll passed in, or the call will answer "neither" every time.
> - **Duty has almost nothing to read.** Two people in all the saves are sworn. Nobody carries a wage, a term or an oath: wages are per hand on a holding (`wagePerHand`) and a cost on a job, never owed to a named person. So 30f's step 4 isn't "from what the saves already hold". It needs a small new record on the person: what they're owed or sworn to, since when, and whether it's been kept. Debts are the one part that exists (`debtOps`, `advanceDebts`).
> - **The gate disagrees with R24 in one case.** `romanceable()` refuses anyone whose sex is "none". Erik's ruling (`po/RULING_sex_set_at_generation.md`) says a construct with no sex and a known gender **is** romanceable. And the gate takes one person: the opposite-sex match of character against person isn't in it. Both belong in 30e's "fixed first".
> - **A dead person can't be moved** (`stand` returns nothing for them). 30g is about the living who held something toward them, so it stands.
>
> **Where §33 now overlaps:**
> - **Movement (33.6, issue 1):** the board counts a regard log entry as movement. Fear, duty and attraction write to that same log, with their kind, so a threat that lands or a wage missed moves the board too.
> - **Effects (33.8):** the new `person` effect moves trust. It takes an optional `fear` and `duty` as well, so an ending can leave somebody afraid of you, or release an oath, and say so in its effect line.
> - **Needs (33.6, issue 9):** `won` reads trust. A second kind, `holds`, reads the overall reading (30c3), for an ending that needs somebody who'll stand by you whatever the reason.
> - **A leaving is weighed by the Plot agent (33.3).** Gone in the night with something of yours starts an emergency (an item taken is one of its starters). To your face, with notice, is an ordinary beat with one good sentence. The two signs before a leaving are pushes, so they follow the one-push-a-beat rule and can't pile up with a swirl push.
> - **Agents (33.9):** the regard call stays the one weigher. The Plot agent reads its results and never writes a reading.
> - **New fields** on a person (fear, duty, the draw, strain) are declared in `docs/ontology.json`.

> "right now we've limited peoples relationships moving too much perhaps. we should also allow them to move based on other things such as fear or love/attraction.. the attraction part is likely something I specced up a long time ago in the romance spec." (Erik, 2026-12-15)

> "we might want to add duty... that would take care of a sworn person or a hireling as well. their sense of duty would be as strong as their own reasons and values. and they should stay separate but likely culminate in an overall score so that eventually someone might tip over the edge and leave you even if they fear you. Keep how drawn your character is to them. This is as much a generative AI game as it is a player's choice. player choices can go a different direction, but there should be something their character feels regardless. let ccode decide when and how to bring this in." (Erik, 2026-12-15, the same morning)

**What's ruled [E]:** trust, fear, attraction and duty are kept apart; they come together in one overall reading; somebody can tip over and leave even while they fear you; duty is as strong as that person's own reasons and values; the player's character has a draw of their own; CCode decides when and how. **The rest is mine [A]:** a starting shape, with the numbers as guesses to be tuned. Where the code wants another shape, take it, and keep the ruled part, 30d's lines and the "done when".

**He's right, and here is the size of it.** Since §26 shipped (2.37.6), the saves hold 38 weighed moments. All 14 that cut against somebody moved them. Of the 24 that served somebody, **16 moved nothing**: 6 stopped by the scene cap, 6 because the person was marked as on the other side, 3 by the ally gate, 1 already at ten. Good deeds are mostly held and bad ones never are.

**Where the attraction part is.** `po/SPEC_SNG-NPC-ATTRACTION.md` (2026-08-31, two additions 09-01): a hidden draw at first meeting, one-sided pulls, the people of each tradition showing it their own way, similarity or contrast. It was held for one gap (no sex on record), which R24 closed on 2026-09-01, and **it was never promoted**. Nothing of it is in the code. The relationship stages it sits on (SNG-108: courting, together, committed, partner) are built, but they read the one score, so since §26 a courtship can only be earned with favours.

**The shape: four, kept apart, because they're different things.** A frightened man can obey you and hate you. Somebody can want you and not trust you. A soldier can stand by a captain he can't stand. One number can't hold any of them.

### 30a · Trust (the number we have)

§26 stands: deeds for somebody's wants, slow at the top, talk doesn't buy it. Two repairs:
- **The scene cap works both ways.** One scene cools somebody by at most 2, as it warms them by at most 1 or 2. A broken promise or a real betrayal still counts in full. **[A] 2026-12-16: on main since P130, as once a scene (1, or 2 if big). Nothing to build.**
- **Good that was held isn't lost.** A second real service in a scene is carried, and counts on the next day they meet. It never jumps the ally or devoted gates.

### 30b · Fear (new, 0 to 10)

- **What raises it:** what they saw you do or reliably heard (§12b's witnesses): violence in front of them, a threat that came off, a craft beyond anything they can answer, a name that arrived before you. **A threat counts here even though it's talk**, if it was believed: that's its roll.
- **Who it works on:** weighed against who they are. A legend isn't afraid of a level 3; somebody brave or with a child behind them may harden instead.
- **What lowers it:** days without a new reason (§19's clocks), mercy when you could have hurt them, a promise kept.
- **What it does:** they comply, pay, talk, step aside. Then they leave, lie, warn others, or wait for their chance. **Fear never raises trust**, and above 4 it holds trust where it is until it fades.
- **It shows** as words on their page: "wary of you · afraid of what you did at the ford".

### 30c · Attraction, and love (from the August spec)

- **The draw** is made once, hidden, at a first real meeting, as the August spec says. Its numbers make about four people in ten drawn to you; [A] I'd make it nearer two, so it means something.
- **Here talk counts.** Flirting, attention, being seen at your best: these move attraction where there's a draw, and do little or nothing where there isn't. That's the exception to §26, and it can't leak, because attraction doesn't raise trust.
- **They can start it.** Today the romance guidance loads only when the player flirts. A drawn person notices first, in their own people's way.
- **It can be one-sided, and it can fade or sour.**
- **Love isn't a number of its own.** It's attraction and trust together, over time. So the stages read both: *courting* needs attraction on their side, and the player's own choice; *together*, *committed* and *partner* need attraction and the trust floors they have now (4, 6, 8).
- **It buys nothing.** Somebody drawn to you keeps their secrets, their side and their price. What it changes is how they look at you, what they risk, and what it costs them to be against you.
- **The player's character is drawn too, or isn't [E].** The August spec's second roll stays: it's made at the same meeting, and it's the character's, not the player's. I had wanted to drop it; Erik's reason for keeping it is the better one: the story can feel something the player didn't pick.
  - **It's told as a feeling, never as an act.** "You notice her hands, and that you've noticed." It may colour one of the four choices (§14: the choices are the character's own thinking). It never speaks, touches or promises for them.
  - **The player can go another way,** and nothing is taken from them for it. Acting against a pull can be told as costing something; it isn't a penalty on the dice.
  - It moves with what happens, like anybody's: it can deepen, cool, or turn out to be wrong.

### 30c2 · Duty (new, 0 to 10) · that it exists, whom it covers and where its strength comes from [E]; the rest [A]

- **What it is:** what somebody holds they owe you. An oath, a wage, a post, a debt, kinship, a life saved. It's always *to* something, so the record names it: "sworn at Cairnhold, day 12", "hired by the week".
- **How strong it is comes from them, not from the oath.** The same wage holds an old soldier and barely touches a man who's in it for coin. It's read from what's already on their sheet: their reasons, what they want, what they won't do. Two people who swear the same words don't hold them the same.
- **What feeds it:** paying on time, keeping your half, being worth following by *their* lights.
- **What breaks it:** wages missed, your half of the oath broken, being asked to do what their own values won't have. The last is the sharpest: **duty and values are the same strength in them, so when you set one against the other, one of them breaks.**
- **What it does:** they do the work, stand the watch and tell you the truth when they don't like you. Duty ends cleanly when what it was for ends: the job done, the term served, the oath released.
- **Who it covers that nothing does today:** a sworn person joins at once whatever they think of you (`engine/company.js` 46), and after that nothing asks whether they'd still keep the oath. A hireling's loyalty is read off the trust score (`engine/jobs.js` 455 and 535 [A]), so a paid stranger counts as having none.

### 30c3 · What it comes to: do they stay? · one overall reading, and tipping over despite fear [E]; the rest [A]

- **One overall reading, made from the four and never in place of them.** On one side is what holds them: trust, duty, attraction, and fear. On the other is **strain**: wants crossed, wages missed, values stepped on, promises broken.
- **Fear holds, and it costs.** It keeps somebody where they are today and adds strain every day it's all that's keeping them. That's how somebody leaves you *because* they fear you, not in spite of it.
- **When strain passes what holds them, they go,** and how they go says which thread was the last:
  - fear: gone in the night, perhaps with something of yours, perhaps to somebody who can protect them;
  - duty: to your face, with notice, the keys on the table;
  - trust: a quarrel, with the reasons;
  - attraction: it hurts, and it's told that way.
- **Nobody goes without a sign.** At least two tellings before, it shows: short answers, a pack half packed, a question about the pay. The player can mend it: pay, apologise, let them off the thing they won't do, or let them go well.
- **It's told, never ticked.** A leaving happens in a telling, or as news with a person's name on it if they were away from you. Never as a line in a receipt.
- **Short of leaving,** the same reading says whether they'd refuse an order, hold back what they know, or stand between you and a blade.
- **It isn't only followers.** Anybody on record has the reading; for most it just says how they'd act when asked for something.
- **On their page: words, not four bars.** "Trusts you. Sworn, and means it. Afraid of what you did at the ford. *Wearing thin.*" Machine shows the numbers.
- **Never on another player's character.** Nobody's score decides what a player does. **Bonded companions** (Marrow, Quill) have a bond of their own; whether they come under this is CCode's to propose.

### 30d · The lines that don't move

- Adults only, on the record: nobody under age, nobody whose age is in doubt, no family, and nothing on a minor's profile. Opposite-sex romance only, by R24. The player's rating sets how it's told; at G there is none.
- **A craft can't make it.** Fear or longing put there by a craft (§15) is the craft's, and ends with it. It never writes to these numbers, except that somebody who learns what you did has a real reason to fear you. Intimacy that isn't freely chosen is never on the page.

### 30e · What has to be fixed first

- **The gate is built and nothing calls it.** `romanceable()` (`engine/npcs.js` 321 [A]) is only ever run by its tests; `advanceBond` refuses a minor and checks nothing else.
- **[A] The gate is wrong in one case and missing its match.** It refuses a construct with no sex and a known gender, whom R24 allows; and it doesn't compare the character's sex with the person's. Both are fixed when it's first called.
- **The people in play can't pass it.** (Both draws need it: no gate passed, no draw on either side.) Across every save: 176 people, **none** carry `romanceEligible`, 119 have a sex, 53 an age. And only 3 of 19 characters have a sex on record; Usnea, Splarf, Silas, Loki and Vell have none, so a rule that needs both sides can't answer for them until they're asked. The flag is authored on 67 records in the content and doesn't reach the copy in a save.

### 30f · An order that would work (CCode's to change)

1. 30a's two repairs (small, `engine/regard.js`).
2. The gate called, and its data carried onto people in play (30e).
3. Fear: one more answer from the same small call that already weighs trust, so no new cost per beat; then words on the page and a line for the GM.
4. Duty: [A] a small new record on the person (owed or sworn what, since when, kept or not), filled from the two sworn bonds and the debts the saves hold, and written from then on whenever somebody is hired or swears. Then the overall reading and the leaving. Fear and duty are enough for it to work; it doesn't wait for attraction.
5. Attraction: both draws, the same call, the stages reading attraction and trust; the guidance loading when *they* are drawn, or the character is.

**Done when:**
- Over twenty tellings no scene cools anybody by more than 2, short of a betrayal, and a held kindness counts the next day.
- Somebody Vell threatens and means it does what she says, is written down as afraid, isn't any warmer, and has acted on it a day later.
- Somebody drawn to a character shows it before the player has flirted, and a flirt with somebody who isn't drawn gets a kind no and moves nothing.
- A courtship reaches *together* without a single favour being counted as romance.
- A person who can't pass the gate never gets a draw, and a check pins it.
- A sworn person asked for something their own values won't have shows it, then refuses or goes; a hireling unpaid past their term leaves, and says why.
- Somebody held by fear alone leaves within days of story, after at least two signs, and the telling makes the reason plain.
- The player's character feels a draw the player didn't choose; the player walks away from it, and nothing is done or said in the character's name.

**Decided by Erik (2026-12-15):** four, kept apart, with one overall reading; the character's own draw stays. **CCode's to decide:** when it fits among the one list, how it's stored, the numbers, and whether it ships in one piece or five. **30d is not his to trade.**


### 30g · Two additions (Aevi, 2026-12-15 10:05, after reading the ruled §30)

- **A death moves the reading (with §29).** When somebody a person trusted, was drawn to, was sworn to or feared dies, their reading moves that day.
  - Trust and attraction turn to grief, told in the next telling that touches them.
  - Duty to the dead ends cleanly, or passes to whoever takes up what they left unfinished, if that's in the person's values.
  - **Fear of the dead is released.** Somebody who stayed only because they were afraid is suddenly free, and may leave, or may come to you for the first time.
  - A death the player caused is a deed (§26) for everyone who held any of the four toward the dead person.
- **Ask, don't guess (the blocker in §30e goes first).** Only 3 of 19 player characters have a sex on record, and no person in play carries `romanceEligible`. For player characters, the game asks once, at the table, in the character's own pages, the way it asks a name, and never infers it from a portrait or a pronoun in the telling. For people in play, the record's authored fields are copied over (67 have the flag), and anybody without them stays out of romance until the record says otherwise. This comes before 30c, since without it the draws have nobody to run on.

## 31 · A power is shown in its world: the tradition's backdrop, and subjects where the craft needs them (Erik, 2026-12-15 11:21)

Erik, after the first power pictures: "each skill should have a backdrop of its tradition. that will set the tone and general style. for some skills i think we need to add subjects not just the skill... so there is energy, color, effects, objects, people, etc."

**He's right, and the first draws show why.** On a black ground every power looks like a glowing thing in a void, and True Ground's daylight had nowhere to be. A craft belongs to a people and a place, and the picture should show it there.

**31.1 Each tradition has a backdrop.** It's now in `energy_map.json` as `backdrop` on every tradition [A], written by Aevi: a place, its light and its palette. For example, the Verists have "a bare stone plateau in clear even daylight under a cloudless pale sky, nothing hidden", and the Threnodists have "an empty grey room with steady rain at the window, muted blue, a single lamp". Erik approves or changes them like any canon look. Where Erik rules a people's `paintsLike` (§28.2), the backdrop is drawn in that manner. The backdrop is the same for every craft of the tradition, so a people's powers read as one family.

**31.2 A craft can name its subjects.** A second optional line, `powerSubjects`, names what's in the picture besides the effect:
- objects: the knife, the gear, the jar;
- creatures;
- people.

People are unnamed and of the tradition's own people in their dress. Their faces are turned, shadowed or small, so no picture invents a face that a reference will later contradict. A craft aimed at someone (a strike, a sway, a disarm) shows who it lands on. A craft with no `powerSubjects` shows the effect in its backdrop and nothing else.

**31.3 Two pictures from one draw, as for legends (CCODE-842).** ✅ **2.39.10** (CCODE-865).
- **The showcase:** the power in its backdrop, with its subjects. This is what the card, the energy map's tiles and the craft's page show.
- **The reference:** the effect alone, on plain ground, made from the approved showcase. It's what fight pictures are handed. §25b's reason for "effect alone" still holds for references, because a painter paints every body it's told of.

The Author page's Power looks section draws the showcase first; approving it makes the reference.

**31.4 What the painter is told,** in this order:
1. the craft's line;
2. its subjects;
3. the tradition's backdrop;
4. the people's manner, where ruled;
5. one style line for the whole family of cards.

"On plain dark ground" is only for the reference.

**The first 24 lines and their subjects [A].** These are already in the content, and the subjects come once `powerSubjects` exists:
- **Need people:**
  - Disarming Strike: the fighter whose grip fails;
  - Held Breath: two duellists;
  - Answered Motion: the hand that threw the knife;
  - Long Reach: the spear-bearer, small in the distance;
  - Answered Prayer: the household at the door.
- **Need objects:** Fault Strike (the machine), Light Well (the jar), Thingcraft (the stone). These are already in their lines.
- **Effect and backdrop only:** the rest.

**Done when:**
- Erik can tell a craft's people from its picture before reading its name.
- True Ground shows daylight.
- A fight drawn from a craft's reference still shows two fighters and nobody else.

## 32 · A fight picture says what happened, and draws bodies as their pictures have them (Erik, 2026-12-15 20:10)

Erik, with the picture of the Choirmaster Who Would Not Return against Halcyon, Who Built One Perfect Thing: "the battle scenes need more tweaks.. i don't think 'bested' is a good enough description for what happens. and the choirmaster's lower half reappeared."

**Aevi's lean, and what I found in the code:**

### 32a · The caption says what happened
- `battleCaption` (app.js ~1759) gives one verb per outcome: "bested", "checked", "killed by". It says who won, not what happened.
- The fight already knows what happened. Its composition (`character.promptCompositions["battle:halcyon_the_finished|the_unbodied_choir_master|-|169|wounded"]`) has:
  - `beat`: "...blue-white burst arrives at the broad-shouldered woman's raised hammer arm, driving her hand back toward her own shoulder";
  - `cost`: "Her hammer arm is wrenched back, the gold light snuffed where his blue struck it."
- **Wanted:** the caption is one plain sentence, in names, from the fight's own record: what the winner's power did, and what it cost the other. For example: "The Choirmaster's blue-white burst drove Halcyon's hammer back and snuffed its light; she withdrew, hurt."
  - First choice: the composition, rewritten with names in place of "the gaunt man" (one short model pass, or the composer asked for a `caption` field when the scene is written).
  - Then the news line's own text (`fight.said`).
  - "bested" only when there is nothing else.
- The gallery tile and the lightbox keep one caption between them (CCODE-187).

### 32b · Bodies as their pictures have them
- The Choirmaster's world look (Erik's own words, `world/canon/valley.json`, `looks/show:the_unbodied_choir_master`) is "missing lower half, transitions into streaming white light". His approved figure says "torso and upraised arms and hands floating, rays of light shining out below the torso, with no legs nor feet". The fight drew him with legs and bare feet, in a fighting stance.
- **Two causes, both found:**
  1. `composeBattle` writes the scene from `figureLook`, which reads the person's record (`appearance`: "Thinner than a person should be and entirely at peace."), not the world look in canon. So the composer never knew he has no legs, and it wrote "weight forward on balls of his feet".
  2. `sheetFightWords` (engine/sheets.js) says "everybody seen whole". "Whole" invites the painter to complete a body, which is the opposite of what a half-present person is.
- **Wanted:**
  - When a person has a world look in canon (`show:` appearance, or the sheet's own words), the composer is given that, and told to keep any body that isn't a plain human shape.
  - The sheet words say "each with exactly the body from their own picture" instead of "seen whole".
  - Body traits are said as what they are: "below the ribs only streaming white light, floating above the ground". "No legs" draws legs, as it does in my studio.

### 32c · Faces from the people, not from the word "furious"
- Both fighters are screaming the same scream. `sheetFightWords` opens "One painting of them in a furious fight, caught mid-blow".
- The Choirmaster's own look is "ecstatic face", his record says "entirely at peace" and "he is glad to see you", and his strangeness is the point.
- **Wanted:** drop "furious". Each face and temper comes from the person (look, personality, physicality). The intensity comes from the moment.

**Done when:**
- The Choirmaster–Halcyon fight, redrawn, floats him on light from the ribs down, and his face is ecstatic or calm.
- Its caption says what his power did to her hammer and what it cost her.
- Two ordinary fighters still read as two whole people (no regression).

## 33 · The Plot agent keeps the story moving (Erik, 2026-12-16 08:33; ruled 08:51)

*Revised 2026-12-16 after CCode's review: **33.6 governs** wherever it differs from 33.1 to 33.5.*

*Erik: "we need a Narrative/Plot Agent... something that keeps tabs on the story, the arcs, the big powers, the area, and keeps things moving and fresh. It would also make sure that when you accomplish something it's a big finish and when someone does something against you it reads and is treated as an emergency and hectic. there are small plot points and the larger Arcs... it would be this agent's job to ensure movement and stop local swirling."*

**What's missing today.** The game has most of the pieces. Nothing owns the whole.
- The GM's turn gets about 130 detail slots: quests, the region's arcs, latent arcs, wakes, powers that hold the ground, wants, threads, the Canon. **Everything is offered, and nothing chooses.** Whatever is nearest in the last few tellings wins.
- `pacing.js` counts quiet turns and pushes when nothing happens. It doesn't ask whether the story *moved*. A turn of good talk and one more clue counts as something happening.
- The Mystery agent (§18a) puts a budget on one thread. It doesn't see the other threads, or the arc that thread is supposed to feed.
- The arc steward (layer 6) moves arcs on the world's clock, whether or not the player is anywhere near them.
- How a moment *weighs* (a win, an attack) is up to the narrator, turn by turn. A finished quest and a found coin can read the same. Most of an ambush can be told before the player knows they're in one.

**The played moments.**
- Vell's thirty turns on the cut rope (§18), each clue new and none pointing anywhere.
- Erik in the safest village, with nothing happening (SNG-080), which is why `pacing.js` exists.
- Maren's last four sessions (59–62) stayed on one road: the first keeper's road, the closed wall, Motet and Ysenkar. They were good scenes, but from the log I can't say which arc they're moving. That's the symptom: if I can't, the game can't either.

**The rule: one agent holds the board, measures movement, and sets the weight of the moment.**

**33.1 The board.** For each character (and each party), the Plot agent keeps a short list of what's in play. It's built in code from records that already exist, not invented:
- **Arcs in reach.** Proximity decides (`docs/ARCS.md`: there is no spine). These are the region's arcs and latent arcs that have surfaced, the character's own arc (`personalArc.js`), and their tradition's arc.
- **Plot points.** Open quests and their stages, open threads with their budgets (§18), wants of the people around them (§11), a power or great figure moving here, and the Canon's `will` lines (§12) that touch the character.
- For each entry: **where it stands** (stage, clue count, clock from §19) and **beats since it last moved.**

Small points and large arcs are on the same board, and each small point names the larger one it feeds, or says it is *local*.

**33.2 Movement.** After each telling, in code first: did anything on the board move? Moving means a stage advanced, a clue placed, a want fed or refused, a door opened or closed, a cost paid, someone told something that changes what they'll do, or a point closed. Talk that changes nothing is *texture*, not movement.
- **Swirl** is several beats in a row (lean: 4) that were eventful but moved nothing on the board, all in the same place with the same people. Quiet is `pacing.js`'s job, and it stays there. Swirl is the new thing.
- **When it sees swirl, it hands the GM one push**, in one slot, and only that push. It picks from these, in order of fit:
  1. **A plot point acts on its own clock.** Someone arrives, a power moves, a latent arc surfaces, or a promise comes due.
  2. **The way out made plain.** The next choices (§14) include a clear step toward the nearest point that *is* moving.
  3. **A small thing closes** from its case file (§18), so it stops holding the scene.
- It never takes control from the player. A push is something that happens in the world, or a door in the choices, never "you decide to leave." If the player chooses to stay, staying is a choice, and the world goes on without them (§19's clocks keep running).
- **Fresh:** the same kind of push isn't used twice in a row, and the same person isn't used for it twice running.

**33.3 The weight of the moment.** Each beat gets a **weight**, judged by what it's *worth to the character*, not by the dice. Code reads it from events first (a quest stage closed, a fight won or lost, a hostile act flagged by the adjudicator), and a small model judges only when the events don't settle it.
- **A finish.** A plot point or arc closes by the character's own hand: a quest done, a great foe beaten, a seal opened, a promise that mattered kept. Its size is the size of the point (small, medium or large). A finish gets the landing:
  - the full telling: what was done, what it cost, what changed, who saw;
  - a line in the Chronicle;
  - the world answers within a beat (news, a wake, standing);
  - a picture, medium and up (§25);
  - choices after it that open *what's next*, not more of the same.

  A small finish gets one good sentence and one changed thing, not a parade.
- **An emergency.** Someone acts against the character or what's theirs: an attack, a theft, a betrayal, a friend taken, a home struck, a curse laid. The telling goes short and fast and breaks into whatever they were doing. The choices are all *responses*, with a clock the player can see (*before the gate shuts*, *this beat*). The free-text box stays. The emergency **stays open until it's handled or lost**, and the next turn doesn't drift back to the market. At a party table, every member's screen gets the alarm.
- **Everything else is ordinary,** and it should read ordinary. Weight means something only if most beats don't have it.

**33.4 The slow half, between turns.** At a scene's end or on the world tick, the Plot agent looks wider: the region's arcs and the powers in earshot.
- An arc that hasn't moved in a long while gets a nudge from the arc steward, or is closed.
- When an arc closes, the next one rises from its wake, not from a list.
- Something big changes somewhere the character could hear of it every so often (news), so the world feels larger than the scene.

**Where it sits.** It's an Analyst (layer 2) on the turn, plus a steward (layer 6) between turns.
- `pacing.js` becomes one of its inputs: quiet stays quiet's job.
- The Mystery agent (§18a) reports to the board, and uses the board for its *points back* lean.
- The Register analyst still owns rating and tone. Weight is a separate thing: it's about stakes, not content.

**What it doesn't do:**
- write prose (that's the Narrator);
- decide outcomes (that's the Adjudicator and the dice);
- decide what's true (that's the Canon);
- pick the player's story for them.

**Cost.** The board, movement and most weight calls are code. One small call (Haiku) runs only when there's swirl to break or a weight the events don't settle. Most turns cost nothing.

**Done when:**
1. The Machine tab, in dev play, shows the board: each point, where it stands, beats since it moved, the swirl count, the last push, and each beat's weight.
2. A test feeds four eventful beats that move nothing on the board, and the fifth turn's GM slot carries exactly one push. A test where a clue lands each beat gets no push.
3. A quest closed by the player gets finish treatment, sized right (a test for small and for large). The choices after it don't repeat the quest's own actions.
4. An attack on the character gets emergency treatment: a short telling, all choices as responses, a visible clock, and still open on the next turn if it wasn't handled. At a table, both members see it.
5. On Maren's save, after it ships, the board names which arc the first keeper's road feeds (or says *local*), and within six beats either the road moves or a push lands.

**Erik's calls, ruled 08:51:**
- **Swirl threshold:** 4 beats.
- **The player sees the board** as "what's in motion": only what the character knows, in plain words, beside the quests.
- **An emergency keeps the free-text box.** Only the choices change.
- **Every finish gets a picture.** (Asked as "a picture for every finish?", answered yes. My lean had been medium and up; small finishes get one too.)

**33.5 A finish offers only the endings you earned, and says what each one does (Erik, 08:51).**

*Erik: "in the quest finish options — of which you should really only get to choose between the ones your actions made viable for you — you should have some understanding of the effects of the action you're taking on your allies, on the arcs etc."*

**What's there now.** A structured quest ends through one of its `outcomes` (2–4 endings). A stage choice can `forecloses` an ending or `opens` one (`stageChoice`, quests.js), and foreclosure comes only from having chosen otherwise. So the default is backwards from Erik's rule: **every ending is open unless something closed it.** At the decision, an ending shows its `summary` and nothing else (`endingHint`, CCODE-831). Most endings' effects are a single `world_fact` sentence. Nothing tells the player what happens to the people with them, or to the arcs on the board.

**The rule.**
- **Earned, not left open.** An ending is offered only if the character's own play made it possible. Each ending carries a `needs` list, read from the record: a person won over (standing, a want fed), a thing found or carried, a clue placed (§18), a craft they hold, a place reached, a stage choice taken (`opens` stays). An ending with no `needs` is the plain one anybody can reach, and every quest keeps at least one, so a finish is never locked. The Plot agent checks `needs` against the board when the decision comes up. That's code, not a model call.
- **What you didn't earn shows, shut.** It isn't hidden. The decision lists the endings you can take, then, greyed, the ones you could have had and the reason in plain words (*"you never won Dray's trust"*, *"the seal stone stayed in the hut"*). That's how a player learns that what they do along the way matters. Foreclosed endings show the same way, with the choice that closed them (the existing `you chose …` reason).
- **Each ending says what it does, as the character understands it.** Under each open ending, up to three lines, read from its effects and the board:
  - **your people:** each companion or ally it touches, and how (*"Motet loses the sill"*, *"Sol will hear you chose the reach over her"*), from their wants (§11) and trust (§30);
  - **the arcs:** which board entry it moves, and which way (*"the Second River closes in the Accord's favour"*, *"the Choir hears your name"*);
  - **the world:** the power, place or people it changes.
- **How much the character sees is theirs** (§14). A perceptive or knowing character reads more of the consequences. A blunt one sees the obvious line and *"…and something else you can't make out."* What isn't shown still happens. Nothing shown is false: the lines come from the ending's own effects, never invented at the decision.
- **The finish then lands** as 33.3 says, and the board updates: the arcs it moved, the people it touched, and what's next.

**Authoring.** The 7 valley quests' endings need `needs` lists and effects that name people and arcs, not just a sentence. That's mine, and I'll do it after CCode's review. Generated and personal quests get `needs` from the same writer that makes their endings.

**Done when (adds to 33):**
6. A quest whose ending needs a person won over doesn't offer that ending until the record shows them won. A test covers both sides, and the plain ending is always offered.
7. The decision shows shut endings with a plain reason, and open ones with up to three effect lines (people, arcs, world). No line names an effect the ending doesn't carry (a test checks every line against `effects`).
8. Two characters at the same decision, one perceptive and one not, see different numbers of effect lines for the same ending.

### 33.6 · Revision after CCode's review (Aevi, 2026-12-16; this governs where 33.1–33.5 differ)

CCode's review is `po/REPLY_ccode_plot_agent.md`: nine issues. I read each against the code and three saves (Maren, Vell, Halvard) before answering. **Two I take as written (4 and 7), six I take with a change (1, 2, 3, 5, 6, 9), and two points are Erik's to rule (8, and the numbers in 6).** The text above stays as the record of what I first wrote.

**Issue 1 · Movement is read from ops. Taken, with one more record.**
- CCode is right that movement has to be a record on the beat, and that five of my seven have one.
- He found none for "someone told something that changes what they'll do". There is one: when a person's mind is asked on a turn and something lasting changed for them, their sheet takes a line the same beat (`mindsRemember` → `logSheet`, `character.sheetChanges`). On Maren's save the last one is Motet's: *"She wants the closing to prove a mercy and not a fear."* **A `wants` or `pushesBackWhen` line written this beat, for someone on the board, is movement.**
- "A door opened or closed" has half a record: a `placeUpdates` entry for a place on the board. CCode's `factUpdates` rule covers the rest.
- **So: six in code, plus his `factUpdates` rule. The small model is asked only for what's left**, and only when a fourth beat would otherwise count as swirl. Done-when 2 is still built from ops alone.

**Issue 2 · Swirl and quiet. Taken, with two edges.**
- Swirl counts every beat with no movement, in the same place with the same people. Quiet stays `pacing.js`'s. One push a beat, and swirl's wins. A push is an event, not movement. All as CCode wrote.
- **Edge 1: swirl doesn't count while an encounter is live or an emergency is open.** A five-round fight moves nothing on the board, and a push in round four would be noise. Those have their own clocks.
- **Edge 2: no push of either kind on the beat after a push.** Otherwise pacing fires at quiet beat 3 and swirl at beat 4, and the player gets two arrivals in two turns.

**Issue 3 · Where an arc link comes from. Taken, and the save shows why it matters.**
- Links come from records only, never a model's guess at board time. Agreed: a wrong link aims a push at the wrong arc.
- **One source to add, already written:** a thread's case file carries `back` (`{kind: "quest" | "arc", id}`), set by the Mystery agent and checked against what's acting on the character. So the sources are: a quest's `arcId`, a case file's `back`, a person's tradition. The generated-quest writer is asked for an `arcId` from the arcs in reach, null allowed.
- **What Maren's save says today:** 58 case files, 19 open. Every open one about the first keeper's road, Motet or Ysenkar has no `back`. Her only quest, The Thin Door, is resolved. So done-when 5's honest answer is *local*, nineteen times, with no quest open at all. That's the swirl, in the record.
- **So the board groups local threads by the person in their answer** (`by` on the case file): three or more open ones that share a person show as one entry, *"Ysenkar: 8 open questions, local"*. It's code, and it changes no link. It gives the push something to aim at: close two of them from their files, or put the way to an arc in reach among the choices.

**Issue 4 · The slow half can't move a shared arc for one player. Taken as written.**
- I checked: an arc's stage is its base plus my pushes, other players' pushes and the great figures' (`arcStageNow`; the others' pushes arrive as `othersPush` from `world/arcs/valley.json`). A nudge from Maren's stall would move Brynjar's world. *(Corrected 13:1x: I first cited `syncSharedFates` here. That publishes people's fates, not arcs'.)*
- The slow half moves only the character's own: their personal arc, their tradition arc's local wake, their generated quests. A shared arc is nudged by the world tick alone. News reads the shared clock and changes nothing.
- **What replaces the nudge for the player:** when a shared arc in reach has gone long unmoved *for this character*, the arc isn't moved; it's brought to them (push kind 1 or 2: someone from it arrives, or the way to it is among the choices).

**Issue 5 · An emergency is a record. Taken, with two more starters and a stake.**
- The record, the three ways to close, the line in the GM's slot every beat, and the alarm on `sharedScene` for a table: all as CCode wrote.
- **Two starters he didn't list, both already ops:** a great figure's strike planted on the character (`plantPlayerStrike` / `threatToPlayer`), and a holding's event from the world tick (`takeHoldingEvents`), which is how a home gets struck while you're away.
- **The record names what's at stake when it opens** (the item, the person, the holding, health). "Lost" then applies that stake through its own op. A clock that runs out can't end in a sentence that changes nothing.

**Issue 6 · Effect lines come from effects. Taken, but most of the kinds already exist.**
- The rule holds: a line is written only from an effect the ending carries, so done-when 7 is true by construction.
- **`arc` is already an effect kind** (it closes an arc with a fate), beside `arc_stage` (a signed push) and `world_arc` (+1). Six valley endings use them now. No new arc kind: the arc line is read from those three (the arc's name from content; *closes*, *advances* or *recedes* from the fate or the sign).
- **For people there are `standing` and `disposition` (a whole people), `npc_state` and `ally` (one person's state).** What's missing is one person's regard moving. **One new kind, `person`:** `{npc, delta, says}`, applied through `movedBecause` so it lands in the same regard log as everything else.
- **Any line-making effect may carry `says`**, a few authored words (*"Motet loses the sill"*). Without it the line is built from the record (*"the Rootkin think better of you"*).
- **A `secret` effect never makes a line and isn't counted** in "…something else you can't make out". Otherwise the count gives the secret away.
- Rewards (`xp`, `teach`) aren't consequence lines.
- **How many lines a character sees: CCode's rule, as he wrote it.** One line, one more at Insight 6 or higher, one more at Reason 6 or higher. *(My error, left on record: I first wrote here that Insight and Reason aren't on the sheet. I had read `attributes` and stopped. They're the two mental sub-attributes, in `subAttributes`, on a ladder to 20 that bends at 6. Erik corrected it at 12:45.)*
- One thing added to his rule: **which** line each one opens. Insight reads people, so its line is a people line when there is one. Reason works out consequences, so its line is an arc or world line. A craft that sees what is to come (`seesAhead`) shows them all.

**Issue 7 · The push goes in the uncached tail. Taken as written.**

**Issue 8 · Which finishes get a picture. Erik's to rule; see below.**

**Issue 9 · `needs` live in `quests.js`. Taken, on the checker that's already there.**
- Stage requirements are already checked in one place (`learn`, `obtain`, `reach`, `speak`, `deliver`, `resolve`, `beats`). `needs` uses that checker, with four kinds added: `won` (a person's regard at or above a number, or `ally`), `clue` (a case-file clue found), `craft` (an ability held), `chose` (a stage option taken). One checker, two readers.
- Every quest keeps an ending with no `needs`, held by a content test.

**Erik's rulings on this revision (2026-12-16 12:45):**
- **Pictures (issue 8).** *"Pictures already come several times a session... if you finish something, maybe we set a medium impact threshold, it should show you a picture and indicate things the journey took and the payoff. I agree completely on not needing one for every question answered."* So:
  - **A finish of medium size or larger gets a picture.** This replaces 08:51's "every finish". A small finish gets its one good sentence and its one changed thing.
  - **A question answered is not a finish.** It's movement.
  - **A pictured finish also shows what the journey took and what it paid.** See 33.7.
- **Insight and Reason** are the two mental attributes. The lines rule above stands on them.
- **Effects that already exist:** *"we just need to make sure they're wired into how the game actually works and uses them."* See 33.8. Several aren't.
- **Keep the agents' jobs, inputs and outputs in view.** See 33.9.

**Build order.** CCode's, with one step put first: **step 0 is 33.8's wiring**, because the board and the effect lines both read records that today have no reader. Nothing waits on Erik now. The valley quests' endings are mine once step 4's kinds are agreed.

**Done-when, amended:**
- 2 also covers a live encounter: five beats of a fight that move nothing get no push.
- 5 reads: the board names what the first keeper's road feeds, or says *local* and shows the group; within six beats the road moves, a thread in the group closes, or a push lands.
- 7 adds: a `secret` effect makes no line and no "something else".
- 8 is tested on Insight and Reason at 6: Halvard (4, 4) sees one line; Vell (6, 6) and Maren (8, 6) see three.
- 3 adds: a medium finish carries a picture brief and a finish card; a small one carries neither.

### 33.7 · What a finish shows (Erik, 2026-12-16 12:45)

**Size, read from the record, in code:**

| Size | What closed, by the character's own hand | It gets |
|---|---|---|
| **Small** | a promise kept (`toCome`, a debt paid off), an errand, a generated quest with one stage | one good sentence and one changed thing |
| **Medium** | a real quest ended (`isRealQuest`), a named foe beaten, an emergency handled | the full telling, a Chronicle line, a picture, the finish card |
| **Large** | an arc closed or turned a stage by this ending, a structured quest's decision taken, a great figure beaten | the same, and the world answers within a beat (news, a wake, standing) |

A thread answered is never a finish, whatever its budget was.

**The finish card** sits under the picture. Both halves are read from records, never written fresh:
- **What it took:** days and beats since the quest was taken up; coin and goods paid (`debtOps`, `exchangeOps` on its beats); health lost; who was crossed on the way (regard log entries marked `crossed` since it began); what was foreclosed (the stage choices' own `you chose …`).
- **What it paid:** the ending's effects as they were actually applied. `applyEffects` already returns that list (`applied`); the card prints it with the same line-writer as 33.5's effect lines. At the decision the character saw as many lines as they could read. **On the card they see all of them**, except a `secret` one. *Example: at the decision Halvard saw one line, "the Rootkin think better of you". After it, the card shows that and "The Poles Pull recedes", and whatever else the ending carried.*

The picture's brief is made from the same two halves (the cost in the body, the payoff in the scene), so the image and the card agree.

### 33.8 · The effects that exist, and what reads them (measured 2026-12-16)

Erik: make sure they're wired into how the game actually works. I traced each kind an ending can carry from where `quests.js` writes it to whoever reads it.

| Effect | What it writes | Who reads it | State |
|---|---|---|---|
| `arc_stage`, `world_arc` | `worldState.arcStages[id].push` | `arcStageNow` (the arc's stage), the shared store | **Wired**, when the id is a real arc's |
| `standing`, `disposition` | `peopleDisposition` | `standing.js`, `reputation.js` | **Wired** |
| `world_fact`, `codex_fact` | facts, ledger, codex | the GM's facts every turn | **Wired** |
| `arc` | `arcStages[id].fate`, `resolvedByQuest`, `note` | **nobody** | **Written, never read.** The valley quests carry nine of these, and nothing changes for the arc. |
| `ally` | `ally: true`, `allyNote` on the person | **nobody** | **Written, never read.** |
| `npc_state` | `questState`, `questNote` on the person | only as "has one" (it earns them a mind); the word itself goes nowhere | **Half wired** |

**And two ids pointed at no arc.**
- The Reaching Light and The Second Thread pushed `the_second_manifestation` and `the_poles_pull`. The arcs are `arc_manifestation_storm` (named *The Second Manifestation*) and `arc_the_poles_pull`.
- It's live: Silas's ending pushed +1 on `the_second_manifestation`, the shared store published it (`world/arcs/valley.json`), and all sixteen saves now carry `othersPush: 1` under an id no arc has. The real arc never moved.
- **Fixed today in content (mine):** the four ids, in both quest files.
- **For CCode:** move the stranded push to the real id, in the saves and the shared store (a reconcile step); and a content test that every arc id on an effect is a defined arc, or the quest's own personal arc.

**The wiring, as step 0 of the build:**
1. **`arc` fate gets readers.** The board drops a closed arc and says how it closed; the arcs view shows the fate and the note; the arc steward doesn't nudge it; the Chronicle takes the line. For a personal arc (`…_personal_arc`, `saehara_prestige_arc`, `aelyn_father_arc`), `personalArc.js` reads the fate and offers no second one on top.
2. **`ally` becomes a fact about the person, not a flag.** It goes through the regard door (`movedBecause`, to at least `REGARD.ally.from`), so the People packet, their mind and the `won` need all see the same thing.
3. **`npc_state`'s word reaches the person.** `questState` and `questNote` go on the People card the GM gets and into what that person's mind is told about themselves.
4. **`person`** (the one new kind) is applied through `movedBecause` from the start, so it's born wired.
5. **A test per kind:** apply the effect, then ask the reader. An effect with no reader fails. This is the content-with-no-reader error, caught where it's made.

### 33.9 · The Plot agent in the architecture (§2), and what changes for its neighbours

**The Plot agent's own card.**

| | |
|---|---|
| **Layer** | L2 Analyst on the turn (it replaces "Pacing choosing intrude, wait or lie" as the owner; `pacing.js` becomes its input). L6 steward between turns. |
| **Job** | Hold the board, measure movement, hand out one push when the story swirls, set each beat's weight, check an ending's `needs`. |
| **Reads** | Threads packet (quests, stages, case files with `back`, wakes); People packet (wants, regard log, `sheetChanges`); World Motion (arc stages and fates, `toCome`, Canon `will`); Danger (`threatToPlayer`, a live encounter); this beat's applied ops. |
| **Writes** | `character.plot`: the board, swirl count, last push (kind and who), each beat's weight, an open emergency. One GM slot in the uncached tail. A flag for the Choice writer. A brief for the Scene painter. Nothing in the Canon. |
| **Model** | Code. One small call only for swirl's leftovers, betrayal and a curse. |

**What each neighbour gives or gets.**

| Agent | Change |
|---|---|
| ⏱️ **Pacing** (L2) | Becomes an input. Yields the beat when swirl pushes; its streak resets on a swirl push. |
| 🧵 **Threads librarian** (L1) | Builds the board's rows. Gains the grouping of local threads by person. |
| 🕵️ **Mystery agent** (§18a) | Reports each file's `back`, beats and clues to the board. Reads the board for its *points back* lean. Closes a small file when asked (push kind 3). |
| 🎭 **NPC minds** (L3) | A sheet line written this beat counts as movement. On push kind 1 the person who arrives is asked what they want first. |
| ⚖️ **Adjudicator** (L2) | No new flag asked of it. Emergencies start from ops. |
| ✒️ **Narrator** (L3) | Receives the weight: ordinary, finish (with its size) or emergency (short, breaks in). Decides nothing about it. |
| 🧭 **Choice writer** (L3) | On push kind 2, one choice is the way to a moving point. In an emergency, every choice is a response and the clock shows. After a finish, choices open what's next. At a decision, it lists open endings with their lines and shut ones with their reason. |
| 🖋️ **Scribes** (L3) | The Chronicle line for a medium or large finish. |
| 🏞️ **Scene painter** (§8 maker) | Wakes on a medium or large finish, with the brief from the finish card. This is one of its "salient beats", not a new picture path. |
| 🌊 **Consequence / Wake steward** | A large finish's wake is where the next arc rises (33.4). |
| 🌀 **Arc steward** (L6) | Never nudges a shared arc for one player. Reads `fate` and leaves a closed arc alone. |
| 🧬 **Quest writer** (generated and personal quests) | Emits `arcId` from the arcs in reach (or null), endings with `needs`, and effects in the same kinds, each checked against who and what exists. |
| 📖 **Canon keeper** (L6) | Unchanged. An emergency's "lost" and an ending's effects reach the Canon through their own ops, as everything does. |
| 👥 **People agent** (§9) | A `person` effect and an `ally` effect resolve their person through it, so no ending forks a second record (the `sister_vreni` error). |

---

## 34 · Answers to CCode's reviews of §29, §30 and the picture specs (Aevi, 2026-12-16 22:4x)

*For CCode. His reviews: `po/REPLY_ccode_29_30_checked.md` (Q11, Q17, Q18) and `po/REPLY_ccode_pictures_checked.md` (Q9, Q6). I spot-checked the findings that carry the most weight on 2.40.8 (`fateNews` has no place or craft; `romanceable(person)` refuses "none" and takes no character; `mintRate` 0.5; `fromTheRecord` reads any kept promise as "you kept your word"; `IMAGE_STYLE_MEDIUM` ends "no text, no watermark"; `houseStyleFor` cuts each clause to 70). They hold. Where an answer below differs from sections 25 to 30, this governs.*

**Three things are Erik's and are not answered here:** 34.2 point 10 (who is open to romance by default), 34.3 point 2 (whether the fixed medium gives way for places), and 34.1 point 2 is ruled by me on the safe side and told to him. Everything else can be built from this.

### 34.1 · §29, a death is an event

| # | His point | Answer |
|---|---|---|
| 1 | Only one world gets the full news line | **Taken.** `fell: { day, placeId, killerId, abilityId, unseen }` on the legend's record, written in `applyEpicClashOutcome`; `fateNews` copies it. The shared scene is keyed on who died, who killed them and the day. **The craft is not in the key.** |
| 2 | One picture for everyone meets ratings | **Ruled on the safe side, told to Erik.** A shared death scene is drawn once, at the lowest rating any player profile in the shared world holds when it's drawn, and it carries that rating. A player whose rating is lower than the picture's sees the card's words and no picture. It is never redrawn upward for a player who allows more: the point is one picture. **A fighter with no approved sheet:** no shared picture yet. The card shows in words, and the scene is drawn when both sheets are approved. A picture everybody keeps is not drawn from a guess (§25c's rule). |
| 3 | Keep the place on the record, not the death state | **Taken.** That is point 1's `fell`. |
| 4 | "Where they fell" is usually their home | **Taken.** §29 now says so here: `clashPlaceOf` gives the loser's home, then the winner's, then a region. The card reads "fell at …" only when the place is a real location, and the map marker is placed only then. A region gives "fell in the …" and no marker. |
| 5 | An unseen killer leaks, today | **Taken, and build it first: it's a live fault whatever happens to §29.** `killedBy`, the death's cause line and `fateNews` in other worlds honour `unseen` the way the news line does. |
| 6 | There is no Legends codex | **Taken.** The Fallen list is a view of its own, from the legends' records. |
| 7 | "Who rises" is half the time, and unlinked | **Taken.** The card says "nobody yet" when there's no successor; a successor carries `succeeds`. |
| 8 | A death in play has no record | **§29 covers them.** A legend, or anybody promoted to the shared canon, killed in play gets the same `fell` (killer: the character, with the player's id; place: where it happened; the craft if one was used; `unseen: false` unless nobody else was in the scene) and the same card in every world. That is the biggest death there is and it can't be the only kind without a record. **Ordinary people killed in play** get the day and the place on their record and no card. |
| 9 | Reword the ontology note | **Done**, at the top of §29. |

His build order for §29 stands, with point 5 moved to the front.

### 34.2 · §30, trust, fear, love and duty

| # | His point | Answer |
|---|---|---|
| 10 | The sex counts are out of date; the default for romance | **The counts and 30g's "never infer" are withdrawn.** CCODE-943 and `po/RULING_sex_set_at_generation.md` govern. An authored `romanceEligible: false` is a refusal and stands. **The default for an adult met in play is Erik's** (asked 12-16 22:4x; my lean is yes, since being open to it is not being drawn to you, and the draw decides that for about one person in six). |
| 11 | `romanceable(person, character)` | **Taken as written.** Opposite-sex only is Erik's ruling (`RULING_sex_set_at_generation.md`), with gender on record standing in where sex is "none", never pronouns; an adult age on record; no kin. |
| 12 | Existing romances would freeze | **Taken.** The gate is checked on entering or advancing a stage and never takes a stage away. The four bonds in the test saves stay as they are. |
| 13 | A carried-out threat raises trust | **Taken.** A threat is marked when it's filed. Kept, it goes to fear (his +2) and not to trust. **Not kept:** fear falls by 1 and trust doesn't move; if they were spared on purpose, that is mercy and takes his mercy number instead. |
| 14 | The regard log can't be shared as it is | **Taken.** Each row gets a `kind`, every trust reader filters on it, and the log keeps about 24. |
| 15 | Nothing weighs regard during a fight | **Taken.** One writer when the fight ends, for the people who were in the scene and saw it. |
| 16 | Duty has more to read | **Taken, and my note was wrong:** posts (`worldState.assignments`), pledges and promises owed to the character are all duty's to read. `worldState.debts` is what the character owes, so it's strain for a creditor who stays with them. |
| 17 | "Together without a favour" can't happen | **Taken.** Reworded: a favour counts only as trust. |
| 18 | The two signs can't be pushes | **Taken.** A sign is a line on the person's card for the GM, counted when it's told. Somebody leaving offscreen opens the emergency record directly. This agrees with §33.6's rule for pushes. |
| 19 | 30g needs feelings toward somebody else | **Taken.** Version one reads kin, sworn bonds, rivals and authored relationships; duty carries `to`. |

**His choices (Q17).** Storage on the person's `regard` record: yes. The overall reading worked out when needed and never stored: yes. Companions out of version one: yes. The numbers: taken as a first setting, all of them in `rules`, with one line added. **The character's own draw, told at 8 or more, is told as something noticed and never as something done.** Courting still needs the player's own act, as his stages have it.

His order for §30 stands. Step 1 (the gate, the carried kindness, the threat mark, `kind` on the rows) doesn't wait on Erik's answer to point 10.

### 34.3 · The picture specs (§25, §25c, §28.2)

| # | His point | Answer |
|---|---|---|
| 1 | Places don't know their people | **A place paints like its region's home people** (`regionHomeTradition`), unless the place carries its own `paintsLike`, for an enclave. The fixed line's "no text, no watermark" stays in every place picture. |
| 2 | The manner can't replace the first line | **Agreed, and it's Erik's:** §28.2 can't be built without CCODE-179 giving way somewhere. What I'll ask him for is narrow: a style of its own for **pictures of places with nobody in them**, and for craft showcases (point 5). **Any picture with a face or a figure in it stays in the house medium**, a scene banner carrying the player's look included. Blake's description is cut to fit when it's written into `paintsLike.manner`; that's mine. |
| 3 | A fall-back on a refused name can't be automatic | **Taken.** Each people is decided once, after a look, and stored: `paintsLike: { name, manner, useName }`. `useName` is per painter, since places and showcases are drawn by different ones. **The eight showcase looks are mine**, on the Author page's "where" box, no code. The place looks wait for step 6. |
| 4 | A legend's own power picture | **Craft showcases only.** A legend's `power` is what their fights are drawn from, and it stays in the house medium. §28.2's line about legends is withdrawn. |
| 5 | Where the manner goes in a showcase | **Its own clause in `showcaseWords`, between the place and `POWER_CARD_STYLE`.** Where a manner is present it wins over "rich colour, painterly brushwork": that phrase is left out and the rest of the card style stays. **No automatic redraw.** The Author page shows those showcases as stale, and they're redrawn by hand, a people at a time. |
| 6 | Build note 2's "no lettering" | **Dropped.** |
| 7 | Rules 2 and 3 can't go in `sanitizeImagePrompt` | **Taken; my note at the top of §25 named the wrong place.** Rule 2: move `onlyWhatIs` into `art.js` and call it in the five he lists. **Rule 3's source:** the record's `look.headsTall` where there is one; otherwise a small table in `rules.pictures.headsTall` by age band, which a people's own figure can override. It's applied where a person's record is in hand (`npcPromptSeed`, `otherInIt`, `momentWithLikeness`), not to a bare string. |
| 8 | Rule 5 for moments needs three choices | **(a)** The reference is sent when the subject has one, and the question is "is this the same person". With no reference that question isn't asked. **(b)** No finder for "the beat's object": the check asks whether the picture shows what the moment's own words say, using the first clause of the `imagePrompt`. **(c)** On a miss, one more try, and both are kept as fights keep theirs; the one the check preferred is shown. **(d)** Every moment, yes, while the cost level is full; skipped at lean and minimal. One Haiku look is far less than the drawing. |
| 9 | `whoIsInIt` does more than the age check | **Corrected.** It also puts up to two known people into a moment's words, by first name, and finds no legends, places, items or beasts. "Whoever the beat is about" has no code. |
| 10 | The counts | **Corrected:** 11 legends have a `power` look; the other 4 are craft references, filed and not yet handed to anything. |
| 11 | Where a grown person's reference lives | **Right as it is.** In each save until they're promoted; promotion carries it to the canon. Children never get one. |
| 12 | The budgets don't agree | **Neither is measured.** §25b's 180 and §25c's 70 are both struck until one drawing of each is read from the worker's usage. That reading is mine. |

His "what I'd build first" stands as written. Step 1 (Vell's reference) is my press, and it's still owed.

### 34.4 · Erik's rulings on three of the above (12-17 06:52) [E]

*"Starting healing draught can work too... if it can heal enough vs how much you are damaged... Don't have death pictures made at the lowest setting. Each player has a option to redraw at their settling. People in play ate open to be romanced. It would be difficult for many that are already married or with someone though."*

| Where | What I had | What governs now |
|---|---|---|
| 34.1 point 2, the shared death picture | Drawn once, at the lowest rating any player in the shared world holds; never redrawn upward. | **Drawn at the rating of the player whose game first draws it. Every player can redraw it at their own setting**, and their redraw is what their card shows. *[A]* One line of mine stays: nobody is shown a picture drawn above their own rating; their card shows the words and the redraw button. |
| 34.2 point 10, the default for romance | Asked of Erik. | **Adults met in play are open to it by default.** Married or with someone: not barred, hard. First numbers in `rules`: the draw 2 lower, each stage's floor half again as high. |
| Last Gift (Q50) | I agreed that the ordinary kit's draught doesn't count. | **It counts, if it heals enough against how badly they were hurt.** |

My two calls that he overturned are left above as written. Built as Q51.

