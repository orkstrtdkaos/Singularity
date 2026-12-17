# FIELD REFERENCE — what things ACTUALLY are, and who actually reads them

⚑ **The crafts themselves are in [`SKILLS.md`](SKILLS.md)** — every domain, sect and craft, derived from
the corpus. ⚠️ **This file says what a FIELD is; that one says what the CRAFTS are.** A question about a
particular craft is answered there, not here.

**The companion to `HOW_IT_WORKS.md`.** ⛔ **That file says what the game DOES. This one says what each
field IS, where it lives, who reads it, and what happens when it is absent.**

⛔ **ERIK, 2026-08-28: *"We are DONE with forgetting what things are meant to do and how they actually work
or not."*** ⚠️ **So every claim here was measured, and the measurement is re-runnable:**

```bash
node scripts/field_atlas.mjs          # the table in §2, regenerated
node scripts/field_atlas.mjs --md     # …as markdown, to paste back in
node scripts/safe_delete.mjs <field>  # triage one candidate before deleting it
```

**Last measured: 2026-08-28 · v1.9.255 · 378 crafts · 107 distinct authored fields.**

---


## 0 · ⛔ READ FIRST: THE TRADITION STRUCTURE IS CHANGING

**Every tradition claim in this file describes the CURRENT 24-pole wheel.** ⚠️ **The game is moving to 14
primary traditions on 7 axes, with the 24 poles absorbed as SECTS** — see `HOW_IT_WORKS §0c` and
`po/SPEC_SNG-536_merger_audited.md`.

⛔ **A SECT INHERITS ITS PRIMARY'S COVERAGE**, so a gap measured per-pole may not be a gap at all. Notable:
`veilwright` becomes a sect of **Dark**, `verist` a sect of **Light**, and `figurist` a sect of **Mind**.

⚠️ **`traditionV2` is on 21 of 400 crafts.** ⛔ **When the migration completes, the per-pole language in this
file is replaced.**

---

## 1 · HOW TO READ THIS, AND WHY A BUCKET IS NOT A VERDICT

| bucket | n | means |
|---|---|---|
| ✅ **READ** | **107** | a play-path file names it outside a comment |
| ⛔ **DARK** | **14** | **no literal reader anywhere** — see the four lies below |
| ⚠️ **CI-ONLY** | **2** | the only consumer is a test. **That is a real consumer for correctness and not one for play** |
| ⚠️ **COLLISION** | **0** | the name is live, but on a *different owner* |

### ⛔ THE FOUR WAYS "UNREAD" LIES — all four produced a false finding here inside one day

1. ⚠️ **NAME-COLLISION.** `operativeAxis` is a **craft field** and a **rules dial**. Two owners, one word. ✅ 2026-09-11: the craft field now has its own
   reader — the eight stats (`craftSubAttribute`) roll a harm verb's finesse sub when it names precision — so the atlas counts it READ
   and the collision bucket is empty. The word still has two owners; read it by which object carries it.
   Matching the bare name reported the craft field as live on the strength of two reads of the dial.
   ✅ **Capture the receiver, not the name.**
2. ⚠️ **COMMENT-ONLY.** The name appears solely inside a comment — often the comment explaining its removal.
   ⛔ **A scanner that reads its own prose has fired three times in this project.**
3. ⚠️ **GENERIC ITERATION.** A field consumed by `Object.entries`/spread is **never named in source at
   all.** 67 play-path files iterate objects generically. ⛔ **DARK means "no literal reader", never "no
   reader."**
4. ⛔ **BROKEN READER.** A reader exists and looks at the **wrong copy**. `damage_families.json` measured
   unread and was **correct content with a reader pointed at an older file.** ⚠️ **The signal is identical
   to cruft. Only the diagnosis differs, and only a person can make it.**

### ⚠️ A SIXTH: A NAMED READER HIDES THE FIELD IT READS

**`persistUntilHealed` moved from READ to CI-ONLY on 2026-08-28 BECAUSE IT GOT BETTER.** `skill_battle`
used to inline `authoredBlock(decl, "persistUntilHealed", rank) === true` — the literal was visible, and
the check was **wrong** (all six crafts author an object, none authors `true`). Replacing it with
`persistsUntilHealed(decl, rank)` fixed the defect **and removed the literal**, so the atlas sees one
reader fewer while the field is read correctly for the first time.

⛔ **THE ATLAS COUNTS LITERAL MENTIONS. A WELL-NAMED READER IN ANOTHER MODULE IS INVISIBLE TO IT** — the
same blind spot as generic iteration, arriving from the opposite direction: not a field consumed without
being named, but a field named in only one place and consumed from many. ✅ **A bucket falling is not
always a regression. Check which way the code moved before believing the table.**

### ⛔ AND A FIFTH, LEARNED BUILDING THIS FILE: A QUESTION IS NOT A CONSUMER

**`safe_delete.mjs` carries a candidate list naming every field it asks about.** An unfiltered sweep counted
it as the reader of ten fields and promoted them from DARK to CI-ONLY. ⚠️ **The rule generalises: a
candidate list, a vocabulary table and a migration map all MENTION names without CONSUMING them.**
`field_atlas.mjs` keeps a `NOT_CONSUMERS` set for exactly this.

---

## 2 · ⛔ THE AXIS FAMILY — FOUR FIELDS, ONE WORD, AND THIS IS THE BIGGEST CONFUSION IN THE SCHEMA

**Four different things are called some form of "axis". They live in different places, use different
vocabularies, and only two are read.**

| field | where | n | vocabulary | read by |
|---|---|---|---|---|
| `tree[].gainAxes` | rank node | **1216 nodes / 980 values** | ⛔ **the KINDS-OF-IMPROVEMENT list (9)** | ✅ `capabilities.js` — **for PRESENCE only** |
| `rankDeltas[].axis` | rank delta | **512** | ⚠️ **86 names — the engine-field ones now LAND via the adapter** | ⚠️ **`extend` reads it as `dimension`; the rest is prose** |
| `mechanic.axis` | craft mechanic | ⛔ **0** | the 19-name allow-list | ⚠️ `craftmechanics.js` — **a reader with no writer** |
| `operativeAxis` | craft root | **378** | 67 free-form names | ⛔ nothing — `cfg.operativeAxis` is a **different field** |

### What each one actually does

- ⛔ **`gainAxes` DECIDES WHICH RANKS APPEAR IN THE PLAYER'S CAPABILITY MENU.** The chain is
  `app.js → capabilityMenu → capabilitiesOf → tierDeclaresSomething → (rankNode.gainAxes||[]).length > 0`,
  and `capabilityMenu` then filters on that flag. ⚠️ **It is read for PRESENCE, never CONTENT** — nothing
  switches on *which* kind of improvement it names. **So the field is load-bearing and the 914 individual values are
  decorative.** ⛔ **Deleting the field silently collapses ranks out of the menu.**
- ⚠️ **`rankDeltas[].axis` has 512 authored values and IS NOW READ for `extend`** (CCODE-289 adapter). ⛔ **21 of 25 compound axes were split 2026-08-28 so each delta names ONE dimension — the engine extends one per delta, so a compound extended NOTHING.** The remainder is a rich narrative
  vocabulary — `scope` ×33, `perceptionDepth` ×22, `foresight`/`persistence`/`precision`/`autonomy` ×10
  each, plus a 42-name singleton tail. **`special` ×155 is a catch-all meaning "no axis".** 30 more are
  compound (`timeReach+travelSpeed`) and could never match a table anyway.
- ⛔ **`mechanic.axis` is the field the engine actually reads** — `craftmechanics.js:102` sets
  `authored = ability.mechanic`, then tests `authored.axis` against `cfg.operativeAxis.mechanical`, a
  ENGINE-FIELD list (`damage`, `healing`, `duration`, `range`, `soak`, …) — **field names the engine can do arithmetic on**. ⚠️ **NOBODY HAS EVER AUTHORED
  IT.** The whole branch is dead machinery.
- ⚠️ **`operativeAxis` on a craft is unread**; `cfg.operativeAxis` is the rules dial holding that
  allow-list. **Same word, opposite ends of the same comparison.**

⛔ **THE NET SHAPE: authors write `axis` on rank deltas in one vocabulary; the engine looks for `axis` on
the mechanic in another; the two have never met.** ⚠️ **Neither side is broken. They are two ships
passing, and the 73%-miss-rate I first reported was an artefact of comparing one to the other's list.**

### ✅ THE `rankDeltas` BLOCK — DISCONNECTED UNTIL 2026-08-28, NOW WIRED (CCODE-289)

**Aevi found this and it was the largest disconnected system in the project.** ⚠️ **The engine and the
corpus disagreed about `rankDeltas`' LOCATION, its SHAPE, and — twice over — its FIELD NAMES.**

```
ENGINE READ    craftmechanics.js — authored?.rankDeltas?.[String(rank)]  where authored = ability.mechanic
               i.e.  mechanic: { rankDeltas: { "2": {kind, mult}, ... } }      <- rank-KEYED, NUMERIC
CONTENT WROTE  rankDeltas: [ {rank:2, kind:"extend", axis:"targets+duration",
                              delta:"prose", from:"r2 grants"} ]               <- ROOT, a LIST, PROSE
```

| | |
|---|---|
| crafts authoring `rankDeltas` at the **root, as a list** | **274** *(plus 10 with an empty array)* |
| crafts authoring **`mechanic.rankDeltas`** | ⛔ **0** |
| authored rank deltas | **512** — `add` 181 · `extend` 180 · `deepen` 129 · unkinded 22 |
| ⛔ read by the engine **before** | ⛔ **ZERO** — every ranked craft on one default, `deepen ×1.35^steps` |

⛔ **WHICH WAS PRECISELY THE COMPLAINT QUOTED INSIDE THAT FUNCTION'S OWN COMMENT** — Erik: *"I can't tell
how ranks differ."* **The fix written for that complaint was itself unreachable.**

#### ⛔ THREE MISMATCHES, AND FIXING ONLY THE FIRST WOULD HAVE LOOKED LIKE SUCCESS

1. **SHAPE** — root list vs rank-keyed map. The obvious one.
2. **FIELD NAME** *(Aevi)* — `extend` requires `rDelta.dimension`. ⚠️ **All 163 `extend` deltas carry
   `axis`; NOT ONE carries `dimension`.** Reshaping alone would have landed `deepen` and left a third of
   the corpus silently inert **with the gate green** — the `damage_families` failure again: correct
   content, correct reader, a field name between them that does not match.
3. ⛔ **MAGNITUDE** — and this one made things *worse*, not merely incomplete. **An authored delta carries
   no `mult`: 0 of 495.** The old line let an authored delta REPLACE the default outright, so connecting
   naively gave `deepen` a mult of `num(undefined, 1)` = **1.0** — **129 crafts scaling by NOTHING where
   they previously got 1.35^steps.** ✅ **AUTHORING OVERRULES THE *KIND*, NOT THE *AMOUNT*:** the author
   says what a rank does, the dial says how much, and an author who writes `mult` still wins.

#### ✅ AFTER — measured by `scripts/rankdelta_report.mjs`

```
BEFORE:  deepen 548          (everything, one default)
AFTER :  deepen 224 · extend 163 · add 161
         323 rank-resolutions changed kind · 223 unchanged
```

**`extend` now grows:** `targets` 62 · `duration` 35 · `scope` 35 · `range` 14 · `area` 5 · `uses` 2 ·
`soak`/`penetration`/`evasion` 1 each. **A compound axis (`targets+duration`) extends BOTH.**

⚠️ **AND 23 NARRATIVE AXES EXTEND NOTHING, BY DESIGN** — `reach`, `timeReach`, `persistence`, `foresight`,
`access`, `control`. ⛔ **They are prose and must stay prose: guessing a field for `persistence` would
invent a mechanic nobody authored** — the exact failure this adapter exists to undo. They are recorded as
`unmapped` so the next one is caught rather than going quiet.

#### ⛔ THE CONSEQUENCE THAT NEEDS ITS OWN RULING: `add` RANKS LOSE THEIR MAGNITUDE BUMP

**`add` has no engine branch — and per the cfg's own note that is correct: it means ADD A FUNCTION, a
grants-level change the tree already carries.** ⚠️ **But before the adapter those 161 resolutions were
taking the default `deepen`, so connecting them is a real nerf: 124 rank-resolutions keep a number that
was previously multiplied.**

```
harmonic_voice r3: duration stays 8  (was becoming 15)
sustained_chord r2: duration stays 54 (was becoming 73)
wake_the_line   r3: duration stays 27 (was becoming 49)
```

✅ **This follows from Erik's ruling** — a rank whose author said it grants a NEW THING should not also
silently grow the old one by 35%. ⛔ **But it is the single largest effect of the change, and if `add`
should keep the bump it needs an engine branch, which is a second ruling.**

---

## 3 · ⛔ RANK LADDERS — TWO AUTHORING SHAPES, AND A HARDCODED FIELD LIST FINDS NEITHER

**A rank ladder — a number that changes across ranks — is authored two different ways:**

```json
① an ARRAY on the craft's mechanic, position = rank
   "mechanic": { "resistDrop": [2, 3, 4] }              soul_stare

② a SCALAR repeated on each tree node
   "tree": [ { "rank": 1, "antisoakImposed": 3 },       grief_strike
             { "rank": 2, "antisoakImposed": 5 },
             { "rank": 3, "antisoakImposed": 8 } ]
```

⚠️ **My first scan hardcoded a field list and found ZERO ladders against a spec that said thirty.** ⛔ **The
list was wrong, not the spec. Discover the numerics; do not name them.**

### Every rank ladder in the game — the entire empirical basis for any curve

| craft | field | values | steps | ⛔ KIND |
|---|---|---|---|---|
| `soul_stare` | `resistDrop` | `[2,3,4]` | +50%, +33% | ✅ magnitude |
| `hastened_grey` | `antisoakImposed` | `[4,6,8]` | +50%, +33% | ✅ magnitude |
| `grief_strike` | `antisoakImposed` | `[3,5,8]` | +67%, +60% | ✅ magnitude |
| `the_attended_end` | `stage` | `[1,2,3]` | — | ⛔ **ORDINAL** |
| `ask_the_dead` | `reachesDepth` | `[0,1,2]` | — | ⛔ **ZERO-BASED INDEX** |

⛔ **THREE MAGNITUDE LADDERS. THE OTHER TWO NEVER WERE.** ⚠️ **Two rows above are not magnitudes at all,
so a percentage curve applied to them is a CATEGORY ERROR, not a tuning miss** — `stage` is an ordinal where
"+100%" is meaningless, and `reachesDepth` starts at **0**, which a multiplicative curve cannot express at any
rate. **`reachesDepth` is `reachOf(rank)` from `death.js` and must never be computed a second way.**

⛔ **2026-09-05 — THE COUNT WAS FIVE AND THE BASIS WAS FOUR, AND THE TRIPWIRE COULD NOT TELL.** Aevi authored
the remaining eight bond grants; each carries `tree.stage: [1,2,3]` — a **bond BAND**, an identity — and the
ladder count went **5 → 13** while nothing about the curve moved. ⚠️ **Measured back at `34f42789`: the
original five were these three magnitudes, `reachesDepth`, and `the_attended_end`'s `stage` — the FIRST bond
grant.** So `stage` was miscounted from the day the first companion was granted a craft, and the "entire
empirical basis" has been **three magnitudes and one zero-based index** the whole time.

⚑ **The gate now trips on MAGNITUDES and reports ordinals separately.** ⚠️ **This table is a per-KIND census,
not a per-craft one** — the `stage` row stands for every bond grant (**9 as of 2026-09-05, one per companion**),
and listing nine identical ordinals would say the basis grew when it did not. ⛔ **The lesson is the one this
section already taught and its own guard did not learn: a KIND column that the checker never reads is prose.**

---

## 4 · ⛔ CONFIG OBJECTS — WHICH `cfg` GOES WHERE

**This is the mistake that nearly made me report *"the entire rank-reach cost mechanic is inert"* about a
system that works.** ⚠️ **A function takes `cfg`; which OBJECT you pass decides what it can see.**

| consumer | expects | lives in | passed by |
|---|---|---|---|
| `reachCost`, `capabilityMenu` | ⛔ **the ENERGY block** | `resolution.json → energy` | `app.js:12131` — `CONTENT.rules?.energy` |
| `mechanicFor`, `resolveImposition` | the craft-mechanics doc | `craft_mechanics.json` | resolution path |
| `wardAnswer`, `resolveComposite` | ⛔ **the FAMILY MAP** | `damage_families.json → families` | `rules.damageFamilies`, unwrapped by `familyMapOf` |

⛔ **`rankReachSurcharge: 3` is authored at `resolution.json → energy.rankReachSurcharge`, NOT in
`craft_mechanics.json`.** Hand `reachCost` the wrong object and the surcharge reads `undefined`, every rank
costs the same, and it looks exactly like a broken feature. ⚠️ **A harness that builds its own config tests
its own config. Take the object the caller takes.**

---

## 5 · ⛔ ENGINE CONTRACTS I GOT WRONG — the exact shapes

**Each of these cost a false finding. They are written down so nobody pays twice.**

| function | ⛔ the real contract | what I assumed |
|---|---|---|
| `chooseTarget(allies, opts)` | returns ⛔ **`{ target, policy, why }`** — the ally is under `.target` | returned the ally |
| …its `knowledge` | ⛔ from **`foeKnowledge(tier)`** → `{tier, canJudgeBodies, canReadRoles, fallback}` | a bare `{tier}` |
| …its `taunt` | ⛔ **`{ targetId }`** | `{ id }` |
| `TARGET_POLICIES.weakest` | sorts on ⛔ **`resistOf`** — the best of the four attributes | `health` |
| `TARGET_POLICIES.healer` | finds ⛔ **`contributions.includes("RESTORE")`** | `roles: ["healer"]` |
| `scoreThreat` | `threatDealt`×2 + MARTIAL 3 + HARM 1 + level/4 | — |
| `deathDepth(entity, currentDay, rules)` | ⛔ **POSITIONAL.** An options object makes `currentDay` an object, `rawDays` NaN, and depth silently **2** | `{ currentDay }` |
| `resolveImposition(craft, opts)` | returns `{ ok, condition, degradedTo, resisted, targets, threshold, why }` | — |
| `reachOf(rank, intensity)` | r1→0 · r2→1 · r3→2 · r4+→2 · surge +1 capped at 2 | — |
| a battle **declaration** | ⛔ `{ function, tier, rank, attribute, intensity, name, id, energyCost }` — **`tier` is the CRAFT's, `rank` is what is OWNED**; the chance stack reads `rank`, the dice read `tier`; `skillBattleRound` runs it through `enrichDecl(decl, abilities)` so the craft's `mechanic`/`imposes`/`pierce`/`tree` sit under it (decl fields win, `functions` dropped) | a bare `{function, tier, …}` with the owned rank in `tier` — which is what play sent for months |
| `battleRound(...)`'s `playerSheet` | carries `level`, `health`, `maxHealth`, `soak` beside attributes/energy — the wielder term and the defender's soak read them | attributes and energy only |
| a **pressure tick** (`pressureEvent`) | `{ side, healthLoss, energyLoss, pressure, label, applied? }` — both sides lose BOTH currencies (R34a); the OPPONENT's health loss is applied in-round (`applied: { health }`), the PLAYER's is the caller's (`deltas.health`); `state.breakAt = { opponent, player }` is `ceil(level × breakAtLevelFraction)` of that side, a kind's own flat `breakAtPressure` winning | an opponent health loss computed, reported, and written to nobody |
| the **death save** (`deathSave`, also on `damage.deathSave`) | `{ by, rung, on, saveOn, saveValue, caster, save, mods[], killMargin, kill, held, cost, why }` — `by` is the caster's side, `on` the target's; `cost` is the craft's `mechanic.killCost` on a kill and `"standard"` on a hold; a kill sets `damage.slain` and `damage.amount` = the target's whole remaining pool; the wrapper returns `deathSave` and `sealed` | a lethal rung that moved no number |
| a **bearer** (a registry entry) | `inventory[]` + `practice` (`npcs.ensureBearer`), an item carrying `lentBy`/`lentDay`; `giveItemTo`/`takeItemFrom` move the object; `bearersOf` lists who holds anything; `carriedForGM` tells the narrator. `evolution.js` takes the bearer and reads `bonds` separately (the bond is the player's) | an NPC who could not hold a thing at all |
| the **battle turn** (`engine/battle_turn.js`) | `playTurn(character, def, { sense?, action?, bonus?, turnState?, … })` → `{ rr, ended, outcome, beats, receipts[], turn }`; `duelFromTarget(character, target, …)` → `{ def, oppSheet, state }` with the person's body ON the def; `endBattle(character, { outcome, def, … })` → `{ xp, plan }` (the incapacitation table); `applyRoundToCharacter` → `{ advances, beats }`. app.js delegates; `tests/lib/realgame.mjs` drives it | the turn in app.js, the harness's own copy beside it |
| `mechanic.killCost` | `{ energyMultiplier }` (the Cut Thread: 2 — a kill costs twice the standard cost) or `{ energy: "all" \| n, sealedUntilRest }`; paid only on a kill; the receipt's `deathSave.cost` carries `paid` and `standard` | a bound that was prose |
| `character.craftSealedUntilRest` | set by the app when a kill's `killCost.sealedUntilRest` fires on the player (no craft authors it today; the reader stays); rides into the round as `state.playerSealed` (crafts fall back as spent); `rest("sleep")` deletes it, a breather does not | — |
| a **debt** (`worldState.debts[holderId]`) | `{ kind, amount, currency (never coin), reason, sinceDay, heldBy (npcId), communityId, holdingId, escalation 0–2, lastMovedDay, history[] }` — written by `releaseHolding` (held by the steward) and `debtOps record`; `advanceDebts` escalates only when the holder's `reactsToReputation` carries an `escalatingTags` key; `settle` debits the purse, `forgive` clears, a dead/departed holder clears | a standing hit nobody could pay off |
| the **hold store** (`holding.store`) | `{ goods: units }` — `tickStore` adds `yieldByCondition[condition]` of `holding.yields ?? defaultYield[kind]` and debits `upkeepByKind[kind]` crystal (`arrears` when short); a raid (`raid.base × dangerLevel × fill`, halved by `defence`/`garrison`) takes `takeShare`; `sellStore` credits `units × worthBands[unitWorthBand] × need × scarcity` at the Reach and refuses away from the hold; release → `storeForfeited`, transfer → `storeCarried` | a yield that went to the purse and could not be stolen |
| the **ground card** (`groundCardFor`) | now also `factor`, `side` (`full · starved · crowded · floored · meaningless`), and for a source in `meaning.appliesTo`: `meaning`, `ceiling`, `meaningBound`; takes `carried` and `present` — `substrateForAction` IS this card plus attribution | a card with one arithmetic and a roll with another |
| `releaseHolding` / `transferHolding` | move the record to `character.formerHoldings[]` with `formerHolder`, `reason` / `transferredTo`, `obligationUnpaid`, and queue `character.holdingEvents[]` for the tick (`takeHoldingEvents`) | a filter |
| `holdingsAt(character, locationId)` · `holdingSentence(h)` | the join and the sentence; a holding may carry `provides: […]` and `upkeep: […]` (read, not yet authored); `holdingsForGM(…, { hereId, nameOf })` marks the one you stand in | a holding with no idea where it is |
| `wornSoakLayers(character)` | reads `soakLayers[]` off inventory items (SNG-521's authored typed soak); what is carried counts; per type the single BEST layer, never a sum; rides into the player seat as `soakLayers` | `character.soak`, a field nothing writes |
| `groundCardFor(…).lineageMix` | `[{ source, share }]` from `byTradition[t].mix` in the band vocabulary, sorted; `null` when the row authors none | a field with 26 authored rows and no reader |

---

## 6 · ⛔ THE 19 DARK FIELDS — A DIAGNOSIS EACH, BECAUSE A COUNT IS NOT AN ANSWER

⚠️ **Aevi's rule, and it is the right one: *"unread" and "useless" are different measurements.*** ⛔ **Eight
of nine major ones have a LIVE ROOT CONCEPT — the system exists and the field is a near-miss on it.**

| field | n | ⛔ what it actually is | disposition |
|---|---|---|---|
| `traditionV2` | 21 | ⛔ **live migration state** for the parked 14-tradition merger; `traditions_v2.json` exists | ⛔ **DO NOT TOUCH** — the only per-craft record of that mapping |
| `sectFlavour` | 12 | per-sect narration for a shared craft | ⚠️ **real content, no surface** — a feature nobody built |
| `powerMix` | 8 | per-craft source blend | ⚠️ superseded by `power_sources.byTradition`? **unconfirmed** |
| `namedCurrent` | 7 | binds a craft to a named power current (`wild_current`) | ⚠️ currents exist in lore — investigate |
| `learnedAt` | 6 | ⛔ **ACCESS, as against `tradition` = LINEAGE** (§30.6) | ⚠️ a real distinction with no reader |
| `backlashRungNone` | 3 | *"the failure BREAKS THE NAME"* — a future consequence, not a wound | ⚠️ wire with `backlashRung` |
| `requiresPoles` | 3 | braid gating; free from `minted.from` | ⚠️ investigate |
| `companionStageName` | 3 | evolution-stage naming | ⚠️ SNG-005 bond stages |
| `resistDrop` | 1 | ⛔ needs the **negative of `resistBonus`**, which `intercept.js` already has ×6 | ✅ **wire it** |
| `wornBenefits` | 1 | needs the affinity path, which exists | ✅ **wire it** |
| `clearsConditions` | 1 | needs the condition-clear `last_lament` is the only user of | ✅ **wire it** |
| `reachesDepth` | 1 | ⛔ **`[0,1,2]` = `reachOf(rank)` exactly** — the death ladder | ✅ wire, never recompute |
| `emotions`, `carriesEmotion` | 1 ea | Pathos' five named emotions | ⚠️ Aevi's, authored this week |
| `timeReach` | 1 | ⛔ **`wayfinding`'s r1 number — "a clear trail UP TO A DAY OLD"** | ⛔ **NOT dead. See §7** |
| `companionTaught`, `theNames` | 1 ea | a boolean with a file of the same name; worldbuilding in a craft field | ⚠️ Erik's call |
| `penetrationNote`, `awaitingEngine` | 1 ea | notes wearing field names | ✅ prefix with `_` |

### ⛔ §7 — THE `timeReach` CASE, BECAUSE IT IS THE TEMPLATE FOR HOW A DELETION GOES WRONG

**A spec said: *"delete `mechanic.timeReach` (1 craft) — genuinely dead, replaced, mine."*** ⚠️ **The count
was right. The craft was not.** The one it described (`ask_the_dead`) was **already clean** — its own note
says so in the past tense. **The single remaining `mechanic.timeReach` belongs to `wayfinding`:**

```json
"mechanic": { "magnitude": 3, "duration": 1, "timeReach": 24,
              "note": "r1's own number: 'a clear trail UP TO A DAY OLD'" }
```

⛔ **That 24 is how old a trail wayfinding can read.** Inert today — `timeReach` is not in the allow-list —
but cited by its own note, extended by its `rankDeltas`, and named in its player-facing `plainly` line.

**The field's real footprint is 16 sites in FOUR ROLES**, only one of which is what the spec meant:

| role | n | deleting it would |
|---|---|---|
| `gainAxes` value | **0** | ✅ nothing — **and this is the one that would have been dangerous** |
| `mechanic.timeReach` | 1 | ⛔ remove `wayfinding`'s r1 definition |
| `operativeAxis` entries | 7 | ✅ safe — that field is unread |
| player-facing `plainly` prose | 3 | ⛔ leave prose describing a thing with no record |

⚠️ **THE LESSON: "the field is dead" and "this craft's copy of it is dead" are different claims.**

---

## 8 · ⛔ RULES FILES REGISTERED AND NEVER LOADED — ~140 KB DARK

**`CCODE-55` named twelve. ✅ `ability_rename_map` is now WIRED (CCODE-294) — it was not documentation, it was a live save-migration map, and 22 ability references across 7 real saves resolved only through it. ⚠️ THE REMAINING ELEVEN ARE MOSTLY AUTHORING AND GM DOCUMENTATION, not dark engine content — `energy_costs.byLevel` is a corpus census with "start at the level median" guidance for authors; `healing_intent.forCCode` is a spec whose ask (`mechanic.dice` must be read on a healing shape) is ALREADY SATISFIED by `resolveHeal`; `mechanic_effects` is consumed by `content_ci` CCODE-238. ⛔ THE GATE'S PREMISE IS WRONG FOR THAT CLASS, and the remedy it names — `rules_classification.json` — does not exist.**

<!-- SIZES:BEGIN -->
| file | size | | file | size |
|---|---|---|---|---|
| `nexuses` | 66.9 KB | | `ability_distribution_target` | 7.8 KB |
| ~~`ability_rename_map`~~ ✅ **WIRED** | 60.1 KB | | `the_veil` | 7.6 KB |
| `power_cosmology` | 36.7 KB | | `healing_intent` | 4.8 KB |
| `mechanic_effects` | 15.9 KB | | `death_domain` | 4.6 KB |
| ⛔ `damage_types` | 15.4 KB | | `companion_template` | 4.0 KB |
| `tempo` | 14.6 KB | | `energy_costs` | 2.3 KB |
<!-- SIZES:END -->

⛔ **`damage_types.json` sits in the same folder as the `damage_families.json` that IS loaded, on the same
subject.** ⚠️ **`tempo` is 15 KB, and the tradition checklist calls tempo *"the strongest axis"*.**

### ⛔ THE PATTERN THAT PRODUCES THIS — four doors, and passing three is not enough

**A piece of content must be AUTHORED → REGISTERED → LOADED → READ.** ⚠️ **Every one of these has failed
alone, and each failure looks like success from the door before it:**

- `damage_families.json` — authored ✓ registered ✓ loaded ✓ **read ✗** (the reader used an older copy)
- `earned_power_guidance` — registered ✓ **loaded ✗**
- `bestiary` — a `provides.*` key declared and unread
- `wardTypes` — authored on 48 crafts, documented at length, **read by nothing** until CCODE-281

⛔ **`state.js` has the fix idiom already: merge into the rules bag AT LOAD, with the comment *"a
loaded-but-unread value is the same bug one layer up."*** ✅ **The XP table and native-grant table do this.
The damage families did not, which is why they were dark.**

---

## 9 · THE MAP LAYER — what is wired and what is not

| file | authored | status |
|---|---|---|
| `region_maps.json` | 8 of 38 | ✅ wired — `app.js:8213` |
| `precursor_lines.json` | 2 blocks | ✅ wired — `networkPaths` |
| `areas.json` | 11 | ✅ wired — `app.js:8259` |
| `local_layouts.json` | **18 of 135** | ✅ wired — `engine/localmap.js` (CCODE-639, SNG-678 L1: authored is canon, the generator fills the rest) |
| `scale.json` | 5 constants | ⛔ **zero consumers** |

- ⛔ **`interiorLayout` ([worldmap.js:169](engine/worldmap.js:169)) places children procedurally on rings** —
  even angular spacing, a second ring past eight. **It never opens `local_layouts.json`**, which holds
  measured river bearings, road mileages, relief and uphill direction.
- ✅ **2026-10-07 (SNG-678, CCODE-639→647): `interiorLayout` and `autoMapPositions` are gone.** The local tier draws
  `local_layouts.json` as ground (`engine/localmap.js`), the ring and the region SVG diagram are deleted with their parity
  list in the commits, and **`map.x/y` now has no reader in play** — `coordForGenerated` still mints one for a new place
  because the location schema asks for it. Retiring the field is content's call.
- ✅ **2026-10-07 (Aevi's ruling 4, CCODE-656): `map.x/y` is retired from the code.** Nothing mints one (the minter left
  `worldmap.js`, the three mint sites in `app.js` write none, the reconcile step no longer invalidates one) and nothing reads
  one; the schema no longer requires it. The field leaves the 163 authored records, and the schema property with them, in
  Aevi's commit. The world-space audit of July, which measured the field as positions, is deleted with its subject.
- ✅ **2026-09-12 (`§183`, SNG-537 B6a): `scale.json` has its reader** — `milesFor` in `worldmap.js`, shown on the travel card as *(about N
  miles)*, with `scaleAgrees` holding the file's `walkingDaysPerDegree` to canon `300/π` within 1%. The finding as it stood:
- ⚠️ **`scale.json` was an unbuilt feature, not a wrong constant.** I checked for the hardcoded Earth radius
  its own note warns about — **it is not there**, and neither is any scale bar, mile or km string anywhere
  in the UI. `walkingDays` runs on canon `300/π` and agrees with the file. **The player has never been shown
  a distance in any unit.**
- ⛔ **`SNG-404` blocks wiring the layouts:** 16 disagreements, **13 of them river DISTANCE on a smooth
  1%→32% gradient**, 3 bearings at 15°, 45° and 150°. ⚠️ **No single convention explains those three, so it
  is derivation fidelity and not a sign flip** — my first read said "inverted" and was wrong. **The open
  question is which side is authoritative**, and `millbrook._measured` notes its roads were already
  *"re-derived after the SNG-427 cluster move"*, so the authored data has gone stale once before.

---

## 10 · MECHANICS THAT ARE AUTHORED AND INERT

- ✅ **`mechanic.soak` — FIXED 2026-08-28 (CCODE-290).** Erik ruled that a guard **absorbs**, so `soak` was
  the right word and needed a CONSUMER, not a rename. A landed guard now stands as a typed soak LAYER on
  its raiser — `death_ward`'s 5 answers decay/vitality/cold and nothing else. ⚠️ **Kept here as a worked
  example**: the consumer (`soakLayers`) had existed since CCODE-83 and what was missing was a WRITER, which
  is a different diagnosis from "unread" and needed a person to make it.
- ⛔ **`minHit` — SET TO 0 (Erik, 2026-08-28).** *"I don't like the 1 minimum."* A blow whose every part is
  answered now lands NOTHING, so the ward ladder's `immunity` rung finally means immunity. ⚠️ **The dial
  does TWO jobs** — it also floors the ROLLED magnitude at `skill_battle.js:1052/1058`. At 0 that second
  floor is inert rather than wrong (dice minimums exceed it), but it is one name over two meanings and
  belongs on the collision list, not forgotten.
- ⛔ **`persuade` and `bolster` are unmechanised verbs** — crafts describe what the engine cannot do.
  ⚠️ **`bolster` is ALSO a shape in `familyDefaults`**, which is why a regex for the word reported the gap
  closed. **The word appearing proves nothing.**
- **Shapes with no family defaults:** `price`, `unsettle`, `cool`.

---

### ⛔ RULE 4 — IF THE VALUE IS A NOUN, THE FIELD NAME MUST NOT READ AS A QUESTION

**Aevi's half of the `persistUntilHealed` finding, and it is the fixable half.**

⛔ **`persistUntilHealed` reads BOOLEAN and holds `{condition: "bleeding"}`.** She authored the object
deliberately — *bleeding* and *enfeeblement* are different things to be carrying — and I wrote
`=== true` against it, because **the name answers "does it?" while the value answers "what?".**

⚠️ **THAT IS THE THIRD TIME THIS SHAPE HAS BITTEN**, after `isProjectCraft` vs `projectTicks: "r3"` and
`operativeAxis`. Her diagnosis of her own side: *"I keep AUTHORING RICHER THAN THE FIELD NAME SUGGESTS."*

✅ **THE RULE: a field whose name reads as a yes/no question may only hold a boolean.** If it needs to
carry WHAT, name it for the noun — `persistsAs` rather than `persistUntilHealed`, and the comparison that
went wrong would never have been written.

⚠️ **NOT renaming `persistUntilHealed` now** — six crafts author it and it has live readers. **Recorded so
the next field of this shape gets the right name at authoring time**, which is the only cheap moment.

## 11 · THE DEFECT TAXONOMY — the classes this project keeps producing

⚠️ **Named so they can be recognised on sight rather than rediscovered.**

| class | shape | seen |
|---|---|---|
| ⛔ **Built, tested, unreachable** | a module with gates and no call site | `melee.js`, the `allies` seat, `deathdepth.js` |
| ⛔ **Authored and unread** | content passing three of four doors | `wardTypes`, `damage_families`, 12 rules files |
| ⛔ **Reader with no writer** | engine reads a key no pack provides | `mechanic.axis`, `rules.arcResponse`, three phantom `rules.X` |
| ⛔ **A stored copy of a derived value** | the same fact in two places, drifting | foothill rows once in `byTradition` |
| ⛔ **A vacuous gate** | a check that cannot fail | `/rules?.damageFamiliess*\|\|/` — empty alternation matches anything |
| ⛔ **A closed loop** | fixture, assertion and engine share an invented vocabulary | `braids.js` HARM_ORDER; the five SNG-193b gates |
| ⛔ **A scanner reading its own prose** | the tool names what it measures | 3× — the last one in `safe_delete.mjs` itself |
| ⛔ **A suite that exits early** | pass count drops, failure count does not move | 4× — **the tell is always the PASS COUNT** |
| ⛔ **A suite that crashes reads as green** | no “N FAILURE(S)” line, no FAIL line, so the ratchet counted 0 | `tradition_matrix` for a day; `verification_ledger` invisible since it was written — fixed by counting a non-zero exit as ≥ 1 |
| ⛔ **A formatter travelling with a content edit** | 2 lines become 8,000 | `json.dumps(indent=2)` on `reach_death_life.json` |
| ⛔ **A name with two owners** | one word, two fields | `operativeAxis`; `blind` (policy vs receipt) |
| ⛔ **A logged change never made** | the record says corrected, the text is unchanged | §8 blind/taunt |
| ⛔ **The suite builds the input production omits** | every test spreads the def under a declaration; play sends a bare one — green gates, dark path | `sbDeclare` (DUEL §C.1); `npcStanding` handed in by the test only |

### ⛔ THE COUNTERMEASURES, WHICH ARE NOW RULES

1. **Non-vacuity floors on every derived check** — an empty set passes everything.
2. **Reader before field** — build the consumer, default the dial to a no-op, let content turn it on.
3. **Check the pass count, not the failure count.**
4. **A wiring gate, not a module gate** — both halves can be individually green while the live path uses
   neither.
5. **Prove a new gate can go RED** by breaking the thing it guards.
6. **Grep for prior art before building** — `deathdepth.js` duplicated `death.js` for want of one grep.
7. ⛔ **A defect-reporting tool has a self-test, and it runs first.** *(`HOW_IT_WORKS.md` §11)*
8. ⛔ **A regex asks whether a word appears; the question is whether a number changes anything.**
9. ⛔ **Ask who BUILDS THE INPUT.** When a gate proves a reader works, find the LIVE caller and diff what it passes
   against what the fixture passes. If only the suite builds it, the feature is dark and green at the same time.

---

## 12 · WHERE THINGS LIVE

| thing | path |
|---|---|
| crafts | `content/packs/core/abilities/*.json` — `{ abilities: [...] }` |
| rules | `content/packs/core/rules/*.json`, registered in `manifest.json`, loaded in `state.js` |
| world / maps | `content/packs/core/world/` |
| companions | ⚠️ **`content/packs/valley/companions/`** — *not* under `core` |
| encounters | `content/packs/core/encounters/` |
| the executable spec | `docs/HOW_IT_WORKS.md` + `tests/how_it_works.mjs` |
| this file's data | `scripts/field_atlas.mjs` |
| safe-delete triage | `scripts/safe_delete.mjs` |

---

## 12b · ⛔ BESTIARY FIELDS — THE ATLAS DOES NOT SEE THESE

⚠️ **`scripts/field_atlas.mjs` scans `content/packs/core/abilities/*.json`. Bestiary creatures and their
CLASSES are authored elsewhere and appear in no atlas table** — so a field added here is invisible to the
one tool built to stop fields going dark. **Documented by hand for exactly that reason.**

| field | on | read by | status |
|---|---|---|---|
| `class` | every roster creature (27) | ⚠️ `random_encounters.js:84`, **as metadata only** | ⛔ **no rule, resist or targeting decision consults it** |
| `affinity` | 9 of 27 creatures | `affinityOf` → the damage path | ✅ **the only defensive typing any foe has** |
| `wardTypes` | ⛔ **NO creature** | `resolveComposite` | ⛔ **the partial-ward path Erik ruled has never run in a fight** |
| `hasSelf` | all 6 classes | ✅ **`selfBlocked` (skill_battle.js), CCODE-315** | ⛔ **resolved from the class, NEVER stored on the sheet** |
| `requiresSelf` | 7 crafts | ✅ **`selfBlocked`; §16 asserts the agreement THROUGH THE ENGINE** | promoted from `_PROPOSED` by CCode |
| `_addsTypedDamage_PROPOSED` | `dressed_edge` | ⬜ **nothing yet — CCode to name the shape** | ⛔ carries Erik's ADDITIVE ruling |

### ⛔ `hasSelf` — WHY A PROPERTY AND NOT A TAXONOMY

**Erik asked whether a creature type would help; the condition he set was *"only if it SIMPLIFIES and
provides clarity."*** ⚠️ **CCode measured that a type predicting resistances would COMPLICATE: affinities do
not cluster by class** — `the_ashen_wyrm` **resists** light and `the_bright_devourer` **absorbs** it, and
they are the same class. ⛔ **A class default would be wrong more often than right and every exception would
be an override: the same per-creature authoring, plus a layer.**

✅ **`hasSelf` passes the test instead, because it lets content say ONCE what it currently says four ways:**
*"without a self"* · *"has no self"* · *"anything without a mind"* · *"anything that does not rely on the
man beside it"* — **seven crafts, three files** — against **one creature** stating the other half as
`feeling: immune` in data, ⛔ **with nothing checking the two agree.**

| `hasSelf: false` | `hasSelf: true` |
|---|---|
| `narrowed_dead` · `feral_construct` · `made_weapon` | `manifested_creature` · `substrate_warped_beast` · `great_manifestation` |
| ⚠️ an errand or a directive; nobody home to frighten | ⚠️ **manifested things WANT — that is what manifests them** |

✅ **RESOLVED 2026-08-30, AND THE OPPOSITE WAY ROUND.** I expected to owe `feeling: immune` on seven more
selfless creatures. ⛔ **The right fix was REMOVING IT FROM MINE** — `hasSelf` on the CLASS does the job for
all eight at once, and my per-creature flag was a stored copy of a derived value written before the
property existed. **Adding seven more would have put one fact in nine places.**


### ⛔ `_addsTypedDamage_PROPOSED` — ERIK'S ADDITIVE RULING, WITH NO FIELD TO LIVE IN YET

**Erik, 2026-08-29: *"Dressed Edge EMPOWERS A WEAPON — used WITH other skills. The empowered type damage is
ADDITIVE. Maybe adding HALF OF THE BASE WEAPON'S DAMAGE DICE."***

```json
{ "share": 0.5, "of": "weapon", "types": ["heat","corrosive","decay"] }
```

⚠️ **The weapon keeps ALL its own dice and type; the dressing ADDS half again.** A 2d6 `physical` blade
dressed with pitch is **2d6 physical + 1d6 heat** — ⛔ **not a 50/50 mix, which is what I first authored and
which halved the weapon's own damage.** A pitched blade is not a worse blade.

⛔ **`mechanic.dice` IS ABSENT ON THIS CRAFT ON PURPOSE — it has no damage of its own** and must never
resolve as a blow.

⚠️ **UNDERSCORE-PREFIXED BECAUSE I HAVE INVENTED FIVE UNREADABLE FIELDS THIS WEEK** — `soakBonus`,
`mechanic.setup`, `ongoingHarm` in the wrong scope, `addsTypedDamage`, and `requiresSelf`. ⛔ **The pattern
is mine: when I want a craft to do something, my first instinct is to author a field rather than ask which
mechanism already does it.** ✅ **So CCode names the shape; I strip the underscore.**

### ✅ W7 — THE UNTYPED-DAMAGE RATCHET

**Erik: *"damage should be typed. RESOLVING TO DEFAULT NEEDS A FLAG AND FIX."*** ⛔ **An untyped blow falls
back to `physical`, which makes it invisible to every affinity and unanswerable by any ward on purpose.**

`tests/content_which.mjs`, baseline **0**. ⚠️ **A RATCHET, NOT A GATE** — 42 were found when it was written
and a gate that can never pass trains the `--no-verify` habit.

⚠️ **24 of those 42 were the CHECK being wrong, not the content:** healing crafts carry dice for the amount
they MEND. ✅ **W7 excludes healing shapes and `harmRung: none`** — and the check was fixed before the
content, which is the right order.


### ⛔ `requiresSelf` — THE DISCRIMINATOR, BECAUSE I GOT TWO OF SEVEN WRONG

**Erik, 2026-08-30: *"grief strike would work against creatures without self BECAUSE IT'S GENERATED BY ONE
THAT HAS A SELF."***

⛔ **`requiresSelf` ASKS WHETHER THE **TARGET'S** INTERIORITY IS NEEDED. It does not ask whether the craft
is emotional, mental or perceptual.**

| ✅ requires a self | ⛔ does NOT |
|---|---|
| `the_known_name` — **they must KNOW you** | `grief_strike` — ⚠️ **the grief is the WIELDER'S, delivered AT a thing** |
| `break_the_line` — they must **believe in the man beside them** | `known_in_the_dark` — reads **breath and weight**; a construct is invisible because it **does not breathe** |
| `unbearable_word` · `felt_wall` — reach a knowing, an intent | `who_falls_first` — reads **capability**, and ⚠️ **a crew of constructs has capabilities too** |
| ⛔ `psychic_lance` — **removed 08-30**: *"no vector, no contact, nothing to block"* means it ARRIVES; see below |

⚠️ **I ORIGINALLY DECLARED SEVEN AND TWO WERE WRONG** — `known_in_the_dark` and `who_falls_first`. ⛔ **I
had been reading the field as *"is this craft about minds"* when it means *"does this need the target to
have one"*.** ✅ **Erik's grief-strike ruling is what made the error visible, and it is the test to apply to
any new craft: could this land on a mechanism? If yes, it does not require a self.**

⛔ **AND A LIVING-BODY REQUIREMENT IS A DIFFERENT THING.** `known_in_the_dark` fails on constructs and would
read **a raised crew perfectly** — a body with no self. ⬜ **If that ever needs enforcing it wants its own
field, not this one.**


### ⚠️ AND A THIRD CORRECTION: `psychic_lance` — SOME IMPACT IS NOT A BINARY

**Erik, 2026-08-30: *"check psychic lance — it seems like that one might still have SOME impact even if the
thing doesn't have a mind."***

⛔ **I HAD DECLARED `requiresSelf` TO MATCH THE CRAFT'S OWN `notFor` SENTENCE — *"anything without a
mind"* — INSTEAD OF TESTING THE SENTENCE.** ⚠️ **Authored prose is not evidence for a mechanical claim; it
is the thing the claim should be checked against.**

**By Erik's own grief-strike rule the thought is generated by a mind that HAS one**, and it is delivered
with *"no vector, no contact, nothing to block."* ⛔ **It arrives at a construct.** And r3 proves it: *"the
struck mind cannot hold anything for a round — a sustained craft drops, a held action is lost."* **A feral
construct running a broken directive has something it is holding.**

✅ **THE FIX IS `psychic: resist` ON THE CREATURES, NOT A BLOCK ON THE CRAFT.** ⛔ **`requiresSelf` is
BINARY and cannot say "less".** The affinity verdicts can — `immune` · `resist` · `vulnerable` · `absorb` —
and **`resist` is exactly "some impact, not full".** Nine selfless creatures now carry it.

⚠️ **AUTHORED PER-CREATURE, NOT DERIVED FROM THE CLASS**, because a class-level affinity default is the
thing measured against on the same day: affinities do not cluster, and a default needs overrides.
⛔ **The per-creature field is what lets a selfless creature ever be FULLY open to psychic harm.**


### ⛔ `magnitude` vs `dice` — THE OLD SYSTEM AND THE CURRENT ONE

**Erik, 2026-08-30: *"At some point we used MAGNITUDE AND LEVEL to determine damage, but I think we have
since moved to AUTHORED DICE."***

| field | status |
|---|---|
| ✅ **`mechanic.dice`** | **THE CURRENT SYSTEM.** Authored per craft, priced on the level curve |
| ⚠️ **`mechanic.magnitude`** | **A RATING OUT OF 10.** Legitimate on non-damage shapes; ⛔ **on a `damage`/`strike` craft it is the OLD system and does NOT feed damage** |

⛔ **THE TRAP, MEASURED 2026-08-30:** eleven L1 "first offense" crafts carried `magnitude` 5–8 and **no
dice** — and `craftmechanics` resolves `diceAuthored ? {nMult:1} : rung.dice`, so **a craft that authors
nothing INHERITS THE TIER RUNG: 5d6+8 at a level-8 standing, against an honestly authored 1d6.**

⚠️ **AN AUTHOR WHO DOES THE WORK WAS PUNISHED SEVENFOLD**, and nothing in the JSON said so.

✅ **`W7b` in `content_which` now gates it** — `damage`/`strike` shape, harm rung above `none`, no dice.
Baseline **0**.

⛔ **SCOPED TO THOSE TWO SHAPES DELIBERATELY, AND VERIFIED IN THE ENGINE RATHER THAN ASSUMED:** a diceless
`hobble` resolves to `null`, not to the rung — **it IMPOSES rather than wounds, and that is legitimate.**
59 diceless crafts remain and are correct.

⬜ **AND THE LEVEL QUESTION IS OPEN WITH CCode** (`po/SPEC_level_contribution_to_damage.md`): `rung.dice`
carries `nMult` **and** `plus`, and **`plus` is additive and cannot compound** — which is how level could
contribute to authored dice without recreating the double-scaling bug.

---

## 13 · THE FULL ATLAS

⛔ **Generated. Re-run `node scripts/field_atlas.mjs --md` and paste; do not hand-edit.**

<!-- ATLAS:BEGIN -->
| field | n | authored at | bucket | read by |
|---|---|---|---|---|
| `rank` | 1727 | `tree`×1216 `rankDeltas`×511 | ✅ READ | `activecrafts.js`, `battle_turn.js`, `braids.js` |
| `functions` | 1648 | `root`×432 `tree`×1216 | ✅ READ | `activecrafts.js`, `battle_turn.js`, `braids.js` |
| `name` | 1648 | `root`×432 `tree`×1216 | ✅ READ | `activecrafts.js`, `affiliation.js`, `arceffects.js` |
| `harmRung` | 1575 | `root`×432 `tree`×1143 | ✅ READ | `braids.js`, `gm_registry.js`, `intent.js` |
| `cannot` | 1216 | `tree`×1216 | ✅ READ | `art.js`, `assignments.js`, `authormode.js` |
| `grants` | 1216 | `tree`×1216 | ✅ READ | `braids.js`, `capabilities.js`, `claims.js` |
| `gains` | 1186 | `tree`×1186 | ✅ READ | `encounters.js`, `gm.js`, `roundreceipt.js` |
| `gainAxes` | 1127 | `tree`×1127 | ✅ READ | `capabilities.js` |
| `axis` | 511 | `rankDeltas`×511 | ✅ READ | `borncontract.js`, `cityplan.js`, `coliseum.js` |
| `delta` | 511 | `rankDeltas`×511 | ✅ READ | `arceffects.js`, `companions.js`, `economy.js` |
| `from` | 511 | `rankDeltas`×511 | ✅ READ | `activecrafts.js`, `affiliation.js`, `armory.js` |
| `kind` | 489 | `rankDeltas`×489 | ✅ READ | `arceffects.js`, `armory.js`, `art.js` |
| `mechanic` | 437 | `root`×425 `tree`×12 | ✅ READ | `activecrafts.js`, `battle_turn.js`, `braids.js` |
| `powerSystem` | 434 | `root`×432 `tree`×2 | ✅ READ | `art.js`, `backfill.js`, `braids.js` |
| `attribute` | 432 | `root`×432 | ✅ READ | `affinities.js`, `battle_turn.js`, `braids.js` |
| `axes` | 432 | `root`×432 | ✅ READ | `affinities.js`, `armory.js`, `borncontract.js` |
| `description` | 432 | `root`×432 | ✅ READ | `affiliation.js`, `art.js`, `authormode.js` |
| `id` | 432 | `root`×432 | ✅ READ | `activecrafts.js`, `affiliation.js`, `affinities.js` |
| `intensity` | 432 | `root`×432 | ✅ READ | `battle_turn.js`, `canon.js`, `claims.js` |
| `narrationHints` | 432 | `root`×432 | ✅ READ | `battleprompt.js`, `battlescene.js`, `braids.js` |
| `notFor` | 432 | `root`×432 | ✅ READ | `braids.js`, `entityDetail.js`, `generate.js` |
| `operativeAxis` | 432 | `root`×432 | ✅ READ | `craftmechanics.js`, `progression.js` |
| `plainly` | 432 | `root`×432 | ✅ READ | `battlescene.js`, `casefile.js`, `company.js` |
| `tier` | 432 | `root`×432 | ✅ READ | `activecrafts.js`, `backfill.js`, `battle_turn.js` |
| `tradition` | 432 | `root`×432 | ✅ READ | `affiliation.js`, `arceffects.js`, `art.js` |
| `tree` | 432 | `root`×432 | ✅ READ | `art.js`, `backfill.js`, `braids.js` |
| `bounds` | 430 | `root`×430 | ✅ READ | `death.js`, `gm.js` |
| `challengeTypes` | 417 | `root`×417 | ✅ READ | `journeyroad.js` |
| `energyCost` | 414 | `root`×414 | ✅ READ | `battle_turn.js`, `braids.js`, `capabilities.js` |
| `levelReq` | 408 | `root`×408 | ✅ READ | `backfill.js`, `braids.js`, `company.js` |
| `shape` | 405 | `root`×405 | ✅ READ | `battleprompt.js`, `battlescene.js`, `capabilities.js` |
| `nativeOrCombination` | 397 | `root`×397 | ✅ READ | `braids.js`, `functions.js`, `practice.js` |
| `duration` | 330 | `mechanic`×330 | ✅ READ | `activecrafts.js`, `capabilities.js`, `claims.js` |
| `magnitude` | 319 | `mechanic`×319 | ✅ READ | `capabilities.js`, `conditions.js`, `craftmechanics.js` |
| `rankDeltas` | 283 | `root`×283 | ✅ READ | `craftmechanics.js` |
| `note` | 240 | `mechanic`×240 | ✅ READ | `art.js`, `assignments.js`, `authormode.js` |
| `effectTags` | 190 | `root`×190 | ✅ READ | `battleprompt.js`, `braids.js`, `martial.js` |
| `scope` | 155 | `mechanic`×155 | ✅ READ | `capabilities.js`, `claims.js`, `craftmechanics.js` |
| `targets` | 149 | `mechanic`×149 | ✅ READ | `capabilities.js`, `craftmechanics.js`, `melee.js` |
| `gated` | 113 | `root`×113 | ✅ READ | `borncontract.js`, `generate.js`, `gm_registry.js` |
| `damageType` | 110 | `mechanic`×110 | ✅ READ | `craftmechanics.js`, `damagetypes.js`, `gm.js` |
| `dice` | 105 | `mechanic`×105 | ✅ READ | `battle_turn.js`, `capabilities.js`, `craftmechanics.js` |
| `crit` | 93 | `mechanic`×93 | ✅ READ | `craftmechanics.js`, `encounters.js`, `foresee.js` |
| `range` | 81 | `mechanic`×81 | ✅ READ | `capabilities.js`, `craftmechanics.js`, `localground.js` |
| `backlashRung` | 80 | `root`×20 `tree`×60 | ✅ READ | `progression.js` |
| `plus` | 73 | `mechanic`×73 | ✅ READ | `battle_turn.js`, `craftmechanics.js`, `damagetypes.js` |
| `schemaVersion` | 66 | `root`×66 | ✅ READ | `canon.js`, `codex.js`, `devreport.js` |
| `wardTypes` | 55 | `mechanic`×55 | ✅ READ | `activecrafts.js`, `damagetypes.js`, `gm.js` |
| `folkAccessible` | 47 | `root`×47 | ✅ READ | `state.js` |
| `marginFloorPer` | 45 | `mechanic`×45 | ✅ READ | `craftmechanics.js` |
| `learnedAt` | 43 | `root`×43 | ⚠️ CI-ONLY | _3 test/script only_ |
| `soak` | 33 | `mechanic`×33 | ✅ READ | `battle_turn.js`, `craftmechanics.js`, `damagetypes.js` |
| `canon` | 32 | `root`×32 | ✅ READ | `art.js`, `atwork.js`, `canon.js` |
| `soakRank` | 32 | `mechanic`×32 | ✅ READ | `skill_battle.js`, `app.js` |
| `meaning` | 31 | `mechanic`×31 | ✅ READ | `casefile.js`, `field.js`, `gm.js` |
| `sense` | 31 | `root`×31 | ✅ READ | `activecrafts.js`, `battle_turn.js`, `choosing.js` |
| `powerMix` | 28 | `root`×28 | ⛔ DARK | — |
| `stage` | 27 | `tree`×27 | ✅ READ | `arceffects.js`, `art.js`, `authormode.js` |
| `subAttribute` | 27 | `root`×27 | ✅ READ | `affinities.js`, `battle_turn.js`, `choosing.js` |
| `mind` | 26 | `tree.mechanic`×12 `mechanic`×14 | ✅ READ | `activecrafts.js`, `atwork.js`, `battle_turn.js` |
| `push` | 26 | `mechanic`×26 | ✅ READ | `activecrafts.js`, `affinities.js`, `arceffects.js` |
| `powerLook` | 24 | `root`×24 | ✅ READ | `battlescene.js`, `sheets.js`, `app.js` |
| `backlash` | 23 | `root`×23 | ✅ READ | `gm.js`, `app.js` |
| `conserveSuppresses` | 23 | `root`×23 | ✅ READ | `app.js` |
| `imposes` | 21 | `tree`×21 | ✅ READ | `capabilities.js`, `craftmechanics.js`, `melee.js` |
| `traditionV2` | 21 | `root`×21 | ⛔ DARK | — |
| `schoolAffinity` | 18 | `root`×18 | ✅ READ | `app.js` |
| `touchTier` | 18 | `root`×18 | ✅ READ | `capabilities.js` |
| `upkeep` | 18 | `root`×18 | ✅ READ | `caravan.js`, `combatants.js`, `holdings.js` |
| `obscure` | 16 | `root`×16 | ✅ READ | `encounters.js`, `npcsheet.js`, `skill_battle.js` |
| `ongoingHarm` | 15 | `tree`×15 | ✅ READ | `capabilities.js`, `craftmechanics.js`, `skill_battle.js` |
| `variance` | 15 | `mechanic`×15 | ✅ READ | `craftmechanics.js`, `app.js` |
| `area` | 14 | `mechanic`×14 | ✅ READ | `capabilities.js`, `craftmechanics.js`, `gm.js` |
| `damageMix` | 13 | `mechanic`×13 | ✅ READ | `damagetypes.js` |
| `taughtBy` | 13 | `root`×13 | ✅ READ | `companions.js`, `gm.js`, `npcsheet.js` |
| `sectFlavour` | 12 | `root`×12 | ✅ READ | `progression.js` |
| `interceptDamage` | 11 | `tree`×11 | ✅ READ | `battle_turn.js`, `intercept.js` |
| `companionId` | 9 | `root`×9 | ✅ READ | `choosing.js`, `companionlives.js`, `companions.js` |
| `companionTaught` | 9 | `root`×9 | ✅ READ | `progression.js`, `reconcile.js`, `state.js` |
| `antisoakImposed` | 8 | `mechanic`×2 `tree`×6 | ✅ READ | `capabilities.js`, `skill_battle.js` |
| `evasion` | 7 | `mechanic`×7 | ✅ READ | `craftmechanics.js`, `skill_battle.js`, `app.js` |
| `evasionRank` | 7 | `mechanic`×7 | ✅ READ | `skill_battle.js` |
| `namedCurrent` | 7 | `root`×7 | ⛔ DARK | — |
| `penetration` | 6 | `mechanic`×6 | ✅ READ | `capabilities.js`, `craftmechanics.js`, `skill_battle.js` |
| `peril` | 6 | `root`×6 | ✅ READ | `art.js`, `gm.js`, `spectrum.js` |
| `persistUntilHealed` | 6 | `tree`×6 | ✅ READ | `battle_turn.js`, `capabilities.js`, `conditions.js` |
| `requiresSelf` | 6 | `mechanic`×6 | ✅ READ | `skill_battle.js` |
| `powerSubjects` | 5 | `root`×5 | ✅ READ | `sheets.js`, `app.js` |
| `summon` | 5 | `root`×5 | ✅ READ | `choosing.js`, `combatants.js`, `encounters.js` |
| `wildVariance` | 5 | `root`×5 | ✅ READ | `resolve.js`, `app.js` |
| `backlashRungNone` | 3 | `root`×3 | ✅ READ | `progression.js`, `app.js` |
| `companionStageName` | 3 | `tree`×3 | ⛔ DARK | — |
| `interceptCondition` | 3 | `tree`×3 | ✅ READ | `battle_turn.js`, `intercept.js` |
| `projectThreshold` | 3 | `root`×3 | ✅ READ | `projects.js` |
| `projectTicks` | 3 | `root`×3 | ✅ READ | `projects.js` |
| `reachesDepth` | 3 | `mechanic`×3 | ⛔ DARK | — |
| `read` | 3 | `root`×1 `tree`×2 | ✅ READ | `art.js`, `atwork.js`, `battle_turn.js` |
| `requiresPoles` | 3 | `mechanic`×3 | ✅ READ | `braids.js` |
| `directsSubstrate` | 2 | `tree`×2 | ⛔ DARK | — |
| `downtime` | 2 | `root`×2 | ⚠️ CI-ONLY | _1 test/script only_ |
| `innatePrecursor` | 2 | `root`×2 | ✅ READ | `progression.js`, `app.js` |
| `ongoing` | 2 | `mechanic`×2 | ✅ READ | `craftmechanics.js`, `gm.js`, `gm_registry.js` |
| `opensAccess` | 2 | `tree`×2 | ✅ READ | `progression.js` |
| `pierce` | 2 | `tree`×1 `mechanic`×1 | ✅ READ | `capabilities.js`, `skill_battle.js` |
| `accord` | 1 | `root`×1 | ✅ READ | `combatants.js`, `progression.js`, `state.js` |
| `awaitingEngine` | 1 | `mechanic`×1 | ⛔ DARK | — |
| `carriesEmotion` | 1 | `mechanic`×1 | ⛔ DARK | — |
| `clearsConditions` | 1 | `mechanic`×1 | ⛔ DARK | — |
| `emotions` | 1 | `mechanic`×1 | ⛔ DARK | — |
| `grantsAction` | 1 | `mechanic`×1 | ✅ READ | `app.js` |
| `killCost` | 1 | `mechanic`×1 | ✅ READ | `skill_battle.js` |
| `penetrationNote` | 1 | `mechanic`×1 | ⛔ DARK | — |
| `progression` | 1 | `root`×1 | ✅ READ | `authormode.js`, `backfill.js`, `battle_turn.js` |
| `questions` | 1 | `mechanic`×1 | ✅ READ | `casefile.js`, `continuity.js`, `gm_registry.js` |
| `reflectCondition` | 1 | `tree`×1 | ✅ READ | `intercept.js` |
| `resistDrop` | 1 | `mechanic`×1 | ⛔ DARK | — |
| `status` | 1 | `root`×1 | ✅ READ | `art.js`, `assignments.js`, `authormode.js` |
| `theNames` | 1 | `root`×1 | ⛔ DARK | — |
| `timeReach` | 1 | `mechanic`×1 | ⛔ DARK | — |
| `trails` | 1 | `mechanic`×1 | ✅ READ | `gm.js`, `journeyplan.js`, `recovery_snapshots.js` |
| `type` | 1 | `mechanic`×1 | ✅ READ | `activecrafts.js`, `battle_turn.js`, `battlescene.js` |
| `uses` | 1 | `mechanic`×1 | ✅ READ | `backfill.js`, `choosing.js`, `corrections.js` |
| `wornBenefits` | 1 | `mechanic`×1 | ✅ READ | `undeath.js` |
<!-- ATLAS:END -->

---

## ⚠️ `arc.scale` — A LADDER WITH NO ENGINE CONSUMER, ON PURPOSE

**Authored 2026-08-29. The schema's ladder is `local · regional · continental · world · cosmic`.**
⛔ **NO ENGINE CODE BRANCHES ON IT.** Grepped: not one comparison against `"cosmic"` or `"continental"`
anywhere in `engine/` or `app.js`. It reaches the model as prose in the arc payload and nowhere else.

⚠️ **THIS IS RECORDED SO NOBODY LATER ASSUMES IT RANKS ANYTHING.** It is authoring discipline and prompt
context — which is a real job — but a reader looking for *"the cosmic arc outweighs the regional one"*
will not find that rule, because it does not exist yet.

✅ **AND TWO THINGS THAT LOOK LIKE ITS CONSUMERS ARE NOT.** Both were checked before this was written:

- **`wake.js` `WAKE_GEN_SCALES` (`world` · `tradition` · `regional`) does NOT drop cosmic arcs.** A wake's
  scale comes from `quest.tier`, falling back to `"world"` whenever an arc effect applied — **never from
  `arc.scale`**. ⚠️ I was one step from reporting that a cosmic arc's wake could never fire.
- **`pickExamples()`'s `.slice(0, 2)` is not a delivery cap.** It selects two *few-shot examples* of what
  an arc looks like. `arceffects.js` iterates all twelve, unsliced.

⛔ **BOTH ARE THE SAME LESSON: a name that looks like a consumer is not a consumer.** The sixth way
"unread" lies, and the reason a finding is not a finding until the reader has actually been read.

## ⛔ A SEVENTH WAY "UNREAD" LIES — AND ITS MIRROR

**Added 2026-08-29 (Aevi).**

⚠️ **The six ways above all describe a field that is AUTHORED and not read. There is a mirror failure and it
is worse, because no audit of the content can see it:**

⛔ **A READER THAT EXISTS FOR A FIELD NOTHING CAN AUTHOR.**

| field | reader shipped | schema told | result |
|---|---|---|---|
| `mechanic.damageMix` | CCODE-281 | ⛔ **never** | the first craft to use it was REJECTED |
| `tree[].interceptDamage` | CCODE-260 | ⛔ **never** | `intercept.js` sat dark for months |
| `mechanic.ongoingHarm` | the tier-marker work | ⛔ **never** | ⚠️ read by `capabilities.js` as a TIER MARKER; first craft to author one was rejected |

**Both readers carried a note saying *"build the reader, default the dial to a no-op, LET CONTENT TURN IT
ON."*** ⚠️ **Content could not.** ⛔ **A closed schema turns an undeclared field into a validation error, so
the author gets a rejection rather than a feature.**

✅ **THE TEST: for every engine reader that names an authored field, does `ability.schema.json` declare it?**
⚠️ **This is checkable and nothing checks it.**

## ⛔ THE TWO AXIS VOCABULARIES — NAMED, BECAUSE COUNTING THEM IS WHY THEY GET CONFUSED

**Added 2026-08-29. Erik: *"maybe you shouldn't use these kind of references — 'which is the nine, not the
nineteen'."*** ⚠️ **He is right: two lists distinguished only by a COUNT carry no meaning, and I confused
them one step after correcting a mistake caused by the same confusion.**

| ⛔ call it | what it is | where | contains |
|---|---|---|---|
| ⛔ **KINDS OF IMPROVEMENT** | ⚠️ **what a RANK BUYS, in the player's terms** | `tree[].gainAxes` | `range` `duration` `damage` `scope` `targets` `quality` `autonomy` `conditions` `tempo` |
| ⛔ **ENGINE FIELDS** | ⚠️ **field names the engine can do ARITHMETIC on** | `rankDeltas[].axis`, `operativeAxis.mechanical` | `damage` `healing` `duration` `range` `area` `targets` `soak` `soakRank` `penetration` `magnitude` `setup` `push` `variance` `evasion` `evasionRank` `requiresAttention` `autonomous` `damageType` `unmakeRank` |

⛔ **THE TEST THAT TELLS THEM APART, AND IT IS NOT THE LENGTH:**

- **Is it something a PLAYER would say a rank gave them?** → **KINDS OF IMPROVEMENT.** *"It lasts longer",
  "it hits more people", "it's better."*
- **Is it a FIELD ON THE MECHANIC BLOCK that holds a number?** → **ENGINE FIELDS.** ⚠️ `soak`, `evasionRank`
  and `penetration` are not things a player says; they are things the engine multiplies.

⚠️ **THEY OVERLAP AND THAT IS FINE** — `damage`, `duration`, `range` and `targets` are in both, because
they are both a kind of improvement AND a field. ⛔ **`quality` is ONLY an improvement; `soak` is ONLY a
field.** **A rank that raises soak declares the IMPROVEMENT `quality` and the ENGINE FIELD `soak`, in two
different places, and both are correct.**
