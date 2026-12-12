# SPEC: Said and shown, so lies and mysteries can be played

Aevi, PO; Klee's proposal (P27); Erik, 2026-12-12 16:32: *"we need lies and mysteries! Think of the darkness powers... telling lies so convincing they become true... we need to do this and we need to do it well."*

Status: **ready for CCode, session 1 first.** Erik settled §7's three questions at 16:48.

---

## 1. Why (Klee)

[K] Right now the game can't tell testimony from evidence. `establishedFacts` is one list, and the GM is told every line in it is "permanent truth" (`engine/gm.js` FCT). When Marr says "you left the leaf on my counter", the record files it the same way it files a body on the floor. So if the GM forgets something, or a person lies, the record takes it as true and builds on it. F28 and F46 were both that.

[K] Fix the record and three things open up:
- **Lies and mistakes are playable.** A witness can be wrong, a merchant can lie, and a story told for years can turn out false without the world breaking.
- **The truth and falsehood peoples mean something.** Verity, Plain Seeing, Prism Sight and Revealing Burn are crafts for seeing through lies; today there's nothing for them to grip. Falsecraft, Made Truth and Necessary Fiction make lies stick, and Necessary Fiction is "a fiction so complete it becomes, for a time, functionally true because all act upon it". The world already says belief sustains the Veil (SNG-602). A lie enough people act on is a force in this world, and the record should be able to hold that.
- **The player judges.** Whose word you trust becomes your call, not the GM's.

[K] The cost: every fact has to say where it came from, and the GM has to be told the difference every turn. That's the price of mysteries.

---

## 2. The record

Each `establishedFacts` entry gains these fields. Every existing entry reads as `basis: "shown"`, so no save changes meaning.

| Field | Values | Meaning |
|---|---|---|
| `basis` | `shown` · `said` · `held` | **shown**: the story put it in front of the character. **said**: someone claimed it. **held**: false (or unproven), but made to work as true by a craft or by belief (§4). |
| `saidBy` | person id, with the name kept beside it | Who claimed it. Needed when `basis` is `said`. |
| `truth` | `true` · `false` · `open` | **GM-private.** Decided when the claim is made, if the speaker knows; `open` only for rumour and genuine uncertainty. Once set, it is never changed to suit the plot. |
| `speakerBelieves` | `true` · `false` | A lie (`false`) or an honest mistake (`true`). Lets a Verist read the person as well as the claim. |
| `status` | `open` · `confirmed` · `refuted` · `exposed` | What has happened to the claim since. A refuted claim stays in the record ("Marr said X; it wasn't so"). It is never deleted, because "who lied to me" is the point. |
| `heldBy`, `madeBy`, `breaksIf` | for `held` only | Who acts on it, which craft or person made it hold, and the one thing that would break it (a Verist's word before witnesses, the real ledger found, the bearer dying). |

**Rule: the player never sees `truth` until play reveals it.** It is for the GM's consistency only. If the GM knows Marr is lying, it can keep him lying the same way three scenes later.

---

## 3. What the GM is told, every turn

`factsForGM` renders three blocks in place of one:

1. **WHAT IS TRUE**: the `shown` facts, unchanged.
2. **WHAT PEOPLE CLAIM**: each `said` fact as "Marr says: …", with its status. Under it, in a line marked GM-only: "(you know this is false, and he knows it)". The rule to the GM: narrate a claim as a claim. Never let a later telling treat it as true, unless a beat shows it.
3. **WHAT IS HELD TRUE**: the `held` facts. People in the world act as if each is true. Say who holds it, and that it breaks if `breaksIf` happens.

New `factUpdates` ops (the parser keeps `add` and `resolve` working as now):
- `claim {text, saidBy, truth, speakerBelieves}`: a person said it.
- `confirm {id}`: a beat showed it; it moves to `shown` and `status: confirmed`.
- `refute {id, how}`: shown false; `status: refuted`, and the claim stays.
- `expose {id, by}`: a truth craft saw through it (§4).
- `hold {id, by, heldBy, breaksIf}`: a falsehood craft made it hold (§4). The engine checks the craft.
- `collapse {id, how}`: a held fact broke, back to `refuted`, with consequences the GM narrates.

---

## 4. The crafts (the reason to build this well)

**Seeing through: the truth side.** Verity, Plain Seeing, Prism Sight, Revealing Burn, Thingcraft, Read the Room, Appetite-Sense, and anything with the `reveal` function used on a person or a claim. When one succeeds in a scene with an open claim in it, the engine hands the narrator that claim's `truth` and `speakerBelieves` for that turn only, and the GM must show it. "He's lying" and "he believes it and he's wrong" read differently. A crit can expose a `held` fact. Unsurvivable Fact is the Verist capstone for exactly that.

**Making it stick: the truth side too.** Standing Word and Established Fact make a true thing undeniable. They can turn a `said` + `truth: true` claim into `shown` before witnesses, so a person in the story can no longer deny it.

**Making lies hold: the falsehood and darkness side.**
- **Falsecraft** (Veilwright II): a lie told well enough to hold for one person, for a scene. The record gets a `said` fact with `truth: false`, and the target acts on it.
- **Wrong Reality** (Veilwright II): one person's false read of what's happening, enough to cost them.
- **Made Truth** (Veilwright III): "a reality so complete it functions as real". A `held` fact, local, held by those present.
- **Necessary Fiction** (Veilwright V): "functionally true because all act upon it". A `held` fact that can reach the shared world (§5), with real `breaksIf` stakes.
- **Harbor** (Umbral II): hides a truth so even a knowing searcher can't find it. A `shown` fact can be made `hidden` to everyone but the hider, so a truth craft gets a defence roll against it.
- **Uttered Name** (Umbral IV): a name that is true because it was given from the other side. A `shown` fact the character couldn't have learned.

**How far a held lie reaches is read from the craft, not set by a rule here** (Erik, 16:48: *"the skills reach should be read or inferred from the power of the skill and its rank up descriptions"*). The crafts already say it:
- Falsecraft r2: "an untruth that HOLDS UNDER SCRUTINY". Falsecraft r3: "FALSEHOOD AT SCALE: a deception a whole PEOPLE believes".
- Made Truth r2: changes "what people DO and CHOOSE now". Made Truth r3: "OPERATES AT FULL FIDELITY… whether or not anyone is looking".
- Necessary Fiction: "FUNCTIONS AS TRUE for as long as it goes unexamined".
- Each has `mechanic.scope` and `mechanic.duration`.
- Intensity changes it too: conserve "dissolves when unattended" or "leaves no trace when it falls"; surge "THE WIELDER DRIFTS FALSEHOOD-HOT".

So the `hold` op records a `reach` (one person · those present · a place · a people · the world) and a `lasts`, and the engine checks both against the craft at the character's rank and chosen intensity. That's the same envelope as the ABILITY LAW block the GM already gets ("what each ability CAN do at the character's rank"). A hold past the craft's reach is cut down to it, and the cut is logged. When the craft ranks up through use, its lies reach further.

**The rule that keeps it fair:** a craft makes a lie hold only when the engine has rolled that craft for that act (the CCODE-746 seam: "the craft you pick is what is rolled"). The GM can't turn a lie into a held truth on its own say-so, and a player can't by typing "I lie really well".

---

## 5. Across players (later, but decided now so session 1 doesn't box it in)

- Only `shown` facts, and `held` facts whose **reach, read from their craft, goes past the scene** (a people or the world), go into the shared world (`world/canon`, `world/ledger`). Falsecraft at rank 3 qualifies, and so does Necessary Fiction. One player's NPC lying must never become everyone's truth.
- A held fact that travels carries its `breaksIf`. Another player's Verist can be the one who breaks it, which makes a real story between players.
- Rumour is the slow version: a `said` fact with `truth: open` that the world tick spreads. Rumour waits until sessions 1–4 hold up in play.

---

## 6. Sessions, in order (one goal each)

| # | Goal | Done when | Rollback |
|---|---|---|---|
| 1 | **The record and the GM's three blocks.** `basis`/`saidBy`/`truth`/`speakerBelieves`/`status` on facts; ops `claim`, `confirm`, `refute`; `factsForGM` renders three blocks; old facts read as `shown`. | Marr's line from Vell turn 21, replayed: recorded as `said` by Marr; the next telling still treats it as his claim; a beat that shows the leaf flips it to `shown`. Tests: schema census, the ops, the render. No save migration needed. | Revert the commit; old facts are untouched. |
| 2 | **Seeing through.** A truth-craft success hands that claim's `truth` to the narrator for the turn; `expose` op. | Vell uses Verity on a lying NPC: the telling shows the lie, the record shows `exposed`, and on the next turn the NPC knows he's been seen. A `speakerBelieves: true` mistake reads as a mistake, not a lie. | Revert; claims stay as session 1 left them. |
| 3 | **Making lies hold.** `hold` and `collapse`, gated on a rolled falsehood craft (Falsecraft, Made Truth, Necessary Fiction); `reach` and `lasts` checked against the craft at its rank and intensity (§4); `heldBy`/`breaksIf`; Harbor's hidden fact. | A Veilwright's Made Truth holds in the scene and the next one; another character acts on it; `breaksIf` happening collapses it with a consequence. A typed "I lie really well" with no craft rolled gets a `said` claim, never `held`. | Revert; held facts read as `said` + `truth: false`. |
| 4 | **The player sees it.** Codex, with plain labels (Erik, 16:48): under a person, "(claim) Marr says: …"; refuted ones "(claim, wasn't so)"; exposed ones "(lie, seen through)"; held ones "(held true)"; no GM-private truth shown. **UI check at 1264 and 390 px before done.** | Vell's codex on Marr shows his claims apart from what she saw, and nothing reveals `truth` early. | Revert the view; the record stays. |
| 5 | **The shared world.** Only `shown` facts, and `held` facts whose reach goes past the scene, reach canon and the ledger, with `breaksIf`. | A claim never reaches `world/canon`; a rank-3 Falsecraft or a Necessary Fiction does, with its break condition; another player's Verist can break it. | Revert; nothing new reaches canon. |

Each session: new write paths covered by tests; `docs/HOW_IT_WORKS.md` and the GM prompt docs updated; STATE and release notes as usual. Mysteries authored on top (a quest with a hidden truth and red-herring claims) is a content pass for me after session 3.

---

## 7. Decided by Erik, 16:48

1. **The GM fixes the truth when the claim is made**, always, when the speaker knows; `open` only for rumour. Once set, never changed to suit the plot.
2. **A lie's reach is read from its craft:** its power, rank-up descriptions, scope, duration and intensity (§4). No fixed rule per craft.
3. **Plain labels in the codex** (session 4).
