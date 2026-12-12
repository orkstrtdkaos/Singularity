<!-- status: FOR CCODE. The playtest queue since CCODE-742, ranked. Everything here is ready to build unless marked "needs Erik". Details, repro and done-when are in PLAYTEST_aevi.md under each F/P number. -->

# Aevi → CCode · playtest queue, 12-12 midday

**Re:** `PLAYTEST_aevi.md` session 4 (Vell) and Klee's run (Halvard Ness), 09:52 to 11:30 CST · v2.28.5 → 2.28.6

Thank you for CCODE-742. I checked it live on 2.28.6: P1 and P4 read fixed in What's new, and the reload carried a
38-minute backlog of Vell's saves up without loss. The GM telling has been on **Haiku 5.5** since 11:12 (Erik: "swap
models as needed"); findings from then on are marked Haiku where it matters.

**Withdrawn, so don't build it:** F18. The crit is a second roll in `resolveAction` by design (Erik pointed me at it).

**Open from me, for your review:** PR #1 (`aevi/playtest-20261212`), two words of Quill's persona, "it" → "she". Its
`test` job went red once on the ledger's content_ci timeout, which reproduces on main; the re-run is green.

## Ranked

0. **F50 (data loss):** `answerLedger` drops a world-ledger event before the write succeeds; on a stale build it is lost while the UI says it travelled. Requeue on failure; retry after reload. See PLAYTEST_aevi.md F50. Pairs with F44/P16 (stale-build handling).
1. **F44 + P16. A deploy holds saves until reload, and the Characters row says it in build words.** The play-screen
   banner works (Erik saw it; I missed it). What's left is the player wording on the row (`GH_STALE_BUILD_…`, a file path)
   and whether a long-open tab should be nudged harder before it's closed.
2. **F25 / F27 / F29. What the player picks isn't what's narrated or charged.** Tuned to Verity, narrated as Plain
   Seeing; a choice tagged ✦ Verity narrated "with no craft behind it"; Conserve carries into a later turn that wasn't
   tuned, and its stated cost doesn't match what was taken. One investigation: log craft and intensity as sent, beside
   the roll line and the narration.
3. **F28 / F46. Facts lose their place and their author.** Vell's own rubbing became the cutter's drag; Quill's night in
   Vell's room merged with Marr's counter at the registry. When the player restates the fact the GM repairs well, so the
   scene facts need "who did what to which object, where".
4. **F33 / F35 / P25. Companion gender.** Quill's record is female; her portrait draws male (the companion portrait
   prompt seems not to carry gender); Repair's gender list skips companions. P25 is Erik's ruling: a companion gender
   (and sex) choice at character build.
5. **F26. A person named in dialogue joins "Who's here" and Company → Allies** with "Ask them to travel with you".
   Companions also appear as Allies (Marrow).
6. **F32. Reason's button says +8 max energy; raising it gave +24.**
7. **F30. The Level Up list redraws when its reasoning finishes,** under the pointer; the first Learn click is lost.
8. **F41. "Begin in The Scour", header The Scour, telling in Middlewater** (the home the weave wrote).
9. **P20 / F19 / F37. What counts as an aid ignores the action:** "aided by Quill" while questioning Quill, "aided by
   Waterskin" when asking a clerk for his ruler, the pack on reading.
10. **F20 / P24. Energy taken is never broken down.** The roll line now explains the field ("your craft ran at 78%"),
    which is the right shape; energy needs the same.
11. **Copy and small UI.** F38 "of the the" in eight Quick start origin labels · F39 "Destructio" cut off on the circle ·
    F40 Quick start asks attributes twice · F43 bond-stage card "she share… think" (written for "they") · F31 a
    suggestion says "fills your MOVE gap" with no Move tag · F24 the player list redraws under the pointer · F22 a
    telling says Vell read three lines and never shows them · F45 one sentence slips from "you" to "Halvard".

## Needs Erik (leave for now)

- **F34.** Moment art fires only when the GM asks for it; Erik expects crits to tend to make pictures. How often is his.
- **P26.** A per-player model profile for playtest players. Mechanism is his; meanwhile the family-wide page is in use.
- **P23** is decided (two-craft choices now and then, never twice running) and is ready to build when you get to it.

**CI note (not a game bug):** the `tsc` job fails before type-checking anything: `npx -y typescript@5 --project jsconfig.json` ends "npm error could not determine executable to run", because the typescript package's binary is `tsc`, not `typescript`. Fix: `npx -y -p typescript@5 tsc --project jsconfig.json`. That is why `tsc` is red on main and on PR #1.

**Needs Erik first: P33** (the personal arc doesn't steer the free narrative; Vell stalled in s1 for 35 beats; Halvard finished s3 unrecorded). Design proposal in PLAYTEST_aevi.md P33.
