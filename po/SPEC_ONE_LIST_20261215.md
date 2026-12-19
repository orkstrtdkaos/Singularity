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

**⛔ NEXT, BEFORE ANYTHING ELSE ON THIS LIST: §10, the glass's full fix and integration** (Erik 2026-12-18 15:07, playing Splarf: *"the new glass globe doesn't show up when i click into his level up path... i want ccode to take the full fix and integration of that next."*)
- **What he hit:** the glass opens only from the Library's button (`renderSkillGlass`). The level-up path, the skill wheel and its ⛰ Island mode (`mountEnergyMap`, `energymap*.js`), still shows the older map. So a player levelling up never meets the glass.
- **The whole of §10, as one piece of work, in this order:**
  1. **The glass is the skill path's map.** It's what the level-up path and the wheel open: Island's place, and the Library button's. It's a module drawn from `CONTENT`, not a frame, and it shows the character's own crafts, what the one gate allows, and their next steps. ✅ CCODE-1150, v2.49.5 (on the level-up page, from the wheel and from the Library; `po/REPLY_ccode_glass.md`) · ⬜ not yet seen live
  2. **Plans go into the save.** ✅ CCODE-1150, v2.49.5 · ⬜ not yet seen live
  3. **You buy from the glass,** at the Library's price, through the same gate. ✅ CCODE-1150, v2.49.5 · ⬜ not yet seen live
  4. **The advisor's pick, with its reason.** ✅ CCODE-1150, v2.49.5 · ⬜ not yet seen live
  5. **Arcs and mysteries come from the save and the world** (the arc state from `world/arcs/world.json`, CCODE-1139). ✅ arcs, CCODE-1150, v2.49.5 · ⬜ not yet seen live · ⬜ mysteries: the glass is ready to be told, and no save keeps any yet
  6. **The jewels, the Marches, and the "everything that heals" chooser.** ✅ jewels and chooser, CCODE-1150, v2.49.5; the Marches, CCODE-1174, v2.52.1 · ⬜ not yet seen live
  7. **Pictures from the shared index, by rating** (crafts, people and seats; Erik 12:31 and 12:34). ✅ CCODE-1150, v2.49.5 (186 crafts, 152 people) · ⬜ not yet seen live
  8. **Then the old map goes:** Island mode and `energymap*.js`, once 2 and 3 work (Erik ruled 06:55). ✅ CCODE-1150, v2.49.5 · ⬜ not yet seen live
  9. **The spin, the crowded middle, and showing arcs where the world stands** (Aevi's look, §10). ✅ CCODE-1150, v2.49.5 (the spin, the arcs) and CCODE-1174, v2.52.1 (the names) · ⬜ not yet seen live
- **Done when:** Erik, playing Splarf, levels up, opens the skill path and sees the glass with Splarf's crafts and next steps. He plans one, buys one, reloads, and both are still there. The arcs show where the world stands, and every craft that has a picture at his rating shows it.

6. **Added 2026-12-18 (Erik, 06:47: "wrap all that up in the current spec… edit that one"; 06:49: the glass and its connections too): yesterday's rulings, in this order.** Each has its own section below; nothing here waits on Erik except the two marked ⬜.
   1. **§8, the dead are come for,** session (a) first: the companion-bond fix, the fallen record and the storyteller told. These are three small changes, and they fix a panel that today shows odds nothing rolls.
   2. **§9, pictures: one format per painter,** then the redraw batch.
   3. **§8 sessions (b) to (f),** in order.
   4. **§10, the skill glass in the game (Q61),** first CCode's review of the code an Aevi session put in at 22:03, then its connections to the game.
   5. **§11, the Creator and the makers:** one door for everything new in the game. CCode shapes and times it with §8, since rescue missions and seal quests are its first customers.
   6. **§12, the Quest Keeper:** one keeper who knows every quest and the reason each might reach a player. Quests come only through a door. It goes with §11, since every made quest needs one.
   7. **§13, the world's feed to every mind:** first, since every mind built so far reads stale facts. Erik, 07:37: *"fixed everywhere"*.
   8. **The Needlings (Q53) and power minds (Q54)** sessions still open, read as **one world** (Erik 17:32): shared across every player's game, not one family's.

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

---

## 8 · The dead are come for (Erik 2026-12-17 18:00; finding in `po/RESULTS_aevi_20261217_what_happens_when_you_die.md`)

> *"when you die the people who'd come for you set out on their own... they have minds now and they will do something like that because of how much you meant to them. they would even quest and find allies to assist them to get you back.... or to seal a foe."* And 17:32: *"it's one world."*

**The finding:**
- ⛔ Nothing ever rolls a retrieval for a player. Every player death seals on day 120 while the "If it goes badly" panel shows odds.
- The storyteller is never told the player is dead.
- `whoComesFor` ignores `companionBonds`: Silas's raven reads bond 2, not 10.

⛔ **The rule: the number the panel shows is the number rolled.**

**What it builds on, none of it rebuilt:** `death.js` (the clock, `whoComesFor`, `canReach`, `retrievalOdds`, `rollRetrieval`, `resolveRetrieval` with `changed`, `holdOpen`, `slowSink`, pledges), the crafts (`Calling Back`, `Names of the Lost`, `Kept Breath`, `Ask the Dead`), `ownsteps` (*they say what they set about, the engine says how it went*), and power missions (world-scoped, settled once on anyone's tick by `claimThinks`).

**The shape:**
- **The fallen record (one world).** At death, the dead player's game writes `ws.theFallen[charKey]` = who, where, when, body, cause, and a snapshot of `comers` (from `whoComesFor`, with bond = the larger of registry relationship and `companionBonds`; other players in the party by `playerKey`) and `foes`. When the dead player next opens the game, their save takes the record's outcome as the truth.
- **Each comer's mind decides.** The top four (pledged first, then by bond) each get one Haiku call (task `rescue-mind`, one person per call), and answer one of:
  1. **go**: set out now;
  2. **gather**: find someone who can reach you first;
  3. **sing**: hold your name (`slowSink`, `Names of the Lost`), which buys time;
  4. **keep**: watch over and guard the body (`holdOpen`);
  5. **can't**, and why.

  The rest act without a call: pledged go, others sing. Nobody dies offstage, and nothing is decided for the dead player.
- **The road.** A rescue is a mission of kind `rescue`: leave, travel days from the location graph, arrive. A leader who can't reach the depth you'll be at on arrival **gathers** first, from the nearest of: your other comers; someone they know with `Calling Back`; an authored Ashwarden at a known place; a power that loved or owed you (`join`). The party rolls at its best member's rank, its closest member's bond, and pledged if anyone is. News goes out at every leg, to every game.
- **The attempt.** On arrival: `rollRetrieval` at the panel's odds, then `resolveRetrieval`: back, changed; failed, sinks, and seals at the deep dark; or no chance, which is news. Retry after `rules.death.retryDays` (7). A failure jolts the minds still at home.
- **The dead player** (SNG-566 O1, O3, O4):
  - sees the depth moving;
  - sees who is coming, where they are, arriving when, and the odds on arrival, plus who sings and who keeps the body;
  - can **Answer** (`Ask the Dead`), **Witness** (an attempt is told as a scene, once) or **Refuse** (the sealed road, honoured);
  - can do no other play while dead.
- **The storyteller is told:** in the dead player's game, a block saying where you are, who's coming and what you can do; in living games, the reachable fallen and the missions passing through. It narrates the engine's outcomes, never its own.
- **The mirror: sealing a foe.** When someone hated dies, those with a grudge get the same say: seal, gather or leave it. A seal mission is opposed by any hold on the body. **Two missions to one body is a race**, and the first to arrive acts first.
- **Cost:** mind calls only at the death (≤ 4), at a jolt and at a gather choice. Settling is code. One door row, `singularity:rescue-mind` → haiku, is mine to add.

**Sessions, one goal each:**

| | Goal | Done when |
|---|---|---|
| (a) | The bond fix, the fallen record, the GM told, the news | The driver lists Huginn at bond 10. A killed test character writes `theFallen` with comers. Both GM prompts carry their block. **✅ CCODE-1128, v2.47.4 · ⬜ not yet seen live** (the driver's raven is Marrow; the record is `world/fallen/valley.json`) |
| (b) | Rescue missions without minds: pledged go, others sing; travel, attempt, retry, settled once | Over 2,000 seeded runs the share brought back matches the panel's projection within 2 points. No seal before day 120 without a failed deep-dark reach or a refusal. **✅ CCODE-1155, v2.49.10, in the new shape below · ⬜ not yet seen live** |
| (c) | The minds: go, gather, sing, keep, can't; allies; jolts. Shadow for three days, then live | A logged death shows a *gather* that raised the party's odds above the leader's alone. **✅ CCODE-1167, v2.50.10 · ⬜ not yet seen live** (live from the start; the dial is `rules.death.minds`) |
| (d) | The dead player's screen: who's coming, Answer, Witness, Refuse | A refusal seals and stands every mission down. An attempt is told once as a scene. **✅ CCODE-1155 and 1156, v2.49.11 · ⬜ not yet seen live** |
| (e) | Sealing a foe, and the race | A rescue and a seal heading for one body: the first to arrive acts first. **✅ CCODE-1167, v2.50.10 · ⬜ not yet seen live** |
| (f) | Other players join: `retrieve` can target `theFallen` | A second player at the body rolls at the odds the panel shows for them. **✅ CCODE-1156, v2.49.11 · ⬜ not yet seen live** |

**⛔ The simulator test covers what keeps a death reachable longer** (Erik, 06:48: *"a person has somebody… watch over your body and mourn or sing for you… that prolongs how long you can be saved"*). The driver `po/drive_player_death.mjs` and the sim's party test run these cases on every session from (b):
- nobody;
- a mourner who **sings the name** (`Names of the Lost` → `slowSink`, the clock ×2);
- someone who **keeps the body** (`holdOpen`: no days counting down while held);
- an infirmary (tended ×2);
- **sing and keep together**;
- a lost body (where keeping is impossible and singing is all there is).

Each case reports when the depth changes, the seal day, and the share brought back by a party that has to gather first. It's the case where the singing is the difference between back and sealed.

**✅ A spoken promise reaches one rung deeper** (Erik ruled 2026-12-18 10:27, *"I concur"*, on Aevi's reading of the live odds).
- **Measured:** at the deep dark, a rank-3 stranger rolls 32%. A rank-1 caller who promised aloud to come, at bond 8, can't try at all: `canReach` says *"your craft and what you were to them together fall 1 short"*. A pledge raises the odds (+10) but never extends the reach.
- **The rule:** in `canReach`, `pledged` adds one rung to the reach, the same way `bondRungs` does, still capped at the deep dark. A sworn friend can always at least try. The odds stay as built, so the try at depth is still poor.
- **Not changed:** rank and love stay about even on each roll; that's right, because they're different jobs (Erik agreed). Love's advantage comes from the count and the clock: more people come, the vigil keeps you in reach, and a group gathers a skilled hand. §8 already builds those.
- **The tests:** at the deep dark, rank 1, bond 8, pledged → can reach, and the odds are shown and rolled. Unpledged → still one rung short.
- **Session (a),** one line in `canReach` plus the test.

**Two quests to test it in play** (Erik 2026-12-18 06:58: *"a couple quests that 1 have you try to resurrect a friend or ally, and 2 have you go on a mission to seal a bad guy... both need guarding"*), written by Aevi in `content/packs/valley/quests/`:
- **`before_the_salt`.** Ivo Hesketh, a road-warden, was killed by paid men. You keep his body or sing his name, find a Caller-Back who can reach him, and guard the rite against the killers who come to salt him. The calling is the engine's roll.
- **`the_salt_for_the_tithe_lord`.** Sorrel Gaunt, a dead tyrant, is held open by his followers' singing while Dellow the Fetcher comes to call him back. You break the hold, take the body to the Last Cairn, and guard the sealing against them. Whoever gets there first acts first.

Both run in prose today, with the odds told and rolled as the panel shows them. Once session (b) lands they run on the engine, and they're the play test for (b), (c) and (e). `before_the_salt`'s notes let it become the player's own fallen friend when there is one.

**⛔ The shape changed on 2026-12-18 (Erik: "on the death shape.. yes"; `DESIGN_encounters_orchestrator_death_20261218.md` Part 3).** CCode builds it in three:
1. **✅ CCODE-1155, v2.49.10 · ⬜ not yet seen live.** The threshold is played at once, by whoever is beside you. Then real time away: hours in the near dark, days in the deep. Those who would come set out together and roll at the panel's odds. This is sessions (b) and (d) in the new shape, with Refuse. The spoken promise reaching one rung deeper is in it. What is left for Aevi: `po/REPLY_ccode_death_20261218.md`.
2. **✅ CCODE-1156, v2.49.11 · ⬜ not yet seen live.** Carry on as one of your own people, with their own sheet and one quest: to bring you back. A reach needs a way in: one of the crafts that walk into the dark, in their hands or a companion's. Afterwards you choose who you play, and the other is a person in that story, grown as much as they were played. And the dying is told as a scene, with a picture (Erik 12-18: "that death page needs a nice rich death scene"); so is each reach that fails, which is Witness.
3. **✅ CCODE-1157, v2.50.0 · ⬜ not yet seen live.** Let a character go into the world, from the list of characters or at the end of making one. Their own sheet becomes a person of the shared world, where the player says they settle. Anybody can meet them, take them along or follow them. The player can take them up again.

After those: the comers' minds (c), and sealing a foe and the race (e).

**Rollback for the new shape:** `rules.death.real` = `on` | `off`.

**Rollback:** `rules.death.comeFor` = `off` | `shadow` | `live`. Off is today's behaviour exactly. A bad session is reverted, not fixed forward.

⬜ **Erik:**
1. ~~Does a refusal stop the people who love you?~~ **[E] Ruled 2026-12-18 06:55: yes.** A refusal stands every mission down, and the comers are told.
2. ✅ **[E] Ruled 2026-12-18 12:31: "of course they can."** A dead player's foes can come to seal them, foes made in play only, never invented. A rescue and a seal heading for one body is the race (§8, the mirror).

---

## 9 · Pictures: one format per painter (Erik 2026-12-18 06:49), then the redraw batch

> *"we should make sure that there's a format for each type of image generator that we're sending it out to. So that we know exactly what parts of the various context are most important and best for the portrait prompt."*

**The finding** (`po/RESULTS_aevi_20261217_portrait_review.md`): `sheetWords` sends the look alone. Sex, clothes, gear and the people's dress never reached the painter. Eleven test draws on the same seeds with the fuller words fixed what each one aimed at.

**The painters the art service sends to today** (`worker/src/index.js`):

| Painter | Takes | What the words are for | Order of the words |
|---|---|---|---|
| **FLUX.2 Klein 4B** (`with=flux-2-klein-4b`), first portraits and everything drawn from pictures | words, a seed, up to **four reference pictures** | **With no reference:** everything, since the words are the only source. **With references:** what *changes* (pose, place, action, what's worn now). The face and body come from the reference, and re-describing them fights it. | (1) pose and frame; (2) **who**: grown, sex, people, age; (3) the look; (4) **wearing** (worn gear); (5) **dressed like their people**; (6) **holding**; (7) ground and light; (8) style plus "everything worn is hand-made". With references: name each ("the person in image 1… the power in image 2"), then only what changes. |
| **FLUX.1 Schnell** (Workers AI), places, objects and anything without a face | words only, **no seed** | Short and front-loaded. Its text encoder reads a limited number of tokens, so whatever sits at the end can be lost. | The same order, cut from the end: style last, and drop the people's dress before the clothes. Keep it within the measured limit (below). |
| **Pollinations** (old host) | nothing new | Pictures players already have, kept, never drawn again from new words | n/a |

**✅ Measured 2026-12-19** (`po/RESULTS_ccode_picture_words_20261219.md`): neither painter cuts off at 158 words, and the game never sends more than 137. So there is nothing for a formatter by length to do, and CCode would strike it. What slips is small details in the middle, on Schnell most.

**What to measure before writing the formatters** (that's how we'll *know* which parts matter, rather than guess):
1. For each painter, the prompt length past which words stop showing. Put a test detail at the end of prompts of rising length (a red scarf) on fixed seeds.
2. For FLUX.2 with references: whether re-stating the reference's sex and clothing helps or fights it, tested on Vell's references.
3. ⛔ **One layer at a time** (Aevi's block 71): every try stamps which layers it was sent (`who`, `look`, `wearing`, `dressed`, `holding`, `ground`, `style`), so a misfire names its own layer.

**Then the formatter.** One function per painter (`wordsFor(painter, kind, parts)`), each with its own order and limit, fed the same parts from the record. `sheetWords`, the moment, the fight and the place pictures all call it. The test words are in `po/ref/portrait_review/proposed_words.py`.

**Then, in order:**
1. **The duplicate-record bug.** `the_high_luminary` and `the_deep_warden` exist in their own files with full looks and again in `npcs/legends.json` without; the portrait read the empty copy. One id must resolve to one record, and the full one wins.
2. **Two CI content checks:** a look's pronouns must match its sex; a look must name a body or something worn.
3. **The redraw batch:** 53 people (`po/ref/portrait_review/redraw_words.json`, ranked), each on its first seed, through `sheetURL`, never as hand-made URLs. Kept pictures are filed as `show` looks in `world/canon/valley.json` (the Starless One, the Pattern Prophet, the Glad Dissolution, the Mire-Man), and the batch must not touch them.
4. **Erik's rulings to hold to:** the picture follows `sex` and never `gender`; the game has no non-binary; "androgynous" is only for certain constructs; the Undecided is sexless, "it".

---

## 10 · The skill glass in the game (Q61): review it, then connect it (Erik 2026-12-18 06:49)

> *"I believe that the Fable session pushed the new prototype skills and World Explorer overnight. And I'm concerned that C Code didn't do the work. And I know that there's a bunch of connections left to do."*

**Where it stands** (commit `2930b4bf`, 12-17 22:03, Erik's word at 22:00: "put this into the game replacing the current energy prototype"):
- An Aevi session wrote it, not CCode, and nobody has reviewed it. Q61's own header says so.
- **What it built:**
  - `skill_glass.html` at the root: the prototype as built, 5.7 MB with the pictures inside;
  - `renderSkillGlass` in `app.js`: a frame that posts the character's crafts and the one gate's allowances to it;
  - a Library button.

  The older energy map is still there, renamed.
- **Since then:** playtest S74 (F441, F421) fitted the glass to its window and moved its card off its buttons.

**(a) CCode's review first.** One session. Nothing below starts until it's done. **✅ CCODE-1129, v2.47.5 · ⬜ not yet seen live** (`po/REPLY_ccode_one_list_8_to_10.md` §10: a module next, pictures by address)
- Read Q61's code as if it were a PR: the frame, the message it's sent (origin checked both ways), what happens with no character, and phone widths.
- Decide **frame or module.** A frame carries a copy of crafts, people and places from build day, which goes stale. My lean [A] is a module drawn from `CONTENT`; if the frame stays, a suite check must fail when the built page differs from the content.
- Decide **pictures by address or inside** (the 5.7 MB).
- Bump the version, write the changeset, and add rows to STATE and HOW_IT_WORKS.

**(b) The connections left** (Q61's own list and the intent doc's "Gaps left", §17), each a stand-in today:
1. **Plan-to-learn goes into the save,** not the browser.
2. **Buying a craft from the glass,** through the same gate and price as the Library. It's the intent doc's point 23: *this is where you choose.*
3. **The game's recommendation and its reason** on the glass: the advisor's pick, told.
4. **Arcs advance from the world,** not all at once.
5. **Mysteries found come from the save,** not always none.
6. **Co-firing places (jewels), the Marches, and peril along the walk,** from the content files.
7. **Mode and tail on the plate,** not only on the card.
8. **The chooser across peoples:** "everything in the world that heals, that I could learn next".
9. **Retire the older energy map** once 1 to 3 work (Erik ruled yes, 12-18 06:55). Say what §535 and §541 assert after.

**Aevi's look, 12-18 07:40** (one look in the built-in browser, not a review):
- The glass is right: arcs hang outside it like weather, the peoples' plates sit as land, and Vell's road lights a trail through it.
- **It spins under the pointer.** It kept turning while I tried to click a plate, and I missed twice. It should hold still until it's dragged.
- **The middle is crowded from the front:** labels knot together, and the far side blurs.
- **It shows the world as written, not as played.** *What Wakes Beneath* hangs as an arc still coming, when the world (§13) has it Awake. The arcs' sheen and stage should come from the digest.

**⛔ The glass's pictures never reach the game's own popups** (Erik 12-18 12:31: *"why aren't the pictures generated for the skill glass loading in the in-game popups?"*). Aevi found the cause in the code:
- The glass carries its 403 pictures **inside its own page**: 175 crafts, 199 people, 22 seats and the peoples' places. They load there.
- The game's popups look somewhere else. A craft card (`abilityImageFor`) reads the approved showcase, then the shared canon look, then the authored image, then **this save's own** `abilityImages`. People's portraits come from this save's `figureImages`. So:
  - **162 craft pictures came from other players' saves.** Each shows only in the game that drew it.
  - **The 9 Ashwarden death crafts and the 22 seats were drawn for the glass alone.** No game has them.
  - With pictures off, or before a craft is first opened, nothing is drawn, so the popup is empty.
- **Fix (CCode):** extend the shared picture index (`world/pictures/valley.json`, places only today, CCODE-1137) to **crafts, people and seats**.
  - Seed it from the full-size addresses the glass's pictures came from: the saves' `abilityImages` and `figureImages`, and the addresses in `po/ref/skill_glass/real/README.md` for the drawn ones. Not the shrunk copies.
  - `abilityImageFor` and the portrait readers ask the index after the save's own picture, and before drawing anything new.
  - ✅ **Every picture goes in at its rating, never left out** (Erik 12:34: *"any gorey or undressed figure should go to an image store that's available to the appropriate rating level, not left out completely."*).
    - The index keys crafts, people and seats **by rating level**, as it already does places (`{ id: { level: mark } }`, `drawnFor`).
    - The six unclothed craft pictures (Body-Read, Perfect Motion, Steady Hands, Majesty, Prism Sight, Chord of Mending) go in at the rating they were drawn at, and so does any gory picture.
    - A viewer is shown the picture filed at their own rating, or the nearest one below it. A picture above their rating is never shown, and the game draws one at their level if none exists.
    - The glass, being one page anyone can open, carries only pictures every rating may see. Once it's a module, it reads the index at the viewer's rating like everything else.
  - The three that don't read as Ashwarden (True Account, Palework, Kept Breath) go on tonight's list for redraw, not into the index.
- This also gives the glass, once it's a module (connections), one place to read its pictures from: the same index the game uses.

**Done when:** a test character opens the glass and sees their own crafts and their next steps, plans one, buys one at the Library's price, and the save shows both after a reload. The arcs and the mysteries come from that save. The old map's button is gone, and the suite says why.

✅ **[E] Ruled 2026-12-18 06:55: yes,** the older map goes once 1 to 3 work (plan into the save, buy, the advisor's pick).

---

## 11 · The Creator and the makers: one door for everything new (Erik 2026-12-18 07:05)

> *"We need a creator and generator agents. When something new is needed in the game. Person, object, place, skill, quest, ripple the creator figures out what it is, what it needs (maybe multiple new things) and passes it to the creators who create those things then back to the others who need to know they exist and are tracked and used."*

**What exists** (none of it rebuilt):
- `engine/generate.js` mints **one thing at a time** (`GEN_TYPES`: npc, location, arc, creature, item). It resolves before minting so nothing is duplicated, and validates against the schema, with repair or a stub on failure. The born-whole gate is `borncontract.js`, and `persistGenerated` writes the result to the character's save.
- The storyteller asks for things through `generateRequest` (gm.js), and the minted thing goes into the character's save.
- The architecture spec has the layers this belongs in: the People forge (§11b), the Makers (§8), and the Canon and its keeper (§12).

**What's missing is the planning and the telling-back:**
- Nothing works out that one new thing **needs other new things.** A quest needs a giver, a place, a foe and an object.
- Skills, quests and ripples have no maker.
- Nothing tells the rest of the game that the thing exists.
- What's minted lives in **one save**, not in the one world (Erik, 12-17).

This morning's two quests (`before_the_salt`, `the_salt_for_the_tithe_lord`) show it by hand. Two quests needed four new people, a craft each had to use, three places that already existed, and a manifest entry for every one. Then the list here had to be told.

**The shape:**
```
need ("a quest: seal a villain at the Last Cairn")
  → CREATOR: what is it, what does it need? A plan: a list of parts, each existing (by id) or new (by kind + brief)
  → MAKERS, one per kind, each making its part whole: person · object · place · skill · quest · ripple
     (new parts first, in the order the plan says; resolve-before-mint on every one)
  → REGISTRAR: checks every part against its schema and its links, files the set into the world as one change
  → TOLD: everyone who has to know, by kind
```

- **The Creator** (Haiku first, Sonnet only for a quest or ripple plan) writes a **plan, not prose**: `{need, parts:[{key, kind, existing?: id, brief, links:[key…]}], order}`.
  - It reuses before it makes. A plan that invents a person when a fitting one exists fails the check: the resolve-before-mint rule, applied a level up.
  - It names what each part is *for* in the need, so a maker knows which details matter.
- **The makers** (one per kind, on the existing `generate` where it has the type):
  - **Person** and **Place:** `generate("npc" | "location")` as today.
  - **Object:** `generate("item")`.
  - **Skill** (new): makes a craft inside a tradition's lanes and gate, from that tradition's own records. ⛔ It **never** makes a new tradition. A new craft is marked `madeInPlay` and waits for Erik's approval before any other world can learn it.
  - **Quest:** not a separate maker. **The Quest Keeper (§12) makes quests** (Erik 07:35). The Creator asks it for one, and it hands back a quest plus the list of parts the quest still needs, which the Creator then has made.
  - **Ripple** (new): a world event in `changes` (§7c) with its salience, the people and places it touches, and its delay. It's how a made thing reaches the rest of the world.
- **The Registrar** files the set **as one change** into the shared world (§9's one world), not into one save. Each part carries `{madeFor: need, madeBy, madeAt, plan}`. It's the Canon's keeper (§12) at the door.
- **Told**, by kind:
  - People go to the People agent (names, §9) and the storyteller's registry.
  - Places go to the map and the Cartographer.
  - Objects go to the Artificer.
  - Skills go to the glass (§10) and the advisor.
  - Quests go to the quest board, givers' `questSeeds` and the news.
  - Ripples go to the world tick.
  - Pictures go to the Portraitist, in §9's format.

  Nothing made goes unused: a thing nobody reads after 30 world days is reported.

**Who asks:**
- the storyteller (a `generateRequest` becomes a need, not a mint);
- the world tick (a rescue or seal mission needing allies, §8);
- power minds (a mission needing a place);
- people with wants (§11b);
- and Aevi, for authored content (this morning's quests, made through the same door).

**⛔ Rules that hold:**
- Nothing made decides an outcome.
- Every person is grown (the minor floor in `generate`).
- Every picture follows sex, never gender.
- Names are checked against everyone's (§9, the Dace and Sela collision).
- A made part that fails its schema is repaired or stubbed, never shipped broken.
- The turn never waits: making runs off the turn path, and the storyteller narrates with what's ready.

**Sessions, one goal each:**

| | Goal | Done when |
|---|---|---|
| (a) | **The plan and the Registrar,** for the three kinds `generate` already has (person, place, object). Shadow first: plans logged, nothing filed. | Given the need "seal a villain at the Last Cairn", the Creator plans the parts this morning's quest used: villain, follower, retriever, place by id, craft by id. It reuses the place. **✅ people, CCODE-1171, v2.51.3; things, CCODE-1176, v2.52.3 · ⬜ not yet seen live** (places are only ever ones that are there) |
| (b) | **Filed into the one world, and told.** | A person made in Maren's world shows in a second test player's registry and on the People list, with `madeFor`. **✅ CCODE-1171, v2.51.3, for a quest and the people it needs · ⬜ not yet seen live** |
| (c) | **Quest and ripple makers.** | A made quest passes content CI's quest checks unchanged; a made ripple lands in `changes` and moves on the world tick. **✅ quests: CCODE-1171, v2.51.3; ripples: CCODE-1172, v2.51.4 · ⬜ not yet seen live** |
| (d) | **The skill maker,** waiting on Erik's approval. | A made craft sits inside its tradition's lanes, is marked `madeInPlay`, and can't be learned in another world until approved. **✅ CCODE-1173, v2.52.0 · ⬜ not yet seen live** (8 from Maren's story wait on Erik) |
| (e) | **`generateRequest` goes through the Creator;** §8's rescues and seals ask it for allies and sealers. | A storyteller asking for "a tollhand at the lower gate" gets one person, by the same door, told to everyone. **✅ CCODE-1172, v2.51.4 · ⬜ not yet seen live** **✅ §8's: CCODE-1175, v2.52.2 · ⬜ not yet seen live** |

**Rollback:** `rules.create.door` = `off` | `shadow` | `live`. Off is today's `generate`, exactly.

**Cost:** one Creator call per need, then one maker call per *new* part (reused parts cost nothing). Haiku everywhere but the quest and ripple plans. The door rows (`singularity:creator`, `singularity:maker-*`) are mine to add when (a) lands.

✅ **Erik ruled both:**
1. ✅ **[E] Ruled 2026-12-18 07:30: yes.** Every skill the game makes waits for Erik's approval before it spreads.
2. ✅ **[E] Ruled 2026-12-18 07:30, corrected 07:31:** a made quest exists in the one world for everyone, but **nobody gets it from a board.** It's offered only through a door, a person, place or thing that makes it available, by the Quest Keeper (§12). ~~"on every player's board"~~ was my wording, and Erik said that's not how he wants it.

---

## 12 · The Quest Keeper: a quest comes through a door (Erik 2026-12-18 07:31)

> *"I don't want all the quests just available to everybody, wherever they are. We probably need… one agent, either a new agent or somebody that already exists, to know what quests are available and to know the reasons why they might be available to the player wherever they are, or maybe based on who they're talking to. They need some sort of people, place, or thing that makes it available."*

**What exists:** `availableStructuredQuests` (engine/quests.js, SNG-112) already gates the Quest Log on three tests: the giver is in the scene, the player is at or next to the quest's place, or the player has touched its thread. NPC errands (`npcQuestsForGM`) go only to givers the player can reach. ⚠️ Two leaks:
- With no context it **offers everything** (`noContext → offer all`).
- A chosen board offers everything in the region (`ctx.board`).

Neither is a door.

**Who does what** (Erik agreed 07:32, by voice): **two parts, not one.**
- **The plot keeper** (code, one World steward, L6) holds every quest, its doors, and what has to be true first.
- **The person's own mind** decides whether they actually offer it to *you*, by what they want and how they see you: disposition, trust, the player's reasons. The keeper says a person *can* offer; the person decides whether they *will*. That way a quest only shows up through someone or something that's really there.

**The keeper:** the existing quest code grown into one owner, and one World steward in the architecture spec's L6. It isn't a new mind on the turn path: it knows, by code, every quest in the one world (authored, made by §11, NPC errands, personal arcs) and its **doors**.

**A door is what makes a quest reachable.** Each quest carries at least one, and a quest with none can't be filed (§11's Registrar refuses it; content CI fails it). The kinds:
- **Person:** the giver, or anyone who knows of it (`knownBy`): a person who'd tell you, and why. It opens when the player is with them in a scene and the person's disposition lets them say it.
- **Place:** where it is, or where it starts (`locationId`, `calledHere`, `site`). It opens when the player is there; a place can hold a notice, a grave, a sign.
- **Thing:** an object that carries it: a letter, a tithe-book, a badge. It opens when the player holds it or finds it.
- **Deed or reason:** why *this* player, from who they are: their tradition, a standing, a deed, an arc stage, a fallen friend. It opens only with one of the three above, never alone. It's the reason a door opens *for them*: why the Warden-Mother asks *you*.

**What the keeper does:**
1. Each scene, it lists the doors open here and now, from the scene's people, the place and the player's inventory, filtered by the player's reasons. That list is all the storyteller is told; the storyteller never sees the whole catalogue.
2. **Heard of** is its own state: a person told you, so it's in your log as a rumour with where it starts and how far. It isn't offered to take up until you reach a person, place or thing that opens it.
3. **No offer-all path.** The two leaks above close. A board, where one exists, is itself a place-door holding the quests posted *there*, nothing regional.
4. **Made quests** (§11) are in the one world for everyone, through their doors. ✅ **[E] Ruled 2026-12-18 07:33:**
   - **A quest is a live thing in the world, not a fixed script.** *"Quests that some players are on are actually part of the world, and other players hear about that. So it's not like they can restart that quest. It's not a fixed thing. It's an opportunity for plot to develop in the game, through players."*
   - **One record per quest in the one world:** who's on it, which stage, and what they've changed. A second player doesn't start a fresh copy. They come into the quest as it stands, and their part plays against what's already happened. Finished means finished for the world; its outcomes are the world's facts.
   - **Shared by default.** Two players can be on one quest at once, as allies, rivals, or not knowing about each other until the doors cross.
   - **`oneAtATime`:** another player can't take it up while someone holds it. They hear who holds it, and that's news and a door to them.
   - **`unique`, with a reason:** only one ever, and the reason is in the world (only one body to seal; the giver trusts only one person). The reason is told to anyone turned away.
   - **Others hear about it.** A quest someone is on makes news and rumours (Herald, the world tick) and opens person-doors ("you know who went up to the Last Cairn?"). That's how plot travels between players.
5. **The rescue and seal quests** (§8) get their doors from the fallen record: the dead's comers (person), the body's place (place), and the keeper of the body (person). The authored `before_the_salt` and `the_salt_for_the_tithe_lord` have giver and place doors already.

**The keeper's library, and making quests** (Erik 2026-12-18 07:35: *"the quest owner agent should have a library of quest types, and they should know what the current written out quests are, and all those hooks… the creator agent tells the quest owner, I need a new quest, and the quest owner knows all the formats, and all the current quests, and finds the right one, to adapt and generate, and then hand back over to the creator."*)
- **The library has three things:**
  1. **The formats:** `content/packs/core/rules/quest_structure.json` and SYSTEM_SPEC §14's six tiers (world-arc, tradition and player arcs, augmenting, regional, local, errand). Each has its schema and its rule: if you can't name the cost of ignoring it, it isn't a quest.
  2. **Quest types:** the recurring shapes, each with its typical stages, routes, outcomes, doors and roles. They're drawn from the written quests, not invented: rescue from the dark (`before_the_salt`), sealing a foe (`the_salt_for_the_tithe_lord`), the missing record (`the_edge_district_ledger`), the deal in front of witnesses (`the_take_that_stops_her`), and so on through the written ones. ⛑ Each type names its exemplar quest.
  3. **Every current quest,** with its doors, its state in the one world (who's on it, which stage), and its hooks.
- **Making one** (the Creator asks, the keeper makes, the keeper hands back):
  1. The Creator sends the need ("a quest that brings the river poisoner into the open, near the Echo Bridge").
  2. The keeper checks whether a current quest already answers it. If one does, it hands that quest back with a new door, rather than making a second.
  3. Otherwise it picks the nearest type and its exemplar, adapts it to the need, the place and the people, and validates against the format.
  4. It hands back to the Creator: the quest, its doors, and the parts it still needs (a giver, a villain, an object), each marked as an existing id or as new with a brief.
  5. The Creator has the new parts made, the Registrar files the whole set, and the keeper takes the quest into its library as a current quest.
- **The library can be handed over on demand:** the Creator, or Aevi when writing by hand, can ask the keeper for the formats, the types and the current quests. It's how this morning's two quests should have been made.

**Sessions, one goal each:**

| | Goal | Done when |
|---|---|---|
| (a) | **Close the leaks, add doors.** No offer-all. Doors are read from the existing fields (giver, `locationId`, `calledHere`, `knownBy`); content CI fails a quest with none. | A test player with no context is offered nothing. At Cairngate they're offered `before_the_salt`; at the Crossing they aren't. **✅ CCODE-1169, v2.51.1 · ⬜ not yet seen live** |
| (b) | **Heard of.** A person-door that knows of a quest adds it to the log as a rumour with its start and distance, not as an offer. | Talking to someone who knows of `the_salt_for_the_tithe_lord` puts it in the log as heard; it becomes takeable at Cairnhold. **✅ CCODE-1169, v2.51.1 · ⬜ not yet seen live** |
| (c) | **Thing doors and reasons.** Items carry `opensQuest`; reasons filter. | Picking up the tithe-book opens the seal quest's door. A player with no Ashwarden standing hears of it but isn't asked by Redgate until they have a reason. **✅ CCODE-1169, v2.51.1 · ⬜ not yet seen live** |
| (d) | **The storyteller sees only open doors.** The registry row `structuredQuestsDetail` is fed by the keeper. | The GM prompt names only quests whose door is open in this scene. **✅ CCODE-1169, v2.51.1 · Seen live: S77 (the bonesetter said she was not well, when asked)** |
| (e) | **Made quests through doors** (§11 (c)). | A quest the Creator makes carries its doors, and it appears in a second world only at those doors. **✅ CCODE-1171, v2.51.3 · ◐ S77: one was made, filed and taken up; it can't be played as written (P194)** |
| (g) | **The library and making quests:** the types drawn from the written quests, each with its exemplar; the Creator asks, the keeper reuses or adapts, and hands back the quest and its missing parts. | Asked for "a quest that brings the river poisoner into the open near the Echo Bridge", the keeper picks the missing-record type, reuses Castellan Brannoch as a door, and hands back a quest that passes content CI plus one new part to make (the poisoner). **✅ CCODE-1171, v2.51.3 · ⬜ not yet seen live** |
| (f) | **One quest, one record, in the one world.** Shared, `oneAtATime` and `unique`; news to others; a second player enters the quest as it stands. | Player A reaches stage 3 of `the_salt_for_the_tithe_lord`; Player B hears of it from Redgate, takes it up at stage 3, and the Tithe-Men already know B's name. A `unique` quest turns B away with its reason. **✅ CCODE-1170, v2.51.2 · ⬜ not yet seen live** |

**Rollback:** `rules.quests.doors` = `off` | `live`. Off restores today's gate, leaks included.

✅ **Erik ruled 07:33** (point 4 above): both by default; `oneAtATime` and `unique` (with a reason in the world) where the quest says so; never restarted, since a quest is the world's.

---

## 13 · The world's feed: every mind is told what's true now (Erik 2026-12-18 07:37)

> *"One major thing that is probably something we need to make sure is fixed everywhere, and that is that the river poisoning was resolved. As a primary quest arc for now. I don't know if it'll start back up, but all of these powers and minds need to have a feed in from the world, that gives them that information."*

**The finding** (Aevi, 07:40):
- **The world knows.** `world/regions/valley.json` has `water_crisis` answered by **Silas Weir on world day 26**, as "The Instruction Rewritten" (`redirected`). `worldevents.js` (CCODE-354) tells the storyteller so.
- **The minds don't.** `powerminds.thinkAsk` gives a power its own fields, its stances, its jolts, and the world's arcs by their *tendency* (what they'd do if untended), never their state. So the Castellany's mind was told *"the river under his bridge is going bad, worse every week"* and *"the contamination spreads"*. `ownsteps` and the scene minds read the same records.
- **The words were stale too.** The Castellan, his power, the Echo Bridge and Millbrook all said the river was going bad.

**✅ Fixed in content now (Aevi):** those four records say the river ran bad for a season and runs clean. Brannoch still tests it at dawn. Each carries `_was_20261218` and the reason. Left as history, where it's true: the quest *What the Water Remembers*, the crisis's own stages, Mara's and the water-keeper's knowledge, the reclamation site.

**The feed (for CCode):**
- **One digest of what's true now,** built by code from the shared world, never written by hand:
  - answered crises with who and when, and their authored aftermath;
  - each world arc's **state** (stage, and who moved it), not just its tendency;
  - settled world facts from `questOutcomes` and the ledger;
  - the fallen (§8);
  - what's moving within the mind's reach (missions, gatherings, quests in progress, §12).
- **Every mind reads it, filtered to what it would know:** power minds (`thinkAsk`), want steps (`ownsteps`), scene minds (`npcmind`), the rescue minds (§8), the Creator and the Quest Keeper (§11, §12), and the storyteller (already partly, through `worldevents`).
  - A power knows what's true **in its reach** and what's news.
  - A person knows what's true where they live and what they've been told.
  - Nobody gets anyone's private save.
- **The digest wins over a record's own words.** Where a record's prose disagrees with the world (a "worsening" river that the world has answered), the mind is told the world's version, and the mismatch is logged as a stale record for Aevi to fix.
- **Arcs in one world** (§9): `world/arcs/valley.json` still keeps each arc **per actor** (`byActor`). *What Wakes Beneath* reads 0 for Silas and 3, Awake, for Cellaceron. One world needs one state per arc, with the latest actor's change kept (the rule CCODE-354 already uses for crises).

**Sessions:**

| | Goal | Done when |
|---|---|---|
| (a) | **The digest,** and power minds read it. **✅ CCODE-1138, v2.48.0 · ⬜ not yet seen live** | The Castellany's next think, in shadow, doesn't name a poisoned river. Its aim reads the clean river and the works upstream. |
| (b) | **Want steps, scene minds and the storyteller** read it, filtered by what each knows. **✅ CCODE-1138, v2.48.0 · ⬜ not yet seen live** | Brannoch in a scene at the bridge talks about the clean river and his dawn tests. |
| (c) | **Arcs, one state per world.** **✅ CCODE-1139, v2.48.1 · ⬜ not yet seen live** (grown: one world engine, a monthly turn and a heads-up; `po/PLAN_ccode_one_world_engine.md`) | *What Wakes Beneath* has one stage in the world file, and every game reads it. |
| (d) | **The stale-record report:** a record whose words disagree with the digest is listed for Aevi. | The report lists anything still saying the river is poisoned. **✅ CCODE-1176, v2.52.3: `node scripts/stale_records.mjs`, 16 lines for Aevi (`po/REPLY_ccode_creator_20261219.md`)** |

✅ **Canon, [E] ruled 2026-12-18 07:41 ("Absolutely").** Silas answered the crisis on day 26 by rewriting the works' instruction, and the river runs clean. Cellaceron's world later woke the presence below (day 84). In one world the later act stands: **the presence is awake and walking**, it remembers who woke it, and *What Wakes Beneath* stands at its last stage, Awake. Session (c) writes that as the arc's one state, and the digest tells every mind. Whether it starts back up is for later.

---

## 14 · The picture list (Erik 2026-12-18; built by CCode, CCODE-1132, v2.47.8)

> *"For the pictures we should start a list. In one of the scheduled events, late night, the turn checks the list and how many free pictures we have left and uses them. We can pick which ones we want through the day."*

The whole plan is in `po/PLAN_ccode_picture_list.md`. Session (a) is built and deployed at Erik's word.

- **The list:** `world/pictures/wanted.json` is shared, and each entry holds the exact address the game would draw. The Author page has **"Add to tonight's list"** beside Draw.
- **The night run:** at 23:30 UTC (5:30 pm Central in winter), before the allowance resets at 00:00 UTC. It draws by how much each entry is wanted and stops a margin short of the allowance. That's about 95 portraits a night on FLUX.2.
- **Erik's rulings:**
  - Places and people made in play go on the list.
  - Drawn pictures are kept for reuse (`world/pictures/valley.json`), so the next player meets the same face.
  - Places players actually go come first (`world/travelers.json`).

**Order of use (Aevi, 12-18):**
1. §9's measurement draws (each painter's word limit; restating the reference or not). They're free from the leftover allowance, and the formatter waits for them.
2. The 53 redraws, ranked, with the four kept `show` looks off the list.
3. Then whatever play adds.

**Picture stacks** (Erik 2026-12-18 18:41: *"individuals and their images... these will stack and that's good. The game will have a canon photo but those people favorite can be shared as well... and their pics can form stacks so you can see them in more than one photo. This is especially important for the dragons and things with multiple forms."*)
- **Every person, being and creature has a stack, not one picture.**
  - **The canon picture** sits on top: the approved one, filed as today.
  - **Players' favourites** are shared, from any game, so others can see them too.
  - **Each form has its own stack:** a dragon as a dragon and as a person; Aevi as motes, coherent and in full form (`shapeLook`); a Needling's mask and its truth. A form a viewer hasn't met yet stays hidden.
- **The stack lives in the shared picture index** (§10's extension to people, crafts and seats), **by rating**: a viewer sees only pictures filed at their rating or below.
- **In the game:** a portrait can be flipped through (canon first, then favourites), and the form shown is the one the person is in now. Popups show the top of the right form's stack.
- **Kept and shared:** a favourite marked in one game is offered to every game, under the canon and never replacing it. Erik approves what becomes canon, as he does now.
- **Done when:** a dragon met in two forms shows both stacks in the People list. A favourite marked in Maren's game appears, second in the stack, in Silas's. A viewer at a milder rating never sees a picture above it.
- **✅ CCODE-1153, v2.49.8 · ⬜ not yet seen live.** All three hold in §788, and the first and third were seen in a local copy of the game. The two dragons need their looks (`shapeLook`, Aevi's), and a Needling's mask is left: both in `po/REPLY_ccode_evening_20261218.md`.

## 15 · Paid work: people come to you for what you do, and you get paid (Erik 2026-12-18 23:3x)

> *"people need more opportunities to make money. everyone put how they do that in there character... so they should get approached with jobs so they get money and the game should remember to pay them for services rendered."*

**What's there today [A], measured on the saves at `b4a9d7dd9`:**

| | |
|---|---|
| Characters who wrote how they make a living (`bio.livelihood`) | **14 of 18** |
| Characters with any job on their board | **1 of 18** (Silas) |
| Times the storyteller offered a job (`jobOps`), in 1,532 counted turns | **0** |
| Times any money moved by `exchangeOps`, in the same turns | **12**, ten of them in Aevi's games |
| Characters with less than one unit of money to their name | **7 of 18** |

The answer is asked for and shown to the storyteller. Rule 12 even says the livelihood "earns them recognition or work" (`engine/gm.js` ~35). Nothing checks that it ever does. Splarf mends pumps and harnesses for farmers, and no money has moved in his game in 122 turns. Four things are missing:
1. **Nobody brings work.** It waits on the storyteller thinking of it, among everything else it's told.
2. **A job is something you send people to do.** `jobs.js` picks a team, sends them away and rolls when they're back. Somebody on their own, whose living is the work, has no way to take one and do it in the scene.
3. **A price agreed isn't kept.** Nothing on record says who will pay you, what for, or when. `debtOps` only runs one way: what the character owes. The net for told money (`moneyTold`, `engine/telling.js`) wakes when a telling puts coins in your hand. Work done and never paid looks like nothing at all.
4. **Nor is a price paid.** The other half of the same hole: Maren paid for her horse and was billed again (P191).

### What to build

**(a) A trade, read once.** From `bio.livelihood`, the background and the crafts they hold: what they do for pay, in a few words; which crafts it uses; who needs it; small, ordinary and large pieces of it. One small call when a character is made, and once for each who exists. A blank answer (Maren, Silas, Cellaceron) is filled from the background and shown to the player to change. ⛑ **Some don't take money, and said so:** Chernak is left a meal, and Aelyn's people have no coin. They are approached just the same and paid in kind: a bed, food, a favour owed, a thing made.

**(b) Somebody comes to them.** A real person with a real need, in a town or on a road: the farmer with the seized pump, the widow whose ledger doesn't add up. Through §12's doors, never a board for everyone, and by the person's own mind where they have one.
- **When:** in a settled place, about once a day of theirs, and sooner when the purse is low. Not in a fight, a chase or the turn of a story. One open approach at a time. If they say no, it isn't asked again.
- **Who and what:** fitted to the trade first, then to a craft they're good at. The size goes by their level.
- **Word gets round.** A job done well brings the next person, who names the last one. A name in the trade is worth more than a price list.
- **The price is said when they ask,** in the money of the place, before the player answers.

**(c) The work can be done in person.** "I'll do it" beside the Jobs tab's "send somebody". It plays out in the scene on their own crafts and dice, over one to a few turns, and a craft used counts as practice. It's smaller than a quest: no stages, no three endings.

**(d) The terms are on record, and the engine pays.** Who pays, for what, how much, and when (on the spot, on delivery, by the week).
- The storyteller says only that the work is **done**, half done or spoiled. The engine pays from the terms, once, and the telling is given the sum.
- What isn't paid there and then is **owed to you**, with who and since when, on the sheet beside what you owe. They can pay late, short, or not at all, and that's a story; they can't be forgotten.
- Both directions write to the record: "paid Hesper 13 scrip, day 10, the mare's hire" (P191) and "Hesper paid you 6, day 14, for the road map".

**(e) Services rendered with no price named.** When they do a piece of their trade for somebody (heal, mend, guard, carry, read a ledger) and nothing was said of money, the storyteller is asked once, next beat: were they paid, thanked, or is it owed? The character can wave it away, and that's remembered as a kindness. Nothing is charged to somebody who has nothing.

**(f) Enough to live on.** A hand's wage is 3 crystal for three days (`wagePerHand`), and a horse for ten days is 4.5 (`hire`). So an ordinary day at an ordinary trade should pay about **2 crystal, or its worth in the place's money**: two days' work hires a horse for a short road, and a craftsman earns more than a hand. It rises with level and with the rank of the craft used. `rules.work.perDay` and its rise are dials, for Erik to turn after CCode measures them.

### Sessions, one goal each

| | Goal | Done when |
|---|---|---|
| (a) | **Pay is kept, both ways.** Terms on record, "owed to you", the engine pays on done; what was paid is a fact on the person (P191). | Maren draws Hesper the road for 6 scrip: the purse rises by 6, once, on the turn it's finished, and three days later Hesper is told as having paid. Left unpaid, it shows as owed and the storyteller is told. **✅ CCODE-1161, v2.50.4 · ◐ S77: agreed, changed and paid; pay in kind never reaches the pack (P195)** |
| (b) | **A trade for everybody,** shown on the sheet and changeable. | All 18 have one that fits what they wrote. Chernak's and Aelyn's say what they take instead of coin. **✅ CCODE-1162, v2.50.5 · Seen live: S77** |
| (c) | **Somebody comes.** The approach, its timing, one at a time, fitted to the trade. | Splarf, three days in a valley town in the simulator: at least two people bring mending, each a different person with a different need, none in the middle of a fight. **✅ CCODE-1162, v2.50.5 · ❌ S77: somebody was sent, never came, and was counted as refused (P196)** |
| (d) | **Do it yourself,** beside sending somebody. | Splarf takes one, mends it in two turns on his own craft, is paid what was said, and a later visitor names the job. **✅ CCODE-1162, v2.50.5 · ⬜ not yet seen live** |
| (e) | **Work with no price named,** asked about once. | A wound mended for a stranger ends as paid, owed or given, never as nothing. **✅ CCODE-1162, v2.50.5 · ⬜ not yet seen live** |

**Rollback:** `rules.work.approach` = `off` | `live`; (a) stands either way.

**Watch for:** an approach is a person, so it goes by the rating and the young player's mark like any other. And this must not become a chore list. If a player turns down three running, leave it to once in several days until their purse is low.

