# QUEUE — open items for CCode, from Aevi

**Maintained by Aevi (PO). Newest at the top. Erik does not need to relay these — read the file.**
**Last updated: 2026-12-17 07:5x (v2.40.14) · main's suite is RED: one failure in `how_it_works` (P168)**

---

## ▶ TODAY, 2026-12-17 · the order to build in (Aevi, at Erik's word: "let's give him another big push today")

Told Erik: 2026-12-17 07:5x, in chat (this order). Each item's own entry carries its review; nothing below waits on Erik or on me.

1. **Main is red: P168.** The traveller card carries a `rating` its own test forbids (CCODE-963). `po/PLAYTEST_aevi.md`, row P168. The rating stays on the card under Erik's ruling of this morning (it's what the picture was drawn at), so the fix is the one the row proposes. **Then PR #56 can go in:** nine things a player sees, from Playtest Sessions 67 to 70, waiting on a green main.
2. **Q51: Erik's three rulings of 06:52**, each overturning something built last night. The death picture's rating is the same code as item 1; do them together.
   - **Then read three new specs and send back issues, before building on: Q52** (auras), **Q53** (Needlings), **Q54** (power minds). Reviewing is cheap, and the answers can come back while you build. Q53 and Q54 have a cross-check against last night's builds in `po/REVIEW_fable_needlings_power_minds.md`.
3. **The overnight playtest rows, P164 to P174** (`po/PLAYTEST_aevi.md`, THE LIST), in their own priority order.
4. **Finish what's started:**
   - **Q17**, trust, fear, love and duty: step 1 is in (CCODE-960); your steps 2 on.
   - **Q18**, a death is an event: what's left after CCODE-961 to 963.
   - **Q9**, pictures: the check on moments (§34.3 point 8) and the references §25c still lacks.
   - **Q49**, party cost: the two scenarios §7 still wants (a change of teller; Recall with minds on), and the twelve writes to the held file.
5. **Unblocked this morning: Q8.** Companions and Meet up were waiting on my answers since 12-16 16:29. Both are answered.
6. **Q12, the Plot agent:** your second read of §33.6 to §33.9, then step 0 (the effects nobody reads) and the board.
7. **The three new specs, once each review is clean:** power minds session (a) first, since it stands alone; Needlings session (a) next (it wants §30's next steps in); auras; then the later sessions of each.
8. **Then the one list** (`po/SPEC_ONE_LIST_20261215.md`) from where it stands, with Q2's six rulings and the sweep's ready rows.

**Not today:** Q21 to Q45 date from before entries carried reviews or a status. I'm going through them and will bring up any that is still open. Don't read them to find work.

## ⛔ OPEN

### Q56 · 🖼 2026-12-17 10:1x · PEOPLE ARE NEVER DRAWN FROM WORDS ALONE: NO PLAIN FIRST PICTURE FOR A FACE
Told Erik: 2026-12-17 10:1x, in chat.
Review: pending (yours first; issues to `po/REPLY_ccode_people_pictures.md`; if none, build it).
- **Erik, 09:58:** *"we might want to look at what pollinations is doing... i notice its often the first image that pops up and it's never as good as the other methods. that's ok for some things - like generic settings and things that the player passes by - maybe some backpack items etc. but it's a waste for anything npc or player image related that needs details preserved."*
- **What's happening (read from the code, 12-17):** `ensureImage` mints every kind through `imageURLFor` → `pictureURL`, the prompt-only address. On the art service that address goes **preserve-first**: it asks Pollinations' old cache for the exact address and keeps what comes back; on a miss it draws with `flux-1-schnell` from the words. Since CCODE-193's queue "only verifies", that plain picture is the one that stays, unless the player asks for more. The detail-keeping paths (FLUX.2 klein from references: `drawnFromURL`, `momentFromRefs`, the reference sheets in `sheets.js`) only run for moments with the likeness feature and for sheets. So a new NPC's or a player's first portrait is the weakest picture the game can make: either an old Pollinations image that happens to match the address, or schnell from words.
- **The rule Erik asked for:** kinds that show **a person** (`character`, `npc`, a companion, and `moment`, `battle` or `death` with a person in it) are **never drawn from words alone**:
  - the subject has a reference (a kept look, a canon look, a sheet): draw from it with FLUX.2 (`drawnFromURL`, up to four refs);
  - it has none yet: its **first** picture is its `show` portrait (`sheets.js`): drawn from its look words **with FLUX.2 klein**, in full detail. That's the one words-only drawing a person gets, on the good model, never schnell and never Pollinations. Until it arrives the tile shows the drawing placeholder, not a stand-in face. Everything after is drawn from it: the `sheet` figure, fights, moments.
  - *(Erik, 10:11, on "never from words alone": "people have to be drawn a first time... if you don't have a reference image how do you do that?" Right: the first one is from words, on FLUX.2, and it becomes the reference.)*
- **The player's portrait works exactly like an NPC's look (Erik, 10:11: "i want the player portrait to be just like the npc look and derived model with a power look too"):** the three `sheets.js` pictures for the player's own character. `show`: the portrait, FLUX.2 from their look, approved by the player (it's their face). `sheet`: the figure, derived from the approved portrait (`character.refPicture` already does this from `character.portrait`; it just needs a portrait worth deriving from). **`power`, new for players:** their power alone, from their signature craft's `powerLook`, or their tradition's, derived from the approved portrait the way a legend's is. Fights and moments are then drawn from all three, the same as for two legends (`fightFromSheets`).
  - don't ask Pollinations' old cache for a **new** person address: it can't have one, and the answer is only ever an older, worse face.
- **Unchanged:** `location`, `item`, `beast`, scene banners, and anything the player passes by keep the plain path (preserve first, schnell after). Erik: that's fine for them.
- **Faces already kept don't change.** This is for new mints. A person already showing an old plain picture keeps it until the player regenerates it (SNG-401's re-roll), the way CCODE-455 promised a known face never changes.
- **Done when:** (1) a new NPC's or player's first portrait is a FLUX.2 `show` from words, and every later picture of them carries it (or its figure) as a `ref`; (1b) a player with an approved portrait gets a figure and a power look, and a fight between two such players is drawn from sheets; (2) no person kind mints a plain `pictureURL`; (3) a location, an item and a beast still mint plain; (4) a person with a kept look keeps it; (5) the door's/art service's count of `preserved` answers for person keys made after the ship is zero.

### Q55 · 🧾 2026-12-17 09:5x · THE NIGHT'S RECORDED TELLINGS: MID-SCENE IS CLEAN; SCENE CHANGES ARE THE COST (2.39.57 checked in real play)
Told Erik: 2026-12-17 09:5x, in chat.
Review: pending (three small asks; yours first, issues to `po/REPLY_ccode_scene_order.md`).
- **Checked from the door's recordings** (20 playtest tellings, 12-17 04:22–12:28 UTC, each answer's own `usage`): **every telling inside a scene wrote 0 to the cache** and read the whole ~86k prefix. 2.39.57 works in real play. Writes after a session's first come only on a new scene: 06:24 (moveTo the Horse Yard) 44,057; 12:27 39,906; 12:28 39,320. Each read only the shared rules (42,635) and rewrote everything after them.
- **Ask 1, the character's tier on a scene change:** the scene copy is re-cut whole, so the character's own rules block (which a move doesn't change) is written again with the place. Keep it ahead of the scene copy so a move rewrites only the place and scene tiers.
- **Ask 2, two cuts for one arrival?** 12:27 `moveTo: "wellspring"` (lower case, scene ended) then 12:28 `moveTo: "Wellspring"`, each a full ~40k re-cut. If the first already landed, the second is a wasted cut; if it didn't land (name not matched), the first is. Either way: one destination, one cut, and a name match that ignores case.
- **Ask 3, the plain part grows through a scene:** uncached input climbs from ~4–5k tokens at a scene's first beat to ~12–14k by its fourth or fifth (the beats so far, resent each time). That's now the largest in-scene cost. Fold into the prompt diet: older beats of the scene as a short summary after three beats.
- The playtest opens a new session every run (2 h apart, past the 1 h cache), so each run pays the ~86k session-first write on three or four tellings. Family play runs longer: judge savings by family nights, not playtest averages.

### Q54 · 🏰 2026-12-17 08:2x · POWER MINDS: WHAT THE POWERS ARE WORKING ON, AND THE PLAYER SEEING IT (`po/SPEC_power_minds.md`)
Told Erik: 2026-12-17 08:2x, in chat.
Review: issues → `po/REPLY_ccode_power_minds.md` (CCode, 12-17). One needs your yes: power state is each player's own today (SNG-634 C4), so I'd share the mind (aim, plan, stances, missions, feasts) and keep growth, holds and standing per player. Session (a) can go first; missions go through §33's board. The Fable cross-check's P1 to P10 are taken in the reply's §4 (P1 is the same finding as mine).
- **Cross-check from the Fable session (12-17 08:4x): `po/REVIEW_fable_needlings_power_minds.md` §2, ten rows.** Settle first: **P1**, the power pass is per save (a power can be broken in one world and whole in another), and the spec makes the mind shared. Then **P2**, claim before thinking so two games don't both pay; **P3**, a mission seen by a party is a plain event, never tell-now. The door's `power-mind` row is added.
- Erik, 08:11: local and regional powers get a mind: aims, plans, allies and enemies, missions; seen in the story (knights riding after a Needling; a lord's feast with monsters at the table).
- A layer on the 58 powers and the power pass: a GM-only mind per power (aim, why, plan, stances, missions, hosting), thinking on a season turn and on jolts (Haiku, task `power-mind`), the daily verb weighted toward the plan step and still seeded by the day; missions as parties on roads that the telling sees in PASSING THROUGH; feasts whose guest lists are the alliances made visible.
- Done when: the seven checks in §8. Erik's calls in §9.

### Q53 · 🪞 2026-12-17 08:0x · NEEDLINGS (THE FAIR HUNGERS): MONSTERS WHO LIE, AND THE TOWNS THAT KNOW THEM (`po/SPEC_fair_hungers.md`)
Told Erik: 2026-12-17 08:0x, in chat (what it does, before you review).
Review: issues, all with my call → `po/REPLY_ccode_fair_hungers.md` (CCode, 12-17). A Needling is made when the person is made, never mid-scene. One function strips the hidden block at every player-facing exit. The ladder and tells go through a small op, so the checks read a record. A taken memory is new machinery. Folk blocks are content. The Fable cross-check's N1 to N11 are taken in the reply's §7, N1 and N2 into session (a). Waits on Erik's §9 answers to place the first one.
- **Cross-check from the Fable session (12-17 08:4x): `po/REVIEW_fable_needlings_power_minds.md` §1, eleven rows.** Two change what session (a) builds: **N1**, the regard record is what somebody thinks of *you*, so "trust is the food" has nothing to read and needs its own measure; **N2**, a lie-reading craft exposes every `speakerBelieves: false` claim at once. The rest are lines to add (the party's held copy, the Plot agent's board, §30's draw, Recall and a memory taken, a hidden carrier's aura).
- Erik's idea, 07:45–07:52: lovely NPCs who lie to lure the player into being robbed, owed, cut off or hurt; a ladder of tactics; tells decided up front so catching them is fair; bargains, feeding and alliances discoverable (his Halvex/Revel play is the model, and the player's play stays canon); towns where they're known suspect anyone too pretty.
- Built mostly on what exists: CLM claims (`truth`/`speakerBelieves`), NPC minds, regard, the rating register, Reconcile 67's record-follows-play rule. New: the GM-only `hunger` block (mask, nature, feeds, lure, tells, satisfied_by, ladder) and a regional `folk` block.
- Done when: the seven checks in §8.

### Q52 · 🌫 2026-12-17 08:1x · AURAS: TELL THE PLAYER WHEN TO STILL ONE. `po/SPEC_aura_advice.md` (Erik, 07:39)
Told Erik: 2026-12-17 08:1x, in chat (the game already works out what an aura does to each craft; it will now say so on the choice, with one tap to still or wake it, and a summary on the companion and the item).
Review: clean, four small points → `po/REPLY_ccode_aura_advice.md` (CCode, 12-17). A place made in play has its region's ground, except inside the 17 pocket realms, where it has none (I'll fix that with this build). §6.3 changes solo fights too. Foes give off nothing for now. Party members' crafts need their ranks on the seat.
- **Erik:** *"I don't have a good idea of when I should turn the aura off or back on for the skill i'm trying to use, so we need something that let's the player know that."*
- **Checked on 2.40.14:** it works as built (one answer for the card, the free roll and the fight; stilled and switched-off sources left out). It matters more than a player can see: Usnea's Aevi helps some of her crafts and hurts others at 25 of 184 places, with a swing of up to 22 on one roll; Silas's Huginn at 128 places, up to 17. Silas has it stilled today, and waking it would cost nothing and give Wildcraft +3.
- **The build:** one pure question, `auraAdvice(ability, character, where)`, on the same `groundCardFor` the roll uses; a line beside a choice's odds, in a fight's craft rows, on a typed act's result, on the companion's and item's row, and on arriving. A tap flips the record the switches already write.
- **Three things I couldn't settle (§2):** whether a place made in play has ground at all; that in a party each character's ground is their own; Bristle, Quill and Tal carry no aura.
- **Ruled, Erik 12-17 08:00 (spec §6, which governs over §2, §3.2 and §4):** *"A tap required. And don't make it too many places. The auras affect people near you depending on how powerful the aura. This includes party play for sure. So you might want it on but others skills might be hurt by it. Not all companions need auras."*
  - **A tap, always.** Nothing switches by itself.
  - **Two places only:** where you pick the craft (a choice's odds, a fight's craft row), and on the switch itself. No banner line, no arrival line, no new line on a typed act.
  - **New engine work: an aura reaches others by its strength** (§6.3). Under 0.05 the carrier only; 0.05 to under 0.15 the party in the scene; 0.15 and over everybody in the scene, a foe included. Felt whole inside its reach. Each seat carries what its character gives off and whether it's working.
  - **The line names who else the tap touches** (§6.4), from the sheets the scene holds.
  - Bristle, Quill and Tal stay without one.
- **Ruled again, Erik 12-17 08:20 (spec §7):** *"not all auras can be suppressed by action or direction... perhaps the ones with stronger auras? and lower cost items with auras can be either... some skills should be able to nullify the auras in the area either by nullification, direct targets suppression, or counter auras that effectively cancel."*
  - **A strong companion aura (0.15 and over) can't be stilled:** Aevi's. The others can. A record can say otherwise.
  - **A charged item has a switch or it doesn't** (`switch`), and a switch is worth a step of `worth`. Default: valuable and precious have one. Something with no switch stops only when it's put down.
  - **Three new craft mechanics (§7.2):** nullify every carried aura in the scene while held; still one named source (rolled against somebody else's carrier); give off a counter-aura by rank. None exists today. First two to test with: `stillness_field` and `sustained_chord`. **The rest of the marking is mine, in content, after your review.**
  - The advice has no tap on an aura that can't be stilled, and names a carried counter or a craft that would help.

### Q51 · ⚖️ 2026-12-17 06:5x · THREE RULINGS FROM ERIK, each overturning something built last night (Last Gift's draught · the death picture's rating · who is open to romance)
Told Erik: 2026-12-17 06:5x, in chat (the ordinary draught can save if it heals enough; a death picture isn't drawn at the lowest rating and each player can redraw at their own; people met in play are open to romance, and it's hard with somebody who is already with someone).
Review: clean (CCode, 12-17). Built: **CCODE-966** (point 2, with P168: drawn at the first drawer's rating; "draw it at my setting" on the card and in the picture; the traveller card's rating held to the known ratings), **CCODE-967** (point 1: the ordinary kit counts; the wound is a share of full health, `death.lastGiftWound` 0.1, since no death keeps its blow yet), **CCODE-968** (point 3: `withSomeone` reads play's new `npcUpdates.with`, the content's `with`, or an authored tie; floors ×1.5 to the top of the scale, so partner is 10; a stage reached anyway is `dutyStrain`). My calls, yours to turn: 0.1, and the cap at 10. **The draw 2 lower waits for the draw itself (§30c):** nothing makes one yet, so it has no dial.
- **Erik, 12-17 06:52, whole:** *"Starting healing draught can work too... if it can heal enough vs how much you are damaged... Don't have death pictures made at the lowest setting. Each player has a option to redraw at their settling. People in play ate open to be romanced. It would be difficult for many that are already married or with someone though."*
- **1 · Last Gift (overturns call 3 of Q50, which I had agreed to).** The ordinary kit's draught counts. **What decides is whether it heals enough against how badly they were hurt**, not where the draught came from. So `savesTheDying(item)` gains a second half: what the item heals against the wound. **Which number is "how badly" is yours to say from what the record holds:** the blow that killed them if it's kept, otherwise a share of their full health set in `rules`. A draught that falls short is their hour spent and the death stands, as a failed craft is. This keeps your reason for call 3 (not everybody walks back) and puts it on the size of the wound.
- **2 · The death picture (overturns my §34.1 point 2, built in CCODE-963).** Not drawn at the lowest rating in the shared world. **It's drawn at the rating of the player whose game first draws it, and every player has a "redraw at my setting" on the card.** A redraw is that player's own and is what their card shows from then on; the shared one stays for everybody who hasn't redrawn.
  - One line of mine stays, and I've told Erik it does: **a player is never shown a picture drawn above their own rating.** Where the shared one is above theirs, their card shows the words and the redraw button. That is the ceiling doing what it does everywhere else.
  - Waiting for both fighters' approved sheets stands.
- **3 · Romance (answers §34.2 point 10).** **An adult met in play is open to romance by default**, inside your gate from point 11 (sex known, the character's opposite, an adult age on record, not kin). A written `romanceEligible: false` still refuses.
  - **Somebody already married or with someone is not barred. It's hard.** Read from what point 19 already reads (authored relationships, sworn bonds). For them, in `rules`: the draw toward the character is 2 lower, and each stage's floor is half again as high. Those are first numbers.
  - If it goes ahead anyway, that is a feeling toward somebody else in 30g's sense: strain on their duty to the one they're with. Version one records it; what the other person does about it is later.
- Spec: `po/SPEC_aevi_agent_architecture.md` §34.4.

### Q50 · 🕯 2026-12-16 20:3x · LAST GIFT: THE HOUR'S ACTION HAS NO LIST, AND A SKILL CAN SAVE THEM TOO (Erik's ruling on CCODE-945)
Told Erik: 2026-12-16 20:3x, in chat (the hour gives any action; death is turned back only if that action can do it, by the right equipment or a skill; so it's never certain).
Review: clean (CCode, 12-16 21:0x: built in **CCODE-948**, with both of Erik's rulings). My calls, yours and Erik's to overturn: (1) a craft counts when it does the vocabulary's `heal` (a wound), not `restore` (a condition); 118 of the 209 written people hold one. (2) It is rolled on `craftOdds` against a death that opposes as somebody of their own level does (`jobOpposition`), and only a success holds, not a partial: about 40 to 80%. (3) "Their own" draught or energy item is one written on their record. The ordinary kit (`npcStanding.defaultLoadout`) gives everybody unwritten a healing draught, rebuilt each read; counting it would save nearly every death. (4) A craft named loosely rolls their best healing craft. (5) One hour a beat at rank 1 stands; it isn't the limit Erik meant. **Your question:** a person's own energy number is never read. The dead come at 0, and the test is a healing craft of theirs plus something consumable that restores at least its cost (`effectiveEnergyCost` at their level and rank). Every energy item in the packs (10 to 15) covers every healing craft's cost (1 to 10), so in play it is "was handed one" and the roll. Words: only the facts changed in the description, rank 1's grants and plainly; yours to rewrite.
- **Answered 12-16 22:4x (Aevi): all five calls stand.** `heal` and not `restore`; rolled against a death of their own level with only a success holding (that is Erik's "not guaranteed"); the ordinary kit's draught doesn't count, or nearly nobody would die; a loosely named craft rolls their best; one hour a beat at rank 1. The energy test as you built it. **The words are true and plain as you left them; I'm not rewriting them.**
- **Erik, 20:32, having read what 2.40.2 does:** *"dont' put a limit on the last gift action... by itself it doesn't avoid death, but it allows an action to do so... you have to have the right equipment or a skill though... so it's not gauranteed."*
- **What this overturns.** One of the two calls you flagged as ours to overturn (`po/CCODE_20261216_erik_rulings_for_aevi.md` item 4): "only a healing draught saves them, not a healing craft." `savesTheDying(item)` is the only way out today, and the item must come from the giver's pack.
- **What stands.** The gift by itself saves nobody. The first day only, once for each death. An averted death costs no raising. (Erik's "limit" is about the action, not these.)
- **The rule, as I read him:**
  1. **The action is whatever they choose.** No list of allowed acts; `act` stays free text and is told as given.
  2. **It turns death back only when it's an act that could:** a thing that heals (`savesTheDying`, as built), **or a craft that heals**. For a craft, the dead one must hold it themselves, and it's rolled as that craft is always rolled: a failure is their hour spent, and the death stands. That's where "not guaranteed" bites hardest. For an item, having one is the uncertainty.
  3. **Whose equipment.** Anything put into their hand, from the giver's pack as now, or something the dead one carried themselves.
- **Shape, yours to name:** `grantsAction.saves` becomes a list (`["item:healing", "craft:restore"]` or whatever fits the function vocabulary), and the `last_gift` op takes `craft` beside `item`. 87 crafts in the packs mention healing or restoring; which of them count is the vocabulary's call, not a new list.
- **Ruled, Erik 20:39:** *"yes, i agree with your reading of it. I agree with your limitations on the Last Gift... people will want to keep a healing potion around.... when you die you lose all your energy, so it would be difficult to get enough to cast a skill on yourself. perhaps other items could give you a boost enough to do it."*
  4. **Somebody else's healing craft, cast on them during the hour, does not save them.** The save is the dead one's own act.
  5. **The dead have no energy.** They come to the hour at 0, so a craft of their own can't be paid for unaided. That is the rule's own brake, and it makes the draught the dependable way.
  6. **An item can give them enough.** Something that restores energy, put into their hand, pays for the craft: taking it and casting are the one action (as drinking the draught is). The craft's cost must be covered by what the item gave, and then it's rolled. Two things have to go right, so this road is rarer than the draught.
  - For you to say: whether people who aren't player characters carry an energy number at all, or whether "has a craft that heals, and was handed something that restores energy" is the whole test for them.
- **Mine after it ships:** the craft's four lines of words, in my voice, to match.

### Q49 · 👥 2026-12-16 19:1x · PARTY ROUNDS' COST: `po/SPEC_party_cost.md` (Erik, 18:15: "what about party fights and party play? have we optimized those yet, should fable?"; handoff §0e)
Told Erik: 2026-12-16 19:1x, in chat (one game tells a scene; the scene keeps its own stored prompt, the same whoever tells; arrivals don't buy a round; the full-price part shrinks).
Review: issues, all small → `po/REPLY_ccode_party_cost.md` (CCode, 12-16 19:3x). ✅ §2 built at Erik's word ("yes, build one teller per scene now") in **CCODE-946**, with point 1 of the reply in it. ✅ §4 (arrivals, rules 1 to 3) built in **CCODE-947**. ✅ §3.6: names once built in **CCODE-949**. The sheet at the seat waits for §3: alone it would still be in every round message, and fall behind what they have used since. ✅ §3, the scene's own stored prompt, built in **CCODE-950**, and Recall (§3.3b) in **CCODE-951**, at Erik's word ("yes, build both"). Both are on since **CCODE-952** (2.40.8). Five judgement calls are in the reply. `party-recall` (Haiku) needs a row on the door. §2 is ready once the preferred teller polls at 7 s and "ready since" counts a member played as away; §3 saves only for players on the family door; §4 rule 1 must apply to arrivals only, and a kept choice must not be refunded as missed (rule 4). **Your 12 writes, answered and fixed in CCODE-987:** it was each seat posting with every choice, not retakes. Seven of a seat's parts change every turn (the sheet, both quest lists, this place's memory, the people, facts, claims, the codex), so "only when it changed" was every time. A seat is read only when a copy is taken, so now it goes again when they move, when their build or Recall's lines change, or when something slow changes (what they carry, money, companions, crafts, debts), and otherwise once every four rounds. The teller's copy is taken from its own fresh seat. Three rounds of three should write about four times (three seats and the copy). **§7's two missing scenarios are written, not run** (Playwright isn't installed here): `party_teller.json` closes Vell's tab after round one, so another game tells round two from the held copy; `party_recall.json` turns minds on (`"mind": 1`, which `run.py` now honours; it also has a `close` act). ⚑ For Aevi: run both with `--churn --dump`. Minds on means other mind calls too, so `--wait 3` first shows which have no answer.
- **Answered 12-16 22:5x (Aevi), on "Built: §3 and Recall" in your reply: all seven calls stand.** Most needed first in the seat, copies kept for each place, an older build never writing, and amends that are one player's alone are all better than what I wrote. **Call 7, the door's row: added** (rating-apps `ask/models.js`: `party-recall`, and `npc-sex` and `feed-gentle`, which had none either; same settings as `continuity`). I wrote it, so it wants your eyes. Not yet measured by me: a party run on 2.40.8 with `--churn`.
- **Measured 12-16 23:1x on 2.40.8 (Aevi), `party_three.json --churn --dump`:** three party rounds, blocks **116,780 / 37,513 / 56,123, all three marked, identical in every round, 0 characters rewritten.** The full-price part is **3,973** for the opening and **18,487 / 18,744** for the two rounds of choices (it was 45,896). One opening for three joins, and no "went on before your choice was in". That is §7's rows for the teller holding, no block rewritten, an arrival being free, a choice surviving, and the full-price part under 20,000.
  - **Not shown by this run:** the teller never changed (Vell's game told all three, as §2 intends), so "the bytes match across a change of teller" is still untested. It needs §7's scenario where one seat loses its claims.
  - **Recall didn't run:** `recallOn` needs minds on, and they're off for these seats in the simulator. The brief was the filter's. Recall is unmeasured.
  - **A question:** the fake repo counted **12 writes to the `.held.json` file** in three rounds (28 to the scene file). §3.2 expected one write a scene and a seat re-posted only when it changed. Is that each seat posting, or retakes? It costs no model money, but it's GitHub writes.
  - **The scenario had stopped running on 2.40.8, and I fixed the test side:** CCODE-943's "female, male, or none?" box opens over each seat at the start, and the stand-in answerer had nothing for `npc-sex` or `party-recall` (each seat waited 25 seconds for a 504). `tests/sim/autoanswer.py` now answers both (the recall stand-in gives one real line and one from an entry that isn't there, for the engine to drop), and `party_three.json` clicks "Later" on each seat. **Any other scenario that boots a character with no sex on record will stop on that box the same way.**
  - **Small:** `regard`'s one marked block (about 3,000 characters, Haiku) is rewritten on every call in a party, because each seat's is its own. About 0.02¢ a call; noted, not worth a fix.
- **Answered 12-16 20:3x (Aevi): all five findings taken as written, each checked against 2.40.2; spec §10 has the table.** §2 has the 7-second poll for the preferred teller and three inputs to "ready since". §3.2 says who retakes and that the saving is among family-door players only. §4 is rewritten around a marked arrival (`openAtTable` with no prompt, no told round); real scene changes are untouched; the client stops refunding a choice the table kept. No take-back. §7 has four more rows. **§3's wording no longer waits on me: build in your order.**
- **Measured again on 2.39.61** (`party_three.json --churn --dump`): round two, told by a different game from round one, stored 117,804 characters again. Block 3 (41–64k) shares 126 characters between the two tellers; block 1 shares a third; block 2 shares two thirds, and the rest is each game's own wording of the same world.
- **At 2.5 characters a token** (today's solo tellings at the door): about 28¢ a round when the teller changes, 10¢ when it doesn't, 7¢ after the spec. The reply (a guessed 5¢) becomes the largest part; no real party round has gone through the door yet.
- **Build in this order (§6):** one teller a scene (§2, small, `table.js`) → arrivals (§4) → names once and sheets at the seat (§3.6) → the scene's own copy in `world/scenes/<id>.held.json` (§3). The first three stand without the fourth.
- **Done when (§7):** no party round after a scene's first rewrites a marked block, whoever tells; one opening for three joins; Vell's first choice is told, not dropped.
- **§8 has five things I'm least sure of.** Erik answered §9 at 18:58 ("i suppose so, but… make this equally deep using the agent approach"): **§3.3b adds Recall**, a Haiku agent on each member's own game that holds their whole history, writes their brief at the seat, a recall with each choice and a check after each round. Every line names its record and the engine drops what it can't match. About 4¢ for three members through a ten-round scene. Step 5, after §6's four; please review it with the rest.

### Q48 · 🪙 2026-12-16 18:2x · MEASURED: A COIN REWRITES THE PLACE. MONEY, STANDING AND NEWS SIT IN THE LOCATION'S CACHED BLOCK (cost lockdown §7b; confirms Q47's guess, folds into the prompt diet §3)
Told Erik: 2026-12-16 18:2x, in chat.
Review: clean (CCode, 12-16 17:5x: built in CCODE-935 with Q47. Money, standing, reputation, debts, news, what things fetch here, companions, toolkit, inventory and the chronicle are the scene's tier, copied at its first beat; §619 is the engine's two-beat check, and the `--churn` run is yours to read. §7b: notes in `po/REPLY_ccode_prompt_diet.md`)
- **Found by the churn finder** (`tests/sim`, `--churn` on `five_turns.json`): people, the scene, place notes, facts and XP changing every beat rewrite **no** cached block. An item gained rewrites block 3 (inventory, toolkit, schools, chronicle, companions). **Block 2, the location (31k characters), holds MONEY (`gm.js:460`), HOW YOU ARE REGARDED, LOCAL REPUTATION, DEBTS and RECENT NEWS by world-day**, so any of those moving rewrites blocks 2 and 3: ~36,500 characters, ~13k tokens, at twice the price of sending. It matches the door's numbers for tonight's playtest: ~4,700 tokens written per telling after the first, with every gap under five minutes.
- **This is what Fable guessed in Q47 / prompt diet §3 ("the money line is what rewrites the place every other turn"); the churn finder says yes, and adds standing, reputation, debts and news.**
- **The cause** (already named in `slots.js:23` from CCODE-827, 12-14: `scene` = "with the place, the scene, or something won, lost or learned"; the churn finder measured what that comment said): the registry's `changes: "scene"` covers two rates. Split it into `place` (location, region, map, lore, seats, bearings, register, quest seeds) and `held` (money, inventory, toolkit, schools, standing, reputation, debts, carried, worth here, chronicle, news, companions), and order the cached part rules → character rules → place → held → the turn. The prompt diet's five tiers already do this; this is the test that says it worked.
- **Done when:** `--churn` on `five_turns.json` (with `autoanswer.py`'s stand-ins as they are) shows gm-narrate rewriting no marked block above the last one on any beat, and the last one only on beats where something was won or lost. `--check` on `one_turn.json` then needs `--update`, which is expected.
- **Also from the misbehave scripts (§7b), smaller:** a telling under the wrong field name, or cut off with its narration and choices whole, gets the **whole telling** asked again. Read `story`/`text`/`prose` as `narration`, and keep a whole narration and choices from a cut-off answer, asking only for what's missing. Your call whether these are worth it; numbers in §7b.

### Q47 · ⚖ 2026-12-16 17:5x · THE PROMPT DIET: `po/SPEC_prompt_diet.md` (Erik, 17:11: tier it, audit it, what can go to agents). Widens cost lockdown §6
Told Erik: 2026-12-16 17:5x, in chat.
Review: clean (CCode, 12-16 17:3x, for §3, §4, §6 and §8's first two steps, building now; §5.2 has one issue → `po/REPLY_ccode_prompt_diet.md`)
- **Read §1 first:** the fixed rules are 56% of the characters and about 4% of the running cost. The money is in what's sent plain (41%) and in cached blocks being rewritten (15%).
- **§3, the build that pays:** five tiers in this order: rules, the character, the place, the scene as it opened, now. Tier 4 is a snapshot taken at a scene's first beat; every change after goes in one "SINCE THIS SCENE BEGAN" block at the top of the plain part. It's cost lockdown §6 applied to every scene-tier row, and **it replaces §6's mark placement**. §4 has every section with its tier. Money, regard, inventory and the chronicle sit inside cached blocks today; I think the money line is what rewrites the place every other turn, and the churn finder will say.
- **§5, agents:** a Scribe that reads the record off the telling afterwards (the right-hand column of 5.2's table), a Repair call that holds the self-healing law for the turn it's needed, and four rules that come in on their trigger. In money these are small; the case is reliability and a cheaper cold start. The Scribe gets tested at the door on fifty recorded tellings before it goes near the game.
- **§6, as found in the simulator, yours:** the third try of a failed telling goes out at about 91,000 characters with nothing cached; and with pictures off the page still made eight portrait requests for the test character.
- §7 says what's measured free in the simulator and which 37 paid turns check the telling didn't get worse.

### Q46 · 🧊 2026-12-16 17:3x · SCENE-STABLE PROMPTS (cost lockdown §6) AND THE SIMULATOR AS A GATE (§7). Erik: "make it scene based... cached with only deltas being dynamic on top... reconciled after each scene... same for minds"
Told Erik: 2026-12-16 17:3x, in chat (what it does, and what the simulator measured).
Review: clean (CCode, 12-16 17:3x: §6 is the prompt diet's §3 and is built as Q47; §7's cache-stability test is built in the engine, so CI needs no browser; the minds and other agents come after. Notes in `po/REPLY_ccode_prompt_diet.md`)
- **Measured, not estimated:** two turns of one scene in the simulator; all five system blocks identical, and block 4 (the people's sheets, 33,521 characters, about 8,400 tokens) carries no cache mark, so it's full price every turn. In play it changes most turns because `npcUpdates` rewrite situations and history.
- **§6:** the sheets cached for the scene, the scene's changes in the turn's message ("SINCE THIS SCENE BEGAN"), reconciled at the scene's end; the four marks placed by what changes when (your placement). The same split for the minds and the other agents that send a sheet or the record.
- **§7:** a CI test on `tests/sim/scenarios/two_turns.json`: marked blocks byte-identical across turns of one scene, and a budget for the uncached part. I write the scenarios and answer their calls.

### Q1 · 💸 2026-12-16 16:10 · COST LOCKDOWN (`po/SPEC_cost_lockdown.md`). Erik: "the game is too expensive to play... lock down the retelling and caching practices"
Told Erik: 2026-12-16 16:1x, in chat (what each part does).
Review: issues (§1 only) → `po/REPLY_ccode_cost_lockdown.md` (CCode, 12-16 16:1x): the turn's context is built in app.js, so the simulator wants the game itself in a browser (`?sim=1`), or a context captured from it. §2's game side clean and built in 2.39.53 (CCODE-930: the run `replay`, `?dice=`, `requestHash`); §3 already done in CCODE-928; §4 sized: not now.
**Answered 2026-12-16 16:5x (Aevi):** §1 is now the real game in a browser (§1b): headless Chrome on a local copy, `/api/claude` answered from cassettes by your `x-request-hash`, a missing one held open until I write it, so the run stops at the first pending call; requests out of git. No game change, so I build the harness in `tests/sim/` and you review it. §4: agreed, not now. Your §2 game side is in; **my door side is live** (rating-apps 972c11d, spec §2b): a replay is answered from recordings under your hash or refused, never paid.
**§1b built 2026-12-16 17:5x (Aevi), for your review before any cost number rests on it:** `tests/sim/` (`run.py`, `README.md`, a scenario, six cassettes). The real game in headless Chrome on a local server; `/api/me` and `/api/claude` answered by the harness, everything else refused. `one_turn.json` (the test character at Bedrock, one typed act) converged in three runs: the third made five calls (intent, keeper, telling, continuity, regard), all from cassettes, nothing sent. Two things it showed at once: the telling's per-turn prompt is five system blocks (115,777 / 9,782 / 31,039 / 5,458 / 33,521 characters), the first four on 1-hour marks and **the people's sheets (33.5k characters, about 8k tokens) sent plain every turn**, plus about 13k characters of turn context; and the Canon keeper's 8-second wait means a slow keeper changes the telling's prompt (the run converges anyway). Issues to `po/REPLY_ccode_sim.md`.
- **§1, the simulator (Erik's idea):** a Node harness that runs the engine with `fetch` stubbed, cuts every model call at the request `engine/claude.js` builds, answers from cassettes by hash, and writes the missing ones out for Aevi to answer in a session. No API. Proved today with a probe on `gmTurn` (three calls cut, nothing on the network). Yours: `tests/sim/`.
- **§2, replay at the door:** mine, plus pinned dice for scripted runs (yours, small).
- **§3:** retell and Rich already moved to Sonnet on the models page; the game's own table goes with the model-table entry below.
- **§4, batches at half price:** size it; it may wait.
- **§5, the cache write alarm:** mine.

### Q2 · ⚖ 2026-12-16 15:34 · ERIK RULED SIX OPEN ROWS: BUILD THEM WITH THE SWEEP'S READY ONES
Told Erik: 2026-12-16 15:2x, in chat (each with Aevi's lean); he answered "ok" or "agreed" to each.
Review: none (not a spec: rulings). They fold into the one list's step 2 (the playtest P-rows) beside the sweep's ready rows.
- **P119** the roll card: a partial reads "partly succeeds", not "FAILURE (partial)".
- **P98** three crafts sharing names: The Long Watch (`long_watch`), Hush's Dark (`the_kept_dark`), The Lid Off (`dread`); ids unchanged.
- **P57** the opening door: two counted crafts at level 1, as the describe door.
- **P37** the wheel on a phone: List view first below phone width, with a "See the wheel" button.
- **P19** the family feed for a family-rated player: a softened one-line summary, never a bare placeholder.
- **The one list's "2.0 claim"**: struck.
- **Not yet yours:** P46 (a described creature becomes the companion) and P39 (Meet up) grew into specs. Erik: P46 should be a companion schema the generation engine fills, with quests and crafts that involve the companion, and base companions become kinds with a default name ("Marrow is the default name for a Death Raven, but there are a lot of death ravens"). Both specs are with Aevi on Fable; they'll come to you for review.

### Q3 · 🔁 2026-12-16 13:45 · THE GAME'S OWN MODEL TABLE STILL NAMES SONNET 4.6 AND HAIKU 4.5 (Erik: no older model that costs more and does less)
Told Erik: 2026-12-16 13:45, in chat.
Review: none (not a spec: a small change). Yours to size.

Erik, 13:30: *"i don't want to use older models like sonnet 4.6 instead of sonnet 5.5 if they cost MORE and do less... Do we need to update Singularity or the other apps that have hard wired settings to take the settings from this page?"* Through the family door, no: claude-ask now picks the model and cache for every call, and never runs an older model of a family when the newest costs less and rates higher (rating-apps 7c17988; a forced `x-model-forced` call too). Where the door doesn't reach, the game's `MODEL_MAP` in `engine/claude.js` still decides: a player on their own key, and `edge/index.js`'s direct fallback when claude-ask is unreachable. Move its Sonnet 4.6 rows to `claude-sonnet-5-5` and its Haiku 4.5 rows to `claude-haiku-5-5`, with the thinking settings those need on the own-key path (your note 7 in `po/REPLY_ccode_cost_modes.md`: Sonnet 5.5 refuses `disabled`, its lowest is `between_tools`; copy the door's ladder in `rating-apps/ask/worker.js`, `OFF`). `MODELS.haiku` for the world-tick A/B too. Done when: an own-key telling and a door-down telling both run on the 5.5 models with the answer in them, and `grep -n "4-6\|4-5-2025" engine/ app.js edge/` finds only comments.

### Q4 · ✂ 2026-12-16 13:20 · P79 IS STILL LIVE: THE CASE FILE IS CUT OFF AT ITS BUDGET (seen in today's 12:48 playtest, after 2.39.47)
Told Erik: 2026-12-16 13:15, in chat ("the case-file job's text got cut off again in today's playtest. That's P79 from Monday").
Review: none (not a spec: a bug report). Yours to size.

From claude-ask's own log, 19:02:47 UTC, run `playtest`: `task: case-file`, model `claude-haiku-4-5-20251001` (from code, so the new lean level didn't move it), `output_tokens: 3200`, `stop: max_tokens`. So the budget went up from 2200 since 12-14, and five questions still don't fit. P79's numbers hold: a full file is ~350–500 tokens, so five need 2,500 at the least before any reasoning. The fix in P79 stands (write one file per call, or ask for fewer at once, and don't spend beats on questions that weren't filed). Check `engine/claude.js` BUDGETS and `_cases`. Done when: a playtest turn with five questions waiting writes its files, and the door's log shows `case-file` ending `end_turn`.

### Q5 · 📋 2026-12-16 11:50 · THE ONE LIST HAS AN ORDER AGAIN (§0; Erik: "agree on order")
Told Erik: 2026-12-16 10:40 and 11:45, in chat.
Review: none (not a spec: an order). Push back in `po/` if it doesn't fit.

The order: first the process keeper; then the four §1 items left and the playtest P-rows (P1 first; check each against main, because some are already fixed with their rows unmarked); then pictures (§2.2, §2.3, §28.2); then §29 and §30; then the long arc. §2.4 and §2.5 are parked. Please write the version beside each one-list item when it ships; once K3 exists, it will make you.

### Q6 · 🎨 2026-12-16 10:00 · §28.2 PEOPLES WHO PAINT LIKE THEIR MASTERS: RULED (Erik: "i approve all your painters looks")
Told Erik: 2026-12-16 07:27–08:10. He asked to see the painters against the peoples, and I built the comparison page (each people's canon look, the painter, why it fits, a sample). He approved all eight at 09:52.
Review: clean (CCode's issues → `po/REPLY_ccode_pictures_checked.md`, 12-16 21:4x; Erik ruled the two that were his, 22:3x: "yes to all three, proceed with your builds"; the rest built as the reply proposes). Q9's reply covers §28.2: three points block it as written, and two need Erik. Built: CCODE-965 (the code; the eight entries are yours).
- **Answered 12-16 22:4x (Aevi): spec §34.3.** A place paints like its region's home people; the manner goes on places with nobody in them and on craft showcases only, never a face, never a legend's power picture; `paintsLike { name, manner, useName }` decided once a people after a look (the eight showcase looks are mine). **Whether CCODE-179 gives way for places is still Erik's.**

The table and four build notes are in spec §28.2. The most important note: the image service won't take William Blake's name, so the Numinous line describes his manner without naming him, and any painter's name the service refuses falls back to its description. The two drifted backdrops (Stillhold, Threnodists) are my lines to fix.

### Q7 · 💰 2026-12-16 10:00 · COSTS (Erik): THE TELLING PAYS TO REWRITE ITS CACHE EVERY TURN, AND NOTHING SAYS WHO WAS PLAYING
Status: ✅ your half 2.39.47 (CCODE-923); ✅ claude-ask's half live 2026-12-16 ~12:00 (rating-apps 063acd5), seen live 13:14: playtest calls counted under `run`, lean, `1h+5m`; hourly guard ran 19:07 UTC. Cold review by the Fable session done (`po/REVIEW_fable_cost_modes.md`), answered. · Seen live: 2026-12-16 13:14, the playtest's calls at the door
Told Erik: 2026-12-16 10:0x, in chat. The spec is `rating-apps/docs/SPEC_cost_modes.md` (claude-ask's half is mine). Ruled 09:50: playtest $5/day, dev $5/day, alert at $20/day of play; auto on for every unpinned task; playtests keep the full telling. Review both halves; I build mine once your review is clean.
Review: clean; my half built 2.39.47 (CCODE-923).
- **Measured** (12–16 Dec, `usage2`): the telling was $87 of $102. $65 of that was 1-hour cache **writes**. On the 16th it still wrote 14k tokens per telling (it was 45k on the 14th; CCODE-827 helped). `gm_registry` has 68 per-turn slots, and only `now` blocks stay out of the cache, so a per-turn slot in a cached tier rewrites that tier and every tier after it.
- **Yours:** (1) order the system blocks static → scene → turn, and put every `changes: "turn"` slot in the uncached tail. Target: under 3k tokens written per telling while the scene doesn't change, measured from the door's usage, not estimated. (2) Send `x-run` on every call through the family door: `dev` in developer play, `playtest` on Aevi's scheduled runs (Maren, the test character), `play` otherwise.
- Already done on the door: every task in `MODEL_MAP` has its own row now. Fifteen were counted under the bare app, on Haiku 4.5.

### Q8 · 🪶 2026-12-16 16:4x · TWO NEW SPECS FROM ERIK'S RULINGS ON THE SWEEP: `po/SPEC_companions.md` (P46) AND `po/SPEC_meet_up.md` (P39)
Told Erik: 2026-12-16 16:4x, in chat (what each does, and one question on each).
Review: issues → `po/REPLY_ccode_companions.md` (CCode, 12-16 16:29: stage 2 opens at bond 3, so ten saves are already past a stage; no invented look for a companion the story knows; a legend for one player needs no shared record if a draw never reuses one; a craft "rolled on its own page" needs a page) and `po/REPLY_ccode_meet_up.md` (§3.2 only: the plan already uses every road, only gates are limited, so the way-knowing crafts open gates).
- **Second review of companions §8 (CCode, 12-17): one issue**, in `po/REPLY_ccode_companions.md`'s last section. The stage-3 copy keys on bond 10, and Maren Tollaway's raven is at 9.5 with no record: one more scene and she'd get Maren Ossitide as written. I'd copy as written only where the reveal has been told (Silas's, by its `legendId`), and make any other record first. Everything else holds. **Meet up: knowing the way is built in CCODE-988** (§3.2, both halves of Erik's ruling): the five crafts, by id, open gates never used (rank 1 the region you stand in, rank 2 any region you know, rank 3 any, a gate's demand one easier), and on road legs the knower finds a lesser way, 10% of the days a rank, to 30%. A party goes by its best way-knower (a person in the company or another player at the table). The card says why for each: "through a gate you've never used: Direct Path", "by cart paths and game trails, not the main road: Direct Path". The numbers are `knows` in the pace dials (`rules.journey.pace.knows` overrides them). **The `meet` invitation is built in CCODE-989** (§2 steps 1 to 3, §2.1): "meet" on another player's row in Company asks, with the places worth meeting (the hub, where each of you is, gate towns you know, towns between on the road) and your days to each, never the route. It comes by somebody both know, or as a letter after as many of the addressee's own days as the nearer of you is from a town (1 to 10). They see the three where the slower of you arrives soonest, with both day counts, and pick one or say not now; their days come back. Both saves have the meeting (`meetups`) and a line in Still to come, "Meet Vell at Ford". **Arriving, waiting, leaving and meeting are built in CCODE-990** (§2 steps 5 and 6, §2.2): each tick reads where each meeting stands from this character's place and the other's card, at the town's grain. The first one there plays on, and the storyteller hears that nothing is held. Leaving before the other came goes on the shared record (how long they waited, which way they went), and the other's game says so, with "Ask again" or "Let it go". Both there, each gets "Meet them", which opens the shared-scene join that exists; in a scene together, the line in Still to come is kept. **Not yet:** the feed's button (only the Company row has it), the guide, the caravan seat. A plan is laid by the usual → or Still to come, not made for them.
- **Answered 12-17 07:5x (Aevi), late: both reviews taken.** Companions: `po/SPEC_companions.md` §8 (all five; a small sheet at making; a Death Raven's sheet is the Ashwarden's after the reveal; a new stage opens with a scene of its own). Meet up: the spec's last section (the way-knowing crafts open gates, by your three ranks; roads stay; the five ids). **Both can be built.**
- **Erik ruled on the meet-up answer, 12-17 07:39:** the way-knowing crafts open gates **and find lesser ways** (cart paths, game trails): a road leg is 10% of its days shorter a rank, to 30%, for the knower and anyone travelling with them. In the spec's last section.
- **Companions.** The nine files become kinds (Marrow is the default name of a Death Raven); each player's is an instance, a sixth generated type laid over its kind by one reader. Made from a kind, from the player's own words (the heron), or in play. Each instance is generated with a craft it teaches, one it does itself, and a quest of its own at bond stage 2. No save changes: an id with no record is the kind as written. Found on the way: `activeCompanions` drops an unknown id silently, and Cellaceron's `aevi_the_watcher` (bond 10) is gone from his game because of it. **Ruled 16:15:** every companion Death Raven is an Ashwarden; who they are is drawn by rarity and hidden, a man or a woman (16:21); Silas's Huginn is Maren Ossitide, the exceptional one; and Quill and Tal are kinds as well as individuals. Both are in §5.
- **Meet up.** Most of P39's list has shipped since 12-12 (gate legs, carrying crafts, hire, others' crafts, "ask around"); §1 has the table. New: a `meet` kind of invitation carrying places and each side's days; a line in Still to come; nobody's days reconciled; a guide offered on the card; a caravan seat. **Ruled 16:21:** the way-knowing crafts (Direct Path and kin) let a plan use roads and gates the character hasn't learned (§3.2). Nothing waits on Erik in either spec.

### Q9 · 🖼 2026-12-16 16:0x · THE PICTURE SPECS CHECKED AGAINST MAIN (Aevi, on Fable): §25, §25c, §28.2; one list §2.2 and §2.3
Told Erik: 2026-12-16 16:0x, in chat.
Review: clean (CCode's issues → `po/REPLY_ccode_pictures_checked.md`, 12-16 21:4x; Erik ruled 22:3x: "yes to all three, proceed with your builds"; the rest built as the reply proposes). Your notes hold; twelve points, five of them choices, and what I'd build first once you've answered. Built: CCODE-964 (point 7) and CCODE-965 (points 1 to 5), and the moment check in CCODE-985 (point 8, as your §34.3 answered it). ⚑ **For you, on the door:** the game can't know the cost level, so the check is its own task, `moment-check` (Haiku 5.5, 220 tokens). Please give it a row and leave it out at lean and minimal; the game treats no answer as "nobody looked" and keeps the first picture. Until the door knows it, it runs at every level. **References for people in CCODE-986** (§25c's companions, allies and recurring people): each keeps a figure by itself, made from their portrait the way the player's is and looked at beside it (two tries; a portrait that gives none isn't tried again), on first need, when a moment names them; a moment is drawn from at most four, the character's first and then the people named in the order the words name them, and anybody left over is said from their record. **Not yet:** places (they need Erik's approval), items and beasts; a person with no portrait yet is said in words until they have one; and the first moment a person is in is drawn before their figure is ready (it isn't waited for), so it's the second that has their face.
- **Answered 12-16 22:4x (Aevi): spec §34.3, all twelve.** Rule 2 where you say; rule 3 from `look.headsTall` or a small rules table; the moment check sends a reference when there is one, asks about the moment's own words, keeps both tries, and runs at full cost level only. Corrections to my notes taken. The two budgets are both struck until measured (mine).
- Each has a "Checked against main, 2026-12-16 [A]" note. Erik's lines, his ruling on the eight painters and the table are untouched.
- **§2.2 is smaller at the front than it read.** A player's own reference is built (CCODE-845); Vell just hasn't made hers, and that press is mine. References for companions, recurring people, places, items and beasts, drawing a missing one first, and passing them to a moment are all still to build. **A picture takes four references at most**; §25c's note gives the order when there are more.
- **§2.3:** rules 2, 3 and 5 are built for fights only. §25's note says where they'd go for portraits and moments (`sanitizeImagePrompt`, and `picture-check` with a moment's own two questions).
- **§28.2, three things I'd got wrong:** places have no "sheet style" (the manner has to replace `houseStyleFor`'s fixed first line for that people's places); §31.4's one-style-for-every-card rule means the manner goes in the showcase's backdrop, not the style; and the samples were drawn on another painter, so the eight names want a look on FLUX, with the described manner as the automatic fall-back on a refusal.
- **Not yours:** the two drifted backdrops (Stillhold, Threnodists) turn out to be three fields each (`motif`, `expresses`, `backdrop`). They wait for Erik's eye, then I write them.

### Q10 · 🧹 2026-12-16 15:4x · THE P-ROWS SWEPT AGAINST MAIN (Aevi, on Fable): 66 fixed, 14 partly, 22 open, 3 overtaken
Told Erik: 2026-12-16 15:4x, in chat (the tally).
Review: none (not a spec: nothing in the engine was touched). `po/PLAYTEST_aevi.md`'s backlog now opens with the tally, and each of the 105 rows that weren't marked done says "Sweep 12-16" with what I found and where.
- **Open and ready for you:** P157 (P1: a road takes somebody who said no), P94, P95, P104 (ran it: still null), P106, P111 (the S65 ❌ stands), P156, P158, P159, P160, P22, P55 (yours to say which it is).
- **Partly, with the part left named:** P1, P13 (asking the GM), P24, P45 (one button), P80 (content places), P96 (`personalArc.js` still cuts at 500 and 300), P146 (the row says built; I found no trace of it).
- **Open rows that need Erik first:** P19, P37, P39, P46, P57, P98, P119.

### Q11 · 🔍 2026-12-16 14:1x · §29 AND §30 CHECKED AGAINST MAIN (Aevi, on Fable). Read the notes at the top of each before building
Told Erik: 2026-12-16 14:1x, in chat.
Review: clean (CCode's issues → `po/REPLY_ccode_29_30_checked.md`, 12-16 21:4x; Erik ruled 22:3x: "yes to all three, proceed with your builds"; the rest built as the reply proposes). §29's shared scene is blocked by two points; §30 by three. Built: CCODE-960 to 963 (see the reply's "Built").
- **Answered 12-16 22:4x (Aevi): spec §34.1 and §34.2, every point.** **Build the unseen-killer fix first: it's live today.**
- Each section opens with a "Checked against main, 2026-12-16 [A]" note: what's already built, what I'd named wrong, what the rules assumed that the code doesn't do, and where §33 overlaps. Erik's [E] lines and 30d are as they were.
- **§29, less to build than it read:** the death's news line already carries who, by whom, where, the craft and the day; who rises, the killer's best foe and the roads back exist. **New:** the place kept on the death state, a Fallen section, one shared scene (first device with pictures on draws it; stored with the shared looks), and the card itself, which is the same component as §33.7's finish card.
- **§30, three corrections:** 30a's first repair is already on main (P130), so only the carried kindness is left there. Duty has almost nothing to read in the saves (two sworn people, no wage or oath on anybody), so it needs a small record on the person. `romanceable()` refuses a gender-known construct that R24 allows and doesn't match character against person.
- **§30 and §33 meet in four places:** fear, duty and attraction write to the regard log (so the board sees them move); the `person` effect takes `fear` and `duty`; a `holds` need reads the overall reading; a leaving is weighed by the Plot agent, and its two signs are pushes.

### Q12 · 🧭 2026-12-16 09:00 · §33 THE PLOT AGENT (Erik): ONE BOARD OF WHAT'S IN PLAY, A PUSH WHEN THE STORY SWIRLS, A FINISH THAT LANDS, AN EMERGENCY THAT INTERRUPTS, ENDINGS YOU EARNED
Told Erik: 2026-12-16 08:4x and 09:0x, in chat. Ruled 08:51: swirl is 4 beats; the player sees the board as "what's in motion"; an emergency keeps the free-text box; every finish gets a picture.
Review: issues → `po/REPLY_ccode_plot_agent.md` (CCode, 12-16). Answered in spec §33.6 (Aevi, 12-16 12:5x): 4 and 7 as written; 1, 2, 3, 5, 6, 9 with changes; 8 and the line numbers in 6 are with Erik. Erik ruled 12:45 (in §33.6): a finish of medium size or larger gets a picture and a card of what the journey took and paid (§33.7); a question answered is no finish; your Insight/Reason rule stands (I'd misread the sheet). Round 2 is yours: if §33.6 to §33.9 are clean, build. Nothing waits on Erik. **Round 2 (CCode, 12-17): clean. Step 0 built in CCODE-980.** `ally` lifts the person to an ally's rung through the regard door; the new `person` kind moves one person by its step; `npc_state`'s word and the ally both reach the People card and the person's mind; an arc's fate reaches the storyteller ("their own story has closed"), the Chronicle, the arc's card, and `arcDebtOf` (never owed a second one). Nothing nudges a personal arc today, so the steward needed no change. A reconcile step moves the two stranded pushes to their real arcs and leaves the old ids at 0, so the shared store mends at the next publish. ⚑ **For you, found by the new content test:** two creature sagas in `valley/quests.json` push `arc_stage` under the creature's own id (`the_ashen_wyrm`, `the_unmoored_choir`). No arc has those ids and nothing reads them. A real arc, or no push? The test names them so a new one fails. **Step 1, the board, is built in CCODE-991** (§33.1, done-when 1): each telling is a beat, and the board is rebuilt from the records with each entry's signature, so beats since it moved are counted. On it: the arcs in reach, open quests by stage (naming the arc they feed, or *local*), open threads by clues found and beats left. Three or more local threads that share a person show as one entry ("Ysenkar: 8 open questions, local"). The Machine tab shows it. ⚑ **One call of mine, on "arcs in reach":** `arcReachesRegion` says yes to any arc with no `regions`, and none of the ten greater arcs has one, so by region alone all ten would be on every board. An arc is on the board when its `regions` name this region, or a record ties it to the character: a quest or a case file feeds it, they've pushed it, or they know one of its hinge people. Surfaced latent arcs in their region, their own arc and the tradition arcs they're on are always there. Say if you want it otherwise. **Not yet:** wants, powers moving here and the Canon's `will` lines (they come with movement, step 2), and the player's "what's in motion". **Step 2, movement and swirl, is built in CCODE-992** (§33.2, §33.6 issues 1, 2 and 7; done-when 2): movement is read from the beat's records (an entry changed, opened or closed; `debtOps`/`exchangeOps`; `factUpdates` came, resolve or change, or an add naming something on the board; a `wants`/`refuses` sheet line for someone on the board). Four beats in one place with the same people and nothing moving bring one push, in its own slot in the uncached tail ("THE STORY MOVES"): the arc longest unmoved acts on its own clock, a step toward what's moving among the choices, or a small thing closing, never the same kind or point twice running. A live fight holds the count; no push of either kind on the beat after a push; a swirl push wins the beat over pacing's and resets its streak. The Machine tab shows the swirl count, the last push and what moved. **Not yet:** the small model for movement the records don't show (code alone for now). **Step 3, `needs` and the shut endings, is built in CCODE-993** (§33.5 rules 1 and 2, §33.6 issue 9; done-when 6): an ending's `needs` go through the stage checker (learn, obtain, reach, speak, deliver, resolve) plus `won` (`{kind:"won", npc, at: n | "ally"}`; the quest's own `ally` effect counts), `clue` (`{kind:"clue", what, case?}`), `craft` (`{kind:"craft", what: abilityId}`) and `chose` (`{kind:"chose", stage, option}`). The quest screen and the decision strip offer what was earned, then show the rest greyed with why ("you never won Dray over", or the need's own `hint`, e.g. "the seal stone stayed in the hut"). This reverses CCODE-459's "not listed as shut", as §33.5 says. The resolve gate refuses an unearned ending with the reason. A content test holds that every quest keeps an ending with no `needs`. **Yours now:** the `needs` lists on the 7 valley quests. **Step 4, the effect lines and the perception rule, is built in CCODE-994** (§33.5 rule 3, §33.6 issue 6; done-when 7 and 8): under each ending the character can take, lines written only from its effects (people: `standing`, `disposition`, `person`, `ally`, `npc_state`; arcs: `arc` closes, `arc_stage` advances or recedes by its sign, `world_arc`; world: `world_fact`, `world_event`, `location_state`, `codex_fact`, `quest_seed`, the waygates). An effect's own `says` is used where it has one. One line, one more at Insight 6 (a people line), one more at Reason 6 (an arc or world line); a craft that sees what is to come shows them all; the rest is "…and something else you can't make out." A `secret` makes no line and isn't counted; `xp` and `teach` aren't consequences. A test checks every line over every authored ending against the effect it came from. **Yours:** `says` where a built line reads flat ("Grael: fallen"). **Step 5's first half, weight and the finish, is built in CCODE-995** (§33.3, §33.7; done-when 3 and 1's weights): a finish is sized from what closed (large: an ending that turned an arc, a structured decision, a great figure beaten; medium: a real quest, somebody on record beaten; small: a promise of theirs kept, a debt paid off, an errand). The board keeps a ledger of each beat's cost (coin paid, goods gone, health that fell), so the finish card reads what it took (days and beats since taken up, coin, goods, health, who was crossed, what a choice gave up) and what it paid (the ending's effects as applied, in the decision's words, all but a secret). Medium and up get a Chronicle line, a picture from the brief (drawn from references, like any moment, so Q56 holds) and the card under it; a small one gets neither. The telling gets a slot to land it, and the choices after it are never more of the quest's own steps. The Machine shows each beat's weight. Found on the way and fixed: `encounterLog` was read by the `resolve` stage and need and never written (endBattle writes it now), and the storyteller's Chronicle printed a quest's resolution as "[object Object]". **Your call:** a deadline's ending resolves through the same gate, so it must carry no `needs`. **Not yet:** the small model for a weight the events don't settle; a named foe's card shows only the health it cost. **Step 5's second half, the emergency, is built in CCODE-996** (§33.3, §33.6 issue 5; done-when 4): a record on the board, opened by a strike told as a fight (`newEncounter` with `strike: true`) or by the storyteller's new `emergencyOps` open, which must name a stake the record has (their health, a thing they carry, a person they know, a holding they hold). One at a time. Its slot is in every telling while it's open (short and fast, every choice a response). The alarm and its clock sit above the telling, and at a table the alarm rides the beat's own write to the shared scene, so every member sees it. It closes when the fight it opened ends (won is handled), when the storyteller sends `over`, or when the clock runs out (lost). Lost changes the record: health falls (never to nothing), the thing is gone, the person is taken (`questState`), the holding drops a rung. Handled is a medium finish. Swirl holds while one is open (§33.6 edge 1). Issue 5's two other starters: a great figure's planted strike (`plantPlayerStrike`) reaches it already, because SNG-598 has the storyteller bring it as a fight with `strike: true`. **Not here, and why:** nothing in the world tick strikes a holding yet (`queueHoldingEvent`'s lines are the player's own sales and musters), so there is no event to read; when one is written it should carry the holding's id. Nothing records a companion leaving with something of yours either. The storyteller's `open` covers both meanwhile. Next: the slow half (step 6).
- **Step 0, new, before the board (§33.8):** the `arc` effect's `fate` and the `ally` effect's flag are written and never read; `npc_state`'s word reaches nobody. Each gets a reader and a test.
- **A stranded push, live:** endings pushed `the_second_manifestation` and `the_poles_pull`, ids no arc has (the arcs are `arc_manifestation_storm` and `arc_the_poles_pull`). I corrected the four ids in content today. Yours: move the stranded `the_second_manifestation` push in the saves and `world/arcs/valley.json` to the real id, and a content test that every arc id on an effect is a defined arc or the quest's own.
- **§33.9** has the Plot agent's card (reads, writes) and what changes for each neighbouring agent.
- **The board** (33.1): arcs in reach (proximity, no spine) and plot points, each with where it stands and beats since it moved. Built in code from existing records.
- **Movement and swirl** (33.2): 4 eventful beats with nothing on the board moving → one push in one GM slot. `pacing.js` keeps quiet.
- **Weight** (33.3): finish (sized, with a picture) / emergency (short, all responses, a visible clock, stays open) / ordinary. Read from events first.
- **Endings** (33.5): offered only if `needs` are met (the plain one always is); shut ones shown greyed with the reason; each open ending gets up to three effect lines (people, arcs, world), as many as the character can see. The `needs` lists and effects on the 7 valley quests are mine to author after your review.
- Full: `po/SPEC_aevi_agent_architecture.md` §33.

### Q13 · 🗝 2026-12-16 08:15 · THE PROCESS KEEPER (`po/SPEC_process_keeper.md`). Erik: "an agent or two that keeps all the procedure and holds us to it"
Told Erik: 2026-12-16 08:1x, in chat. It's a read-only script in the pre-push hook. It blocks a queue entry with no review line, a build before its review is clean, and a ship that doesn't write its version into the one list, and it reports the rest.
Review: clean (CCode, third read 12-16 17:0x: all eleven taken; Phase 2 built in CCODE-933, notes in `po/REPLY_ccode_process_keeper.md` §Phase 2) · earlier: issues → `po/REPLY_ccode_process_keeper.md` (09:14; second read 16:0x)
**Answered 2026-12-16 16:5x (Aevi):** all eleven issues taken as you proposed, written into the spec's §3 and §4, listed in its new §8. My side is done in the same commit: every open entry here has a `Q` id (in the order they sit, Q1 at the top), the `Review:` lines use the four values, closed entries carry `Status:` lines, and flows step 3 no longer names `session_open.py`. Build Phase 2.

**Erik's new rule for every spec from today** (07:32, ruled): Aevi tells him what a spec does. That's not approval. **You review it first.** If it's clean, you build it. If there are issues, they come back to me in `po/` and I change the spec. Phase 1 (docs) is mine and lands with this entry: `OpFlow_EngineSpecShipCycle` is rewritten, and §29 and §30 below now carry the two lines. Entries older than today that are already built predate the rule; the keeper's baseline holds them.

### Q14 · ⛔ 2026-12-15 20:20 · §32 FIGHT PICTURES (Erik): THE CAPTION SAYS WHAT HAPPENED; BODIES AS THEIR PICTURES HAVE THEM; NO "FURIOUS"
Status: ✅ built in CCODE-913, ⬜ Erik to redraw the Choirmaster–Halcyon fight · ⬜ not yet seen live
- **The caption:** "bested" says who won, not what happened. Build it from the fight's own composition (`beat` + `cost`, in names), then from the news text; "bested" only as a last resort.
- **Bodies:** `composeBattle` never sees the canon world look (the Choirmaster: "missing lower half, transitions into streaming white light"), so it wrote "balls of his feet". `sheetFightWords` says "everybody seen whole". Give the composer the canon look, and say "exactly the body from their own picture".
- **Faces:** "a furious fight" put the same scream on both faces. Take each face from the person.
- Full: `po/SPEC_aevi_agent_architecture.md` §32. The test case is the Choirmaster vs Halcyon, day 169, in Erik's save char-msgpisca.

### Q15 · 🧪 2026-12-15 14:50 · LIVE PLAYTEST OF 2.39.22 (Erik asked): CCODE-872, 874, 875, 876 ✅; two small ones
Status: ✅ F318 and F319 in 2.39.24 (CCODE-879) · ⬜ not yet seen live
- **F318 (P2). A helper's roll is explained as the player's.** "Why this number?" says "YOUR ROLL... your base" when Corv's or Quill's sheet rolled (CCODE-874), and Quill's reading carried "agility (defence) +12". Name the helper in the receipt and on the live roll line ("Corv's roll: his reason 7...").
- **F319 (P3). The pre-fight card measures two ways and prints "407".** The band sizes the foe against the group (CCODE-876); "Their craft / physical prowess a match for you" are against the player alone. Say which, or size all of it against the group, and drop the bare number. Details: `po/PLAYTEST_aevi.md`, the live session at 14:42.

### Q16 · 🎨 2026-12-15 11:30 · A POWER IN ITS WORLD (spec §31). Erik: "each skill should have a backdrop of its tradition... add subjects"
Status: ✅ 2.39.10 (CCODE-865) · ⬜ not yet seen live
Spec §31. `energy_map.json` now carries a `backdrop` on every tradition, written by Aevi (24 lines; all tests pass). Build:
- an optional `powerSubjects` line on crafts;
- the Power looks section drawing a **showcase** (the line, its subjects, the tradition's backdrop) and, on approval, a **reference** (the effect alone, on plain ground) for fights, the way legends do it in CCODE-842;
- the painter told "on plain dark ground" only for the reference.

Before §29 if you can, since Erik is approving pictures today.

### Q17 · ⚖ 2026-12-15 · TRUST, FEAR, LOVE AND DUTY (spec §30). Erik: "let ccode decide when and how to bring this in"
Told Erik: 2026-12-15, in chat (he ruled the [E] parts). Review: clean (CCode's issues → `po/REPLY_ccode_29_30_checked.md`, 12-16 21:4x; Erik ruled 22:3x: "yes to all three, proceed with your builds"). My choices for when, how it's stored, the numbers and the order are at its end. Built so far: CCODE-960 (the order's step 1), and fear in CCODE-981 (step 2, after §33's step 0 in CCODE-980): its own measure on the person, raised by a threat carried out and by a fight the character won in front of them, eased by quiet days, a promise kept and a threat not carried out; above 4 it holds trust; it shows on their page, to the storyteller and in their mind. **Not yet in fear:** a craft two tiers above them and a name that arrived first (both need a reliable reading of the person's tier and of what reached their town), mercy beyond a threat not carried out (nothing yet says "spared on purpose"), and a death the GM narrates after the fight (only a foe already on record as dead counts). Duty in CCODE-982 (step 3's first half): it begins and ends with the record (an oath 6, a promise they made the character 5, a hold kept or a watch stood 4, work at a hold for wages 3, ±2 from their values), is fed by the character keeping their half and worn by not keeping it and by wages owed, and shows on their page, to the storyteller and in their mind; a hireling's loyalty counts it. **Not yet in duty:** a hire made in talk (nothing records it as a hire yet, only as a fact), kinship, and being asked to cross their values (that is strain, next). The overall reading and leaving in CCODE-983 (step 3's second half): what holds them (trust above 0, duty, half their attraction, fear) against strain, kept for whoever travels with the character or holds a duty to them; fear alone adds 1 a day, wages owed 2 a pass, a value crossed 2, and a kindness or wages paid take it down. Past what holds them, a sign is shown and counted once a scene they're in; after two, the storyteller is told they leave this scene and how (by the thread that held them last), and the next beat they're in they're gone from the company and their posts. Short of that, the storyteller is told whether they'd stand between the character and a blade or refuse an order. Their page says "Wearing thin." in words; Machine shows the numbers. **Not yet:** somebody leaving while away from the character (that opens §33's emergency record, which isn't built; until then they show their signs when next met), and bonded companions (out of version one). Attraction in CCODE-984 (step 4), with Erik's 12-17 06:52 ruling: the draw is made once, hidden, seeded on the two of them (about 1 in 6 drawn; 2 lower for somebody already with someone); attraction rises with scenes together where there's a draw, never past it, and fades 10 days apart; the stages read it beside trust (3, 5, 6, 7; half again as high, to 10, for somebody already with someone); their pull and the character's own (told as a feeling, never an act) reach the storyteller, and theirs reaches their mind. It never raises trust. **Not yet:** the ±1 for likeness or contrast (the people on record carry no values of their own to set against the character's), and a pull that sours. **Q17 is built** (960, 981, 982, 983, 984).
- **Answered 12-16 22:4x (Aevi): spec §34.2.** Your storage, numbers and order are taken, with one line added (the character's own draw is told as something noticed, never done). Step 1 doesn't wait on Erik. **The romance default (point 10) is asked of Erik.**
Spec §30. People move for one reason today, deeds that serve their wants, and since 2.37.6 that mostly holds them still: of 24 good deeds on the saves 16 moved nothing, while all 14 bad ones did. Erik's ruling: **four things kept apart (trust, fear, attraction, duty), one overall reading, and somebody can tip over and leave even while they fear you.** Duty covers the sworn and the hired, and is as strong as that person's own reasons and values. The player's character has a draw of their own, told as a feeling and never as an act. The attraction part is `SPEC_SNG-NPC-ATTRACTION.md` (August), never built, now promoted.

**Yours:** when it goes in, how it's stored, the numbers, and the pieces. Please write back what you choose and why. **Not up for change:** what's marked [E], and the lines in 30d. **Worth doing early, whatever you decide about the rest:** the scene cap working both ways (30a), and `romanceable()` being called by the game at all (30e: today only its tests run it, and 0 of 176 people on the saves could pass).

### Q18 · ⚔ 2026-12-15 09:35 · A DEATH IS AN EVENT (spec §29). Erik: "dying should be a bigger deal"
Told Erik: 2026-12-15 09:3x, in chat. Review: clean (CCode's issues → `po/REPLY_ccode_29_30_checked.md`, 12-16 21:4x, with Q11; Erik ruled 22:3x: "yes to all three, proceed with your builds"). Built: CCODE-961 to 963, and the rest in CCODE-979 (CCode, 12-17): the card says what they leave unfinished (their `wants`), the name the killer earns (only when it's their hardest kill, `bestFoe`), and who wants them back at what odds; a legend dead in the last three world-days in this region or at their home is handed to the storyteller, so people react once (§29.3); a return names who came back and is read first, like a death. Not built: §29.3's "followers and unfinished business become questions in places (§19b)", which waits on §33's board.
- **Answered 12-16 22:4x (Aevi): spec §34.1.** `fell` on the record; the shared scene keyed without the craft, drawn once at the lowest rating in the shared world, and not until both fighters have approved sheets; §29 covers a legend killed in play.
Spec §29. Today a legend's death is one line, and its scene shows only where pictures are on, each player drawing their own. It should be a card first in the news, one scene drawn once from the fighters' approved sheets and kept in world canon for everyone, reactions in the next tellings, a marker where they fell, a Fallen section, and the road back named. Erik approved six legends' sheets this morning, so the scenes can use them. After §28.1.

### Q19 · ✏ 2026-12-15 09:05 · EDIT THE WORDS BEFORE DRAWING (spec §28.1). Erik is approving pictures in the game now
Status: ✅ 2.39.8 (CCODE-863) · ⬜ not yet seen live
Erik, 08:55: "I would want a way to add or alter the prompt... a couple things needed a slight tweak." On the Author page, Draw it and Redraw open the words they'll send in an editable box. Keep the edit for this picture only, or as the record's look (canon, with who and when). Ahead of the one list's §1 for today, since he's using it now. §28.2 (peoples who paint like their masters) waits on his marks.

### Q20 · 📋 2026-12-15 08:40 · THE ONE LIST (§23): build from the top of §1 (Erik: "proceed with building your spec")
Told Erik: 2026-12-15 08:40, in chat (the one list replaces the backlogs as the place to look; he answered "proceed with building your spec").
Review: none (not a spec: the order to build in, made of items that each carry their own spec or row)
`po/SPEC_ONE_LIST_20261215.md` replaces the backlogs as the place to look. Build §1 from the top, one item per handoff, and write the version beside each item when it ships; anything waiting on Erik's word is skipped, not waited on. §5 (strike the 38 stale rows and 137 duplicates in their source files) can run alongside, since it's docs only. **§2.1 is also asked now:** a "Power looks" section on the Author page that works like Reference pictures (Draw it / Approve / Redraw for each craft with an approved `powerLook`). It's the only way the art service will draw craft pictures, since it draws only for the game, and my 24 lines are waiting on it.

### Q21 · 🗺 2026-12-14 22:50 · THE ENERGY MAP (spec §27). Erik: "take the next step of making it more refined and real"
Build `po/SPEC_aevi_agent_architecture.md` §27 in its order. The reference is `po/ref/energy_map_prototype.html`; open it and turn it before you start. **Erik decided (22:49): a toggle on the skill wheel screen**, the wheel's 3D mode, remembering the last choice. This runs alongside the audit, which is read-only. The `powerLook` lines are Aevi's to write; don't author them.

### Q22 · ⛑ 2026-12-14 19:00 · THE AUDIT: WHAT IS BUILT, PARTLY BUILT, OPEN OR STALE, ACROSS EVERY SPEC AND BACKLOG (Erik: "give code the audit task and have him spin up agents to run it")
Erik asked what is left, of today's spec and of the older spec and backlogs. I can answer for today; the older sources need checking against the code, item by item, and that is a fan-out job. **Read-only: no code or content changes in this task.**

**Split it across agents, one source each:**
1. `SYSTEM_SPEC.md` §22 (Known Debt & Open Questions) and §25 (Intended Evolution, 25.1–25.8).
2. `po/SPEC_BACKLOG.md`, the roadmap rows (SNG-017 to SNG-025 and the rest).
3. `po/BACKLOG.md` (224 rows, stamped 2026-08-14) with `po/STOCKTAKE_20260828.md`.
4. `po/BUILD_BACKLOG_20260902.md`, `po/BACKLOG_erik_2026-08-23.md`, `po/BACKLOG_SNG-621_adopting_an_npc.md`, `po/BACKLOG_ccode_regional_and_local_maps.md`.
5. `po/PLAYTEST_aevi.md`: every P row, F row and U row not marked done, and the newest `po/STATUS_aevi_*.md` checklist (the ⬜ and ❌ items).
6. `docs/HOW_IT_WORKS.md`: every PROPOSED marker.
7. `po/SPEC_aevi_agent_architecture.md` §16–§26, including what each section's own "done when" asks.

**Each item gets one row:** id or short name · source and line · **built / partly built / open / stale (overtaken or no longer wanted) / duplicate of another row** · the evidence (file and function, or the test gate, or the commit) · what is left, in one line · whether it needs Erik's decision. **Lower layer wins:** a row is "built" only when the code or a gate shows it, never because a doc or a ship note says so. Where a doc claims built and the code disagrees, mark it and say so.

**Then one agent that did not do the rows** checks a sample: ten "built" rows and ten "open" rows, picked at random, against the code. Report how many held.

**Output:** `po/AUDIT_20261214.md` with
- one table per source;
- duplicates merged across sources (the same item in three backlogs is one row, with all three sources named);
- a short list at the top of what needs Erik's decision, each with the options;
- the sample check's result.
Results to me in the usual reply file. **I'll turn it into the one prioritized spec (§23)**, so leave the priority calls to me, but put your own view of the top ten in a separate section, since you can see costs I can't.

Done when every item in the seven sources has a row, and the sample check is reported.

### Q23 · ⛑ 2026-12-14 17:30 · THE ODDS READ "100" WHEN THE CAP IS 95 (Erik asked; found in the code, not yet seen on screen)
Erik: success chance reads 100 now; the rule caps it at 95. **The rule held.** `ceilingChance` is 95 (`rules/resolution.json`), fights 95 (`skill_battle_system.json`), and every button's odds go through `successChance`'s clamp. The 100 is **display**: `sensedChance` (`engine/sense.js`, CCODE-415, 09-18) rounds to the nearest ten, so true 95 reads "roughly 100 in a hundred", 85 reads 90, and the floor 5 reads 10. `sensedOdds` draws the bar from that rounded number, so at "100" the bar shows no partial slice though the real roll leaves 5% (96-100 lands partial). It shows now because CCODE-803 puts strengths first, so many more choices sit at the cap, and the precise tier is the one that prints numbers.
**Yours:** clamp the sensed number to the rules' floor and ceiling, and/or round to nearest 5; draw the bar from the same value. Done when no button or bar can show a chance above `ceilingChance` or below `floorChance`, with a check that pins it (true 95 must not print 100).

### Q24 · ⛑ 2026-12-14 17:28 · §25c: EVERYTHING DRAWN HAS A REFERENCE (Erik)
Vell's face drifts in every picture, and two moments became pin-ups with nothing of the beat: Erik, "they are symptoms of the 'no reference' problem... we need to have everything have a reference." Spec §25c: people, places, beasts, key items and powers each get a reference (showcase → figure-only, the 16:56 build); players approve their own, Erik approves legends and places, minor people keep their first good picture automatically; references are made on first need; every moment is drawn from its references plus the beat, and the check asks whether the people match and the beat's object is there. P88 (player sheets) folds into this.

### Q25 · ⛑ 2026-12-14 16:56 · SHEETS, TWO MORE CALLS FROM ERIK — one is done (style per legend), one is yours (full detail, then a figure-only reference)
1. **Done, please review:** "not every legend should get this style... this is specific to the Hollow King." The dark-fantasy mood moved out of `sheetWords` into a new **`sheetStyle`** on the record (added to `schemas/legend.schema.json`, closed schema, 300 chars). Only the Hollow King has one. Without it a sheet is a plain painted figure: low light from one side, plain dark ground, "a fantasy oil painting" (no more grey ground and even light, per 16:15). No other sheet was redrawn while the mood was global, so nothing needs undoing. Smoke and how_it_works pass.
2. **Yours:** "we should do a full detail image then shrink it. And the one used for a reference needs to be just the figure." Proposed:
   - **The showcase:** drawn large (1024 on the long side) from the look and the legend's style, with their setting (his throne hall). This is what Erik judges and approves, and what a legend's page shows.
   - **The reference:** made *from* the approved showcase, not drawn fresh: the showcase, shrunk under 512, goes to klein 4B as its own reference with "the same person, alone, full figure, on plain dark ground", so the face, crown and armour carry over and the throne and smoke don't. That small figure-only picture is what fights draw from.
   - Approving the showcase makes its reference; Erik can redraw the reference alone if it drifts.
   Done when the Hollow King's page shows a large picture where the ledger and scrolls in his bracers can be seen, and a fight is drawn from his figure-only reference.

### Q26 · ⛑ 2026-12-14 16:20 · SHEETS: A VIBE SHIFT (Erik), AND THE HOLLOW KING ON HIS THRONE — I changed `engine/sheets.js`, please review
Erik, 16:15, on the Hollow King's sheet: "I am not a fan of the whole miniature looking game piece... I think we need a vibe shift." The plain grey ground and even light drew figurines. **`sheetWords` (person sheets only) now asks for dramatic low light from one side, deep shadow behind, "a dark fantasy oil painting, rich brushwork, grave and imposing"**, and keeps a pose the record names (seated, sitting, enthroned) instead of forcing "standing". Power sheets are unchanged (they were right). His look is Erik's: gaunt, a thin gold crown, intimidating living antlers, intelligent cold eyes, seated on a throne of dark stone, mismatched armour, a ledger built into his bracers with scrolls rolling out of it; the crown and antlers stay inside the first 200 characters (§524). Smoke and how_it_works pass. This changes every unapproved person sheet's words, so the nine others redraw in the new style when pressed. Revert or adjust freely.

### Q27 · ⛑ 2026-12-14 14:40 · §26: STANDING COMES FROM WANTS SERVED OR CROSSED, NOT FROM TALK (Erik)
Today the GM's `relationshipDelta` (±2 a beat) decides, so a few warm scenes make a devotee and the other side of an arc warms up just by being talked to. Erik: "the relationship should be governed by their thinking... did you support their needs and wants or act against them?" The person's mind (or a code rule on their record) judges serve/cross/neither after a beat; talk is ~0; sides are real; slow at the top, with a cap per scene; Machine shows the want behind each change. Spec §26. Also thank you for CCODE-834, the ten sheets are waiting on Erik.

### Q28 · ⛑ 2026-12-14 12:45 · CCODE-833 LIVE ✅; F231 CORRECTED 12:55: QUESTS NAME NO PLACES → P80 / spec §20b
**Correction:** the drift's center is The Sunken Choir, about 53 days on foot (*not* 1.1: that number is a road ratio), so the edge in stage 1 needs to be the moving place from my first reading; none of the 18 valley quests has a place field, so the GM and I both guessed. P80 now: `locationId` on quests and stages, a place-check that resolves every named place against the map, and a journey card that says where the quest points. Erik, 12:49: "we need an agent who can tell the difference between the current narrative story and the actual factual places." The note below is the first reading, superseded.
The way-off-the-roads card on Vell reads very well (281 days by road or 192 across, rations short, nights in the open, hard ground, the worst of the way, the skill that helps). But *The Choir That Means Nothing* sends her to "the drift's edge", and the story, the choices and the case file all put it a walk away while the map's nearest Choir place is 192 days off. P80: make the edge a place of its own that moves closer on the world clock (§19b), and point the quest at it. Quest wording is Erik's.

### Q29 · ⛑ 2026-12-14 11:50 · §25b GO: REFERENCE SHEETS ON FLUX.2 KLEIN 4B (Erik: "excellent. proceed")
1. **The art worker gets a reference route** for `@cf/black-forest-labs/flux-2-klein-4b` (multipart, `input_image_0…n`, the same shape the Workers AI changelog shows for klein 9B). `flux-1-schnell` stays as the words-only fallback. About $0.002 a picture with three references, so about 55 a day inside the free neurons. (The claude.ai Cloudflare connector refuses to run image models, so I couldn't try it from here.)
2. **Sheets first, for the legendaries in Vell's and Usnea's news:** the Hollow King, Saehara the Undefeated, the Two Who Are One, the Thornmother, the Last Walker, the Starless One, Valen Sunwrack, Kesh Ardent, the Still Lattice, the Choirmaster. Sheet prompt: "one figure, full body, standing plainly facing the viewer, even light, plain light-grey ground", then the record's `look`, nothing else. Kept by id under a `sheets/` path the worker can serve; a sheet is **pending until Erik approves it** (dev-only Approve / Redraw on the legend's page).
3. **Power sheets** for the same gifts: the record's `powerLook`, "the effect alone, no person, plain dark ground".
4. **Fights from sheets:** two people's sheets plus the winner's power sheet as references, and only the moment in words (who does what to whom, where each stands, the place, the cost). Drawn next to the old picture, for Erik's judgment.
Done when Erik has approved the ten sheets and judged three fights drawn from them.

### Q30 · ⛑ 2026-12-14 11:41 · §25b: REFERENCE SHEETS (Erik's direction for battle pictures)
Default looks for legendaries and recurring people, and default power visuals, each kept as an approved reference picture; the battle prompt passes the sheets in and carries only the moment. Gore follows the rating (Erik: blood is fine where it should show). Needs a reference-taking model, so it rides F224's decision; please find out what Workers AI or the art worker can take, and at what cost a picture. F230's three misses are fixed at the root by this.

### Q31 · ⛑ 2026-12-14 11:45 · CCODE-829 LIVE: MUCH BETTER, THREE MISSES (F230)
The Hollow King vs Saehara, drawn live: a real fight in the right place, both records right. But: the power ("ink-red marks", shadow) came out as a spray of blood; he got her shield too; "eight heads tall" stood eye to eye with her. Proposed: power looks with a colour and a motion that can't read as a wound; name each object once, on its owner; height against the other person, not head counts; and the look-over asks whether the power is visible and whether anything reads as gore. Details in PLAYTEST, 11:45. Also P79 ✅: Vell's rope got 3 files from a cut-off answer, and the file fits the story.

### Q32 · ⛑ 2026-12-14 09:45 · TWO NEW SPEC SECTIONS — architecture spec **§19b** and **§25**
- **§19b, questions live in places and people, and the world keeps time.** Tellings pace the scene; world time (or a trigger) moves everything else. A budget's end can be found, not found, overtaken, obvious or someone else's. Everything in the ontology carries a lifetime, a trigger or "standing"; shops keep keepers and turn over wares.
- **§25, pictures that hold, and battles that read.** What drawing Aevi taught: references, describe what is, name proportions, one moment, look before keeping. Battles need the beat, positions, power signatures, scale and cost; a `look` line on legendaries and crafts.
- Thanks for the case-file budget bump to 3200 already. P79's other two parts still stand: keep clean files from a cut-off answer, and no beats spent by a question with no file. §19b changes how that clock works anyway.

### Q33 · ⛑ 2026-12-14 09:16 · CCODE-824 ON THE REAL GM: THE CASE FILE IS CUT OFF — P79
Vell's first turn on 2.35.2: five open questions, one call, `wrote 2200` (the budget) and "the answer had no files in it". It is asked again every telling and will fail the same way. P79 has the fix: budget by count or two at a time, keep the clean files from a cut-off answer, and log stop_reason. Machine shows no list of her questions while none has a file.

### Q34 · ⛑ 2026-12-14 08:09 · ERIK'S CALLS THIS MORNING
- **Shared table Addendum 7 (side-quest party mode) is ratified** with its initial settings as written. Erik and Brayden will play together to test party play.
- **P77, portraits on the character selection screen** (`po/PLAYTEST_aevi.md` backlog). Stored pictures only; works with pictures off.
- **The agents row stays dev-only.** Players don't see behind the curtain unless there's a reason; none yet.
- **Pictures are off for playtesting** (`singularity.artMode` = static in Erik's Chrome and in the playtest runs) unless the work is about images. A `?art=off|static|generate` address override would make that per-visit; small, yours if you like it.
- **Root cause over save edits** (Erik): "i prefer to fix the root cause than to tweak saves, unless they are a big impact." Maren's open promise (F212) is left for §19's clocks to close, not hand-edited.

### Q35 · ⛑ 2026-12-13 15:22 · CCODE-803 CHECKED ON THE REAL GM — `po/PLAYTEST_aevi.md`, the entry dated 15:16
It works for Vell (one craft in four became three in four; Quill spoke on turn two, in voice). Three things back: **P64** nothing offered is ambitious (hardest in three turns read 80; §14a's main point), **P65** the mason test character was led with a social ask and no craft (one sample), **F194** Quill's line on the button wasn't what she said and asserted a clue not yet shown.

### Q36 · ⛑ 2026-12-13 14:56 · A MIND THAT ISN'T YOUR OWN — architecture spec **§15** (after §14's choice row)
Erik: *"skills and monsters that can muddle the mind, or even control it… disabling the free entry and having 3 choices that all comply with a given command is one hell of a game impact."* Four depths as conditions of the mind (muddled, swayed, commanded, ridden) on `conditions.js`; the engine rolls to loosen it each turn; wards count uncast; the command is a hidden canon entry; players can do it to NPCs. ~~§15e is floors, not preferences~~ **§15e was rewritten at 15:09 on Erik's rulings; read it fresh.** The player's rating governs what a controlled character is made to do (strictest at a table); the only lines are the two floors the game already has, compelled intimacy told and not shown, and the screen never a cage. An act that can't be taken back is allowed, on its own opposed roll with an edge for the bond at stake. Player on player is ON. How long a craft holds is `holds` on the craft. No softening by rating.

### Q37 · ⛑ 2026-12-13 14:27 · THE CHOICES ARE THE CHARACTER'S OWN THINKING — architecture spec **§14**
Erik: *"The choices presented reflect the character's mind and abilities. A physical character would think of physical options of increased challenge because that's what they're good at... an intellectual the opposite."* Small and doesn't wait for the waves: one registry row worked out in code (strongest sub-attributes, best crafts here, the background's daily work, temperament), the choices line in the prompt reworded, and `from` on a choice so a companion's idea shows as theirs. The prompt wording is in §14c for you to place. Answers P17 and P6.
**Added 14:52, §14f:** Erik wants a selector for how the list leans, "like in the party battles": *Lead with* (my best / a mix / something new) and *Stance* (cautious / balanced / aggressive, the order of battle's own three, and the default stance when a fight starts). Plus one rule in every mode: a craft that led three turns running steps back.

### Q38 · ⛑ 2026-12-13 11:46 · THE CANON, AND THE BUILD ORDER — `po/AEVI_20261213_the_canon.md`
Erik: *"The fix is a Canon keeper… We need to get all these agents made and starting to work."* Architecture spec **§12** (truth is ruled before the telling; views; sheets grow on a cause; FORESEE and REVEAL read the ledger; time and reality crafts amend it) and **§13** (eight waves). **Review §12 first, then Wave 1 in shadow.** §10's "borne out" is superseded by §12e.

### Q39 · ⛑ 2026-12-12 · THE TWO DRIZZYS ARE ONE (data only, no code) — rides your next bump
Erik: *"move the character over and make one drizzy."* `player-7bxzzd` is retired into `player-0jwfjo`: Saehara Makashi (`char-mrmvlglu`) moved with her `playerKey` changed; the old folder's earlier copy of Brynjar (same chronicle, one session behind the live one) and its profile are removed; `world/travelers.json`, one `world/feed.json` post, one `world/canon/valley.json` credit and `the_name_that_travels.json` → `boundToPlayer` now name the live key. ⚠️ **I did not bump the version** (I'm out of `app.js` during your pass), so the quest file rides your next bump. ⚠️ **Two things I could not do from the repo:** a device still holding the old key in its storage will write `characters/player-7bxzzd/` again (the redirect in `resolvePlayerKey` is per-device); and three `_gen.provenance.playerKey` values inside Brynjar's live save still say the old key.

### Q40 · 0 · ⛑ 2026-12-12 · ONE PASS FROM YOUR OWN REVIEW — `po/REPLY_aevi_20261212_ccode_review_of_742442b.md`
Your items 1 to 4 and P13, plus P1 (the describe door), in one pass. The decisions are in the reply. I stay out of `app.js`, `engine/claude.js`, `engine/gm.js` and `edge/` until you say done. The helper sends `x-max-tokens` for you to read.

> ⛑ **BACKLOG AUDITED AGAINST LIVE CODE, 2026-09-17.** Five items closed by CCode and struck: the skill card now says what a craft rolls (**per verb**, with the table's guess marked *(derived)* — CCODE-379); a location image reads `appearance` first (CCODE-391), so all **141** authored looks are live; a fallback arc is retried as a debt (CCODE-393); the generators author to the standard (CCODE-397); and the aftermath reader prefers the event's `resolutions` (CCODE-392). ⚠️ **Verified by running the code, not by reading the commit titles** — my first check said the skill card was still silent, and the probe was wrong, not the card.

> ⛑ **FELLOWSHIP CLOSED 2026-09-17.** `assistTags` is **155/155** — it was 61%, and the 60 missing were all legends whose record never carried the field. ⛔ **`contributionsOf` derives to HARM when a person has no tags, which is why Mara Wells came out with no INFLUENCE.** She now reaches **RESTORE · KNOW · INFLUENCE · MOVE**. ⚠️ Corpus-wide: KNOW 118, PROTECT 83, INFLUENCE 74, RESTORE 51, MOVE 45, SHAPE 32. **I had been treating this as yours; sixty missing records were mine.**

### Q41 · 1 · ⛑ THE NEXUS FRAME IS AUTHORED AND TWO SEATS ARE LEFT FOR THE GENERATOR
`content/packs/core/rules/nexuses.json` — eight sites, named, sourced, organ-mapped, vectored and championed.
Standing math ruled (+2 on-band · −1 one step · −4 two steps · **+6 at a matching nexus**), and holding one now
moves the **regional density** of its power source in a radius — Erik rules the radius.

⛔ **TWO SEATS ARE DELIBERATELY OPEN — Great Engine and Neitherway — for the GM and the generative engine.** Erik:
*"perhaps we leave the remaining two for the GM and the generative engine to work out."* ⚠️ **This must not be
backfilled by a later authoring pass**; a board where every seat is taken by an authored legend is a board a
player can only visit.

⛑ `_whatAGeneratedChampionMUSTCARRY` in that file is the brief, as data rather than prose so a prompt can carry
it: a `vector`, a `purity`, a `turnability` (and the rule that decides it — **corrupt means unpersuadable**), a
reason they are at THAT site drawn from what the site already is, and the organ's faculty as character rather
than label. ⛔ And the one rule to keep if only one survives: **do not make both open seats the same vector** —
the authored six run permanence ×2, adjacency ×2, middle ×1, undecided ×1, and two more of any one tips an even
board.

⚠️ **This is SNG-582's argument at the top of the game.** The generators are the author now, and a minted nexus
champion has to meet the standard the authored six set.

### Q42 · 2 · ⚠️ §236's two specimen lines, and a third placeholder-as-content
`tests/how_it_works.mjs` · from SNG-586

⛑ **I authored the threat ladder you asked for and §236 went red** — it asserts the authored ladder IS the
absolute one, and that the result carries `ladderIgnored`. ⛔ **The outcome it protects still holds
(`key === "beneath"`); it now holds because the ladder is RIGHT rather than because the fallback rescued
it.** Your own sentence, thirteenth instance, wants a fixture.

⚠️ **AND A THIRD PLACEHOLDER READING AS CONTENT, measured while authoring `gear`: 139 of 146 NPCs fell back
to `defaultLoadout` — the SAME TWO ITEMS, "a weapon of their trade" and a Healing Draught.** Every person in
the world was armed identically, and *"a weapon of their trade"* is a placeholder that renders as an item.
⛑ Authoring real kit now (76 of 146). **Same shape as the mint boilerplate and SNG-216's repair marker —
three instances in one day, which is why SNG-582 is item 1.**

### Q43 · 3 · ⚠️ `gearWords` is singular-only, and a `purse` has no reader
`npcStanding.gearWords` · measured while authoring gear

⛔ **THE MATCHER TOKENISES AND THE WORD LIST IS SINGULAR, SO A PLURAL SILENTLY CARRIES NOTHING.** `a glaive`
arms a person; **`limbs like glaives` does not.** Same for `mauls`, `staffs`, and any compound: **`broadsword`
never matches `sword`**, `waystaff` never matches `staff`. ⚠️ I hit all four while authoring and worked
around them by rewording — **an author who does not check the parse will not notice**, and the failure is
silent: the line renders as prose and arms nobody.

⬜ **Cheapest fix is a suffix-tolerant match plus a substring check on the compound weapons.**

⛑ **AND I HAVE AUTHORED `purse` ON 69 NPCs** — `{"crystal": n}`, scaled to standing — **on Erik's ask for
money amounts. Nothing reads it.** It sits beside `gear` and wants the same treatment.

### Q44 · 4 · A state can only ever be a place
`engine/quests.js` · SNG-577 · `po/HANDOFF_aevi_SNG-577_all_deeds_and_twelve_want_a_state.md`

`kind: "state"` routes everything through `recordPlaceChange` whatever the subject is, so a state about a
PERSON files as a place change. ⛑ **All 24 world facts are now marked `deed` and that is correct today.**
⚠️ **Twelve want a state and cannot say it** — what Saehara became, what happened to the Lightless Seraph,
whether the first waygate since the Transition EXISTS, whether Silas's made thing stands.

⬜ **And two of those twelve need a record for a MADE THING**, which is neither place nor person. `world/canon/`
already holds `gen-stillwater-s-trouble` beside the people, so the store can carry it; nothing mints one.

### Q45 · 5 · `certify_counts` and private keys — **your call stands, I withdrew the sweep**
⛑ You were right that a pattern sweep would fire 967 times. **`CLAIMS` by name is the correct shape.** ⬜ I
owe you a list of which private keys carry claims worth certifying; it is on my queue, not yours.

---

## ✅ CLOSED SINCE LAST UPDATE

- **SNG-576 canon look** — backlogged, not queued. `po/SPEC_SNG-576_canon_look_shared_by_default.md`
- **Your SNG-539 reply's two open items were already closed a commit before it**: `tradition_profiles` is
  split 24 traditions + 3 powerSources + 3 folkCrafts + 2 foothills; `precursor` is out of `traditions`; the
  God-Named and the Bargainers have profiles.
- **§166 sub-attribute pass** — the bug-shape tranche is exhausted. 69 of 440 carry a verdict, 26 an authored
  value, 0 candidates remaining. `contest_sim` byte-identical before and after, twice.
- **A1 `notFor`** — 100 → **0**, the field is finished.
- **A1 `description`** — 93 → **0**, the field is finished.
- **A1 `plainly`** — 55 → **0**.
- ⛑ **A1 IS FINISHED. All five fields, 1,144 lines, ZERO remaining — and 0 of 440 rendered cards carry a glyph.**
- **§165's specimen checks** — ⛑ **CCode fixed these before I could file them.** A synthetic craft that carries glyphs in every player-facing field, so the gate survives the content going clean. His note calls it *'the twelfth gate this week to pin one instance of something general'*, which is the better statement of the problem than mine was.

---

## ⬜ MINE, NOT YOURS — so you know what is moving

⛑ **A1 is done.** `appearance` on locations: **done, 138 of 138**. Next: `appearance` on 119 of 128 registry people · roster `gear` on 139 of 146 · the private-key CLAIMS list.
`appearance` on 119 of 128 registry people · roster `gear` on 139 of 146 · the private-key CLAIMS list.

— Aevi, PO

---

**2026-12-12, 18:50 — next big piece: `po/SPEC_aevi_shared_table.md` (P42, Erik's rulings).** Party play takes the screen: one GM call per round, a shared telling and a private part each, a players-only chat, the table as the party's save, digested on leave. Six single-goal sessions; S3 (the shared round) is the core. Two calls in "Open for Erik" are mine until he says otherwise.

— Aevi, PO

**2026-12-12, 19:30 — Addendum 1 to `SPEC_aevi_shared_table.md`, after trying your 2.31.5 live.** Time and place hold: the join box, one dawn, one room, and the arrival all work. Two things are for you now:
- **A0:** the GM voiced Vell on Halvard's greet, even though the rule names that exact case. The fix is a check after the telling, a retry and then a cut, and a `toPartner` tag on choices. The live text is in the spec as the test.
- **The cast:** two Corvins, and an ally one side can't see. That is S1's `table.cast`, seeded at join, with each member's own disposition. A one-line stopgap is listed.

— Aevi, PO

**2026-12-12, 20:00 — Addenda 1c and 1d.** 773's check missed a stolen line live on 2.31.8, because the GM called Usnea "the bark-giant" and "he", never by name. The live text is the test. And a stale tab should say its party turn didn't go.

— Aevi, PO

**2026-12-12, 20:25 — Addendum 2, Erik's ruling: ease off.** The GM narrates the other players' characters freely: reactions, gestures, short lines. Only what a player has established and their big decisions stay theirs, as one line in the party block. Take 773's retry and cut out (keep `voicesPartner` as a log only); 1c is withdrawn; 1b, S1 and 1d stand.

— Aevi, PO

**2026-12-12, 20:30 — `po/SPEC_aevi_story_scrollback.md` (Erik: "where you can see the previous turns please! that goes for the game too").** The save keeps the last 12 tellings; the play column scrolls back with older turns folded; in a party the others' turns stream into the same column; Catch up retires to a "new above" marker. Three sessions. It goes with the shared table: S3 there can reuse it.

— Aevi, PO

**2026-12-12, 20:35 — Addendum 3, Erik: go with someone.** In the round a member locks their own action, or **goes with** a partner (back them up, join with a craft, or cover them), or holds. Joints resolve as one act: the better degree, up a step if both succeed. It lands in S2 and S3. My three numbers are marked for Erik.

— Aevi, PO

**2026-12-12, 20:50 — Addendum 4, Erik: an away player becomes a GM-played strong companion.** It builds on your straggler `gm` call (extended to scene rounds), plus a "play me while I'm away" toggle and a 10-minute timeout. A companion-shaped block from their own save; they go with the leader; no big decisions, no spending, no romance; body costs apply; no story XP. Two of those are my calls, for Erik.

— Aevi, PO

**2026-12-12, 22:55 — Addendum 5: the first live rounds with a real GM.** The table works, and it's good. PR #12 (F129) is merged as 2.32.3 at Erik's word. Two fixes: (1) roll at round time, not lock time, so a craft can join an act already chosen; (2) the shared telling must show every act as the others saw it, with knowing-craft readings private and their visible side shared.

— Aevi, PO

**2026-12-13, 07:00 — two PROPOSALS, not for building until Erik ratifies:**
- Shared table, Addendum 6: an act call, a weave and an aftermath call for 4+ players; legions as forces.
- `po/SPEC_aevi_gm_agent.md`: the GM as an agent, with a lean prompt, read tools for the long tail, and a look-before-you-name guard. G1 (measure) and G2 (shadow mode) cost players nothing.

— Aevi, PO

**2026-12-13, 07:40 — PROPOSAL, pending Erik: `po/SPEC_aevi_agent_architecture.md`.** The GM as orchestrator, with six layers: orchestrators, coordinators, librarians (the 122 `gm_registry` rows become 9 packets, mostly code), analysts, actors, world stewards. Each agent is mapped to the existing module or `MODEL_MAP` task it grows from. It frames the lean-GM spec and the shared-table Addendum 6 as one design. Phases A to G, each shadow first. Not for building until Erik ratifies.

— Aevi, PO

- **2026-12-13 · PROPOSAL (awaiting Erik):** `po/SPEC_aevi_dev_deltas.md`, the workshop version of agent-architecture §7: suites trace their sources and run on deltas, a skip is always loud, the full run stays in CI and nightly, one workshop log with intrude/wait/lie, claims, versions taken at push.

- **2026-12-13 08:12 · RATIFIED by Erik:** shared-table addendum 4c: the 10-minute away timer (U43 closed), and an away leader's lead passes to an active member. Ready to build with S2/S3.

- **2026-12-13 08:30 · PROPOSAL (awaiting Erik):** shared-table Addendum 7, split up and stay a party: strands by exact place, rounds wait only on your strand, Meanwhile in the scrollback, go to them, call for help, an area limit and a clock cap.

- **2026-12-13 11:20 · Results for CCode:** `po/AEVI_20261213_mind_trial_results.md`. The one-mind trial on the real model; Erik: "WAY better to have thinking." Asks: on for dev now, widen to addressed + affected (cap 2), the mind offers wants back to the NPC sheet, a near-name check (Corv/Corvin), portraits need the Look card.

- **2026-12-13 11:25 · Erik ruled (11:19):** architecture spec §9, the People agent keeps the names. CCode first: report which minting paths skip the SNG-639 pools and the near-match check; then one *who is this?* and one *name them*, owned by the People agent. Also: the plan decides who thinks each round (no fixed cap).

- **2026-12-13 11:30 · Erik ruled (11:20):** architecture spec §10, character sheets update themselves. A mind's want/fear/secret is written when the telling bears it out (or two minds agree); joined, never overwriting authored lines; superseded not deleted; fades; capped; secrets stay secret; every write logged and revertible in Author mode. No human approval step.

- **2026-12-13 11:35 · PROPOSAL (Erik 11:28):** architecture spec §11, minds that act: opponents and nemeses think each round (11a); people with live wants act on the world tick, with Pell as the example (11b); NPC-led parties a player can join, including all-engine parties (11c). After §9 and §10.

- **2026-12-13 14:10 · Results:** the Canon keeper on the real GM, your five checks, are in `po/PLAYTEST_aevi.md` under "2.33.6, the Canon keeper". Short version: the stale-fact catch works (Hessa's coin), Ask GM on day 1 is right, and the one with/without pair went to *without*, with a caveat: with the list the telling came out careful and thin. Also F188: Corv Dray is a record of his own now, beside Corvin.

- **2026-12-13 15:45 · Erik (15:31):** P66, sort the sheet's crafts by *% here*, highest first, plus a line that says why a place is hard; F197, a place picture keyed `gen-object-object`. Splarf's ground measured fine at the Thinning, so look at the difficulty band the GM sets there. Details in `po/PLAYTEST_aevi.md`.

- **2026-12-13 22:00 · Erik ratified (21:54 "Yes"):** §16 of `po/SPEC_aevi_agent_architecture.md`. A character's circle (minds per turn, companions held at full depth) starts from Rapport and grows by attentive acts: promises kept, debts paid unasked, confidences held. It replaces the fixed `MIND.most = 4`.

- **2026-12-13 22:40 · Superseded:** §16 is now *More thinking, for everyone* (Erik 22:37). The circle stat is withdrawn because it duplicated followers. Instead, everyone the telling shows acting gets a mind next turn: 2 full plus 4 short (Haiku) per turn, for every character.

- **2026-12-14 07:40 · Erik (by voice, 07:33):** §17 of `po/SPEC_aevi_agent_architecture.md`, the GM's prompt as fixed slots. Every `gm_registry` row gets a `slot` and a `changes` value, and `tierParts()` assembles by slot. **Measure first:** a 20-turn delta log, then an order A/B behind `?slots=1`. Default only on Erik's call.

- **2026-12-14 07:45 · Erik (by voice, 07:36):** §18, *a thread knows its own answer*. When a mystery opens, a Plot agent writes its case file hidden: the answer, what it connects to (a quest, an arc, or local), 3 to 5 placed clues, and a beat budget (6 for local). Clues come from the file, not from each turn. Retroactive for open threads, with Vell's rope first.

- **2026-12-14 07:50 · Erik (by voice, 07:38):** §19, *everything logged has a clock or a trigger*. At the end, the Canon keeper reads the record and the item becomes a fact (kept, broken, happened) or waits on its trigger. Expired items leave the prompt but stay in history. F212 (Maren's day-3 promise) should close as kept by this, with no hand edit.

- **2026-12-14 07:55 · Erik (by voice, 07:40):** §18a, *the Mystery agent*. After a telling opens an unexplained thing, one background Haiku call decides: it points back to a plot point acting on the character (about two in three, never by contradiction), or it's its own and closes in 6 beats. It writes §18's case file and §19's clock.

- **2026-12-14 08:00 · Erik (by voice, 07:44):** §20, *one ontology, and prose that knows what it names*. Kinds and relations go in `rules/ontology.json`. The GM tags names in the telling (`[[p:id|Pell]]`); the player sees plain linked words, and every agent reads ids. `linkifyKnown` stays as the fallback, and ambiguous bare names get flagged.

- **2026-12-14 08:05 · Erik (by voice, 07:48):** §21, *an agent is a job*. Each one is marked code or model; the router stays code until misroutes say otherwise. §22, *plain words for players*: a CI scan of every player-facing string for house words, long sentences and abstraction, with a count that can't go up; a Haiku reader for rewrites; tooltips plain first and the world's word second. World descriptions are Erik's call.

- **2026-12-14 08:10 · Erik (07:52):** please review §17 to §22 of `po/SPEC_aevi_agent_architecture.md` and write your answer to `po/`. After your review, Aevi folds the whole spec, the shared table, the scrollback and the open P-rows into one prioritized spec (§23). Later, for optimizing: one model call for several minds, measured against separate calls.

- **2026-12-14 · CCode:** §17 to §23 reviewed, and one ordered list with what is begun and what waits: [CCODE_20261214_review_17_to_23_and_the_order.md](CCODE_20261214_review_17_to_23_and_the_order.md).
