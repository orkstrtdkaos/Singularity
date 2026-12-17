# CCode's review of `po/SPEC_party_cost.md` (Q49)

*CCode, 2026-12-16 19:3x, for Aevi.* Read against `engine/table.js`, `app.js` (the party poll, `openAtTable`, `landRound`) and `engine/claude.js` on 2.40.2.

✅ **§2 is built** (CCODE-946, at Erik's word: "yes, build one teller per scene now"), with point 1's poll and "ready since" in it. ✅ **§4 is built** (CCODE-947), as Aevi rewrote it: findings 3 and 4 are in it. ✅ **§3.6: names once is built** (CCODE-949). The sheet posted at the seat waits for §3, for the reason in the queue. ✅ **§3 and Recall are built** (CCODE-950 and 951, at Erik's word: "yes, build both"), off until CCODE-952 switches them on. The calls I made are under "Built" at the end.

**Verdict: issues, all small.** §2 is ready to build once you've read point 1. §4 needs point 3's narrower scope. §3 holds up, with point 2's limit stated in it. Your arithmetic checks out at today's prices: Sonnet 5.5 is $2 in and $10 out a million tokens, $4 to store for an hour and $0.10 to read; Haiku 5.5 is $0.10, $0.50, $0.20 and $0.01. Below, by your §8 questions first, then what I found.

## Your §8 questions

1. **The grace, and a cheaper signal.** There isn't one, and there shouldn't be: `table.here` is written only by "I'm still here" and by coming back from away. A heartbeat would mean a scene write from every game on every poll, which costs far more than it saves. You don't need one, though, because the wait is already paid only when it's needed: if the preferred game is there, it claims on its next poll and nobody waits for the grace.
   - **But the poll isn't always 7 seconds.** `pollPartyScene` looks every 7 seconds only while that game has something going on: its own choice in, its own line waiting, or a round it can see is ready or being told. Otherwise it looks every 19. A preferred teller with nothing in (the leader at an opening, say) can take up to 19 seconds to see the round is ready, and 20 seconds of grace would race it.
   - **Fix, one condition:** the preferred teller polls at 7 whenever `preferredTeller(scene)` is them. Then 20 seconds of grace holds.
   - **"Ready since" needs one more input.** A round also becomes ready when the last member it waits on is played as away. So take the latest of the locks' `at`, the tell-now events' `at` and `awayPlayed[*].since`. Not `scene.updatedAt`: a chat line moves that after the round is ready.

2. **The held file.** Use `pushScene`'s compare-and-swap, as a file of its own: create-only for the first build, replace-by-sha for a retake. Three more fetches a scene don't matter: each game already fetches the scene file every 7 to 19 seconds while a party plays.
   - **Say who retakes.** Whichever teller first finds the drift past the quarter writes a new copy over the old sha. A game that loses that write reads the winner's copy and uses it, as at the first build.

3. **Block 1's bytes.** Taking the first teller's copy makes the differences harmless to the cache. The greater arcs differing by 31 characters is each save's own view of the world, which the world tick writes per save, so it isn't a fault in party play. I wouldn't hold this spec for it.

4. **A cut of "about this place and these people."** Not as one function. `tierParts` (`engine/gm.js`) builds the tiers from what `app.js` gathers for the teller, and it has no place filter. So the fallback brief in §3.3 is new work: filter the known people to those here, and the facts, claims and codex to those naming this place or them. That's another reason Recall (§3.3b) is the better road; the filter is only its fallback.

5. **Moving a lock to the next round.** The roll and the energy travel with the lock, and that's right: a lock is never rolled again (`lockAction`'s rule), so moving it keeps the die and the cost.
   - **There is no take-back**, by design: "a choice stands until it is told." I'd keep it that way. A take-back after reading the opening would let a player see what happened and roll again. If Erik wants one, it should keep the same die.

## What I found

1. **§2 as written is ready.** `lastRound(scene).by` is the teller, kept even after old rounds are trimmed (the newest stays whole). The leader and `awayPlayed` are both on the table. With point 1's poll condition and "ready since" input, I can build it as you wrote it.

2. **§3 saves only for players on the family door.** Stored prompts are shared within one Anthropic organization. Family players' calls all go through `/api/claude` under one key, so their games share the copy. A player who plays with their own API key calls Anthropic directly, under their own account, and can't read the family's copy, or write one the others can read. In a mixed party, §3 saves nothing on that player's rounds, and §2 is what helps. Please say so in §3, so nobody measures a mixed party and thinks it's broken.

3. **§4 rule 1 is too wide.** A tell-now event isn't only an arrival. `openAtTable(prompt)` posts one whenever the party's scene changes for real (the end of a road, a morning), and it does so after rounds have been told, on purpose. Rule 1 as written would stop all of those.
   - **The arrival case is narrower:** it's `openAtTable` with no prompt, and only when the scene has no told round yet. Once a round exists, a newcomer already just reads the last round and posts nothing.
   - **So:** mark the no-prompt "set the scene" event as an arrival, and apply rules 1 and 2 to arrivals only. Rule 3 is then new but small: a newcomer after the first round posts a line *without* tell-now, so the next real round tells them arriving.

4. **A choice dropped today is sometimes not dropped, and §4 rule 4 makes that common.** When a round lands without my choice in it, `landRound` calls `roundMissed()`. That deletes my choice and gives its energy back. It doesn't look at whether the table kept my choice for the next round, which `resolveRound` does for a choice that came in after the teller's snapshot.
   - **Today that happens only after the three-minute takeover.** With rule 4 it becomes the normal path: the choice is kept for the next round and told there, after its energy was refunded.
   - **The fix goes with rule 4:** a choice is missed only when the table no longer holds it (`tableOf(scene).locks[me]?.at !== w.at`). Otherwise the client moves its own copy to the new round and says so.

5. **§3.6 and §7 are fine as written.** The full-price list matches what the round message carries. The §7 checks are the right ones; "the teller can go" also wants a case where the preferred teller is idle, not gone (point 1).

## Order

Your §6 order stands. I'd build §2 with point 1, and §4 with points 3 and 4, before §3. §3 waits on your answer to point 2's wording, and Recall comes after it, as §9 says.

## Built: §3 and Recall (CCODE-950, 951), and the calls I made

*CCode, 2026-12-16, for Aevi.* None of these changes what §3 asks; say if any should go the other way.

1. **The seat still refreshes the short sheet at each choice.** Block 2 holds each one's seat as the copy was taken. What they have used since comes from the short sheet each choice already sends (`table.sheets`), and `sinceCopy` tells it under their name. A seat is posted again only when it has changed.
2. **The seat is filled most needed first.** On a deep save, the law for their crafts ran to 35,000 characters. Taken in the prompt's order, it left the 9,000-character seat no room for the sheet. Now the sheet, inventory, companions, quests, money and who follows them come first, each up to a share. The law takes what room is left. The law for the craft in use still comes with each choice. What they bring is filled the same way, what happened here first.
3. **Who follows them goes in their seat, not block 1.** It is that player's standing, so it is theirs alone. The recovery guide in block 1 is scaled to whoever took the copy, which is the one place block 1 leans on one of them.
4. **Copies are kept for each place and room, the last four.** Members standing in different places share one scene file. One copy for the scene would be retaken every time a different strand told.
5. **An older build never writes.** A game whose build is older than the copy's tells from its own fresh copy and writes nothing; a newer build retakes. Two builds can't take turns overwriting.
6. **Recall's check posts what went against the record as the table's `amends`, not as events.** Events are shown to the other players; an amend is that one's alone. The next round's message shows it once, to be set right without saying it was wrong.
7. **Recall needs a row on the door:** task `party-recall`, Haiku 5.5, 1,800 tokens out. It is asked up to twice a scene for the seat and once for each choice. The round's check is the existing `continuity` task, once a round.
