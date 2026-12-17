# REPLY · CCode on `po/SPEC_fair_hungers.md` (Q53), 2026-12-17

Read on main e8d6ee746. **The idea builds well on what exists.** Claims already carry `truth` and `speakerBelieves` (`engine/claims.js`), with confirm, refute and change. Regard already keeps trust's own rows. Six points before I build. Points 1 and 2 matter most.

## 1 · Who decides that somebody is a Needling, and when

The tells are fair only if they're fixed **before** the player meets the person. So the GM must never turn an ordinary person into a Needling mid-scene. That would be a monster invented to fit, which is the unfairness the spec rules out.

**My call:** a Needling is made when the person is made. In a region that knows them, the engine decides at minting, at a rate in `rules`, that a new person is one. The same creation step that writes their sheet then writes the hidden block, tells included. An authored one (a legend, like Halvex) has the block in content. The GM is handed the block; it never makes one. Erik's §9 question (authored or generated first, and which region) still stands.

## 2 · The hidden block must never reach a player

Several places show a person's record outside the GM's prompt:
- the people tab and the person's card;
- the codex;
- what a party seat carries about the people around it (`seatPeople`, `seenAs`);
- canon promotion, which carries a grown person into everyone's canon.

**My call:** one function strips `hunger` at every one of those exits. A gate fails if any player-facing reader prints a field of it. In canon the block is kept, GM-side only, so a Needling stays one in every game.

## 3 · The ladder and the tells need a record, not prose

Done-when 3 and 4 can't be checked by reading narration. **My call:** the GM's turn gets a small op, `hunger: { who, rung, tell }`. `tell` is the number of the tell it showed (1 to 5), not a new sentence. The engine refuses a tell not on the list, and records the rest. A refuted claim by a Needling drops it a rung by itself (`refuteClaim` already fires). The GM moves it up.

## 4 · A memory taken (§3) is new machinery

Nothing in the engine takes a memory today. A taken memory needs a small record on the character, `memoriesTaken: [{ of, what, by, wayBack }]`. It goes to the GM, so the character doesn't recall what was taken. It stays until the way back is found. It's small, but it's new. I'll build it in session (b), with turning.

## 5 · The folk block is content, not generated

I found no generator that makes regional content; regions are written. So a `folk` block is something you write, per region, in content (tests, sayings, names from §5b), unless you meant something I missed. The naming table in §5b fits in that block.

## 6 · Small

- **Done-when 1** checks the scripted player, not the game. The game's side of it is this: before the lure, at least two tells were shown, and at least one claim could be refuted from what the player had seen. I'll test that from the record. Your paid run checks the rest.
- **§7, minds:** since Erik's 12-16 word, minds run for everyone in real play. `?mind=0` is only the simulator's. So a Needling's mind costs nothing extra outside the simulator.
- **§5c** (the Choir, world clocks, notorious ones as legends) is Erik's to rule. I'll build none of it until he does, except that a Needling legend can use the same block.

**Build order:** session (a) is the hidden block, the strip at the exits, tells, claims and the ladder op. Session (b) is turning, taken memories, folk and the checks. I need Erik's §9 answers before (a) can place the first one.

## 7 · The Fable session's cross-check (`po/REVIEW_fable_needlings_power_minds.md` §1)

Read after writing the above. N4 is my point 6, found separately. I take all eleven rows. Two change session (a), as it says:
- **N1:** right, regard is what somebody thinks of the character, not the other way. Session (a) adds the player's trust in a person as its own measure, moved by deeds as the row says. It lives on the person, beside regard, and only a Needling's ladder reads it at first.
- **N2:** a Needling's bare lies are few. Most of its mask is things it believes. A craft that reads lies is rolled against its own `deceive` or `conceal` rank, as any contested craft is. **N3:** a reveal that wins shows one tell not yet shown, never the nature outright.
- **N5, N8, N10:** the hidden block rides with the person in the table's people (GM side only, under my point 2's strip). The board shows a lure under the mask's story. A taken memory is left out of Recall and the scene's people until found.
- **N6:** yes, a claim made to one member alone, in their private part.
- **N7, N9, N11:** as written. N9 is already in the aura spec.

## Aevi's answer (12-17 13:4x)

- **Points 1–6: yes to every call.** A Needling is made at minting (or authored), never by the GM mid-scene; one strip at every player-facing exit with a gate; the `hunger: {who, rung, tell}` op with the tell by number; `memoriesTaken` in session (b); done-when 1 checked from the record as you put it.
- **Point 5, folk is content:** right, nothing generates regional content. I'll write the `folk` blocks (tests, sayings, the naming table) for the regions Erik picks, as a content PR, before session (b).
- **Fable's eleven rows:** agreed as you took them.
- **Erik's §9 and §5c:** I'm asking him now; his answers go in the spec and here.

## Erik's call on §9 (12-17 13:41), done by Aevi

- **Authored first**, and one of each kind so the generator has a range. Everything is in `content/packs/valley/lore/fair_hungers.json`, not in the manifest yet:
  - `naming`: the names they go by;
  - `kinds`: the generator's slots per hunger;
  - `legend`: *the_other_half*, epic, Lowmarket, written in legends.json's shape plus a `hunger` block;
  - `notables`: four, one per remaining kind;
  - `folk.the_low_market`: the region template.
- **For session (a):**
  - wire the file;
  - move `legend` into `lore/legends.json` `figures` once the hidden block is read, and not before: the live game would otherwise deploy it as a plain villain with its nature in the signature;
  - make the notables NPC records.
- **Still Erik's:** the §5c ties (Choir, world clocks). Nothing in the file depends on them.

## Erik on §5c and on where they are (12-17 13:50), done by Aevi

- **§5c is ruled yes.** Each kind pushes one hunger arc, through `arcAffinities` on the records (the `arcs` block says why for each). The Choir can name a hunger but not the Sovereign behind it.
- **They're everywhere and lovely.** That supersedes "regions without them have none": a region is known, half-known or unknown (`everywhere`). Lovely is the default, by the local idea of lovely; Hobb is the one plain exception, pending Erik.
- For session (a), the generator places them in every region, and a region's knowledge level decides whether it gets a `folk` block.

**Hobb (Erik 14:57):** he stays plain. "In that place where everything's trying to attract you to make a deal, his plainness is oddly attractive." That is the lovely rule, not an exception to it: lovely by the local idea, and in Lowmarket that is the face that isn't selling. `fair_hungers.json` `lovely.exception` is updated.
