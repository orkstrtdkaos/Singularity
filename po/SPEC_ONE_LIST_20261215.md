# The one list (spec §23)

*Aevi, 2026-12-15. Made from CCode's audit (`po/AUDIT_20261214.md`: 1,133 rows from seven sources, of them 167 open and 178 partly built), CCode's own top ten, the playtest log, and the architecture spec through §27. I checked ten of the audit's "built" rows against the code myself, and all ten held.*

**This list replaces the backlogs as the place to look.** The old files stay as history. Every item names its audit row so the evidence is one click away.

**How the order was made.**
1. **First, where the game says something that isn't true:** a doc, a screen or a rule that disagrees with the code, or a player shown something false. These come first because every later fix gets built on top of them.
2. **Then what's half built,** mostly from the last three days, while it's fresh.
3. **Then what's already ruled and just needs building.**
4. **Then the long arc** from the summer roadmaps.

Erik's decisions are in a section of their own (§6). Each one carries my lean, marked [A], so a quick "yes" unblocks the row.

**How to work it.** CCode builds from the top of §1 down, one item per handoff, and writes the version beside the item here when it ships. Anything that needs Erik's word skips ahead to the next item rather than waiting. The lower layer wins: an item is done when the code or a gate shows it, not when a note says so.

---

## 0 · The order from here (Erik agreed 2026-12-16 11:45: "agree on order")

The list went stale within a day: CCode stopped writing versions beside items, and new work landed in the spec and the playtest log instead. This section re-sets the order and folds that new work in. The sections below stay as the detail.

1. **The process keeper** (`po/SPEC_process_keeper.md`). It's small, and it's what keeps this list current: K3 blocks a ship that doesn't write its version here. It goes first so everything after it stays honest without anyone remembering. *Status:* waiting on CCode's review (Erik's 12-16 rule: CCode reviews every spec first, builds it if it's clean, and sends issues back to Aevi).
2. **What players see that isn't true.**
   - The four items left in §1: the forced sense pick (D1), `last_gift` (C37), the rank name in the GM's voice (F267), and the 2.0 claim (Erik's word, §6.6).
   - Then the open rows in the backlog table of `po/PLAYTEST_aevi.md`: P1 rows before P2, P2 before P3. Check each against main first. Some are already fixed without their row saying so. For example, P129 ("the answer was told, and thrown away") was built in CCODE-913, and its row doesn't say so yet.
3. **Pictures.**
   - §2.2, everything has a reference: Vell's face first.
   - §2.3, the picture rules on every picture.
   - Spec §28.2, the painters: ruled 12-16 and queued for CCode's review. The two drifted energy-map backdrops (Stillhold, Threnodists) are Aevi's lines to fix.
4. **Death as an event** (spec §29), **then trust, fear, love and duty** (spec §30, which is CCode's to time and shape).
5. **The long arc** (§4 below), starting with players changing the world.

**Parked by this order:**
- §2.4, plain words layer 2: its approval batches need Erik's sittings.
- §2.5, the prompt-slot A/B: it needs a measured 20-turn run.

Neither changes what a player feels yet. Picked up when 1 to 4 are through.

**Shipped since the list was made, so nothing reads as open:**
- Spec §28.1 (2.39.8, CCODE-863)
- Spec §31 (2.39.10, CCODE-865)
- Spec §32 (CCODE-913; Erik's redraw of the Choirmaster fight is the live check)
- §2.7 (CCODE-905 to 907)
- §5 (CCODE-908)

## 1 · Where the game says something that isn't true

**1.1 Settings ticks three things a player doesn't have** (F261). ✅ **2.39.2** (CCODE-849) · ⬜ not yet seen live (S47: developer play really runs all three, so it couldn't be seen there). The page shows "People who think for themselves", "The Canon keeper" and "Each telling checked" as switched on, but minds run only in developer play. Show what's actually on for this player. This is first because a player reads it as a promise.

**1.2 The header forgets the room** (F273, P91; F266, P90). ✅ **2.39.4** (CCODE-851; F266 in 2.39.2) · Seen live: S47 (F266), S51 and S52 (F273, and going inside with a room on the header). The GM names the room and the header drops it on the next beat, or flickers between "Tide Steps" and "the sealed slot" while the character kneels in one spot. The fix is: the GM's named room wins, and an absent `room` keeps the last one.

**1.3 A want that is only a letter** (F270, P92). ✅ **2.39.4** (CCODE-852) · ⬜ not yet seen live. The regard judge stored a quest's letter "A" as what someone wants, and `readRegard` accepts any words. Reject a want that isn't words about the person.

**1.4 The case file gives the GM the whole answer** (§18, audit 7). ✅ **2.39.4** (CCODE-853) · ⬜ not yet seen live (the answer still reached the GM by the herring until CCODE-886; that's P107). `casesForGM` hands over the answer whole, not just the parts earned through the keeper. Spec §18 is why the answer is hidden: a GM that holds it leaks it. Pass only what's been earned.

**1.5 The public face isn't read through the rating lens** (25.3, audit 1). ✅ **2.39.4** (CCODE-854) · Seen live: S51 (the World tab at Aevi's rating; nothing needed dialling down, so as far as it can be seen). The shared world shows a `publicFace` that was never passed through the rating lens. Family tables can see it, so this is a safety row.

**1.6 Docs that say "built" where the code disagrees** (audit, "Where a doc says built"):
- **Each return costs more** (B25). ✅ **2.39.9** (CCODE-864) · ⬜ not yet seen live. A successful retrieval never raises `priorRaisings`. Make `resolveRetrieval` raise it, as HOW_IT_WORKS §6 says. (CCode #5, checked.)
- **The R21 ceilings** (D32). ✅ **2.39.9** (CCODE-864) · ⬜ not yet seen live. The code gives acquired 1, secondary 3, tertiary 2 and far uncapped. The ruling is acquired 2, secondary 4, tertiary 3 and far 2. The code moves to the ruling. (CCode #2, checked.)
- **Novel use lowers the chance** (D15, R7). ✅ **2.39.9** (CCODE-864) · Seen live: S53 ("How far past the craft" with its three prices; F316 came of it). The ruling says it never does. Move the cost to energy and the crit band by stretch tier, which also unblocks Wits 4/10. (CCode #3.)
- **The forced sense pick** (D1). ✅ **2.44.6** (CCODE-1104: R3's sense, chosen at the craft step from the primary domain's senses, in place of the people's own) · ⬜ not yet seen live. HOW_IT_WORKS §1b promises it, and creation has no such step. Build sense, a danger response and 2 chosen. (CCode #4.) *CCode, 12-17: only the sense is ruled (R3). The danger response and "four in all" are the spec's §2c proposal, which was never ruled, so they wait on Erik.*
- **Redoing creation can't change the primary** (SNG-067). ✅ **2.39.6** (CCODE-859) · Seen live: S52 (in the sandbox, at 1264 and 390 px). A commit says it was fixed, but the line is still there. Fix it and add the gate. (CCode #7.)
- **Six crafts' prose still harms allies** (C25): ✅ **2.39.6** (CCODE-860) · ⬜ not yet seen live. `grey_ground`, `reaping_sickle`, `slow_cup` and three more. This is content. (CCode #6.)
- **`last_gift`** (C37) ✅ **2.40.2, 2.40.5, 2.40.16** (CCODE-945, 948, 967: a `last_gift` death op gives the hour's action; a draught or their own healing craft can save them) · ⬜ not yet seen live (marked by CCode 12-17). It was marked fixed but was still a magnitude-6 bolster. Make the action grant mechanical.
- **Afterlings and cocoons** (B10). ✅ **2.39.6** (CCODE-858) · ⬜ not yet seen live (no Afterling met). The doc says an Afterling has no cocoon, but the code ages every kind through cocoon phases. Make the code match the doc.
- **Lash-out** (B24). ✅ doc marked **2.39.6** (CCODE-861) · ⬜ not yet seen live (a line in a doc; there's nothing to see in play). SYSTEM_SPEC §48.10 says built, but no fight path resolves the strike. Mark the doc "not built" now; the strike waits on Erik's death rulings (§6.4).
- **`SPEC_npc_level_balance`** ✅ header fixed **2.39.6** (CCODE-861) · ⬜ not yet seen live (a doc's header; there's nothing to see in play). It says built in its header, but its §2d floor has no code. Fix the header now; the floor waits on Erik's N (§6.2).
- ~~**"2.0 is this cluster, whole"** (25.7).~~ **Struck: Erik, 2026-12-16 15:34 ("ok" to striking it).**

**1.7 Instructions the GM gets twice.** ✅ **2.39.2** (CCODE-849, rule 8 and the recovery guide) · ⬜ not yet seen live; the alias stays, see `po/CCODE_20261215_one_list_2.md`. Rule 8 and the recovery guide still tell the GM to report time in `timeAdvanceHours`, and the app reads that only as an old alias. Point both at `timeOps` and retire the alias. (CCode #1, checked.)

**1.8 Recipes that name crafts which no longer exist.** ✅ **2.39.5** (CCODE-855) · ⬜ not yet seen live (no recipe used in play yet). Nine recipes still name `soma`, `noesis`, `logos`, `strike_basic` and others. Fix them, and add the check that every part resolves, which §20 #12 claims already exists. (CCode #8.)

**1.9 Level Up offers what Repair took away** (U32). ✅ **2.39.5** (CCODE-857) · ⬜ not yet seen live (needs a Repair strip). The cached suggestions survive a Repair strip. (CCode #9.)

**1.10 The island's names overprint on a phone** (F272, P93). ✅ **2.39.5** (CCODE-856) · Seen live: S51 (1519 and 390 px: no two rim names touch, none is cut). At 390 px the rim names pile up on the left. Apply the prototype's "only where there's room" rule to the rim names too.

**1.11 Small truths in the text.** The GM's voice leaks a rank name (F267, ✅ **2.39.60**, CCODE-938: the slip into the character's own name is set back to "you"; the rank name is the GM's own wording of what the sheet shows, so it stays) · ⬜ not yet seen live. Plurals in the news: "The Seraphic Orders's" and "has lost" (F268, ✅ **2.39.2**). "Go back to The Thin Door" is offered inside The Thin Door (F260, ✅ **2.39.2**). Seen live: S47 for F260 (four of five beats wrote a line of The Thin Door, and no "Go back"); F268's plurals ⬜ not yet seen live.

## 2 · Finish what's half built

**2.1 The energy map, steps 4 and 5** (§27).
- **Power pictures through the game's own buttons.** ✅ **2.39.7** (CCODE-862) · Seen live: S54 (the Author page's Power looks section, read; nothing drawn in that run). Give the Author page a "Power looks" section that works like "Reference pictures": each craft with an approved line gets Draw it, Approve and Redraw. That's also the only way the art service will draw them, since it draws only for the game.
- **The lines are mine.** 24 are written (`ErikIAm/docs/aevi_writing/power_looks_batch1_20261215.md`); 408 to go, battle crafts first. Erik approves them in batches. I'll move them into the content as a `powerLook` on each craft.
- **Per-craft in-use data, battle crafts first:** shape, start, landing, colour and timing.

> **Checked against main, 2026-12-16 [A]:** the painter that takes references, legends' sheets, crafts' powers and a player's own reference are built. Item 1 is a button nobody has pressed for Vell (mine), behind the "Pictures that keep a face" feature. Items 2 to 5 and the "after that" lines are not built. A picture holds four references at most. Detail: spec §25c's note.

**2.2 Everything has a reference** (§25c), in this order:
1. Vell's own reference (her face still drifts).
2. Companions, allies and recurring people, auto-kept on their first good picture.
3. Places where scenes happen, approved by Erik.
4. Items that matter (a relic, Quill's book, the Seal).
5. Beasts.

After that: a moment is drawn from its references plus the beat, a missing reference is drawn before the moment, and every picture is checked after drawing against its references. Done when Vell's next three moments show her approved sheet and a revisited place looks the same.

> **Checked against main, 2026-12-16 [A]:** true as written. All three rules are built for fights and for nothing else. Detail and where I'd put them: spec §25's note.

**2.3 The rules for pictures, on every picture** (§25, rules 2, 3 and 5). Portraits and moments still get none of them: describe what is, name the proportions, look before keeping.

**2.4 Plain words, layer 2** (§22). A Haiku reader proposes a plain rewrite for each flagged line: the 1,188 craft flags and the 1,406 world lines. Erik approves in batches (§6.1).

**2.5 Prompt slots, finished** (§17).
1. Run the 20-turn delta log and the A/B on the real GM, and write it up.
2. Erik picks the default.
3. Then the world, scene and state tiers become registry rows (72, 33 and 8 `push` lines today).

**2.6 Measured on Vell's real save** (§16, §18, §18a, §19b). The rest of the half-built §16–§19b rows aren't missing code; they're missing a real run:
- No real-GM run has recorded a short mind yet: Vell's report shows 23 minds asked and no short ones.
- The rope's six beats.
- Whether threads point back.
- Whether questions go cold or move while she's away.

Fold these into the 2-hourly playtest's checklist.

**2.7 Small finishes.** ✅ CCODE-905 to 907 (§20A, §21, §19b, §18; §19's trigger was already built). Marked by Aevi 2026-12-16 from the commit.
- §19: a trigger closes its items the turn the event is told.
- §19b: a posted job comes down when someone else takes it.
- §18: the continuity check reads the prose for clues it invented.
- §20A: the relations `holds`, `about`, `since` and `points back to`.
- §21: a code-or-model mark on each agent in `docs/ontology.json`.
- §20 should name `docs/ontology.json`. It names `content/packs/core/rules/ontology.json`, which made me tell Erik on 12-14 that the file didn't exist.

## 3 · Ruled, waiting to be built

- **Quest stages close on the GM's word alone** (audit 1). Author `requires[]` on stages, starting with the 18 valley quests.
- **"More targets" ranks add no target** (995b). 35 authored ranks step nothing. Step ordinals by 1.
- **Narration and effects can drift apart** (audit 1). Build the linter that the spec's own rule ("edit both") needs.
- **`arc_the_disagreement`** has 0 of 4 stages with effects. Mine to author.
- **Facts from a joint scene reach both saves on leave** (SNG-033, Fix C).
- **Cross-character awareness opt-out** (SNG-037). Privacy, so first in this section after the quest stages.
- **The dials reach the page** (25.6): a live check that R+ and Bluntness change the narration.
- **Origin labels** (SNG-072): render `displayLabel` verbatim.
- **Housekeeping:**
  - a headless boot test;
  - `slugify` out of quests.js;
  - the state.js header;
  - retire `ALERT.md` (950 KB) and `SPEC_BACKLOG.md` as surfaces, since this list is the surface;
  - `pole_signatures.json` read by nothing: mark it unread and keep it for the social contest (§4.3). (CCode #10.)

## 4 · The long arc, in the order I'd take it

1. **Players change the world, and the world answers** (SNG-025 with SNG-024). A player's act spawns a world effect with a duration, a sustain cost and an end, and someone else can take the counter-quest. This is the living-world promise, and §19's clocks are the half that's built.
2. **Shared wakes and shared places** (25.4, plus generated places). Waits on §6.3.
3. **The social contest** (SNG-027): a meter, approaches, fit and patience over several beats, using `pole_signatures`.
4. **Tradition arcs for the other 23 traditions** (25.2). Only Ashwarden has one. Either a generation contract or authored arcs; my lean is to author four by hand first and generate from those.
5. **Downtime** (SNG-029): train toward a craft, tend a relationship.
6. **Romance** (SNG-018): now part of **spec §30** (trust, fear, love and duty; Erik, 2026-12-15). **Not fixed at this place in the order: CCode decides when and how.**
7. **The substrate on the map** (SNG-090). Now that the energy map exists, a map-wide substrate overlay fits beside it.
8. **Generated types** (SNG-020, 25.1): companions, methods, jewels, cyclical events. Waits on §6.5.
9. **Methods, Inscription and innate talents.** Talents wait on §6.5.
10. **An AI player seat** (§23 note). Spec it once §1 is clear (§6.6).

## 5 · Strike

✅ CCODE-908: all 175 rows struck where they stand. Marked by Aevi 2026-12-16 from the commit.

The audit found 38 stale rows and 137 duplicates. CCode marks each in its source file with a strike and a pointer to its audit row, so nobody works an old row again. No code changes.

## 6 · Erik's decisions, ranked by what they unblock

The full list, with every option, is in the audit's "Erik's decisions" section. These are ranked by how much work each one unblocks. **The leans are mine [A]**, offered so a quick yes is possible; none of them is a ruling.

**6.1 Pictures and words, the most work waiting:**
- **The sheets and the fights.** Approve or redraw the ten legend sheets, and judge three redrawn legendary fights and three drawn from sheets. Lean: one 15-minute sitting.
- **The world's flagged lines and the craft flags.** Lean: the Haiku reader drafts, and you approve in batches of 50.
- **The 24 power looks, batch 1.** Your eye on the palette.

**6.2 The shared world** (unblocks §4.1 and §4.2):
- Time mode: per player or one for the world. Lean: one for the world.
- Two players settling one wake: shared aftermath or separate. Lean: shared.
- Generated places: per character or shared. Lean: shared; a place is a place.
- Passive energy regen. Lean: no, and delete the dead key.
- How far below the player someone serving them may stand. Lean: 5.

**6.3 Minds for everyone and the prompt default:**
- When minds go on for non-developers. Lean: after the 20-turn real-GM run in §2.5 shows short minds working.
- Slot order. Lean: wait for that same run.

**6.4 Death and what comes back** (unblocks lash-out, Afterlings and the Given Errand). Lean: "a purpose given" decides narrowing against a stable state, and a shade that becomes someone chooses whether to finish its errand. The rest of the cluster could be one sitting with me.

**6.5 What stays in scope:**
- Innate talents. Lean: drop them for earned aptitudes.
- The Saga. Lean: the Chronicle and the scrollback are it.
- Every tier a generated type. Lean: retire it as a goal and generate the few types play needs.
- Thin regions at about 6. Lean: keep the bar, fill the three thinnest first.

**6.6 Process:**
- ~~The 2.0 claim.~~ Struck (Erik, 2026-12-16 15:34).
- The AI player seat. Lean: spec it after §1 lands.
- `gainAxes`. Lean: retire it as overtaken by CCODE-289.

**6.7 The biggest open design question: what spirit is.** Is it a power system, a property of a craft, a sect across traditions, the substrate under all four powers, or nothing? Five audit rows hang on it, along with the fourth nanite state and folk access. Lean: not a quick call. A session of its own, where I bring the options drawn out.

**Parked, by your word:** odds, costs and pace wait until you open difficulty again (19 rows). Adopting a person (SNG-621) waits too. My lean there, for when it opens, is narrow.

## 7 · Aevi and Erik's own list (data and content, ours to fix together)

Found while building the skill-map prototype (`po/ref/crossing_skill_map/README.md`), 2026-12-16. None of it is CCode's. It's data that disagrees with itself, and each needs our word before anyone draws pictures from it.

- **7.1 The Ashwardens have no seat.** Their locus in `traditions.json` is the unfilled `{{region:the_palelands}}`. The Greyhearth road runs to Greypool (`the_quiet_ground`), so the prototype uses that. Is the seat Greypool, or somewhere in the Palelands?
- **7.2 The Flesh-Temples aren't a place.** The Somatics' seat has a name and no location record. It needs one at about 105°, near the pole.
- **7.3 Two seats are on the wrong side of the world.** The Stillhold is at lon 84 and the Cogitarium at lon 99, but their ring bearings are 270° and 285°. Both are about 186° off, which looks like the two-longitude-conventions trap. Move the seats onto their bearings, the way SNG-676 moved the foothills.
- **7.4 Two foothill folk have no `place`.** In `foothills.json`, god_named and bargainers have none. The lore puts them in Stair Hollow and the Low Market; write that into the file.
- **7.5 Where is Entgrove?** The Crossing's measured layout puts it at 34° (near the Coliseum and the Hundred Markets). `crossing_wards.json` says the Green Ward, at 255°, "runs up to the edge of Entgrove". One of them moves.
- **7.6 The scene kits.** `po/ref/crossing_skill_map/kits.js` gives every tradition a walk from its gate to its seat, with more than one motif (the Masons get scales, quarry terraces, cranes and the stepped Bedrock). They're my proposal [A]. Your eye on them comes before any picture prompts are written.
