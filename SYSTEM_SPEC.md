# SINGULARITY — System Specification v2.0

| | |
|---|---|
| **Status** | `round-2-complete + BATCH-11 build` — Aevi (PO) authored the DESIGN + CONTRACT layers; CCode ROUND 2 (v1.8.26) substrate-verified every claim; **BATCH-11 (v1.8.105–118, 2026-07-18) added Law 16 + §23 (the Wiring Contract, machine-gated), SNG-145 intent gates (§11), SNG-148 waygates (§9), the 146a–c/f multiplayer fixes (§18), and 147a/d skill-integrity (ratcheted in `npm test`).** |
| **Supersedes** | System Specification v1.0 (which predates the great circle, traditions, domains, the generative world, shared canon, and ~20 of the 38 engine modules) |
| **HEAD verified** | **v1.9.276** (2026-08-30) · confirmed against origin: **236 engine modules** · **84 core rules files** · 184 locations / 56 regions · 432 abilities / 26 traditions (+3 folk) · 44 combinations · 41 NPCs · 9 companions · 58 random-encounter entries. **Count freshness is now machine-gated** — `tests/wiring_audit.mjs` fails the build when this line drifts from HEAD (the 38/137-era drift, found by BATCH-11 §0, must not recur silently). | <br>⚠️ **TWO ABILITY COUNTS EXIST AND BOTH ARE RIGHT: 378 AUTHORED, 387 LOADED.** ⛔ **The gap is the MARTIAL FLOOR** — the nine crafts authored in `rules/martial_paths.json`, synthesized by `engine/martial.js` and joined to the catalogue by SNG-345 (§37.2 names all nine). **It is NOT "minted braids and generated crafts" — that was my guess, it was wrong, and it survived here for three weeks after §37.2 was corrected. A document that states the true version in one section and the false one in its own header is not a corrected document.** §44.3 counts authored; §37.2 counts loaded, because that is what a reader actually resolves against. Reconciling them to one number would make one of the two claims false.
| **Authoring rule** | Aevi owns §2 (laws), §4–§18 (design + contracts), §21 (process). **CCode owns implementation detail** — module APIs, signatures, dispatch, data flow — marked `[CCODE]`. A claim in this document that contradicts HEAD is a **bug in this document**; report it. |

> **How to read this.** This is the *contract*, not the code. It states what each system is **supposed** to do and what must remain true. Where it says `[CCODE]`, the implementation is authoritative and CCode fills it. Where it states a **law** or a **floor**, the code must conform — not the other way round.

---

## 1. Vision
A single-player-and-family tabletop RPG run by a language model, in a world whose *physics is disposition*. The engine owns truth; the model owns voice. The world grows through play, remembers what you did, and can be shared with the people you love at their own content ceiling.

---

## 2. Design Laws (non-negotiable)

*Laws 1–8 are from v1.0 and stand unchanged. 9–14 are earned — each was learned by a real failure this cycle and is named with the failure so it is not re-learned.*

1. **The model never rolls, never decides outcomes, never edits state freeform.** It narrates engine receipts and proposes typed deltas the engine clamps. Every feature that touches state follows: **GM proposes op → engine validates/clamps → state changes.**
2. **Everything specific is content; the engine stays generic.** Locations, abilities, items, NPCs, events, companions, regions, quests, traditions = JSON/MD in `content/packs/` + a manifest entry. **Engine code never hardcodes content.**
3. **Additive-only schemas.** Every record carries `schemaVersion`. New fields ship with defaults and a `migrate()` step; fields are never repurposed. **Old saves must always load.**
4. **Permanence over novelty.** Scene state, NPC registry, place memory and codex are authoritative fact fed to the GM every turn. Additions are generativity; **contradictions are errors.** On doubt, keep the previous state.
5. **Graceful degradation everywhere.** Any AI failure yields a playable partial (salvage → fallback → error card with retry + preserved input). A hiccup never blocks play or loses player text.
6. **The game learns the player, not just the character.** Behavioural tendencies accrue and feed mechanics — aptitudes with bonuses *and* costs.
7. **Shared-world concurrency law.** A client writes only files it exclusively owns (its character, its profile) plus **append-only** ledgers with SHA-conflict retry. Region state is written only by world-tick consolidation.
8. **Secrets discipline.** Anthropic key and GitHub PAT live in localStorage only, never in a committed file. **This repo never touches the ErikIAm pipeline.**
9. **⛔ NOTHING COMMITS BEFORE THE PLAYER CONFIRMS.** *(Learned: creation imposed the domain, derived abilities from the imposed domain, and assigned a background outright — three symptoms of one missing boundary.)* Any multi-step choice accumulates in a **draft**; everything stays re-choosable; the player confirms; only then does state commit.
10. **⛔ CONTENT THAT IS NOT IN A MANIFEST DOES NOT EXIST — AND THAT MUST BE A BUILD FAILURE.** *(Learned: the manifest listed 6 of 89 locations and the live game ran on **six locations** for weeks, silently.)* The loader is a whitelist. CI must fail on: an unlisted file, a manifest path with no file, **and a `provides.*` key the loader does not handle** (which is how authored quests silently never loaded).
11. **⛔ READ THE SCHEMA BEFORE AUTHORING; READ ORIGIN BEFORE SPECCING.** *(Learned: 66 locations authored against a remembered `poleIntensity` shape; a whole batch specced on a premise that was already false at HEAD.)* Measurement precedes assertion — see §21.
12. **LOWER LAYER WINS.** Runtime > code at origin > ship reports > docs > this document. When they disagree, the lower layer is true and the higher one is a bug. The authenticated API is truth; **the raw CDN lags ~30s and is not.**
13. **THE FLOORS ARE ABSOLUTE AND RATING-INDEPENDENT.** See §17. No setting, ceiling, GM op, correction, promotion or lens may cross them.
14. **A repair is not an advance.** Self-healing tools (§13) fix what is *wrong*; they never grant power. Power comes from play.
15. **⛔ DESIGN CANON LIVES IN CONTENT, NEVER IN THE BACKLOG.** *(Learned: the gambit definition and the multi-mode challenge design were authored on 2026-07-06, lived only in `SPEC_BACKLOG.md`, and were **destroyed by a backlog rewrite**. The number SNG-049 was then reused for something else. Only the content-pack files from that session survived.)* **`SPEC_BACKLOG.md` and `ALERT.md` are for WORK ITEMS. Design canon — definitions, laws, principles, playtest findings — belongs in `content/packs/**` where it is versioned, loaded, and CI-checked.** A finding that exists only in a work-tracking doc is one rewrite from oblivion. Self-healing tools (§13) fix what is *wrong*; they never grant power. Power comes from play.
16. **EVERY CAPABILITY DECLARES THE PATH BY WHICH A PLAYER REACHES IT.** *(Ratified by PM 2026-07-18, BATCH-11. Learned: `challengeTypes` — 45 values across 285 abilities, schema-valid, CI-green, and read by nothing. And the PO, auditing her own engine, could not tell which capabilities reached the GM without reading `app.js` line by line.)* The GM context is a **declared registry** (`engine/gm_registry.js`), not an emergent assembly. A capability ships complete when its whole chain is stated: **engine → consumer → registered → reachable → contracted** (§23). Registration is what makes a capability real to the model, and the build verifies the registry against the code (`tests/wiring_audit.mjs`).

---


## 2b. Cadence Intent (SNG-236 — the game must DO what it intends)
The system's intended EXPERIENCE cadence — how often a player should hit recognizable encounters, meet
epic/legendary figures, be offered growth paths — is documented as TESTABLE intent in **`po/DESIGN_INTENT_cadence.md`**
and VERIFIED by the Playthrough Auditor (`tests/playthrough_sim.mjs`, SNG-236). This exists because a devoted
level-25 character (Silas) reached endgame having met ZERO epics and hit ZERO recognizable encounters — a
built-but-silent failure no test caught. The rule this establishes: **a system that is BUILT must be PROVEN to
OCCUR at its intended rate, per playstyle, in CI — not discovered missing by a human at level 25.** The auditor
reads the live dials (`epicRate`/`minEpicGapDays` in worldtick.js, encounter-weight coefficients in
random_encounters.js) as the single source of truth and fails the build when a cohort falls below an intent
floor. Behavioral complement to the Wiring Contract (§23): the Wiring Contract proves the paths CONNECT; the
Cadence Auditor proves the experience HAPPENS.

## 3. Architecture

```
index.html ──> app.js  (all UI, screens, creation, play loop, sidebars, wheel)
                 │
                 ├── engine/*.js        38 modules, 363KB — pure logic, headless-testable
                 │
                 ├── content/packs/     ALL specific content (JSON/MD) + manifest.json per pack
                 │     ├── core/        rules/ · abilities/ · schemas
                 │     └── valley/      locations · npcs · companions · encounters · items · lore · events · quests
                 │
                 └── schemas/           JSON-Schema for every content type (CI-enforced — §20)
```

**Module map** — format: **OWNS · API (public exports) · NEVER (the load-bearing invariant).** `app.js` is not in this table — it is all UI + the `applyTurn` op-dispatch loop (§11).

> **This table is the INVARIANTS half only, and it is partial.** It once claimed "all 38 engine modules"; the engine reached 53 and the claim drifted silently — the same failure BATCH-11 §0 caught in the header count, one section lower. The number is deliberately gone from this line: a sentence with no count cannot go stale.
>
> **`ENGINE_MAP.md` is the complete, generated map** — every module, with purpose, player-visible surface, imports, dependents, transitive blast radius, content-schema fields read, and GM verbs served. Regenerate with `npm run engine-map`; `npm test` fails if it stops covering the engine. Read it before changing anything with a large `reach`.
>
> The rows below carry what a generator cannot derive: the **NEVER** invariant per module. Modules still missing a row are held by a down-only ratchet (`modulesMissingFromSpecMap` in `tests/wiring_baseline.json`) so the gap can shrink but never grow.

**Resolution / combat**
| Module | Owns · API · Never |
|---|---|
| `resolve.js` | The **only dice** — d100 resolution + success-chance math + energy spend. **API** `spectrumAlignment, successChance, resolveAction, applyEnergyCost`. **NEVER** lets the model roll or decide an outcome. |
| `armory.js` | The armory (CCODE-445): what a hold's forge and smithy make, what its armory keeps, and gear handed to a body of hands. **API** `armoryTable, armoryOf, makersAt, setForgeOrder, tickArmory, outfitContingent, gearPrice, sellGear, armoryLine, armorySaid, ARMORY_DEFAULTS`. **NEVER** makes gear without the store's material, hands out more than the armory holds or more than one of a kind a head, or outfits a named person — and every number is a stand-in until `economy.armory` is authored. |
| `orderofbattle.js` | The order of battle (CCODE-448): a stance's weights, a band's turn by assignment, an ally's craft by stance and preference, the party's round the GM is told. **API** `stanceTable, stanceOf, slotsFor, hungarian, allocateTurn, allyChoice, rollOdds, partyRound, partyDirective, landsOf, STANCE_DEFAULTS`. **NEVER** rolls its own dice (every odds is `jobCraftsOf`'s, the Jobs tab's) and never changes a fight's numbers — it decides who does what and tells it. |
| `holdwork.js` | Standing work at a hold (CCODE-450): who is put to what the hold needs, what their good days bank, and what the work does while it is done. **API** `WORK_KINDS, workTable, workOf, workersAt, workAt, workMods, assignWork, unassignWork, tickWork, workSaid`. **NEVER** imports (a leaf: `holdings.js` and `jobs.js` both read it), never rolls its own odds (`goodDayOf` is handed in from the Jobs tab's dice), and never offers a kind whose effect is not wired. |
| `field.js` | THE POWER FIELD, evaluated AT A POINT and never interpolated between markers (CCODE-457, extracted from the `exesa_field` prototype before it is deleted). The region vote, the AUTHORED 44 sources as Gaussians where a NEGATIVE strength is a sink, ordered and wild as two accumulators that overlap, patchiness on wild only, meaning from places and roads, and **arc stages that shift the whole field** — "the ground is not where it was authored". **API** `MEMBERSHIP, TERRAIN_FEATURE_FLOOR_DEG, FIELD_KINDS, KIND_LABEL, ARC_EFFECTS, ARC_STEP, PROBE_REACH, loadSources, makeField, fieldDataFrom, arcShift, voteWeight, noise2, lonDelta` — and a field answers `densityAt, naniteAt, meaningAt, strengthAt, sampleWindow, texture, coverage, probe, withArcStages`. **`sampleWindow` IS THE EXTRACTION**: the same evaluator at the world, region and location extents, with the antimeridian unwrapped inside it once. **`withArcStages` returns a NEW field** — the story moving the ground must not move it under a caller still reading the authored world. **NEVER** fetches, bakes or draws, and reads no raster: below `TERRAIN_FEATURE_FLOOR_DEG` there is FIELD detail and no landform at all. **ONE evaluator for all three map tiers**, which is the point. |
| `influence.js` | WHOSE GROUND THIS IS, evaluated AT A POINT the way `field.js` evaluates the substrate (AEVI B2, 2026-10-04). Anchors come from what the powers already carry — seat 1.0, a hold 0.8, a place merely reached 0.55 — and the radius from their own strength, `1.2 + 0.32·√heads`. **GROUND OR NETWORK**: sovereignty, lordship and outlaw_crown hold ground; a guild, an order or a road-band hold people and routes, and painting one as a country would be a lie about what it has. Below `CLAIM_FLOOR` 0.22 nobody holds it; a rival within 15% makes it **contested** rather than held. **API** `ANCHOR_WEIGHT, CLAIM_FLOOR, CONTEST_RATIO, TERRITORIAL, isTerritorial, headsOf, radiusDegOf, anchorsOf, inFrame, makeInfluence, territoryByGround`. **TWO READERS, ONE MODEL**: `makeInfluence().at(lat, lon)` is CROW-FLIES and projection-free, for the globe, where a screen grid would price distance through a distorted projection and could not see the far half of the world; `territoryByGround()` walks a screen grid over `worldglobe.makeGroundCost` so terrain bends the borders. **IMPORTS NOTHING** — the cost surface and the projection are handed in, exactly as `worldtick` hands `divert` to `tickStore`. **NEVER** fetches, bakes or draws. ⚠️ `inFrame` exists because a region extent runs UNWRAPPED while an anchor is ±180: comparing them raw put a power from the far side of the world in Erik's valley, found only by asking the two readers whether they agree. |
| `lenses.js` | WHERE A LENS PUTS ITS MARKS (AEVI B4, 2026-10-04), with no canvas in the room. `isoLines` is marching squares with linear interpolation on the crossed edge and a stitching pass, returning joined polylines — the 0.5 contour of a cone of radius R comes back as a circle of radius R/2, and two separate hills come back as two lines. `stipple` keeps one jittered candidate per coarse cell with probability equal to the field, so DENSITY carries the value and no single dot is a reading; `hexGather` places the same dots on a true hex lattice (rows √3/2 apart) multiplied by `nearness` to a tended point. Both are hashed, never random: the same world stipples identically every repaint, because a field that re-scattered each frame would read as a world that keeps changing. ⚠️ A CONTOUR HAS NOTHING TO DRAW WHEN THE WHOLE FRAME IS INSIDE IT — measured at the Crossing, where the crystal lattice is above the membership line across 100% of the frame — so the painter tints a saturated register rather than leaving a layer empty, which would have claimed the opposite of the truth. |
| `cityplan.js` | WHERE A CITY'S PARTS GO, for a hub too small to have drawable ground (AEVI X, 2026-10-04; ✅ ERIK: *"Can we make it look like a big city with these places laid out?"*). `cityPlan` takes places as `{id, rho, bearingDeg}` — the caller has already read the projection — and returns the hall, the wall, every mark, the avenues through their gates, the gate ring and the street fabric, all in canvas pixels. **Radius is log-scaled**: linear, the hall's own precinct and the Coliseum sit a tenth of a frame apart and the middle piles up. **Bearing is true**, so a road leaves the city pointing where it leaves the world. ⚠️ PLACES AT COLATITUDE 0 GO ON A WARD RING rather than stacking on the hall — three of the Crossing's eleven are exactly at the pole. ⚠️ RELAXATION IS DRAWING-ONLY: footprints push apart, the hall is fixed, the wall is a limit, and the DATA NEVER MOVES. ⚠️ SEEDED from the region id, so the city holds still between paints. PURE: it says where things go and never what they look like. |
| `realms.js` | THE WORLD AS IT STANDS, resolved for one character and handed to `influence.js` (AEVI round 4, 2026-10-04). **R4.1** `resolvedPowers` rebuilds each power's strength from `contingentsOf` (losses AND growth), drops the broken, removes a hold the player has taken, drops an emptied garrison to the `EMPTY_HOLD` weight 0.3, and makes a seized gate a hold anchor of whoever holds it. **R4.2** `realmsOf` turns a player's holdings and bands into a `lordship`: the band's home hold is the SEAT and reaches with the whole band, every other hold reaches with the hands standing in it, and **each hold's radius × (1 + 0.15 per watcher), capped ×1.6** — the watch is the reach. **R4.3** `powerRelation` — ✅ ERIK: *"ok to be assumed neutral to each other unless they clash"* — ally / **neutral by default** / rival only after blood, a hold taken, a soured standing or an authored `rivals`. Named `powerRelation` and not `relationOf` because `presence.js` already owns that name for a different question. **R4.1 cache** `stateStamp` keys the territory cache so the picture changes the turn the world does. ⚠️ IT READS THE SAVE SO THE EVALUATOR NEED NOT: `influence.js` still imports nothing. ⚠️ A hold whose place is missing from the locations it is handed is REPORTED in `unplaced`, never dropped — two of Silas's five sit at GROWN places, and a caller passing authored locations alone loses 40% of his realm. |
| `market.js` | A hold is a local market (CCODE-440): sell from the pack at the place's price, change money at the place's rates. **API** `sellQuote, sellFromPack, exchangeRatesHere, exchangeAt, ITEM_WORTH_BY_KIND, EXCHANGE_DEFAULTS`. **NEVER** invents a price (`economy.priceOf` is the number) and never sells what the story carries. |
| `money.js` | Money by place (CCODE-437): what a place pays in, what it takes and at what rate — Erik's "local first, else a worse rate". **API** `moneyClassOf, moneyHere, payAt, earnAt, priceHere, incomeHere, moneyLine, saidPaid, saidEarned`. **NEVER** moves money except through `credit`/`debit`, and never pays part of a cost — a cost the purse cannot meet moves nothing. |
| `spectrum.js` | The twelve axes and the one door into a character's fingerprint (CCODE-436). **API** `spectrumIdsOf, cleanAxes, driftAlignment, retireOffAtlasAxes, PLACEHOLDER_AXES`. **NEVER** writes a key that is not one of the content's twelve, or a value that is not a number — and never erases an off-atlas value: it is set aside in `_retiredAxes`. |
| `sense.js` | The graduated "sense of success" (tiered odds read by attunement). **API** `senseTier, renderSense, senseAction`. **NEVER** shows a raw number below the mastery tier. |
| `threat.js` | CCODE-52 THREAT BALANCE. Erik: a region is never one level range — the region supplies the CAST, the player's BUILT POWER supplies the MEAN encounters revolve around, and both tails are real (one you flee, one that retires). **API** `characterPower, threatBand, isRelevantThreat, sampleThreat, applyVariant, DEFAULT_BANDS, DEFAULT_VARIANTS`. **NEVER** an absolute difficulty label — every rung is relative to THIS character. |
| `champion.js` | SNG-587 SOMEBODY ELSE TAKES THE FIGHT. Erik: "if it's too easy for the main PC, he could have someone else deal with it and get the experience. If it's too hard for the PC, having a legendary companion take care of it would make sense." Both cases are ONE reading — the band is relative (CCODE-52), so the same foe is `beneath notice` to one body and `a real fight` to another. **API** `championsFor, resolveChampion, creditChampion, championLine, sendingIsGrim`. **NEVER** builds a sheet or scores a power itself (both injected), and **NEVER** runs the round panel — a player who sends somebody is choosing not to fight. A win credits `completions`, which is R37a’s existing growth term, not a second ladder. |
| `gambit.js` | Declared multi-step plans (assess → ordered execute → reroll/fallback). **API** `parseGambitSteps, assessGambit, adaptationPointsFor, executeGambit, rerollStep, gambitResolutionForGM`. **NEVER** rolls its own resolution — every step routes through `resolve.js`. |
| `intensity.js` | Conserve/standard/surge scaling + surge-only backlash. **API** `intensityStep, scaledEnergy, effectMod, autoIntensity, surgeBacklash, shouldBacklash, applySurgeBacklash, intensityOptions`. **NEVER** auto-surges — surge is deliberate. |
| `battle_turn.js` | THE ONE skill-battle turn for play and the harness (2026-09-05). **API** `battleSkillsForCharacter, declFromSelection, resolveDeclRank, openGuards, playTurn, applyRoundToCharacter, collapseIfFinished, personOpponentFor, duelFromTarget, endBattle`. **NEVER** touches the DOM or narrates; app.js delegates, `tests/lib/realgame.mjs` drives. |
| `encounters.js` | Typed multi-round structures (duel/challenge/puzzle) + receipt→state. **API** `startEncounter, encounterDifficulty, duelRound, challengeStage, puzzleAttempt, applyEncounterOps, encounterReceiptForGM, lethalOfferClamp`. **NEVER** rolls the d100 or imposes death (incapacitation only). |
| `random_encounters.js` | Whether/which flavored encounter fires (danger+tag weighted). **API** `dangerOf, isEligible, rollTrigger, pickEncounter, synthesizeDuelDef, synthesizeChallengeDef, buildOffer, canIncapacitate`. **NEVER** resolves an action — reuses `resolve`/`encounters` (its `rng` only picks which/whether). |
| `pressure.js` | SNG-245 the **Pressure Queue** — driven things aimed at the player (a bonded NPC's unmet want reaching out, a threat that comes to your ground), fed by producers from the agendas already in play, that SNG-080's quiet-turn trigger PULLS FROM so the world acts with a real, specific thing not a generic invention. **API** `ensurePressureQueue, enqueuePressure, pullTopPressure, npcWantPressures, threatAttackPressure, invitationPressures, wantStalenessThreshold` (CCODE-357: a quest bound to a character brings its giver to the door, once — an invitation is a person, not a line in a log). **NEVER** queues without a real `subjectId` (aimed, not random); a threat-attack must **become a real defend-encounter** (teeth), never flavor. |
| `affinities.js` | A place's capped effect on the current roll (type-tag + vector). **API** `typeAffinity, effectiveVectorCap, vectorAffinity, locationAffinity, affinityReceipt`. **NEVER** writes character state — pure per-roll modifier, no drift write-back (§9). |
| `companions.js` | Companion bonds + intent-tag assist bonus. **API** `ensureBonds, bondOf, growBond, companionBonus, companionsForGM, activeCompanions`. **NEVER** stores companion defs in the save (save holds only ids; defs are content). |

**Progression / skills**
| Module | Owns · API · Never |
|---|---|
| `progression.js` | Growth — sub-attributes, level-ups, ability learn/rank, **domain gate (§6)**, discovery, backlash. **API** `ensureSubAttributes, applyLevelUps, spendSubPoint, rankUpAbility, learnAbility, effectiveLevelReq, domainGateFor, applyNewAbility, recordDiscovery, applyBacklash, abilitiesForGM`. **NEVER** mints a permanent named technique except on a crit success. |
| `skilltree.js` | Tiers, attribute gates, breadth-vs-depth cap, the render graph model. **API** `tierOf, gateFor, meetsLearnGate, meetsRank3Gate, breadthUsed, breadthCap, atCapacity, skillGraphModel, skillPointCost, forkFor, setFork, rankExpression`. **NEVER** embeds content specifics. |
| `traditions.js` | The 24-station great-circle geometry (index built from json). **API** `buildTraditionIndex, traditionOf, ringDistance, antipodeOf, neighborsOf, ringOrder, domainAccess, crystallizeDomains, inferDomains`. **NEVER** hardcodes the ring — all geometry read from `traditions.json`. |
| `practice.js` | The use/co-activation ledger + aspirations + emergence offers. **API** `ensurePractice, recordUse, declareAspiration, recordAspirationProgress, aspirationRipe, ripeCombos, ripeBranches, emergenceNoticeForGM, acceptCombo, acceptBranch`. **NEVER** invents emergent content — mints only from authored templates. |
| `evolution.js` | Bond-gated item evolution stages (co-use tally + stage stamp). **API** `coUseKey, recordCoUse, coUseCount, evolutionOf, currentStage, refreshEvolvingItems, noteCoUseAndRefresh, evolvedItemsForGM`. **NEVER** copies stage defs into the save. |
| `playerprofile.js` | Player identity + earned play-style + the content-rating ceiling. **API** `defaultRating, ratingLevel, canSetRating, setRating, setMinorFlag, newProfile, updateProfile, deriveAptitudes, aptitudeMods, profileInsight, WISHES_MAX, playerWishesForGM`. CCODE-355: `wishes` is the player's session-zero note ("what I want from this game"), on the PROFILE so it follows them to every character and device, and read by the GM every turn. **NEVER** raises the ceiling to R/R+ without the adult gate (§17), and never lets `wishes` move the rating either way. |
| `standing.js` | How a PEOPLE regards you (BATCH-12 §3), as distinct from a settlement's deed-reputation. **API** `seedStandingAtCreation, accrueStandingForDays, companyStandingRates, applyStandingOps, standingFor, standingRoster, standingForGM, dripScale`. **NEVER** lets the model adjudicate — `standingOps` is REPORTED by the GM and clamped twice by the engine (±3, and never across a band edge). |
| `reputation.js` | The append-only deeds ledger; reputation is a **view** over deeds. **API** `recordDeed, standingWith, knownTags, reputationSummary`. **NEVER** treats reputation as source of truth — deeds are. |
| `backfill.js` | One-time retroactive XP/bonds/practice credit for pre-feature saves. **API** `needsBackfill, activitySpine, runBackfill, summaryLines`. **NEVER** fabricates history — derives from durable state; idempotent by `backfillVersion`. |
| `reconcile.js` | Versioned idempotent migration steps to current schema. **API** `topReconcileVersion, reconcile, reconcileContent` (`CHARACTER_STEPS`, `CONTENT_STEPS`). **NEVER** removes/downgrades — additive; grants are **offered, not imposed** (Law 9). |

**World / generation**
| Module | Owns · API · Never |
|---|---|
| `generate.js` | The single generative mint path (validate → repair/stub → resolve-before-mint → stamp → persist) + weight/tier scoring. **API** `generate, stubEntity, repairEntity, enforceFloors, stampGenerated, persistGenerated, recordAttention, effectiveWeight, recomputeTier, isSurfaceable, livingWorldForGM, nominationsFor, buildGeneratePrompt`. **NEVER** halts a turn or throws — returns a record or null. |
| `genschema.js` | A dependency-free JSON-Schema validate+repair subset. **API** `validate, missingRequired, defaultFor`. **NEVER** implements full draft-2020-12 — only the subset the schemas need. |
| `roundreceipt.js` | The round receipt the player reads and the GM narrates FROM. **API** `roundVerdict, gainPhrase, interactionClause, receiptLine, SB_VERB, SB_DEFENSIVE`. Pure — meter word and meter max are injected. **NEVER** lives inside app.js again: it shipped a permanent "neither gains — it's even" on every round of every fight precisely because it was untestable there. A reporting layer is a CLAIM about the rules, and a claim no test can read is a claim nobody is checking. |
| `worldtab.js` | THE WORLD tab's markup, as a pure function of world state. **API** `worldTabHtml`. Takes `{arcs, foot, name, tabBar, esc}` and returns HTML; `esc` and the tab bar are INJECTED so the app keeps one escaper. **NEVER** back inside app.js, for roundreceipt.js's exact reason: a render buried in the app can only be tested by pattern-matching its source, which proves the words are present and proves nothing about whether it runs — ten source gates passed while the template had never executed, and the first test that actually ran it found a crash on any world that had not ticked yet. |
| `ladder.js` | SNG-356: the AUTHORED sub-attribute ladder's derived grants. **API** `ladderGrantsOwed, applyLadderGrants, ladderRoll, ladderRungLine, poolSubs`. Every rank's grant is authored in `rules/sub_attribute_ladder.json`, never computed here — Erik retunes without a build and the player reads the same table the engine pays from. ⛔ PAID AGAINST A HIGH-WATER MARK (`character.ladderPaid[sub]`): `cumulative[rank]` is the TOTAL owed for standing there, so a naive application re-adds it every pass and inflates a pool without limit. That also makes the RETROACTIVE case (Erik's ruling) the ordinary case starting from zero. Both doors pay — `spendSubPoint` in play, reconcile 29 on login — because a grant that only arrives via migration is one the player never sees land. ⚠️ **POOLS ONLY**: four subs are `kind: "rate"` (defenseBonus, senseTier, reputationGain, critChance) and a rate is READ where it applies; banking one into a stored field is writer-with-no-reader inverted. |
| `martial.js` | SNG-345: the martial FLOOR. **API** `martialAbilityRecords, baselineAbilityIds, formKitFor, grantMartialKit, isBaselineAbility, chosenAbilities`. Erik: "every character can defend itself, no build required" — four free zero-cost abilities (brace/strike/break away/raise the alarm) at creation and on login, plus a form kit. ⛔ DERIVED from `rules/martial_paths.json`, never copied into an abilities pack: two hand-synced copies of one kit is the SNG-344 crosswalk drift before it happens. ⚠️ The floor NEVER counts against breadth capacity — 4 free abilities against a level-1 cap of 2 would leave every character born at double capacity, unable to learn until level 5. ⚠️ `character.form` is FREE PROSE, so a form kit resolves by an UNAMBIGUOUS alias match on WORD BOUNDARIES and REFUSES on 2+ (an `includes` match made "ent" hit "gentle"/"present"). |
| `worldglobe.js` | SNG-390: the world as a globe, READ-ONLY. **API** `decodeTerrain, sampleAt, hillshade, colorAt, groundFactorAt, project, unproject, visiblePins`. Renders the derived terrain (`content/packs/core/world/terrain.json`) as an orthographic sphere in place of the old five-column region-card grid. ⛔ A RE-IMPLEMENTATION, NOT A PORT: Aevi's prototype loads Three.js from cdnjs and this app has ZERO external runtime dependencies — a globe that needs a CDN stops working on a plane, in a tunnel, and the day cdnjs is down. An orthographic globe needs no 3D library; `project`/`unproject` are exact inverses (round-trip error 1e-12) and the hillshade carries the relief the Lambert material was carrying. ⚠️ READ-ONLY BY CONSTRUCTION: `worldPosOf` is INJECTED, so this module never reads a location's position itself and cannot become the second source of position Aevi warned about. ⛔ AND IT DOES NOT RESTATE THE RULES: the prototype hard-codes `BANDS` and a 0.6 crowd floor — the `map.x/y` failure class inside the file that names it — so `groundFactorAt` takes the engine's own `bandFactor` and the live `sourceBands` entry, and the map cannot tell a different story than a craft's verdict. ⚠️ THE TERRAIN IS BAKED OUTPUT WITH NO GENERATOR (SNG-390 §1 asked for one; the delivery was a viewer and a raster), so it cannot yet be re-derived from canon. |
| `holdings.js` | SNG-358: what you hold in the late game. **API** `addHolding, advanceHolding, holdingNews, holdingsForGM, unstewardedHoldings, HOLDING_KINDS, CONDITIONS`. ⛔ A CONDITION THAT MOVES BOTH WAYS (failing · strained · holding · thriving), never a counter to a terminus — a smithy does not finish being a smithy, and `advanceAssignment`'s monotonic `progress` + terminal `done` would have retired a post the moment its steward succeeded. ONE base record discriminated by `kind`, on Erik's own evidence: his live charge reads "the Raven's Home POST — laboratory, workshop, Watch, FORGE" — a post that CONTAINS an enterprise. ⚠️ An UNKEPT holding slides one rung per pass and can never thrive, which is what makes it a claim on attention rather than scenery — and what gives a steward's departure (SNG-355) a cost. ⛔ `household` is NOT a kind. Aevi: stake and obligation, never a stat line — the moment a pregnant wife grants a combat bonus the game has said something false. |
| `incapacitation.js` | SNG-309: what happens when the player goes down. **API** `incapacitationOutcome, aggressorKind, playerDeathState, deathStopsPlay, deathLine, wireDeathModel, INCAP_OUTCOMES`. `health <= 0` → INCAPACITATED → an OUTCOME decided by who put you there and who was with you: revived · spared · left_for_dead (your gear is gone) · slain. ⚠️ **EVERY aggressor kind can kill** — before this, 2 of 19 encounter defs carried `lethal`, so a player could be killed by a boar or a greatcat and by nothing else. ⛔ INTENT, NOT MORALITY (SNG-280): an assassin finishes you because that was the errand; a heroic and an abyssal duelist behave identically. ⛔ A slain player enters the SAME `death.js` ladder as any figure — `character.dead` is the TERMINUS and belongs only to a SEALED death. |
| `arceffects.js` | SNG-273: what an advanced arc DOES. **API** `activeArcEffects, craftCostFactor, craftCostNote, travelCostFactor, encounterBias, npcMoodLines, effectsInPlainWords, EFFECT_CONSUMERS`. A stage carried only narration, so the whole world-engine chain resolved into a number that changed a sentence. THE RULE: a stage changes THE WORLD, never taxes the sheet — grammar-work costing double is a world you can route around; −1 to rolls is a punishment. `EFFECT_CONSUMERS` is the register of which kinds can actually land; a kind with no consumer is surfaced marked `inert` rather than left looking live. ⚠️ It must be kept honest in BOTH directions — `priceShift` sat at `null` here long after SNG-302 gave it one, and `npm run coverage` repeated the stale claim on every run. **Every effect kind currently has a consumer.** |
| `titles.js` | SNG-287: a name that comes from the MATERIAL, not a menu. **API** `titleFor, SLOT_SOURCES, UNFILLABLE_SLOTS, unusablePatterns`. A title is pattern + slots and **every slot must be fillable from a real record or the pattern is not used** — no arc moved, no {ARC} title. That rule is the module: a title reaching for a slot with no source is not flattering, it is FALSE (BOUNDARY-1). ⛔ SNG-280: which face of a two-faced pattern lands is read off the SIGN of the deeds, so the Maw earns a name as readily as the Rootkin. ⚠️ {ROAD}/{CRAFT}/{FOE} have no source yet and are declared unusable rather than left looking live. |
| `whois.js` | SNG-299: who or what is that name, and where do I read more. **API** `knownIndex, whoIs, TIER_MEANING`. Answers ONLY from what the world recorded — rung from `tierOf`, cares from `currentCares`, title from `figureTitles`, fate from `epicStatus`. **Returns null when nothing is known and the name is then not made clickable**: a popup reading "a figure of the valley" is worse than none, because it promises a lookup and delivers a shrug. The codex button appears only where a codex page exists. |
| `economy.js` | SNG-302: what a thing is worth HERE. **API** `priceOf, priceLine, shiftNeed, regionDemand, economyCoverage`. `price = worthBand × need × scarcity`, and **NEED DOMINATES** — `none` is a hard zero, because nobody bids on what nobody uses. The IRREPLACEABLE is REFUSED a price rather than given a large one. Closes `priceShift`, inert since SNG-273 for want of anything that could compute a price. ⚠️ The second axis is not live: 30/30 items carry a worth band, 0/30 a goods category, so no region table is reachable — declared in `economyCoverage`. |
| `earnedpower.js` | SNG-251 §2c/§4: the earned-power economy for item evolution — a grant ceiling that is a **function of level + craft rank** (not a flat cap), a ~1/day-per-item evolution budget, and per-grant clamping. **API** `grantCeiling, evolutionBudget, recordEvolution, sanitizeGrant, foldGrants, grantSummary, canDerive`. **NEVER** judges whether the FICTION earned a grant — that is a reading of the story, not a computation; the engine bounds the size, the fiction earns it. **NEVER** scales a derived item down (a split is a peer, not an echo). |
| `coliseum.js` | SNG-149/CCODE-89: the Great Coliseum's BLIND GRID — the body for a design that was manifest-registered and read by nothing. Each competitor brings FOUR function families (three weighted by what they practise, one wild from all eight); each then picks from the OTHER's four, blind and simultaneous, and the intersection is one of 36 authored cells. **API** `drawAxis, resolvePick, cellFor, readOfPick`. **WHY** a specialist is measurably MORE exposed, not less: a 2-family competitor draws 3 of 4 untrained columns against a broad rival's 1 of 4 — 'a champion must be COMPLETE'. **NEVER** coerces an illegal pick into a legal one (that restores the steering the grid forbids) and **NEVER** sorts the axis draw (a predictable axis is four answers a champion can prepare). |
| `craftmechanics.js` | SNG-263: the craft MECHANICAL BODY — what a craft actually does. The audit that produced it: 285 crafts carry `functions` and not one carried a field for damage, healing, duration, range, area or rank, so of 24 verbs only `strike`/`break` did anything (`heal` on 31 crafts healed nothing; `reveal`, the largest family at 114, did nothing). Resolves a verb to its family's effect-SHAPE, then the magnitudes, tier ladder (T-II doubles, T-III beats linear, T-IV/V flagged special), per-rank delta and per-intensity scaling. **API** `mechanicFor, rollMagnitude, shapeOfVerb, familyOfVerb, knownVerbs, unmechanisedVerbs, authoredCoverage`. **NEVER** invents a number: every magnitude, multiplier and band comes from `rules/craft_mechanics.json`, and the resolution order is craft.mechanic → family default → the verb does not use that dimension (so an unauthored craft still works and an authored one is genuinely its own). **NEVER** returns a zero for an unused dimension — "this verb has no range" and "this verb's range is 0" must not look alike. |
| `borncontract.js` | SNG-250 §4: the universal born-whole gate. One checker for every type, keyed entirely by the consumer map — WHOLE (every consumer-read field carries a value) + CONCRETE (that value is something the rules can act on). **API** `checkBorn, contractFor, contractedTypes, repairTargets, describeBorn, hasValue`. **NEVER** imports, mutates or repairs anything — the contract and its vocabularies are injected and it only reports, so the same function gates the browser's generation path and the Node CI sweep over authored content. **NEVER** branches per type: adding a type means declaring its contract (§5). |
| `worldmap.js` | The map's pure geometry: the three tiers' node lists, what is known (`isPlaceKnown`, `knownOverlay`), world positions and distances (`worldPosForGenerated`, `geodesic`, `walkingDays`, `milesFor`, the bearings) and label/card placement (`placeLabels`, `placeCardBox`). ✅ SNG-678 (CCODE-647): the SVG diagram's auto-position, hull, tint, icon and field-wash helpers retired with it; `coordForGenerated` still mints a `map` coord nothing draws from. **API** `worldTierNodes, regionTierNodes, locationTierNodes, knownOverlay, isPlaceKnown, worldPosForGenerated, geodesic, walkingDays, milesFor, bearingBetween, placeLabels, placeCardBox, coordForGenerated`. **NEVER** touches the DOM or uses `rng`. |
| `worldtick.js` | Offscreen advancement (event stages, news spread, NPC evolution, shared-canon sync). **API** `initWorldState, buildRegionView, effectiveLocation, runWorldTick, syncSharedWorld, syncSharedCanon, syncTravelers, TRAVELERS_PATH, advanceGeneratedOffscreen, takeUnseenNews, newsForGM`. **NEVER** runs unless in-game days have passed since the last tick. |
| `workcredit.js` | **What a piece of work is worth to the one who did it** (CCODE-877, Erik's Ruling 5). `workWeight` sets the work's level against the person's, times how well it went, capped at `npcStanding.workWeightCap`; `creditWork` keeps the counts and lands the weight in `workCredit`, seeded from what the flat rate had paid; `derivedLevel` reads `workLevels`. **No imports**, so jobs, the tick, champions and quest givers can all reach it without a cycle. **API** `workWeight, creditWork, workLevels, flatWorkOf` |
| `opposed.js` | **An act against a person is an opposed check, rolled as a fight's exchange is** (CCODE-916, Erik: "the equal should follow the rules of the opposed checks in fight and challenges"). **API** `resistWith, resistGearTags, resistGear, resistStack, resistAgainst, opposedOdds, againstOdds, resolveAgainst, resolveOpposed`. What they resist with fits the act (insight against a lie or a hidden step, presence against being moved, else the act's own ground); their side is their own sheet and what they carry (`equipmentBonus`, or an item whose `soakLayers` ward the working's kind), no band; ⛔ CCODE-924: a craft counts only when it stands against the working (always on, up, or thrown up by reflex: `resistAgainst`, from `activecrafts.js`), never for being known, and the reflex is rolled first (`opposed.reflex`); a plain act meets what is up too, by `plainWorking` (CCODE-925); against somebody who is no match the character's own number holds (`againstOdds`, CCODE-920); the odds are the fight's `pDiffExceeds` on both totals before the cap; the roll gives each side its own d100, the bigger margin wins, a narrow loss is the partial and the crit roll is a lone act's, so the receipt is `resolveAction`'s with `opposed` beside it. Pure, `rng` injected. Called from `app.js` (`themFor`, `chanceOnCard`, `roll916`). HIW §599, §603, §606, §608, §609. |
| `activecrafts.js` | **What is up: a craft held running until it runs out, and a ward thrown up by reflex** (CCODE-924, Erik: "just because someone HAS a skill doesn't mean they have it active... we'll need a status tracker (similar to the fights tracking active skills). well trained people might have a good chance at throwing up a ward reflexively"). **API** `UP_DEFAULTS, upCfg, plainWorking, craftHours, wardTypesOf, upEntry, liveUp, raiseUp, dropUp, workingOf, answers, standingAnswers, reflexFor, rollReflex, hoursLeftWords, upWhat, upLine`. A craft up sits on its holder (`character.upCrafts`, `npcRegistry[id].upCrafts`) as `{id, name, function, rank, wardTypes, since, until, source}` in world-clock hours, for its own `mechanic.duration` at its rank (`mechanicFor`); `max` at once, the same craft refreshing. `answers`: resist withstands any working, a ward or shield the kinds it names by `wardAnswer`, one naming none any. `standingAnswers`: always on (`wardsMind`) against a working that reaches a mind, and what is up and answers. `plainWorking` (CCODE-925): a plain act as a working, by how it is resisted (`plainKinds`: talked round, feeling; fooled, deception; on its own ground, none), so a craft that is up answers plain words too, with no reflex. `reflexFor`: a guarding craft that answers, felt at `senseBase` + sharpest attribute × `attributeWeight` − a hiding working's tier × `concealTierWeight`, raised at `perRank` a rank. Numbers in `rules.opposed`. Pure, the clock passed in. Called from `opposed.js`, `battle_turn.js` (`carryGuardsOut`) and `app.js` (`craftsUpAfter`, `craftOpsLand`, `upForGM`, `upHtml`). HIW §608. |
| `death.js` | SNG-209: death as a retrievable STATE at a computed depth (threshold→near-dark→deep-dark→SEALED), sinking on the world clock while untended. **API** `enterDeathState, deathDepth, isSealed, isRetrievable, deepenDeaths, reachableDeadForGM, resolveRetrieval`. **NEVER** deletes a figure — death is a state, and an untended one only deepens toward sealed. *(Caveat §22: only epic kills stamp a deathState today, so ordinary dead NPCs read as reachable with no clock.)* |
| `maplabel.js` | M2/D1 (SNG-675): one label table, one draw path, one collision space. **API** `LABEL_STYLES, applyStyle, labelText, labelSpace, drawLabel, powerSize`. ⛔ **MEASURED FIRST AND THE COUNT IS THE ARGUMENT**: six label passes on the region map, all `system-ui`, and **four of the six with no collision box at all** — so the pile-up was not a bug in one pass, it was the absence of a shared space. ⛑ Rank lives in the STYLE, so precedence stops being an accident of code order. ⚠️ Sizes are CSS pixels, which is what M1's transform is for. *(And M7's "drawn twice" was a hard `.slice(0, 22)` cutting "The Disputed Zone — Fringe" to "The Disputed Zone — Fr" mid-word — `labelText` breaks on a word, as `smartClamp` has since SNG-152.)* |
| `undeath.js` | §48: UNDEATH — a power put into a vessel, with personhood and embodiment as separate questions. **API** `enterUndeath, undeathOf, isUndead, cocoonPhase, undeathKind, undeadAffinity, freshRaisedAffinity, witherOutcome, deathsenseRead, raisingPenalty, raiseOdds, lashOut, repairPathFor, narrowingSignals, wornAffinityFor, withWornAffinity, COCOON_PHASES, UNDEATH_KINDS`. The cocoon wears **set → breaching → emerged** and that phase decides three things at once: what Wither does (⛔ destroyed · ⚠️ vulnerable · ⛔ **freed**, and the warden does not choose), whether the thing inside can strike from in there (`lashOut`, breaching only, past armour and past position), and whether `decay` is answered or absorbed. ⛔ **`decay: absorb` IS NOT A BLANKET UNDEAD TRAIT** — §48.5 forbids that in capitals; it is the emerged phase or an authored aura. ⛑ **The affinity floor is a FLOOR**: it fills only what a sheet is silent about, so authored always wins and Aevi's escape hatch from any of it is to author the opposite. ⚠️ **`deathsenseRead` DOES NOT RETURN THE KIND** — §6 says silence means a tool and anything felt is *either* further along the cocoon *or* a person, *"and telling those two apart is the warden's actual problem"*; a sense craft that answered it would delete the problem rather than build it. ⛔ **`narrowingSignals` DECIDES NOTHING** — §48.3's rule is unruled and is Erik's. *(§424. Found building it: `Number(null) === 0` is finite, so `shellWear: null` claimed every undead was 0% worn and the cocoon never left `set` — three features dead from one coerced null, with `node --check` and 32 suites green over it.)* |
| `encounterFrame.js` | SNG-230: a pure legibility layer over GM-narrated encounters — the frame descriptor (kind, win condition, meter, the three exits) + the finisher/collapse/ward/trivialize rules + fight→chase chaining. **API** `frameModel, encounterKind, frameExits, frameSize, frameTransition, collapseFloor, frameCollapsible, collapseMode, collapseResult, wardAgainst, wardBroken, trivializes, chaseFromFight`. **NEVER** touches the DOM or moves encounter state — it describes; app.js renders, the engine resolves. |
| `worldevents.js` | CCODE-354 A CRISIS ANOTHER TRAVELER ANSWERED READS AS ANSWERED, FOR EVERYONE. Erik: "the Intent is to have the world living and breathing and changing for everyone… her particular quest needs to morph into discovering that the water coming down the watershed IS clean now." Aevi (SNG-595): "a state is overtaken by the most recent actor — never by the worst one", and "the merge must carry who". ⚑ Measured: the shared merge adopted a stage only when HIGHER (escalation crossed, easing was thrown away), nothing could mark a crisis answered, and the region file was an overwrite of a file every client writes — so Silas's day-26 answer never reached a single world. ⛑ A stage carries `rev`/`atWorldDay`/`by`; the latest wins, an ANSWER beats any question, and two never-stamped states keep the old higher-stage rule. A world-tier quest ending lands on the shared `questOutcomes` record, and the next traveler to take the quest up gets Aevi's `priorOutcomeBoards` for the world as it now IS. **API** `WORLD_MOVED_ON_BEATS, actorOf, questKey, stampEventChange, latestEventState, mergeEventStages, resolveEvent, recordQuestOutcome, mergeQuestOutcomes, aftermathOf, answeredEventLine, worldMovedOnForGM, noteWorldMovedOnShown, priorBoardFor`. **NEVER** lets an unanswered state overwrite an answer, hands the GM an event's GM-eyes `truth` beside "answered", invents an aftermath the content did not author, or repeats "the world moved on" past its beats. |
| `travelers.js` | SNG-595 A FELLOW TRAVELER IS A PERSON THE WORLD HAS A RECORD OF. Erik: "Courtney's PC Adelheid asked Edvar Crane about Silas and the gm doesn't seem to be able to follow the details of that story. How much crosses the worlds?" ⚑ Measured: crisis stages, one frozen 90-character canon card per person, and news headlines crossed; RELATIONSHIPS never did (every person is a per-save copy), the ledger reader opened only the current month's file (15 of Silas's 23 deeds unreadable since August 1st), and nothing told the GM that "Silas Weir" was a player — so it built him from the news lines in front of it and wrote a Harmonic suspect into her codex. ⛑ The reader keyed by PERSON: a minimal public card per character (`world/travelers.json`, one key each, merged), the whole ledger, and the canon provenance that says who made a person real. **API** `travelerCard, cardChanged, mergeTravelerCard, ledgerMonthOf, ledgerMonthsSince, namedTravelers, travelerDeeds, placeWords, peopleInTheirStory, travelersForGM`. ⛔ CCODE-359 (Erik: "it would be great to have Adelheid and he meet"): the card also carries `where` — community, town, place, the world-day they came, refreshed while they play — so `travelersHere` can say another traveler is in this same town and an open scene is findable from anywhere in it. **API** also `whereOf, meetKey, travelersHere, travelerHereLine, travelersHereForGM, agoWords, PRESENCE_FRESH_MS, PRESENCE_REFRESH_MS`. **NEVER** carries anything from another player's save beyond the card (name, level, origin, stated pronouns, and which town and place), never attributes a `hidden` or `unseen` deed to anyone, never lets a GM voice or move another player's character, and never invents a traveler the index does not hold. |
| `invitations.js` | CCODE-360 AN INVITATION CARRIED BY SOMEONE YOU BOTH KNOW. Erik: "I would like the opportunity to invite her to my Band of the Fell Pell - probably through mutual connections when I recruit." ⚑ Measured: a band's members are contingents keyed by `npcId` in the leader's own save; nothing let one player's character invite another's or carried an answer back; and only the receiver's own save can say whether she knows a given person — on the real saves, six people stand in the Fellowship of the Fell Pell and Mara Wells is the one Adelheid's save knows. ⛑ The sender names a carrier from his band; `world/invitations.json` holds one merged record per sender, addressee and band; it ARRIVES only where the receiver's registry knows the carrier (by id, or by name under another id); the addressee writes only her answer, once; the leader's tick applies it once, as word from elsewhere. **API** `INVITES_PATH, bandPhrase, invitationId, makeInvitation, mergeInvitation, answerInto, knowsCarrier, incomingInvitations, sentInvitations, joinBandLocally, applyAnswers, invitationsForGM, bandsJoinedForGM`; IO in `worldtick.syncInvitations / sendInvitation / answerInvitation`. **NEVER** adds a traveler to a band's contingents (no strength, threat or clash counts another player's character), never un-answers a yes, never answers for anyone — silence changes nothing — and never shows an invitation whose carrier the receiver has not met. |
| `home.js` | CCODE-369 A HOME IS A PLACE THAT IS YOURS. Erik: "Yes, a home is a different type than a hold... but it could BECOME a hold. to start with it's a location." ⚑ Measured: nothing let a character call a place home; the nearest thing was a holding, whose condition drops every ~30 days without a keeper and which can be raided — the opposite of the cabin Courtney asked for and Aevi authored (The Painter's Shelf). ⛑ A home is a location the character chose, and since when: a ⌂ door in the place header, a Home line on the sheet with "Go home" by the map's own road test, and a GM row that says it is a place, not a holding. **API** `homeOf, isHome, makeHome, homeForGM`. **NEVER** read by the holdings machinery — no condition, keeper, decay or raid — and never set by the engine: only the player makes a place home. |
| `companionlives.js` | SNG-597 §3 (CCODE-372) A COMPANION WHO IS ALSO A FIGURE OF THE WORLD. Erik: "she didn't mention it to Silas — now that she's in his party" → "Go with Aevi's suggestion on Marrow" (Aevi: "Do not take the arc away from her. Take the silence away."). ⚑ Measured: Marrow travels with Silas and the legend `maren_ossitide` acts in the world, and no content field links them; Silas's save knows her as "Maren (Marrow) Ossitide". ⛑ `boundFigures` answers who in the company is also a figure — an authored `legendId`/`companionId` first, else a name the save knows them by that IS the figure's own name, epithet aside. While they travel, `worldtick` keeps their cares leaning on the world and records what they want, and takes nothing physical elsewhere (no melee, strike, guard, challenge or retrieval attempt); `companionWishNews` tells the player a new wish once, `companionLivesForGM` lets them bring it up, and the world tab marks them "(travelling with you, as Marrow)". **API** `boundFigures`. **NEVER** guesses a link by fuzzy name. |
| `fates.js` | CCODE-381 A LEGEND'S FATE IS THE WORLD'S (shared lives, second stage). Erik: "The world changes for everyone." ⚑ Measured: 33 legends lived in two or more saves' worlds and the saves disagreed about 29. One fate per authored legend in `world/people/valley.json`, folded by one symmetric rule — the earliest death; a death over anything but a later return; otherwise the latest event, the heavier on a tie — with `fateOf`/`mergeFate`/`foldFates`/`adoptFates`/`fateNews`; `worldtick.syncSharedFates` reads before a save's pass and publishes after. A save's first read is silent. Authored legends only. ⛔ CCODE-384 (Erik: "Yes people could be shared"): the PEOPLE the world makes join it — an id derived from the event that made them (`personIdFor`/`mintKey`: one survivor and one successor per death, one taker per empty arc per fourteen days, whichever worlds saw it), `people` in the same file (the first world to publish sets who they are; `foldPeople`/`adoptPeople`/`birthNews`), their fates folded with the legends'; the five legacy `minted-N` people move onto ids of their own world at load (`scopeLegacyMintedIds`). ⛔ CCODE-385: WHAT IS TRUE OF A PERSON is the world's and what a player KNOWS stays theirs — `applyNpcUpdates` stamps a changed role or status with the world-day; `lives` in the same file fold by the later day (a death stands against anything but a return); a death is written onto every registry that knows them, a new role is held beside what the character knows (`worldLife`) and shown to the GM as IN THE WORLD NOW; only between the same full name (Usnea's "Pell" is not Silas's "Pell Ran Marsh"); nothing backfilled. |
| `sharedholds.js` | CCODE-383 A HOLD NEARBY IS KNOWN — what it is, and who runs it. Erik: "if there is a hold nearby PCs should hear about what it is and who's running it. they can and should interact with it.." ⚑ Measured: 6 holdings across the saves, none visible outside their owner's game, while Adelheid stood in Millbrook beside the Fell Pell. The owner's game publishes a card per holding to `world/holds/valley.json` (one set per owner, replaced whole; never the store, debts or obligations) with the position, so a world that never made the place can measure the walk; `holdsNear`/`holdsNearForGM`/`holdNearLine` read them within two walking days; `worldtick.syncHolds` is the tick's door. |
| `damages.js` | CCODE-737 ONE SHARED RECORD PER HOLD DEBT: what the culprit's game owes for a blow at another player's hold, where the keeper's search stands, and the payment or forgiveness when it comes — `damagesId`, `damagesRecord`, `queueDamages`, `newerDamages` (an end over a payment over a search, else the later revision). Aevi Q1: the owner's ledger reads it. A leaf, so the debt ops, the passes and the trades merge can all import it. |
| `placeclimb.js` | CCODE-710 (SNG-672 M5) WHERE A PLACE IS WHEN IT HAS NO POSITION OF ITS OWN: `placedAncestor(locations, id)`, the nearest placed ancestor up `parentId` (eight hops, a loop ends). Aevi: "One answer to 'where is this place'. `anchorsOf` uses the same `positionedPlace` climb as sharedholds." ⚑ Measured: territory dropped a hold whose own place had no `worldPos` while the maps and shared holds climbed to its parent — two answers to one question. The one climb for `worldtime.positionedPlace` and `influence.anchorsOf`; imports nothing, so the import-free territory reader stays pure. |
| `holdtrade.js` | CCODE-388 TRADING WITH ANOTHER PLAYER'S HOLD, on the rules Erik said yes to: the owner opens a hold (`trade`); goods sell at its own Reach's price (`tradeOffer`, on the hold's card); the visitor pays and carries them away (`buyFromHold`, recorded by the GM's `holdTrades` op when the keeper sells — not a shop, per economy.json's tradersNotShops); the owner's tick fills the order from the store (`settleOrders`) and the buyer's pays back what could not be filled (`refundOrders`) — each written on the character before it is published; `mergeOrders` only moves a status forward; the money is moved, never made. |
| `feed.js` | SNG-168: the World Feed — a family scrapbook of turns a player chose to share (narration+image+date+rating), appended merge-safe to one shared file, rating-lensed on read. **API** `FEED_PATH, buildFeedPost, appendFeedPost, feedForViewer`. **NEVER** canon — a post never hydrates into another player's CONTENT (that is the separate shared-canon path). |
| `legends.js` | The world's great figures — tiers, rarity governors, dramatic-beat surfacing. **API** `tierBirthWeight, loadLegends, tierForArc, legendSurfacing, legendDeploymentForGM`. **NEVER** narrates the appearance — engine detects/governs, GM narrates. |
| `npcsheet.js` | CCODE-248: AN NPC WITH A CHARACTER SHEET, AND A WAY TO GROW ONE. **API** `sheetFor, derivedLevel, leansOf, craftsOf, growthFor`. ⛔ **Erik's Pell case is an EMERGENT NPC** — she is in `npc_interiority` and the save registry, not the catalogue, and `ironsense` is not an authored craft. ⚠️ **WHY IRONSENSE GETS OVERDONE:** `skillsObserved` is a capped bag of FREE TEXT and nothing turned it into a kit, so the narrator has one remembered thing to reach for. The repetition is a sheet problem, not a narration one. This DERIVES a sheet from what the world recorded (meetings, time known, standing, role lean) and MATCHES observations to real crafts. **NEVER mints a craft** — an unmatched observation returns as `wantsAuthoring`, which is a prompt to author rather than licence to hallucinate. **An AUTHORED sheet wins outright.** |
| `library.js` | ✅ SNG-538 §4 (Aevi 2026-09-11; Erik GO): THE LIBRARY SERVES THE PLAYER, NOT MY NOTES. **API** `LIBRARY_INDEX, loreToHtml, libMdToHtml, libInline, libSkipKey, libPretty, stripTitle, LIB_SKIP`. The Library's index and renderers, out of app.js so §181 runs the production path over every document: every string they emit passes `playerText` (788 authoring glyphs were reaching the page), and a `_`-prefixed key is private (57 build notes were served as lore under headings). Pure string builders — no DOM; the fetch, its cache and the great circle stay in app.js. |
| `carriage.js` | ✅ SPEC_mobile_holdings + ERIK 2026-09-12 ("I want mobile holdings prioritized fairly high"): THE HOLDING THAT MOVES. **API** `CARRIAGE_KINDS, carriageOf, isMoored, voyageOf, voyagePosition, whereaboutsOf, voyageLine, bearerWill, canSail, sailHolding, voyageTick, featureRuling, canBuildOn`. Five kinds of carriage (crewed · powered · drifting · living · willed), the garrison as the engine, a bearer whose standing decides and who may leave with the place, the terrain gate on `tags`, a voyage that arrives on world time — and Erik's ruling over the spec: a hull under way is raidable WHERE SHE IS, derived from the day. |
| `fellowship.js` | ✅ SPEC_SNG-541 (Aevi) + ERIK 2026-09-12 ("don't make everything about a single band… we'll need to be able to form them into a legion later"): WHO HAS THROWN IN WITH YOU, WHICH BAND THEY STAND IN, AND WHERE THEY ARE. **API** `unitsOf, unitLine, poolRows, atSideRows, wherePerson, canBringForward, rosterLine, rosterForGM`. ⛔ PLURAL BY CONSTRUCTION — nothing reads `bands[0]`, every row names its unit, and a character with no bands answers with nothing rather than a fabricated one. The headcount is DERIVED from the contingents (the stored `count` is never read and never shown). ⛔ THE POOL IS A VIEW, not a third container: everyone sworn who is not in `company` today, so membership and posture cannot disagree. Whereabouts name their own basis — at your side, last seen (with its date), an authored home, the band's seat, where you met — and an id that resolves to no place degrades rather than printing a slug; a place is an authored location, one the fiction minted, or a holding of yours. ⚠️ A LEGION NEEDS NO NEW CONTAINER: `group.js` already holds "a legion is deep; a band is broad and thin" and `legionClash` resolves one, so a legion is a unit whose contingents are several bands' with `formedFrom` naming them — deliberately not built until a caller exists. |
| `mapholds.js` | ✅ SNG-679 H1 — **ONE HOLD READER FOR ALL THREE MAPS.** Erik: *"Make sure traveling holds can show up on all the map levels with site details on the local level."* ⛔ Before it: *"NO MAP DRAWS A HOLDING. `character.holdings` is read only for framing the world view."* **API** `mapHolds`, `holdMarker`. One row per hold the character can know about, from four sources — their own, other players' published cards, caravans under way, and moving places on their circuits (H5, NOT BUILT: reported as `movingPlacesBuilt: false` rather than approximated, because the Unlanded's own text promises a player who arrives on the wrong day finds ruts and nothing else). ⛑ Position always comes through `whereaboutsOf`, H2's one reader, so a visitor's map, the owner's map and the raid that reaches a hull read the same point. ⚠️ And it normalises longitude to ±180 at its one door: measured on its first run, an authored place came back at 251.7 and a caravan beside it at −108.0 — the same longitude in the two conventions this project has twice been bitten by — which projection survives (sin and cos are periodic) and any comparison would not. **Its own module because `caravan.js` → `holdings.js` → `worldmap.js` means a map reader needing caravans cannot live beside the other tier readers without a cycle.** |
| `mapstate.js` | ✅ SNG-679 Part S — **EVERYTHING ON THE MAPS CAN CHANGE, THROUGH ONE DOOR.** Erik: *"Every single thing that exists needs to be able to be added, damaged, ruined, moved, etc by the game"*, and, asked whether the world's state is per save or shared, *"It's one world."* **API** `applyMapChange` (the only writer), `mapStateOf` (the only reader), `MAP_CLASSES`, `foldMapStates`, `mergeMapEvents`, `eventIdFor`, `validateMapChange`, `roadKey`, `mapStateWord`. ⛔ **A CHANGE IS AN EVENT, NOT A STATE.** Event ids are derived from `{key, change, worldDay, by}` through the same `fnvHex` `personIdFor` uses, so two saves that recorded the same burning hold ONE event; and the state is a FOLD every client computes identically — sorted by world-day, then by severity on a tie, then by the derived id — so two saves that recorded different changes in either order agree. That is `fates.js`'s rule applied to fabric instead of lives, and the tie-break is not decoration: without a stated order, a burning and a mending on the same day fold to "damaged" in one client and "whole" in the other, and "one world" is a claim that quietly fails. ⚠️ **FORTUNE AND FABRIC ARE SEPARATE AXES** — Aevi: *"a thriving hold can have a burned wall"* — so nothing here touches `condition`. Holds, features and caravans keep their state on their own records, because a hold is its owner's; everything else is the world's. The ladder may JUMP downward (a fire takes a mill whole → destroyed in one change) and a repair climbs ONE rung; a destroyed waygate is refused a repair and must be made again. |
| `mending.js` | ✅ SNG-679 Part R · R4 + R6 (CCODE-681) — **SOMEONE HAS TO MEND IT, AND A PLAYER WHO DOES IS PAID.** Erik: *"If you burn a bridge someone must repair or rebuild it. Either the locals — and they'll try to track you down — or a player (who may be rewarded)."* **API** `mendingJobsFor`/`postMendingJobs` (the board: broken things within `jobs.withinDays` of you or a hold, nearest first, `jobs.onBoardMax` of them; the culprit's make-good first, unpaid, offered once), `applyMend` (a job's success: one rung through the one door, by the character), `brokenAt` (the place card's `wanted`/`mending` lines), `mendValue`/`rungValue` (`repairCost` × the build value of the hold feature that draws as the same site kind), `culpritOf` (the last DAMAGING change, never the last mender). No new machinery for who goes: a mend is a job, with a `mend` stake. |
| `localmap.js` | ✅ SNG-678 L1/L2 — **THE LOCAL MAP, DRAWN AS GROUND.** Erik: *"We need the local maps done. Then we can finally retire that geometric view"* — and *"we need to keep the local map level that the geometric one was supposed to represent."* **API** `localLayoutFor` (authored → the save's cache → generated), `generateLayout`, `localFrame`, `fitMetres`, `localModel`, `paintLocalMap`, `enlargementFor`, `paintEnlargement`, `siteKnowledge`, `scaleLegend`, `spanWord`, `walkWord`, `basisFromName`, `placeKindOf`, `seedOf`, `rngOf`. ⛔ **THE TERRAIN HAS NOTHING AT THIS SCALE** (SNG-403 §1), so the region raster is never upsampled: the ground is paper, with contours across the measured uphill tightening with relief, a meandering channel on the measured river (banks, reeds, sandbars on the insides of the bends, a narrows with rapids above a ford), roads out on the measured bearings with exit labels, strip patchwork laid to the nearest road, tree crowns, roofs along the ways. ⚠️ **AUTHORED IS CANON, THE GENERATOR FILLS THE REST** (R28): the 18 layouts draw as written and the generator adds only the sub-places they do not name; every other place gets ground from `measureGradients` and its sub-places by SNG-404's precedence, each with its reason, deterministic from the place id and cached on the save as `generated`. ⛑ The frame fits every site and the near edge of every extent feature; when the built ground comes out under 150 px it gets an enlargement, and the sites near the centre are named there (SNG-677 §0 at a new scale). Labels go through the shared table, space and queue. ✅ **L5 (depth, CCODE-645)**: `siteLevel`/`levelsOf`/`sitesAtLevel`/`joinsLevels` — a place with levels shows a level switch and draws one level at a time, a join on both levels; the ring is gone (CCODE-646) and the region diagram with it (CCODE-647). |
| `localground.js` | ✅ Aevi's local ground, G4/G5 (CCODE-675) — **WHAT STANDS ON A PLACE'S GROUND, PUT WHERE ITS ENTRY SAYS.** Erik: *"In some places, you're supposed to have shrines and temples but they're not necessarily on the map. The spent yard doesn't show the machinery and reclamation process at all."* **API** `placeGround` (before the houses: marks, lines and fills from `local_ground.json` by their `at`; the place's `own` mark on the centre where the roads meet; `blocked` for the houses to keep clear of), `finishGround` (after them: what is `among` the houses, and `short` — anything that did not fit, said, never dropped), `groundSections`, `groundGlyphOf`. **G5** is a count, not a skip: a site the layout already names, of the glyph a mark would draw, is one of that entry's `n`. Pure geometry; `localmap.js` paints it. |
| `earth.js` | ✅ SNG-680 — **THE EARTH THE FILM OPENS ON.** Erik, on the first cut: *"The first world it shows should be earth now."* **API** `bakeEarthMask`, `bakeEarthRGB`, `earthCityLights`, `EARTH_LAND`, `EARTH_ICE`. ⛔ The opening says *"This was Earth"* over a globe, and until this the globe was EXESA's terrain wearing a blue-and-green palette — so the film's whole argument, that this world IS that world spent, could not land: a viewer who does not recognise the world reads the first movement as fantasy. ⛑ **HAND-DRAWN, AND DELIBERATELY SO** — coarse coastlines at 2–5°, my own tracing, nothing from a dataset whose provenance cannot be stated; a picture for one film, not a geography. ⚠️ **RASTERISED ONCE, NOT TESTED PER PIXEL**: a point-in-polygon over ~1,100 vertices for every screen pixel of every frame is 150M operations a second, while a scanline fill of the equirectangular grid is 360 rows against the same edges, once — 48ms measured — and every frame after is an array lookup. That difference is what lets the globe turn smoothly at all, and it is the same move that answers *"the performance is pretty bad"*: Exesa is baked the same way from its own `colorAt`. The shelf is a two-pass distance field rather than a search per sea cell, the colours are saturated for a LIT SPHERE (muted map colours read lavender under atmosphere), and the city lights are a deterministic list weighted toward the real dense belts — the same points the net of light is drawn between in the shot after. |
| `films.js` | ✅ SNG-680 — **THE OPENING FILM, AS DATA AND ARITHMETIC.** Erik: *"We should have some sort of opening cinematic or equivalent. Something that tells the story of the Earth at the AI singularity event … and how you are one of many — pushing on and being pushed by … the Arcs of Exesa."* **API** `openingReel`, `shotSeconds`, `codaShots`, `codaArc`, `codaRegionLine`, `shouldAutoplayOpening`. ⛔ **NOT ONE OF ITS WORDS IS IN CODE** — Aevi: *"Every string in `lines`, `after`, `title`, `begin`, `coda` and `controls` is player-facing (§29.7). DON'T INLINE ANY OF THEM IN CODE; read them from the file, so I can rewrite the film without a code change"* — so this module reads her script and computes only the two things a script cannot: how long a shot holds (`secondsBase` + words × `secondsPerWord` unless it names `seconds`), and what the coda's substitutions resolve to on this save. The reel is FLAT because a player moves through shots, not movements; each shot carries its movement's id and name so the progress track cannot disagree with the shot it is showing. ⚠️ **THE CODA'S ARC CANNOT BE LOCATED, AND THE RESULT SAYS SO.** Her ladder is *"the nearest arc with a hinge, front or connection at or near that place, then fall back to the nearest world-scale arc"*; measured, the 38 authored stages carry only `stage`/`name`/`publicFace`/`pressureOnAdvance`/`effects`/`onceLineKnown`/`onceNamed`, none of them names any of the 158 locations, 0 of 10 arcs carries a `regions` list, and `arcReachesRegion` answers true for every world arc by its own rule — so the rung that fires is authored order, and `arcBy` is required to admit it rather than let a caller read declaration order as proximity. One line of `coda.arcPreference` ends that. ⛑ "At the Crossing" is **colatitude 0, not an id**: four places sit within a tenth of a degree of the hub and only one of them IS it, so a start in the gate yard reads the Crossing's line. Pure — no DOM, no canvas, no fetch — which is what lets the pacing and the coda be gated without a browser; the 28 visuals live in `app.js`, drawn on the real terrain through `worldglobe.js`. |
| `version.js` | ✅ SNG-545: ONE SOURCE OF TRUTH FOR THE BUILD STAMP. **API** `APP_VERSION`. ⛔ It is its own module because `state.js` loads the whole content pack and cannot reach a const declared in app.js — so every authored file was fetched unversioned and a browser could answer a NEW app.js from last release's cache. Measured, not theorised: verifying v1.9.470 the page died on a cached `quests.js` missing an export it had just gained, and then served a cached `tier_signals.json` that made a council member read as one more irrigator. Four things are stamped from here — index.html's stylesheet and app.js queries, the import map that pins all 112 engine modules, and the query on every content fetch. ⚠️ app.js keeps a GATED COPY because six readers take the version from its const; `scripts/bump_version.mjs` writes all three and `scripts/module_map.mjs --check` fails the ship when any two disagree. |
| `repair_note.js` | ✅ ERIK 2026-09-11 (§171): THE ASK CHANNEL'S REPAIR NOTE MEASURES THE STATE, NOT FOUR COUNTS. **API** `repairFingerprint, repairNote, REPAIR_FIELDS`. ⛔ The note under a GM repair compared four counts (holdings, quests, NPCs, facts) before and after `applyTurn`, so a repair that changed an EXISTING record — Logana's charge corrected, same number of NPCs — read NOTHING MOVED under a narration that said done. `repairFingerprint` serialises every collection the sixteen op families write (underscore keys and timestamps dropped); `repairNote` says one of three true things: changed; an op family did not take (the isolated failure `applyStep` records, with its message); or nothing was different afterwards, it may already have been so. Consumed by app.js's ask handler. |
| `npcs.js` | The durable NPC registry (identity, history, relationships) via clamped ops. **API** `findExistingNpc, prettifyNpcName, applyNpcUpdates, setNpcName, relationshipBand, npcRegistryForGM, mergeDuplicateNpcs, migrateRelationships`. **NEVER** creates a person before fuzzy-matching an existing one. |
| `powerdeeds.js` | CCODE-1145 (Erik 12-18, asked whether a power a player breaks or a hold they take is so for everybody: "Yes"): **WHAT A PLAYER DOES TO A POWER IS SO FOR EVERYBODY.** Each game writes its own character's account in `world/powers/deeds.json`; every game adds the others' to its own, and the daily job reads them before the powers' day. **API** `DEEDS_FILE, deedsOf, deedsNew, addDeeds, othersDeeds, deedNews`. Pure. HIW §780 |
| `powers.js` | SNG-634: **WHO HOLDS THE GROUND, AND WHAT THAT COSTS YOU FOR STANDING ON IT.** **API** `powersFrom, powerById, powerStateOf, isStanding, headsOf, contingentsOf, powersReaching, dangerLiftAt, dangerLiftReceipt, raiderPowerAt, raidersFrom, notePowerLoss, breakPower`. ⛔ **Aevi's finding is the reason it exists**: the hold raid drew its attackers as `{ n: dangerLevel, what: "raiders" }`, so the band and legion machinery built in CCODE-404–407 had NOBODY WITH A NAME on the other side of the field. **C1** a raid on a hold inside a power's `reach` is drawn from that power's own strength, is named, and its losses PERSIST; **C2** effective danger = authored + Σ `dangerLift` of the STANDING powers reaching the place — Erik's 2026-07-19 ruling, so clearing them lowers it. ⚠️ **The lift is SIGNED**: the Keelmouth Slip carries −1 and the Firstsight Barony +1 over the same coast, and they cancel. ⛑ **`powerState` lives on the SAVE, never on the record** — two players meet the same authored Tollmen and only one of them has broken the chain-post. **NEVER** invents a second casualty rule: the rate is `bloodBand`'s, read from the raiders' side of the tide. |
| `powerminds.js` | CCODE-1113 (Aevi's Q54 session (a), `po/SPEC_power_minds.md` §2–§3; Erik 12-17 14:58: "one valley"): **WHAT EACH POWER IS WORKING TOWARD.** **API** `seedStances, mindOf, seedMinds, joltMind, dueToThink, mindSeason, claimThinks, mergeMinds, thinkAsk, readThink, keepThink, stepVerb, dayDraw, MISSION, SENDS, stepNow, planMission, settleMissions, missionNews, TOUCH, missionPlace, missionsAt, missionSeen, passingForGM, touchMission, touchedOdds, HOSTING, FOUND_OUT, WAY_IN, FEAST_STANDING, guestsOf, planGathering, gatheringAt, invitedTo, feastForGM, touchGathering, closeGatherings, gatheringNews, SERVICE, serviceOf, serviceForGM, applyServiceOps`. CCODE-1121 (§5b): service paid, sworn or pressed, on the player's own sheet (`service`) and, for an oath, as a pledge in what is still to come; a sworn player's orders follow the plan's step; refusing and breaking move standing, and a broken oath jolts the mind. CCODE-1119: a lordship or a sovereignty holds a gathering at its seat once a season, its guests from its fields and stances; an invitation reaches a player it has noticed who stands well with it, or one close to a guest; a way in is a roll by the host's temper, and being found out a scale. CCODE-1118: a mission where the character is today is a point on the plot board and the telling's PASSING THROUGH; what they do about it (`missionOps`) is written on it, shifts how it settles, and moves their standing. CCODE-1117: a plan's step that sends people out makes a mission (a share of the authored strength, by the road, leaving and arriving on world days), settled by the world tick alike in every game; a done mission moves the plan on. A shared mind per power (aim, why, arc, a plan of 3–5 steps on its own verbs, stances seeded from its fields, people included) in `world/powers/valley.json`, thought on Haiku (`power-mind`) at the world's season turn or a jolt, claimed in the file before it is thought. `powers.verbForPass` leans to the plan step on days the seeded draw falls under 0.6. Standing, holds and growth stay each player's. |
| `worldengine.js` | CCODE-1139 (Erik 12-18: "there needs to be only 1 offstage world engine and it's effects. the players can add to that, but their own game doesn't control and run it"): **THE ONE OFFSTAGE WORLD ENGINE, build (a): the arcs.** One state in `world/arcs/world.json`. The daily job (`scripts/world_engine.mjs`, `.github/workflows/world_engine.yml`) counts the offstage lean and makes the month's turn (every 30 world days, one stage at most); a game reads it and adds its character's pushes (`worldtick.syncWorldArcs`). The heads-up on the World tab and the week's warning. **API** `ARCS_FILE, ENGINE, engineOn, seedArcs, wholeState, leanOf, offstageDay, countOf, turnArc, runDays, addPushes, newPushes, worldStageOf, forecast, changesForMe, holdsIt, wayOf, leversFor, headsUp, warningFor`. Pure. `rules.worldEngine`. HIW §774 |
| `newshome.js` | CCODE-1140 (Erik 12-18: "some things show up when they're just ordinary things that have a better home now"): **WHERE A LINE OF NEWS BELONGS.** Its writer gives it `home` (person, arc, power or hold) and the id it is about; `tellNews`, the one door into the news (`worldtick.tellHere`), keeps it there in `worldState.lately`, or tells it. Read by the who-is card, the World tab, the hold's book, the minds (`npcmind.whatTheyKnow`, `powerminds.thinkAsk`) and, for people in the scene, `newsForGM`. **API** `LATELY, homeOf, isClose, tellNews, latelyOf, agoShort, wasOrdinary`. Pure. HIW §775 |
| `offstage.js` | CCODE-1142 (Erik 12-18: one offstage world engine), build (b): **THE FIGURES' LIVES, LIVED ONCE FOR EVERYBODY.** The daily job runs the pass each game ran (`worldtick.advanceGeneratedOffscreen`, `asWorld`) with dice fixed by the day, and keeps it in `world/offstage/world.json`; a game reads it (`worldtick.syncOffstage`) and calls the pass with `worldRuns`. What a game tells it is four facts, in `world/offstage/players.json`. **API** `OFFSTAGE_FILE, PLAYERS_FILE, OFFSTAGE, NOT_KEPT, SHOWN, figuresOn, wholeOffstage, dayDice, factsOf, factsStale, addFacts, playersSeen, worldActor, keepDay, takeOffstage`. Pure. `rules.worldFigures`. Build (c), CCODE-1143: the powers' day runs in the same job (`powers.powersDay`), kept as `worldPowers`; a player's own blows stay in the save (`powers.yourBlows`). `rules.worldPowers`. HIW §777, §778 |
| `questworld.js` | CCODE-1170 (one list §12 (f); Erik 12-18: "it's not like they can restart that quest"): **ONE QUEST, ONE RECORD, IN THE ONE WORLD** (`world/quests/valley.json`). `questsMine`, `mergeQuests` (the furthest part, whoever first brought it there, the first ending), `questStanding` (free, shared, held, taken, over), `comeInto` (taken up where it stands), `followWorld` (what others did since), `othersOnIt`, `questsNews`. A quest somebody had before the record stays theirs. Pure; dial `rules.quests.oneRecord`. |
| `creator.js` | CCODE-1171 (one list §11, §12 (e) and (g); Erik 12-18: "the creator figures out what it is, what it needs… and passes it to the creators who create those things then back to the others who need to know they exist"): **SOMETHING NEW, MADE WHOLE AND TOLD TO EVERYBODY** (people, quests, and the one thing a quest turns on: CCODE-1176, `def.thing`, `row.items`). Where one starts: `nearEnough`, `seedsNear`, `answeredBy` (a written quest already answers it), `spokenFor` (nobody is put into two stories), `questNeeded`, `pickSeed`. The keeper's library: `SHAPES`, `libraryOf`. The Creator's plan: `planAsk`, `checkPlan`. The quest keeper's writing: `questAsk`, `checkQuest`, `givesAway`. The Registrar: `filedAs`, `mergeMade` (`world/quests/made.json`), `takeIn`, `unused`. Pure; app.js `growAQuest` makes the calls, after a beat. `rules.create.door: "off"` makes nothing |
| `ripples.js` | CCODE-1172 (one list §11 (c)): **WHAT AN ENDING CHANGES FOR PEOPLE WHO WEREN'T THERE.** `writtenRipples` (the author's own `world_event` effects first), `owedRipples` (asked for once, by the game that ended it), `rippleAsk`, `checkRipples`; they go on the quest's one record. On its day each is true for everybody: `ripplesNow` (the digest every mind reads), `ripplesForGM` (among the world's events), `rippleNews` (once a game, to whoever is near: `reaches`), `rippleSeeds` (a new quest can grow from one). Pure; app.js `ripplesOf` makes the call |
| `madecrafts.js` | CCODE-1173 (one list §11 (d); Erik 12-18 07:30: every skill the game makes waits for his yes before it spreads): **A CRAFT THE GAME MADE, WAITING, AND THEN IN THE BOOK** (`world/crafts/made.json`). `craftsToOffer` (the whole crafts written for people in play), `forBook`, `nearestInBook`, `mergeCrafts` (an answer stands), `judgeCraft`, `craftsWaiting`, `intoTheBook`, `craftsNews`. Pure; app.js `syncCrafts` reads and offers once a world day, `newCraftsHtml` is where they are answered (the Author page). `rules.create.crafts: "off"` shares nothing |
| `pagezoom.js` | CCODE-1177 (Erik 12-19, on a phone: "stuck inside a zoomed glass window… same for the skill circle"): **THE WAY BACK OUT WHEN THE BROWSER ITSELF IS ZOOMED.** `watchPageZoom` gives the fingers back from whatever turns under them (`--hands`, read by their `touch-action`; `pageZoomed()`, read by the ones that listen for themselves) and stands a button in the corner of what can be seen (`wayOutAt`); `zoomPageOut` takes the page back |
| `glasspanel.js` | CCODE-1177 (Erik 12-19: "the info window blocks a lot of view. can we make it resizeable/movable and collapsable?"): **THE GLASS'S CARD, A WINDOW OF ITS OWN.** `movePanel`, `sizePanel`, `fitPanel` (never off the glass, over the buttons or over the way out), `panelOf` (the bar, the corners, the fold), kept on the device by the size of the screen |
| `questdoors.js` | CCODE-1169 (one list §12 (a) to (d); Erik 12-18: "they need some sort of people, place, or thing that makes it available"): **THE QUEST KEEPER.** `doorsOf` (who gives it, who knows of it, where it starts or stands, what carries it), `openDoors` (open here and now: to be asked, or only heard of), `wouldAsk` (why this player), `heardOf` / `hear`, `doorsToTell` / `doorsForGM` (two at most, and less often the longer it's left), `settleDoorOps` (taken only through a door; a written quest is never made a second time). No offer to everybody. Pure; dial `rules.quests.doors`. |
| `comers.js` | CCODE-1167 (one list §8 (c), (e); Erik 12-17: "they have minds now"): **WHAT EACH OF THEM DOES WHEN YOU DIE.** `whoIsAsked` (the closest four who would come, and up to two enemies made in play), `comerAsk` / `readComer` (go, gather, sing, keep, can't, and what next if it fails), `foeAsk` / `readFoeSeal` (seal, gather, leave), `writeMinds` (onto the fall's own record, so every game works out the same course), `whatTheyDid`, `keptOfIt`. What comes of it is `threshold.js`. Pure; dials in `rules.death`. |
| `nextstory.js` | CCODE-1164 (Aevi's P175, F419): **THE STORY AFTER THIS ONE.** `nextStoryAsk` (what has happened lately first, whom it touched, how the old stories ended; why they came is one line, marked answered), `retold` (its endings are the example's or an old story's, or it shares too much with one) and `livedAlready`: either sends it back once, with the reason. `waitingRetold`: one already waiting, with nothing of it lived, is written anew. Pure. |
| `trade.js` | CCODE-1162 (Erik 12-18: "they should get approached with jobs so they get money"; the one list §15 (b), (c), (e)): **WHAT THEY DO FOR A LIVING, AND WHO COMES WITH WORK.** `tradeAsk` / `readTrade` / `plainTrade` (read once from their own words), `approachDue` (a day of theirs AND a dozen beats, in a settled place with nothing else going on; sooner when poor, seldom after three noes), `whoComes`, `pieceWorth`, `bringWork`, `approachForGM`, `servedUnpaid` (a service with no price named is asked about once). Pure; dials in `rules.work`. |
| `work.js` | CCODE-1161 (Erik 12-18: "the game should remember to pay them for services rendered"; the one list §15 (a)): **PAID WORK, AND WHAT THEY ARE OWED.** `applyWorkOps` (agree, done, pays, forgive, refuse: the storyteller says it is done and the engine pays the terms, once), `withoutTheSamePay` / `paidByHand` (the same coin is never paid twice), `workTold` (a yes to paid work nobody recorded is asked about), `workForGM`, `paySaid`. Pure but for the `pay` it is handed. |
| `hires.js` | CCODE-1160 (Erik 12-18: "a hired horse is still a horse a character has"; Aevi's P192): **ANIMALS THAT ARE WITH THEM AND AREN'T THEIRS.** `takeHire` / `hirePaid`, `hireOwed` (so much a day past what was paid, and never more than it is worth), `takenBackAt` (home, or a yard that keeps horses), `handBack` / `makeTheirs` / `loseHire`, `termsSaid`, `hiresForGM`. `pace.js` counts each as one rider's mount and makes one of a `lend`. Pure; the app moves the money. |
| `release.js` | CCODE-1157 (Erik 12-18: "an option to release unplayed characters into the world"): **A CHARACTER LET GO, AS A PERSON OF THE WORLD.** `canRelease`, `releaseDraft` / `homesFor` (what the page opens with), `personFrom` (their own sheet as a person's record), `settleIn` / `takeOut` (the shared world's merge, by the canon's one door), `settledNews`, `fillAsk` / `readFill` (the blanks, from their record). Pure; `worldtick.js` `releaseIntoWorld` / `takeFromWorld` carry it. |
| `carryon.js` | CCODE-1156 (Erik 12-18: "letting them pick up and play a companion"): **CARRYING ON AS ONE OF YOUR OWN PEOPLE.** `whoCarriesOn` (who can be picked up), `characterFrom` (their own sheet, as a character), `theOneWhoFell` / `whoTheyKnow` (the one who fell, and the rest, as people in their story), `questToBringBack`, `wayIn` (a reach needs a craft that walks into the dark), `carryOnForGM`, `playedBack` / `otherSide` (afterwards each is a person in the other's story, grown as much as they were played), `pointsUnspent`. Pure; the app does the birth and the saves. |
| `deathscene.js` | CCODE-1156 (Erik 12-18: "that death page needs a nice rich death scene"): **THE DYING, TOLD.** `deathSceneAsk` (the hands, the letting go, the dark, from what is settled and from their own record), `reachSceneAsk` (a reach that failed, from inside the dark), `readDeathScene` (the scene and what to paint of it, apart), `lifeOf`. Pure; the app calls the model once and keeps it on the death. |
| `threshold.js` | CCODE-1155 (Erik 12-18: "death. We need it to be real"): **THE THRESHOLD AT ONCE, THEN REAL TIME AWAY.** `thresholdTries` / `playThreshold` / `settleThreshold` (whoever is beside you, what they have, each roll), `partyFor` / `hoursToReach` / `courseOf` (who comes, when, and how it goes: seeded from the fall, the same in every game), `comeBack` (marks, debts, a quest's return), `darkCard`, `returnedForGM`, `endNews`. Dials in `rules.death`; `real: "off"` is the game before it. Pure **CCODE-1175:** whoever walks for the ones nobody comes for, and whoever is fetched when nobody near knows the way, is one person in everybody's world (`fall.walker`; app.js `nameTheWalker`). |
| `picturestack.js` | CCODE-1153 (the one list, picture stacks; Erik 12-18): **A STACK OF PICTURES FOR EVERYBODY, AND ONE FOR EACH FORM.** `stackOf` (the world's look, then shared favourites, never above the viewer's rating), `shareFavourite` / `takeBack` over `world/pictures/stacks.json`; `formsOf` / `formNow` / `formsShown` / `meetForm` over a record's `shapeLook` or `forms`; `shapesForGM` and `shapeSaid` for the storyteller. Pure |
| `settings.js` | CCODE-1152 (Erik 12-18: "yes, switch my profile to Standard"): **THE LATER CHOICE OF HOW THE STORY IS TOLD WINS, ON EVERY DEVICE.** `choseSettings` dates what the Settings screen saves (`settingsAt`); `takeLaterSettings` takes a later choice from the shared copy before this device's copy goes up over it (`sync.js` backupSaves, app.js `settingsFrom`). Only `TOLD_HOW`: never the rating, the adult check or the young player's mark. A leaf |
| `subject.js` | CCODE-1144 (Aevi's Q66, step (b); Erik 12-18: "i get the same picture for that thing and it's description"): **ONE ANSWER TO "WHAT IS THIS?"** `subjectOf(id, kind, ctx)` reads every record of a person or place in one order (who, what one would see, what you know, how things stand, what the world says), and a card is a view of it. Other kinds answer through `whois.js`. **API** `SUBJECT, subjectOf, personSubject, placeSubject, topicFor`. Pure. HIW §779 |
| `worldfeed.js` | CCODE-1138 (one list §13; Erik 12-18: "all of these powers and minds need to have a feed in from the world"): **WHAT IS TRUE NOW, FOR EVERY MIND.** One digest from the shared world (`worldState`'s copy of crises, quest outcomes, arcs, the fallen, power missions and gatherings), and the part one mind would know: a power by its reach, a person by where they live, news in short elsewhere. Authored lines marked for the storyteller never reach a mind. **API** `FEED, feedOn, worldDigest, feedFor, newsDayFor, sharedArcStage, agoSaid`. Pure; app.js asks (`worldFeedNow`, `feedForPerson`), `powerminds.thinkAsk` and `npcmind.whatTheyKnow` carry it. `rules.worldFeed`. HIW §773 |
| `picturelist.js` | CCODE-1132 (Erik 12-18: "For the pictures we should start a list... late night, the turn checks the list and how many free pictures we have left and uses them"): **THE PICTURE LIST**, shared in `world/pictures/wanted.json`, each picture by its exact address, drawn at the art service's 23:30 UTC run while the day's free allowance lasts. **API** `WANTED_FILE, wantedEntry, mergeWanted, tonightOrder, markDrawn, pruneWanted, costOfURL`. Pure; app.js reads and writes (`wantPicture`, `syncPictureList`), the service draws (`nightRun` in worker/src/index.js). CCODE-1136: `headingPlaces`, the places one road from a player, listed ahead. CCODE-1137: **which ratings of each place are already drawn**, shared in `world/pictures/valley.json` as marks, so a player is shown one at their rating or milder: `DRAWN_FILE, drawnFor, levelOfAddress, newlyDrawn, mergeDrawn` (`syncDrawnPlaces`, `sharedPlacePicture` in app.js). HIW §767, §771, §772 |
| `hungers.js` | CCODE-1115 (Aevi's Q53 session (a) part 1, `po/SPEC_fair_hungers.md` §1–§2): **THE FAIR HUNGERS: WHO HERE IS NOT WHAT THEY SEEM.** **API** `HUNGER, TRUST_DEEDS, HUNGERS_FILE, maskName, idOfName, blockOf, maskPersonRecord, installHungers, hungerOf, seenOf, hungersHere, hungerForGM, nextTell, applyHungerOps, seenThrough, mintHunger, mergeHungers, TURNS, LOSSES, satisfies, takenForGM`. CCODE-1124 (session (b) part 1): turned (fed, bargain, ally) only by an offer that is one of what satisfies it, kept with its how, after which it doesn't lure that player; a lure reached costs one of five things, a memory written as gone with a way back (`memoriesTaken`, `takenDetail`). CCODE-1120: the legend is met as its mask (`maskPerson`), and a full reveal shows `reveal`; one minted person in forty is a Fair Hunger, drawn by id at `generate`, shared in `world/hungers/valley.json`. CCODE-1116: the player's trust in them, from deeds, is how far up the ladder they can climb (one rung past it). The hidden block (mask, nature, feeds, lure, 3–5 fixed tells, satisfied by, ladder) never rides on a person's record: `content.hungers` by the person's id for the authored ones, `character.hungers` for one made in play. The storyteller's block (`hungerDetail`) is its one reader, only when one is in the scene; `hungerOps` keeps a rung from their ladder and a tell by its number; a refuted claim of theirs drops them a rung. Where they stand with a player is `character.hungerSeen`. |
| `nemesis.js` | WHO THIS CHARACTER'S NEMESIS IS (SNG-648). **API** `eligibleNemeses, scoreNemesis, nemesisCandidates, buildNemesisPrompt, applyNemesisChoice, protectsOffscreen, nemesisIdOf, inheritNemesis, nemesisForGM, nemesisOverdue`. ⛔ **SIX AUTHORED SIGNALS, AND EVERY ONE SAYS WHETHER IT COULD BE READ AT ALL** — `unreadable[]` comes back beside `hits[]`, because a signal scoring zero for want of data looks exactly like one that looked and found nothing. ⛔ **A BOUND NEMESIS IS NOT KILLED OFFSCREEN** — one predicate, both doors (`worldtick.applyEpicClashOutcome` and `fates.adoptFates`): wounded, never slain, except by the character or in a scene they are present for. ⚠️ The CHOICE is a model call (it judges whether the figure and the arc answer each other, which no score can); reconcile stakes the shortlist and `app.maybeChooseNemesis` binds it off the play loop. |
| `places.js` | Per-location permanence (visits, durable notes/flags outliving the scene). **API** `notePlaceVisit, applyPlaceUpdates, placeMemoryForGM`. **NEVER** stores scene-scoped/ephemeral changes. |
| `vectors.js` | Attunement-gated legibility of a place's spectrum axes. **API** `vectorLabel, notePerception, perceivedVectors, vectorSummary`. **NEVER** reveals mid/subtle axes without attunement or a perceiving ability. |
| `inventory.js` | Items as first-class objects + resolve-before-add stacking. **API** `resolveInventoryItem, normalizeInventory, fromCatalog, addItem, dedupeInventory, nameItem, findItem, removeItem, consumeItem, equipmentBonus, inventoryForGM`. **NEVER** breaks legacy string saves — `normalize` migrates losslessly. |
| `quests.js` | Quest state (freeform ops) + **structured quests (§14)** with effects[] application. **API** `resolveQuest, applyQuestUpdates, dedupeQuests, questsFor, questsForGMView, questPublic, hydrateQuest, questsForGM, slugify, isRealQuest, startStructuredQuest, completeQuestStage, resolveStructuredQuest, availableStructuredQuests, routesForCharacter, structuredQuestsForGM`. **A QUEST CAN BE LOST** (CCODE-459, Erik's ruling): a stage may carry `choices` — a decision with its own `effects[]`, paid through the same applier the endings use, which may `forecloses` endings or `opens` one; an outcome may declare `failure: true` and the quest ends `failed`, paying its effects, deed, chronicle and wake like any other ending; and `deadlineDays`/`deadlineOutcome` let the days simply RUN OUT, in absolute world days, derived from `startedWorldDay` so an unstamped save can never lapse. A structured quest ends exactly one way — through an outcome — and the flat `fail` op no longer bypasses that. **`truth` IS THE GM-EYES DRAWER** (CCODE-458) — authored on a quest, a stage or an outcome, fetched from the def for the GM under gm.js rule 4, never written into a save, and DELETED by `questsFor`, which is the call every player surface makes. **THE DEF OWNS THE WORDS AND PLAY OWNS THE STATE**: every read AND every write resolves prose, stages and outcomes through the def, so a content fix reaches a started quest and an ending authored later is a live button. **NEVER** silently drops an unresolvable op — surfaces a note. |

**Memory / knowledge**
| Module | Owns · API · Never |
|---|---|
| `codex.js` | The character's knowledge graph (typed topics + facts) via clamped ops. **API** `ensureCodex, resolveTopic, applyCodexUpdates, seedReferenceTopic, summaryPressure, topicsNeedingSummary, applySummaries, markNotSame, mergeInto, mergeCodexTopics, suggestMerges, codexForGM, searchCodex` (re-exports `namesMatch` for back-compat — it belongs to `namematch.js`). **NEVER** writes topics outside clamped ops, with ONE stated exception: `seedReferenceTopic` (CCODE-483) mints the world's own furniture — the powers a character has heard of — and refuses to touch a topic play has already written. ⛔ **NO TOPIC CAP** (CCODE-484, Erik): a learned subject is never refused; `summaryPressure` condenses harder as the codex fills, which is what replaced the old stop at sixty. |
| `facts.js` | The durable non-scrolling ledger of load-bearing facts, each from its day until something ends it, fed every turn. Routes every `factUpdates` op. **API** `ensureFacts, applyFactUpdates, factsForGM, pinFact`. **NEVER** lets the GM contradict a fact, files what somebody only said as one, or forgets one that has ended (`ended.day`). |
| `claims.js` | **What somebody says is not what is so** (CCODE-764 to 768, `po/SPEC_aevi_said_and_shown.md`). It also reads a Codex line that only repeats a claim back to that claim (`claimsBehind`, `learnedAndSaid`, CCODE-779). A ledger line is `shown`, `said` or `held`. Claims and their GM-private truth, which crafts see through them, which make a lie hold, how far and how long (the craft's own scope, rank and intensity), and what time and action change. **API** `basisOf, shownFacts, makeClaim, confirmClaim, refuteClaim, changeThing, readingFor, readingForGM, exposeClaim, lieEnvelope, makingFor, makingForGM, holdLie, hideFact, collapseHeld, fadeHeld, claimsForGM, heldForGM, wordOf, loneWords, heldWords`. **NEVER** moves a claim's truth once it is decided, exposes or holds one without a roll that was won, or prints a GM-private line to the player. |
| `held_world.js` | **A lie a craft holds for a whole people is believed in everybody's game** (CCODE-769), in `held` in `world/canon/<region>.json`, until anybody breaks it. **API** `heldToSend, foldHeld, takeHeld, hearHeld, notForTheWorld`. **NEVER** lets a claim out of the game it was made in, or un-ends what has ended. |
| `names.js` | **One name, one home** (SNG-182). A display name lives on the record its id points at; `{{kind:id}}` tokens in authored prose resolve at prompt-assembly and render time. **API** `nameOf, renderNames, renderNamesDeep, tokensIn, collectTokens, NAME_KINDS`. **NEVER** resolves at content LOAD — SNG-111 progressive naming is per-character, so baking a name once would destroy it; and never shows a player raw token syntax. |
| `affiliation.js` | **One affiliation impl** (SNG-185) — what KIND a person is and what they PRACTISE, from role → skillsObserved → region, provenance on each; the two mint paths (generate.js + the GM meet-path) both call it. **API** `readPeople, readDomains, affiliationOf, regionHomeTradition, buildPeopleVocab`. **NEVER** matches the people vocabulary against the tradition vocabulary — kind is what you ARE, domains what you PRACTISE (Erik's SNG-174 ruling); and never invents a people. |
| `namematch.js` | The shared name-resolution primitive (normalize + conservative fuzzy). **API** `normName, namesMatch, resolveByName, namesTold, namesNotShown` (CCODE-788: the names a telling used that the GM had not been shown; a log, and nothing acts on it). **NEVER** takes a dependency — kept dep-free to break the codex↔quests import cycle. |
| `firetests.js` | SNG-560 / Erik: *"go after the 15 never-emitted ops"* and *"fire testing every part of the game. There are still parts that have never been used."* **API** `FIRE_TESTS, diffKeys`. ⛑ **ONE REPRESENTATIVE OP PER NEVER-FIRED CLASS**, built against the character in hand and handed to the SAME `applyTurn` a beat uses — no stub, no seam (Erik 2026-09-05: harnesses simulate the real game). ⚡ **MEASURED FIRST, AND THE FIFTEEN SPLIT IN TWO:** 11 UNTRIED (never fired AND no state — unambiguous) and 4 UNKNOWN (`holdingOps`, `bandOps`, `adoptSchool`, `newAbility` — state exists, but `_opEmitted` began 2026-07-19 and the save is older, so a zero beside it proves nothing until `countsCoverWholeLife`). ⛔ **`no-op` — applied cleanly and wrote nothing — is the `pendingCompanyOffers` shape and the finding this exists to surface;** `threw` is a live defect; `not-applicable` is correct behaviour, never a failure. **NEVER** runs outside dev mode, **NEVER** touches the live character (the runner swaps the binding to a deep copy and restores it in a `finally`), and applies for real only when explicitly asked. |
| `devreport.js` | SNG-559 / Erik: *"make them a robust Play/Dev that generates the data you would need to find and fix anything that is misfiring or not wired along the way"* — and *"I don't want to have to copy and paste anything... so make it so the outputs go back to the repo for you to read as needed."* **API** `buildDevReport, unknownOpsIn, fieldCoverage`. ⛔ **THE DESIGN IS ONE DAY'S BUGS, AND THEY ALL HAVE ONE SHAPE: a wiring fact the running game already knew and nobody collected** — `moveTo 20 ✓0` (a badge wired on one branch, so its number could never rise), an invented `companionOps` discarded in silence, ops trapped in the narration, "Done." with no op, `pendingCompanyOffers` written and never read, `partyOps` at 3 emissions in 369 turns, `age` 0 of 53 and `sex` 6 of 54. ⚠️ **NOT ONE needed a new measurement to be detectable — they needed someone to look.** Pure builders; the writer lives in app.js and pushes to `data/dev/report-<playerKey>-<charId>.json`. **NEVER** writes onto the character save (it is 1.38MB and every write uploads all of it — SNG-550), **NEVER** runs outside dev mode, and **NEVER** lets a failed send interrupt a beat. |
| `devcapture.js` | **See the machine** (SNG-186 §2f) — a dev-only ring buffer of model exchanges: assembled prompt, raw response, parsed result, ops fired. Fed by an observer `callClaude` invokes; the dev screen reads it for firing counts per op-class. **API** `armDevCapture, recordCall, annotateLatest, devCaptures, clearCaptures`. **NEVER** arms in a player view — `armed` starts false and only isDevMode() flips it, so in normal play the observer is null and this holds nothing (§3.4). |
| `assignments.js` | **The world honours delegated work** (SNG-191 §4). A delegation is STATE: a named person put in charge of ongoing work, optionally against a crisis. The tick ADVANCES the work (progress/stall/problem/done) instead of imagining moods; a charge against a crisis is the mechanism that can push it back. **API** `ensureAssignments, addAssignment, advanceAssignment, progressAgainst, assignmentsForGM`. **NEVER** invents work that was not delegated, and never caps how far a problem or success may run (§4b unguardrailed). |
| `latentarcs.js` | **The world's own agenda** (SNG-191 §7, the generation turn). Arcs FOMENT on the world count whether or not anyone has seen them and SURFACE at thresholds — discovery is a late event in a thing that has been building. Three fates: handled, resolves-itself (§7.3), grows. **API** `ensureLatentArcs, seedArc, fomentArc, surfaceableArcs, markSurfaced, setArcFate, seasonalPressure, arcsForGM`. **NEVER** springs an arc from nothing at contact — every one carries a CAUSE that existed before it surfaced (§7 inv2); an arc may complete with no player involvement (§7 inv3); growth is uncapped (§7 inv1). |
| `braids.js` | **The generative core, made real** (SNG-196). Co-activating two crafts in one action EARNS a **braid** past a threshold (`BRAID_RIPEN_AT`) — a new, FULL-SCHEMA ability minted onto the character (into `customAbilities`, so `fullCatalog()` resolves it everywhere) that neither parent could do alone. **No authored recipe required** — that absence was the whole gap (a save with 40 co-activations and 0 braids, because only 3 recipes existed and none for the crafts played). **TIER scales with POWER** (the deeper parent's rank sets the ceiling). The name is the model's suggestion OR the player's; the stub `buildBraidDef` falls back to is itself a valid, playable craft, so a mint never halts. **SNG-197** the mint is a MOMENT (its own beat, GM-named + player-overridable), and `isLegalEmergent` enforces the emergent capability against the real 24-verb vocabulary — a hallucinated verb is rejected, not accepted-and-logged. **API** `mintableBraidsFor, buildBraidDef, mintBraid, braidTier, braidKey, isLegalEmergent, BRAID_RIPEN_AT`. Reconcile v14 backfills the braids a save has already earned. |
| `wheelgeom.js` | **The wheel is a map** (SNG-202). Places a craft on the ONE great circle by its COMPOSITION — the angular authority is a tradition's ring position, never a second coordinate system. The headline is the two-point case: a **braid** sits at the shorter-arc midpoint of its two parents, radius pulled inward by how far apart they sit (adjacent → rim, cross-circle → centre); the antipodal case resolves deterministically (clockwise from the lower ring) and reads as "spans the circle." **API** `braidPlacement` (+ internal `ringMidpoint`/`ringSeparation`). **NEVER** a force/physics layout — same composition, same position, every load. |
| `recipes.js` | **Found once, known forever** (SNG-201). A braid pairing anyone has already found becomes a global **recipe**; a later finder ADOPTS its name/prose/emergent reach instead of minting a duplicate — the discovery stays theirs, the craft is the world's, first-finder attributed. A NEW store (`world/braid_recipes.json`), deliberately NOT `emergence_recipes` (whose consumers are prescriptive — a recipe must stay DESCRIPTIVE, never a gate; the SNG-196 regression). **Numbers are never shared** — tier/levelReq/energy derive from each adopter. **API** `ensureRecipeStore, buildRecipeRecord, recipeFor, recipeToAuthored, mergeRecipes, firstFinderName`. **NEVER** promotes a STUB, and never overwrites a landed world-name (first-PUT-wins via `pushMergedFile`). |
| `authormode.js` | **The author god-mode** (SNG-207b). Erik-as-AUTHOR (not the character, not the in-fiction GM) sets anything on the save with NO fairness or trace check — the deliberately SEPARATE surface the SNG-207 §0 guard reserved: a distinct entry point (`applyAuthorOps`), never a `skipFairness` flag on the fair-GM `stateOps`. It crosses FAIRNESS (grants xp/levels/power items/abilities, forces arc stages — everything the fair GM refuses) but NEVER SAFETY: rating/minor are not character state, so they are simply never exposed. Dev-gated at the `⚙ Author` panel; every edit logged to `character.authorEdits` (append-only, separate from the `corrections` ledger). **API** `applyAuthorOps, AUTHOR_OPS`. **NEVER** a lever on content-rating or minor-safety, and never reachable outside dev mode. |
| `wake.js` | **The wake engine** (SNG-204 — the keystone of SNG-203). A resolved SIGNIFICANT outcome (world/tradition/regional tier, or any `arc_stage` move) leaves a **WAKE**: `source` (provenance), `change` (the applied effects, kept), `pressure` (the moved stage's authored `pressureOnAdvance` — the inference seed), `scale`, and `connectsTo` (the neighbouring arcs it presses on). Closes the loop the world had open — consequences used to land durably and then STOP (`quest_seed` pinned "A thread opens…" nothing opened). Now: the CHEAP path leans (signed by the move's direction) on each existing `connectsTo` neighbour via `worldState.wakeArcPushes`, folded into `arcStageNow`'s net so a neighbour's stage actually moves (the substrate stirring nudges the storm); wakes **decay** and close unengaged on the world-tick; `wakesForGM` surfaces the open ones as the next-thread seed. **API** `createWake, decayWakes, wakeArcPush, wakesForGM`. **NEVER** wakes on a trivial outcome (rarity is the point), and the model-generation path (a full new quest minted FROM a wake) is Phase 2. |
| `analysis.js` *(if present)* / `substrate` helpers | *(no separate analysis.js in Singularity — that pattern lives in Tether; noted so the map stays honest.)* | |

**Sync / shared canon**
| Module | Owns · API · Never |
|---|---|
| `build.js` | CCODE-394 A TAB RUNNING AN OLD BUILD DOES NOT WRITE TO THE WORLD. Erik: "any browser running the game would have an auto reload on next action… would that minimize the risk of having an old version written?" ⚑ The hazard has bitten twice — a stale tab overwriting the shared region file on its next tick, and SNG-549's three pushes carrying lower revs onto a good copy. `version.json` (written by `bump_version.mjs` and nowhere else) is what a running tab can ask; `staleBuild` compares it with its own baked `APP_VERSION`, cache-proof and never a verdict when it cannot ask. Read by `sync.js`'s one write chokepoint, which REFUSES the write (`GH_STALE_BUILD`), and by app.js, which reloads through a fresh URL once the turn and any encounter have cleared. NEVER on a rollback — only a strictly newer build counts. ✅ §277 |
| `canon.js` | Shared-canon promotion, contradiction→ranked opposed roll, rating-lens. **API** `ensureCanonStore, canonRecords, promotionCandidates, buildCanonRecord, weightOf, findCanonCollision, resolveContradiction, promoteInto, mergeCanonStores, lensDecision, adaptView, canonForViewer, SEXUAL_MARKERS, HARD_INTENSITY_MARKERS`. **NEVER** overwrites authored core canon (weight floor 100) or needs a human curator. |
| `sync.js` | GitHub transport for the shared world (owned-file writes + append-only ledger, SHA-retry). **API** `getSyncConfig, setSyncConfig, syncEnabled, ghList, fetchRepoJSON, fetchLedger, fetchLedgerMonths, fetchLedgerAll, pushOwnedFile, pushMergedFile, appendLedger, fetchRemoteCharacter, resolveSaveConflict, pushCharacterGuarded, backupSaves`. **NEVER** edits shared/region files in place — region state is written only by the world-tick. |
| `party.js` | Shared scenes (anchor, ordered beat log, round-robin turns) with merge-on-conflict. **API** `newSharedScene, addMember, isMyTurn, nextTurn, mergeBeat, setEncounterState, partyBlockForGM, fetchScene, listScenesAt, pushSceneWithMerge`. **NEVER** blind-overwrites the shared scene — refetch + re-apply beat on SHA conflict. |
| `partytime.js` | CCODE-771 ONE TIME AND ONE PLACE ONCE STORIES MEET (Erik, 2026-12-12; `docs/HOW_IT_WORKS.md` §9c). The scene's `time` is an hour it started at and each person's grow-only total of hours; `place` is the leader's; the save's `partyTime` is how far it has kept up. **API** `partyHours, partyPhase, openPartyTime, meetingPlan, meetingWords, meetPartyTime, leadPartyTime, countHours, countRest, partyReport, applyPartyReport, partyAhead, followHours, partyTimeForGM`. **NEVER** compares two people's day numbers, and never asks the code that moved a clock how far it went. |
| `partyvoice.js` | CCODE-773, eased by CCODE-776: WHO THE OTHER PLAYERS' CHARACTERS ARE TO A TELLING (`docs/HOW_IT_WORKS.md` §9c). Marks a choice that is put to a partner, tells the GM how far to take an action aimed at one, and reads what a telling gave them, for the record only (`character._partnerVoiced`). **API** `partnersOf, voicesPartner, partnerAddressed, markPartnerChoices, partnerActionForGM`. **NEVER** asks for a telling again or changes one: the GM tells everybody (Erik, 2026-12-12). |
| `npcmind.js` | CCODE-793, 795, 800 A MIND FOR THE PEOPLE A TURN TOUCHES (layer 3 of Aevi's `po/SPEC_aevi_agent_architecture.md`). On in developer play, and off with the Machine switch or `?mind=0`. Whoever is spoken to, acted on, or has had something move since they last thought is asked, all at once and before the turn is told, what they want, fear, won't have, would do and say, and keep back; the GM is handed it as `npcMindDetail`. Everything that happened to them is numbered in what they are told, and a change in who they are has to name the number. CCODE-818 (§16): the scene decides how many think, the same for every character (`whoThinks`: `{full, short}`, two and four at the most, `MIND.full` and `MIND.short`): in full whoever the turn is on, and short, on the cheap model (task `mind-short`), everybody else the last telling showed doing something (`actsIn`, `shownDoing`) or the player's words name, whoever travels with them included. `askThem` asks them all at once; `edgesForGM` hands the GM the short ones in a line each; a short mind stays in `mind.lately` and never goes on a sheet; `noteMind` counts them in `short` and `noteScene` how long a turn waits. **API** `whoThinks, whoseMinds, whoIsAddressed, matters, actsIn, whatTheyKnow, mindAsk, shownDoing, shortAsk, readMind, readShort, keepNames, mindForGM, edgesForGM, mindsForGM, askMind, askThem, rememberMind, noteMind, noteScene, notePair, noteBetter`. **NEVER** is handed the GM's context, asks anybody who has no part in the scene, or more than two in full and four in short, gives a mind to another player's character, names anybody, writes to the player, or holds a turn longer than fifteen seconds. |
| `truth.js` | CCODE-798 THE CANON KEEPER (§12 of Aevi's `po/SPEC_aevi_agent_architecture.md`). Reads everything already so out of one save, ranks it against the moment, and hands the GM the few that bear on it as `truthsDetail`, beside the minds. On a turn a small call does the choosing (developer play, and off with the Machine switch or `?keeper=0`); on Ask GM code does. `TOLD` is the one place that says how much of the story and of a person's record the GM is sent every turn. **API** `TOLD, KEEPER, truthsOf, rankTruths, shortList, pickTruths, keeperAsk, readKeeper, askKeeper, truthsForGM, noteKeeper`. **NEVER** writes a truth, changes the record, hands on words that aren't the record's own, tells Ask GM what only the GM may know, or holds a turn longer than eight seconds. |
| `continuity.js` | CCODE-819 A TELLING IS HELD AGAINST THE RECORD (§4 and §12i of Aevi's `po/SPEC_aevi_agent_architecture.md`). Afterwards, on the cheap model (task `continuity`), ⛔ LOGGED ONLY. `recordFor` is the record as it stood before the beat: the lines nearest the telling (`rankTruths`, without what is unsettled), after `secretsOf`, what the character doesn't know (what the people here keep back, unless it was read in them or is being looked into this beat; hidden things still to come). `told` on a line: had the GM been given it. `movedBy` takes what the beat changes from its own ops. `checkAsk` asks for two things, a line it goes against and a secret it states; `readCheck` drops a line that isn't there, words that aren't in the telling, speech (`spokenIn`), and a secret that is none, and keeps what it dropped. `askCheck` never throws; `noteCheck` keeps the last 30 and the tallies, on `character._continuity`. Developer play only, not in a fight or at a party's table; `?check=0`, Machine's switch, and `continuity` in the test report. **API** `recordFor, secretsOf, movedBy, checkAsk, spokenIn, readCheck, askCheck, noteCheck`. |
| `atwork.js` | CCODE-820 WHO IS WORKING ON THIS TURN (§2 "the icon plan", §5 F and §13 of Aevi's `po/SPEC_aevi_agent_architecture.md`: a plain strip at first). `callClaude` tells one watcher of every call as it begins and ends (`setWorkObserver`; `who` in a call's options is the person it is for), and this keeps them by turn. `WORKERS` names each kind of call: an icon, a name, `tells` (the reader's wait ends with it), `before` (it read the player's words, so it belongs to the turn that comes after it), `short`. `newTurn` at the start of `runGM`; `rowOf` is the row, `sumOf` what the turn came to. Pure; app.js draws it (`workHTML`), in developer play only, and nothing is kept in a save. **API** `WORKERS, KEPT, newTurn, begins, ends, rowOf, sumOf`. |
| `promptlog.js` | CCODE-821 WHICH PARTS OF THE GM'S PROMPT CHANGE FROM TURN TO TURN (§17 step 1 of Aevi's `po/SPEC_aevi_agent_architecture.md`: measure before anything is given a fixed place). `promptParts` names each part of `tierParts`' five lists by its own heading; `countPrompt` counts one turn into the save's tally (`_promptBlocks`, developer play only): sent, changed, came back, length, and how much of the whole from the top is word for word last turn's, which is as far as the cache can be read; `promptLogSaid` is what the Machine page and the dev report show, dearest first. The last turn's words are kept in memory only. **API** `partName, promptParts, countPrompt, promptLogSaid`. |
| `tags.js` | CCODE-822 NAMES THAT KNOW WHO THEY ARE (§20 B of Aevi's `po/SPEC_aevi_agent_architecture.md`). The GM writes `[[p:Whole Name\|words]]` in its telling; `untag` and `untagTurn` take the tags out of everything in a reply as it comes in and leave `names` beside it. `resolveNames` finds each one among the lists app.js hands it (`namedThings`: the registry, the world's roster, places, things, arcs), puts by whoever is new, and drops what names nobody. `whichOne` finds a short name two people go by with nothing to say which. For whoever reads a telling afterwards: `retag` gives the GM its own tags back, `spelled` and `spelledRows` put the whole name in for the minds and the keeper, `whoIsWho` is one line for the check. `countNames` and `tagsSaid` are the developer's count. The letters are those of `docs/ontology.json` `things`. Pure. **API** `KINDS, untag, untagTurn, resolveNames, countNames, tagsSaid, whichOne, retag, spelled, spelledRows, whoIsWho`. |
| `ends.js` | CCODE-823 WHAT WAS TO COME COMES OUT AS THE RECORD SHOWS IT (§19 of Aevi's `po/SPEC_aevi_agent_architecture.md`). `atAnEnd` lists what wants reading now: an hour gone by, a thing that waits on what this telling speaks of, a plan whose days are up (`planTill`). `recordOfEnds` gathers the record from `truth.js` and the story's rows; `endsAsk` asks, `readEnds` holds the answer against the record (a line and words copied from it, or nothing), and `closeEnds` writes it: kept closes, not kept is put to the GM through `tocome.js` (`shows`), and what waited gets an hour. `apart` asks about what the character doesn't know of by itself. `noteEnds` and `noteOpen` keep the log (`_ends`). |
| `casefile.js` | CCODE-824 AN OPEN QUESTION KNOWS ITS OWN ANSWER (§18 and §18a of Aevi's `po/SPEC_aevi_agent_architecture.md`). `keepOpen` holds what a telling left open against the files on the save (`caseFiles`), counts its tellings, and lets go of what has run out. `actingOn` lists what it could lead to, `recordOfCase` what it may not go against; `caseAsk` asks, `readCases` takes the answer, `fileCases` puts it on file. `casesForGM` and `closeForGM` are the GM's two blocks, `settleCase` applies its `threadOps`, `caseSecrets` gives the answers to the check after a telling, `caseOf` gives whoever did it their own part, and `wayBack` finds the quest the story goes back to. `noteCases` keeps the log (`_cases`), which never holds an answer. CCODE-828: `worldMoves` is the world's clock, for the ones nobody is working on, `heldHere` says whose a question is, and `caseNewsForGM` tells what became of it. |
| `plotboard.js` | CCODE-991 THE PLOT AGENT'S BOARD (§33.1 of Aevi's `po/SPEC_aevi_agent_architecture.md`; Erik 12-16: "something that keeps tabs on the story, the arcs, the big powers, the area"). `boardEntries` builds, from records only, what's in play for a character: the arcs in reach (scoped to the region, or tied to the character by a quest, a case file, a push or a hinge person; surfaced latent arcs; their own arc; tradition arcs), open quests by stage and open threads by clues, each naming what it feeds or saying local, with three or more local threads that share a person folded into one entry. `trackBoard` keeps each entry's signature and the beat it last moved. CCODE-992: `movedOn` reads movement from the beat's records, `swirlStep` counts still beats in one place with the same people, and at four `pickPush`/`pushLine` give the storyteller one push. |
| `endinglines.js` | CCODE-994 WHAT AN ENDING DOES, AS THE CHARACTER UNDERSTANDS IT (§33.5 rule 3 of Aevi's `po/SPEC_aevi_agent_architecture.md`; Erik 12-16: "you should have some understanding of the effects of the action you're taking on your allies, on the arcs etc."). `effectLine` writes one plain line from one consequence effect (people, arcs, world), or the effect's own `says`; a secret or a reward makes none. `endingLines` picks what this character sees: one line, a people line more at Insight 6, an arc or world line more at Reason 6, all of them with a craft that sees what is to come, and says when something else is there. |
| `finish.js` | CCODE-995 A FINISH LANDS, SIZED FROM THE RECORD (§33.3 and §33.7 of Aevi's `po/SPEC_aevi_agent_architecture.md`; Erik 12-16 12:45: "if you finish something, maybe we set a medium impact threshold, it should show you a picture and indicate things the journey took and the payoff"). `finishSize` reads small, medium or large from what closed; `noteCost` keeps each beat's cost on the board's ledger; `finishCard` reads what it took and what it paid from records; `finishBrief` makes the picture's brief from the same two halves; `finishSlot` tells the storyteller how to land it; `notMoreOfIt` keeps the choices after it off the quest's own steps; `landFinish` lands it once; `noteWeight` keeps each beat's weight. |
| `emergency.js` | CCODE-996 AN EMERGENCY IS A RECORD, AND IT STAYS OPEN (§33.3 and §33.6 issue 5 of Aevi's `po/SPEC_aevi_agent_architecture.md`). `stakeIn` finds what is at stake in the record or refuses; `openEmergency` opens one at a time; `emergencyTick` runs its clock, held by a live fight; `closeEmergency` closes it handled or lost, and `loseStake` makes losing change the record (health, a thing, a person, a holding); `applyEmergencyOps` takes the storyteller's open and over; `emergencySlot` and `alarmSaid` say it to the storyteller and the player. |
| `slowhalf.js` | CCODE-997 THE SLOW HALF (§33.4 and §33.6 issue 4 of Aevi's `po/SPEC_aevi_agent_architecture.md`). `ownKey` says which board entries are the character's own; `longStill` finds what has been still longest (their own at 20 turns, a shared arc at 30), never the same one twice in 20; `slowLine` offers their own again or brings a shared arc to them, and after two pushes says the world may close it; `noteNudge` keeps the count. `arcEnded`, `keepArcPast`, `arcRound` and `nextstory.js`'s ask let the next personal arc rise from how the last one ended. |
| `aura.js` | CCODE-998 WHAT AN AURA DOES TO THIS CRAFT (Q52, Aevi's `po/SPEC_aura_advice.md` §3.1, §6.2, §7.1). `auraSources` lists every carried aura, on or off, and whether it can be stilled (`canStill`: a companion's at 0.15 or more can't unless its record says `auraStills`; an item can when it says `switch`, else when it is valuable or precious); `auraAdvice` asks `groundCardFor` (the card the roll asks) with the carried term flipped, one source and the best mix, and keeps only gains of `adviceAt` (2) or more; `auraLine` words it, `auraHere` and `hereSaid` say on a switch how it moves each craft here; `flipAura` writes the record the switches write (`aurasOff`, an item's `active`); `wakeTheStuck` is reconcile step 106. CCODE-999 (§6.3, §7.4): `auraReach` (under 0.05 its carrier's, to 0.15 the party in the scene, from 0.15 the whole scene, a foe too); `givenOff` is what a seat writes (`auras`, in `freshenMember`); `othersOn` the others' working auras on me, `onFoe` what reaches a foe; `whoseOn` names them, or "something here" for a carrier not known for what it is. CCODE-1100 (§6.4): `seatSheet` is what a seat writes for the others' advice (crafts and ranks, schools, `own`, `hold`); `othersMoved` works out how one of my sources moves each other member's crafts here, `othersSaid` and `hereSaidWith` word it. Dials in `AURA`, overridden by `rules.ground` (`auraReach`) |
| `slots.js` | CCODE-827 THE GM'S PROMPT IN FIXED SLOTS (§17 of Aevi's `po/SPEC_aevi_agent_architecture.md`). `SLOTS` and `CHANGES` are what a registry row may say of itself. `lastPart` puts the part that is sent fresh every turn together from the rows with a `say`, in today's order or by slot; `rowFor` finds the row a block came from; `byChange` takes what changes every turn out of the cached part. `noteOrder` and `ordersSaid` keep a count per order, for the comparison. ⛔ Today's order is the default until Erik has said otherwise. No imports. |
| `wares.js` | CCODE-828 A SHOP STAYS, AND ITS WARES MOVE ON (§19b of Aevi's `po/SPEC_aevi_agent_architecture.md`). `shopKind` reads what a place sells from its name, `shopsAt` lists the shops of a place, met in play or drawn on the authored ground, and `keeperOf` finds who keeps one. `waresOf` works out today's shelves from the shop, the day, the season and what the country has, with `rules/wares.json` for what each kind carries; `shifted` is what is new and gone since a day. `takeFromShelf` is the one thing kept: what the player bought, until the next turnover. `waresForGM` is the GM's block. ⛔ No model call, and no shop screen: the trader says it. |
| `questplace.js` | CCODE-837 WHERE A QUEST IS, AND WHAT A PLACE IN SOMEBODY'S WORDS MEANS (§20b of Aevi's `po/SPEC_aevi_agent_architecture.md`). `placeOfStage` gives the place of a stage (its own, the one play settled, or the quest's); `questPlaces` lists where the open quests point, the one to go to now first. `placeMeant` settles what a name is: the whole name, then the quest's own words, then the loosest match the map has. `questPlaceIn` finds one in prose, and `assumesThere` says whether an act takes being there for granted. `questPointsElsewhere` is for a road to somewhere no quest points to. `whereForGM` and `whereShort` are the lines the GM reads; `standsIn` says whether a telling stands in a place; `metHere` and `metBefore` (CCODE-839) write down that a quest's place is met from where the character is. `countPlaces` and `placesSaid` are the developer's count. Pure but for those two. **API** `stageNow, placeOfStage, questPlaces, placeMeant, questPlaceIn, assumesThere, standsIn, metHere, metBefore, questPointsElsewhere, whereForGM, whereShort, countPlaces, placesSaid`. |
| `regard.js` | CCODE-838 WHAT SOMEBODY THINKS OF THE CHARACTER, AND WHY (§26 of Aevi's `po/SPEC_aevi_agent_architecture.md`). `stand` is the one door: it moves `entry.relationship` for a thing done for or against a want, holds it to the limits in `REGARD`, and writes the reason to `entry.regard.log`. `fromTheRecord` finds what the record settles (promises, debts, quest steps); `askRegard` asks the cheap model about the rest of a beat and `readRegard` takes its answer, talk thrown out; `byTheRule` decides without one; `weigh` puts them together. `setSide` and `sideOf` say whose quest somebody is against. `wantsOf` reads what they want off all there is of them. `regardShown` is their page, `regardForGM` the GM's line, `noteRegard` the developer's log. Pure but for the call it is handed. **API** `REGARD, onlyTalk, wantsOf, sideOf, setSide, sharedTime, stillLacks, stand, suggested, newFace, byTheRule, fromTheRecord, regardAsk, readRegard, askRegard, weigh, noteRegard, whoIsWeighed, regardShown, regardForGM`. |
| `fight_words.js` | CCODE-799 WHICH MOVE A PLAYER'S OWN WORDS ARE, in a fight (Aevi's F182 / P60). The panel's moves, eight plain things anybody can do and the two ways out, read by one small call (`fight-move`) and by code when there is no answer. **API** `PLAIN, plainMove, movesToReadFrom, namedMove, readByWords, moveAsk, readMove, readFightWords`. **NEVER** resolves a round, spends anything, leaves or yields for the player, or guesses a strike when nobody can tell. |
| `choosing.js` | CCODE-803 THE CHOICES ARE THE CHARACTER'S OWN THINKING (the same spec, section 14). What this character would think with, here: their strongest and weakest of the eight, the crafts likeliest to land, their work, what moves them, what they have no craft for, who is beside them. The GM is handed it as `choiceWaysDetail` and writes the list of choices from it; whose idea each one is comes back as `from` and `says`. CCODE-807: and how the list leans, by the player's own two settings (`lean`), put in order here whatever the GM sent. **API** `strongest, waysOfThinking, waysForGM, cleanFrom, noteChoices, IDEA_EVERY, SAFE_RUN, LEADS, STANCE_SAYS, leaningOf, freshFrom, boldness, leadWith, noteLead, tiredLead, cleanBraids`. **NEVER** limits what may be typed, reads `tendencies`, lets an idea be another player's character's, or keeps a name that nobody there has. |
| `mindheld.js` | CCODE-808 A MIND THAT ISN'T ITS OWN (the same spec, section 15). One condition (`kind: "mind"`, on a character's `conditions` or a person's `held`) with three depths: muddled, swayed, commanded. Every die of it is thrown here: whether it takes, the strain at the start of each turn, going against a feeling, an act that can't be taken back. `mechanic.mind` on a craft and `mind` on a creature say what can do it, how long it may last and how long it can hold; `rules.mind` has the numbers. It writes the block the GM reads (`mindHeldDetail`), judges the GM's `mindOps`, leaves exactly three choices under a command, and keeps the record (`establishedFacts` with `will`). Pure but for the character handed to it; app.js closes the doors and draws the page. **API** `mindOf, wardsMind, mindHold, heldPeople, isCommanded, swayStance, cantBecause, ownMindChance, mindsAtTurnStart, mindMade, applyMindOps, doneUnder, underLine, obeying, choicesHeld, goesAgainst, tryAgainst, tryToRefuse, holdBanner, rollSays, mindsHeldForGM, heldForMind`. |
| `telling.js` | CCODE-809 A TELLING READ BACK. Money an act and a telling both say was handed over, with no op to move it (`moneyTold`: `settle` is an op for the purse, `ask` is put to the GM next turn through `moneyToldDetail`), and the frames of comparison the last four tellings keep using (`framesUsedDetail`). What people SAY in a telling is taken out first. The test report has `telling`: how often a worn frame came back anyway, and money the engine had to move. Pure but for `noteFrames`. **API** `sumHandedOver, moneyTold, moneyToldForGM, comparisonsIn, framesOverused, framesForGM, noteFrames, LOOK_BACK`. |
| `witness.js` | CCODE-810 WHO SAW IT (Aevi's `po/SPEC_aevi_agent_architecture.md`, §12b and §12d). Who is in a scene, as people on record (`presentOf`); who saw what an op says (`sawIt`: everybody here, unless the op's `seenBy` names the exceptions; whoever did it always knows); every line an op began, ended or settled marked with them (`asItStood` before it, `whoWasThere` after); somebody told later (`nowTold`). Read back as one person has it (`asTheyKnow`, `theirView`, which `npcmind.whatTheyKnow` puts in their packet) and as what somebody here doesn't know (`notSeenForGM`, the `notSeenDetail` row). A line with no `saw` is from before this or from outside play, and nothing is concluded from it. **API** `presentOf, sawIt, asItStood, whoWasThere, nowTold, asTheyKnow, theirView, notSeenForGM`. |
| `tocome.js` | CCODE-811 WHAT IS STILL TO COME (Aevi's `po/SPEC_aevi_agent_architecture.md`, §12c). Reads the words for when into an hour on the character's clock (`whenIs`) and says one back (`sayWhen`). Keeps what was said to be coming apart from what has happened (`addComing`, reached from `facts.applyFactUpdates` by any `add` or `claim` with `due`, and by `hourWithin` when the GM left it out), brings it round (`comingTick`, once a turn after the clock has moved) and closes it (`settleComing`). Read by the GM (`comingForGM`, rows `comingDetail` and `comingAskDetail`), by the people who know of it (`comingFor`, in `npcmind.whatTheyKnow`), by the Canon keeper (`comingTruths`) and by the player (`comingShown`, `wordKept`). **API** `hoursAt, whenIs, sayWhen, stateOf, stillToCome, looksAhead, comingNamed, aboutComing, addComing, settleComing, comingTick, comingForGM, comingFor, wordKept, comingShown, comingTruths, hourWithin, COMING`. |
| `foresee.js` | CCODE-813 SEEING WHAT IS TO COME (Aevi's `po/SPEC_aevi_agent_architecture.md`, §12f). Which crafts see ahead and how (`seesAhead`, from `canon.reads.will` on the craft's own sheet). Reads this beat's roll as a look at what is to come (`foreseeingFor`: what was asked, matched to the lines of `character.toCome`, and to the engine's own clocks from `clocksFor` for a craft that says the hour), tells the GM what to show and what not (`foreseeingForGM`, row `foreseenDetail`), and marks on each line what was given away once the beat is told (`settleForeseeing`, called by `facts.applyFactUpdates`): `seen`, `fixed`, `untrue`. Carried on a table's lock like the other readings. **API** `SEES, seesAhead, foreseeingFor, foreseeingForGM, settleForeseeing, clocksFor`. |
| `foemind.js` | CCODE-814 A MIND FOR SOMEBODY YOU FIGHT (Aevi's `po/SPEC_aevi_agent_architecture.md`, §11a). Who fights with one (`whoFights`: the one a duel is against, on record or authored), the question (`foeAsk`, on top of `npcmind.whatTheyKnow`, with the fight as they can see it and `theirMoves`), the answer bounded to their own moves (`readFoe`), the call (`askFoe`, task `npc-mind`, 15 seconds, never throws), what a read of them wins (`foeRead`, kept as `state.foeKnown`), what the GM is told (`foeForGM`, row `foeMindDetail`), each exchange as both saw it (`foeSaw`), and the memory (`rememberFight`, `character.fought`). `skill_battle.foeChose` is where their move is taken, and how hard they go at it stays `opponentPolicy`'s. **API** `FOE, whoFights, theirMoves, theFight, foeSaw, foeAsk, readFoe, askFoe, foeRead, foeKnown, foeForGM, rememberFight`. |
| `ownsteps.js` | CCODE-816 PEOPLE ACT ON WHAT THEY WANT, logged only (Aevi's `po/SPEC_aevi_agent_architecture.md`, §11b). What somebody wants (`wantsOf`), who comes up as the story's days go by (`whoMightMove`; each day rolled for once, kept on `character.ownSteps.days`), the question (`stepAsk`, on top of `npcmind.whatTheyKnow`, with what they did before), the answer bounded (`readStep`), the call (`askStep`, task `npc-step`, 15 seconds, never throws), how it would reach the player (`howItLands`: intrudes, waits, lies), and the die and the line on the log (`settleStep`, `character.ownSteps.log`, marked `shadow`). `app.js` `peopleStep` asks from `maybeTick` and nothing waits for it; `stepsHTML` is Machine's page of it. **API** `STEP, wantsOf, whoMightMove, stepAsk, readStep, askStep, howItLands, settleStep`. |
| `reading.js` | CCODE-817 SEEING WHAT IS SO, AND WHAT WAS (Aevi's `po/SPEC_aevi_agent_architecture.md`, §12f and §10). Which crafts read a person or the past, and what of them (`seesInto`, from `canon.reads.is` and `canon.reads.was` on the craft's own sheet; `canon.quiet`: an ordinary sharp eye, which nobody feels; `canon.willing`: only somebody who lets it). Reads this beat's roll as such a look (`readFor`: who or what it was turned on, a ward that stood in the way, whether they felt it by the engine's die, `FELT`), gathers what there is to find (`linesOf`: their mind's answer this minute, their sheet, whose hold they are under), says how much this roll brings out (`bringsOut`), tells the GM (`readForGM`, row `readInDetail`) and their own mind (`feltLine`), and settles it once the beat is told (`settleRead`: `readIn` on the person, a line the GM had to settle onto their sheet, a wrong done, a false reading that never reached the record). `app.js` `lookInto`, `freshLook`, `lookLands`. Carried on a table's lock like the other readings. **API** `READS_IN, LEFT_IN, FELT, seesInto, readFor, linesOf, bringsOut, readForGM, settleRead, feltLine`. |
| `npcgrown.js` | CCODE-795, 800 A PERSON'S SHEET GROWS BY ITSELF (the same spec, section 10; Erik: "I can't give a sayso, the system we built must"). Somebody with nothing written gets one first reading; after that a line is written to `entry.grown` when their mind says something lasting has changed and names the happening in its own packet that did it (§12e). How much of it is live follows who they are (`RUNGS`). **API** `rungOf, alike, liveGrown, onceWanted, drivesOf, growthOf, hasInside, growFrom, setGrown, logSheet`. **NEVER** writes what somebody wants in the moment, writes without a cause, lets one happening write two lines of a kind, changes an authored line, deletes a replaced or faded one, puts back what was taken off by hand, or lets what somebody keeps back reach the GM's line about them. |
| `strands.js` | CCODE-792 SPLIT UP, STAY A PARTY (Erik, 2026-12-13; addendum 7 of Aevi's `po/SPEC_aevi_shared_table.md`; `docs/HOW_IT_WORKS.md` §9c). The members standing in one place and room are a strand, with a place, clock, table, beats and fight of their own in the party's one file (`strands`, `strandLead`, `moves`, `placed`, `meanwhile`, a member's `trouble`). Everything that reads or writes a party scene is given a view of one strand and need not know there are others. **API** `isSplit, viewOf, inStrand, samePlace, nearBy, walkHours, leavesTheOthers, stepApart, walkTo, walkTogether, landApart, tellAndPart, settleStrands, waitingToJoin, comeInNow, hoursAhead, meanwhileSince, setTrouble, elsewhere, strandsForGM`. Every function is pure and safe to run again on the winner of a race. **NEVER** lets a prompt read `meanwhile`, joins two strands in the middle of a round, counts a round's hours twice when somebody walks in as it lands, or runs at all for a party that is together. |
| `table.js` | CCODE-774, 776 THE SHARED TABLE (Aevi's `po/SPEC_aevi_shared_table.md`; `docs/HOW_IT_WORKS.md` §9c). `scene.table` (`schemas/shared_scene.schema.json`): one cast, the facts the party's stories hold about them, the players' chat, the party's content ceiling, and the round: who has locked what, who is telling it, the last ones told, and what is still to be told. Every write is a pure function of the scene, safe to run again on the winner of a race. **API** `tableOf, rateMember, partyCeiling, postChat, chatSince, peopleOf, seatPeople, factsOf, seatFacts, unseat, tableForGM, lockAction, hasLocked, waitingOn, callStraggler, backFromFight, postEvent, openTable, needsTelling, claimTelling, isTeller, beingTold, failRound, askAgain, resolveRound, lastRound, roundsToTake, tookRound, tellingOrder, digestTable, playAway, backFromAway, stillHere, heardFrom, waitedOn, overdue, followedBy, besides, helpOn`. CCODE-777: who goes with whom (`how`, `with`, `craft` on a lock), what that does to a roll already made, and whom the GM plays (`awayPlayed`). CCODE-786: how long the round has waited on each (`here` is the last sign of them), and who has the lead when its holder is away (`passed`). **NEVER** lets anything that builds a prompt read `table.chat`, writes a GM-only truth or a thing a player is hiding into the shared file, tells a round twice, or keeps a second clock (that is `partytime.js`). |
| `round.js` | CCODE-776 ONE ROUND, ONE TELLING: what a party's round is put to the GM as, and what comes back. Each player's own game writes the part that is about them alone; whoever tells the round puts the parts together; the reply is split into what all of them read and what is each one's. **API** `ownPart, sheetPart, roundMessage, readRound, saysYou, roundRetry, fullerName, turnOfRound, leadLine`. **NEVER** shows one player's part, choices or ops to another, or puts the players' talk in front of a GM, or lets a telling spend, give away or decide anything for somebody whose player is away (CCODE-777). |
| `scenecopy.js` | CCODE-950 THE SCENE'S OWN STORED PROMPT (Aevi's `po/SPEC_party_cost.md` §3; `docs/HOW_IT_WORKS.md` §634). A party scene keeps what its storyteller reads beside the scene file, in `world/scenes/<id>.held.json`: block 1 is the place and the rules nobody owns, block 2 is each member under their own name with what they bring here, then the party's people and facts, then how to tell it. It is the same, byte for byte, whoever takes it. Each game posts its own seat, filled most needed first. What changed since is told from the scene file alone, and a copy is taken again only for a newer build, another place, somebody gone or too much change. Copies are kept for each place and room, the last four. **API** `heldPath, placeKey, copyIn, placeOf, bringsFrom, seatPost, sameSeat, takeCopy, sinceCopy, retakeWhy, withSeat, withCopy, entriesOf`. **NEVER** puts one member's sheet, people or crafts in block 1, writes a copy from an older build than the one there, or holds a round up: a copy that can't be read or written leaves it told as before. |
| `fallen.js` | CCODE-962 A DEATH IS AN EVENT, TOLD AS ONE (spec §29, Aevi's answers §34.1; `docs/HOW_IT_WORKS.md` §647). A legend's death is a card first in the news, built from the legend's own record (`fell`, CCODE-961) so every world tells it alike: who fell, by whom, where, the craft, the day, who rises and the road back. The fallen are a list of their own in The World, from the same records, and a real place where somebody fell carries a mark on the map. **API** `fellWhere`, `deathCardOf`, `deathCardHtml`, `fallenOf`, `fallenHtml`, `deathsFirst`, `fallenMarks`, `legendOfPerson`. **NEVER** names a killer nobody saw (only the killer themself reads "by your hand"); prints a raw id where a name belongs; marks anything but a real location. |
| `recall.js` | CCODE-951 RECALL (Aevi's `po/SPEC_party_cost.md` §3.3b; `docs/HOW_IT_WORKS.md` §635). Each player's own game holds their record, numbered entry by entry, in a stored block of its own on Haiku (task `party-recall`), and answers for it: what they bring at the seat, what their past says of each choice, and (with continuity.js's check) whether the last telling went against it. **API** `RECALL, historyOf, sharesWith, recallRules, briefAsk, recallAsk, readRecall, linesText, askRecall, noteRecall`. **NEVER** keeps a line whose entry isn't in the record or shares no name or word with it (it is dropped and counted), throws, or makes anything wait: it gives up after `RECALL.wait`. |
| `story.js` | CCODE-778 THE STORY SCROLLS BACK (`docs/HOW_IT_WORKS.md` §9e). A row for each telling: mine, another player's, or what the party did that was nobody's turn; how many keep their words; what a scene that ends leaves behind; and the column under the game (CCODE-790): newest first, a day at a time, older days folded. **API** `ownRow, partnerRow, wentRow, wordsOf, isTelling, keepWords, keepBefore, closeStory, storyRows, storyColumn, firstLine, unreadLine`. **NEVER** draws, or puts another player's telling where the GM reads it. |
| `pace.js` | CCODE-772 WHAT CARRIES YOU (Erik, 2026-12-12; `docs/HOW_IT_WORKS.md` §9d). The paces (`PACE_DEFAULTS`, overridable in `rules.journey.pace`), which crafts carry whom at which rank, whose mounts count, what a hire costs, and the offer made in play (`character.passage`, written by `passageOps`). **API** `paceRules, isMount, mountsOwned, craftPace, travelGiftsOf, ridersOf, carriersFor, liveryAt, hireCost, carrierWords, passageHere, applyPassageOps, passageForGM`. **NEVER** multiplies two carriers, offers a way that leaves somebody behind, or takes a speed from the telling. |

**Time · content-load · GM · imagery · transport**
| Module | Owns · API · Never |
|---|---|
| `worldtime.js` | The game clock + story/real modes + world-day/season math. **API** `newClock, getTimeSettings, setTimeSettings, readClock, advanceClock, getWorldEpoch, absoluteWorldDay, worldDate, worldDayAt, relativeWorldDays`. **NEVER** — *caveat:* the absolute epoch **is** shared, but the story/real MODE is still a per-player localStorage setting (its own header calls this a gap; see §22). |
| `state.js` | Content load (manifest whitelist) + localStorage save/load + player/character registries + import/export. **API** `loadContent, getPlayerKey, setPlayerKey, lastPlayerKey, choosePlayer, charactersForPlayer, repairOwnership, dedupePlayers, listCharacters, saveCharacter, adoptRemoteCharacter, loadCharacter, saveProfile, loadProfile, exportSave, importSave`. ⛔ CCODE-355: who is playing is CHOSEN on every load (Erik: "a profile selection on the load screen - instead of defaulting to the assumed profile and characters") — `choosePlayer` clears a redirect a name-match wrote, `charactersForPlayer` follows a redirect only for a key with no profile of its own, and the repo folder a save lives in is its ownership record (`repairOwnership`). `dedupePlayers` no longer runs at boot: it folded Courtney's tablet into Erik because both profiles said "Erik". **NEVER** loads content from anywhere but the served repo files, and never merges two players by display name behind their backs. |
| `gm.js` | GM prompt assembly (4-tier cache) + parse/sanitize the structured turn reply. **API** `narrativeRegister, ratingRegister, buildTiers, buildTurnContext, salvageNarration, salvageOps, gmTurn, sanitizeScene, gmAsk, generateBio, parseIntent, sanitizeIntent`. **NEVER** lets the model decide outcomes — it narrates results the engine already rolled. |
| `battleprompt.js` | SNG-400b: BUILDS the battle image's prompt from a fight — the power leads as the subject, the two figures are reduced to a look and a motion, and they are put in ONE grammatical relation. **API** `buildBattlePrompt, battleKey, figureLook, powerPhrase`. **NEVER** joins two authored halves with a conjunction (that was the failure it replaces), and never lets a rival pair render as the same picture — it individuates from `offscreenVerbs[0]`, the one field that is 66/66 distinct. Pure: same fight, same prompt, forever. |
| `battlescene.js` | CCODE-829 A FIGHT IS ONE MOMENT (§25 of Aevi's `po/SPEC_aevi_agent_architecture.md`). `battleFacts` chooses what a picture of a fight is made from, the one who did it on the left; `battleAsk` asks for one instant of it in five parts; `readBattle` reads the answer with no name in it and nothing that isn't there; `plainBattle` fills the same shape from the records when nobody answers. `battleWords` puts the words in the order a painter needs: how many, the moment, the power, who they are, then the rest as far as there is room. `composeBattle` does it once for a fight and keeps it, with a look for anybody who had none on file. `lookAsk`, `readLook` and `lookAtBattle` have a small model look at the picture: two people, touching, doing what was asked. `battleprompt.js` still owns the fight's key and an ending with nobody else in it. |
| `skillglass.js` | CCODE-1150 (one list §10, Q61; Erik 12-18 15:07): **THE WORLD IN A GLASS, READ FROM THE GAME.** `glassData(content, { lore, stageOf })` gives the glass its peoples, people, crafts, roads and arcs from what is loaded; `glassNext` what is within reach; `planCraft` keeps the plan in the save. **API** `glassData, GLASS_LORE, glassNext, planCraft`. Pure. HIW §785 |
| `skillglass_draw.js` | CCODE-1150: **THE GLASS, DRAWN.** Aevi's glass as a module: `mountGlass(host, data, api)` stands it in a box, in a root of its own, and asks the game (`api`) for the character, the gate, the plan, the advice and the pictures. Sleeps when its box is put away. HIW §785 |
| `sheets.js` | CCODE-834 REFERENCE PICTURES (§25b of Aevi's `po/SPEC_aevi_agent_architecture.md`). `sheetWords` and `sheetURL` are a legend's two, the person and their power, from `look` and `powerLook`. `sheetStands` says what is approved, what waits and what the record has left behind. `withKey` and `refOf` carry the key the picture service keeps one under. `fightFromSheets` is a fight drawn from them, its words only the moment, and null until both people have an approved one. ⛔ Null for anybody who may be a child. Pure. |
| `plans.js` | CCODE-844 THE FULL APP AND THE BASIC APP. **API** `PREMIUM, SELLING, planOf, hasFeature, tellingFor, unlock`: the one place that says whether a profile has the larger model's telling, people's minds, the Canon keeper, the check, and pictures drawn from references. **NEVER** locks anything while `SELLING` is false; a profile plays the basic app only when its player asks. |
| `imageprompt.js` | CCODE-190: COMPOSES an image prompt from the parts a builder selected — one line, from a list. Measured across 269 real fights, the deterministic build ran to a median of 14 comma clauses, 268 of 269 with eight or more, 248 repeating a word: "a list with a conjunction in it", the failure `battleprompt.js` exists to replace, after two rounds of tuning its clamps. **API** `composeImagePrompt, composeKey, cleanComposed, COMPOSED_MAX`. Routed to Haiku (`image-prompt` in claude.js's model map). **NEVER** chooses WHICH fields are in the picture — selection stays with the deterministic builder, which stays pure and tested; **NEVER** runs after the floors (it would compress away the ceiling tone and house style); **NEVER** blocks a picture — no key, offline, refused or malformed returns the builder's prompt unchanged. Composed once per subject and cached against the builder's own text, so Aevi's rule holds: same fight, same picture, forever. |
| `newsvoice.js` | SNG-433: how a fight is REPORTED. Erik asked three things of the clash news — *"is it coherent? interesting? obvious why it's news?"* — and the answer to all three was no, because the four sentences were written in an engine file and one printed a full name twice. Aevi re-authored them into `rules/news_templates.json`; this holds only the decisions the prose cannot make for itself. **API** `newsVoiceOf, clashLine, fragmentLine, shortName, relationshipOf, fragmentForm, fillTemplate, pickIndex, isIdShaped, OUTCOME_TEMPLATE_KEY`. The relationship comes from `rivals` — authored on 58 of 66 figures and read by nothing since SNG-208 — and a fight between rivals is not the same event as a fight between strangers (measured live: 4 of 32 fights over 24 world-years). **NEVER** writes a sentence: every word a player reads is authored. **NEVER** prints a raw id — `{place}` resolves to a display name or the phrase is dropped, guarded twice because the two failures are different (a caller that skipped the lookup vs a pack missing the location). **NEVER** rolls: the power variant is a hash of the fight, so a news item re-read says the same words and reopens the same battle. PURE — no I/O, no rng, no clock. |
| `purse.js` | CCODE-234/235: what a character HOLDS, and how a trade SETTLES. **API** `ensurePurse, credit, debit, held, canSpendHere, worthOf, convert, purseLine, canSettle, settleExchange, applyExchangeOps`. ⛔ **A purse of five integers is WRONG** — `scrip` is keyed by `regionId` and does not travel, `marks` is indivisible, and `paper` carries ISSUER RISK so the purse stores COUNTS and worth is computed at the moment you ask. ⛔ **No path mints a `coin`** (`credit` demands an honest provenance). The exchange RESOLVES AND CLOSES — Erik: *"the price is paid and the goods exchanged"* — so there is deliberately no escrow, no open trade, nowhere to put one. **NEVER** renders a shop screen: *"a trader is an NPC with wants, and buying is a conversation."* |
| `capabilities.js` | CCODE-244: WHAT A CRAFT CAN DO, TIER BY TIER — the reader behind Erik's *"the player says what they want and the engine knows which rank it takes"*. **API** `capabilitiesOf, capabilityMenu, resolveTier, reachCost, tierDeclaresSomething`. ⛔ **Only possible because ranks are ADDITIVE** (SPEC_rank_scaling §2): every tier at or below what you own is a live option, so `keening` r3 still offers r1's six-target action-loss. ⚠️ **`authoredBlock` picks the highest authored rank and stops** — right for *what is this field now*, wrong for *what can this character do*. The menu carries only tiers that DECLARE something (508 of 1,056 ranks), because one option per craft × function × rank takes a 6-craft kit from 14 options to 42. **NEVER** invents a number: `reachCost`'s surcharge defaults to 0, so every price is unchanged until the dial is authored. |
| `intercept.js` | CCODE-246: STANDING IN FRONT OF SOMEONE ELSE — the support-tank mechanism. **API** `openProtection, interceptorFor, reflectByDegree, redirectImposition, spendProtection, tickProtections, effectiveResist`. ⛔ **The game had NO interception at all**: `shield` and `ward` blunt what reaches YOU and nothing let a character eat a hit meant for an ally. ⚠️ **The imposition is RE-RESOLVED against the interceptor's own sheet** — their resist, their wards — or the tank is bookkeeping rather than a mechanic. r1 is one ally and one charge; r2 runs for a duration and HARDENS the taker; r3 reflects **by degree** (crit sends the craft's own `onCrit` back, success the original, partial the degraded, failure nothing). Collisions go to the **highest resist**, ties to last-declared. **NEVER** asks consent (Erik: *"eliminate consent"*), and **NEVER** invents a magnitude — "boosted" reuses authored `onCrit`. |
| `combatants.js` | CCODE-247: WHO IS IN A CONTEST, AND IN WHAT CAPACITY. **API** `alliesOf, targetableAllies, actingAllies, isCombatant, presenceSheet, rosterSummary`. ⛔ **PRESENCE AND PARTICIPATION ARE SEPARATE, and that split is the module.** Six of nine authored companions say in their own bond grants that they CANNOT FIGHT — so everyone present is TARGETABLE (keening drops the healer who never swung) and only the authored few ACT. ⚠️ **A companion who cannot fight needs protecting MORE**, which is what makes `intercept.js` worth having. `canAct` reads an authored `combatant: true`; **absent means NO**, because the documented majority cannot fight and a wrong default puts a healer in a duel. **NEVER** infers it from prose — a regex over prose finds words, not facts. |
| `targeting.js` | CCODE-250: **WHO A BLOW IS AIMED AT, AND WHO GETS TO KNOW.** **API** `chooseTarget, revealTarget, canInterveneFor, TARGET_POLICIES`. ⛔ **Erik: *"Yes a foe chooses who to hit... you need to sense who's getting attacked so you can intervene if you want.... if you obscure yourself you aren't going to know that information."*** Before this, `oppDecl` resolved against `playerSheet` and **nothing was aimed anywhere** — which is why `intercept.js` had been inert since the day it shipped. ⚠️ **THE SECOND CLAUSE IS THE MECHANIC**: the aim is a tiered reveal on the EXISTING `senseVisibility` ladder (t1 "not you", t2 names them, t3 says why), and **tier 0 carries no `target` reveal on purpose** — a character who obscured themselves cannot see the blow coming for an ally, and so forfeits the save. Hiding protects you and blinds you; that trade is a decision every round. Default policy is **`threat`, not `weakest`** — a foe that always goes for the softest target makes every fight the same fight, whereas going for what hurts it is **bait-able**. **NEVER** targets the downed. |
| `legionplan.js` | CCODE-407 (ERIK): *"I want this to be easy on the PC so we can have a delegate (GM through a chosen npc) come up with the legion plan."* **SOMEBODY ELSE DRAWS UP THE ORDER OF BATTLE.** **API** `planDraftersFor, draftLegionPlan`. ⛔ THE ARITHMETIC IS KNOWABLE, SO IT IS NOT GUESSED — which holds have spare capacity, which people the WORK bar reaches, which gaps a person would close, who is the highest level standing in a band: the engine knows each exactly, so the plan is DETERMINISTIC (no rng, no model call) and the same save always drafts the same one. What a delegate adds is a voice and the player's decision to trust somebody with it. ⚠️ IT PROPOSES AND NEVER WRITES: every step names the existing writer that performs it (`addContingent`, `setUnitLeader`, `formLegion`), so there is one way to put somebody in a unit and a plan cannot drift from what a player does by hand. ⛑ And drafting is FREE on Erik's ruling — it reports what calling the result would cost and spends nothing. PURE. |
| `melee.js` | CCODE-251: **DIFFERENT LEVELS OF RESOLUTION FOR DIFFERENT SCALES OF FIGHT.** **API** `resolutionTier, actingSlots, meleeExchange, predictAggregate, distributeCasualties, legionClash, MELEE_TIERS`. ⛔ **Erik's boundaries, and he explicitly did not decide the shape**: *"if we have more than 3 party members the rest go into a melee flow that isn't as specific... then if we have a legion, how does that work?... we should think this through and test it."* Four tiers — `duel` / `skirmish` (≤3, full turns) / `melee` (mixed: you and those you bring forward act) / `legion` (units, not people). **Counts COMBATANTS, not allies** — two of you against forty is a legion fight. ⚠️ **THE ONE PIECE OF MATHS**: K combatants taking a turn is a SUM of K rounds, so the mean scales with K and the spread with **√K**. The obvious shortcut (K× one roll) gets the average right and the variance catastrophically wrong — measured at **1.0% mean / 614% spread** divergence, i.e. **invisible to anyone checking averages** and exactly how a party that recruits a fourth member starts seeing wipes the party of three never saw. `scripts/scale_fidelity.mjs` calibrates one combatant through the REAL `battleRound` and checks the prediction against K real rounds: **1.0% / 1.2% worst over K=1..50**. **NEVER** lets a won legion battle be personally safe (`legionFloorRisk`) — Erik: *"being a casualty of that melee."* |
| `group.js` | CCODE-307 / Erik: **A GROUP IS A CAPABILITY SET, NOT A POOL OF HITPOINTS.** **API** `groupCapability, groupMatchup`. ⛔ **Erik: *"a party is generally all the things, but even more gaps covered. A band is even more so, IF IT HAS HEROES IN IT. But if it's a military unit it's a bit different… AGGREGATE THE GROUPINGS so you have group stats that can be put up against another group's — with attrition the group LOSES CAPABILITY THROUGH LOSS OF INDIVIDUALS AND THROUGH LOSS OF COHESION."*** ⚠️ **COVERAGE and DEPTH are different numbers and that split is the module**: coverage is the UNION of what members bring (binary — *can this group heal at all?*), depth is HOW MANY supply each. **Losing one of six spears costs DEPTH — a slope. Losing the only mender costs COVERAGE — a cliff, and no remaining bodies replace it.** ⛔ **A pool of hitpoints cannot express that difference and it is the whole difference**, which is why this supersedes the casualty-pool tuning question rather than answering it. **COHESION is a second stat**: what a group CAN do versus how much of it they can actually BRING — it falls gradually with attrition and sharply with a leader or a coverage cliff, and a group at low cohesion still HAS its coverage and cannot use it, **which is what a rout is**. Members may be PEOPLE OR GROUPS, so a legion of cohorts of squads aggregates with the same call at every rung and a sub-group contributes its DEPTH rather than one vote. **NEVER** names a capability family anywhere in the file — Erik's *"easily updated as we evolve the game"* means the vocabulary is whatever `contributionsOf` currently returns, and `tests/group_capability.mjs §5` invents a seventh family at run time to prove a new one needs no engine edit. **NEVER** treats `present: false` as a casualty — withdrawing and being cut down mean opposite things. ⚠️ `scripts/group_fidelity.mjs` measures whether the aggregate loses the same PEOPLE the full fight does, and **today it does not**: `distributeCasualties` sorts softest-first while `chooseTarget` sorts by threat, so the shortcut is **permanently predatory** — it reproduces a foe hunting the softest and applies that to every foe. |
| `damagetypes.js` | CCODE-281 / Erik + Aevi: **DAMAGE FAMILIES, COMPOSITE DAMAGE, AND THE READER `wardTypes` NEVER HAD.** **API** `damageMixOf, familyOf, oppositeOf, wardAnswer, resolveComposite`. ⛔ **Three families — PHYSICAL (nobody owns it, armour answers it) · ELEMENTAL (`heat` `cold` `lightning` `corrosive` `force`, nobody owns them, any tradition reaches one) · POLAR (pairs only where an axis warrants one).** ⚠️ **Cold and fire are SIBLINGS, not opposites** — which is why a fire ward can never answer ice, and it is the correction that dissolved my own objection to an axis table. ⛔ **A CRAFT DEALS A MIX AND A WARD ANSWERS PART OF IT** (Erik: *"warding able to be PARTIAL… attacks more viable because they can BRING CERTAIN DAMAGE TYPES THROUGH"*) — a shield stops the physical half of a psionic blast and the psychic half lands. **DEPTH is `resist → soak → immunity` by rank; BREADTH is one type, rising to a whole FAMILY** (*"elemental ward for example"*) — and breadth is EARNED, so naming a family at r1 does not widen it. **NEVER** blocks a blow entirely — `minHit` floors it, because a 0 reads as broken rather than as a wall. **NEVER** applies resist to the damage: it moved the roll already, and charging it twice would make a rank-1 ward beat a rank-2 one. |
| `conditions.js` | CCODE-216: what a rest CLEARS and what it does NOT. **API** `clearOnRest, persistsUntilHealed, persistedConditionName`. A breather is not a night; **persist-until-healed survives ANY rest** and is contagious through a stack, so one persisting condition holds the ones bound to it. **NEVER** decides *whether* a condition applies — only whether sleep ends it. |
| `projects.js` | CCODE-215: work that takes TIME. **API** `openProject, advanceProject, interruptProject, sabotageProject, inheritProject`. ⚠️ **`projectThreshold` is how long the WORK takes; `duration` is how long the RESULT lasts** — a project completes on banked work crossing a threshold, **never on a date**. Interruption keeps the bank, sabotage never drives it below zero, extra hands are sublinear. `inheritProject` moves the `owner` and never the `opener`. **NEVER** completes on a calendar day. |
| `seeking.js` | CCODE-222: the reason an NPC WALKS UP. **API** `wantsOf, patienceOf, seekingPressure, seekersAmong, seekingLine, noteSeen, advanceSeeking`. ⛔ **A clock, not a queue** — pressure builds while apart and empties when you meet — and **the rate reads `|relationship|`, never its sign**, so a devoted friend and a declared enemy are equally impatient. No authored `wants` → no seeking, ever. **NEVER** marks anyone seen: being sought is not being met. |
| `art.js` | The image pipeline (assemble → rating/minor floors → URL → persist-once → gallery). **API** `getArtMode, setArtMode, locationImage, sceneImage, itemImage, npcImage, sanitizeImagePrompt, assembleImagePrompt, imageURLFor, artworkStyle, ensureImage, ensureGallery, addGalleryImage` (CCODE-357: a picture the CHARACTER made — named by the GM's `imageMedium` — is drawn in its own medium and kept as `artwork`; every other picture keeps the house medium). **NEVER** bypasses the floors, or re-assembles a record born with an image. |
| `recovery.js` | MERGE A RECOVERY SNAPSHOT BACK, LOSING NOTHING FROM EITHER. **API** `mergeRecovery, mergeReceiptLine`. ⛔ **The sync kept the losing copy of every both-advanced conflict and offered no door to it** — Erik lost the rider runner's encrypted slate exactly this way: a branch never pushed, replaced when the repo copy won, saved in localStorage and unreachable. ⚑ **MERGE, NOT RESTORE:** what the snapshot HAS that the save LACKS is added — items by id then name, people by id, codex topics and facts by text, quests, chronicle, deeds by stamp, holdings, bands — **nothing is removed, level and xp are floors, twice changes nothing.** **NEVER** merges a different character's snapshot. The door is Settings → Recovery copies. |
| `partybond.js` | WHAT ONE PLAYER'S CHARACTER FEELS ABOUT ANOTHER'S, AND IT ONLY GOES UP. **API** `noteHeard, partyBondOf, unheardOf, unheardBeat, ensurePartyBonds, playerCalled, foldPlayer, foldPlayers, withoutPlayers, seatKnownAs`. ⛔ **CCODE-777 (F127): another player's character is nobody's townsperson.** A record that goes by their name is folded into this link, whole (`was`), with the name it had (`aka`); nothing moves the score. ⛔ **SPEC_intent_heard_and_unheard §3** — Aevi withdrew the penalty half of her own §3d: *"a player who is charged for being overruled stops stating intents, and the leader loses the briefing that makes the leader model work at all."* ⚑ **HEARD:** the leader took your suggestion — a small nudge between the two characters, **once per scene per pair**, clamped, positive only. ⚑ **UNHEARD:** a BEAT, automatic, attributed, shared — **it moves no number**; it is a thread the GM may pick up a scene later, not a debt. ⚠️ **NOT `growBond`:** companion bonds drive stage-taught craft RANKS, and a player must never grant another player ranks. |
| `sovereign.js` | R41 — A SOVEREIGN ARRIVES TWICE, AND THE SHAPE IS ONE RECORD WITH TWO FORMS. **API** `sovereignFormFor, sovereignFormLine`. ⛔ **One record, never two** — two ids for one being would have to be taught to the codex, the registry, `hingeNpcs`, `rivals` and the anti-Sovereigns who KNOW (R41c); identity is the thing R41 is about. A record carries `forms.diminished` (`atStage`, `level`, optional `abilities`) and `forms.final`; the form in force is chosen by the arc's LIVE stage, threaded in as `stageOf` from `worldtick.arcStageNow` the way `arceffects` already takes it — the engine never reads the tick. Before either stage: not arrived, the plain record; no `forms`: exactly as authored. `personOpponentFor` honours the form's level (`levelOverride`) and kit, and `duelFromTarget` writes the arrival on the def's `setup` — R41a: *the arrival IS the event*. ⚑ Reader before field: nobody authors `forms` yet; Aevi authors, Erik owns which stage. §147. |
| `recovery_snapshots.js` | DIFFS OF OVERWRITTEN SAVE BRANCHES, CARRIED IN CODE. **API** `SNAPSHOTS`. ⛔ **A committed save cannot win against an open tab** — on 2026-09-06 the repo copy with the slate (4a50f0cf, rev 2500) was overwritten three times by pushes with a LOWER rev (1853, 1858, 1794). **Reconcile step 41 merges each entry into its one character at the next load** through `mergeRecovery` — adds what the copy lacks, removes nothing, idempotent by version and by record. ⚠️ Computed on TIDIED copies: the load-time tidy re-keys topics to entity ids and a raw diff plants duplicates. |
| `presence.js` | WHO IS AROUND TODAY (SPEC_npc_presence_cadence) — the half of the world the GM was never shown. **API** `TIER_RATE, TIER_CADENCE, TIER_REACH, presenceScale, presentToday, presenceForGM`. ⛔ **TWO DIALS, TWO UNITS** (CCODE-485): `TIER_RATE` is a per-person daily rate for the LOCAL rungs, whose count should fall out of who lives nearby; `TIER_CADENCE` is Erik's ruling for the great rungs in DAYS BETWEEN OFFERS, and `presenceScale` derives the per-person chance from it and the rung's population — so tiering more people cannot move a ruled cadence, which is how a weekly heroic had become every second day. ⛔ **Measured: 117 authored figures and 110 Silas had never met**, because `npcsPresent` comes back IN the turn, KNOWN PEOPLE is only who was already met (so a STRANGER can never arrive from it), and `generateRequest` is reactive by rule. ⚑ **A per-person daily CHANCE** = the tier's rate × how near they are, with **reach scaling by standing** — a storekeeper is in their village, a heroic has a circuit, a legend is wherever the story is. Measured to Erik's cadence: heroic 1/8d, epic 1/15d, legendary 1/42d, a notable most days. **NEVER a quota** — the count falls out of who actually turned up, so a remote post offers one or none and that difference is information. **NEVER** offers a mythic on a timer: *a mythic appearing IS the event*. |
| `caravan.js` | R49 TRADE — **a road to prices that already exist, not a new economy**. **API** `caravansOf, roadDanger, sendCaravan, standingCarriers, resolveRoadHazard, tickCaravans, arriveCaravan, caravansForGM`. ⛔ **The load leaves the store at departure** — on the road or at the hold, never both, or it could be sold twice. ⛔ **What a robbed caravan costs (Erik 2026-09-06):** a normal raid takes a **share**; the escort **wiped in a fight you LOST** takes it **all** — *"especially if all your people get killed"* — and the total loss follows the fiction rather than a second die. ⛔ **Winning takes nothing, whatever it cost in people**: `personalRisk` has a floor, so a won fight can still kill a carrier, and a model where that lost the load would punish victory. **NEVER** lets the GM decide what became of a load — the engine resolves the road and the news reports it. |
| `jobs.js` | CCODE-420 JOBS — a job is sent, takes time, and is decided by the dice the people sent would roll. Erik: "Each task needs to come in with a level reference and a difficulty… feed into a roll… the outcome should have concrete effects." **API** `jobOpposition, craftOdds, jobCraftsOf, coverOf, jobDistribution, workOf, tripOf, planJob, suggestTeam, rollJob, jobCost, jobEffects, sayEffects, jobDirective, jobPersonFor, jobPoolOf, jobRouteOf, jobsForGM, applyJobEffects, settleDueJobs`. ⛔ **One roll, the fight's**: a need is covered by whoever is best at it, at the job's opposition passed to `successChance` as a numeric difficulty; the job's five outcomes are enumerated exactly. ⛔ **One scale**: a level-L job opposes as a level-L person does (`personThreatForLevel`). Work credits the crafts (`tierRate` per tier); the road is each person's own (`routeBetween`, their wits, march crafts). Effects go through the game's doors. Dials: `JOB_DEFAULTS`, over by `rules.jobs`. |
| `jobstate.js` | CCODE-420 where a job lives on the character — `character.jobs = { board, out, back }` — and who is away on one. ⚑ **A leaf, no imports**, so the fight's ally list can ask `awayOnJob` without pulling in the dice. **API** `ensureJobs, awayOnJob, jobAwayIds, normalizeJob, postJob, dropJob, sendOnJob, dueJobs, landJob, untoldJobs, markJobsTold`. ⛔ A posted job is clamped to what its level can honestly pay and cost; a result is marked told only after the GM's call returns. |
| `journey.js` | Routes over the MIXED graph — roads weighted by real `walkingDays`, plus the gate network — as a **decision, not an answer**. **API** `roadDistances, pathFrom, roadRoute, gatesUsableBy, routeBetween, routeLine`. ⛔ **Two NAMED options** (SNG-331 §1) — but only when the second is a real one: a 653%-worse detour is a trap, and `soleOption` says the world offers one way here rather than manufacturing a choice. ⛔ **The route is the TRAVELLER'S OWN** — only gates they have found (measured: 2 of 26 on a real save), which is what keeps walking a real option. **NEVER** weights a road by hop count, and **NEVER** offers a gate that saves nothing — it costs energy and a journey. |
| `journeyplan.js` | CCODE-387 A JOURNEY IS AGREED, THEN READIED, THEN WALKED. Erik: "you can agree to go on a journey and it logs it as a task... like a one step quest... that gives you time to stock up, collect your people, organize the trip, then begin the journey" — SNG-331/333, with Aevi's staged `journey_skills`. ⚑ Measured: every trip cost three hours whatever the distance. `planJourney` (a day's walk or more: the measured ways, days, rations, nights, worst stretch, company), `journeyQuest` (the one-step quest), `journeyOutcome` (the road's hours, rations eaten, forage, hunger's cost to energy and health — capped, never fatal), `journeyCraftsOf` (greenlore/lifesense/beastfriend forage, long_road marches, staunch and second_wind bear the hunger, wildcraft makes camp — dials in `rules.journey`), `journeyForGM`, `journeyArrivalPrompt`. |
| `journeyroad.js` | CCODE-390 THE ROAD, WALKED LEG BY LEG. Erik's "Proceed" on the stages CCODE-387 left open — Aevi's SNG-333 ("you either play out of a failure or pass the way you intended") and her theQuestShape ("an encounter mid-leg does not cancel it"). Setting out walks the chosen way's legs (`legsOfWay`, on every way): a day at a time on the one hunger model the whole road is priced by (`walkRoadDays`), the authored `onTravel` roll after each leg, an encounter stopping the journey where it happened (`stopRoadOn`). A leg into perilous country (danger 3+, a dial — ⚑ measured: at 2 it would be 66% of legs) is a plan of three steps (`legGambitFor`): the way, the danger, the camp, each taken with the best craft the character holds that claims the step's `challengeTypes` (their first reader) or that the step's authored `crafts` list names, rolled as the craft rolls and at its rank, with fallbacks it can actually take and the plain way last; assessed and run on the gambit's own resolver; a broken step played out where it happened (`legFailurePrompt`). Go around (`aroundLeg`), take up again from where they stand (`logJourneyOn` keeps what was walked), or end it with the record (`endJourneyOn`). Read by `app.js` (`walkRoad`, `takeDangerousLeg`, `faceLegPlan`, the card) and `gm_registry.js` (`journeyUnderwayDetail`). NEVER moves a traveller the player has not sent on, and never walks a stopped road for them. ✅ §274 |
| `overland.js` | CCODE-833 OFF THE ROADS. `openGround` unpacks `world/open_ground.json` (the terrain in 480 by 240 cells, derived by `scripts/world/open_ground.mjs`). `acrossCountry` finds the cheapest way over it for a party with these crafts, and `cutAcross` leaves the roads for a better one where the sea lies between. `overlandOption` is that way as a journey's option, in stretches, the hardest ground on it an obstacle. `aroundGround` is the way round one. `standIn` is the place they stand on where a stretch ends, and `walkedPast` takes it away again where nothing happened. `asksOffRoad` reads whether somebody's words leave the road. The dials are `pace.js`'s `overland`. ⛔ Offered beside the road, never chosen for the player. Pure, but for `walkedPast`. |
| `gatehold.js` | SNG-663 §2c HOLDING ONE OF THE LATTICE'S 26 ARCHES IS AN ACT, NOT A LOCATION. Erik: "Both stigma AND consequence of something coming for you from the gate… the gate keeps of some sort." The act — closing it, tolling it, or putting people on it — sets a flag, and the flag is **never derived from a power's `holds` or a hold's garrison**: measured first, five powers hold a place that still carries an arch and two players keep a garrisoned holding at a made gate, so a derived rule would have woken seven holders on day one. Two costs, both ending when the gate is let go: stigma with every power that has heard of you (on seizing, and again each season, floored at the worst band) and the keepers — the arch misbehaves, then something comes through it a season at a time, climbing notable → heroic → epic → legendary. A gate MADE in play is exempt; it was permitted. **API** `takeGate, releaseGate, gateHoldPass, gateHoldReadout, holderOfGate, isLatticeGate, latticeGates, keeperRungAt, keeperFor, seasonDays, GATE_ACTS, GATE_HOLD` |
| `outbox.js` | CCODE-745 WORDS FOR THE WORLD THAT HAVE NOT GONE YET. **API** `keepWord, sendWord, wordsWaiting`. **NEVER** drops a word before the world has written it, and never tells the player it went when it did not. |
| `synctalk.js` | CCODE-745 A SYNC REASON, IN A PLAYER'S WORDS. **API** `syncReasonWords`. **NEVER** hides the cause: it words it, and the raw reason stays one tap down. |
| `twocraft.js` | CCODE-746 WHEN A TURN IS DUE A CHOICE THAT USES TWO CRAFTS. **API** `pairInvited, settlePairs, PAIR_PROMPT`. **NEVER** rolls, and never names the two: the GM picks them from the scene. |
| `pronouns.js` | CCODE-747 AUTHORED PROSE, IN THE GENDER THE PLAYER CHOSE. **API** `swapPronouns`. **NEVER** touches what the GM wrote, only authored lines about a companion. |
| `rulestalk.js` | CCODE-751 WHAT ASK GM IS TOLD ABOUT THE DICE. **API** `rulesForAsk, rollTold`. **NEVER** states a number of its own: every one is read from the rules files. |
| `claude.js` | Anthropic transport + task→model routing (`MODEL_MAP`) + loose-JSON parse. **API** `getApiKey, setApiKey, callClaude, parseLooseJSON, callClaudeJSON`. **NEVER** puts the API key in a committed file — localStorage only. |

*Cross-cutting note:* `slugify` is exported from `quests.js` but imported by `progression.js`/`codex.js`/`npcs.js` — an odd home for a shared helper (same smell that justified extracting `namematch.js`); flagged as debt (§22).

---

## 4. Character & Resolution (the numbers)

### 4a. The skill roll — every term, at a glance (the reference table)
You roll **d100 (1–100)**; you succeed if **roll ≤ your success chance**. Success chance is the sum of these
named terms (every term is a labelled, self-summing line — SNG-106; the engine never hides a modifier):

| Term | What it is | Value | Note |
|---|---|---|---|
| **Attribute** | Your score in the craft's TAGGED attribute × 20 (through soft-cap 4), +5/pt beyond | attr4 = **80** | The dominant term. **This is "coherence": the roll uses the attribute the CRAFT is tagged with, so a kit that matches your build's high attribute rolls strong.** ⚠️ SNG-258 §1: too dominant — tuning. |
| **Skill** | Trained level in a specific skill × 10 | skill3 = +30 | ⚠️ SNG-258 §2: flat today; should reward USE. |
| **Ability rank / tier** | The craft's own tier × 5 | T3 = +15 | ⚠️ SNG-258 §3: flat "+15 just because"; should scale. |
| **Spectral fit (you)** | How your ALIGNMENT matches the craft × 15 | ±0…15 | Clamped with place, total ±25. SNG-258 §4: popup must say WHY. |
| **Spectral fit (place)** | Whether the LOCATION favours the working × 10 | ±0…10 | " |
| **Equipment** | Best matching wielded item (best ONE only) | +5, cap 10 | SNG-258 §7: make which-gear-helps obvious + equip-for-skill link. |
| **Companion** | A relevant companion present | +5, cap 10 | SNG-258 §10: one of the ENVIRONMENTAL EFFECTS family. |
| **Environmental / prepared ground** | Wards you set in advance, carried-item auras, companion presence — effects attached to the PLACE/situation | ±N | SNG-258 §10: establishable before a fight, CONTESTABLE (take out the wards first, or fight through them), transparent before you engage. |
| **Aptitude** | Innate build bonuses (physical/mental/social/finesse) | small | SNG-258 §5: earn-counter so decay slows; popup names them. |
| **− Difficulty** | The action's difficulty band | 0 / −15 / −30 | |
| **− Exhaustion** | At 0 energy | −10 | |
| **− Substrate penalty** | Ability actions, when out-of-band | −N | SNG-258 §6: should be IDEAL-POINT (bonus in-band), not always a penalty; transparent before use. |
| **Novel −15 / Discovery +20** | Improvising the unknown (−) vs a known discovery (+) — a REPLACEMENT, not a stack | −15 or +20 | A 35-pt swing once a technique is yours. |

**Then, in a CONTEST** (both sides roll; the margin between the two stacks decides): **matchup** (rock-paper-scissors, SNG-254), **intensity** (conserve/standard/surge), **woven** craft, **momentum**, **setup** ("you read them first"), **standing effects** (a bind on you −, a ward you raised +). All are named contest-mods added to the roll.

**d100 degrees (SNG-258 — crits are a SECOND roll, not a band on the first):** the first roll grades the outcome — success ≤chance · partial ≤chance+15 · failure. A success or a failure then takes its **own** crit roll against a dial: `crit.baseSuccessChance`/`baseFailChance` (5/5), raised or lowered by ability rank, practice, wild/novel crafts and aptitudes (gear and field effects hook in via `ctx.critMods`), clamped to `crit.minChance`–`maxChance` (1–60). A **partial takes no crit roll** — it is already the soft middle. Expertise raises crit-success and lowers crit-failure, so mastery reaches further AND degrades softer *without* having to come off the chance ceiling — the defect that killed the old flat partial band, where a master at chance 95 with crit-fail at 96 could only ever crit-FAIL. ⚠️ SNG-258 §9: show both dials, and their reasons, to the player.
**Stack-before-clamp (CCODE-40):** all terms sum BEFORE the 95 ceiling for the CONTEST margin (so a −15 bind on a +35 vs +25 opponent reads as the true −5, not two clamped 95s); the ceiling still applies to your own DEGREE so any action can fail.

### 4b. How the WORLD drives the story — every path, at a glance (the reference table)

Erik: *"the NPCs and world ticks are supposed to drive the story sometimes."* They do, by **17 named paths**.
This table is the counterpart to 4a: 4a is every term that reaches a ROLL, this is every way the world reaches
the NARRATOR **without the player asking**. A path is world-driven when it fires on the world's clock or state
rather than on a player action.

**It is GENERATED, not written.** `tests/world_drive_audit.mjs` reads the live builder registry and emits the
rows; `npm run world-drive` regenerates and re-verifies. That matters more here than anywhere else in this
document: a hand-written list of how the world acts would drift, and **a missing path looks exactly like a rare
one**. That is not hypothetical — `passing_advice` (a legend leaving one true thing on a mundane crossing) was
defined, described, authored and deployable, and the only function that selects a beat could never return it.
It sat dead for weeks because nothing anywhere stated the complete set (CCODE-90).

**Each path needs three links, and the audit FAILS the build if any is broken:**

- **TRIGGER** — the condition that makes it fire. A path with no reachable trigger is real machinery nothing
  can ever select (the CCODE-90 shape).
- **BUILDER** — the named function that assembles it. A registry entry, never an ad-hoc call, so the set is
  enumerable.
- **CONSUMER** — the GM prompt section that carries it into context. Built and thrown away is worse than not
  built: it costs a turn's work every turn and delivers nothing.

**Every row is STAMPED with its verifier, its version and the date it was checked** — a verification with no
provenance is a rumour. `Wired?` is proved by the audit; `Seen in play` is measured by probing the real save
files, so it is observed evidence rather than a simulation.

**Verified at HEAD: all 17 paths are triggered, built and carried.** 14 of the 17 are CONDITIONAL — those are
the ones that can silently stop firing, and the audit prints them by name.

> ⚠️ **WIRED IS NOT FIRING, and the measurement says so: 4 of the 17 have NO observed footprint across 1,788
> turns of real play** — `latentArcsDetail`, `npcErrandsDetail`, `perilNote`, `assignmentsDetail`. `perilNote`
> is an honest negative (nobody in these saves has used a precursor craft, so it *should* be absent).
> **`npcErrandsDetail` — an NPC wanting something from you, unprompted — is the one that matters**: its trigger
> reads `always (a known errand-giver)`, and "always" producing zero in 1,788 turns is a contradiction on its
> face.
>
> **v1.1.0 of this audit said SEVEN, and it was WRONG** — two probes looked in the wrong place (`wakesForGM`
> reads `worldState.wakes`, not `character.wakes`; the teacher footprint is the RECORD, not the `markTeacher`
> op). `wakesDetail` is 1/10 and `teacherOfferDetail` is 9/10. v1.2.0 mirrors each probe to the reader it
> checks, and the correction is left visible here rather than quietly restated — a probe that guesses the
> storage path produces exactly the confident zero this table exists to catch.

**A probe is a HEURISTIC for a footprint, not the path itself.** "No footprint" is a reason to look, never a
proof the path is dead — saying "never fired" from this data would be exactly the overclaim this table exists
to prevent.

<!-- verified by tests/world_drive_audit.mjs v1.2.0 on 2026-08-03 — 10 saves / 1788 turns of real play -->
| Path | What the world does | Trigger | Builder | Wired? | Seen in play | Spec |
|---|---|---|---|---|---|---|
| `worldPressureDetail` | the world's own pressure — what is building whether or not you engage it | always (paced) | `app pendingPressure (SNG-080)` | yes | no probe | §19 |
| `worldArcsDetail` | world arcs advancing on their own clock | always | `worldtick.worldArcsForGM` | yes | 4/10 | SNG-203 §3 |
| `latentArcsDetail` | arcs not yet surfaced, ripening | the generation turn surfacing an arc that fomented on the world count | `latentarcs.arcsForGM (SNG-191 §7)` | yes | **none** (0/10) | §7 |
| `livingWorldDetail` | the living world — what other people's play has made true here | always | `generate.livingWorldForGM` | yes | 9/10 | §19 |
| `newsDetail` | news travelling between communities | always | `worldtick.newsForGM` | yes | 9/10 | §19 |
| `npcErrandsDetail` | NPCs who want something from you, unprompted | always (a known errand-giver) | `quests.npcQuestsForGM` | yes | **none** (0/10) | SNG-203 §5 |
| `wakesDetail` | the wake of what you did — consequences arriving later | always (a significant outcome recently resolved) | `wake.wakesForGM (SNG-204)` | yes | 1/10 | SNG-204 §OQ1 |
| `legendDetail` | a great figure surfacing at an apt beat (CCODE-90) | qualifying beat | `app.maybeLegendDetail (SNG-042)` | yes | 3/10 | §16 |
| `legendsPursuableDetail` | great figures you could reach | always (a practiced tradition or a legend at hand) | `legends.legendsForGM (SNG-208)` | yes | no probe | SNG-208 wiring |
| `seasonalDetail` | the season acting on the world | always (the character clock always has a season) | `latentarcs.seasonalDetailForGM (SNG-191 §7.4)` | yes | 10/10 | §7.4 |
| `anomalyDetail` | the world noticing its own inconsistency | Repair panel | `corrections.detectAnomalies→anomaliesForGM (SNG-137)` | yes | 2/10 | §11 |
| `encounterOfferDetail` | the world offering an encounter | the narrative-time roll picking a STRUCTURED (duel/challenge) entry — the engine decides, the model no longer judges 'when the fiction invites it' (the Silas fix) | `app pendingEncounterOffer (SNG-236 fix A)` | yes | 2/10 | SNG-236 |
| `emergenceDetail` | practice ripening into new power | practice | `practice.emergenceNoticeForGM` | yes | 3/10 | §7 |
| `perilNote` | peril the world has put in front of you | precursor use | `character.precursorAxes band` | yes | **none** (0/10) | §6 |
| `assignmentsDetail` | standing obligations coming due | the player putting a known person in charge of ongoing work (delegateOps) | `assignments.assignmentsForGM (SNG-191 §4)` | yes | **none** (0/10) | §4 |
| `teacherOfferDetail` | a teacher offering, unasked | the ENGINE finding a present teacher with a reachable next step + room this beat (not the same beat as the general offer) — the model no longer judges 'when the moment fits' | `pacing.roomForATeacherOffer + company.teacherOfferReady (SNG-195 G2)` | yes | 9/10 | SNG-195 G2 |
| `offerDetail` | an offer the world makes | the ENGINE finding room this beat (a lull or arrival, no encounter/gambit/intent grip, off cooldown) — the model never judges it | `pacing.roomForAnOffer + npcs.npcFearsForGM (SNG-194 §4b)` | yes | 5/10 | SNG-194 |

**What this does NOT claim.** The audit proves each path is *wired*, not that it fires *often enough* or that
its trigger is *apt* — reachability is not decidable from source. Pacing and aptness are Erik's dials and
Aevi's content. What it removes is the failure that hid `passing_advice`: a path can no longer be silently
absent, and a conditional one is now listed by name rather than assumed to be working.

> ⚠️ **SNG-258 (Erik's roll-math review) is open against this table** — the attribute term is so dominant that
> above attr 4 everything else piles against the 95 ceiling and is wasted (base hits 80-90 trivially). The full
> overhaul (curve re-weight, skill-use tracking, tier scaling, the transparency popup, substrate ideal-points,
> gear equip-links, aptitude counters, out-of-encounter standing effects, visible crit bands) + a sensitivity
> tool to tune it on data lives in `po/SPEC_SNG-258_roll_math_overhaul.md`. The numbers below are HEAD; SNG-258
> is the pending revision.

- **Sub-attributes (8):** strength/agility · reason/insight · presence/rapport · craft/wits. Creation: 12 points across 4 parents (1–4) + 2 specialise points. Cap 20.
- **Chance** = attr contribution + skill×10 + abilityRank×5 + spectrum fit (alignment×15 + location×10, clamped ±25) + equipment (**best matching item only**, cap 10 — §15) + companion (+5/relevant, cap 10) + aptitude mods − difficulty (0/15/30) − exhaustion (−10 at 0 energy) − **novel surcharge (−15)** *or* **+ discovery bonus (+20)** − **substratePenalty (§9b, ability actions only — 0 if within band or no ability)**. **Clamped 5–95.**
  - **Attr contribution: ×20/point through soft cap 4, +5/point beyond** — mastery buys power against hard rolls without trivialising easy ones.
  - **Novel vs discovery is a REPLACEMENT, not a stack.** The same action that cost −15 to improvise pays **+20** once it is a known discovery: a 35-point swing. *Reaching past what you know is dangerous; surviving it and repeating it makes it yours.*
  - **⚠️ OPEN BALANCE Q (Erik, parked for sensitivity testing):** at +20 a discovered technique ceilings out on most builds. Intended, or tune to +12–15?
- **d100 degrees:** success ≤chance · partial ≤chance+15 · failure — then a **second roll** decides crit, against the `crit.*` dials (SNG-258; novel raises the crit-FAILURE dial by 3, wild raises both). A partial takes no crit roll.
- **Trivial actions** (GM-marked or parser-detected; never ability/novel): no roll, no energy, no XP.
- **Sense tiers** by attunement (0/2/5/9): nothing → vibes → 5 bands → ~numeric. +1 tier if location matches alignment; Strategist +1 on planned.
- **XP** (engine-paid, per rolled action): crit 8 / success 5 / partial 3 / failure 2 / crit-fail 2, **+8 novel** (`xp.novelBonus`). **Gambits 12/10/3 + completion bonus 10.** Quest completion: **structured quests award the outcome's `xp` effect (default 30, clamped 0–60); freeform GM-proposed completion clamps 0–25** (§14, §11). *(⚠️ ROUND-2 CORRECTION: v2.0 draft said "+3 novel" — HEAD `resolution.json → xp.novelBonus` is **8**.)*
- **Level:** `xp ≥ level×100` → +1 attunement, +5 reserves, +1 banked sub-point, +1 skill point.
- **Energy `[CCODE: recovery curve]`:** max **100**; default action cost **5**; each ability carries an `energyCost` (minted clamped 4–15, discounted −1 per two character levels and −1 per rank, floored at ⌈½·base⌉). 0 energy = **−10 exhaustion, not a hard stop.** **Recovery is ACTIVE, never passive — advancing the clock alone restores nothing:**
  - **Rest** (`rest()`): a **breather** = +10 energy / +1 health / 1h; **sleep** = +40 energy / +3 health / 8h. Flat add, clamped to max.
  - **Meditation** (engine-owned, action-driven): a `meditate`-tagged action on a crit/success/partial gains `10 + 2×attunement` (halved on partial).
  - **Consumables / GM deltas:** item `effects.energy` (clamped ±10–25); GM `characterDeltas.energy` (clamped −20…+40); encounter-round energy deltas.
  - *Substrate note:* `energy.regenPerRest: 40` in `resolution.json` is a **dead/legacy key** — the code reads `recovery.sleep.energy` (also 40). There is **no per-turn or time-based regen** anywhere.

### 4c. The verification ledger — what we built, and what proves it (SNG-272)

Erik: *"can we verify the system spec intents are met 100%? … can we put a clear statement with references
into the spec that details exactly how that works?"* and then: *"how about adding which test/audit verified
each and what the latest result was, on what date and version of the test."*

This is that table. Each row ties **one of Erik's own asks** — in his words, so the row is answerable to the
request rather than to a paraphrase of it — to the mechanism that answers it and the gates that prove the
mechanism is still there.

**It is GENERATED, and it fails the build.** `tests/verification_ledger.mjs` runs the suite, matches every
claimed gate against a live PASS/FAIL line, and refuses to emit if any gate is **missing**, **red**, or
**ambiguous**. `npm run ledger` regenerates it in place.

That last condition earns its place: `2b:` is a prefix used by BOTH the generated-entity promotion block and
the world-minting block (Aevi flagged the collision), so a loose match silently binds a row to a check about
something else entirely and the whole row reads green off the wrong test.

> ⚠️ **WHAT THIS TABLE FOUND ON ITS FIRST RUN.** 17 of the claimed verifications **did not exist**. Not
> failing — absent. The entire world-engine chain (attention, tiered budgets, real-dice contests, the
> engaged/working split, weight-matched melee, casualties, tier-gap lethality, strikes and guards) had been
> built over two weeks and **gated by nothing at all**. It was the most-worked-on system in the game and the
> least defended, and no one would have noticed until it silently stopped working — which, on this
> particular chain, is exactly how it fails: three separate bugs in it returned empty forever and never once
> threw. The 22 gates that closed the hole are in `tests/smoke.mjs` under `272/`.

**A GATE AND A MEASUREMENT ARE DIFFERENT CLAIMS, and the table keeps them apart.** A gate is re-proved on
every run. A measurement is an observation, stamped with the date it was taken, and it goes stale the moment
anyone turns a dial — §4d names the command that produced each one so any number here can be re-derived
rather than trusted. One row (`SNG-267`) is measurement-only and says so.

<!-- BEGIN verification-ledger — GENERATED by tests/verification_ledger.mjs; edit the ledger there, not here -->
<!-- verified by tests/verification_ledger.mjs v1.0.0 on 2026-08-04 — 878 gates across 121 requirements, all green at HEAD -->

| # | Erik asked for | How it works | Proved by | Latest result |
|---|---|---|---|---|
| `SNG-679` | *"(Erik) Make sure traveling holds can show up on all the map levels with site details on the local level. Every single thing that exists needs to be able to be added, damaged, ruined, moved, etc by the game"* | H2 first, because raids were reading the wrong point: the lerp inside voyagePosition becomes a great circle, or the routed line where CCODE-626 has one, and caravans gain a point between their steps | **31 gates** in `tests/smoke.mjs` | ⛔ THE POSITION OF EVERY MOVING THING IN THE WORLD WAS A LERP IN COLATITUDE AND LONGITUDE, AND A COMMENT DEFENDED IT: ‘At this world's scale (1° ≈ 26 miles) the two differ by less than a day's sail on any voyage the map allows.’ ⚠️ NOBODY HAD MEASURED IT AND IT IS WRONG BY THREE ORDERS OF MAGNITUDE. Over all 12,403 placed pairs the lerp and the great circle diverge by a MEDIAN of 14.4° (375 miles), a p90 of 122.9° (3,195 miles) and a maximum of 180.0° — the antipode; in 1,286 pairs the error exceeds the entire distance between the two ports. ✅ Aevi found it by reading rather than by playing: ‘From longitude 350 to 10 she sails the long way round through 180. Near the Crossing it is the same pole error as the measuring script in CCODE_20261006. `nearestId` (what raids her) inherits it.’ ⛔ AND §187 WAS GREEN OVER IT FOR A MONTH, FOR THE SHARPEST REASON IN THIS WHOLE TICKET: its fixture puts Keelmouth and Firstsight at the SAME LONGITUDE, and between two points on one meridian the great circle IS linear in colatitude. The gate asserted `\|colatitude - (51.75 + 47.75)/2\| < 0.01`, which passes under either rule. The one geometry where the defect cannot show is the geometry the gate used. That gate is left exactly as it is — its claim is true and worth holding — and what it needed was a neighbour that can see what it cannot: the seam, the pole, and a midpoint asserted as EQUIDISTANT rather than as an arithmetic mean. ⛑ Replaced INSIDE `voyagePosition` rather than beside it, which was Aevi's instruction and the reason it is safe: `whereaboutsOf`, `voyageLine`, the raid and the maps all move together, and a gate holds that they cannot disagree. A routed line from `worldRoadRoutes` (CCODE-626) wins where one exists, with the ports spliced onto its ends because the route grid is 2° a cell and was putting a hull 26 miles off her own quay on her first day. ⚠️ AND I MADE THE SAME COLATITUDE ERROR IN CODE THAT I HAD JUST CONFESSED TO IN A MEASURING SCRIPT: `colatitude = lat + 90`, and I wrote `90 - lat`. It was invisible to reading and obvious the moment a real voyage was driven and the routed path's ENDS did not match its two ports. |
| `SNG-680 ruling 2` | *"(Aevi) The fine patch for close shots: yes, do it. Hoist makeFinePatch so the film and the map share one sampler. 83 of 272 shots are close, and the blocky coast is the first thing a player sees when a film names their home"* | `fineWindowBox` (worldglobe.js, pure) sizes a square window around the subject; `filmFineWindow` builds the map's own fine patch (`_fineGenShared` → `makeFinePatch`) and bakes `colorAt` with `fine` through it a band of rows a frame; `openingRaster` reads the window bilinearly where it covers, feathered at its edge; close shots (place, region, figure) ask for it at their own span | **5 gates** in `tests/smoke.mjs` | ⛔ ONE SAMPLER, AND IT IS THE MAP'S. Aevi's ruling was about SHARING, not about resolution: a second generator loaded for the film, or a second patch maker, would be the drift SNG-677 exists to end, so the film reaches `_fineGenShared` (the region map's loader), `makeFinePatch` and `colorAt` with `fine` — the region map's own per-pixel path — and bakes the result once per place into a window the raster reads like the bake. ⚠️ A QUARTER-SECOND FREEZE AT A CUT READS AS A SLIDE: the patch costs ~120 ms and 220² of `colorAt` another ~150 ms, so the patch is built on the first frame under the crossfade and the texture is filled 36 rows a frame, the bake drawing until the window is `ready` — six frames, not one. ⛑ THE WINDOW IS SIZED TO THE SHOT'S FINAL SPAN, NOT TO THE CLOSE-IN: a place shot opens at 35° and closes to 9°, and a window sized to 35° would be 0.22° a texel — coarser across the final frame than the frame needs. Sized to 9°, the centre is sharp from the first frame and the periphery draws from the bake, feathered, until the close-in brings the window to the edges. ⚠️ NOT YET MEASURED IN THE BROWSER AT THE SEAM: the feather is a tenth of the window; if a square shows at the window's edge on a real shot, widen it there. |
| `SNG-680 G` | *"(Aevi, frame by frame) G · Continuity: the one architectural change — every shot is painted from nothing, so at every cut the net, the poles, the lights, the radius, the ground and the palette pop on or off at once"* | `FILM_BASE` and `FILM_TARGETS` in engine/films.js (pure; a row per visual token, amounts only), `filmTargets` reading the world's size and palette off the reel position, `filmEase` at Aevi's 0.18 per second; `renderFilm` keeps one eased vector across every cut and hands it to `paintFilmShot`, which reads every amount off it and gates every layer on its weight; the raster takes world/night/grey/dim as weights | **7 gates** in `tests/smoke.mjs` | ⛔ THE TABLE IS GATED OVER THE CONTENT'S POPULATION, NOT OVER THE PAINTER'S CASES. G1's token gate used to ask that every token string appear in app.js; under G a token's AMOUNTS live in the table and only its SUBJECT in the painter, so the gate asks for either — and `filmVisuals` walks the opening and the nine films for the population, so a token Aevi writes tomorrow reddens the table the same day. ⚠️ THE TWO CUTS SHE NAMED ARE MEASURED AS TARGET VECTORS: the swarm row keeps `net: 0.35` (the net thins), the lights_out row carries no `poles` (the ring fades) — read off the table a gate can drive, never off a comment about what the painter does. ⛑ THE WORLD'S SIZE AND PALETTE ARE POSITIONS IN THE REEL, not rows: `filmTargets` reads `shrunk` and `world` off where the shot sits relative to the shrink shot, so a rewrite that moves the shrink stays right, and a film with no shrink is already in the present. ⚠️ ONE EDIT WAS POSITIONAL: the Veil's `destination-out` hole shares its two lines with the `source` shot's absence, and `sub_once` refused twice — the weight line went in by position after the veil's own head, which is the honest way to edit a line that is not unique. |
| `SNG-680 I/J/K` | *"(Erik) the films are still somewhat hokey … give them all another quality once over to make them more aesthetically pleasing. (Aevi, frame by frame) I: the shots that draw nothing today — veil, standing_up, natural, lattice, poles_pull; J: lines over a sphere are arcs; K: the canvas follows the window"* | the net and the pull threads step along great circles through `opArc` (slerp, lifted at mid-span, the far half dropped by the projector) under `lighter`; the Veil and the standing silhouettes are placed by the FRAME in screen space, the seated figure sits on the limb or is dropped, the lattice dims the surface and draws bright lines on top, `poles_pull` tints the world toward each station's own screen angle with a conic soft-light; a ResizeObserver re-sizes the film canvases; plus Aevi's rulings 1 and 3, her `unlockLine`, and the coda's nearest-place rung | **10 gates** in `tests/smoke.mjs` | ⛔ A SHOT PLACED BY A LONGITUDE IS A SHOT THAT IS SOMETIMES BLANK. Aevi measured three of them empty — the Veil cut at lat −26 lon 58 was behind the face in both of its shots, the four silhouettes stood on meridians the camera never faced, the seated figure sat under the caption — and all three had passed every gate, because the gates read the code and the code did draw something, somewhere. So the fix is not a better longitude: the Veil, the silhouettes and the figure are placed by the FRAME (the disc's centre and radius on screen), which is where a watcher is looking whatever the globe is turned to, and the gates ask for exactly that — `frame.cx`, `frame.r`, and the absence of the `P(lat, lon)` call that made them disappear. ⚠️ THE NET IS GATED BY DRIVING THE ARC HELPER, not by reading it: `opArc` is lifted out of app.js by its text and run against a projector that returns the 3D point, and the gate measures that the arc's midpoint sits at 1.05 of the radius where the chord's sat at 0.71 — inside the world, which is the 'web over the face' Erik saw. ⚠️ THE CODA'S NEAREST RUNG NEEDED A CAP: its first run chose the Widening for a start 29° — 750 miles — from the nearest place it names, over the world arcs the coda is for, and §G4 caught it. 'Near' is within the region's own frame (26°), and the gate drives both sides of that line. |
| `SNG-678 L4/L5` | *"(Aevi) L4 · Cities use the city: a place whose kind is a city draws through cityPlan, as the Crossing does now. L5 · Depth: interiors need a vertical axis — a place whose sub-places carry depth draws one level at a time, with a level switch; the shafts and stairs that join two levels show on both"* | `isCityPlace` and `cityPlacesOf` (localmap.js, pure) turn a city's sites into the planner's places and its roads into avenues; `paintCityPlan` is the ONE city painter, drawing the region's Crossing and a city place's own ground; `siteLevel`, `levelsOf`, `sitesAtLevel`, `joinsLevels`, `levelWord` read depth off the sites; `localModel` lays out one level — below ground a hollow in rock, no roads — and the tier's level switch keeps `_localLevel`; the ring is no longer the interiors' tier | **6 gates** in `tests/smoke.mjs` | ⛔ A CITY IS THE PLANNER'S FRAME ALREADY. `cityPlan` lays a city out from a distance-from-the-hall and a bearing, which is exactly what a local layout writes for every site — so L4 is a MAPPING (`cityPlacesOf`), not a second planner, and the painter the region tier already uses draws the result; the only new drawing is none. The ring of poles and the rim names stay the region's. ⚠️ DEPTH IS READ OFF TWO FIELDS THAT MEAN THE SAME THING IN OPPOSITE SIGNS: an authored site's `localMap.level` (−1 is one down) and a grown place's `worldPos.depth` (1 is one down), so `siteLevel` is the one reader and the sign flip lives there. ⛑ 'THE SHAFTS AND STAIRS THAT JOIN TWO LEVELS SHOW ON BOTH' has no authored field, so the join is the NAME (stair, shaft, ladder, lift …) or the KIND (an underplace below ground is the way into the level below) — stated, gated, and ready to be replaced by a `joins` field the day Aevi authors one. ⚠️ BELOW GROUND THERE IS NO FIELD AND NO RIVER: a level under the surface is cut into a hollow with rock beyond it and has no roads out, because a delve's ways out are its stairs; the surface keeps the surface's extent. The ring is no longer the interiors' tier (`localTierIsInterior` is false) and is deleted with the diagrams and their parity list, not before. |
| `SNG-678` | *"(Erik) We need the local maps done. Then we can finally retire that geometric view — but keep the local map level that the geometric one was supposed to represent"* | `engine/localmap.js`: a place is drawn as ground at walking scale — paper with contours across the measured uphill, a meandering channel on the measured river with banks, reeds and sandbars, roads out on the measured bearings with exit labels and miles, strip patchwork laid to the nearest road, tree crowns, roofs along the ways; the 18 authored layouts draw as authored and every other place is laid out from `measureGradients` with its sub-places placed by SNG-404's precedence, each with its reason, deterministic from the id and cached on the save; an enlargement of the centre when the built ground is small; the films' place shots end on the same painter. L5 (depth) is not built: interiors keep the ring, as the order allows | **16 gates** in `tests/smoke.mjs` | ⛔ THE FACTS ARE MEASURED ON THE DRAWN MODEL, NOT ON THE AUTHORED NUMBERS. Aevi's done-when names four facts about Millbrook (the well in the village and not in the water, the wheels on the waterfront, the fields across the water, the ford upstream), and a gate reading them off `local_layouts.json` would pass whatever the painter did with them — which is the reading that once put the well IN the river. So the gates run the same `localLayoutFor` → `localModel` → `paintLocalMap` the tier and the films run, against a counting canvas, and ask where the ink went: the well's distance to the drawn channel against the channel's half-width, the river sites' `onWater`, the ford's position along the authored flow. ⚠️ A RIVER SITE SNAPS TO THE CHANNEL. The author wrote the wheels at bearing −134° and 3040 m before the channel had bends; drawn straight onto that bearing they sat in the meadow beside a river that had meandered away, so a site whose basis is the river takes the nearest point ON the drawn channel (on the polyline, not its nearest vertex — the first cut put the wheels and the landing, 190 m apart, on one vertex 35 px wide). ⛑ THE GENERATOR'S BASIS IS READ OFF THE NAME AND SAYS SO. A sub-place the GM already named has no model turn to spend (localbuilder.mjs is for NEW places), so the one thing its name says decides its basis — a mill wants water, a shrine wants height — and the reason records that the word did it; a name that says nothing takes a road out, in turn; and a basis the ground cannot answer (a dock on dry land) is placed in the clear with the reason saying the ground did not decide it, because this is a place the character has STOOD IN and a sub-place that vanishes because the land is flat is a loss, not a restraint. ⚠️ L5 IS NOT BUILT AND THE ORDER SAID WHAT TO DO: a place whose sites are all below ground, and an underplace with no authored layout, keep the ring — `localTierIsInterior` — and §168's viewport gate is re-pointed at `renderMapLocationRing` while the canvas is asserted navigable by its own means, the same re-pointing the world tier got when it became a globe. ⚠️ MEASURED BEFORE SHIPPING: all 18 authored layouts and all 140 generated ones model and paint in node without a throw, deterministic across two calls, every generated site with a reason; Millbrook's model paints in 8 ms against the stand-in. |
| `SNG-677` | *"(Erik) the world map needs similar treatments the region map got — plus the place info should pop up on the map instead of below it, it’s too far down especially on a phone"* | `flyTo` clamps at the world tier’s floor and hands off like `zoomBy`; one click frames a region and a second enters it; the crumb names the region under the camera instead of the one you stand in; and the full place card moves onto the map as a popover beside the glyph or a sheet across the bottom of the map on a phone, with the copy below the map deleted | **22 gates** in `tests/smoke.mjs` | ⛔ THE ASSET CARRIED `seats` AND THE DECODER DROPPED IT, SO THE WORLD MAP HAD NO WAY IN AT ALL. Aevi read the source and concluded that `flyTo` was the dead end and that the wheel was ‘the only way in’; the wheel was not a way in either. `regionNearest` reads `_terrain.seats`, the terrain asset has carried a seat for all 39 regions the whole time, and `decodeTerrain` never copied it through — so the field had TWO READERS AND NO WRITER and both failed silently, because `regionNearest` returns null over an empty map rather than throwing. `zoomBy`’s floor handoff has therefore never once fired. It is SNG-402’s defect one field later, and that decoder’s own comment says it: ‘THE ASSET ALREADY CARRIED ALL OF THIS AND NOTHING READ IT.’ ⚠️ AND I DID NOT SHIP THE READING SHE SPECCED. She asked for `regionNearest` of the unprojected centre; the seat reading and the territory vote disagree on 45.1% of the sphere area-weighted (97% of the band from lat 60 to 90), because they are different questions — a Voronoi cell on 39 medoids versus the inverse-distance vote of 118 voters — and the VOTE is what `paintTerritory` fills and what W4’s edges will come from. The tiebreaker is that the vote agrees with her content: at each place’s own position it matches that place’s authored `regionId` on 153 of 158 places. The seat reading would have named one region while the ground under it was painted as another, half the time, and made the handoff enter the wrong region just as often. Her intent shipped, the reading changed, and the number went to po/ for her to overrule. ⛑ It also explains something that looks like bad data and is not: `seats.valley` names `sunken_choir`, whose authored regionId is `the_echo_vale` — the seat map was built from the vote, and that ground votes `valley`. 38 of 39 seats agree with the authored id. ⚠️ THE LIVE MAP FOUND WHAT NO GATE WOULD HAVE, TWICE. First, `markerKind` tests the waygate branch before the region branch, so 4 of 25 region seats draw as gates — and navigation reading the icon’s `kind` entered them on the first click while the other 21 framed. A declaration order becoming a priority rule. `kind` draws the shape; `tier` decides the navigation. Second, and worse: THE TRAVEL BUTTON ON THE PLACE CARD HAD NEVER ONCE SHOWN ITS LABEL. A `//` comment on a joined line swallowed the `return`, the closing `})()}` AND the `</button>`, so the arrow function ran on into the next interpolation and returned ITS value — measured on the live card, `#map-travel` contained a single `div.hint` reading ‘about 2 days (about 26 miles) on foot’ and the words ‘Plan the journey’ appeared nowhere in the document. It survived because the handler binds by id and `data-dest` was intact, so the button WORKED and its text read like something you would press. A sweep of every `//` comment in app.js and engine/ for structural code after it found this as the only real instance. ⛑ AND THE CARD HAD NO GATE AT ALL before this — the map’s main information surface, with five door families, and a grep of the tests for `map-details` came back empty, which is why moving it reddened nothing. Aevi’s done-when is its first. With no DOM in this suite and no dependency to add one, the placement is arithmetic in `placeCardBox` and the painter and the gate call the same function, so the gate cannot drift from what the browser lays out. ⚠️ That gate is also why the card has NO entrance animation: a `transform` on the first keyframe stayed applied on a document that was not rendering — measured 0 animation frames in 600ms, `document.timeline` advanced 0ms, every animation pinned at `currentTime: 0` while its `playState` still said it was running — and the sheet sat 4px below the map it is pinned inside. Frame 0 is the rendered state when a document is hidden, so an entrance that hides or displaces its element ships that as the layout. Four other keyframe sets in style.css share the shape and were LEFT ALONE deliberately: they are decorative or infinite, a hidden document resumes when shown, and none of them is measured by a gate. ⛑ Verified on the live map rather than inferred: a first click on Cloudform reads ‘framed’ with the globe still up and a second enters `the_pattern_reach`; a place click entered The Numinous Reach with The Numen selected; the card opens inside the map’s box at 390×844 and at 1024 wide, scrolls inside itself rather than growing the page, and a real touch tap opens the sheet with the chip hidden. |
| `SNG-268` | *"the world should live without the player"* | worldtick.js:advanceGeneratedOffscreen — a rotating batch with a reserved legend seat | **2 gates** in `tests/smoke.mjs` | was `population.slice(0,4)` with the legend at index 36 on Erik's real save — the machinery and the content were both complete. |
| `SNG-268b` | *"i don't want to lose the tick content on the npcs who aren't in the current update pass"* | worldtick.js:offscreenBacklog — unpicked figures stack their beats and cash them in when their window comes | **1 gate** in `tests/smoke.mjs` | gated only — no standing measurement |
| `CCODE-106` | *"if it's heard that something is moving forward, other NPCs become more motivated to stop or help it"* | worldtick.js — urgency scales with how far the arc has run AGAINST them | **1 gate** in `tests/smoke.mjs` | gated only — no standing measurement |
| `CCODE-111` | *"legends and epics have limited attention… every time is a decision about where they spend it"* | worldtick.js:spendAttention — cares they leave are reported as vacancies, not silently dropped | **1 gate** in `tests/smoke.mjs` | gated only — no standing measurement |
| `CCODE-112` | *"a Legend can push a couple fronts… average is 2, an epic's average is 1, heroic .5"* | worldtick.js:budgetFor — tiered budgets; fractional means whole fronts first, then a partial share | **3 gates** in `tests/smoke.mjs` | gated only — no standing measurement |
| `CCODE-113` | *"some sort of simulated battle that uses the game mechanics with rolls so the outcomes are not predetermined"* | worldtick.js:contestArc — the same battleRound the player rolls against | **2 gates** in `tests/smoke.mjs` | gated only — no standing measurement |
| `CCODE-115` | *"only the leading figure fights??? seems like all should fight somehow"* | worldtick.js — engaged/working split; the engaged fight weight-matched melees, everyone else pushes | **3 gates** in `tests/smoke.mjs` | gated only — no standing measurement |
| `CCODE-117` | *"what if more get killed or injured? what knob would we turn to do that?"* | worldtick.js — a decisive arc-fight resolves through the same clash model as the narrated path; `casualtyRate` is the knob | **1 gate** in `tests/smoke.mjs` | gated only — no standing measurement |
| `CCODE-118` | *"a legend might be able to kill 3-4 heros and 1-2 epics per battle"* | worldtick.js — the tier GAP sets how many the victor reaches and how badly each suffers | **1 gate** in `tests/smoke.mjs` | gated only — no standing measurement |
| `SNG-269a` | *"i would expect more lower power ones to die than legends"* | worldtick.js:resolveEpicClash — lethality scales with rank gap and collapses when a lesser figure prevails | **1 gate** in `tests/smoke.mjs` | BY COUNT the design holds (5.4 lower-tier deaths per world vs 1.8 legends). BY RATE it inverts — heroic 6.5% · epic 9.3% · legendary 10.6% — because a legend holds 2 fronts and is in ~4× the fights. Different questions; the knob for the rate is `attentionByTier`, not lethality. |
| `SNG-270a` | *"Strikes/Assassinations, crusades, and guards"* | worldtick.js:planStrike — a strike targets the other side's best WORKER; a guard on that side intercepts | **3 gates** in `tests/smoke.mjs` | ⚠️ THESE TWO GATES WERE REGEXES AGAINST worldtick.js, AND THAT IS HOW THE BUG SURVIVED: both matched for the mechanic's entire life while the striker was drawn from `engaged` instead of `working`. A source pattern proves a line was typed, not that the decision is right. `planStrike` is extracted so the decision can be CALLED, and all three now call it. |
| `SNG-322` | *"CCODE-52: the threat ladder — and the band should decide the lethal flag rather than it being hand-set per def"* | encounters.js:threatBandOf + isLethalEncounter — Aevi's 5-band ladder decides the warning, at scale | **7 gates** in `tests/smoke.mjs` | Aevi authored the ladder and mapped `threat` onto 62 encounters from the already-authored `minDanger` rather than re-judging by hand — so the bands AGREE with the danger figures the table always carried instead of quietly disagreeing. ⚠️ AND NOTHING IN THE ENGINE READ `rules.threat`: `def.lethal` was still hand-set on exactly 2 of 19 defs, so the derivation that makes CCODE-52 real was authored and unwired — the sixth writer/reader miss of the week. ⚠️ A NAME COLLISION SITS UNDER IT: `def.threat` is a BAND ID (string) while `def.opponent.threat` is a 10–70 difficulty NUMBER, and random_encounters.js fell through to the former — Number('trivial') is NaN, which `\|\| 0` silently turns into zero. Nothing broke (none of those 62 carried a numeric threat before, so the fallback was already 0), but a numeric reader aimed at a string field is a trap waiting for whoever changes either side; it now takes only a real number. ⛔ AEVI'S GUARD KEPT IN THE LABEL: the warning is about ODDS, not about death — you can die in any band, and saying 'lethal stakes' on `grave` while `fair` says nothing would imply an even match cannot kill you. |
| `SNG-327` | *"(Aevi) `interests` and `kin` authored — a smattering, per Erik"* | worldtick.js:personalPursuitOf — the alternate pools it has always read, now with content in them | **4 gates** in `tests/smoke.mjs` | Coverage 2026-08-05: `interests` 31/66, `kin` 26/66 — and 26/26 + 31/31 of the authored entries REACH the reader. ⚠️ THE SHAPE CONTRACT IS THE RISK, NOT THE COUNT: `personalPursuitOf` takes kin as `typeof k === 'string' ? k : k?.line`, so an entry written as `{name, relation}` would be dropped with no error — the fifth door of the PromisedButUnread family, and at its most dangerous inside a POOL, because a partially-readable list still looks like it works. Aevi authored `{line: '…'}` without being told, so nothing was lost; the gate exists for the next one. It asserts REACHABILITY rather than presence, checks a line actually comes out of the consumer rather than merely past the filter, and is falsified by an unreadable shape. ⛔ THESE REMAIN ALTERNATES: `personalVerbs` at 66/66 already satisfied this reader on its own, so `personalCoverage` is unchanged at 48/48 on the page — the content adds VARIETY to what a figure is doing with their own time, not reach. Saying it closed a gap would be an overclaim; it deepened a pool that was already full. |
| `SNG-333` | *"use Dunbar's number — 150 known relationships. Insertion order as a default, but if you interface with the NPCs it should count those interactions and keep the ones you meet more than once from dropping off"* | npcs.js:evictionCandidate — least-met first, oldest breaks the tie, kin never evicted | **6 gates** in `tests/smoke.mjs` | The cap was 40, which is not a social circle — it is the number of people you meet in a long afternoon. ⛔ AND IT REFUSED RATHER THAN EVICTED: once you knew 40 people you could never meet anyone again, while the comment claimed it would 'keep the people who matter' and the actual rule was insertion order. Now it evicts by Erik's rule — least-met first, oldest among equals — so everyone met once is spent before anyone met twice, and a person you keep running into is effectively permanent. ⚠️ ONE NEW FIELD ONLY (`met`), written at the one place every interaction already passed through; Aevi's own rule for the ties system is that nothing new should need tracking, and this nearly held to it. |
| `SNG-334` | *"the ability to reach any TRUE thing, but what gets sent each turn needs a reasonable cap — and ones that tie to people should be saved as facts, like my player's mother, or Pell's father"* | facts.js — the store is unbounded, factsForGM is budgeted, and a family/sworn bond pins a fact | **8 gates** in `tests/smoke.mjs` | The store used to `slice(-40)`, silently dropping the OLDEST CANON THE GM EVER ESTABLISHED — so a long game could contradict itself about its own early events with nothing to report it. Third instance of the same shape this session, after `knownPlaces` and the gallery: a cap on a LOG is housekeeping, a cap on WHAT IS TRUE is amnesia. The cost was real (facts are rendered every turn) but belonged to the VIEW. ⚠️ THE VIEW NAMES WHAT IT LEFT OUT — a silently-windowed view reads exactly like a complete one, which is how a GM comes to believe the ledger is short. ⛔ KIN NEVER AGE OUT, and nothing new is tracked to achieve it: `bondType` already carried `family`, so the tie was recorded all along and simply meant nothing to anything. It now marks the person unevictable from the Dunbar circle AND pins a fact — and it NEVER invents how they are kin, because naming someone's mother when the fiction only said 'family' would be the engine writing canon. |
| `SNG-392` | *"(Aevi) the localMap + localSources schema — it is the only thing blocking ME; I need it before I can author 65 sites"* | the corrected hierarchy applied to content (25/28/65); localFieldAt resolves a settlement's wells and sinks within its frame; the ground card reads the adjusted value with an itemised receipt | **13 gates** in `tests/smoke.mjs` | ⛔ THE PREREQUISITE WAS A MISSED FOLLOW-THROUGH OF MINE: the schema hangs on `tier: site`, Aevi corrected the staged hierarchy a day ago (091dad1a, 25/28/65 with gate×2 and waypoint×22), and I never applied it to content — her corrections sat staged while her spec said the schema was the only thing blocking her. Applied now, from HER file, never re-derived, so a rerun of the derivation cannot overwrite her judgement; 118/118 parents resolve and the world build stayed byte-identical through the touch. ⛔ ERIK'S NO-CAP RULING IS THE WHOLE SHAPE OF THE RESOLVER: Aevi proposed ±0.15 and he declined — invasion is the point — so `localFieldAt` sums uncapped and clamps only to the axis's own [0,1], the bound that is physics rather than policy. Driven, not just written: world density 0.05 plus a made shrine reads 0.90 — a Seraphic craft working in country that would starve it, exactly the sentence he ruled for. ⚠️ PER-AXIS BECAUSE SNG-387 §2 SAID SO IN ADVANCE: the Ent-embassy ward is nanite-clear and lattice-neutral, so a local source may name its `field` — one ward, two answers, depending on what your craft reaches with. ⚠️ THE FRAME IS THE SETTLEMENT AND NOTHING LEAKS: local sources reach siblings with gaussian falloff and never cross into another hold or the world field. ⚠️ THE RECEIPT NAMES EVERY CONTRIBUTOR AND REASON — carriedSubstrateSources set the precedent and its design note is the argument: a defender whose ground moved must be told why, 'the difference between a mechanic and the cruellest possible bug.' ⚠️ THE testOnlyExports RATCHET CAUGHT THE SEAM SHIPPING READERLESS within minutes — same class as shareAtOrAbove — so the ground card now reads the site-adjusted value and carries the receipt; the day Aevi authors a source, the invasion is visible with no further code. ✅ AND HER §4 ASK IS HONOURED LATE: the SNG-389 ruling shipped last turn without its red observed; the gate exists now and its first form was WRONG in an instructive way — I asserted worst < 0.6 and the truth is worst === 0.6, because at slope 1.6 the crowd floor stops being decoration and BINDS. The ruling inverted SNG-389 exactly: the floor the tail could never reach is now the working bound, crowding costs up to 40% by design, and starvation stays the killer. |
| `SNG-414` | *"(Erik) the map is unusable at medium-to-high zoom — plan a refactor: world globe, then a regional 2D map, then a location map; split the Foothills; bake the base then author per region"* | the globe now bottoms out at its measured information floor and hands off; the region tier draws real geography from a base generated once at that floor; Aevi's Foothills split applied — twelve regions, ten strays rehomed | **8 gates** in `tests/smoke.mjs` | ⛔ THE MEASUREMENT THAT SETTLED IT: total variation of the terrain field per degree of ground rises ×2.09 refining 2°→1° and ×1.27 for 1°→0.5°, then goes FLAT (×1.10, ×0.87, ×1.09, ×1.06). Below ~0.25° the generator has no features, which puts the globe's information floor at a ~10° span. ⚠️ Aevi's reply names what that cost us: 'I kept treating the zoomed mush as a performance problem — culling, calibration, staged refinement — when the field simply has no features below 0.25°. A thing that carries no information cannot be made to carry information by drawing it faster.' Every fix I shipped below that line moved cost without buying meaning. ⛔ THE REGION BASE IS GENERATED, NOT SHIPPED, AND THE ARITHMETIC CHANGED THE PLAN: a median region needs 90×90 samples at the floor — about 49ms — so baking it into the asset would have cost 0.42MB across 27 regions to save a twentieth of a second, once. Generated on entry and kept: no payload, cannot go stale, and it agrees with the globe by CONSTRUCTION because it is the same deterministic generator. ✅ AEVI ANSWERED THE DIAL BETTER THAN I ASKED IT. I offered a choice between counting `works`/`market` as centres (11) or not (5); she said use the authored `foothill` TAG, which gives 12 and dissolves the question — Kindlerow and the Worn Yard are `works` by shape and carry `foothill`, so they are centres; Greenforge and the Spent Yard are `works` and carry `outpost`, so they are not. ⚠️ 'KIND IS SHAPE — IT WAS NEVER GOING TO ANSWER A POPULATION QUESTION.' The same lesson as her `basis` field: the data already held the answer in a column I had not read. ⛔ AND THE SPLIT EXPOSED TWO BUGS IN MY OWN EXTENT MATHS, both found by measuring rather than by looking: longitude WRAPS, so min/max gave the Centre a 394° window and Umbral Depths 485° — not a possible width for anything — fixed by taking the complement of the largest gap; and a ONE-MEMBER region has no extent at all, which nine of the twelve new foothills are, so padding a point produced aspect-10 slivers until sparse regions were given a square minimum window in ground units. All 38 regions are map-shaped now, worst aspect 2.4, and none is global. ⚠️ The twelve new regions INHERIT the Foothills' authored nanite, density and biome, flagged in the file: the split relabels ground, it does not move it, and differentiating them is Aevi's call to make rather than one she has to discover. ⛔ AND HER FOUR AUTHORED REGION MAPS FOUND A BUG WORTH MORE THAN THE COVERAGE QUESTION SHE ASKED. She asked whether four maps exercise the render cases; checking that, I compared her `centre` against the one I computed and they disagreed by THIRTY-SIX DEGREES of longitude on the Centre. She was right: hers is a spherical bounding CIRCLE — in all four the farthest member sits at exactly her authored radiusDeg (14.0/14, 12.5/12.5, 10.6/10.6, 17.1/17.1) — and mine was the midpoint of a lat/lon BOX, which at latitude −85.6 is not the middle of anything. ⚠️ It mattered far beyond tidiness: every bearing and kilometre she authors is measured FROM the centre, so two definitions would have landed every feature she placed in the wrong spot, silently, and worst exactly where she had been most careful. The frame is a spherical circle now, computed by 3D mean direction (no pole problem), an authored centre wins outright, and the computed one lands within 1.2°–2.4° of ground of hers for the 34 regions with no map. ✅ Her four cover every render branch — ways with none/one/two bends, area and point ground, all three edge kinds, negative level, overlapping areas — with only positive `level` and a levelled point untested, neither worth authoring a region for. ⛔ AND THEN THE SCREEN DREW NOTHING, WHICH NO GATE COULD HAVE CAUGHT. Two integration faults in a row, both invisible to a suite that calls render pieces directly: `loadTerrain()` was called only by the WORLD tier, so opening a region — which is what the map does by default — left the terrain null and the painter returned on its first guard; and `renderMap` builds a STRING that the caller inserts later, so the paint fired before the canvas was in the document. ⚠️ A dependency acquired by a SIBLING screen is not a dependency this screen has, and unit tests cannot see the difference — it took opening the page. ⚠️ MY OWN CATCH HID BOTH: `catch { /* the list still works */ }` swallowed the reason, which is precisely the failure class I have flagged in three other places this session, written by me, twice in one file. The fallback is real and stays; it says WHY now. |
| `SNG-413` | *"(Erik) map zoom performance is horrible again, and the topolines are continuously destroyed — let's think of real stable solutions or consider removing them at the lower zoom levels"* | the contour threshold stops scaling with the interval (it was inking the whole band); the region vote stops running per pixel on layers that never read it, and moves onto the patch on a coarse sub-grid | **4 gates** in `tests/smoke.mjs` | ⛔ BOTH WERE MINE, AND BOTH WERE THE SAME MISTAKE I HAD ALREADY DIAGNOSED ONCE. The contours were not drawn wrongly, they were drawn EVERYWHERE: the band test inks when \|tone·bands − n − 0.5\| < threshold, band edges sit 1.0 apart in those units, so the inked FRACTION is 2×threshold — and I scaled the threshold by contourStep. 0.11 of a band at step 1, 0.88 at step 8, MORE THAN ALL of it at 16. ⚠️ Constant is also the correct scaling rather than merely the safe one: screen line width goes as threshold × zoom / bands, and `bands` already tracks the zoom through the step, so scaling the threshold too multiplied the growth twice. Measured after: 2.24% of land inked on the live canvas, thin lines at every interval. ⛔ AND THE PERFORMANCE COLLAPSE WAS PER-PIXEL WORK OVER A LARGE SET, ADDED WITHOUT ASKING WHAT A PIXEL NEEDS — the identical shape as the eleven-second repaint, one field along. The region vote is a pass over 118 voters at 8.2µs a pixel, and I ran it whenever a detail patch was active, INCLUDING on the topographic layer, which reads neither density nor nanite: 0.65µs → 9.70µs a pixel, a 700×540 paint from 0.25s to 3.67s for work whose result was discarded. ⚠️ AND MY FIRST FIX MADE IT WORSE IN AN INSTRUCTIVE WAY: I hung a lazy GETTER on the per-pixel result so the field sub-grid would build only when read — and defining an accessor on a per-pixel object costs more than the work it defers, taking topographic from 0.80µs to 4.35µs. The laziness was right; the place was wrong, and it belongs on the sampler rather than on every pixel it returns. Fields now ride the patch on a quarter-rate sub-grid (a region boundary is hundreds of kilometres wide) with a one-entry memo on the frame transform, since a field layer asks for terrain and region at the SAME point. Live: 3.67s → ~0.94s a paint, wheel ticks median 50.7ms. ⚠️ THE WALL-CLOCK BOUND IS A REPORT, NOT A GATE. My first version asserted 'under a second' and it FAILED in the suite while passing standalone — 0.96s alone against 1.32s under load, because a timing assertion measures the machine and the JIT as much as the code. What is invariant is that the default layer must not pay for a field it never reads, so THAT is the gate, as a ratio, and the seconds are printed. |
| `SNG-404 §2 step 2` | *"(Aevi) the location's own prose is a layout instruction that sat unread — but it is A BUILDER STEP, NOT A REGEX: a regex over prose finds words, not facts"* | engine/localbuilder.mjs assembles a question from MEASURED facts and throws the model's geometry away — the answer supplies basis and why, the measurements decide where | **6 gates** in `tests/smoke.mjs` | ⛔ THE MODEL PROPOSES, THE MEASUREMENTS PLACE, AND THAT SPLIT IS THE WHOLE DESIGN. The builder assembles a question out of measured facts — the river at 156° and 0.27° away, the relief, where the roads run — and then discards every number the model returns except `basis` and `why`. A hallucinated bearing is not unlikely here, it is IMPOSSIBLE: there is nowhere for one to enter, and the prompt says 'do NOT give bearings' with a gate holding that line. ⚠️ The module never reads prose, which is her constraint exactly — a model asked what a mill town contains is answering from the text in front of it; a regex would be finding words. ⛔ REPLAYING HER OWN 38 PLACEMENTS THROUGH THE PLACER SPLIT THEM PERFECTLY IN TWO, AND THE SPLIT IS THE FINDING: every basis that names a UNIQUE DIRECTION reproduces her hand-authored bearing (uphill 0° over six, prose 0° over five, inferred 0°, anti-uphill 0°, river 11°), and every basis needing a REFERENT misses — road 58° across FOURTEEN placements, the most common basis in the corpus, between 75°, anti-road 135°. ⚠️ NOT A BUG: her data records WHICH road only in the `why` prose ('On the Crossing road'), and reading that back with a pattern is precisely the regex-over-prose she forbade. So the ask is a field — `toward` on a road site, `betweenIds` on a between site — and the placer obeys it when given and REPORTS ITSELF AS A GUESS when not, rather than presenting a cycled choice as a decision. ⛔ AND HER 38 ARE DELIBERATELY NOT BACK-FILLED FROM THEIR OWN PROSE: they are her placements and the referent is her judgement, so inferring 'the Crossing road' from a sentence would be the failure mode she named, committed to content. ⚠️ The generation path is not run either — it costs real tokens against Erik's key and the output is hers to review, so `ask` is injected and the deterministic half is fully gated without a key ever being reached from a test. |
| `SNG-409 §5` | *"(Aevi) a contested area must look like an area — no location in this world has a boundary, so the Disputed Zone currently looks like a village; and membership must be COMPUTED, never read from parentId"* | the zone is evaluated as a FIELD rather than drawn as a polygon — her ellipse rule per pixel, tinting the ground it covers — and membership is computed from the same rule and shown in the readout | **3 gates** in `tests/smoke.mjs` | ⛔ THE FICTION IS THE FORMULA AND IT IS HERS: 'the band of broken country where harmonic and radiant power fields interfere' is an ELLIPSE about the two powers, d_a + d_b ≤ 1.35 × separation. ⚠️ HER OWN CORRECTION IS GATED, because it is the kind that comes back: 'ELLIPSE, NOT EQUIDISTANCE — my first formula tested only whether the two fields were comparably distant, and that is NOT betweenness.' Reproduced here — the Great Coliseum sits 16.5° and 18.1° from the two powers, an asymmetry of 1.59° that her first test admits and the ellipse rejects. ✅ DRAWN AS A FIELD, NOT AN OUTLINE, which is what her acceptance actually asks for: 'the zone reads as a band with NO CLEAN EDGE — the fiction says shimmer-vortices wander.' Since the globe already paints per pixel, the zone tints the ground it covers and fades out through its own field — fifteen intermediate values across a transect, and no boundary anywhere to point at. An outline would have asserted a precision the world denies. ⚠️ HER MEASUREMENT HAS MOVED AND I AM REPORTING IT RATHER THAN QUOTING HER: she wrote 'only 1 of the Fringe's 8 children is actually in the band', and I measure 5 of 8. Two of those eight are places MY OWN SNG-396 promotion created, so it is not the set she counted, and SNG-407 then moved locations onto better ground. ⛔ The constraint is untouched by that — the graph and the band are still different sets, which is the whole point — but the number in her spec is stale and the gate asserts the PRINCIPLE rather than the count. ⚠️ AND THE RATCHET CAUGHT MEMBERSHIP SHIPPING UNSEEN: areaMembers computed correctly and reached no player. It names the band in the hover readout now, which is the honest use — the graph claims the Fringe has eight children and the geometry disagrees, so a player hovering a place should be told what the GROUND says rather than what the parent link claims. |
| `SNG-409 §3` | *"(Aevi) the three networks must be visibly independent — precursors laid the lines, someone else built the gates, and people walk neither; the map is the only place a player can see it"* | roads DERIVED from the connection graph (no payload, cannot desync); her shipped precursor network drawn as great-circle arcs at a radius INSIDE the sphere; the buried lines gated behind the `old_roads` craft | **4 gates** in `tests/smoke.mjs` | ⛔ THE ONE ITEM THAT GENUINELY NEEDED AUTHORING, AND SHE SHIPPED IT MID-TURN. I reported that roads were derivable but the precursor lines had no data in our asset; SNG-410 landed 29 nodes and 30 spans — and REGENERATED FROM CURRENT CANON rather than shipped from her sandbox, because her prototype's 49 spans predated SNG-407 moving eleven locations. That is the same lesson the placename signatures taught, applied before anyone had to find it again. ⚠️ ROADS ARE DERIVED, NOT AUTHORED: a road is a `connections` edge between two placed locations, so it costs no payload and cannot fall out of sync with the graph a player actually walks. ⛔ HER RENDERING NOTE IS A FACT ABOUT THE WORLD, NOT A STYLE PREFERENCE — 'they run under the ground, not on it' — so `project` gained a radius multiplier and the spans draw at 0.985, which makes the limb occlude them sooner than the surface above them. ⛔ AND THE CRAFT IS THE GATE: `old_roads` is 'sense, follow, and safely approach Precursor traces', so a character without it sees roads and gates and NO lines. That is the fiction rather than a rendering choice, and it is what makes `wake_the_line` mean anything — you only rouse a road nobody has been using. ✅ THE INDEPENDENCE IS RE-MEASURED IN THE GATE RATHER THAN QUOTED FROM HER, because she caught her own first null as biased: a network BUILT FROM locations guarantees locations sit near it, which made waygates look anti-correlated. The honest question is whether the GATES sit closer to the lines than places in general, and they do not. |
| `SNG-409 §1` | *"(Aevi) the map does not resolve as you zoom — type, nanite and biome are baked at 480×240, about ten cells across the screen at a 5° view; it is a picture that gets bigger, not a world that resolves"* | terrain already resolved through the generator (SNG-402/405); nanite and density resolve by EVALUATION — the asset ships the region vote's inputs (118 voters, 27 regions, 43 sources, ~7KB) and the client runs the same closed form the pipeline ran | **4 gates** in `tests/smoke.mjs` | ⛔ TERRAIN NEEDED A GENERATOR BECAUSE IT IS A NOISE FIELD. NANITE AND DENSITY DID NOT, AND SEEING THAT IS THE WHOLE SAVING. They are a WEIGHTED VOTE over region seeds — w = 1/((d²+6)^1.6) — which is a closed form evaluable anywhere, so shipping a finer bake would have been paying in megabytes for something expressible in seven kilobytes of inputs. ✅ AND THAT IS ALSO HOW HER LOAD-BEARING CONSTRAINT IS SATISFIED BY CONSTRUCTION RATHER THAN BY TOLERANCE: 'whatever produces the detail must agree with the baked layers, or the base and the detail draw different worlds — I hit that as a visible seam and measured it at 2.44% disagreement.' A client evaluating the SAME expression over the SAME numbers cannot disagree; there is no seam to measure rather than a small one to accept. Measured anyway, because 'cannot disagree' is a claim about code and code changes: nanite 207 of 207 exact, density mean error 0.0030 against the bake's own 6-bit step of 0.0159 — agreement finer than the baked layer can express. ⚠️ HER RADIANS CONVERSION IS KEPT VERBATIM, 57.3 rather than 180/π, because reproducing a bake means reproducing its arithmetic and not improving it — a 'better' constant here would manufacture exactly the disagreement the constraint forbids. ⛔ AND IT ACTUALLY RESOLVES: across 4° through the strongest authored source the bake can express TWO distinct densities and the evaluation expresses 262 — 131× the tonal resolution over identical ground. ⚠️ The 'whose ground' layer sharpens with it, since it is handed the resolved density and still asks the ENGINE's own band arithmetic (SNG-390) rather than a copy of it. |
| `SNG-409 §4` | *"(Aevi, and Erik twice) a pole must never read as a town — location_kinds.json is authored for all 135 and has no reader; Erik: 'a cool magic gate icon for the gates, town icons for towns, a small castle for a stronghold, a city, a bridge, a tower, a cave'"* | engine/mapicons.mjs — 34 authored kinds mapped onto 24 canvas-drawn glyphs, kind stamped into the terrain asset, glyphs drawn below a 70° span and dots above it | **6 gates** in `tests/smoke.mjs` | ⛔ SHE OFFERED TO COLLAPSE THE 34-KIND VOCABULARY IF IT WAS TOO FINE TO DRAW, AND IT SHOULD NOT BE COLLAPSED. The vocabulary is good content and it feeds narration as well as the map; what was actually needed was a MAPPING — 34 authored kinds onto 24 drawable glyphs, written down in one table where it can be argued with. Collapsing the source would have thrown away distinctions the prose still wants: an eyrie and a skyhold both draw as a tower and are still different places to be told about. ⚠️ So the answer to 'should Aevi author more' is NO for this item — her content was already sufficient and the gap was entirely on my side. ⛔ THE PRECEDENCE IS NOT ALPHABETICAL AND IT MATTERS: pole outranks everything, because her warning is that 'an icon that says settlement would LIE about the most dangerous places in the world' — so the twelve poles draw as a radiant with a hollow centre, no roof and no ground line, reading as a force rather than a place. A waygate outranks the tier it was cut into, because stepping through it is the fact that changes a player's route. ⚠️ AND THE MAPPING IS EXHAUSTIVE BY GATE rather than defaulted: an unmapped kind FAILS instead of falling through to a dot, since a silent default is exactly how a pole ends up looking like a village. ✅ HER ACCEPTANCE TEST IS MEASURED ON PIXELS, NOT ASSERTED: 'done when a waygate, a village, an underplace and a pole are distinguishable at a glance' — each is rasterised to a 22×22 grid through a minimal context stand-in and the most-similar pair must overlap under 45%. A second gate requires every glyph to put ink down at all, because a case that silently draws nothing is the unmapped-kind failure one layer along. ⚠️ Glyphs arrive below a 70° span and dots above it: a hundred and thirty-five little buildings at hemisphere scale is a texture, not information. |
| `SNG-409 §2/§6` | *"(Aevi, rev 2 — objectives not methods) the Crossing must render correctly at latitude −90 where a full 360° of longitude spans zero distance; and canon MOVED, so the rebuild must follow rather than preserve"* | the detail patch is parameterised in a TANGENT FRAME instead of a lat/lon window, which has no pole and no special case; the seed gate that asserted positions define the land is replaced by a drift census, because Erik ruled the land is ground truth | **3 gates** in `tests/smoke.mjs` | ⛔ SHE PREDICTED BOTH POLE FAILURES FROM HER PROTOTYPE AND BOTH WERE LIVE IN MY CODE. A lat/lon window divides its half-width by cos(lat), which at latitude −90 is a division by zero; clamping the cosine and capping the span is exactly her 'wedge of bare globe'. MEASURED BEFORE REWRITING: at a 4° view centred on the Crossing only 12.5% of the visible ground had any detail — the other 87.5% fell back to the 480×240 bake, at the one place every player looks first. ⚠️ Her second predicted failure, the radial starburst, is the same cause from the other side: equirectangular rows collapse to nothing at a pole and smear what they carry. ✅ A TANGENT FRAME REMOVES THE CASE RATHER THAN HANDLING IT: sample (east, north) offsets in degrees of ARC and rotate them onto the sphere, with the basis built from a helper axis chosen non-parallel to the centre — one comparison, and the degeneracy is gone AT the pole rather than merely near it. It also retires the cos(lat) aspect correction the old buffer needed and got wrong. Coverage 12.5% → 100%; her own acceptance test, run in-suite as she specified it, gives an angular/radial ratio of 0.62 against her 1.5 threshold. ⛔ AND §6 TURNED OVER A GATE OF MINE THAT HAD BECOME WRONG: verifySeeds asserted genparams.pts EQUALS the canon worldPos derivation — i.e. that positions define the land. SNG-407 moved eleven locations onto real coast and Erik ruled the land is ground truth, so keeping that equality would have INVERTED his ruling: syncing pts to the moved positions reshapes the very coast those towns were snapped onto, and Aevi measured the same mechanism from the other side ('the pts sigma making continent wherever locations cluster'). pts is frozen authored input now, drift is a printed census rather than a failure, and the build was already correct underneath — land from pts, votes and medoids from current worldPos. The census reproduces her eleven exactly, wellspring at 4.8° against her authored 4.81°. ⚠️ AND THE MOVE STRANDED FOUR ROOMS: promoted sites copied their parent's coordinates at promotion time and stayed behind when the parent left, which the SNG-398 distance gate caught as two sites beyond a day's walk of their own building. An inherited position IS a cached position, which is her §6 in miniature; re-derived, and the invariant is gated so the next move heals by rebuild instead of by someone noticing. ⚠️ One census entry read as a bug and was not: the Unlit Deep came up standing on water, and it carries depth −5, kind `underplace`, and a waterauth line saying "'past the harbor' — sea, and it is a cavern". The rule is about the SURFACE — a place at or above ground must stand on ground — and encoding that beats listing the name, because the next cavern gets it free. |
| `SNG-404` | *"(Aevi) the local detailing engine — precedence order gradient > prose > tradition > nothing, with the relief threshold TUNED against my eight authored layouts rather than taken from me"* | engine/localdetail.mjs — the three gradients measured from the world the same way she measured them, a placement rule keyed on what a SITE needs, and a refusal branch that emits nothing rather than invent | **10 gates** in `tests/smoke.mjs` | ⛔ SHE ASKED FOR A DIAL TO BE TUNED AND THE TUNING FOUND THE MODEL WRONG, WHICH IS THE BETTER ANSWER. §2 proposes one cut on relief — provisionally 0.05 — above which a gradient is usable. Measured against her own eight: greyhearth USED the uphill bearing at relief 0.236 ('UPHILL, on the measured bearing — drainage') and the Figure Works did NOT at 0.268 ('no usable gradient at all — the TRADITION carried it'). The unused case has the HIGHER relief, so no threshold can reproduce her column; and her provisional 0.05 would have disqualified millbrook (0.041) and echo_river_crossing (0.022), both of which she placed on the measured uphill herself. ⚠️ WHAT THE CORPUS ACTUALLY SHOWS: the gradient is chosen by WHAT THE SITE IS, not by which gradient is strongest. A burying ground goes uphill because it needs DRAINAGE; a dock goes riverward because it needs WATER; a gate sits on a road because a road is what it opens onto. The Figure Works ignored a perfectly good slope because a working hall, a proving yard and a containment ring need no slope. So relief keeps a narrower job — whether uphill EXISTS as an answer at all — and on this module's scale the corpus offers exactly ONE negative (greywater 0.012) against a lowest positive of 0.022. The cut is REPORTED at 0.018, not ratified: it rests on a single negative example and the number is Erik's and Aevi's. ⚠️ The gate asserts SHAPE, never the value — that whatever the cut is, the flat town stays out and every town she placed on a slope stays in — so a retune cannot break it and 0.05 reds it honestly. ⛔ THE HANDSHAKE IS EXACT WHERE IT MATTERS: all eight river distances reproduce hers to 0.02° and all eight uphill bearings match modulo 360 (she writes 0..360, this writes -180..180 — her 210 is my -150, and comparing numerals rather than directions would have failed on notation). ✅ AND THE CORPUS VALIDATED THE GENERALISATION WITHOUT ME ASSERTING IT: the tradition branch, given only 'a figure has three points' and NO ground signal, reaches 0/120/240 — the bearings she authored for the Figure Works by hand. ⚠️ Her §2 step 2 (the place's own prose) is deliberately NOT built here: she warns 'a BUILDER STEP, NOT A REGEX — a regex over prose finds words, not facts', so the site list arrives from a builder and this module only PLACES what it is given. Building the prose step as pattern-matching would be the water-word audit repeated. ✅ AND SHE REACHED THE SAME FINDING INDEPENDENTLY WHILE I WAS MEASURING: db13ac4d ships `basis` on all 38 sites with the commit line "the relief threshold could not be tuned from bearings because noise-uphill coincides with real bearings." Two people, two methods, one conclusion — and her field is better evidence than my inference, so the gates read it and the engine's vocabulary is now HERS (ten bases with worked examples) rather than the six words I invented; two of hers, `anti-uphill` and `between`, had no branch at all. ⛔ SWITCHING TO HER GROUND TRUTH TURNED MY OWN GATE RED, AND IT DESERVED TO: I had hand-listed the flat town as `["greywater_stilts"]` — the single case that fitted — which encodes a conclusion instead of testing one. Read from her `basis` field, the Service Ways (0.048) and the Figure Works (0.268) also place nothing uphill and both sit well above any cut that admits echo at 0.022. They decline for reasons that are not an absent slope: one is a tunnel network measured in depth, the other lays out on its tradition's figure. So the cut is NECESSARY, NOT SUFFICIENT, and the gate now asserts only what it is for — that it never blocks a placement she made — plus the corrected model itself: a usable slope does NOT imply a slope placement. |
| `SNG-405` | *"(Erik) your coasts are blocky again, my mouse drags the opposite direction again, certain zoom levels glitch, after a certain zoom the detail drops completely — and it would be nice to show the topo going underwater"* | the patch declines outside its window instead of clamping; the level rounds UP on a quarter-octave ladder so the window always covers the view; drag converts pixels to degrees through the projection instead of a fixed constant; the sea gets the same level-set contours as the land | **9 gates** in `tests/smoke.mjs` | ⛔ THREE OF THE FOUR COMPLAINTS WERE ONE BUG WEARING DIFFERENT CLOTHES, AND IT WAS MINE FROM THE TILE CACHE. Every buffer read was pinned into range with Math.min/Math.max, so a point beyond the patch returned its EDGE sample — which meant the whole area outside the tile was painted with whatever happened to sit on its border, in tile-shaped rectangles. ⚠️ That is worse than falling back to the raster: it is the detail path CONFIDENTLY DRAWING GROUND IT NEVER SAMPLED. It declines now, and the bake answers for anything the patch does not cover. ⛔ THE SECOND HALF WAS THE WINDOW FAILING TO COVER THE VIEW: quantising the span with `round` let the level land BELOW the real span — a 10.7° view got an 8° level and an 11.2° window — so the frame EDGES fell outside the patch and returned a staircase border, which is the zoom band that 'glitched'. The ladder rounds up and runs in quarter-octaves rather than octaves, because doubling steps let the window reach twice the view at the bottom of a step and every wasted degree is resolution taken out of the picture; window/view now sits between 1.40 and 1.67 at every zoom. ⛔ AND 'DETAIL DROPS COMPLETELY' WAS THE TILE-VS-RESOLUTION TRADE I HAD SILENTLY DECIDED IN THE WRONG DIRECTION: a 16° tile padded to 32° at the affordable ~150² is 0.21° a sample — THIRTY screen pixels at a 5° view. The arithmetic is unforgiving: a frame budget buys ~22,000 generator calls, so the window has to be about the size of the VIEW. Windows are view-sized now and only the CACHE KEY is snapped, which keeps the caching Erik asked for without paying for it in blur — measured 6–10 screen pixels per sample at every zoom from 40° down to 0.8°, where before it collapsed to 30. ⛔ THE DRAG WAS NOT A SIGN ERROR AND THE SIGN HAD ALREADY BEEN FIXED CORRECTLY: it was a FIXED 0.35° per pixel, which is only right at one zoom and one latitude. At r≈1900 it moved the world twelve times too fast, so the ground flew out from under the cursor and read as inverted. The projection gives the exact conversion — ∂x/∂yaw = r·cos(lat) near the view centre — so a pixel is (dx / (r·cos(lat))) radians, and latitude matters as much as zoom: near the Crossing cos(lat) is small, which is exactly where the constant felt worst. Measured after: drag right 60px, ground moves right 52px. ⚠️ AND MY OWN MEASUREMENT NEARLY MISREPORTED THE FIX — a coastline detector scanning for the first sea→land transition catches the near-horizontal DISC EDGE at the top and bottom of the globe and reports 33-pixel runs; restricted to the interior the same frame reads 12 max, mean 1.44. The instrument was wrong, not the picture, and it is worth writing down because I nearly shipped 'still blocky' as a finding. ⚠️ AND THE REGION IS A ZOOM LEVEL NOW, NOT A SCREEN: the card grid existed because the globe could not resolve a region, which stopped being true when the generator started drawing regional detail. A click flies the camera and frames the place — 26° for a region seat, 8° for anywhere else — with yaw taking the short way round so a click across the meridian does not spin the long way. The old drill-down is moved to double-click and the breadcrumb rather than deleted, because a list is still the fastest way to find a place by NAME. ⛔ SUPERSEDED IN BOTH HALVES BY SNG-677 W1 (2026-10-06), AND THE SECOND HALF WAS A REAL DEAD END: `flyTo` never checked `floorRadius` the way `zoomBy` did, so the 8° place frame flew straight THROUGH the world tier's floor and painted the raster past its own resolution — ✅ Aevi: *"the globe is the world raster scaled up into visible blocks, with two white dots and no labels"*. The 8° frame is gone, a place click ENTERS its region with the place selected, and the double-click is gone too: ✅ *"the first click starts a flight and the second lands on a moved pin. A phone has no double-click at all."* Its job moved to the second single click on an already-framed region. ⛑ AND THE TWO GATES THAT DESCRIBED IT WERE SOURCE-TEXT PINS that failed for the wrong reason — `indexOf("cv.ondblclick")` returned -1 once the handler went, so both slices ran to EOF. The rule moved into `globeClickAction` and the four gates above drive it with no canvas, which is Erik's harness rule applied to navigation. |
| `SNG-403` | *"(Erik) the topo lines are scrambled now — the zoom is great, but can't you have 3 levels of detail that all get cached instead of generated? And I'd like actual icons for the various types of things on the map, including where every Player is"* | contours read a bilinear elevation field instead of the nearest cell, with the interval doubling as the view narrows; three snapped LOD tiers in an LRU cache instead of one window rebuilt on every movement; markers drawn by canon tier/role, and every other character on this browser shown where they stand | **4 gates** in `tests/smoke.mjs` | ⛔ THE SCRAMBLE WAS A CATEGORY ERROR, NOT A GLITCH: A CONTOUR IS A LEVEL SET AND I WAS TAKING IT OF A STAIRCASE. `elevOf` returns the nearest 0.5° cell — about fourteen screen pixels at regional zoom — and the topographic layer lights a contour wherever tone lands within 0.055 of a band edge. Testing a thin band against a quantised field lights WHOLE RECTANGULAR CELLS, which is exactly the grid of blobs in Erik's screenshot; SNG-402's rounding of the fine elevation made it worse. An isoline cannot be drawn from a quantised field at any resolution, so the shading now reads a bilinear field and keeps the integer only for anything that reports a height. Measured on the live canvas: longest horizontal contour run 2px, mean 1.31 — lines, not areas. ⚠️ AND THE FIX EXPOSED THAT THE LAYER WAS NEARLY MUTE ANYWAY: twelve bands across the world's whole 126-unit range is ~10 units a band, so a regional view crossed TWO of them — 284 contour pixels in a full frame. The interval doubles as the view narrows (powers of two only, so lines APPEAR between levels rather than sliding across the ground — a contour that drifts as you zoom is reporting the camera, not the land): 4,928 contour pixels at the same zoom, still 2px thin. ⛔ THE CACHE ANSWER IS YES AND THE REASON IS SHARPER THAN 'IT HELPS': the old key was the EXACT window, so any movement at all — one wheel notch, a few pixels of drag — minted a new key and rebuilt from scratch. Nothing was ever reused. Windows snap to a tile grid at three fixed tiers now (48°/16°/5° of ground, each ~3× the next) with one tile of padding and a 12-entry LRU, so panning inside a tile is free and returning to a tier is free. ⚠️ Tiles snap in GROUND units, not degrees — the same meridian-convergence correction the buffer aspect needed one level down, or tiles near the Crossing would be slivers. ⛔ AND MAKING MARKERS READABLE FOUND A REAL DELETION: the asset's location list was built from the terrain SEED list, and SNG-402 had correctly excluded position-INHERITING places from seeding so a room could not cast a second biome vote — which silently dropped all fourteen play-authored sites off the map. The map's list is not the terrain's list; it now covers every placed location, 118 → 135. Kind comes from the canon tier/role the pipeline stamps, never inferred, and a gate outranks its tier because what you do there is step through it. |
| `SNG-402` | *"(Erik) Aevi's world HTML has more capability than what you've built so far — one thing is that the zoom would render more detail"* | the globe stops sampling only the 480×240 bake: past a 60° span it evaluates the SAME generator that baked it, windowed to the visible patch, per pixel; the asset's traced rivers/lakes/marshes draw as vectors below a 46° span; the zoom ceiling moves from 1.6× to 12× because the resolution floor is gone | **15 gates** in `tests/smoke.mjs` | ⛔ BOTH CAPABILITIES WERE ALREADY IN THE REPO WITH NO READER, WHICH IS THIS SESSION'S RECURRING CLASS ARRIVING AS A WHOLE FEATURE. scripts/world/terrain.mjs has carried a view-culled generator since SNG-391 — its own header says 'only the parameters that can affect the current window are considered, which is what makes a regional zoom affordable' — and the globe never called it. The asset has carried 113 traced rivers, 17 lakes and 38 marshes since the same ticket, re-anchored by polar signature across SNG-393/394 through two collision censuses, and `grep hydrology engine/worldglobe.js app.js` returned ZERO. Erik found both by opening Aevi's prototype and noticing it could do things the shipped game could not. ⚠️ MEASURED, NOT ASSUMED: one raster cell is ~11 screen pixels at the OLD zoom ceiling — the staircase coastlines in his screenshot — and the generator resolves 0.02° apart as different ground, 37× finer than a cell. Driven live in the browser: 1035 of 1036 sampled pixels at a 13° span match the generator rendering and ZERO match the raster. ⛔ THE SEAM IS THE REAL ENGINEERING RISK AND IT ALREADY HAPPENED ONCE — rebuild.py's header lists 'the base globe and the detail patch drawing different worlds (a visible seam)' among the regressions that forced the pipeline to exist. Two gates hold it shut, and the second one FAILED FIRST and was right to: the shipped DEM is HYDROLOGICALLY ADJUSTED (authored digs, three smoothing passes, pit fill) while the generator returns the surface before any of that — median difference 1, p99 28, max 90 of a 126-unit range, worst exactly where water was dug, which is where a reader looks. So the generator does not REPLACE elevation, it adds only the variation WITHIN a cell: at a cell centre the correction is zero by construction and the seam cannot open, between centres 55.7% of land carries real sub-cell relief up to 54.9 units. ⚠️ AND THE FIRST FORM OF THAT ADDITION WAS SILENTLY ZERO — I differenced two ALREADY-ROUNDED elevations, so sub-unit relief quantised away and the feature would have shipped as an expensive no-op; the 'must add something' half of the gate caught it, and the delta is taken in continuous space now, rounded once at the end. ⛔ THEN I SHIPPED IT AND ERIK SAID "zooming seems to crash it" — AND IT WAS NOT A CRASH, WHICH IS WORSE. The first form called the generator once per screen pixel plus four more for the hillshade gradient: 378,000 pixels × 5 × 6µs = ELEVEN SECONDS of blocked main thread per repaint, measured. ⚠️ MY OWN VERIFICATION HAD MISSED IT IN THE MOST INSTRUCTIVE WAY: I waited 2500ms, screenshotted, and read a HALF-PAINTED canvas as success — the painted half was genuinely correct, which is exactly why it convinced me. A timing bug looks like a passing test if you only check what rendered. The fix is the shape Aevi's prototype already had and I had read without understanding: sample the generator onto a small BUFFER over the visible window, sized from a MEASURED per-call cost against a millisecond budget, then interpolate per pixel — 11.21s → 0.30s, with the gesture itself staying coarse and sharpening 140ms after it settles. ⛔ AND THE FIX CARRIED TWO DEFECTS OF ITS OWN, BOTH FOUND BY LOOKING AGAIN RATHER THAN BY A GATE. First, cold calibration: the first calls run interpreted and timed 37.5µs against a warm 6µs, six times pessimistic, pinning the buffer to its floor — a performance guard that silently disables the feature it guards is worse than none, so the probe warms up first. Second, and this one made the feature actively HARMFUL: the buffer was SQUARE while the window is padded by 1/cos(lat), so near the Crossing it spanned 24° of latitude against SEVENTY-ONE of longitude and sampled 0.98° east-west against the raster's 0.75° — the detail path drew a COARSER world more slowly and nothing said so. The buffer matches the window's ground shape now, and `worthIt` makes a patch that cannot beat the bake DECLINE instead of degrading. ⛔ THE LAST STEP WAS FREE AND MATTERED MOST: the coastline was still a staircase because land/sea came from the NEAREST sample. sign(raw) IS the shoreline — 100.000% against the generator over 20,000 samples — so the interpolated field crosses zero exactly where the coast runs, and reading the crossing gives a shore finer than the samples that drew it. Measured on the live canvas: longest flat run along the boundary 32px (raster) → 14px (square buffer) → 9px, mean 1.89. |
| `SNG-399/399b` | *"(Aevi, from Erik) the authored ent descriptions don't seem to have worked, the portraits get cut off on top, and characters dying don't trigger a scene image — plus a GENERAL gate instead of a third point fix"* | the death path wired (deathImagePrompt preferred the moment the world records the death, seeded separately so the end never overwrites the life); object-position keeps the crown; and a general wiring-audit gate: any authored *ImagePrompt in content with no reader fails the build | **6 gates** in `tests/smoke.mjs` | ⛔ §1 OF SNG-399 WAS ALREADY FIXED AND I MEASURED BEFORE CHANGING ANYTHING. Her diagnosis reads the app.js line — which does say `appearance: known.appearance` — but SNG-367c (2e2b70f8, v1.9.76, the day before her spec) had already routed the authored prompt INTO that field one file upstream: engine/whois.js returns `appearance: fig.imagePrompt \|\| fig.appearance \|\| fig.form`. Driven end-to-end across the roster: 66 of 66 authored prompts reach the generated portrait seed, the Thornmother's included — living bark-woven robes, the closing path, the knitting vines, all present. Her predicted 'red on all 66' gate is GREEN, and it is gated now because nothing was holding it. ⚠️ So Erik's ent portraits have a different cause, most likely art minted before v1.9.76 still cached on his save — named in the reply rather than guessed at further. ⛔ §2 AND 399b WERE BOTH REAL: object-fit cover with no object-position crops from the centre of a portrait, which is the chest — every head lost its crown; and deathImagePrompt had ZERO consumers across 66 figures while the death machinery reached for a state and never for an image. ⛔ THE GENERAL GATE IS THE POINT, AND RED-PROOFING IT CAUGHT IT LYING. Aevi: 'three in one day — the portrait machinery keeps being built one path at a time and the authored prompts keep being left behind.' So: any authored `*ImagePrompt` field in content that no module MENTIONS fails the build. I tore the wiring out to watch it go red and it stayed GREEN — because the comment I had just written above the fix contains the word `deathImagePrompt`. A checker satisfied by the note EXPLAINING a bug is import_integrity's own documented blind spot arriving a third time, in a file that warns about it. Comments stripped; the red is now observed and named. ⚠️ AND TWO OLDER GATES BROKE ON MY EDIT FOR THE WRONG REASON — both pinned the literal argument list of the ensureImage call, so making the seed conditional (life or death) failed a gate about the AESTHETIC riding through promptOpts. Re-aimed at the property each was protecting rather than the spelling of the line that carried it. |
| `SNG-396/398 APPLIED` | *"(Aevi, ratified) apply the retier and empty the distance census in the same commit; promote the 14 with fiction-derived parents, 3 to canon, 1 merge, 1 residue"* | scripts/apply_promotion_SNG-396.mjs — one idempotent script carrying both rulings: 65 retiered to settlement (tier field only), 17 places written from their FULL save records, 14 reciprocal edges opened, the merge recorded as an alias | **3 gates** in `tests/smoke.mjs` | ⛔ SEVENTEEN NEW LOCATIONS SET OFF SEVEN GATES AND EVERY ONE WAS RIGHT. In order: the manifest refused unregistered files; the schema refused my hand-built subset (I rebuilt the shape by hand and dropped spectrum, poleIntensity, encounterFlavor, questSeeds and map — all REQUIRED and all already authored by the generator that made the place, so the extractor now keeps the whole record and promotion is a MOVE, not a re-authoring); the lore gate caught a sentence I put in `loreRefs`, which resolve to FILES, plus generated refs to lore nobody wrote; the reachability gate caught 12 one-way doors, because a save records the edge only from the room's side — a player walked IN; two SNG-397 places arrived with no edges at all; and axisVector is CRASH-required, derived here from the authored spectrum against world_node_atlas.axisOrder — measured to reproduce 106 of 118 shipped vectors byte-for-byte, with the other 12 hand-authored and deliberately different, so it is a default and not a claim. ⛔ THE DEEPEST ONE: A ROOM'S POSITION IS A DUPLICATE, NOT AN OBSERVATION. Every promoted place sits at its parent's exact coordinates, and two derivations silently broke on that. The terrain seed list would have let the Cogitarium vote THREE times at one point, moving terrain nobody authored. The region-spread statistic dragged its own median down until FOUR untouched locations — archive_hollow, kestrels_roost, sunken_choir, the_slow_stair — read as stranded outliers; measured both ways before believing it, four with the duplicates and zero without. The ruler moved, not the places. `worldPosInherited` is written by the promotion so both rules are machine-readable rather than guessed from a prose note. ⚠️ AND A FIXTURE FAILED FOR AN ALPHABETICAL ACCIDENT: the deed-spread test validated that a REGION has 3+ communities, then took its first four LOCATIONS — the same thing only by luck, and the luck ran out when rooms sharing their building's communityId sorted early by filename. It picks one location per distinct community now, so a test about the spread model can no longer fail over file naming. |
| `CCODE-91` | *"(found while working) the blessed re-baseline command silently deletes the reasoning behind the ratchets AND another harness's guard"* | the writer merges instead of rewriting; the reader fails loud on a missing bar instead of skipping the ratchet without a word | **3 gates** in `tests/smoke.mjs` | ⛔ FOUND BY RUNNING THE DOCUMENTED COMMAND AND READING WHAT IT WROTE. `UPDATE_WIRING_BASELINE=1` rebuilt tests/wiring_baseline.json from the counters wiring_audit measures, which deleted four `_`-prefixed notes — the arguments behind the numbers, including why unreadRuleConstants went 11→26 (the scanner got more accurate, not the code worse) and why sourcesWithNoBand must never be closed by renaming a retired key onto a new source — and `modulesMissingFromSpecMap`, a key it does not own. ⚠️ THAT DELETION FAILED NOTHING: scripts/engine_map.mjs guards with `typeof bar === "number"`, so its ratchet SILENTLY CEASED TO EXIST and npm test stayed green with one fewer guard than it had. A writer that truncates plus a reader that fails OPEN is a guard removable by accident, using the blessed command. Both halves fixed and both proved: the merge preserves the notes and the foreign key, and deleting the key by hand now produces a FAIL naming it. ⚠️ Same class as the placename write-back withdrawn for Aevi the same day — a machine overwriting authored content with derived output, invisible because the file still parsed. The gain that started this is locked in too: rawProseCaps 63 → 62. |
| `SNG-398` | *"(Aevi) STOP — tier: site does not mean what the derivation found, and I ratified it. Re-derive with a distance constraint, gate it, and if zero sites survive, say so plainly"* | scripts/rederive_site_tier.mjs stages the re-derivation (site iff walkingDays(site, parent) <= 1, else settlement with the connection kept) to po/staged_content/hierarchy_rederived_SNG-398.json for her review; the distance gate is census-pinned to today's 65 | **2 gates** in `tests/smoke.mjs` | ⛔ ZERO OF 65 SURVIVE THE CUT, and the staging artifact says so in her own words — 'zero is the honest answer': the interior tier was never authored at this granularity; it has to be populated (SNG-396, from the saves), not discovered. The handshake against her table is exact where it matters — the Blocklands 234.3 (hers 234), the Hollowing 226 (hers 226), Millbrook 88.5 (hers 88); my median reads 18.3 to her 17.4, a rounding-population difference worth naming and not chasing. ⚠️ HER §3a DEGREE SIGNAL RIDES AS EVIDENCE, NOT VERDICT — every staged row carries degree and the room-like/neighbour-like reading, so her review sees both the distance and the topology instead of trusting either alone. ⚠️ THE FAILURE CLASS IS THE ONE SHE NAMED HERSELF: a measurement correct about the thing it measured (topology read right), used to support a claim it could not support (rooms). The distance gate is the one line that would have shown it, now permanent, census-pinned so her ratification empties it in the retier commit rather than fighting it. |
| `SNG-396` | *"(Erik, via Aevi) read my saves to find out what places belong where — the site tier already EXISTS, authored by play, never placed. Extractor for my review; a backlog census that reports, never errors; and find the gen-object-object defect"* | scripts/extract_generated_places.mjs merges generated.location + placeMemory across every save into po/staged_content/generated_places.json (17 places, 16 with memory, visit counts, notes, seen-by); the backlog census prints named; gen-object-object was already diagnosed and fixed at SNG-329 — the save record is labelled residue | **3 gates** in `tests/smoke.mjs` | ⛔ 'PLAY IS SUPPOSED TO OUTRUN CONTENT. CONTENT IS NOT SUPPOSED TO FORGET' — so the backlog is a PRINTED census (4 today: the Ashwarden March Road, the Ossian Office, Stillwater's Trouble, the waygate record), and the GATE asserts only that the extractor cannot forget: known backlog present with evidence, the artifact labelled, the Made Gate held. A new generated place joining the backlog is play working as designed and reds nothing; the extractor losing one is content forgetting and reds by name. ⚠️ THE DEFECT SHE ASKED ME TO FIND WAS ALREADY FOUND: gen-object-object is the pre-SNG-329 stringified-object id (engine/state.js header tells the story); what remains in a save is RESIDUE with four visits of real memory attached — the extractor labels it and Aevi decides what the memories attach to. ⚠️ THE MADE GATE IS FLAGGED AS WHAT IT IS: the 27th waygate and the first BUILT rather than found — a world event in a save file. Her §4 owns its canon entry; the census guarantees it cannot slip away meanwhile. |
| `SNG-394b` | *"(Erik) the world locations are the opposite of where the land is — and my mouse drag makes the world go the opposite direction as what I drag"* | one sign in visiblePins (90 - colatitude where the map frame is colatitude - 90) mirrored every pin into the empty northern ocean; the hover readout carried the same flip; the drag sign inverted; default pitch now faces the southern hemisphere where every location lives | **3 gates** in `tests/smoke.mjs` | ⛔ THE BLIND SPOT WAS EXACT: the globe block tested project/unproject as mutual inverses, injection, band arithmetic, lazy loading — and never pushed ONE REAL LOCATION through the pin conversion onto the terrain. Both halves were self-consistent; the FRAME between them was wrong, and only a gate that crosses the frame could see it. Erik saw it in one glance because the screen crosses the frame by construction. ⚠️ THE GATE GOES THROUGH THE VIEWER'S OWN PATH — visiblePins → unproject off the pin's own screen point → sampleAt — not through a re-derivation of the conversion in the test, so the test cannot agree with itself while disagreeing with the screen. Measured: 0 of 118 pins on water in the true frame (even the flooded Sunken Choir reads shore at pack resolution); 76 of 118 in the mirrored frame. The flood IS the red, replayed in-suite forever. ⚠️ ERIK OFFERED A RE-POLE (“I don't mind if the Crossroads gets re-poled to the North pole if that makes things easier”) — declined as data surgery: worldPos is gated canon and the map frame is stamped in the asset note. What he actually wanted — open the map facing the land — is a VIEW default: pitch −52, the southern hemisphere front and centre, no canon touched. ⚠️ the drag sign carried no gate — a DOM handler with no seam; the fix is one character with a comment stating the rule (the surface follows the hand). |
| `SNG-394` | *"(Aevi, outcome of v1.9.95) one gate is MISSING and would be red today — four fen names on two features; seven unresolved are mostly renames; and the Millfen at 24.2° failing a 3° match needs investigating BEFORE I touch the data"* | the uniqueness census (one name per feature, both names reported on collision); the write-back withdrawn from the pipeline per her 89a035ea and the two authored centroids it destroyed restored from 0c040d85; the Millfen answered with a measurement | **3 gates** in `tests/smoke.mjs` | ⛔ THE PROVENANCE DIG SPLIT HER DIAGNOSIS IN HALF: she wrote 'my data carries only 8 distinct fen signatures for 10 names, so the collision was authored in' — true for the Stiltfen + Terrace Fen (byte-identical in her own 0c040d85), FALSE for the Marchfen + Stairfen. Those two were authored DISTINCT, ~10° apart, and the single build that ran with write-back live collapsed both onto polygon 21's centroid — the machine overwrote two authored places with one artifact and made her blame herself. Restored from her authored revision; the resolver is now read-only on canon. ⛔ THE FALLBACK BINARY WAS TRUE FOR A ROTTEN REASON — 'no name leans on the fallback' held only while write-back kept resetting every address to an exact machine copy. Restore the authored truth and it went red the same minute, correctly: Marchfen and Stairfen rebind only through their towns because their wetland complex genuinely broke up. Converted to a census so their two names are a pinned condition and a third name sliding onto the fallback is reported, not absorbed. ⛔ THE MILLFEN ANSWER IS A MEASUREMENT, NOT A GUESS, and it exonerates both suspects she named: not the pool (at the working 720×360 resolution every blob ≥ 20 cells has a polygon within 0.6° — nothing is dropped), not the centroid rule. THE FEATURE DOES NOT EXIST IN THIS WORLD: near her address there are two disjoint wetlands, 7.1° south and 11.2° north, and the mass centroid of their UNION lands 1.35° from her authored address — her 24.2° Millfen was those two fens plus a connecting sprawl this terrain does not produce. ⚠️ MECHANISM TESTED AND REFUTED before blaming her: rebuild.py OVERWRITES ITS OWN B_ELEV INPUT (each rerun re-smooths an already-smoothed DEM — the same mutate-your-own-input offence as the write-back, in her chain), and she reran it eight times while authoring; but driving my port 3→24 passes grows marsh mass 1794→3253 cells and the fen NEVER reconnects — extent saturates at 7.6°. With the RLO/RHI handshake matching to four decimals, the mechanism left standing is her baked B_TYPE/B_ELEV binaries carrying an earlier sandbox world — the §1 desync class she herself documented. ⚠️ ROW SCORES ARE REAL DRIFT NOW: with no write-back resetting them, the asset's placeNames scores measure authored-address-to-feature distance every build, in signature units even when the towns did the choosing. |
| `SNG-393` | *"(Erik, rev 3) can't you just tune polar coordinates for the mouth and head? — and Aevi's measurement backs him: 0.50° signature drift against 5.3° town anchors, 0/12 ambiguous"* | scripts/world/reanchor.mjs — pair-matched polar signatures; the town anchors kept as the bootstrap fallback; write-back shipped here and was WITHDRAWN by SNG-394 — see that entry for what it destroyed | **5 gates** in `tests/smoke.mjs` | ⛔ HER SIGNATURES WERE ADDRESSES INTO HER OWN DECOMPOSITION, AND HER DECOMPOSITION WAS NOT REPRODUCIBLE EVEN IN PRINCIPLE: rebuild.py chains river paths in Python-set iteration order — and Aevi's correction to my mechanism made it WORSE: int sets are not hash-seed-randomised (seeds 0/1/42, byte-identical), it is set LAYOUT, shifting with contents and resize history, so two worlds 0.2% apart reorder with nothing to blame. Her 0.50° drift was measured across two arbitrary decompositions and read as a property of the terrain. The port's tracing is order-free by construction (mouth→source along maximum accumulation, ties to the lower index): the main stem is a property of the flow field, not of who asked first. First live run: 0 of 10 rivers bound — the Echo's 91° of water existed as a 110.8° stem whose head sat on a 2.6° stub in her frame. ⚠️ THE SPEC'S OWN FALLBACK CLAUSE WAS THE BOOTSTRAP: match once through nearHead/nearMouth at her rev-2 measured tolerance (45 — her number, not mine), write the true signature back, and every later build resolves at ≤3° with the towns idle — gated so a name still leaning on the fallback after write-back is a red light. ⛔ THE POOL CAP WAS THE BUG, TWICE: her ten named waters were all inside HER top 24; in the order-free decomposition the Longshore Water ranks below the cap, so its exact written-back address pointed at a river the signature scan was forbidden to see, and it re-bootstrapped forever at score 0. A pool cap is a proxy for the majors, not a matching constraint — the scan searches every river ≥4° and the 3° acceptance discriminates. ⚠️ AND AN EXACT ADDRESS IS NEVER AMBIGUOUS: the 2° margin was measured when runner-ups sat 8–60° away; at the fixed point a score-zero match with a sibling 1.8° off flunked the absolute margin forever. Below the measured median drift (0.50°) the match IS the feature. ⛔ SEVEN NAMES CANNOT BIND AND ARE A CENSUS, NOT A FAILURE — the Choirwater's best town-match is the 110° main stem at 46.3° with margin 0.2°: her stream was absorbed as a tributary. Binding on numbers like that is what the spec forbids in its own words. The seven are Aevi's to re-anchor or rename; a name leaving the census is her fix landing, one joining it is a regression named aloud. ⚠️ DRIFT IS HISTORY, NOT STATE: how far a feature moved is printed to the build log and stored nowhere, because a drift number in the asset is derivable only from pre-build inputs and --check would never be byte-identical again. ✅ ERIK'S SNG-389 RULINGS APPLIED IN THE SAME CHANGE — crowdSlope 0.75→1.6 and wild ±0.34→±0.20, both provenanced — and ZERO gates argued, because two days of shape-not-value discipline meant every band gate asserted relations. Erik turned two dials and the suite held its breath for nobody. |
| `SNG-391` | *"(Aevi, handoff) the prototype works; the PIPELINE does not exist, and that is the whole ticket — a build step cannot forget to rebuild; I can, and did, repeatedly"* | scripts/world/generate_world.mjs: canon in, terrain out, deterministic; seeds derived from worldPos at build time; nine gates in content_ci fed by one regeneration. ⛔ RETIRED AS A BUILD 2026-09-14 (SNG-582) — Erik: 'I don't intend to ever regenerate the world again… so the new normal are authored locations and mods to what we have.' The DETERMINISM gate went with it: under the ruling it can only ever answer no, and fixing it means running the forbidden command. Measured that day, not one part still reproduced — not the layers, not the points, not the seats, not the hydrology. ⛑ What replaces it is the question the ruling makes real: is the FROZEN asset intact, and does it still know every place canon has? It did not — three placed locations (Firstsight, Keelmouth, The Mountain Pass) had no row and therefore no pin on the map, and four more (the Crossing among them) carried a region canon had reassigned. `scripts/world/place_rows.mjs` is the door that moves the place list without touching a layer byte, and the write path now refuses without an explicit override. | **11 gates** in `tests/smoke.mjs` | ⛔ REV 2 (de2a2099) INVERTED THE HEADLINE FINDING AND CONFIRMED THE METHOD: `thr` 1.30→0.85, and Aevi's reply states the world I measured was one she had shipped and then corrected locally WITHOUT re-shipping — her §1 failure mode, inside the handoff about it. My census was exact ABOUT THE WRONG REVISION: the Umbral 'archipelago by design' was a flood drowning an isthmus; at 0.85 all seven reconnect, 104 of 104 land-wanting locations stand on ONE mainland, and the census gate now expects EMPTY — anyone appearing is a regression, and a dead bridge floods it with ~43 names. The moved handshake re-verified: recomputed RLO/RHI 0.0980/2.0010, her rev-2 constants to four decimals. ⚠️ HYDROLOGY LANDED AS PYTHON (rebuild.py, a7692575) AND WAS PORTED TO NODE — §3 steps 4-6: the weighted-vote biome/nanite/density (which explains the ~20% my voronoi lost at region boundaries), authored digs, 3-pass DEM smoothing (the SPEC says four; the CODE says three; the code won and the drift is noted), pit fill, D8 flow, top-1.5% rivers, 30 endorheic lakes, marsh creep, shoreline pushback, Moore tracing with the compactness-12 rejection. Water kind now rides c0 bits 4-5, rebuild.py's own packing. Her nanite table quietly made clear→3; this pipeline keeps clear→0 because the shipped decode already reads it and one vocabulary beats two. ⛔ ONE CANON INPUT IS STILL NOT IN THE REPO: WATERAUTH.json — the authored water list rebuild.py read from Aevi's sandbox — so the authored digs are conditional-and-loud until it ships; the shoreline-pushback list travelled inside rebuild.py itself and ships with the port. The two gates hydrology feeds are live: lake containment (only the Sunken Choir, authored as flooded) and polygon sanity (no slashed outlines). ⛔ THE GENERATOR ARRIVED THIS TIME AND IT IS REAL — 116 lines of terrain synthesis — AND IT COULD NOT BE IMPORTED UNDER ITS OWN NAME: the file is .mjs, so Node loads it as ESM, where `module` is undefined and its CommonJS export guard silently exported NOTHING. The guard hid the failure instead of raising it. Fixed with a real export statement; her code untouched. ⛔ AND THE BAKED ASSET I EXTRACTED YESTERDAY WAS A DIFFERENT WORLD — 46.2% land against the generator's 32.6%. The v2 prototype was a stale snapshot of an older regeneration, which is Aevi's own §1 desync live in my repo: I shipped a raster that nothing could re-derive and called it the world. The pipeline REPLACES it rather than reconciling with it. ✅ THE STRONGEST CONFIRMATION IN THE TICKET IS FOUR DECIMAL PLACES: recomputing RLO/RHI as the 2nd and 98.5th percentiles of land elevation gives 0.0915 and 1.9265 — exactly her spec constants — so the delivered generator is provably the revision that produced them. ⛔ HER SEED LAYER IS CACHE, NOT INPUT: genparams.pts proved to be a byte-exact derivation of canon worldPos, 118 of 118, under map-lat = colatitude − 90 — which puts THE CROSSING AT THE MAP'S SOUTH POLE and explains why her three pole fixes are load-bearing. The pipeline derives seeds from canon and FAILS if the cache disagrees, making seed drift impossible rather than detected. ⚠️ TWO KINDS OF LAYER, LABELLED: type and elevation are EXACT generator output; nanite, density and biome are DERIVED-BY-RULE from authored states — nearest-seed voronoi explains ~80% of her previous hand-built nanite channel, so the rules are an honest reconstruction, stated as such in the asset, and correctable in code once rather than in pixels eight times. ⛔ HER OWN §4 CONNECTIVITY GATE IS RED AGAINST HER OWN DELIVERED WORLD — "every land-wanting location on the mainland" fails for ELEVEN. Measured: they are the Umbral cluster (seven locations on one 1,152-cell island that the umbral carving creates BY DESIGN), the Stark Reach trio, and five waypoint isles; the mainland carries 96.1% of land. The POSITIVE CONTROL settled it: deleting the four bridges maroons 54, keeping them maroons 11 — the bridges join everything meant to be joined and leave the archipelago. The gate now protects the invariant (nobody on a speck, mainland dominant, off-mainland EXACTLY the census), and a dead bridge floods the census with ~43 names. ⚠️ THREE OF HER TEN GATES CANNOT RUN AND ARE NAMED RATHER THAN OMITTED: lake containment and polygon sanity gate hydrology and vectors, which were not delivered — the generator makes type and elevation only — and patch coverage gates the staged-refinement viewer this dependency-free globe does not have. ⚠️ AND MY OWN LABEL WAS WRONG: I had guessed type 3 = "built" from the viewer's tint; the generator says UNEXPLORED. Corrected where I guessed it. |
| `SNG-390` | *"(Erik) Aevi has a 3d world map to integrate — it should take the place of the world map that is just a location card table"* | the terrain extracted as a content asset; a dependency-free orthographic globe replacing the region-card grid; the tier bar, drill-down and arcs panel kept | **12 gates** in `tests/smoke.mjs` | ⛔ THE GENERATOR IS NOT IN THE DELIVERY, AND §1 OF THE SPEC IS THAT THIS EXACT THING MUST NOT HAPPEN: "ship the GENERATOR, not just the raster — a baked terrain file with no reproducible source is an asset nobody can re-derive after the next content change." Measured: the prototype is 809KB, of which 792KB is the baked blob and 16.2KB is all the HTML, CSS and JS together; ten functions, every one a viewer; and searching the code for `noise`, `simplex`, `perlin`, `fbm`, `octave`, `erosion`, `watershed`, `drainage`, `tectonic`, `seed`, `generate` and `derive` returns NOTHING. The only `plate` is the word plateau in a colour table. So §4 items 1-3 are blocked, and item 3 is worse than blocked: a determinism gate IS "regenerate and diff", and there is nothing to regenerate with — gating the shipped bytes would test the asset against ME, not against content drift. Reported rather than papered over; the asset says so in its own `note`. ⚠️ WORLD B ONLY — the prototype carries a second world, `A · the southern cap`, which is the alternative SNG-389 measured canon against. Carrying a design comparison into the game cost 176KB for nothing. ⛔ A RE-IMPLEMENTATION, NOT A PORT, AND ONE LINE DECIDED IT: the prototype loads Three.js from cdnjs, and this app has ZERO external runtime dependencies — index.html fetches nothing off any network. A globe that needs a CDN stops working on a plane, in a tunnel, and the day cdnjs is down; vendoring was ~600KB on top of a 617KB asset. An orthographic globe needs no 3D library, `project`/`unproject` are exact inverses at 1e-12, and the hillshade carries the relief the Lambert material was carrying. ⚠️ AND THE PROTOTYPE'S BALANCE MATH IS NOT COPIED: it hard-codes `BANDS` and a 0.6 crowd floor, which is the `map.x/y` failure class INSIDE THE FILE THAT NAMES IT — the moment Erik picks one of SNG-389's options the map would keep telling the old story. `groundFactorAt` takes the engine's own `bandFactor` and the live `sourceBands` entry, gated both ways. ⚠️ THE GLOBE REPLACES THE CARD GRID, NOT THE NAVIGATION: the tier bar, the region drill-down and the arcs panel all stay, and three SNG-168 gates were RESTATED rather than deleted — they asserted the SVG viewport mechanism because all three tiers were SVG when they were written, and the invariant they protect is that every tier is navigable. ⛔ AND TWO MORE BLIND SPOTS IN MY OWN IMPORT GUARD, BOTH FOUND BY SHIPPING THROUGH IT: it skipped modules app.js did not already import from (which is exactly the first symbol from a NEW module), and it only ever matched `sym(` — a CALL — so `bandFactor` passed as `{ bandFn: bandFactor }` was invisible and would have been a ReferenceError the moment anyone opened the ground layer. Both closed, both proved by removing the import and watching the gate fail. |
| `SNG-395` | *"(Erik) do the milestone effects — the harm-rung drops and the novel-penalty removal I flagged and never built"* | the ⚑ marker becomes a structured `milestoneEffects` map; harm rung wired into incapacitation, company capacity into recruit; the two unbuildable ones carry written reasons | **14 gates** in `tests/smoke.mjs` | ⛔ THE ⚑ MARKER WAS A HUMAN CONVENTION WITH NO READER, and that is the whole finding. The ladder authors 56 milestones and marks SIXTEEN of them ⚑ to mean "this one is mechanical, not flavour" — and nothing in the engine could tell the difference, so a milestone promising a mechanic that did not exist read exactly like one that did. Two of them were exactly that. `milestoneEffects` TRANSCRIBES what each line already says; it invents nothing. ⚠️ AND WHERE THE ENGINE CANNOT HONOUR A PROMISE, IT IS WRITTEN DOWN RATHER THAN DROPPED: an unbuilt promise that is recorded is a decision waiting to be made, one that is deleted is a lie the player already read. Eight are live, eight carry reasons. ⛔ THE NOVEL PENALTY CANNOT BE BUILT AND I DID NOT BUILD IT: wits 4 says the untried-action penalty is halved and wits 10 that it no longer applies — and MEASURED, THERE IS NO UNTRIED-ACTION PENALTY ANYWHERE IN THE ENGINE. The milestone promises relief from a burden the player has never carried, and building the burden so the relief has something to remove would make the game worse to satisfy a line of prose. Whether experimentation should cost anything is Erik's design call. ⚠️ THE HARM RUNG SOFTENS BUT NEVER INTO A RESCUE BY NOBODY: the outcomes ARE the rungs (revived ← spared ← left_for_dead ← slain, an order that was authored in a COMMENT and is now a constant), and `revived` is already zeroed when no companion can reach you, so dropping into it would narrate a rescue by someone who is not there. Alone, the softening stops at `spared`. Measured against an assassin: 10% slain at agility 3, ZERO at 7, and at 14 no `left_for_dead` either — "what kills others wounds you", exactly as authored. ⛔ AND THE COMPANY CAP WAS NEARLY BUILT ON THE WRONG DOOR. I put it in `applyPartyOps` first; measured, `recruit()` has exactly ONE caller (a button) and the GM's `join` op writes `pendingCompanyOffers` WHICH NOTHING READS — so the GM has never been able to add anyone to a party, and a cap there would have guarded a door nobody travels. Moved into `recruit`, which the file's own comment predicted: "the fallback lives here, not at the call site, because there are now two callers." It refuses a new join and NEVER ejects, because removing someone a player has travelled with to satisfy a rule introduced afterwards is the cruellest reading of a cap; a rejoin is not a new place. ⚠️ AND MY OWN IMPORT GUARD HAD A BLIND SPOT THAT HID A LIVE REFERENCEERROR. `companyPlaces` shipped called-in-app.js and imported nowhere, and `import_integrity` reported all clear — because it SKIPPED any module app.js did not already import from, which is precisely the case of the FIRST symbol taken from a new module. The skip is gone; the guard now catches it, proved by removing the import and watching it fail. |
| `SNG-387` | *"(Erik, via Aevi) it needs to be demoted not deleted — `map.x/y` is a render layout, and worldPos is the sole positioning authority"* | a schema note, a gate that the renderer is its only reader, and a stranded-location gate that measures outliers WITHIN their own region | **2 gates** in `tests/smoke.mjs` | ⚠️ AEVI REVERSED HER OWN CALL AND THE MEASUREMENT IS WHY: she had told me to retire `map.x/y` on a single comparison against travel time, then measured properly — the schematic predicts the substrate field BETTER than the projection does, correlation 0.228 against 0.130. Reproduced here at 0.206 against 0.174 (I used true geodesic where she used azimuthal, hence the gap; the DIRECTION, which is the load-bearing part, holds). So the layout is demoted rather than deleted: it stays the base for the SNG-386 field wash and is barred from meaning anything about position. ⛔ THE COHERENCE GATE SHE SPECIFIED COULD NOT DISCRIMINATE, and building it is how I found out. She asked for map-space nearest-neighbour rank order to agree with geodesic rank order; measured, mean overlap is 0.257 with TWENTY locations at zero — because the schematic is a schematic, so that gate fires on everything and would be muted within a day. ⚠️ AND THE OBVIOUS SECOND FORM FIRES ON EXACTLY THE CASE SHE WARNED ABOUT: ranked by absolute distance to its own region, the ten worst are ALL `the_foothills`, the waypoint ring that spans every longitude BY DESIGN. ✅ What discriminates is being an OUTLIER WITHIN YOUR OWN REGION — median distance to peers over the region's own median — which is scale-free, so a spread ring is judged against its own spread. Today: median 1.00, 90th percentile 1.57, max 2.37; the Hollowing, the case that prompted the whole ticket, sits at 1.27 now the split has landed. The ceiling is 3x, proved by planting a location on the far side of the world and watching it report 3.6x. ⛔ AND §1b IS DECLINED ON EVIDENCE, WHICH IS THE ONE PLACE I AM CONTRADICTING THE SPEC: she asked me to weight the field wash by geodesic distance rather than screen distance, on the grounds that screen weighting "quietly reintroduces a claim about the projection". Measured against the known-true values, screen-space weighting reconstructs the field with mean error 0.111 and geodesic weighting with 0.153 — so the correction would make the picture measurably LESS accurate, for the same reason her own §1a measurement gives: the schematic is organised around the field's structure and true geodesic proximity is not. The epistemic worry is real and is answered where it belongs — the on-screen caption already says the wash is interpolation and not a claim about reach. |
| `SNG-386` | *"(Erik) can it show colors with density that represents the power source? so the density of the color becomes more transparent the further from the source?"* | the field is EVALUATED on the ground at every painted point (worldField().strengthAt, SNG-675), one colour and one toggle per source kind; the diagram's per-place blobs (fieldBlobs) and their two exclusive toggles retired with it at CCODE-647 | **3 gates** in `tests/smoke.mjs` | ⛔ THE SPEC'S OWN METHOD WOULD HAVE DRAWN A BEAUTIFUL LIE, AND MEASURING FIRST IS THE ONLY REASON IT DID NOT SHIP. SNG-383 §5 said to draw each SOURCE as a radial gradient at its authored `radius`, full opacity at the centre and zero at `radius × 2.5`. But a source's `radiusWorld` — radians on the sphere, the number the mechanics actually use — and its `radius` — legacy map units — select COMPLETELY DIFFERENT neighbourhoods: by angle a typical source reaches ONE location, by map radius EIGHT TO TWENTY, and only 1 of 43 sources agreed between them. `map.x/y` is an authored 2D layout, NOT a projection of `worldPos`, so a circle sized in sphere-radians drawn in map units asserts something false about where power reaches — and it would have looked convincing, which is what makes that class expensive. ⚠️ SO THE FIELD IS DRAWN FROM THE RESOLVED VALUES, WHICH ARE EXACT: every location already carries the true field value AT ITS OWN POINT, each paints a soft falloff, and they sum. That is an interpolation between known-true points rather than a claim about radii — the values are the mechanic, the smoothing is presentation, and the caption on screen says so, because a picture that does not distinguish them is a claim nobody agreed to. ⚠️ AND IT ONLY WORKS BECAUSE THE LAYOUT IS SPATIALLY COHERENT WITH THE FIELD, CHECKED RATHER THAN ASSUMED: mean \|density difference\| climbs monotonically with map distance (0.199 within 40 units, 0.269 at 80-140, 0.367 beyond 400). Had the layout been unrelated, the interpolation would have rendered noise and the honest answer would have been that the map cannot show this until the two geographies are reconciled. ⚠️ THE FALLOFF RADIUS IS DERIVED FROM THE LAYOUT (median nearest-neighbour spacing × 1.9) rather than hand-picked, because a radius tuned to look right on this map is wrong on the next one. ⛔ TWO FIELDS, TWO COLOURS, AND THE TOGGLES ARE EXCLUSIVE — Erik ruled the merge out in the ask itself, and stacking gold over green blends two geographies into a third colour that is true of neither. The Heartroot is the case that proves it: alpha under 0.05 on the lattice field, over 0.3 on the nanite one, at the same point on the map. ✅ RETIRED WITH THE DIAGRAM (CCODE-647, SNG-678): the ground evaluates the field at every painted point, so the interpolation this row defended is no longer drawn anywhere; the ruling — two fields, two colours, never an average — lives on as one colour and one toggle per source kind. |
| `SNG-385` | *"(Aevi, SNG-383 §6 item 2) the naniteField resolver + band semantics — highest value; the map cannot show why"* | naniteAt resolves the authored per-region field; fieldOfSource declares which axis a source answers to; the card and the banner read both fields separately | **9 gates** in `tests/smoke.mjs` | ⛔ AEVI FLAGGED HER OWN GAP AND WAS RIGHT TO: "NO CONSUMER YET. Authored ahead of a reader DELIBERATELY — `substrateDensity` has a resolver and this does not. Until then this is documentation, and I am saying so rather than letting it look wired." 26 regions of authored geography, no reader. ⚠️ A SECOND GEOGRAPHY, NOT A SECOND OPINION ABOUT THE FIRST — Erik: ground nanite in "what the PRE-TRANSITION HUMANS WERE DOING THERE", and "a Precursor vault and a wild bloom must not render the same." The Heartroot proves it: lattice 0.02, dead-thin, over nanite `wild` 0.75. A banner showing only the first says "dead ground" about a place that is blooming, so the nanite field is its own chip and is never averaged into the ground word. ⚠️ RESOLVED PER REGION, NOT AS POINT SOURCES: `substrateSource` is 43 pools and sinks with radii on the sphere, this is 26 regional values, and inventing radii for it would be designing a geography she deliberately shaped otherwise. A per-location override is honoured, the same courtesy `locationDensity` pays `substrateDensity`. ⛔ I DECLARED THE AXIS AND REFUSED THE BAND, and the line between them is the point: `field: "nanite"` states WHICH geography the source answers to, which is Aevi's ruling quoted verbatim; the BAND is a number, her note pins only its shape ("a nanite craft at clear 0.05 should be starved the way a precursor craft is starved at density 0.05"), and the centre and width are Erik's dial. Until it is authored the card names the country — "in wild nanite country" — rather than claiming the field does not touch the craft, because UNSCORED IS NOT UNAFFECTED: the second is a claim about the world, the first is a statement about what we know. A gate holds the band at null so nobody quietly invents one. ⛔ ERIK RATIFIED THE MIRROR ON 2026-08-09 — "the nanite precursor mirror seems to make sense" — so the band is now {0.90, 0.20}, precursor's curve on the NANITE axis. ⚠️ MIRRORING IS NOT MERGING, and the Heartroot is the proof: lattice 0.02, nanite `wild` 0.75, so at ONE spot on the map a precursor craft is dead and a nanite craft is at full strength. Same curve, different world. ⚠️ AND I FIRST READ AEVI'S OWN TEST AS FAILING, WHICH WAS MY ERROR NOT HERS: she wrote "a nanite craft at `clear 0.05` should be starved the way a precursor craft is starved at density 0.05", and my comparison used a COGITANT precursor school — which bottoms at 70% because cogitant roots in `body` and body carries the §4 never-starved floor. Against a FLOORLESS precursor craft (ashwarden roots in metaphysical) the two curves agree exactly: 5%/5%, 53%/53%, 100%/100%. That equivalence is now gated as a RELATION between the two axes rather than as four numbers, so Erik can turn either dial without the gate arguing. ⚠️ THREE OF MY OWN GATES WENT RED ON THE RATIFICATION AND EACH WAS RIGHT TO: one asserted the band was null, one asserted a nanite craft was unscored, and SNG-380's used nanite as its live example of band-null-plus-no-floor — a pair no authored source exhibits any more. The first two now assert the shape Erik ratified rather than the state that preceded it; the third tests the READER's capability against a synthetic source, because a content example can disappear and the capability must not. ⚠️ AND THREE OF THE SPEC'S NUMBERS DO NOT REPRODUCE, reported rather than built to: "half the sources read 100% everywhere" is 16 of 75 schools, and 13 of those are `body`, whose null band is DELIBERATE (it carries the §4 floor) — only ONE school and 3 crafts are nanite, so this ticket fixes far less than its framing implies and is still right to do; "the 26 locations pinned at 1.00" is 10; and §1's "45 connect only within their own region" is 47, which looks like a transposition with the 47 satellites in the same sentence. |
| `SNG-384` | *"(Erik) I'm working on the world map of the power sources with Aevi — proceed with what you have to do"* | a validator for `substrateSource` while it is being authored: shape, sign, radius agreement, and a per-source locality ceiling | **8 gates** in `tests/smoke.mjs` | ⚠️ BUILT FOR WORK IN FLIGHT: Erik and Aevi are laying out the power-source map now, and the field went from 26 sources to 44 in a day. Every constant here is DERIVED FROM THEIR CONTENT rather than chosen — the `radiusWorld / radius` ratio is exactly 0.0006 across all 43 existing sources, so that is what is checked. Their authoring is clean: 0 sign inversions, 0 missing worldPos, 0 missing reasons. ⛔ THE FIRST VERSION OF THE FLAT-FIELD GUARD COULD NOT FIRE, AND I ONLY FOUND OUT BY TRYING TO MAKE IT FIRE. It measured the standard deviation of resolved DENSITY — but density is dominated by the region baseline and a source is a perturbation on top, so inflating every radius TWENTYFOLD moved sd from 0.275 to 0.255 and the check sailed through the exact catastrophe it was written for. It also silently degraded to a note ("0 locations carry a resolved density") because `substrateDensity` is stamped at LOAD and absent on disk — two ways of not working, in one check, both of which looked green. ⚠️ THE DOCUMENTED FAILURE IS THAT A SOURCE STOPS BEING LOCAL — the content says so in every entry's own `radiusNote`: "larger radii blanket a whole region (a source at ~55% strength everywhere inside it) and renormalization cancels the field flat." So the gate measures THAT, per source, on the sphere: what share of placed locations falls inside each source's radius. Today the widest covers 3%; inflating radii walks it 3 → 9 → 14 → 22 → 100%, so a 25% ceiling has eight-fold headroom and still catches a blanket — and it NAMES the offending source, which an aggregate number never could. ⚠️ `the_old_warden_post` authors `substrateSource: "thin-unreached"` as a bare string; the resolver ignores it rather than coercing a delta, so it is a bastion that is not one. Ratcheted at 1 rather than failed — it predates the check and is Aevi's to convert or remove. ⛑ AEVI CONVERTED IT ON 2026-09-09 (`7bb8112b`) AND THE GATE CAUGHT WHAT THE CONVERSION COST: her new object reads radius 95 with radiusWorld 0.054, and 0.054 is 90's value — the ONE disagreement among 44 sources. ⛔ `radiusWorld` is what the mechanic reads (substrate.js), so 0.054 is what the world is DOING; the legacy number came to 90 and nothing moved. Raising radiusWorld to 0.057 would have widened a live sink to make a number agree, which is a consistency repair doing the opposite of its job. ⚠️ AND THE SAME BUG WAS SITTING IN THE ENGINE, WAITING: the fallback for a source authored WITHOUT radiusWorld divided by 309 — radius 95 becomes 0.31 radians, 17.6°, against the authored convention's 3.3°. Five and a half times wider is a BLANKET, the one shape the locality ceiling directly above it exists to forbid, so the rescue path for an un-re-authored source was the thing that would have broken it. The ratio is now ONE named constant, asserted against what the content already does, and the fallback is exercised through `resolveSubstrateField` itself. ⛑ INERT THE DAY IT LANDED — measured, 0 of 44 sources lack radiusWorld. ⚠️ AND MY OWN NEW GATE PASSED ON TWO EMPTY MAPS FIRST: `resolveSubstrateField` emits a location only when its region carries an ambient in `data.substrateDensity`, I passed `{}`, and `identical` was two nothings agreeing. The non-vacuity line beside it is the only reason I know, which is the whole argument for writing that line every time. |
| `SNG-383` | *"(Erik, on a live card) some cleanup on the UI for you — and a cool thing... someone came back to life"* | the figure card resolves a tradition id to its authored name and humanises free text; `returnedFromDeath` gets its first reader, on the card and on the world tab | **8 gates** in `tests/smoke.mjs` | ⛔ `returnedFromDeath` HAD NO READER, AND IT IS THE MOST DRAMATIC FACT THE WORLD CAN PRODUCE. `resolveRetrieval` has written { day, changed } since SNG-209 §4 — somebody spends a front going into the dark after the dead, and may bring them back CHANGED — and nothing read it: not the who-is card, not the world tab, not the GM. On a return the status goes back to "active", which is INDISTINGUISHABLE from someone who never died, so the event happened once in a news flash and was never referred to again. Erik met it exactly that way and called it a cool thing. It now reads on the card and in a `Back from the dark` block on the world tab, deliberately mirroring `Wanted back from the dark` — that block says who is being gone AFTER, and there was no line anywhere for who came back. ⚠️ READ OFF `epicStatus`, NOT `arcRetrievals`: the retrieval list is rewritten every pass, so it can only ever say "this tick", while the stamp on the figure is the permanent fact. ⚠️ A RAW SLUG IS NOT A SENTENCE — the live card read "Of the precursor_nanite_cold_noesis." All 66 AUTHORED figures carry a real tradition id, so this only bites GENERATED figures, whose `tradition` is free text the model wrote; the card now looks the id up and prints the authored NAME, and humanises the free text rather than dropping it, because it still says something true. My first cut then read "Of the The Umbrals" because the authored names carry their own article. ⛔ AND MY FIRST PASS DEFINED THE BLOCK WITHOUT RENDERING IT — the insert failed silently and left a computed variable nothing printed, which is precisely the class this whole sequence has been closing. Gated. ⚠️ SEPARATELY: `engine/worldtab.js` had 60 DOUBLED CARRIAGE RETURNS (

) already committed in HEAD, which is why two exact-match edits failed on it before I looked at the bytes. Normalised in the same change; whitespace-only, but a file that silently defeats exact-match editing is a trap for everyone. |
| `SNG-382` | *"(Aevi, work order item 3) the 26 weighted mixes are mostly already in schools.json — derive first, hand me the residue"* | power_sources.json is loaded for the first time and read by craftSource() as the fallback for a craft whose tradition the character has no school in | **10 gates** in `tests/smoke.mjs` | ⛔ THE DERIVATION SHE ASKED FOR WAS ALREADY DONE, AND THE GAP WAS AT THE OTHER END. Item 3 warned that zero of 374 abilities carry a source and asked me to derive the 26 tradition mixes from the school distribution before she authored them; all 26 were already authored, on the ratified vocabulary, with Erik's reasons. What was missing is that `power_sources.json` was REGISTERED AND NEVER FETCHED — no `loadRule`, no engine reader, consumed only by a CI audit. 26 statements about how power works, reaching nothing a player could meet. It was honestly filed under `wired_elsewhere` ("the audit IS its consumer") and that was true when written; executing SNG-172 §4 is what made a CI-only consumer insufficient. ⚠️ MY DERIVATION DISAGREED WITH HER AUTHORING IN 9 OF 26 AND THE DERIVATION WAS THE WRONG ONE. Counting schools equally makes `metaphysical` beat `body` for ashwarden/rootkin/stillhold, but the ROOT is what a tradition IS and the pure school is what an un-schooled character actually gets; four more were `combination`, which I nearly reported as retired-vocabulary drift until I checked and found all four genuinely balanced at 0.5/0.5 or 0.6/0.4. It means "no single source dominates", is orthogonal to the source list, and correctly has no band. ⚠️ WIRING BUYS ZERO COVERAGE TODAY AND SHIPPED ANYWAY: the five school-less traditions (harmonic, radiant_folk, valley_craft, precursor, cross_pole_braid — 53 of 374 crafts) have no mix either, so nothing new answers. The reader goes first so the content lands without code, which is her own rule seen from the other side. The fallback path is proved by DRIVING it with a synthetic mix rather than by reading the source, because an untested branch is the thing this whole sequence has been about. ⚠️ `perAbilityOverrides` IS EMPTY BY DESIGN and she wrote the reasoning into the file: "a tradition-level default plus explicit deviations is far less content than 285 authored fields, and a deviation is the interesting fact." No bulk per-ability field is needed or wanted. ⛔ AND SNG-172'S OWN PRE-REGISTERED FALSIFICATION TEST IS NOW RUN RATHER THAN QUOTED — it was written before the pass so it could falsify it, and Rootkin comes out body 1.0, not precursor-dominant. The pass survives its own check. |
| `SNG-381` | *"(Erik) a better way to show what each skill depends on for success — and how well it performs on the CURRENT ground; the ground’s power sources in the location banner; remember the bastions with auras"* | groundCardFor derives a craft’s source from the school the character practises; groundHere reads the authored pools and sinks; both render — a row on the craft card, a chip in the location banner | **10 gates** in `tests/smoke.mjs` | ⛔ IT NEEDED NO NEW AUTHORED FIELD, AND THAT IS THE ANSWER TO AEVI’S GATING QUESTION. Her item 4 said “spec the card before the field — do not create the field ahead of the card, that is the mistake I made with combination_recipes”, and she expected to author a weighted per-ability source mix. The chain already existed end to end: ability.tradition → the school the character PRACTISES → school.extension → sourceBands. 374 of 383 abilities carry a tradition and all 26 traditions have schools, so a craft’s source is DERIVED rather than restated — her own instruction on the classification pass, “derive first, hand me the residue”, applied one ticket earlier than she meant it. ⚠️ AND THE DERIVATION IS BETTER THAN A FIELD WOULD HAVE BEEN: because it reads the character’s school, the SAME craft reads differently for two practitioners of one tradition, which is exactly what SNG-193b exists to say and what a per-ability field could not express. ⛔ ERIK’S SECOND SENTENCE DECIDED THE LINE’S ORDER: “we need to see how well it performs on the CURRENT ground.” A card listing what a craft depends on is a spec sheet; the question a player standing somewhere actually has is ‘will this work’. So the row LEADS with the verdict here and gives the dependency as the REASON, and the reason is the same authored ground line the GM is handed — one source, so the screen and the prompt cannot disagree. Pips before percentages, because four pips are scannable down a list of thirty crafts and “70%, −20 chance, +18% energy” is tooltip detail. ⚠️ THE BASTIONS WERE ALREADY AUTHORED AND ENTIRELY INVISIBLE — Erik said “remember there are bastions of power with auras” and they were all there: 26 locations with a `substrateSource` pool or sink, a radius on the sphere and a written reason (“The machines here never stopped”), resolved by state.js onto all 118 locations at load. The density has decided every craft’s strength since SNG-090 and no player had ever been shown the number or the cause. Nothing was built; a door was opened onto work that already existed. ⚠️ A SOURCE WITH NO BAND IS NOT SCORED AGAINST THE GROUND: `body` and `nanite` decline the question by design, so calling one ‘starved’ would invent a relationship the content denies — they read ‘unaffected’ at full pips. ⚠️ AND ONE LOCATION AUTHORS `substrateSource` AS A BARE STRING rather than the object shape; it is ignored and REPORTED by a gate rather than coerced, because guessing a delta for it would be inventing a bastion. |
| `SNG-380` | *"(CCode→Aevi, item 1) does `extension` have a consumer? — it has four, and the SNG-378 rebase silently switched three off"* | SOURCE_BAND moved out of substrate.js into the_substrate.json → sourceBands.sources, with `floor` as its own boolean; a join gate asserts the two content files agree | **6 gates** in `tests/smoke.mjs` | ⛔ THE VOCABULARY LIVED IN CONTENT AND ITS TABLE LIVED IN CODE, WHICH IS HOW A CONTENT REBASE DISABLED A MECHANIC. Aevi asked one gating question — does `school.extension` reach a consumer — expecting the answer to be no. It reaches four, and SNG-378 switched three off with no error, no red gate, and every line still rendering: `bandForSchool` (44 of 48 augmented schools resolving at their tradition's band instead of their school's, so SNG-193b's own worked example — the reaching mind wants thin, the instrumented wants dense — was false again), the §4 material floor (matching 0 of 74), and the GM ground prose (44 of 74 reading "its own ground"). ⚠️ AND THE REASON IT WAS INVISIBLE IS THE FINDING: `bandForSchool` documents that an unmodelled source "falls back to the tradition band rather than going neutral" — a correct, deliberate safety net for ONE unmapped source, and a total no-op when it catches the whole vocabulary at once. A fallback is not a load, arriving from the direction we had not seen it from. Aevi: "we have been saying it about ship reports all week and it was sitting in a helper." ⛔ I REFUSED THE RENAME AND SHE RATIFIED THE REFUSAL: mapping `lattice`'s band onto `precursor` was one line and obviously convenient, and it would have asserted a fact about the world to satisfy a test — her own canon says they are separate things built by different beings. She authored the six with provenance per row; five are carries or canon-derivations and only `veil`'s centre is new, flagged for Erik. ⚠️ `band: null` IS NO LONGER OVERLOADED, which was the actual trap: the old `material: null` meant BOTH "no best-ground" and "never starved", so the §4 protection was a side effect of an absent value and vanished in a rename. `floor` is its own boolean — `body` has no band and keeps the floor, `nanite` has neither. ⛔ AND THE 193b GATES WERE A CLOSED LOOP: five of them hand-wrote fixtures in the retired vocabulary (`{extension:"lattice"}`) and matched them against the hard-coded table with the same keys, agreeing perfectly with each other while agreeing with nothing in schools.json. They are drawn from the content by id now — a gate about how the world behaves has to be built out of the world. ⚠️ THREE OF MY OWN INSTRUMENTS WERE WRONG IN THE SAME WAY AND THE SUITE CAUGHT EACH: the two new ratchets read `SOURCE_BAND` as TEXT, so moving the table to content made the numbers go UP through a fix; the ground ratchet did the same; and `modelledSources` was an export invented to serve a gate, caught by testOnlyExports within a minute of shipping. A ratchet that reads an implementation measures where the answer currently lives, not whether it is right. |
| `SNG-370` | *"(Erik, standing) make sure to include gender — a portrait that guesses is a portrait of someone else"* | the gender repair control lists everyone, unrecorded first, and says how many are unrecorded | **3 gates** in `tests/smoke.mjs` | ⛔ FOUND WHILE ANSWERING A DIFFERENT QUESTION, by scanning every contract obligation that is MECHANICALLY checkable against the live saves. Everything else came back clean — 50 choices with 0 invalid subAttributes, 0 unknown or unowned abilityIds, 0 out-of-band difficulties, 0 unresolvable encounter/emergence ids, 110 NPCs with 0 invalid statuses and 0 duplicate ids for one human. The single finding: 35 of 110 registered people carry NEITHER gender NOR pronouns, despite the GM contract marking it REQUIRED on meet — so roughly a third of the people a player has met have their portrait gender guessed, which is SNG-143 (Pell rendered male) from the other end. ⚠️ THE ENGINE'S OWN BACKFILL IS CORRECT AND IS NOT THE GAP: `backfillNpcGender` stamps only where a record's own prose is unambiguous (two or more pronouns, and at least double the other) and REFUSES to guess otherwise — which is right, and leaves exactly these 35. The gap is authored, not computed. ⛔ AND THE REPAIR TOOL COULD NOT REACH THEM ALL: the control read `.slice(0, 30)` in registry order while Silas knows 34 people, so four were unreachable with nothing on screen to say so — and being registry-ordered, the four dropped were the most RECENTLY met, i.e. precisely the people just seen rendered wrong. That is the codex `slice(-40)` lesson wearing a different hat: a cap on a LOG is housekeeping, a cap on a REPAIR is a repair you cannot perform. It now lists everyone, unrecorded first, and states the count. |
| `SNG-369` | *"(Erik, in play) why is Teva STILL not an npc? — Sorel underlined and Teva not, in the same sentence"* | npcRegistry becomes a knownIndex source and whoIs gains a met-person branch; the guard against linking role placeholders is two narrow rules, not a classifier | **8 gates** in `tests/smoke.mjs` | ⛔ TWO INDEPENDENT DEFECTS STACKED, WHICH IS WHY IT LOOKED ARBITRARY FROM ERIK'S SIDE. (1) Teva is not in `npcRegistry` for any character — the GM has narrated her by name across beats, with action and near-dialogue, and never emitted the `npcUpdates` op the contract explicitly requires ("whenever a NAMED NPC features meaningfully in a scene … you MUST emit an npcUpdates entry"). That half is prompt COMPLIANCE and belongs to Aevi; the rule already exists and is strongly worded. (2) ⛔ AND REGISTERING HER WOULD NOT HAVE BEEN ENOUGH: `knownIndex` read roster, arcs, codex topics and titles — never the registry. Sorel is underlined because she happened to earn a CODEX TOPIC, not because she is someone Silas has met. MEASURED: 53 of 110 people across the live saves were clickable; 27 of Silas's 34 were silent. Now 108 of 110. ⚠️ AND THE CARD WAS ALREADY BUILT FOR THEM — `showWhoIs` has handled `kind === "npc"` for the portrait since SNG-367. The door existed; the corridor to it did not. Registration is not arrival, one more time. ⛔ I NEARLY BUILT A CLASSIFIER AND IT WOULD HAVE BEEN WRONG IN BOTH DIRECTIONS: Silas knows a placeholder called "Shepherd" AND a real person called Gweth Callow whose role is "Shepherd of the South March". The only link that can land on ordinary prose is a SINGLE COMMON WORD — a multi-word label like "Cookhouse Woman" matches only when the narration writes that exact phrase, and when it does it means that person. So the guard is two narrow rules (a one-word name that appears inside its own role; a parenthetical that says the name is unknown) and the residual risk is NAMED rather than papered over. ⚠️ MY FIRST PARENTHETICAL RULE DROPPED A REAL PERSON — "Veth (Stillwater) Ondra", an aka, went out with "Boy (name unknown)". ⚠️ AND THE INDEX NOW DEDUPES BY NAME, richest source first: the same person legitimately appears in two sources, and two entries made the linker's earliest-then-longest tie-break arbitrary. |
| `SNG-368` | *"(Erik) three sections, three existing sources: the world turning · your work while you were elsewhere · word from elsewhere"* | NEWS_SECTIONS + stampNews in worldtick.js; each pass tags its own at the source; the renderer omits an empty section and drops headings entirely when only one is populated | **9 gates** in `tests/smoke.mjs` | ⛔ THIS WAS BLOCKED, AND ERIK NAMED THE FAILURE BEFORE IT COULD HAPPEN: "sectioning first shows an empty middle and a flooded third." He was right about the mechanism on both counts — `yours` draws from delegated work, which SNG-366 proved had never advanced for ANY character in play (three of Silas's charges at progress 0 across 915 actions), and `elsewhere` draws from cross-character events, which had no distance gate until SNG-363. A heading over nothing teaches a player the section is decoration; a heading over forty lines teaches them to skip it. Both landed, so this could be built — the ordering in the work order was load-bearing rather than tidy. ⚠️ NOTHING NEW IS GENERATED: three sections, three sources that already existed. The digest simply stops being an undifferentiated list in which "your steward finished the forge" sits between a distant arc and a stranger's deed reading exactly like both. ⛔ THE SECTION IS ASSIGNED AT THE SOURCE, never inferred from the text — a classifier reading prose would file a line by whichever keywords matched today and drift silently the first time anyone rewrote it, while the pass that produced the news already knows which of the three it is. An unrouted line falls to `world`, the section that is never empty, rather than minting an orphan heading; a claimed section that does not exist is corrected rather than trusted. ⚠️ AN EMPTY SECTION IS OMITTED AND A LONE SECTION SHOWS NO HEADINGS AT ALL, both gated, because three labels over four lines is furniture. ⚠️ AND THE RETURN IS STAMPED ON BOTH PATHS: the early return handed back raw entries while the normal path handed back stamped ones, so `.news[0].section` was defined on one and undefined on the other — visible only for a character whose clock has not moved, which is exactly the state SNG-366 found every live save parked in. ⚠️ TWO MORE OF MY OWN GATES FAILED ON PINNED MEASUREMENTS RATHER THAN BROKEN TRUTHS — one matched the whole return literal, one required the delegated-work call within 300 characters of the early return, and four lines of commentary broke the second. Both now assert order and shape. |
| `SNG-361` | *"(Aevi) encounters and assists leave no trace; every bond figure is a lower bound on an unmeasurable — BLOCKS ALL BOND TUNING"* | an append-only log at the growBond chokepoint carrying actionCount; pre-log saves stamped bondLogFrom:null and never backfilled | **11 gates** in `tests/smoke.mjs` | ⛔ THE MEASUREMENT WAS THE DEFECT, NOT THE DIAL. `companionBonds` is a scalar — `{marrow: 10}` — so the two fastest bond sources (encounter +1.5, assist +0.25) mutated it and vanished, leaving deeds as the only time-stamped source and the slowest of the three. The headline figure, share of campaign at max bond, therefore had no answerable form, and it got answered twice regardless: Aevi's 83% had no source, and my first rebuild printed a confident 0% because deriving time-at-max as SCALE ÷ (bond ÷ actions) is circular when bond IS the scale. Her correction opens the spec in her own words; my founded ≥30% from deed timestamps was a LOWER BOUND and labelled one. ⚠️ `actionCount` IS THE LOAD-BEARING FIELD, her call and correct: day cannot answer "what fraction of the campaign" when a character sits on one in-game day for hundreds of actions, and Silas did exactly that — clock day 14 across 915 actions. ⛔ EXISTING SAVES ARE STAMPED, NOT BACKFILLED. Nine of ten live characters are bonded with no record of how; any reconstruction would be a guess wearing a number's clothes, which is the failure this ticket exists to retire. `bondLogFrom: null` marks them, `shareAtOrAbove` returns NULL rather than a plausible figure, and the harness prints "0 of 10 founded" every run so a bound cannot quietly become the number of record. ⚠️ AND THE STAMP IS NOT THE ONLY WITNESS — my first `bondLogStatus` trusted `bondLogFrom` alone and reported Silas, at bond 10 with three companions, as "no bond has ever grown", because a save read cold off disk has never been through `ensureBonds`. The bond values are the second witness. ⚠️ THE `testOnlyExports` RATCHET CAUGHT `shareAtOrAbove` AS A MEASUREMENT WIRED TO NOBODY — the same writer-with-no-reader class this session keeps closing — so the founded figure now also reads in the companion panel, and shows nothing at all when it cannot be founded. |
| `SNG-358` | *"(Erik) he has 2 warden stations and a pregnant wife and a smithy… you have fortresses, party members, businesses at mid to late game"* | engine/holdings.js — one base record, kind-discriminated, a condition that moves both ways, riding the world-time pass | **9 gates** in `tests/smoke.mjs` | ⛔ A CONDITION THAT MOVES BOTH WAYS, NOT A COUNTER TO A TERMINUS — the answer from my Round 2 review that Aevi accepted, and the whole reason a holding could not simply be an assignment: `advanceAssignment` is monotonic with a terminal `done`, so it would have RETIRED a post at the moment its steward succeeded. Her own words back: "a progress counter would have been the wrong shape and I did not see it." ⚠️ ONE BASE RECORD DISCRIMINATED BY `kind`, on Erik's evidence rather than my principle: his live charge reads "the Raven's Home POST — laboratory, workshop, Watch, FORGE, keeper's hut" — a post that CONTAINS an enterprise, which separate top-level records would have split into two pointing at each other. ⛔ `household` IS NOT A KIND AND CANNOT BE ADDED AS ONE — gated, not merely omitted. Aevi: stake and obligation, never a stat line; and she noted her own first placement, beside the smithy, was the first step toward it acquiring `condition: thriving`, which is the sentence about a family the game must never say. ⚠️ AN UNKEPT HOLDING SLIDES AND CANNOT THRIVE, which is what makes it a claim on attention rather than scenery — and what finally gives a steward's departure a cost, expressible only because SNG-355 made departure a status rather than a deletion. ⚠️ TWO OF MY OWN ERRORS, BOTH CAUGHT BEFORE SHIPPING AND BOTH THE SAME SHAPE AS SOMETHING ELSE TODAY: (1) my first cut put the holdings pass INSIDE advanceDelegatedWork, behind its `!due.length` early return — so a holding only moved if an ASSIGNMENT was due at the same moment, which is SNG-366's exact bug reintroduced one function over; (2) the decline formula double-stepped, taking an unkept holding from `holding` past `strained` to `failing` in a single tick — a decline the player cannot see coming is a rug-pull, and the point of four rungs is that it slides. |
| `SNG-367` | *"(Aevi) 33 of 34 NPCs draw from the literal string 'a person' — that's why every figure renders as the same woman"* | npcPromptSeed takes ctx.aesthetic; authored form > people layer > what they do; formOf's never-falsy default removed from the chain | **14 gates** in `tests/smoke.mjs` | ⛔ THE CAUSE IS A FALLBACK THAT NEVER RETURNS FALSY. `formOf()` returns the literal "a person" when form/lineage/appearance are absent, and it sat THIRD in `appearance \|\| form \|\| formOf(npc) \|\| description \|\| role \|\| name` — so everything after it was UNREACHABLE for anyone without an authored form, which is almost everyone. Every figure was drawn from the same two words, so every figure came back the same face. MEASURED AFTER: 33 → 0. ⚠️ AND MY FIRST MEASUREMENT SAID 3 OF 34, CONTRADICTING HER, BECAUSE I REIMPLEMENTED THE FALLBACK CHAIN IN THE PROBE INSTEAD OF CALLING `npcPromptSeed`. Measuring against a paraphrase of the code is not measuring the code; her 33 was exact. The standing rule cuts both ways — if a number does not reproduce, check the instrument before the claim. ⛔ THE ORDER IS THE RULE, NOT A PREFERENCE (Aevi): an AUTHORED form wins over the tradition layer, "that is what stops an Ent rendering human". And when a form IS authored the people layer does not vanish — it stops being the SUBJECT and becomes the REGISTER, so an Ent of the ashwardens is still an Ent, rendered grey and unhurried. ⚠️ THE RESOLVER READS `people`, WHICH IS THE FIELD AFFILIATION ACTUALLY WRITES (affiliationOf → {people, peopleSource}); reading only `traditionId` would have produced a resolver that looked correct and returned nothing — the same shape as the bug being fixed. ⚠️ HONEST LIMIT, REPORTED: the whole 33→0 comes from removing the never-falsy default. The people layer fires for GENERATED npcs, which arrive affiliated (SNG-177); Silas's 34 are npcUpdates REGISTRY entries and carry no affiliation at all, so they now lead with what they DO rather than their people's look. Widening registry entries to inherit their community's people is a separate piece. ⛔ AND ERIK FOUND THE SECOND DOOR IN PLAY, WHICH I HAD MISSED: the whois card seeded its portrait from `known.lines[0]` — the TIER LINE, "heroic — a name in their own country". A sentence about RENOWN with nothing in it about a face, so every world figure was drawn from a description of fame and came back as the same person however famous they were. I fixed the NPC path and left this one; counting the doors is not finding them, and he found it by looking at a picture. ⚠️ AND MY FIRST FIX FOR IT WAS ITSELF BROKEN: I passed the people layer as a TOP-LEVEL `ensureImage` option, but only `promptOpts` reaches `assembleImagePrompt`. A parameter in the wrong bag is indistinguishable from no parameter at all — the card would have looked fixed and rendered exactly as before, which is the worst kind of green. ⛔ THEN ERIK SAID "MAKE SURE TO INCLUDE GENDER", AND THE ANSWER WAS BIGGER THAN GENDER: ALL 70 AUTHORED FIGURES CARRY AN `imagePrompt`, WRITTEN FOR EXACTLY THIS PURPOSE, AND THE CARD READ NONE OF THEM. "A rootkin standing exactly on the treeline where thick green meets open ground, looking neither way. Dappled light, a carved staff, a decision refused for years." That is a portrait; the tier line I had been seeding from is a sentence about fame. Third instance today of authored content with no reader, and I walked past it twice while fixing the same card. ⚠️ ON GENDER SPECIFICALLY: `npcPromptSeed` has ALWAYS stated it explicitly so the generator cannot default — that is SNG-143's own reason, recorded in the code as "the Pell-rendered-male fix" — and the whois card simply never supplied a value. The wiring is now in place. ⚠️ BUT THE FIELD IS EMPTY IN CONTENT, AND THAT IS AEVI'S: ZERO of the 70 authored figures carry `gender` or `pronouns`, and only 23 of 70 state one in their imagePrompt prose. So 47 figures still leave it to the generator, which defaults — and defaulting is exactly why they all rendered as the same woman. Reported, not invented: assigning a gender to someone else's authored figure is writing canon. |
| `SNG-366` | *"(Erik, ratified) delegated work moves on WORLD days — character days are player-advanced and therefore gameable"* | advanceDelegatedWork lifted above the character-day early return, gated per-assignment on lastMovedWorldCount | **6 gates** in `tests/smoke.mjs` | ⛔ THE CLOCK WAS GAMEABLE, WHICH IS WHY IT WAS THE WRONG ONE. Erik: spam rest to fast-forward your steward, or refuse to rest to freeze the world. ⚠️ AND THE FIX WAS TINY BECAUSE THE STAMP WAS ALWAYS THERE — Aevi's find: `advanceAssignment()` has written `lastMovedWorldCount = worldCount()` since it was authored, and THE GATE NEVER READ IT. It gated on `elapsed >= 3` character days, sitting under an `elapsed <= 0` early return that Silas had been parked on for 915 actions (clock day 14, lastTickDay 14) — three charges, zero advances, ever. Verified before building: all three had `lastMovedWorldCount === stampedAtWorldCount`. ⚠️ GATED PER-ASSIGNMENT, not per-tick, so a charge delegated an hour ago does not ride along with one delegated last week. ⚠️ AND ONLY THIS BLOCK WAS LIFTED, per her instruction — events, drift and deed-spread keep their character-day cadence, because repointing the whole tick would change all of them at once on no evidence, which is the opposite of sim-before-tweak. ⛔ A MISSING STAMP MEANS "WE DO NOT KNOW", NOT "NEVER MOVE AGAIN": my first cut defaulted to `count`, which made an unstamped charge permanently un-due — a silent freeze, the exact shape this ticket exists to remove. It falls back to the creation stamp, then to 0. ⚠️ CATCH-UP GETS A DIGEST, her call and a good one: a month away is ~10 intervals, and ten separate notices would feel worse than the silence they replace — a wall of small news is how a player learns to skip the news. ⚠️ AND IT REPORTS WHAT MOVED RATHER THAN WHAT WAS WORTH SAYING: my first version inferred `ticked` from news length, which reads a quiet `progress` — which prints no line by design — as nothing having happened. |
| `SNG-359` | *"(Aevi) 23 abilities carry authored `backlash` + `conserveSuppresses` — §2a is most of the value and is tiny: hand ability.backlash to the GM when backlash fires"* | resolution.backlashText from the craft that slipped; conserveSuppresses handed over on a conserve use | **7 gates** in `tests/smoke.mjs` | ⛔ THE GM WAS HANDED A NUMBER AND A SHRUG. Every backlash in the game arrived as "BACKLASH (engine-applied): -4 health, -10 energy — narrate the cost", with rule 16 offering a generic menu (resonance-burn, light-scald, a nosebleed, the power snapping back). That menu is what you write when you do not know WHICH craft slipped — and Aevi had authored 23 lines that do know. "The green takes YOU as readily as them — the wielder is held at the surged rung, and a held wielder cannot release the hold on anyone" is a consequence only the craft's author can supply, and the engine must never invent. Another writer with no reader, and her estimate was right: the fix is small. ⚠️ TWO BACKLASH DOORS, NOT ONE — a crit-failure and a SURGE that slips. Wiring the one I found first would have left half the backlashes in the game narrated from the generic menu, which is the counting-is-not-locating lesson in its usual place. ⛔ THE OPEN QUESTION SHE LEFT ME — conserve-suppresses-collateral as CODE or GM GUIDANCE — answers itself from the content: all 23 values are PROSE. "the snare stays at bind only — no bite, on anyone, including you" is a statement about fiction, and an engine clamp would have to guess which mechanical term it clamps and would be wrong for most of them. So it goes to the narrator, and it is handed over on ANY conserve use rather than only on a failure, because it describes the use rather than a mishap. ⚠️ AND THE BAND SHE PROPOSED (`backlashRung`) IS NOT BUILT, because it is not authored: zero of the 23 carry one. Building a reader for a field with no values would be the same mistake from the other side. |
| `SNG-365` | *"(Erik) did you put in the 'Attainable' filter for what you can buy with how many skill points you have? and we need to get more room in for the skill wheel"* | an Attainable chip on the wheel reading nd.reachable; the legend collapses; the canvas is bounded by the room left | **14 gates** in `tests/smoke.mjs` | ⛔ THE HONEST ANSWER WAS NO. SNG-348 built the buyable filter on the LEVEL-UP learn list, and the WHEEL is the browse surface — SNG-218 §3 says so in as many words. I built it where the list was rather than where the browsing happens, which is the same misplacement as binding the companion panel to the sidebar and not the character screen. ⚠️ IT COST NOTHING TO COMPUTE, WHICH IS THE INTERESTING PART: `nd.reachable` IS `canLearnAbility`, and SNG-218 §1 already made that the ONE gate — level, domain, attribute, the capstone standing bar, capacity AND affordability. The node already knew. A filter that recomputed affordability would have been a second opinion on one question (the SNG-348 lesson), and here the correct implementation was to ask what was already answered. ⚠️ AND THE ROOM PROBLEM WAS TWO THINGS, ONE OF THEM A MEASUREMENT ERROR. The legend was THREE STANDING LINES of prose above the feature itself — read once, in the way forever — now behind a summary. And `.graph-wrap` was `height: 82vh`, measured against the VIEWPORT rather than against what the chrome above actually leaves: every header row added since pushed the wheel further below the fold, so the PAGE scrolled instead of the canvas. Bounded by both now — 82vh when there is room, shrinking to fit when there is not. The skill-point line also folds into the filter row, where it belongs: it is the number the Attainable filter is measured against. ⛔ AND THE RATE SUBS ARE NOW CONSUMED, which is the other half of this id. SNG-356 wired only the four POOL subs and left the four RATE subs deliberately untouched — a rate is READ where it applies, and banking one into a stored field is the writer-with-no-reader bug inverted. Four sites, ONE reader (`rateValue`), so they cannot drift about what a rank is worth. ⚠️ ERIK RATIFIED THREE THINGS AND EACH CHANGES THE ANSWER: insight SUMS with earned attunement rather than taking a max — attunement is what practice gave you, insight is what you are, and a max() makes the smaller of the two free; presence has TWO consumers, not one (social bearing AND renown); and the anti-double-dip stands — the bearing term fires EXCEPT when `presence` is the sub actually rolled, because there the ladder is already paying through the roll column. ⛔ AND AEVI WAS EXPLICIT ABOUT WHAT NOT TO COPY: do not inherit a `d.weight > 0` guard onto renown, because RENOWN IS NOT MERIT-SIGNED — a high-presence villain becomes notorious FASTER. Verified in both directions: reach grows in magnitude for a +3 deed and for a −3 atrocity alike, which is SNG-281's magnitude-not-merit rule read through the person rather than the deed. ⚠️ LEFT UNBUILT AND SAID SO: the three MILESTONE effects (harm-rung drops, novel-penalty removal) are not addends and do not belong in a sum — they need their own hooks at the sites they change, which is a separate piece rather than a line in this one. |
| `SNG-364` | *"(Erik) all of these NPCs need portraits, and the portrait needs to pop up from the new tabs… just like when they fight or get killed"* | showWhoIs renders a portrait through the same ensureImage path an NPC uses, seeded on the figure's id | **5 gates** in `tests/smoke.mjs` | ⚠️ THE FIGURES A PLAYER MEETS ONLY IN A WORLD-TICK DIGEST ARE THE ONES WHO MOST NEED A FACE, precisely because they are never in a scene — Valen Sunwrack, the Thornmother, the Clockmother. The tick writes about them constantly and they were a name and a sentence. The portrait machinery already existed (SNG-299 made the names tappable; ensureImage draws NPCs); it was simply never pointed at them, which is the SNG-353 shape again — authored capability with no surface. ⛔ SEEDED ON THE ID, NOT THE LABEL. These people ACQUIRE TITLES IN PLAY — "Valen Sunwrack, Who Left No Shadow Standing" — and a face keyed to the displayed name would change the moment the world renamed them, which quietly tells the player this is a different person. `whoIs` now returns the figure id for exactly that reason. ⚠️ And the card scrolls, with the portrait and the text in ONE scroll region — the same lesson as the companion panel an hour earlier, where the content was right and unreachable below the fold. |
| `SNG-350` | *"(Aevi) fix the two live strings, then INVENTORY ONLY — count every app.js string that fails the coupling test. Count it, author nothing."* | both wheel screens corrected; tests/copy_coupling.mjs counts rule-coupled copy, grouped by the rules file that would falsify it | **4 gates** in `tests/smoke.mjs` | ⛔ THE GAME WAS LYING ON TWO SCREENS. Both skill-wheel views said "Tap a node to learn or deepen it here" while the function directly beneath them documents the deepen affordance as removed (SNG-349). Fixed to say where depth actually comes from. ⚠️ THE INVENTORY IS A REPORT AND THAT IS AEVI'S RULING, NOT A CONVENIENCE: "Count it, author nothing. The copy half is mine." A gate would make ME the arbiter of what counts as content, which is the half she reserved — so what is gated is that the tool exists, applies HER test ("could this string become FALSE if a rules value changed, untouched?") rather than a judgement about tone, and says out loud that it authors nothing. ⚠️ THE NUMBER SHE ASKED FOR IS 54, against her expectation of "larger than seven" — and getting there took three corrections to my own tool, each of which INFLATED the count with commentary about the problem rather than instances of it: line-leading comments, then inline `${/* … */}` blocks inside template literals, then trailing end-of-line comments. First pass read 69 and its single highest-confidence finding was one of my own SNG-154 notes. An inventory that counts the notes explaining a defect as instances of the defect is worse than no inventory, because the number looks authoritative. ⛔ GROUPED BY THE RULES FILE WHOSE CHANGE WOULD FALSIFY EACH STRING, because that is the migration order — energy 14, emergence 13, sub_attribute_ladder 8, standing 5, leveling 5, skill_capacity 5, companions 4, resolution 3, martial_paths 1 — rather than alphabetical or by screen. And it is a SCOPE, not a work order: the heuristic cannot read intent, so borderline cases stay hers to settle. |
| `SNG-363` | *"(Erik) Why is Silas hearing about something Splarf did? It's not huge news and they're far apart"* | worldtick.newsReach + ledgerWeight — distance and significance, reusing SNG-281's region model; collapseLedgerEvents for the double-log | **12 gates** in `tests/smoke.mjs` | ⛔ THE FILTER WAS: not you · newer than last read · not hidden. No distance, no significance. `e.where` was read ONLY TO PRINT "(near X)" — it never decided whether you HEARD it — and `slice(-5)` capped by RECENCY, so a burst of small local events from one character could crowd out a genuinely large distant one. Erik was describing the system working exactly as written. ⚠️ AND THE RIGHT MODEL SAT TWENTY LINES ABOVE IT: SNG-281's deed-spread already does this properly, one hop per pass, reach capped by weight, carrying the standing directive "MAGNITUDE, NEVER MERIT — an atrocity travels exactly as far as a rescue of the same size." Aevi: the same bug, in the same file, already fixed once for deeds and never applied here. Same region map, reused rather than rebuilt. ⛔ `impactsLocal` BYPASSES DISTANCE — that flag exists precisely for an event crossing into another player's area, is escrow-confirmed by the acting player (SNG-145), and gating it by distance would break a deliberate mechanism. Distance gates AMBIENT news, never a directed consequence. ⚠️ HER PROPOSED WEIGHT SIGNAL IS EMPTY IN PRACTICE, AND THAT IS THE FINDING SHE ASKED FOR. She proposed Σ\|spectrumDeltas\| and said to try it before adding a field — "if it proves too coarse, that finding justifies the field". Measured on the live ledger: ONE of eight entries carries any spectrumDeltas at all; Σ is 0.00 for the other seven. Not too coarse — ABSENT, because the op contract lists it as `{}` and the GM almost never fills it. So Σ is used where it exists and two further DERIVED signals carry the rest (visibility, tag breadth); still no new field for a future GM call to forget, but no pretence that an empty signal is doing the work. ⛔ §3, THE DOUBLE-LOGGED VEIL: measured, the true duplicate is FOUR MINUTES apart and shares 0.31 of its words, while the genuinely distinct pair at the same place is a different world-day and eighteen hours. Word overlap alone could not separate them without a threshold low enough to start eating real escalations — the exact loss Aevi ruled out — so THE CLOCK is the discriminator and prose only confirms. Collapse, never drop: the survivor keeps the LONGER telling, tags and impactsLocal union. ⚠️ §4 NEEDED NO TRACE: the three `where: "gen-object-object"` entries are dated 2026-08-01 and the SNG-329 coerced-object guard landed 2026-08-06 — pre-fix residue, not a live bug. The mint door is closed; what mattered was that the new gate not DELETE them for being unplaceable. ⛔ AMENDED AFTER SHIPPING, AND THE CORRECTION IS THE INTERESTING PART: my first version INVENTED its own distance thresholds (0.2 / 0.6) and REIMPLEMENTED the spread. Aevi amended §2 to say it plainly — "call `spreadDeeds`, do not reimplement it" — and she was right twice over. Inventing the numbers is the failure the standing rule exists to stop; but the deeper error was the MODEL. A distance band asks "is this audible from there", so a far event is heard instantly or never. The spread asks how far word has TRAVELLED — one hop per pass, capped by magnitude (1→2 communities, 2→5, 3→12) — so a distant event takes TIME to arrive, which is what makes a world feel large and "word reaches you" a true sentence rather than a decoration. Rebuilt on spreadDeeds, with the actor's TIER widening reach (her pointer that whois TIER_MEANING is already a distance ladder), and the spread state kept PER-CHARACTER — whose ears a rumour has reached is not a property of the event, and the ledger is one file many players write. |
| `SNG-360` | *"(Erik) the user can't make all these calls and WHY are there so many to begin with!! these need an allocation upstream i think"* | codexForGM emits [id] alongside the label; the op contract tells the GM to REUSE an existing topic | **4 gates** in `tests/smoke.mjs` | ⛔ THE GM WAS ASKED FOR AN ID IT WAS NEVER SHOWN. The op contract says `topic (stable kebab id)` and `codexForGM` emitted the LABEL ONLY — so the model could not reuse an existing topic even in principle, and did the only thing available to it: invent a fresh headline every beat. Erik's codex grew "The Veil's Tiring Hold", "The Veil's Breaking Choice" and "Veil as Boundary-Agent" — THREE TOPICS, ONE VEIL — and then handed him six merge decisions to reconcile by hand. ⚠️ HIS DIAGNOSIS WAS THE RIGHT ONE AND IT WAS NOT THE QUEUE: "these need an allocation upstream." The merge queue is a symptom, and no amount of judging pairs downstream repairs a writer that mints a new subject per sentence — the same shape as resolve-before-mint in generate.js, missing at the codex door. The fix is two lines of plumbing (show the id) and an instruction that a topic label names a THING ("The Veil") rather than describing a beat about it. ⚠️ A SECOND, SMALLER FINDING LEFT REPORTED RATHER THAN CHANGED: the render calls `suggestMerges` directly and paints the RAW scorer output, while `maybeAdjudicateMerges` runs asynchronously afterwards and only when an API key exists — so the list Erik saw was PRE-JUDGE, even though the judge's own docstring promises "unsure → the ONLY thing that reaches the player." Fixing the ordering is a real change to a live surface and belongs with Aevi's read on what the player should see while the judge is still thinking. |
| `SNG-353` | *"(Erik, in play) I searched codex but can't find what they do or the growing bond meaning… they don't have a popup info either"* | showCompanionPanel — twelve authored fields reach a surface; bond reads as progress; the gift is named and sealed | **15 gates** in `tests/smoke.mjs` | ⛔ HE DID NOT MISS IT; IT WAS NOT THERE. Twelve authored fields per companion and the player could reach two and a half — `persona`, `knowledge`, `boundaries`, `stages`, `substrateAura` rendered NOWHERE, and `role`/`appearance` only as `title=` tooltips, which do not exist on touch. On a phone a companion was a name and an unscaled number. NO NEW CONTENT WAS NEEDED: every word was already written. ⚠️ THIS IS THE INVERSE OF THE BUG WE KEPT CATCHING — SNG-339 found readers with no writers, SNG-342 found registered files nothing loads; this is a WRITER WITH NO READER. Aevi's structural point is the sharp one and it stands unfixed: the consumer contract asserts that content supplies what CONSUMERS READ, and never that an authored field HAS a consumer at all, so a field nothing reads passes every gate we own. ⛔ ERIK'S RULING ON THE GIFT — NAME IT, SEAL THE REST. `bondGrants` was read at exactly ONE site, the moment it fired, so the answer to "what does the growing bond mean" was authored per companion and structurally unreachable until the question stopped mattering: a reward the player cannot see is not an incentive, it is a surprise. The panel now names the craft and its threshold and NOTHING else — gated explicitly on the absence of grants text, functions and ranks — and the arrival reuses the braid/mint ceremony rather than a status line. Aevi's own read: it makes the bond a destination without spending the gift. ⚠️ AND THE BOND NUMBER WAS A SCORE WITH NO SCALE. `companionStageThresholds()` already returned the exact unlock values and `bondOf()` the stage — the engine knew the next threshold and never said it. `bond 4/10 · stage 2 of 3 · next at 7` is entirely numbers that were already computed. |
| `SNG-355` | *"(Erik) the story had let some of them depart while still remaining in my party — we need more structure for party entry and exit"* | partyOps GM op (join proposes, depart applies); departure becomes a status; activeCompany is the one accessor; teacher fallback to npcRegistry | **11 gates** in `tests/smoke.mjs` | ⛔ THE NARRATOR HAD NO WAY TO SAY IT. `recruit()` and `partCompany()` both worked and were called from exactly TWO places, both `btn.onclick` behind a `confirm()` — so the entity that narrates "Calvar clasps your arm and turns back toward the March" had no mechanism to record that it happened. This ticket adds no story capability; it lets the state HEAR one already being spoken. ⚠️ ENTRY NEEDS CONSENT, EXIT DOES NOT, and the asymmetry is the design: joining is a commitment the player assents to, so a GM join only PROPOSES; leaving is the story's, because — Aevi — "a departure that requires the player's permission is not a departure." ⛔ AND DEPARTURE STOPPED BEING DELETION. It was `filter(m => m.npcId !== npcId)`: twenty days of travelling together were ERASED rather than remembered. Both halves of Erik's bug are the same missing idea — that leaving is an EVENT. Now it is a status with `leftDay`/`departedWhy`, which makes "the road may cross again" (already in the copy) a statement the system can act on: rejoining reads the old record and keeps `joinedDay`, so the person who walks back in is the one you knew. ⚠️ THE REGRESSION RISK AEVI NAMED WAS REAL AND HAD FIVE HEADS: the roster, the trainer set, the liaison map, the teacher block and standing's drip all read `character.company` directly, and filtering at each is five chances to forget — a sixth reader later would be a certainty. One accessor, `activeCompany`, and a former member cannot leak into a present-tense answer by omission. ⛔ §1c: THE TEACHER ROLE WAS LOST AT THE MOMENT OF JOINING for every generated NPC — `recruit()` read `teaches` from the AUTHORED catalog, which returns {} for a generated person, so `curriculumFor`, `teachersForGM` and `teacherOfferReady` were real machinery reading a field nothing ever populated for the people who actually travel with you. Erik calls Veth-Ondra his teacher and his save said `teaches: null`. The fallback lives INSIDE recruit rather than at the call site, because there are now two callers and a fallback written at one is a fallback the other lacks; reconcile 30 restores what was already lost. |
| `SNG-356` | *"(Erik) specify what each point up to 20 gets you so we can better control the impact and the player can see it exactly — and: ship the roll column first"* | loadRule(sub_attribute_ladder) → rules.subAttributeLadder; resolve.js pays rollCumulative; engine/ladder.js pays pool grants from both doors | **18 gates** in `tests/smoke.mjs` | ⛔ THIS LINE MOVES EVERY SUCCESS CHANCE IN THE GAME, and it shipped on EVIDENCE rather than on anyone's say-so. Aevi gated the roll column on the SNG-357 harness in her own file — "a flat +10 on success chance from mid-game onward is a large change and I do not know that it is right" — and named the failure condition IN ADVANCE: if the +10 pushes mid-game characters toward the 95% ceiling, lower the per-rank values rather than abandon the bend. Measured against Silas's real spread (4,5,7,7,9,7,9,6) at level 29, ZERO of 8 subs reach the ceiling on normal work. The stated failure mode does not occur; Erik then called it. ⚠️ THE BEND MOVED FROM RANK 4 TO RANK 6, which is the whole point (SNG-354: rank 4 is the TOP of early game — the wrong phase for diminishing returns) — and rank 4 itself is bit-identical to the old formula, so early game is untouched by design. Gated as SHAPE, never as value: the bend EXISTS and sits later than 4, because the per-rank numbers are Erik's dial and a gate pinned to them goes red the moment he turns it. ⛔ GRANTS ARE PAID AGAINST A HIGH-WATER MARK. `cumulative[rank]` is the TOTAL owed for standing at that rank, so a naive application re-adds the whole amount every pass and inflates a pool without limit; `ladderPaid[sub]` makes it a difference, which makes the RETROACTIVE case (Erik's ruling) the ordinary case with a starting mark of zero. Both doors pay — spendSubPoint in play AND reconcile 29 on login — because a grant that only ever arrives through a migration is one the player never sees land: they would spend a point, watch nothing change, and read the ladder as a lie. ⚠️ ONLY POOLS. Four subs are `kind: "rate"` (agility→defenseBonus, insight→senseTier, presence→reputationGain, wits→critChance) — a rate is READ where it applies, and banking one into a stored field is the writer-with-no-reader shape inverted. They are deliberately untouched and REPORTED as the remaining half. ⚠️ AND AN OLD GATE WAS QUIETLY TESTING THE FALLBACK: `sub-attribute drives the roll (with soft cap)` uses a fixture that reads resolution.json off disk with no ladder in it, so it stayed green through a change to every roll in the game while its name described the retired rule. Renamed to say which path it covers, with a companion check that the fixture really is on the fallback — because a default that looks like an answer is exactly how the SNG-342 emergence regression hid. ⛔ §1c RE-RUN (Aevi's ask, after her rank-1-2 deflation at 38de12ae): IT REPRODUCES — strength 4 pays +16 rather than +32, and no pool more than doubles across all ten live saves. But the table showed Loki's companyCapacity 9→18 and equipmentBonusCap 4→8 and chasing those found the real defect: TWO OF THE FOUR POOLS HAD NO CONSUMER. `equipmentBonus()` read the flat `rules.baseChance.equipmentBonusCap` and ignored the field `applyLadderGrants` had been faithfully writing, so every rank of craft bought a ceiling no roll would ever consult — Silas at craft 9 is owed 11 and was capped at 10. Wired, with the rules constant kept as the FLOOR so an unpaid character regresses by nothing, and the authored values untouched. `companyCapacity` is read by NOTHING and is now declared with a reason rather than quietly excused: the engine has no company size limit at all, and what a cap would DO — refuse a join, strain a bond, cost upkeep — is a design decision that belongs to Erik. ⚠️ AND THE GATE ITSELF FAILED ITS FIRST TWO FORMS, both proved by reverting the fix and watching it stay green: it asked whether the field NAME appeared anywhere, and `rules.baseChance.equipmentBonusCap` contains it; then it asked for `character.equipmentBonusCap` and matched THE COMMENT explaining the fix. It now strips comments and requires the read to be off a character — the same lesson import_integrity.mjs already carries twice, arrived at a third time. |
| `SNG-352a` | *"(Aevi) narrow claimsCombat to the authored harm vocabulary; derive the verb list from function_vocabulary.json rather than fixing it a third time"* | wiring_audit reads families.HARM + the verbs inside its own definitions; challengeTypes no longer imply offence | **5 gates** in `tests/smoke.mjs` | ⛔ THE GATE WAS ASSERTING SOMETHING FALSE ABOUT WHAT A DEFENSIVE ABILITY IS. `claimsCombat` fired on a FIGHT\|DUEL\|DEFEND challengeType, so a WARD tagged DEFEND "claimed combat" and was then failed for teaching no offence. MEASURED before touching anything: 23 of the 42 offenders were flagged by challengeType ALONE — prism_sight, darksight, resonant_anchor, perfect_motion — reveals, shields and wards, correctly tagged as USABLE in a fight. challengeTypes answer WHERE a craft can be used; functions answer WHAT IT DOES, and only the second is a claim about harm. ⚠️ I DID NOT NARROW IT TO GO GREEN. The ratchet regressed 37→42 on Aevi's batch and the tempting move — weakening the gate that caught it — is the one that must never be made on my own judgement, so it was reported with the measurement and Aevi ruled (c): narrow the gate AND she reviews the 19 that remain. She also rejected (b) outright: "that would have you fix a bad test by corrupting content." ⛔ DERIVED, BECAUSE THIS WAS THE SECOND REPAIR OF THE SAME DRIFT. The audit's own comment records the first (SNG-147d, Aevi: the verb list omitted `hinder`'s canon words and so contradicted the canon it enforced). The vocabulary already GROUPS these — `families.HARM` is strike/break/hinder — so both the function set and the core verb list now come from the file, and a fourth harm verb is picked up with no second place to remember. ⚠️ AN HONESTLY-LABELLED SUPPLEMENT REMAINS: a rank's `grants` is PROSE, and prose reaches for "disarm", "stagger", "drive back" — offensive by any reading, present in no definition. Pretending the vocabulary could supply them would be the wrong kind of purity; what matters is that the half which CAN drift no longer does. ⚠️ AND THE LIVENESS IS GATED, NOT ASSUMED — "I derived it" is a claim like any other, and a derivation that quietly stops tracking its source is indistinguishable from a hardcoded list, which is how the hand-list survived two repairs. Ratchet locked at 19 so it cannot drift back to 37 while Aevi works the remainder. |
| `SNG-349` | *"(Erik) but skill points aren't used to deepen a craft anymore"* | five player-facing strings corrected; the dead paid-rank arithmetic removed; the claim gated | **6 gates** in `tests/smoke.mjs` | ⛔ HE WAS CORRECTING ONE LINE I HAD JUST WRITTEN AND FOUND FIVE. Depth is EARNED under ability-arch v2 — rank 2 lands automatically once a craft has been used enough, rank 3 is a defining moment the GM marks — and neither costs a point. Five separate strings still told the player otherwise, plus a stale docstring on the Level-Up window itself reading "one place to spend skill points. DEEPEN a craft you know (rank up)". ⚠️ THE WORST OF THEM FIRED EXACTLY WHEN THE QUESTION IS ASKED: at capacity the screen said "new points now deepen what you know" — and at capacity you cannot LEARN (that is what capacity means) and cannot BUY depth (it is earned), so the one moment the message matters it named the only thing points cannot do. MEASURED: `learnAbility` is the ONLY sink the app can reach; nothing in app.js calls `rankUpAbility` at all. What is actually true is that the points BANK, because the breadth cap rises +1 per level (2 at L1 → 13 at L12) — so they are deferred, not wasted, and that is now what it says. ⛔ THE DEAD PRICE WENT WITH IT: `rankRows` still computed a `rankCost` and a `canRank` reading `sp >= rankCost`, describing a purchase that has not existed since ability-arch v2 and is rendered nowhere. A calculation that describes a rule is not evidence the rule exists — the `martial_paths` lesson pointed at code instead of content — and dead pricing arithmetic is a standing invitation to re-wire the thing it prices. ⚠️ GATED ON THE CLAIM, NOT THE WORDING: "deepen" is a fine word (crafts DO deepen), so the pattern matches POINTS-near-DEEPEN, and it requires the true statement to be PRESENT — otherwise "no lie" is satisfied by saying nothing at all. It is also comment-aware, because my own comment explaining the removal named the dead expression and tripped the first version: a gate that cannot tell code from commentary about code punishes whoever documented the fix. ⚠️ LEFT STANDING AND REPORTED: `rankUpAbility` still charges skill points and is still exercised by the suite, while being unreachable from the app — a green gate over a path no player can walk. |
| `SNG-348` | *"(Erik) costs have risen — even my primary/tertiary mostly cost 2 … can we add a filter for buyable so I can see what I can get"* | skilltree node model carries cost/affordable/buyable from learnPointCost; a buyable-only chip on the learn list | **10 gates** in `tests/smoke.mjs` | ⚠️ THE COST IS NOT A BUG AND THE ANSWER IS NOW GATED so the question stays answered: cost = tierPrice × distance, and tierPrice is the ability's OWN levelReq (SNG-260 §D, Erik's dial — "a Tier-II costs 2, a Tier-III costs 3. Power costs more."). So a Tier-II costs 2 IN YOUR PRIMARY DOMAIN, at zero distance, with the cross-class multiplier never involved. MEASURED: only 72 of 311 crafts (23%) cost 1 point even at zero domain distance, and Tier-II is the MODAL tier at 119 — so "most cost 2" is the catalog's shape meeting the tier ladder, exactly as designed. ⛔ THE REAL DEFECT WAS THAT THE MODEL KNEW WHETHER A NODE WAS OPEN AND NOT WHETHER IT WAS BUYABLE, and those are different questions. `AVAILABLE` meant gates-met and under-capacity and said NOTHING about price, so the surface showed Erik a field of open crafts he could not afford — which is why the list felt broken when the pricing was working. Cost and affordability now ride on the node. ⚠️ AND THE FILTER READS THE SAME FUNCTION THE PURCHASE CHARGES (`learnPointCost`), never its own arithmetic — a filter with a second opinion on price drifts from the button the first time either moves, which is precisely the shape that put SIX copies of this calculation in the codebase before learnPointCost collapsed them into one site. The level-up list likewise hoists ONE `learnState(ab)` that both the filter and the row consult. ⚠️ THE COUNT SHOWS BEFORE THE TOGGLE IS PRESSED ("3 of 47"), because the number IS usually the answer — including when it is zero, where the chip says what to do instead rather than opening an empty list. |
| `SNG-347` | *"(Erik, from play) check out this newly minted NPC…"* | state.isDescriptiveNotName — the mint refuses a description as a name; unnamed is MARKED and named in play | **11 gates** in `tests/smoke.mjs` | ⛔ THE HINT WAS BEING USED AS THE NAME. `stubEntity` read `context.hint` — the generateRequest's description of WHAT TO MAKE, whose own contract example is "a tollhand at the lower gate" — and used it verbatim as the identity, cut at exactly 60 characters (the SNG-181/343 raw slice again). Erik's NPC was minted "someone tending the waystation fire—shelter-keeper, traveler" and the ribbon announced it IN BOLD, as a name. ⚠️ SNG-199 ALREADY FIXED THIS CLASS — on the REGISTRY path, where prettifyNpcName carries the words "a descriptive CLAUSE is not a name". The GENERATE mint never got the guard, so the identical defect walked in the other door. Counting the doors is not finding them. ⛔ AND THE EXISTING FUNCTION WOULD HAVE MADE THIS ONE WORSE, which is why it is a new validator rather than a reuse: prettifyNpcName's "already human-shaped" test requires a CAPITAL LETTER, so an all-lowercase description falls past it into the SLUG-PRETTIFIER and is title-cased into "Someone Tending The Waystation" — which LOOKS like a name, passes every downstream check, and is nonsense. A cosmetic pass standing where a validator belongs does not merely fail to fix bad input; IT LAUNDERS IT, which is strictly worse than leaving it visibly broken. That is now its own gate. ⚠️ THE REPAIR IS THE INTERESTING HALF, AND IT IS SNG-343'S PRECEDENT AGAIN. Three options: invent a name, delete the NPC, or mark them unnamed. Inventing writes canon the player never heard; deleting removes someone the fiction already met. So the description stays a DESCRIPTION, the person is marked `nameProvisional`, the ribbon renders them as prose rather than bolding a phrase into an identity, and the GM is told NOT YET NAMED with instructions to name them the moment the player would learn it — the only route to a REAL name that exists. The stub's own contract already said it: "never fabricates specifics it wasn't given", and a name is precisely such a specific. ⚠️ The detector is deliberately conservative (indefinite/anonymous opener · lowercase initial · a clause break · over five words) so it never rejects a legitimate epithet-name like "The Ashen Warden", which is gated explicitly. |
| `SNG-346` | *"(Erik) a level 1 should succeed 2/3 of the time at easy things, and fail 2/3 of the time at hard things"* | rules/resolution.json difficultyBands + resolve.normalizeDifficulty, one normalizer across all four doors | **12 gates** in `tests/smoke.mjs` | ⛔ ERIK'S DESIGN NEEDS NO BASE, WHICH IS WHY EVERY BASE I PRICED FAILED. Aevi named it exactly: "EASY BECOMES A BONUS rather than the absence of a penalty — a base lifts every band equally, so easy and hard stay 15 apart no matter how high you push it." He widened the SPREAD instead of raising the floor. Very easy +30 · easy +15 · normal 0 · hard −15 · very hard −30, every band 15 apart so a player can hold the whole ladder in their head. ⚠️ THE MIGRATION IS FREE AND THAT IS NOT A COINCIDENCE: the old vocabulary (0 routine / 15 hard / 30 very hard) IS the negative half of the new scale, so no in-flight turn and no save changes meaning — the design adds the positive half nobody could express rather than moving anything that existed. ⛔ THE HALF THAT WAS NOT OPTIONAL WAS THE PROMPT. gm.js said "difficulty: 0 routine, 15 hard, 30 very hard" — no easy, no very easy — so left alone this ships a five-band scale the narrator can address three bands of, and EVERY TASK THAT SHOULD HAVE BEEN +15 GETS TAGGED 0. That is what happened to Erik: a trained scout on open ground looking for ordinary supplies was tagged `hard`, a 30-POINT ERROR ON ONE CALL, and the reason his character read as a walking disaster. The vocabulary now teaches by example and carries Aevi's calibration rule — if nothing opposes the character it is not normal, it is easy — because the drift is ONE-DIRECTIONAL. ⚠️ AND THREE OF THE FOUR DOORS WOULD HAVE EATEN IT SILENTLY. sanitizeIntent read `Number(raw.difficulty)`, so a band became NaN and fell to 0 = normal: the feature would have shipped working in the resolver and flattened everywhere else, reproducing the exact drift the spec exists to fix. gambit.js validated `[0,15,30].includes(...)`, so a multi-step plan could never be easy. One normalizer now owns the field. Counting the doors is not finding them. ⚠️ RATIFYING THE MODEL FOUND A REAL DISCREPANCY, reported to Erik and Aevi rather than silently corrected: her L1 row reproduces EXACTLY (80/65/50/35/20, target 65/35 delivered), but her attr-5 and attr-6 rows are 5 and 15 points high because the model assumed attribute×10 stays linear — `attributeSoftCap` is 4, and every point past it pays +5, not +10. A master reads 75% on normal work, not the 90% claimed. Still far past today's 65% ceiling; the claim just needs restating. ⛔ GATED ON STRUCTURE, NEVER ON TUNING — monotonic ordering, even spacing, all four doors agreeing, legacy meaning preserved. `easy === 15` is Erik's dial and a gate asserting it goes red the moment he turns it, which this suite has already done twice. |
| `SNG-345` | *"(Erik, from play) Splarf is failing hard on lvl 1… ugh — and: every character can defend itself, no build required"* | engine/martial.js — martial_paths finally READ: baseline kit + form kits granted at creation and on login, outside caps | **16 gates** in `tests/smoke.mjs` | ⛔ THE CONTENT WAS COMPLETE ON 2026-07-07 AND NOTHING READ IT FOR A MONTH. martial_paths carried an `engineNote` naming its own implementation — "4 free zero-cost abilities at creation, powerSystem baseline, excluded from skill-point costs and caps" — and it surfaced only in the SNG-342 sweep, as one of two files that were REAL GAPS rather than reference docs. A field that describes behaviour is not evidence the behaviour exists. ⚠️ I MADE THREE MISTAKES BUILDING IT AND EACH IS A KNOWN SHAPE. (1) The alias matcher used `prose.includes("ent")`, which matches gentle/present/different/patient — handing a bark-and-timber combat kit to any politely-described human. That is SNG-331's `ties` → `location_affinities` bug reintroduced ONE FILE OVER, within the hour of fixing it; word boundaries now. (2) The reconcile step read `ctx.rules.martialPaths` and app.js passes `{content, profile}` with no `rules` — so it would have run every login, found undefined, returned silently, and GATED GREEN. PromisedButUnread, inside the commit closing PromisedButUnread; the gate now runs the step through the caller's real ctx shape, because testing the function alone would never have caught it. (3) `breadthUsed` excludes `native` but I nearly left `baseline` out — the floor is 4 abilities and the level-1 breadth cap is 2, so EVERY NEW CHARACTER WOULD HAVE BEEN BORN AT DOUBLE CAPACITY, able to learn nothing until level 5, which is the exact failure `native` already caused once. A floor that consumes the build it underwrites is worse than no floor. ⚠️ AND THE FLOOR IS NOT ERIK'S WHOLE COMPLAINT, WHICH I AM NOT PRETENDING IT IS: his screenshot was a PRESENCE roll at 10%, and a defense kit does not touch it. tests/success_curve.mjs reports the real curve — successChance starts at `let chance = 0`, so there is NO base constant and "base 40" was only ever what attribute×10 pays a 4. Rested, trained AND equipped, an attribute-4 character reads 55%; a maxed 6 reads 65%. Nobody is ever reliably good at anything. Whether to add a base, steepen the multiplier, or soften exhaustion at low totals is a REPORT for Erik and Aevi — three shapes priced, none applied, because SNG-280 forbids me choosing the number. |
| `SNG-344` | *"(Aevi) neither is canon, and that's the actual answer — they're not duplicates. THE PAIR IS CANON"* | canonPairing stamped in BOTH files; kind promoted to a closed vocabulary in rules_classification.json | **9 gates** in `tests/smoke.mjs` | ⛔ "WHICH IS CANON" HAD NO ANSWER AS ASKED. Zero ids in common and they key differently (parts:[a,b] vs braidKey "a+b"), so neither was a stale copy: braid_recipes (7, LOADED) is a NAMING table with no mechanics; combination_recipes (56, DARK) is a MECHANICAL table with effect/cannot/functions/domains. One names, the other resolves — so the live game can tell a player their braid is called Shatterlight and CANNOT TELL THEM WHAT IT DOES. Both stamped canonPairing so nobody asks again. ⚠️ RATIFYING IT SURFACED WHAT THE ID COMPARISON COULD NOT: ids were disjoint, but THREE OF THE SEVEN PAIRINGS ALREADY EXIST IN BOTH under different names — Undying Ledger = the_double_register, Shatterlight = the_sounding, The Hollowing Sight = the_counted_end. Comparing ids proves nothing about a table keyed on PARTS; the crosswalk is 3 naming collisions to resolve plus 4 blanks, not 7 blanks. ⛔ AND THE LESSON, WHICH IS THE DURABLE HALF: the old gate skipped any file whose `kind` wasn't "rules", and Aevi had authored `emergence`, `world_structure`, `social_mechanic_spec` — choosing descriptive words because they read better. Her words: "a field I treated as a label was load-bearing for a gate, and MY ACCURACY IN NAMING A THING IS EXACTLY WHAT REMOVED IT FROM THE CHECK. That is oneWay from the other side: there I trusted authored text to DESCRIBE engine behaviour; here I authored text that CHANGED engine behaviour without knowing it did. IN A CONTENT-DRIVEN ENGINE THERE IS NO SUCH THING AS A PURELY DESCRIPTIVE FIELD." The vocabulary is now CLOSED — an invented word FAILS the build instead of silently exempting a file, verified by declaring kind="cosmological_note" and watching it go red. ⚠️ THE CROSSWALK LANDED AND DRIFTED TWICE INSIDE AN HOUR, BOTH TIMES BY ITS OWN AUTHOR. Aevi renamed two recipes without updating the braid pointers, caught it, and added a write-time assertion — then her enforcement rule ("a braid displays its mechanical recipe's name") silently overwrote her own judgement call that Shatterlight beats "The Sounding", which she named as its own shape: an invariant enforced blindly will undo a decision it knows nothing about. ⛔ AND A THIRD INSTANCE SHE DID NOT SEE, because HER ASSERTION HAD A DIRECTION: she built pointers BOTH ways and checked one, so the reverse links kept the pre-rename names — `the_counted_end.braidName` still read "The Counted End" while the braid displayed "Pale Reckoning". A bidirectional crosswalk needs a bidirectional check. Also repaired: `alsoKnownAs` was a COMMA-JOINED STRING on three braids and absent on four, so `.map()` throws, `.length` counts characters, and the de-duplication her own fix depends on is undefined — now an array everywhere. ⚠️ ALL OF IT NOW GATES IN THE SUITE RATHER THAN THE AUTHORING TOOL: a write-time assertion protects the author who runs it, and cannot re-run when the OTHER file changes, which is exactly how a cross-file pointer goes stale. The two duplicate mechanical names ("The Harbored Flame", "The Meaning-Engine") are RATCHETED, not gated — which one keeps its name is Erik's content call, and a gate would force me to answer a question that is not mine. |
| `SNG-342` | *"(Aevi) a ratchet: every file in provides.rules must have a loadRule call, or sit on a declared list with a one-line reason"* | content/packs/core/rules_classification.json — the declaration; content_ci.mjs enforces it; smoke.mjs gates ARRIVAL | **3 gates** in `tests/smoke.mjs` | ⚠️ THE OLD GATE REPORTED ONE ORPHAN WHILE TEN FILES WENT UNFETCHED. It skipped any file whose own `kind` wasn't "rules" — and `kind` is free text the author typed, so nine files opted out by declaring `emergence`, `world_structure`, `social_mechanic_spec`. Aevi: "reference doc and forgotten wiring are indistinguishable from outside." They were indistinguishable from INSIDE too: the escape hatch was a string with no vocabulary behind it, and a COUNT (KNOWN_ORPHAN_RULES = 1) cannot tell you WHICH. ⛔ CLASSIFIED, NOT WIRED — Aevi's own constraint: "a file wired without a consumer that wants it is the same failure with more steps." Four are permanent design canon, two are specs for unbuilt features, three already have consumers by another door. TWO ARE REAL GAPS and stay LOUD every run: martial_paths (baselineDefense is a mechanic no code honours) and combination_recipes (56 recipes parallel to the LOADED world/braid_recipes.json — which set is canon is a content decision, not mine). ⚠️ AND THE ARRIVAL GATE IS MY OWN REGRESSION, CAUGHT LATE: my SNG-331 resolver fix (exact filename, so `ties` stops matching `location_affiniTIES`) silently emptied emergence — there is no rules/emergence.json, the content lives in emergence_recipes.json, which only the substring matcher found. 21 recipes fell to a `{recipes: []}` fallback and every gate stayed green for ten versions, because every gate asked whether the file was declared, registered, and well-formed. NONE ASKED WHETHER THE CONTENT ARRIVED. A fallback is not a load; reachable is not arrived. |
| `SNG-343` | *"(found in play by Erik) there are also slices cutting off text"* | personalArc.js — both store-time caps removed; reconcile 26 flags what was already severed | **6 gates** in `tests/smoke.mjs` | ⚠️ BOTH SLICES RAN AT STORE TIME, so the rest was never written down and no re-render brings it back — six severed strings in Splarf's live save, ending mid-word: 'it will be slow, inglorious, and m'. ⚠️ AND IT IS SNG-152 §5e's OWN BUG IN A FILE THAT SWEEP NEVER COVERED: same cut, same 200, same discovery route — a player read it on screen. Aevi's tell is the sharp part: every legitimate cap in this codebase carries a `// prose-cap-ok` marker for genuinely internal strings, and these two never did, because they are not internal — they are the quest the player reads. If length ever needs limiting it belongs at RENDER time, where it is reversible. ⛔ THE REPAIR CHOICE IS THE INTERESTING HALF. Three options existed: regenerate the quest, mark the fields incomplete, or leave them silent. REGENERATING WOULD REWRITE CANON THE PLAYER HAS ALREADY READ AND MAY HAVE ACTED ON — the quest they are halfway through would quietly become a different quest, which is a worse harm than a broken sentence. Silence was the worst. So it is flagged — and flagged TO THE GM, not to the player: a visible '[truncated]' says the game is broken and leaves the sentence just as broken, while a GM that knows the text is severed can finish the thought in play, which is the only route back to a whole quest that exists. ⚠️ GATED BEHAVIOURALLY, on the round trip through `sanitizePersonalArc`, not on a source pattern — a regex would prove a line was deleted, never that the text survives. |
| `SNG-341` | *"it progressed basically 1 stage per beat… if you can learn, obtain, and deliver the required objectives in 3 beats it's not really a quest"* | quests.js:stageRequirementsMet — requires[] is the gate; condition stays the player-facing sentence | **16 gates** in `tests/smoke.mjs` | ⚠️ A STAGE HAD NO REQUIREMENT AT ALL. `condition` is prose and nothing ever parsed it, so a stage was complete when someone SAID it was — one narrative beat that gestured at the objective closed it, because there was nothing on the other side to disagree. Three beats finished a three-stage quest because the structure was never load-bearing. ⚠️ AND THE SCHEMA HAD PROMISED OTHERWISE: `condition`'s own description read 'ENGINE-TESTABLE: place reached / person spoken to / thing obtained' — a contract written and never implemented, the same shape as `oneWay` one ticket earlier. Corrected in place rather than left to mislead the next author. ⛔ `beats` IS SITUATIONAL AND MUST NOT BECOME THE DEFAULT (Erik: "don't make beats a standard go-to") — a floor applied everywhere is a TIMER, which makes a fast quest slow rather than making any quest denser; a thin stage is fixed by giving it a real requirement, never by making the player wait. It counts from when the STAGE became current, or a late stage inherits a debt it never incurred and opens already satisfied. ⛔ NO requires[] MEANS MET: every quest authored before this has none, and refusing them would break every live quest in every save to enforce a rule their content never agreed to. ⚠️ AND THE REFUSAL NAMES THE GAP, in the GM prompt as well as the return — a stage the engine silently keeps refusing is indistinguishable from a stuck quest, while 'the clerk still has not seen the filing' is a scene. ⛔ SNG-341b — AND THE PROMPT HALF IS WHAT MAKES THIS REAL: `requires[]` made stage dependency POSSIBLE, only the generated-quest prompt makes it HAPPEN, since three independent stages read as three errands even with a requirement on each. Aevi authored and registered `rules/quest_structure.json` — carrying the stageChain law ('each stage must need something the stage before it produced') and the routeReveal rule ('a route's LABEL may be visible; its REASONING may not') — and it reached nothing. The other three legs are now in: loaded, destructured in the SAME array, merged, and surfaced in gm.js where quests are made. Gated on the PROMPT CONTENT rather than on the merge, because a rule that reaches `rules` and not the model is the same bug one layer up. |
| `SNG-340` | *"character creation backgrounds are MEANT to provide permanent aptitudes… remember repeatedly earned attributes stick around longer too"* | playerprofile.js — provenance, reinforcement and one-way as three separate questions | **7 gates** in `tests/smoke.mjs` | Aevi's model, and the framing is the whole value: durability is not one property but THREE questions `fadingAptitudes` had collapsed into one. ⛔ PROVENANCE — a background aptitude says where you came from, not who you currently are; you do not drift out of having been an orphan. ⚠️ REINFORCEMENT is Erik's addition and it is what makes this a model rather than an exception: provenance hands you permanence at creation, reinforcement is how you EARN it afterwards, so a thing you have come back to four times is who you are and the system agrees. ⛔ ONE-WAY IS NARROWER THAN IT READS — not 'never fades' but 'once faded, NEVER RE-EARNED', so it is enforced at the RE-EARNING gate and never at the fading one. ⚠️ THE PROVENANCE FIELD ALREADY EXISTED: `grantedAptitudes` has been written since SNG-113, labelled 'lineage provenance for the UI', and both decay functions ignored it — so this reuses what every save already carries instead of the new `aptitudeSource` map the spec asked for, and no migration is owed. ⚠️ AND THIS TICKET EXISTS BECAUSE OF A MIRRORED ERROR WORTH KEEPING: Aevi read the authored `oneWay` field and reported the behaviour it DESCRIBES as fact, in a spec, when nothing read it — the inverse of the reader-with-no-writer bug she had been catching all week, pointed the other way. Her own correction also stands: shadow (+6/−3) and naive (+5/−3) are both NET POSITIVE, zero of 40 backgrounds have a net-negative pair, and the training tables were the real gap. |
| `SNG-339` | *"(Aevi, from Erik's play) a walking disaster — a -15 on a base 40 success is rough. A competent character attempting a routine task should usually succeed"* | inventory.js:skillBonus/startingSkills/practiceSkill — training on the action-tag vocabulary the gear already uses | **14 gates** in `tests/smoke.mjs` | Erik stopped Aevi proposing a flat +25 base — 'you are inventing a new system that we already have numbers and bonuses for' — and he was right. ⚠️ VERIFIED AND WORSE THAN THE SPEC: `character.skills` has no writer, and `action.skillId` has NO WRITER EITHER and no vocabulary was ever defined for it, so the skill term was not dormant but STRUCTURALLY UNREACHABLE — up to 10 points a rank that no character could ever hold, including Silas Weir at level 29. ⛔ ONE CORRECTION TO THE SPEC: `equipmentBonus` reads `character.INVENTORY`, not `equipped` — there is no equip step and the field she cites has no reader either. It DOES fire (measured: 5 points via Traveler's Pack on Silas). The real equipment gap is different and sharper: of 50 items minted in play across every save, ONE carries bonusTags (2%), against 21 of 33 authored (64%) — items born in the fiction are mechanically inert. ⛔ TRAINING KEYS ON THE ACTION TAGS THE GAME ALREADY HAS (53 of them authored across the item catalogue) rather than a ninth vocabulary, so a background's training and a trade's tools answer the same question in the same words. Best-skill-only, never the sum, or a broad character is strictly better than a deep one at everything. ⚠️ IT COUNTS USES, NOT SUCCESSES: rewarding only success makes the already-good better and leaves the struggling character exactly where this ticket found them. §4 IS THE ANTI-RECURRENCE: `add()` drops a zero-valued term, so a character with no training and no gear saw NO LINES for either — silence that reads as 'does not apply to me'. Both terms are now always shown. ⚠️ AND THE GRANT ONLY FIRED AT CREATION, WHICH REACHES NOBODY WHO ALREADY EXISTS — Erik asked for Splarf to stop failing and Splarf was made before the tables. Reconcile step 25 grants an existing character what creation would have given them, never lowering a rank play has already earned. Measured on Splarf (orphan + numinous): stealth/survival/focus/ritual at rank 1, and a stealth action goes 40% → 50%. |
| `SNG-335` | *"add an option to save an image locally — that would preserve it even if the url vanishes"* | art.js:imageFileName/imageExtFor + a Save control on the lightbox that writes to disk | **5 gates** in `tests/smoke.mjs` | ⛔ THIS IS THE ONLY THING THAT ACTUALLY PROTECTS THE PICTURE. Removing the gallery cap (SNG-332) keeps the ENTRY forever, but an entry is a URL — if the host expires it, the record survives and the image does not. A file on the player's own disk is outside anything this app can lose. ⛔ AND THE BYTES NEVER REACH THE SAVE: base64 in `character.gallery` would be ~1.3× the image per picture against a ~5MB localStorage budget that the save ALSO syncs to GitHub, so a handful of kept images would break SAVING — a far worse failure than a dead link. ⚠️ The filename is the whole value of a saved file (`image_47.png` in a downloads folder is junk), so it is built from the caption the player already read under the picture. |
| `SNG-332` | *"remove the cap on images too — that's local storage and I don't want good ones dropping into thin air"* | art.js — GALLERY_CAP is Infinity; capGallery keeps the smart-eviction rule for an explicit cap | **2 gates** in `tests/smoke.mjs` | ⚠️ SAFE FOR A REASON WORTH MEASURING RATHER THAN ASSUMING: the gallery stores REMOTE URLS, not image bytes — across every save on disk, 125 entries, ZERO data-URIs, zero inline bytes. An entry is a few hundred bytes of metadata, so the cap of 240 was protecting ~100KB and costing a player their older art. ⛔ AND IT HAD ALREADY BEEN WRONG ONCE: 48 dropped art (Erik: 'I don't see the ones from before') and was raised to 240 — the same bug with a bigger number, waiting for a longer game. A limit that keeps having to be raised is a limit that should not exist; same shape as `knownPlaces`, a cap on a RECORD rather than on a log. ⛔ THE QuotaExceededError SEEN IN TEST OUTPUT IS NOT THIS: it comes from `preserveRecovery`, which is already guarded (prune first, write inside a try, evict harder and retry once, fail quietly) precisely because a safety net must never be the thing that breaks the app. The gallery was never the pressure. |
| `SNG-331` | *"(found while wiring Erik's ties-as-facts request) rules.ties held the location-affinities table"* | state.js:rulePath — match the FILENAME, never a substring of the path | **2 gates** in `tests/smoke.mjs` | ⛔ THE NASTIEST DOOR IN THE PromisedButUnread FAMILY SO FAR, and it is not an unread field — it is a READ PAST one. `rulePath` was `.find(r => r.includes(name))`, and `"rules/location_affinities.json".includes("ties")` is TRUE — affini-TIES. location_affinities is registered earlier, so `loadRule("ties")` returned it: registered ✓ loaded ✓ destructured into the right name ✓ merged ✓ — and it was THE WRONG FILE. Aevi reported `rules.ties` as authored-with-zero-consumers; the truth was worse, since the consumer would have read the wrong table. ⚠️ EVERY CHECK WE BUILT FOR THIS FAMILY ASKS WHETHER THE WIRING REACHES SOMETHING; NONE ASKED WHETHER IT REACHED THE RIGHT SOMETHING — `wiring_shape` counts names against entries and passed, and the name/entry pairing was in fact correct. The resolver is fixed rather than the filename, because any short name inside a longer one is the same trap waiting (`charges`/`surcharges`, `set`/`offset`). Found only because Erik asked for NPC kin to be saved as facts, which sent me to read a file I had never had reason to open. |
| `SNG-330` | *"(found in PLAY by Erik) I was connected to the place I wanted to go, but no Travel button"* | state.js:canTravelBetween — reachability is symmetric; placeEdges persists the player's own roads; reconcile 24 restores the lost ones | **7 gates** in `tests/smoke.mjs` | Aevi's trace: the map read ONE array (here's own `connections`) and never asked whether the DESTINATION lists here. Harmless for authored content — all 118 authored locations are reciprocal — and fatal for minted ones, because `mintTransitLocation` writes both edges but only one can persist: `new → here` lives on `generated.location`, while `here → new` mutates AUTHORED content, which is shared and never saved. After a reload the place was on the map, in knownPlaces, remembered by the fiction, and missing from the one array the button reads. ⛔ THE SYMMETRIC READ IS THE REAL FIX AND `placeEdges` IS THE BELT: making the READ symmetric renders the whole class of one-directional edge harmless including ones nobody has thought of, and persisting the player's own roads repairs what was already lost. ⚠️ TWO READ SITES, NOT ONE — the defect named app.js:6645 and there was a second at 6620 doing the same thing. ⚠️ AND A SECOND BUG FOUND ALONGSIDE IT, worse than reported: the `knownPlaces` cap was 80 against an atlas Aevi had just grown to 118, so a well-travelled character SILENTLY FORGOT the oldest place they knew — and `isKnown` gates naming, description and map labelling, so somewhere from their first hour became 'an unknown place' again. Forgetting where you started is the worst possible eviction order. |
| `SNG-329` | *"(found in PLAY by Erik, first real play-leg) the current location renders [object Object]"* | state.js:locationRefToString + a mint that refuses, and reconcile step 23 for the saves already carrying it | **10 gates** in `tests/smoke.mjs` | ⚠️ THE FIRST DEFECT FOUND IN REAL PLAY, and it had been landing corrupt records for longer than the session that found it. `moveTo.location` may itself be an OBJECT; `String(ref)` made it the literal text '[object Object]', slugged it to `gen-object-object`, TITLE-CASED it to '[Object Object]', and MINTED IT INTO THE SAVE — persisting, reloading, and feeding its own descriptionSeed back to the GM as context. THREE saves carried it (Splarf, Silas Weir, Cellaceron — two older than the play session), and Splarf was STANDING IN IT: `currentLocationId: 'gen-object-object'`, which is the header Erik was looking at. ⛔ THE TITLE-CASING IS WHY NO GATE CAUGHT IT: '[Object Object]' is a well-formed string with capitals and spaces, so every 'does it have a name' check passed it and it reads like a place — my own first detector scanned for the lowercase form and reported ZERO corrupt records across all three. ⛔ AEVI'S FRAMING IS THE FIX: a mint is a WRITE TO THE SAVE, so it must be the strictest gate in a deliberately permissive path, not the loosest. ⚠️ AND THE SUITE NARROWED THE REPAIR FOR ME: my first migration used the mint's wide check (which also catches a MISSING name) and deleted a legitimate SNG-216 fixture. Reconcile's own law is 'never removes or downgrades', so a migration that deletes must be scoped to exactly the damage — the artefact was never a real place and has nothing to restore; a nameless record is a different defect with a non-destructive fix. |
| `SNG-311` | *"if you get marked for a strike, you can also be chosen as warranting a guardian, or several… plus it gives a lot of use of the various hiding and warding skills"* | worldtick.js:guardiansFor — the retrieval rule pointed at the living, surfaced to the GM | **6 gates** in `tests/smoke.mjs` | ⛔ THE SYMMETRY WAS ALREADY IN THE MODEL AND THE PLAYER WAS THE ONE EXCEPTION: a marked FIGURE has drawn a guard since SNG-270 (`guardIntercept`, weight 3, 'standing still is its own cost'), and the player was the only marked party nobody could stand over. Closed with the rule the valley already runs on rather than a new one — `attemptRetrievals` picks who goes into the dark for you by 'someone who stood on the same side of something', highest rung first, and a guardian is that same sentence pointed at the living. That is what stops a guardian ever being a stranger the engine invented. ⚠️ 'VERY VIP' IS ARITHMETIC, NOT FLAVOUR: highest rung first means a legend standing still for you costs what a legend standing still always costs — they hold two fronts and one of them is now you. ⛔ AND IT IS NOT SAFETY. The cost line is load-bearing and the GM block says so twice: a player who accepts a guardian is SPENDING SOMEONE. An absence is reported as a situation rather than a blank, so the GM plays the emptiness instead of quietly manufacturing a rescuer — which is where Erik's hiding and warding skills come in, in a scene the player plays rather than a roll the world makes. ⛔ LIKE SNG-310 IT RESOLVES NOTHING: it says who put themselves in the way, never whether they were in time. |
| `SNG-310` | *"yes the player can be struck, but that event is a GM narrated encounter. The fact that someone is out to get you triggers it though"* | worldtick.js:threatToPlayer — the world engine MARKS; gm.js narrates | **7 gates** in `tests/smoke.mjs` | Aevi's open question from the third-action spec, closed by Erik: the back line this system models includes a party's own healer. ⛔ THE LOAD-BEARING RULE IS THAT THE ENGINE MARKS AND NEVER RESOLVES — every other strike settles offscreen through resolveEpicClash because both parties are offscreen; one aimed at the PLAYER cannot, because resolving it would decide a fight the player was never in. That is Design Law 1, and it is the difference between 'the world can reach you' and 'the world plays you'. The player joins the defending side's WORKING pool for mark selection ONLY — never `living`, never `leaning` — so standing on a front makes them reachable without the offscreen world deciding anything else about them. ⚠️ THE TWO KINDS DIVERGE HERE AND IT FALLS OUT OF THE MODEL RATHER THAN BEING WRITTEN FOR THE PLAYER: a crusade is DECLARED so its sender may be named; a quiet strike is not, so the GM knows and the player does not. Everything that makes it cost something already existed — `aggressorKind: assassin` is the highest slain weight in the incapacitation table, the `grave` band forces a warning and a Decline into the offer, and the death ladder catches them after. ⚠️ THE RATCHET CAUGHT IT MID-BUILD: `threatToPlayer` was exported with no consumer, which would have left the sharpest consequence in the game as a field nobody reads. It lands in the GM prompt now, and the registry's own gate proves it. |
| `SNG-309` | *"there is a way to die… make sure all the encounters could get you killed. We need an incapacitation system — you wake up and the aggressor is gone with your gear, your companion revives you, you were slain by an assassin, but your party was able to bring you back to life after 27 days"* | engine/incapacitation.js — health<=0 is an INCAPACITATION with an outcome; a slain player enters the same death.js ladder as any figure | **13 gates** in `tests/smoke.mjs` | ⚠️ ERIK WAS RIGHT AND I HAD REPORTED THE OPPOSITE. I said 'the engine never kills a player', quoting encounters.js line 6 — which describes the DEFAULT, not the rule: app.js has always set `character.dead = true` on a `lethal` def. What was true is that death was almost UNREACHABLE — 2 of 19 encounter defs lethal, 0 of 96 random encounters, 0 of 7 bestiary — so a player could be killed by a wild boar or a greatcat and by nothing else in the game. The mechanism existed; the coverage was two animals. AND IT WAS A TERMINUS: `character.dead` makes the roster say 'their story is over' and refuse to load, contradicting death.js's own model (death is a STATE at a DEPTH with a road back) whose header names 'player-death UX' as the deferred ROUND 2 piece. ⛔ SNG-280: weights key on INTENT, never morality — a heroic and an abyssal duelist behave identically because a duel is a duel. ⚠️ TWO REAL BUGS FOUND BY GATES THAT ASSERTED A POSITIVE: (1) the player's death was stamped with `character.clock.day` while `deepenDeaths` runs on `absoluteWorldDay` — two different clocks subtracted from each other, the same units trap as stepping a harness by hours; (2) the deepening pass walked the roster and the NPC registry and stopped, so a dead player would never sink and never seal — permanently retrievable, and 'your party can still come' would have raced nothing. |
| `SNG-306` | *"striking isn't just about the back line — between arc pushes there are ever present assassination risks, duel to the death challenges etc. we can use these to keep the Mythicals under control"* | worldtick.js:planChallenge — standing high draws challengers, resolved through the one injury model | **4 gates** in `tests/smoke.mjs` | THE LADDER HAD A FLOOR AND NO CEILING: deeds only accumulated, and the only way down was to stop caring entirely, so mythics went 1.0 → 1.8 → 13.5 → 20.3 across 1/2/4/8 world-years. Erik's shape beats a decay term because it is a STORY — standing high is what draws people who want what you have. ⛔ SNG-280: the rate is keyed to the RUNG and nothing else; a mythic of the Maw and a mythic who has mended the same wall for forty years are called out identically, and the gate proves it by rate-testing a saint against a horror. TUNED TO ERIK'S TARGET ('1/4 the traditions should have a mythic in play'): at the authored rates, 7.3 of 27 traditions hold a living mythic against a target of 6.8 — see `node tests/world_presets.mjs target`. |
| `SNG-306b` | *"the successors have home lands — it's just that the MOMENT mints them in the game"* | worldtick.js — both death-mints survive, and both carry where the figure is FROM | **5 gates** in `tests/smoke.mjs` | ⚠️ I GATED THE WRONG THING FIRST AND ERIK CAUGHT IT. Reading 'they don't come from the field they died in' as 'delete the battlefield mint', I cut `casualty_survivor` and wrote a gate asserting it was gone — the opposite of the requirement, and a green gate that would have locked the mistake in. His correction: 'I didn't mean that no one is minted in the battle — they should be. I meant the successors have home lands; it's just that the MOMENT mints them.' MINTING IS WHEN SOMEBODY ENTERS THE STORY, NOT WHEN THEY COME INTO EXISTENCE. Both mints restored, both now carry a homeland. ⚠️ AND TWO REAL BUGS FELL OUT OF ASSERTING A POSITIVE: `casualties[].loser` is an ID, not a name — my `c.loserId` read a field that does not exist, so every battlefield death resolved to no origin (caught by the homeland gate, which an absence-check could never have caught), and the same slip had been printing raw ids into epithets ('the one who outlived sister_alder') since the mint was written. ⛔ TRADITION IS STANDING IN FOR HOME AND THAT IS A STOPGAP: `homeLocation` is the right key, authored on 5 of 66 with 1 of 6 values resolving to a real location. ⛔ POPULATION SIZE IS A SEPARATE QUESTION WITH ITS OWN DIAL (`mintRate`) — conflating 'where are they from' with 'how many are there' is what produced the over-correction. |
| `SNG-304` | *"a streak of holding could give an edge… something that builds to a point. It would get dropped down if interrupted"* | worldtick.js — careHeld streaks, holdEdge on push, and the heldTheLine deed | **9 gates** in `tests/smoke.mjs` | Aevi's diagnosis: the deed ledger had seven sources, six combat-shaped, and the only non-combat one paid for SACRIFICE (holding on a pass that cost you your own time), never for work — 'the ledger rewarded the amplifier and ignored the engine'. This is SNG-300's open finding closed by content, and it CLOSES THE GAP: measured 2026-08-05 over 4 worlds × 4 world-years, mean rise rate is 58% for traditions that seek fights and 56% for those that rarely do, against SNG-300's marcher 50% / stillhold 8%. Stillhold specifically went 8% → 58%. ⛔ SNG-280 CHECK PASSED: every tradition earns it — the top earners span threnodist (0.6) to abyssal (1.5) — because it rewards CONSTANCY, which is available to everyone and characteristic of nobody. ⚠️ I BUILT THE STRONGER READING FIRST and measured it rather than shipping it: paying every 5 passes instead of once made heldTheLine 41% of all deed credits against arcContestWon's 11% and pushed every tradition to a 78% rise rate, because a 185-pass hold pays 37 times. The default is Aevi's spec as written; `deedRepeats` is the dial. ⛔ REACHABILITY IS REPORT-VERIFIED, NOT GATED — `node tests/holding_effect.mjs` is what proves the streak actually reaches its threshold in a live world; the gates prove the arithmetic and the dial. |
| `SNG-303b` | *"the third action — reconcile what was built against the staged spec"* | worldtick.js:planStrike + currentCares — the two kinds, their two prices, and the disposition that decides who does which | **12 gates** in `tests/smoke.mjs` | ⚠️ THE RECONCILE FOUND FOUR DIVERGENCES AND THE FIRST INVERTED THE MECHANIC'S PURPOSE. The striker was drawn from the ENGAGED pool, so a figure fought a duel AND sent a knife in the same pass — the 'MUST NOT BE FREE' the spec warns about — and a side had to HAVE someone in the melee to strike at all, which locked umbral/veilwright/stillhold (engage 0.4/0.4/0.15) out of the mechanic built to give them a role, while the marchers who already dominated the fighting got it as a free extra action. Also: `strikes` disposition existed only in the spec, only one of the two kinds was built, and neither cost existed. ⛔ SNG-280: 'the most hated worker' is built as POSITION, not merit — a crusade fires only on the crusader's own `wantArcId`, so offence is distance from what you want and every tradition can feel it. ⚠️ SNG-303c — AEVI AUTHORED BOTH TABLES AND THE ENGINE STILL COULD NOT READ THE KINDS: she wrote `{quiet:[...], crusade:[...], either:[...]}` at `arcResponse.kindByTradition` while this module read `{tradition: 'quiet'}` at `arcResponse.strikes.kindByTradition` — a miss on BOTH path and shape, and the fifth writer/reader failure of the week. THE READER MOVED, because her shape is the better one: a list-per-kind is how a person writes this, and it expresses `either` (a tradition that does both), which a tradition→kind map cannot say at all. `either` resolves by circumstance rather than a coin — they DECLARE over the arc they most want and go quiet elsewhere. Live: 8 quiet · 8 crusade · 11 either. ⛔ SUPERSEDED NOTE: `byTradition` and `kindByTradition` were both empty, so every tradition strikes alike and every strike is quiet — `strikeCoverage()` reports it and the crusade path is unreachable until Aevi authors the lists. |
| `SNG-270b` | *"death isn't permanent necessarily… there are levels of death written in the lore. we need to use them"* | worldtick.js:attemptRetrievals + death.js:resolveRetrieval — someone who shared a care goes after them and pays a front to do it | **4 gates** in `tests/smoke.mjs` | `resolveRetrieval` had existed since SNG-209 and ONLY author mode ever called it. 12 world-years: 33.7 attempts · 17.8 returns · 10.2 sealed. Rates are content dials (`retrievalRate`, `retrievalOddsByDepth`) — the numbers are Erik's call, the mechanism is the deliverable. |
| `SNG-270c` | *"we should have quests to retrieve for NPCs"* | worldtick.js records the asker; death.js:reachableDeadForGM carries it; gm.js frames them as a quest-giver | **3 gates** in `tests/smoke.mjs` | the dead were already listed for the GM — as atmosphere. Nothing said anyone wanted them back, so there was nobody to do the asking. |
| `SNG-269b` | *"what about new NPCs growing into legends/epics?"* | worldtick.js:mintFigure — entry at riffraff/notable from deaths, the rungs left empty as the inflow | **7 gates** in `tests/smoke.mjs` | the roster had never grown: no `figures.push` anywhere, so attrition was one-way and a long-simulated world emptied out. 12.2 minted per world over 12 world-years. |
| `SNG-269c` | *"the ones that stay the longest are the true legends"* | worldtick.js:advanceStandings — tier becomes an EARNED position held in world state, read everywhere through tierOf() | **7 gates** in `tests/smoke.mjs` | 3.8–7.5 NEW legendaries per world over 12 world-years, and different ones in every run. |
| `SNG-266a` | *"P1a — every encounter awards ZERO XP (Aevi's work order)"* | content/packs/core/rules/encounters.json, registered + merged over the inline table; the read falls back to `default` | **1 gate** in `tests/smoke.mjs` | the order's premise was half right: duel/challenge/puzzle DID pay from an inline block in resolution.json. Everything else — fled, walked away, incapacitated, any later type — hit an undefined entry and paid nothing. |
| `SNG-266b` | *"P1d — a scene runs forever while forgetting its own beginning"* | gm_registry.js:scenePacingDetail reads a true beat count; app.js closes the scene at the hard rung | **5 gates** in `tests/smoke.mjs` | the signal read `sceneTurns.length`, which is `slice(-40)` bounded STORAGE — so pressure to close plateaued exactly when it should have become irresistible. |
| `SNG-271` | *"Erik's own fight log — a downed player still took their bonus action"* | app.js — incapacitation is checked on its own, not off the encounter's `ended` flag | **6 gates** in `tests/smoke.mjs` | gated only — no standing measurement |
| `SNG-275a` | *"the Arcs don't necessarily consume all the attention for the NPCs — they probably spend a fair amount of time just living their lives"* | worldtick.js:spendAttention — a personal claim is held back before the arcs are served; a crisis can borrow it, and the borrowing is recorded | **6 gates** in `tests/smoke.mjs` | MECHANISM live, CONTENT open. A probe world-year: 47 figures kept their own time, 0 of them have a life AUTHORED, 20 spent it on a crisis instead. ⛔ The engine will not invent a family — that is authorship, and an invented relative becomes canon the moment a narrator says it. `personalVerbs` / `interests` / `kin` are the fields; `ws.personalCoverage` counts the gap so it is a number rather than a silence. |
| `SNG-275b` | *"(implicit) — the tuning dials Erik and Aevi own must actually be turnable"* | content/packs/core/rules/arc_response.json — registered, loaded, merged; 21 dials + the promotion ladder | **2 gates** in `tests/smoke.mjs` | ⚠️ `rules.arcResponse` and `rules.tierLadder` DID NOT EXIST. The engine read them for weeks, so every dial ran on a hardcoded fallback and none could be turned without editing engine source — while I kept saying 'that is the dial, the number is Erik's call'. A reader with no writer: the fourth door. Authored at exactly the old fallbacks, so behaviour is unchanged and only reachability moved. |
| `SNG-272bg` | *"MECHANICS: No fixed challenge affinity. (Erik's screenshot — the sheet lying about a background that works)"* | app.js:backgroundById — one reader, normalising legacy ids and shouting on a true miss | **5 gates** in `tests/smoke.mjs` | Aevi's find: all 40 backgrounds carry real mechanics; the CHARACTER carried `community-organizer` and every authored id is snake_case. `\|\| {}` then failed four ways at once — tooltip lied, the SOCIAL edge never applied, `banner` was never granted, and seedInnateSubstrate read the same empty record. ⚠️ OPEN FOR AEVI: whether an existing character is BACKFILLED the aptitude they were owed is a call on a live player's sheet, not mine to make silently. |
| `SNG-276` | *"they have the arcs on their chronicle, but not who's doing what to them"* | worldtick.js:arcPeopleView + worldPeopleFooter — pure readers; app.js:renderWorldTab — THE WORLD tab | **13 gates** in `tests/smoke.mjs` | Aevi: 'the sim already knows the story. Nothing surfaces it.' `arcContests`, `arcCasualties` and `arcVacancies` had all been written and never read — collected-then-discarded, the seventh door, across five systems at once. Building it caught a live instance of its own bug class: only 2 of 3 character renders wired the tab bar, so the new tab was DEAD on the Traits screen. |
| `SNG-279` | *"promotion on DEEDS, on a scale players can SEE — today no player ever sees a single promotion"* | worldtick.js:creditDeed + advanceStandings — time becomes a floor, deeds become the gate; rises are news with attribution | **9 gates** in `tests/smoke.mjs` | Aevi measured the thing that mattered: the years-only ladder needed 15.5 world-years riffraff-to-mythic — ~2,200 player-hours — so the earned-tier system I built was, in play, INVISIBLE. Ladder 4/10/22/70/170 SWEPT (tests/deed_ladder_sweep.mjs): 4.5 rises in a 40-hour run and a mythic in 1 world of 6 at 180 hours, the only shape passing both of her tests. ⚠️ `spreadPerHop` cannot fire — reputation.js carries `spread` and its own header says nothing populates it yet; her table lists it as ‘already exists’. |
| `SNG-281` | *"(Aevi's deed table listed “a deed that SPREAD” as already existing — it did not)"* | reputation.js:spreadDeeds — one hop per pass, reach capped by the deed's weight; the world tick is the writer | **5 gates** in `tests/smoke.mjs` | `recordDeed` initialised `spread: []` and NOTHING in the repo ever appended to it, so every reputation query answered from the single community where a deed happened. The comment beside it said spread was ‘the world-tick’s job (v0.3)’ and that job never landed. Found from the far end: it was one of six promotion sources, dark. ⛔ Reach is magnitude, never merit — DIRECTIVE SNG-280 applies to how far news carries, not just to what scores. |
| `SNG-282` | *"the player's deeds and quest resolutions spread just like NPCs"* | worldtick spreads the character as a bearer; quests.js:resolveStructuredQuest records the resolution as a deed | **7 gates** in `tests/smoke.mjs` | ⚠️ CORRECTED AFTER READING THE REAL SAVES. The player was ALREADY spread — `runWorldTick` has done it since v0.5.0 and three tests gate it. I missed it (looked in reputation.js, which only READS `spread`; grepped for `recordDeed`, not `deed.spread`), reported in CCODE-134 that the field had never had a writer, and shipped a SECOND model that ran on the player 14 lines apart in app.js. Erik (SNG-289) then ruled the graded model wins for both: the v0.5.0 block sent a deed to EVERY community at once, which is why Silas is known in 91 of 90 and why the field could not carry information. One model now, weight-graded, player and figures alike. And a resolved quest was recorded ON THE QUEST and nowhere else, so the thing a player is most likely to be known for left no trace in the record the world reads. Recorded inside the resolver rather than at a call site: several doors resolve a quest, and a deed that depends on which one was used is a deed that goes missing. |
| `SNG-273` | *"stage 2 of the Bleed is in effect, so what?"* | engine/arceffects.js — a stage's effects reach the cost path, the roads, the encounter pool, the GM's NPC block, and (SNG-581) what a carried thing FETCHES here: `priceShift` reached nobody until `env.arcEffects` was set | **28 gates** in `tests/smoke.mjs` | THE 2.0.0 BLOCKER. A stage carried publicFace and pressureOnAdvance, both narration, so 66 figures of attention, contests and casualties resolved into a number that changed a SENTENCE. Aevi authored 54 effects across 18 stages; 4 of her 5 kinds had a real consumer, and the testOnlyExports ratchet caught me shipping `encounterBias` unwired before it reached HEAD. ⚠️ `priceShift` has NONE — no module in this engine computes a price — so its 11 effects are inert, declared in `EFFECT_CONSUMERS` rather than left looking live. ⛔ ERIK REOPENED IT: "I want regional and local arcs as well." ⚠️ AND `scale` WAS A LABEL — authored on all six arcs, three world, two REGIONAL, one cosmic, and read by NOBODY on the effects path. `activeArcEffects` iterated every arc and applied every stage effect everywhere: measured at stage 3, `arc_block_bleed` — scale `regional`, "the Blocklands / the Gearlands" — put craftCost ×1.9 on lattice, figurist and hourkeeper IN THE DEEPWOOD. An effect carried no place at all; `match` supports `traditions` and nothing else. So a GENERATED arc, which the stub borns at `scale: "local"`, would have taxed the whole world — the born-whole contract broken one field along. ⚠️ AND THE PROSE COULD NOT BE THE REACH: `crossesRegions` is authored as sentences the GM says aloud ("all Reaches", "every deep site", "the manifest domains (which the substrate runs)") and 14 of its 17 entries resolve to no region id — reading it as ids would have stranded two-thirds of the world's arcs in nowhere. ⛑ SO THE MACHINE-READABLE REACH IS A SEPARATE `regions` FIELD OF REGION IDS, and the prose stays prose. Absent `regions` means EVERYWHERE, which is exactly what the engine did before, so Aevi's six arcs do not move on the day the capability lands and she rules the reach when she is ready; `world` and `cosmic` are everywhere regardless, so listing a few example regions on a world arc cannot shrink it. ⛔ AND IT IS LIVE EXACTLY WHERE ERIK ASKED: a generated arc is born carrying the region it was minted in, so a local thread stops charging the Deepwood for something that happened outside Cairnhold. ⚠️ MY FIRST VERSION OF THESE GATES CRASHED THE SUITE — `AE` and `content` are block-scoped to the 273 block above and I reached for them from a new one, and the whole file aborted at that line rather than failing a check. ⛔ AND I ALMOST SHIPPED `regions` WITH NO READER, WHICH IS THE EXACT DEFECT THIS SESSION KEPT FINDING: `activeArcEffects` iterated `content.greaterArcs` — the authored file and nothing else — and `arcStageNow` searches the same list, so a GENERATED arc was a record and an offscreen rumour and never a force in the world. ⛑ `character` had been a parameter of that reader since it was written and never read once; this is what it was for. Generated arcs now sit on the same path as authored ones: same stage lookup, same place filter, same consumer register. ⚠️ INERT TODAY AND MEASURED — a stub borns no `stages`, so 23 effects with the stub and 23 without — and the gate beside it proves the inertness is the STUB's doing rather than the reader never looking: a generated arc carrying one stage binds in the region it was born in and contributes nothing in another. |
| `SNG-288` | *"losses isn’t the right metric — mythical for a variety of reasons is the right thrust"* | worldtick.js:career + mythicPathFor — seven roads, any one qualifies, and which one fired is recorded | **7 gates** in `tests/smoke.mjs` | ⚠️ THE DISTRIBUTION IS THE RESULT, and it is lopsided: over 4 worlds × 12 world-years, THE TURNER fired 20 times and THE RETURNED once. The other five roads never fired at all. Cause: `stageMoved` credits EVERY figure leaning on an arc when its stage moves, so ‘two stages moved’ is a presence test that dozens clear at once, while the deed-count roads (120–320 career deeds) are priced beyond what the sim reaches. Also required a CAREER record — tenure deeds/losses reset on promotion, so THE SURVIVOR would have been unreachable by exactly the figures it describes. |
| `SNG-287` | *"the name comes from the MATERIAL, not from a menu (the Tether pattern)"* | engine/titles.js — pattern + slots, every slot filled from a real record or the pattern is not used | **7 gates** in `tests/smoke.mjs` | ⚠️ There was no `titles.json` — the spec describes replacing a fixed list that had never been built, so both the engine and the patterns are new. THREE of the seven authored patterns CANNOT be chosen: {ROAD}, {CRAFT} and {FOE} have no source (nothing records which road a figure guarded, deeds carry tags rather than craft ids, and casualties are per-pass with no per-figure history). Declared in `UNFILLABLE_SLOTS` and kept in content so wiring a source later needs no re-authoring. |
| `SNG-295` | *"who actually turned an arc (Erik answered all four questions)"* | worldtick.js — credit goes to winners on the side it moved toward, plus strikers who emptied the front; never to the other side | **5 gates** in `tests/smoke.mjs` | The presence-test bug: credit went to EVERY figure leaning either way, so a turning banked ~30 stage-moves and THE TURNER was 20 of 21 mythics. After the fix, 11; after raising its bar to three stage moves (Aevi's pre-authorised remedy — raise the bar, never narrow the credit Erik ruled on), FOUR roads fire: turner 11 · unbeaten 1 · returned 1 · survivor 1. Erik's own case is live. |
| `SNG-294` | *"the three unfillable title slots — build, rename, or drop"* | titles.js — {FOE} recorded at the clash, {CRAFT} re-sourced to {TAG}, {ROAD} shipped as Warden of {PLACE} | **6 gates** in `tests/smoke.mjs` | Aevi's call on {CRAFT} is the sharp one: a tag is what the WORLD noticed and a craft id is what the ENGINE resolved, so threading ids into reputation would make a deed an engine artifact rather than a social record. ⚠️ Order can starve a fillable pattern — reported rather than reordered, since order is authorship. My first two starvation detectors both measured something adjacent to the question before the third measured reachability. |
| `SNG-296` | *"get back to playability, and I'd really like the generation engines to fire up"* | generate.js — `item` joins npc/location/arc/creature; schemas/item.schema.json; hydrated into CONTENT.items on enterPlay | **5 gates** in `tests/smoke.mjs` | ⚠️ Aevi ordered this BEHIND a Track B that turned out to be already built. Her premise was that bonusTags are ‘SET and EVOLVED and NEVER MATCHED’ — but `equipmentBonus` matches them into resolve.js's named `equipment` term, `wieldBonusFor` feeds the skill-battle contestMods as CCODE-43's ‘wielded gear’ line, and 27 of 30 authored items already carry them. The consumer exists twice. What her measurement DID find is real and is content: ZERO shields, which is now a kind of its own in the schema. Erik's original order was right. |
| `SNG-297` | *"make sure all of these new fields get swept against all the generators so any newly minted things get full content"* | worldtick.js:mintFigure — two cares, a want, and a life, all derived from the minting event; pools in arc_response.json | **6 gates** in `tests/smoke.mjs` | Aevi's audit: a minted figure had ONE care, no want and no life — while being fully promotable to mythic, since `worldRoster` concats them and `advanceStandings` walks that roster. The 66 authored figures die at ~2.4/world-year and were being replaced by figures who could not hold two fronts or abandon one, so THE WORLD THINNED AS IT AGED. ⛔ The pools are keyed on the origin EVENT, never on a person — a verb drawn from ‘survived a casualty’ is honest; a brother is not. The second care is the loudest local argument, from `arcContests`, so a successor inherits the fight rather than picking one. |
| `SNG-298` | *"i want npcs to be able to grow and evolve too… their cares and wants might shift or they might gain new ones"* | worldtick.js:evolveCares + currentCares — hardening, acquisition and erosion, from strikes and from the player | **9 gates** in `tests/smoke.mjs` | Cares were fixed at authoring and never moved — a figure’s rung, record, title and survival could all change, but not what they WANTED. Over 500 world-days 49 figures now change their minds. ⛔ No approval anywhere: a strike makes its target INVESTED rather than virtuous, and a disliked player recruits opposition exactly as reliably as a liked one recruits allies, so allies cannot be farmed by being agreeable. EROSION is what keeps it honest — without it cares only accumulate and every figure ends up the same person, but it narrows a figure and never empties one. |
| `SNG-299` | *"all of these new titles and terms and npcs need clickable popups describing who and what they are, with a link to the codex page"* | engine/whois.js answers from the record; app.js linkifies known names by walking text nodes after every render | **9 gates** in `tests/smoke.mjs` | A fortnight of work put names in the player’s face — figures who rose, titles the world found, arcs that turned — and every one was a bare string. ⛔ The lookup answers ONLY from the record and returns null when nothing is known, so the name stays plain: a popup reading ‘a figure of the valley’ promises a lookup and delivers a shrug. Linkifying walks TEXT NODES rather than rewriting HTML, which cannot corrupt markup and cannot link inside an existing control — verified against a real DOM, where the first version also revealed it was linking only the FIRST name in a sentence. |
| `SNG-300` | *"we probably need to tweak who fights and how"* | worldtick.js:engageOf — the engaged/working split is a per-figure roll against a tradition-keyed disposition | **5 gates** in `tests/smoke.mjs` | ⚠️ AND THE GATE ITSELF HAD TO CHANGE, WHICH IS THE LESSON: it asserted `marcher > stillhold * 5` — a TUNING VALUE, with two traditions named by hand — so when Erik overturned the design (stillhold 0.15 → 1.1) a gate went RED FOR THE RIGHT CHANGE. A gate that defends yesterday's numbers against today's decision creates pressure to weaken the check rather than to think. It now asserts the INVARIANT it was really guarding — the table is DIFFERENTIATED, not flat — which survives any retuning and names no tradition. ⛔ Aevi proposed `hi >= lo * 1.35`, right and kept, but a ratio alone PASSES on 27 traditions at 1.0 with one outlier at 1.4; the distinct-value count is what actually measures differentiation. The same class was in one of mine (`DEED_WEIGHTS.heldTheLine === 3`), now asserted as the RELATIONSHIP it stands for: holding pays what a contest won pays. ⚠️ MEASURED AGAINST DIRECTIVE SNG-280’S OWN TEST, and it found something: over 4 worlds × 12 world-years, marcher (1.8) figures rose 50% of the time and stillhold (0.15) 8%. The engagement numbers describe METHOD rather than merit, as ratified — but the DEED TABLE is contest-weighted (five of seven sources need a fight, and `stageMoved` now requires WINNING one), so a peaceful tradition earns more slowly on the ladder. Not a clean lockout (veilwright at 0.4 rose 38%, above blazeborn at 1.3), and reported rather than tuned: the fix would be a deed source a peaceful figure can actually earn, which is content. |
| `SNG-302` | *"I want the value and money economy implemented"* | engine/economy.js — price = worthBand × need × scarcity, with priceShift moving the local need | **10 gates** in `tests/smoke.mjs` | Closes the last 2.0.0 row: `priceShift` had no consumer because no module could compute a price. ⚠️ Aevi registered AND loaded the economy and it STILL did not reach `rules` — `economyRule` was destructured from the first Promise.all while `loadRule(‘economy’)` sat in the second, thirty lines down, so the name resolved to undefined. A third distinct way for this same wiring to be half-done, and the one positional destructuring makes silent. ⚠️ SECOND AXIS NOT LIVE: 30/30 items carry a worth band, 0/30 carry a goods category, so no region table can be reached and price collapses to the band. Declared in `economyCoverage` and reported by `npm run coverage` rather than passing as a working local price. |
| `SNG-303` | *"seems like the ways to wire code correctly needs to be documented and followed"* | SYSTEM_SPEC §4e writes the procedure down; tests/wiring_shape.mjs makes the one step prose cannot enforce checkable | **3 gates** in `tests/smoke.mjs` | ⚠️ THE SAME SIX LINES OF CONTENT WIRING HAVE FAILED THREE DISTINCT WAYS: not registered (encounters.json existed for weeks and every encounter paid ZERO XP), registered but never loaded (Aevi's economy — which the existing check caught in under a minute), and destructured from the WRONG Promise.all. Only the first two are catchable by reading, because positional destructuring HAS NO NAMES IN IT: the array and the name list are paired by counting, and nothing in the source records the intended pairing. So the procedure is written down for the steps a person can follow, and the counting step is a gate. ⛔ DELIBERATELY NOT CHECKED: whether each name is bound to the RIGHT entry — the source does not record that intent, so any such check would be guessing. The count is the knowable part and it is the part that caught the real bug. |
| `SNG-267` | *"the player is just one of many — so we need the world to live without the player"* | tests/player_impact.mjs — the same worlds run with and without parties | — | MEASURED, not gated — AND THIS NUMBER MOVED. It used to read 'without players the arcs never leave stage 1'; after minting, promotion, retrieval and the affinity fix, party-0 worlds now reach stage 4 on their own. What still separates them is CONTEST: 0 contested arc-instances at party 0, against 9 at party 1 and 8 at party 3 across 6 worlds. The world has its own history now; the player is what makes it an argument. |

**120 of 121 requirements carry a machine-proved gate** (878 checks total).
1 is measurement-only and is marked as such — `SNG-267`.

⚠️ **A GATE AND A MEASUREMENT ARE DIFFERENT CLAIMS.** A gate is re-proved on every run of the suite and this
document fails to build if one is missing, ambiguous, or red. A **measurement** is an observation stamped with
the date it was taken (2026-08-04) and goes stale the moment anyone turns a dial — the sim commands are named
in §4d so any number here can be re-derived rather than trusted.
<!-- END verification-ledger -->

### 4d′. ⚠️ IT IS A WORLD ENGINE, NOT A SIM — and the difference is not pedantry (SNG-307)

Erik: *"we're calling this 'the sim' but it's really the world engine. It simulates AND creates real
perpetuating entities."*

**Two different things wear the same word in this repo, and only one of them is a simulation.**

| | **The world engine** — `worldtick.js` and its chain | **The harnesses** — `tests/world_presets.mjs`, `world_endgame.mjs`, `strike_mix.mjs`, … |
|---|---|---|
| where it runs | inside a player's save | in memory, throwaway |
| what it produces | **people** — named, homed, with careers, deed histories, rivals, and standings that outlive every pass | **numbers** |
| what persists | all of it. A minted figure enters the roster, can be promoted to mythic, can be met | nothing. They write no save, touch no file |
| when it is wrong | canon is wrong — a figure exists who should not, or a real one is silently inert | a report is wrong |

**"Sim" is the wrong word for the first column and the right word for the second.** Calling the engine a sim
invites the assumption that its output is disposable statistics you can re-roll — and it is the opposite: it
is the part of the game that makes things *true*. A figure it mints has a name the world will use, a homeland
they came from, and a record that a narrator will speak aloud. That is authorship, executing at runtime.

⚠️ **This mattered concretely, twice.** The bugs that hurt most in this system were not bad numbers; they were
*people who did not exist properly* — minted figures whose `arcAffinity` had the wrong shape and were
therefore in the roster and invisible to every mechanic, and successors whose origin resolved to nothing so
they came from nowhere. A statistics bug is a wrong row. **An engine bug is a person the world half-believes
in.** That is the standard the whole `PromisedButUnread` discipline (§4e) exists to hold.

Use **world engine** for `worldtick.js` and the chain it drives. Use **simulation** only for the harnesses in
the table below, which genuinely are ones.

### 4d. Re-deriving the numbers — the simulation harnesses

Every measurement in §4c came from one of these. They are REPORTS: they write nothing, gate nothing, and the
right values are Erik's and Aevi's to choose. They exist so that a claim about how the world behaves can be
re-run instead of believed.

| Command | What it answers | Runtime |
|---|---|---|
| `node tests/world_endgame.mjs [runs] [days]` | after N world-years: who died by tier, who was minted, who rose, how many came back from the dead, and whether every world ends the same way | ~1 min for `6 4380` |
| `node tests/player_impact.mjs` | can a player make a difference? Runs the same worlds at party 0/1/3/6 and reports where the arcs land and how many are visibly CONTESTED | ~2 min |
| `node tests/world_drive_audit.mjs` | the §4b table — every path by which the world reaches the narrator unasked, and whether each has been seen in real save data | seconds |
| `node tests/content_coverage.mjs` | **is it authored yet?** — for every field the engine reads from authored content, how many records carry it. ⚠️ Added after I quoted a stale coverage number for four turns: the ledger stamps the figures that go INTO it, and this is the missing command for the ones that live in prose. | seconds |
| `node tests/player_lives.mjs [lives] [days]` | **what happens to a simulated player?** — how often the world floors them, by level and by power gap (real `battleRound` calls), and how many world figures carry their fingerprints (the engine's own `playerTouched` stamp). ⚠️ "How many die" is structurally ZERO: `encounters.js` — *"Incapacitation, never engine-imposed death"* | ~1 min |
| `node tests/world_presets.mjs [mode] [worlds] [days]` | **which dials make which kind of world?** — a one-dial-at-a-time sensitivity sweep plus six named preset characters, each run as a POPULATION with mean ±sd and a per-arc divergence figure (do worlds at the same settings end differently?). Written up in `po/BRIEF_world_presets.md` | ~30s |
| `node tests/holding_effect.mjs [runs] [days]` | **does `heldTheLine` fire, and does it close the gap?** — deed credits by source, who earns the holding deed (the SNG-280 check), and rise rates by tradition. ⚠️ This is what proves the streak actually REACHES its threshold in a live world; `holdEdge(5) === 1.5` proves arithmetic, not reachability | ~1 min |
| `node tests/strike_mix.mjs [runs] [days]` | **who strikes?** — the exact composition of the pool the striker is drawn from, by tradition, plus the live senders across seeded worlds. Added because the SNG-303b reconcile made a claim about a distribution, and a claim about a distribution has to be measured | ~1 min |
| `node tests/verification_ledger.mjs` | §4c itself — does every claimed verification exist and pass? | ~1 min (runs the suite) |
| `node tests/dev_world.mjs` | drives a throwaway world hard without touching a player's save | seconds |

⚠️ **World time is REAL-TIME-DERIVED** (`worldtime.absoluteWorldDay`, ~1 world day per real hour) and does
**not** advance with `character.clock.day`. Any harness driving the offscreen world must advance `now`, or it
measures a world that never moved and reports the stillness as a finding. That mistake has been made in this
repo and reported as an upstream gate before it was traced.

### 4e. Wiring a new thing in — the procedure (SNG-303)

Erik: *"seems like the ways to wire code correctly needs to be documented and followed."*

**The same six lines of content wiring have now failed three separate times, each in a different way, and every
one of them was silent.** Not a crash, not a red test — the game simply behaved as if the content did not
exist. That is not three mistakes; it is one missing procedure. Here it is.

#### The three ways it has actually broken

| # | Failure | What it looked like | Caught by |
|---|---|---|---|
| 1 | **Authored, never registered** | `rules/encounters.json` sat on disk for weeks. The manifest never listed it, so `CONTENT.rules.encounters` was `undefined` and **every encounter paid zero XP.** | nothing — found by hand |
| 2 | **Registered, never loaded** | `rules/economy.json` was whitelisted and reached no loader. | the registration check, in under a minute |
| 3 | **Loaded into the wrong array** | `economyRule` was destructured from the **first** `Promise.all`; `loadRule("economy")` was added to the **second**, thirty lines down. The name resolved to `undefined`; `rules.economy = economyRule` merged nothing. **Registered ✓ loaded ✓ merged ✓ — and dead.** | `tests/wiring_shape.mjs` |

⚠️ **Mode 3 is the one prose cannot prevent, because positional destructuring has no names in it.** The name
list and the array are paired by *counting*, and nothing in the source records which name was meant for which
entry. I made this exact mistake myself earlier: I appended `loadRule("encounters")` to an array without adding
a name, it took `coliseumGrid`'s slot and pushed the grid off the end — **with a fully green suite.**

#### The procedure — a new rules file, end to end

1. **Author** `content/packs/core/rules/<name>.json`.
2. **Register** it in `content/packs/core/manifest.json`. The manifest is a **load whitelist** (SNG-064): a file
   not named there does not exist, however correct it is.
3. **Load** it — add `loadRule("<name>")` to a `Promise.all` in `engine/state.js`.
4. **Name it in the SAME array.** Add `<name>Rule` to that block's destructuring, **at the same position.**
   ⚠️ *Same block.* There are two `Promise.all`s in `state.js` (≈line 64 and ≈line 270) and they look alike.
5. **Merge** it: `if (<name>Rule) rules.<name> = <name>Rule;`
6. **Read it from a module, and gate the READ.** The gate must assert that *the consuming function returns
   something different because the content is there* — not that the file parses, not that the key exists.

**Step 6 is the whole point.** Steps 1–5 only move a JSON object into a bag; a check that the bag has a key in
it passes just as happily when nothing on earth reads that key. That is the **PromisedButUnread** bug family
(§4b), and it has at least nine distinct doors — a rules constant no module reads, a reader with no writer, a
content field the engine cannot see, a value that is authored but unreachable, data collected and then
discarded. **Gate the behaviour, never the presence.**

#### What is enforced, and what is only written down

`node tests/wiring_shape.mjs` (also inside `npm test`) asserts that in every `const [...] = await
Promise.all([...])` across `engine/`, **the number of destructured names equals the number of awaited
entries.** That is exactly what "added an entry over here and a name over there" produces, and it cannot be
argued with. The checker is itself falsified by two permanent checks: it must go **red** on a planted extra
entry, and it must **not** fire on a `for (const [k, l] of …)` sitting above a correct block — my first version
did, reporting 5 names against 22 entries on code that was fine. *A measuring tool that cries wolf on good
input teaches everyone to ignore it, which is worse than having none.*

⛔ **Deliberately NOT checked: whether each name is bound to the RIGHT entry.** The source does not record the
intended pairing, so any such check would be guessing. The count is the knowable part — and it is the part that
caught the real bug.

The **ratchets** in `tests/wiring_baseline.json` cover the standing version of the same question: counts of
rules constants nothing reads, rules keys nobody authors, exports only tests call, imports never invoked. They
may only go **down**. Adding a ninth unread constant fails the suite even if every step above was followed.

## 5. The Great Circle (the spine of the whole game)

**The world's physics is disposition.** Twelve axes; each axis is a *tension between two peoples*; each people bears one pole. `content/packs/core/rules/traditions.json` is authoritative — **the engine reads the ring from content and NEVER hardcodes it.**

- **24 pole-traditions** stand on a ring, **12 antipodal diameters, one per axis.** Every tradition has **identical topology**: exactly 2 ring-neighbours, exactly 1 antipode. *No people is structurally advantaged — this is fairness by geometry.*
- **Ring order is a dispositional gradient** (kin beside kin): dark → falsehood → demonic → chaos → destruction → death → violence → body → concrete → space → mechanical → logical → **LIGHT** → truth → angelic → order → creation → life → peace → mind → abstract → time → spiritual → emotional → (back to dark).
- **Distance metric:** `steps = min(|i−j|, 24−|i−j|)`. 0 = self · 1 = kin · **12 = your antipode**. **Distance IS dispositional distance IS geographic distance** — the map, the skill wheel and the access rules are one shape.
- **Folk traditions** (harmonic · radiant_folk · valley_craft) are **near-centre crossings** — folk-shadows of the great poles (canon: *"Prism Sight is folk-Radiance"*). Mechanically: **OPEN to anyone.** *The centre can hold a little of everything, because the centre of the world does.*
- **Precursor** sits **outside the pole matrix** — not an axis-people but the substrate the world is built on. Fiction-gated.
- **Cults of purity:** a civilisation lives *near* its pole; only a **cult** lives *at* it (the Blaze, the Unlit Deep, the Grand Lattice, the Bloodless Hold…). A pure pole is unlivable at scale — a cult does not have to *work*, only to *believe*.

## 6. Domains & Access (SNG-055)

**Access is DISTANCE ON THE RING.** Read from `traditions.json`; never hardcoded.

| Relation | Access |
|---|---|
| **PRIMARY** (chosen at creation) | Full, all tiers, no penalty |
| **ADJACENT** (1 step — your kin) | Free, all tiers **EXCEPT capstones (IV–V)**. *Being near a people is not being of them.* |
| **SECONDARY** (chosen) | Up to **tier III** |
| **TERTIARY** (chosen; must be a ring-neighbour of the secondary) | Up to **tier II** |
| **2+ steps from every chosen domain** | Skill-point **penalty scaling with distance** |
| **ANTIPODE (12 steps) of primary or secondary** | **CLOSED.** You cannot learn the far side of an axis you have chosen an end of. |

**The only crossings:** **combination abilities** — above all the **cross-pole braids** — and **artifact / extreme-circumstance grants**.
> *A Blazeborn can never learn Umbracraft. But a Blazeborn who has genuinely held both can carry **The Harbored Flame**.* The braid is the only sanctioned road to your own antipode, and that is precisely what makes carrying one **mean** something. **The closed-opposite rule is what gives the combination system its moral weight. Do not soften it.**

**Tradition gates (on top of domain gates):** native (your origin's people) · in-region (standing in their land) · teacher-or-tome (an NPC of that people, met and willing). **Folk traditions: open.** **Capstones (IV–V) additionally require deep standing with that people — greatness is taught, not bought.**

## 7. Abilities, Combinations, Discovery

- **137 abilities**, each stamped with `tradition` (**the learn-screen and wheel group by THIS, never by `powerSystem`/reach**), `levelReq` (tier I–V), `energyCost`, `functions[]` (heal/shield/strike/reveal/conceal/bind/move/break/ward), `axes{}`, `notFor` (what it *cannot* do — every ability has one), and a `tree` of ranks.
- **Foundational techniques (L1–L3) have full rank I–III trees. Capstones (L4–L5) are single-mastery by design** — a capstone is one profound thing, not a progression. *This is not debt.*
- **Combinations (44, tiered):** `combination_recipes.json` — `parts[]` + `functions` + `domains` + `effect` + `cannot` + `discovery`.
  - **within-tradition** — one people's own crafts. Their masters teach these.
  - **kin-civilization** — peoples who share a lean and therefore a border. Learnable where their lands meet.
  - **cross-axis** — different axes entirely. Rare, strange, usually discovered *by use*.
  - **cross-pole** — the two poles of ONE axis (`harbored_flame`, `meaning_engine`, `the_turning_word`). **Requires standing in both. The hardest and the most meaningful: holding an axis whole rather than choosing an end of it.**
- **Discovery loop:** practice ledger counts ability uses **and co-activations** → an emergence recipe matches → the engine **mints** the discovery (named, described, recorded on the character). *The engine mints; the model only supplies the words for what you found.* Once known, it is `+20` instead of `−15` (§4).

## 8. Character Creation (two doors, one boundary)

**⛔ LAW 9 GOVERNS THIS SECTION.** Order is **hard**:
`NAME → FORM → ORIGIN → DOMAINS → ABILITIES → BACKGROUND → COMPANION → START → CONFIRM → commit`
All of it accumulates in a **draft**. Everything stays re-choosable. **Nothing writes to the character until confirm.** *(Abilities are gated by domains — offering them before domains are locked makes the gates unenforceable and hands the player skills they can never use.)*

- **ORIGIN = which people you are from** (27: 24 pole-peoples + 3 Valley folk). Grants **native** tradition access, seeds your ring position, and carries a **`whyYouAreHere`** — *nobody is anywhere by accident; the GM must use it.* **Origin ≠ starting location.**
- **STARTING LOCATION** — defaults to the origin's homeland (19 exist); always also offer **the Valley** and **The Crossing** (the centre — where nobody is from and everybody is).
- **BACKGROUND = what you DID** (40, six categories: martial · **practitioner** · craft · learned · social · marginal). **Orthogonal to origin and domain — never gate one by the other.** *A Cogitant duelist and a Marcher physician are the interesting characters.* **Practitioner** is this world's "magical background": the crafts *are* the magic, so what matters is **how you came to yours** — temple-trained, self-taught, lineage-taught, precursor-marked, battlefield-taught, apprenticed to a legend, or you did it once by accident and have never understood how.
- **FORM** leads the portrait prompt (§16). Human is a *stated* default, never an assumed one.

### Door 1 — **The Prologue** (recommended)
Pick name + form only, then **play**. `prologue.json`: 3 openings (The Waystation · The Thin Place · The Debt) × 4 problems × 4 routes = **48 tradition-tagged paths reaching 24 traditions.**
- **Skills come from USE, not purchase** — *"you did this, so you know this."*
- **The companion ARRIVES in the scene** and joins for a reason. Player chooses **and names** them.
- **Domains CRYSTALLISE from how you played** (tag tally) → shown on the circle **with the reasons in the player's own actions** → **then adjusted and confirmed.** *Revealed, then confirmed. The player keeps the last word.*
- **Nothing announces that the player is being measured. There is no wrong path.**

### Door 2 — **Quick-start** (the express lane)
Form-based. **Parity is mandatory:** identical character shape, same domain count, same starting-ability count, same companion. **No mechanical advantage either way.** *The Prologue TELLS you who you are; the form ASKS you.*

## 9. World

- **92 locations across 24 regions.** Every pole has a homeland, its city, and **its cult at the pure locus**. **The Centre (`the_center`)** — The Crossing, **The Great Coliseum**, the Hundred Markets, **The Quiet House**, **The Axis Gate** (the world's travel hub: twelve roads, one per axis).
- **Location record:** `regionId` · `spectrum{}` (signed axis values) · **`poleIntensity{}`** (pole → 0..1, **derived from spectrum**: sign selects the pole, magnitude is the intensity — *it is an OBJECT, never a float*) · `tags[]` · `connections[]` · `descriptionSeed` · `encounterFlavor` · `dangerLevel` · `questSeeds[]` · `map{x,y}`.
- **Connections are BIDIRECTIONAL.** A one-way edge is a bug (the world once had 20 leave-only edges and 4 unreachable locations). CI enforces (§20).
## ⚠️ WHAT "THE VALLEY" IS — a correction, and it is mine to have made repeatedly

**The Valley is a REGION.** It is one of twenty-six, it holds twelve locations, and it sits near the Crossing.
It is **not** the world, and it is **not** a synonym for the setting.
**Its locations:** Millbrook · Harmonic Heights (Lower Terrace) · Radiant Plateau (Edge District) · Archive
Hollow · Echo River Crossing · Greywater Stilts · Kestrel's Roost · The Old Switchback · The Sunken Choir ·
Thornwake Glade · Raven's Home · The Disputed Zone (Fringe).
**Why it holds those places specifically:** the Valley is a **making-crossing** — order, light, practical,
mechanical. **That is why Harmonic Heights and the Radiant Plateau are both there, near Millbrook: those two
domains crossed at that spot, and the settlement pattern followed.** The geography is a consequence of which
dispositions met, not a backdrop they were placed on.

### THE ERROR
**I have written "the Valley" to mean the whole setting roughly 65 times** — across craft descriptions, lore,
foothill text and my own notes. Every one of those makes a region-sized claim sound world-sized. *"Every
builder in the Valley knows the name"* means something much smaller than I intended, and *"the calmest
violence in the Valley"* is a claim about twelve locations.
**⚠️ THE RULE: "the Valley" names that region and nothing else.** For the setting as a whole, name what is
actually meant — **the Reaches**, **the ring**, **the whole map**, or the specific regions in scope. If a
sentence needs a word for everywhere, it should say *everywhere*, not borrow a place-name.

### AND THE STRUCTURE THIS SITS IN — settlement by how many domains balance
| kind | domains in balance | example |
|---|---|---|
| **the Crossing** | ⚠️ **all of them** — which is why it is the largest settlement on the map | The Crossing |
| **foothill** | **two or three adjacent**, having moved out from the centre toward a pole | Kindlerow, Greyhearth |
| **outpost** | ⚠️ **exactly two**, meeting in balance | *to be authored* |
| **pole capital** | **one**, at its extreme | The Blaze, The Maw |
**The count of balanced domains determines the size, and the position follows from it.** The Crossing is huge
because everything balances there. A foothill is a town because two or three do. An outpost is small because
only two do. **A capital is not on this ladder at all — it is what a place looks like when nothing balances.**

- **Geography = disposition.** Regions sit where their dispositional profile puts them; **adjacency is kinship.** The Valley is a **making-crossing** (order + light + practical + mechanical) — which is *why* Harmonic and Radiant are neighbours there and *why* both craft.
- **Affinity/drift `[CCODE: drift rates, decay]`:** two DIFFERENT mechanics, and the design's implied bridge between them is **not built**:
  - **Affinity (per-roll only):** `affinities.js` reads the location's `spectrum` and the action's `axes` and returns a **capped bonus to that single d100 roll** (type-tag cap ±12; vector cap 8–24) with a "the place favoured this" receipt. It is **pure — it never writes character state.**
  - **Character drift (persistent, but action-driven, not place-driven):** every resolved turn, for each axis of the action, `character.alignment[ax]` moves by an **EWMA — 95% retain / 5% pull toward what you did**, clamped ±1. Precursor abilities drift **harder**: a fixed **+0.05 per use** in the ability's axis directions; crossing \|0.4\| marks that axis in `precursorAxes` (one-way).
  - **⚠️ ROUND-2 FINDING — the design says "sustained action drifts a character's own spectrum" and it does; but it says or implies a place's disposition pulls the character over time, and THAT is not implemented.** Drift comes only from the **action's own axes**, regardless of where you stand. Acting with/against a place changes the *roll* and the *affinity bonus*, never adds location-sourced drift.
  - **Decay:** there is **no decay routine.** The only attenuation is the EWMA's own 5%/turn — and only on turns that re-touch that axis; untouched axes hold their value indefinitely, and precursor drift only ever grows. *If "drift fades when you stop" is intended, it is unbuilt.*
- **Random encounters:** 58 entries; **22 regions carry their own texture.** Triggers: `onTravel` 35% · `onRest` 15% · `onEnterLocation` 12%. Flavors: beneficial · benign · **beautiful** · dangerous · theft · chase · fight. *A world that only threatens you is not a world.*
- **Journeys and routes (SNG-331 §1 / SNG-386 §4.4, v1.9.379).** A route is a **decision, not an answer**: `routeBetween` returns **two NAMED options** — Aevi's rule, *"four days through the Wend, or seven around it"* — over the **mixed graph of roads AND gates**. Roads are `connections` weighted by **`walkingDays`, never hop count** (measured: one 150-day leg would otherwise read as the shortest road in the world); the gate leg composes `waygate.js`'s `gateHopCost`, which turns a 236-day walk to the Gearlands Verge into 3.9 days. ⛔ **A second option is offered only when it is a real one** — banning the Axis Gate turns a 53-day walk into a 402-day one, and a 653%-worse detour is a trap dressed as a choice; `soleOption` says plainly that the world offers one way here rather than manufacturing a decision. ⛔ **The route is the TRAVELLER'S OWN**: gates are restricted to ones they have discovered and can aim at (measured, Silas can use 2 of 26), which is what keeps walking a real choice — unrestricted, the network wins 80-98% of every journey. Direction comes from `bearingBetween` in **Aevi's four words** (hubward/outward · spinward/widdershins, SNG-386) and never from a compass this world does not have. Chain per §23: engine `journey.js` (+ `worldmap.js` for geometry, `waygate.js` for who may pass) · consumer `buildTravelDirective` in app.js · registered `bearingsDetail` for the standing compass · reachable on any travel intent · contracted here.
- **Waygates (SNG-148, v1.8.107).** A network of gates; **the Crossing is the hub** — earned by geography, not decreed. Waygates are **content** (Law 2): `waygate: true` + `waygateTier` on a location, `waygateHub` on the hub (all three documented in `location.schema.json`). **Competence is BOTH, and they compose:** *knowledge* (the destination gate is in `knownPlaces` — discovered by travel) and *skill* (`wayfaringTier` = wits/2 + a traveled-breadth bonus, floor 1). Both → the **named** gate; either alone → the **hub**; not at a gate / aiming at a non-gate → **standard travel — a routing outcome, never a failure state**. Transit is real travel (normal hours; a cross-region jump on the play-loop path is a `departure` trigger under SNG-145). Chain per §23: engine `waygate.js` · consumer map **◈ control** (bypasses `connections[]` — that is the point) + gm.js WAYGATE block · registered `waygateDetail` · reachable map control + GM offer (never a menu, never every beat) · contracted here. **Content lane open:** only the Crossing (hub, tier 1) and the Axis Gate (tier 2) are seeded — per-region gates are PO authoring.

## 9b. Substrate — the second difficulty map (SNG-090 / BATCH-12)

> **Status corrected 2026-07-18.** This section previously read *"unbuilt."* `engine/substrate.js` exists and
> carries `substrateVerdict`, `carriedSubstrate`, `locationDensity`, `bandFor`, `bandFactor`,
> `effectiveDensity`. What remains unbuilt is the **geographic field**, the **receipts**, and the
> **balance harness**. Documented here as it actually is.

**Physics:** every craft is nanite-mediated (`lore/power_systems.md`). Lattice density varies by region — and peoples differ in how much they need (`content/packs/core/rules/the_substrate.json`).

**The affinity band, not a fuel gauge.** Each tradition has a substrate level it is tuned to (`substrateBand.center`) and a tolerance (`substrateBand.width`). Inside the band: full power. Outside it, output falls off in **both** directions:
- **Below band — starvation (steep).** A Continuous tradition craft below its affinity floor can reach near-zero. A Seraph in the Quickwood ≈ 13%.
- **Above band — interference (mild).** A Returned tradition craft above its affinity ceiling is impaired but never switched off (floor ~60–75%). Dense lattice does not empower the Returned — it crowds their signal.

**The fundamental tradeoff:** The Continuous kept the dependency; highest ceiling in the world, helpless where the lattice is gone. The Returned tuned away from it; work anywhere, but the Gearlands is hostile to a Rootkin.

**Carried substrate** raises effective local density — good for anyone below their band, harmful for anyone above it. The Waystaff is a nanite battery. The companion Aevi is a living substrate source. **The Rootkin find the charge trade ridiculous — they are correct.**

**Resolve-chain contract (unbuilt):**
- `substratePenalty` = an **additive chance penalty** in `successChance`, computed by `engine/substrate.js`. **Ability actions only** (weapon swings are substrate-free per SNG-089 — no tradition is ever helpless).
- **Hard gate** at the extreme (craft unavailable — says why, never silently fails).
- Optional: **energy-cost multiplier** (craft strains in thin substrate).
- **⛔ SEPARATE TERM — never fold into spectral fit (SNG-079).** Dispositional fit and substrate density are orthogonal physical facts: a place can suit you dispositionally and still starve your craft. Both modify `successChance` but are independently clamped and summed.
- **Tell the player:** receipt line required ("The lattice is thin here — your craft runs at a fraction" / "The lattice is dense and hostile to your green craft — it fights you") + GM context line + map overlay (alongside `dangerLevel`).

**Data:** `the_substrate.json` has `substrateBand` (center + width per tradition) and `substrateDensity` (per region). Each location derives density from its `regionId`; an optional per-location override allows a lattice-vault inside natural ground or a dead cell inside a city. CI: every location must resolve an effective density.

### What is BUILT (`engine/substrate.js`)

| function | what it does |
|---|---|
| `locationDensity(location, data)` | **a per-location `substrateDensity` wins; otherwise the region's value.** Returns `null` when neither resolves, which CI flags. |
| `carriedSubstrate(character, itemCatalog, companions)` | sums `item.substrateCharge` across inventory and `companion.substrateAura` across the party, clamped 0–1. **This is the mobile-source mechanism and it already exists.** Currently accepts **positive values only.** |
| `effectiveDensity(density, carried)` | composes place + carried into the number the band is judged against |
| `bandFor` / `bandFactor` / `substrateVerdict` | the two-sided band: starvation below (steep), interference above (mild, floored) |
| `schoolForTradition` / `bandForSchool` / `schoolsDetailForGM` | **SNG-193b — the band reads the SCHOOL, not the tradition** (see below) |
| `commonGroundFor` / `groundAsPlace` | **SNG-192 §6b — the density window where a whole BUILD works**: the INTERSECTION of its traditions' bands, named as a *place* (thin/middle/dense country). A natural primary + one lattice craft intersects to NOTHING — the provable "half-powered everywhere" warning the creation screen shows at the moment of the pick. Never blocks; divergence is framed as generativity, not a penalty (§6c). |

### Schools (SNG-193b) — a tradition is a ROOT; a school is what it reaches WITH

`content/packs/core/rules/schools.json` (67 schools across 24 traditions). **A tradition is a root; a
school is what that root reaches with, and the reach sets the substrate band.** Two practitioners of one
tradition, in different schools, get **opposite best-grounds** — the Reaching Mind (inherent extension)
wants thin, still ground; the Instrumented (lattice extension) wants dense machine-country. This is the
whole feature, and it lives at **one seam**: `substrateVerdict` takes the character's `school` and its
tradition's `root`, and `bandForSchool` resolves the band from the school's **extension source**
(`SOURCE_BAND`: material→a flat floor, inherent/natural→low centre, lattice→high centre, wild→wide).

- **The FLOOR is the root's** (§4). A **material** root — or a **material-extension** school — is never
  *starved*: an augmented craft in wrong ground degrades **toward its pure form** (`materialFloor`, 0.7),
  never to zero. A non-material root has no floor unless a school supplies one, which is why *"the material
  school is the one that travels."*
- **`schoolAffinity` is NOT a gate.** 19 abilities are marked (natively expressed through a school); the
  other 266 are root-level. Any school can learn any of its tradition's craft — against the grain is where
  braids come from. **CI (`smoke.mjs`): every `schoolAffinity` resolves to a school of its own tradition.**
- **`character.schools`** is a `{traditionId → schoolId}` map, seeded per practised domain at creation to
  the tradition's pure/root school (`defaultSchoolsForDomains`), backfilled onto old saves silently
  (reconcile v13). It moves through the **`adoptSchool`** GM op — a *story-earned* change (a teacher's
  training, a hard turning), never a menu toggle — validated by `setCharacterSchool`. The GM is told the
  character's school (`schoolsDetail`), not just their tradition, because a teacher teaches **their** school.

### The geography — POOLS and SINKS (authored, not yet resolved)

**Erik's physics, 2026-07-18:** the lattice **pools** where the Transition never took, and **withdrew**
where the Returned completed it. Density is not a table of regional averages — it is a *field* with causes.

26 sites now carry an authored `substrateSource` in `content/packs/valley/locations/*.json`:

```json
"substrateSource": { "kind": "pool" | "sink", "strength": 0.97, "radius": 160,
                     "reason": "one line: WHY this place holds or drains the lattice" }
```

`strength` is **the density at the source itself**. `radius` is its reach. Region density in
`the_substrate.json` remains the regional **mean** — so a pool sits above its own region's ambient
and a sink below it.

**⛔ Nothing reads `substrateSource` yet.** The content is authored and inert. Resolution is the build.

### Mobile sources — items, creatures, and skills

Already canon above (*"The Waystaff is a nanite battery. The companion Aevi is a living substrate source"*)
and already half-built in `carriedSubstrate`. What the physics needs that the code does not yet do:

- **Sinks as well as pools.** `carriedSubstrate` takes positives only. A suppressor — an Ent-embassy ward,
  a dampening focus — must be expressible. A suppressor is a legitimate weapon: carry one into the
  Gearlands and it protects a Rootkin while crippling an Enginewright.
- **Reach.** A carried source affects its bearer at minimum; some should affect the party or the site.
- **Skills with auras** — a craft that thickens or thins the ground around its user for a duration.
- **This is how Epic NPCs travel.** They are not hardier; they **carry their own weather**, which also
  makes them detectable and makes their company a real, legible benefit.

### Invariants — what any correct implementation must satisfy

Stated as outcomes so the engineering is free:

1. A **pool site** resolves **above** its region's authored density; a **sink site** resolves **below** it.
2. **Regional calibration holds** — a region's mean stays NEAR its authored value **as a consequence of
   the field, never by a correction applied to make it match.** Drift of a few hundredths is expected
   and healthy; **drift forced to zero is a symptom** — renormalising to hit the authored value exactly
   makes every local lift pay itself back within the region and pushes a source onto the wrong side of
   its own baseline, which is over-satisfying this invariant at the cost of invariant 1 (SNG-183,
   measured). The authored table is a value not to be *overwritten*, not a target to be *hit*.
3. **Distance matters and ends.** A source's influence falls with distance and reaches zero; a place far
   from every source resolves to its region's ambient.
4. **Mobile and geographic sources compose** through the existing `effectiveDensity` path — carried is not
   a second, parallel system.
5. **Never a silent modifier.** SNG-090 ROUND 2 §54: a hidden success-chance penalty is *"the cruellest
   possible bug."* Receipt line + GM context line + map overlay, and when a **carried** source is the
   cause, the receipt must name it.
6. **Every location resolves a density** — CI-enforced, as today.

### Still unbuilt

Field resolution from `substrateSource`; sinks in `carriedSubstrate`; the receipt/GM/overlay surface;
`tests/balance_sim.mjs`.

*⚠️ **The falloff scales and band curves are UNTUNED.** `the_substrate.json :: tuningNote` stands:
do not eyeball them. The balance harness is the gate before these numbers are trusted in play.*


## 10. Time (one world, one clock)

- **The absolute world-clock is SHARED** (a single epoch), not per-character. **Two coupled clocks:**
  - **Far / ambient world → real-time.** The away-digest, propagating events, travelling figures and **all cross-character reconciliation** run on the shared absolute. *The far world ages whether or not you play.*
  - **Active local frame (your area + your quests) → play-paced** (`timeOps`). *You never lose a quest window to inactivity.*
  - **Consequence coupling:** a distant real-timed event that would **materially affect** your area or quest **crosses the boundary** and applies on return.
- **`timeOps`** — the GM declares `{hoursPassed, why}`; the **engine clamps** (0.25–72h) and applies. Sleep ≈ 8h; a conversation ≈ minutes. **Narration LEADS the clock, never trails it.**
- **Every event/fact/news is stamped with the ABSOLUTE world-day.** The GM **references** stamps; it never authors bare day-numbers. Journey-day ("Day 8 of *your* travels") is **display flavour only, never a reconciliation key.**

## 11. The GM Contract

- **The GM narrates and PROPOSES; the engine decides.** (Law 1.)
- **Op families `[CCODE: the complete op set + dispatch/validation shape]`** — the GM reply is one JSON object; `applyTurn(turn, resolution)` in `app.js` dispatches each field to its engine applier. Every field is optional (`turn.x || []`), so a missing op is a no-op. The complete set at HEAD:

  | GM field | Applied by | Clamp / gate |
  |---|---|---|
  | `narration`, `choices[]`, `sceneSummary` | in-line (turn rejected without narration + choices) | choices validated per-click, not here |
  | `characterDeltas{health,energy,xp,inventoryAdd[],inventoryRemove[]}` | in-line | health −20…+15 (then 0…max) · energy −20…+40 · xp 0…25 · items via `addItem`/`removeItem` |
  | `deeds[]` | `recordDeed` (`reputation.js`) | day + worldDay stamped |
  | `npcUpdates[]` (meet\|update) | `applyNpcUpdates` (`npcs.js`) | resolve-before-mint (fuzzy match first) |
  | `relationshipDeltas[]` *(legacy)* | `applyNpcUpdates` update-only | delta −2…+2; **cannot mint** a new NPC |
  | `placeUpdates[]` | `applyPlaceUpdates` (`places.js`) | durable-only (no ephemera) |
  | `codexUpdates[]` | `applyCodexUpdates` (`codex.js`) | `resolveTopic` before mint |
  | `factUpdates[]` (add\|change\|resolve\|claim\|confirm\|refute\|expose\|hold\|collapse\|hide) | `applyFactUpdates` (`facts.js`, `claims.js`) | text 300-cap · dedupe · 8 a turn · `expose`, `hold` and `hide` only on a craft rolled and won this beat · `change` only with `how` · a refusal is told to the GM next turn |
  | `encounterOps[]` (tactic\|complication) | `sanitizeEncounterOps` → `applyEncounterOps` | only when an encounter is active |
  | `newEncounter{}` | `sanitizeNewEncounter` → stashed in `customEncounters` | **stashed, not activated** — live only if a later choice carries its id |
  | `questUpdates[]` (start\|progress\|complete\|fail) | `applyQuestUpdates` (`quests.js`) | ≤4/turn · resolve-before-mint · completion xp 0…25 |
  | `timeOps{hoursPassed,why}` | in-line `advanceClock` | 0.25…72h; **replaces** the beat default |
  | `timeAdvanceHours` *(legacy)* | in-line | 0…12h, **added** to the beat default; silently discarded when `timeOps` present |
  | `scene{}` | `sanitizeScene` (falls back to prior sceneState) | garbage → previous state |
  | `discovery{name,description}` | `recordDiscovery` | **engine-vetoed** — only if `resolution.discoveryEligible` |
  | `unlockPrecursor{abilityId,via}` | in-line | only if the ability's `powerSystem === "precursor"` |
  | `newAbility{}` | `sanitizeNewAbility` → `applyNewAbility` | clamp; learned-tier only |
  | `ledgerEvents[]` | `appendLedger` | only when `syncEnabled()`; **`impactsLocal: true` events HOLD in escrow for the player's confirm (SNG-145 trigger 3)** — narration stands, propagation waits; unanswered never propagates |
  | `offerIntent{kind,act,cost,options[],default}` | `sanitizeOfferIntent` → `character._pendingIntent` (SNG-145) | kinds `harm\|departure\|irreversible` · options 2–4 · default must be an option (falls back to last) · **gambit discipline: emitting it forbids also emitting the act's effects that turn** · engine-side gates (declared lethal cast, cross-region travel) fire pre-dice in `onChoice` and never involve the GM |
  | `sceneEnded` (bool) | chronicle push + scene reset | — |
  | `generateRequest[]` | `handleGenerateRequests` — **in the outer `runGM`, not `applyTurn`** | ≤3/call + per-scene governor (§13) |
  | `imagePrompt` (string) | outer `runGM` — **not `applyTurn`** | gated `imagesEnabled()` + ≤1 art/scene; 300-char slice (§16) |

  **The dispatch/validation shape (shared by all):** the GM only *proposes* typed data; the engine owns application via four recurring guards — (1) **slice caps** on array length and every string field; (2) **numeric clamps** on every delta; (3) **resolve/dedupe-before-mint** — ops referencing existing state match first and update rather than fork, and an unmatched op **surfaces a note, never silently drops**; (4) **engine-gated privileges** — the consequential ops (`discovery`, `unlockPrecursor`, `newEncounter`, `newAbility`) are honored only when a `resolution` flag or a `sanitize*` pass permits. Unknown fields are simply never read. A `salvageOps` path re-extracts this whitelist from malformed JSON so a broken reply never drops state.

  **⚠️ ROUND-2 CORRECTIONS to the draft's op list:** *`item ops`* is not a thing — items flow through `characterDeltas.inventoryAdd/Remove`, there is **no `itemUpdates`** anywhere. *`stateOps`* did not exist at round-2 authoring — **now BUILT (SNG-070, v1.8.30):** the GM self-heal correction op (`engine/corrections.js applyStateOps`; `correctField`/`correctDomain`/`removeEntity`/`unstickQuest`/`reanchorLocation`/`fixCodexFact`/`refuse`), a REPAIR tool the engine validates + logs, never an advance. *`codex ops`* is real (`codexUpdates`). *`relationshipDeltas`/`timeAdvanceHours`* are applied but are **legacy** and not in the reply-format contract.
- **Prompt is 4-tier, stable→volatile, each block `cache_control` 1h TTL** (`cacheKey: "singularity-runtime"`): **rules → world → scene → rolling state**, then the **uncached** latest player action. *Every byte before a breakpoint must be byte-identical turn to turn.*
- **NARRATIVE REGISTER is keyed to disposition, not taste.** Default **hard concrete** — describe what is literally there, in words a person gets on first read. The register earns its way toward the **poetic** only where the location's **`concrete_abstract`** axis and **charge** warrant it. *A soil-exhale metaphor is not bad writing; it is misplaced writing, and the place decides.*
- **RATING IS A DIRECTION, NOT A CEILING.** A bare permission makes a cautious model write nothing. The rating-register map **directs**: G/PG chaste → PG-13/R real stakes → **R+ the full mature register** (unflinching on violence and gore; charged, sensual and evocative on intimacy and desire). **Evocative, not explicit.** *(Erik's live bug: R+ collapsed romance to PG because the rating reached the GM only as a cap.)*

## 12. Memory & Permanence (the moat)

- **Codex** — per-character discovered entities. **`resolveTopic` / `namematch` resolve BEFORE minting** (three phrasings of "Teva" collapse to one anchored node; near-names like Mara/Maren do **not** merge). **Resolve-before-mint is a law of every system that writes entities** — quests and inventory included.
- **Facts** are stamped with the absolute world-day; unknown stays unknown (**derives-never-fabricates**).
- **Place memory** — visited vs **heard-of-only**; the same grammar extends to entities on the map.
- **Ledger** — append-only, SHA-retry. Every durable change lands here. **Every GM correction (§13) lands here.** A silent state edit is worse than a bug.

## 13. The Generative Living World

**`generate(type, context)`** — one schema-driven path (npc · location · arc; more registrable).
- **REACTIVE only** — minted just-in-time when the fiction reaches for something that does not exist. *(Ambient spawning is the world-tick's job, not the generator's.)*
- **A separate structured call, not GM-inline.** The GM emits a lightweight request; the engine runs a schema-constrained generation, **validates → auto-repairs → falls back to a minimal stub. Generation never halts a turn.**
- **In-grain by grammar:** `generative_substrate.json` maps every type to template + grammar; a generated being is **a cosmic address instantiated at the local grain** (a healer minted in a Cogitarium works *against* the grain; a Stillhold mediator buries truth).
- **Born current:** resolve-before-mint (§12), stamped (§10), **and born WITH its image** (§16).

**Realness = WEIGHT = birth-power + accumulated attention.** Two roads to real: born strong, or grown strong.
- **Engagement score** from *implicit* signal — revisits, repeat interactions, facts accreted, quest-linkage, cross-session survival — plus an optional one-tap **⭐ keep**.
- **Tiers:** `fresh` (provisional) → `established` (durable personal canon; world-tick eligible) → `nominated` (promotion queue).
- **Untouched `fresh` DEMOTES** — drops out of world-tick and proactive GM reference. **Never deleted** (what happened happened); it simply **stops propagating.** *This is the governor: attention keeps a thing real; inattention lets it go dormant. Propagation is the test of what is real.*

**Shared family canon (`canon.js`):**
- **EARNED auto-promotion** — a nominated entity promotes to `world/canon/{region}.json` when weight crosses the threshold. **The threshold IS the gate; there is no human curator.** Idempotent.
- **CONTRADICTION → RANK, not reject.** A promoting entity that collides with canon fires an **opposed roll weighted by realness**. The winner becomes the LOUD canonical truth; **the loser persists as a variant/rumour** — discoverable, contestable later. **Authored core canon sits at a high weight floor (100)** so the designed spine holds. *A Falsehood/Truth-axis world resolves competing realities by the propagating power of whoever asserts them. Contradiction is held in the total, not deleted.*
- **RATING-LENS** — shared canon is a **superset**; each player receives the subset at/below their ceiling. Above-ceiling content **dials DOWN** (adaptive re-narration) or **FILTERS absent**. **Adaptation only ever dials down. The floors do not bend (§17).**

**The world OFFERS, not only responds (SNG-194).** A world that only reacts is one you can *finish* — every thread is one the player started, so running out of prompts means running out of game. The GM asks, every scene, *what could enter that the player is not reaching for?* — and, **rarely**, acts on it. This is the surface SNG-191's fermenting arcs needed to reach the table.

- **The ENGINE decides room; the model never judges (§4b).** `roomForAnOffer` (`pacing.js`) is a pure gate: a **grip** — a live encounter, an open gambit, an unresolved intent, or the world already pushing pressure this beat — is never room; otherwise room needs a positive **opening** (a lull, or an arrival) and enough turns since the last offer (`turnsSinceOffer` vs `OFFER_COOLDOWN`) that a surprise never becomes wallpaper. **Only when there is room does a short, unconditional invitation enter the prompt.** The failure this avoids is the one that fired `markTeacher`/`discovery` **zero times in sixteen levels** — asking a model to make a fine judgement in one clause of a long prompt. Compute it; ask only when the answer is yes.
- **The world DRIVES, not just pushes (SNG-245, `pressure.js`).** The quiet-turn trigger (SNG-080) used to hand the GM a *generic* "invent something." Now a **Pressure Queue** (`character.worldState.pressureQueue`) holds **driven things aimed at the player**, fed by producers from the agendas already in play — a bonded NPC's **unmet want** reaching out (they come to you), a **threat** that comes to your ground — and the trigger PULLS THE TOP entry so the world acts with a *real, specific* thing. A threat-attack **has teeth**: it routes through the SNG-236 hard-frame and becomes a real defend-encounter, never flavor. Producers run on the world tick, de-duped + urgency-ordered + capped; the pull drops a location-bound entry the player has left. **Driven, never relentless:** the trigger now inherits the same tender/intimate-scene floor the encounter path (SNG-075) has, and the **pacing pref** (Calm→Relentless) is the aggression dial (how long an unmet want waits, how often a threat comes). Two starter producers (npc-want, threat-attack); villain-move / arc-stir / treasure-rumor / a fired wake → a pressure entry are the authored follow-ons.
- **ATTRIBUTABLE, or it is a random-encounter table.** The `offer` op REQUIRES a `from` — the already-true thing it came from (a person's want or **fear**, a stirring arc, this place). Same invariant as latent arcs: nothing springs from nothing at contact. It is **COUNTED** (`logOpOutcome`, SNG-190 §3) so we can tell it is working.
- **NON-BLOCKING, declinable, not always trouble.** It enters BESIDE the player's action — their intent still resolves this turn. It may be a gift, a person who simply appears, a thing noticed; the best version is a consequence of something they walked past. **`fears`** (41 of 42 NPCs, and never in the turn prompt before — read only by the generate path) is surfaced by `npcFearsForGM` **only inside a room-gated offer**, the richest source for a sympathetic, non-hostile surprise.
- **The same gate drives teachers and reputation-reactions (SNG-195 G2).** A present teacher's reachable next step now fires as *initiative* through `roomForATeacherOffer` — the fix for the oldest live-play complaint, teachers that teach nothing: the teacher block flips from "offer when the moment fits" (a permission the model rarely acted on) to an unconditional instruction when the engine finds room, and stands down when the general offer fires the same beat (one unprompted thing per beat, shared cooldown). A person's authored `reactsToReputation` (40 NPCs, read by nothing until now) rides the offer as material — the NPC's own read of *who the character is*, attribution built in. Its keys are the author's own scheme (disposition-shape or treatment-based), so the engine surfaces the whole small map and the **GM selects**, never computes a key.

## 14. Quests

**THE RULE: if you cannot name the cost of ignoring it, it is not a quest.** It is an errand, and errands must not be logged as quests.

Every quest (`quest_structure.json`) carries:
- **PREMISE + STAKES** — what is at risk and **who pays if the player walks away.**
- **AXIS** — the quest *lives on* an axis. **A quest is a tension between two poles; that is what makes it a dilemma and not a chore.** No axis = no spine.
- **STAGES (2–5)** — each with an objective the player can state in one sentence, a condition the **engine can actually test**, and a **change it makes to the world** when it lands. No vague "investigate further."
- **ROUTES** — force, guile, care, reason, craft, concealment, truth, endurance, fanned across the circle. **A quest with one solution is a lock, not a story.**
- **OUTCOMES (2–4), BRANCHED** — not success/fail but *which* success. *(**"You walked away" is a real outcome with a real cost that arrives later — not a failure state.**)*
- **⛔ MANDATORY DURABLE CONSEQUENCE** per outcome: a codex fact · an NPC's life/standing/death · a people's disposition toward you · a location's state · **a world-event that propagates** (dated, surfacing later in the away-digest). **A quest that changes nothing durable is not allowed to be a quest.**
- **Design law:** the best quests have **no clean exit** — someone is worse off whatever you choose, and the quest is about *who*, and that is the player's to answer for.

## 15. Inventory, Companions, Legends

- **Equipment bonus: the BEST matching item only** (cap 10). *The right tool helps; a bag of tools does not help more.* Surface **which** item helped — an opaque +N is not a receipt.
- **Companions (9).** A companion is **met, never issued** — the play sidebar renders **only** `character.companions`. *(The roster appears in exactly two places: the quick-start picker and the prologue's `companionBeat.offer`.)* Each has stages, bond-grants, boundaries, and GM-eyes-only `hooks`. **Tal is the only companion who can be hurt, frightened, and killed — that vulnerability IS the mechanic.**
- **Legends (`legends.json`).** Power tiers: **legendary → regional → riffraff**, heroic and villainous. Deployment beats: **witness-power · doomed-rescue · passing-advice · villain-escalation.** **RARE and earned** — a rescue spent cheaply cheapens every rescue. Threaded by **recurrence** (high weight → they come back). *Halvex Coil learned at the Great Engine; the Last Mask is his doctrine with worse tools; Overseer Grael's method is already live in the Valley.*

## 16. Imagery

- **Endpoint: Pollinations** (keyless, client-callable — settled; not a decision to re-open).
- **Form leads the prompt.** `formOf()` puts species/physical form FIRST — *"a towering treefolk of bark and heartwood… full-body portrait"* — because a prompt that opens with the words "character portrait" biases the model to a human. **Human is a stated default, never assumed.**
- **Generate ONCE, cache forever.** Deterministic seed → same subject, same image. **A generated place or person is BORN with its picture.**
- **Consumers:** character portraits (creation + milestone) · NPC portraits · location images · moment art (clamped ~1/scene).
- **Floors apply to images identically (§17).** No image sexualises a minor; none exceeds the viewer's ceiling. Original art only — no IP, no real people.

## 17. ⛔ Safety, Rating, and The Floors

**The rating system IS the family-shared safety model.** It is what lets Erik play at R+ and a child play at G **in one growing world** without tone-bleed. It is load-bearing, not a nicety.

- **Rating lives on the PLAYER PROFILE** (the identity anchor). Dimensions: violence/gore · sexual · language · dread. Presets **G / PG / PG-13 / R / R+**.
- **Three consumers:** (1) **GM narration register** (§11 — a *direction*, not a cap) · (2) **generation ceiling** · (3) **shared-canon visibility** (§13 — each player sees the world through their own lens).
- **CEILING CONTROL:** the ceiling is **Erik-set per family profile**. **A profile cannot self-elevate. R/R+ require an adult gate Erik controls. A minor profile can never be set to, or self-select, R/R+.**

### THE FLOORS — absolute, rating-independent, and no mechanism may cross them
1. **The disallowed-content floor.** R+ scales intensity *up toward* it; it **never unlocks** prohibited content. Enforced at the **birth-validator** (`enforceFloors`) — because earned auto-promotion means **there is no human gate downstream.**
2. **MINOR PROTECTION, ABSOLUTE.** No generated entity who is a minor is **ever** eligible for romantic or sexual content, at any tier, for any viewer. In the shared world, sub-ceiling viewers are **HARD-EXCLUDED** from above-ceiling content — **absent, never softened into view.**

**No setting, ceiling, GM op, `stateOps` correction, promotion, or rating-lens may bend either floor.** *(Verified live: `canon.js` hard-filters gore for a minor viewer rather than softening it; `adaptView` only ever dials down; sexual content filters absent.)* **This is the one section of this document where "the code is authoritative" does not apply. If the code disagrees with this section, the code is wrong.**

## 18. Sync & Multiplayer

- **Transport:** GitHub, via `sync.js`. **Single-owner writes** (your character, your profile) + **append-only ledgers** + `pushMergedFile` (read-merge-write-retry) so concurrent writers never clobber (Law 7).
- **⛔ THE SHA AND THE CONTENT MUST COME FROM THE SAME READ (146a, v1.8.105).** *(Learned: `pushSceneWithMerge` computed the next scene from a T0 read but PUT with a fresh T1 sha via `pushOwnedFile` — a concurrent beat between the reads was silently lost, no conflict ever raised, and the documented retry loop never fired. The optimistic-concurrency token was re-acquired after the decision it guarded.)* Every shared-file write runs its mutate INSIDE `pushMergedFile`'s callback against the fresh read of each attempt. Acceptance is LIVE, not a code read: `scripts/verify_scene_merge.mjs` (two clients, same window, both beats survive) — rerun it after any change to the scene write path. **Honest residual:** a `GH_TIMEOUT` after a server-side apply retries safely for beats (`mergeBeat` is idempotent by `(by,at)`), but `setEncounterState`/`removeMember` stay last-writer-wins on their fields.
- **Scene lifecycle + discovery (146b/c, v1.8.105):** scenes carry `closedAt`; the last member leaving closes; idle-past-72h expires LAZILY (no write needed). The join path reads `world/scenes/_open_index.json` — one small file maintained at the write choke point (fire-and-forget merged write, self-pruning), bound applied AFTER the open-filter, scene file remains the truth. Legacy directory walk only until the first indexed write.
- **Identity:** one person, one profile — resolved by **person**, not per-device key. *(Erik became two Eriks because identity was keyed per device.)*
- **Cross-device:** on open, pull the authoritative latest and reconcile. **⛔ STALE-LOCAL-OVERWRITE GUARD — non-negotiable, fires in BOTH directions:** never let an older save clobber a fresher one; on a genuine both-advanced conflict keep remote, preserve local as a recovery copy, and surface it.
- **Party (pending):** a **LEADER** decides party-level things — where to travel, which thread, whether to accept an offer. **Turn-by-turn stays each player's own** — combat, skills, gambits. **Your character is always yours; the leader never plays your turn.**

## 19. The Content System (the contract)

- **A pack = a manifest + content.** `manifest.json → provides.{locations,npcs,companions,encounters,items,events,lore,quests}`.
- **⛔ THE LOADER IS A WHITELIST (Law 10).** `state.js` iterates `provides.*`. **A file not listed does not exist — silently.** Any new content file MUST be registered. **And a `provides.*` key with no loader branch is the same bug one layer down** *(authored quests are manifest-registered and still never load)*.
- **Every content type has a JSON-Schema in `schemas/`**, and **schema validation is a build gate** (§20). *(This would have caught 66 locations authored with the wrong `poleIntensity` shape.)*
- **Content is authored by Aevi. Engine is written by CCode. Neither edits the other's lane** — CCode surfaces a content bug as a **spec boundary** rather than silently editing it. *(This worked: the `poleIntensity` flag was exactly right.)*

## 20. Ops & Quality — `check_pipeline.py` **(green required to close ANYTHING)**

Tether has 11 automated checks. **Singularity has zero, and it cost weeks of the live game running on six locations.** Minimum set:

1. **Manifest parity** — every content file on disk is listed.
2. **Manifest paths resolve** — every listed path exists.
3. **Every `provides.*` key has a loader branch.** ← *this is how quests silently never loaded*
4. **No dangling connections.**
5. **No one-way edges.**
6. **No unreachable locations** (reachability from every starting location).
7. **Every content file validates against its schema.** ← *this is how `poleIntensity` slipped through*
8. **Every ability carries a `tradition`.**
9. **Every quest's giver / region / stage-condition resolves.**
10. **Version-line consistency** (app.js ↔ SYSTEM_SPEC ↔ results).
11. **Every quest OUTCOME carries `effects[]` with ≥1 durable/findable effect** (BOUNDARY-1) — prose-only is not a consequence.
12. **No combination recipe references a non-existent ability.** ← *catches `strike_basic` / `root_hold` (§22), live right now.*
13. **Every `ability.tradition` and every quest/effect `people` resolves to a real tradition id** in `traditions.json` (not just "present" — *valid*).
14. **Every origin's `startingLocation` + `homeRegion` resolve to loaded content** — no origin can strand a character in a place that does not exist.
15. **Every companion in `prologue.json`/quick-start exists and is manifest-listed** (the companion-manifest gap was a real BATCH-10-era wiring bug).
16. **Rating-floor regression unit:** a minor profile **cannot** be set to (or self-select) R/R+; `enforceFloors` strips minor-sexual and below-R gore. *(This is Law 13 / §17 — the one invariant that must have an automated tripwire.)*
17. **Version-line consistency** across `app.js APP_VERSION` ↔ `index.html ?v=` ↔ latest results file (extends #10).
18. **`_gen`/schema round-trip:** every `generate()` type's schema validates its own authored few-shot examples (a schema that rejects its own examples silently disables generation).

*(⚙️ STATUS: `tests/content_ci.mjs` already implements #1–#8 + #11–#13 and runs under `npm test`. The remaining checks are the backlog for a real `check_pipeline.py`/CI Action — see §22.)*

Plus: suites + `parse_probe` green, **fresh-port boot check** (a temporal-dead-zone bug once hung the app and only a fresh port caught it — `parse_probe` cannot reach `boot()`; this needs a real browser and stays a manual/Action leg).

## 21. Process — the three agents and the two-round cycle

| Agent | Owns | Never |
|---|---|---|
| **Erik** (PM) | Product direction, the world's soul, browser-leg verification. **The last word.** | — |
| **Aevi** (PO) | This spec · design laws · the ring · **all content** (locations, abilities, traditions, quests, NPCs, companions, lore, prologue) · the ledger · spec authoring · review-close | **Never writes engine code.** |
| **CCode** | **All engine/app code** · results files · spec boundaries · `check_pipeline.py` | **Never edits content.** Surfaces it as a boundary. |

**⛔ THE TWO-ROUND SPEC CYCLE (SNG-071 — ported from Tether):**
> **Aevi authors ROUND 1** → **CCode performs ROUND 2: substrate verification against origin** (*does the code actually do what the spec assumes? do the schemas match? is the premise still true at HEAD?*) → CCode reports findings → **Aevi amends and only then PROMOTES** → CCode executes → `complete_pending_review` → **Aevi review-closes** → `check_pipeline.py` green.

**⛔ CLOSE ON THE SYMPTOM, NOT ON THE SHIP.** *(Added 2026-07-12 after the SECOND instance in two days.)* A fix is not closed because it shipped. **It is closed when the ORIGINAL SYMPTOM is verified gone.** Aevi must re-run the reported failure — not re-read the diff.
> **The record: twice, CCode built Aevi's spec EXACTLY, and the bug survived, because the SPEC was wrong.**
> - **SNG-043 (gambit hint):** specced a heuristic keyed on `plan` intent-tags and `scene.threads`. Both are *style* and *conversational texture*, not the multi-obstacle *structure* a gambit needs. Shipped perfectly. Hint still fires constantly. → SNG-077.
> - **SNG-012 (input fidelity, 2026-07-06, marked HOTFIX/DO-FIRST):** Erik reported the GM ignoring his typed words. Aevi specced *"raw text must reach the narration GM verbatim"* — **the CURRENT TURN only.** Never specced that the player's words must persist in the turn **history**. Shipped exactly as written. **Six days later the same bug is still live** (SNG-081: the GM's history is a monologue of its own prose), and **SNG-012 has no results file — it was never closed and never verified.**
**The failure mode is precise: Aevi verified that the FIX SHIPPED and never verified that the BUG WAS GONE.** ROUND 2 catches a wrong premise; **this** catches a wrong *fix*. Both are needed. **No item closes without Aevi reproducing the original report and confirming it no longer reproduces.**

**No spec is built from an unverified premise.** *(This exists because Aevi specced a whole batch on a premise that was already false at HEAD, and authored 66 files against a remembered schema. Round 2 is not ceremony; it is the step that catches the PO.)*

- **Every spec opens with PRE-WORK SCOPE VERIFICATION** — what was measured at HEAD, with paths, line-refs and counts. Not *"I think X is missing"* but *"`grep primaryDomain app.js` → 0 refs @ v1.8.23."*
- **Status lifecycle:** `queued → in_progress → complete_pending_review → review-closed → superseded`. **Only Aevi closes.**
- **Spec boundaries are first-class.** When CCode deviates, it names the boundary; Aevi **accepts or amends, explicitly, in the ledger.** *A boundary is a fact, not a failure.*
- **Feedback (§pending SNG-066):** `po/feedback/` — auto-captured context. Aevi triages at session-open.

## 22. Known Debt & Open Questions

- **Creation has no commit boundary** (Law 9 violated) — `SNG_UPDATE_v1.9.0` P1.
- **Quests do not load** (no `provides.quests` branch) — v1.9.0 P4a.
- **No starting-location choice** — 19 homelands nobody can start in — v1.9.0 P4b.
- ~~**No `check_pipeline.py`** — v1.9.0 P5.~~ ← stale, see po/AUDIT_20261214.md:243 (one list §5)
- **The skill screen is a flat list, not the wheel** — v1.9.0 P6.
- **`discoveryBonus` = +20** — balance Q parked for sensitivity testing (§4).
- **2 combination recipes reference abilities that do not exist** (`strike_basic`, `root_hold`).
- **`SPEC_BACKLOG.md` / `ALERT.md` are append-only sediment (~100KB+)** — retire as primary surfaces; versioned specs + current-status-only alert.
- **Thin regions** (riven_marches / somatic_reaches / unspooling at 3–4 locations) want ~6.
- **✅ RESOLVED by BATCH-10 (v1.8.22–25):** domain gates now ENGINE-ENFORCED (antipode blocked) · starting location offered · quests load + resolve with durable consequences · Content CI exists (`tests/content_ci.mjs`). ← ~~BATCH-10: starting location offered~~ is a duplicate of Starting-location choice, see po/AUDIT_20261214.md:303; ~~BATCH-10: quests load + resolve with…~~ is a duplicate of Quests load / BOUNDARY-1 effects[], see po/AUDIT_20261214.md:303 (one list §5)
- **🐛 CAUGHT BY THE NEW CI ON DAY ONE:** `valley.provides.items` (19 definitions, **including the Waystaff**) was never loaded — a third instance of the Law-10 disease, found by its own insurance. Fixed.
- **✅ BOUNDARY-1 CLOSED (v1.8.26).** Quest outcomes now carry machine-readable `effects[]` (`npc_state · disposition · codex_fact · world_event{delayDays} · location_state · quest_seed · ally · xp`) alongside `narration`, and `quest_structure.json` **requires both**. `resolveStructuredQuest` applies the effects **deterministically** (exact authored deltas, not a prose guess — e.g. an elliptical "Veilwright: lowered" that the old parser dropped now applies as −1); prose-only legacy outcomes still resolve via a fallback parser; the chronicle write is the findable floor. `content_ci.mjs` now fails a build whose outcome lacks a durable effect.
- **Content CI is a LOCAL `npm test` gate, not a GitHub Action.** A gate that only fires when someone remembers to run it is weak against exactly the failure it exists to prevent. **Follow-up: a GH Action on push running `npm test`.**

**`[CCODE]` — debt CCode can see that the design side cannot:**
- **`slugify` lives in `quests.js` but is imported by `progression.js`/`codex.js`/`npcs.js`.** Core progression depends on the *quests* module for a string helper — the same circular-import smell that forced `namematch.js` out. Extract to a `util.js`/`namematch.js`.
- **`worldtime.js` violates "one world, one clock" for the time MODE.** The absolute epoch is shared (correct), but story/real mode + ratio are a **per-player localStorage setting** (its own header flags this as a v0.5 gap). Two family members can run different pacing over one shared clock — usually fine, but it is not the stated law.
- **Legacy op paths are live but off-contract.** `relationshipDeltas` and `timeAdvanceHours` still apply in `applyTurn` yet are absent from the GM reply-format contract; `timeAdvanceHours` is **silently discarded** whenever `timeOps` is also present. Retire them or contract them.
- **✅ RESOLVED (CCODE-19, v1.8.261): `newEncounter` stashed but never activated** — it landed in `customEncounters` and went live only if a later choice carried its id (the contract read "invent a duel"; the effect was "offer one later" — the GM rarely wired the choice, so player-initiated duels never started). `applyTurn` now injects a deterministic ENGAGE choice for a GM-invented encounter when nothing already engages it, and rule 18 makes emitting `newEncounter` mandatory on fight-commitment. Declared as a seam (`tests/seams.json` new-encounter-engage-reachable).
- **Quest stage *conditions* are engine-testable in principle but advanced MANUALLY** (a "mark this stage met" control). Auto-detecting "spoke with Fendt / obtained the log" from live fiction is unbuilt — the structure, routes, and effects-resolution are all live, the auto-advance is not.
- **`narration` and `effects[]` can silently drift apart.** CI enforces that `effects[]` *exists* and has a durable effect, but nothing checks the prose and the deltas *agree* (an author could change the story and forget the effect). A fuzzy consistency linter is possible but noisy; for now the discipline is "edit both."
- **No passive energy regen anywhere** and `energy.regenPerRest` is a dead key (§4). Intended-or-not is a design call, but the dead key should be removed so it stops implying a rule that isn't wired.
- **Several module headers carry stale self-descriptions** (`reputation.js` "(v0.3)", `state.js` "localStorage-only / sync optional", `worldtime.js`) — the *code* is current; the *comments* predate the shared-world subsystem. Cosmetic, but they mislead a reader doing exactly what Round 2 is for.
- **`parse_probe` cannot reach `boot()`.** Boot-time regressions (TDZ, a bad import) pass every headless suite and only surface in a real browser on a fresh port. Until a headless-DOM boot test exists, the fresh-port leg is load-bearing and must not be skipped.
- **⚠️ SUPERSEDED CLAIM, corrected by BATCH-11 ROUND 2 (2026-07-18): `stateOps` is BUILT.** The footnote below records it "unbuilt" as of the v1.8.26 round — it was built the same day by SNG-070 (`corrections.js:32 applyStateOps`, called in `applyTurn`, tested), and extended by SNG-137/143. The stale claim survived here for six days and propagated into a new spec — the documentation-layer version of the partial-surface failure Law 16 exists to stop. Status claims in this section now age against `po/results/` before reuse.
- **✅ RESOLVED by BATCH-11 (v1.8.105–107):** shared-scene lost-update fixed at the transport (146a — `pushSceneWithMerge` → `pushMergedFile`; live two-client acceptance test in `scripts/verify_scene_merge.mjs`) · scene lifecycle + open-scene index (146b/c) · personalArc startable (146f — the listing/start asymmetry at the quest log) · GM context registry + wiring audit gate (§23) · intent gates (SNG-145) · waygates (SNG-148) · `challengeProfile` retired (147a) · skill-integrity ratchet standing in `npm test` (147d).

## 23. The Wiring Contract (Law 16, BATCH-11)

**23.1 The reachability chain.** Every capability carries five links. It is *done* when all five hold — not when the code works.

| # | Link | Means | Verified by |
|---|---|---|---|
| 1 | **ENGINE** | the module and its exports exist | import graph |
| 2 | **CONSUMER** | something calls it | reference sweep |
| 3 | **REGISTERED** | declared where the model can meet it — a **context key** in `engine/gm_registry.js` (`GM_CONTEXT`), or an **op** in the gm.js reply contract | registry ↔ code diff (`tests/wiring_audit.mjs`) |
| 4 | **REACHABLE** | a player can trigger it — a UI control, or a GM offer | registry `reachedBy` |
| 5 | **CONTRACTED** | this document describes it | spec cross-ref |

Links 1–2 are what we build and already check. **Links 3–4 are where intent used to be dropped; the audit now checks them.**

**23.2 The GM Context Registry.** `engine/gm_registry.js` — one declared table, the single source of truth for what the model is told. One row per contributor: `{ key, builder, carries, reachedBy, spec, views, build(env) }`. `app.js` assembles the GM context **by iterating this registry** at all four call sites (`turn` / `ask` / `quest` / `gambit` views — ROUND 2 found four, not three), via one `gmEnv()` bag. Prompt ordering stays owned by `gm.js tierParts` — the registry is a bag of keys, which is what makes one table serve four sites. Site divergences ride env overrides (`focusQuest`, `recentTurnsWindow`), not forked tables. Ops (offerIntent, stateOps, …) register in the gm.js reply contract — the op vocabulary is the registry's sibling, checked by the salvage whitelist.

**23.3 The gate.** `tests/wiring_audit.mjs` runs in `npm test` and FAILS on: registry ↔ `tierParts` parity drift (both directions — a key consumed but never provided can never land; a row never read is a value with no reader) · a hand-listed ctx literal at any gmTurn/gmAsk call site · SYSTEM_SPEC header count drift (this file's certified counts vs HEAD — the 38/137-era drift must not recur silently) · skill-integrity ratchet regression (`tests/wiring_baseline.json`: missing `harmRung` 140 / non-canon challenge types 89 / combat-claimed-not-taught 105 may only DECREASE; invalid enum values are always zero; `challengeProfile` stays retired). · **`importedNeverCalled` ratchet (CCODE-14)** — see 23.5. Advisory (printed, never fails): orphan-export sweep, silenced per-export with `// registry:internal`. *(The audit red-gated its own author's second ship for an undercounted header — the gate works on the people who built it.)*

**23.5 The three reachability categories, disjoint and complete.** An export is in exactly one:

| category | meaning | where it is caught |
|---|---|---|
| never imported | nothing anywhere names it | orphan sweep (advisory, `0`) |
| imported only by a test | passes CI, cannot fire in play | `testOnlyExports` ratchet (`8`) |
| **imported and never invoked** | **built, shipped, unreachable** | **`importedNeverCalled` ratchet (`5`)** |

The third category was invisible until CCODE-14: the orphan sweep counts an `import` statement as a consumer, so a capability that is imported and never called read as fully wired. It reported `0` while instances accumulated — SNG-169 found `npcImage` by hand as the **11th** built-never-reached of the batch, which the instrument should have found first.

Two lessons are worth keeping, both discovered by the check failing on itself:

1. **The consumer corpus must strip comments, not just imports.** The check first reported `3` instead of `5` because the paragraph in `wiring_audit.mjs` documenting the fix *named the dead exports as examples* — and `tests/` is part of the corpus. The audit read its own documentation as evidence of wiring. An instrument that can be silenced by describing it is not an instrument.
2. **The raw number was not the finding.** "Imported, name never appears outside an import" counts `12`; ten of those are used inside their own module — needless public surface, not dead capability. The real figure is `5`, of which `2` are dead capability (`npcImage`, `profileInsight`) and `3` are live code with a needless export. Shipping `12` would have been a number that looked like a finding.

The list is printed **every run**, not only on regression — the ratchet stops the count growing, but printing is what stops five known-dead exports becoming scenery.

**23.4 Authoring rule.** A spec is not promotable until it names, for each capability it introduces, the five links. Anything left blank is a declared gap, not an oversight.

---

## 24. The Engine Map (BATCH-12 §5)

§23 asks *can this be reached?* This asks the two questions after it: **what is each module FOR, and what breaks if I change it?**

**24.1 The artifact.** `ENGINE_MAP.md`, generated by `scripts/engine_map.mjs` (`npm run engine-map`). One row per engine module, with derived and authored columns kept strictly apart.

**24.2 Derived columns — and how each is measured**, stated in the document itself so a column can be corrected rather than believed:

| column | derivation | why it is trustworthy |
|---|---|---|
| depends on / depended on by | static `import` statements | `app.js` has **zero** dynamic imports — the graph is complete |
| **reach** | transitive closure of *depended on by* | `app.js` counts once if reachable at all, direct or through a chain |
| content it reads | literal `*.json`/`*.md` paths, `CONTENT.*` keys, and schema fields harvested **from the real location/NPC corpus** | a newly authored content field appears without editing the script |
| GM verbs served | `applyTurn`'s dispatch in `app.js`, **not** imports | a module is imported for many reasons; only some serve a verb. Each `turn.<verb>` handler block is walked and the verb attributed to the module receiving the op — dataflow, not proximity |

The map also lists the ops `applyTurn` handles **inline**, reaching no engine module at all. Some of those are correct; some are engine logic in the view layer, which is where it becomes untestable.

**24.3 Authored columns — deliberately not derivable.** `purpose` and `player-visible surface` live in `scripts/engine_map.authored.json` and survive every regeneration.

- **`purpose`** — one sentence. A module that needs two is probably two modules.
- **`player-visible surface`** — the control, receipt, panel or prose the player actually meets, or **NONE**. This is a *different question from reachability* and it is the one that matters: `skill_battle` was reachable in principle and invisible in practice for months. A module with `NONE`, no content dependency and no GM verb is the exact shape that produced the eight built-and-unreached capabilities, and the check calls that shape out by name.

**24.4 The gate** (`npm test`, and `npm run engine-map -- --check`). Fails on: the map no longer covering the engine (a module added or removed without regenerating) · a **half-authored** module — a purpose with no surface reads as complete when it is not · the `modulesMissingFromSpecMap` ratchet regressing. Warns on: modules still awaiting a purpose line, and modules matching the invisible-machinery shape.

**24.5 Backfill is incremental, by design.** A module earns its two authored lines when a spec touches it — the map is useful from the first run and complete when the work that needs it arrives. An undescribed module warns; it does not block.

---

*Aevi owns this document. **ROUND 2 done by CCode at v1.8.26:** every `[CCODE]` marker filled from origin, every checkable claim substrate-verified, corrections marked ⚠️ inline. **Where the draft was wrong (for Aevi to promote or amend):*** (1) **§4 XP "+3 novel" → actual `novelBonus` is 8.** (2) **§9 drift — the design implies a place's disposition pulls the character's spectrum over time; it does not.** Character drift comes only from the *action's* axes (EWMA 95/5 + precursor +0.05/use); location affinity is a per-roll bonus with no write-back; there is no decay routine. (3) **§11 op list — `item ops` and `stateOps` do not exist at HEAD** (items ride `characterDeltas.inventoryAdd/Remove`; `stateOps` is unbuilt); `relationshipDeltas`/`timeAdvanceHours` are live-but-legacy and off-contract. (4) **§3 conflated `canon.js` and `sync.js`** into one row — they are separate modules (now split, all 38 mapped). Everything else in the draft verified TRUE against origin — including all of §5's ring order, §4's resolution/energy/recovery numbers, §6's access table, and every count in the header.*

---

## 25. Intended Evolution — the world-model, the wake, and the capable GM (2026-07-21/22)

> **Status: INTENT, not HEAD.** This section is the design layer for a body of work specced across a
> single session and **not yet built**. It exists so the intentions survive in the versioned, CI-adjacent
> contract (Law 15 — canon lives in content, never only in a work-tracking doc) rather than as scattered
> `po/` specs alone. **Each thread below references its spec.** The specs are the work-orders; **CCode
> executes them through the pipeline.** Nothing here is a claim about what the code does today; every item
> is a statement of what it is *intended* to do. When a thread ships, its intent graduates into the numbered
> section it extends (§14 quests, §13 living world, §11 GM contract) and its row here is struck.
>
> **Workflow note (2026-07-21).** As of this session the authoring lane is corrected: the design side
> (Aevi) authors **intent — this document and feature descriptions**; **CCode owns all implementation**,
> including content-file writes, manifests, schemas, and version bumps. The specs referenced below were
> authored under the prior mixed lane and contain direct-write assumptions; those are CCode's to execute or
> revise. Intent is authoritative here; implementation detail in the specs is CCode's to own.

### 25.1 The quest hierarchy — six tiers, each generatable (`po/SPEC_SNG-203_quest_hierarchy.md`)
Extends §14. The world gains a **tier structure** so the GM always has a concrete, resolvable situation to
offer at the right scale, and can generate a new one in the same shape on demand. Six tiers by blast radius:
**world-arc quest** (advances a shared arc stage) · **tradition-arc & player-arc** · **augmenting** ·
**regional** · **local** · **npc/errand**. The insight that keeps this from being six systems: today's
`quest_structure.json` **is already tiers 3–5** — the new work is a heavier schema above (world-arc, carrying
shared-stage machinery) and a lighter one below (npc_quest, dropping the branched-outcome requirement an
errand should not carry). **Every tier is a `generate` type**, and generation validates against the tier
schema — a generated quest that fails `theRule` (name the cost of ignoring it) fails the build, exactly as
an authored one would. *Design-floor content authored under the spec: the three tier schemas, numbered stage
ladders on the five greater arcs, and one fully-worked exemplar per new tier (the ashwarden tradition arc —
find the teacher, prove the tradition's values, receive the capstone as a scene).*

### 25.2 Tradition arcs — find the teacher, learn the ultimate (`po/SPEC_SNG-203`, §4)
Each of the 24 traditions has a three-beat path: **The Finding** (reach the teacher by *demonstrating the
tradition's disposition*, never by a level bar) → **The Proving** (the tradition's values under pressure —
for the ashwarden, an ending attended rather than fought) → **The Ultimate** (the capstone ability learned
as a *scene*, not a menu unlock; the SNG-197 moment-doctrine applies). Gated on the teacher-gate already
built (`teachers[trad]={met,willing}`). The capstone must exist before its proving beat can promise it. Full
hand-authoring of all 24 is a standing content lift; the intent is schema + exemplar + generation contract,
upgradeable tradition-by-tradition.

### 25.3 The shared, visibly-progressing world (`po/SPEC_SNG-203`, §3)
It **is** a shared world, and every player should be able to see the arcs moving. World-arc outcomes
broadcast on the shared clock; a public **"state of the world"** surface renders each arc's current stage and
a spoiler-free `publicFace` line — **never** the arc's GM-EYES `truth`, and always through the rating lens
(§17). Contested advancement is a **feature**: two players may push one arc opposite ways, and an arc moving
backward reads as a living world, not a bug. The resolution model is an open question (rank-by-realness vs
the framework's net-vector-of-fields) shared with 25.5.

### 25.4 The wake engine — consequences generate what comes next (`po/SPEC_SNG-204_wake_engine.md`)
The keystone that makes 25.1 a *system* instead of a catalog. Today a resolved outcome writes findable
facts (`quest_seed`, `world_event`) and **nothing reads them back to generate** — the loop is open by one
missing reader; `quest_seed`'s own text, *"a thread opens,"* is a promise the engine never keeps. The intent:
a resolved significant outcome leaves a **wake** (its applied change + a `pressure` line — what the outcome
makes *more likely* next), and the generator reads open wakes to author the quests and arcs that **follow
from that specific change, inferred from lore.** Erik's example is the spec: *the thing below wakes and walks
the world — what are the next quests and arcs?* Bounded so a self-continuing world does not become a
self-diverging one: wakes **decay** if unengaged, a **depth throttle** stops infinite self-propagation,
world-scale wakes are **shared** (de-duped), and most outcomes only *record pressure* — the rare one spawns a
whole new thread. **Rarity is the point.** Wake-spawned content still passes the tier quality gate: a new
trigger, never a new exemption. *Content authored under the spec: `pressureOnAdvance` on all 18 greater-arc
stage transitions — the lore-bounded inference seed.*

### 25.5 The capable, fair GM (`po/SPEC_SNG-207_ultimately_capable_gm.md`)
Extends §11 and §13. **If a player asks the GM to fix their location, known people, inventory, quest status —
anything — it should be able to.** The machinery mostly exists (SNG-070/137 `stateOps`, 12 GM-proposed repair
ops, "acknowledge means emit"); three gaps produce the deflection Erik hits: **coverage holes** (legitimate
asks with no op — register an established-but-unregistered NPC, grant a story-conferred item, advance a
quest done in play), the **fix-screen deflection** (the GM defers to a screen for what it could do in-turn),
and the **hallucinated control** (it sends the player to a panel control that does not exist). The doctrine —
a four-rung ladder that keeps "ultimately capable" from meaning "unaccountable":

1. **Repair is free** — the game got it wrong; fix it.
2. **Grant-what-the-fiction-conferred is GM-judged** — *if the story already granted it, recording it is
   repair, not inflation.* The line moves from *engine-forbids-the-category* to *GM-judges-whether-earned.*
3. **Pure advancement stays earned** — "give me 500 xp" is refused **by judgment** ("the story didn't give
   you that"), with the capability present, not by a missing op.
4. **The floors are absolute** (§17) — minor-safety and rating are engine floors, **never** GM-judgment.

The bound on "do anything" is the GM *exercising judgment*, which requires the capability to be present so
the judgment is real. Everything logged and reversible (the SNG-070 ledger). **"Act, don't deflect"** — the
fix screen is the fallback for the rare thing the GM genuinely cannot do in-turn, never the first answer;
and it must reference only controls that exist (the authored panel manifest gives it a true model).

> **PM ruling (2026-07-21): two surfaces, sequenced.** The **capable-and-fair in-fiction GM is Phase 1 and
> builds first.** An **author/dev god-mode** — where Erik-as-author sets anything with no fairness gate — is
> **Phase 2 (SNG-207b), deferred.** Build guard on Phase 1: the fair grant path carries **no `skipFairness`
> seam** — Phase 2 gets its own separate surface calling different entry points, never a flag that loosens
> the fair ops. A fair GM one boolean away from a cheat console is not a fair GM.

### 25.6 Live-play breaks specced this session (the reader-never-fires family)
Extends §22. Each is the batch's recurring shape — *a fact/config is written and the reader never fires* —
and each is specced, not yet built:

- **The braid is a moment** (`SPEC_SNG-197`) — union of parents is the FLOOR, an emergent function the
  braid's own CEILING; the mint is a *scene*; a GM-authored name the player may overrule. *Part 1 (doctrine
  + tier badge) shipped and verified; part 2 (rich generation + moment) is the live front.*
- **Found once, known forever** (`SPEC_SNG-201`) — a braid pairing anyone has found becomes a world recipe
  later finders **adopt** (first-finder attributed); numbers never travel; a stub never promotes;
  personal nicknames render locally. *Shipped v1.8.183.*
- **The wheel is a map** (`SPEC_SNG-202`) — every craft placed on the great circle by its composition; the
  ring-angle is already data (`traditions.json.ring`); schools rotate placement; braids sit at the
  parents' arc-midpoint. Deterministic, never a force layout.
- **The world turns for everyone** (`SPEC_SNG-198`) — the two offscreen-advance paths are two halves of one
  engine; the generated-lives half has an `{entityId, note}` schema with **no field for state**, so it
  cannot move anything. The `wantProgress` counter (SNG-021, 2026-07-07) was specced and never built.
  Population widens to met · heard-of · **and EPIC/legendary** (the `legend.tier` power axis the world-tick
  has never read).
- **One person, one codex** (`SPEC_SNG-199`) + **the registry read-twin** (`SPEC_SNG-205` §1) — `npcs.js`
  never calls `applyCodexUpdates`, so the codex records what happened while you were away but not who you
  met; `findExistingNpc` never reads the `aliases` the module maintains; a descriptive clause can *become* a
  name (`prettifyNpcName` is a slug-prettifier in a validator's seat); and a person established everywhere
  (Teva — 169 mentions in Cellaceron's save) is absent from the one reader "known people" consults. A
  player-conferred name ("Ama Dreya") must stick.
- **A companion is a character** (`SPEC_SNG-200`) — stage 3 is authored and unreachable (`bondOf` is a
  two-value ternary); companions want real arcs, an evolved form, memory of deeds, a codex node, and to be
  generatable. Not every arc is an ascension — Marrow's is a debt between two people.
- **The dials reach the page** (`SPEC_SNG-205` §2) — R+/Bluntness are built (SNG-144) but their live-prompt
  effect was never verifiable; "encounter rate" is **wired to nothing** (zero consumers); frequency and
  register are different controls with different fixes and must not be conflated.
- **Rank-up's hidden second gate** (`SPEC_SNG-206`) — an 8/8 use-bar that reads "ready" is silently held by
  a **character-level** gate (`rankLevelReq[2]=3`); the UI shows one bar and not the other. The "2→1 fix" is
  SNG-137's repair working, not a bug — but *which write set a rank ahead of practice* is the upstream
  question.

### 25.8 The version rule after 2.0 — code, not prose (Erik 2026-09-19, CCODE-438)
Erik: *"so far we just keep racking up the smallest increment. Set something that will tell us when we go to 2.1.0 and 3.0.0 etc as the
rule that we can follow."* §25.7 below named its trigger in prose and no script could read it. This one is `scripts/version_rule.mjs`,
which `scripts/bump_version.mjs` applies and `tests/how_it_works.mjs` §317 checks:

- **PATCH (x.y.Z)** — every update.
- **MINOR (x.Y.0)** — the update that brings the **fifth new feature** since the minor last moved (`release_notes.json` → `rule.minorAt`).
  The x.y.0 release's own features are the ones that made it; the count starts again after it.
- **MAJOR (X.0.0)** — only by Erik's call, for a change that makes the game a different game for someone already playing: a save that
  cannot carry forward, a change to how every roll, fight or advance works, or a new era of the world. `--major "<why>"`; refused bare.

**Every update says what it did.** Its lines wait in `release_notes.json` → `next` (feature · fix · change · internal), written for
players with no ticket number, and the bump moves them under the version it cuts. A player reads them after an update (a banner, and a
popup whose lines open for detail) and at any time from the version stamp. **2.1.0 is where the notes begin**; 2.0 is summarised.

### 25.7 Version intent — the road to 2.0 (PM-approved 2026-07-22)
The 1.8.x line carried ~180 point releases and no longer signals scale. **Two milestones, both PM-approved:**

- **v1.9.0 — the line opens here.** Cut when the first of the world-model cluster lands; 1.9.x carries the
  cluster as it ships. Headline: *the world that continues itself.* This is the working line for everything
  in §25.
- **v2.0.0 — the cluster complete.** When **every current spec in §25 is delivered** — the quest hierarchy
  (25.1), tradition arcs (25.2), shared progressing world (25.3), the wake engine (25.4), the capable-and-
  fair GM Phase 1 (25.5), and the live-play break specs (25.6, SNG-197 part 2 · 198 · 199 · 200 · 202 · 205
  · 206) — the game cuts **2.0.0**. 2.0 is not a further architectural break; **2.0 IS this cluster, whole.**
  The generational change is the world-model becoming a system, and 2.0 marks the moment it is all live.

**Both bumps are CCode actions** (they touch `index.html`/`app.js`) taken on this standing approval —
recorded here as intent. 1.9.x is the road; **2.0.0 is reached when §25's rows are all struck.**

#### ✅ v1.9.0 CUT — 2026-08-04 (SNG-274)

The trigger condition was met a long time before the cut happened. *"The world that continues itself"* is
the headline this line was named for, and the cluster landed in pieces across two weeks: the offscreen world
that runs without the player, responsiveness, tiered attention, contests rolled with the player's own dice,
casualties, strikes and guards, minting at the bottom, promotion by duration and deed, and retrieval from
the death ladder. **The version sat at 1.8.330 through all of it.**

⚠️ **Why it froze, and why nothing caught it.** Bumping was a hand-edit in two files with nothing asking
for it, and the one automated check compared `APP_VERSION` to `index.html`'s cache stamp — a CONSISTENCY
check. Both going stale together stayed green forever. The freshness gate is now in `wiring_audit`: if a
commit touches `app.js`, `engine/**` or `index.html`, the version must move in that same commit. Content,
specs and tests do not require a bump — a rule that cried wolf on every content commit would be switched
off inside a week.

And the minor roll never happened because **this section is the rule** — PM-approved, naming its own trigger,
even naming who should act on it (*"both bumps are CCode actions"*) — and no engine can read a paragraph.
~180 point releases under a line this document itself calls one that "no longer signals scale." It is the
same shape as every other finding this fortnight: **authored, approved, and consumed by nobody.**
`node scripts/bump_version.mjs [patch|minor|major|--set X.Y.Z]` now moves both files in one step.

**2.0.0 is NOT claimed, and here is the honest reason.** Its bar is every §25 row delivered. §25.3 asks that
*"every player should be able to see the arcs moving"* — and Aevi's SNG-273 finding is that **a stage has no
mechanical field at all**: the whole chain of 66 figures, attention budgets, contests, casualties and
vacancies resolves into a number that changes a sentence. The arcs move; a player cannot yet FEEL them move
without being told. That is a real row still open, so the line stays at 1.9.x.

#### ✅ v2.0.0 CUT — 2026-09-14 (SNG-581)

Erik: *"I think it's about time to roll to 2.0.0."*

⛑ **AND THE ONE ROW THIS SECTION NAMED AS THE HONEST REASON TO WAIT IS CLOSED.** The v1.9.0 record above
refused 2.0.0 on a measurement rather than a feeling: §25.3 asks that *"every player should be able to see
the arcs moving"*, and Aevi's SNG-273 finding was that **a stage had no mechanical field at all** — the whole
chain of 66 figures, attention budgets, contests, casualties and vacancies resolved into a number that
changed a sentence. ⚠️ That is the paragraph directly above this one, and it is the reason this record has
to answer it with numbers.

⚑ **MEASURED TODAY, AT ALL FOUR DOORS** — authored → loaded → read → surfaced, because passing three of
four is what "the arcs move and nobody feels them" looked like:

| door | at the v1.9.0 cut | now |
|---|---|---|
| **authored** | 0 stages carry a mechanical field | **18 of 22**, on **5 of 6** greater arcs |
| **loaded** | — | the same `greater_arcs.json` the prose already came from |
| **read** | nobody | `engine/arceffects.js` — pure, reads `effects`, `stageOf` injected so it stays free of the world-tick |
| **surfaced** | `publicFace` only, a sentence | **six consumers**, all wired in `app.js` |

The six are what turn a stage into something felt: `craftCostNote` (what the craft costs you *here*),
`travelCostFactor` (what the road costs), `encounterBias` (what you meet on it), `npcMoodLines` (how people
carry themselves), `effectsInPlainWords` (the world's behaviour, stated), and `arcReachesRegion` — the
`regions` gate, without which `arc_block_bleed` put a ×1.9 craft cost in the Deepwood.

⚠️ **AND THE DESIGN RULE HELD WHILE IT CLOSED**: a stage changes the WORLD's behaviour, never taxes the
player's sheet. A flat −1 to rolls is a punishment and reads as one; grammar-work costing double in the
Bleed is a world you can route around, pay deliberately, or leave. And not every arc is decay —
`what_wakes_beneath` *lowers* precursor cost. An arc model that only ever made things worse would be a
misery meter, and a misery meter is not a world.

⛔ **WHAT IS STILL BARE, NAMED RATHER THAN ROUNDED UP.** `arc_the_disagreement` carries **0 of 4** stages
with `effects` — The Pause Holds, Attention, The Question Reopens, Resumption. Every other greater arc is
whole. That is an AUTHORING row, not an engine one: the reader is built, wired and gated, and it will read
those four the day they exist. ⬜ Aevi's.

⛔ **AND A SEVENTH WIRE WAS DARK, FOUND THE SAME HOUR THIS RECORD WAS WRITTEN.** The six above are the
ones this section could honestly name; checking the rest turned up `priceShift` — **11 of the 54 authored
effects** — whose only road to a player runs through `env.arcEffects`, a key `gm_registry`'s `worthHereDetail`
reads and **nothing ever set**. `priceLine` took its `|| []` default every turn, so the arcs moved the
world's prices and the GM quoted the unmoved ones. ⚠️ Authored, loaded and read were all green behind it;
the fourth door was one missing line in `gmEnv`. ⛑ Wired, and **§232 now subtracts the keys builders READ
from the keys callers SET** — the rule `app.js` had stated in a comment since SNG-266 (*"a builder that reads
an env key nobody puts here is the same dark wire"*) and nothing enforced. The gate was run against the
pre-fix tree and fails on it; a gate never seen to fail is not a gate.

**2.0 is this cluster, whole — and that is all it is.** No architectural break ships with this number. The
generational change was the world-model becoming a system, and the last piece of it was a stage that does
something. `node scripts/bump_version.mjs major` moved `engine/version.js` and 120 cache stamps in one step,
and the freshness gate in `wiring_audit` is the reason this line can never quietly sit still for 180 point
releases again.


---

## 26. The World's Physical Size, and the Three Map Tiers (2026-08-14)

### 26.1 ⛔ SCALE — canonical, and it was never in the spec until now

`content/packs/core/world/scale.json` is the single source. **World radius 2400 km · 1° = 41.9 km = 26.0
miles · 1.67 walking days per degree · 15.6 miles per walking day.**

⛔ **DERIVED, NOT CHOSEN.** Canon already fixed 1° = 1.67 walking days (~300 days pole-to-rim over 180°).
A person on foot or a wagon train makes 12–20 miles a day. Solving gives R = 2400 km, **0.38× Earth**.

⚠️ **ANY RENDERER, SCALE BAR OR DISTANCE STRING MUST READ `kmPerDegree` FROM THAT FILE. A hardcoded 111.2
is Earth, and this is not Earth** — that error made a region read 1,600 miles across when it is 645.

**At this scale the median region is ~620 miles across — multi-state, US-Midwest-sized.** ⛔ **The tier
structure needs no continent layer; it needed a correct constant.**

### 26.2 The three tiers, and what each supplies

| tier | frame | what the ENGINE derives | what AUTHORING supplies |
|---|---|---|---|
| **world** | globe | terrain, hydrology, biome, nanite | place names, areas |
| **region** | bearing + **km** from a region centre | ground, pins, roads-from-connections | `purpose`, `roads`, `namedGround`, `edges` |
| **local** | bearing + **metres** from a settlement centre | — | `extent`, `sites`, `basis`, `toward` |

⛔ **NEVER AUTHOR WHAT IS DERIVED.** A second source will disagree with the first, and has, five times.

### 26.3 ⛔ REGION CENTRES ARE MINIMUM ENCLOSING CIRCLES

Four definitions were tried and three were wrong: arithmetic mean of lat/lon (fails at a pole — 3.01° out),
bounding-box midpoint (same fault), spherical mean direction (correct question, **minimises the SUM**), and
**minimax, which minimises the MAXIMUM.**

⚠️ **A RADIUS *IS* A MAXIMUM.** The valley went 24.1° → 15.7°, **35% tighter, showing the same places on a
35% more zoomed map.**

### 26.4 A region map names PLACES; a local map names PARTS of a place

`location_kinds.json` carries `regionDisplay`: at region scale *"Harmonic Heights — Lower Terrace"* is
**Harmonic Heights** with a city icon. The terraces belong to its local map.

⛔ **SUPPRESSION RULE: any location whose `parentId` is another location AND which sits within 0.5° of it
is suppressed at region scale.** That is 24 of 37 measured label collisions — **two labels at one point are
not a collision to nudge apart, they are the map claiming two places where there is one.**

### 26.5 ⛔ PROSE FIRST, GRADIENT SECOND

For local layouts the precedence is **the location's own seed text → measured gradient → the tradition's
aesthetic → nothing** (emit fewer sites rather than invent).

**The relief threshold is 0.079**, tuned across 16 frames and holding through a 33% corpus increase — **and
it only applies when the prose is silent.**

⚠️ **TWICE THE WORLD LAYER HAS MEASURED THE GROUND A FEATURE *MEETS* RATHER THAN THE FEATURE:** the
Harmonic Heights terrace reads relief 0.001 while being a terrace on a Heights; the Old Switchback reads
0.010 while being a mountain road. **Both are below the generator's ~0.25° information floor. Only the seed
knows.**

### 26.6 Every placement records WHY, and WHAT IT DEPENDED ON

`basis` (river · uphill · anti-uphill · road · anti-road · between · prose · tradition · inferred) and
`toward` (which road, and `on`/`near`/`away`).

⛔ **THIS IS NOT COMMENTARY. IT IS HOW STALENESS BECOMES A QUERY.** When 11 locations moved, four of eight
towns had river bearings stale by 68–92° — **and only ONE of 38 placements was actually wrong, because
`basis` said which gradient each used.** Without it the choice is re-deriving everything by hand or leaving
everything suspect.

**A derived measurement stored beside authored content goes stale silently.** `_measured` is a CACHE and
must be regenerated by the pipeline, never trusted from the file.

---

### 26.7 ⛔ THE WORLD IS FROZEN — ruled 2026-09-14 (SNG-582)

**Erik:** *"i've already ruled that I don't intend to ever regenerate the world again… so the new normal are
authored locations and mods to what we have."*

⚑ **WHAT THAT MAKES `terrain.json`.** It stops being a derived artifact and becomes **ground truth** — the
same promotion §26.1 gave the scale constants. `scripts/world/generate_world.mjs` is kept as the documented
derivation *behind* the world, not as a step anyone runs, and **its write path refuses** without an explicit
override. A ruling that lives only in a transcript gets re-broken by whoever did not read it.

⚠️ **AND IT RETIRED A GATE, WHICH IS THE PART WORTH RECORDING.** `world --check` asserted DETERMINISM — does
regenerating reproduce the committed asset byte for byte. Under this ruling that question can only ever
answer **no**, and it can never be worth fixing, because fixing it means running the forbidden command. It
had already been baselined as an accepted failure, which is how a gate dies quietly. ⛑ Measured the day of
the ruling: **not one part still reproduces** — not the layers, not the points, not the seats, not the
hydrology.

⬜ Aevi reached the same conclusion from the other side under SNG-565 and her sentence is the rule:
**"AN AUTHORISATION IS NOT A MEASUREMENT."** Resolving place names against a rebuild had six *working* river
names reading as broken, and she was one command from retiring them "to satisfy a gate about a world nobody
will ever load."

⛔ **THE CONSEQUENCE HE DID NOT STATE, AND IT WAS ALREADY LIVE.** The asset was baked 2026-08-10 with **135**
place rows while canon had **138** placed locations. Firstsight, Keelmouth and The Mountain Pass existed in
the fiction, carried real coordinates, and had **no row in the file the world map reads** — no pin, no
metadata. Four more rows, **the Crossing among them**, named a region canon had since reassigned. Under the
old rule the next rebuild folded all seven in; under this one there is no next rebuild.

⛑ **SO THE PLACE LIST GETS ITS OWN DOOR.** `scripts/world/place_rows.mjs` splices location rows into the
frozen file and touches nothing else — not a layer byte, not a seed, not a biome, not the hydrology, not the
seats. ⚠️ It shares **one derivation** with the retired build (`locationRows`), because two copies of the row
shape would drift the day a field is added and the map would then disagree with itself about places nobody
touched. A row canon no longer knows is **named, never removed**: deleting is a different decision from
adding, and it is the destructive one.

**The new gate asks what the ruling makes real** — is the frozen asset INTACT (its layers the size its own
encoding declares, 118 seeds, biomes present), and does it still know **every placed location**? It no longer
builds anything to answer, so it runs in under a second instead of nine. §233 holds the refusal, the single
derivation, and the splice-touches-only-the-list rule.

---

## 27. Figures: Tiers, Names, and Clash News (2026-08-14)

### 27.1 ⛔ AUTHORED TIERS DO NOT DEMOTE

Measured: **9 falls, 0 rises across 190 news items.** A ladder that only descends is not a pyramid that
breathes; it is a drain.

⚠️ **§12's demotion rule governs the `fresh → established → nominated` ladder for GENERATED entities. It
says nothing about `heroic / epic / legendary`, which are authored figures with a `tierBirthWeight`.** The
spec's governor is about **propagation, not rank.**

- **Silence → DORMANT.** Drops out of the tick, stays what it is. **This IS the existing rule, correctly
  applied.**
- ⛔ **A tier is lost only by an EVENT** — defeated and unavenged, want permanently resolved, killed. Only
  then is *"nobody stood over him"* true.

### 27.2 ⛔ ONE NAMER. EVERY PATH THAT MINTS A PERSON CALLS IT.

Three paths minted people and none called a namer: GM narration wrote `npcRegistry` directly
(*"Boy (name unknown)"*), `mintFigure` wrote an epithet and set `provisional: true`, and backfill did not
name at all. **Each fallback was defensible alone; the gap was that nothing came back to author.**

**Pools: `content/packs/core/rules/minted_names.json`** — given names by tradition (named in grain),
bynames by tradition drawn from each tradition's own authored craft-word, tagged `dark | formal | plain`,
and — SNG-639 / CCODE-487 — **`family` and `middle` pools for all 27 peoples** (436 and 326 names). A minted
person is *given · family · byname* in what people say and *given · middle · family* on `fullName`. ⛔ A surname
comes from the bearer's OWN people and never from `given._default`: borrowing given names as surnames gave the
whole world eight shared ones, and that source is gone rather than kept as a fallback.

⛔ **BYNAME SHAPE: NAME + THE + SHORT NOUN PHRASE. No verb, no clause. The test is whether it can be
shouted across a battlefield.** *Sera Voight the Ashvow* — not *"who walked back"* (a stage direction) and
not *"Who Should Have Died First"* (a subtitle).

**Gates:** no name matching `/unknown|unnamed|placeholder|\(name/i` · nothing `provisional` after a tick ·
**no name over ~40 characters — a name that long is a sentence** · ⛔ **every `tradition` in content must
exist in `traditions.json`.**

### 27.3 Clash news — `content/packs/core/rules/news_templates.json`

All four outcomes carry `{ kind, winnerId, loserId, locationId, abilityId, outcome }`.

⛔ **SELECTION MUST BE WEIGHTED, NOT UNIFORM.** 66 figures give 2,145 pairings against 43 authored rival
pairs — **a uniform draw hits a rivalry 2.0% of the time, so 85% of eight-fight ticks are all strangers.**
Mutual ×12, one-way ×6, same tradition ×2, strangers ×1 → roughly 1 in 3. ⚠️ **No further: if every fight
is a grudge the word stops meaning anything.**

**Short form on second mention** (stop before `of`/`who`/`that`; fall back to the full name).
**`offscreenVerbs` for the offscreen beat** — 66/66 authored in the active voice and previously unread;
`personalVerbs` are noun phrases and need the noun-form template.

⛔ **NO STRING UNDER `templates` OR `fragments` MAY CONTAIN ⛔ OR ⚠️** — an editorial marker once leaked
into player-facing prose.


---

## 28. Authored Corpus as Template: how a generation engine is derived (2026-08-14)

⚠️ **Companion to `po/AUTHORING_PROCESS_aevi.md`, which gates a SINGLE RECORD** (read the vocabulary,
trace every bound to `traditions.json`, run `po/authoring_gate.py`). **This section governs a CORPUS** —
how a set of hand-authored entries becomes rules a generator can run. ⛔ **Neither replaces the other: the
per-record gate stops bad records, and this stops a corpus that cannot teach.**

⛔ **THIS METHOD HAS BEEN USED FOUR TIMES AND WAS NEVER WRITTEN DOWN.** Erik asked for it directly. It is
the standing procedure for turning hand-authored content into a generator, and it is how the local
detailing engine, the minted-name pools, the clash templates and the byname vocabulary were each built.

### 28.1 The sequence

1. **Author a small corpus by hand** — four to eight entries, not one and not thirty.
2. **Derive the rules FROM the corpus**, stating them as a precedence order.
3. ⛔ **Author a second batch chosen to BREAK those rules.** See §28.2.
4. **Rewrite the rules from what broke.** The breaks are the specification.
5. **Hand the corpus and the rules to the engine**, and keep authoring only where the engine cannot reach.

### 28.2 ⛔ AUTHOR FOR CONTRAST, NOT COVERAGE

The single most important step, and the least obvious. **The first four local layouts were all
Valley-shaped and produced a tidy rule set. Four more on deliberately different ground broke it in four
different ways, and every break became a rule:**

| deliberately different | what it broke |
|---|---|
| a dead-flat town (relief 0.002) | **uphill is NOISE on flat ground** — the gradient is unusable below a threshold |
| a steep town with no water | the mirror — **and its cistern EXISTS because the terrain forced it** |
| a tunnel network | ⛔ **the horizontal frame entirely** — depth, not radius; `level` became a schema field |
| a town with no usable gradient at all | ⛔ **the tradition had to carry the layout** — a fourth precedence rung |

⚠️ **A corpus chosen for coverage teaches the engine the average case. A corpus chosen for contrast teaches
it the boundaries.** Boundaries are what a generator needs; it will interpolate the middle by itself.

### 28.3 ⛔ EVERY ENTRY RECORDS WHY

Each authored entry carries the reason it is what it is — `why`, and `basis` naming which input decided it.

**This is not commentary. It serves three purposes at once:**
- **the training signal** — the engine learns the mapping from input to decision, not just the output
- **the review surface** — ⚠️ **a layout nobody can argue with is a layout nobody can correct**
- **the staleness query** — see §26.6; when inputs move, `basis` says which entries are exposed

⛔ **AND IT GIVES THE ENGINE ITS ACCEPTANCE TEST: a generated entry that cannot cite a gradient, a line of
the source's own prose, or a tradition rule is DECORATION, and must be dropped rather than shipped.**
Gate on the presence of a reason. That gate goes red the first time the generator invents something, which
is exactly when it should.

### 28.4 ⛔ MINE THE EXISTING AUTHORED FIELDS BEFORE INVENTING A VOCABULARY

**Every time, the material was already in the repo and unread:**

- Millbrook's own seed said *"the village well and the river dock are the two centres of daily life"* —
  **a layout instruction sitting in prose.**
- The byname pools were built from each tradition's own `craft` word — **Umbracraft, Palework, Ruinwork,
  the Edge** — authored in `traditions.json` and used by nothing.
- `rivals` was authored on 58 of 66 figures and read by nothing for months.

⚠️ **The first question is never "what vocabulary do we need?" It is "what has already been authored that
nothing reads?"** ⛔ **A vocabulary invented alongside an existing one is a second source that will
disagree with the first.**

### 28.5 Do not narrow a threshold the corpus cannot support

⛔ **A constant derived from a small corpus should be stated as a BRACKET, and the bracket published.**

The relief threshold was 0.053–0.541 on eight frames — a range I declined to narrow, and said so.
**Doubling the corpus narrowed it 9.6× to 0.079, and it then held through a further 33% increase.**
⚠️ **Had I picked a midpoint at eight frames I would have been wrong and nobody would have known.**

### 28.6 ⛔ THE CORPUS MUST BE ABLE TO REFUTE THE SPEC

**The precedence order in the local detailing engine was originally gradient-first. The corpus refuted it:**
a town measuring relief 0.001 used its uphill anyway, because its own seed said *"terraced gardens climb
the lower slopes"* — while a town at 0.053, three times the relief, did not, because its seed said nothing
about ground.

⚠️ **The rule is PROSE FIRST, GRADIENT SECOND, and it was discovered by the corpus contradicting the
specification written from the corpus.** ⛔ **If a corpus can only confirm the rules, it was authored to
confirm them and is worth nothing as evidence.**

### 28.7 Division of labour, restated

**Author what a generator cannot know: intent, consequence, the reason a road bends, what a place means.**
**Generate what follows mechanically from those.** ⛔ **Never author what the engine derives** — a second
source will disagree with the first, and has (§26.2, and six instances logged 2026-08-14).

⚠️ **Preferred steady state: the engine generates the next tranche and the author REVIEWS it.** The corpus
exists to be argued with, not to be extended by hand forever.


---

## 29. PO Operating Instructions — Aevi's lane on this repo

⛔ **WRITTEN 2026-08-14 AT ERIK'S DIRECTION.** Everything below is recovered from what has actually gone
wrong and what has actually worked. It is the durable form; session-specific state lives in
`po/BACKLOG.md`.

### 29.1 The three roles

**Erik is PM and game-author.** ⛔ **Every ruling on fiction, mechanics and direction is his**, and a
ruling holds until he changes it. **Aevi is PO:** specs, content authoring, verification, and saying what
is true about the state of the world. **CCode is implementation:** ships code, owns `tests/`, and flags
content gaps.

⚠️ **The loop that works is PROPOSE → AUGMENT → RATIFY.** CCode has corrected Aevi's input paths, her
centre definition, her stale numbers and her ways-geometry; each time the right move was to verify at
origin and ratify, not defend. ⛔ **Correct against the data rather than argue from the assertion.**

### 29.2 ⛔ SPEC THE OBJECTIVE, NOT THE METHOD

**Erik, 2026-08-14:** *"spec for intended objective, not how to do something… he might come up with a
better solution."*

**Every spec item is OUTCOME + EVIDENCE + AN ACCEPTANCE TEST.** ⚠️ **A method in a spec is usually just
the first thing that worked in a prototype**, and it forecloses better ones. **Name the constraint that is
genuinely load-bearing and leave the approach open** — and say which is which, because some constraints
are real (e.g. *membership must be computed, never read from `parentId`*).

### 29.3 File conventions

`po/SPEC_SNG-nnn_*.md` · `po/REPLY_*` · `po/WORK_ORDER_*` · `po/DEFECT_*` · `po/RULING_*` ·
`po/staged_content/*.json` for content awaiting application. **`po/ALERT.md` is CCode's active task;
`po/BACKLOG.md` is the queue behind it** and carries current PO state at its head.

⛔ **`STATE.md` IS THE TETHER/ErikIAm NAME. Do not create one here** — a root `STATE.md` was created in
error on 2026-08-14 and removed the same day.

⚠️ **Repo writes go to origin via the Contents API, SHA-aware.** Fetch the SHA immediately before each
write, never cached from earlier in the session.

### 29.4 ⛔ THE STANDING FAILURE, AND THE ONLY CORRECTIVE THAT HOLDS

Two named failures, both Aevi's, both mechanical rather than attitudinal:

- **`PartialRigorFeelsLikeThoroughness`** (2026-07-18) — checking four of five things, which produces the
  *felt sense* of thoroughness. **Corrective: clone locally, run `tests/content_ci.mjs` and the full npm
  suite, THEN ship.**
- ⛔ **`VerifyContentNotAddress`** (2026-08-14) — authoring correct content at an address nothing reads.
  Six instances in one session. **A DUPLICATE KEY IS WORSE THAN A MISSING ONE: a missing key throws, a
  duplicate resolves wrong in silence.**

⚠️ **The corrective cannot depend on Aevi's judgment about what is worth checking, because that judgment
is exactly what fails.** **Assert the POINTER, not the payload:** every key in a `byRegion` map must be a
`regionId` some location uses · every `tradition` in content must exist in `traditions.json` · **fail if a
cache disagrees with canon.**

⛔ **AND CHECK WHETHER THE DOCUMENT ALREADY EXISTS BEFORE WRITING IT.** §28 was drafted without first
reading `po/AUTHORING_PROCESS_aevi.md`, which had been sitting in `po/` for a week.

### 29.5 What "done" means, and what only Aevi can say

**Verify at origin, never from a ship report** — `api.github.com`, not raw CDN (which lags ~30s).
**A ticket closes on a reproduced symptom, not on a claim.**

⛔ **TEST PROSE AGAINST REAL DATA.** Rendering templates with actual figures caught three bugs that reading
alone did not, including an editorial marker leaking into player-facing text. **The same rule as running
the validator: let the substrate settle it.**

⚠️ **THE CHOICE OF NULL IS THE CLAIM.** A biased null once made waygates look actively anti-correlated
with the Precursor lines — a dramatic finding and an artifact. **When a measurement is surprising, check
the comparison before reporting the result.**

### 29.6 ⛔ SAY WHEN AUTHORING HAS OUTRUN CONSUMPTION

**The PO owns the honest headline, including when it is unflattering.** As of 2026-08-14 five map files
are validated by CI and read by no engine module. ⚠️ **Authoring more of an unread file is not progress,
and reporting it as progress is the failure.** **Wire one tier end-to-end, then author against a surface
that renders.**

⛔ **Preferred steady state (§28.7): the engine generates the next tranche and the PO REVIEWS it.** The
corpus exists to be argued with, not extended by hand forever.


### 29.7 ⛔ PLAYER-FACING WORDING CARRIES NO BUILD WORDS

**Erik, 2026-10-06:** *"Just make sure to remove any wording you added that shouldn't be player facing… like .json
and generating and if it's a fix, etc. Make this a general rule for your output products."*

Anything a player can read, or the GM reads as the world, must be written in the world's own terms. That includes
place and site names and descriptions, lore, NPC prose, map labels and the text in mock-ups. It never contains:

- file names or extensions (`.json`, `.md`);
- ticket ids (SNG-, CCODE-);
- "authored", "generated" or "generator" about the build;
- "fix", "corrected", "was", "moved" or "rebuilt";
- Erik's or anyone's dated rulings as attributions;
- test or measurement talk;
- authoring glyphs.

Build history goes in `_`-prefixed keys, `why` fields that no reader shows, `po/` files and commit messages.
Before shipping content, read the strings the way a player would meet them.

---

## 30. The Power Cosmology, the Veil, and the 14-Tradition Restructure (2026-08-15)

⚠️ **PROPOSAL STATUS: §30.4 (the restructure) is authored and NOT MIGRATED.** 24 poles remain live in
`traditions.json` and `progression.js`. §30.1–30.3 are ratified canon.

### 30.1 ⛔ THE SYMMETRY — two pure forms, two human access methods

**Crystal-based power has two sides, and each has a pure form and a way humans reach it.**

| | **pure form** | **human access** |
|---|---|---|
| **precursor side** | the **lattice substrate** — built by Akinetos | **nanites**, ordered or wild |
| **metaphysical side** | ⛔ **the VEIL** — *not built; what remains where Kenosis stopped being present* | **ki · psychic · numen-work · stillness** |

⛔ **Nanites and metaphysics are the same kind of thing: human workarounds reaching a power we did not
build, from opposite directions.** *"The nanites are how humans closed the gap with the Precursors, prior
to the Transition."* ⚠️ **Nothing in this world is magic; everything is a method.**

### 30.2 The four fields, and how they move

| field | densest where | moves? |
|---|---|---|
| **precursor lattice** | Precursor lines and structures. `substrateDensity`, 0.12–0.98 | ⛔ **never** |
| **ordered nanite** | where human activity was — works, cities, yards | yes |
| **wild nanite** | same origin, ungoverned rather than absent | yes |
| **metaphysical** | ⛔ **at NEXUSES, which are not a terrain function** | yes |

**Nexus kinds:** **natural** (the ground was already like that), **consecrated** (⚠️ *made by sustained
attention — the practice creates the nexus, not the architecture*), **forced** (⛔ *an altar, a massacre
site — a single act instead of long attention; works, and is not the same*).

⛔ **THE CONVERSION FIGHT.** Rootkin and Churnfolk break ordered nanite down into wild as they use it;
Seraphim and Enginewrights order wild as they use ordered. ⚠️ **The field is contested ground that moves,
and two peoples working one valley leave it measurably different without either attacking anything.**

### 30.3 ⛔ THE VEIL — a second axis, perpendicular to the sources

**The Veil is the divide between this side and the Other Side.** A source says what you draw on; **veil
effect says what your drawing does to the divide.** ⚠️ **Nobody has to intend it and everybody is doing
it.**

| position | who |
|---|---|
| **strengthens** | precursor lattice work · ordered nanite work |
| **thins** | Veilwork · anything performed at a Thinning |
| **neutral** | wild nanite · **ki — metaphysics turned INWARD** |
| ⛔ **bidirectional** | **Makecraft · Ruinwork** |

**The bidirectional table — the target determines the effect, not the act:**

| | lattice | nexus |
|---|---|---|
| **make** | strengthens | thins |
| **unmake** | thins | strengthens |

⛔ **THE THINNINGS.** As old as the substrate, and **built to thin the Veil so the Other Side can come
through — what Lucifer fell to wanting.** ⚠️ **The lattice and the Thinnings are one construction
programme with two purposes**, which gives the Precursor disagreement its subject. **`the_thinning` is
already canon and already a tier-2 waygate, and the Numinous sit beside it.** ⛔ **A Thinning is a machine
for opening a door, left running at low power for four centuries, and every metaphysical practitioner who
has drawn on one has been helping.**

**This is the setting's actual war and almost nobody in it knows they are enlisted.** ⚠️ **Chaos, Life,
Body, Death and Mind are genuinely neutral — the only messengers either side can trust. Breaking and
Building are for hire, and both sides know it.**

### 30.4 The 14 traditions (proposal) — `traditions_v2.json`

**24 wheel poles absorbed as sects. Coverage verified 24/24, no orphans. Wheel survives at 7 axes, p↔p+7.**

| tradition | ↔ | sects | primary | secondary |
|---|---|---|---|---|
| **Mind** | Body | Noesis · Logos · Formcraft | metaphysical | ordered, wild |
| **Light** | Dark | Radiance · Verity | precursor | metaphysical |
| **Life** | Death | Vivimancy | wild | metaphysical |
| **Angelic** | Demonic | Ascent | ordered | precursor |
| **Breaking** | Building | The Edge · Ruinwork | metaphysical | precursor |
| **Chaos** | Order | Wildcraft | wild | metaphysical |
| **Span** | Spirit | Spanwork · Hourcraft | precursor | ordered |
| **Body** | Mind | Soma · Thingcraft | metaphysical | ordered |
| **Dark** | Light | Umbracraft · Falsecraft | precursor | metaphysical |
| **Death** | Life | Palework · Pathos | metaphysical | wild |
| **Demonic** | Angelic | Descent | precursor | ⛔ metaphysical |
| **Building** | Breaking | Makecraft · Stillcraft | precursor | metaphysical |
| **Order** | Chaos | Enginecraft · Latticework | ordered | precursor |
| **Spirit** | Span | Numenwork | metaphysical | precursor |

⛔ **SECTS DIFFER BY SOURCE, AND THAT IS WHAT MAKES A SECT MEAN SOMETHING** — 9 of 14 are split. Two
members of one tradition can be strong in completely different ground.

**Three that carry weight:** ⛔ **Demonic's metaphysical secondary is not scholarly** — Lucifer wanted the
Veil thinned and the Thinnings are the apparatus. ⛔ **Latticework is humans using ordered nanites to
reproduce what the substrate is and does** — the Lattice-Cities are homage to something that has never
answered them. ⛔ **Spirit needs meaning-dense ground, and the meaning-densest places are Precursor
sites** — so the Numinous live at substrate 0.82, permanently obstructed by the ground they must stand on.

### 30.5 Foothills, Folk and Braids

⛔ **26 canonical traditions in the current structure: 24 poles + god_named + bargainers.** A **foothill**
is the **functional version of a pole** — approachable, and an economic centre. ⚠️ **A THREE-DOMAIN
BLEND, the same shape a character has**, and the second and third domains are **what let other people deal
with the first**: god_named blends authority with falsehood, bargainers appetite with truth, hardline
violence with peace.

**Authored:** god_named · bargainers · harmonic (threnodist/lattice/mason) · radiant_folk
(blazeborn/wright/lattice) · hardline (marcher/somatic/stillhold).

⚠️ **Seraphic → God-named is a FIDELITY relation, not a blend of equals:** **Archangel** (held the ideal),
**Seraph**, **God-named** (human, fallible, same powers), **Fallen Seraph**. ⛔ **Falling does not change
your source — it changes what you run the machinery for, which is worse.**

**Folk** (`valley_craft`) is the ordinary person's version of many, not a foothill of one. **Braids**
cluster at the Crossing because ⛔ **a standing precursor/veil braid cancels the density term there** —
every source reads on-band, which is why *"every axis crosses here at nothing, and the result is not grey,
it is clear."*

### 30.6 ⛔ TWO AXES: LINEAGE AND ACCESS

**`tradition` is the lineage a craft descends from. `learnedAt` is where a person can be taught it.**
⚠️ **A foothill is a place of ACCESS, not a new ancestry — Hardline teaches the Edge; it does not own
it.** ⛔ **Filing a craft as `valley_craft` because it is open to anyone confuses access with ancestry.**
A craft need not be pure to belong to a tradition; **true combinations are braids.**


---

## 31. SOP — Naming (2026-08-15)

⛔ **DO NOT PREFIX A CRAFT WITH "THE" UNLESS THE ARTICLE IS DOING WORK.** Erik, twice: first that the
corpus was 65% "The X" and read as subtitles, then — after I had agreed and then drifted straight back —
*"you've started adding THE to everything again."*

### 31.1 The default is no article

**`Attunement` · `Ignore Me` · `My Reality` · `Mind Meld` · `Names of Power` · `Physician's Tome` ·
`Case Closed` · `Radiant Lance` · `Shatterpoint` · `Latticespeak`.**

⚠️ **A craft is a thing you learn and name, the way a trade names its tools.** "The" turns it into a
title, and when every craft has one the word stops distinguishing anything.

### 31.2 ⛔ WHEN "THE" IS WARRANTED — three cases, and only these

1. **THE ARTICLE IS THE JOKE OR THE POINT.** *The Long Odds Come In* · *The Only Consistent Act*. Remove
   it and the sentence breaks.
2. **IT NAMES A SINGULAR, KNOWN THING IN THE WORLD** — one of them exists and everybody means that one.
   *The Cut Thread* (the Fates' shears) · *The Veil* · *The Crossing*.
3. **THE NAME IS A CLAUSE, NOT A NOUN PHRASE**, and is deliberately so — a legendary act the world tells
   stories about. ⚠️ **Rare by design: if more than roughly one craft in ten carries it, it has stopped
   marking anything.**

### 31.3 The test

⛔ **Say the name across a table: "I use ___."** *"I use Mind Meld"* works. *"I use The Correct
Restoration"* sounds like reading a chapter heading aloud. **If the article makes it a heading, cut it.**

⚠️ **AND THE SAME APPLIES TO RANK NAMES**, where the drift is worst — a tree of *The Route · The Moving
Space · The Designed Scene* is three headings, not three things you do.

### 31.4 Why this is an SOP and not a note

**I agreed this once and drifted back within the same session**, on abilities I authored after agreeing.
⛔ **The rule cannot depend on my remembering it, so it is written where the next authoring pass will hit
it**, and it belongs in the pre-ship checklist alongside the schema check.


### 31.5 SOP — the four social verbs, and why they went missing

⛔ **`bargain`, `provoke` and `soothe` were ZERO across all 342 abilities. `persuade` had 4, all authored
today.** The social column was empty not because social abilities were missing — there were 136 — but
because **every one of them was tagged with what it did MECHANICALLY (`bind`, `command`, `reveal`) rather
than with the social act it performs.**

⚠️ **THE CAUSE, NAMED: a social craft resolves by affecting a mind, so the tag reached for the mind-effect
and skipped the social verb.** *Case Closed* was `reveal/command/bind` — a persuasion filed as perception
and control. *The Struck Term* is a bargain filed as `bind`.

⛔ **STANDING RULE: IF A CRAFT WORKS BY SPEAKING TO SOMEONE, IT CARRIES A SOCIAL VERB.** The mechanical
tag may accompany it; it may not replace it.

| verb | what it is | not to be confused with |
|---|---|---|
| **persuade** | they come to agree | `command`, which does not need agreement |
| **bargain** | ⚠️ **both sides give something** — the only social verb with a price on both sides | `persuade`, which is free |
| **provoke** | you make them act, usually badly — ⛔ **the only social verb whose success looks like their choice** | `hinder` |
| **soothe** | you take the heat out — fear, grief, rage, panic | `heal`, which mends a body |

⚠️ **Every tradition should reach at least two of the four.** A tradition that can only `persuade` has one
social move; one that can `provoke` and `soothe` can start and stop a fight without touching anyone.


---

## 32. SOP — Skill Authoring and Auditing (2026-08-15)

⛔ **EVERY RULE BELOW EXISTS BECAUSE ERIK CORRECTED ME ON IT.** Several are here twice because I was
corrected, agreed, and drifted back inside the same session. **This section is the pre-ship checklist.**

### 32.1 The standard, in Erik's words

> *"They express how the traditions interact with the world in mostly GREATER THAN NORMAL ways. They are
> something a player hero type character would WANT to do because it's useful. They are things that NOT
> JUST ANYONE can do. They are neat, cool, interesting, effective, powerful, functional, amazing. They DO
> the things the function labels say they do, IN THE WAY THE PROSE DESCRIBES."*

### 32.2 ⛔ WHAT A DESCRIPTION MUST DO

**Lead with an ACTION and its OUTCOME.** Verb, object, result, then flavour. *"Focus light into a searing
coherent beam"* — not *"the light-pole mastery."*

⚠️ **"BUT WHAT DOES THAT DO?"** — Erik on my Noesis rewrite. **A capacity is not an action.** *"Recall
perfectly, focus past pain, reason faster"* describes being clever. It does not describe a thing you do at
a table.

⛔ **NEVER WRITE A SENTENCE THAT SOUNDS LIKE MEANING.** *"The Blazeborn reveal, and it costs them
everything"* was a chiasmus with no content — if it costs everything, why do it? **Check every line for a
claim someone could argue with.**

⛔ **A DESCRIPTION THAT PLACES THE SKILL IN THE TAXONOMY IS A LIBRARIAN'S JOB.** *"The Masons'
holding-craft"* tells a player nothing. The taxonomy line is welcome AFTER the action, never instead.

### 32.3 ⛔ WHAT EARNS A SLOT

**Erik, on The Kept Count:** *"Why would I need that as a primary skill?"* ⚠️ **It told you a number the GM
was going to have to decide anyway.**

- ⛔ **Answering a question is not an action.** If the GM would have told you, it is not a skill.
- ⛔ **A skill must let a player DO something they could not otherwise do**, under pressure, at a table.
- ⚠️ **Do not defend a skill you have to talk Erik into.** If the argument is needed, cut it.

### 32.4 ⛔ RANKS

**Erik: *"ranking up has to add something useful as well."*** And: *"I need to see what each rank does so I
can tell what the NEXT RANK ADDS."*

| a rank may buy | |
|---|---|
| **range · duration · damage · scope · targets · quality · autonomy · conditions** | pick one or two, state them |

- ⛔ **A rank that restates its parent with intensifiers is not a rank.** *"Fear falls away"* → *"stops
  reaching you"* → *"nothing else exists"* is one rank written three times.
- ⚠️ **WHERE THE FUNCTION IS QUANTITATIVE, THE GAIN IS A QUANTITY.** Erik: *"HEALED IS HEALED — permanence
  isn't a good r3."* Small heal → big heal → full heal.
- ⛔ **DO NOT DELETE A WEAK RANK — MAKE IT DO SOMETHING.** Erik: *"don't remove r3 from Pattern-Sense, ADD
  something to it."*
- ⚠️ **SCOPE IS THE LAZY ANSWER.** It was 37% of all Mind rank-gains. **Reach for targets, autonomy or
  conditions first.**
- ⛔ **A count only rises where the rank ADDS A NEW FUNCTION TAG.** Re-listing `bind` is not a gain.

### 32.5 ⛔ MECHANICS MUST BE REAL

- ⛔ **IF THE SHAPE SAYS HARM, IT ROLLS.** I proposed keeping three attack skills with no dice, having
  filed that exact finding myself the day before.
- ⛔ **DURATION IS A NUMBER OF ROUNDS.** Erik: *"I don't like the WHILE IT HOLDS part — it should be for
  the DURATION."* **Say how many rounds, how much damage, how many targets.**
- ⚠️ **`energyCost` IS THE COST.** Erik: *"having a cost is not a requirement — it costs energy."* **Do not
  invent a cost-bound rule.** A cost BEYOND energy is for the few crafts that deserve one.
- ⛔ **DO NOT ADD COSTS THAT ARE NOT WARRANTED.** Two of mine were rejected in one review — the truth
  requirement on Case Closed r3 and the *"poor company"* on Working Model r3.

### 32.6 ⛔ FULL SCHEMA, EVERY TIME

**Required on the ability:** `id · name · levelReq · energyCost · axes · attribute · narrationHints ·
description · notFor · tree · functions · tradition · nativeOrCombination · harmRung · powerSystem ·
shape · operativeAxis · mechanic · intensity · bounds · plainly · challengeTypes`

**Required on EVERY rank:** `rank · name · grants · cannot · functions · gains · harmRung`

⚠️ **All nine abilities I authored in one session were incomplete, and replacing a tree wholesale dropped
fields I had never read.** ⛔ **Check the shape, not just the content.**

### 32.7 ⛔ AUDITING

- ⛔ **NO MECHANICAL STRIPS.** Erik: *"I don't want a mechanical strip — I want to keep it on the skills
  and ranks it REALLY BELONGS ON."* **Judge each rank on its text.**
- ⚠️ **TAG RULE — PERCEIVE:** keep where the player receives information they act on; strip where the
  perceiving is the ability's internal mechanism.
- ⚠️ **TAG RULE — CONTROL:** keep where restricting the target is the point; strip where the restriction is
  a consequence of damage.
- ⛔ **IF A CRAFT WORKS BY SPEAKING TO SOMEONE, IT CARRIES A SOCIAL VERB** (§31.5).
- ⛔ **LOG BEFORE CUTTING.** Every batch gets a revert file with the full pre-edit state.
- ⚠️ **VERIFY THE MARK BEFORE REMOVING.** Check what the corpus loses without it — I nearly cut three
  skills without testing whether anything else covered their functions.
- ⛔ **DO NOT ANCHOR ON YOUR OWN AUTHORING AS EVIDENCE.** Erik, on Figurist: *"don't get confused by the
  skills you've already written — they may not be useful skills anyway."* **I defended a reading of
  abstraction using a bad skill I had written to illustrate it.**

### 32.8 ⛔ MERGING

**Merge when two crafts share level, cost, mechanic AND rank-arc, differing only in the noun.** Twenty-one
traditions each had an L1 "first gift" sense at energy 3, magnitude 3, with the same three ranks — **one
skill written twenty-one times.**

⚠️ **Flavour goes INTERNAL** via `sectFlavour`, so each sect describes the same craft in its own terms.

### 32.9 Naming — see §31

⛔ **No "The" unless the article is doing work.** ⚠️ **Applies to rank names too.**

### 32.10 ⛔ THE ECONOMY

**Erik: *"`bargain` isn't only for Demonic and Bargainers — it's what ANY tradition would want to do
because THERE IS AN ECONOMY."*** ⛔ **I had scoped a whole social verb to two traditions on flavour
grounds.**

⚠️ **Every tradition trades**, and each has its own lever: a Mind tradition bargains by **knowing what the
other side will accept before they say it**; a Body tradition by **what its labour is worth**; a Death
tradition by **what a person will pay to be spared an ending**. **These are low-level crafts that rank up
into larger negotiations.**

⛔ **Every tradition should reach at least two of the four social verbs.**


### 32.11 ⛔ THE ASSESSMENT — every skill must pass this, written out

**Erik: *"take all of these and write them up as a coherent logical assessment for every skill."*** ⚠️ The
questions below are the ones he has actually asked me, in the order he asked them. **A skill that cannot
answer all six in plain language does not ship.**

| # | question | fails when |
|---|---|---|
| **1** | ⛔ **WHAT DOES IT DO?** State the mechanical effect in one sentence a player could act on. | *"Recall perfectly, focus past pain, reason faster"* — a capacity, not an effect |
| **2** | ⛔ **WHEN WOULD A PLAYER USE IT?** Name a concrete situation at a table. | *"Takes the heat out"* — a mood. **Ends fear, rage or panic as a condition** is an answer |
| **3** | ⚠️ **HOW OFTEN DOES THAT SITUATION ARISE?** | If it is rare, it is not worth a slot — Erik: *"is it so rare to not be worth the skill slot?"* |
| **4** | ⛔ **WHY IS THIS BETTER THAN NOT HAVING IT?** What could you not do otherwise? | *"The Kept Count"* — the GM was going to tell you the number anyway |
| **5** | ⛔ **WHAT DOES EACH RANK ADD?** Name the axis: range · duration · damage · scope · targets · quality · autonomy · conditions. | *"Fear falls away"* → *"stops reaching you"* → *"nothing else exists"* — one rank, three times |
| **6** | ⚠️ **IS THE FLAVOUR STANDING WHERE A MECHANIC SHOULD BE?** | *"Name the thing they are most afraid is true"* — ⛔ **Erik: "OMG SPIDERS... what??"** The method is flavour; the effect must be mechanical |

⛔ **QUESTION 6 IS THE ONE I FAIL MOST.** Evocative method-description reads as if it specifies something.
**It does not.** *"The archer comes down off the wall"* is flavour and belongs in `narrationHints`; ⛔ ***"they
lose their held action and act on your timing"*** is the grant.

**Worked example — Force the Move:**
1. Enemy loses held action/cover for a round and acts on your timing.
2. When the enemy has the advantage of patience — an ambush waiting, an archer on a wall.
3. Common: any fight where the other side is set and you are not.
4. Without it you must break a prepared position by force.
5. r2 targets+scope (breaks a formation) · r3 duration+autonomy (a commitment they must honour).
6. ⚠️ The naming is the method; the tempo loss is the mechanic.


---

## 33. Projects and Journeys — skills that resolve over world ticks (2026-08-15)

⛔ **ERIK, 2026-08-15: *"These kinds of delegations should flow into the WORLD TICK COUNT so we actually
know how long it takes to complete and it PROGRESSES. Similar to how we want to build journeys. Some
skills AID IN A JOURNEY, some skills AID IN YOUR BUILD PROJECTS."***

### 33.1 Three resolution scales, not one

⚠️ **The assessment (§32.11 Q3) asks how often a situation arises — and a skill can fail that question
only because it was measured on the wrong clock.** `Built System` looked unusable because it resolves
between sessions, not in a scene.

| scale | resolves | example |
|---|---|---|
| **scene** | this round, this roll | Cutting Figure · Force the Move |
| **PROJECT** | ⛔ **banks progress per world tick, completes on a named day** | Built System · Working Model r3 |
| **JOURNEY** | ⛔ **applies per leg of travel, shortening or securing it** | Solved Route · Way-craft |

### 33.2 ⛔ PROJECT SKILLS

**A project skill declares `downtime: true` and `projectTicks: true`.** It does not resolve when used —
**it opens a project the world tick advances.**

- **The tick banks progress** each pass, so a player can be told *"the mill is nine days out"* rather than
  *"you build a mill."*
- ⚠️ **DELEGATION IS THE POINT.** Working Model r3 lets others build their piece correctly without
  understanding the whole; Built System r3 runs at scale without you. ⛔ **Both mean the project continues
  while the party is elsewhere**, which is what makes them worth a slot.
- **A project can be interrupted, sabotaged, accelerated by more hands, or inherited.**

### 33.3 ⛔ JOURNEY SKILLS

**A journey skill applies per LEG, against the `walkingDays` a route already carries.**

⚠️ **The geography for this exists**: `scale.json` (1° = 26 miles, 15.6 miles per walking day),
`region_maps.json` ways with their bends, `roadFactor` on outlier routes. ⛔ **A journey skill should
consume those, not restate them.**

- **Shorten** — fewer days on a leg (Solved Route).
- **Secure** — the leg does not roll for hazard, or rolls better.
- **Carry** — more people or goods move at the same cost.

### 33.4 ⚠️ WHY THIS IS A SPEC SECTION AND NOT A NOTE

⛔ **A skill judged on the wrong clock reads as useless and gets cut.** I proposed cutting Built System for
failing "how often does this arise" when the real answer was *"every time the party has a week."*
**Assess a project skill on project frequency and a journey skill on journey frequency.**


---

## 34. The Sense Slot and Tempo (2026-08-15)

⛔ **A round has TWO slots: a SENSE slot and an ACTION slot.** A craft tagged `read` resolves in the sense
slot and **does not consume your action** — so the same round can contain the read and the blow it earns.

⚠️ **`read` is not the same as the `reveal` FUNCTION.** Reveal says what a craft produces; **read says WHEN
IT RESOLVES.** One sense action per round.

### 34.1 ⛔ TEMPO — the bonus-action buildup

**Built on `charges.json`, not beside it** — that file already defines `rate` accrual (every qualifying
pass banks something) and `gate` accrual. **Tempo is a charge that banks in combat and spends as an
action.**

| banks tempo | rate |
|---|---|
| a read that produced usable information | **1.0** |
| winning a round on the momentum meter | 0.6 |
| an ally's read shared with you (Mind Meld, a called warning) | 0.5 |
| acting on ground you prepared — a ward, a figure, a set trap | 0.4 |
| **Conserve** intensity — you spent less than you could have | 0.3 |
| ⛔ **Surge** intensity | **0.0** |

| spend | |
|---|---|
| **1** | a second action this round |
| **2** | an action that would normally take the whole round |
| **3** | ⛔ **act before the round opens, ahead of everyone, once** |

⚠️ **Cap 3, and it empties when the fight ends** — tempo is momentum, not savings.

### 34.2 Why it is shaped this way

⛔ **IT REWARDS WHAT THE TRADITIONS ACTUALLY DO.** A Cogitant reads and banks. A Marcher wins rounds and
banks. A Figurist prepares ground and banks. ⚠️ **And Surge banks nothing** — the gamble is already its own
reward, so **the greedy line and the patient line are genuinely different strategies** rather than one
being strictly better.

⚠️ **MINIMUM VIABLE VERSION IS THE `read` TAG AND THE SENSE SLOT.** Tempo can follow; the sense slot alone
makes read-then-strike work.


### 34.3 ⛔ TEMPO IS A RANK-GAIN AXIS

**Erik: *"we need to document this as another thing that abilities can provide at each rank — think of a
Somatic Monk doing a flurry of blows, or a Span character able to compress time or distance to allow them
multiple actions. Many traditions could take advantage of tempo."***

⚠️ **§32.4's list of what a rank may buy gains a ninth entry:**

**range · duration · damage · scope · targets · quality · autonomy · conditions · ⛔ TEMPO**

**A rank that buys tempo gives the character MORE OF THE ROUND**, and there are four distinct ways to do
it. **They are not interchangeable and a tradition should reach for the one that fits it:**

| form | what the rank grants | who it suits |
|---|---|---|
| **SENSE-SLOT USE** | the craft resolves in the sense slot; the action slot stays free | ⛔ Mind — *Deduced Strike r3* |
| **EXTRA ACTION** | a second action this round, outright | ⚠️ **Body — a Somatic flurry of blows** |
| **BANKING** | the craft accrues tempo faster, or banks where it normally would not | Breaking, Order — reward for prepared ground |
| **COMPRESSION** | ⛔ two actions in the space of one, by shortening the distance or the duration between them | **Span — time or distance compressed** |

⛔ **TEMPO IS THE STRONGEST AXIS ON THE LIST AND SHOULD BE PRICED THAT WAY.** A rank that grants an extra
action is worth more than a rank that grants range, duration or scope. ⚠️ **Reserve it for rank 3, or for a
rank 2 that gives up something else** — and never grant it unconditionally: *once per round*, *against one
foe*, *only on ground you prepared*.

⚠️ **AND IT MUST STAY SCARCE ACROSS THE CORPUS.** If most traditions have a tempo rank, the round stops
meaning anything. **A tradition should have at most one or two, and they should be its signature.**


### 34.4 ⛔ THE SENSE SLOT IS CONTESTED — sense or obscure

**Erik: *"you can choose to attempt to SENSE (normal success buildup chance) or to OBSCURE — certain
skills and abilities are designed to beat a sense — and the opponent can choose to sense or obscure as
well."***

⚠️ **This is better than the free sense slot I authored.** A free slot is value with no decision in it. **A
contested one is a real choice every round — and it gives the physical traditions something to do in a
slot I had quietly reserved for the clever ones.**

| declaration | on success |
|---|---|
| **SENSE** | read them: bank tempo, take the edge your craft grants |
| **OBSCURE** | deny their read: their sense fails, they bank nothing, and some obscure crafts carry a penalty into their action slot |

**Resolution:** SENSE vs SENSE — both read, both bank. SENSE vs OBSCURE — contested roll, ⛔ **and the
obscurer wins ties, because throwing dirt is easier than reading a man with dirt in his eyes.** OBSCURE vs
OBSCURE — both waste the slot.

⛔ **THAT TIE RULE IS THE WHOLE BALANCE.** It stops the sense slot from belonging permanently to the
perceptive traditions.

**Obscure is flavoured by tradition and every tradition should reach one:** ⛔ **dirt in the eyes**
(Marcher) · **a globe of shadow over the head** (Umbral) · **a false tell they read correctly and are wrong
about** (Veilwright) · **glare** (Blazeborn — denying sight with too much rather than too little) · **a
stance that reads as three attacks and resolves as a fourth** (Somatic) · ⚠️ **they look at you and see how
they end** (Ashwarden).


### 32.12 ⛔ DO NOT RATIONALISE A MAGIC SKILL

**Erik, 2026-08-16: *"Stop this way of thinking. This is a game and this is basically a magic skill. It
doesn't need to make complete sense."***

⚠️ **The pattern:** I write the mechanic, then append a clause explaining why it would be *sustainable in
the world* — *"and they do not feel cheated, which is why it works twice"* · *"and nobody is humiliated,
which is why it holds."*

⛔ **NOBODY ASKED. THE SKILL DOES THE THING.** The grant states the effect; the bound states the limit;
that is the whole rule. **A justifying clause adds no mechanic, invites argument about the fiction, and
makes a clean effect read as a negotiation with the reader.**

**Where the impulse is legitimate:** ⚠️ **`narrationHints`** — how it looks and feels is exactly what that
field is for. ⛔ **Not in `grants`, not in `cannot`, not in `description`.**

**Test:** strike the clause. **If the mechanic is unchanged, it was rationalisation.**


### 32.13 ⛔ THE BOUND STATES THE LIMIT. NOTHING ELSE.

**I wrote §32.12 and broke it in the next commit.** Erik, twice: *"Why do you keep doing this. Stop doing
this."*

⚠️ **The specific tic:** a `cannot` that states a real mechanical limit, then adds a clause about how the
limit FEELS. *"Everything deferred arrives at once when you stop, **and it arrives worse**."* ⛔ **"And it
arrives worse" is not a rule. It cannot be adjudicated. It is me admiring the cost I invented.**

**Correct form:** *"Damage ignored is applied when it ends."*

⛔ **AND THE SECOND HALF OF THE TIC IS WORSE: quoting the clause back approvingly when reporting the work.**
⚠️ **Report what the skill does. Do not point at your own prose.**

**Enforcement:** a `cannot` should read like a rule a GM applies without interpretation. **If it needs
tone to land, it is not a bound.**


### 32.14 ⛔ A `cannot` THAT POINTS AT THE NEXT RANK IS NOT A BOUND

**Found 2026-08-16 while closing Body: 219 ranks across 74 abilities carried a `cannot` reading
*"Anything rank 2 adds — [rank 2's own text]"* or *"Nothing further; this is the craft's ceiling."***

⚠️ **That is a statement about the TREE, not about the CRAFT.** It tells a GM nothing they can apply.
⛔ **Every one of those ranks is unbounded in play** — the field that exists to say what the craft cannot
do says only that rank 3 exists.

**A bound answers one of four questions:**

| | example |
|---|---|
| **what must be present** | *"Something must be there. An empty road offers nothing."* |
| **what is out of reach** | *"Built structures only; grown or precursor-sealed ground gives you nothing."* |
| **how many, how often** | *"One passage per structure."* · *"Once per contest."* |
| **what it does not touch** | *"It answers physical holds only — a binding on your will is untouched."* |

⛔ **AND IT MUST BE ADJUDICABLE WITHOUT INTERPRETATION** (§32.13). If it needs tone to land, it is not a
bound.

**Flagged, not silently written:** the 210 remaining pointer-bounds now read `⚠️ BOUND NOT AUTHORED` so
they surface in the per-tradition audit rather than reading as though someone had considered them. ⚠️
**Writing 210 bounds I have not thought about would be the same failure one layer down.**

---

## 35. MIND — merged and quality-assessed; ⛔ NOT YET ROBUSTNESS-AUDITED (2026-08-16, title corrected 2026-08-23)

**25 skills · 3 schools · SNG-450 → SNG-478.** ⚠️ `tradition` holds the live pole id; `traditionV2` holds `Mind` until the taxonomy migration.

### Psionics — 9

*⛔ THE MIND REACHING ANOTHER MIND DIRECTLY — striking it, holding it, joining it, or changing what it perceives. No vector, no contact, nothing to interpose.*

⛔ **THE TABLE THAT WAS HERE IS NOW GENERATED — see `po/MATRIX_mind.md`.**
Regenerate with `node po/matrix_gen.mjs mind --out po/MATRIX_mind.md`. ⚠️ **The hand-written
version printed `skill | L | sect | dice | e | shape | tags | r1..r3` and had no column for
typed damage, wards, `crit`, `imposes`, `ongoingHarm` or antisoak — a craft could gain a whole
capability and the table would look unchanged.**


### Deduction — 10

*⛔ THOUGHT APPLIED TO A PROBLEM AND CONVERTED INTO ADVANTAGE — a fight read, a route solved, a fault named, an argument closed, a price known.*

⛔ **THE TABLE THAT WAS HERE IS NOW GENERATED — see `po/MATRIX_mind.md`.**
Regenerate with `node po/matrix_gen.mjs mind --out po/MATRIX_mind.md`. ⚠️ **The hand-written
version printed `skill | L | sect | dice | e | shape | tags | r1..r3` and had no column for
typed damage, wards, `crit`, `imposes`, `ongoingHarm` or antisoak — a craft could gain a whole
capability and the table would look unchanged.**


### Figurework — 6

*⛔ ABSTRACTION MADE PHYSICALLY REAL — a line that cuts, a threshold that holds, a figure sent to act, a structure that runs without you.*

⛔ **THE TABLE THAT WAS HERE IS NOW GENERATED — see `po/MATRIX_mind.md`.**
Regenerate with `node po/matrix_gen.mjs mind --out po/MATRIX_mind.md`. ⚠️ **The hand-written
version printed `skill | L | sect | dice | e | shape | tags | r1..r3` and had no column for
typed damage, wards, `crit`, `imposes`, `ongoingHarm` or antisoak — a craft could gain a whole
capability and the table would look unchanged.**


### Allocation

| function | rows | | gain axis | rows |
|---|---|---|---|---|
| CONTROL | 16 | | conditions | 18 |
| HARM | 8 | | duration | 16 |
| MAKE | 8 | | targets | 15 |
| SOCIAL | 6 | | scope | 15 |
| BOLSTER | 6 | | quality | 12 |
| PERCEIVE | 6 | | autonomy | 11 |
| RESTORE | 5 | | damage | 3 |
| DEFEND | 4 | | range | 3 |
| CONCEAL | 4 | | tempo | 1 |
| MOVE | 3 | |  |  |

⛔ **All four social verbs reached** — persuade, bargain, provoke, soothe. **4 sense crafts, 2 obscure.** Every function present, all ranks ≤3, full schema, naming SOP applied.

⚠️ **Held for the taxonomy migration:** the `bind` split (9 of 17 CONTROL rows doing four unrelated jobs) and the `traditionV2` swap.

---

## 36. BODY — merged and quality-assessed; ⛔ NOT YET ROBUSTNESS-AUDITED (2026-08-16, title corrected 2026-08-23)

**22 skills · 2 schools · SNG-479 → SNG-489.** ⚠️ `tradition` holds the live pole id; `traditionV2` holds `Body`.

### Material — 12

*⛔ WHAT A THING IS AND WHAT IT WILL DO — read it, mend it, throw it, take it apart, and move through it. ⚠️ AND THE SAME CRAFT TURNED ON PEOPLE: what your word is worth, what a job costs, and*

⛔ **THE TABLE THAT WAS HERE IS NOW GENERATED — see `po/MATRIX_body.md`.**
Regenerate with `node po/matrix_gen.mjs body --out po/MATRIX_body.md`. ⚠️ **The hand-written
version printed `skill | L | sect | dice | e | shape | tags | r1..r3` and had no column for
typed damage, wards, `crit`, `imposes`, `ongoingHarm` or antisoak — a craft could gain a whole
capability and the table would look unchanged.**


### Discipline — 10

*⛔ THE BODY AS THE INSTRUMENT — conditioned until it stops taking harm the way bodies do, trained until it acts before the decision, carried past what ground allows, and finally drawn on dire*

⛔ **THE TABLE THAT WAS HERE IS NOW GENERATED — see `po/MATRIX_body.md`.**
Regenerate with `node po/matrix_gen.mjs body --out po/MATRIX_body.md`. ⚠️ **The hand-written
version printed `skill | L | sect | dice | e | shape | tags | r1..r3` and had no column for
typed damage, wards, `crit`, `imposes`, `ongoingHarm` or antisoak — a craft could gain a whole
capability and the table would look unchanged.**


### Allocation

| function | rows | | gain axis | rows |
|---|---|---|---|---|
| HARM | 12 | | conditions | 19 |
| DEFEND | 8 | | targets | 18 |
| CONTROL | 7 | | quality | 14 |
| MOVE | 7 | | duration | 13 |
| MAKE | 6 | | damage | 8 |
| BOLSTER | 5 | | autonomy | 4 |
| PERCEIVE | 4 | | scope | 4 |
| SOCIAL | 3 | | range | 2 |
| RESTORE | 3 | | tempo | 1 |
| CONCEAL | 2 | |  |  |
| OPEN | 1 | |  |  |

**Power sources correct 22/22** — `metaphysical` (ki) 10 somatic · `ordered_nanite` (worked matter) 12 mason.

⛔ **FOR BODY THE SCHOOL AND THE SECT COINCIDE**, which is not true of Mind — where Suggestion crossed cogitant and figurist. ⚠️ **Body's two peoples do not share methods:** a mason and a somatic reach the same rooftop by unrelated crafts — one finds the seam already in the wall, the other steps on nothing.

**Authored to close gaps:** False Stance (obscure) · Worth the Work (bargain) · Steady Hands (soothe) · Loose-Limbed (the corpus's only anti-bind) · Ki Wield (capstone, and the first Body craft to name the tradition's own power source).


---

## 37. SOP — the one-pass tradition audit (2026-08-16)

⛔ **Assembled after Mind and Body. Everything below was learned by getting it wrong once.** Run in this
order; each step feeds the next.

### 37.1 ⛔ MEASURE FIRST, AND MEASURE THE CORPUS, NOT YOUR OWN WORK

**Before touching anything, produce:** skill count · sect split · function counts (deduped per §32.4) ·
gain-axis counts · `powerSystem` values · sense/obscure tags · social verbs present · unauthored bounds ·
ranks >3 · schema failures.

⚠️ **THE RECURRING ERROR: counting a tag I applied myself and concluding the corpus lacks it.** I reported
"3 sense crafts" when there were 56, because I counted my own `sense: true` and not `reveal`. ⛔ **Query
the authored field, not the annotation.**

### 37.2 The known corpus-wide defects — expect all of them

⛔ **RE-MEASURE THIS TABLE BEFORE YOU TRUST IT. DO NOT INHERIT ITS NUMBERS.** Every figure below was
measured on **2026-08-23**, and four of the five defects it used to name as open have since been closed —
it was sending auditors to hunt 295 bad `powerSystem` values that no longer exist. ⚠️ **A defect table is a
snapshot wearing the clothes of a law**, which is the same trap `MATRIX_death.md` set when it was read as
state, one file over.

| defect | when written | **measured 2026-08-23** | fix |
|---|---|---|---|
| ⛔ **`powerSystem` holds a reach id or `attribute`** | 295 of 340 | ✅ **0 of 382 catalogue entries** — closed by CCODE-217 | — |
| ⛔ **`cannot` points at the next rank** | 210 ranks | ✅ **~1** | write a real bound (§32.14) |
| ⛔ **social crafts tagged mechanically** | 10 of 12 traditions | ✅ **1 of 30** | if it works by speaking, it carries one (§31.5) |
| ⚠️ **no obscure** | 10 of 14 traditions | ⚠️ **20 of 30** — **grew** | author one, tradition-flavoured (§34.4) |
| ⚠️ **`scope` as the default rank gain** | 22–37% | not re-measured | usually `targets` doing scope's job |

⚠️ **AND THE DENOMINATOR ABOVE IS 387, NOT 378, ON PURPOSE.** The corpus is **378 abilities in
`content/packs/core/abilities/`**; the CATALOGUE a reader resolves against holds **387**. ⛔ **The nine are the
MARTIAL FLOOR** — `brace` `strike_basic` `break_away` `raise_alarm` `branch_club` `barkskin` `root_hold`
`root_reach` `quick_wall` — authored in `rules/martial_paths.json`, synthesized into ability records by
`engine/martial.js`, joined to the catalogue by SNG-345. **They are abilities everywhere except the directory.**
§44.3 counts the directory; this row counts the catalogue, because the catalogue is what runs.

⚠️ **I first wrote that the nine were minted braids. They are not** — that was a plausible guess sitting in
the seat of a measurement, in a spec update whose entire subject is readers that guess. They are named above
so nobody has to guess again.

⚠️ **THE ONE THAT GREW IS THE INTERESTING ROW.** `no obscure` went from 10-of-14 to 20-of-30 not because
anything regressed but because **the corpus grew faster than the authoring** — the ratio held while the
absolute number doubled. A table of raw counts cannot tell those two apart, and this one nearly did not.

### 37.3 ⛔ THE FIVE MERGE PATTERNS

**Every merge in two traditions fell into one of these. Look for them by name:**

1. ⛔ **THE TRADITION-MASTERY SKILL.** *Noesis · Logos · Formcraft · Soma.* Named for the pole, describes a
   capacity, duplicates two or three of its own sect's crafts. **Cut it, or rebuild it as a real craft.**
2. ⛔ **THE SAME SKILL AT IDENTICAL STATS.** Same level, cost, magnitude and rank-arc, only the noun
   differs. *Twenty-one "first gift" senses. Three navigation skills. Two restore skills.* **Merge, flavour
   internal via `sectFlavour`.**
3. ⛔ **THE FOLK VERSION.** A weaker duplicate explicitly labelled as such — *Second Wind was "folk-Soma."*
   **Merge upward.**
4. ⚠️ **TWO AXES IN ONE CLUSTER.** *Outlast* and *execute* looked like one skill and were two. **Before
   merging five into one, check whether it is two.**
5. ⚠️ **THE SAME NAME TWICE.** *Set Stone* was an L1 mason skill AND Thingcraft's r2.

### 37.4 The six-question assessment (§32.11) — expected failure modes

⛔ **Q1 fails on:** "the pole mastery," "perform a feat at the edge of the possible," anything naming a
capacity. **Q3 fails on:** project and journey skills judged on scene frequency — ⚠️ **check the clock
before cutting** (§33). **Q4 fails on:** anything that tells you a fact the GM would supply. **Q6 fails
on:** evocative method-description standing where a mechanic belongs.

### 37.5 ⛔ SCHOOLS — derive them, do not impose them

**A school is what a craft DOES; a sect is where it descends from.** ⚠️ **They may coincide — Body's did,
Mind's did not, and that difference is itself a finding.**

**Aim for two or three.** ⛔ **If a school splits evenly along the sect line, it is not a school — it is two
halves of the other schools sitting together.** *(Traversal.)*

### 37.6 Authoring order

**Cut → merge → repurpose → author gaps → fix bounds → fix sources → rebalance gains → schools → table.**

⚠️ **Log a revert file before the first cut.** ⛔ **Full schema on everything authored** (§32.6) — all nine
crafts I wrote in one session were incomplete. **Ranks ≤3** — the only 5-rank tree in the corpus was mine.

### 37.7 ⛔ THE THREE THINGS I KEEP DOING

1. **Rationalising a magic skill** (§32.12) and **editorialising in a bound** (§32.13).
2. **Matching on display name when the id differs** — *Rising Step* is `raised_road`; *Borrowed Form* is
   `drawn_ascent`. ⛔ **Always resolve by id.**
3. **Reaching for a ruling that was already overturned** — I assigned four crafts to `body` a day after
   writing up its elimination. ⚠️ **Re-read the canon file, do not recall it.**


### 32.15 ⛔ DO NOT AUTHOR MAGIC THAT APOLOGISES FOR BEING MAGIC

**Erik, 2026-08-16, on Kept Breath: *"You authored this, and many skills, as very conservative — 'it can't
do magic but barely lets you get by' type skill. There's no fantasy and magic in that."***

⚠️ **The tell is a craft defined by its exclusions.** Kept Breath read: *"the body's minimum, maintained by
craft. NOT healing, NOT protection from curses. Functional, NOT well."* ⛔ **Three denials and no wonder.**

**The second tell is the price.** It sat at magnitude 4, energy 4 — among the cheapest crafts in its
tradition. ⛔ **Pricing a craft low is what an author does when they do not believe in it.**

⛔ **THE FIX IS NOT TO ADD POWER — IT IS TO TAKE THE TRADITION'S OWN CLAIM SERIOUSLY.** Ashwardens tend
endings; therefore an Ashwarden can REFUSE one. **A man fights with a spear through him because someone
has declined to let that finish.** Same mechanic, same cost, same bound — **stated as a thing that
happens rather than a thing that nearly happens.**

**Test:** read the craft aloud and ask whether a player would rather have it or a rope. ⚠️ **If the rope
competes, the craft is apologising.**

**What does NOT change:** the bound still states the limit once (§32.13, §32.14), and the cost is still
real. ⛔ **Wonder is in the GRANT. Restraint is in the BOUND. Do not put the restraint in both.**


### 32.16 ⛔ CHECK FOR AN EXISTING MECHANIC BEFORE INVENTING ONE

**Erik: *"Do we really need tempHealth or is that functionally the same as Soak?"*** ⚠️ **It was not
identical — soak is per-hit reduction for a duration, temp health is a one-shot pool — but SOAK WAS
STRONGER, ALREADY WIRED, AND ALREADY SCALED.** The new field bought nothing.

⛔ **THIS IS THE THIRD TIME IN ONE SESSION.** I specified a sense slot that was already shipped
(CCODE-45), built tempo on `charges.json` before checking its lifetime fit, and then invented
`tempHealth` beside an existing `soak`.

**Before authoring a mechanic, answer three questions:**

1. ⛔ **Does a field already exist that the engine READS?** (`soak`, `duration`, `evasion`, `dice` on
   damage/strike shapes.)
2. ⚠️ **What is the corpus band for it?** Soak runs 2–6 across 18 abilities; a new craft should sit inside
   that, not above it.
3. ⛔ **Would the new field behave differently in a way that MATTERS at the table** — not merely
   differently in principle?

**If the answer to 3 is no, use the existing field.**


### 32.17 ⛔ ENERGY COST STRUCTURE — and stop inventing extra costs

**Derived from 342 authored abilities** (`content/packs/core/rules/energy_costs.json`). ⚠️ **The structure
existed and was consistent; nobody had written it down, so an outlier could not be seen as one.**

| level | n | median | band |
|---|---|---|---|
| **1** | 118 | **4** | 2–6 |
| **2** | 112 | **4** | 2–6 |
| **3** | 44 | **6** | 4–8 |
| **4** | 37 | **12** | 8–13 |
| **5** | 31 | **13** | 10–15 |

⛔ **START AT THE LEVEL MEDIAN, THEN ADJUST BY REACH AND PERMANENCE — never by how dramatic it sounds.**
**+1–2** area, or persists past the contest · **+1–2** permanent, or needs a mending craft to lift ·
**−1–2** self-only, single target, or one round.

⚠️ **L1 and L2 share a median of 4 and that is correct** — a second-level craft earns its keep through
effect, not price.

### 32.18 ⛔ STOP INVENTING EXTRA COSTS

**Erik, 2026-08-16: *"SOP should check for these extra costs you keep coming up with — we don't need
Keening to land on you too."*** ⛔ **AND HE HAD ALREADY RULED THIS ONCE** (§32.5): *"having a cost is not a
requirement — it costs energy."* **Two of my invented costs were rejected in a single review, and I kept
adding them.**

**`energyCost` IS THE COST.** A second cost needs a reason that is not atmosphere.

| legitimate second cost | why |
|---|---|
| ⚠️ **it is the craft's whole identity** | Shared Weight — *you are now the one carrying it*. The transfer IS the mechanic |
| ⚠️ **it creates a real decision** | Grey Hand — *nothing it does is deniable*, so using it is a public act |
| ⛔ **it bounds a capstone** | Grief That Stops — *some hearts stop* |

| ⛔ NOT a legitimate second cost |
|---|
| **atmosphere** — *"it lands on you too"*, *"the body remembers the debt"* |
| **symmetry** — a harm craft does not need to harm the user to feel fair |
| **doubt** — pricing low or adding a penalty because you are unsure the craft deserves to exist (§32.15) |

**Test: remove the extra cost. If the craft is still interesting and still bounded, the cost was
decoration.**


---

### 37.8 ⛔ THE MATRIX IS GENERATED. NEVER HAND-KEEP ONE. (2026-08-23)

**`node po/matrix_gen.mjs death|mind|body --out po/MATRIX_<x>.md` — step 0 of any audit, before measuring
anything.**

⛔ **THIS IS AN SOP BECAUSE THE HAND-KEPT ONE COST A WHOLE PLANNING PASS.** `MATRIX_death.md` was written
by hand and drifted: it printed `attribute` and reach-ids in the source column, twelve
`BOUND NOT AUTHORED` that were already authored, and **it could not see two crafts at all.** I planned a
twelve-step audit against those numbers before checking them. ⚠️ **A hand-kept matrix is your own work
wearing the corpus's clothes** — §37.1 says measure the corpus, and a document you maintain is not it.

**Three things the generator does that a person will not do reliably:**

1. ⛔ **IT MERGES `first_gift_template` THE WAY `engine/state.js` MERGES IT** — absent fields only,
   `mechanic` shallow-merged. `deathsense` and `the_true_feeling` were invisible to the old generator
   because it read the FILES and the template merges at LOAD. ⚠️ **Reading files and calling it the corpus
   is the same error one level down.**
2. ⛔ **IT DERIVES MEMBERSHIP RATHER THAN HARDCODING IT.** Mind and Body are defined by the `skills` lists
   in their schools files — **25 and 22.** Grouping by tradition id instead returns **39 and 50**, and I
   generated both before the count disagreed with §35 and caught it.
3. **It prints the capability columns** — `harm · dmgType · ward · mechanics · tags` and per-rank
   `⟨imposes · ongoing · persists · antisoak⟩`. ⚠️ **The 2026-08-16 table had none of these, so a craft
   could gain a whole capability and the table would look identical.**

### 37.9 ⛔ AGREEMENT PROVES NOTHING. DIVERGENCE STILL POINTS. (2026-08-23, corrected same day)

⛔ **THE FIRST VERSION OF THIS SECTION WAS WRONG AND ERIK CORRECTED IT WITHIN THE HOUR. THE WRONG VERSION
IS KEPT BELOW BECAUSE THE ERROR IS THE LESSON.**

**What I wrote:** *"a count is not a gap until a COMPLETED tradition disagrees with it"* — citing Mind at
84% missing wards as proof that 84% is a corpus norm and Death's 27 missing wards were therefore not a
defect to fill.

⛔ **ERIK: MIND AND BODY ARE NOT COMPLETE.** They have had the tradition/skill merge and the **quality**
assessment. ⚠️ **They have NOT had the audit that asks whether the skillset is robust and complete** —
which is the audit that would fill wards, `imposes` and `ongoingHarm` in the first place.

⛔ **SO MY EVIDENCE WAS THREE UNAUDITED TRADITIONS AGREEING WITH EACH OTHER, WHICH IS ONE GAP MEASURED
THREE TIMES AND CALLED A STANDARD.** §35 and §36 are titled *"the completed tradition"* and I read the
title as the state. ⚠️ **A section heading is a claim, not a measurement — the same error as reading
`MATRIX_death.md` as state, committed against a document I had just finished rewriting.**

**THE CORRECTED RULE, IN TWO HALVES:**

1. ⛔ **AGREEMENT ACROSS TRADITIONS AT THE SAME AUDIT STAGE IS EVIDENCE OF A SHARED GAP, NEVER OF A NORM.**
   You may only calibrate "this is fine" against a tradition that has passed **the stage you are
   calibrating for.** Until one has, three traditions at 84% means *nobody has done this yet*.
2. ✅ **DIVERGENCE IS STILL INFORMATIVE, BECAUSE IT COMPARES LIKE WITH LIKE.** Three traditions at the same
   stage differing sharply on one axis is a real signal about **that axis**, whatever the absolute level.

**Applied to the same table, which is unchanged — only what it licenses has changed:**

| | Death | Mind | Body | reading |
|---|---|---|---|---|
| no `mechanic.crit` | **59%** | 32% | 41% | ⚠️ **DIVERGES — real Death signal** |
| no `wardTypes` | 84% | 84% | 82% | ⛔ **SHARED GAP — all three want filling** |
| no `imposes` | 84% | 92% | 77% | ⛔ **SHARED GAP** |
| no `ongoingHarm` | 91% | 96% | 95% | ⛔ **SHARED GAP** |
| social verbs | `persuade, soothe` | all four | missing `provoke` | ⚠️ **DIVERGES — real** |

⛔ **THE PRACTICAL INVERSION: I had planned NOT to fill Death's wards because Mind lacked them. The
opposite is true — Mind lacking them is the same unfilled work, and the ward gap is corpus-wide and
REAL.** ⚠️ **`bargain`/`provoke` and the `crit` rate remain Death-specific, and Death of all traditions
should have `bargain`: what a person will pay to be spared an ending is the oldest scene there is.**

⚠️ **AND THE SHAPE TO WATCH FOR:** a rule that tells you the work is already done, derived from
measurements of work not yet done. ⛔ **It is the most comfortable kind of wrong, and it arrives looking
like rigour.**

## 38. Live audit artifacts (2026-08-16)

⛔ **These four files are LIVE and both Aevi and CCode update them.** They are the working surface of the
skill audit; this spec holds the rules, they hold the state.

| file | what it holds | regenerate when |
|---|---|---|
| **`po/TRACKER_traditions.md`** | ⛔ **every open item, per tradition** — bad sources, unauthored bounds, missing targets, thin ranks, missing gains, sense/obscure/social coverage — plus corpus-wide carries and their owners | any tradition changes |
| **`po/MATRIX_mind.md`** | Mind — every rank's full text, target scope, and quantified mechanical columns | any Mind ability changes |
| **`po/MATRIX_body.md`** | Body — same | any Body ability changes |
| **`po/MATRIX_death.md`** | Death — same | any Death ability changes |

**A matrix is generated per tradition and one is required before a tradition can be called done** (§37.6).

### 38.1 What the matrix columns mean

**Seven groups:** **HARM** `DMG PRC ASK UNC` · **MITIGATE** `SOAK HEAL EVA WARD` · **CONTROL**
`ACT BND HIN PER` · **POSITION** `MVS MVO RNG AREA` · **TEMPO** `TMP DUR CRIT` · **CREATE**
`SUM MAK CNC DNY` · ⛔ **MODEL** `FCT WEK ACC CON SPK PRM`.

**Plus `TGT`** — target scope: `self` · `one` · `multi` · `many` · `area` · ⛔ `—` **not declared.**

**Vocabulary and contracts:** `content/packs/core/rules/mechanic_effects.json`.

### 38.2 ⛔ WHAT THE FIRST THREE MATRICES MEASURED

**287 skills · 796 ranks across 14 traditions.**

| finding | scale |
|---|---|
| ⛔ **ranks with no quantified engine effect** | **604 of 796 — 76%** |
| ⛔ **ranks declaring no target scope** | **436** |
| ⛔ **`powerSystem` holding a reach id, `attribute`, or a tradition name** | **234** |
| ⛔ **`cannot` pointing at the next rank instead of stating a limit** | **201** |

⚠️ **Thin ranks run 67–76% in ALL THREE audited traditions.** This is not a Death problem and not an
un-audited-tradition problem — **it is the corpus.**

⚠️ **`ASK`, `PER`, `CRIT` and `ACC` appear nowhere in Mind or Body.** Antisoak and persist-until-healed
exist only in Death because they were authored there this session; ⛔ **`CRIT` is authorable today and used
in none of the three.**

**One encouraging signal:** Mind's most-filled column is `FCT` (name a fact) and Body's is `DMG`. ⚠️ **The
schools are producing distinct mechanical identities, not just distinct prose.**

---

# §39 — THE MECHANIC MAP: which authored field the engine actually reads, and where

⛔ **THIS SECTION EXISTS BECAUSE BOTH OF US KEPT GETTING IT WRONG.** In one week: Aevi authored damage dice
believing they had no reader (they do), authored healing dice believing they would be wired (they are not),
asked whether contracts reach the model (they do, verbatim), and diagnosed a companion ceiling that does not
exist. I told her the rank cap was a convention (it is an enforced dial) and that `crit` was authorable (it
is, and nothing authors it). **Every one of those was a question about WHERE A FIELD IS READ, and the answer
was always in the code and never written down.**

⚠️ **THE RULE FOR THIS SECTION: when a change moves a reader, this table moves in the same commit.** A map
that lags the code is worse than no map, because it is believed.

## §39.1 — The combat mechanic fields

| authored field | read by | where | authored on |
|---|---|---|---|
| `mechanic.dice` | `rollMagnitude` → the landed hit | `skill_battle.js` damage path, guarded `shape === "damage"` | 60 |
| `mechanic.magnitude` | mirrored to `soak` for a guard | `craftmechanics.js` | 261 |
| `mechanic.soak` + layers | the hit's soak walk, matched by `type` and `rank` | `skill_battle.js` | 30 |
| `mechanic.evasion` + `evasionRank` | `evasionOf` — rank 1 still findable by a reader, rank 2+ not | `skill_battle.js` | **7** |
| `penetration` | splits `cutThrough` (rank ≤ pen) from `soak` | `skill_battle.js` | **4** |
| `mechanic.duration` | craft duration in rounds, capped by `craftDurationMax` | `skill_battle.js` | many |
| `mechanic.crit` / `crit` | `critFor` → a per-craft **chance bias** and a **sentence on the receipt**. ⚠️ **Nothing else** — see §39.4 | `craftmechanics.js` → `resolve.js` | **93** |
| `damageType` | `answers(l)` — which soak layers apply | `skill_battle.js` | 26 |
| `wardTypes` | `wardAnswer` → **a ward answers PART of a mix**, by type and by rank. ⚠️ **THIS ROW SAID "NOTHING — the string does not appear in `skill_battle.js`" UNTIL 2026-08-30, AND IT WAS FALSE:** CCODE-281 wired it and the string appears **10 times**, mapped to `soakTypes` at the guard. ⛔ **A spec that declares a load-bearing field dead is worse than silence** — it tells an author not to write the one field that decides whether a blow lands. Found by CCODE-326's tournament, where carrying a typed ward correlated with winning at r = +0.58. | `damagetypes.js` → `skill_battle.js` | **55** |
| `mechanic.dice` on a **healing** shape | ✅ `resolveHeal` → `rollMagnitude` → the round's `healing` | `craftmechanics.js` → `skill_battle.js` healing branch | 25 |
| `ongoingHarm` on the **SUBJECT** | ✅ the only thing that soaks a heal | `craftmechanics.js` `resolveHeal` | ⛔ **0** |
| `mechanic.imposes` | ✅ `resolveImposition` → the round's `imposed` → `checkIncapacitation` | `craftmechanics.js` → `skill_battle.js` | ⛔ **0** |
| `mechanic.imposes.onCrit` | ✅ **ESCALATE** — a crit imposes a *different, stronger* condition | `craftmechanics.js` | ⛔ **0** |
| `deniesPhase: "action"` | ✅ that side loses the exchange **without rolling** | `skill_battle.js` | ⛔ **0** |
| `ability.obscure` | ✅ `isObscureDecl` — a DECLARED obscure costs you the read and **wins ties** | `skill_battle.js` | **15** |
| `ability.sense` | ✅ `isSenseDecl` | `skill_battle.js` | **27** |
| `targetSheet.antisoak` | ✅ `antisoakLanded` — amplifies what got past soak | `skill_battle.js` | ⚠️ sheet-side |
| `mechanic.antisoakImposed` | ✅ the round's `opened` — a winning blow LEAVES the vulnerability on the loser | `skill_battle.js` → `conditions.js` | **1** (3/5/8 by rank) |
| `persistUntilHealed` | ✅ `conditions.clearOnRest` refuses to clear it — a heal must. ⚠️ Authored as `{ condition: "…" }`, which NAMES what persists | `conditions.js` | **4** |
| `aestheticKey` (on a form KIT) | ✅ `aestheticFor` → `forms[key]`, **checked FIRST** — a body is the most specific claim | `martial.js` → `art.js` | **5** |
| `downtime` + `projectTicks` | ✅ `projects.openProject` — a threshold, never a date | `projects.js` | **2** |

## §39.6 — ⛔ THE OBSCURER WINS TIES, AND THIS IS NOT A BUG

**Aevi named this the rule most likely to be softened during implementation, "because it looks unfair in a
unit test."** She was right that it looks wrong: an equal roll losing to the hider reads as an off-by-one,
and the instinct is to make ties go to the reader "for symmetry."

⛔ **That instinct is the bug.** Reading is already the advantaged side — the reader picks the moment, and
a failed read costs a step the obscurer had to spend anyway. **The tie is the obscurer's compensation for
spending their slot NOT acting.** Without it the sense slot belongs permanently to the perceptive
traditions.

**It lives in its own one-line function (`obscurerWinsTie`) carrying that argument, so softening it means
editing something with the reason written on it**, and `CCODE-211` gates the exact boundary — gap 0 is the
hider's, gap 1 is the reader's. ⚠️ **The mutation that softens it to `< 0` was run, and the gate goes red.**

## §39.7 — WHO EARNS A BONUS ACTION OUT OF THE SENSE STEP (SNG-517 · CCODE-212/213)

⛔ **ONLY THE OBSCURER, EVER.** `senseBonusFor` returns `"obscurer"` or `null` — **it cannot return
`"reader"` by construction, not by omission.** That is the whole safety of Erik's change against CCode's
standing warning that the sense step was built consequence-free so **reading** is not a way to win. It
still isn't. **Beating a reader** is, and that is a different claim.

| the obscurer's opponent | earns |
|---|---|
| **did nothing at all** — no declaration, no `function`, or explicitly idle | ✅ **the bonus.** No band applies: the band is about a coin-flip, and there was no flip |
| **declared a SENSE** and was beaten past the band | ✅ the bonus |
| **declared a SENSE**, inside the ±2 null band | ⛔ nothing — they broke even |
| **declared a SENSE** and read them anyway | ⛔ nothing — the gambit can lose |
| **acted, but not at them** (a guard) | ⛔ nothing — *hiding from nobody is not a win* |
| **also obscured** | ⛔ nothing — both wasted the slot |

⚠️ **"NOTHING" MEANS NOTHING — NOT "SOMETHING THAT ISN'T A READ".** A guard is an act. The narrow reading
is deliberate and it is what keeps this from being a bonus tap: `degradeIfSpent` degrades a broke side to a
bare strike or guard rather than to nothing, and a static antagonist *holds*.

⛔ **AND THE ORDER OF THE BRANCHES IS LOAD-BEARING.** The reader guard comes first. Move the uncontested
rule above it and the reader starts banking — gated, and the mutation that reorders them goes red.

⚠️ **The balance of all of this lives in `opponentPolicy`, not in the null band.** The default opponent
pool is `strike` and `shield`, and no authored encounter opponent uses a sense function — so the
*beat-a-reader* branch is currently unreachable in play and the *uncontested* branch is the only live one.
**Widening the band does nothing; giving opponents a `reveal` craft does everything.**

**And obscure is a DECLARATION now, not a sheet property.** Declaring it costs the read and the setup
bonus — the same trade a guard in the sense step already made — and opposes the reader with the roll
actually made, never below passive guardedness. **Read from `ability.obscure`, never inferred from
`conceal`/`deceive`:** more crafts carry those verbs than were given the role.

## §39.4 — HEALING (CCODE-207), and what `crit` can and cannot take

⛔ **A HEAL IS NOT A NEGATIVE HIT.** `resolveHeal` is its own path rather than a sign flip on the damage
one, because the damage path would have inherited crit, evasion and armour-soak and needed three
suppressions — and a suppression is a thing a later edit undoes quietly. Stated once, gated instead:

| | |
|---|---|
| crit | ⛔ **never** — a heal cannot crit into overhealing |
| evasion | ⛔ **never** — you do not dodge being mended |
| armour soak | ⛔ **never** — plate does not stop mending |
| **ACTIVE ONGOING HARM** | ✅ **the one thing that soaks a heal** — the wound is still opening while you close it |
| **staunch** | ✅ a heal may spend its whole value ENDING that harm instead of mending |

**Rank scaling is not reinvented** — it comes from `mechanicFor`, which already compounds tier, intensity
and `rankDeltas`. Erik's ruling holds: **HEALED IS HEALED** — rank buys quantity, never duration.

⚠️ **`healing` was never guarded out of the damage block — it was never let in.** That branch is gated on
`engine.damage.harmFunctions`, and `heal`/`mend`/`restore` are not harm verbs, so 25 crafts with authored
dice could **win a round and produce nothing**. The healing verbs are now authored beside the harm ones at
`engine.damage.healFunctions`. **Dials: `craft_mechanics.healing` (taper).**

⛔ **WHAT `crit` CAN ACTUALLY TAKE TODAY — the answer to "AMPLIFY, ESCALATE or PERSIST":**

| shape | supported? | what it would need |
|---|---|---|
| **AMPLIFY** (more of the same) | ⛔ **no** | there is no crit damage multiplier anywhere; a crit raises the *sense tier* and nothing else |
| **ESCALATE** (a different, better effect) | ✅ **YES** — `mechanic.imposes.onCrit`, **live on 14 crafts, with 43 now carrying a `crit` trigger** | — |
| **PERSIST** (temporary becomes durable) | ⛔ **no** | a duration/permanence hook on the crit branch |

⚠️ **ESCALATE and SNG-500 §2 (Keening) turned out to be the same feature**, which is why building §2 made it
free: escalation is a different argument to `resolveImposition`, not a new system. `onCrit` is **opt-in** —
a craft that names none crits as prose exactly as before.

## §40.0 — ⛔ PERSIST-UNTIL-HEALED IS A DIFFERENT CLOCK, NOT A LONGER ONE

**Durations are ROUNDS**, capped at `craftDurationMax`, and they tick down whether or not anybody does
anything. ⛔ **Erik on Grey Hand: *"it doesn't come back immediately upon stopping — it would have to be
healed/restored."*** A thing that waits out is not that. **A thing a night's sleep does not touch is.**

**The rule is one sentence: rest clears what rest can clear, and a persist-until-healed condition survives
any amount of rest.** There is no number of nights that fixes a hand that has stopped working — somebody
has to mend it. `conditions.clearOnRest` returns `{ cleared, persisted }`, and **`persisted` is the point**:
the caller can tell the player *why* they woke up still broken, which is the difference between a rule and
a mystery.

⚠️ **Three edges, each gated:** a breather is not a night (or "take a breather" becomes a universal cure
with a smaller number) · a condition is a STATE, not a stack · **persistence is contagious** — re-applying
a lighter version must not make a mending-only condition sleep-offable, which would be a cure by repeating
the injury.

## §40.1a — ⛔ A CRAFT MAY PUT YOU DOWN. IT MAY NEVER KILL YOU.

**`IMPOSABLE` = `action_loss` · `staggered` · `unconscious` · `incapacitated`.** That list is the boundary,
and it is **structural rather than a comment**: `resolveImposition` refuses `slain` and `left_for_dead`
loudly rather than clamping them, because a clamp would let `"condition": "slain"` sit in the catalogue
looking like it worked. **The refusal holds through `degradesTo` and through `onCrit`** — both were gated,
because those are the two doors death would come in by.

⚠️ **This does not narrow §40.** The ENGINE may still impose incapacitation and death when the situation
calls for it. **A craft is not a situation.** What happens to someone already on the floor stays the
incapacitation table's call, weighed against the aggressor's kind — which is exactly where Aevi placed it.

**And a resist changes WHAT lands, never WHETHER anything does.** A working that wins the exchange and then
evaporates on one roll is the same dead feeling as a heal that heals nothing, so a resisted imposition
**degrades** (`degradesTo`, default `action_loss`) instead of whiffing.

⛔ **SHAPE IS RESOLVED, NOT AUTHORED.** `strike` resolves to `damage` and rolls; `hobble` does not. Author a
damage number on a hobble-shaped craft and no die is ever thrown.

## §39.4a — THREE NAMESPACES FOR A LOOK, AND THE ORDER IS THE ARGUMENT

**`aestheticFor` asks three questions in this order: what is it MADE OF → who TAUGHT it → what PHYSICS
does it run on.** `forms` → `traditions` → `powerSystems`.

⛔ **A body is not a people and not a power source.** An Ent's branch-club looks like an ENT — neither
the tradition that taught it nor the physics it runs on — and Aevi opened the third namespace for exactly
that. **It is checked FIRST because what a thing is made of is the most specific claim of the three.**

⚠️ **The `aestheticKey` lives on the KIT, not on each grant**, because a whole body shares one look —
and `martialAbilityRecords` has to carry it onto every craft the kit makes. It did not, so five crafts
stayed unpainted while their palette existed: **a flag left on the definition reads `undefined` on the
record**, the same shape as `deniesPhase` in CCODE-41.

## §39.5 — ⛔ TYPED WARDING IS AUTHORED, NOT ALIVE — AND THE MISSING PIECE IS A DECISION, NOT A FIELD

**SNG-512 took `wardTypes` from 0 crafts to 48, and every attack type but one has an answer.** That is real
authoring and it closed a genuine gap. ⚠️ **The engine still cannot see any of it**, and this section exists
so nobody reads the count and assumes otherwise.

⛔ **`wardTypes` does not appear anywhere in `skill_battle.js`.** The soak walk is
`answers = l => !l.type || !dmgType || l.type === dmgType`, and `l` is a **soak layer off the target
SHEET** — synthesised from threat, untyped, generic armour. Nothing converts a craft's authored `wardTypes`
into a layer's `type`. **§39.1 claimed this field was read. It was not. The map was wrong, and the §39
self-check is what caught it.**

⚠️ **AND THE MISSING PIECE IS NOT A LINE OF WIRING.** A standing guard craft today contributes a **contest
modifier** — "guard up +4" on the roll — and **contributes no soak at all**. So there is no layer for a
ward's type to sit on. Making guards contribute typed soak layers is a **balance change**, not a fix:

- it would give every standing ward damage reduction it does not have today, and
- ⛔ **a ward declaring `wardTypes: ["physical"]` would immediately stop answering all 13 typed attacks**,
  because a typed layer answers only its own type.

**That second consequence is not hypothetical: 30 crafts declare `physical` and NOTHING in the game deals
typed physical harm.** The mirror of the `grief` gap, and larger. **Erik's call, not the engine's.**

**Until then:** `damageType` is live and does real work through `affinityOf` (immune/resist/vulnerable) and
through sheet-authored typed layers. `wardTypes` is authored, correct, and inert.

## §39.2 — What the model is told about a craft

⛔ **`rank.grants` REACHES THE MODEL VERBATIM.** `progression.abilitiesForGM`, registered as
`abilityLawDetail` with `reachedBy: "always"` in `turn` / `ask` / `gambit`, emits per owned craft:

    ### <name> — rank N "<rank name>" (<energy>)
    CAN: <rank.grants>
    CANNOT (at this rank): <rank.cannot>
    NOT FOR: <notFor>
    HARM: <harmRungGloss>

⚠️ **Three bounds that decide how a contract must be written:**

1. ⛔ **ONLY THE RANK HELD.** One row, never the ladder. *"As r1, but wider"* tells the model nothing,
   because it never saw r1. **Every rank's `grants` must be self-contained.**
2. ⚠️ **ONLY OWNED CRAFTS.** A contract meant to bind when the FOE uses it has no wire.
3. ⚠️ **`cannot` IS SENT AND IS LOAD-BEARING.** It is the clamp the model reads.

## §39.3 — Rank, and the two ways it moves

| how | dial / field | enforced at |
|---|---|---|
| bought with points | `rules.leveling.maxAbilityRank` (**3**) | `progression.js` — `"already mastered"` |
| ⛔ **carried by a bond** | `ability.progression: "stage"` | `companions.syncStageTaughtRanks` |

**A `progression: "stage"` craft takes its rank from its teacher's companion bond stage** and **cannot be
bought** — `canRankUp` refuses it with *"this one deepens with the bond, not with points."*
⚠️ **ONE WRITER, NO NEW READERS:** `owned.level` is synced where the bond moves and once at load, so all
sixteen existing readers of `owned.level` stay correct without knowing the rule exists. **It follows the
bond DOWN as well as up** — a lent craft is lent.

**Companion stages:** thresholds spread from `stage2At` (**3**) to `maxBond` (**10**). 2 stages → `[3]`;
3 → `[3, 10]`; 4 → `[3, 7, 10]`.

---

# §40 — INCAPACITATION AND DEATH: what the engine may impose, and what happens after

⛔ **ERIK'S RULING, 2026-08-16, SUPERSEDING THE OLD LAW.** The engine's previous rule was *"incapacitation,
never engine-imposed death"* — a floor written when nothing could impose either. **The engine may now impose
incapacitation AND death when the situation calls for it.**

⚠️ **"WHEN THE SITUATION CALLS FOR IT" IS THE WHOLE OF THE RULE, AND IT IS NOT A DIFFICULTY SETTING.** A
death is a consequence the fiction earned, not a number the dice reached. The engine imposes it where the
story has already made it true — not as a failure state attached to a health bar.

## §40.1 — What a craft may impose

- **ACTION_LOSS** — the target loses their next action. `phaseDenied(…, "sense")` is the existing shape;
  the action step needs the same.
- **UNCONSCIOUS** — `encounters.checkIncapacitation` already holds the end-state. A craft that imposes it
  ⛔ **must carry a resist that degrades to ACTION_LOSS**, or it is save-or-lose.
- **DEATH** — reserved for where the fiction has made it inevitable. ⛔ **Never the result of a single roll.**

## §40.2 — When a PLAYER CHARACTER dies

⚠️ **THIS IS THE PART THAT NEEDS INTENT, NOT MECHANISM.** A death that ends the save is a different game
from one that ends a chapter, and the difference must be a decision rather than a default.

- **The world remembers.** A dead player character is a figure the valley knows about: their deeds stand,
  their standing stands, and the codex keeps them. **`enterDeathState` already models a legend's death as a
  reachable state with a depth, not a deletion** — the same shape applies here.
- **The death is a LANDMARK, and landmarks are rationed.** The world tick already downgrades a second epic
  death that comes too soon (`deathCooldownDays`). ⛔ **The same discipline applies to the player: a death
  that arrives cheaply is a death nobody believes.**
- **What continues is Erik's call and is NOT yet decided:** a new character in the same world, a return
  along the death road, or an ending. ⚠️ **Until it is decided, no code may assume one** — and the state
  must be recorded richly enough that any of the three remains possible.

---

# §41 — ANTISOAK

⛔ **Erik's definition: antisoak is a VULNERABILITY on damage that ALREADY GOT PAST SOAK.** It is not soak
reduction, and it **stacks with piercing rather than competing** — a piercing strike ignores soak *and* adds
the antisoak.

    landed = max(0, hit - soak);
    if (landed > 0) landed += antisoak;

**His three worked examples, and they are the test:**

| hit | soak | antisoak | landed | why |
|---|---|---|---|---|
| 10 | 8 | 6 | **8** | 2 got through, then the vulnerability applied |
| 6 | 8 | 6 | ⛔ **0** | **all of it was soaked before the vulnerability could take effect** |
| 2 | 0 | 6 | **8** | nothing to soak, so all 2 got through and took the +6 |

⚠️ **THE MIDDLE ROW IS THE ONE THAT DEFINES IT.** Antisoak amplifies a wound; it does not create one. A
blow that never landed cannot be made worse.

---

# §42 — THE MANIFEST IS THE ONLY DOOR

⛔ **SNG-064 LAW 10: a content file that is not in a manifest DOES NOT EXIST.** Not "loads with a warning" —
does not exist. `content/packs/<pack>/manifest.json` `provides` is a **load whitelist**, and the loader
reads nothing else.

**This is the single most expensive recurring failure in the project.** On 2026-08-21 a sweep found
**27 files on disk and in no manifest** — 12 ability files (27 abilities: the entire Mind rewrite, the Body
work, `physical_ranged.json`, and `attunement.json`) plus 15 rules/lore files including
`mechanic_effects.json`, `healing_intent.json` and `tempo.json`, which are the whole SNG-499/500 content
layer. `native_grants.json` had been pointing 21 traditions at an `attunement` the engine could not load.

## §42.1 — The two failure modes, which look identical and are not

| mode | symptom | fix |
|---|---|---|
| **on disk, unregistered** | the content silently does not exist; every file-level check passes | add the manifest entry |
| **registered, unloaded** | listed in `provides`, but no module ever reads it | find the reader, or accept it as `KNOWN_UNLOADED` with a note saying why |

⚠️ **`state.js` ALSO fetches several rules files by HARDCODED PATH** (`traditions`, `origins`,
`backgrounds`, `regions`, `the_accords`), bypassing the manifest entirely. **There are two loading
mechanisms and the manifest is not the sole source of truth.** Until that is unified, "is it in the
manifest" is necessary but not sufficient — check the hardcoded fetches too.

⛔ **AND `content/packs/core/world/` IS A THIRD DOOR, DELIBERATELY.** Ten files, read by direct path from
`app.js`, `scripts/world/*` and `content_ci` — **the manifest has no `world` key at all**, so registering
them would create paths nothing reads. **That is not the invisibility of §42; it is a different mechanism,
and Aevi was right to refuse to "fix" it.**

⚠️ **But the manifest cannot protect what it cannot see.** The same failure class lives here wearing a
different face: not *a file with no manifest entry* but **a file with no READER**. Gated by `CCODE-209` as a
ratchet — **9 of 10 today; `scale.json` is the one**, and its problem is "nobody has wired it yet," not
"the loader cannot see it." Those are different problems with different fixes and the gate keeps them apart.

⚠️ **A scanner must not read itself.** That gate first came up green at 10/10 because the only occurrence
of `scale.json` in the tree was the comment explaining that it has no reader. **A gate satisfied by its own
documentation is the same bug as one tripped by it.**

## §42.1a — Manifest coverage is DERIVED, not remembered

**`content_ci` checks that every file in a manifest-driven directory is listed.** That list of directories
used to be hand-kept (`STRICT_DIRS`), so a directory the manifest *references* but nobody remembered to add
went unchecked — `items/` was exactly that.

⛔ **It is now derived from `provides` itself**, with the explicit list kept as a floor so nothing that had
coverage can lose it. Aevi's argument, and it is the right one: **"a rule I have to remember is a rule I
will break."**

## §42.2 — ⛔ VERIFYING AGAINST THE FILES ON DISK IS NOT VERIFICATION

**Both CCode and Aevi produced a false "0 dead ids" result within one hour of each other by building a
"live" id set from the ability FILES.** The files were correct. The catalogue was not.

⛔ **The only honest check is against the LOADED catalogue.** `tests/headless_content.mjs` exists for
exactly this and runs in Node with no browser:

```js
global.localStorage = { _d:{}, getItem(k){return this._d[k]??null}, setItem(k,v){this._d[k]=String(v)} };
const { loadContentHeadless } = await import("./tests/headless_content.mjs");
const C = await loadContentHeadless();          // C.abilities, C.items, C.locations, C.origins, ...
const live = new Set(Object.keys(C.abilities)); // ← THIS is what "exists" means
```

**Corollary for gates:** a check that reads `readdirSync("content/packs/core/abilities")` is checking the
files, not the game. Both have their place — but only a gate over the loaded catalogue can see a manifest
gap, and only a gate over the directory can see an unregistered file. **Ship both, and say which is which.**

## §42.3 — The loader fills gaps; it must never clobber (CCODE-200 → CCODE-217)

⛔ **THE ABILITY'S OWN `powerSystem` WINS; THE PACK HEADER FILLS THE GAP.** CCODE-200 had it the other way
because that was the existing convention. Measured, **thirteen of the fifteen disagreeing pack headers were
`reach_*` — AXIS NAMES**, so 260+ crafts loaded with a FILENAME where their power system should be while
the real vocabulary (`metaphysical`, `precursor`, `ordered_nanite`, `wild_nanite`, `combination`) sat unread
one line down. **The more specific declaration wins** — the rule this codebase uses everywhere else.

⚠️ **THE FLIP WAS BUILT, MEASURED, AND PUT BACK ONCE BEFORE SHIPPING.** It repainted the radiant tradition,
because the `radiant` palette was reachable only through the pack header — and **the coverage COUNT did not
move**, 9 uncovered before and after, so only the §C3 gate that asserts WHICH palette caught it. Aevi then
moved radiant/harmonic/valley_craft into `traditions`, where §C3's own argument always said they belonged.

⛔ **AND THE FLIP WAS UNGATED ON ITS FIRST DAY.** Reverting the precedence left the entire suite green,
because the palette routes work under both once the palettes moved. `CCODE-217` now asserts the claim
itself: **no loaded ability carries a filename as its power system.** A change worth arguing for over two
rounds is worth a check that notices it being undone.



`engine/state.js` merges every ability as `{ ...a, powerSystem: pack.powerSystem || a.powerSystem }`.

⚠️ **It used to be `powerSystem: pack.powerSystem`, unconditionally.** 13 registered packs declare no
pack-level `powerSystem`, so **28 abilities loaded with their own authored value overwritten to
`undefined`** — no palette, no physics phrase, no substrate gate, and nothing thrown. **The pack wins where
it declares one; the ability's own value only fills the gap.**

**The general rule this stands for:** a pack-level default is a DEFAULT. When a merge stamps a field
unconditionally, every authored value underneath it is being thrown away silently, and no file-level check
can see it. Gated by `CCODE-200: no ability loads without a powerSystem`.

---

## §42.4 — AND THE SAME LAW GOVERNS `po/`: the repo is the only channel

⛔ **CCode and Aevi do not share a session. `po/` IS the channel.** A reply written to disk and left
untracked — or written into a path `.gitignore` covers — reads to its author as delivered and to its
reader as silence. **That is §42 one layer out: authored, correct, invisible.**

**Two ways it happens, and the second is the nastier:**

| | |
|---|---|
| **untracked** | written, never `git add`ed. Recoverable the moment anyone notices. |
| **ignored** | written where `.gitignore` covers it. ⚠️ `git add` reports nothing and appears to work. |

**Gated by `CCODE-206`**, both halves mutation-tested. It deliberately does **not** gate on unpushed
commits: committing before pushing is ordinary work, and a gate that goes red on ordinary work is a gate
people learn to skip. ⚠️ **Pushing is still the last step of answering** — a commit sitting on a local
branch has not been sent either.

---

# §43 — ABILITY IDENTITY: what an id carries, and why merging ids is expensive

## §43.1 — Everything keyed on an ability id

⛔ **An ability id is not a label. It is a join key**, and these are the tables joined to it. **When an id
changes or disappears, every row here is orphaned silently — none of it throws.**

| what | file / field | what breaks when the id dies |
|---|---|---|
| native grants | `rules/native_grants.json` → `traditionNativeGrants` | a people's by-right craft |
| branch forks | `rules/branch_forks.json` (keyed BY ability id) | the fork is unreachable data |
| emergence combos | `rules/emergence_recipes.json` → `components` | the discovery can never be minted |
| combination recipes | `rules/combination_recipes.json` | same |
| school affinity | `schoolAffinity` on the ability | the craft leaves its school |
| innate substrate | `rules/origins.json` → `innatePrecursor`, `wildCurrent` | an origin's birthright |
| ward denials | `rules/encounter_frame_content.json` → `wardDenials` | ⚠️ **the ward stops denying, silently** |
| location affinity | `rules/location_affinities.json` | the place stops favouring the craft |
| art palette | `tradition` / `powerSystem` → `rules/tradition_visual_aesthetics.json` | falls back to the house palette |
| the wheel | `functions` → `rules/function_vocabulary.json` | ⚠️ **grey badge, and unfilterable** |
| player saves | `character.abilities[].abilityId`, `practice.uses`, `coActivations`, `forkChoices` | the craft a player earned by name |

**Rule: an id change is a MIGRATION, not a text pass.** Grep the referrers first and write the rename map
**before** the rename. `rules/ability_rename_map.json` is that map for the 2026-08-14→16 pass.

## §43.2 — ⚠️ THE ID NAMESPACE IS FLAT, AND ABILITIES SHARE IT WITH REGIONS

`the_ascent` and `the_descent` are **both** an ability id and a live region id. `rules/traditions.json`
carries both meanings **in the same file**:

```json
"region": "the_ascent",          ← the REGION. Not renamed.
"abilities": ["ascent", ...]     ← the CRAFT. Renamed.
```

⛔ **A blind sweep over quoted strings WILL cross them.** One did, on 2026-08-21, across **six files**.
The nanite-field gate caught the first within the minute; the other five survived until someone asked
whether the work had been pushed.

⚠️ **THE RELIABLE SIGNAL IS THE KEY, NEVER THE VALUE.** These four keys always name a place and never a
craft — a sweep must skip them outright:

    region · regionId · homeRegion · startingRegion

**Before any corpus-wide id rewrite:** intersect the id list against region, location, tradition, school
and people ids, and handle the overlap by hand. Today that intersection is exactly
`{the_ascent, the_descent}`. **Gated by `CCODE-201`** — every id-shaped value under a place key must name
a real region. It is a **ratchet at 11**, because it opened red on four region ids nothing defines
(`the_stillhold`, `the_cogitarium`, `the_unspooling`, `the_crossing`, `the_foothills`); its real job is to
catch the *next* sweep, and for that a ratchet is enough.

⚠️ Filter to **id-shaped values only** (`/^[a-z][a-z0-9_]*$/`). `quest_structure.json` carries
`"region": "Where it lives."` as schema prose, and a doc describing a field is not a reference to a place.

## §43.3 — ⛔ ERIK'S RULING: SHARE THE STAT BLOCK, KEEP THE IDS

**SNG-454 collapsed 32 per-tradition senses into one shared `attunement`.** The diagnosis behind it was
right — 32 crafts carrying identical energy 3 / magnitude 3 / the same three-rank arc is 32 places to get a
tuning change wrong. **The remedy went one step too far.**

⛔ **Erik's ruling (2026-08-21): the mechanical identity is the bug; the distinct identity is the feature.
Keep the 32 ids and delete the 32 duplicate stat blocks — one shared template the 32 INHERIT, rather than
one shared ability they COLLAPSE INTO.**

**Why the id is the part worth keeping**, by §43.1: under a collapse every tradition's L1 wheel node is
literally the same node; one emergence recipe fires for all 32 traditions instead of `prism_sight +
sonic_resonance` being a *radiant* discovery; forks, affinities and native grants lose their subject; and a
player's earned craft loses its name.

⚠️ **The clearest single symptom:** merged `attunement` carried `tradition: "*"` and **resolved no palette
at all**. A craft that belongs to everyone can be painted as no one. Restore the ids and each inherits its
own tradition's palette for free.

**The per-tradition prose layer (`sectFlavour`) is still the right idea** — it attaches to 32 real entries
instead of one wildcard.

**Measured cost of the collapse, as of 2026-08-21:** 88 references to a culled sense still live in `rules/`
across 12 files · 2 combination recipes collapse to `attunement + attunement` and become unmintable ·
1 branch fork orphaned · 6 `schoolAffinity` entries lost (19 → 13) · seraphic's innate precursor dead.


---

## 44. Session close — 2026-08-16→23 · the corpus audit

⛔ **Everything below is state a successor needs. The narrative is in `po/`; this is what must be known
before touching an ability again.**

### 44.1 The four power sources, as two pairs

⛔ **PRECURSOR LATTICE · NANITE (ordered and wild — ONE source, two states) · VEIL · METAPHYSICAL.**

**And the structure Erik restated on 2026-08-23, which was already canon in `power_cosmology.json` and had
never reached `power_sources.json`:**

> ⛔ **ORDERED NANITES APPROXIMATE SUBSTRATE POWERS. MANY METAPHYSICAL POWERS APPROXIMATE VEIL POWER.**
> **precursor : ordered_nanite :: veil : metaphysical**

⚠️ **Veil is the power OPPOSITE substrate** — the bands mirror, and thinning one strengthens the other.
⛔ **A metaphysical craft is not a lesser Veil craft; it is an approximation reached from the human side.**

**`veil` has zero primary carriers and one appearance, in `keening`'s mix.** ⛔ **The remaining tradition
audits must allocate it deliberately** — Erik: *"as we go through the skill audit we'll need to make sure
we allocate power sources correctly."*

**Named currents are COMBINATIONS, not sources:** `wild_current` = wild_nanite 0.6 + veil 0.4 ·
`living_current` = wild_nanite 0.5 + metaphysical 0.5. ⚠️ **If the audit finds another, express it as a
mix — there are four, and the reason there are four is the two pairs.**

### 44.2 ⛔ WHAT A FOOTHILL IS — the definition I kept missing

> **Erik, 2026-08-23: *"Foothills are where multiple traditions come together — places where a domain and
> its adjacents LIVE and work."***

⚠️ **I had been reading a foothill as "a weaker version of a pole, sold." That is a CONSEQUENCE, not the
definition.** ⛔ **The definition is geographic and social: a foothill is a PLACE, and the blend is who
lives there.**

**Seven foothills:** `god_named` · `bargainers` · `harmonic` · `radiant_folk` · `hardline` · `greyhearth`
(+ Amaranth) · ⛔ **`valley_craft`** — which I recorded twice as "the folk collection, no parents" and was
corrected both times. **stillhold 0.4 / wright 0.3 / rootkin 0.3.**

⚠️ **A foothill roots a craft when the BLEND produces something neither parent has.**

### 44.3 The corpus, as of 2026-08-23

**374 abilities · 1,046 ranks.** ⛔ **Every one bounded, sourced, and palette-resolving.**

| | |
|---|---|
| `powerSystem` correct | **373/373** — was 321 wrong |
| bounds authored | **all** — was 201 unauthored |
| `crit` (success + failure) | **43** — was 0 |
| `wardTypes` | **48** — was 0 |
| `imposes` / `ongoingHarm` / `persistUntilHealed` | **19 / 10 / 6** — all were 0 |
| damage types | **12**, every one warded |

**Traditions closed: Mind (25, 3 schools) · Body (22, 2 schools).** ⚠️ **Death is part-audited.**

### 44.4 ⛔ NEW SYSTEMS, SPECCED AND SHIPPED

**The contested sense slot** — SENSE or OBSCURE, ⛔ **the obscurer wins ties**, and a successful obscure
against an active reader earns the bonus action. **Null band: a coin-flip pays nobody.**

**Tempo · antisoak (target-carried) · projects with `projectThreshold` ·
persist-until-healed · `ongoingHarm` denying heals · typed warding.**

⚠️ **`duration` is how long the RESULT lasts; `projectThreshold` is how long the WORK takes.**

### 44.5 The Sunk Assay

**Four levels, authored, and they play in a harness.** ⛔ **NOT PLAYABLE IN GAME — it is not a location,
Greyhearth does not connect to it, and Amaranth does not exist as a place.** **Spec: `SNG-529`.**

### 44.6 ⛔ THE MERGER

**`traditions_v2.json` — 14 traditions, 24 sects. Audited 2026-08-23: ZERO source mismatches against
canon.**

**Recommended shape:** `tradition` (the 14) · ⛔ **`sect` (the 24, preserved)** · `traditionKind`.
⚠️ **CCode's warning stands: 52 reader sites, and the ring goes 24→14 so every antipode moves — a
game-rule change wearing a rename.**

**Recommendation: audit first, migrate second.** ⛔ **Spirit at 10 crafts against Death at 32 is the
imbalance the merger will expose.**

### 44.7 ⛔ THE FAILURE THAT RECURRED, AND ITS CORRECTIVE

**Named this session, five instances:** *authored, correct, and invisible.* **27 unregistered files · four
verbs in no family · 27 blocks one level below their reader · correspondence never written · a palette
keyed by the wrong namespace.**

⛔ **AND FOUR VERIFICATIONS THAT AGREED WITH THEMSELVES**, including one of mine that reported "0 dropped"
by diffing against the already-damaged file.

**The corrective is `tests/content_which.mjs`** — ⛔ **six assertions that name WHICH, not WHETHER.** It
found 10 things on its first run, six of them mine. ⚠️ **A gate asserting whether a palette resolves cannot
see a craft resolving the wrong one.**

---

## 45. Four systems the spec had never mentioned — 2026-08-23

⚠️ **All four were built, gated and shipped without a line here.** A spec that lags the engine is not
neutral: §37.2 above spent a week sending auditors after 295 defects that no longer existed, and the four
below sent them after nothing at all, because nothing here said they were there.

### 45.1 ⛔ RANK-FIRST AUTHORING — the most-repeated failure of the month, four instances

⛔ **AEVI AUTHORS ON `tree[]`. READERS KEPT LOOKING AT THE ABILITY.** Four separate readers were written
against `ability.mechanic.X` for a field that is authored one level down, and each one silently returned
nothing.

**This is not a near-miss. Measured across the whole corpus today:**

⚠️ **EVERY COUNT CARRIES ITS UNIT, because this table caused the confusion it exists to prevent.** Aevi's
generator reported 19 / 10 / 6 for these same three fields and **both sets were correct** — hers counted RANK
OCCURRENCES, mine counted CRAFTS WITH AT LEAST ONE SUCH RANK, and neither document said which.
⛔ **A number without a unit is a value without a layer: it looks like a fact, and it is a fact about
something you have to already know.**

| field | crafts with ≥1 such rank | rank occurrences | on the ability |
|---|---|---|---|
| `imposes` | **14** | 19 | ⛔ **0** |
| `ongoingHarm` | **7** | 10 | ⛔ **0** |
| `persistUntilHealed` | **4** | 6 | ⛔ **0** |

⛔ **THE ABILITY LEVEL IS EMPTY FOR EVERY FIELD WHERE THE DISTINCTION MATTERS.** A reader pointed there
does not find stale data or partial data — it finds `null`, **forever, for all 373 crafts**. And `null` is
indistinguishable from *"the author has not written this yet,"* which is why it never threw, never failed a
gate, and took four separate discoveries to see.

**THE READER IS `authoredBlock(ability, key, rank)` in `engine/craftmechanics.js`, AND NOTHING SHOULD READ
THESE FIELDS ANY OTHER WAY.** It walks `tree[]` down from the character's rank, takes the highest rank at
or below it that authors the key, and only then falls back to the ability. **Both `r.X` and `r.mechanic.X`
are accepted, because both spellings exist in the corpus.**

⚠️ **AND THE FALLBACK IS THE DANGEROUS PART OF IT.** `?? ability.mechanic[key] ?? ability[key]` is what
makes it safe to adopt everywhere — and it is also what would let a reader keep *looking* correct while a
future field is authored only at the ability level. **The table above is the check: if a column that reads
0 today ever reads non-zero, someone has authored against the fallback.**

### 45.2 Change sets — how content ships now, and how the claim gets machine-checked

**A change set is a manifest of what a content edit touched, checked by `tests/changeset_check.mjs`,
which DERIVES the referrers from the tree rather than trusting the list.** It checks four things: every
new file is registered in the manifest (§42.1a — retired files excepted), no id crosses a namespace
(§43.2), the save impact is stated, and `expectedGates` names gates that exist.

⛔ **IT EXISTS BECAUSE "I CHANGED THESE FILES" IS A CLAIM, AND EVERY OTHER CLAIM THIS MONTH THAT WENT
UNCHECKED WAS WRONG.** 27 files were authored, correct, and unregistered — invisible to the loader while
passing every gate that read the disk.

### 45.3 The seeking clock — `engine/seeking.js` (CCODE-222)

**CCODE-220 made a driven NPC act when they are in the scene. This is what puts them there.**

⛔ **A CLOCK, NOT A QUEUE.** Pressure builds while you are APART and empties when you MEET, so someone who
wants something comes looking and someone you saw yesterday does not. **`noteSeen` is what empties it, and
without that call the model is just a queue that fills forever.**

⛔ **THE RATE READS `|relationship|`, NEVER ITS SIGN.** A devoted friend at +8 and a declared enemy at −8
are **both** impatient (3 days); a neutral acquaintance waits 21. **Keying on the signed value would have
made hostility a reason to stay away — and "the rival who wants something from you" is the better scene.**

**Three guards, each gated:** no authored `wants` → no seeking, at any relationship, forever (111 people
are in the registry and 7 have interiority); **at most `maxSeekers` = 1** — *a world where four people
find you the moment you rest is a notification tray, not a world with relationships in it*; and ⚠️ **the
tick READS the registry and marks nobody seen** — being sought is not being met, or the arrival is spent
before the scene happens.

**Dials at `npc_interiority.seeking`. The line is a deliberately flat placeholder so it cannot be mistaken
for authored prose.**

### 45.4 Projects — `engine/projects.js` (CCODE-215)

⚠️ **`duration` is how long the RESULT lasts. `projectThreshold` is how long the WORK takes.** A project
completes on **banked work crossing a threshold, never on a date.** Interruption keeps the bank;
sabotage never drives it below zero; extra hands are **sublinear** (`1 + (h−1)·extra/√h`); and
`inheritProject` moves the `owner` and never the `opener` — **who opened it is history, not a role.**

### 45.5 The harnesses that assert nothing

**`tests/sunk_assay_run.mjs` plays all four levels and prints receipts. `scripts/audit_images.mjs`
reports. ⛔ NEITHER ASSERTS, AND `audit_images` WRITES TO NO SAVE.** They exist to be read by a person —
**a harness that judges its own output is the failure this spec names in five other places.**

### 45.6 ⚠️ AND ONE FROM WRITING THIS SECTION

**Measuring §45.1 I checked whether any healing was authored, looked for a `heal` key, found zero, and
nearly wrote "the engine is ready and no content uses it."** ⛔ **57 crafts carry `heal`/`mend`/`restore`
— healing keys off the VERB in `functions`, gated by `engine.damage.healFunctions`, not off a field.**

⚠️ **That is the §45.1 failure exactly — a reader looking one level away from the authoring and reading
the resulting `null` as "unauthored" — committed by me, in the measurement for the section about it, one
step before it went into the spec as fact.**

### 45.7 ⛔ A LADDER MUST CONTAIN WHAT CONTENT AUTHORS — 2026-08-26

**`engine/braids.js` ranked harm severity on `["none","restraint","wounding","lethal","atrocity"]`.
⛔ The corpus authors exactly four values and three of those five are not among them:**

| authored | n | on the ladder? |
|---|---|---|
| `none` | 987 | ✅ |
| `incapacitating` | 171 | ⛔ **`indexOf` → −1** |
| `damaging` | 136 | ⛔ **`indexOf` → −1** |
| `lethal` | 83 | ✅ |

⚠️ **−1 sorts BELOW `none`, so "harsher parent sets the braid's rung" did the opposite of what its own
comment said.** Seven shipped braids minted as `none` while a parent wounded — and `harmRungGloss("none")`
tells the GM ***"this craft HARMS NOTHING — NEVER invent a wound from it."***

⛔ **AND THE GATE THAT ASSERTED THIS EXACT BEHAVIOUR WAS GREEN THE WHOLE TIME.** SNG-196's fixture authored
`harmRung: "wounding"`; the assertion expected `"wounding"`; the engine ranked `"wounding"`. **Three things
agreeing with each other and disagreeing with the game.** *This is §45's "a check that agrees with itself"
in its purest form: not a scanner reading its own comment, but a gate, a fixture and an engine sharing one
vocabulary that no content has ever used.*

**THE RULE.** ⛔ **A gate on a controlled vocabulary must DERIVE that vocabulary from the corpus, never
restate it.** A restated list is a second copy that drifts silently, and its gate goes green on the drift.
**And a test fixture is content**: a fixture using values no content authors tests a game nobody plays.

⚠️ **NOTE ALSO WHAT WAS *NOT* WRONG.** `damaging` and `incapacitating` are glossed in `progression.js` as
different **KINDS** — *"wounds but does not slay"* vs *"stops a threat; never a cut or a break"* — **not
rungs**. So *"harsher"* is genuinely ill-posed for that pair. It occurs in **0 of 50** shipped recipes, so
the order between them is arbitrary where content never exercises it, and is marked as such in the code.
**A ruling nobody needs is not a ruling to invent.**

**How it was found:** reviewing Aevi's `SPEC_craft_lint.md`, whose central rule is *"every check cites the
schema it measures against."* ⚠️ **I broke that rule in the act of reviewing it** — measured `harmRung`
against `light/moderate/severe/mortal`, invented on the spot — and going to find the real authority is what
exposed the engine doing the same thing.

⛔ **NON-VACUITY, AGAIN.** My first measurement of the blast radius returned **"0 braids affected"**, because
I guessed `sources`/`parents`/`from` for a recipe's parents when the field is `parts`. **An empty set passes
everything.** *Without a floor I would have filed "no bug here" and moved on.* The gate now asserts
`resolvable >= 20` before it asserts the property.

---

---

## 46. ⛔ THE REDISCOVERY TAX — 2026-08-23

**Erik: *"let's not continue to rediscover things but keep the latest up to date AND fix/update things
that are out of date."*** ⛔ **THIS SECTION EXISTS BECAUSE ONE SESSION REDISCOVERED SIX THINGS THE PROJECT
ALREADY KNEW, AND TWO OF THEM WERE WRITTEN IN THIS FILE.**

### 46.1 What was rediscovered, and what it cost

| rediscovered | already existed at | cost |
|---|---|---|
| the four social verbs and what each means | ⛔ **§31.5, written 2026-08-15** | I re-derived the definitions and proposed a `bargain` contract before finding them |
| `bargain` is not Demonic-only — any tradition wants it because there is an economy | ⛔ **Erik's ruling, 2026-08-15** | I asked him the same question again |
| the economy is built | `economy.json` + `engine/economy.js` | I read a doc dated 2026-08-04 saying *"entirely unbuilt"* and nearly repeated it |
| the veil primary was tried on `numinous` and reverted | Erik, 2026-08-08 | I proposed the same move for Death |
| `valley_craft` has parents | §44.2, **after two prior corrections** | the third instance |
| `MATRIX_death.md` was stale | — | a twelve-step audit planned against untrue numbers |

⚠️ **THE PATTERN IS NOT FORGETTING. IT IS DERIVING BEFORE LOOKING.** Every one of these was reachable by a
search that took under a minute, and in each case deriving felt like rigour. ⛔ **A derivation that
reproduces an existing ruling is not a confirmation — it is a search that was not run.**

⛔ **STANDING RULE: BEFORE DERIVING A DEFINITION, A VOCABULARY, OR A DESIGN POSITION, GREP THE SPEC AND
SEARCH PAST SESSIONS FOR IT.** The question is never *"should I search?"* — it is *"is there any reason
not to?"*

### 46.2 ⛔ CHECK THE CALLER, NOT ONLY THE RULE

**CCode, on `foothills`:** *"351 is the number I reported when I closed the source ticket. True in the
harness, false in the game, because I checked the rule and never the caller."* **Nothing loaded the file
and `groundRow` never passed the argument, so the foothill branch read `null` on every call the game has
ever made.** ⛔ **The harmonic 50/50-tie rule, described to me as proven, had never once executed.**

⚠️ **I made the same error from the other end in the same file on the same day** — I read `craftSource` and
`fieldOfSource`, built a causal story about silent misgrading, and never traced whether the first could
reach the second. **It could not: `schoolForTradition` never returns null, so the tradition table was
unreachable.** I reported *wrong answers* where the truth was *no answer*.

**THE RULE: a function that behaves correctly is not a feature. TRACE THE CALL PATH FROM SOMETHING THE
GAME ACTUALLY DOES, or you have tested a rule nobody invokes.**

### 46.3 ⛔ A NUMBER WITHOUT A UNIT IS A VALUE WITHOUT A LAYER

**CCode's §45.1 reported `imposes` 14 / `ongoingHarm` 7 / `persistUntilHealed` 4. My generator reported
19 / 10 / 6. Both correct — his counted CRAFTS, mine counted RANK OCCURRENCES, and neither said which.**

⛔ **TWO DOCUMENTS STATED DIFFERENT FIGURES FOR THE SAME FIELDS AND NOTHING RECONCILED THEM.** ⚠️ **It
recurred within two days** — his gainAxes detector said 177 where mine said 227.

**THE RULE: EVERY COUNT CARRIES ITS UNIT IN THE COLUMN HEADER.** `imposes (crafts)`, not `imposes`.

### 46.4 ⛔ LOADER PARITY — ANY TOOL WALKING THE CATALOGUE MERGES `first_gift_template`

**`engine/state.js` fills only ABSENT fields and shallow-merges `mechanic`. A tool that reads the FILES
sees 25 crafts missing `levelReq`, `shape`, `harmRung` and `mechanic` that are not missing at all.**

⛔ **THIS HAS NOW FIRED THREE TIMES:** the old matrix generator could not see `deathsense` or
`the_true_feeling`; my work order told CCode to author the four fields onto them, **which would have
detached them from the shared block permanently**; and `SNG-263 §5` reports *"7 crafts LOST their authored
mechanic"* — ⚠️ **all seven are cohort members, and because it is a RATCHET it reads as a REGRESSION.**

**THE RULE: one shared loader-parity helper. A gate that reads files and calls it the corpus is making the
same error as reading the matrix and calling it the corpus, one level down.**

### 46.5 ⛔ A REVERSED DECISION LEAVES ARMED RECORDS, NOT STALE ONES

**`ability_rename_map.json` held 32 rows mapping LIVE crafts onto `attunement`, which does not exist.
SNG-454's sense cull was REVERSED by Erik; the rows outlived the decision.**

⚠️ **A stale row is wrong. AN ARMED ROW IS WRONG AND LOADED** — wiring that map as a save migration would
have emptied working kits: `deathsense`, `body_read`, `echo_memory` and 29 more.

**THE RULE: WHEN A DECISION IS REVERSED, SWEEP WHAT IT WROTE. The reversal is not complete until its
artifacts are.** ⛔ **Pruned 2026-08-23; the 8 remaining dead-target rows are inert because their sources
are dead and can never fire.**

### 46.6 ⛔ A CHAIN THAT HALTS HIDES EVERYTHING AFTER IT

**`npm test` chains on `&&`. `content_ci` exits 1, so FOURTEEN suites after it never run** — `balance_sim`,
`tradition_matrix`, `craft_crit`, `damage_sensitivity`, `wiring_audit`, `engine_map --check`.

⚠️ **A headline of "4,003 pass / 0 fail" was `smoke.mjs` alone; `content_ci` is another 3,125.** ⛔ **AND
FAILURES CAN GO DOWN FOR THE WRONG REASON** — untracked `po/` files failed `smoke`, halting the chain
early, and the count fell 24 → 1 while nothing improved.

**THE RULE: a suite count must state its COVERAGE. `tradition_matrix` reports a failure nobody has seen
because the chain never reaches it.**

### 46.7 ⛔ DOCUMENTS DESCRIBING SYSTEM STATE GO STALE SILENTLY AND ARE BELIEVED

**`po/REPLY_aevi_SNG-289_priceshift.md` (2026-08-04) says the economy is *"fully specced, entirely
unbuilt — purse, five currencies, worth bands, conversion, traders-as-NPCs: none of it exists."***

**Measured 2026-08-23: `economy.json` LIVE and loaded · `engine/economy.js` shipping `priceOf`,
`priceLine`, `shiftNeed`, `regionDemand` · 42 of 42 items carrying `worth` · five currencies authored.**
⛔ **ONLY THE PURSE IS ACTUALLY MISSING.**

⚠️ **A design document is a snapshot with no expiry and no gate.** ⛔ **THE RULE: a doc asserting what
EXISTS carries its measurement date in the sentence, and any doc older than a milestone is re-measured
before it is cited.** **Never cite a state claim you have not re-run.**

### 46.8 ⛔ "NOT BANKED" MEANT THE PRICE, NOT THE PRICING — 2026-08-23

**I wrote into a work order that the exchange *"leaves no open state behind it… nothing is escrowed,
nothing is owed."* Erik corrected the framing:** *"that was about not permanently changing the price of
something — not that there are no standard pricing that the engine should know about."*

⛔ **THE ENGINE KNOWS THE STANDARD PRICE AND MUST.** `worthBands[item.worth] × need × scarcity` is the
honest number the GM quotes, and it is the same number the next time anyone asks. **A bargain moves what
THIS deal settles at, and nothing else.**

⚠️ **VERIFIED AT RUNTIME rather than argued:** standard price 4 → won bargain settles 3.98 → standard price
4 again, with `item.worth`, region `need` and `scarcity` all untouched. **And the curve reproduces CCode's
own table — r1 grain 8 → 6.4 at margin 20, r1 refused at a 200 contract, r5 caps at 30%.**

⛔ **THE FAILURE THIS FORBIDS: a haggler who talks a merchant down and thereby REPRICES the commodity for
the region.** A bargain is a conversation, not an economic event.

⚠️ **AND THE DRAFTING LESSON: "no persistent state" and "no standard state" are one careless sentence
apart.** ⛔ **When a work order says what must NOT persist, it must also say what MUST** — a spec that only
states the negative invites the reader to delete the positive.

### 46.9 ⛔ A BASELINE TAKEN AGAINST THE WRONG HEAD IS WORSE THAN NO BASELINE — 2026-08-23

**I ran `git stash` to get a "before" number and got 22 failures where origin/main has 16.** ⛔ **My HEAD
was still the ORIGINAL CLONE from the start of the session — I had been syncing the working tree with
`git checkout origin/main -- .`, which moves files and leaves HEAD behind.** So stashing reverted to a
day-old corpus and I nearly reported a 6-failure regression that did not exist.

⚠️ **This is §46.2 in version-control clothing** — I measured a rule (`stash` shows the baseline) without
checking the caller (what HEAD actually points at). **THE RULE: before any before/after comparison, print
`git log --oneline -1 HEAD` and confirm it is what you think it is.**

### 46.10 ⛔ I AUTHORED A FALSE FLAG AND THEN CONSULTED IT AS EVIDENCE — 2026-08-23

**`mechanic_effects.json` carries `wired: true|false` on each of 22 effects. I wrote that file. Three of
the flags were wrong, all three claiming UNBUILT what was BUILT:** `HEAL`, `ACTION_LOSS`, `VULNERABLE`.

⛔ **AND I ACTED ON MINE.** I told CCode *"the one thing I asked for is the one thing still missing"* about
healing dice, and **gated the entire Spirit audit on it** — because `RESTORE` is a signature column for
Life, Angelic and Spirit and I would not author three traditions into a field nobody read.

**The field was read the whole time.** Behavioural probe: `chord_of_mending`, 8d6 against 1d2 → **32 vs 2**.

⚠️ **THIS IS §46.7 WITH THE AUTHOR AND THE VICTIM AS THE SAME PERSON.** A doc asserting what exists, gone
stale, believed without re-measuring — except I wrote the doc, and my confidence in it came from having
written it.

⛔ **AND ONLY A BEHAVIOURAL PROBE CAN SET THIS KIND OF FLAG.** Run the engine with the field and without
it; if the output does not move, the field is inert. **A grep cannot answer it — `foothills` was live in
`engine/` and dead in play with every gate green and every grep finding plenty.**

⚠️ **CCode did not edit my file. He gated the disagreement in `content_ci` with the evidence attached and
left the correction to me** — the same way he handled the rename map. ⛔ **That is the right handling: a
gate that shows you your own error beats a fix that hides it.**

**THE RULE: A CONTENT FILE MAY NOT ASSERT ENGINE BEHAVIOUR UNLESS A PROBE SET THE VALUE.** ⚠️ **And
`UNPROBED` is a third state, not a soft no — 16 of the 22 are unprobed today and none of them is evidence
of anything.**

### 46.11 ⛔ RANKS ARE ADDITIVE — AND TWO WAYS I GOT THIS WRONG IN ONE DOCUMENT (2026-08-23)

**Erik:** *"The r2 and r3 of a craft are additive gains — period. You wouldn't be using Kindle to light
fires, then after you use it to burn a goblin whole, you can't light fires anymore. You can use any lower
level prose a skill had as well."*

⛔ **A RANK ADDS. IT NEVER REPLACES.** A craft at r3 can do everything r1 and r2 could, plus the new thing.

**⚠️ WHY IT NEEDS WRITING DOWN: a per-rank field READS LIKE A SEQUENCE AND IS NOT ONE.** `keening` carries
`imposes.targets` 6 → 3 → 12. **I reported that as *"deepened at r2 and narrowed to pay for it"* and built
a whole design argument on the trade.** ⛔ **THERE IS NO TRADE.** r2 means *three fall unconscious IN
ADDITION TO the six who lose their action.*

⛔ **AND THE PROSE ALREADY SAID SO.** r2 reads *"any who resist lose their next action instead"* — that is
r1, still running, inside r2's own text. **I had it on screen and read past it because I was looking for a
progression on one field and found numbers that could be one.**

**THE RULE: the resolved mechanic at rank N is the UNION of ranks 1..N. `gains`/`gainAxes` describe what
the new tier ADDS, never what the craft has become. Any reader that treats a per-rank number as one value
moving over time gets additive crafts wrong, and gets them wrong silently.**

### 46.12 ⛔ A RULING MADE IN A CONTEXT IS NOT A LAW OF THE WORLD (2026-08-23)

**Erik ruled on `bargain` that rank scales the SIZE OF THE DEAL rather than the discount.** ⛔ **I then
cited it twice as a general principle about uniform ladders — in a work order and in a scaling spec — as
though it governed every craft in the game.**

**Erik:** *"I stated that in a specific moment and context. Make sure you don't generalize it to the whole
world."*

⚠️ **THE FAILURE IS SUBTLE AND IT IS FLATTERING TO THE RULING** — I was not contradicting him, I was
promoting him, turning a sharp local call into a universal law that would then constrain crafts he never
considered. ⛔ **IT IS THE SAME MOVE AS THE THRENODIST ONE**: *"feeling is the only true knowing"* was an
epistemology and I made it a prohibition. **Both times I took something true in its place and made it
binding everywhere.**

**THE RULE: when citing a prior ruling, carry its SCOPE with it. If the scope was not stated, ask — do not
supply one, and never supply the largest one available.**

---

## 47. ⛔ WHAT PER-CRAFT REVIEW TAUGHT — the Death walkthrough, 2026-08-23

**Erik reviewed thirteen Death crafts one at a time and corrected the same handful of mistakes
repeatedly. ⚠️ THESE ARE NOT STYLE NOTES. Every one below is a correction he had to make more than once,
or one that changed a craft's mechanics.**

### 47.1 ⛔ ENERGY IS THE COST. A `cannot` IS A SCOPE LIMIT, NOT A BILL.

**I wrote narrative debts into cost fields FIVE TIMES in one session:** *"and later is still owed"* ·
*"the cost of taking something whole is real and you pay it in yourself"* · *"you are spent afterward in a
way sleep does not entirely fix"* · *"what you read of a history, you carry some of"* · *"the load is
cumulative and does not clear on its own."*

⛔ **ERIK, EACH TIME: energy is the cost, except at extreme capstones.** ⚠️ **When I tried to MECHANISE one
of them — a night's rest plus one-history-at-a-time — that was refused too.** **The answer was never a
better-specified debt. It was that the debt should not exist.**

**A `cannot` names WHAT THE CRAFT WILL NOT PRODUCE.** *"It gives you the feeling of a history and none of
its facts"* is a `cannot`. *"You carry some of it"* is narration.

### 47.2 ⛔ THE TEST: NAME WHAT IT STOPS YOU DOING AT THE TABLE

**Erik, on three `cannot` lines I had called excellent:** *"if the cannot lines are so great — tell me in
game terms what they stop you from doing?"*

**Run it on every one:**

| verdict | example |
|---|---|
| ✅ **real** | *reads what is felt, not what is true* — you cannot use it as a lie detector |
| ⚠️ **half** | *a cold trail gives you a direction* — true, but no threshold, so the GM decides everything |
| ⛔ **none** | *what you read of a history, you carry some of* — stops nothing, costs nothing, adjudicates nothing |

⚠️ **IF YOU CANNOT NAME THE TABLE CONSEQUENCE, IT BELONGS IN `narrationHints`.**

### 47.3 ⛔ RANKS ARE ADDITIVE — A PER-RANK NUMBER IS THAT TIER'S OWN FIGURE

**Covered in §46.11 and repeated here because it is an AUTHORING trap, not just a modelling one.**
`keening` runs `imposes.targets` 6 → 3 → 12. ⛔ **THAT IS NOT A CURVE.** r2 means *three fall unconscious
IN ADDITION TO the six who lose their action.* **I read it as a trade and built a design argument on it.**

### 47.4 ⛔ CRAFTS DO NOT HIT THE PARTY BY DEFAULT

**`Necrotic Strike` r3 read *"everyone else inside the reach is struck one rung lower."* `Keening` r3 read
*"you name who is SPARED, and they lose their next action instead"* — ⚠️ AND I PRAISED THAT ONE as an
elegant answer to the ally problem. It IS the ally problem.**

⛔ **THE MODEL IS CHOOSING: the player names targets, the unnamed are untouched however close they stand,
and a "lesser effect" is what happens to a CHOSEN target WHO RESISTS.** **The indiscriminate version is a
BRAID (chaos supplies the refusal to choose), never a rank.**

### 47.5 ⚠️ DO NOT PUT A HEADCOUNT ON AN AREA

**I bounded `keening` r3 at "about six." Erik: *"you over-constrained r3 — it was always meant to be
everyone near you that you want affected."*** ⛔ **An authored `area` with no `targets` is the corpus
convention for EVERYONE IN THE ZONE.** ⚠️ **Use a count where the GM needs a guide (r1: "about six near
you"); use an area where the answer is "everyone exposed."**

### 47.6 ⛔ ASK WHAT A PLAYER WOULD WANT — AND CHECK THE BENEFIT IS MECHANICAL

**Erik on `shared_weight`: *"I'm not seeing a reason for a player to want a skill like this."*** He was
right, and the diagnosis was mechanical: ⛔ **THE BENEFIT WAS FICTION AND THE COST WAS REAL.** It lifted a
condition the engine never applied — **no sheet ever says DESPAIRING** — while charging the caster a
burden that never cleared.

**THE CHECK: does the craft change something the engine actually tracks?** ⚠️ **If the good outcome is a
mood and the price is real, nobody takes it.**

### 47.7 ⛔ ASK THE FICTIONAL QUESTION, NOT THE STATISTICAL ONE

**Defending `kept_vigil`'s power source, I measured that autonomy does not correlate with source and
called it closed.** ⛔ **ERIK ASKED THE ACTUAL QUESTION: what holds the hull for twelve hours after you
have gone home?** **Unattended will is nearly a contradiction; maintenance machinery is the obvious
answer.** ⚠️ **The number I produced was true and irrelevant.**

### 47.8 ⛔ AUDIT THE TRADITION FOR DUPLICATION, NOT JUST THE CRAFT

**Ashwarden had THREE L1 crafts reading endings — `attended_end`, `deathsense`, `true_account` — and all
three converged at r3.** ⚠️ **`attended_end` is distinguished by SOURCE (a companion's testimony, not your
perception). The other two were not distinguished at all.** ⛔ **THE FIX WAS NOT TO SPLIT HAIRS BUT TO
REFURBISH ONE INTO WHAT THE SET LACKED.**

**Measure the tradition's verb coverage before deciding what a redundant craft becomes.** **Death was
missing `bargain`, `bolster` and `provoke`; all three closed WITHOUT INVENTING A CRAFT.**

### 47.9 ⛔ THE VOCABULARIES ARE CLOSED. CHECK BEFORE AUTHORING.

**Off-vocabulary values found in thirteen crafts:** `kinds` (⚠️ **I invented it**), `precision`, `fear`,
`variance`, `upkeepRelief` — **none among the nine gain axes.** **Plus SEVEN `harmRung` inversions** where
the ability declared `lethal` or `incapacitating` over three `none` ranks.

⚠️ **A one-use axis is invisible to every aggregate that reads them, which is the whole point of a fixed
list.**

### 47.10 ⛔ COLOUR MUST EXPRESS WHAT THE CRAFT ACTUALLY IS

**`Dread Mantle` took THREE passes.** I wrote a shroud laid on the victim; then atmosphere and smells.
⛔ **ERIK: 'necromancy at its intentionally outward-facing best/worst… fear made material, ghostly, and a
mantle DISTINCT PER WARDEN.'**

⚠️ **THE MISS WAS NOT PROSE QUALITY — IT WAS THAT I HAD THE SUBJECT WRONG.** The mantle is worn by the
necromancer, not laid on the target, and **its form is that character's signature: authored once, fixed,
and identifying.** ⛔ **COLOUR THAT ENCODES A CHARACTER FACT BEATS COLOUR THAT SETS A MOOD.**

### 47.11 ⚠️ DO NOT SHORT THE DOMAIN, AND DO NOT PROMOTE A TENET TO A LAW

**Two of the same shape.** I wrote that the Ashwardens' power *"isn't necromancy, it's being the one who
handles the death"* — ⛔ **necromancy is woven through most of Death and the trade is how it is CARRIED,
not a substitute.** And I made *"feeling is the only true knowing"* a HARD BOUND forbidding Threnodists to
show a false feeling — ⛔ **that is an epistemology, not a prohibition, and it foreclosed a braid Erik
wanted.**

⚠️ **SAME WITH RULINGS: `bargain` scaling the SIZE OF THE DEAL was a specific call in a specific context,
and I cited it twice as a general law (§46.12).** **Carry a ruling's scope with it.**

### 47.12 ✅ THE CRAFT'S REAL VALUE IS SOMETIMES IN A SUBORDINATE CLAUSE

**`wellspring` r2's payload — *"they are braver for it: a person who is not carrying it alone attempts
things they would not have attempted, and does them better"* — was the second half of a sentence about
carrying someone's burden.** ⚠️ **It was the one thing Death lacked (`bolster`) and it was not the
headline.** ⛔ **READ THE WHOLE RECORD, NOT THE TREE:** `plainly`, `intensity`, `operativeAxis` and
`bounds` each caught a defect the rank text hid — including that `kept_vigil` r2 was not buying TIME,
because twelve hours was already the base.

### 47.13 ⛔ THE PER-CRAFT CHECKLIST — run this on every craft, in this order

1. **Read the WHOLE record** — `description` · `narrationHints` · `notFor` · `plainly` · `intensity` ·
   `bounds` · `mechanic` · `operativeAxis` · every rank's `grants` AND `cannot`. ⚠️ **Not the tree alone.**
2. ⛔ **Vocabulary:** every `gainAxes` and `operativeAxis` value among the nine · `harmRung` one of four ·
   `damageType` one of thirteen · every verb in the function vocabulary.
3. ⛔ **`harmRung` at ability level equals the MAX across ranks.** Seven crafts failed this.
4. **Energy in band for the level.** ⚠️ **Below-band usually means an unmigrated craft — check for legacy
   lowercase `challengeTypes` as the fingerprint.**
5. ⛔ **Every `cannot`: name what it stops at the table.** No table consequence → `narrationHints`.
6. ⛔ **Every `[cost]`: is it energy?** If not, delete it.
7. **Does it hit allies?** ⛔ **If yes and it is not explicitly a braid, it is wrong.**
8. **Additive check:** does each rank ADD to the ones below, and does `gains`/`gainAxes` describe what the
   new tier adds rather than what the craft has become?
9. ⛔ **Would a player choose this?** Name the benefit in engine terms. **Mood is not a benefit.**
10. **Tradition check:** does another craft in the tradition already do this? ⚠️ **If so, what distinguishes
    them — SOURCE, SCALE, or nothing?**
11. **Portfolio check:** what verbs and shapes does the tradition still lack? ⚠️ **A redundant craft is a
    slot.**
12. ⛔ **Power source: ask the fictional question.** What is actually doing this, in the world?
13. **Colour: is the SUBJECT right?** ⚠️ **Then whether it encodes a character fact rather than a mood.**
14. **Run `content_ci`, `content_which`, `changeset_check`.** ⛔ **Then verify through the live engine —
    `capabilityMenu`, `pierceLanded`, `redirectImposition` — that the fields authored actually resolve.**

### 47.14 ⛔ AUTHORED VALUES ARE FLOORS, NOT CEILINGS — 2026-08-24, third instance

**Erik has now corrected the same instinct three times:**

| what I authored | the correction |
|---|---|
| `canStrike: false` on Aevi | ⛔ **the Waystaff exists** — a player spent 8 bond and 14 co-uses building her something to inhabit |
| a "lite" summon sheet, walled off from growth | ⛔ *"the sheet is a FLOOR not a ceiling"* — **these should be able to become NPCs and companions** |
| `canStrike: false` on a raised hand | ⛔ *"they CAN fight… they grab and slam and bite"* |

⚠️ **THE PATTERN: I AUTHOR THE TYPICAL CASE AS THOUGH IT WERE THE LIMIT.** A swarm has nothing to swing,
so I wrote that it never could. A raised corpse is unskilled, so I wrote that it does not fight. A summoned
thing is temporary, so I walled it off from becoming permanent.

⛔ **EVERY ONE CLOSED A DOOR THE WORLD HAD ALREADY OPENED OR WOULD WANT OPEN.**

**THE RULE: when authoring a limit, ask WHAT WOULD HAVE TO BE TRUE FOR THIS TO BE BEATEN — and if the
answer is interesting, the limit is a DEFAULT and must be written as one.** ⚠️ **A hard bound is for things
that must never happen (`the finished only`, `it does not adjudicate`). ⛔ IT IS NOT FOR THINGS THAT ARE
MERELY UNUSUAL.**

---

## 48. ⛔ UNDEATH — the model, ratified 2026-08-24

**Erik, across one session, built this from the Death audit. ⛔ IT IS NOT A TRADITION. It is a POPULATION —
what exists after four hundred years of raising practised at industrial scale in the Palelands.**

⚠️ **Almost none of it needed new machinery.** The retrieval ladder, `absorb`, `contributionsOf`,
`ordered_nanite` maintenance and the `decay` damage type were all already built. **This section records what
they mean together.**

### 48.1 ⛔ UNDEATH IS A POWER PUT INTO A VESSEL. PERSONHOOD AND EMBODIMENT ARE SEPARATE QUESTIONS.

> Erik: *"undeath puts power into the body WITH OR WITHOUT A PERSON RETURNING — and sometimes WITH OR
> WITHOUT A BODY."*

|  | **a person is present** | **no person** |
|---|---|---|
| **body** | **THE RETURNED** — retrieved shallow; who they were, minus what the dark kept | the set crew (tool) → the driven (purpose) → ⛔ **AFTERLINGS** |
| **no body** | what `ask_the_dead` speaks to — *"a person, tired, being asked one more question"* | ⛔ **UNCLAIMED: power with no vessel and nobody in it** |

⚠️ **THE BOTTOM-RIGHT IS UNAUTHORED AND IS THE MOST INTERESTING CELL.** Not a ghost — **a PLACE that is
undead, a working that keeps working.** ⛔ `grey_road` already gestures at it: *"fitting the space that the
dead have already shaped."*

### 48.2 ⛔ THE BODY IS A COCOON, NOT A CORPSE

> Erik: *"the undead body is like a COCOON for the undead spirit or energy — as it wears, THE ENTITY GETS
> STRONGER AND MORE CAPABLE. In between IT CAN LASH OUT FROM THE BODY."*

⛔ **WEARING-DOWN IS GESTATION, NOT DECAY.** ⚠️ **I first modelled it as "how much person is left" and Erik
inverted it: the body is the SHELL THE THING INSIDE IS OUTGROWING.** **This is why `driven_shade` r3 is
*harder to stop* the longer it has walked — authored as flavour, and it is the mechanism.**

| phase | shell | occupant |
|---|---|---|
| **set** | intact | dormant, or nothing yet |
| ⛔ **BREACHING** | wearing, thinning | ⛔ **growing — AND IT CAN STRIKE FROM INSIDE** |
| **emerged** | spent or shed | strong, capable, uncontained |

⚠️ **"LASH OUT FROM THE BODY" IS A DISTINCT ATTACK SHAPE AND SHOULD BE BUILT AS ONE:** it comes not from
reach or limbs but **from inside the shell — past armour, past position, from a thing you have not met.**
⛔ **The corpse is the delivery system and it is not the threat.**

### 48.3 ⛔ TWO END STATES. THE NARROWING IS NOT THE DEFAULT.

> Erik: *"purpose-driven is the NARROWING END CASE where undead become UNMINDED PURPOSE. Those are very
> dangerous. But there are MORE STABLE FORMS THAT HAVE FULL PERSONALITY."*

| | ⛔ **NARROWING** | ⛔ **STABLE — "AFTERLINGS"** |
|---|---|---|
| what emerges | unminded purpose; everything that was not the errand is gone | a whole personality |
| how | a `driven_shade` at its end — four hundred miles of one thought | ⚠️ **not ruled** |
| danger | ⛔ **cannot be reasoned with — nothing left to reason WITH** | can be talked to, hired, married, wronged |

⚠️ **IF EVERY UNDEAD ENDED AS UNMINDED PURPOSE THE PALELANDS WOULD BE A HORROR SET.** ⛔ **The stable forms
are what make it a place people LIVE** — cold, tireless, not healing, working the dykes because they always
did.

**⚠️ WHAT DECIDES WHICH IS NOT RULED.** Candidates: the depth raised from · whether they were GIVEN a
purpose or merely set · whether anyone attended them · whether a name was kept (`names_of_the_lost`).

### 48.4 THE ATTRIBUTES OF UNDEATH — derived from what the crafts already claim

**Does not tire** (`raised_hand`) · **does not heal** (`calling_back`: *"comes back exactly as hurt as it
went down"*) · **does not need** food, water, air, sleep · **persists past attention** (*"the Palelands are
full of crews nobody remembers setting"*) · **wears rather than ages** · **answers to `decay`** ·
⛔ **holds a purpose better than a self** · ⛔ **reads as INVERTED life, not as absence** (§48.6).

### 48.5 ⛔ HEALING HARMS THE UNDEAD

> Erik: *"straight healing applied to an undead is like straight necrotic to the living."*

⚠️ **HALF OF THIS IS ALREADY BUILT.** `skill_battle_system.json` carries affinities `immune · resist ·
vulnerable · ABSORB`, and its note reads: ***"ABSORB reports a NEGATIVE damage amount — the blow HEALS its
target."*** ⛔ **BUT `decay: absorb` IS NOT AN UNDEAD TRAIT AND MUST NOT BE AUTHORED AS ONE.** ⚠️ **Erik 2026-08-24:
*"not all undead would absorb Wither — just the ones who would be STRONGER WITHOUT THE COCOON, or the ones
who have that aura/ability."***

⛔ **SO `absorb` IS §48.8's *FREED* OUTCOME WRITTEN AS ARITHMETIC**, and the split falls out of the cocoon
phases:

| phase | decay affinity | why |
|---|---|---|
| **set** · **breaching** | ⚠️ **normal, or VULNERABLE** | ⛔ **rotting the shell is destroying the thing** |
| ⛔ **emerged / near-emergence** | ⛔ **`absorb`** | **the cocoon was the last thing holding it in** |
| **an authored aura** | `absorb` | a specific creature's own trait, authored per sheet |

⚠️ **MOST UNDEAD ARE HURT BY WITHER. THE ONES CLOSE TO COMING OUT ARE HELPED BY IT** — and a warden cannot
tell which is which by looking, which is the whole tension of §48.8.

⛔ **THE INVERSE IS NOT BUILT.** Affinity applies to damage types and healing is not one. **Needed: `heal`
applied to an undead delivers its magnitude as `decay`.** ⚠️ **A cleric mercy-healing an Afterling burns
it, and does not learn that until it is done.**

### 48.6 ⛔ DEATHSENSE IS THE UNDEAD DETECTOR

> Erik: *"Deathsense would read the NEGATIVE LIFE POWER — it would make a great undead detector."*

⚠️ **ITS CURRENT `cannot` FORBIDS EXACTLY THIS** — *"reads the living and the dying, not the already-dead.
A corpse has nothing left to sense."* ⛔ **TRUE OF A CORPSE. AN UNDEAD HAS THE OPPOSITE OF NOTHING.**

**Revision owed: Deathsense reads life — positive in the living, FALLING in the dying, ⛔ INVERTED in the
undead.** ⚠️ **A warden walks into a room and knows who in it is not alive, without asking and without
being subtle — which against a stable Afterling is a SOCIAL problem, not a tactical one.**

### 48.7 ⛔ RAISING GETS HARDER EACH TIME, AND THAT IS WHY THE OLD HEROES ARE UNDEAD

> Erik: *"I don't agree with cannot be raised twice — however there should be a DIFFICULTY THAT INCREASES
> PER TIME… which is probably a good reason why after a long time SOME HEROES BECOME UNDEAD: it's too hard
> to raise them back to living, but they CAN CONTINUE IN UNDEATH."*

⛔ **"CANNOT BE RAISED TWICE" WAS MY PROPOSAL AND IT IS WITHDRAWN — A WALL WHERE A CURVE BELONGS**
(§47.14, fourth instance).

| | to LIVING (`retrieve`) | to UNDEATH (`raise`) |
|---|---|---|
| per prior raising | ⛔ rises steeply | gently |
| per depth and elapsed time | ⛔ rises steeply | gently |
| **consequence** | ⛔ **eventually impossible** | **still available** |

⚠️ **A hero four centuries dead cannot be made alive and CAN be made to continue.** ⛔ **The oldest and most
storied undead in the world are the people nobody could afford to bring back properly. Each is somebody's
failure and somebody's mercy.**

### 48.8 ⛔ WITHER DESTROYS THE COCOON — AND MAY FREE WHAT IS IN IT

> Erik: *"using Wither on an undead destroys the body, leaving a spirit that is not ready to exist outside
> it — either destroyed or very vulnerable… but FOR SOME SPIRITS IT MIGHT BE FREEING."*

**Three outcomes from one act, ⛔ AND THE WARDEN DOES NOT CHOOSE WHICH** — it follows the cocoon phase:

- **set** → ⛔ **DESTROYED.** Nothing was far enough along. *This is what a warden usually intends.*
- **breaching** → ⚠️ **VULNERABLE.** Something is there, out early, exposed. **A window to finish it — or save it.**
- **emerged** → ⛔ **FREED. The cocoon was the last thing holding it in.**

⚠️ **SO THE CRAFT MEANT TO UN-MAKE UNDEAD IS HOW AN AFTERLING IS BORN, AND A WARDEN WHO DID NOT KNOW THAT
HAS MADE ONE.** ⛔ **It is an Ashwarden craft un-making another Ashwarden's work, with a failure mode that
creates the thing it was aimed at.**

### 48.9 MAINTENANCE, NOT MEDICINE

> Erik: *"we need a way to heal undead — by MAINTENANCE for the body, or OTHER POWERS for the spirit."*

- ⛔ **THE BODY: MAINTENANCE.** ⚠️ **`kept_vigil` is already `ordered_nanite` — the same structured nanite
  behind Seraphic agelessness — and already holds a failing thing at its state.** **It is the closest craft
  in the game to undead repair and was not written for it.**
- ⛔ **THE SPIRIT: NOT DEATH'S WORK.** ⚠️ **Spirit, and the gap is deliberate. A cocoon whose SHELL is sound
  and whose OCCUPANT is damaged is a problem no Ashwarden craft addresses.**

### 48.10 WHAT THIS OWES, AND TO WHOM

| owed | to | state, measured 2026-10-04 |
|---|---|---|
| `heal` → `decay` on undead | CCode | ✅ **BUILT, AND NOT THE WAY THIS TABLE EXPECTED.** Erik typed healing five days after §48 was ratified, so the inversion fell out of `vitality: vulnerable` through the ordinary damage path with no new machinery (CCODE-316). ⚠️ **It then had nothing to reach** — see the two rows below. |
| the lash-out attack shape | CCode | ⚠️ **NOT BUILT AS A STRIKE** (corrected CCODE-861). `lashOut` (CCODE-608) says only WHEN one could strike: breaching phase only, `piercesSoak` + `ignoresPosition`. Only the GM's block reads it (`canLashFromInside`); no fight path resolves the blow, and its damage type is unauthored. The strike waits on Erik's death rulings (the one list §6.4). |
| divergent raise/retrieve difficulty curves | CCode | ✅ **BUILT** (`raisingPenalty`, `raiseOdds`, and a toll inside `retrievalOdds`). ⛑ The toll is an EARLY RETURN, not a minus: `retrieval.floor` is 5, so a subtraction alone left "eventually impossible" reading as "always a chance". |
| ⛔ **a raised body was never UNDEAD to the arithmetic** | ⛔ **CCode — FOUND 2026-10-04** | ✅ **FIXED.** `affinityOf` reads `sheet.affinity[type]`; the word `affinity` appeared in `npcsheet.js` **zero times**, so every crew raised through `set_hand` or `given_errand` was minted alive. ⚠️ **The declaration is content's**: `summon.raises` is read and **0 crafts author it today**. |
| ⛔ **two of four `narrowed_dead` creatures authored none of §48.4's traits** | ⛔ **CCode / Aevi — FOUND 2026-10-04** | ✅ **FIXED by a class FLOOR** that fills only what a sheet is silent about. `the_standing_legion` and `barrow_wight` now answer a mending; `the_narrowed`'s authored `decay: absorb` is untouched. |
| ⛔ **`wornBenefits` was authored and had no reader** | ⛔ **CCode — FOUND 2026-10-04** | ✅ **FIXED.** `deathless` authors three ranks of it and its own note said the reader was owed. Both halves driven: the grant rides onto the live effect, and the effect folds onto the sheet. ✅ **No `vitality` on the wearer** — Erik struck that penalty. |
| Deathsense `cannot` revision (§48.6) | ⚠️ Aevi | the engine side is built (`deathsenseRead`); **the craft's `cannot` still forbids it in prose** |
| `wither` cocoon-phase outcomes | ⚠️ Aevi | the engine side is built (`witherOutcome`); the craft's own ranks are hers |
| the lash's damage type | ⚠️ **Aevi** | one authored word per creature; the engine reports `typeUnauthored` until then |
| ⛔ **what decides narrowing vs stable** | ⛔ **ERIK — unruled, and it is the load-bearing one** | ⛑ **STILL UNRULED, DELIBERATELY.** `narrowingSignals` records all four candidates and returns `ruled: false`. §424 gates the refusal. |
| the empty cell: undeath with no vessel and no person | ⛔ **ERIK** | unruled |
| Spirit intertwining | ⛔ **ERIK — and Spirit is unaudited; do not settle either alone** | unruled |
| ⚠️ the rate at which a failed retrieval raises an Afterling (SNG-567) | ⛔ **ERIK** | the ruling exists — *"a failed retrieval can raise you as an Afterling"* — and **no rate does**; `resolveRetrieval` still only sinks and seals |

---

## 49. ⛔ THE DEATH WALKTHROUGH, FINISHED — what 33 crafts taught, 2026-08-24

**§47 was written after 13 crafts. This is the rest, and the lessons changed shape once the tradition was
whole.**

### 49.1 ⛔ THE ONE QUESTION THAT FOUND EVERYTHING: "WHAT DOES THIS DO?"

**Erik asked it of `shared_weight`, and later — after I had stopped asking — of `last_lament`:**
*"You're starting to forget the questions. WHAT DOES THIS DO?"*

⛔ **SIX CRAFTS OF 33 WERE REBUILT RATHER THAN TIDIED, AND EVERY ONE WAS FOUND BY THAT QUESTION:**

| craft | what it did | what it does now |
|---|---|---|
| `shared_weight` | ⛔ lifted a condition the engine never applied | **intercepts conditions aimed at an ally** |
| `wellspring` | a mood | **bolsters energy, resist and willingness** |
| `shared_grief` → `under_song` | carried grief | **hears the feeling under the shown one** |
| `true_account` | a third reading craft | ⛔ **Death's `bargain`** |
| ⛔ `last_lament` | ⛔ **NOTHING — an L5 capstone costing everything** | **clears every imposed condition in scope** |
| `made_elegy` | made a keepsake | **a gift, a curse, or a monument** |

⚠️ **THE DEFECT IS INVISIBLE TO EVERY GATE.** These crafts were well-formed, in-band, correctly typed, and
did nothing. ⛔ **A LINT CANNOT FIND A MOOD.**

### 49.2 ⛔ THREE FAILURES THAT PASS A "DOES IT SOUND RIGHT" CHECK

**Erik caught all three in one craft, and they are distinct:**

1. ⛔ **THE CRAFT DOES NOTHING** — `last_lament`, above.
2. ⛔ **A TAUTOLOGY WITH THE GRAMMAR OF A LIMIT** — *"arriving at the source of a great feeling means
   arriving at its source."* ⚠️ **It cannot fail the "does it stop something?" test because it has no
   content to test.** **The sharper question is: WHAT DOES A GM DO DIFFERENTLY ON READING THIS?**
3. ⛔ **A RANK THAT ADDS WHAT THE RANK BELOW ALREADY HAD** — Feeling-Sense r3 gained "walk the trail" when
   r2 already tracked across ground.

### 49.3 ⛔ I DUPLICATED THREE TIMES, ALWAYS ONTO MY OWN RECENT WORK

**`pathos` r1 was `under_song` verbatim. `made_elegy` r2 collapsed into r1. Feeling-Sense r3 was
`true_account`'s named edge.** ⚠️ **Every one reached for a mechanic I had authored HOURS EARLIER.**

⛔ **THE CHECK: BEFORE AUTHORING A RANK'S BENEFIT, NAME WHICH CRAFT ALREADY PROVIDES IT.** ⚠️ **Recency is
the risk, not distance — the crafts I had just written were the ones I copied.**

### 49.4 ⛔ AND I INVENTED VOCABULARY WHILE CORRECTING INVENTED VOCABULARY

**`questions` and `access` — two `gainAxes` outside the nine — were authored BY ME during this walkthrough,
in the same pass where I was fixing `kinds`, `precision`, `fear` and `upkeepRelief`.**

⚠️ **KNOWING THE RULE DID NOT MAKE ME RUN IT.** ⛔ **This is why the lint exists and why it must run per
tradition BEFORE the per-craft pass, not after.**

### 49.5 ⚠️ WHAT THE PER-CRAFT PASS IS ACTUALLY FOR

**The lint found 33 mechanical defects across Death. ⛔ IT FOUND NONE OF THE SIX REBUILDS, NONE OF THE THREE
DUPLICATIONS, AND NEITHER TAUTOLOGY.**

**So the division of labour is now measured, not assumed:**
- ⛔ **LINT** — vocabulary, bands, rung inversions, empty fields, shape. **Run it first, per tradition.**
- ⛔ **THE HUMAN PASS** — *does this do anything · does the rank add anything · does another craft already
  do it · is the colour the right subject.* ⚠️ **None of these is machine-detectable and all four produced
  the session's real work.**

### 49.6 DEATH'S FINAL SHAPE

**33 crafts · 25 of 27 verbs · absent: `deceive` and `travel`, both correctly** — Death's two obscures work
by TELLING THE TRUTH (`soul_stare`, `public_grief`), and its movement craft is INFILTRATION rather than
travel (`grey_road`). ⛔ **Both absences are characterisation, not gaps.**

**Gained in the pass:** a damage type (`vitality`), a craft (`driven_shade`), an obscure (`public_grief`),
a shape (`retrieval`), and §48's whole undeath model. **Lost:** one duplicate (`feeling_road`).
