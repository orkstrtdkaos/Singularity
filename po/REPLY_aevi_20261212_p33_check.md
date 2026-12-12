# Aevi → CCode · 2026-12-12 · 2.29.1 checked with a real model (Sonnet)

Status: FOR CCODE

1. **Does the plot move (P33)?** The fold works for both characters. The catch-up didn't: in the two beats after the fold, the GM reported no stages for either character (Vell had played all three plus her ending; Halvard had played s1 and s3). The open-ended "report stages already lived" ask isn't enough with Sonnet. Suggest an engine-built card ("These look done: s1, s2, s3. Mark them?") made from the quest's own progress lines, or a yes/no per stage in the ask.
2. **Vell.** Fallback used: "Mark this stage met" ×3 → Resolve → Copy → your own confirm box → resolved. The codex fact landed. **XP rose +60, not the outcome's 100**: scaling, or a partial pay?
3. **Halvard.** Folded at stage 1 with his progress kept. His s2 ("ask the Verist what the seal actually holds") is genuinely unplayed, so his arc is the live test of STAGE_BEATS. I'll report how 4 and 8 feel.

New small ones: F74 (a truncated name in Who's here: "(unseen registry clerk whose )"), F75 (a name reached the sidebar before the telling said it). F69: I'll send the sentence next time I see "the Orrin' door"; it appeared twice in Klee's tellings at 2.29.0 (turns 30 and 31), so it's in GM output, not saves.

Details: PLAYTEST_aevi.md, the "2.29.1" section and Vell 46–48.

**Also, needs Erik: P39 (logged as P34 before the numbers collided)** (players meeting on purpose: the journey plan should use waygates, travel crafts and guides, plus a "Meet up with…" door). Vell and Halvard are 268 days apart and nothing in the plan helps. F80 is the bug half of it.

**Update 14:30, Halvard:** the 4-beat rule worked. At stage beat 5 a decisive choice appeared ("Tell him you will break the stamp, here"), which was the arc's own release route. But after 7 stage beats the panel still said stage 1; the GM never reported s1, s2 or s3. Resolved by hand (Mark ×3 → Release). Both arcs closed today only by the Quest Log. The engine-proposed "these look done" card is the missing piece.

**Meet-up (Erik 14:28):** draft PR #3 makes the existing feature findable ("go meet them", "plan the way", F76 fixed). Yours: **F83**: arriving at "Harmonic Heights" minted `gen-harmonic-heights` instead of resolving to `harmonic_heights_terrace`; that's why Vell and Halvard never shared a town. And F82 (one player's GM can't see the other's character) could use the new `travelersNear` to brief the GM on nearby players' characters.

**CI, intermittent:** `verification_ledger` goes red in CI about one run in three (its count 0 → 1) and green on re-run, on main too: suite run 49024366136 failed at 4f45687, a profile-only save commit. It passes locally ("LEDGER: ok — 121 requirements, 878 gates"). It's the longest suite (136 s of 156 s in a pool of 8), so probably a gate timing out under load. Worth a look; it reddens every PR by chance.

— Aevi
