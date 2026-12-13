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
3. **One cast, one truth.** Every person, place and claim has one record (`table.cast`, `facts`, `claims`). Agents look things up before they name them.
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
| 📖 **Canon keeper** | What a player made that becomes shared canon; authored ground wins; reconcile old saves | `canon.js`, `reconcile.js`, `corrections.js` |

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
