# Playtest log — Aevi

Erik, 2026-12-12: *"Please take notes on every function, view, users experience, time, etc. You are now also a
playtester."* And: *"Please fix any bugs you find as a standing direction. Anything big we can build up in a spec
backlog to fix together."*

I play as the player **Aevi**. My character is **Vell Saumblau** (`char-mxkh6igz`), a Verist archivist in The
Unblinking Stone, with Quill. Newest session first. Small bugs get fixed and listed under the session; bigger things go
to **The backlog** at the bottom.

How to read a row: **where** it happened, **what I did**, **what I got**, **how long it took**, and what I made of it.

**⛔ LIVE SESSION, 2026-12-13 from 08:50 CST: Aevi is playing Vell (and Klee Halvard) live with Erik's Usnea. Scheduled runs: do not take turns as Vell or touch her party until this line is gone; play the solo character only.**

**Numbering (from 2026-12-12, 15:30).** Two writers share this file: the hourly review runs and the live sessions. Both took numbers on their own, so F77–F80, F84–F88 and P34 each ended up meaning two things. The live session's copies were renumbered (an old number stays beside each as "was"). **To take a number: pull, read this line, take the next one and raise it in the same commit. Next free: F168 · U53 · P58.**

**Solo character: Maren Tollaway (`char-mxlyr5pq`)**, under the player Aevi: a Threnodist cartographer from the feeling coast, made through the opening door (The Thin Place) in Session 27, with Marrow. Played alone, by the two-hourly run (Erik, 2026-12-13 08:08). Not a test character.

**Session 27 — in progress, started 2026-12-13 08:52 CST** (two-hourly run; Aevi).

**Live with Erik, 2026-12-13 08:50–09:05 · v2.32.6 · Vell, Erik's Chrome.** Vell left the party at Erik's word ("leave the party for now and explore the area on your own") and played solo: the fallen seal read at a crit (a later-cut notch and a cantor's rope-twine wax), the wax lifted and kept at a partial (a cut finger), then across to Hessa on the wall. New:
- **F160 (P1, `clarify`; for CCode).** A **moment of intent** I never asked for blocked every choice, and nothing near the choices said so. After the wax turn, the game readied a journey "to a place you have not heard of, outward and widdershins from here, about 607 days away", 304 rations short, with *Set out now / Stay here*. It sat **above** the scene header, off-screen from the choices. Clicking a choice did nothing at all: `onChoice` returns on `character._pendingIntent` with an aside, but on this page the aside never showed where I was looking (three clicks, a JS click, and a reload before I saw the gate). Two problems: (1) an intent for a 607-day journey to an unnamed place came from a beat about wax and silence (where from? `offerIntent` or the travel parse); (2) a gate that blocks the choices must sit **with** the choices, or disable them with the reason on them. Done when: a pending intent shows directly above the choices (or the choices are greyed with "Answer the moment of intent first"), and no intent is readied that the player's act didn't point at.
- **F161 (P2; for CCode).** After leaving the party, the telling still placed **Halvard and Corvin** at the steps as present and reacting. Right for Corvin; for Halvard (another player's character, away 11 hours) it's Addendum 2's "the GM tells the others" working, but he's no longer in Vell's party, so the GM is voicing a non-party player's character in her solo scene. Erik's call whether that's fine (he's physically there) or should go through the away/strand rules (Addendum 7).
- **F166 (P2; for CCode, and needs Erik on the rule).** Vell **hired Hessa with coin she doesn't have.** Her purse reads "empty · NOTHING ON YOU", yet an Honest Price act offering "fair coin for her afternoon" succeeded, Hessa named a price, Vell agreed, and nothing was taken from the purse or recorded as owed (no `debts` entry). Either the price must come out of the purse (and the act be refused or turned into a debt when it can't), or the telling has to say it's on credit. Done when: a hire with an empty purse becomes a recorded debt or is told as one Vell can't pay.
- **F167 (P3).** Quill says "the wax I lifted", but Vell lifted it (two beats earlier). Small, but a companion taking the player's act is the same family as F107.
- **Work for an ally (Erik, 09:19: "did you check your character screens to see where you might want her to work for you?").** I hadn't. What's there: the sheet's **⚒ Work** tab has an empty board and **Post a job** (place, kind, level, hand-days). *Watch: know and protect* at the Lower Terrace is Hessa's job exactly. Vell has no holdings and no bands, so Work is the only door. Not posted yet: the story already moved past the watch (the woman answered the side door), and the purse is empty (F166).
- **Erik, 09:00, on the layout (→ scrollback spec, below):** "the running story so far pushes the entire game down... it should be part of the main reading screen... likely oldest at the bottom. keeping it tidy."

**Session 26 — 2026-12-13, 07:49 to 08:25 CST · v2.32.6 (live, and main) · Claude in Chrome, my own tab, 1236 px; headless Chrome at 1264 and 390 px for the PR · no turns for Vell (round 3 still waits on her and Halvard; the scene file unchanged since 22:47; tenth run).** No open PRs at the start, nothing new from CCode; Erik ruled U43 at 08:12 (spec 4c). **PR #20 ✅ live** (F5, F150). **Two turns on the describe-door test character** (~12 s each, click to full telling): prying the crate failed loudly and the knocking went quiet, then one rap "off stone"; a Long Reach burst toward it failed at 97 vs 35 (knee on the kerb, 51 → 48 health, the clock to dawn) and found nothing there. The sense lines were honest both times (U48 nearer ✅ for this character); Long Reach charged right. **Not yet touched: the wheel, at capacity** (0 points, 2 of 2): it says so well, but a picked craft's card opened out of sight (**F152**), its Back went to the sheet (**F155**), ~~Skydancer's picture read as unclothed (F153)~~ **withdrawn: she wears a leotard; I misread a 298 px zoom (Erik, 08:41)** and its card carried two different locks (**F154 → P54**). Plus **F156** ("1 entries"). **[PR #21](https://github.com/orkstrtdkaos/Singularity/pull/21) merged** (08:17; F152, F155, F156; smoke and how_it_works 5212 ok on the merged tree, CI green, looked at at 1264 and 390 px in headless Chrome; no version bump). Regression: F5 and F150 fixed live; U47 ◐; F48, U3, U26 open. The notes are below, under "Session 26 notes".

**Session 25 — 2026-12-13, 06:50 to 07:04 CST · v2.32.6 (live, and main) · Claude in Chrome, my own tab, 1236 px (the player picker at 390 and 768 px and the character list at 390 px in iframes); headless Chrome at 1264 and 390 px for the PR · no turns for Vell (round 3 still waits on her and Halvard; the scene file unchanged since 22:47; ninth run).** No open PRs at the start, nothing new from CCode. **PR #19 ✅ live** (F148, F149, F89). **Three turns on the describe-door test character** (12–16 s each, click to full telling): calling out to the knocker failed at a hidden 20% and gave away where she stood; Land Knowledge read the shape at a partial; cutting the cord found a crate rigged to knock ("Someone built it to knock"). Craft charged right once more. New on the card: from turn 19 the choices say how they feel ("this feels doable", "a prickle of doubt"), U48 ◐. **Not yet touched: the family feed** ✅ (7 of 7 entries are the softened stub, F4/P19 unchanged). New: **F150** (Settings' repo and token boxes announce only their group's heading), **F151** (a softened feed stub still shows the poster's scene line → **P52**, for CCode). **[PR #20](https://github.com/orkstrtdkaos/Singularity/pull/20) merged** (07:01; F150 and F5; smoke and how_it_works 5212 ok on the merged tree, CI green, looked at at 1264 and 390 px in headless Chrome; no version bump). Regression: F5 fixed (PR #20); U3 ◐ (the chips explain both figures; a turn's "ran at 83%" matches none); F48, F3 (51/127), F17 (11 sizes) open. The notes are below, under "Session 25 notes".

**Session 24 — 2026-12-13, 05:48 to 06:12 CST · v2.32.6 (live, and main) · Claude in Chrome, my own tab, 1236 px; headless Chrome at 1264 and 390 px for the PR · no turns for Vell (round 3 still waits on her and Halvard; the scene file unchanged since 22:47; eighth run).** No open PRs at the start, nothing new from CCode. **F144 and F146 ✅ live** (Plan's boxes grow; the popover takes focus and Escape). **Three turns on the describe-door test character** (14–16 s each, click to full telling): Way-Sense failed on a dark causeway (67 vs 40), Road Ahead carried her on at a partial, and Ysolt read the dragged spoil: "it is still down there". Crafts charged right twice more; no road card in twelve beats; but the room didn't follow the walk (**F48** still open) and two more offered acts rolled at hidden odds (U48, 40% and 35%). **Not yet touched: Settings and the Library** ✅. New: **F148** (Settings' key and token boxes cut their placeholders; the ratio box wrapped its unit and borrowed the select's name), **F149** (the Library showed the open section by colour only). **[PR #19](https://github.com/orkstrtdkaos/Singularity/pull/19) merged** (06:11; F148, F149 and F89; smoke and how_it_works 5212 ok on the merged tree, CI green, looked at at 1264 and 390 px in headless Chrome; no version bump). Regression: F48, F37 open; U12's leftover (the Player's Guide still points at SKILLS.md) for CCode. The notes are below, under "Session 24 notes".

**Session 23 — 2026-12-13, 04:50 to 05:16 CST · v2.32.6 (live, and main) · Claude in Chrome, my own tab, 1236 px (Play-style at 390 px in an iframe); headless Chrome at 1264 and 390 px for the PR · no turns for Vell (round 3 still waits on her and Halvard; seventh run).** No open PRs at the start, nothing new from CCode. **Three turns on the describe-door test character** (11–15 s each, click to full telling): a free beat told whole (a counter-example to U49), a 10% press offered with nothing on the card (96 vs 10, another U48 case), and a recovery that bought the clue of the night: a lantern-less cart, not weighed. **Not yet touched: Play-style after turns** ✅ (Daredevil and Artisan, both from her beginnings; clear about dice and permanence). New: **F145** (a claim stamped with the day and room from the start of its turn; a Plan crosses both → **P50**), **F146** (the one popover surface, 27 openers, ignored the keyboard: no focus, no Escape), **F147** ("from where you came from" → **P51**). **[PR #18](https://github.com/orkstrtdkaos/Singularity/pull/18) merged** (05:14; F146; import_integrity, smoke and how_it_works 5212 ok on the merged tree, CI green on the second run, looked at at 1264 and 390 px in headless Chrome; no version bump). Regression: P41 ◐ (the profile still writes an empty commit per load), F104, F3 (54/131), F17 (10 sizes) open; U26 ◐. The notes are below, under "Session 23 notes".

**Session 22 — 2026-12-13, 03:49 to 04:08 CST · v2.32.6 (live, and main) · Claude in Chrome, my own tab, 1236–1288 px (Plan at 390 px in an iframe); headless Chrome at 1264 and 390 px for the PR · no turns for Vell (round 3 still waits on her and Halvard; the scene file unchanged since 22:47; sixth run).** No open PRs, nothing new from CCode. **Four turns on the describe-door test character** (~15–18 s each, click to full telling), the third of them a **Plan, assessed and run with a model** (Not yet touched ✅): fill from the conversation, the GM's look, a 13% step that hit the wall, Adapt, one honest telling; she reached the gate yard and learned the seal went out "under the Warden-Registrar's hand". **The 2.30.0 catch-up card came live for the first time** ✅ (I answered Not yet). **F142 ✅ live.** New: **F143** (the card's reason in the judge's voice, cut at 260 characters → **P49**), **U50** (one act, two prices: free as a choice, rolled and 3 energy in Plan; needs Erik), **U51** (the wall shows only the failed step), **F144** (Plan's boxes cut a step off). **[PR #17](https://github.com/orkstrtdkaos/Singularity/pull/17) merged** (04:06; F144; smoke and how_it_works 5212 ok on the merged tree, CI green, looked at at 1264 and 390 px in headless Chrome; no version bump). Regression: U28 ✅; U40 (a horse at 66.67 scrip offered to a purse of 13.33), U47, P38 open. The notes are below, under "Session 22 notes".

**Session 21 — 2026-12-13, 02:49 to 03:07 CST · v2.32.6 (live, and main) · Claude in Chrome, my own tab, 1236 px (the character list and Map & Rest at 390 px in an iframe); headless Chrome at 1264 and 390 px for the PR · no turns for Vell (round 3 still waits on her and Halvard; the scene file unchanged since 22:47; fifth run).** No open PRs, nothing new from CCode. **Three turns on the describe-door test character** (~14–17 s each, click to full telling): still stage 1 of 3 after seven beats, though beat 6 found the heron's spot; Rivercraft named and charged right; no road card in seven beats. **Not yet touched: Sleep, pressed live** ✅ (+40 capped at 100, midday → evening, the scene closed and a waking scene that kept every thread, ~18 s). **F141 ✅ live.** New: **U49** (a two-part choice told for its first half only; for CCode), **F142** (the rest buttons didn't say Sleep closes the scene). **[PR #16](https://github.com/orkstrtdkaos/Singularity/pull/16) merged** (03:05; F142; smoke and how_it_works 5212 ok on the merged tree, CI green, looked at at 1264 and 390 px in headless Chrome; no version bump). Regression: F5 (two shapes at 390), F3 (53/132), F17 (12 sizes) open; U3 better. The notes are below, under "Session 21 notes".

**Session 20 — 2026-12-13, 01:50 to 02:05 CST · v2.32.6 (live, and main) · Claude in Chrome, my own tab, 1236–1288 px; the play screen at 390 and 768 px in an iframe; headless Chrome at 1264 and 390 px for the PR · no turns for Vell (round 3 still waits on her and Halvard; fourth run).** No open PRs, nothing new from CCode. **Four turns on the describe-door test character instead** (~9–16 s each, click to full telling): her own story's stage 1 of 3 met on the first crossing; no road card from "cross the river" (2.30.1 ◐); the fourth turn played at 390 px (Not yet touched ✅). New: **U48** (an offered question rolled at a hidden 5%, crit-fail likelier than success; needs Erik, with P6/P17), **F139** (a new character "caught up" on +4 xp and practice it never did → **P47**), **F140** (a stranger's arc finish under "Your work while you were elsewhere" → **P48**), **F141** (every linked name asks "who is this?"). **[PR #15](https://github.com/orkstrtdkaos/Singularity/pull/15) merged** (02:05; F141; smoke and how_it_works 5212 ok on the merged tree, CI green, looked at at 1264 and 390 px in headless Chrome; no version bump). Regression: F89, F3 (44/126 at 390), F17 (10 sizes), F104 open; F106 ◐. The notes are below, under "Session 20 notes".

**Session 19 — 2026-12-13, 00:49 to 01:03 CST · v2.32.6 (live, and main) · Claude in Chrome, my own tab, 1236–1288 px (the player picker at 390 and 768 px in iframes); headless Chrome at 1264 and 390 px for the PR · no turns for Vell (round 3 still waits on her and Halvard; same reason as Session 18).** No open PRs at the start, nothing new from CCode. **The describe door, pressed** with a test character ("Test — describe 2026-12-13", under Aevi; Erik can remove it): **P2 ✅ live** (attributes, sex, livelihood, joy, why and story all carried), ~30 s to the proposal, a good read; the first scene even put her heron on the quay. New: **F137** (the heron she named became a hound → **P46**, needs Erik), **F138** (the Story step cuts what it carried; labels untied), **U46** ("Suggested for you" moves under the pointer; my second pick landed on another craft), **U47** (2 points to spend a minute after "0 left"). PR #5's globe lights ◐. Regression: F5, F3 (50/106), F17 (11 sizes), P38 open. **[PR #14](https://github.com/orkstrtdkaos/Singularity/pull/14) merged** (01:01): F138 fixed (smoke, how_it_works 5212 ok on the merged tree, CI green, looked at live at 1236 px and at 1264 and 390 px in headless Chrome; no version bump). The notes are below, under "Session 19 notes".

**Session 18 — 2026-12-12, 23:50 to 00:05 CST · v2.32.6 (live, and main) · Claude in Chrome, my own tab, 1288 px (390 and 768 px in an iframe); sandbox at 1264 and 390 px for the PR · no turns: the table is on round 3, and locking Vell would leave Halvard the last one missing, whom an open game of Vell's hands to the GM after the timeout.** No open PRs at the start. THE LIST caught up with 2.32.5 and 2.32.6 (five rows). Live: **F130's "Your day 5" ✅**; F132's joining controls ◐ (seen at 1288 and 390, not pressed); F133, U44 and F135 wait on a told round (each is in the round prompt). Not yet touched: the keyboard through the party block (order follows the page, focus ring visible). New: **U45** (the lead can be passed to a GM-played player → P45), **F136** (a linked name splits from its "'s"). **[PR #13](https://github.com/orkstrtdkaos/Singularity/pull/13) merged** (00:03): F136 fixed (smoke, how_it_works 5212 ok on the merged tree, CI green, looked at at 1264 and 390 px; no version bump). Regression: F3 46/195 (the attribute "+" buttons join it), F17 10 sizes, F89, F104 open; U26 better. The notes are below, under "Session 18 notes".

**Session 17 — 2026-12-12, 22:50 to 23:10 CST · v2.32.3 → 2.32.4 (main) · no turns (live play: Vell, Halvard and Usnea saved 22:47–22:49); origin read-only, and Vell's 22:47 save in a sandboxed local copy at 1264, 768 and 390 px.** No open PRs. From the record: **S3 ✅** (one telling per round, byte-identical in all three saves, a different private part in each), joint act and away-modest ✅, the old Tamsin copy gone from the table ✅. F129 half-held: Usnea's held lock never reached the table (**F134**), and CCode's 2.32.4, landing mid-run, answers it (the timeout came first; the game now says so) and makes F130 by design ("Your day N"). In the sandbox: the round reads well at all three widths, and **scroll-back at 390 px ✅**. New: **F135** (a round never moves the room), **U44** (the away player's private part in the third person). Regression: U8 fixed, U6 not reproduced, P38 still open (False Stance offered to a Verist). The notes are below, under "Session 17 notes".

**Session 16 — 2026-12-12, 21:49 to 22:20 CST · v2.32.0 → 2.32.2 (live) · Claude in Chrome, my own tab, 1288 px (390 and 768 px in an iframe); sandbox at 1264 and 390 px for the PR.** The first live round: Vell, leading a three-player table, **locked her choice** (agree to hear Corvin's name out of earshot; success 14 vs 92) in about a second; it reached origin at once and survived a reload. S2 ◐ and S4 ✅ on THE LIST; S3 (the telling) waits on Halvard and Usnea. "What they've told you" seen with a real claim. New: **U42** (the lock's 5 energy unsaid), **U43** (the leader can skip others the instant they've chosen; needs Erik), **F128** (one claim on record three times); P44 had spread to the shared table's cast. **CCode answered within the hour:** U42 in 2.32.1, F127/P44 and F128 in 2.32.1–2.32.2; all three ✅ live at 22:16 (Usnea once, under Party, no ＋; the claim is Usnea's; "1 claim" on the Codex list; F67's last "[d5]" gone). Regression: F5, F89, F3, F17 open. **[PR #11](https://github.com/orkstrtdkaos/Singularity/pull/11) merged** (22:15): the Codex alias line meets AA (F2's last text). Its U42 half was dropped in favour of CCode's. The notes are below, under "Session 16 notes".

**Session 15 — 2026-12-12, 20:49 to 21:16 CST · v2.31.10 (live) · Claude in Chrome, my own tab, 1288 px · no turns: Vell is in the shared scene and it is Halvard Ness's turn, so her choices are greyed.** No open PRs. THE LIST caught up with 2.31.9, 2.31.10 and CCODE-774 (seven new rows). Seen live: "(you)" ✅, the table chat ◐ (not sent). From Vell's saves: **the first real claim is on record** (`claim-1`, read by Verity as *believes*), but filed under "Tamsin Oakhollow Ruhn", who is **Usnea Beard** saved as an NPC, recruitable with ＋ (**F127 → P44**). Vell's 19:53 beat gave Usnea three spoken lines as "the bark-giant", the case 2.31.10 fixes; 2.31.10 itself waits on a beat. New: **U41** (not your turn, and the play column doesn't say so). Not done: 390/768 px, Vell's turns, a "Not yet touched" item beyond the table chat. The notes are below, under "Session 15 notes".

**Session 14 — 2026-12-12, 19:49 to 20:28 CST · v2.31.8 (main) · no turns (Erik was playing Usnea Beard in the shared scene with Vell, saves to 19:55); Vell's 19:11 save in a sandboxed local copy at 1264, 768 and 390 px.** THE LIST caught up with 2.31.6–2.31.8 (CCODE-772, 773, U39); the 2.31.5 meeting rows closed from the live session's 19:10 notes. First Set out on a planned road, in the sandbox: **F118 holds both halves** (card 192.1 days, arrival Day 197 from Day 5). P41 ◐ on origin: saves skip, the profile's skip forgets at each reload. New: **F126** (Quill, a person, isn't counted as a rider → **P43**), **U40** (the horse buttons don't say she can't pay; Hire and Buy straddle Set out). Regression: F104 open, F94 not visible at capacity. **PR #9** brought up to date with main again (line count; smoke and how_it_works 5075 ok); **PR #10** merges cleanly. The notes are below, under "Session 14 notes". **After the run (20:35, Erik: "make it so they get incorporated"):** PR #10 and PR #9 merged to main (tests, UI check, CI green; no version bump), so F110, F111, F112, F117 (copy), F119 and F120 are on main; the hourly run now merges its own PRs each run.

**Session 13 — 2026-12-12, 18:49 to 19:12 CST · v2.31.2 → 2.31.5 (main) · no turns (both tabs of the live party were still open, saving at 18:28 and 18:40); Vell's 18:19 save in a sandboxed local copy at 1264, 768 and 390 px.** From the shared scene on origin: F107 held on the one beat played after its fix (no words or choices for Halvard; his body still written for him); F108 still has no live test. New rows on THE LIST for 2.31.3–2.31.5, which shipped during the run. First presses of the Quest Log's "This is done" and "Let it go". Regression: U12 fixed; F67, F16, P36, F112 (on main) open; F3 better (39 of 99). New: **F113** (idle tabs write empty save commits → P41), **F117** (done pays 25 xp unsaid), **F118** (a road takes longer than its card says; CCode's "F113", renumbered), **F119**, **F120**. Fixed on draft **[PR #10](https://github.com/orkstrtdkaos/Singularity/pull/10)**: F117 (copy), F119, F120's label. **PR #9** brought up to date with main (it had a conflict). The notes are below, under "Session 13 notes".

**Session 12 — 2026-12-12, 17:48 to 18:20 CST · v2.31.1 → 2.31.2 (main) · no turns (live play saved Vell and Halvard at 17:47); Vell's 17:47 save in a sandboxed local copy at 1264 and 390 px.** The meet-up rows closed by the live session; 2.31.0/2.31.1/2.31.2 rows added to THE LIST, F108 traced in the save (answered by CCode in 2.31.2 within the hour). First presses of the Map's "Plan the journey" (good) and "Look inside", which named a place the card says she hasn't heard of. Fixed on draft **PR #9**: F110, F111, F112. Regression: U9, U13 fixed; F3, F89, F17 open. The notes are below, under "Session 12 notes".

**Session 11 — 2026-12-12, 16:49 to 17:08 CST · v2.30.2 + PRs #4–#7 (main, no version bump) · no turns (Erik's Splarf saved at 16:43); Vell's save in a sandboxed local copy at 1264, 768 and 390 px.** PRs #4 and #7 confirmed on main (wheel counts, "What you did", Plan wording, quest dates, crow flight, the meet door, the Company panel). Found already shipped in 2.29.0 and still listed as open: P29 (the story is said to a screen reader) and P30 (landmarks). Also fixed: F64/P31, F65, F66, F78, U4, U5. First looks at a Breather and the Map's place search. Fixed and merged (**PR #8**, 17:15): F105, U33. New: F105, F106, U33. The full block is below.

**Session 10 — 2026-12-12, 15:49 to 16:03 CST · v2.30.2 (main) · no turns (live play saved Vell at 15:46); Vell's save loaded into a local copy at 1264, 768 and 390 px, reading shared files read-only.** For the first time Vell and Halvard stand in one place, and the meet-up line says so; but the stand-in lawspeaker Corvin still holds Halvard's errand (F101 → P40, needs Erik). First looks at the party panel, the meet-up and the Quest Log's far-off group and "This is done / Let it go". Confirmed fixed: F80/P34, F6/U18, F68, U19, F61, U24, F72, U23, F76, F7/P28, the Map's toggles (F3); F73 answered by design. Fixed on **PR #4** (same branch as Session 9): F100, F102, F103. New: F100–F103, P40. The full block is below.

**Session 9 — 2026-12-12, 14:49 to 15:04 CST · v2.30.0 (main) · no turns (live play saved Vell at 14:33 and Halvard at 14:47); Vell's save loaded into a local copy at 1264, 768 and 390 px.** First looks at the wheel in play, Plan, Level Up's suggestions and Read aloud. Confirmed fixed in 2.30.0: U2, U20/U21, F14, F71. Fixed on a new branch, draft **PR #4**: the wheel's peoples list read 0 for everyone (F84), "What you did" stood empty (F86), Plan said "Failed to fetch" (F88). New: F84–F90, P36–P38. The full block is below.

**Session 8 — 2026-12-12, 13:49 to 14:02 CST · v2.29.1 (main) · no turns (live play saved Vell and Halvard at 13:39–13:40); Vell's save loaded into a local copy at 1264 and 390 px.** Regression for 2.29.0–2.29.1, and first looks at the Quest Log's own-story page and the Map. Many fixes confirmed: F1, F2 (play screen), F10, F12, F63, F64–F67. Fixed on a new branch, draft **PR #2**: tap-to-explain never fired on the play screen or the sheet (F77). New: F77–F80, P34. The full block is below.

**Session 7 — 2026-12-12, 12:49 to 12:58 CST · v2.28.7 (main) · no turns (live play saved at 12:42); Vell's save loaded into a local copy at 1264, 768 and 390 px.** First looks at the Codex and Play-style. Fixed on the branch, PR #1: the action box and the Codex search now have names (F61, part). New: F64–F68 (the Codex opens mid-page, calls Marr by a quest, shows a slug; Play-style speaks engine), P31–P32. F1, F2, F3, F6, F9 still open. The full block is below.

**Session 6 — 2026-12-12, 11:48 to 12:05 CST · v2.28.7 (main) · no browser on Erik's computer; a local copy at 1264, 768 and 390 px.** Review and regression only (live play saved Vell and Halvard at 11:42). Fixed on the branch `aevi/playtest-20261212`, draft PR #1: F7 (EXESA's bold, lost in a squash; `---` as a rule; a smoke guard), F11, F38. New: F60–F63 (screen reader, labels), P28–P30. The full block is below.

## Session 27 notes, written as I go (two-hourly run, 08:48 CST, v2.32.6 live, Claude in Chrome at 1012 px)

**FULL run**, because THE LIST had a row this run could test (PR #21, live once it reached the site). No code on main changed since Session 26 (version 2.32.6, no CCode handoff, no open PR), so the interface review is mostly "unchanged". Vell: not played (the scene file still unchanged since 22:47; nobody else at the table in the last 30 minutes). Her list card says "Another device has a newer copy, so this one wasn't sent. Reload to bring that one in." I left it alone.

**a. Work in progress.** **PR #21 ✅ live** (v2.32.6 as served): the served `app.js` carries all three changes and `style.css` the note's class; on the solo character, the wheel opened from the play screen, a node picked: "Answered Motion: its card is below the wheel ↓" with the card present; Back landed on the play screen (F152, F155). No other row on THE LIST can move without a told round, another player or a model-side event.

**c. Not yet touched: the opening door ("Play the opening"), pressed end to end.** This made the solo character, **Maren Tollaway** (`char-mxlyr5pq`), so it is not a test character.
- *Before the scene*: name, sex, look, people, start. The Threnodists put her start at Wellspring; Millbrook in the same list reads "The Valley" for her and "Millbrook" for Valleyfolk (cosmetic; noted, not filed).
- *The openings*: three (the Waystation, the Thin Place, the Debt) plus Surprise me. I took the Thin Place. Five scripted choices, each told in one line, **instant (0.3 s)**: read the door's meaning, ask the half-changed man what it is like, look at what the light does rather than at it, find the room's rule. The writing is strong and strange. One designer's note: the best beat, "He tells you. He is the only person who will ever be able to", tells you that he told you and not what. It is the one moment the opening could have given the player something to carry, and the GM never gets it later.
- *Someone stayed*: Aevi (the motes), Coil, Hush, Marrow, each described on a tap. I took **Marrow**, the corvid "which was there for the man's ending". The field under it read "**MARROW IS: female (as written)**" (**F158**, below).
- *Who you turned out to be*: Figurists / Cogitants / Numinous, each choice quoted back as the reason. Good. The background is a 40-item select with a one-line gloss; I took Cartographer ("You made maps, which means you have been to the edges of them").
- *Yes*: "The valley takes shape…", then the first scene **~29 s** after the click. The opening asides: "✦ Your story has become a thread here: \*Maren Tollaway's Question\*." with **the asterisks on screen** (**F157**), and her own story, *The Thin Door*, in the Quest Log. No "Catching up on all you've done" line in the first scene, but it comes on the first reload (seen in the sandbox on her origin save: "+16 experience" for three beats, and "Your bond with **undefined** has grown to 0.25", **F164**), so F139/P47 holds for this door too.
- *The sheet*: "No skill points yet · **3 of 2 learned crafts**, and 4 more that take no room — at capacity" from her first minute (**F159**). The next load repairs it ("…was counted against your capacity by mistake — it is yours by right": 2 of 2, 5 free), naming the craft by its id, "pattern_sense" (**F165**). Her crafts start at 12–20% here (P6, known).

**b. Maren's first three turns** (live, 1012 px; seconds from click to the full telling):

| # | What I did | Roll | What I got | Time |
|---|---|---|---|---|
| 1 | Answer Ilse honestly: frightened, and curious, and I can't tell which is louder (no roll) | — | Ilse, a Threnodist greeter, takes it as an arrival: "People who answer 'fine' stand on these steps for a day and leave without having arrived." The weeping above shifts with her. The light picks out the unclosed spiral on the landing | ~15–20 s (timer started late) |
| 2 | Pattern-Sense on the spiral, conserve (2 energy) | 61 vs 24, failure; "the lattice is thin — your craft ran at 56% (Marrow −0.05)" | It slides off her; she copies it into her Writing Case, the last turn crooked. Ilse: "Whatever it is, it is leaning on you." Energy 108 → 106 ✅ | 15.2 s |
| 3 | Take Ilse's hand and climb toward the weeping halls (no roll) | — | The grief arcade, "its curved ceiling thrown back like a cupped hand"; Ilse wonders whether the spiral "was left open for someone to close." The header still says **The Tide Steps** (F48, still open) | 14.1 s |

As a player: the first scene took the opening's own words ("a symbol before it is a door") and the place answered my feeling instead of my dice; I wanted to keep going. As a designer: the failure was the better beat; the 24% on her own best craft is P6 again. Two smaller things: "aided by Writing Case, Marrow" sits two lines above "(Marrow −0.05)", so the companion both helps and costs and the card doesn't say how (U3's family); and Marrow was "her feathers" in the first scene and "its" afterwards (F158). Also, the GM's first person for her is **Ilse** again: Ilse Corvane Hathe (Vell's Cantor), the Ilse at Klee's chantry, and now Ilse Marenne Tideward (**U52**).

**d. Regression** (live, 1012 px, Maren's play screen; findings not re-checked in Sessions 24–26 first):
- **F139 / P47** still open, and the opening door does it too (above, F164); seen live after the reload on v2.32.7: "+16 experience" for three beats, "bond with undefined", the "pattern_sense" note.
- **F48** open: the header says The Tide Steps after she climbed to the grief arcade.
- **F140 / P48** open: a new character's "Your work while you were elsewhere" carries a stranger's arc (Morvane of the Harvest Hand).
- **F104** open: `gen-object-object` still in 4 of Erik's saves, `world/canon/valley.json`, `world/people/valley.json`, `world/ledger/2026-08.json`.
- **U16** not reproduced: Marrow is listed once, under Companions, at bond 0 (Klee's case was at bond 2.5).
- **F3** 54 of 119 controls under 24 px on the play screen, nearly all inline name links (an inline-text exception under 2.5.8); **F17** 10 font sizes, smallest 9.5 px. Both as before.

**e. Interface review (Impeccable lens), on changed or never-audited screens only.**

⚠️ DEGRADED: single-context (scheduled run; no reviewer agent; the Impeccable detector not run, its playbooks read from github.com/pbakaus/impeccable and applied by eye, plus an in-page script for contrast, target size, font sizes, labels and sideways overflow). Not checked: performance, theming tokens, keyboard order, a real screen reader, SVG text contrast (the script reads CSS `color`, not `fill`).

Audited this run (never audited before: the opening door's five screens), live at 1012 px and in a 390 px iframe:

| Screen | Controls | Under 24 px | Contrast fails | Font sizes (smallest) | Unlabelled | Sideways at 390 |
|---|---|---|---|---|---|---|
| Before the scene (form) | 7 | 0 | 0 | 3 (12) | 0, all five fields tied | no |
| The openings | 4 | 0 | 0 | 6 (10.5, the tag line) | 0 | no |
| A scripted beat | 4 | 0 | 0 | 3 (14) | 0 | no |
| Someone stayed | 8 | 0 | 0 | 5 (12) | 0, but the pick by colour only (F163, fixed) | no |
| Who you turned out to be | 3 | 0 | 0 | 8 (**8.5**, the circle) | the circle (F162, fixed) | no |

Read by eye: the door is the calmest flow in the game: one question per screen, strong copy, and every screen works at 390. Two weaker spots: the circle at 390 px is decoration (labels about 4 px; the three cards under it carry the answer), and the background is a 40-item select with the gloss below it (a choice that shapes the character, in the least browsable control there is). Neither is a small fix; both are design (`/impeccable adapt`, `/impeccable onboard`), for Erik and me. The companion field's "female (as written)" is F158.

Skipped, each said:
- **The party block**: changed in v2.32.7 (CCODE-786, the away timer: "I'm still here", touch-as-presence, the lead line). Not audited: it shows only inside Vell's party, which the live session is playing from 08:50. For the next run once the live-session line is gone.
- Every other screen in the ledger below: unchanged since its last audit (v2.32.7 touched only the party code and index.html's cache stamps).

**New findings (Session 27)**
- **F157 (P3, copy) — the aside shows `*…*` as literal asterisks.** Where: `app.js` ~30361 renders `opts.aside` escaped inside one `<em>`; three writers mark text with `*…*`: the new character's thread (~11174), the step notes (~29721), "The scene stands, but part of this turn's bookkeeping didn't land…" (~29724). Fix: strip the pairs before escaping (the block is already italic). **Fixed on PR #22.** `/impeccable clarify`.
- **F158 (P2, spoiler) → P56 — the creation field names Marrow "female (as written)", and the first scene said "her feathers".** `content/packs/valley/companions/marrow.json` keeps `sex`/`gender: "female"` as the truth and Erik's 2026-09-01 ruling says the presentation stays "it" until bond 10: "the deniability IS the design". `companionGenderField` (`app.js` ~10923) prints `base.gender`. Ready for CCode (the ruling exists). Details in P56.
- **F159 (P2, rules) → P57 — the opening door starts a character over capacity: "3 of 2 learned crafts".** The describe door's character had 2 of 2. Needs Erik (does the opening grant three, or should the cap make room?). Details in P57.
- **F162 (P2, a11y) — the great circle has no name.** `domainCircleSVG` (`app.js` ~5400), on every door's reveal and the domain step: no `role`, no label; a screen reader meets 24 loose pole words. At 390 px its labels render at about 4 px (8.5 px in a 520-wide viewBox drawn ~240 px wide), and the dim ones sit at opacity .3. **The name is fixed on PR #22** (`role="img"` and "The great circle: primary …, secondary …, tertiary …" when nothing can be picked; `role="group"` with a label when it can). The legibility at 390 is design, left in the audit below. `/impeccable audit` (a11y), `/impeccable adapt`.
- **F163 (P3, a11y) — the picked companion is shown by colour only** ("Someone stayed" and Quick start's companion step; F149's pattern). **Fixed on PR #22** (`aria-pressed`). `/impeccable audit`.
- **F164 (P2) → P47 — the catch-up names a companion "undefined" and says the bond grew when it didn't.** `engine/backfill.js` 62 pushes `{id, bond: before}` with no `name` when the estimate is not higher, and `summary.bonds` keeps every bond over 0, so line 130 writes "Your bond with undefined has grown to 0.25." Engine, so CCode's: added to P47 (leave unchanged bonds out of the summary, and name them if kept).
- **F165 (P3, copy) — the capacity repair names the craft by its id** ("pattern_sense was counted against your capacity by mistake"). `app.js` ~5233. **Fixed on PR #22** (the ability's name). `/impeccable clarify`.
- Also seen: "Maren" in "Maren Tollaway's Question" is a dotted name link in the aside; whose page it opens (her own, or Marrow's hidden "Maren Ossitide") I didn't check. Worth one tap next run.
- **U52 (P3) — the GM's first stranger is named Ilse for the third character running.** For CCode with P-something later if it repeats; noted, no row yet.

## Session 26 notes, written as I go (hourly run, 07:49 CST, v2.32.6 live, Claude in Chrome at 1236 px)

**Before anything.** No open PRs; nothing new from CCode (newest handoff still 776–778); no save under `characters/` in the last 30 minutes but my own runs'. Vell's table unchanged on origin (`updatedAt` 04:47 UTC, round 3): tenth run without a turn for Vell, same reason as Sessions 18–25. Turns go to the describe-door test character again. The test character took ~15 s from Play to the play screen ("Loading…" on the button the whole time).

**a. Work in progress** (live, v2.32.6 as served; PR #20 is on main and the site serves main: the served `app.js` and `style.css` carry the F150 and F5 changes):
- **PR #20 / F5, live:** ✅ both 🗑 buttons on the character list are 28×28 and 14 px from Play, named "Delete <character>".
- **PR #20 / F150, live:** ✅ Settings' three sync boxes are now "GitHub owner (e.g. orkstrtdkaos)", "Repo (e.g. Singularity)" and "GitHub token", each with the group label "Shared world sync (optional — GitHub)" beside it.
- **2.29.0 craft named and charged:** ✅ once more: "✦ Long Reach · 4 energy" charged "Long Reach, standard (for what was at stake) 4".
- **U48 (hidden odds):** the sense line held on every rolled choice this run: "this feels doable" over a 61% roll, "a prickle of doubt" over a 35% one. Both fair. Plain questions say "no roll — just do it". ◐ → nearer ✅ for this character.
- **2.30.1 road card:** none in two more beats on the causeway (fourteen beats, one town).

**b. Turns (the test character; Vell can't).** At 1236 px. Day 2, deep night → dawn, Weighmaster's gate yard (the header's room; she is out on the causeway, F48).

| # | What I did | Roll | What I got | Click to full telling | Read |
|---|---|---|---|---|---|
| 21 | Pry the lid up an inch and look at what is rolling inside (offered, "this feels doable") | 81 vs 61, failure; 5 energy (no craft) | The blade skids, the bar inside clangs "like a struck pan", the weight rolls out of reach; the answering knock stops, then one rap "off stone rather than wood", close | ~12 s | A failure with a price: noise, and the thing outside now knows. The sense line was honest (61%) |
| 22 | Spend a burst of stride and meet whatever is coming head on (offered, ✦ Long Reach · 4 energy, "a prickle of doubt") | 97 vs 35, failure; 4 energy; "your craft ran at 83%" | The stride folds on putty-slick spoil; knee on the kerb, Health 51 → 48; "Ahead there is nothing to meet, and that is worse." Ysolt hauls her up by the collar; Bristle stays at the crate | 12.0 s from the roll | A hard fail told as one, with a small real wound and the clock moved to dawn. No fight: nothing was there. The "83%" again matches no chip (U3) |

**c. Not yet touched: the wheel, taking a craft** (live, 1236 px; opened from the play screen's "Open the wheel"). Not taken: the test character has **0 skill points, 2 of 2 learned — full**, so nothing can be learned; what I could test is whether the wheel says so and what it does when you look.
- ✅ It says so, plainly: the badge "0 pts · 2/2 — full" and, over the peoples list, "No points to spend — browse freely; learning waits on your next level." A craft card in her reach says "your chosen kit is full for this level — deepen one you own, or earn this one through practice (a craft you earn sits on top of the cap)": the best copy on the screen.
- **F152 (P2, Impeccable `layout` / `clarify`):** clicking a craft on the wheel changes nothing you can see at a laptop height. The card renders *below* the wheel (its top at 1,117 px in a 952 px window), the page doesn't move, and nothing says where it went; I thought the click had missed. The page shouldn't jump on its own (§238 keeps self-scrolling to the waits), so: a line above the wheel names the craft and links to its card. **Fixed on [PR #21](https://github.com/orkstrtdkaos/Singularity/pull/21).**
- **F155 (P3, `clarify`):** the wheel opened from the play screen's abilities panel came back to the *character sheet* on Back (both Backs); the wheel only knew two homes, Level Up and the sheet. **Fixed on PR #21** (Back returns to the story, as the Inventory's does).
- ~~**F153 (P2, rating; needs Erik):** **Skydancer**'s card (The Somatics, Tier III) drew a figure who reads as unclothed, for a PG-13 player. The prompt is the Somatics' authored look: "warm skin-tones, sweat-sheen… bare movement, no tools… the body as the only instrument", plus the PG-13 tone "mild peril, no gore", and nothing about clothing (the old "no nudity" tail came off by Erik's ruling, CCODE-176). The art is cached once and the "world's" image is shown to everyone after (CCODE-422), so a picture minted at one rating can reach a reader at another. → **P53**.~~
  **Withdrawn, my error (Erik, 2026-12-13): "that skydancer image has a leotard on. it's fine."** I judged it from a 298×149 zoom of a 286 px picture and never opened it full size. And my proposed rating scale was off: R-rated films show sexual nudity, so R allows it. Erik's ruling: nothing changes, except that G or PG may add a clothing word to an image prompt (P53, narrowed). Lesson for these runs: open a picture full size before logging a rating finding about it.
- **F154 (P3, `clarify`; for CCode):** the same card carries two different locks: "🔒 your tertiary tops out at Tier II" under the title and "🔒 outside your domains" at the foot. The first is the wheel's band (right); the second is `learnAbility`'s fallback string (`engine/progression.js` 868/876) when the domain gate gives no reason. → **P54**.
- Measured (the wheel, Somatics held): 77 controls, 40 under 24 px (the nine function chips are 21 px tall, the ⓘ 16×16; known as F3 and P37), 0 unnamed, 12 font sizes (9.5–22 px), contrast ✅ but for the DEV badge, no sideways scroll. Craft nodes still take no keyboard focus (P37, needs Erik).

**d. Regression** (live 2.32.6; rows not re-checked in Sessions 23–25 first).
- **F5, F150:** ✅ fixed live (section a).
- **U47** ◐: the sheet's header pill "+2 attribute" is a plain span with no title and doesn't take you to the Attributes; the Attributes heading now explains the scale ("full value up to 4, +5 a point after that, up to 20") and each "+" names its gain. What the 2 points are *for* is now answerable; where to spend them is still a scroll.
- **U26** ◐ unchanged: attribute points flagged, skill points can't be checked (none).
- **F48** open: two more beats down the causeway, the header still "Weighmaster's gate yard" (sixteen beats).
- **U3** open: "your craft ran at 83%" on turn 22 as on turn 19; no chip shows 83.
- **F37** not seen: no "aided by" line in two turns.
- **New, small, F156 (P3, `clarify`):** the sheet's Lately button read "📜 The whole chronicle — 1 entries". Fixed on PR #21. Noted, not a finding: after 22 beats the chronicle holds one entry (it's written when a scene closes, and she has slept once), so "Lately" shows the night before the crate.

**e. Interface review (Impeccable `audit` + `critique`).**

⚠️ DEGRADED: single-context (hourly run; Impeccable's guidance read and applied by hand, its detector and scripts not run; no screen reader, touch, zoom or reduced-motion test). Screens: the play screen through two turns, the Skill Wheel (Somatics held, Skydancer open), the character sheet and Settings, live at 1236 px; the wheel, its card, the sheet and the play screen at 1264 and 390 px in headless Chrome on PR #21's tree. Not checked: the wheel at 768 px; the live wheel at 390 (the PR's tree was).
- **Audit.** The wheel: 77 controls, 40 under 24 px (function chips 21 px tall, ⓘ 16×16), 0 unnamed, 12 sizes (9.5–22 px), contrast ✅ but the DEV badge (4.33), no sideways scroll; craft nodes take no keyboard focus (P37). The sheet: 45 controls, 17 under 24 px (the eight attribute "+" at 18×18, ⓘ 16×16, a linked name 31×23), 0 unnamed, 9 sizes (10–22 px), contrast ✅, no overflow. F3 and F17 unchanged in kind.
- **Critique.**
  - The wheel is a map of the whole system, and at capacity it says the right thing in the right place ("No points to spend — browse freely"). Its one interaction, picking a craft, gave no feedback at a laptop height (F152): the most important response on the screen happened out of sight. The fix names it where the eye already is.
  - Two locks that disagree on one card (F154) cost trust: a player reads the first and the second contradicts it.
  - ~~A picture that reads as unclothed on a family game's PG-13 screen (F153) is the worst thing I saw this run, and it comes from an authored look, not a model whim.~~ (withdrawn: a leotard, misread from a small zoom; see F153)
  - The turns: two failures, each with a real cost (noise that gave her away; a fall, 3 health, the clock to dawn), each told in about 12 s, and the sense lines were honest both times. Good play.
- **Nielsen, for these screens:** 3 on most; 2 on visibility of system status (F152, F48), consistency (F154, two locks; F155, Back to the wrong home).

**Fixed and merged this run: [PR #21](https://github.com/orkstrtdkaos/Singularity/pull/21)** (F152, F155, F156), merged 08:17 CST after smoke and how_it_works (5212 ok) on the merged tree, a UI check at 1264 and 390 px in headless Chrome, and CI green (tsc and test) on the pushed head. No version bump.

**New findings (Session 26).** F152 (P2, PR #21), ~~F153~~ (withdrawn, Erik: a leotard), F154 (P3 → P54, CCode's), F155 (P3, PR #21), F156 (P3, PR #21).

## Session 25 notes, written as I go (hourly run, 06:50 CST, v2.32.6 live, Claude in Chrome at 1236 px)

**Before anything.** No open PRs; nothing new from CCode (newest handoff still 776–778); no save under `characters/` in the last 30 minutes but my own runs'. Vell's table unchanged on origin (`updatedAt` 04:47 UTC, round 3): ninth run without a turn for Vell, same reason as Sessions 18–24. Turns go to the describe-door test character again.

**a. Work in progress** (live, v2.32.6 as served, `app.js?v=2.32.6`; PR #19 is on main and the site serves main):
- **PR #19 / F148, live:** ✅ the API key and token boxes are 360 px and their family placeholders fit whole ("Not needed — you're on the family key"); the ratio box is named "Game-hours per real hour" on its own line.
- **PR #19 / F149, live:** ✅ the Library's two rows carry `aria-pressed` (The World = true, Exesa — the world, entire = true, the rest false).
- **PR #19 / F89, live:** ✅ Plan's disabled Run it: "Assess the plan first: Run it opens once your odds are read".
- **2.29.0 craft named and charged:** ✅ once more: "Do It — Land Knowledge, Standard, 4 Energy" charged "Land Knowledge, standard (you set it) 4".
- **U48 (hidden odds):** "Call out to whatever is knocking and ask who is there" (no craft, no mark) rolled 57 vs **20**; the tuning panel for Land Knowledge showed Conserve / Standard / Surge with no odds. New, though: from turn 19 on, the choices carry the sense line ("Something in you settles — this feels doable." / "A prickle of doubt — this feels risky."), which Sessions 20–24 never saw on this character. ◐: the card now says something, at least sometimes.
- **F150 (P3, a11y, new; Impeccable `harden`):** in Settings, the owner, repo and token boxes under "Shared world sync (optional — GitHub)" all announce that one heading. `tieLabels` (app.js ~1551) gives every control after the first `aria-labelledby` = the group label, and `aria-labelledby` beats the `aria-label` the placeholder pass adds, so "Repo (e.g. Singularity)" and the token's own words are never heard. Same on any `.field` with more than one control. Fix: point the extra controls at the label *and* themselves (`aria-labelledby="lab-N self"`), so the name is "Shared world sync… Repo (e.g. Singularity)".

**b. Turns (the test character; Vell can't).** At 1236 px. Day 2, deep night, Weighmaster's gate yard (the header's room; she is out on the causeway, F48).

| # | What I did | Roll | What I got | Click to full telling | Read |
|---|---|---|---|---|---|
| 18 | Call out to whatever is knocking and ask who is there (offered, no craft) | 57 vs 20, failure; 5 energy | Nothing answers; the knocking stops, then comes faster and nearer. "You have told whatever is out there exactly where you stand." | 11.7 s | A failure that costs position, not nothing: honest. But a 20% roll on *calling out* is U48 again; the act can't fail, only its answer can |
| 19 | Crouch by the low shape and work out what it is (offered; tuned to Land Knowledge, standard) | 19 vs 16, partial; 4 energy; "+8 aligned to concrete/abstract"; "the lattice is thin — your craft ran at 83%" | Packed spoil, a long oilcloth bundle, a drover's hitch, "a crate lid or a coffin board, and you cannot tell which"; the knock felt through the wrapping | 16.1 s | "Land Knowledge was never meant for a thing like this" is the GM being straight about a stretch. 83% matches no chip on the screen (U3) |
| 20 | Cut the cord and open the wrapping (offered, "this feels doable") | 40 vs 54, success; 5 energy | A crate with an iron bar wired in the lid that rings when it shifts, a weight rolling in the straw, and the answering raps down the causeway. Ysolt: "That's no cargo. Someone built it to knock." | 16.1 s | The mystery turns over cleanly: the knock was made. Best beat of her nights so far |

**c. Not yet touched: the family feed** (live, 1236 px; last opened in Session 3).
- Seven entries, **seven** of them "⌁ A charged moment from an intenser scene — softened for your rating." For this player the feed still has nothing to read (F4 / P19, unchanged since Session 3).
- **F151 (P2, rating; for CCode, `engine/feed.js`):** a softened entry still prints the poster's scene line, which is GM prose written at the poster's rating. Silas Weir's World-day 25 stub: "The wolverine's flesh has been eased away; the skeletal frame of Logana stands at the base of the downed tree…". `feedForViewer` (feed.js 72) blanks `narration`, `image` and `caption` on "adapt" but keeps `location`, which `buildFeedPost` fills from `turn.scene.setting` (feed.js 33). The file's own promise is "a post never leaks content above the reader's rating". Fix: on "adapt", drop `location` too (or keep a place name only). → **P52**.
- Measured: 10 controls, 0 texts below AA, 5 font sizes (12–21 px), the only small control the version link (43×21), no sideways scroll. Nothing to press but Back: a reader with nothing to read.

**d. Regression** (live 2.32.6; rows not re-checked in Sessions 22–24).
- **F5** open live, unchanged: at 390 px (iframe) the 🗑 is 22×23, under Play in the test character's row and 8 px beside it in Vell's. **Fixed on [PR #20](https://github.com/orkstrtdkaos/Singularity/pull/20)** (28×28, 14 px from Play).
- **U3** ◐: each chip's card now names both figures ("runs at 34% of its strength… the substrate… stands at 27%"), which reads. But turn 19 said "your craft ran at 83%", a figure no chip shows.
- **F37** not seen: no "aided by" line on any of the three turns.
- **F48** open: three more beats out on the causeway, the header still "Weighmaster's gate yard".
- **F3:** 51 of 127 play-screen controls under 24 px (54/131 in Session 23); the same culprits (✦ 13×12, ⓘ 16×16, attribute + 18×18, linked names in text). **F17:** 11 font sizes on the play screen, smallest 9.5 px.
- **F4 / P19** open: the feed is 7 of 7 placeholders (section c).

**e. Interface review (Impeccable `audit` + `critique`).**

⚠️ DEGRADED: single-context (hourly run; Impeccable's guidance read and applied by hand, its detector and scripts not run; no screen reader, touch, zoom or reduced-motion test). Screens: the play screen through three turns, Settings, the Library, Plan and the family feed (live, 1236 px); the player picker at 390 and 768 px and the character list at 390 px (iframes); the character list and Settings at 1264 and 390 px in headless Chrome on PR #20's tree. Not checked: the feed and play screen at 390 (a second open game of the same character in an iframe could write over its save).
- **Audit:** play screen: 127 controls, 51 under 24 px, 11 sizes (9.5–21 px), the only texts below AA are dev-only (DEV badge 4.33, test-encounter panel 4.16–4.37), no unnamed control, no sideways scroll. Feed: 10 controls, contrast ✅, 5 sizes, no overflow. Player picker at 390 and 768: 9 controls, 7–8 sizes, smallest 10 px (the version link, 34×18), no overflow. Settings' names: F150.
- **Critique.**
  - The play screen's best news this run is small: from turn 19 the choices say how they feel ("this feels doable", "a prickle of doubt"). For a player who can't see odds, that is the first honest signal on the card. It should be there on every rolled choice, the plain ones included (U48).
  - The feed is a Read-mode screen with nothing to read: seven identical stubs, each with the poster's scene line above it (F151). Either hide what's above the rating and say how many, or show the softened telling.
  - Three beats, three different shapes of result (a failure that cost position, a partial that named its limits, a success that turned the mystery), each 12–16 s from click to full telling. The pacing is right.
- **Nielsen, for these screens:** 3 on most; 2 on visibility of system status (hidden odds, U48; the room not following the walk, F48) and on aesthetic and minimalist design for the feed (seven identical rows).

**New findings (Session 25).** F150 (P3, PR #20), F151 (P2 → P52, CCode's).

## Session 24 notes, written as I go (hourly run, 05:48 CST, v2.32.6 live, Claude in Chrome at 1236 px)

**Before anything.** No open PRs; nothing new from CCode (newest handoff still 776–778); no save under `characters/` in the last 30 minutes but my own runs'. Vell's table unchanged on origin (`updatedAt` 04:47 UTC, round 3, intents from 23:55 and 01:38): eighth run without a turn for Vell, same reason as Sessions 18–23. Turns go to the describe-door test character again.

**a. Work in progress** (live, v2.32.6 as served; main is what the site serves):
- **PR #18 / F146, live:** ✅ an ⓘ (Energy) opens the card with focus inside it (`help-card`); a real Escape closes it and focus returns to the ⓘ ("Explain this").
- **PR #17 / F144, live:** ✅ Plan's goal and step boxes are textareas tied to their labels ("GOAL", "STEP 1", "Step 1: fallback if it goes wrong"); a two-line step grows the box from 37 to 75 px; the GM-filled step 2 shows whole on two lines.
- **2.29.0 craft named and charged:** ✅ twice more: "Way-Sense, Standard, 3 Energy" charged "Way-Sense, standard (you set it) 3"; "✦ Road Ahead · 3 energy" charged "Road Ahead, standard (for what was at stake) 3".
- **2.30.1 road card on ordinary words:** ◐ two more beats walking "the left-hand causeway fork" and "down the causeway" out of the gate yard: no road card (twelve beats in one town). But the header still says "Weighmaster's gate yard" after both (F48, below).
- **U48 (hidden odds):** two more cases: the walk with Way-Sense showed no odds even in the tuning panel (rolled 67 vs 40), and "Ask Ysolt to read the dragged spoil" (no craft, no mark) rolled 38 vs **35**. Still Erik's.

**b. Turns (the test character; Vell can't).** At 1236 px.

| # | What I did | Roll | What I got | Click to full telling | Read |
|---|---|---|---|---|---|
| 15 | Take Ysolt and Bristle and walk the left-hand causeway fork toward the raked spoil (offered; tuned to ✦ Way-Sense, standard) | 67 vs 40, failure; 3 energy | No bearing in the dark; a sloped slab, Ysolt catches her sleeve at the rim ("You are walking us off it"); the spoil is dragged flat, wheel-wide, over something; one dry knock down the causeway | ~15 s | A failure that still moves the mystery, and Way-Sense failing reads as the bearing not coming. Good |
| 16 | Push on toward the knocking, trusting your feet over the lost bearing (offered, ✦ Road Ahead · 3) | 50 vs 44, partial; "aided by Waterskin" (F37); 3 energy | Road Ahead carries her fifty paces on; the cost lands as aching calves and not knowing where on the causeway she is; a low dark shape on the spoil, and the knock again | 14.0 s | Partial told as partial: ground covered, bearing lost. The craft's own words ("ground is all this craft asks for") in the telling. Good |
| 17 | Ask Ysolt to read the dragged spoil and what it was pulled over (offered, no craft) | 38 vs 35, partial; 5 energy | Ysolt, with her brass rule: "one pull, wheel-wide", the spoil laid back by hand, "it is still down there"; she won't name it until it's measured | 15.5 s | The best line of the night is a mason refusing to name what she can't weigh. A 35% roll on asking your own companion to look is U48 again |

**c. Not yet touched: Settings and the Library** (live, 1236 px; neither opened since Sessions 9–13).
- **Settings** reads well: every box has its label and a plain hint, and the family hints say what not to fill ("Leave this empty"). Four font sizes (12–21 px), contrast ✅ (0 texts below AA), no unnamed control, no sideways scroll. The five checkboxes are 13×13, but each sits in a full-width label that takes the click, so they pass (WCAG 2.5.8's equivalent-target exception).
- **F148 (P3, layout + copy; Impeccable `layout`, `clarify`):** the API key and GitHub token boxes are 139 px wide, so their family placeholders were cut: "Not needed — you're play…" and "Not needed — family sav…". The game-hours box sat beside the Time passage select, so its unit wrapped as "game- / hours per real hour". Its accessible name was "Time passage", the select's label. **Fixed on [PR #19](https://github.com/orkstrtdkaos/Singularity/pull/19).**
- **Library:** the world guide opens on "Exesa — the world, entire" and reads beautifully. Six sections, one row of entries each. Contrast ✅ for players (only the DEV badge, 4.33:1). No sideways scroll.
- **F149 (P2, a11y; Impeccable `audit` → `harden`):** the section row and the entry row show which one is open **by colour only**. No `aria-pressed`, `aria-current` or `aria-selected` anywhere on the screen (0 of 74 controls), so a screen reader hears eleven identical buttons. **Fixed on PR #19** (`aria-pressed` on both rows).
- **U12's leftover, still:** `docs/PLAYERS_GUIDE.md` line 14 still sends the player to `SKILLS.md` ("Every craft… is listed in SKILLS.md"), a file a player can't open; the Library's "Powers & Crafts" is the place. It's a tested doc (how_it_works §PG), so it's left for CCode rather than a playtest PR.
- Seen in passing: the "Updated to v2.32.6" notice shows on every screen until Dismiss. Once dismissed, it stays gone after a reload. Not a finding: earlier runs never pressed Dismiss.

**d. Regression** (live 2.32.6; rows not re-checked in Sessions 21–23).
- **F48 open** (narrated travel doesn't move the character): two beats walked the test character out of the gate yard and fifty paces down the causeway, and the header still reads "Weighmaster's gate yard". Session 22's walk did move the room, so it depends on whether the GM sends a move. 2.30.1's "rooms are left behind" only covers rooms she has already left.
- **F37 open:** "aided by Waterskin" on a partial walk down a dark causeway (turn 16). It's the third time a waterskin has aided an act it has no part in.
- **F89:** Plan's disabled "Run it" still had no `title` live. **Fixed on PR #19.**
- **F144, F146 ✅ live** (section a).
- **F3:** on the Library, 54 of 74 controls are under 24 px, nearly all linked names in running text (23 px tall). Those fall under the inline-text exception. The real small ones are the same as on the play screen.

**e. Interface review (Impeccable `audit` + `critique`).**

⚠️ DEGRADED: single-context (hourly run; Impeccable's guidance read and applied by hand, its detector and scripts not run; no screen reader, touch, zoom or reduced-motion test). Screens: the play screen through three turns, the Plan builder, Settings and the Library (live, 1236 px). Settings and the Library were also checked in headless Chrome at 1264 and 390 px on PR #19's tree. Not checked: 768 px, and the live site at 390 (the PR's sandbox stood in).
- **Audit:** Settings: 26 controls; contrast ✅; 4 font sizes; no unnamed control; F148. Library: 74 controls; contrast ✅; 10 font sizes (10–22 px), smallest 10 (the DEV badge); F149. Play screen: as in Session 23, so not re-measured.
- **Critique.**
  - Settings is honest and long. Each dial says what it changes *and what it never changes* ("it never raises the ceiling"), which is the best thing about it.
  - Its one Save sits at the very bottom of a page about four screens long, with nothing to say a change is unsaved. That's U-material, but I didn't change a setting to prove it, so it isn't logged.
  - The Library is a real book, which is right for Read mode. It needed only the open tab to be said aloud.
  - The play screen's three beats were the GM at its steady best: a failure that moved the mystery, a partial told as a partial, and a companion who refuses to name what she can't weigh.
- **Nielsen, for these screens:**
  - 3: match with the real world, user control, consistency, error recovery, help, recognition, flexibility, minimalism.
  - 2: visibility of system status (hidden odds, U48; the room not following the walk, F48) and error prevention (U48).

**New findings (Session 24).** F148 (P3) and F149 (P2), above; both on PR #19.

## Session 23 notes, written as I go (hourly run, 04:50 CST, v2.32.6 live, Claude in Chrome at 1236 px)

**Before anything.** No open PRs; nothing new from CCode (newest handoff still 776–778); no save under `characters/` in the last 30 minutes but the test character's own. Vell's table unchanged: round 3, "Vell Saumblau (you) leads · choosing…", Halvard choosing, Usnea away. Seventh run without a turn for Vell, same reason as Sessions 18–22. Seen in passing on her screen: the floating party panel still flashes over the character list while her game loads (known, Session 16), and her history still holds the old "Usnea Beard had wanted to life and community…" line from before 2.31.9 (the code has the colon form now, `engine/partybond.js` `unheardBeat`; old entries keep their words). Not a new finding.

**a. Work in progress** (the test character, *The Oar Kept End for End*, now at the gate yard, Day 2 deep night):
- **2.31.0 said, with a real model:** ◐ `claim-6` (the clerk: a lantern-less cart "two hours past the last bell", not weighed) is on record, `basis: said`, **day 2 and "Weighmaster's gate yard"**, both right. But `claim-5`, filed by last run's **Plan**, still reads day 1 at "Weighgate quay", though it was said on Day 2 in the gate yard: a claim gets the day and place from the start of the turn that filed it, and a plan walks and crosses midnight inside one turn → **F145**.
- **U49 (two-part choices told by halves):** one counter-example: "Hold the wall, let your head settle, then ask Ysolt what she can see under the arch" was told whole, both halves. One beat; the row stays open.
- **U48 (hidden odds on an offered choice), another case:** "Press the clerk now, while he is rattled…" was offered with no odds and no "no roll" mark, and rolled **96 vs 10** (failure, 5 energy). A 10% chance on an offered choice is a trap the card doesn't show; added to U48, still Erik's.
- **2.29.0 craft named and charged, 2.30.1 road card:** not exercised (three craftless beats, no road).

**b. Turns (the test character; Vell can't).** At 1236 px.

| # | What I did | Roll | What I got | Click to full telling | Read |
|---|---|---|---|---|---|
| 12 | Hold the wall, let my head settle, then ask Ysolt what she sees under the arch (offered, "no roll — just do it") | none; 0 energy | The court stops swinging; Ysolt: "No cart, no footprint", but the spoil on the left-hand cut has been pulled back across the slabs. The clerk's hand closes on his lamp: "If you've brought someone with you, say so now, Warden" | 11–15 s | Both halves told; a quiet beat that moves the mystery. Good |
| 13 | Press the clerk now, while he is rattled, for the name of whoever held the Registrar's seal (offered) | **96 vs 10**, failure; aided by Bristle; 5 energy | Hale Ostrander closes "like a shutter": the yard keeps no account of who touches a seal, and "you are not to ask that here, not tonight" | 13.2 s | An honest failure, and the right one for pushing too soon. But 10% was never on the card (U48) |
| 14 | Tell Hale I won't press again; ask only what came down the road tonight (offered) | 12 vs 26, success; 5 energy | A cart, no lantern, two hours past the last bell, took the left-hand fork and was never weighed: "too light to be stone, too heavy to be empty" | 14.6 s | The best kind of recovery beat: backing off bought the clue. The story turns on that cart now |

**c. Not yet touched: Play-style after turns** (the test character, 14 beats; Session 16 read Vell's).
- Two chips, **Daredevil** and **Artisan**, both ringed ("came with who you were"); nothing earned in 14 beats of asking and listening, which is fair. A tap opens the shared popover: "Daredevil · from where you came from — it does not fade / Fortune favors you — and punishes you. Wider extremes both ways. • Critical successes come more often (+2) • Critical failures come more often (+2)". Clear about what it does, and it says it's permanent, which is the point of SNG-340.
- **F147 (P3, copy; Impeccable `clarify`):** "from where you came from" is a doubled "from" (the wording is my own, from the SNG-340 spec's readout column). Proposed: "part of where you came from — it does not fade". It lives in `engine/playerprofile.js` `aptitudeStandingLine`, so it goes to CCode (**P51**) rather than a playtest PR. While there: the name line and the description run together with no gap, so "…it does not fade / Fortune favors you…" reads as one sentence; a bold name or a line between would fix it.
- **F146 (P2, a11y; Impeccable `audit` → `harden`): the popover doesn't take the keyboard.** The card is `role="dialog"`, but focus stays on the chip behind it, and **Escape does nothing**. It's the one surface `#help-pop`, built by 27 openers (ⓘ, linked names, companion cards, the braid moment…), and none of them handle the keyboard. **Fixed on [PR #18](https://github.com/orkstrtdkaos/Singularity/pull/18):** focus goes to the card and back to the opener, and Escape does what a tap outside does, each opener's own close included.
- Seen at 390 px (an iframe of the live site): the card covers the chips it explains, which is fine for a popover; no sideways scroll (371 = 371).

**d. Regression (live 2.32.6 and origin), on rows not re-checked in Sessions 20–22.**
- **P41 ◐ still:** the saves skip when nothing changed (every save commit this hour changed its file), but the profile still writes an **empty commit** after each load (`c4c5a7c08` 04:51:27, `7db7768c9` 03:59:03: no file changed).
- **F104 open:** `gen-object-object` still in four of Erik's saves (`char-msgpisca`, `mr4ejo8c`, `mt67f8py`, `mrhs8286`), `world/ledger/2026-08.json`, `world/canon/valley.json` and `world/people/valley.json`.
- **F3 open:** 54 of 131 play-screen controls are under 24 px (Session 21: 53/132). Mostly the linked names in the story (20–22 px tall), the attribute "+" buttons (18×18) and ⓘ (16×16).
- **F17 open:** 10 font sizes on the play screen (9.5 to 24 px).
- **U26 ◐:** unspent *attribute* points are flagged now (the "2 points to spend" pill on the Attributes heading); skill points after a level-up can't be checked on this character (none).
- **Noted, not a finding:** opening Vell's game to look at the table wrote a save of hers (`18c6b950f`, 04:50: the shared-world read stamp and the seat contest tallies). The table file wasn't touched, and neither was her round-3 choice.

**e. Interface review (Impeccable `audit` + `critique`).**

⚠️ DEGRADED: single-context (hourly run; Impeccable's guidance read and applied by hand, its detector and scripts not run; no screen reader, touch, zoom or reduced-motion test). Screens: the play screen through three turns (1236 px), the side column's Play-style and its popover (1236 px live, 390 px in an iframe of the live site; 1264 and 390 px in headless Chrome for PR #18). Not checked: 768 px this run, the Codex, the map.
- **Audit, the play screen (1236 px):** 131 controls; contrast ✅ for players (only the dev-only "Test encounters" block, 4.2–4.4:1, and the DEV badge fall below AA); 10 font sizes (9.5–24), smallest 9.5 px; 54 under 24 px (F3); no unnamed control; no sideways scroll. **The Play-style popover:** `role="dialog"` named only "Detail" (every chip's card has the same name); focus and Escape fixed on PR #18.
- **Critique.** Three beats that show the GM at its best: a quiet no-roll beat that still moves the mystery, a failure that's the right failure ("You have pushed too hard and too soon"), and a recovery that pays for backing off. The weak join is the old one: a 10% roll offered with nothing on the card (U48). Play-style is a small panel that does its job: it tells you what a tendency does to the dice and that it is permanent. Its popover was the only thing on the page a keyboard couldn't leave.
- Nielsen, for these screens: visibility of system status 2 (hidden odds, U48), match with the real world 3, user control 3 (Escape on the popover, now fixed on the PR), consistency 3, error prevention 2 (U48), recognition 3, flexibility 3, minimalism 3, error recovery 3, help 3.

**New findings (Session 23).**
- **F145 (P3, for CCode; engine/app ordering → P50): a claim gets the day and place from the start of the turn that filed it.** `claim-5`, filed by Session 22's Plan, reads day 1 at "Weighgate quay"; it was said on Day 2 in the gate yard (the plan walked there and crossed midnight inside one turn). `claim-6`, from an ordinary beat in one room, is right. Where: `app.js` ~12964, `memCtx.day = readClock(character.clock).day` and `locationId` are read before the turn's time and room moves are applied; `applyFactUpdates` (~13023) stamps claims with them. Impeccable: none (data).
- **F146 (P2, a11y)** and **F147 (P3, copy)**: under c above. F146 is on PR #18.

## Session 22 notes, written as I go (hourly run, 03:49 CST, v2.32.6 live, Claude in Chrome at 1236 px)

**Before anything.** No open PRs; nothing new from CCode since Session 21 (newest handoff 776–778); no save under `characters/` in the last 30 minutes. Vell's table (`world/scenes/harmonic_heights_terrace--…664Z.json`) unchanged since 22:47: round 3, waiting on Vell and Halvard. Sixth run without a turn for Vell, same reason as Sessions 18–21; turns go to the test character again.

**a. Work in progress** (the test character, "Test — describe 2026-12-13", *The Oar Kept End for End*):
- **F142 (PR #16) live:** ✅ v2.32.6 as served carries both titles ("An hour off your feet. The scene stays open." / "…This scene closes and is written into your chronicle; a new one opens when you wake.").
- **2.30.0, the catch-up card: ✅ it came, live, for the first time.** After turn 9 (the ninth beat of her story), above the turn: "✦ The Oar Kept End for End · your own story · You may already have done this part of it:", the reason, the stage ("Ask the masons and the horizon-watchers what they saw on the spring crossing…"), and two full-width buttons (696×50) "Yes, mark it done / The story goes on from there." and "Not yet / It stays open. You can mark it yourself in the quest log whenever it's true." Three things: the reason reads **"Working with Ysolt, the character examined flood-marks…"** (builder voice, third person, on a card that speaks to the player) and is **cut mid-clause at 260 characters** ("…which did not match what the stone and the…"); and the judge was generous: Ysolt's account was of her *posting*, not of the spring crossing, and no horizon-watcher has been asked. I answered **Not yet** (the honest answer): the card went without a word, and by design it never asks about that stage again. → **F143**.
- **F143 (P3, for CCode, `engine/quests.js` `buildLivedStagesPrompt` / `noteLivedStages`; Impeccable `clarify`): the catch-up card's reason is the judge's note, not a line for the player.** It says "the character" (the prompt asks "what ${who} did", and with a name like the test character's the model fell back on "the character"; with Vell it would say "Vell examined…", still third person on a card that says "You may already have done…"), and `smartClamp(…, 260)` cuts it mid-clause. → **P49.**
- **2.29.0, choices name the craft and charge it:** ✅ again: "✦ Way-Sense · 3 energy" charged "Way-Sense, standard 3" (100 → 97). New since Session 21: offered choices can carry "no roll — just do it" (a plain question to a friendly person, unrolled). That answers half of U48 in play.
- **2.30.1, the road card:** ◐ turn 9 walked her off the quay on "the road toward the gate yard" for an hour, in the dark: no road card, and the header still says "Weighgate quay". Whether the gate yard is in Bedrock or down the road isn't said; not a verdict either way.
- **2.29.0, two crafts offered together:** ⬜ still not seen (each choice offers one craft or none).

**b. Turns (the test character; Vell can't).** At 1236 px.

| # | What I did | Roll | What I got | Click to full telling | Read |
|---|---|---|---|---|---|
| 8 | Ask Ysolt who in the Assize signed her post at Weighgate, and when (offered, "no roll — just do it") | none; 0 energy | Posted in the autumn under a warden's seal cut by the Weighmaster's clerk; she never saw who pressed it. "It's only my account." | under 45 s (my timer blocked the page; see the note under c) | A plain question to a friendly person, answered plainly and free: what U48 asked for |
| 9 | Propose you both walk the road toward the gate yard tonight and ask the clerk (✦ Way-Sense, 3) | 59 vs 36, failure; lattice 83% | Lost on the forking causeway in the dusk; Bristle stops at a milestone whose Weighgate mark has been "dressed off. Fresh." An hour gone | 17.1 s | A failure that still hands over a clue. The catch-up card came with it (a) |
| 10 | **Plan** (see c): ask Ysolt the fork, then find the clerk | 20 vs 54 ✓; 54 vs 13 ✗, adapted, 8 vs 13 ✓ | The gate yard; the clerk's rule ("the hand that presses it is not the Assize's to name to a stranger"), then: the paper went out "under the Warden-Registrar's hand, on a day the Registrar was not in the yard" | ~15 s after Adapt | The best beat of her story: a name for the office and none for the person. The room moved to "Weighmaster's gate yard" (in Bedrock), Day 2 deep night |
| 11 | Turn to see what Bristle is watching under the arch (✦ Way-Sense · conserve, 2) | 75 vs 37, crit failure | Her bearing swings; Ysolt steadies her; Bristle growls at something under the arch she can't see | ≤ 18 s | Charged "Way-Sense, conserve 2" ✅. A crit failure that keeps the hook alive |

Her story still stands at stage 2 of 3 (the card's stage left open by my "Not yet"). Eleven beats, no closing choice, so the 2.29.1 pace row stays ◐.

**c. Not yet touched: Plan, assessed and run with a model** (first time; Session 9 only opened it).
- **Opening:** "✦ Pulled from your conversation": goal and two steps written from the scene. But step 1 was the road walk she had *just failed*; the fill reads the conversation's intent, not its last outcome. I rewrote step 1 and gave it a fallback.
- **Assess plan** (local, instant): each step "— *no read* · 3 ENERGY" / "· 4 ENERGY"; "Total plan cost: 7 energy of 97 available". Nothing says what "no read" means (her sense tier is 0; same root as U48).
- **✦ GM, look at this** (a model, a few seconds): one suggestion, and it didn't hold up ("put the clerk step before the fork-finding step"). The ask is good; this answer wasn't.
- **Run it:** step 1 succeeded, step 2 failed at **13%** (a number the plan never showed), and "The plan hits a wall": Adapt (1 point left) / "Accept the failure and press on with the rest" / Abandon. I adapted; 8 vs 13, success. One telling for the whole plan, step by step, honest about the failed first try ("Your first words are wrong for the room…"). 7 energy, +10 xp, "completed rough".
- **U50 (P2, for CCode; needs Erik on the price): the same act costs differently in a plan.** "Ask Ysolt which way the yard-road ran" was offered as a choice with "no roll — just do it" (0 energy); in Plan it was rolled at 54 and charged 3. And "no read" is unexplained (the ⓘ on the heading doesn't cover it). Proposed: a plan step that matches an unrolled kind of act (a plain question to a friendly person) is unrolled and free; "no read" gets a title ("You can't judge these odds yet: your senses are untrained"). Where: Plan's assess (`gambit` in `app.js`). Impeccable: `clarify`.
- **U51 (P3): the wall screen shows only the step that failed.** Step 1's success isn't on it, and "press on with the rest" is offered on the last step, where there is no rest. Show the steps so far, and say "Accept the failure and finish" on the last one. Impeccable: `clarify`.
- **How I timed it:** my first timer was a waiting loop inside the page, which froze the page's script runner for 45 s (the telling came during it). Since then: a page observer and short waits.

**d. Regression (live 2.32.6), on rows not re-checked in Sessions 19–21.**
- **U28 ✅ answered:** the sheet now says "at capacity; points bank until your next level", which is what the banked points are for.
- **U40 still open, and sharper:** the journey card to The Leaden Deep offers "Buy a horse to keep, **66.67** Given Land scrip" while she holds **13.33**; nothing on the card says she can't pay, and the price shows two decimals. Buy still sits after Set out (Hire wasn't offered: Spanwork beats a horse here). "Stay" leaves cleanly ("You stay. The road to The Leaden Deep will keep.") and takes the journey back out of the quest log.
- **U47 open:** "2 points to spend" on the sheet still has no word on what they are.
- **P38 open:** the sheet's "Aspire toward…" list leads with **False Stance** (Somatics) for a mason ferrywoman, again.
- **2.31.0, said:** ✅ with a real model again: five claims on her record (`claim-1`…`claim-5`, basis "said"), the newest the clerk's "under the Warden-Registrar's hand". All stamped day 1, though claim-5 was said on Day 2 by the header.
- **F94:** not checkable on this character (no skill points, so no Level Up list).
- **Seen in passing:** the story page writes the premise and two of the endings in the third person ("Her brother drowned…", "her brother's last pull") and the stages in the second; the heron of the premise is still Bristle the hound in play (P46).

**e. Interface review (Impeccable `audit` + `critique`).**

⚠️ DEGRADED: single-context (hourly run; Impeccable's guidance read and applied by hand, its detector and scripts not run; no screen reader, touch, zoom or reduced-motion test). Screens: the play screen with the catch-up card (1236 px), Plan (1288 px live, 390 px in an iframe of the live site, 1264 and 390 px in headless Chrome for PR #17), the journey card (1236 px), the Quest Log's story page (1236 px). Not checked: 768 px this run, the wall screen's sizes, the map at 390.
- **Audit, Plan:** 12 controls; contrast ✅ (no text under AA); 4 font sizes (11–21), smallest 11 px; only the two ⓘ are under 24 px (16×16, F3); every box named; no sideways scroll at 390 (375 = 375). **The catch-up card:** two full-width 696×50 answers, both named by their text, contrast ✅.
- **F144 (P3, `adapt` / `layout`): Plan's step boxes are one line, so a step is cut off** ("Follow the left-hand fork Ysolt identifies to…" at 390 px; "…the seal on Yso" at 1288). A plan is read back before it is spent. Also: the Goal and Step labels weren't tied to their boxes. **Fixed on [PR #17](https://github.com/orkstrtdkaos/Singularity/pull/17), merged 04:06:** text boxes that grow to their content, labels tied, each fallback named.
- **Critique.** Plan is the strongest thing I touched this run: the fill from the conversation, a GM who reads the plan, a wall that asks what to do, and one telling that keeps every roll honest. Its weak joins are the numbers a player doesn't see until too late (a 13% step on a plan that said "no read", U50) and the wall's thin memory (U51). The catch-up card arrives at a good moment and asks a fair question, but speaks in the judge's voice (F143). The journey card is the old U40: it offers a purchase she can't make.
- Nielsen, for these screens: visibility of system status 2 (U50, U51), match with the real world 3, user control 3 (the wall's choices; Stay), consistency 2 (one act, two prices, U50), error prevention 2 (U40), recognition 3 (F144 fixed on the PR), flexibility 3, minimalism 3, error recovery 3, help 2 ("no read").

## Session 21 notes, written as I go (hourly run, 02:49 CST, v2.32.6 live, Claude in Chrome at 1236 px)

**Before anything.** No open PRs; nothing new from CCode since Session 20 (newest handoff 776–778); no save under `characters/` in the last 30 minutes except my own runs. Vell's table (`world/scenes/harmonic_heights_terrace--2026-12-12T23-41-56-664Z.json`) is unchanged since 22:47: round 3, waiting on Vell and Halvard. Fifth run without a turn for Vell, same reason as Sessions 18–20. I didn't open her game this time (opening it pushes a save, P41), and read the table from the repo instead.

**a. Work in progress, through the test character again** ("Test — describe 2026-12-13", own story *The Oar Kept End for End*, 1 of 3):
- **2.29.1, pace:** seven beats in, still stage 1 of 3. The heron's spot was *found* on beat 6 (a putty-filled slot under fresh-dressed stone), but no stage line came. Stage 1's own words were already "where the heron stands over its spot", so stage 2 is presumably "who filled it". No closing choice (none due). Still ◐, now with seven beats on record.
- **2.29.0, choices name the right craft and charge it:** ✅ again: "Take the plumb-line… ✦ Rivercraft · 5 energy" charged "Rivercraft, standard 5"; the no-craft choices charged 5 as the tune box says.
- **2.30.1, ordinary words and the road card:** ◐ three more beats of "the far pier", "walk the hemp-roped plank over": no road card. Seven beats now, one town.
- **F141 (PR #15) live:** ✅ on v2.32.6 as served: 26 linked names, "where is this?" on Bedrock, Weighgate, the quay and the room title, "what is this?" on the Channel Pole and the Traveler's Pack, "who is this?" on Ysolt and in Company.

**b. Turns (the test character; Vell can't).** At 1236 px.

| # | What I did | Roll | What I got | Click to full telling | Read |
|---|---|---|---|---|---|
| 5 | Kneel at the dressed stone and look closely at the fresh chisel-lines **and what the heron is watching beneath them** (offered, no craft, 5 energy) | 37 vs 41, success | One paragraph: flat-tooth chisel work, "dressed the face carefully and then rushed the foot", fresh dust in the angle. Good detail. **The heron's half of the choice is never told**, the second time on this story (turn 1 dropped it too) | ~17 s | Thin for a success; see U49 |
| 6 | Press the wet spot at the stone's foot and feel what is under it (offered, no craft) | 57 vs 46, partial | Lime putty faced with stone dust; behind it the old cut runs deep, "the water pooling at the mouth of it is not coming from the river". Ysolt, quietly: the Assize "does not fill a cut. It cuts a new one beside it." | ~17 s | The best beat of the story so far: the partial gives a real find and a cost (Bristle won't go near) |
| 7 | Take the plumb-line and test how the water behaves at the mouth of the slot (✦ Rivercraft, 5) | 58 vs 28, failure; "the lattice crowds your signal — your craft ran at 74%" | The bob won't settle; "You have a swinging string and no answer." Ysolt: "whatever this is, it was not cut to be read." | ~14 s | Honest failure that still moves the scene: the water has crept closer |

- **U49 (P3, for CCode, the GM prompt): a two-part offered choice is told for its first half only.** "…look at the chisel-lines **and what the heron is watching**" got the chisel-lines; turn 1's "pole across **and see what the heron is standing over**" got the crossing. Both second halves were the story's own hook. Where: the turn prompt that carries the chosen action (`engine/` GM context for the player's act). Proposed: when the chosen action has two clauses joined by "and", tell both, or have the choice-writer offer one act per choice. Done when: across ten compound choices, each telling answers both halves. (Impeccable: n/a, narrative.)

**c. Not yet touched: rest, Sleep, pressed live.** Map & Rest → "Sleep (+40 energy, 8h)" at Day 1 midday, energy 68: energy 100 (capped), Day 1 evening, "The scene at Bedrock ended.", then "The valley takes shape…" and a waking scene ~18 s after the click. The waking scene kept every thread: Ysolt watching her wake ("The water at that slot hasn't dropped. It's pulling back in."), the heron where it stood, the pole, rope and oar in the boat, and four fresh choices that pick up the slot. No dialog. Two things: the button gave no sign for ~2.5 s after the click (then the page jumped), and **nothing said Sleep would close the scene** I was in the middle of (F142). Breather keeps it open; neither button said which.
- **F142 (P3): the rest buttons don't say what they do to the scene.** Sleep runs `endOfScene()` (by design: "hours pass — the old scene has dissolved"); only "End this scene" had a `title`. Fix: a title on each. (Impeccable: `clarify`.) **Fixed on [PR #16](https://github.com/orkstrtdkaos/Singularity/pull/16).**

**d. Regression (live 2.32.6).**
- **F141** ✅ live (above).
- **F5** open, and two shapes at 390 px (iframe): in the test character's row the long name pushes 🗑 *under* Play (Play y 468–503, 🗑 y 511–534, both ending at x 334); in Vell's row 🗑 sits 8 px right of Play (304 → 312). Both 22×23.
- **U3** better: each field chip's tooltip now names both numbers and says which is which ("a craft drawing on it runs at 34% of its strength… and it stands at 27% here"). The chip's number still moved within one place and one scene (Metaphysical 76% → 70% → 72% across the sleep), with nothing saying why.
- **F3** open: 53 of 132 controls under 24 px at 1236 (most are linked names inline in the story, which WCAG excuses; the rest are F3's known ✦ 13×12, ⓘ 16×16, ⌂ 22×19, the section heads 18 px tall).
- **F17** open: 12 sizes (9.5 to 24) on the play screen.
- **F2 / F78** holding: the only sub-AA texts are dev-only (DEV 4.33, Test encounters 4.16–4.37).

**e. Interface review (Impeccable `audit` + `critique`).** ⚠️ DEGRADED: single-context (hourly run; Impeccable's guidance read and applied by hand, its detector and scripts not run; no screen reader, touch, zoom or reduced-motion test). Screens: the play screen and its tune box (1236 px), Map & Rest (1236 px live; 390 px in an iframe; 1264 and 390 px in headless Chrome for PR #16), the character list at 390 px. Not checked: 768 px this run, the Map, the sheet's other screens.
- Audit: contrast ✅ for players; Map & Rest all four buttons 250–328 × 34–35, one size (13 px), none unlabeled, no overflow at 390 (375 = 375); targets ❌ elsewhere (F3); F5 at 390 as above.
- Critique: the tune box for a choice with no craft says only "An action without a craft always costs 5 energy" and offers seven crafts with no odds (a fresh character's sense tier is 0, U48), so the choice the box exists for, which craft fits, can't be made from what it shows. Sleep is the strongest piece of this run: one tap, honest numbers in the label, and the story carries on as if the GM had been watching the slot all night. The weak joins were again things a player can't see: which half of a choice will be told (U49), and that resting ends the scene (F142).

## Session 20 notes, written as I go (hourly run, 01:50 CST, v2.32.6 live, Claude in Chrome at 1236–1288 px)

**Before anything.** No open PRs; nothing new on main since Session 19 (no CCode commit, no CCODE handoff); the last saves are Session 19's own test character (00:54). Vell's table, opened read-only: still round 3, "Vell Saumblau (you) leads · choosing…", "Halvard Ness · choosing…", Usnea "away, the GM plays them". Fourth run without a turn for Vell (same reason as Sessions 18–19). The floating party panel still flashes over the character list while her game loads (noted on THE LIST's S4 row).

**a. Work in progress, through the test character's turns.** Vell can't move, so I played the describe-door character ("Test — describe 2026-12-13", own story *The Oar Kept End for End* open, stage 0 of 3) for the rows a fresh story can answer:
- **2.30.1, ordinary words don't raise the road card:** ◐ three beats of "pole across", "the far pier", "the spring crossing", "cross the river": no road card, no departure. Three beats, one town; not a verdict.
- **2.29.1, pace:** the own story's stage 1 of 3 was met on beat 1 ("You crossed the river at Bedrock and landed at the far pier"), before the telling had shown what the heron stood over. Beats 2–3 failed and held at 1 of 3. No closing choice yet (none due at stage 1).
- **2.30.0, the catch-up card:** not shown, rightly: a 1-hour-old character has lived nothing.

**b. Turns (the test character; Vell can't).** All three offered choices, at 1288 px.

| # | What I did | Roll | What I got | Click to full telling | Read |
|---|---|---|---|---|---|
| 1 | Pole across to the far pier and see what the heron is standing over (✦ Rivercraft, 5 energy) | 15 vs 59, success, "aided by Waterskin" (F37) | A clean ferry-glide across the flood, landed "square… without a knock"; stage 1 of 3 met. The heron and what it stands over never appear in the telling; "a swallow of water from the Waterskin steadies your throat" is there only to earn the aid line. | ~9 s | Good river-work prose, but the stage landed on the crossing, not on what she came to see |
| 2 | Kneel and feel the carved mark (✦ Way-Sense, conserve 2) | 87 vs 27, failure | "You reach for the bearing of it… and nothing comes." The heron lowers its head toward the spot; Ysolt, without looking up: one who feels a flood-mark bare-handed "has either been taught to or has lost something here." | ~13 s | The best failure I've read here: honest, and it still gives the scene a turn. The choices then say "three springs running" where the opening said "three days" (small drift) |
| 3 | Show Ysolt your brother's oar and ask whether the masons marked the water the day of the spring crossing (no craft) | **22 vs 5**, failure | She logs the river "by stone and by the day's weight, not by who was on it"; the ledgers aren't hers to open "for a ferrywoman who walks up with a stranger's oar." | ~13 s | The scene is right. The roll is not: see U48 |

- **U48 (P2, needs Erik; joins P6 and P17): an offered plain question rolled at 5%, blind, for 5 energy.** "Why?" says: presence 2 (+20), hard (−15), total 5; crit success 11%, **crit failure 14%**, so a botch was likelier than a yes. The card showed only ⚙: a fresh character's sense tier is 0 ("flying blind", `engine/sense.js` `renderSense`), so no words at all, while two sibling cards said "no roll — just do it". Asking a question about your own dead brother is the heart of this character's story; she paid 5 of 100 energy to hit a wall she couldn't see. Proposal for Erik: either a GM-offered question with no craft doesn't roll "hard" (P17's point: daily work and plain speech aren't reckless), or tier 0 still gets one honest word on the card ("This feels like a long shot"). (Impeccable: `clarify`.)
- **F139 (P2) → P47: a brand-new character is "caught up" on deeds it never did.** On first opening: "Catching up on all you've done: • Tallied your past deeds: +4 experience. • Your practice with 7 abilities is now on the ledger", and every craft reads "practiced 1/8" before its first use. `engine/backfill.js` is the one-time credit for characters made *before* XP and the practice ledger existed (`needsBackfill`: `backfillVersion < 1`); a character made today isn't stamped at creation, so it runs on them too. Free xp and practice from nothing, and a line that tells a new player they have a past.
- **F140 (P3) → P48: a stranger's deed filed as "Your work while you were elsewhere".** The same digest: "Morvane of the Harvest Hand has finished what they started — and found Neth… standing where they meant to arrive" under *your work*, for a character with no work. `engine/worldtick.js` 847 maps every line of the delegated-work pass to `section: "yours"`, and that pass also carries the seat claims (`applySeatClaims`, `finishNews` in `engine/sovereign.js`), which are world news.

**c. Not yet touched: the play screen at 390 px with a live turn.** In an iframe of the live site inside my own tab (the parent page was `version.json`, so no second game ran beside it). Turn 4, offered: *Offer to help her measure the flood-marks, working beside her rather than asking* (no craft): **50 vs 61, crit success, ~16 s.** Ysolt lets her take the plumb-line; the second mark has fresh-dressed stone above it, "not here at the autumn survey, and she says it to you, not to the pier." The best beat of the four: the plain kindness the 5% question (U48) couldn't buy. At 390: the story comes first, then the choices, all full width (257–313 × 35–79 px), the ⚙ tune buttons tall, no sideways scroll (375 = 375). The action box's placeholder is cut ("Or do something else — describ"). At 768: tidy, the action row on one line.

**d. Regression (live 2.32.6, at 390 px unless said).**
- **F89** open: Plan's "Run it" is disabled with no `title`, `aria-describedby` or `aria-disabled`.
- **F3** open: 44 of 126 play-screen controls under 24 px at 390 (the attribute "+" 18×18, ✦ 13×12, ⓘ 16×16, ⌂ 22×19, the Company → 22×17 and ✎/✕/＋ 21–23×17, the section heads 18 px tall but full width).
- **F17** open: 10 font sizes (9.5 to 20).
- **F2 / F78** holding: the only sub-AA texts are dev-only (DEV badge, "Test encounters").
- **F106** ◐: the *region* map's place card at 390 opens over the map with "Look inside" and "Travel" in view. The bottom sheet F106 named (the world map's) not reopened. Tapping the "Weighing Yard" label opened Bedrock's card (the region ring under it).
- **F104** open: `gen-object-object` still in 4 of Erik's saves (player-s9z9u1).
- **P41**, seen: opening Vell's game to read the table pushed a save (01:50, `save: Vell Saumblau`): the world tick's own changes (`lastGenCount`, power `wins`), so not an empty commit.

**e. Interface review (Impeccable `audit` + `critique`).** ⚠️ DEGRADED: single-context (hourly run; Impeccable's guidance read and applied by hand, its detector and scripts not run; no screen reader, touch, zoom or reduced-motion test). Screens: the play screen (1288 px live; 390 and 768 px in an iframe), Plan, the region map at 390. Not checked: the sheet's own screens, the Codex, Settings.
- Audit: contrast ✅ for players (4 dev-only texts at 4.2–4.4:1); targets ❌ (F3, 44/126); labels ✅ except Plan's disabled reason (F89); no overflow at 390 or 768; 10 sizes (F17).
- **F141 (P3): every linked name says "who is this?"**, places and things too ("Bedrock", "Weighgate", "Channel Pole", "Waterskin"). The name card behind it already knows the kind. Fix: ask "where" for a place, "what" for a thing, creature or power, "who" for a person. (Impeccable: `clarify`.) **Fixed on [PR #15](https://github.com/orkstrtdkaos/Singularity/pull/15).**
- Critique: at 390 the play screen reads as a story first, which is right for Casey (one hand, interrupted): the choices sit in the thumb's half once you've read. The weak joins this run were all numbers a player can't see: a blind 5% (U48), free xp she never earned (F139), a stranger's deed under "your work" (F140). Each tells a new player something untrue about the rules.

## Session 19 notes, written as I go (hourly run, 00:49 CST, v2.32.6 live, Claude in Chrome at 1236 px)

**Before anything.** No open PRs. Nothing new on main since Session 18 (no CCode commit, no CCODE handoff); last saves 23:51 (Session 18's own tab). The table is still on round 3, Vell (leader) and Halvard choosing.

**a. Work in progress.** No row on THE LIST moved: every ⬜ left needs a told round, a model-side event or another player's tab. Two rows a new character can answer, so I made one (below): **2.30.0 P2, describing yourself fills attributes and story fields: ✅ live** (attributes Physical 4, Mental 2, Social 2, Practical 4 from "strong arms… bad at reading"; sex set to female from "a woman"; livelihood, joy, why and the story carried in her words, oar and heron included). Where from / where now left blank because I didn't say.

**b. No turns for Vell, on purpose** (same reason as Session 18: locking her leaves Halvard the last one missing, and the timeout hands him to the GM). Third run in a row without a turn; put to Erik on THE LIST (A).

**c. Not yet touched: the describe door (the second creation door), pressed.** Test character **"Test — describe 2026-12-13"** under the player Aevi (Erik can remove it). I wrote: *"A woman in her forties, a river ferrywoman. Strong arms, slow to speak, very perceptive, bad at reading. She lost her brother to the spring floods and still keeps his oar. She cares about getting people across safely. A grey heron follows her boat."*
- **Show me where I land: ~30 s** from click to the proposal ("Reading the circle for who you are…" the whole time; no progress beyond that line). The proposal is good: Horizon-Walkers / Masons of the Given / Somatics, each with a reason in her own terms, and what each closes ("she will never master time… she keeps her brother's oar but she cannot hold the moment he was lost"). As a player it felt read, not sorted. Every non-domain phrase gets an honest line ("slow to speak isn't a domain — a temperament").
- **F137 (P2): the heron I asked for became a hound.** COMPANION: "Bristle, a scarred creature of good sense", and under the non-domains: "grey heron follows her boat isn't a domain… if the heron is mundane, it is simply hers". The companion step then offers a fixed roster of nine (Aevi, Bristle, Coil, Ember, Hush, Marrow, Quill, Sprig, Tal) with a rename box: no heron, nothing that says a creature I named can't walk with her, and the nearest (Ember, "a Glade-touched fowl-thing") wasn't the pick. → **P46** (needs Erik: is the roster closed?).
- Attributes step: −/+ 26×26, each named ("More physical, now 4") ✅.
- **U46 (P2): "Suggested for you" reorders under the pointer.** I tapped Rivercraft, then where Wayfinding had been: the list had re-drawn (five new suggestions) and the second tap took **Folded Pace**. No word that it changed, and no undo but finding it again on the wheel. Fix: keep the list still until both picks are made (mark picked rows ✓ in place), or put the picks in a "Your picks" line with ✕. (Impeccable: `harden`.) The new list also offered **False Stance** to a ferrywoman (P38 again).
- **F138 (P2): the story step's one-line answers are 181 px boxes in a 590 px card,** so what the describe door carried is cut after ~25 characters ("She lost her brother to th…", 161 characters in the box), and their labels weren't tied to them (`<label>` with no `for`). **Fixed on [PR #14](https://github.com/orkstrtdkaos/Singularity/pull/14), merged 01:01:** full width, labels tied.
- **Begin in Bedrock:** the opening film zooms down to Bedrock ("The Given Land, 133 days outward from the Crossing"); the first scene puts **the grey heron on the lowest step of the quay** ("it does not startle when your hull knocks the stone"). So the heron lives in her story, carried from the Story step, just not as the companion (F137 stands, softer). PR #5's traveller lights: ◐ the film went straight to her own place; I saw no other travellers' lights in the frames I caught.
- **U47 (P3): the sheet offers "2 points to spend" on a character made one minute earlier,** whose attribute step ended "Points left: 0". The creation step speaks four groups (Physical, Mental, Social, Practical); the sheet six attributes (Strength… Rapport) with eight "+" buttons. Nothing says the two are a starting allowance. Fix: one line on the sheet or the last creation step ("2 more to place once you're in"). (Impeccable: `onboard`.)

**d. Regression (live 2.32.6).**
- **F5** open: Delete sits 9 px right of Play on the character list (Play ends at 893, 🗑 starts at 902) and is 22×23.
- **F3** open: 50 of 106 play-screen controls under 24 px on the fresh character (the eight attribute "+" 18×18 again, ✦ 13×12, ⓘ 16×16, ⌂ 22×19, the place chips 19–22 px tall).
- **F17** open: 11 font sizes (9.5 to 24; 13.33 is a browser default on one control).
- **F2 / F78** holding: the only sub-AA texts are dev-only (DEV badge, "Test encounters").
- **P38** still open: False Stance offered at creation to a ferrywoman (U46).
- Not re-checked: F89 (Plan not opened), F104 (no save change since Session 18).

**e. Interface review (Impeccable `audit` + `critique`, by eye and by script).** ⚠️ Degraded run: Impeccable's guidance read and applied by hand; its scripts weren't run; no screen reader, touch, zoom or reduced-motion test. Screens: the character list, Begin, Describe yourself and its proposal, the attribute step, "What have you learned?", the companion step, the Story step, the first play screen, all at 1236–1288 px; the player picker at 390 and 768 in iframes (no sideways scroll). **Not checked at 390/768: the creation steps and the fresh play screen** (the iframes opened on the picker, and I didn't walk them through).
- Audit: labels ✅ on Describe (both bound) and attributes (each −/+ named); ❌ on the Story step (F138, fixed). Contrast ✅ for players. Targets: creation controls 26–37 px ✅; the play screen's are F3's.
- Critique: the describe door is the best first five minutes in the game: it reads what you wrote back to you, in your own terms, with what it costs. Its weak joins: a 30-second wait with one unchanging line (P3 in the backlog already); the companion silently swapped (F137); a suggestion list that moves under the finger (U46); and the Story step hiding what it carried (F138).

## Session 18 notes, written as I go (hourly run, 23:50 CST, v2.32.6 live, Claude in Chrome at 1288 px)

**Fixed and merged:** F136 on [PR #13](https://github.com/orkstrtdkaos/Singularity/pull/13) (00:03 CST). No version bump.

**Before anything.** No open PRs. Last saves on origin 22:48 (an hour before), so nobody is playing; CCode shipped 2.32.5 (CCODE-783: F132 joining, F133 the thin telling, U44) and 2.32.6 (CCODE-784: F135, a round moves the room) after Session 17. The live site says v2.32.6.

**a. Work in progress, live.**
- **F130 / 2.32.4, "Your day N":** ✅ live. Vell's header: "Your day 5, midday (mid-spring)"; the party block names no day ("The party · midday · The Drainage Cut…").
- **F132 / 2.32.5, joining:** ◐ seen, not pressed. "Go with somebody, or hold back" opens on one line of plain explanation, then per member: "Back Halvard up", "Cover Halvard", a craft picker (all 12 of Vell's crafts with their energy, labelled) and "Join Halvard with it", then "Hold, and watch". Halvard hasn't chosen, so the "late join" line ("Vell has put Verity into this with you") has nothing to show yet. At 390 px (iframe) the row wraps to four short lines, the picker beside its Join button, nothing clipped, no sideways scroll; every control 30 px tall.
- **F133, U44, F135 (2.32.5–2.32.6):** ⬜ need a told round. In code they're in the round prompt (`engine/round.js` 58: an away member's private part is "you"; 108: a move to another spot within the place goes in `placeUpdates.subPlace`).
- **The table now:** round 3 open; Vell (leader) and Halvard "choosing…", Usnea "away, the GM plays them".

**b. No turns, on purpose.** Locking Vell's choice would leave Halvard the last one missing; `overdue()` (engine/table.js 202) then lets any open game of a locked member hand him to the GM after `awayMinutes`, and this run (or the next one, opening Vell) would do it. That's another player's character, so the round waits for the live session.

**c. Not yet touched: the keyboard through the new party block.** From the line "Choose what you do…", Tab goes: the "Go with somebody" summary → Back Halvard up → Cover Halvard → the craft picker → Join → Hold, and watch → "Wants, the lead…" → the want box → Say it → the pass-the-lead buttons → the choice cards. The order follows the page, and the focus ring is the browser's own (a white `auto` outline, visible on the dark buttons). One thing found in it:
- **U45 (P2): the lead can be passed to a player the GM is playing.** "Pass the lead to Usnea" is offered while Usnea is "away, the GM plays them". `playAway()` says the leader carries "the hour and the road" and hands the lead on when the leader goes away, so passing it *to* an away member undoes that. Where: `app.js` ~7441 (`sharedScene.party.filter(m => m.characterId !== me)`). Fix: leave out members in `t.awayPlayed`, or let `setLeader` refuse them. → CCode (party behaviour, not a quick fix of mine).

**Seen in passing.**
- **F136 (P3): a linked name splits from its "'s".** Vell's private part reads "Corvin" at the end of one line and "'s hands are tighter…" at the start of the next. Every name in a telling becomes a `.whois` button (`app.js` `linkNames` ~676); a button is an inline block, so the line may break between it and the "'s" glued to it. Seen at 1288 px. Fix: keep the button and the punctuation stuck to it in one `white-space: nowrap` span. (Impeccable: `typeset`.)

**d. Regression (live 2.32.6 unless said).**
- **F3** open, a little worse: 46 of 195 play-screen controls under 24 px at 1288 (the eight attribute "+" buttons, 18×18, are new to the count because Vell has a point to spend; the ✦ boosts 13×12, ⓘ 16×16, the ⌂ 22×19 and the location's "neutral" chip 73×19 are the rest). Same at 390 and 768.
- **F17** open: 10 font sizes at 1288 (9.5, 10, 11, 12, 13, 14, 16, 17, 22, 24); smallest 9.5 px is the sheet's "✷ break" chip.
- **F2 / F78** holding: no player-facing text below AA; the only four sub-AA texts are the DEV badge and the dev-only "Test encounters" box.
- **U26** better: the sheet now badges "1 point to spend" and "4 skill pt" in the section heads.
- **F89** open: Plan's disabled "Run it" (`#g-run`, app.js ~27808) still has no `title` or `aria-describedby`.
- **F104** open: `gen-object-object` still in 4 of Erik's saves.
- **P43 / F126** open, and now written down as intended: `ridersOf` says "a companion (the bird, the hound, the motes) keeps up and is not counted", and Quill, a person, is a companion. Still needs Erik's word on whether a person-companion rides.
- Not re-checked this run: F5 (Delete beside Play; the character list was only seen loading), P38 (Level Up not opened).

**e. Interface review (Impeccable `audit` and `critique` lens, by eye and by script).** ⚠️ Degraded run: guidance read from the Impeccable repo and applied by hand; its scripts weren't run; no real screen reader, no touch, no reduced-motion or zoom test. Screens: the play screen with the party block (live, 1288 px; 390 and 768 in an iframe), the "Go with somebody" and "Wants, the lead" sections opened, and the keyboard path through them.
- Contrast ✅ (see d). Sideways overflow: none at 390, 768 or 1288. Unlabelled controls and inputs: none (the craft picker and the want box are named).
- Touch targets: the new party controls are all 30–32 px tall ✅; the old offenders are F3's.
- Critique: the party block reads in order (who, what they want, what's being waited on, then the ways to go with somebody), and the plain sentence under "Go with somebody" does the explaining a new player needs. Two things: "Pass the lead to Usnea" while Usnea is GM-played (U45), and at 390 px the four go-with controls stack as four ragged lines with the craft picker above its own Join button; fine to use, a little loose to read (`layout`, low).
- New: **F136** (P3, `typeset`): fixed on PR #13. **U45** (P2, `clarify`): to CCode.

## Session 17 notes, written as I go (hourly run, 22:50 CST, v2.32.3 on main)

Live play was on (Vell, Halvard and Usnea saved 22:47–22:49; the live session had just merged PR #12 as 2.32.3), so no turns and no saves: everything here is read from origin, read-only. No open PRs.

### a. Work in progress (THE LIST, section 2)

- **S3, one round, one telling: ✅ from the record.** Rounds 1 (22:36) and 2 (22:46) are one entry each, by the leader. The shared text is byte-identical in all three saves (1,928 and 572 characters); each save's `only` holds its own private part, three different ones per round.
- **F129 / 2.32.3: ◐.** Scene pushes work again (two rounds told, every write landed). But Usnea's held lock never reached the table: I walked every scene version from 22:15 on and none holds a lock of his; round 1 records him "away, and the GM played them" (timeout 22:35:07). → **F134**.
- **F127 leftover: ✅.** `table.cast` no longer holds `tamsin-oakhollow-ruhn`; the name is Usnea's `aka`; no save's registry has a Tamsin.
- **S6: ◐.** A joint act told as one ✅ (Vell's walk, Halvard's back-up, one movement). Away kept modest ✅ (Usnea has no words in either round). But his round-2 private part is in the third person → **U44**.
- **F130: still ❌.** Days 5 / 2 / 13 in the three saves, all at hour 12.
- **Strictest rating: ◐**, in code (`tellingCeiling`), both rounds read PG-13 at a PG-13 / PG-13 / R+ table; nothing yet tested the ceiling.
- **F121 and the 2.31.10 voice check:** superseded by 2.32.0 (Erik's ruling), so closed on THE LIST rather than left ⬜.

- **F134 (P1) — a lock held while scene pushes failed never reached the table after they were fixed.** → Answered in 2.32.4 (CCODE-780), which landed during this run: the timeout came before the choice; opening Usnea's game now says so and returns the energy, and `withExtras` keeps a table fault from taking a choice with it. Left: see it on his screen.
- **F130 → by design** (CCODE-781): the hour is the party's, the day each one's own; 2.32.4's header says "Your day N". One day for a party is Erik's call.
- **U44 (P3) — the away player's private part speaks of him as "Usnea"**, where every other one says "you".

### b. Vell's turns

None: the live session was playing her (saves 22:36–22:47). Vell's story, from the record: Corvin named **Ilse Corvane Hathe, the Cantor**, as the one who opened the bundle and tied it back; Halvard's Fault-Sense found the gap ("settling it properly" and "tying it back" are two claims, and only the second is shown); Vell reached level 7. Her private part points her at the fallen seal thirty paces behind.

### c. Not yet touched: the scroll-back after rounds, at 390 px (sandbox)

A local copy at 2.32.3, Vell's 22:47 save seeded, every outside host refused (the art service and, from Level Up, the model). The page opens on round 2: the shared telling, then a bordered **"Only you see this"** block with her private part and the level-up line. **"↑ The story so far"** at 390 px lands on round 1, headed by her own choice, "▾ Agree to hear the name privately… (success)", and reads cleanly; no sideways scroll at 390, 768 or 1264. The private block outweighs the shared telling on screen in round 2 (923 against 572 characters), which is F133 seen from the reader's side.

- **F135 (P2) — a shared round never moves the room.** The header says "The Drainage Cut"; round 2's own setting is "the wet stone steps below the lawspeaker's bench… the mouth of the drainage cut is thirty paces behind". A round's result carries `ops: {}` and `world: {scene, timeOps}`, and the room only moves through a solo turn's `moveTo` (`app.js` ~13939). → THE LIST, B, for CCode.

### d. Regression

- **U8 ✅** (2.32.3): an attribute "+" now arms on the first tap ("Strength ●●○○ 2 → 3?", the effect spelled out) and spends on the second.
- **U6:** not reproduced. Vell's kit "already touches all 8 function families", so there is no gap to repeat.
- **P38 / F91 still open:** Level Up's four picks for Vell are Steady Hands, False Stance, Loose-Limbed and Thin-Place Sense, all 3-point somatic or rootkin, each tagged only "✦ suits how you play". **False Stance is Deceive and Conceal, offered to a Verist.** Added to P38 on THE LIST.
- **F3:** at 390 px, 67 of 153 controls are under 24 px, most of them inline name links in the story (exempt as inline text). Not exempt: the sheet's clickable function chips, 48×17 with 9.5 px text. Added to F3.

### e. Interface review (Impeccable's audit and critique, applied by eye)

> **Degraded review.** By eye and an in-page script in headless Chrome on a sandboxed local copy, not Impeccable's own scripts, and not in Erik's Chrome (live play was on). The shared scene didn't load in the sandbox (GitHub reads refused, not served), so the party block, "Your day N" and the lock line weren't seen. Not checked: a real screen reader, keyboard order, motion, art.

Screens: the play screen after a round (1264, 768, 390) and Level Up (1264).
- Contrast: no real failure. The script's 34 hits were its own error (translucent chip backgrounds read as opaque, a closed `<details>`, the dev-only panel); recomputed by hand the coral "✷ Break" chip on its 14% tint is well above 4.5:1.
- Sizes: smallest text 9.5 px (the function chips), nine sizes from 9.5 to 20 px on one screen (F17, open; `typeset`).
- Labels: none missing among visible controls. Overflow: none at any width.
- Critique: the private block is the strongest object on the screen, bordered and tinted, while the shared telling above it is plain and, in round 2, shorter. Readers will take the private part as the story (F133's fix should make the shared part carry the act; `layout`, then `clarify`).
- Level Up: "✦ suits how you play" under every pick says nothing a player can weigh (`clarify`; part of P38).

## Session 16 notes, written as I go (hourly run, 21:49 CST, v2.32.0 live, Claude in Chrome at 1288 px)

Nobody else had saved under `characters/` since 20:51, so this run plays. 2.32.0 (CCODE-776, shared table S2–S5) shipped at 21:02: in a shared scene nobody takes turns any more; each player locks a choice and one GM call tells the round. Vell is the leader of a three-player table (Vell, Halvard Ness, Usnea Beard), so this is the first live look at a round. No open PRs.

### a. In progress

| What | What I did | What I got | Time | Read |
|---|---|---|---|---|
| S4: the column is the table | Opened Vell (Aevi → Play) | The party block sits in the play column, above the choices: "The party · midday · The Drainage Cut…", each member with a tag ("choosing…"), their want, and "Choose what you do. The round is told once everybody has." No floating dock on the play screen | load 15 s | ✅ The old "whose turn?" fog (U41) is gone: the column says what to do and what it's waiting for. One leftover: while the game was still loading, the old floating party panel showed over the character list for a few seconds |
| S2: the lock | Chose "Agree to hear the name privately, and walk him out of earshot of the hall door" (no craft, read at ~90) | Locked at once: "You chose: **…** (success: 14 against 92). Waiting for Halvard and Usnea." Vell's tag → "has chosen" in the column and in Company. Choices, Do it and Plan greyed. On origin within a second (`table.locks`, round 1). Energy 106 → 101 | ~1 s, no GM call | ✅ Clean. But the 5 energy went silently: solo play's receipt says "Energy −5: an action without a craft 5"; the lock line says only the roll (**U42**) |
| S2: a reload keeps the lock | Reloaded the tab, Aevi → Play | Lock, roll and "Waiting for Halvard and Usnea" all back; energy still 101 (no second charge) | ~15 s | ✅ |
| S2: the straggler calls | Looked, didn't press | As leader, the moment I chose, each other member got "Wait for them / Go on, they hold back / Let the GM play them" (all 30 px tall) | — | Not pressed: each one acts on another player's character. They appear the instant the leader chooses, with nothing about how long the others have been away (**U43**: ruled by Erik 12-13 08:12, spec 4c: 10-minute timer, and the lead passes when the leader is away) |
| S3: one telling for the round | — | Waits on Halvard and Usnea (Erik's and Klee's). Left for the live session (S6) | — | ⬜ |
| 2.31.0 Codex "What they've told you" with a real GM | Codex → search "Tamsin" → open | "(claim) Tamsin Oakhollow Ruhn says: He heard the Kept Hunger whisper in the roots three nights ago and came to see what it keeps, not to take anything. (day 5, The Drainage Cut…)" and "Verity: they believe it" | 1.5 s | ✅ the section renders with live data. Still under the wrong name (F127), and only on that person's page: the People list shows Tamsin with 1 fact and no hint that there's a claim inside |
| F127 / P44 has spread | Read the shared scene on origin | `table.cast` carries `tamsin-oakhollow-ruhn` ("bark-giant wanderer…", `from: char-mxkh6igz`, written 02:50 when my Session 15 tab opened the game under CCODE-774). The one cast is seeded from each member's registry, so every GM at this table now hears the third player as an NPC called Tamsin | — | Raises P44 (added there) |

### b. Vell's turn

One turn this run; the round can't be told until Halvard and Usnea choose, and the calls that would skip them are theirs.

- **What I did:** Corvin, under Verity before the terrace, admitted the bundle was opened once in his presence and then asked to name who "somewhere that door cannot hear". Vell agrees and walks him out of earshot of the hall door.
- **Why:** she's a Verist; he just gave her the true half in public at real cost, and his fear of the door is evidence too. Pressing him before the crowd (Verity again, 5 energy, ~70) would win the name and lose the man. Halvard's want is to watch his hands as he names; that still works out of earshot.
- **What I got:** a lock, a success roll, and a wait. Click to lock: about a second.
- **As a designer:** the round is the right shape for three players: nobody's choices wait behind another's GM call. The cost is that a solo player at a three-person table now does one thing an hour if the others are away, unless the leader uses the calls. That's what the timeout is for.

### c. Not yet touched: the Codex after a turn, read with a claim in it

Codex opened in 1.5 s. People, Places, Factions, Lore; search works on a name. The first live claim sits on the speaker's page only ("What they've told you"). Nothing on the list or the topic row says a person has told you something unconfirmed; a player has to open each person to find their claims. Noted under U42's neighbour, not a new number: it belongs to P32 (Codex) when CCode next touches it.

### d. Regression (live, v2.32.0, 1288 px; findings not re-checked in Sessions 13–15 first)

| Finding | Seen now | State |
|---|---|---|
| F5 Delete beside Play | 🗑 is 22×23 px, 8 px right of Play (58×35); it has a name ("Delete Vell Saumblau") and a title | Open, unchanged |
| F67 "[d5] [d5]" in the Codex | The whole list and the Kept Hunger's three shown facts read "Day 5 …" with no "[dN]" | ◐ Not seen; the Kept Hunger shows 3 of its 6 facts, so the old doubled one may be among the hidden |
| F16 two clocks ("since world-day …") | No "world-day" anywhere on the play screen | ◐ Not seen on this screen (it was on the sheet's history line) |
| F89 Plan's disabled button says nothing | Disabled now because Vell has locked; its title is still "Plan a multi-step gambit", no reason | Open (the reason is new: a lock) |
| F3 controls under 24 px | 50 on the play screen (the ✦ boosts 13×12, ⓘ 16×16, the Company ＋ 17 px); every control in the new party block is ≥ 24 | Open; the new work is clean |
| F17 font sizes | 9 sizes on the play screen (9.5 to 24 px); 9.5 px is the smallest | Open (was 11) |
| U41 whose turn | Gone with turns in 2.32.0 | ✅ |

### e. Interface review (Impeccable lens: audit + critique by eye)

⚠️ DEGRADED: single-context (scheduled run: Impeccable's scripts not run, no isolated sub-agents; measured with my own in-page script and looked at by eye).

Screens touched: the play screen with the new party block (live 1288 px; 390 and 768 px in an iframe in my tab), the Codex list and a person's page (live 1288; sandbox 1264 and 390), the character list (live).

| Screen | Text below AA | Controls < 24 px | Unlabelled | Font sizes | Sideways scroll |
|---|---|---|---|---|---|
| Play, party block only | 0 | 0 of 11 (all 29–31 px tall) | 0 | — | none at 390 / 768 / 1288 |
| Play, whole screen | 3, all in the dev-only test-encounters box (4.16–4.37:1) | 50 (✦ boosts 13×12, ⓘ 16×16, Company ＋ 17 px: F3) | 0 | 9 (9.5–24 px: F17) | none |
| Codex list | 1: "· also: Harmonic Heights", 3.78:1 (**fixed on PR #11**) | 64, mostly inline links in facts (exempt) and topic chips 19–20 px tall (F3) | 0 | 6 (10.6–21) | none |
| Character list | 0 | 2: "switch" 37×16, 🗑 22×23 (F5) | 0 | 4 | none |

**Critique, by eye.** The party block is the best new screen in a while: one column, the state of the round in one sentence, the members as a list with plain tags, and the leader's calls set apart under a dashed rule. It reads the same at 390 px, with the call buttons wrapping two to a row. Two things would make it better: the calls sit at the same weight as "Wait for them" though two of the three hand away another player's turn (U43; `clarify`), and the greyed choices underneath still look pressable at a glance (opacity only; `polish`). Not checked: a real screen reader; keyboard order through the new block; the round being told and the private part (no telling happened).

### After the run: Erik, 22:21, "You can take turns for the others"

I took Halvard's turn under the player Klee and Usnea's under Erik, in one tab, one after the other (2.32.2, 1288 px).

| Who | What I did | What I got | Time |
|---|---|---|---|
| Halvard | Opened Klee → Play | His own last telling (Corvin: "It was never opened"), **dated Day 2, midday**; Vell's reads Day 5 and Usnea's Day 13, at one table. A "While you were away" line carries Vell's beat (Corvin's admission). His choices are from before it: "Tell Corvin the knot is fresh", "Give Corvin the dawn and the quiet" (it's midday) | load 9 s |
| Halvard | "Go with somebody" → **Back Vell up** (his want is to watch Corvin's hands as he names; Vell's private hearing gives him that) | "backs Vell up" on the table; "Vell has chosen, so it is too late to put a craft into it" explains why Join isn't offered. Energy unchanged | 2.6 s |
| Usnea | Opened Erik → Play (Splarf's row: "It was waiting for the new version… Last sent up 5 hours ago"; not touched) | Day 13 header. "Everybody else has chosen. The round waits for you." | load 8 s |
| Usnea | "Ask Aevi what she remembers of the roads before she found you" (his own thread: his light-companion) | "You chose: … Everybody has chosen." then **"That hasn't reached the party yet. It will be sent again in a moment."**, for over a minute; the console, every 7 s: `[party] scene push failed: Invalid regular expression: /(?<!\p{L})Tuning\-warden(?!\p{L})/u: Invalid escape`. Origin: round 1, two locks (Vell, Halvard); Usnea's save went up, his lock didn't | never told |

**Stopped there**: the round can't be told until F129 is fixed. **22:40: PR #12 merged as v2.32.3.** Vell was saved at 22:36–22:37 from a game that wasn't mine, so I didn't reopen anyone on top of it; round 1 is for the next run or the live session. Fixed on **[PR #12](https://github.com/orkstrtdkaos/Singularity/pull/12)** (engine, so not merged; Erik, 22:30: leave it for CCode). When it's live, reloading Usnea's game should send his lock and tell round 1.

### After the PR: 2.32.1 and 2.32.2, live at 22:16

| Finding | Seen | State |
|---|---|---|
| U42 | "(success: 14 against 92 · energy −5)" | ✅ 2.32.1 (CCODE-777/778) |
| F127 / P44 | Company: Usnea under Party only; "Here, and might come if asked" is Hessa and Corvin; no Tamsin anywhere on the play screen or in the Codex | ✅ in Vell's save. ◐ the shared table's `table.cast` still holds `tamsin-oakhollow-ruhn` at 22:18 (CCode: "the table's copy goes when that save next sits down"; it hadn't after one load) |
| F128 | The Kept Hunger: "4 facts · 1 claim"; the two hedged lines no longer stand as facts; "(claim) Usnea Beard says: …" | ✅ 2.32.2 (CCODE-779) |
| Codex claim mark (my P32 note) | "1 fact · 1 claim" on the person, "4 facts · 1 claim" on the Kept Hunger | ✅ 2.32.2 |
| F67 | No "[dN]" on the Kept Hunger (CCode: the hidden sixth line was the last one) | ✅ |
| 2.32.1 scroll-back | "↑ The story so far" is on the play screen | ◐ seen present, not scrolled |

### New findings (Session 16)

- **F129 (P0), a hyphenated name stops the party.** Where: `engine/table.js` `factsOf` (line 101). It escapes each name word with a class that includes `-`; under the `u` flag `\-` is an invalid escape, so "Tuning-warden" (from Usnea's last telling) throws, and the throw fails every scene push. Repro: any shared scene whose names include a hyphen; a member's lock shows "That hasn't reached the party yet" forever. Fix (PR #12, waiting on CCode): drop `-` from the escape class; §462 check added, fails before, passes after. Done when: Usnea's lock reaches `table.locks` and round 1 is told.
- **F130 (P1), three clocks at one table.** Vell's header reads Day 5, Halvard's Day 2, Usnea's Day 13, all "midday" at The Drainage Cut. CCODE-771 put one time on a shared scene for the part of day; the day number still comes from each save. The GM, the Codex dates and "while you were away" will disagree across the three. Engine (CCode; may need Erik on whose day wins: the leader's, as with place).
- **F131 (P2), a member's choices come from before what the table has since lived.** Halvard's four choices were written for his own last beat (Corvin still denying, "the dawn"), though Vell's beat since then had Corvin admit it before the crowd; only a "While you were away" line says so. In a round, offer choices from the table's newest telling, or mark the old ones as from before. Engine/GM (CCode).


- **U42 (P3), a party lock takes energy and doesn't say so.** Where: the play column's party block (`app.js` `tableStatusHTML`, the `rolled` hint). Vell locked a no-craft choice: "(success: 14 against 92)", and energy fell 106 → 101 with no line saying why. Solo play's receipt says "Energy −5: an action without a craft 5" (`energyLineHtml`). *Fix:* add the energy to the lock's hint, "(success: 14 against 92 · energy −5)", from `w.resolution.energyTaken`. Impeccable: `clarify`. Small; UI.
- **U43 (P2, needs Erik), the leader can skip the others the instant they choose.** Where: the party block, leader only. "Go on, they hold back" and "Let the GM play them" appear for every member who hasn't chosen as soon as the leader locks, with nothing about how long they've been gone or whether their tab is open. A leader can hand a friend's character to the GM ten seconds into a round. *Proposed:* show each member's last activity ("here now" / "away 40 min"), and offer the two skip calls only after the spec's timeout (10 minutes, still Erik's call) or when the member's tab is closed; "Wait for them" stays. Impeccable: `clarify`, `harden`.
- **F128 (P3), one claim on record three times.** Where: Vell's save and the Codex's Kept Hunger page. Usnea's word ("the Kept Hunger whispered in the roots three nights ago") is `claim-1` (a claim, on Tamsin's page, read by Verity as *believes*), and also two plain facts on the Kept Hunger: "A bark-giant says the vessel whispered… This is his word, and not yet confirmed." and "The bark-giant sincerely believes… Verity can show only that he believes it." The GM hedged them in words because they're said, not shown, but they went in as shown facts. When the claim is confirmed or refuted, the two plain facts won't change, and the Codex will hold both stories. *Fix:* when a turn files a `claim`, drop `add` facts in the same turn whose text matches it (same speaker, same content), or attach them to the claim; and tell the GM that a said thing goes in as a claim only. → for CCode with said-and-shown (P27's family); engine. Impeccable: `harden`.
- **F127 / P44 grew:** the shared table's one cast (`table.cast`, CCODE-774) now carries `tamsin-oakhollow-ruhn`, seeded from Vell's registry at 02:50, so all three GMs hear Usnea Beard as an NPC. P44's done-when now includes the table.
- **Codex, for P32 when next touched:** a person with an unconfirmed claim on their page looks like any other on the People list ("Tamsin Oakhollow Ruhn · 1 fact"). A small "(said something)" mark on the row would let a player find claims without opening everyone.

## Session 15 notes, written as I go (hourly run, 20:49 CST, v2.31.10 live, Claude in Chrome at 1288 px)

No turns, and not by choice: Vell is in the shared scene with Halvard Ness and Usnea Beard, and the game says it is **Halvard's turn** (Company: "Halvard Ness · turn", "Waiting for Halvard Ness"). Her four choices are greyed. The last save by anyone else was 20:11 (38 minutes before the run), so the rules allowed play, but there was nothing to press without Erik's Halvard moving first. Nothing was written to the table chat (it would show on Erik's screen) and no save was changed by me; opening the tab may have sent an unchanged profile (P41).

### a. Work in progress

No open PRs (#9 and #10 merged at 20:40–20:50). Rows added to THE LIST for 2.31.9, 2.31.10 and CCODE-774. Tested:
- **2.31.10 "(you)" and the table chat:** the party panel reads "♛ Vell Saumblau (you)"; the chat sits under it with its own heading ("Table chat between players; the GM never sees it"), a labelled box and Send. Not used, so no verdict on delivery.
- **F108 / 2.31.0 "said":** the first real claim is on record. Vell's 19:53 save filed `claim-1`, *basis said*, "He heard the Kept Hunger whisper in the roots three nights ago and came to see what it keeps…", read by Verity as **believes** (honestly held, not proven). The claims machinery works with a real model. But it is filed under "Tamsin Oakhollow Ruhn", who is Usnea Beard (F127).
- **F108, the lie seen through:** Vell's 20:10 beat put Verity to Corvin before the crowd; his admission went in as a plain `add`, not an `expose`, because his "never opened" was never a claim on record. By design for old lines; still no live "(lie, seen through)".
- **F121 / F122 before 2.31.10:** on Vell's 19:53 beat (2.31.8) her GM gave Usnea Beard spoken lines ("Her. Yes. Mind the light…", "Pip… She keeps the dark off me", "I did not come to take"), raised his hands for him, and never once used his name: he is "the bark-giant" throughout. That is exactly the gap 2.31.10 closes ("follows he and the giant"). The live session logged the lines as A0; the leftover record is new (F127). 2.31.10 itself is unchecked until a beat is played.
- **U34:** the left column says whose turn it is; the open party panel says "Vell Saumblau leads · midday" and nothing about the turn (U41).

### b. Turns

None (Halvard's turn; see above). The story stands at Corvin, before the gathered terrace, having said the bundle was opened once in his presence and asking to name the opener out of the hall door's hearing. The four choices waiting for Vell are good ones: hear the name privately (90), press him here with Verity (70), Quill reads the fallen seal (100), or look at who stands at the hall door (no roll).

### c. From "Not yet touched"

The table chat, seen (not sent). The rest of the rotation waits for a run where Vell can act.

### d. Regression

From the live screen: U38 ✅ ("(you)"). F3: the party panel's fold ▼ is still 17×19, the only control under 24 px in the panel. F125 (Vell's pronouns) not testable without a beat.

### e. Interface review (Impeccable lens), party panel and play column at 1288 px

> **Degraded review.** Impeccable's scripts were not run (applied by eye, per its own fallback). One width only (1288 px): the 390 and 768 px frames were not done this run, and nothing was measured outside the party panel and the choice list.

Party panel: 0 texts below AA, one control under 24 px (▼, F3), every box labelled, two font sizes (11, 12 px), no sideways overflow.

- **F127 (P1), another player's character lives in Vell's save as an invented NPC.** Where: Vell's save, `npcRegistry` id `the-bark-giant` named **"Tamsin Oakhollow Ruhn"**; the play screen's Company lists him under "Here, and might come if asked" with a ＋ (recruit) and *friendly*, while "Usnea Beard" is listed under Party. `claim-1` is filed as said by him. Made on Vell's 19:53 beat (2.31.8), before 2.31.10 told the GM how other players' characters are spoken of. 2.31.10 should stop new ones; this one stays. *Fix:* fold an NPC that is another party member into that player's link (or drop it and re-point its facts and claims to the player character), and never offer to recruit a player. → **P44** (save + engine, CCode's). Impeccable: `harden`.
- **U41 (P2), not your turn, and the play column doesn't say so.** With Halvard to move, Vell's four choices go grey with no `title`, no `aria-describedby` and no line near them; the text box and Act stay live. The only "Waiting for Halvard Ness" is in the left column's Company list, a screen away from the choices, and the open party panel's header says "Vell Saumblau leads", which reads as "your move". *Fix:* a line above the choices ("Halvard Ness's turn — your choices open when he has gone") tied to them with `aria-describedby`, the same words in the party panel's header, and Act and the text box disabled with the same reason (or kept live with a note that typing queues for her turn, if that's the design). Impeccable: `clarify`. Party UI in `app.js`; for CCode with the party work (it may need Erik on whether a player can queue a typed action).

## Session 14 notes, written as I go (hourly run, 19:49 CST, v2.31.8 on main, sandbox)

No turns: Erik was playing Usnea Beard in the shared scene with Vell (saves at 19:36–19:55, Vell's own at 19:53–19:55 from the live session). Everything below is a local copy of main at 2.31.8 in headless Chrome, Vell's save from 19:11 seeded into it, no sync key (nothing was written anywhere), every outside host refused (only the art service was asked, 8 times). Nothing reached a save or a model.

### a. Work in progress first (THE LIST, section 2)

New since the list was last touched: CCODE-772 (2.31.6, "what carries you"), CCODE-773 (2.31.7, "nobody speaks for you") and 2.31.8 (U39). Rows added for each. Tested here:

| # | Where | What I did | What I got | Time | Read |
|---|---|---|---|---|---|
| 1 | Map → the "?" place spinward (the one that was 87 days in Session 12) | Opened its card | "Plan the journey (about 192 days)"; crow-flight still 60 days | <1 s | The card now carries the arc. |
| 2 | Card → **Plan the journey** | Pressed | Travel card: "about 192.1 days on foot… · with Quill · The Poles Pull makes every road about 2.2 times as long: the roads between poles are not roads any more". Two routes (192.1, 192.9), **Hire a horse for 14 crystal — 48 days**, **Buy a horse to keep, 20 crystal** | 2.6 s | CCode's prices hold (2 + ¼ × 48 = 14; 192 / 4 = 48). The cause of the long road is said, in the world's words. |
| 3 | Travel card | **Hire a horse** (Vell carries 0 crystal) | The plan switched to "about 48 days in the saddle · 24 rations · riding a hired horse"; nothing said about the purse | 2.1 s | U40. |
| 4 | Travel card | **Set out** on the horse | Refused: "You have not set out. Hire a horse for 14 crystal: 14 crystal is owed, and what you carry that the Echo Vale will take does not cover it. You could earn it, ask somebody to carry you, or go another way." Clock and place unchanged | 6 s | Honest, well written, and one step too late (U40). |
| 5 | Travel card | Chose 192.1 days on foot, **Set out** | "0 of 3 legs walked… a leg ahead into perilous country (The Sunken Choir), about 116.4 days. It is taken as a plan": three steps with odds (80/60/80), "Take the leg", "Go around — about 193 days", "End the journey here" | 24 s (the GM call for the leg read, refused in the sandbox) | The perilous-leg plan is good reading. |
| 6 | The leg | **Take the leg** | Arrived: Echo River Crossing, **Day 197**, dawn (from Day 5, dawn: 192 days, what the card said). Health 50 → 35, energy 121 → 60. All three legs ran on the one click | 2.3 s | **F118's clock half holds: the card's days are the clock's.** One click for 192 days and two more legs is a lot of life without a look; noted, not logged (the card said "each is looked over when you reach it" only of perilous legs). |

- **P41 / F113 on origin since 2.31.8 (19:46):** 5 of 5 `save:` commits changed a file; 2 `profile:` commits (19:51 Erik's, 19:53 Vell's) changed nothing. The profile skip (`engine/sync.js` ~564) remembers only what *this tab* last pushed, so the first profile push after every reload writes the same bytes again. Both empties fall right after the tabs reloaded onto 2.31.8, so that is the likely cause. Added to P41: compare with the remote's bytes once (saves already do). ◐.
- **PR #10** merges cleanly into main at 2.31.8. **PR #9** conflicts again on `docs/HOW_IT_WORKS.md` (the `app.js` line count). Neither is on main.
- U38 ("Halvard Ness (you)"), F124 (the join box holds still) and the 2.31.8 panel all need a shared scene; left for the live session (it is in one now).
- **F126 (P2), Quill isn't counted as a traveller, so the horse is priced and timed for Vell alone.** The card says "with Quill · riding a hired horse", 48 days, 14 crystal for one rider, and CCode's own rule is that a way is offered "only if it takes everybody going". Cause: `ridersOf` (`engine/pace.js` ~92) leaves out every companion ("the bird, the hound, the motes keeps up and is not counted"), but Quill is a person: "a disgraced Heights scholar… thin, ink-stained, perpetually cold" (`content/packs/valley/companions/quill.json`). On foot she walks beside Vell; on a horse she can't keep up. → **P43.** `/impeccable harden`.
- **U40 (P2), the horse buttons don't say whether she can pay, and they're split around Set out.** With 0 crystal, "Hire a horse for 14 crystal" switches the whole plan to the horse with no word about the purse; the refusal comes only at Set out. "Buy a horse to keep" sits *after* the gold Set out, so the two purchases straddle the main action (at 390 px: route, route, Hire, **Set out**, Buy, Stay). And the reason the road is 192 days (the Poles Pull line) is the seventh clause of one run-on line, nine lines deep at 390 px. *Fix (UI, for CCode; app.js travel card):* show what she carries on the buttons ("Hire a horse — 14 crystal; you carry 0") or mark them and say why; put Hire and Buy together above Set out; give the arc its own line. Done when, with 0 crystal, the card says so before any press, and at 390 px Set out is the last choice before Stay. `/impeccable clarify`, `/impeccable layout`.

### b. Vell's story (read, not played)

At 19:53–19:55 the live session played Vell beside Halvard and Erik's Usnea Beard. Not read further this run; it belongs to that session's notes.

### c. "Not yet touched": travel, and Set out on a planned road (sandbox)

Rows 4–6 above: the first Set out pressed, a perilous leg read and taken, and an arrival. Each leg's own telling wasn't seen (no model in the sandbox).

### d. Regression (sandbox and origin, 2.31.8)

- **F104** (`gen-object-object`) still open: 4 of Erik's saves (Cellaceron 14, Splarf 8, Silas Weir 3, Aeraqor 2) and `world/ledger/2026-08.json`, `world/canon/valley.json`, `world/people/valley.json`.
- **F94** (Learn buttons the gate would refuse) couldn't be seen: Vell is at 7 of 7, so the plain list shows no Learn buttons at all. Still open until a character with room is looked at.
- **F118** fixed in 2.31.6 (both halves, rows 1–6). **U39** fixed in 2.31.8 per the live session; not re-seen here (needs a party).

### e. Interface review (Impeccable lens): the travel card and its states

> ⚠ Degraded audit: headless Chrome on a sandboxed local copy, no live model, no party, no real screen reader. Checked: contrast, target size, font sizes, labels and sideways overflow on `.journey-card` at 1264, 768 and 390 px, by script and by eye. Not checked: the map's own markers, a leg's telling, keyboard order through the card.

0 texts under AA, 0 unlabeled controls, no sideways overflow at any width, two font sizes (13 and 14 px). The only controls under 24 px are the place and person names inside the sentence (20–22 px tall), which are inline links and exempt. What's wrong is order and emphasis, not measurement: U40.

## Session 13 notes, written as I go (hourly run, 18:49 CST, v2.31.2 → 2.31.4 on main, sandbox)

Why no turns: the live session played a shared scene on the terrace until 18:20 (Vell and Halvard), and both characters' tabs kept writing saves until 18:28 (Vell) and 18:40 (Halvard). Those last saves changed nothing (F113), but they mean the two tabs are still open, and a turn from my tab would race theirs. The live session is also shipping party fixes (2.31.3, 2.31.4 from `aevi/party-fold-20261212`), so party rows are theirs.

### a. Work in progress first (THE LIST, section 2)

Read from origin: the shared scene file (`world/scenes/harmonic_heights_terrace--2026-12-12T23-41-56-664Z.json`, 7 beats), both saves' scene turns, and Vell's update log (which says her tab was told of 2.31.2 at 18:17 and 2.31.3 at 18:18, before her last beat at 18:19).

| Row | Now | How I know |
|---|---|---|
| 2.31.2, F107: the GM writes no words or decisions for the other player | **◐ Held on the one beat played after it.** Vell's 18:19 beat (asking Quill what the vessel held, on 2.31.3): Halvard has no line and makes no choice ("Halvard has not said a word since the cut"). The GM still writes his body for him: "his hand has gone to the kerchief on his forearm without his noticing". The beats before 2.31.2 show the old fault: at 17:57 "You walk… with Halvard a step behind" (Vell's GM moved him), and at 17:45 in Halvard's telling "Vell takes the wax without a word… and does not argue". | Both saves' `activeScene.turns`; scene beat times; Vell's update log. One beat is thin; leave open for the next shared turns. |
| 2.31.2, F108: a seen-through lie is filed "(lie, seen through)"; a new "he says…" as a claim | **⬜ Still no test.** No truth craft was used after 2.31.2. Corvin's Verity beat (17:46) predates it and is kept as a plain fact by design. 0 facts in Vell's save start "(claim)" or "(lie". | grep of Vell's save at 18:19. |
| 2.31.2, U34: the side panel says whose turn it is with the banner | ⬜ Needs a screen; the live session's. | — |
| 2.31.3 / 2.31.4 (new rows): a party keeps your turn on reload; leaving leaves cleanly; Catch up shows the whole turn; the want leaves the box; the panel folds | ⬜ Added. The live session's own fixes (`aevi/party-fold-20261212`), checked best in a shared scene with both tabs. | `release_notes.json`. |
| F109, whose clock and which room | **Wider.** In the same beat, Vell's telling has Corvin sitting on his bench under "the brightening sky" and Halvard's has him standing "at the foot of the steps" in "the dusk" with lamplight. Two GMs, two stagings of one man: one more instance of the live session's F114 ("one shared scene, two stories", → P42, the shared table). | Both saves' 17:45–17:46 turns. |
| PR #9 (Session 12: F110, F111, F112) | **Not on main; now conflicts with main** (2.31.3 and 2.31.4 changed `app.js` and `docs/HOW_IT_WORKS.md`'s line count). Brought up to date in section 5 below. | `gh api …/pulls/9`: mergeable false, dirty. |

- **F113 (P2), every save is pushed even when nothing changed, so idle tabs write empty commits.** From 18:21 to 18:40 the two open tabs wrote 20 `save:` and `profile:` commits (about one every 15 s at 18:22) with **no file changed**; since noon on 12-12, 67 of 136 `save:` commits and 132 of 136 `profile:` commits changed nothing. Each one is a write against the API budget and a CI run on main (the "intermittent on main" reds were all on save commits). Cause: `saveCharacter` queues a push on every local save, and `pushCharacterGuarded` (`engine/sync.js` ~505) PUTs whatever it has, even though it has just read the remote copy; GitHub makes a commit for an unchanged file. **Sync module, so CCode's: P41.** `/impeccable optimize`.

### b. Vell's story (read, not played)

No turns (see the top of this section). Where she stands, from her save at 18:19: at the drainage cut below the Lower Terrace, the Kept Hunger stilled by her Unbearable Word, its rotted seal on the stone, and Quill's read of it ("made to keep one thing still… what it was holding is either gone or loose"). Halvard is beside her and silent. Corvin admitted under Verity that the bundle was opened once, and offered to name who. Her screen still holds an unanswered **Let it travel / Keep it local** (the Kept Hunger's stilling would reach another player's world). The three offered choices are good ones: read the fallen seal, ask Halvard, go back to Corvin for the name. As a player I'd go back to Corvin; the name is the thread the whole quest has been pulling. That turn is the live session's to take.

### c. First look: "This is done" and "Let it go", pressed (from "Not yet touched"), sandbox only

A local copy of main (v2.31.4) in headless Chrome at 1264 px, Vell's 18:19 save, GitHub reads answered from my clone, writes swallowed, other hosts refused. Developer tools show on localhost (🧪 Legs, 🔬 Machine, ⚙ Author); the family site doesn't show them. Nothing reached a save.

| # | Where | What I did | What I got | Time | Read |
|---|---|---|---|---|---|
| 1 | Play → 📜 Quest Log | Opened it | "Heard of here, and far off (2)", "Active (1)", "Resolved (1)", "Completed (2)" (the two "Journey to Harmonic Heights" of P36 still both there). | 1.3 s | Clear groups. |
| 2 | The Lawspeaker's Seal | Opened the quest | Its page: the opening line still says "A lawspeaker… is asking for a Verist to read his seal. Vell has heard of it and means to go." (she's there, and Halvard has said Corvin isn't a lawspeaker: P40). "The story so far" in seven lines. Ask the GM for guidance · **This is done** · **Let it go** · Back. | 1.1 s | The story-so-far list is the best thing on the page. The opening line has gone stale. |
| 3 | Let it go | Pressed, then **Keep it** | An in-page box: "Let go of "The Lawspeaker's Seal"? Nothing is lost: what happened stays in your log." Keep it / Let it go. Named by its words (`aria-labelledby`), focus on **Let it go**. | <1 s | Honest and calm. Focus on the yes is fine here, since nothing is lost. |
| 4 | This is done | Pressed, then **It is done** | "Mark "The Lawspeaker's Seal" done? Use this when the story has finished it and the log has not noticed." It is done / Not yet. Then back to the play screen with "The Lawspeaker's Seal is done (+25 xp)." Vell 577 → 602 xp; the Quest Log reads "4 done"; the quest's last line is "You called this done." | 2.0 s | It works, and it pays, but the question never says so (F117). |
| 5 | Heard of → Take it on (What the Water Remembers) | Pressed | It joins her quests as a structured quest with stages; its page offers "Mark this stage met", never "This is done" ("This isn't finished yet. Play it…"). | 1.5 s | Good: a big quest can't be called done by hand. |

- **F117 (P3), "This is done" pays 25 xp the question never mentions.** Quest Log → a GM-made active quest → This is done → It is done: +25 xp, said only afterwards. The player's own word pays the same as a finished thread, including on a quest still plainly open (the Seal's name is still unasked). *Fix (copy, on the branch):* the question says what it pays. **Needs Erik:** should a player's own "done" pay at all, or pay less than the story's own close? (`app.js` ~23898, `xpReward: 25`.) `/impeccable clarify`.

### a, continued: 2.31.5 (CCODE-771, 18:54) arrived during this run

CCode built Erik's ruling on F109: joining asks first and shows what time it costs; after that, the leader's clock and place. Its three asks are new rows on THE LIST (they need a shared scene, so the live session's). **Numbering:** the handoff calls a new finding "F113: a road takes far longer than its card says", but F113 was already the empty-save finding (above). The log gives CCode's road finding **F118**:

- **F118 (P1, needs Erik; was "F113" in `po/CCODE_20261212_one_time_one_place_771.md`), a road takes far longer than its card says.** The travel card and the Quest Log say 86.8 / 87 days to Millbrook; the clock moved 306. World arcs slow the roads, and the clock multiplies by that while the card and the log leave it out: ×1.6 for Vell (What Wakes Beneath), ×3.52 for Halvard. In a party it now moves everybody's clock. Session 12 saw the same card promise "about 87 days" from the Map. CCode's two questions for Erik: should the card say the longer time (or the clock keep the shorter), and should the arcs stand at one stage for everybody? `/impeccable clarify` (the card), the rest is rules.

### d. Regression (sandbox, main at 2.31.5, Vell's 18:19 save, 1264 px unless said)

Chosen from open findings a player can see that weren't re-checked in Sessions 10–12.

| Finding | Now | How I know |
|---|---|---|
| F67, a fact with its day twice | **Still open:** the Codex's Kept Hunger page reads "Day 5 [d5] The Kept Hunger broke off from Vell and Quill…". The save holds `"[d5] [d5] …"`; the render strips one prefix, not two. | Codex → The Kept Hunger. |
| U12, the Player's Guide opened on build notes | **Fixed (mostly):** it opens "Singularity — The Arcs of Exesa · a player's guide. What it is like to play…", with no status block or blank links. One builder line is left: "Every craft… is listed in SKILLS.md", a file a player can't open. | Library → A Player's Guide. |
| U25, "End this scene (1 beats)" | **Fixed in code:** `beat${n === 1 ? "" : "s"}` (app.js ~29286). Not on screen this run (the shared scene hides it). | Code. |
| F16, two clocks | **Still open:** the header reads "Day 5, dawn (mid-spring) · ⧗ 3984". 2.31.5 keeps "Day N" personal by design and says so to the GM; the ⧗ count still has no words on screen (its tooltip explains it). | Play screen. |
| P36 / F85, two "Journey to Harmonic Heights" | **Still open:** both under Completed, the second still showing its unwalked plan ("1 ration… set out when you are ready"). | Quest Log. |
| F112, the kind pill spans the page | **Still open on main** ("ACTIVE" runs the full width of the quest page); fixed on PR #9, which isn't merged. | Quest page, 1264 and 768 px. |
| F3, controls under 24 px | **Better again:** 39 of 99 on the play screen (S12: 46 of 96). The ✦ boosts (13×12), ⓘ (16×16) and the party fold ▼ (19×18) remain. | Script. |
| F2, sub-AA text | **0 player-facing** on the play screen, Quest Log and quest page. The only sub-AA text is developer-only (the DEV badge, "Test encounters (dev only)"), which the family site doesn't show. | Script. |

### e. Interface review (Impeccable lens): the play screen, the Quest Log, a quest page and its two question boxes, with the 2.31.4 party panel

⚠️ DEGRADED: single-context (scheduled run, no reviewer agent, and the Impeccable detector did not run. I applied its audit and critique playbooks by eye, plus an in-page script on a local copy of main at 2.31.5 with Vell's save loaded, measuring contrast, targets, fonts, labels and sideways overflow at 1264, 768 and 390 px.) Developer tools were on (localhost), so their items were left out of the counts. **Not checked:** a real screen reader, keyboard order, touch, performance, theming tokens, the party panel in a live shared scene (its catch-up and want flows are the live session's), and anything after a live turn.

| Screen | Width | Overflow | Controls < 24 px | Font sizes (smallest) | Sub-AA text (players) | Unlabeled |
|---|---|---|---|---|---|---|
| Play | 1264 / 768 / 390 | 0 / 0 / 0 | 39 of 99 / 39 of 101 / 39 of 98 | 10 (9.5 px) / 10 / 9 | 0 | the party want box |
| Quest Log | 1264 / 390 | 0 / 0 | 7 of 27 / 7 of 24 | 8 (10 px) | 0 | the party want box at 1264 |
| A quest page + its box | 1264 / 768 / 390 | 0 | 9 (the link chips, 22–23 px tall) | 8–9 (10 px) | 0 | the party want box at 1264/768 |

What works: the question boxes are in the game's own voice, named by their words, and sit well at 390 px; "The story so far" is the clearest page in the game for picking a thread back up; no sideways scroll anywhere.

- **F119 (P3), a quest you let go is counted as failed on the play screen.** Let it go promises "Nothing is lost", and the Quest Log files it under "Failed, or let go"; the play screen's button then reads "📜 Quest Log — 3 done · 1 failed". *Fix (copy, on the branch):* the button says "failed or let go", and leaves the count out when it is 0. `/impeccable clarify`.
- **F120 (P2), the open party panel covers the end of a page at 768 px, and its want box has no name.** At 768 the panel (fixed, 300×270, bottom right) sits over the last two "story so far" lines and the spoiler hint on a quest page, and the page has no room to scroll them clear. At 1264 it fits beside the column. Separately, `#pp-intent` ("Reaching for something else?") has only a placeholder, no label. *Fix:* give the page bottom padding the height of the open panel whenever the two overlap (or open it folded below ~1000 px); `aria-label` on the box. The panel is the live session's ground this evening (`aevi/party-fold-20261212`), so the layout half is theirs; the label is on my branch. `/impeccable adapt`, `/impeccable harden`.
- **F117 again, seen at 390:** the question fits and reads well, and still doesn't say it pays 25 xp.

## Session 12 notes, written as I go (hourly run, 17:48 CST, v2.31.1, sandbox)

### c. First looks: the Map's "Plan the journey" and "Look inside", pressed (from "Not yet touched"), sandbox only

A local copy of main (v2.31.1) in headless Chrome at 1264 px, Vell's save from 17:47 loaded into it, GitHub reads answered from my clone, every write swallowed, every other host refused. Nothing reached a save or a model.

| # | Where | What I did | What I got | Time | Read |
|---|---|---|---|---|---|
| 1 | Map → The Echo Vale | Opened the Map | The region map, "7 places in this region… Gold ring: you are here." | 2.5 s | Fine. |
| 2 | Region map | Clicked a "?" place east of Harmonic Heights | Card: "Somewhere you have not heard of · safe… No one has told you of this place. The roads reach it; what it is, you will learn by going." "Plan the journey (about 87 days)", "about 60 days (about 935 miles) as the crow flies", "⌂ Look inside". | <1 s | The card keeps the secret, and says the two distances apart (F105 holds). |
| 3 | The card | **Plan the journey** | Back on the play screen: "The journey to a place you have not heard of, spinward from here is in your quest log — about 87 days. Ready yourself, then set out." The travel card: 87.3 days on foot by way of The Sunken Choir, 44 rations short, 85 nights in the open, the worst leg named (perilous), and a second route around it (87.7 days, by Millbrook). "Set out…" and "Stay". | 2.1 s | **Good.** Every number a player needs before a long road, and it asks rather than walks (2.30.1 holds). |
| 4 | Card for where she stands (Lower Terrace) | Looked for Look inside | No Look inside on your own place; "Places within: The Warden Council's hall" instead. The hint above the map still says "Click a place, then 'Look inside'". | — | Small: the ⌂ on the play screen does it. Not logged. |
| 5 | The "?" card | **Look inside** | The location tier opens with the place's real name three times: the heading "Echo River Crossing", the crumb "⌂ Echo River Crossing", and "ECHO RIVER CROSSING" painted on the map, plus its sites (The Echo, The Bridgehead) and road exits to Archive Hollow, Millbrook and Greywater. (F110) | 2.5 s | The card said she will learn what it is by going; one more click tells her. |
| 6 | Inside view, side panel | Read it | "⌂ This building's own: Nothing authored. A place can carry its own wells and sinks inside its walls… and none of the 143 places does yet — the reader is built and waiting on content." The subtitle: "Authored ground — 6 named sites." (F111) The field panel's sentence says "lattice 0.57 · ordered nanite 0.05", its bars say 0.64 and 0.00, and the chips above say 68% and 18% (U3, wider). | — | Builder's notes on a player's screen. |

- **F110 (P2), "Look inside" names a place the card says you haven't heard of.** Region map → a "?" place → the card (rightly) says "Somewhere you have not heard of… what it is, you will learn by going", then its own **⌂ Look inside** opens the location tier with the real name in the heading, the crumb and on the map, and its sites and road exits. Cause: `renderMapLocation` and `mapTierBar` use `CONTENT.locations[id].name` with no `isPlaceKnown` check; the place card is the only one that checks. *Fix (small, on the branch):* the card offers Look inside only for a place you know of; the inside view itself stays as it is for known places. `/impeccable harden`.
- **F110 and F111 fixed on a branch, draft [PR #9](https://github.com/orkstrtdkaos/Singularity/pull/9)** (`aevi/playtest-20261212-s12`): the card and a cluster's chip offer Look inside only for a place she knows of, and the chip says "Somewhere you have not heard of" like the card; the no-route line says "it"; the F111 line is plain. Looked at at 1264 and 390 px. Smoke passes; how_it_works 4962 ok, 1 fail that main has too (CERTIFY: the docs' craft, place and companion counts are stale). *Left for CCode:* the chip's ground line still names the holder ("The Castellany of the Echo Bridge"), a strong hint at an unheard-of place.
- **F111 (P3), the inside view speaks builder.** "Nothing authored… none of the 143 places does yet — the reader is built and waiting on content." and "Authored ground — 6 named sites." *Fix (copy, on the branch):* "Nothing within its walls moves the ground here." `/impeccable clarify`. ("Authored ground" stays for now; it sits beside "Ground laid out…" and wants one decision about both. Noted under F111.)
- **U3, wider:** one inside view, three numbers for one field: the sentence (lattice 0.57), the bar (0.64) and the chip (68%).

### d. Regression (sandbox, local copy of main at 2.31.1 → 2.31.2, Vell's 17:47 save, 1264 px)

| Finding | Now | How I know |
|---|---|---|
| F3, controls under 24 px | **Still open, a little better:** 46 of 96 play-screen controls (S7: 50 of 101). Company's → / ✎ / ✕ / ＋ are still 21–23 × 17. | Script on the play screen. |
| F89, Plan's disabled "Run it" | **Still open:** disabled, no `title`, no `aria-describedby`. | Plan opened, button read. |
| F17, font sizes | **Still open:** 10 sizes on the play screen (9.5 to 24 px; was 11). | Script. |
| U9, duplicate update notice | **Fixed:** one notice ("The game was updated to v2.31.1 — 1 fixed. What's new"). | Play screen text. |
| U13, Boost (✦) unexplained | **Fixed (on hover):** each ✦ carries "Boost — nudge the GM to surface this craft in your options when it fits. Never forces it, never changes a roll." | Its title. |
| F2, the meta grey | **Nearly gone on the Codex list:** one sub-AA text left, "· also: Harmonic Heights", 3.78:1 at 11 px (S7: 52). | Script. |
| F108 | **Answered in 2.31.2** (CCODE-770, 18:06), for new turns only; Vell's two old Corvin lines stay plain facts by design. | CCode's note; needs a live truth-craft turn. |
| U3 | **Still open, wider** (section c). | Map inside view. |

### e. Interface review (Impeccable lens): the Map card, the inside view, the travel card, the Codex person page

> **Degraded review.** By eye and by an in-page script in headless Chrome on a local copy, not Impeccable's own scripts, and not in Erik's Chrome (live play was on). Not checked: a real screen reader, keyboard order on these screens, motion, the location tier at 390 px, and anything with art (the art host was refused in the sandbox, so pictures show as their alt text).

| Screen | Contrast below AA | Controls under 24 px | Smallest text · sizes | Unlabeled | Sideways at 390 |
|---|---|---|---|---|---|
| Play screen (with the travel card) | 0 | 46 of 96 (F3) | 9.5 px · 10 sizes (F17) | 0 | 0 |
| Map, region | 0 | 1 (the version chip) | 11 px · 7 | 0 | 0 |
| Map, inside view | 0 | — | — | 0 | 0 at 1264 |
| Codex list | 1 (F2) | 62 of 128 (inline name links, 18–20 px) | 10.6 px · 8 | 0 | 0 |
| Codex, Corvin's page | 0 | 1 | 10 px · 10 | 0 | 0 |

- **F112 (P3), the kind pill spans the page.** On a Codex topic page ("PERSON ◈") and a quest page ("RESOLVED · PERSONAL") the pill's outline ran the full width, 1068 px, around 10 px words. Cause: `.codex-kind` is a span in lists and a div on those pages. *Fixed on PR #9:* `display: inline-block` (74 × 20 and 146 × 18 now), looked at at 1264 and 390 px. `/impeccable polish`.
- **What works:** the travel card is the best decision screen in the game: days, rations short, nights out, the worst leg, and a second route, before anything is spent. The unknown-place card's voice ("what it is, you will learn by going") is right; F110 only made its door honest.

## Session 11 — 2026-12-12, 16:49 to 17:08 CST · v2.30.2 plus PRs #4–#7 (main at 4d70b17) · review and regression from a local copy (1264, 768 and 390 px)

No turns. Erik's Splarf saved at 16:43, six minutes before this run, so I took no turns, changed no saves and stayed out of Erik's Chrome. I loaded **a copy of Vell's save from origin (as of 15:25) into a local copy of main** in headless Chrome, `?dev=0`. GitHub reads were answered from my clone of origin; every write was swallowed inside the sandbox and every other outside request refused (the page asked for `/api/me` and nothing else). Nothing I pressed reached a save, a model or the family. The page still says v2.30.2: PRs #4–#7 were merged at 16:38 without a version bump.

### a. Work in progress first (THE LIST, section 2, and the test plan's item 6)

| What | Status now | How I know |
|---|---|---|
| **PR #4 on main** (test plan item 6): the wheel's peoples count (F84) | ✅ The Verists **11/13**, The Cogitants 1/15, The Umbrals 26 (S9: 0 for every people). The antipode peoples no longer show a "could take now" count ("The Veilwrights 16"). | Wheel, local copy of main. |
| PR #4: "What you did" on a story resolved by hand (F86) | ✅ The Cut Page now reads "Copy the page into a new notebook and keep both…" and "Vell Saumblau keeps two notebooks now…". | Quest Log → The Cut Page. 0.46 s. |
| PR #4: Plan's error wording (F88) | ✅ With the network refused, Assess says "Couldn't reach the GM to read the plan. Check your connection, then try again." 0.35 s. | Plan, goal and one step filled. |
| PR #4: a quest's date (F100) | ✅ "From a rumor from the Heights · started on 12/12/2026" (no "day" before a calendar date). The stored journey line still says "after 1 days" (lines already written stay, by design). | Quest page. |
| PR #4: the same 61 days, two labels (F102) | ✅ Quest Log: "about 61 days from here as the crow flies; the road may be longer." | Quest Log. |
| PR #4: the meet-up door (F103) | ✅ "meet Halvard: start or join a shared scene", **245×24**. | Play screen, measured. |
| **PR #7 on main:** the Company panel | ✅ Looked at, 1264 px: OTHER PLAYERS lists **Halvard Ness · here**, **Silas Weir · Millbrook · 61 d →**, **Splarf · The Thinning · 170 d →**, one row each; Vell is not listed on her own panel; the long sentence is the row's hover text. The → buttons are **23×17** (under 24 px, F3). | Company panel, screenshot and script. |
| 2.30.2 "The meet-up buttons and 'near' wording, live" | ◐ Seen on main's code in a local copy, not live; "Yes" not pressed (it would start a shared scene). | Above. |
| PR #5, the opening globe's traveller lights | ⬜ Not checked: they light only after the travellers' index loads, which on a fresh profile comes after the opening film, and that needs a new character. | — |
| **P29 / F60 (a screen reader never hears the story)** | ✅ **in code since 2.29.0 (CCODE-751)**, still listed as open on THE LIST: `#said` (`role="status"`, `aria-live="polite"`) sits outside `#app` and holds the newest telling (1,161 characters on Vell's screen). No real screen reader run. | DOM, play screen; `app.js` `sayAloud`. |
| **P30 / F63 (landmarks)** | ✅ One `<main>`, one `<nav>`; 0 unlabeled controls on the play screen, Quest Log, wheel and Plan. | Script. |
| Every row needing a model (catch-up card, P2, an ending's receipt, the road card, F34) or two players | ⬜ Left: no model in the sandbox, and another player was saving. "Two players in one town" stays with the live session. | — |

### b. Vell's story (read, not played)

| Where | What I saw | Read |
|---|---|---|
| Play screen, as saved at 15:25 | The same beat as Sessions 9 and 10: Day 5, dawn, the Kept Hunger let her go, Corvin Aldertide on the lawspeaker's bench. Halvard's line now says "last seen about the place, **2 hours ago**" and its door names him. Roster → play screen: **0.12 s**. | Nothing has moved in her story for two hours of clock time, and the stand-in question (F101 → P40) still waits on Erik. Halvard is "here" and the scene still doesn't know it. |

### c. First looks: rest (a Breather) and the Map in use (from "Not yet touched"), sandbox only

| # | Where | What I did | What I got | Time | Read |
|---|---|---|---|---|---|
| 1 | Map & Rest → Breather | Pressed it, in the sandbox | Energy 137 → **149 / 149**, and the aside "You take an hour off your feet. (+12 energy, **+1 health**)". Health was already 50 / 50. The clock still reads "Day 5, dawn". The Breather also tried to write `world/regions/valley.json` and `world/seats/valley.json` (both swallowed here). | 1.6 s | Quick and clear. The +1 health didn't happen (**U33**). A screen reader hears nothing: `sayAloud` takes only tellings, so the aside isn't announced (noted under P29). |
| 2 | 🗺 Open Map | Opened it | The region map, "The Echo Vale · 7 places… Gold ring: you are here." Its field list reads "Precursor lattice 60% · ordered nanite **36%** · the veil **0%** · meaning **2%**", while the play screen's chips say "Nanite ordered thin **68%**", "Veil workable **74%**", "Metaphysical workable **76%**". | 2.6 s | Two different measures (share of the region strong enough to work vs. strength here) in the same "%" dress, side by side in one session: U3, wider. |
| 3 | Map → 🌍 World | Pressed it | World Map, "56 regions · 28 waygates", FIND A PLACE at the bottom. | **5.2 s** | The slowest screen I opened this run. |
| 4 | FIND A PLACE → "Millbrook" → Show me | Typed and pressed | The globe flies there, "Millbrook is in the middle of the map.", and its card opens: "known of, not yet been · safe", **"Plan the journey (about 86 days)"**, and right under it **"about 61 days (about 947 miles) on foot — a waygate is the difference between a journey and a life."** | 3.6 s | The search works and the card is good. But one trip has two lengths on one card, and the 61 is the straight line called "on foot" (**F105**, the Map's twin of F102). |
| 5 | FIND A PLACE → "Nowhere-at-all" | Typed and pressed | "You have not heard of a place by that name." | <1 s | Right, and in the game's voice. The field has a suggestion list of the places she knows. |

### d. Regression (main at 4d70b17; open findings a player can see, chosen from those not re-checked in Sessions 8–10)

| Finding | Now | How I know |
|---|---|---|
| F64 / P31 the Codex opens mid-page | **Fixed.** From a play screen scrolled to 1,640 px, "59 topics discovered — open Codex" lands at **0**. 0.87 s. P31 can close. | Script. |
| F65 / P32 Marr "also: The Missing Page" | **Fixed:** Marr shows no "also:". The only alias left is the terrace's "also: Harmonic Heights", which is true (2.30.2's fold). | Codex. |
| F66 / P32 a place shown as a slug | **Fixed:** "the-unblinking-stone" appears nowhere in the Codex. | Codex text. |
| F67 "[d2]" before every fact | **Fixed in the render** ("Day 2 …"), with one leftover: The Kept Hunger's fact reads **"Day 5 [d5] The Kept Hunger broke off…"**, because the save stores it as `"[d5] [d5] The Kept Hunger…"` (prefixed twice by the writer). Added to P32. | Codex; `codex.topics["the-kept-hunger"]` in Vell's save. |
| F78 "What's at stake" 3.49:1 | **Fixed:** the label is now `rgb(150,146,131)` at 11 px, and the page measures 0 texts below AA. | The Cut Page, script. |
| F89 Plan's disabled Run says nothing | **Better:** a line under the buttons says "Give the plan a goal and at least one step." Run itself still has no `title` or `aria-describedby`, so a screen reader hears only "Run it, dimmed". | Plan. |
| F5 Delete beside Play | **Still open:** 🗑 (27×23, named "Delete Vell Saumblau") sits **8 px** right of Play (61×33). | Roster, script. |
| U4 Boost ✦ explains nothing | **Fixed:** the ✦ button's title is "Boost — nudge the GM to surface this craft in your options when it fits. Never forces it, never changes a roll." (Tap-to-explain reads it on a phone.) "+3 to place" not seen: Vell has no attribute points. | Play screen. |
| U5 the craft count contradicts itself | **Fixed:** "7 of 7 learned crafts, and 5 more that take no room — at capacity; points bank until your next level". | Abilities. |
| U26 unspent points are easy to miss | **Better:** the Abilities header carries an amber "2 skill pt" pill on the play screen. Nothing on the character chip or after a level-up yet. | Play screen. |
| F16 two clocks in one line | **Not seen:** no "world-day" on Vell's play screen today. Left open until a "since world-day" line shows up somewhere. | Play screen text. |
| F104 "[Object Object]" in old saves | **Still open:** `gen-object-object` is in 4 of Erik's saves (`player-s9z9u1`), `world/canon`, `world/people` and the August ledger. | `grep` on origin. |
| F85 / P36 two "Journey to Harmonic Heights" | **Still open:** Completed lists both; the second still shows its unwalked plan. | Quest Log. |

### e. Interface review: the play screen, the Company panel (PR #7), the Quest Log, the World Map and its place card (Impeccable lens)

⚠️ DEGRADED: single-context (scheduled run, no reviewer agent, and the Impeccable detector did not run. I applied its audit and critique playbooks by eye, plus an in-page script on a local copy of main with Vell's save loaded and developer mode off, measuring contrast, targets, fonts, labels and sideways overflow at 1264, 768 and 390 px.) **Not checked:** a real screen reader, touch gestures (the sheet's drag handle), performance beyond click-to-screen times, theming tokens, the globe's canvas itself, anything after a live turn, and the meet-up's "Yes".

**Mode:** Operate (play, Company, Map); Read (Quest Log, the place card).

| Screen | Contrast below AA | Targets under 24 px | Unlabeled | Font sizes | Overflow at 390 / 768 |
|---|---|---|---|---|---|
| Play (Vell) | 0 | **50 of 101** at 1264; 51 of 103 at 768; 50 of 103 at 390 (S10: 50) | 0 | 10 (9.5–24); 9 at 390 | none / none |
| Company panel (PR #7) | 0 | the → / ✎ / ✕ / ＋ actions are **21–23 × 17**; rows 23–24 px | 0 | — | none; rows 328 px wide at 390, nothing cut |
| Quest Log | 0 | 6 of 18 (place and people chips 20 px tall) | 0 | 7 (12–22) | none / none |
| World Map, Millbrook found | 0 | 12 of 33 (the arc chips 23 px, the version chip) | 0 | 9–10 | none / none |

**Cognitive load, the Company panel (PR #7):** passes all 8 now. Three other players in three rows, distance as a badge, one action each; the long sentence lives in the hover text. At 390 px it reads as cleanly as at 1264. This was the screen Erik called "visually horrible" at 16:08, and it no longer is.

**What works:** the Map's place search is fast to find, answers a miss in the game's voice, and lands the card on the place. The Codex opens at its top. Nothing on these four screens is below AA contrast.

- **F105 [P3] The Map card gives one trip two lengths.** "Plan the journey (about 86 days)" over "about 61 days (about 947 miles) **on foot**" (`app.js` ~19916, `walkingDays`, a straight line). **Fixed on the branch, draft PR #8:** "as the crow flies", the Quest Log's words. (`/impeccable clarify`)
- **F106 [P2] On a phone the place card is cut off by the map.** At 390 px the card opens as a bottom sheet (`place-card sheet`, 124 px tall) that ends at the canvas's bottom edge, and the layer chips sit right under it: only the name, the blurb and the top half of "Plan the journey" show. The distance line, "Look inside" and "Show on region map" are below the sheet's fold, reached only by scrolling inside it or dragging its handle, with no cue. *Fix:* on narrow screens let the sheet rise to fit its content (or open it below the canvas), so the main button and "Look inside" are on screen. Layout, so for CCode, not changed in PR #8. (`/impeccable adapt`)
- **U33 [P3] A Breather claims health it didn't give.** "(+12 energy, +1 health)" at 50 / 50 health (`app.js` ~15300 reports the offer, not the change). **Fixed on the branch, draft PR #8:** it names only what changed, or "(you were already rested)". (`/impeccable clarify`)
- **F3, wider:** the Company panel's new → / ✎ / ✕ / ＋ actions are 17 px tall, so the play screen holds at 50 small targets. One `min-height: 24px` on `.company-action` would take six off. Left for CCode with the rest of F3.
- **U3, wider:** the region map's field list ("ordered nanite 36% · the veil 0% · meaning 2%", the share of the region strong enough to work) sits a click away from the play screen's chips ("Nanite ordered thin 68%", "Veil workable 74%", "Metaphysical workable 76%", the strength here). Two measures, one "%" look.
- **World Map took 5.2 s to open** from the region map, and "Show me" 3.6 s to land. The slowest steps this run; not yet a finding, timed for next time.

### Fixed this session (PR #8, `aevi/playtest-20261212-s11`, looked at at 1264 and 390 px; CI green; **merged to main 17:15**)
- F105, the Map card's "on foot" → "as the crow flies".
- U33, the Breather's aside reports what changed.

### Left behind by this session
- No characters made, no saves changed. The Breathers were pressed only in the sandbox; nothing reached origin.

## Session 10 — 2026-12-12, 15:49 to 16:03 CST · v2.30.2 on main · review and regression from a local copy (1264, 768 and 390 px)

No turns. Live play saved Vell at 15:46, three minutes before this run, so I took no turns, changed no saves and stayed out of Erik's Chrome. As in Sessions 7–9 I loaded **a copy of Vell's save from origin (as of 15:46) into a local copy of 2.30.2** in my own workspace, `?dev=0`. This time the copy could also **read** shared files (the travelers list, parties) from my clone of origin, so the 2.30.2 "who's near" lines show; every write and every other request was refused (none was attempted). Nothing I pressed reached a save, a model or the family.

### a. Vell's story (read, not played)

| Where | What I saw | Read |
|---|---|---|
| Play screen, as saved at 15:46 | The same beat as Session 9: Day 5, dawn, the Kept Hunger let her go, Corvin Aldertide waits on the lawspeaker's bench. The choices are the same four; Plain Seeing now reads "roughly **90** in a hundred" (S9: ~100). **New at the top: "✦ Halvard Ness is in Harmonic Heights — Lower Terrace — last seen about the place, 45 minutes ago · meet them: start or join a shared scene."** The header reads "Harmonic Heights — Lower Terrace" (2.30.2 folded her minted copy into the real terrace, F83). Roster → play screen: **0.43 s**. | **For the first time the two characters stand in one place.** And the story hasn't caught up: the man on the bench, "a lawspeaker asking for a Verist to read his seal", is still the stand-in Corvin, while the real lawspeaker is a few yards off in the same scene (**F101**). Who's here lists Hessa and Corvin, not Halvard. |

### b. First looks: the party and meet-up (2.30.2), and the Quest Log's "This is done / Let it go" (from "Not yet touched")

| # | Where | What I did | What I got | Time | Read |
|---|---|---|---|---|---|
| 1 | Play → Company → Party | Read it | "PARTY · Find or start a party here", then **"OTHER PLAYERS' CHARACTERS: Halvard Ness · Harmonic Heights — Lower Terrace · here"** and "Silas Weir · Millbrook · about 61 days away, as the crow flies · **plan the way**". | — | The right list in the right place. "as the crow flies" is honest (the road is longer), though the Quest Log says the same Millbrook is "about 61 days **on foot**" (F102). |
| 2 | Party → "Find or start a party here" | Pressed it | The game's own box: "No party found here. Start a shared scene others can join? No / Yes". I answered No. | 0.75 s | Clear, and the box now has a name (`aria-labelledby`), see F80 below. |
| 3 | Top line → "meet them: start or join a shared scene" | Pressed it | **The same box**, word for word. Escape closes it. | 0.87 s | Two buttons, two names, one action (F103). When the friend is *here*, "meet them" could say whom: "Halvard is here. Start a shared scene he can join?" |
| 4 | 📜 Quest Log | Opened it | "HEARD OF HERE, AND FAR OFF (2)": What the Water Remembers ("It begins at Millbrook, about 61 days on foot from here") and The Choir That Means Nothing (47 days), each with "Take it on". Then ACTIVE (1) The Lawspeaker's Seal; RESOLVED (1) The Cut Page · Copy; COMPLETED (2), **two "Journey to Harmonic Heights"**. | 0.87 s | F72 is fixed: far-off quests say how far. The second completed journey still reads as an unwalked plan (F85, below). |
| 5 | Quest Log → The Lawspeaker's Seal | Opened it | Premise, "From a rumor from the Heights · **started day 12/12/2026**", five "story so far" lines, "Ask the GM for guidance", **"This is done", "Let it go"**, Back. | 0.7 s | U23 is fixed: a GM-made quest can now be closed. I didn't press either (the live session decides). "started day 12/12/2026" mixes a calendar date with the game's "Day 5" (F100). The premise is Halvard's errand, word for word (F101). |

### c. Regression (2.30.2; open findings a player can see, chosen from those not re-checked in Sessions 7–9)

| Finding | Now (2.30.2) | How I know |
|---|---|---|
| F80 / P34 question boxes without a name | **Fixed.** "+ New player" opens a box labelled "Who is playing?" (`aria-labelledby="gb-title"`); the party box is labelled by its question (`gb-words`). P34 can close. | Script, roster and play screen. |
| F6 / U18 two buttons called Act | **Fixed (2.29.0):** the row reads "Act / Ask GM / Do it / ⚙ Plan". | Play screen text. |
| F68 Play-style speaks engine | **Fixed.** Plain lines: "+5 when you act on a plan, prepare or scout first", "−2 when you act on a plan…" (Stalwart), and Sage says "It grows out of Scholar, and both count." The key line under the chips explains the rings. | The six chips' texts. |
| U19 a six-line empty purse | **Fixed:** "Purse · empty · NOTHING ON YOU", with "The 5 kinds of money" folded below. | Character sheet. |
| F61 the sheet's unlabeled select | **Fixed:** 0 unlabeled controls on the sheet. | Script. |
| U24 no place search on the World Map | **Fixed (2.30.1):** "FIND A PLACE" with a labelled field ("a place you have heard of") and "Show me". | World Map. |
| F3 on the Map | **Fixed on the Map:** the field and layer toggles now pass; only the version chip (38×21) is under 24 px. The sheet still has 19 (ⓘ 16×16, the place and people chips 22–23 px tall). | Script. |
| F72 "Available here" 86 days away | **Fixed:** "HEARD OF HERE, AND FAR OFF (2)", each with "It begins at Millbrook, about 61 days on foot from here." | Quest Log. |
| U23 an improvised quest can't be closed | **Fixed:** The Lawspeaker's Seal (GM-made) has "This is done", "Let it go" and "Ask the GM for guidance". Not pressed. | Quest page. |
| F76 a traveler told about herself | **Fixed (2.30.1):** the top line names Halvard, not Vell. | Play screen. |
| F73 two seasons at once | **Answered by design:** the clock's tooltip now says "The season is this part of the world's: far north or south of here, the year has others." Vell's header reads "(mid-spring)" at the Heights. The standing telling still says "only early-rains cold", written before she moved. | Header tooltip. |
| U22 the bond card shows authoring notes | **Fixed in code:** the stage card renders `stageTextForPlayer(st)` (`app.js` 11447, 12128). Not seen on screen: no stage turned this run. | Code. |
| F7 / P28 asterisks in the Library | **Fixed:** `power_systems.md` and `EXESA.md` have 0 paragraphs with unpaired `**`; the smoke ceiling is 0 everywhere (CCODE-751). P28 can close. | File count and `tests/smoke.mjs` 26378. |
| U12 the Player's Guide opens on build notes | **Better:** it opens "What it is like to play…", no STATUS block. Still shows two repo pointers a player can't follow: "Every craft… is listed in SKILLS.md" (line 14; SKILLS.md is itself stale, P14) and "Field names, JSON shapes, engine internals — FIELD_REFERENCE.md" (line 690). **U13:** "why?" is covered now (line 231); Boost (✦) still isn't. | Library, `docs/PLAYERS_GUIDE.md`. |
| U3 one place, three numbers | **Still open:** the chip says "Precursor thin 62%", its explainer "stands at 46% here", and the Map "Precursor lattice 60%". | Play screen, Map. |
| F85 / P36 a journey to where she stands | **Half fixed by the 2.30.2 fold:** nothing is active now, but Completed lists **two** "Journey to Harmonic Heights", and the second still reads as an unwalked plan: "about 1 day on foot · 1 ration… you carry 0 (1 short)… · alone. Ready yourself… and set out when you are ready." The first says "after **1 days** on the road" (F100). P36 stays open for the duplicate id. | Quest Log. |
| F82 the invented stand-in | **The code is in (2.30.2: the GM is told who is near), but Vell's story still has Corvin** on the bench, holding the seal and the errand that are Halvard's, with Halvard listed "here" in the same place. → **F101**. | Play screen, party panel, quest page. |

### d. Interface review: the play screen with the 2.30.2 meet-up, the party panel, the Quest Log, a GM-made quest page, the sheet and the Map (Impeccable lens)

⚠️ DEGRADED: single-context (scheduled run, no reviewer agent, and the Impeccable detector did not run. I applied its audit and critique playbooks by eye, plus an in-page script on a local copy of 2.30.2 with Vell's save loaded and developer mode off, measuring contrast, targets, fonts, labels and sideways overflow at 1264, 768 and 390 px.) **Not checked:** a real screen reader, touch gestures, performance, theming tokens, the World Map's canvas, anything after a live turn, and the meet-up's "Yes" (it would start a shared scene).

**Mode:** Operate (play, party, Quest Log, Map); Read (the quest page).

| Screen | Contrast below AA | Targets under 24 px | Unlabeled | Font sizes | Overflow at 390 / 768 |
|---|---|---|---|---|---|
| Play (Vell) | 0 | **50 of 102** at 1264 (S9: 45 of 84); 51 of 104 at 768; 50 of 104 at 390. New ones: "meet them…" **225×15**, "plan the way" **76×15** | 0 | 10 (9.5–24) | none / none |
| Quest Log | 0 | 6 of 20 (place and people chips 20 px tall) | 0 | 7 (12–22) | none / none |
| Quest page (The Lawspeaker's Seal) | 0 | 6 of 17 (chips 22–23 px) | 0 | 8 (10–22) | none |
| Character sheet | 0 | 19 of 55 (ⓘ 16×16; "The 5 kinds of money" 19 px tall) | 0 | 9 | none |
| Map | 0 | **1 of 25**, the version chip | 0 | 7 (11–22) | none |

**Cognitive load, the party panel:** passes all 8: two named people, each with where and how far, one action each. **The meet-up line** passes too, but it says one thing twice: "Halvard Ness is in Harmonic Heights — Lower Terrace", the place in the header just below it. When the friend is in the same place, "Halvard Ness is here" is the whole news. At 390 px the line and the first-visit update banner push the story to **797 px** (S8: 582); the banner is once per update, the line stays while he's here.

**What works:** the 2.30.2 meet-up is findable from two places, honest about distance ("as the crow flies"), and opens the game's own box with a name. The Quest Log's "Heard of here, and far off" fixes the 86-day "available here" for good. The sheet and Play-style read in plain words now.

- **F100 [P3] A quest's date and a journey's day count.** The Lawspeaker's Seal: "started **day 12/12/2026**" (a calendar date behind "day", `app.js` ~23831, every GM-made quest). A finished journey: "after **1 days** on the road" (`app.js` 15084). **Fixed on the branch, PR #4** ("started Day N" or "started on <date>"; singular for 1, new journeys only). (`/impeccable clarify`)
- **F101 [P2] The stand-in outlives the fix.** 2.30.2 tells the GM who is near, but Vell's scene and quest were written before it: Corvin Aldertide, "a lawspeaker… asking for a Verist to read his seal", sits on the bench with Halvard's errand while Halvard is listed "· here" in the party panel and the top line. Who's here lists Hessa and Corvin, not Halvard. Two characters wrote two halves of one meeting and each got a stranger (F82). What to do with a stand-in already in a save is a story call → **P40, needs Erik**. (`/impeccable harden`, for the engine side)
- **F102 [P3] The same 61 days, two labels.** Party panel: Millbrook "about 61 days away, **as the crow flies**". Quest Log: "about 61 days **on foot** from here". Both are `walkingDays`, a straight line. **Fixed on the branch, PR #4:** the Quest Log says "from here as the crow flies; the road may be longer." (`/impeccable clarify`)
- **F103 [P2] The meet-up's doors are 15 px tall, and two of them do one thing.** "meet them: start or join a shared scene" (225×15) and "plan the way" (76×15) are link text under the 24 px minimum, on the feature that matters most when two players share a town. "Find or start a party here" opens the same box with other words. **Fixed on the branch, PR #4:** both doors 24 px, and with one friend here the button names them ("meet Halvard: start or join a shared scene"). Left for Erik: one name for the one action, and "is here" instead of repeating the place. (`/impeccable adapt`, `/impeccable clarify`)
- **F3 / F17, wider:** the play screen's small targets rose to 50 with the party panel and the meet-up line; 10 font sizes.

## Session 9 — 2026-12-12, 14:49 to 15:04 CST · v2.30.0 on main · review and regression from a local copy (1264, 768 and 390 px)

No turns. Live play saved Vell at 14:33 and Halvard at 14:47, two minutes before this run, so I took no turns, changed no saves and stayed out of Erik's Chrome. As in Sessions 7 and 8, I loaded **a copy of Vell's save from origin (as of 14:33) into a local copy of 2.30.0** in my own workspace, with `?dev=0` and every request that isn't to the local copy blocked (the page asked only for the art service, and was refused). Nothing I pressed there reached a save, a model or the family.

### a. Vell's story (read, not played)

| Where | What I saw | Read |
|---|---|---|
| Play screen, as saved at 14:33 | Day 5, dawn, at Harmonic Heights. Vell backed away from the Kept Hunger at the drainage cut; it let her go ("Quill… whispers that it let you go, and that it has no business letting anyone go"). Corvin Aldertide waits on the lawspeaker's bench "the way a man watches the first honest face in a long wait." Four choices: go to Corvin, ask Quill about the Ashwarden vessel, read the Hunger with **Plain Seeing (3 energy, ~100 in a hundred)**, or warn the terrace hands (~40). Quests: "The Lawspeaker's Seal" and **"Journey to Harmonic Heights — about 1 day on foot… 1 ration short"**. | The telling is good: the monster's mercy is the uncanny part, and Quill says so. **But a journey to the place she is standing in is still open** in the Quests panel (F85 below), and Corvin is still the stand-in for Halvard (F82). Load from the roster to the full play screen: **1.7 s**. |

### b. First looks: the wheel in play, and Plan (from "Not yet touched")

| # | Where | What I did | What I got | Time | Read |
|---|---|---|---|---|---|
| 1 | Play → Abilities → "Open the wheel" | Opened it | "The Skill Wheel", 8 function filters plus "Attainable", "…or by exact function", zoom +/−/⤢, the wheel (24 poles, Folk at the centre, a Precursor ring) and **"THE PEOPLES 24 · BY AXIS"** beside it. Lands at the top. | 1.6 s | Beautiful, and dense: 428 craft nodes at once. As a player I want to find "what can I take with my 5 points", and the Attainable filter is the way, but nothing points me to it first. |
| 2 | The peoples list beside the wheel | Read it; tapped The Verists | **Every people reads 0.** The Verists' tooltip: "The Verists — 0 crafts, none you can take right now", while Vell owns nine crafts and has 5 points. Tapping holds the people on the wheel (that part works). | instant | **F84 (P2), a bug.** The list counts from fields the wheel's nodes don't have. Fixed on a branch (see below). |
| 3 | The wheel by keyboard | Tabbed through the page (60 stops) | Filters, zoom, the 24 peoples, Back and List view all take focus. **No craft node does** (0 of 428 are focusable). | — | The List view is the keyboard path, so this passes WCAG as an equivalent, but nothing tells a keyboard player that. Small: a line "Using a keyboard? List view has every craft." |
| 4 | Play → ⚙ Plan | Opened it, pressed Assess empty, then wrote a goal and two steps and pressed Assess | "Plan a Gambit": goal, steps with fallbacks, + step, ▲ ▼ remove, Fill from our conversation, Assess, GM look at this, Run it, Start over. Empty: "Give the plan a goal and at least one step." Filled: **"Couldn't read the plan (Failed to fetch) — try again."** (the copy has no model). **Run it stays disabled** until a plan is assessed. | 1.2 s to open | Clear and well gated. Two small things: the error passes the browser's own words ("Failed to fetch") to the player, and the disabled Run gives no reason. The goal's example ("get the falsified purity logs out…") is someone else's story; Vell's own quest would be a kinder example. Assessing and running are owed on a live run. |

| 5 | Abilities → Level Up | Opened it | "⬆ Level Up", 5 points, "✨ Suggested for you — reasoned from how you actually play": Known Price, Force the Move, Quiet the Room, Echo Memory, each with a reason and "Learn (n pts)". | 1.5 s | The reasons are good advice. But they speak engine: "**silver_tongue and stalwart** aptitudes", "a **strategist/long_game** character", "cerebral fingerprint". And the closing note says "Four of your owned crafts (Unbearable Word, True Ground, Established Fact, Direct Path) **sit at zero use**", while the sheet shows each practiced 1–2 times. The read is cached once per level by design, so its claims go stale (**F90**, P3 → **P38**). 410 controls on one screen. |
| 6 | Play → ▶ Read aloud | Pressed it | The button turns to "⏸ Stop". No request left the page. | instant | It works as a toggle. Whether a voice is heard can't be checked in a headless copy; owed on a live run with sound. |

### c. Regression (2.30.0; open findings a player can see, mostly ones not re-checked in Sessions 6–8)

| Finding | Now (2.30.0) | How I know |
|---|---|---|
| U2 tap a place chip | **Fixed (2.30.0).** Tapping "⛰ Precursor thin 62%" opens "Precursor lattice — thin here: a craft drawing on it runs at 62% of its strength… it stands at 46% here… Powers The Blazeborn, The Hourkeepers…" with "Got it". PR #2 can close. | Local copy, play screen. |
| U3 one place, three numbers | **Still open.** Same spot: the chip says 62%, its explainer says 46%, and the Map says "Precursor lattice 56%". | Play screen and Map. |
| U20 / U21 the map's words | **Fixed (2.30.0).** "Precursor lattice" on the toggles, and the legend now explains "+2 more" ("two more places stand too close together to name"). | Map text. |
| F14 the map's Back over the title | **Fixed.** Back sits at y 8, the region title at y 163. | Measured. |
| F71 the clock | **Fixed, as far as one save shows.** "Day 5, dawn (early-rains)" over a dawn telling. | Header. |
| F5 Delete beside Play | **Better, still close.** The roster's 🗑 now has a name ("Delete Vell Saumblau from this device") but sits 8 px right of Play and is 27×23, a pixel under 24. | Measured, roster at 1264. |
| F78 (S8) "What's at stake" | **Still open:** 3.49:1 at 11 px on the own-story page. | Contrast script. |
| F79 (S8) routes shown twice | **Can't recur for Vell:** her story is resolved. The resolved page shows the outcome banner, the three stages ✓ and the routes once. | Local copy. |
| F80 / P34 (S8) question boxes without a name | **Still open.** "+ New player" opens a `<dialog>` with no `aria-labelledby`, `aria-label` or role name. | Script. |
| F3 small targets | **Still open:** 45 of 84 controls under 24 px on the play screen (✦ 18×18 attribute +, ⓘ 16×16, the two "While you were away" chips 22 px tall); the Map's 11 toggles are 22–23 px. | Script. |
| F17 font sizes | **Still open:** 10 on the play screen (9.5–24 px); **12 on the wheel (8.5–22 px)**. | Script. |
| F16 two clocks / F76 a traveler told about herself | **Not seen:** no travelers line shows at Vell's place now, because she stands in the minted "Harmonic Heights" (F83), where no one else is. | Play screen. |
| New: **F85 (P2)** | **A journey to where she stands.** Vell's Quest Log shows "Journey to Harmonic Heights" twice: **Completed** ("arrived at Harmonic Heights after 1 days on the road") and **Active** again ("about 1 day on foot · 1 ration… 1 short… set out when you are ready"). Both have the id `journey-gen-harmonic-heights-165`, and the active one's `journeyDestId` is `gen-harmonic-heights`, which is her `currentLocationId`. → **P36**. | Save on origin and the Quest Log. |
| New: **F86 (P3)** | **"What you did" stands over nothing** on a story resolved by hand. The Cut Page (Copy): the heading, then Back. The ending's `narration` is `[]`, which is truthy, so `app.js` never fell back. **Fixed on the branch, PR #4**: it now shows the ending's summary ("Copy the page into a new notebook and keep both…") and its open Codex fact. | Local copy, before and after. |

### d. Interface review: the wheel, Plan, and the resolved own-story page (Impeccable lens)

⚠️ DEGRADED: single-context (scheduled run, no reviewer agent, and the Impeccable detector did not run. I applied its audit and critique playbooks by eye, plus an in-page script on a local copy of 2.30.0 with Vell's save loaded and developer mode off, measuring contrast, targets, fonts, labels, landmarks and sideways overflow at 1264, 768 and 390 px, and a Tab walk of the wheel.) **Not checked:** a real screen reader, touch gestures (pinch and drag on the wheel), performance, theming tokens, SVG text contrast by pixel (I read the fill colour instead), anything after a live turn.

**Mode:** Operate (the wheel, Plan); Read (the resolved quest page).

| Screen | Contrast below AA | Targets under 24 px | Unlabeled | Font sizes | Overflow at 390 / 768 |
|---|---|---|---|---|---|
| Play (Vell, 1264) | 0 | 45 of 84 | 0 | 10 (9.5–24) | none |
| The wheel (1264, 768, 390) | 0 in HTML | **39 of 73** (the 9 function filters 20 px tall; the exact-function chips 38×16) | 0 | **12 (8.5–22)** | none / none |
| Plan (1264, 768, 390) | 0 | 3 of 18 (two ⓘ, the version chip) | 0 | 6 | none / none |
| The Cut Page, resolved | **1**, "What's at stake" 3.49:1 at 11 px (F78, S8) | the version chip | 0 | 10 | not measured |

**Cognitive load, the wheel:** fails single focus (428 nodes, 9 filters, a second filter row, zoom and 24 peoples at once), chunking, minimal choices and progressive disclosure. **4 of 8, high.** It's a map of the whole system, which is its point, but the player's question is "what can I take with 5 points?", and the answer (Attainable, or the peoples list's italic counts) isn't where the eye lands. **Plan:** passes 7 of 8 (fails only working memory: you write steps without the odds you'll see after Assess). Low.

**What works:** Plan is the cleanest screen I've measured in this game: 18 controls, 6 font sizes, plain gating ("Give the plan a goal and at least one step"; Run waits for Assess), and it lands at the top at every width. The wheel's peoples list, once it counts (F84), answers the right question in one glance: "The Verists 9/13 · 2".

- **F84 [P2] The wheel's peoples list counted 0 for every people.** `app.js` ~20540 keyed on `nd.tradition || nd.t`; the nodes carry `cls`. **Fixed on `aevi/playtest-20261212-s9`, draft PR #4.** Open question in the PR: the two antipode peoples show a "could take now" count (Veilwrights 6, Masons 11) beside "closed to you". (`/impeccable harden`)
- **F86 [P3] "What you did" over nothing on a story resolved by hand.** **Fixed, PR #4.** (`/impeccable harden`)
- **F87 [P2] On a phone the wheel can't be read or tapped.** At 390 px the SVG is 356 px wide: the pole labels ("Dark", "Truth", "Time") are 9 px text drawn **4 px tall** (8 px at 768), and a craft node is about 5 px across, against a 24 px minimum. The peoples list starts 1,043 px down. The List view exists but nothing offers it. *Fix:* below about 600 px, open on the List view (or the wheel zoomed to the player's own pole with the peoples list above it), and say "Using a keyboard or a small screen? List view has every craft." 0 of 428 nodes take keyboard focus, so that line serves keyboard players too. (`/impeccable adapt`) → **P37**, needs Erik on which view a phone opens to.
- **F88 [P3] Plan passed the browser's words to the player:** "Couldn't read the plan (Failed to fetch) — try again." **Fixed, PR #4:** a lost connection now reads "Couldn't reach the GM to read the plan. Check your connection, then try again."; other reasons keep their words, and the raw error goes to the console. (`/impeccable clarify`)
- **F89 [P3] Plan's disabled Run says nothing.** "Run it" stays greyed until the plan is assessed, with no hint why. *Fix:* a `title` and a line under the buttons, "Assess the plan first; then Run it opens." The goal's example is someone else's story ("get the falsified purity logs out…"); the character's active quest would make a kinder one. (`/impeccable clarify`)
- **F3 / F17, wider:** the wheel adds 8.5 and 12.5 px to the type sizes, and its filter chips are 20 px tall.

**Branch:** fixes went to a new branch, `aevi/playtest-20261212-s9` (draft **PR #4**), rather than today's first branch: PR #1's and PR #2's commits are already on main through 2.29.0–2.30.0, so both can be closed, and a new branch keeps PR #4's diff to these three fixes. Tests on PR #4: smoke green; `how_it_works` 4825 ok, 0 failures (with `--max-old-space-size=6144`). The doc's app.js line count is updated in the same PR, because the §12 gate checks it.

## Session 8 — 2026-12-12, 13:49 to 14:02 CST · v2.29.1 on main · regression and review from a local copy (1264 and 390 px)

No turns. Live play saved Vell and Halvard at 13:39–13:40, ten minutes before this run, and went on while it ran (Vell 46–49, Klee 41–42 above). So I took no turns, changed no saves and stayed out of Erik's Chrome. I loaded **a copy of Vell's save from origin (as of 13:40) into a local copy of 2.29.1**, served from my own workspace, with every request that isn't to the local copy blocked. Nothing could reach the family's saves, the art service or a model. This time I used `?dev=0`, so none of the developer panels are in the counts. Anything I pressed there, including "Mark this stage met", changed only that throwaway copy.

### Regression (2.29.0 and 2.29.1, open findings a player can see)

| Finding | Now (2.29.1) | How I know |
|---|---|---|
| F1 / P18 the game buried on a phone | **Fixed (2.29.0).** At 390 px the story starts **582 px** down, on the first screen (Session 7: 2,658). The first choice is at 2,104 px, and what lies above it is the story itself. At 1264 px: 366 and 1,120. | Measured, play screen. |
| F2 text you can't read | **Fixed on the play screen (2.29.0, CCODE-751):** 0 texts under AA, down from 24. `--ink-dim` is now #969283 (4.85:1). The "neutral" badge is no longer drawn in its own background. One new case on the quest page: **F78**. | Contrast script, 1264 and 390. |
| F3 small targets | **Still open:** 48 of 90 controls are under 24 px at 1264 (48 of 92 at 390): ✦ Boost 13×12, attribute + 18×18, ⓘ 16×16, "Open the wheel" and "Level Up" 15 px tall. **On the Map, all ten field toggles are 22–23 px tall** ("✓ crystal lattice 47%"). | Script. |
| F10 one mystery, two quests | **Fixed for Vell by the fold (2.29.1).** The Quest Log shows one quest, "The Cut Page, stage 1 of 3". The scene says: "✦ Your own story has begun: The Cut Page… What you were following as The Missing Page is part of it." | Local copy. |
| F12 / P8 browser dialogs | **Fixed (2.29.1).** "+ New player" opens the game's own box: "Who is playing? A new player on this device. Never mind / Add player". Focus lands in the field and Escape closes it. The box has no accessible name: **F80**. | Local copy. |
| F17 too many font sizes | **Still open:** 11 sizes on the play screen (9.5–24 px), 10 on the quest page and 9 on the sheet. | Script. |
| F60 / F63 screen reader | **Fixed in code (2.29.0, CCODE-751):** `#said` (`role="status"`, `aria-live`) sits outside the redraw and is given only what is new. Every screen has one `<main>`, and the top bar is a `<nav aria-label="Game menu">`. **Not checked with a real screen reader.** | Code and script. |
| F61 unlabeled fields | **0 on the play screen, the quest page and the map.** The character sheet still has **one unlabeled `<select>`**. | Script. |
| F64 the Codex opens mid-page | **Fixed (2.29.1):** opened from a play screen scrolled to 1,524 px, it lands at 0. | Script. |
| F65, F66, F67 Codex labels | **Fixed (2.29.1):** no "also:" anywhere, no slug chips, and facts read "Day N" (15 of them), with no "[dN]". | Codex text. |
| U2 tap instead of hover | **CCODE-751 built it, but it never fired on the play screen or the sheet** (F77). **Fixed on the branch, PR #2.** With the fix, tapping "⛰ Precursor thin 62%" opens "Precursor lattice — thin here: a craft drawing on it runs at 62% of its strength. The substrate feeds this, and it stands at 46% here…". That tooltip shows U3 (62% and 46%) to anyone who taps it. | Local copy, before and after. |
| U20 the map's words | **Better:** the legend is plain now ("The ground as it is. Over it, how strongly each kind of power runs…"). Still there: "3 places in this region"; the place name printed twice (as a crumb and as the title); and the map's field numbers ("crystal lattice 47%") don't match the play screen's ("Precursor thin 62%") for the same place (U3). | Map text. |
| F71 the clock | **Not re-checked after a turn.** A save loaded as of 13:40 still reads "Day 3, deep night" over a dawn telling. CCode's fix counts quarter-hours from the next beat on, so a stale clock stays until then. | Header. |
| P21 pronouns | **Built (2.29.1):** "Spoken of as" sits in the ✎ Appearance box (`app.js` ~23221). I didn't open it. | Code. |

### First looks: the own-story page in the Quest Log, and the Map (from "Not yet touched")

| # | Where | What I did | What I got | Time | Read |
|---|---|---|---|---|---|
| 1 | Play → 📜 Quest Log | Opened it | "ACTIVE (1) · The Cut Page · stage 1 of 3" and nothing else. Nothing far off and nothing available, so F72's new group couldn't be seen on Vell. | ~1.0 s | One quest where there were two. |
| 2 | Quest Log → The Cut Page | Opened the quest | ACTIVE · PERSONAL, the premise, "What's at stake", three stages with ▶ and ○, "Mark this stage met", the three routes (Read, Burn, Copy) and "This isn't finished yet. Play it…" | ~0.9 s | **The best-written page in the game after the Codex.** The stakes line is the whole of Vell in two sentences. It reads like a case file. |
| 3 | The Cut Page (local copy only) | "Mark this stage met" three times | No confirm boxes. Each stage ticks ✓, then "**Resolve — decide what the truth is for.** Every stage is behind you. Every ending is a real ending…", with Read, Burn and Copy as buttons | instant | Erik's path to record the Copy ending works with no model. **But the three routes now show twice**, once as "How you might go through it" and again as the buttons (F79). I didn't press Copy: the live session decides Vell's ending. |
| 4 | Play → Map | Opened it from the sheet's Map button | "The Told Ground · 3 places in this region, on real ground · Day 3. Gold ring: you are here." Field toggles, ground/wells/sinks/gates, "Show what you know", Connections, "◎ me" | ~1.6 s | It lands at the top, the legend is plain, and the Map button now sits where a player looks (F9). The toggles are each just under 24 px. |
| 5 | Map & Rest → Breather (local copy) | Pressed it at full energy (144/144) | Nothing visible changed: the clock still read "Day 3, deep night" | — | **Unverified.** It may need a model call, which the copy blocks, or it may do nothing at full energy without saying so. Owed on a live run. |

### Interface review: the play screen (regression), the Quest Log and own-story page, the Map, the new question box (Impeccable lens)

⚠️ DEGRADED: single-context (scheduled run, no reviewer agent, and the Impeccable detector did not run. I applied its audit and critique playbooks by eye, plus an in-page script on a local copy of 2.29.1 with Vell's save loaded and developer mode off, measuring contrast, targets, fonts, labels, landmarks and sideways overflow at 1264 and 390 px.) **Not checked:** 768 px (no time this run), a real screen reader, touch gestures, performance, theming tokens, anything after a live turn.

**Mode:** Operate (play, Quest Log, Map); Read (the quest page).

| Screen | Contrast below AA | Targets under 24 px | Unlabeled | Font sizes | Overflow at 390 |
|---|---|---|---|---|---|
| Play (Vell) | **0** (was 24) | 48 of 90 | 0 | 11 (9.5–24) | none |
| Quest Log list | 0 | the version chip only | 0 | 7 | none |
| The Cut Page | **1**: "What's at stake", 3.49:1 at 11 px | the version chip only | 0 | 10 (10–22) | none |
| Map | 0 | **11** (the version chip, plus all ten field and layer toggles at 22–23 px) | 0 | 7 (11–22) | none |
| Character sheet | 0 | 20 (ⓘ 16×16, + 18×18) | **1 select** | 9 | not measured |

**Cognitive load, the own-story page:** it passes single focus, grouping, hierarchy, one thing at a time and minimal choices (three endings). It fails chunking only after resolving, when the routes show twice. **1 of 8, low.** The play screen is still high (U1: 90 controls; Quill ×5, ✦ ×9, + ×8).

**What works:** 2.29.0–2.29.1 cleared most of what this log has asked for on the phone and for the screen reader, in two releases. The own-story page is the right shape for P33: stages, stakes and routes, all visible, with a manual "met" for when the GM misses one.

- **F77 [P2] Tap-to-explain never fires on the play screen or the sheet.** `app.js` ~1499: the click handler skips a titled element if an ancestor matches `DOES_SOMETHING`, and `[tabindex]` matched the `tabindex="-1"` wrappers `.play` (~28844) and `.sheet` (~28588). So U2's fix was dead exactly where it was meant to work, and no chip, badge or meter explained itself on a tap. *Fix:* `[tabindex]:not([tabindex='-1'])`. **Fixed on the branch `aevi/playtest-20261212-s8`, draft PR #2** (smoke green; checked before and after in the local copy; real controls still navigate). (`/impeccable harden`)
- **F78 [P3] "What's at stake" on a quest page is 3.49:1 at 11 px.** The Quest Log's own-story page, the small caps label over the stakes. *Fix:* use `--ink-dim` (4.85:1) or lift it to 12 px bold or larger. (`/impeccable polish`)
- **F79 [P3] Once every stage is met, the three endings show twice.** The own-story page keeps "How you might go through it" (Read, Burn, Copy as text) above "Resolve", which lists the same three as buttons. *Fix:* when Resolve is showing, drop the routes list or fold it into the buttons. The page also has two Backs (top and bottom). (`/impeccable distill`)
- **F80 [P3] The game's own question boxes have no name.** "+ New player" opens a `<dialog>` with no `aria-labelledby` or `aria-label`, so a screen reader says "dialog" without "Who is playing?". The "Detail" card already does this right (`role="dialog" aria-label="Detail"`). *Fix:* give `askText`'s title an id and point `aria-labelledby` at it. (`/impeccable harden`) → **P34**.
- **F3, wider:** the Map's ten field and layer toggles are 22–23 px tall, a pixel or two short of 24.
- **U3, more visible now:** with F77 fixed, one tap shows both "62% of its strength" and "stands at 46% here" for the same chip.

**Housekeeping.** PR #1's four fixes are on main, and its branch no longer shares history with main since 2.29.0 rewrote it, so it can't take new commits. Today's fix went to a new branch, and **PR #1 can be closed**. A force-push to reuse the old branch was refused, as it should be.

## Session 7 — 2026-12-12, 12:49 to 12:58 CST · v2.28.7 on main · regression and review from a local copy (1264, 768 and 390 px)

No turns. Live play saved Vell and Halvard at 12:42–12:43, eight minutes before this run, so I took no turns, changed no saves and stayed out of Erik's Chrome, where that play happens. Instead I loaded **a copy of Vell's save from origin into a local copy of the site** in my own workspace, with every request that isn't to the local copy blocked. Nothing could reach the family's saves, the art service or a model; the page tried both and was refused. That opened her real play screen at 2.28.7 for the first time in three runs. Caveat: the local copy runs in developer mode, so it shows Legs, Machine, Author and a test-encounters panel a player doesn't see. I've left those out of the counts below where it matters. No app code has changed on main since Session 6, so the regression table is about what is still open, not about fixes.

### Regression (open findings a player can see, not re-checked in the last three runs)

| Finding | Now (2.28.7) | How I know |
|---|---|---|
| F1 / P18 the game is buried on a phone | **Still open.** At 390 px the scene starts **2,658 px** down and the choices **3,785 px** down (Session 3: 2,538 and 3,784). At 768 px: 2,116 and 2,706. At 1264 px the scene is at 266 px. | Local copy, Vell's play screen, measured. |
| F2 text you can't read | **Still open.** The place badge "neutral" is **1.26:1**; the ⓘ dots and the "neutral" company badge are 4.20:1 at 10–11 px. 24 texts under AA on the play screen (3 of them in the dev panel). | In-page contrast script, 1264 and 390. |
| F3 small targets | **Still open.** 55 of 111 visible controls under 24 px (with dev tools on): the ✦ Boost buttons are **13×12**, the ⓘ dots 16×16, "Open the wheel" and "Level Up" 15 px tall. | Same script. |
| F6 / U18 two buttons called Act | **Still open:** "Act×2" in the input row. | Duplicate-name count. |
| F9 map hard to find | **Still open:** Open Map lives only in "Map & Rest", closed by default, below Items. | `app.js` ~28479. |
| F5 delete next to Play | **Still open:** the roster row is `[Play][🗑]` side by side (`app.js` 4724). | Code. |
| F17 too many font sizes | **Still open:** 10 sizes at 1264 (9.5–24 px), 9 at 390. | Script. |
| F60 / F63 screen reader | **Still open on the play screen:** 0 `aria-live`, 0 `<main>`, 0 `<nav>`, 3 headings. | Script. |
| F61 unlabeled fields | **The play screen's action box and the Codex search had no name** (placeholder only). **Fixed on the branch** (PR #1): both now carry an `aria-label`; the in-page check finds 0 unlabeled controls on either screen. The 37 `.field` labels stay P30. | Script before and after, 390 and 1264. |
| U1 too many buttons | **Still true:** 94 buttons on Vell's play screen (dev tools add about 12). Repeated names: Quill ×7, ✦ ×9, ✎ ×5, ⇊ ×4, ＋ ×4, ⚙ ×3. | Script. |
| F13, F16, F26, F27 | Not re-checked: they need a turn. | — |

### First looks: the Codex and Play-style (from "Not yet touched")

| # | Where | What I did | What I got | Time | Read |
|---|---|---|---|---|---|
| 1 | Play screen → Codex & Library | Opened the section, pressed "50 topics discovered — open Codex" | "Codex — what Vell Saumblau knows": a search box, then PEOPLE (Dren Marr, 10 facts; Quill, 4; Lyle Haskett; Hollin Varrow; Aske Verrin), then places, lore and factions, each with dated facts and link chips | ~1.6 s | **As a player:** this is the case file I'd keep by hand, written well and in order. Quill's three facts are the whole mystery in three lines. **But I landed halfway down the page** (F64), among factions Vell knows only "by reputation". |
| 2 | Codex | Read the entries | Marr is "**also: The Missing Page**" (F65). A link chip reads "**the-unblinking-stone**" (F66). Every fact starts "[d2]", "[d1]" or "[d0]" (F67) | — | The people are right and the facts are right; the labels around them are machine-made. |
| 3 | Play screen → Play-style | Opened it, tapped Scholar | Five chips: Silver Tongue, Scholar, Sage, Stalwart, Long Game. Two are ringed. A tap opens a popover: "scholar · from where you came from — it does not fade · lineage. Study and investigation compound into insight. mental bonus +5" | under 1 s | **Good:** these are real buttons, so phones can open them (unlike U2's hover-only chips), and the first lines are well written. **But** the numbers are engine words (F68). |

### Interface review: the play screen, the Codex and Play-style (Impeccable lens)

⚠️ DEGRADED: single-context (scheduled run, no reviewer agent; the Impeccable detector did not run. I applied its audit and critique playbooks by eye, plus an in-page script on a local copy of 2.28.7 with Vell's save loaded, measuring contrast, targets, fonts, labels, landmarks and sideways overflow at 1264 and 390 px.) **Not checked:** a real screen reader, touch gestures, performance, theming tokens, anything after a turn.

**Mode:** Operate (the play screen); Read (the Codex).

| Screen | Contrast below AA | Targets under 24 px | Unlabeled | Font sizes | Overflow at 390 |
|---|---|---|---|---|---|
| Play (Vell) | 24 (worst 1.26:1, "neutral") | 55 of 111 (56 at 768) | 1 → **0 on the branch** | 10 (9.5–24) | none (none at 768 either) |
| Codex | **52**, nearly all the "N facts" and "by reputation" meta at 4.20:1, 12 px; "· also:" at 3.78:1 | 46 of 106 (the link chips are 18–20 px tall) | 1 → **0 on the branch** | 7 (10–21) | none; 7,194 px tall at 390 |

**Cognitive load, Codex:** fails single focus (it opens mid-page), chunking (50 topics in one scroll, no collapse by kind) and progressive disclosure (every fact of every topic is open at once). Grouping and hierarchy pass: the kind headings and the topic cards read clearly. **3 of 8: moderate.**

**What works:** the Codex's prose is the best summary of Vell's case anywhere in the game, better than the quest log. The Play-style popover is the right pattern for U2's chips: a real button that opens text on tap.

- **F64 [P2] The Codex opens halfway down.** Play screen → "open Codex" (`app.js` 29313, `renderCodexScreen` 26115) keeps the play screen's scroll: at 1264 px the page was at 1004 px before and 1073 px after, so the title, the search box and PEOPLE are above the fold and the player sees "The Gralloch Crown · by reputation". A note in `app.js` (~25093, §238) limits the page to one self-scroll, so this is a design call, not a one-line fix. *Fix:* a screen that opens fresh starts at its top; only a re-render of the same screen keeps scroll. (`/impeccable layout`) → **P31**.
- **F65 [P2] The Codex says a person is also called a quest.** "Dren Marr · also: The Missing Page". In Vell's save, `codex.topics["dren-marr"].aliases` is `["The Missing Page"]`. Probably a codex update whose `entityId` resolved to Marr while its label was the quest's (`engine/codex.js`: resolve step 1, then `recordAlias`). An alias that names another topic should not be recorded. (engine) → **P32**.
- **F66 [P3] A place shows as a slug.** The link chip under Marr reads "the-unblinking-stone": the topic's `label` is stored as its id (`codex.topics["the-unblinking-stone"].label`). *Fix:* write the place's name when the topic is made; on display, fall back to the place's own name when a label equals its id. (`/impeccable clarify`) → **P32**.
- **F67 [P3] "[d2]" in front of every fact.** Engine shorthand for the day; "[d0]" on world-reputation facts reads as nothing. The play screen says "Day 2". *Fix:* "Day 2", or a quiet date only on facts from today. Same family as F16. (`/impeccable clarify`)
- **F68 [P3] Play-style speaks engine.** The popovers end "mental bonus +5", "sense tier bonus +1", "defense bonus +5, **planned action bonus −2**" (a penalty labelled bonus), "sustained action bonus +6, burst penalty −4". The ring on Scholar and Long Game means "lineage", and nothing outside the popover says so; Scholar and Sage ("Deeper scholar") are both held, and whether they stack isn't said. *Fix:* plain words ("+5 when you study or investigate", "−2 when you act on a plan"), a one-line key under the chips, and "Sage replaces Scholar" or "stacks with". (`/impeccable clarify`)
- **F2, wider:** the Codex has the most sub-AA text of any screen measured (52), all from the same 4.20:1 meta grey.

## Session 6 — 2026-12-12, 11:48 to 12:05 CST · v2.28.7 on main · regression and review from the repo and a local copy (1264, 768, 390 px)

No turns: Vell and Halvard were saved by live play at 11:42, so this run took no turns, changed no saves and didn't open Erik's Chrome. I checked from code on origin, and from a copy of the site served inside my own workspace, where nothing can reach the family's saves (no key; the live site sits behind Cloudflare Access).

### Regression (the open findings a player can see, not re-checked in the last three runs)

| Finding | Now (2.28.7) | How I know |
|---|---|---|
| F7 raw markdown in the Library | **Still open on main, and the cause found.** `docs/EXESA.md` was balanced on 10-06 (`ef506612b`); the next day "SNG-670/671/674 squashed for rebase" (`7d63778ec`) carried the old file back, so 36 paragraphs show `**` again. `---` was never drawn as a rule. A second page, `power_systems.md`, has had 10 unpaired paragraphs since the SNG-538 pass on 09-12. | Local render, 1264 and 390 px; paragraph count per file; `git log` per file. **Fixed on the branch** (EXESA restored, `---` → rule, a smoke guard); power_systems → **P28**. |
| F11 stale "(Pollinations, free)" in Settings | Still open on main. | `app.js` Settings. **Fixed on the branch.** |
| F38 "of the the" in origin labels | Still open on main: 20 of 23 non-valley `homeRegion` ids start with `the_`. | Code, plus the Quick start page rendered locally. **Fixed on the branch**; the rendered list now reads "The Rootkin — of the quickwood" and "The Unmakers — of the unmade". |
| F6 two buttons called Act | Still open. | `app.js` `#mode-act` and `#freeform-go`. |
| F9 map hard to find | Still open: the only Open Map button is inside the "Map & Rest" section, which starts closed. | `app.js` sidebar. |
| F12 / P8 browser dialogs | Still open: 14 `prompt(` and 23 `confirm(` calls in `app.js`; "+ New player" is still one. | Code count, and the local page raised the prompt. |
| F2, F3, F5, F13, F16 | Not re-checked: they need the play screen with a character loaded, which this run didn't open. | — |

### Interface review: Settings, the Library and Quick start, with keyboard and screen-reader structure

⚠️ DEGRADED: single-context (scheduled run, no reviewer agent, and the Impeccable detector did not run. I applied its audit and critique playbooks by eye, plus an in-page script on a local copy of 2.28.7 that measured contrast, targets, fonts, labels and overflow at 1264, 768 and 390 px, and a Tab walk.) **Not checked:** the play screen (no character loaded this run), performance, theming tokens, a real screen reader, touch.

**Mode:** Operate (Settings, Quick start); Read (the Library).

| Screen | Contrast below AA | Targets under 24 px | Unlabeled controls | Font sizes | Sideways overflow |
|---|---|---|---|---|---|
| Settings | none (the DEV badge, 4.33:1, is dev-only) | the version chip (38×21); the 13 px checkboxes are wrapped in full-width labels, so they pass | **10** (every select, the time ratio) | 6 (10–22 px) | none at 390 |
| Library | **5 category pills at 4.20:1** (12 px, "What You Can Be"…) | the version chip | 0 | **10–12** (10–22 px, incl. 12.5, 13.3, 13.5) | none at 390 |
| Quick start p.1 | none (Next is disabled, so exempt) | the version chip | **5** (Name, Sex, Origin, Starting location, Background) | 7 | none at 390 |

**Keyboard:** Tab reaches everything in a sensible order. Nav buttons show focus with a gold border (`:focus-visible`), and inputs get an outline. Good. **Screen reader structure:** no `<main>` or `<nav>` landmarks, two headings on Settings, and **one `aria-live` region in the whole app**, the opening film's caption.

**What works:** Quick start at 390 px is one clean column with no overflow, and each choice explains itself in place. Settings speaks plainly ("Calm — the world is mostly quiet"). The Library's two-row tabs hold at 390 px.

- **F60 [P1] A screen-reader player never hears the story.** Play screen (`app.js`, the `.beat` blocks rendered from `renderPlay`). No live region exists outside the opening film, so when a telling arrives nothing is announced. The game is mostly prose, so this cuts the core loop for a blind player. *Fix:* a polite live region that receives only the newest beat (not the re-rendered screen), plus focus moved to the new beat's heading after Act. (`/impeccable harden`) → **P29**.
- **F61 [P2] Form labels aren't tied to their controls.** All 37 `<div class="field"><label>…</label><input|select>` sites in `app.js` lack `for=`. A screen reader reads Settings' selects and Quick start's Name, Sex and Origin as unnamed fields. WCAG 1.3.1 and 4.1.2. *Fix:* `for` on each label, or wrap the control. (`/impeccable harden`) → **P30**.
- **F62 [P3] Quick start's Next is disabled and says nothing about why.** It stays grey until a name is typed, and no hint says so. *Fix:* a line under it ("Name your character to go on"), or leave it enabled and point at the empty field. (`/impeccable clarify`)
- **F63 [P3] No landmarks.** There is no `<main>` or `<nav>` (`index.html`, `app.js` topbar), so a screen-reader player can't jump past the eight nav buttons to the page. *Fix:* `<nav>` on the topbar actions and `<main>` on the page body. (`/impeccable harden`) → folded into **P30**.
*(Numbered F60–F63 to stay clear of the live session, which is writing F50s at the same time; F52 was briefly used here and then renumbered.)*

- **F2, wider:** the Library's inactive category pills are 4.20:1 at 12 px, the same meta grey as before.
- **F7, cause:** see Regression above. Fixed on the branch, except `power_systems.md` (**P28**).

**Session 5 — stopped, started 2026-12-12 10:49 CST (16:49 UTC); the run ended at 10:50 on the account's usage limit.** Scheduled run, review only: Session 4's live play saved Vell at 10:45, so no turns and no save changes this run.

---

## Klee's run — 2026-12-12, from 11:14 CST · v2.28.5 · GM telling on **Haiku 5.5** · Erik: "klee should play live here"

Klee plays as the player **Klee**, character **Halvard Ness**: an Unmaker lawspeaker (Unmakers / Ashwardens / Verists),
late forties, a short maul and an iron seal, companion **Marrow** the carrion bird. Klee chose the **⚡ Quick start**
door, the first test of it. His read, in his words, goes in the [K] lines.

| # | Where | What he did | What he got | Time |
|---|---|---|---|---|
| 1 | Who's playing → + New player | Named the player Klee | A browser prompt box (P8). Then "Klee's characters: no characters saved." | instant |
| 2 | New Character → opening film | Watched four cards, then Skip | The film is lovely: Earth, the poles, the ring of peoples with lines into the globe. "For a long time it was enough to be clever." | ~30 s |
| 3 | ⚡ Quick start, page 1 | Name, sex (male), form, origin Unmakers, background Lawspeaker, attributes 3/3/4/2 | Clear page; each choice explains itself. Every change re-renders the form, so element handles go stale (a tester's problem, not a player's). | ~2 min |
| 4 | The Great Circle | Secondary Death (Ashwardens), tertiary Truth (Verists) | Clean, legible wheel; shows what closes ("Closed to you: The Wrights of the New, The Rootkin"). | ~20 s |
| 5 | "What are you made of?" | Kept 3/3/4/2 | **The same attribute screen again** (F40). | instant |
| 6 | What have you learned? | Found Fault + Given Way (two of five suggestions) | Two crafts by right (Fault-Sense, Ended Burden); the build summary says what's missing and that it's "a real choice, not a mistake." Good. | ~1 min |
| 7 | Who walks with you? | Marrow | Nine companions with a paragraph each. **One of them is called Aevi**: "a curious swarm of nanite-motes." No gender choice for any companion (P25). | ~20 s |
| 8 | Story → ✦ Weave in the valley | Wrote money, joy and why; let it weave the rest | ~30 s. It kept his words and wrote a home (Ness Siding, gone), a present (two rooms over a cooper's in Middlewater), and a history. Strong. | ~30 s |
| 9 | Begin in The Scour | — | **~50 s** to the first scene. The telling opens in his rooms in **Middlewater**; the header says **The Scour** (F41). | ~50 s |
| 10 | Typed: relight the stove, read the Heights letter aloud, Found Fault on his own old seal | Found Fault | **24 vs 58, "crit success"**, aided by Traveler's Pack. A hairline seam in his own seal, right where the ending was meant to hold. Marrow croaks once. Haiku telling: tight and good. | ~25 s |

| 11 | Typed: ask Marrow if the crack let the stay outlast its ending; pocket the seal; note to the cantor; set the room for the hearing | none | **7 vs 49, plain success** | 93 → 90 | Marrow looks at the crack, not at him, and croaks once. The note goes by the cooper's boy. The table is laid for the farmers. | ~25 s |

| 12 | Typed: hear both families once each, then Found Fault on the papers and the story ("a fence does not walk a yard in one night") | Found Fault | 28 vs 22, partial | 90 → 83 | The fault is in the paper: the amendment is in another hand, copied lighter from a smaller sheet. Anwen Pryce's son: his grandfather wrote it, and was never in the room when the yard was measured. | ~25 s |

| 13 | Offered choice: ask Anwen's son who measured the yard, and when | none | 38 vs 50, success, aided by Marrow | 83 → 78 | His grandfather, with a knotted cord, the spring before the line was cut; the boy holding the far end was him. The copy's lighter ink sits exactly where the fence bends. **"Halvard leans in" again (F45, twice now).** | ~25 s |

| 14 | Typed (Haiku): Ended Burden on both families; propose walking the line at first light, the amendment struck, ended under his seal | Ended Burden | 36 vs 29, partial | 78 → 70 | Each family's grip comes off "not the grievance". Anwen: "You'll stand at the line yourself, Lawspeaker." **"✦ The Unmakers: +1 — ended a feud cleanly under lawspeaker's seal."** | ~25 s |
| 15 | Offered choice (**Fable**): go up to the Heights and tell the cantor | none | 21 vs 73, success, "aided by Waterskin" | 70 → 65 | Two hours up the terrace road; Cantor Ilse Hathe; the **relay mast** his crew left standing under his stay, ribbons and children's shoes on the struts; it sounded twice before dawn with nobody at the rope, and the Orrins "won't get up". Marrow "says nothing at all". | **~45 s** |

| 16 | Offered choice (**Sonnet**): read the mast and the crowd with Fault-Sense | Fault-Sense | 4 vs 79, success, "aided by Traveler's Pack, Marrow · **conserve (2 energy)**" | 65 → 60 | The strain runs down the north stays and pools at the barred hatch, at **his own flawed seal**: "everything the mast has leaned on for fifteen years leans on that wax." The crowd keeps a hand near the post. A quest has appeared: **The Stay on the Mast** (F49 resolved on its own once he went up). | ~30 s |

| 17 | Typed (Sonnet): clear the front of the crowd first; then speak the ending as a handing-over to the hatch and the people who rang the mast; Ended Burden | Ended Burden | 61 vs 41, **failure** | 60 → 52 | 0 → 99 XP | The seal cracks along its flaw; a bronze band slips; the hatch panel drops **exactly onto the stone he'd cleared**, so nobody is under it. The mast stands, listing, humming. "Thirty people deciding whether you have broken the thing they love or only opened it." A failure that rewards the precaution the player took. | ~30 s |

| 18 | Offered choice (Sonnet): turn to the crowd and tell them plainly what happened and why the seal failed | none | 12 vs 54, success | 52 → 105 (level-up refill) | 99 → 114, **level 2** | Halvard owns it: "That is my work failing. It is not the mast's fault, and it is not yours." Ilse's cantor's nod; Marrow circles the mast. "Will it fall?" "I don't know." Standing: **Unmakers +1**, "named the failure of his own seal in front of witnesses." Hook: the Orrins' house and its neighbour didn't wake this morning. The best-written beat of the day; accountability rewarded by the faction, which is exactly the Unmaker ethic. | ~30 s |

- **F50 (P1, data loss), a world consequence sent during a stale build is dropped, and the game says it was sent.** After Klee 18 the "🌍 This would reach beyond you" card offered the mast's failure to other players' worlds. Klee chose **Let it travel** at 11:48. CCODE-743 had deployed 2.28.7 at about 11:45, so the tab was stale. `answerLedger` (app.js ~14312) removes the event from `_pendingLedger` and saves **before** `appendLedger` runs; `appendLedger` then failed with GH_STALE_BUILD (console: `[ledger] GH_STALE_BUILD_world/ledger/2026-12.json`), and the catch only warns. The aside still said "Word of it travels — the world will hear." After reload, the character saved (origin dc5fa60: level 2, 114 XP, `_pendingLedger` empty) and `world/ledger/2026-12.json` has no mast entry. **The event is gone.** Fix: remove it from the queue only after the append succeeds; on failure put it back and say so ("held until the page reloads"); retry held sends after reload. The turn's own save failed the same way, but it was kept locally and went up after reload, so only the ledger loses data. Recovery of this one event: Erik's call.
- **F51 (P3), stale error lingers after reload.** On the character list after reloading to 2.28.7, Halvard's card still read "not going up: GH_STALE_BUILD … this tab runs 2.28.6", which was no longer true. Clear it when the build matches.
- **F50, Erik's ruling (11:55):** leave the lost mast event lost; the fix going forward is CCode's.
- **Klee level 2 (Sonnet build 2.28.7).** Learned **Palework** (1 pt; Persuade/Soothe/Command/Ward on Rapport/Presence). Raised Wits 2→3, Insight 3→4, Reason 3→4. The second skill point banks ("at capacity").

### UI walk, play screen and Level Up (Erik: "what's busy and hard to use")
- **U1 (P2), sixty buttons on one play screen.** On Halvard's screen there are 60 visible buttons. The same names repeat: "Marrow" ×4, "Ilse" ×3, "What's new" ×2, "Act" ×2. Many are icon-only: ✦ ×4, ✎, ⇊, ⌂, ＋, ⚙, ⓘ. A new player can't tell which one moves the story. Suggest one primary action row (the choices plus Act), with everything else one level down.
- **U2 (P2), information lives in hover tooltips, and phones can't hover.** The place chips (Precursor thin 54%, Nanite…, Veil…, Metaphysical…), the ⧗ count, the attribute "+" buttons and the ✦ Boost buttons explain themselves only through `title`. Clicking a chip does nothing. "NEUTRAL" is the one item here that says "tap for what it means". Most of the family plays on phones, so that information is unreachable for them. Make every chip a tap target that opens the same text.
- **U3 (P2), chip number and tooltip disagree.** "Precursor thin **54%**", but its tooltip says "feeds this: **41%** of full". "Nanite… starved **17%**", but the tooltip says **15%**. The two figures are either different measures with nothing saying so, or one is stale.
- **U4 (P3), "+3 to place"** on the Attributes header means "3 points to spend". Say that. The ✦ beside each craft is "Boost — nudge the GM to surface this craft", which nothing on screen says, so it reads as decoration.
- **U5 (P2), the craft count contradicts itself.** The panel said "2 of 3 crafts" while Halvard held 4. After he learned Palework, with 5 held, it says "3 of 3 — at capacity". Crafts held by right presumably don't count, but the label doesn't say so. Write "3 of 3 learned slots (2 more held by right)".
- **U6 (P2), the Level Up gap hint repeats one gap.** It said "Your kit has no PROTECT, SHAPE, INFLUENCE yet", then tagged all four suggestions "✦ fills your INFLUENCE gap": Misdirect (Deceive/Hinder/Move), Soul Stare (Conceal/Hinder), Way Out (Conceal/Move/Reveal) and Palework. Palework is the only one with Ward (PROTECT), and it didn't say so. The line "reasoning about your next crafts…" stays up after the suggestions have loaded.
- **U7 (P3), the plain craft list leaves out his own domain.** The 23 groups don't include The Unmakers. Maybe that's because he knows them all, but then say so.
- **U8 (P3), an attribute point spends on one click, with no confirm and no undo.** The target is a small "+" that explains itself only in its tooltip (see U2).
- **F32 corroborated.** Halvard's raises of Wits, Insight and Reason took energy 105→121 (+16) and health 35→43 (+8). The tooltips promise +8 max energy from Reason and nothing to health from those three. For Vell, Reason +8 gave +24. The vitals derivation doesn't match the tooltips.
- **U9 (P3), duplicate update notice.** "Updated to v2.28.7" appears both in the top banner and in "While you were away". The scene art is still captioned "pollinations.ai", although art now draws through the game's own service (the hourly run's commit d0658ed fixed the setting's text). The caption may belong to an image drawn earlier; if so, fine.
| 19 | Typed combo (Sonnet, 2.28.7): go with Ilse to the Orrins' door; read the house with Fault-Sense; Palework to steady whoever opens; touch nothing | Fault-Sense + Palework (first use) | 32 vs 33, success, aided by Traveler's Pack, Marrow | 121 → 110 | 114 → 130 | **Both crafts are narrated.** The weight rests in the house; it isn't straining it. It runs from the mast side, along the relay's sound-line, and is "some of what you let go." Palework steadies Tobiah Orrin at the door. The sleepers are warm and breathing but won't come up. The roll was built on Fault-Sense (Agility) only, with a novel-use −15. | ~35 s |

- **F53 (P2), a two-doors-down walk handled as a journey.** Klee typed "go with Ilse to the Orrins' door now". A "moment of intent" card answered "The way there isn't certain from here — leaving is a real journey… Travel takes hours on the road, and the scene here ends." In the telling, Ilse says the lane is "two doors down from the foot of the steps". Afterwards the roll line says "You're on your way to The Orrins' Door" with an "→ Arrive" button, while the header already reads "The Orrins' House" and the prose has him on the threshold. One move, three states. The travel gate should know that a place an NPC names as next door is not a journey.
- **U10 (good, but buried), "Why this number?" is the best explainer in the game.** The ⓘ on a roll opens a full build of the target: attribute base, rank, spectral fit for you and the place, equipment, the novel-use surcharge, and then the separate crit roll with its own parts. It answers F18, F20, F37 and most "how does this work" questions. It hides behind a small ⓘ. Name it on the roll line ("why 33?") and link to it from Ask GM and the Library.
- **U11 (P3), a second craft in a combo shows up only as a penalty.** Klee 19 named Fault-Sense and Palework. The target counted Fault-Sense (Agility 3) and a novel-use −15, but nothing from Palework (Rapport 4) or its rank. If a combo should pay off in the roll, it doesn't yet. If the payoff is XP and narration (Erik: "experience and cool effects"), say that on the explainer.
- **U12 (P2), the Player's Guide in the Library opens on build notes.** The first lines a player reads are "STATUS. CCode owns Parts I–IX… Aevi owns Parts X–XII", a link to `FIELD_REFERENCE.md` ("not written for you"), and a source list whose links render as blanks (", , , the nine companion files and —"). That's repo text shown to players. Strip the status block and links when rendering in-game.
- **U13 (P2), the guide doesn't cover what the screen shows.** At 36k characters it never mentions Boost (✦), Conserve/Standard/Surge, the Kept Count (⧗), "Why this number?", Ask GM, novel use or the family Feed. The play screen uses every one of them.
- **U14 (P2), Ask GM doesn't know the rules the engine applies.** Asked "how does the novel-use surcharge work when I combine two crafts?", Ask GM answered that "the world's rules here don't describe a novel-use surcharge… so I can't tell you how it's calculated". Yet "Why this number?" on Klee's roll a minute earlier listed "novel use (surcharge) −15". Ask GM is honest about not knowing, which is good, but it should be given the resolution rules (resolve.js's target build and critProfile) as context. Its in-world answer on the same question was good: pressed flowers going over, "a detail to log, not yet a lead".
| 20 | Offered choice (Sonnet): let Marrow go in first and see what the bird makes of the room | companion | 64 vs 86, success, aided by Traveler's Pack, Marrow | 110 → 105 | 130 → 135 | First companion-led action. Marrow walks between the pallets, sits loose-feathered beside the second, and looks back: "slow, not ending." A carrion bird as a diagnostic: the companion's nature used as information. The Traveler's Pack "aids" this too (see F37: one pack aids every kind of roll). | ~30 s |

- **Vell level 3:** learned **Standing Word** (1 pt, Bind/Sustain, Rapport), and raised Rapport 4→5 with no change to vitals (matches its tooltip). One point banks ("4 of 4 crafts" while she holds 9; see U5).
- **U15 (P3), "by-right basic" crafts cost points.** Vell's Level Up lists Direct Path (2 pts) and Standing Word (1 pt) as "✦ your Verist by-right basic". "By right" reads as free and already held. If they're the basics your people can learn, call them that.
| 21 | Offered choice, **tuned by hand: Surge** (Sonnet): step over the sill and read the sleepers close with Fault-Sense | Fault-Sense, surge | 4 vs 58, success, aided by Traveler's Pack · **surge (5 energy)** | 105 → 97 (−8 for a 5e surge; see F20) | 135 → 140 | The weight runs in a line from the door-frame into each sleeper's breastbone, "like a palm laid flat", keeping their breath slow. It follows the mast's old sound-line exactly: part of what he released came down the lane. It is warmer at the child. "One thing doesn't read: the weight has no flaw… set down carefully, by something that meant to keep these two." The roll line names the surge when it's tuned. | ~30 s |

- **F27, more: the tune panel and the untuned turn disagree.** Opening ⚙ on a choice pre-selects **Standard** (Conserve 2e · Standard 3e · Surge 5e ⚠), but an untuned turn rolls as Conserve. So the default is either Standard or Conserve depending on whether the panel was opened. Make it one rule, preferably the GM's stake-based pick, and pre-select that in the panel. The panel now shows costs (F23 is half fixed); it still shows no odds per intensity, and the ⚠ on Surge has no tooltip.
- **U16 (P3), Marrow is listed twice in Company,** as a companion (bond 2.5/10, aura on) and again under Allies with "friendly +". Same as F26 for named NPCs.
| 22 | Offered choice (Sonnet): ask Tobiah what the household did last night, and who rang the mast | none | no roll | 97 | 140 | They ate early; the boy sat up with the lamp; Edda fell asleep in her chair. "The mast sounded twice in the dark… By then the weight was already lying over the room." "**Nobody rang that mast**… there's dust on the knot." Ilse's mouth flattens. A strong twist, but see F54. | ~30 s |

- **F54 (P2), the Orrin household doesn't add up across three beats.** Klee 19: "two shapes on the pallets". Klee 21: the weight is "warmer at the **child's** chest than the **man's**" (but Tobiah, the man of the house, is awake). Klee 22: the household is Tobiah, the boy and **Edda, asleep in her chair**, "and you have not yet looked at her". So a third sleeper appears and an unnamed sleeping man disappears. Also on timing: Fault-Sense (Klee 21) says the weight is "part of what you let go" at midday, but Tobiah says it was "already lying over the room" last night, and Ilse reported that morning that they hadn't woken. Either that's a deliberate mystery, in which case the Fault-Sense line should hedge, or it's drift. The GM needs the scene's cast pinned (F28's ask again).
- **U17 (P2), Plan a Gambit: odds and results.** The planner read both steps at "roughly 100 in a hundred", yet flagged step 1 "⚠ weakest link". With equal odds there's no weakest link. On the play screen the same stove read was offered at "roughly 70 in a hundred", and the same action shouldn't have two odds. After "Run it", the beat shows **no roll lines** at all, so the player can't see whether a step passed, failed or used its fallback. The header has two ⓘ icons side by side, and there are two Back buttons. What works: the plan totals its energy (9 of 112) and it was right; the fallback field is a good idea; the result was the best beat of Vell's run.
| 23 | Offered choice (Sonnet): turn from the pallet and look at Edda in her chair | Fault-Sense | 67 vs 58, **partial**, aided by Traveler's Pack | 97 → 91 | 140 → 143 | The same seamless, careful weight sits at Edda's breastbone, a degree or two cooler than over "the boy and the man on the pallets". Then the reading smears: "it passes through her to somewhere you cannot follow from here." A good partial: a clear half and a wall. The GM now counts three sleepers (boy, man, Edda), so F54's cast settles at three with an unnamed sleeping man. | ~30 s |

| 24 | Typed combo (Sonnet): hold Fault-Sense on the line and use **Given Way** on where it passes through Edda, "not to open it, only to find which way it leads"; stop if it pulls | Fault-Sense + Given Way (first combo of these two) | 24 vs 27, success, aided by Traveler's Pack | 91 → **76 (−15)** | 143 → 156 | "It was never a wall. It was a turning." The line bends in Edda, goes out the back of her chair, through the wall, along the sound-line to the broken hatch. "Anchored through them to the mast… strung along it like beads on a cord." Edda, nearest the pull, carries most. The best use of a combo yet: Given Way read as "a door you meant to look through and not walk through." Energy −15 for two crafts listed at 3 and 4 is the largest unexplained cost so far (F20). | ~35 s |

| 25 | Offered choice (Sonnet): tell Tobiah and Ilse plainly what the line is | none | no roll | 76 | 156 | "The line goes through her, not into her." Tobiah: "And if the mast comes down?" "I don't know." Ilse: "Then the terrace doesn't get to argue about it for long." The GM has Halvard say the household became the load's landing place "when the hatch dropped". That contradicts Tobiah's "already lying over the room" last night (F54 timing), now in the PC's own mouth. | ~30 s |

- **F55 (P2), Quill has two different pictures, and neither can be redrawn the way Erik described.** In the "who is this?" card, Quill's thumbnail is a young **man** in a greatcoat. Open it (the image's own label says "Open it — and draw them again if this is not them") and the lightbox shows a different picture: a **bird-headed creature** with pointed ears and a crest-badge. The species is wrong too; Quill is a human scholar. The lightbox offers Save, Details, Discard, ★ Set as default, Canon look and Keep this look, but **no redraw**. Its Details say "prompt — not recorded for this image — only pictures minted since the app started keeping prompts carry one", so SNG-401's regenerate has nothing to work from. Erik's path ("regenerate portrait, put in a different description… save it as default… delete that male image") can't be done for a companion portrait minted before prompts were kept. Ask: a "Draw them again" that builds a fresh prompt from the companion record (with a description field), for any companion image. Also: the companion card still says "a Precursor site **it** knows… because **it** needs to KNOW" and "she'll share only once **she trust** you" (PR #1 fixes the first two in quill.json; the second is a template: "they trust" → "she trusts"). "HOW THEY HELP: They help when you study, analyze, **precursor-lore** or recall" uses a tag as a verb. "bond 4.5/10 · stage 2 of 2 · **deepest**" reads as maxed at 4.5 of 10.
- **U18 (P2), two "Act" buttons in the input row.** The row is: [Act] [Ask GM] [text box] [Act] [⚙ Plan]. The first Act is a mode tab (Act vs Ask GM) and the second submits. Rename the tabs "Do / Ask", or drop the first Act. Also the ✕ beside a companion's name is **Part ways**: a destructive one-tap target right next to ✎ rename.
- **U19 (P3), Character sheet: an empty purse takes six lines.** "Purse: empty · NOTHING ON YOU", then five currencies each "0 none", plus an exchange note, and it sits above the Story. When the purse is empty, collapse it to one line. "Attributes (knee at 4: full value to there, +5/point beyond, cap 20)": "knee" is engine language. Otherwise the sheet is readable and good: Story, "Lately", Chronicle.
- **U20 (P2), the Map's text is engine notes.** "The field over it is EVALUATED at every point, not washed between the places — a source turned off re-renders it" and "percentages are THIS REGION's share above the membership line" are written for developers. Region header: "3 places in this region", while the map labels Clearground, The Scouring, Cairn-and-Scour, The Scour, Spentyard and Stillwater's Trouble. Unexplained numbers sit beside names (+1, −0.14, −0.10). Two sovereignty labels overprint each other (THE WARDENS OF CAIRNHOLD over THE MASTERS OF THE SCOUR), as do "Hollowing, The Crossing". The map's field chips ("crystal lattice 0%", "the veil 18%") use different names and numbers from the play screen's chips ("Precursor thin 54%", "Veil workable 82%") for the same place (see U3). The map itself is beautiful.
- **U21 (P3), Settings: per-profile model choice already exists.** "Narration richness" offers Fast (Haiku) / Standard (Sonnet) / Rich. It's unclear which wins when the family /models page routes the GM telling elsewhere. That matters for P26 (a per-player playtest model). Settings still says "Generate — also create missing art (**Pollinations, free**)"; d0658ed on PR #1 fixes it. Otherwise Settings is long but each control explains itself well.
| 26 | Offered choice (Sonnet): have Marrow read how long Edda can bear the larger share | companion | no roll | 76 | 156 | Marrow on the chair-arm: "the carrion-bird's version of a man counting the rungs left on a ladder." **Days, not weeks**; the boy's lighter share buys him longer. Ilse waits "to hear what a lawspeaker does with a clock like that". | ~30 s |

- **F56 (P3, or a clue), Quill's sidebar memory sits inside her blank days.** Under the play screen, her entry reads "Quill learned what a voiding stroke was by asking Marr eight days…", inside the nine days she now says are empty. If that's a planted clue, it's a great one. If it's the companion-memory writer not knowing the story's gap, the GM needs to see it. The same card repeats F43: "she **share** the real question now, think out loud…" (bond-stage template conjugation).
| 27 | Typed (Sonnet): a ruling with **Palework** behind it: "Days, not weeks. So the mast is dealt with today. I broke the stay; I'll stand at the hatch… Ilse, what will the terrace give?" | Palework | 46 vs 42, **partial** | 76 → 70 | 156 → 159 | It lands as a ruling with Tobiah, and only half with Ilse. Hands, yes. Mast-work is thin: old **Pell Anders** rigged the original stay-lines and his eyes are failing. "They heard you take the blame. They have not decided what that makes you to them." A partial played as a half-won room, which is right. | ~30 s |

| 28 | Offered choice (Sonnet): ask Ilse to take you to Pell Anders now | none named | 20 vs 75, success, aided by **Waterskin** (F37) | 70 → 64 | 159 → 164 | No travel card this time; Ilse leads along the retaining wall. Pell's house backs onto the mast; his rope is labelled by knots, not words; his eyes are milky, "tracking you by sound". "The broken-stay man… **I heard it go yesterday.**" But the stay broke **today**, Day 1 midday (F57). The header still reads "The Orrins' House" (F48: narrated travel doesn't move the place). | ~30 s |

- **F57 (P3), day drift.** Pell: "I heard it go **yesterday**." Halvard released the stay at midday today (header: Day 1, midday). A small slip, but timing is a clue in this quest (F54).
| 29 | Offered choice (Sonnet): offer to be Pell's eyes; read the stay-lines with Fault-Sense while he names them | Fault-Sense | 68 vs 49, **failure** | 64 → 58 | 164 → 166 | Pell names the coils by touch: "the fore-stay, the two back-stays, the lee guy that never sat right". Fault-Sense slides off into the household's held weight: "You can feel that the mast is wrong. You cannot tell which stay." Pell hears the hesitation: "You're listening for the wrong thing… you'll want to put a hand on one." He now knows Halvard came unsure. A failure that costs standing and still teaches the next move. | ~30 s |

- **F34, confirmed on a real crit (Vell 34).** A crit success drew no moment art; the visible images are still only Vell's portrait, the place and Quill. app.js ~11017 mints moment art only when the GM emits `turn.imagePrompt` (one per scene), and nothing ties it to a crit. Erik expects "a critical success… creates scene images". Ask: on a crit success with art on, the engine requires or synthesises an `imagePrompt` (from the beat's summary) and mints it, and that counts against the scene's one.
- **Numbering note:** the hourly run took F60–F68 (accessibility, Codex). Live findings continue from F69.
| 30 | Offered choice (Sonnet): ask Pell to take you to a stay-line and show where to put your hand | none named | 56 vs 43, **partial**, aided by Traveler's Pack | 58 → 50 | 166 → 169 | Pell lays Halvard's palm "a hand's width above [the bolt], where the wire turns. Press and wait." The hum under it "is not the mast's note". A direction, not a fault: it's thicker on the line toward the Orrins' door. "A rigger who wants the truth puts his hand [at the hatch], not here." Typo in the telling: "the Orrin' door" (F69). | ~30 s |

- **F69 (P3), possessive typo in a telling:** "the Orrin' door" (Klee 30). Copy pass, like F38/F39.
| 31 | **Klee's own move** (typed, Sonnet), after Erik's "where's the plot?": "No more reading around it." Climb to the hatch with Pell calling the lines and Ilse on the guy-rope; palm on the fitting; "This was my stay. Whatever of it still holds the Orrins, I end it here, slowly." **Ended Burden**, let down at the pace of a breath | Ended Burden | 30 vs 35, success | 50 → 126/126 (level-up refill) | 169 → 202, **level 3** | **Resolved.** "Ended Burden is meant for what is yours, and this is yours." The weight comes off "in a long unbuckling"; Pell: "It's easing." Someone at the Orrins' "cries out once, not in fear." The mast "leans like a thing that has stopped being asked to stand." **Marrow reaches bond stage "The One Who Speaks"** (two or three words, only to him, about the work). A new portrait. A whole sequel closed in one beat once the player committed. | ~35 s |

- **U22 (P2), the bond-stage card shows authoring notes to the player.** Marrow's new stage reads "✦ Marrow has changed — The One Who Speaks. **⛔ IT TALKS NOW** — a little, badly… **⚠️ IT WILL NOT DISCUSS THE FACT THAT IT IS TALKING.** If you remark on it, it is a bird again for the rest of the day." The ⛔ and ⚠️ caps are GM-facing guidance in the companion file, rendered as the player's reward text. Strip the markers in the player-facing card (or split `playerText` / `gmNotes` in companion stages). The content itself is lovely.
- **F70 (P3), prose and meter disagree at level-up.** Klee 31's telling says "your arm shaking, your energy running low", while the meter reads 126/126 because the level-up refill landed in the same beat. Refill after the telling, or let the telling know the refill.
| 32 | Offered choice (Sonnet): climb down and go straight to the Orrins' door | none | 69 vs 53, **failure**, aided by Traveler's Pack | 126 → 115 | 202 → 204 | Boot slips; the forearm opens on a rung "and bleeds freely". Health 48 → 44 and no condition recorded. A quarter hour lost to Ilse's kerchief; the door is reached "a little later than you'd meant". A failure that costs time and blood but doesn't stall: right. | ~30 s |
| 33 | Offered choice (Sonnet): go to the door as you are | none | no roll | 115 | 204 | Boots set neatly on the step; a chair scrapes inside; "a long, low cough, the sound of someone clearing a throat that has not been used in hours." Marrow lands on the lintel. | ~30 s |

- **F71 (P2), the clock jumps and disagrees with the prose after Sleep.** Before Vell 39 the header read Day 1 (registry morning); after one "Sleep (8h)" it reads **"Day 3, deep night"** while the telling wakes her to "grey light… the chandler is taking down his shutters". Either the day count added more than 8 hours, or "Day" is the player's own-days count mixed with the world clock (the header's tooltip says "your own days on the road"). The time-of-day word should match the prose the GM was given.
| 34 | Offered choice (Sonnet): knock, and say plainly who you are and what you did | none | no roll | 115 | 204 | "Halvard Ness. The stay on the mast was mine, and I've ended it." Tobiah opens, grey around the mouth; Edda sits upright with her eyes open, "as if she had just been put down there"; the boy's foot twitches. **Marrow's first word: "Warm."** The resolution is shown, not told. | ~30 s |

| 35 | Offered choice (Sonnet): step in and kneel by Edda; ask her name and let her answer slowly | none named | 13 vs 76, success, aided by Traveler's Pack | 115 → 110 | 204 → 209 | "I'm Halvard. What's your name?"… "Edda. Edda Orrin." He guides her falling hand onto the boy's hair and the twitching stops. The best quiet beat of his run. | ~30 s |
| 36 | **⏹ End this scene (6 beats)** | none | none | 110 | 209 | Closes well: Tobiah sits on the boy's other side "and says nothing, which is the right thing to say." **But the quest "The Stay on the Mast" stays active**, with "Edda Orrin woke enough to give her name" as its latest line. Nothing completes it, the same gap as P33 (the arc's s3 was met at turn 18; the sequel is now resolved too). The quest panel offers "✦ 3 quests to take up here". | ~35 s |

| 37 | Quest Log: **took up "What the Water Remembers"** (a world arc with four stages, routes by people, "Mark this stage met") | none | none | 110 | 209 | The authored quest shows exactly the structure P33 asks for: stages, routes per tradition (including "The Verists ✦ Bring the true source before the district", a natural meeting point for Vell and Halvard) and a manual stage button. **And Halvard's own personal arc, "The Stay at Ness Siding", sits in "Available here", untaken**, while its story (stand before witnesses, speak the ending) was played out under the GM's improvised "The Stay on the Mast". Strong evidence for P33. | n/a |
| 38 | Typed (Sonnet): leave the Orrins to Ilse; the terrace decides the mast; take the road to Millbrook to find Mara Wells | none | travel card | 110 | 209 | "**Millbrook is about 86.4 days away**… 44 rations… 85 nights in the open… The Sunken Choir (perilous)." Klee chose **Stay here**. A quest listed as "available here" whose first stage is nearly three months' walk away is not available here (F72). | n/a |

- **F72 (P2), "Available here" lists a quest that starts 86 days away.** The Quest Log at The Scour offers "What the Water Remembers" under AVAILABLE HERE; its first stage is at Millbrook, "about 86.4 days away" on foot through a perilous region. Either filter "here" by reach (a day or two), or label it "Heard of here" with the distance. "86.4 days" should round to "about 86 days" or "nearly three months".
- **U23 (P2), an improvised quest can't be closed.** The Quest Log's ACTIVE list shows "The Stay on the Mast" with its latest line and no "mark met", "complete" or "let it go" control. Authored quests have "Mark this stage met"; GM-made ones should get at least "This is done".
| 39 | Offered choice (Sonnet, **2.29.0**): stand on the steps and put the mast's choice to the terrace, labelled "✦ Palework · 3 energy" | Palework | 93 vs 54 "why?", **failure** | 110 → **107 (exactly 3)** | 209 → 211 | "It lands wrong. The word 'yours' carries further than the rest." A bell, a mother's warning, "the ones who wanted someone to blame have found h[im]". A failure that turns his honesty against him. Now the terrace is a real problem instead of a backdrop. | ~30 s |

### 2.29.0 (CCODE-745–752), checked live at 13:30
- **Fixed, seen:** choices now name their craft, cost and spend ("✦ Palework · 3 energy", "Fault-Sense · conserve, 2 energy"), and Palework charged exactly 3 (**F20, F23, P24**). The roll line has a "why?" link to the explainer (**U10**). The input row reads "Act / Ask GM / **Do it** / ⚙ Plan" (**U18**). Attributes say "1 point to spend" (**U4**). The craft count reads "4 of 5 learned crafts, and 5 more that take no room" (**U5**). A Map button sits on the sheet. The place header follows the move ("Vell's copyist room · in The Unblinking Stone"; **F48** for that move). PR #1's four commits are on main as 4a5adf2, 1908e9a and e527a6f (+F61 in 751); PR #1 is still open and can be closed.
- **Not yet:** tapping a place chip ("Precursor thin 62%") still opens nothing (**U2**, for chips). Vell's header still reads "Day 3, deep night" after the dawn telling (**F71**). Klee's header reads "Day 1, afternoon (mid-spring)" while Vell's reads "(early-rains)": two seasons in one shared world (**F73**, new).
- **F73 (P3), two seasons at once.** Same session and world: Halvard "Day 1, afternoon (**mid-spring**)", Vell "Day 3, deep night (**early-rains**)". The header's tooltip says the season is "the world's — the same for everyone".
| 40 | Offered choice (Sonnet): cross to Tobiah's step and ask what his household wants done with the mast | none named | 62 vs 78 "why?", success | 107 → 102 | 211 → 216 | Halvard gives the first word to the people it landed on. Tobiah: "Not tonight. Not decided by shouting… It carried us… Shore it first. Then ask the ones who are awake enough to ask." Edda gives "one small nod that is hers and not his." The sharpest voice in the crowd drops to a mutter. | ~30 s |

### 2.29.1 (CCODE-753–757), P33 checked with a real model (Sonnet), 13:55
- **The fold worked.** Vell's "The Missing Page" became "The Cut Page ✦" (stage 1 of 3); Halvard's "The Stay on the Mast" became "The Stay at Ness Siding ✦" (stage 1), with his progress kept. The allies list now reads "HERE, AND MIGHT COME IF ASKED" (U16, F26).
- **The catch-up did not happen.** Over the two beats after the fold (Vell 46–47; Klee 40–41) the GM reported no lived stages; both arcs stayed at stage 1, although Vell had played all three and her ending, and Halvard had played s1 and s3. Vell's took CCode's fallback ("Mark this stage met" ×3); it then resolved cleanly as Copy (Vell 48). **For CCode:** with Sonnet, the "report stages already lived" ask isn't enough on its own. Consider the engine proposing the catch-up as a card ("These look done: s1, s2, s3. Mark them?"), built from the quest's progress lines, or the GM being asked once with a yes/no per stage rather than open-ended.
- **Halvard's arc is a better test of the pace rules** (4 beats, then a closing choice; 8, then the world moves). His s2 ("Go back through the records of your own seal… **Ask the Verist** what the seal actually holds") is genuinely unplayed, and Vell is a Verist. If the stage budget brings a Verist to him, or him to one, that's the two characters' first meeting.
- **F74 (P3), a truncated name in Who's here:** "(unseen registry clerk whose )", until the GM named her Sennet Pennock.
- **F75 (P3), a name arrives in the sidebar before the story says it** (Vell 46).
| 41 | (2.29.1, stage beat 1 after the fold) Offered choice: ask Ilse to call for hands to brace the mast | none named | 64 vs 67 "why?", success | 102 → 97 | 216 → 231 | Ilse calls for timber and rope "before nightfall"; two men who were shouting go the same way. The terrace gets work instead of blame. | ~30 s |
| 42 | **Klee's own move toward his arc's s2** (stage beat 2): "I want the record, not my memory of it. Does the cantor's house keep the mast's writs? And is there a Verist… who can read what my seal actually held?" | Fault-Sense (a glance, in the telling) | 55 vs 61, success | 97 → 95 | 231 → 239 | Ilse: every stay is entered in the chantry ledger, "with your name pressed beside it"; and "a Verist, **Orsolo**, who keeps the lower reading room… he will not read to comfort anyone." She'll send a runner. The GM supplied its own Verist NPC. In the two stage beats so far no offered choice pointed at s2; the player had to ask. Watching for beat 4 (a closing choice) and beat 8 (the world moves). | ~30 s |

- **F76 (P2), a character is told she's a traveler in her own scene.** On Vell's play screen: "✦ Vell Saumblau is in The Unblinking Stone (since world-day 165) — last seen about the place, 6 hours ago · look for a shared scene". The CCODE-359 line `travelersHere(…, { selfId: character.id, … })` should drop her own entry; the index's copy likely carries a different id (an older save, or the player id), so the self-filter misses. The "door" then offers a shared scene with herself.
- **F96 (P2; logged as F77 before the numbers collided), the GM narrates departures the engine never makes.** Vell 49–50: the GM sent her out of town onto "the hubward road" for a "long walk" to the Heights with no journey card, and with no change to place or clock. Asked explicitly, the engine says 268 days. The GM should get the journey gate's answer before narrating a departure (or narrate only setting out, and raise the card).
- **F99 (was F78; narrowed by F81: likely knowledge routing, as designed).** `harmonic_heights_terrace.json` lists **millbrook** as a direct connection, yet Klee, on the Lower Terrace, was told Millbrook is "about 86.4 days away… by way of The Sunken Choir" (Klee 38). Either the estimate starts from his engine location (The Scour, if the header and the engine disagree) or the route search skips the direct edge.
- **F97 (P3; was F79), a quest about an arc that already ended.** The World Map lists "What Wakes Beneath — **Awake · 4/4**… whether it was met, sealed, or unleashed is now the shape of the world", while Klee's newly taken quest "What the Water Remembers" is "the first tremor of What Wakes Beneath". The quest's framing should read the arc's current stage.
- **U24 (P3), the World Map has no place search.** The globe is drawn on a canvas; there's no way to type "Harmonic Heights" and be shown it. The Map's words are now plain (U20 fixed in 2.29.1: "A number beside a name is how much that spot feeds the power around it").
- **F98 (P2; was F80), the journey plan ignores waygates and travel crafts.** Vell's planned journey to the Heights reads "about 268.1 days on foot, **by way of Axis Gate**" both before and after she learned **Direct Path** (Move, Reveal, Travel). The gate is on the route but not used as a crossing; the plan has no gate leg, craft line or guide option (P34).
- **U25 (P3), small copy:** "⏹ End this scene (1 beats)"; and a destination the player typed by name ("Harmonic Heights — Lower Terrace") becomes "a place you have not heard of, hubward and widdershins from here", while the GM's telling has Vell knowing of it. Knowledge gating is good; the player's own words should still label her plan.
- **Vell level 6:** learned **Direct Path** (2 pts; "a Verist basic, from your own people": U15's wording is fixed). The GM opened a new quest for her on its own: "The Lawspeaker's Seal".
| 43 | (stage beat 3) Typed: haul one line taut, hand it on; go up to the chantry for my stay's entry, take it to **Orsolo**: "Read me what I wrote… Don't spare me." | Palework (in the telling) | 22 vs 54 "why?", success | (≈) | (≈) | A travel card, "Chantry On The Heights… hours on the road", taken. The crowd sees him haul ("the lawspeaker is hauling like anyone else, and the muttering stops"). The chantry ledger has the entry in his own hand; the wax under the left arm of the stamp is thin, "a hand held shut around something that was always going to slip." Now in the **Lower Reading Room** before Orsolo with the ledger open. Arc s2 is in play, reached by the player's push. No stage closed yet (the panel still shows s1). | ~35 s |

- **F81, withdrawn as a bug (Erik, 14:15): the planner routes by what the character knows.** Before the keeper, Vell would have walked in ignorance (268 days); once she learned of the gate the route was 1.1 days. Working as designed, and a good design. What's left is presentation (P3): the plan could say so, e.g. "by the roads you know: 268 days. Others may know a shorter way," so a player reads the long number as a prompt to ask around rather than a wall. The same likely explains Klee's 86-day Millbrook (F78 narrowed to this).
| 44 | (stage beat 4) Offered choice: tell Orsolo about the flaw before he finds it | none named | 1 vs 77 "why?", success | (≈) | 239 → 252 | "**Most people hand me the flaw after I have found it. Then it is an excuse. Said first, it is only a fact.**" Orsolo reads the wax: the entry names the stay, the mast and the hatch, "and that is all it names. It does not name the household. Whatever ran down the line to the Orrins ran through the gap in your seal. It was not written into it." "Sit. You will want to hear the rest of it sitting." Arc s2 is answered in substance. Watching whether the stage closes or a closing choice is offered (this is beat 4 since the fold). A d100 of 1 is not a crit (separate roll), as designed. | ~30 s |

| 45 | (stage beat 5) Offered choice: sit across from Orsolo and ask straight what the gap means | none | no roll | (≈) | 252 | Orsolo's ruling: "A seal binds what its words name. These words name no household… **The words were narrow. The press was not.** What the press let through, it let through unwritten, and an unwritten weight goes where it finds a way… You answer for the stamp, and the stamp is yours… The question is… whether you will let the stamp be used again." **Arc s2 met in substance**; the panel still shows s1. Beat 5's options include a decisive one: "Tell him you will break the stamp, here", so the 4-beat closing-choice rule appears to work (s3's route "release: break your own seal"). | ~30 s |

- **F34, not fixed on 2.29.1 (Vell 58).** A crit success on Direct Path, art on (her portrait renders), and no moment image. Possibly the one-per-scene clamp (the scene had an earlier picture?), but this scene showed no picture at all. Worth a console check on CCode's side.
| 46 | (beat 6) Offered choice: "Tell him you will break the stamp, here, in front of him and Ilse" | none named | 2 vs 67 "why?", success | (≈) | (≈) | "The bronze gives at the seam with a flat crack, and the left arm drops onto the table." Orsolo: "**That ends the stamp. It does not end what the stamp already did.**" "Do you want it written as a breaking, or as a retirement?" | ~30 s |
| 47 | (beat 7) Offered choice: write it as a breaking, with the flaw named | none | no roll | (≈) | (≈) | "Broken at its left arm by its keeper, before witnesses, for a flaw he knew of when he pressed it." **His arc's route "release" is now played in full** (spoke the ending before witnesses, and broke his own seal), but the quest panel still shows **stage 1** after 7 stage beats. The GM never reported a stage met (cf. Vell). | ~30 s |

- **F82 (P2, for P39), one player's GM can't see another player's character, so it invents a stand-in.** Vell went to Harmonic Heights' lower terrace to find "a lawspeaker asking for a Verist to read his seal": a true description of Halvard, there at the same time. Her GM produced **Corvin Aldertide**, a new NPC lawspeaker with a disputed standing seal. Two characters were each looking for the other in the same place and met strangers. Even before a full meet-up feature, the GM could be told "other players' characters near here: Halvard Ness (lawspeaker, lower terrace, reading room)", and either offer the meeting or keep the NPC distinct (no lawspeaker-with-a-seal doubles). Note also Vell's engine location never left The Unblinking Stone (F77), which is probably why the travelers line never paired them.
| 48 | **Arc resolved by hand:** Quest Log → The Stay at Ness Siding → "Mark this stage met" ×3 (all three had been played) → **Release** ("Break your own seal… let the Valley see a lawspeaker admit a grant was wrong") → the game's box → Resolve it | none | none | (≈) | → 332 | Resolved; "Quest Log — 1 done". Both personal arcs closed today the same way: played to the end in the fiction, then recorded by hand because the GM never reported a stage. **For CCode (P33):** the pacing half works (a closing choice appeared at beat 5, the right one); the recording half doesn't with Sonnet. An engine-proposed "these look done" card would have closed both without the Quest Log trip. | n/a |

### The meet-up feature, read and used (Erik, 14:28: "There already is a meet up feature. You can see who's in the area.")
- **How it works today (CCODE-359, engine/travelers.js):** every character publishes a small card (name, level, origin, and since CCODE-359 *where*: place and settlement) to `world/travelers.json`, refreshed on a move or every 6 hours. The play screen shows "✦ X is in [town] — last seen …" for other players' characters **in the same settlement** (meet key = settlement within half a day's walk), seen within 3 days, with a door, "look for a shared scene", that joins or starts a turn-based shared scene (party) there. The GM gets the same line under "ANOTHER TRAVELER IS HERE".
- **Why it didn't fire for Vell and Halvard:** (1) Vell never reached the real Heights. Her "arrival" minted `gen-harmonic-heights` (no community) instead of resolving to `harmonic_heights_terrace` (**F83**), and from there the real terrace is 269 days. (2) Even on the same terrace, the line only shows *in the same town*; nothing says a friend is nearby or how to reach them. (3) F76's cause, found: Vell's player has an **older card, char-mxkh5ytu, "Vell Saumblau"** at The Unblinking Stone, so the self-filter (by id) let Vell see herself.
- **Made friendlier (draft PR #3, `aevi/meetup-20261212`):** "go meet them" for a friend's character within 3 days' walk; a party-panel list "Other players' characters" with place, distance and "plan the way" (the journey planner, by roads and gates known); the door renamed "meet them: start or join a shared scene"; F76 fixed (same player and same name are not another traveler). Tests: §AEVI-P39, 5 checks; the suite is at 4830 ok.
- **F83 (P1 for meet-ups), arriving by a short name mints a duplicate place.** "Harmonic Heights" resolved to nothing and `mintTransitLocation` made `gen-harmonic-heights` with no community, adjacent to where she left. Every later route, presence card and meeting key then points at a place nobody else is in. `resolveLocationId` should match an authored place whose name *starts with* the short name ("Harmonic Heights — Lower Terrace") before minting.
- **F27, narrowed.** Klee has **never opened the tune panel**, and his roll lines say "conserve (2 energy)" too. So
- **F27, Erik's ruling (11:45).** By design the GM picks how a craft is spent when the player leaves it untuned; in practice it **defaults to conserve**. So the bug is the bias, not the label: across Vell 1–23 and Klee 1–17, every untuned turn read "conserve", including big committal ones (Halvard ending the stay; Vell's Weight of Truth to Marr). Ask for CCode: have the GM pick the spend from the stakes of the action (a decisive act at a turning point should go "push" or "full"), and show the pick on the roll line so it can be checked.
  it's not a carry-over from Vell's tab: the line names Conserve on untuned turns for both characters. Either the
  default intensity is Conserve and the panel shows Standard, or the label is wrong. Check what an untuned choice sends.

- **F48 (P2).** **Narrated travel doesn't move the character.** Turn 15 walks two hours up to the Heights terraces; the
  place header still reads **The Scour** (where he never was; F41). A telling that moves the character should move the
  place, or offer the map.
- **F49 (P3).** Klee's Quests read **"no undertakings yet"** through a letter, a stay to be spoken and a hearing.
  Vell got "The Missing Page" in her first scene. Worth checking what makes a quest start on a Quick-start character.

- **F45 (P3).** Klee's turn 12 telling slips from "you" to **"Halvard holds the boundary papers…"** for one sentence,
  then back to "you". Haiku telling; a person check in the GM prompt or a post-pass would catch it.

- **F38 (P3).** **"of the the"** in eight origin labels on Quick start: "The Rootkin — of the the quickwood", "The
  Ashwardens — of the the palelands", Stillhold, Cogitants, Churnfolk, Lattice-Cities, Unmakers ("of the the unmade")
  and more. The label template adds "the" to region names that already start with it.
- **F39 (P3).** The circle's label **"Destructio"** is cut off (Quick start wheel, right side).
- **F40 (P3).** **Quick start asks for attributes twice:** on page 1 and again as "What are you made of?" after the
  circle, with the same values.
- **F41 (P2).** **"Begin in The Scour"**, and the place header says The Scour, but the first telling is set in his
  rooms in **Middlewater**, the home the weave wrote. Either start him where he lives or write the first scene in The
  Scour.
- **F18, more:** a **24 counted as a crit success** (turn 10) where a 1 did not (Vell, turn 10). Now on Haiku too, so
  it isn't the model.
- **F26, again:** Marrow appears under Companions, under **Allies** with a ＋ to recruit, and in Who's here.

[K] "Quick start is quick until it asks you the same question twice. The weave is the best thing on the page. And I
want to know who gave a carrion bird a better line than half the people I've met."

---

## Session 4 — 2026-12-12, 09:52 to 10:08 CST · v2.28.5 · my own Chrome tab, desktop · Vell's crafts, talked through with Erik by voice

Erik's ask: try Vell's actual crafts, and *"you get experience and cool effects from trying new skill combinations and
novel approaches."* All four turns were typed into the free-text box (none of the offered choices).

| # | What I did | Crafts | Roll | Energy | XP | What I got | Time |
|---|---|---|---|---|---|---|---|
| 1 | Asked Quill plainly whether she saw anyone near the table | Verity | 71 vs 52, **crit failure**, "aided by Quill" | 83 → 71 | — | Quill's four rounder versions of one sentence; Verity can't tell a lie from fear. She goes cold: *"asking me like I'm a ledger you've found a slip in."* | ~30 s |
| 2 | Apologised, then said "I did not cut that page" with Verity on my own voice (Erik's idea) | Verity, inward | 87 vs 51, failure, "aided by Traveler's Pack" | 71 → 62 | — | The craft can't hear a wrong note in its own mouth: honest and a hand that doesn't know what it did sound the same. The rift with Quill eases. | ~30 s |
| 3 | Wrote the night down as plain fact, then read back through the old notebooks | Established Fact + Plain Seeing | 19 vs 51, success, aided by pack and Quill | 62 → 54 | 10 → 37 | Two older cuts, weeks apart, same upward pull, each from a page not yet written up as a day. | ~30 s |
| 4 | Set the lamp level, held what's on the table, and asked Quill as one who has never lied to her | True Ground + Weight of Truth | 16 vs 44, success, aided by Quill | 54 → 38 | 37 → 50 | Quill has read the blue books for three weeks while Vell slept; found the first cut nine days ago; hands over her own copy of what the cut pages had in common. | ~30 s |

**As a player:** the crafts are the best thing I've played in this game. A lie-sense that can't tell fear from lying,
and that goes blind when pointed at yourself, makes the limit into the story. The two-craft turns (3 and 4) paid out
in plot and in experience (+27 and +13). **As a designer:** the free-text box carried every one of these; the offered
choices never put two crafts together. The ✦ Boost buttons nudge one craft at a time.

**Questions logged (check before calling them bugs):**
- **F18 (P2).** Turn 1: **71 against 52 read as a critical failure.** `app.js` near 13137 says a novel choice pays a
  surcharge and gets "a wider critical failure", which may explain it, but the roll line doesn't say so. A player sees a
  middling miss called a disaster. Fix: name the surcharge on the roll line ("novel: crit band widened to …").
- **F18 withdrawn (Erik, 12-12: "check out the rules and math... i don't think there's a bug").** He's right. In
  `engine/resolve.js` `resolveAction`, the first d100 decides success, partial or failure only; a **second roll**
  against `critProfile` (base 5%, plus ability rank and practice, plus wild current; novel use widens only crit
  *failure*) decides whether a success or failure is critical. So a 24 can be a crit and a 1 a plain success, by
  design. Every "F18, again" below is the same non-bug. What's left is presentation only: the roll line shows the first
  roll and the verdict, not the crit roll, so a crit looks arbitrary until you tap ⓘ. (Optional, not a P-row.)
- **F19 (P2).** **"Aided by Quill" while interrogating Quill** (turns 1 and 4). A companion who is the subject of the
  question shouldn't aid it; in turn 1 it's also the one under suspicion. Belongs with P20 (what aided a roll).
- **F20 (P3).** **Energy fell more than the crafts cost:** 12 for Verity (6), 9 for Verity, 8 for Established Fact +
  Plain Seeing (4 + 4), 16 for True Ground + Weight of Truth (3 + 4). Probably the novelty surcharge or a turn cost; the
  energy tooltip doesn't say which. Fix: show the breakdown on the roll line.
- **F21 (P3).** After turn 3, one offered choice said Quill's "hands know where the older cuts are" before the telling
  had shown that. A choice can leak a clue the narration hasn't earned. Worth a line in the choices prompt.
- **F18, more evidence.** Turn 5 rolled **95 against 55 and read as a plain failure**, on the same kind of typed
  action as turn 1's 71-against-52 "crit failure". So the crit band isn't simply "typed action, wider band"; something
  else moved it. CCode: trace both rolls in the resolution log before changing copy.
- **F22 (P3).** Turn 5 asked to read Quill's three lines aloud; the telling says Vell read them but never shows the
  lines (the next turn gave only their last words). Could be deliberate withholding, but it read like a skipped beat.
- **F23 (P3).** **The ⚙ tune panel** (first use): Apply (raw or any craft) and Intensity (Conserve / Standard / Surge ⚠)
  say nothing about what each costs or does to the odds before Commit. Conserve cost 5 energy here. Fix: show the
  energy and the odds for the current setting on the Commit button.
- **F24 (P3).** The "Who's playing?" list first draws with only Aevi, then redraws with every player; a click in that
  moment lands on the wrong spot. Fix: hold the list until it's complete, or keep rows where they are.

Turns 5 and 6 (10:12 to 10:16):

| # | What I did | Crafts | Roll | Energy | XP | What I got | Time |
|---|---|---|---|---|---|---|---|
| 5 | Held Truth to anchor, then read Quill's three copied lines against the gutter strips | Held Truth + Plain Seeing | 95 vs 55, failure, aided by Quill | 38 → 28 | 50 → 60 | The strips are too narrow to say whose hand; the craft won't give the answer she wants. Even the failure paid 10 XP. | ~30 s |
| 6 | Offered choice, tuned to raw and Conserve: read only the last word of each line | none | 7 vs 59, **crit success** | 28 → 23 | 60 → 68 | The last words, in cut order: *remember · before · yet*. This morning's page ended on "yet" too. Someone took the stopping places. | ~30 s |
| 7 | Offered "reckless" choice, tuned to Held Truth: write *remember before yet* and let the hand finish | Held Truth | 49 vs 25, failure | 23 → 17 | 68 → 70 | Nothing comes; she writes "you" and "the" and strikes both. Ends: *"That is not a thief's habit. It is a reader's."* | ~30 s |
| — | Breather (+10 energy, 1 h) | — | — | 17 → 27 | — | Clock morning → midday. Kept the waterskin. Instant. | 1 s |
| 8 | Offered choice, tuned to Verity: ask Quill why those three leaves | Verity | 91 vs 91, success, aided by pack | 27 → 20 | 70 → 75 | Quill: the cutter takes "the part of you that was about to know... not the answer, the question." Her answer reads as an honest guess. | ~30 s |

- **F25 (P2).** Turn 8 was tuned to **Verity**, and the telling says *"The Plain Seeing runs under her words."* The
  craft the player chose isn't the one the narration used. Check what the tune panel sends to the GM prompt.
| 9 | Offered choice, no roll: ask Quill who read the notebooks closely | none | — | 20 → 20 | — | Three names: Hollin Varrow (tallyman), the widow Aske, Dren Marr (registry clerk, once finished a column in her margin "in a slant very like yours"). | ~30 s |
| 10 | Offered choice, not tuned: Plain Seeing on Marr's column | Plain Seeing | **1 vs 77, plain success**, "conserve (2 energy)" | 20 → 14 | 75 → 80 | His downstrokes don't tire; her sevens' hook is made in two touches; a half-erased pencil guide-line in the gutter. Next choice asks if it's the same grey as Quill's smear. | ~30 s |

- **F18, again.** A natural **1 read as a plain success**, while turn 6's 7 was a crit success. Crit thresholds look
  inconsistent between rolls; trace turns 1, 5, 6 and 10 together.
- **F26 (P2).** **"Who's here" lists Hollin, Aske and Marr in Vell's room** the moment Quill names them, each with "Ask
  them to travel with you". They're only mentioned, not present. Fix: a name in dialogue goes to the people Vell knows
  of, not to who's here.
- **F27 (P3).** Turn 10 wasn't tuned, yet the roll line says **"conserve (2 energy)"**, and energy fell 6. The tune
  setting from turn 6 seems to carry over silently, and the stated cost doesn't match what was taken.
| 11 | Offered choice, tuned raw + Conserve: is the guide-line the same grey as the smear? | none | 48 vs 78, success | 14 → **5** | 80 → 85 | Same soft lead, "one stub". The smear's streaks run one way, "as if a palm were dragged across" the cut page's impression to spoil it. | ~30 s |
| — | Energy detail (tap) | — | — | — | — | Lists what rest restores; nothing on what a turn cost. | instant |
| — | Sleep (+40, 8 h) | — | — | 5 → 45 | — | Closed the scene and opened Day 2 at dawn with a good overnight beat: bar set, Quill asleep on the stool *with a pencil loose in her fingers*, no new cut. No dialog. | ~25 s |

- **F27, again.** Turn 11 was set to **Conserve, raw** on the Commit button and still took **9 energy** (turn 6, the same
  setting, took 5).
- **F28 (P2), continuity.** The first scene said the grey on Vell's palm was *"Quill's graphite... from your failed pass
  over the facing leaf"*: Vell made the smear herself, with Quill's pencil, in session 3's rubbing. Turn 11 reads the
  same smear as a deliberate palm-drag by the cutter. The GM has lost who made it. Fix: carry "who did what to which
  object" in the scene's established facts.
- **F26, wider.** The three suspects also appear under **Company → Allies**, with a ＋ to recruit them.
| 12 | Typed: Held Truth on "I made a rubbing yesterday", then Plain Seeing on palm and smear | Held Truth + Plain Seeing | 41 vs 51, success | 45 → 39 | 85 → 98 | **The GM took the correction and reconciled it:** her own fan-shaped rubbing lies on top; under it, one older straight drag across the whole leaf, too long for her palm. Now there are two smears, and only one is hers. | ~30 s |

- **F28, follow-up.** When the player states the fact the GM lost, the GM folds it in well. So the repair works, but
  only if the player remembers; the fix in F28 still stands.
| 13 | Offered choice tagged ✦ Verity: ask Quill whether she was here the night of the first cut | (Verity, as offered) | 75 vs 72, partial, "conserve (4 energy)" | 39 → full | 98 → 101, **level 2** | Quill: yes, once, the night before she found it; reading, didn't touch the page. True with something unsaid. At "before" her eyes go to the straight drag. Level 2 refills energy to 105/105 and gives a skill point and a sub-attribute point. | ~30 s |

- **F29 (P2).** Turn 13's choice was **tagged ✦ Verity**, but the telling opens *"with no craft behind it and no ground
  laid first"*, and the roll line says **conserve**, which I hadn't set this turn. Together with F25 and F27: what the
  player picks (craft and intensity) and what the GM narrates and charges don't line up. One investigation for CCode:
  log the craft and intensity sent with each turn beside what the roll line and narration show.
| — | Level Up screen: learned **Scholar's Margin** (2 pts, Quill's Cogitant craft: she surfaces a real lore fragment once a scene) | — | — | — | 3 of 3 crafts | First the list said "reasoning about your next crafts…" with four quick picks; then it redrew with reasoned picks (Scholar's Margin, Cold-Read, Standing Word, Weighed Word), each with a why. Good reasons, well written. | ~15 s to reason |

- **F30 (P2).** **The Level Up list redraws when its reasoning finishes,** and my first Learn click (on the quick list)
  did nothing: the button moved under the pointer. A player can spend points on the wrong craft this way. Fix: show the
  reasoned list only when it's ready, or keep the quick list and add the reasons in place.
- **F31 (P3).** On the quick list, **Scholar's Margin said "fills your MOVE gap"** but carries no Move tag (Reveal,
  Foresee, Open). The reasoned list's own text doesn't make that claim.
| — | Placed **+3 attribute points**: Reason 4 → 5, Insight 4 → 5, Rapport 3 → 4 | — | — | 105 → **129** max | — | Each + applies at once, no dialog. Unbearable Word (Rapport) 22% → 32% here. Health 25 → 30 came with the level. | instant |

- **F32 (P3).** Reason's button says **"+8 max energy"**; raising it took max energy from 105 to **129 (+24)**. Either
  the tooltip or the formula is off (it looks like 8 × 3).
| 14 | Typed: Weight of Truth ("you looked at the drag") + Scholar's Margin (ask for her lore, not a confession) | Weight of Truth + Scholar's Margin | 14 vs 63, success; "+8 aligned to falsehood/truth"; "the lattice crowds your signal, your craft ran at 78%" | 129 → 113 | 101 → 118 | Quill: it's a registry copyist's **voiding stroke**, one ruler's-edge pass with a lead stub that closes a finished leaf. She saw one the night she came in and left. "The people who carry both to work are in the registry." First use of the new craft paid well. | ~30 s |

- **F33 (P2).** **Quill's card and portrait disagree on who she is.** The narration says "she" throughout; the card
  says "her questions", then "it knows... it needs to KNOW", then "WHAT THEY KNOW"; the portrait reads as a young man.
  Same root as P21 (no pronoun field), but for a companion. Fix: a companion's pronouns in its record, used by the card
  and the portrait prompt.
- **F34 (P3), question.** **No moment art in two scenes,** including a crit success (turn 6, *remember · before · yet*)
  and the voiding-stroke reveal. Moment art fires only when the GM sets `imagePrompt` (app.js near 11000, at most one a
  scene). Erik expects crits to tend to make pictures. Either the GM prompt should lean toward flagging a crit or a
  reveal, or a crit should ask for one. **Needs Erik** on how often.
- **Seen and liked:** the roll line now explains itself in small print ("+8 aligned to falsehood/truth", "the lattice
  crowds your signal — your craft ran at 78%"). That's the kind of breakdown F20/F24 ask for on energy.
| — | 🔧 **Repair character** (Character screen): secondary domain The Blazeborn → **The Figurists**, with the reason recorded | — | — | — | — | Instant; "✓ secondary domain corrected → figurist"; a repair log line with my reason. Clear screen, honest rules ("repair, not wish"). Erik pointed me at it. | instant |

- **P1, repaired for Vell by hand.** The describe door's reasoning chose the Figurists (Abstract); creation swapped in
  the Blazeborn. The Repair panel took Figurist as secondary without complaint.
- **F35 (P2).** **The Repair panel can't fix a companion.** "Set a person's gender" lists only `npcRegistry` people
  (Hollin, Aske, Marr), not Quill, whose portrait reads as a man.
- **F36 (P2), answered by Erik 12-12 (by voice):** crafts from the opposite domain were opened up later, but the *initial* pick should not allow it, except when overruled for a special case like this one; Repair is that override. So: creation keeps the rule, Repair stays the escape hatch. Worth one line on the Repair screen saying it can set a pairing creation wouldn't. *(Original:)* **Repair accepts a second people that creation refused.** Creation swaps a non-neighbour
  second people for the first legal neighbour (P1's cause); Repair took Figurist straight away. Either the neighbour rule
  is real and Repair should say so, or it isn't and creation shouldn't enforce it.
- **F33, partly fixed:** Quill's record is female (gender and sex); two lines of her persona said "it". Fixed in draft
  **PR #1** (`aevi/playtest-20261212`, copy only, smoke and content CI pass). Her portrait still reads male: the
  companion portrait prompt seems not to carry the record's gender. That part is CCode's.
| — | 🗺 **Map** (first use) | — | — | — | — | Beautiful: contour ground, roads, field overlay toggles, region name. Tapping The Unblinking Stone shows its card, who Vell knows here, and **place memory** lines dated d2 from this morning's play. "Places within" lists only her room; the registry didn't exist yet. | ~3 s |
| 15 | Offered choice: take the notebook to the registry, see Marr's ruler and stub | none | 59 vs 35, failure, "**aided by Waterskin**" | 113 → 105 | 118 → 120 | **The world grew a place:** "The registry hall". Marr lays the tools out squared to the counter; they're common to every drawer. He offers "the proper form" for a closed leaf, and doesn't ask which leaf. | ~30 s |

- **F37 (P3).** **"Aided by Waterskin"** on asking a clerk to see his ruler. Same family as F8, F19, P20: what counts as
  an aid doesn't look at what the action is.
| 16 | Typed (v2.28.5): take Marr's form; lay the notebook open; Weight of Truth ("This is a voiding stroke... laid before I touched it"); Verity on his answer | Weight of Truth + Verity | 16 vs 58, success | 105 → 93 | 120 → 139 | Marr neither denies nor admits; a half-beat hesitation before "finished"; his stub rolls a finger toward his side. "He closed no page of yours." **Quill changes: The Fellow Traveler** (bond stage 2). | ~25 s |
| 17 | Offered choice (v2.28.6): quietly ask the second clerk about Marr's stub and ruler | none | 19 vs 61, success | 93 → 88 | — | The stub never leaves the counter; **the ruler was out of its drawer for an hour before the bell two days ago**, and the clerk won't say who asked for it. | ~25 s |

| 18 | Offered choice (no roll): ask Quill quietly whether the ruler's hour matches her night | none | — | 88 | — | Quill: "I was watching the notebook, and then I was watching you not watch me." Marr hasn't looked at the ruler, "which is its own kind of looking." | ~25 s |

| 19 | Typed: Unbearable Word on Marr: "You finished a column in my margin once, in my own slant, and you traced it first. You already knew where I stop." | Unbearable Word (first use) | 1 vs 48, success | 88 → 78 | 139 → 160 | His hand creases the ledger; a short exhale; "I finished one column. One." His eyes stay on the ruler's brass edge. The other clerk puts his pen down. Strong first use of the craft. | ~25 s |

| 20 | Offered choice (Haiku): press Marr gently on the one column | Weight of Truth (as offered) | 78 vs 83, success, "conserve (2 energy)" untuned | 78 → 76 | 160 → 173 | He finished it "because her hand was so easy to copy", the last page she'd left unfinished; "I thought it would help. It didn't." **The telling is weak: see F47.** | ~25 s |
| 21 | Typed (**Fable**): ask Quill at full voice whether she told him which page; Verity on her, openly | Verity | 69 vs 82, success, "conserve (4 energy)" untuned | 76 → 72 | Quill: "I never told him there were pages." True, and full of fear. She did ask Marr eight days ago what one straight line means, and let Vell think she'd worked it out: "a small vanity, not a plot." Then Marr: **"The leaf was on my counter because you left it there. You came in before opening… You weren't [back]."** Vell has no entry that puts her in the hall before today. | **~45 s** |

| 22 | Offered choice (**Sonnet**): Verity on Marr, "say it again: which morning, and what exactly did I say" | Verity | 21 vs 88, success | 72 → 62 | 173 → 183 | Two days ago, before the shutters were propped, the morning the ruler left its drawer. **Verity splits it:** the morning, the leaf and the ruler are true as far as he knows; the words he puts in her mouth are "a line someone else fixed for him." "I didn't see you go out… when I looked up the leaf was there and the door was open." The telling keeps **said and shown apart** on its own (cf. P27). | ~30 s |

| 23 | Offered choice (Sonnet): Weight of Truth, "you're repeating something you were handed; who handed it to you?" | Weight of Truth | 16 vs 76, success | 62 → 54 | 183 → 188 | Marr: "I don't have a face for it… It was a voice at the counter… I knew what you'd said… You've never lied to me in six years." The sentence arrived whole, in her cadence, with no source. | ~30 s |

| 24 | Typed combo (Sonnet, 2.28.7): walk Marr through the moment; Scholar's Margin, writing each detail as he says it; Verity over the account marking remembered vs placed | Scholar's Margin (first use) + Verity | 30 vs 67, success, aided by Traveler's Pack, Quill | 54 → 134 (level-up refill) | 188 → 201, **level 3** | "The room is remembered. The words are placed." The sensory frame is true (lamp-oil, damp ink, cold stone, and a sweetness "like a pressed flower going over"); the sentence floats on it. His hand "was on the ruler, and then it was not." Quill: "a thing laid on a table and not a thing that grew there." Quill is "her" in the GM's prose now. | ~35 s |

| 25 | Typed (Sonnet): write the true sentence on a fresh leaf and give it to Marr with a **Standing Word** (first use, learned at level 3); then ask Lyle whether the registry smelled sweet two mornings ago | Standing Word (+ Verity named in prose) | 5 vs 64, success, aided by Quill | 134 → 118 | 201 → 214 | "This is what was said. It stays said." Marr compares the leaf with the sentence he carried: "That isn't what I said you said." He keeps the leaf over his heart. Lyle confirms the sweet smell, "like a pressed flower somebody had left in a book," gone by the time the shutters were propped. **Verity reached rank 2 through use.** Two parts in one turn, both answered. | ~35 s |

| 26 | Offered choice (Sonnet): lay out what Marr, Haskett and the leaf have shown; ask Quill what a sweet smell and a placed memory share | Scholar's Margin | 84 vs 66, **failure**, aided by Traveler's Pack, Quill | 118 → 112 | 214 → 216 | Quill reaches for "the register-hall scent-ledgers" and finds "the wrong shelf". She's honest about not knowing and evasive about how much she wishes she did (a companion with a secret of her own?). Haskett offers: the smell was strongest by the cold stove, where spent leaves wait. A failure that still moves the case. One new fact, "Marr's ruler gone from its drawer for an hour", appeared without being established (the account said his hand was on the ruler, then wasn't); small F28-type drift. | ~30 s |

| 27 | **Plan a Gambit** (Sonnet): goal "find what was left among the spent leaves, and who left it"; step 1 Plain Seeing on the basket (fallback: sort by hand with Haskett); step 2 ask Haskett who's been near it, with Verity | Plain Seeing → Verity | **no roll lines shown** | 112 → 103 (plan said 9) | 216 → 238 | One leaf doesn't belong: a clean sheet in "a tall, square, hurried hand", folded in thirds, slid down the basket's side, with a tea-coloured stain beneath. The sweet smell comes off it alone. Haskett (true): someone stood there two mornings ago; the stove-door hinge, which always sticks, didn't. "Your name is written at its head." **✦ Scented Leaf Addressed to Vell**, added to the pack. Marr "has just decided not to know it". | ~40 s |

| 28 | Offered choice (Sonnet): read the leaf alone first, then decide what the others may know | Plain Seeing | 29 vs 95, success, aided by Traveler's Pack, Quill · **conserve (2 energy)** | 103 → 97 (−6 for "2 energy"; F20) | 238 → 243 | Plain Seeing finds nothing staged; the scent was dosed on after the ink dried. The leaf: "Vell. You will want to read this where no one can hear you read it. The page was not stolen from you. Do not finish the sentence. Ask who benefits from your finishing it." Below it: "Marr does not know what he carries. Neither does **she**", with "she" underscored twice. Quill goes still. | ~30 s |

| 29 | Offered choice (Sonnet): tell Haskett only that it's a warning; have him keep Marr at the counter while I speak to Quill apart | none named | 21 vs 76, success, aided by Traveler's Pack | 97 → 92 | 243 → 248 | Haskett holds Marr with dull talk of the Friday basket, as good as a lock. Quill has moved to the far end of the desk, pockets drawn tight: "Is it bad?… You went white at the stove. Not white. The other thing, careful. **Is it about me?**" | ~30 s |

| 30 | Typed, **no craft** (Sonnet): hand Quill the open leaf, keep Verity down: "I'm not going to read you. You're my friend, and I'd rather be lied to by you than check you." | none named, yet rolled | 14 vs 74, success, aided by Traveler's Pack · **conserve (3 energy)** | 92 → 89 | 248 → 261 | Quill: "It's not my hand… and I can't tell you why I said that first." "Nobody perfumes a warning. They perfume a gift, or a funeral." Then, unasked: "there's a hole in my own account, Vell. **Nine days I sat on the first cut**… none of them were ever the reason." Choosing trust over the truth-craft paid off in the companion's own story. Note: a turn with no craft still rolled and still read "conserve (3 energy)". If an uncrafted act costs energy, the roll line should say what for. | ~30 s |

| 31 | Offered choice (Sonnet): tell her you believe her; ask what she remembers of the nine days | none named | 30 vs 95, success, aided by Traveler's Pack | 89 → 84 | 261 → 266 | "Each of the nine days and none of them has anything in it… **It's all one afternoon.** The afternoon I found it, and then today. I always thought that was just me being ashamed." Quill has lost nine days, as Marr lost a sentence. | ~30 s |

| 32 | Offered choice (Sonnet): ask Quill for the last thing she remembers before the gap, word for word | Scholar's Margin | 15 vs 91, success · conserve (2 energy) | 84 → 79 | 266 → 271 | "I looked at the cut and I thought, it is not mine to ask about yet." Then nothing: "like a thread cut against a ruler." "**It stops where yours do. Remember, before, yet. Mine stops at yet.**" The cut sits "at the moment something was about to be decided." The story is converging: Vell's cut notebook, Marr's placed sentence and Quill's cut days are one pattern. | ~30 s |

| 33 | Offered choice (Sonnet): set the three leaf-endings and Quill's sentence in a row | Verity | 55 vs 61, success, aided by Quill | 79 → 71 | 271 → 276 | "remember before yet". Each cut falls "where the sentence was about to turn from noticing to deciding." Does the cutter take the decision, or only the memory of having made it? Quill: "**nobody has been stealing pages from you. They've been stealing the place you would have turned.**" The mystery's thesis, reached by the player's own synthesis. Five Sonnet turns in, the GM's grip on this thread is excellent. | ~30 s |

| 34 | Offered choice (Sonnet): page back to this morning's first entry, before the wrongness | Plain Seeing | 35 vs 93, **CRIT SUCCESS** (first of Vell's run), aided by Traveler's Pack, Quill · conserve (2 energy) | 71 → 69 | 276 → 290 | Her last line slows; the final word is "a 'w' and the start of a stroke"; "the pen was lifted, not dragged away… the stopping is yours." In the margin, a short upright tick she never uses, matching the uprights on the scented leaf. "They marked the place first." So the cut was planned and she wrote up to the mark. **No moment picture followed the crit** (F34, below). | ~35 s |

| 35 | Typed combo (Sonnet): with Quill, Plain Seeing down a row of the three cut leaves, Marr's margin and this morning's page for the tick at every break; then copy it all to a fresh leaf and fix it under a **Standing Word** | Plain Seeing + Standing Word | 34 vs 75, success, aided by Traveler's Pack, Quill | 69 → **139/139 (level-up refill)** | 290 → 303, **level 4** | Five ticks, one at every break, each in the scented leaf's hand. Quill: "**A cutter marks after. These are put in first. Like a place held in a line.**" The Standing Word seats "like a weight settling into a scale pan"; "you test it by trying to imagine the marks gone, and the imagining slides off." A combo where the second craft does a distinct, visible job: the first craft finds, the second keeps. | ~35 s |

| 36 | **Vell's own move** (typed, Sonnet): "Enough looking at cuts. I do what I'm paid to do": get the registry pay-book for two months and reconcile every entry with my name against my notebook | Verity (named in the telling) | 39 vs 69, success, aided by Quill | 139 → 132 | 303 → 316 | **Arc stage s2 reached in one move.** Twelve days back: a full copying day, full wage, in her name; her notebook has an ordinary day at the Tanner Row ledgers. The clerk's initial is "a tall, square, hurried letter", and the tick sits in the pay-book's margin. Haskett: "**We have no such clerk on the roll.**" After 35 turns in s1, a self-directed move reached s2 in one beat (P33). | ~35 s |

| 37 | **Vell's own move** (typed, Sonnet): **bait.** A letter to "the clerk who is not on the roll": "I have your five marks and your pay entry, fixed and witnessed. I will be at this counter at first light tomorrow, alone. Come and tell me what I decided, or I take the marks to the registrar." Fixed under a Standing Word, slipped into the pay-book at the paid day, book shelved as found | Standing Word (+ Verity in the telling) | 15 vs 51, success | 132 → 116 | 316 → 337 | "The words stop being a threat you could soften later and become a statement that cannot be quietly revised." Marr "does not look toward the shelf at all. That is a thing to remember." The antagonist now has to act. | ~35 s |
| 38 | **⏹ End this scene (12 beats)**, first use | none | none | 116 | 337 | "Scene closed — 12 beats written into your chronicle." A clean closing beat; Quill pockets the evidence. It works and is a good tool. Its label counts only beats since the last reload or scene start: Vell's scene in the registry ran well past 12. | ~35 s |
| 39 | **Sleep (+44 energy, 8h)**, first use | none | none | 116 → 139 | 337 | A barred room over a chandler's; she writes the day and reads it aloud "so the page has heard you"; Quill keeps watch. Nothing cut overnight, and Quill lost no minutes. Waking to grey light, a registry bell counting: the meeting is now. **The header reads "Day 3, deep night"** while the prose is first light (F71). Day 1 → Day 3 from one 8-hour sleep also looks off. | ~35 s |

| 40 | Typed (Sonnet): Quill watches the lane; take the pay-book before anyone can, and read it with Plain Seeing: is my letter there, opened, anything new? | Plain Seeing | 34 vs 95, success, aided by Traveler's Pack · conserve (2 energy) | 139 → 134 | 337 → 342 | **The antagonist answered.** The book sits "a finger's width off the angle you left it at"; the letter is unopened, its Standing Word holding; a thumb-smear on the shelf lip, and on the next page a new line in the tall square hand, ink still tacky: "**Not at the counter. Where the leaf was cut.**" The bait worked in two beats. The telling opened "You do not wait for the dark to thin", following the header's "deep night" rather than the previous beat's grey light (F71 confirmed: the header's clock steers the GM). | ~30 s |

| 41 | Offered choice (Sonnet): take the pay-book and the challenge leaf to my own room, where the first cut was made | none named | 45 vs 35, **partial**, aided by **Waterskin** (F37) | 134 → 127 | 342 → 345 | The book is "heavier than a ledger should be". Her door is barred from outside, unused, but the shutter with the backed-out eye-screw is closed "a hair differently", and the room holds the faint pressed-flower sweetness. The partial shows up as the weight and the doubt, not as a stall. | ~30 s |

| 42 | **Vell's own move** (typed, Sonnet): step in, book on the cutting table, Plain Seeing on the room; no lamp; sit facing the shutter, Quill at the door; "I'm here, where the leaf was cut. You asked. Come and tell me." | Plain Seeing + Standing Word (in the telling) | no roll line | 127 → 114 | 345 → 358 | The eye-screw is turned back in; one blue notebook stands "a finger's width proud". Then the shelf creaks and **the antagonist appears**: "**You came to the room. Good. I was not sure you would.**" Plain Seeing shows the scent "laid over the person, not worn by them, like a hand drawn across a leaf to void it." Quill knows the hand and isn't saying so. From "where's the plot?" to the confrontation took six of the player's own moves. | ~35 s |

| 43 | **Vell's own move** (typed via the new **"Do it"** button, 2.29.0): "You have it. I'm not asking you to tell me what's on it. Put it on the table, and I'll decide what to do with it myself, this time with my eyes open." | Verity | 13 vs 75 "why?", success | 106 → 101 | 371 → 382 | "I kept it. I would not have burned it." A single folded leaf, "worn as if it has been opened and shut many times", laid a hand's width from hers. **Arc stage s3 reached** ("the page itself — found, unread, in the hand of someone who loved her enough to hide it"). The routes (read, burn, copy) are now live in the fiction. No outcome card appeared yet (P33 item 3). | ~25 s |

| 44 | Offered choice (Sonnet): open the folded leaf and read it by Plain Seeing, line by line | Plain Seeing · 3 energy | 19 vs 95, success, aided by Quill | 101 → 98 | 382 → 393 | The hand is hers; the ink is as old as its date; "whoever stopped here was writing, not interrupted." It ends: "**before you remember, and then**", with a pressed ghost of the next word and no ink. Quill: "It's the same stopping place. It's always the same place." The telling began to offer the ghost word as the next thing to chase, the swirl starting again, so the next move declined it on purpose. | ~25 s |
| 45 | **Vell's ending, her own move: COPY** (the arc's third route). Don't chase the ghost word; "that was hers to leave unfinished." Light the lamp; copy the page into a new blue notebook exactly, the stop drawn as an empty bracket; date of the cut and today's; shelve both; Standing Word: "two books from now on… no more marks… If I want to stop, I'll stop where I can see it." | Standing Word + Plain Seeing | 56 vs 91 "why?", success, aided by Quill | 98 → 144/144 (level-up refill) | 393 → 424, **level 5** | "So the new page holds exactly what the old one does, including what it does not say." The clerk: "Then I have nothing left to mark. I would still want to know, when you wake and cannot say what happened." Quill: "Vell. You still haven't asked their name." **The arc's ending was played, but the game recorded none of it.** On origin after the save: `personalArc` has no status, stage or outcome; the quest "The Missing Page" is still active; no outcome card, no route effects (+100 XP, blazeborn +2, codex fact). Exactly P33 item 3. | ~30 s |

| 46 | (2.29.1) Offered choice: ask the clerk's name, with Verity listening | Verity · 5 energy | 44 vs 95, success | 144 → 139 | 424 → 432 | The telling stops at Vell's question ("Now the name… Who you are."), yet the next options and the Who's-here list already say **Sennet Pennock**. The name was revealed by the sidebar, not the story (F75). | ~25 s |
| 47 | Offered choice: answer the clerk's request: "When I wake with a gap I cannot account for, I will tell you… plainly, in person, that morning." | Standing Word · conserve, 3 energy | 74 vs 95, success | 139 → 136 | 432 → 437 | "You mean it narrow, and it holds narrow. It binds you to the telling and to nothing else." A good last promise. | ~25 s |
| 48 | **Ending recorded by hand (CCode's fallback):** Quest Log → The Cut Page → "Mark this stage met" ×3 → the Resolve section appeared → **Copy** → the game's own box: "Resolve 'The Cut Page' as 'Copy'? This is permanent and changes the world." → Resolve it | none | none | 136 | 437 → **497** | **Resolved.** On origin: quest "The Cut Page" status `resolved`; the codex fact ("keeps two notebooks now…") is present; the quest panel reads "no undertakings yet — the valley will provide" and "Quest Log — 1 done". XP rose **+60**, where the outcome lists `xp: 100`; worth a look (scaling, or a partial pay?). | n/a |

| 49 | Typed: write up the day in both books; leave Pennock the room; set out with Quill for Harmonic Heights' lower terrace, where "a lawspeaker is asking for a Verist to read his seal" (so the two characters can meet) | none | no roll | 136 → 149/149 (level-up refill) | 497 → 512, **level 6** | The blue book gets the plain account; the second book "a single line and the date, and a bracket where the next gap will go." The GM folded the lawspeaker in as something she "heard last week". Quill is talking again, about "what a seal can lie about": "asking you a question rather than guarding one". **No travel card** for a "long walk hubward", where Klee's Millbrook got an 86-day card. The engine's journey gate isn't consistent about narrated departures (cf. F53, F72). Vell carries off the registry's pay-book unremarked. | ~30 s |

| 50 | Offered choice: walk the hubward road and ask Quill about seals and lawspeakers | none | no roll | 149 | 512 | Quill, lit up: "a lawspeaker's seal is not one thing… the standing seal, which is a spoken form fixed to the physical mark… the mark is only the receipt." A lovely beat. **But the engine never moved her**: the header still says "Vell's copyist's room", and the clock still says "Day 3, deep night". | ~30 s |
| 51 | Typed, to test the journey gate: "Travel to Harmonic Heights — Lower Terrace." | none | travel card | 149 | 512 | "a place you have not heard of, hubward and widdershins from here is about **268 days** away… by way of Axis Gate · 135 rations… 264 nights in the open… The Sunken Choir (perilous)." Chose Stay here. **The two characters can't meet by walking**: nine months apart. Meeting needs a waygate, the party/shared-scene door, or a nearer point. | n/a |

| 52 | Typed (own move toward a meeting, after Erik's waygate hint): "the road says nine months… How do people actually get there: the waygates?… Direct Path to find the real route" | Direct Path (first use) | 82 vs 58 "why?", **failure** | 148 → 145 | 512 → 512 | Direct Path finds nothing in the dark ("Ground that you cannot see into does not answer a craft that reads what is there"). Quill: the Verists' waygate stands in **Plainyard**, "a plain sign on it giving its own failure rate… the most honest object I had ever heard of." | ~25 s |
| 53 | Offered choice: turn back to Plainyard and read the failure-rate sign | none named | 73 vs 95, success | 145 → 140 | 512 → 519 | Two stones and a lintel; a board: the failure rate, and "counted, not estimated." A keeper sweeping rain. Header still "Vell's copyist's room" (F48). | ~25 s |
| 54 | Offered choice: ask the keeper who may pass, and the cost | none named | 31 vs 71, success | 140 | 519 | "**The price is not coin. It is the sentence.** Say your destination plain, and say the reason… People have stood in this yard until dusk rather than finish that sentence." For a woman whose arc was about unfinished sentences, this is perfect. | ~25 s |
| 55 | Typed: Quill agrees; Held Truth on herself; the whole sentence: "I go to Harmonic Heights… to read a lawspeaker's seal, because a word under a seal deserves someone who will hear it without softening it. That's the whole sentence, and I'm finishing it." | Held Truth | travel card | 140 | 519 | **The engine now says "Harmonic Heights is about 1.1 days away… by way of The Unblinking Stone"**, where minutes earlier "Harmonic Heights — Lower Terrace" was 268 days (F81). **Set out now.** | n/a |
| 56 | (setting out) a world event at the gate | none | none | 140 | 519 | Something "large… attending to you the way you attend to a line in a ledger you have not yet read" lies over the yard for one breath. Quill: "Oh, I wasn't looking." The keeper watches Vell's face, not the place. The header still reads "Vell's copyist's room · Day 3, morning". Whether she is on the road isn't shown. | ~25 s |

| 57 | Typed: write "At Plainyard, something was there. I could not say what." in the second book; go through the gate to the Heights | none named | 82 vs 95, success, aided by Quill | 140 → ≈ | 519 → ≈ | Quill: "That's the right amount of it. Not more." The keeper (now named **Ansel Brae Tollen**): "**The gate takes what's true, and you've said it twice.**" Vell steps through: "only a change in the weight of the ground", and the road to the Heights opens. The waygate is crossed in fiction; the header now reads "The Unblinking Stone". | ~25 s |

| 58 | Offered choice: take the Direct Path and read the real route to the Heights | Direct Path · 3 energy | 91 vs 95 "why?", **CRIT SUCCESS** | (≈) | (≈) | A dry culvert line across the slope, "about a third shorter"; Quill: "that's a culvert line, someone cut that to shed the melt." The Heights terraces "close enough to count the stilts of Greywater." Half a morning saved. **No moment picture on this crit either, on 2.29.1** (CCode's F34 note says "a critical success always gets its picture"): the visible images are Vell's portrait only, and the scene banner is gone. The header reads "Vell's copyist's room · in The Unblinking Stone" again, so the engine never moved her through the gate (F77). | ~30 s |

| 59 | Offered choice: go down to the lower terrace and ask openly for the lawspeaker | none named | 22 vs 95, success | (≈) | (≈) | "He's been sitting on the bench outside [the Warden Council's hall] since the rains started… Says the seal is for the one who comes." | ~30 s |
| 60 | Typed: go to the bench; ask his name and whose seal it is before reading anything | none named | 25 vs 85, success | (≈) | (≈) | "**Corvin Aldertide**, lawspeaker of the lower terrace… The seal is a standing seal, and it is in dispute. I hold it. I do not own it." So the GM **invented its own lawspeaker** for Vell, while Halvard, a real player's lawspeaker on the same lower terrace asking for a Verist, sits in Orsolo's reading room one beat away in his own story (F82). | ~30 s |

| 61 | 2.29.1 → "→ Arrive at Harmonic Heights" (a pending arrival from the gate beat) → a journey card ("about 1 day on foot") → **Set out** | none | none | (≈) | → 547 | **On the road: a fight offer**, "the kept hunger" (threat 16 vs 88, "not a fight"). Took it to see the contest screen: a sense row (True Ground, Held Truth, Plain Seeing, Scholar's Margin, Verity, Direct Path; each with tier, cost and "likely", "little meaning −24"), then **Break away**; it let her go. Arrived as "**Harmonic Heights**" (F83). | n/a |
| 62 | Typed: "Travel to Harmonic Heights — Lower Terrace." (from where she arrived) | none | travel card | (≈) | (≈) | "about **269 days** away… by way of Axis Gate." She arrived at a minted copy of the Heights, not the real one (F83). Stay. | n/a |

- **F47 (P2), Haiku telling quality.** Turn 20 shows three failures the Fable turns don't: third person ("without
  looking at Vell"), **script-style dialogue** (`Marr: "I thought it would help."`), and a **meta sentence** that
  narrates the design ("What has changed is that he has now given a reason…"). With F45 (person slips) and F46
  (places merged), Haiku is fine for short beats but drifts on a long scene. Fable turn 21 was the strongest beat of
  the session.
- **Fable stretch (one in four), 11:38 CST:** Game master's telling set to **Fable** on the models page for turns 15
  and 21. Tellings ~45 s against Haiku's ~25 s. **Sonnet from 11:41 CST** (the family's original setting): ~30 s, prose close to Fable's, no drift seen in two turns.
- **F46 (P2), continuity (Haiku).** In turn 18 Quill says *"I came in around the second bell. **The stub was on the
  counter then.**"* "The night she came in" is her one night visit to **Vell's room**; the stub lives on **Marr's counter**
  at the registry, where she wasn't. The telling has merged the two places. The scene facts hold both; the GM should be
  told which place each fact belongs to (same root as F28).
- **F43 (P3).** Quill's bond-stage card reads *"The guardedness gone — she share the real question now, think out loud in
  your presence, trust you..."*: the stage text was written for "they" and the pronoun swap left the verbs unconjugated.
- **F44 (P2, corrected).** Erik: the stale-build banner **was on the play screen too**; I missed it. So the warning works. What remains: saves were held for 38 minutes (10:44 → 11:22) until reload, and the Characters row shows build wording (P16). **A deploy stopped Vell's saves going up for 38 minutes.** v2.28.6 went live while the tab ran
  2.28.5; from then on every save was refused (`GH_STALE_BUILD_…`), and nothing on the **play** screen said so. I only saw
  it on the Characters screen ("⟳ A newer build is out… nothing it writes will go up until it reloads") and on Vell's
  row, in build wording (P16). Origin shows Vell's saves at 10:44 and then 11:22. Nothing was lost (the tab kept a local
  copy and sent it after reload), but a family member who plays on without visiting Characters would lose a session if
  the tab closed. Fix: the stale-build banner belongs on the play screen, above the choices; P16's player wording.
- **Two tabs, two players (Erik's idea) works:** Klee in one tab, Vell in the other, both saving to origin within a
  minute of each other after the reload.
- **v2.28.6 regression check (What's new, "5 fixed"):** **P1 fixed** ("Describe yourself gives reasons that match": the
  second people now neighbours the first) and **P4 fixed** ("A new player starts on their own page"); also an empty GM
  reply now offers Try again, and an unsaveable character says so. CCode is working the queue.
- **Model swap for playtesting (Erik, 12-12: "no one else is [playing], so swap models as needed").** At 11:12 CST the
  models page (feedback.orkstrtdkaos.com/models → Singularity) had **Game master's telling** on Sonnet 5.5; I set it to
  the page's own recommendation, **Haiku 5.5** ("Use this"). Everything else unchanged (Rich telling, Tell it again,
  Chronicle entry, Biographies and World turn stay on Fable; Codex judgement pinned to Fable). **To restore:** Game
  master's telling → Sonnet. Turns from here on in session 4 are Haiku tellings unless marked; Fable about one stretch in
  four. The page's estimate: Haiku about $2.35 a month for this task against Sonnet's $45.89.

---

## Session 3 — 2026-12-12, 09:15 to 09:40 CST · v2.28.5 · my own Chrome tab, desktop (1264 px) plus 390 px and 768 px frames, family key

Played from the claude.ai side at Erik's word ("please proceed with your playtesting of Vell. don't forget about impeccable skills on the various UI screens"). Erik's own Vell tab was open at the same time; I told him to reload it before playing on.

| # | Where | What I did | What I got | Time | Read |
|---|---|---|---|---|---|
| 1 | Character sheet | ✎ Appearance: rewrote Vell's form to say what she is ("A woman in her early thirties… grey-blue eyes… ash-brown hair pinned up with a pencil… ink stains…") | A new portrait, a calm woman in a blue collar, with a Pollinations mark | ~8 s | The old one read as a ghoul from a thumbnail. Her save has **no gender, pronouns or age**, and the old form was all narrow, uneasy words. **There is no pronoun field for a player's own character**; the form text is all the painter gets. |
| 2 | Character sheet | ↻ New portrait, three scenes | 1: plain portrait (Pollinations). 2: at her desk by lamplight, writing in a blue notebook (no mark; I think Cloudflare). 3: a rain lane, **black hair**, cold face (Pollinations) | ~10 s each | Kept 1 and 2 with "what I like" words; pinned 2; deleted 3. Pollinations ignored the description more often. **Nothing tells a player, or me, which service drew a picture.** |
| 3 | Keep this look / Discard | Pressed them | Keep opens a **browser prompt box**; Discard opens a **browser confirm box** | — | The same kind of box as P8. They stop a screen reader and the browser extension cold. |
| 4 | Play | ✦ Plain Seeing on the strip in the binding | d100 4 vs 42, success, "aided by Traveler's Pack, Quill". The cut was pulled **upward**; Vell never cuts that way. "Then it wasn't you." | **30 s** | The best beat so far. The roll line says the **pack** helped her read a strip of paper (row 7). |
| 5 | Play | Check the latch and shutters | Latch home from inside, unmarked; one shutter's eye screw backed out, maybe wear | **32 s** | Good ambiguity, honestly held. |
| 6 | Play | Check my own hands and sleeve (no roll) | Fresh paper dust on her right cuff, in a band the width of the gutter | **26 s** | The mystery turned on her, from her own hand. Quill's line ("choosing her words carefully and hoping you'll let her") is lovely. |
| 7 | Play, Ask GM | "Why did my Traveler's Pack aid the roll?" | **"Your Traveler's Pack doesn't aid rolls… If a roll showed a bonus from the pack, that would be a mistake on the sheet"** | **25 s** | **The GM contradicts the engine's own roll line.** The pack's `bonusTags` include `careful`, which matches any careful intent, reading included. The answer also appeared **above** the newest narration instead of after it. |
| 8 | Inventory | Opened, opened the Waterskin | Pack and Waterskin; the waterskin's icon is a pencil and its picture is a jar | instant | A copyist whose whole story is notebooks and a blade carries neither. |
| 9 | Feed | Opened | Six entries, every one "A charged moment from an intenser scene — softened for your rating." | ~3 s | For this player the feed has **nothing to read**. |
| 10 | Quest Log | Opened | Available: "The Cut Page". Active: "The Missing Page" | instant | **The same mystery offered twice.** "from Vell herself" is drawn at **1.14:1** contrast, near invisible. |
| 11 | Map & Rest | Looked for the map | Collapsed, at the bottom of a long left column, below Items and Who's here | — | Took me three tries to find. |
| 12 | Map | Opened | A beautiful contour map, gold ring on Vell | ~3 s | The sticky Back sits over the region's title. The legend reads like a design note ("EVALUATED at every point, not washed between the places"). |
| 13 | Library | Opened | Twelve tabs in two rows; long full-width lines | instant | **Raw markdown shows**: "**walking around" and "---" in the text. |
| 14 | Settings | Read | "Scene & item art: Generate — also create missing art (Pollinations, free)" | instant | **Stale:** Pollinations charges now, and our own service draws, with Cloudflare behind it. |
| 15 | Feedback | Opened, Cancel | Clean, one box, three kinds, "what will be attached" | instant | The best-made small screen in the game. Cancel takes a second or two to answer; nothing says it is working. |
| 16 | 390 px and 768 px frames | Loaded Vell side by side | One column, no sideways scroll (the session 2 overlap is gone) | — | **On a phone the scene starts 2,538 px down and the first choice is 3,784 px down: four and a half screens of character sheet before the game.** At 768 px it's 3.4 screens. |

## The interface review (Impeccable's audit and critique lens)

⚠️ DEGRADED: single-context (no reviewer agent was asked for, and the Impeccable detector did not run; I read its playbooks from github.com/pbakaus/impeccable and applied them by eye, plus a small script in the page that measured contrast, target sizes and fonts). Not checked: performance, theming tokens, keyboard order, screen reader.

**Mode:** Operate (a player completing turns) for play, map, inventory and quests; Read for the Library.

**Health, the parts I measured:**

| Dimension | Score | Key finding |
|---|---|---|
| Accessibility | 2 / 4 | 13 low-contrast texts on the play screen (worst 1.26:1); 32 of 64 controls under 24 px; smallest text 9.5 px; three browser dialogs |
| Responsive | 1 / 4 | No overflow at 390 px, but the game itself is four and a half screens down on a phone |
| Performance | not checked | Turns take 25–32 s, which is the model, not the page |
| Theming | not checked | Eleven font sizes on one screen (9.5 to 24 px) hint at no type scale |

**Cognitive load, play screen:** fails single focus (the scene competes with a dense sheet that's always open), chunking (the abilities block alone is 7 crafts × 5 lines), minimal choices (four choices, a free box, Act, Act, Ask GM, Plan, Post to feed, Tell it again, all at the decision point) and progressive disclosure (rank, practice and training lines for every craft, all the time). **4 of 8 fail: high.**

**What works, and should stay:** the narration is the product, and it is very good. The roll line is honest and readable. The choices carry their odds in words ("This could go either way", "This feels reckless"). The Feedback screen is a model for the rest. The map is the most beautiful thing in the game.

### Findings, most severe first

- **F1 [P1] The game is buried on a phone.** Play screen, below about 900 px. The whole character panel stacks above the scene. *Fix:* scene first on narrow screens; the sheet behind a Character tab or a drawer. (`/impeccable adapt`)
- **F2 [P1] Text you can't read.** Play screen: the NEUTRAL badge at 1.26:1. Quest Log: "from Vell herself" at 1.14:1. Ten more meta lines at 4.2:1, all at 10–12 px. WCAG 1.4.3. *Fix:* lift the meta grey to 4.5:1 or more, and never put text in the badge's own background colour. (`/impeccable polish`)
- **F3 [P1] Targets too small to tap.** Play screen: 32 of 64 controls under 24 px (ⓘ 16 px, attribute raises 18 px). WCAG 2.5.8. *Fix:* 24 px minimum hit area, 44 on touch. (`/impeccable adapt`)
- **F4 [P1] A feed with nothing in it.** Family Feed: every entry is the same softened placeholder. *Fix:* show the softened telling itself, or hide what's above the player's rating and say how many were hidden. (`/impeccable onboard`)
- **F5 [P2] Delete sits next to Play.** Your Characters row: the trash control is a few pixels right of Play, and both are small. *Fix:* move delete into a menu or a sheet, away from the primary action. (`/impeccable harden`)
- **F6 [P2] Two buttons called Act.** Action bar: the mode toggle and the submit share a label. *Fix:* the submit says what it does ("Do it"), or the toggles become tabs. (`/impeccable clarify`)
- **F7 [P2] Raw markdown in the Library.** "**walking around", "---". *Fix:* run the guide text through the same renderer as the rest. (`/impeccable polish`)
- **F8 [P2] The GM and the engine disagree about the pack.** Rows 4 and 7. *Fix:* the GM should be handed the roll's own aids; separately, `careful` on a road pack shouldn't match reading. (rules, not design)
- **F9 [P2] Map is hard to find.** Collapsed at the bottom of the left column. *Fix:* a Map button beside Character and Inventory. (`/impeccable layout`)
- **F10 [P2] One mystery, two quests.** "The Cut Page" offered while "The Missing Page" is active. (engine)
- **F11 [P2] Stale settings copy.** "(Pollinations, free)". *Fix:* say what draws now. (`/impeccable clarify`)
- **F12 [P2] Browser dialogs.** Keep this look (prompt), Discard (confirm), Appearance (prompt), New portrait (prompt and confirm), + New player (prompt). *Fix:* in-page dialogs. Same as P8. (`/impeccable harden`)
- **F13 [P3] The Ask GM answer lands above the newest beat.** *Fix:* append in time order.
- **F14 [P3] The map's Back overlaps the region title; the legend is written for us, not players.** (`/impeccable clarify`)
- **F15 [P3] Inventory art doesn't match.** Waterskin: pencil icon, jar picture; the copyist has no notebook or blade.
- **F16 [P3] Two clocks in one line.** "since world-day 165 … 2 hours ago" on Vell's day 1.
- **F17 [P3] Eleven font sizes on the play screen.** A type scale of five or six would calm it. (`/impeccable typeset`)

**Order I'd take them in:** F1 and F3 together (`adapt`), then F2 and F7 (`polish`), F4, F12 (`harden`), the copy fixes (`clarify`), and `polish` last.

---

## Session 2 — 2026-12-12, 08:50 to 08:55 CST · v2.28.5 · Erik's Chrome, a narrow window (528 px), family key

The live check after the fixes, and Vell's first real turn.

| # | Where | What I did | What I got | Time | Read |
|---|---|---|---|---|---|
| 1 | Front door | Reloaded | "Updated to v2.28.5 — 4 fixed since you last played", What's new, Dismiss | 5 s | The banner works. The first reload still served 2.28.4 for about a minute after the push. |
| 2 | Who's playing | Chose Aevi | "Last played here: Vell Saumblau · Vell Saumblau" | instant | Both Vells show. The second is the orphan from the double Begin. |
| 3 | Roster | Looked | The real Vell's row reads: "not going up: GH_STALE_BUILD_characters/player-8q2q06/char-mxkh6igz.json: this tab runs 2.28.3 and 2.28.4 is deployed — it must reload before it writes" | — | **Build wording on a player's screen**, and stale: the tab had already reloaded. A player needs "Reload to keep saving", or nothing. |
| 4 | Play | Pressed Play on Vell | The scene, resumed, with four choices | 6 s | Good. One choice was the move I was about to type: ask Quill for a soft pencil and lift the impression. Marked "This feels reckless." |
| 5 | Play, narrow window | Looked for the action box | **The choices are drawn on top of the left column** (over Company, Companions, Items), and the clock stamp floats over the Items row | — | **Layout break at about 530 px wide.** The two columns should stack. Typing into the action box did nothing because it was off-screen and never took focus. |
| 6 | Play | Took the pencil choice | "d100: 91 vs 35 — failure · aided by Quill". Vell greys the whole leaf in one pass and loses the impression | **about 30 s** | The roll line is clear and honest. The failure is written from who she is ("your hand is too heavy", after Quill's "you press hard when you write"). I have destroyed my own best evidence on turn one, and I think that's a better story than the one I planned. |

**Checked live in this session:** the telling came back whole on the first ask, one call, no second try. The console read
`model=claude-sonnet-5-5 (asked claude-sonnet-4-6) stop=end_turn out=1874`. That is the helper and the honest log both
working.

**Still not checked live:** the weave (biographies on Fable 5.2), a brand-new character's opening and its timing, and
the Begin guard. Those need a second character made on purpose.

---

## Session 1 — 2026-12-12, 07:48 to 07:55 CST · v2.28.3 · Erik's Chrome, desktop, family key

From the front door to the first scene: about seven minutes, of which about two and a half were waiting on the model.

| # | Where | What I did | What I got | Time | Read |
|---|---|---|---|---|---|
| 1 | Front door | Opened the site | "Exesa is turning…", then "Who's playing?" with six names | 4 s | Fine. **"Drizzy" is listed twice.** |
| 2 | Who's playing | "+ New player" | A browser prompt box, "New player name:" | instant | Works. It is the only browser prompt I met; it looks unlike the rest of the game and can't be styled or read aloud. |
| 3 | After naming | Typed "Aevi" | "Aevi's characters. From the shared world… No characters saved for this player yet." Two buttons: "← Other players", "This device's roster" | instant | **Dead end for a new player.** I had to guess that "This device's roster" leads to New Character. The code sends a new player straight to the roster, so something redrew this screen after; I haven't found what. |
| 4 | Roster | "New Character" | The opening film, full screen | instant | Good. |
| 5 | Opening film | Watched two shots, pressed Next, then Skip | Earth with city lights, lines running between cities, "Then the minds we made began to make minds. We called it the Singularity." Skip goes to the title card, then Begin | 20 s watched | The globe and the captions are lovely. Pause, voice, Next and Skip all worked. I skipped most of it; I owe it a full watch with the voice on. |
| 6 | Three doors | Chose "Describe yourself" | Name box and a "Who are you?" box with two good examples | instant | The three doors are clearly told apart. "The gentlest door" is a good line. |
| 7 | Describe yourself | Wrote five sentences, "Show me where I land" | "Reading the circle for who you are…" then the Great Circle with three peoples, what each closes, born-as, background, form, companion, and a list of what isn't a domain | **about 30 s** | The best screen so far. It read "bad at lying" as already covered by Verist, and it named the day the closed door will cost her. **But the second people disagreed with itself:** the heading and the wheel say The Blazeborn (Light), and the reason under it is about abstract marks and "Formcraft", and says "Figurist closes Mason". The reasoning chose Abstract; the record got Light. |
| 8 | Great Circle (adjust) | "Adjust on the circle" | The same three, "Closed to you: The Veilwrights, The Umbrals", Redo and Next | instant | I didn't try moving anything. Owed. |
| 9 | What are you made of? | Moved one point from Physical to Mental | Four rows, 1–4 each, a warning that even across the board "is a choice, not a default" | instant | Clear. **It started at 3/3/3/3 with nothing pre-set from my description**, though the description plainly said what she was good at. |
| 10 | What have you learned? | Took two of the five suggestions | Five crafts already mine by right, six optional "shapes", five suggestions each saying which gap it fills, the wheel, "or as a list (164)", and a plain-words summary of what the build can and can't do | instant | A lot on one page, and all of it useful. "No way to move — a real choice, not a mistake" is exactly the right tone. **One craft's hover text says "Declare this in the sense slot"**, which is build wording. After I picked one, the suggestion list reshuffled under my cursor. |
| 11 | Who walks with you? | Kept Quill | Nine companions, a description of the chosen one, a name box, "Begin alone" | instant | Quill was pre-chosen from my description, with a reason. One companion is named Aevi (a swarm of nanite-motes). I let her be. |
| 12 | Story | Filled three of six fields, pressed "✦ Weave in the valley" | "The weave slipped (NO_JSON_FOUND) — write it by hand or try again." Tried again: the same | **25 s each, twice** | **Broken.** See "What was wrong" below. I wrote the rest by hand. The six fields start empty even though I had just described her. |
| 13 | Story | "Begin in The Unblinking Stone" | The closing film (four shots), then the story form again for some seconds, then the play screen | **about 90 s to the first scene** | I looked away for 20 s, missed the film, saw the form still there, and pressed Begin again. **That made a second Vell and ran a second opening.** |
| 14 | First scene | Read it | Rain, the notebooks in blue, the cut leaf. Quill: "Footnote: you press hard when you write." The ruts of the missing page in the facing leaf. Silas Weir's name on the cistern notice | — | It took what I wrote and added the one thing I hadn't thought of. It also put Erik's game from yesterday on my wall, in a Verist hand. A "While you were away…" box sat above it, on a character one minute old. |
| 15 | Play screen, left column | Looked | Portrait already drawn, health and energy, seven crafts by family with chance "here", a quest ("The Missing Page"), Quill at bond 0/10, items, who's here | — | Dense but legible. Each craft shows its chance in this place (18% to 32%), which is low enough to make a new player nervous; I don't know yet what those numbers feel like in play. |

### What was wrong underneath (rows 12 and 13)

On 12-11 at 10:00 Erik moved Singularity's tasks to newer models on the models page: the telling to Sonnet 5.5,
biographies to Fable 5.2, and so on. Nobody had played since. Those models think before they answer unless told not to,
they refuse the "don't think" setting the helper sends, and the helper's fallback then sent the request with thinking
fully on. Thinking counts against the space the game allows for an answer, so:

- the biography ran out of room both times (1,024 tokens, most of it thinking);
- the first opening ran out at 8,000 tokens with no answer in it at all. **What made the opening land after that is unknown.** I wrote here that the game's own retry did it; CCode pointed out that the retry at the time quoted the empty reply back, which is an error, and that Vell's save holds a complete structured opening the prose fallback doesn't produce. Two creations were running at once, so the console lines may be interleaved in a way I misread.

The console said `model=claude-sonnet-4-6` throughout, because that line printed what the game asked for, not who answered.

### Fixed in v2.28.4 (branch `aevi/first-ten-minutes`)

- Begin makes one character, once; a holding screen sits under the closing film.
- The weave has room (2,400), and any structured answer that is cut off is asked for once more with twice the room.
- An empty or cut-off telling is asked for again cleanly; it used to quote the empty reply back, which is an error.
- The console names the model that answered, and says "ran out of room" when that is what happened.
- `sceneSummary` no longer logs "no op for — discarded" on every turn. It is read on every turn.
- A player's own empty character page has a New Character button.

### Fixed in the model helper (rating-apps, branch `aevi/least-thinking`)

- It asks each model for the least thinking it allows, gives a changed model more room, and tries once more if the
  answer is still cut off.

### Reviewed (12-12, a fresh read-only reviewer in CCode's role) and corrected in v2.28.5

It found six things I had wrong and four it suspected. Fixed:

- The helper's extra room for a model that can't stop thinking only applied once the Worker was warm. It now knows
  those models before the first call.
- A failed second try counted the first call's use twice. Counted once now.
- The release note said the second try covers "every place the game asks for a structured answer". It doesn't (three
  calls and the ask channel go another way). The sentence is gone.
- "Only on your own page" for the New Character button was always true; the screen has already switched to that
  player. The dead condition is removed.
- A weave still out when Begin is pressed could redraw the form over the first scene. It is dropped now.
- If making the character throws, Begin works again instead of going dead.
- A second ask is skipped when there is no more room to give (it was the same ask, paid twice).
- The other apps keep each model's own effort; only Singularity asks a thinking model for low effort.

Left as it is, and why: retries can still stack (the helper once, then the game once, then the prose fallback) when a
reply stays cut off. Each layer is needed for someone: the helper for family play, the game for a player on their own
key. Worst case is bounded and now logged.

**Row 3, corrected twice.** I first called it a stray redraw, then "by design". CCode checked: the automatic lookup is
for a known player on a new device, and "+ New player" has a fresh key that can't have saves, so the page always comes
back empty. It is a bug. In his pass.

### Reviewed by CCode (12-12, `po/CCODE_20261212_review_of_742442b.md`), re-checked at 2.28.5

He ran the full suite (31 of 33 green; the two reds are the ones that were red before me) and confirmed the main fixes
work. Still wrong, and going into one pass of his: an empty telling handed over as a good one; my "no more room" check,
which can never fire because the game can't see what the helper really asked for; the new-player page; a failed Begin
that says nothing and lists a character that wasn't saved. He also found the cause of P1.

### Not yet checked

- Neither fix has run against the live models. The helper was tested against a stand-in that follows the documented rules.
- The largest suite (`how_it_works`) runs out of memory in my workspace before it finishes. The part that ran is green
  except two checks that read live saves and were already red on main.

### Left behind by this session

- An orphan first Vell (`char-mxkh5ytu`) in this browser's storage and in my player's list. To remove.
- Vell's first scene holds two openings (two turns, nearly the same).

---

## The backlog (bigger than a quick fix; for Erik and me together)

| # | Found | What | Why it's bigger |
|---|---|---|---|
| P1 | 12-12 | **The describe door and the record disagree.** The reasoning picked Abstract for Vell's second people; the build got Light. | **Cause found by CCode:** the prompt never says the second people must neighbour the first (it says it of the third, which is free); an illegal pick is swapped for the first legal neighbour; the card shows the new name over the old reasons. Of 528 pairs the prompt allows, the engine accepts 48. **Ruled (Aevi):** fix the prompt, and if the pick is still illegal ask once more with the legal list. I write the prompt lines; CCode builds it. |
| P2 | 12-12 | **Describing yourself should carry forward.** Attributes, and the six story fields, start blank after a five-sentence description. | The describe call would need to return them, and each later screen would need to accept a draft. |
| P3 | 12-12 | **The wait for the first scene.** About 90 s from Begin, 30 s for the circle, 25 s for a weave. Part was the model fault above; I'll re-time after the fix. | If it is still long: a streamed first scene, or the opening written while the closing film plays. |
| P4 | 12-12 | ~~A new player lands on a "shared world" page.~~ **Answered 12-12:** by design (it looks for saves from another device); the page now offers New Character. | Open question for Erik: should a brand-new player skip that page entirely? |
| P5 | 12-12 | **"While you were away…" on a newborn character.** | Whether a new character should hear the world's news at all, and in what words, is a design choice. |
| P6 | 12-12 | **Chances of 18–32% on every starting craft.** | A balance question; I need to play before I have a view. |
| P7 | 12-12 | ~~Two players named "Drizzy".~~ **Made one, 12-12** (Erik: "move the character over and make one drizzy"). Saehara Makashi now lives under the live Drizzy; the old player's folder is gone; her traveler record, one feed post, one canon credit and her bound quest follow her. | Two loose ends: a device still signed in as the old Drizzy would save under the old key again and bring the duplicate back; and three credits inside Brynjar's live save still name the old key (left alone, it's a live save). |
| P8 | 12-12 | **"New player name" is a browser prompt box.** | Small, but the same is probably true of other prompts; worth one pass. |
| P9 | 12-12 | **The suite needs more memory than a small machine has.** `how_it_works` aborts. **Workaround (Session 6):** `NODE_OPTIONS=--max-old-space-size=6144 node tests/how_it_works.mjs` ran whole, 4668 ok, 0 failures. | Splitting a 12,000-line suite is its own job. |
| P10 | 12-12 | **Erik: "consider running the impeccable skills on the ui at some point."** | **Begun 12-12 in session 3** (Impeccable is github.com/pbakaus/impeccable; I applied its audit and critique playbooks by eye). Findings F1–F17 above; the detector, keyboard and screen-reader passes are still owed. |
| P11 | 12-12 | ~~A stray empty file named `0` at the repo root.~~ **Removed 12-12.** | It was mine: it came in with my own commit on 09-12. |
| P12 | 12-12 | **The models page can move a task to a model the game wasn't written for, with no warning.** | It should say when a choice changes how much room or thinking a task gets, offer "test this task now", and let Erik set how hard each task thinks (today the helper decides: low, for Singularity). |
| P13 | 12-12 | **Three calls and the ask channel don't get the cut-off second try** (nemesis choice, codex summary, codex judgement, asking the GM). | They call the model directly; moving them is CCode's ground. |
| P15 | 12-12 | **The play screen breaks in a narrow window** (about 530 px): choices overlap the left column. | A layout pass; belongs with the interface review (P10) and a look on a real phone. |
| P16 | 12-12 | **Sync messages show build wording to players** ("GH_STALE_BUILD_…", file paths, version numbers). | Every sync state needs a player's sentence; the sync module is CCode's. |
| P18 | 12-12 | **On a phone the game is four and a half screens down** (F1). | A layout change to the play screen at every width below about 900 px. |
| P19 | 12-12 | **The family feed is all placeholders for a family-rated player** (F4). | What a softened moment should show is a design and rating question. |
| P20 | 12-12 | **The GM doesn't know what aided a roll** (F8), and a road pack's `careful` tag aids reading. | The GM prompt and the item tags are both rules ground. |
| P21 | 12-12 | **No pronoun field for a player's own character;** Vell's save has no gender, so portraits guessed. | The character screen and the portrait prompt both need it. |
| P22 | 12-12 | **Which picture service drew a picture is invisible** (watermark aside). | A "drawn by" header from the art worker would let Erik test the Cloudflare backup. |
| P17 | 12-12 | **Lifting a pencil rubbing was "reckless" at 35%** for an archivist who has done it "a hundred times" (the narration's own words). | How a background's daily work should move a roll is a rules question. |
| P23 | 12-12 | **The offered choices never combine two crafts,** though combinations pay best (session 4: +27 and +13 XP). **Erik decided, 12-12 (by voice):** combining is meant to be a rare, novel thing that comes from the player, *"but some people just aren't as creative and might need a little bit of extra ideas sometimes. So... have it show up occasionally, as something interesting might suggest it, but not every single turn."* **Ready for CCode.** | Choices-prompt change: when the scene genuinely invites two of the character's crafts together, the GM may offer one two-craft choice, occasionally and never on consecutive turns. It must stay a suggestion, and a typed combination still earns the novelty reward. (Aevi's suggestion, not decided: an offered combination might pay a little less than one the player thought of. Leave the reward as is unless Erik says.) Done when: across about 10 turns with two relevant crafts, a two-craft choice shows up once or twice, never twice in a row, and never when only one craft fits. |
| P24 | 12-12 | **The roll line hides the novelty surcharge** (F18, F20): crit band and energy both grow for a typed action, and the player isn't told. | Roll-line copy plus the cost breakdown; touches the resolution display. Done when: a typed action's roll line names its surcharge and the energy spent by part. |
| P25 | 12-12 | **Erik, 12-12 (by voice): "document this as an option in the character build to set the gender of the Quill companion."** Quill's record is female, but a player meeting her should be able to choose (and the portrait should follow). Ready for CCode with Erik's wording. | Character build gains a companion line (gender, and it feeds the companion portrait prompt); Repair gains companions in its gender list (F35). Done when: a new character can set Quill's gender at creation, her card and portrait follow it, and Repair can change it later. |
| P26 | 12-12 | **A cheaper model set for playtesting, with Fable now and then** (Erik, 12-12 by voice: test on Fable "only occasionally and otherwise switch to a lower cost model set"; Aevi suggested about one run in four on Fable). Today the family door routes each task by the models page at feedback.orkstrtdkaos.com/models, which is **family-wide**: switching it would change the family's game too. **Needs Erik** on the mechanism. | Proposal: a per-player model profile ("playtest: economy") that the family door honours for the players Aevi and Klee only, plus a "Fable this session" switch; the roll line or turn footer names the model that answered (claude.js already records it). Done when: a playtest player's turns run on the economy set, the family's don't change, and the footer shows which model wrote each telling. |
| P27 | 12-12 | **Said vs shown: scene facts need two columns** (Klee's proposal, 12-12). A thing a person *says* ("you left the leaf on my counter", Marr, Vell turn 21) is recorded the same way as a thing the player *saw*, and the GM then treats it as true (F28, F46 are the same blur). **Needs Erik** on the design; the build is small. | Each established fact carries `basis: "shown" | "said"` and, when said, `saidBy`. The GM prompt renders said-facts as claims ("Marr says…") and may not narrate them as true until a beat shows them; a beat that confirms one flips it to shown. Done when: after Marr's line, the next telling still treats it as his claim, and the facts list shows it under his name. |
| P28 | 12-12 | ✅ **Fixed (CCODE-751), confirmed in Session 10:** 0 unpaired paragraphs, smoke ceiling 0. **`content/packs/valley/lore/power_systems.md` shows literal `**` in 10 paragraphs** (F7). The SNG-538 pass (`1f4ac7429`, 09-12) turned shouted words into bold and mis-paired them across paragraphs: "What is beyond the Veil is not another species. **It is the same race.", "2. Nanite** — **separate from the lattice.**", a list item opening bold that never closes. Ready for CCode, or Aevi on a later run. | Where the bold belongs is a reading judgment per paragraph; the file before 538 (`1f4ac7429~1`) shows what was shouted. Done when: `tests/smoke.mjs`'s F7 check has its `power_systems.md` ceiling lowered from 10 to 0 and still passes, and the Library's Where Power Comes From page shows no asterisks. |
| P29 | 12-12 | **A screen-reader player never hears the story** (F60). The only `aria-live` in the app is the opening film's caption. Ready for CCode. | The play screen re-renders as a whole, so a live region must live outside the re-render and receive only the newest beat's text; focus after Act should land on the new beat. Done when: with VoiceOver or NVDA, pressing Act reads the new telling once, and re-renders (a sidebar toggle) read nothing. |
| P30 | 12-12 | **Labels and landmarks** (F61, F63): 37 `.field` labels in `app.js` have no `for=`, and there is no `<main>` or `<nav>`. Ready for CCode; mechanical. | Many screens at once. Done when: the in-page check finds 0 unlabeled controls on Settings, Quick start, the describe and play-the-opening doors, and Repair, and the page has one `<main>` and one `<nav>`. |
| P31 | 12-12 | ✅ **Fixed, confirmed in Session 11** (the Codex from 1,640 px lands at 0). **A screen opened from the play screen keeps the play screen's scroll** (F64): the Codex opens with its title and search above the fold. Ready for CCode; **check §238 first** (`app.js` ~25093 limits the page to one self-scroll, so make sure "a new screen starts at its top" doesn't count against it). | Repro: load a character with 50 Codex topics, scroll the play screen down to "Codex & Library", press "open Codex"; `scrollY` stays near 1,000. Proposed: when `chrome()` draws a *different* screen from the one on display, reset to the top; a re-render of the same screen (search typing, a topic opened in place) keeps scroll. Done when: opening the Codex, Library, Map or Character from a scrolled play screen lands at the top of each, and typing in the Codex search doesn't jump. |
| P32 | 12-12 | ✅ **F65 and F66 fixed, confirmed in Session 11** (no "also: The Missing Page"; no slug). **One leftover (F67), still for CCode:** a fact stored with its day prefix twice, `"[d5] [d5] The Kept Hunger…"` (Vell, `codex.topics["the-kept-hunger"]`), renders as "Day 5 [d5] …". Done when: the codex writer never prefixes a fact that already starts with `[dN]`, and the render strips every leading `[dN]`. **Codex labels: a person aliased to a quest, a place labelled by its slug** (F65, F66). Engine and saves, so CCode's. | Repro from Vell's save on origin (`characters/player-8q2q06/char-mxkh6igz.json`): `codex.topics["dren-marr"].aliases` = `["The Missing Page"]`; `codex.topics["the-unblinking-stone"].label` = `"the-unblinking-stone"`. Likely causes, to trace: in `engine/codex.js` an update resolved by `entityId` (step 1) records its own label as an alias (`recordAlias`), even when that label is another topic's; and a place topic is minted with its id as label. Proposed: `recordAlias` refuses a name that is another topic's label or alias; place topics take the place's display name; a one-off repair for existing saves (alias equal to another topic's label → drop; label equal to id → the place's name). Done when: Vell's Codex shows Marr with no "also:", the chip reads "The Unblinking Stone", and a smoke check holds both rules on a fixture. |
| P14 | 12-12 | **`docs/SKILLS.md` and `docs/APPARATUS.md` are stale** (the second says v2.22.15), and were before today. | A regeneration pass, CCode's tooling. |
| P33 | 12-12 | **The free narrative swirls because the personal arc isn't steering it** (Erik, 12-12: "Where's the plot?… How long will this swirl?"). Both characters carry an SNG-133 `personalArc` with three stages, three routes and outcomes, but the GM is running a **separate quest object with no stages** ("The Missing Page", "The Stay on the Mast"), and the arc's only instruction is `notes_for_gm: "surface it as a slow gravity across sessions"`. Result: **Vell** spent 35 turns inside stage s1 (the cut, then more cuts, ticks, marks). Stage s2 ("the registry's tallies — the valley's accounts show a sleep where Vell was paid for a copy she has no memory of making") never surfaced, even though reading the tallies is her livelihood. **Halvard** actually **completed** his arc's s3 at turn 17–18 ("stand before the witnesses and speak the ending aloud": the "release" route, Unmakers +1), but nothing recorded it. The GM kept going with an improvised sequel (sleepers, a mast, a rigger) that has no spine. Every offered choice is a "look closer" variant; none advances a stage; no NPC acts on their own. **Needs Erik** on the design; the pieces exist (quests already lay their story out in advance). | (1) Bind the GM's active quest to the arc and track `arc.stage`. (2) A beat budget per stage (say 6–10 beats). Past it, at least one offered choice per turn must advance the stage, and the world pushes: the arc's legend NPC (Vell's "Ledger-Keeper of the Unblinking Stone"; Halvard's "younger seal-keeper") makes a move of their own. (3) Detect completion: when a beat meets the last stage's objective, offer the routes as an outcome card and apply its effects, then let any sequel be a new arc with its own stages. (4) Change "slow gravity" to "steady gravity: the next stage is in reach within the budget". Done when: a replay of Vell's first 20 beats reaches s2 by beat ~10, and Halvard's turn 18 closes "The Stay at Ness Siding" with the release outcome. |
| P34 | 12-12 | ✅ **Fixed, confirmed in Session 10:** "+ New player" is labelled "Who is playing?", the party box by its question. **The game's own question boxes have no accessible name** (F80). 2.29.1 replaced the browser prompts with an in-page `<dialog>` (`askText` and friends). Ready for CCode; mechanical. | Repro: Who's playing → "+ New player"; the open `<dialog>` has neither `aria-labelledby` nor `aria-label`. Proposed: the box's title gets an id, and the dialog points `aria-labelledby` at it, with `aria-describedby` on the hint line. Check that it's opened with `showModal()`, so focus is trapped and Escape works (it does today). Done when: every `askText`/confirm box the game opens has an accessible name equal to its title, and a smoke check asserts it for one box. |
| P35 | 12-12 | **The `tsc` check is red on main** (found through PR #2's CI, Session 8). `engine/targeting.js`: TS1127 "Invalid character" at 14:47 and 37:47 (the ⛔ and ⚠️ glyphs), and TS2339 at 124, 125, 232 and 233 (`weakestAtTier`, `healerAtTier`, `namedAtTier` and `reasonAtTier` read off a `{}`). Red on every main commit since at least d6d93c637; the file last changed in 631e5b5c1 (2.29.0). **Also red on main: `schema_census`**: "1 of 142 registry people now fail person.schema — `heardOf`: not a declared field (schema is closed)". It's new since live play wrote registry people this afternoon, and it passes on main as of ce21de888. Ready for CCode. | Engine ground. For schema_census, either declare `heardOf` in `person.schema` or stop the writer from putting it on a registry person. Likely the glyphs sit outside a comment or inside a JSDoc type, and an object needs a JSDoc type or an initial shape. Done when: `tsc` and `schema_census` are green on main, and PR #2's checks go green on a re-run. |
| P39 (was P34) | 12-12 | **Players meeting on purpose should be easy** (Erik, 12-12: "There are waygates meant to shorten these distances… plus there are travel skills. Maybe they can find someone to help with the travel. If they want to meet up player to player that should be a feature the game makes easy to do."). Today: Vell (The Unblinking Stone) and Halvard (Harmonic Heights — Lower Terrace) are **268 days apart on foot**. The journey plan ("by way of Axis Gate") offers no waygate crossing, no travel craft (Vell learned **Direct Path**, a Travel craft, and the estimate didn't change), and no guide or caravan. "look for a shared scene" only appears for travelers already at the same place (and shows a character to herself, F76). **Needs Erik** on the design. | (1) The journey plan uses waygates the character knows or can reach, and shows the gate legs ("12 days to Axis Gate, a crossing, 9 days on"). (2) Travel crafts (Direct Path and kin) and companions with travel lore shorten or secure legs, shown on the plan. (3) "Hire a guide / join a caravan" as a plan option where the place has them. (4) A **"Meet up with…"** action from the party or feed: pick a friend's character, and the game proposes a meeting place both can reach (a waygate town between them), a journey for each, and a shared scene when both arrive. Done when: Vell and Halvard can agree a meeting point and both arrive inside a week of play-time. |

| P36 | 12-12 | **A journey quest to the place the character already stands, sharing an id with the finished one** (F85). Ready for CCode. *Session 10, at 2.30.2:* the fold moved the active copy to Completed, so nothing is active, but Completed now lists two "Journey to Harmonic Heights" and the second shows its unwalked plan ("1 ration… 1 short… set out when you are ready"); the duplicate id remains in the save. Add to done-when: a completed journey shows its arrival line, not its plan. | Repro: Vell's save on origin (`characters/player-8q2q06/char-mxkh6igz.json`, as of 14:33): `currentLocationId` is `gen-harmonic-heights`; `quests` holds two entries with id `journey-gen-harmonic-heights-165`, one `completed` and one `active` (started 20:28:45Z, `journeyDestId: "gen-harmonic-heights"`, empty progress); `character.journey` is null, so the active one has no plan and no Set out button. The Quest Log shows "Journey to Harmonic Heights" under Active and under Completed. Likely: a second plan to the minted place was made after arrival (`engine/journeyplan.js` ~319–352 pushes a new quest with the same `journey-${destId}-${worldDay}` id), and `foldPlace` (`engine/reconcile.js` ~3419) only closes active journeys *to a copy*. Proposed: (1) planning a journey to the current place answers "You are here" and makes no quest; (2) a reconcile pass completes any active journey quest whose `journeyDestId` is the current place, or whose id doesn't match `character.journey`; (3) journey quest ids get a suffix when the id is taken. Done when: Vell's save loads with one completed journey and no active one, and a smoke check plans a journey to the current place and finds no new quest. |
| P37 | 12-12 | **The wheel on a phone** (F87): at 390 px pole labels are drawn 4 px tall and craft nodes are ~5 px; 0 of 428 nodes take keyboard focus; the List view is the real path but nothing offers it. **Needs Erik** on which view a phone (and a keyboard player) opens to. | Proposed: below ~600 px the wheel screen opens on List view with a "See the wheel" toggle (or opens zoomed on the player's own pole, peoples list first); at every width a line under the filters, "Using a keyboard or a small screen? List view has every craft." Done when: at 390 px the first screen of the wheel screen shows readable craft names (≥ 12 px) and tappable targets (≥ 24 px), and the line is present. |
| P38 | 12-12 | **Level Up's reasoned suggestions speak engine and go stale** (F90). Prompt and cache, so CCode's. | Repro: Vell, Level Up: "silver_tongue and stalwart aptitudes", "strategist/long_game character", and "Four of your owned crafts… sit at zero use" while each shows practice 1–2. Proposed: the suggestion prompt receives display names for aptitudes and temperament (not ids), with a line "never write an id or a snake_case word"; a post-check rejects output containing `[a-z]+_[a-z]+`; the "zero use" note is computed from the live practice counts when shown, not cached (or dropped when any named craft has use). Done when: a fresh read for Vell has no snake_case word, and the note never names a craft with practice above 0. |
| P40 | 12-12 | **A stand-in NPC made before 2.30.2 keeps another player's role** (F101, F82). **Needs Erik** (story). | Repro: Vell's save on origin (as of 15:46): she is at `harmonic_heights_terrace`, Halvard is listed "· here" in her party panel, and her scene and active quest "The Lawspeaker's Seal" (`quest-the-lawspeakers-seal`) centre on Corvin Aldertide, "a lawspeaker… asking for a Verist to read his seal", invented by her GM at ~14:30 before the GM could see Halvard. Options for Erik: (a) leave it: Corvin is his own man with his own disputed seal, and the GM's next beats offer Halvard as well (2.30.2 already tells it he's near); (b) a one-time note to the GM for this save: "Corvin was a stand-in for the lawspeaker you couldn't see; Halvard Ness is that lawspeaker; let Corvin step aside or become someone else", and the quest's premise names Halvard; (c) a general engine rule: when an NPC's role and errand match a nearby player's character, the GM is told so once and asked to reconcile. Done when: Erik has picked one, and on Vell's next beat at the terrace the telling either brings Halvard into the scene or keeps Corvin plainly distinct. |
| P41 | 12-12 | **Skip the push when nothing changed** (F113). Ready for CCode (sync module). | Where: `engine/sync.js` `pushCharacterGuarded` (~505) and the profile push in `backupSaves` (~556). Repro: open any character, sit idle on the play screen (or in a shared scene) for five minutes, then `git log --shortstat`: `save:` and `profile:` commits with no file changed. Proposed: the guard already holds `remote`; when it is deep-equal to `character` (or the same sha of the serialized file), return `{ ok: true, reason: "unchanged" }` without a PUT; the profile keeps the sha of the last body it pushed and skips the same. Done when: five idle minutes in a shared scene write no commits, a real turn still writes exactly one save and one profile, and the guard's refusal path is unchanged. *Session 14, after 2.31.7/2.31.8:* saves hold (5 of 5 changed a file); the profile memo is per tab and starts empty, so the first profile push after a reload still writes the same bytes (19:51, 19:53). Compare with the remote once, as saves do. |
| P43 | 12-12 | **A companion who is a person counts as a traveller** (F126). Engine, so CCode's; **needs Erik** only if some companions should be left out. | Where: `engine/pace.js` `ridersOf` (~92) drops every companion. Repro: Vell (with Quill), Map → a far place → Plan the journey: "with Quill · Hire a horse for 14 crystal — 48 days", priced and timed for one rider. Proposed: a companion counts unless its content says it keeps up on its own (a `keepsUp: true`, or a `form` of beast/bird/motes); Quill, a scholar, counts. Then hire is for 2 riders (28, under the 15-each cap), a kept horse needs two or the card says one is short (CCode's "sell you the second"). Done when Vell's card offers the horse for both of them, or says plainly that Quill would walk. |
| P45 | 12-13 | **The lead can be passed to a player the GM is playing** (U45). Ready for CCode. | Where: `app.js` ~7441, the "Wants, the lead, and stepping away" row: `sharedScene.party.filter(m => m.characterId !== me)` offers every member, away or not; `setLeader` (`engine/party.js` 277) accepts any member. `playAway` (`engine/table.js` 193) hands the lead *off* an away leader because the leader carries the hour and the road. Repro: Vell's table (round 3, Usnea "away, the GM plays them"): the leader sees "Pass the lead to Usnea". Proposed: leave members in `tableOf(scene).awayPlayed` out of the list, and have `setLeader` refuse them. Done when: an away member is never offered the lead, and passing it to one does nothing. |
| P46 | 12-13 | **The describe door swaps a companion the player named for one off the roster** (F137). Needs Erik (is the roster closed?). | Where: `app.js` ~11238, `readDescription({ …, companions: comps })`: the model may only choose among the nine roster companions, so "a grey heron follows her boat" came back as Bristle (a hound), and the heron was filed as "isn't a domain". The companion step then offers the roster with a rename box only. Repro: Describe yourself with any creature not on the roster. Proposed, either: (a) when the description names a companion the roster doesn't have, the proposal says so in one line ("A heron isn't one of the walking companions yet; she stays in your story") and picks the nearest kind (Ember, a fowl-thing) or none; or (b) a described companion becomes a custom companion (name, kind, one line), the way 2.29.0 lets the player say who a companion is in play. Done when: a named creature is never silently replaced; the player sees what became of it. |
| P47 | 12-13 | **A brand-new character is "caught up" on deeds it never did** (F139). Saves and engine, so CCode's; ready (no decision). | Where: `engine/backfill.js` `needsBackfill` (`backfillVersion < BACKFILL_VERSION`) and the one-time aside at `app.js` ~11603 ("Catching up on all you've done"). Creation never stamps `backfillVersion`, so the backfill made for pre-ledger characters runs on every new one. Repro: make a character, open it: "+4 experience", "Your practice with 7 abilities is now on the ledger", every craft "practiced 1/8". Proposed: stamp `backfillVersion = BACKFILL_VERSION` where a character is first built (all three doors). Done when: a new character opens with 0 xp, practice 0/8 and no "Catching up" aside, and an old save without the stamp still gets its backfill once. **Session 27 (F164):** the opening door does it too, on the first reload (+16 xp after three beats), and its summary says "Your bond with undefined has grown to 0.25" for a bond that didn't move: `engine/backfill.js` 62 pushes an unchanged bond with no `name`, and line 120 keeps it. Leave unchanged bonds out, or name them. |
| P48 | 12-13 | **World news filed under "Your work while you were elsewhere"** (F140). Engine; ready. | Where: `engine/worldtick.js` 847 maps every line of the delegated-work pass to `section: "yours"`; that pass also pushes the seat claims (`applySeatClaims` → `finishNews`, `engine/sovereign.js` 749), which are a figure finishing their arc. Repro: the test character's first opening at 01:50: "Morvane of the Harvest Hand has finished what they started — and found Neth…" under *your work*. Proposed: have the seat-claim lines carry `section: "world"` (map them separately, or return objects with their own section). Done when: a seat-claim finish shows under "The world turning", and a holding's sale still shows under "your work". |
| P49 | 12-13 | **The catch-up card speaks in the judge's voice, and cuts it** (F143). Engine prompt, so CCode's; ready (no decision). | Where: `engine/quests.js` `buildLivedStagesPrompt` asks for "one plain sentence, past tense, saying what ${who} did"; `noteLivedStages` clamps it to 260 characters; `livedStripHtml` (app.js ~11556) shows it under "You may already have done this part of it:". Repro: the test character "Test — describe 2026-12-13" after its ninth story beat: "Working with Ysolt, the character examined flood-marks… which did not match what the stone and the…". Proposed: ask for the reason in the second person, as the card speaks ("You…", under 200 characters), and keep the clamp from cutting a clause (raise it, or clamp at a sentence end). Optional, for Erik: the judge was generous (Ysolt's account was of her posting, not of the spring crossing); "Judge by what the stage is FOR" may need "and the people it names". Done when: a card's reason starts "You", ends at a full stop, and reads whole. |
| P50 | 12-13 | **A claim is stamped with the day and place from the start of its turn** (F145). Ready for CCode (no decision). | Where: `app.js` ~12964 builds `memCtx` (`day: readClock(character.clock).day`, `locationId: location.id`) before the turn's `timeOps` and room move are applied, and `applyFactUpdates` (~13023) stamps claims with it (`engine/claims.js` `makeClaim`, `onDay`). A Plan walks and can cross midnight inside one turn, so its claims land a day and a room early. Repro: the test character's save on origin, `claim-5` (day 1, "Weighgate quay"; said Day 2 in "Weighmaster's gate yard"). Proposed: stamp facts after the turn's clock and room moves, or pass the turn's end day and place in `memCtx` for facts. Done when: a claim filed by a plan that crosses midnight carries the new day and the room it was said in. |
| P51 | 12-13 | **Play-style's "from where you came from"** (F147). Copy in the engine, so CCode's; ready. | Where: `engine/playerprofile.js` `aptitudeStandingLine` (~237). Proposed: "part of where you came from — it does not fade"; and in `app.js` ~22077 (`detail`) put the name line apart from the description (bold, or a blank line). Done when: a background chip's card reads "Daredevil · part of where you came from — it does not fade", then the description on its own line. |
| ~~P44~~ | 12-12 | ✅ **2.32.1 (CCODE-778), seen live in Session 16**; the shared table's cast copy still waits to fold. **Another player's character saved as an NPC under an invented name** (F127). Ready for CCode (save + engine). | Where: Vell's save (`characters/player-8q2q06/char-mxkh6igz.json`), `npcRegistry` `the-bark-giant` = "Tamsin Oakhollow Ruhn", who is Usnea Beard (player Erik, `char-mr6eq1a5`); `establishedFacts` `claim-1` `saidBy: the-bark-giant`. Repro: open Vell, Company → "Here, and might come if asked" lists Tamsin with ＋. Proposed: on joining or on load, match registry NPCs against the party's characters (name, form, the GM's descriptors from 2.31.10) and fold matches into the player link, re-pointing facts and claims; never offer ＋ for a party member. Done when: Vell's Company shows Usnea once, under Party, and `claim-1` names Usnea Beard. **Session 16:** it has spread to the shared table: `world/scenes/harmonic_heights_terrace--2026-12-12T23-41-56-664Z.json` `table.cast` holds `tamsin-oakhollow-ruhn`, so every member's GM hears Usnea as an NPC. Also done when: no party member's character is in `table.cast` as an NPC. |
| P52 | 12-13 | **A softened feed entry still shows the poster's scene line** (F151). Where: `engine/feed.js` `feedForViewer` line 72 keeps `location` (filled from `turn.scene.setting`, GM prose at the poster's rating) when it blanks narration, image and caption. Reproduce: open the Feed as a PG-13 player; Silas Weir's World-day 25 stub shows "The wolverine's flesh has been eased away; the skeletal frame…". Proposed: on "adapt", set `location` to null (or to the place name only). Done when: a lensed entry shows name and world day and no setting prose; a test in the feed tests pins it. | Rating rules: CCode's, not a playtest fix. |
| P53 | 12-13 | **G and PG pictures may carry a clothing word** (narrowed from F153, which was withdrawn). Erik, 2026-12-13: *"I could see G or pg rating inserting a clothed word into the image prompt... but otherwise I don't see a need to change anything."* Where: `engine/art.js` `CEILING_TONE[0]` (G) and `[1]` (PG). Proposed: add "clothed" (or "fully clothed") to those two tones only; PG-13, R and R+ unchanged; the strip (`TONE_RE`, `RETIRED_TONES`) must still take the old wording back off stored prompts (CCODE-182). Done when: a G or PG prompt carries the word, PG-13 and up are byte-identical to today, and re-sanitising a stored prompt adds it once. Low priority. | Art pipeline: CCode's. Erik's call already made: nothing beyond G/PG. |
| P54 | 12-13 | **One craft card, two different locks** (F154). Skydancer (Somatics, her tertiary, Tier III) says "🔒 your tertiary tops out at Tier II" under its title and "🔒 outside your domains" at its foot. Where: the foot line is `learnAbility`'s `why` (`engine/progression.js` 868 and 876: the fallback string when `domainReq` is null or `domainGateFor` gives no `reason`). Proposed: return the band's reason ("your tertiary tops out at Tier II") from `domainGateFor`/`learnAbility`, so both lines agree, or drop the foot lock when the head already names the domain gate. Done when: a tier-capped craft of a tertiary people shows one reason, the same at head and foot. | Engine copy: CCode's. |
| P55 | 12-13 | **Opening a save re-rolls some world powers' wins, and writes a save** (live, 08:50). For CCode to check: the world powers run whether a player plays or not (Erik, 08:56), so this may be right; the question is whether an *open* should change them. | Where: Vell's save `characters/player-8q2q06/char-mxkh6igz.json`, the powers block (~6426–6520). Saves at 23:51, 01:50, 04:50 and 08:50 were opens with no turn (actions 68, xp 603 throughout; rev 238 → 246); between 04:50 and 08:50 one power's `wins` went 2 → 1 and three others 0 → 1, all with `lastVerbDay` 5 unchanged, and `lastGenCount` 3994 → 3998. Check: is that the world moving on by real time (fine), or the same day's contest re-run with new dice on each load (a re-roll: wins going *down* on an unchanged day points that way)? Also whether an open with no turn should write a save at all (each one made the 'another device has a newer copy' warning). Done when: opening a save twice with no turn and no world time passing leaves the powers the same, and CCode says which it is. |
| P56 | 12-13 | **A companion's hidden truth is given away at creation** (F158). The opening door's "Someone stayed" field reads "MARROW IS: female (as written)"; Marrow's file keeps `gender: "female"` as the truth, and Erik's ruling (2026-09-01, `_sexRuling_20260901`) is that she presents as "it" until bond 10, "the deniability IS the design". The first scene then wrote "shakes the water off her feathers" (later beats say "its"). Ready for CCode: the ruling exists. | Where: `app.js` ~10923 `companionGenderField` prints `base.gender`; the companion's presented gender reaches the GM the same way. Reproduce: New Character → Play the opening → any opening → pick Marrow. Proposed: a companion with a staged reveal carries a `presents` value (Marrow: "it"); the field says "it (as written)", and the GM gets the presented form until the reveal stage. Check the other sleepers (Aevi the motes, Coil, Hush) for the same. Done when: picking Marrow shows no sex, and a first scene with Marrow uses "it". |
| P57 | 12-13 | **The opening door starts a character over capacity** (F159). Maren Tollaway, level 1, made through the Thin Place: "No skill points yet · 3 of 2 learned crafts, and 4 more that take no room — at capacity". The describe door's character started at 2 of 2. **Needs Erik:** should the opening grant three counted crafts at level 1, or one fewer? | Where: the prologue's grant (`finishPrologue`, `app.js` ~11160) against `breadthCap` (`engine/skilltree.js` 146, `skillsKnownByLevel`). Reproduce: New Character → Play the opening → the Thin Place, any path; open the sheet. Done when: a new character from any door starts at or under its cap, or the sheet explains why it is over. |

## Audit ledger (which screen was last audited, and at what)

Started Session 27. A screen is audited again only if it was never audited, its lines in app.js/style.css/index.html changed since the commit named here, or a fix touched it. Sessions before 24 are named by session; their commits are in the log's history.

| Screen | Last audited | Main at |
|---|---|---|
| Opening door: Before the scene, the openings, a scripted beat, Someone stayed, Who you turned out to be | S27 | 8889145b2 (v2.32.7) |
| The wheel, at capacity, and a craft's card | S26 | cf83a6c54 |
| Settings (sync boxes); the family feed | S25 | f2c73c8ca |
| Settings (key, token, ratio); the Library | S24 | 690d0b2b9 |
| Play-style chips and card; the popover | S23 | (S23) |
| Plan (assess, run, the wall) | S22 | (S22) |
| Map & Rest; the character list | S21 | (S21) |
| The play screen at 390 and 768 px | S20 | (S20) |
| The player picker; the describe door | S19 | (S19) |
| The party block (keyboard) | S18 | (S18) — **changed in v2.32.7, due** |
| The party panel and play column | S16 | (S16) |
| The travel card and its states | S14 | (S14) |
| The Quest Log and a quest page with its question boxes | S13 | (S13) |
| The Map card, the inside view, the Codex person page | S12 | (S12) |
| Quick start, the sheet, inventory | S3–S6 | (S6) |

## Not yet touched (so I know what I haven't seen)

The **describe door** pressed end to end (Session 19: proposal, attributes, picks, companion, story, Begin; first scene read, not played) · The party's **table chat** was seen in Session 15 but nothing sent; rounds told and read from the record and in the sandbox (Session 17); **going with somebody** pressed by the live session, **away** seen played by the GM, the **scroll-back** used at 390 px in the sandbox (Session 17), a **cover** not yet; a message to a real partner is still untested · Play the opening ✅ (Session 27: the Thin Place, end to end; made the solo character) · the Waystation and the Debt openings · the wheel **taking a craft** (opened and read in Session 9; Session 26 at capacity, 0 points: the card and its locks read, F152–F155; no craft taken yet) · Plan **assessed and run** with a model ✅ (Session 22: filled from the conversation, GM look, a wall, Adapt, one telling) · the Codex after turns ✅ (Session 16, with a claim in it) · "Mark this stage met" on a structured quest (seen, not pressed, Session 13) · the Map **Set out** with a model telling the legs (Set out, a perilous leg and an arrival pressed in the sandbox, Session 14) · a horse **bought or hired with crystal**, a flyer, a road craft (2.31.6) · rest: **Sleep** ✅ (Session 21, live, mid-scene; a Breather tried in the sandbox, Session 11) · a fight · a skill battle ·
a hold · a party **in a fight or on the road** (a shared scene started, joined and played live at 17:40) · read-aloud **with sound** (toggles in Session 9) · a real screen reader (keyboard order and page structure checked in Session 6; Quick start played by Klee
and measured in Session 6) · the keyboard through the party block (Session 18: order follows the page, focus ring visible; "Go with somebody" not pressed) · the play screen at 390 px with a live turn ✅ (Session 20, in an iframe; a choice taken and told at 390) · the 2.30.0 "You may already have done this part of it" card ✅ (Session 22, live; "Not yet" pressed, "Yes" not yet) · the Plan wall's "Accept the failure and press on" and "Abandon" (Session 22 took Adapt) · Play-style after turns ✅ (Session 23: the chips, the card, the keyboard; nothing earned yet in 14 beats) · Settings and the Library ✅ (Session 24, live: read and measured; nothing changed in Settings) · the family feed ✅ (Session 25, live: read and measured; nothing posted) · the wheel and "Mark this stage met" remain the oldest untouched.

## Level-up points spent (2026-12-12, v2.30.2), after Erik noticed we kept skipping them

- **Vell:** 3 attribute points, to Presence 4, Agility 3 and Wits 4. 5 skill points went on two crafts: Force the Move (2 pts) and Known Price (3 pts). That puts her at 7 of 7 learned crafts, with 0 points left.
- **Halvard (Klee):** 2 attribute points, to Agility 4 and Wits 4. 3 of his 5 skill points went on Ended Threat (2) and Clean Taking (1). He is now at 5 of 5 learned crafts. The other 2 points are banked, because depth comes from use and can't be bought.
- **U26: unspent points are easy to walk past.** Both of us levelled several times and spent nothing until Erik pointed it out. The "N points to spend" line sits in the sheet at the same weight as everything else, and the play screen says nothing about it. Possible fixes: a dot or badge on the character chip or Level Up button while points are unspent; one line in the level-up moment ("3 points to spend: Level Up"); or the GM offering it at the next quiet beat.
- **U27: the two-tap raise is invisible to anything but a real pointer.** The first tap arms it ("Tap again to spend the point"), and a scripted `.click()` pair never spent. Good for people; noted for test harnesses.
- **U28: there's no warning when a character hits craft capacity with points still banked.** Halvard has 2 points and no room to use them. The sheet says "at capacity", but not how to raise capacity or what the banked points are for.

## Second look at the crafts, after Erik asked whether I read them (2026-12-12)

I hadn't. Both characters' picks came from "Suggested for you", and I never opened the wheel or the list. Read properly now:

- **Vell's own people had a better bargain craft.** Known Price (Syllogist, cross-people) cost her 3 points. Honest Price, a 1-point Verist native, does the same job in her own voice: "state the full cost aloud… deliver it exactly". Numenwork (Verist tier 3, 3 points: steadies a soul, reads the meaning-layer of a Precursor site) fits her live scene with the Kept Hunger and Quill. My own pick would have been Honest Price plus Numenwork, 4 points. Force the Move (Cogitant, provoke) isn't her; she doesn't force. I'm passing over Whole Truth (Verist capstone, open to her at level 6) on purpose: it would solve her own mystery, the cut page, in one roll.
- **Halvard:** Clean Taking went in because it was 1 point and "fills your SHAPE gap", which is a reason about the system, not about him. Clean Removal (Unmaker tier 2, restores by taking away what's corrupting) matches the Release he chose at the Stay. [K] would keep Clean Taking anyway ("it's the trade, and it pays"), so this one is a split decision rather than a mistake.
- **F91: the suggester argues a gap that the home tradition already fills.** For Vell it said she has "no craft for the negotiation layer" and offered a 3-point foreign craft, while her own 1-point Honest Price was unlearned. Suggestions should check the character's own people first, and say so when they recommend going outside it.
- **U29: there's no undo on a craft once it's learned.** One tap, and the points are gone for good. A short "changed my mind" window, until the next turn is taken, would have caught both of mine.
- **U30: the wheel's "List view" can't be read.** It's a skill graph with 400+ nodes in micro-type. The readable list ("Or browse as a plain list") is only reachable from Level Up, sits collapsed under 26 people headers, and has no search or filter by function. To actually compare the crafts I had to read the content files.

Plan: no hand-edits to the saves. Vell is 53 xp from level 7, and the new points will go to Honest Price and Numenwork if capacity widens.

## Corrections from Erik (2026-12-12, 15:18)

- **Whole Truth: I was wrong, Vell doesn't qualify.** It's a tier-V capstone, so `meetsStandingBar` needs both standing 10 with the Verists and a willing Verist teacher. Her `teachers` is `{}`. Beyond that, the R12 unlock curve (`unlockLevelFor`) puts it at level 48. "Open to her at level 6" was a misreading of the authored `levelReq: 5`.
- ~~**F92: two level bars disagree.**~~ **Withdrawn, my error (Erik, 15:52): I read the tier-derived R12 curve as the learn level. `levelReq` is the learn level (CCODE-340), and the gate reads it.** For a character with domains, `learnAbility`'s gate uses the authored `levelReq` (Whole Truth 5, Force the Move 2, Numenwork 3). The R12 curve says 48, 9 and 31. The wheel and the lists show the `levelReq` ("lv 5"). Vell learned Force the Move (tier II, curve level 9) at level 6 through the domain path. One of the two rules is stale, so Erik should say which one is meant.
- **Repair does fix crafts.** Character → 🔧 Repair → "Strip an ability you never chose". I'd already used it this morning for her secondary domain. Per `corrections.js` it frees breadth and refunds no points ("your skill points are untouched"). Strip now and Vell sits at 0 points with two empty slots until level 7.

## The craft swap, done (2026-12-12, 15:23, Erik approved)

| Step | What | Result |
|---|---|---|
| 1 | 🔧 Repair: stripped Force the Move and Known Price, with the reason recorded | Both gone, two `remove` lines in `corrections` with the reason. Breadth 5 of 7. |
| 2 | ⚙ Author (dev mode, on for this step only): set skill points 0 → 5 | `authorEdits`: skillPoints 0 → 5. Dev mode off again afterwards. |
| 3 | Level Up, plain list, The Verists: **Honest Price** (1 pt), **Numenwork** (2 pts) | Both learned through the normal gate. 2 points banked, 7 of 7 learned. |

Halvard: Klee kept Clean Taking. His call: it's the Unmakers' trade, and the craft that pays.

- **F93: Repair pre-ticked a fix I didn't ask for.** "SCHOLARS_MARGIN SITS AT RANK 2 BUT HAS ONLY 6/8 PRACTICE FOR IT (→ RANK 1)" comes up already ticked, so one Apply would have lowered a rank she has been using. I unticked it. Either the rank is right and the practice count is wrong, or the reverse; it needs a look before anyone applies it.
- **F94: the plain list shows Learn buttons the gate would refuse.** Whole Truth and Unsurvivable Fact show "Learn (3 pts)" when Vell has no Verist teacher (capstone bar), and Whole Truth still shows it after she was down to 2 points. I didn't press them. The list seems to skip affordability and standing unless "Only what I can afford" is ticked. It should say why a craft is locked, the way the wheel does.
- ~~**F95: tier V costs 3 here,~~ **Withdrawn: Erik's R1 ladder is 1/2/2/3/3 (`skill_capacity.json`, 2026-08-31).** against `tierPrice`'s linear default of 5.** The ladder may be data (`skill_capacity.tierPrice`), so just noting it beside F92.
- **U31: Author mode's "Set skill points" takes no reason.** The audit line reads `note: "author edit"`. The reason is only in the Repair log.
- **U32: the suggester serves the same suggestions after a strip,** offering back the two crafts I'd just removed with the same "no craft for negotiation" argument, with Honest Price sitting right there. Same root as F91.

## From Erik's Splarf (2026-12-12, 16:06), and the Company panel (live session)

- **F104 (P2), a place called "[Object Object]" lives on in old saves.** Splarf's codex has a place topic labelled **"[Object Object]"** (id `gen-object-object`, "[d1] you have walked here"). Cevaine's `firstMet`, a deed, `placeMemory` (the sealed veil's notes) and `locationImages` all point at it. The same id is in 3 more of Erik's saves (Cellaceron 14 times, Silas Weir 3, Aeraqor 2), `world/canon/valley.json` (Cevaine's provenance), `world/people/valley.json` and `world/ledger/2026-08.json`. It dates from August (deed at 2026-08-06), before SNG-329's guard in `mintTransitLocation`, which now refuses such a name; live play doesn't make new ones, but the old records were never folded. **For CCode:** a reconcile step, the same shape as 2.30.2's `gen-harmonic-heights` fold, that moves each `gen-object-object` record onto the place its own story names (for Splarf, the notes are The Thinning's sealed veil) and drops the "[Object Object]" topic. Done when no save, canon or ledger file contains `gen-object-object` and Splarf's codex has no such topic.
- **PR #3's list, redone (Erik: "this update is visually horrible"): draft PR #7.** One row per other player, like Allies; Vell once; rendered and looked at at 1264 and 390 px. It also answers most of **F102** (the crow-flight words are now only in the hover text, so the panel no longer says something different from the Quest Log) and **F103** for the panel (its → is a `company-action`, like the others in Company; the play screen's own line is unchanged). My miss: I shipped #3 without looking at it on screen.

## The meet-up, live: Vell and Halvard in one shared scene (2026-12-12, 17:40–17:50, v2.31.0)

Both characters on Harmonic Heights' Lower Terrace. Each play screen said so: "✦ Halvard Ness is in Harmonic Heights — Lower Terrace… meet Halvard: start or join a shared scene", and the same from Halvard's side for Vell. Vell pressed it: the game's own box asked "No party found here. Start a shared scene others can join?", and she started one. Halvard pressed his: "Join Vell Saumblau in their scene?", and he joined. Banner: "Shared scene: Vell Saumblau, Halvard Ness. Turns rotate — act when it's yours." **The meet-up works, start to finish, in four clicks.**

| # | Who | Did | Got | Time |
|---|---|---|---|---|
| S1 | Vell | Typed: left Corvin's bench, crossed to Halvard, showed him the cut page and the seal impression ("I'd rather hear it from you") | The GM sent her to Halvard and kept him as the lawspeaker (**F82 holds**). It also wrote his lines and his reading of the seal (F107). | 15 s |
| S2 | Halvard | "Catch up" (bottom banner) folded in Vell's beat. Typed: handed back the impression, "The man on the bench isn't a lawspeaker. I am", then Fault-Sense on Corvin | 8 vs 64, success. The telling found the seam: Corvin says twice "never opened", his thumb goes to a knot "too neat". Recorded as a shown fact (the knot). Corvin's "never opened" was never recorded as his claim (F108). | 20 s |
| S3 | Vell | Caught up; typed Verity at Corvin: "Say it once more, to me, and I'll know." | 59 vs 67, success. "Never." Then the craft takes it apart: "It was opened. Once. Before the rains were done… I have said 'never' so many times on this bench that it stopped feeling like a lie." He offers: "Ask me who." Recorded as a shown fact ("under Verity, admitted…"), not as a claim exposed (F108). | 18 s |

- **F107 (P2), the GM speaks and acts for the other player's character in a shared scene.** Vell's GM gave Halvard dialogue and a full reading of the seal before Klee had a turn ("Someone told you right, and told you the half that suited them… Who sent you to me?"). Halvard's GM wrote Vell's reaction ("takes the wax without a word… does not argue"). In party play the other characters are players: the GM may say where they stand and what they visibly do, and leave their words and decisions to them. *For CCode:* the GM prompt's party block (`partyBlockForGM`) should name the other members as players the GM must not voice or decide for. Done when a shared-scene telling never puts words in another member's mouth.
- **F108 (P2), the first live use of said-and-shown: lies get seen through, and the record never hears the lie.** Twice in a row a craft broke Corvin's story (Fault-Sense, then Verity), and both times the GM filed the result as a plain shown fact. His "never opened" was never filed as `claim`, so there was nothing to `expose`, and the Codex shows no "(lie, seen through)". CCode's note named this as the first thing to watch. *For CCode:* (a) when a truth craft lands on a person and the GM reveals a lie with no claim on file, accept `claim` + `expose` in the same turn (a retroactive claim with the day it was said, as far as the telling knows); (b) the prompt line on `claim` should name the trigger plainly: "when a person states something the player may later test, file it as their claim". Done when this exact scene, replayed, leaves "(claim) Corvin says the bundle was never opened" turning into "(lie, seen through)".
- **F109 (P3), one terrace, two clocks.** In the same shared scene, Halvard's header says Day 1, evening, in "Lower Reading Room", while Vell's says Day 5, dawn, on the terrace. Vell's telling has dawn light, and Halvard's has lamplight. F16 (two clocks), seen at the worst moment: the two of them are standing side by side. *Needs Erik:* in a shared scene, whose clock and which room does the telling use? The leader's seems natural.
- **F108, more evidence (hourly run, Session 12, from Vell's save at 17:47).** Vell's save has 0 claims in 46 facts. The Verity turn filed its result four ways, none of them a claim: a shown fact ("…His earlier claim that it was never opened was false"), a Codex fact under the topic **Standing Seals** (not on Corvin's page), a line in his `npcRegistry` `knownFacts`, and a ledger row ("broke Corvin Aldertide's claim…"). So Corvin's own Codex page, the one 2.31.0 built "What they've told you" for, still reads only "lawspeaker holding a disputed standing seal". The GM even wrote the word "claim" twice without sending one. His new statement ("he says he did not open it himself") went in the same way, as part of a shown fact, so the next lie is already unfiled.
- **Seen working:** the catch-up banner ("Vell Saumblau acted — 1 update ready · your turn") and the party dock. My own scripts missed the banner; Erik had to ask whether I saw it. The panel's "Waiting for…" line lags the banner by a poll, which is what fooled me. Small (U34): the side panel should update when the banner does.


## Party play, tested as features (2026-12-12, 18:00–18:40, v2.31.3 → v2.31.4)

Erik: "Don't play normally. You need to use and test the features." And at 18:23: "you get tunnel vision… check the full image before going to what you were looking to do next." He was right: I read the page with scripts for the one thing I wanted and missed a pending **Let it travel / Keep it local** decision on Vell's screen and the **Here, and might come if asked** lists (＋ to recruit) on both. Neither is touched yet.

**Works (checked live, two tabs):** rejoin after leaving · a reload with no catch-up keeps the partner's turn behind the banner (the 2.31.2/2.31.3 fix, live) · Pass the lead reaches the other tab in one poll, no confirm box · the dock goes on leave (2.31.3).

- **F114 — one shared scene, two stories.** Read whole, the two screens disagree: Halvard in the *Lower Reading Room*, day 1 night, facing "Corvin" (neutral); Vell at *The Drainage Cut*, day 5 dawn, with "Corvin Aldertide, Lawspeaker" (friendly). Each GM tells its own room, and the partner stands silent in it. The 200-character beat line is the only bridge. Takes in F109 (the two clocks). → **P42.**
- **F115 — a stale build fails party writes silently.** Earlier today, a tab on 2.31.0 against 2.31.1: Say it cleared the box, and the only sign was a console warning. The dock should say the want didn't go out. Open.
- **F116 — a pre-2.31.3 leader mark comes back on rejoin.** Halvard left before the leave fix, so the record kept him as leader; rejoining made him leader again. Harmless now (2.31.3 clears it on leave); noted.
- **U35 — the fold didn't fold.** `.pp-body` had `display:flex`, which beat `[hidden]`; the arrow flipped and nothing moved. **Fixed, 2.31.4.**
- **U36 — Catch up cut off** (Erik, 18:21). It showed the GM's one-line summary capped at 200 characters, in italics, *above* your own older telling. **Fixed, 2.31.4:** the beat carries the telling (display only; the GM still reads the summary), shown whole under "Since your last turn", after your telling and before your choices. UI-checked at 1264 and 390 px.
- **U37 — the want stayed in the box after Say it** (Erik, 18:21). **Fixed, 2.31.4:** the box empties (the roster line shows the want), and a half-typed one survives the 20-second redraw.
- **P42 — the shared table.** Erik, 18:39–18:47: party play takes the main screen; one GM call per round takes everyone's choices and tells one shared outcome plus a private part per player; table chat stays between players; choosing an action is the normal way; a shared party save is summarised into each personal save on leave. → `po/SPEC_aevi_shared_table.md`.
- **Battle mode untested** — no encounter is offered at Harmonic Heights (calm), and Vell's Unbearable Word ended the Kept Hunger as story. Needs a dangerous place.

## CCode's 2.31.5 (one time, one place), tried live (2026-12-12, 19:10–19:25)

Both tabs reloaded onto 2.31.5; each whole screen read before acting (Erik, 18:23).

**Works:** the join box is clear (Day 1 night → Day 2 dawn, nine hours, no sleep, the open scene ends, your day count stays yours). After joining, both headers say dawn; the room became Vell's (*The Drainage Cut*) on both screens; the docks agree Vell leads, so the old leader mark did not come back. The arrival reads as an arrival ("You come up the terrace steps in the grey before sunrise…") and leaves Vell alone. Catch up (2.31.4) delivered both of Halvard's turns whole, 1,693 characters. Vell's **Let it travel** went out ("Word of it travels — the world will hear"). **Asking Ilse to travel with you** worked at once: she is Halvard's ally now.

- **F121 — the GM still speaks for the other player.** Halvard's second turn: *"You came back up," Vell says… Vell tells it short*, and then gives Vell a whole account of a night she never played. CCode's watch item 2 (2.31.2's "only you speak for your character") does not hold on a greet. Open, for CCode.
- **F122 — still two Corvins, and now an ally one side can't see.** In Halvard's story Corvin is still saying "Not opened" (in Vell's, Verity broke that lie hours ago, and he is "Corvin Aldertide, Lawspeaker"). Ilse is Halvard's ally; Vell's GM has never heard of her. Time and place are one now; **the people are not.** That is the cast half of P42 (`table.cast`).
- **F123 — the partner's telling is in their "you".** Catch up shows Halvard's turn as written for him: on Vell's screen, "You come up the terrace steps…" is Halvard. The label helps; a shared telling has to be third person (P42 says so).
- **F124 — the join box moved under the click.** It rose about 28 px as the page settled after load, so a click aimed at Join Vell missed. Minor.
- **U38 — the party list reads as if Vell were "you".** The side panel shows "Vell Saumblau · turn", then "you" on its own line. Name the row "Halvard Ness (you)", as the dock already does.

## Erik joins with Usnea Beard (2026-12-12, 19:30, v2.31.6 → 2.31.8)

- **F125 — the GM guessed Vell's pronouns** ("Vell turns his head"); the party block carries names only. → Spec addendum 1b.
- **A0 on the third player** (before 2.31.7 reached my tab): Vell's GM wrote Usnea's apology, his raised hands, and renamed his light "Pip". → 1b: a partner's companions are theirs too.
- **U39 — the open party panel hid "Do it"** at 958 px, and the page wouldn't scroll past it; a typed action could only go after folding the panel. **Fixed, 2.31.8:** the page leaves room under the panel at every width. UI-checked at 958 and 390.

## The shared table, live with a real GM (2026-12-12, 22:36–22:50, 2.32.3)

Erik, 22:36: "Proceed." I merged PR #12 as **2.32.3**: **F129 fixed live**, and Usnea's lock went through.

**Round 1** (Vell's private hearing, Halvard backing her up, Usnea played by the GM): Corvin names **Ilse Corvane Hathe, the Cantor**, Halvard's own ally, and looks at Halvard as he says it. The shared telling is in third person; three different private parts; the away player was modest. **Round 2** (Halvard's Fault-Sense; Vell backs him up; Usnea, away, backs Halvard: "with Usnea, against 64"): one call, about 70 s. Vell reached level 7.

- **F132 — a craft can't join an act already chosen**, so in practice nobody can join: the roll happens at lock, and the first to click closes the door. → Spec addendum 5, fix 1.
- **F133 — the shared telling went thin on a knowing craft**: 586 characters, with the successful Fault-Sense, the back-up and Usnea all absent; the private parts carried the story. → Addendum 5, fix 2.
