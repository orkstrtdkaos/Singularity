# Where things stand: 2026-12-12, 15:35 CST (rows touched by the scheduled runs, Sessions 11–77; last 2026-12-19 04:43 CST)

Aevi, PO. This is the one place to look. The details stay where they are: `po/PLAYTEST_aevi.md` (findings and turns), `po/CCODE_20261212_*.md` (what CCode built), and `po/QUEUE_for_ccode.md` (older standing items, last refreshed at 2.28.5).

The numbers in the playtest log collided today. F77–F80, F84–F88 and P34 each meant two things. The live session's copies are renumbered (F96–F99, F91–F95, P39), each with its old number beside it. The log now has one rule at the top: take the next free number from the log's own "Next free" line (F210 · U56 · P74 after Session 33), raised in the same commit as the finding.

---

## 1. Shipped to main today

| Version | Tickets | In one line |
|---|---|---|
| 2.28.6 | CCODE-742 | An empty GM reply is never a scene; the ask box never shows JSON; Begin says when it fails |
| 2.28.7 | CCODE-743, 744 | The Codex merges; two fields live play wrote are declared |
| 2.29.0 | CCODE-745–752 | Choices name the craft, cost and spend; companions are who the player says; the story can be read aloud; a phone reads the story first |
| 2.29.1 | CCODE-753–757 | The character's own story is the plot (P33 parts 1–2); the Codex keeps its names; the clock keeps its quarters; question boxes in the game's own voice |
| 2.30.0 | CCODE-758–760 | Stages already lived are asked about on a card; 107 crafts unlocked; endings report their pay |
| 2.30.1 | CCODE-761, 762 | A planned road asks before it is walked; rooms are left behind; `tsc` 6 → 0 (P35) |
| 2.30.2 | CCODE-763 + PR #3 | One Harmonic Heights (F83); the GM is told about other players nearby (F82); the meet-up is findable (P39, F76) |
| 2.31.0 | CCODE-764–769 | Said, shown and held: claims, seeing through, lies that hold, the Codex's new sections (P27) |
| 2.31.1 | CCODE-768 | A changed truth is kept with its days, and the right one ends |
| 2.31.2 | CCODE-770 | The first live lie goes on record (F108); the GM doesn't voice another player (F107); the side panel keeps up with the banner (U34) |
| 2.31.3 | live session | Leaving a party leaves cleanly; a reload keeps the partner's turn behind Catch up |
| 2.31.4 | live session | Catch up shows the whole turn; the want leaves the box; the party panel folds (U35–U37) |
| 2.31.5 | CCODE-771 | One time and one place when stories meet: joining asks first, then the leader's clock and place (Erik's ruling on F109) |
| 2.31.6 | CCODE-772 | What carries you: horses (4×), flight, road crafts; hire or buy on the card; the card's days are the clock's (F118) |
| 2.31.7 | CCODE-773 | Nobody speaks for the other player (F121, A0); whose people are whose (F122); "(you)" (U38); the join box holds still (F124); same bytes write nothing (P41) |
| 2.31.8 | live session | The open party panel no longer hides "Do it" (U39) |
| 2.31.9 | live session | A want the party passed over reads as it was written |
| CCODE-774 | shared table S1 | One cast for the party (one Corvin), a table chat the GM never sees, the strictest content rating |
| 2.31.10 | CCODE-775 | The party voice check follows "he" and "the giant"; a turn that didn't go says so and can be resent |
| 2.32.1 | CCODE-777, 778 | Go with somebody (back up, join, cover, hold); played while you're away (the timeout plays only the last one missing); the story scrolls back; another player is no longer also a stranger (F127/P44); the lock says its energy (U42) |
| 2.32.2 | CCODE-779 | A claim is on record once (F128); the Codex list marks claims |
| 2.32.4 | CCODE-780–782 | A choice always travels (`withExtras`); in a party the header says "Your day N" and a shared telling names no day number (F130); old choices say whose (F131); a late choice is said and its energy returned; no save left behind when switching characters |
| 2.32.5 | CCODE-783 | A craft can join an act already chosen (F132); the shared telling carries every act (F133); an away part says "you" (U44) |
| 2.32.6 | CCODE-784 | A party's round can move the room: the leader's game enters `placeUpdates.subPlace` and the others' headers follow (F135) |
| 2.32.7 | CCODE-786–788 | The away timer for everybody missing; "I'm still here"; names the GM wasn't shown are logged |
| 2.32.8 | CCODE-789 | No journey from a guess that doesn't name the place; the moment of intent sits above the greyed choices (F160) |
| 2.32.9 | — | The story so far sits under the choices, newest first (Erik's layout note, 09:00) |
| 2.32.10 | CCODE-791 | Money paid in the story reaches the purse (F169); a spoken debt is recorded; Back keeps the beat (F170); Learn shows its lock (F168) |
| 2.33.0 | CCODE-792 | Split up, stay a party (addendum 7): groups by place, Meanwhile, going to a friend, the area, the clock cap and the call for help |
| 2.33.1 | CCODE-793 | One NPC mind, as a trial that is off (Machine → Model & cost); the hourly runs leave it off |
| 2.33.2 | CCODE-794 | Aevi's open list: a hire with an empty purse is refused or owed (F166); companions keep the player's acts (F167); one choice, one act (U49); Marrow is "it" (P56); level-up advice in names (P38); P47, P36, P48–P54, P43/U40, P41, U46, U47, U51, F93 |
| 2.33.3 | CCODE-795 | NPC minds on in developer play (`?mind=0` turns them off for a visit); sheets that grow themselves (§10); names from the pools, look-alikes logged (§9); F173–F177 |
| 2.33.4 | CCODE-796 | The page outlives the scene (F178); a person a thread names gets a mind (Corv) |
| 2.33.5 | CCODE-797 | ＋ asks, with the next thing you do; a no stands three days (F172 / P58, Erik's ruling); a family name can't be minted from another person's first name (F179) |
| main (PR #24) | Aevi, S29 | The fight panel: the foe's name, a variant's title, the player's words keep their case (F185, F186). No version bump |
| 2.33.6 | CCODE-798 | The Canon keeper, on trial: what is already so and bears on this turn, handed to the GM (dev panel shows the list) |
| 2.33.7 | CCODE-799 | A move typed in a fight is read for what it does and reviewed; a blow is taken once; F180, F181/P59 (moments), F184, F185, F187 |
| 2.33.8 | CCODE-800 | What lasts in somebody changes when something happened to them (sheets by a cause) |
| main (no bump) | CCODE-801 | An update that has started to publish finishes |
| 2.33.9 | CCODE-802–805 | The choices are what this character would think of: their best and worst, their likeliest crafts, their days, a companion's idea (Aevi's §14) |
| 2.33.10 | CCODE-806, 807 | Choose how your choices lean (Lead with · Stance, above the choices and in Play-style); one of them ambitious (P64, P65); Session 30's fixes (F189, F190, F192, F194, F196, the scene picture, a place's name, P58) |
| 2.33.11 | CCODE-808 | Minds that are muddled, swayed or commanded (Aevi's §15); dev buttons Muddle, Sway, Command |
| 2.33.12 | CCODE-809 | F198–F203: a pair only at 40 in 100 or better; Command asks the GM; a stage says its item is gone; a companion's words are its own; money told on both sides is paid; a worn frame is quoted back; "nothing new" says so |
| 2.34.0 | CCODE-810 | Who saw it (§12b, §12d): witnesses on every new line, `seenBy` and `tell`, "What they know of your story" on a person's page; a person the scene names and the player speaks to gets a mind after two tellings |
| 2.34.1 | CCODE-811, 812 | What is still to come: promises, meetings and threats with their hour ("Still to come" beside the quests and on the Quest Log); F204, F205, F206 |
| 2.34.2 | CCODE-813 | Crafts that see ahead (nine FORESEE crafts) read the list; a critical failure files a false one |
| 2.34.3 | CCODE-814 | Somebody you fight has a mind of their own (dev, `?mind=1`, one-to-one, on-record foes only) |
| 2.34.4 | CCODE-815, 816 | F207 (a promise said before light is for the coming dawn), F208 (open promises on the person's page; "not yet met" dropped once met); people act on their own wants, logged only (Machine, `?mind=1`) |
| 2.34.5 | CCODE-817 | Crafts that read people (what they want, feel, refuse, keep back, hide) and the past, by rank and degree; "What you have read in them" on their page |
| 2.32.0 | CCODE-776 (shared table S2–S5) | One round, one telling: everybody locks a choice, one GM call tells it to all; a part only you see; who has chosen; the leader's straggler calls; leaving takes the story home. Erik's ruling: the GM tells the other characters again (773/775's asking-again and cut are out) |

CCode's notes say each release waits on Erik before going to the family site. The address we play on (`singularity.orkstrtdkaos.com`) followed main to 2.31.x (the live session played 2.31.0 at 17:40).

---

## 2. Checked live, and not

CCode has no model key, so every GM-side change was tested with stand-in replies. Below, "not checked" means no real model has seen it yet.

| Release | What CCode asked us to check | Status |
|---|---|---|
| main (no bump) | PR #62, Session 77: a quest days away isn't "here"; a made quest's ways through have no numbers for names; "let it go" and "change" are big enough to press; *Before the Salt*'s stakes in plain words (F455 to F457) | ✅ **Merged, S77**: smoke, how_it_works, import_integrity and CI green on the merged tree; looked at headless at 1264, 768 and 390 px on Maren's save. ✅ Served live, 04:40. ⬜ The log's new line with a quest open |
| 2.52.0 to 2.52.3 | CCODE-1173 to 1176: made crafts wait for Erik's yes (8 are waiting on the Author page); the glass finds every place; who walks into the dark; a quest that turns on one thing | ⬜ The yes is Erik's. The glass, next run |
| 2.51.3, 2.51.4 | CCODE-1171, 1172: the Creator makes quests; what an ending leaves | ◐ S77: one was made for Maren, filed for everybody and taken up ✅, and Carol told her the truth of it in the story ✅. ❌ It can't be played as written (P194). ⬜ A ripple |
| 2.51.2 | CCODE-1170: one quest, one record, for every player | ◐ S77: the world's record has Maren on it. ⬜ Another player coming into it |
| 2.51.1 | CCODE-1169: a quest comes through a door | ◐ S77: nothing was offered to her but the one; ❌ a place 19 days off counts as here (P194). ⬜ "Heard of" |
| 2.51.0 | CCODE-1168: every name answers, and one window | ⬜ Not opened |
| 2.50.10 | CCODE-1167: what each of them does when you die | ⬜ Nobody has died |
| 2.50.9 | CCODE-1166: money meant, money once; a meal feeds; each sentence its own hour (P161, P162, P163, P176, P178, P179) | ⬜ None came up (no money moved; no power thought during the run) |
| 2.50.8 | CCODE-1165: the glass on a phone; a shape steers what's suggested (P177, P181, P188) | ⬜ Next run |
| 2.50.7 | CCODE-1164: a second story isn't the first (P175) | ✅ **S77, live:** the retold one thrown away, and *The Ledger Under Wenna's Name* written from what she did on Day 11 |
| 2.50.6 | CCODE-1163: a place is made once (P173) | ◐ S77: a walk across town, and no card ✅ |
| 2.50.5 | CCODE-1162: a trade for everybody; somebody comes with work | ◐ S77: her trade, right, on the sheet ✅. ❌ Somebody was sent, never came, and counts as a no (P196) |
| 2.50.4 | CCODE-1161: work agreed is a record, and paid | ◐ S77: agreed, changed and paid, once ✅. ❌ Goods never reach the pack (P195). ⬜ Coin |
| 2.50.3 | CCODE-1160: a hired horse, with terms | ◐ S77: the pack says the terms ✅. ⬜ Ridden, given back, bought |
| 2.50.2 | CCODE-1159: what the playtest found untrue | ◐ S77: P182, P186, P191 ✅; P187, none in eight turns. ⬜ P180, P183, P184, P189, P190. ❌ P156 |
| main (no bump) | PR #61, Session 76: the glass's search takes a person or a place by Enter and says when there is nothing; the update banner's two buttons together (F449, F450) | ✅ **Merged, S76**: smoke, how_it_works (8118 ok), import_integrity, save_fixtures, schema_census and CI green on the merged tree; looked at headless at 1264, 768 and 390 px on Maren's save. ✅ S77, live: the banner's two buttons. ⬜ The glass's search |
| 2.50.1 | CCODE-1158: hide in the sense step; "a real fight" and "above you" by measured size | ⬜ Needs a fight (next run) |
| 2.50.0 | CCODE-1157: a character let go into the world | ◐ S76: the page opens and offers the right home ✅ (headless). ⬜ Letting one go, and meeting them in another game: Erik's, or the test character with his word |
| 2.49.10, 2.49.11 | CCODE-1155, 1156: a death that is real; carrying on as one of your own | ⬜ Nobody has died. A test character's, with Erik's word |
| 2.49.7, 2.49.8 | CCODE-1152, 1153: a look for each shape; stacks of pictures | ⬜ Pictures are off for the runs: Erik's or the live session's |
| 2.49.4 | CCODE-1149: road foes have real health, and the card's words are true | ⬜ Needs a fight on a road |
| 2.49.5 | CCODE-1150: the glass is part of the game | ◐ S76: on Level Up at three widths ✅, with her name and crafts. ⬜ A craft bought from its card; a plan kept |
| 2.48.2 | CCODE-1140: every line of news goes where it belongs | ✅ S76, Maren: 55 news, 40 Everyday, 38 Updates, each in its own group; the four lines over the scene were all news |
| main (no bump) | PR #60, Session 75: a finished story's page says what you did; the craft advisor is told a school's name (F445, F446) | ✅ **Merged, S75**: smoke, how_it_works (7802 ok), import_integrity and CI green on the merged tree; the finished page looked at headless at 1264, 768 and 390 px on Maren's save. ⬜ The advisor's words, at somebody's next level |
| main (no bump) | PR #59, Session 74: the world in a glass fits its window, and the card about a people stops where the buttons begin; on a phone the bar is one line that slides (F441, half of F421) | ✅ **Merged, S74**: smoke, how_it_works (7802 ok) and CI green on the merged tree; looked at headless at 1920, 1264, 768 and 390 px. ✅ The glass's page is served live, 04:53 (inside a people, the card ends 12 px above the bar); the new frame in the Library ✅ S75, live at 1920 px. ⬜ The slide by touch, on a real phone |
| main (no bump) | PR #58, Session 73: the craft advisor is told what each craft rolls on, and only the eight attributes; the Party tab's counts sit with their own notes; the News in order of day (F435 to F437) | ✅ **Merged, S73**: smoke (4929) and how_it_works (7802 ok) and CI green on the merged tree; looked at headless at 1264 and 390 px. ✅ S75, live, Maren's level 15: it named what each craft rolls on, rightly |
| main (no bump) | PR #57, Session 72: the craft step at creation says what your sense does, keeps your place and shows the whole wheel; the six shapes in plain words; a stilled aura says so; "out of your pack"; "up early" as a chip; `took` declared (F422, F424 to F426, F428, F429, F431) | ✅ **Merged, S72**: smoke, how_it_works (7802 ok) and CI green on the merged tree, which puts **main green again** (red since 00:23, Maren's own save); looked at headless at 1264, 768 and 390 px. ✅ Served live, 00:49 (read in the files). ⬜ "out of your pack" in play |
| 2.45.2 | CCODE-1114: how they took it | ✅ S72: Dorrin's record, in her own words, true to the beat |
| 2.44.6 | CCODE-1104: one sense, chosen at creation | ✅ S72, headless, Quick start: a people with none of its own chooses one of three. Fixed on PR #57: what each does (F424). ⬜ The other two doors; a character played with it |
| main (no bump) | PR #56, Sessions 67 to 71: the news at full width on a phone; how far short the purse is; the mark where a legend fell; every creation door says what it's waiting for; the pack's names whole; the purse's numbers; the sheet's readouts by keyboard; the aura's line under its choice; the giver's name; "Where:" you can read (F395 to F397, F403 to F406, F413 to F418) | ✅ **Merged, S71** (`f0d530e9e`): CI green on the merged tree, which puts **main green again** (red since 20:44); looked at headless at 1264 and 390 px. ✅ Served live, 22:45 |
| 12-17, 22:00 (Q61) | The world in a glass, from the Library | ◐ S71: opens, and is handed Maren's crafts ✅. S74: its controls show at every size, and inside a people nothing covers them ✅ (PR #59). ❌ The keyboard, and names cut or piled up (P177); its card reads the catalogue's shorthand (P188) |
| 2.45.1 | CCODE-1113: the powers think | ◐ S71: one thought, and its plan reads well (the Halls of Wellspring: "ride out to the Grief House villages and bring the bereaved to the hall"). ❌ `?mind=0` doesn't hold it (P176) |
| 2.44.0 | CCODE-998: an aura says what it does to this craft | ◐ S71: the line and its numbers are there ✅; its look fixed on PR #56. ✅ S72: stilled from the Company list, the odds move at once (its words when off: F422, fixed). ⬜ "Still it" on a choice; in a fight. U71: helps 0, hurts 16 |
| 2.43.4 | CCODE-997: the next story rises from the last one's ending | ❌ S71: it came, and it was the last one again (P175). ❌ S75: the third one too, two turns after the second ended |
| 2.40.18 | CCODE-972 to 978: P165, P166, P167, P169, P171, P172, P174 | ◐ S72: P167 ✅ in a sentence of its own (S73 again), ❌ after a question (P178); P166, the pack agrees, the meal feeds nobody (P179). ◐ S73: P172, the pool had the hands and her own list didn't (F435, on PR #58). ⬜ P165, P169, P171, P174 |
| 2.40.17 | CCODE-969 to 971: P170, P164, P173, P109 | ◐ S71: food on the card ✅. ⬜ A new hire; a leg eaten. ❌ Maren is still at the ghost landing (waits on A) |
| 12-17 | CCODE-994, 995: the lines under each ending; a finish lands as a card | ◐ S75, live: both come, the card one telling later, and the choices after it don't repeat the story ✅. ❌ The lines name people as peoples (P189); "0 days" for everybody (P190). ⬜ The finish's picture; a line held back for want of Insight or Reason |
| 2.41 to 2.47 | The rest of 12-17: people who keep faith, fear you or leave; meeting up; an ending shut because it wasn't earned; emergencies; auras for others; the sense at creation; readings; missions, gatherings, service; the Fair Hungers; Dread Mantle | ⬜ One row until a run meets them; split it as each is seen. Solo can meet: the sense at creation (a test character), meeting up by letter, an earned ending, a gathering at the Halls |
| main (no bump) | PR #55: the news of a time away stays till it's read; unticked boxes on the road card; the phone's craft list keeps the keyboard's place; "cannot:" lines readable (F389) | ✅ Merged, S66: the whole suite and CI green on the merged tree (with 2.40.9); looked at headless at 1264 and 390 px. ◐ S67, live: the dark tick boxes ✅; ⬜ the news staying after a tick |
| 2.40.13, 2.40.14 | CCODE-964, 965: pictures say what is there and how tall people are; a place is painted the way its people paint | ⬜ Pictures are off in these runs. The eight painters are Aevi's to write (C) |
| 2.40.12 | CCODE-963: a legend's death has one picture, for everyone | ⬜ Needs a real death, with pictures on |
| 2.40.10, 2.40.11 | CCODE-961, 962: a legend's death is a card, first in the news; The World lists the fallen; the map marks where | ◐ S67, headless on Maren's save with three deaths put on it, at 1264, 768 and 390 px: the card, the order, a killer nobody saw, "fell in" and "fell at", "the way back is sealed" ✅; F395 and F397 fixed on PR #56. ⬜ A real death, and one in play. ❌ The region map has no mark (P165) |
| 2.40.9 | CCODE-960: what comes first (§30): the romance gate is called; a second kindness carried to the next day; a threat carried out is not a word kept | ◐ S67, live: "you kept your word" warmed Corvane and Sol once each ✅. ⬜ The gate, a second kindness, a threat: none came up |
| 2.40.8 | CCODE-946 to 952: one game tells a party's scene; arrivals; names once; the scene's own stored prompt; Recall | ⬜ Needs a party at a table (the live session's) |
| 2.40.2, 2.40.5 | CCODE-945, 948: Last Gift | ⬜ Needs somebody newly dead and the craft; nobody here has it |
| 2.40.1 | CCODE-944: the crafts on a phone, a list, and the wheel zoomed to your own people (P37) | ✅ S66, headless at 390 px on Maren's save: the list reads well; the wheel's names are about 9 px. ⬜ On a real phone |
| 2.40.0 | CCODE-943: everybody has a sex; asked at the start of play | ◐ S66: the question, headless at 390 px ✅; all eight of Maren's people have one ✅. S68: the step in the three creation doors, headless at 1264, 768 and 390 px ✅ (two of them didn't say what they were waiting for: F403, on PR #56) |
| 2.39.63 | CCODE-941: minds, the keeper and the check for everybody | ◐ S66: the keeper and the check run; `?mind=0` still keeps the minds off ✅. ⬜ What a player without developer mode sees |
| 2.39.62 | CCODE-940: the family feed's gentle line | ⬜ Needs a post; the runs don't post |
| 2.39.61 | CCODE-939: the opening starts with two counted crafts (P57) | ⬜ Needs a new character through the opening door |
| 2.39.59, 2.39.60 | CCODE-937, 938: a cut-off telling keeps its words; the character is "you" | ◐ S66: five tellings, "you" throughout ✅. ⬜ No cut-off telling came |
| 2.39.56 | CCODE-934: a partial "partly succeeds"; no two crafts share a name | ✅ S66: The Long Watch on her sheet. ✅ S75, live: a partial came (97 vs 82) and was told as one: the shore drawn, the water left blank |
| 2.39.54 | CCODE-932: a road takes only who goes (P157) | ✅ **S66, live:** a tick each, "stays here, and is still of your company", and the days, horses and food follow. ⬜ A fresh no, unticked by itself; ⬜ whoever stays, met again |
| 2.39.52 | CCODE-928, 929: the 5.5 models by name; answered questions come off a place's list (P160) | ◐ S66: the models ✅ (the world's tick is answered by Opus 5.5, see B). ◐ S73: the card opens from the header and lists no questions; hers is the ghost landing, so it can't be judged |
| 2.39.57 | **The scene-order prompt (CCODE-935).** The telling's cached prompt is now a copy of the scene's first beat; what changed since is in a "SINCE THIS SCENE BEGAN" block that wins. Check on a real telling: after a payment, an item used or someone moving mid-scene, does the telling use the NEW purse, pack and situation, never the frozen ones? Look for any line that tells an old amount or a person where they no longer are. Also: on the models page, the playtest's later tellings should write well under 3,000 tokens each (cache alarm) | ✅ **S66, live (2.40.8), five beats:** the first telling wrote 85,911 to the cache, the next four **0**, over a payment, people moving, two places and a reopening; no old place, person or purse told. The purse figure was right; the same wage was still paid twice (**F387 → P162**), because the purse says how much and not what for. Simulator, 12-16 18:3x: five beats with a payment, an item and people moving, **no cached block rewritten on any beat**; the plain part ~15,000 characters a beat against ~45,000 before. A real model hasn't seen it yet |
| 2.39.58 | **The third try reads the cache; pictures off asks for no picture (CCODE-936).** With pictures off, no portrait or kept picture should load (watch the page's network: no singularity-art requests). A telling that fails twice should still arrive | ◐ **S74:** a telling that failed once arrived on the second try, read from the cache (85,426 tokens); 33 s for the player (why it failed: P187). ⬜ Not checked: the runs play with kept pictures shown (`art=static`), not off; no telling failed in S66 |
| 2.29.0 | Choices name the right craft and charge it | ✅ Seen live, 13:30 (Palework charged exactly 3). Session 26: "✦ Long Reach · 4 energy" charged "Long Reach, standard 4". Session 25: "Do It — Land Knowledge, Standard, 4 Energy" charged 4. Again Session 21: "✦ Rivercraft · 5 energy" charged "Rivercraft, standard 5". Session 22: "✦ Way-Sense · 3 energy" charged standard 3, "· conserve, 2 energy" charged conserve 2. Session 24: Way-Sense standard 3 and "✦ Road Ahead · 3 energy" charged 3, both right |
| 2.29.0 | The GM keeps who did what | ⬜ Not checked on purpose |
| 2.29.0 | Two crafts offered together at good moments | ✅ **S53:** "Quiet the room's last held breath first, then read what the arcade feels" (Quiet the Room + Feeling-Sense, conserve, 4), leaving the arcade at dawn. Offered, not taken |
| 2.29.1 | The own-story fold | ✅ Both characters, 13:55 |
| 2.29.1 | ~~The GM reports stages already lived~~ | ❌ Didn't happen with Sonnet. Replaced in 2.30.0 by the engine's own question ← stale, see po/AUDIT_20261214.md:1125 (one list §5) |
| 2.29.1 | Pace: a closing choice by beat 4, the world moves at 8 | ◐ A closing choice appeared at Halvard's beat 5. Both arcs were then resolved by hand, so no verdict on whether 8 is right. Session 20, the describe-door test character: stage 1 of 3 met on beat 1 (the crossing itself, before the heron's spot was seen); beats 2–4 held at 1 of 3. Session 21: still 1 of 3 after seven beats, though beat 6 found the heron's spot (a putty-filled slot); no closing choice yet. Session 22: eleven beats; the catch-up card offered stage 2 after beat 9 (answered Not yet); no closing choice |
| 2.30.0 | The catch-up card ("You may already have done this part") | ✅ **Session 29 again** (2.33.5, Maren): the reason now starts "You…" and ends on a sentence (P49 ✅), but it offered "learn what its symbol says" one beat before she had read it; I answered Not yet and the stage landed on the next beat by itself. ✅ **Session 22, live**, after the test character's ninth beat: the card, the reason, the stage, "Yes, mark it done" / "Not yet" (696×50 each). I answered Not yet; it went, as designed. The reason is in the judge's voice and cut at 260 characters (F143 → P49). Before: Both arcs were closed by hand before it shipped. Session 20: the test character's story is open (1 of 3) and no card came, rightly (nothing lived before the story). Needs a story that gets ahead of its stages |
| 2.30.0 | Describing yourself fills attributes and story fields (P2) | ✅ Session 19, live (test character "Test — describe 2026-12-13"): attributes 4/2/2/4 from "strong arms… bad at reading", sex female from "a woman", livelihood, joy, why and story in her words. But the companion she named was swapped (F137 → P46), and the Story step cut what it carried (F138, PR #14) |
| 2.30.0 | An ending's receipt reports what it pays | ✅ **S49, live, Maren, 2.39.3:** "The Thin Door — Read (+120 xp)", 432 → 552. What it says changed reads properly since PR #34 (F283). The ending itself has no telling (**F285 → P100**) |
| 2.30.1 | ~~The road card catches the GM offering a departure (was F77, now F96)~~ | ⬜ Not checked on purpose ← duplicate of F96, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.30.1 | Ordinary words don't raise the road card by mistake | ◐ Session 20, live: four beats of "pole across", "the far pier", "the spring crossing", "cross the river" at Bedrock: no road card. One town; not a verdict. Session 21: three more beats ("the far pier", "walk the plank over"), still none. Seven beats, one town. Session 22: two beats walked the road from the quay to the gate yard, which is in Bedrock: no card, and the room moved to "Weighmaster's gate yard" ✅. Nine beats. Session 24: two beats down the causeway: no card (twelve beats, one town), but the room didn't follow this time (F48) |
| 2.30.2 | Two players in one town: does the GM point one to the other, and leave the lawspeaker role alone? | ✅ Live session 17:40 (v2.31.0): Vell and Halvard on the Lower Terrace; the GM sent Vell to Halvard and kept him as the lawspeaker (F82 holds). New: the GM voiced the other player (F107) |
| 2.30.2 | The meet-up buttons and "near" wording, live | ✅ Live session 17:40: both play screens named the other; start, then join, in four clicks; banner "Shared scene: Vell Saumblau, Halvard Ness". Side panel lags the banner by a poll (U34) |
| main 16:38 | PR #4 (wheel count, "What you did", Plan wording, quest date, crow flight, meet door) | ✅ Session 11, local copy of main: Verists 11/13, The Cut Page's ending shows, Plan says "Couldn't reach the GM…", "started on 12/12/2026", "as the crow flies; the road may be longer", door 245×24 |
| main 16:38 | PR #7, the Company panel | ✅ Session 11, looked at at 1264 px (390 in section e of the log): one row each, Vell not on her own list. The → buttons are 23×17 (F3) |
| main 16:38 | PR #5, the opening globe's traveller lights | ◐ Session 19, a new character's opening film: it zooms straight to Bedrock; no other traveller's light in the frames I caught. Worth one slow watch |
| 2.29.0 | P29 / P30: the story said to a screen reader; landmarks | ✅ in code (CCODE-751): `#said` live region holds the newest telling; one `main`, one `nav`. No real screen reader yet |
| 2.29.1 | ~~F34, a moment picture on a crit~~ | ❌ No picture on Vell's crit (turn 58). Not re-checked since ← duplicate of F34, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.31.0 | ~~Said: somebody's word is filed as "(claim) X says: …"~~ | ❌ → answered in 2.31.2 (see below). Live 17:40 (F108): Corvin's "never opened" was never filed. Session 12 read Vell's 17:47 save: 0 claims in 46 facts; Corvin's Codex page shows only "lawspeaker holding a disputed standing seal" **S50 ✅:** Maren's save holds claim-1 to claim-13, Motet's newest "Nobody has shown whether it is so". ← duplicate of F108, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.31.0 | Seeing through: a truth craft turns a claim into "(lie, seen through)" | ◐ The telling sees through (Fault-Sense 8 vs 64, Verity 59 vs 67); the record doesn't, because there was no claim to expose. The admission went in as a shown fact and under the Codex's "Standing Seals", not Corvin's page (F108) |
| 2.31.0 | Holding: Falsecraft / Made Truth makes a lie pass until it breaks | ⬜ Not checked. Neither Vell nor Halvard has a lie craft |
| 2.31.0 | Codex: "What they've told you", "Lies you're holding up", "Heard, from nobody…" | ◐ "What they've told you" ✅ live, Session 16, with `claim-1` and "Verity: they believe it" (under the wrong name, F127). The other two still have no data |
| 2.31.0 | Shared: a people-scale lie heard as a claim in another player's game | ⬜ Not checked. Needs Falsecraft rank 3 or Necessary Fiction |
| 2.31.1 | A changed truth is kept with both days (`change`) | ⬜ Not seen. No fact in Vell's save carries an end day yet |
| 2.31.0 | CCode's note: a Codex entry with no heading | Seen, Session 12: the "two notebooks" lore entry (`label: ""`) is left out of every list and search; nothing is lost (The Missing Page holds the same fact) |
| 2.31.2 | ~~F108: a lie seen through is filed as "(lie, seen through)", and a new "he says…" as a claim~~ | ⬜ Needs a live truth-craft turn. Session 13: none since 2.31.2; 0 "(claim)" or "(lie" facts in Vell's 18:19 save. Corvin's two old lines stay plain facts by design ← duplicate of F108, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.31.2 | F107: in a shared scene the GM writes no words or decisions for the other player | ◐ Session 13, from origin: held on the one beat played after it (Vell, 18:19, on 2.31.3): no line or choice for Halvard. The GM still writes his body ("his hand has gone to the kerchief… without his noticing"). One beat; keep watching |
| 2.31.3–2.31.4 | A reload keeps the partner's turn; leaving leaves cleanly; Catch up whole; the want leaves the box; the fold folds | ✅ mostly, live session 18:00–18:40 (two tabs): see the log's "Party play, tested as features". F115, F116 open |
| 2.31.5 | The first join asks about the scene open now (hour read from Vell's save) | ✅ Live session 19:10: the join box reads Day 1 night → Day 2 dawn, nine hours, no sleep |
| 2.31.5 | The arrival reads as an arrival, and the GM leaves the other player's character alone in it | ◐ Live 19:10: the arrival reads as one and leaves Vell alone; Halvard's next turn spoke for her (F121 → 2.31.7) |
| 2.31.5 | Both headers show the same part of the day after each turn | ✅ Live 19:10: both say dawn, and the room is Vell's on both |
| 2.31.2 | U34: the side panel says whose turn it is when the banner does | ✅ Superseded by 2.32.0 (no turns). Session 16, live: the column and Company agree ("choosing…" / "has chosen"), and the column says "Choose what you do. The round is told once everybody has." U41 closed by it |
| 2.31.6 | The card's days, food and clock agree, and the arc is named (F118) | ✅ Session 14, sandbox: card 192.1 days ("The Poles Pull makes every road about 2.2 times as long"), set out on foot, arrived Day 197 from Day 5 |
| 2.31.6 | Hire or buy a horse on the card; prices | ◐ Session 14, sandbox: "Hire a horse for 14 crystal — 48 days" and "Buy… 20" (arithmetic right); with 0 crystal, refused only at Set out, in good words (U40). Quill isn't counted as a rider (F126 → P43) |
| 2.31.6 | Ask in town for a horse; a flyer carries you; an ally and one horse (CCode's three "worth trying live") | ❌ **S67, live, the horse:** hired in the story, 13 scrip paid, the reins in her hand, and the road card still says "on foot" (F392 → P164); **S68:** still, three tellings later, and asking the GM doesn't mend it (F402). ⬜ The other two |
| 2.31.6 | CCode's reading of which crafts fly or carry (`PACE_DEFAULTS.crafts`) | ⬜ Mine to read (section C) |
| 2.31.7 | F121: a telling that speaks for the partner is asked again, or cut at "You wait for Vell's answer." How often it asks again; whether a cut one still reads | — Superseded by 2.32.0 (Erik's ruling: the GM tells the other characters again; the asking-again and the cut are out). Session 17 |
| 2.31.7 | ~~F122 interim: each GM hears the others' companions and allies~~ | ⬜ Needs a shared scene ← duplicate of F122, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.31.7 | ~~U38 "(you)", F124 the join box holds still~~ | ⬜ Needs a shared scene ← duplicate of F124, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.31.7 | P41: the same bytes write nothing | ✅ Session 29: 13 save and profile commits from Maren's game, every one changed lines (none empty). ◐ Session 14, origin after 19:46: 5 of 5 saves changed a file; 2 profile commits (19:51, 19:53) didn't, just after reloads: the profile memo starts empty in each tab (added to P41) |
| 2.31.8 | U39: the open party panel leaves "Do it" reachable | ✅ Live session, 958 and 390 px |
| 2.31.10 | U38 "(you)" in the party panel | ✅ Session 15, live at 1288 px: "♛ Vell Saumblau (you)" |
| CCODE-774 | Table chat: players talk, the GM never sees it | ◐ Session 15: present under the party panel, headed, box labelled. Not sent (it would land on Erik's screen) |
| 2.31.10 | The voice check follows "he" / "the giant" (no lines for another player's character) | — Superseded by 2.32.0 (same ruling). Session 17: in rounds 1–2 the GM gave Usnea, away, no words; Vell spoke one line in her own chosen act. Before it (Vell, 19:53, 2.31.8) the GM gave Usnea Beard three spoken lines as "the bark-giant" and never used his name: the case this fixes |
| CCODE-774 | One cast: an NPC two players met is one person; a lie broken is broken for the party | ⬜ Needs a beat. Leftover from before: Usnea Beard is in Vell's save as the NPC "Tamsin Oakhollow Ruhn", recruitable (F127 → P44) |
| CCODE-774 | The strictest content rating while together | ◐ Session 17: in code (`tellingCeiling` → `partyCeiling`, app.js ~5528). The table is PG-13, PG-13 and R+ (Usnea); both rounds read PG-13. Not proved: no beat yet that would have gone past PG-13 |
| 2.31.10 | A turn that didn't reach the party says so, and resends | ⬜ Not seen (needs a failed send) |
| 2.31.0 | Said, with a real model: a claim on record | ✅ Session 15, from Vell's 19:53 save: `claim-1` ("came to see what it keeps, not to take"), basis said, read by Verity as *believes*. Filed under the wrong name (F127). Session 22, the test character: five claims (`claim-1`…`claim-5`, basis "said"), each from a person's words; all stamped day 1, though the last was said on Day 2 by the header. Session 23: `claim-6` (an ordinary beat) has the right day and room; `claim-5` (a Plan that walked rooms and crossed midnight) has the turn's starting ones (F145 → P50) |
| 2.32.0 S4 | The play column is the table; the dock is gone | ✅ Session 16, live 1288 px, and 390 / 768 px in an iframe: party block above the choices, nothing clipped, no sideways scroll, every control in it ≥ 24 px and named. A floating party panel still flashes over the character list while the game loads |
| 2.32.0 S2 | A choice locks; status agrees; a reload keeps the lock | ◐ Session 16, live, one tab: locked in ~1 s, on origin within a second, survives a reload, no second energy charge. "Status agrees on both" needs the others' tabs (live session). The lock's 5 energy: ✅ said since 2.32.1 (seen live 22:16) |
| 2.32.0 S3 | One GM call per round; same shared text on every screen; private part only on its owner's; a failed call keeps the locks | ✅ Session 17, from the record (2.32.3): rounds 1 (22:36) and 2 (22:46) each one entry by the leader; the shared text is byte-identical in all three saves (1,928 and 572 characters); each save holds its own different private part (`only`). A failed call: not seen. Before: ❌ Erik, 22:21: take the others' turns. Vell locked, Halvard backed her up, Usnea chose, and **his lock never reached the table**: a hyphenated name ("Tuning-warden") throws in `engine/table.js` `factsOf` and fails every scene push (**F129, P0**). Fix on **PR #12**, left for CCode (Erik, 22:30). Also seen: three clocks at one table (F130), Halvard's choices from before Vell's beat (F131) |
| 2.32.0 | The leader's calls: wait, go on without, let the GM play them | ◐ Seen, not pressed (each acts on another player's character). They appear the moment the leader locks (U43: **ruled by Erik 08:12**, spec 4c: a 10-minute away timer, and an away leader's lead passes to an active member; ready to build with S2/S3) |
| 2.32.3 | F129: a hyphenated name no longer stops the party (PR #12) | ~~◐ Session 17, from origin: scene pushes go through again (22:35 on: 2 rounds told, every save and scene write landed). But **Usnea's held lock never reached the table**: no scene version from 22:15 on holds a lock of his; round 1 records him "away, and the GM played them" (timeout, 22:35:07). Lost, not resent (**F134**). CCode, 2.32.4: it "came too late": the timeout ran first; opening Usnea's game now says so and returns the energy, and a table fault can no longer take a choice with it. ⬜ To see live on Usnea's screen Shipped 22:40. Not yet seen live: Usnea's held lock reaching the table and round 1 being told. Vell's save was written at 22:36–22:37 by somebody else's open game, so I didn't reload on top of it~~ ← duplicate of F134, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.32.1 | F127 / P44: Usnea is one person in Vell's game | ✅ Session 16, live 22:16: Usnea under Party only, no ＋, the claim is Usnea's. ✅ Session 17: `table.cast` no longer holds `tamsin-oakhollow-ruhn` (22:47); the name lives on as Usnea's `aka`, and no save's registry holds a Tamsin |
| 2.32.2 | F128: a claim once; the Codex list marks claims | ✅ Session 16, live: "4 facts · 1 claim" on the Kept Hunger, "(claim) Usnea Beard says…" |
| 2.32.1 | CCode's S6 list: a joint act told as one; away kept modest; a cover that hurts; scroll-back after rounds at 390 px | ◐ Session 17, from the record: joint act ✅ (round 1: Vell's walk with Halvard's back-up told as one movement); away kept modest ✅ (Usnea, both rounds: no words, the edge of the group). But the away player's round-2 private part says "Usnea feels…" where every other is "you" (U44). A cover that hurts ⬜. Scroll-back at 390 px ✅ (sandbox, Vell's 22:47 save on 2.32.3): "↑ The story so far" lands on round 1, headed by her choice "(success)", no sideways scroll; the round's "Only you see this" block reads well at 1264, 768 and 390 |
| 2.32.0 / 2.32.4 | F130: one clock for the table | ◐ (header ✅ live, Session 18; see the 2.32.4 row below) Session 17, the saves at 22:47: Day 5 / Day 2 / Day 13, all at hour 12. **By design** (CCODE-781): the hour is the party's, the day each one's own; 2.32.4's header says "Your day N" and a shared telling names no day. ⬜ Not seen: my sandbox didn't load the shared scene. One day for a party is Erik's call (A) |
| 2.32.0 S5 | Leaving takes the table's people and facts home; one Corvin in the registry | ⬜ Not tried: leaving would end Erik's three-player table |
| 2.32.5 | F132: a craft joins an act already chosen; "Vell has put Verity into this with you", with the new odds; an act with no craft can be backed up, not joined | ◐ Session 18, live 1288 px and 390 px (iframe): "Go with somebody" shows Back / Cover / a labelled craft picker / "Join Halvard with it" / "Hold, and watch", tidy at both widths. Not pressed: Halvard hasn't chosen, and joining him acts at a table the live session runs |
| 2.32.5 | ~~F133: the shared telling carries every act (helpers and the away included), with a reading craft in it~~ | ⬜ Needs a told round. In the prompt (`engine/round.js`), not yet seen from a model ← duplicate of F133, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.32.5 | ~~U44: an away member's private part says "you"~~ | ⬜ Needs a told round with somebody away. In the prompt (`engine/round.js` 58) ← duplicate of U44, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.32.6 | ~~F135: a round that goes to another spot moves every member's header~~ | ⬜ Needs a told round that changes spot. In the prompt (`engine/round.js` 108) ← duplicate of F135, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.32.4 | F130 live: "Your day N" in the header, no day in the party block | ✅ Session 18, live: "Your day 5, midday (mid-spring)"; "The party · midday · The Drainage Cut…" |
| — | Vell's new crafts, Honest Price and Numenwork | ⬜ Not used in play yet |
| main (PR #15) | F141: a linked name asks "where" for a place, "what" for a thing, "who" for a person | ✅ Session 21, live v2.32.6: 26 linked names on the play screen, each with the right word (Bedrock "where", Channel Pole "what", Ysolt "who") |
| main (PR #16) | F142: Breather and Sleep say what they do to the open scene | ✅ Session 21, headless Chrome at 1264 and 390 px. ✅ **Live, Session 22**: both titles on v2.32.6 as served |
| main (PR #17) | F144: Plan's goal and steps show their whole text; labels tied | ✅ Session 22, headless Chrome at 1264 and 390 px. ✅ **Live, Session 24**: textareas tied to "GOAL" / "STEP 1"; a two-line step grows 37 → 75 px; the GM-filled step shows whole |
| main (PR #18) | F146: every popover takes the keyboard (focus in and back; Escape closes it as a tap outside does) | ✅ Session 23, headless Chrome at 1264 and 390 px (a play-style chip and an ⓘ; tap-outside and "Got it" unchanged). ✅ **Live, Session 24**: the Energy ⓘ puts focus in the card; a real Escape closes it and focus returns to the ⓘ |
| main (PR #19) | F148, F149, F89: Settings boxes fit their words, the ratio box has its own line and name; the Library says which section is open; Plan's disabled Run it says why | ✅ Session 24, headless Chrome at 1264 and 390 px. ✅ **Live, Session 25**: key and token boxes 360 px, placeholders whole; "Game-hours per real hour" its own name; the Library's rows carry `aria-pressed`; Run it's title "Assess the plan first…" |
| main (PR #20) | F150, F5: a second box under one label is named by the label and its own words (Settings' repo, token); Delete is 28×28 and 14 px from Play | ✅ Session 25, headless Chrome at 1264 and 390 px (accessible names read back). ✅ **Live, Session 26**: the served `app.js`/`style.css` carry both; 🗑 28×28, 14 px from Play, "Delete <name>"; the three sync boxes named "GitHub owner…", "Repo…", "GitHub token", each with the group label |
| main (PR #21) | F152, F155, F156: a craft picked on the wheel says its card is below and links to it; the wheel opened from the play screen comes back to the play screen; "1 entry" under the sheet's Lately | ✅ Session 26, headless Chrome at 1264 and 390 px (the link brings the card into view under the Back bar; Back lands on the telling and its choices; the button reads "— 1 entry"). ✅ **Live, Session 27** (v2.32.6 as served): "Answered Motion: its card is below the wheel ↓" with the card present; the wheel opened from the play screen came back to it |
| 2.32.7 | CCODE-786: the away timer for everybody missing; "I'm still here"; a touch or key counts; the lead goes to whoever chose first, else the longest in the party | ⬜ Needs a party round. Not tried by the scheduled run: Vell's table is the live session's from 08:50 |
| 2.32.7 | CCODE-788: names the GM wasn't shown, logged in the dev report under `names` | ✅ Session 28: Maren's save counts them, `_namesTold {read: 3, found: 0}` after three tellings on 2.33.0. The last dev report on origin (09:13, 2.32.7) predates it and says `names: null` |
| 2.32.8 | ~~CCODE-789 (the live session's F160): no journey from a guess that doesn't name the place; the question sits above the choices, which grey while it waits~~ | ⬜ Not seen. Session 27's three beats and Session 28's four raised no question ← duplicate of F160, see po/AUDIT_20261214.md:1166 (one list §5) |
| main (PR #22) | F157, F162, F163, F165: asides without `*…*`; the great circle named; the picked companion says so; the capacity note names the craft | ✅ Session 27, headless Chrome at 1264 and 390 px on the tree merged with v2.32.8 (the aside, "Pattern-Sense was counted…", `aria-pressed` on the pick alone, the circle's role and name read back). **Merged 09:21** (smoke, how_it_works 5242 ok, CI green). No version bump. Live once it reaches the site |
| 2.32.9 | The story so far under the choices, newest first | ✅ Session 28, live at 958 px: after the choices, grouped by day, each row a fold. Same Day 1 under "Day 1" and "Earlier" (F174); name buttons inside the row summaries (F175) |
| 2.32.10 | F169: money paid in the story reaches the purse, and says "Received …" | ✅ **Session 42, 2.37.4:** "Paid 1 Feeling Coast scrip to Carol Lyall." and the purse 9.08 → 8.08, once. ✅ **Session 41, Maren, 2.37.1:** "Paid 2 Feeling Coast scrip to Pell Anselm." under the beat, the debt cleared, the promise "kept". ❌ but charged twice: purse 11.08 → 7.08 (**F232 → P81**, in B) |
| 2.32.10 | A promise to pay said aloud is recorded as a debt (CCode: "please try it with Hessa again") | ✅ **Session 39, live, 2.35.0 (CCODE-821):** `worldState.debts["pell-anselm"]` = 2 scrip, "his open-end mend lesson", on the first beat after Pell had a record. (Before: ❌ Session 38, F222 → P76.) |
| 2.32.10 | F170: Back from the sheet restores the beat and its choices | ◐ Session 28: Back returned to the beat with its four choices; CCode's case (a beat that also ended the scene) not yet seen |
| 2.32.10 | ~~F168: a gated craft shows its lock on the plain list before Learn~~ | ⬜ Needs skill points (Maren has none until level 2) ← duplicate of F168, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.33.0 | CCode's four: a typed choice that takes you away alone; going back to somebody; alone, absent players kept out; a friend's Meanwhile not known in your scene | ⬜ Needs a party. Maren plays alone; Vell's table is the live session's |
| 2.33.1 | One NPC mind (trial, off by default) | — Not for the scheduled run (CCode: leave it off unless Erik says) |
| 2.33.2 | CCODE-794's five asks: F166 a hire with an empty purse; F167 "the wax I lifted"; U49 two-part choices; P56 a new character with Marrow has no "her"; P38 the advice in names | ⬜ None reachable on Maren this run (13.33 scrip, no hire; no two-part choice offered; no new character; no points). U49 needs a compound choice; P56 a new opening-door character ← ~~F166~~ is a duplicate of F166, see po/AUDIT_20261214.md:1166; ~~F167~~ is a duplicate of F167, see po/AUDIT_20261214.md:1166; ~~U49~~ is a duplicate of U49, see po/AUDIT_20261214.md:1166; ~~P56~~ is a duplicate of P56, see po/AUDIT_20261214.md:1166; ~~P38~~ is a duplicate of P38, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.33.2 | P47: a new character starts with 0 xp and no practice; an old save is credited once | ◐ Session 29: Maren (an old save) keeps the 4/8 practice from the old catch-up, `backfillVersion: 1`, as designed. A new character would show the fix |
| 2.33.3 | CCODE-795: does somebody new get one of the free names? | ✅ **Session 30, one sample:** the new person **Motet Tidewell** (Wellspring, the Brine Stair) is a given and a family name from the Threnodist pools (`minted_names.json` given/threnodist, family/threnodist). Minds stay off for the scheduled run. Side note F193: the names log took "Brine Stair" for a look-alike |
| 2.33.4 | ~~CCODE-796: a scene past fourteen beats, reload, the same beat and choices~~ | ✅ **S50, live, 2.39.3:** the landing's scene closed at 14 beats; reloaded, the same telling and the same four choices. (F178 itself ✅ by the live session, 12-13.) ← duplicate of F178, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.33.5 | CCODE-797: ＋ asks with the next act; they answer in that telling; a no holds; the line over the box | ✅ **Session 29, live, the hard case:** ＋ on Ilse (who had refused before 2.33.5), then an unrelated ask: one telling, both answered, she held her no in her own voice; "(… won't come with you for now: …)" above the telling; she left the ＋ list; the line over the box sits with the choices at 500 px. Copy nit F180. **◐ Session 30:** the same day she refused, Ilse is back on "might come if asked" with a ＋, and a choice offers asking her again (P58 row) |
| 2.33.6 | CCODE-798, the Canon keeper's five checks | ◐ Run by the live session on Vell (log, "2.33.6, the Canon keeper on the real GM", 13:50): 1 mostly, 2 ✅, 3 ✅, 4 one pair voted *without*, 5 ✅. Session 30 saw the dev panel on Maren's turns; not judged |
| 2.33.7 | CCODE-799, the fight's five checks | ~~✅ 1–4, **Session 30, live, Maren**: the dare read as **Face Them Down** in ~1 s, on the review card with her words, and the telling followed it; an odd move (humming the dirge) read as Face Them Down, fair; **health held** through both tellings (19 → 19; 19 → 6 at Execute, then held: **P61 ✅**); no "points". ⬜ 5, a moment picture with Maren in it: none came. **P60 ✅, F184 ✅, F185 fog ✅, F187 ✅ at 390 px.** New from the same fight: F190/P63 (an even exchange told with a wound), F192~~ ← duplicate of P59, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.33.8 | CCODE-800, sheets by a cause | ◐ Run by the live session on Vell (14:40): checks 1, 2 and 5 answered, 3 too few turns, 4 not tried. Minds are off for the scheduled run |
| main | CCODE-801: an update that has started to publish finishes | ⬜ Not seen (needs a publish mid-update) |
| 2.33.9 | CCODE-803: the choices are the character's own; a companion's word about one turn in three | ✅ Live session, 15:16 on 2.33.9 (Vell three turns: her crafts on 3 of 4; Quill's word on turn 2; the mason once). Session 31 (Maren, 2.33.11): her crafts on 2 of 4 in each list, but Marrow's idea on **3 of 5 lists** and quoted as Maren's own question (**F201**) |
| 2.33.10 | CCODE-807's five: (1) a "hard" one in her field that says what it wins; (2) the mason led by hand or body; (3) a companion's idea carried on; (4) "something new" new, not odd; (5) a round that takes nothing has no blood | **Session 31, Maren:** 1 ◐ (three lists, no "hard" in her field; once, under "something new", a two-craft combo that names what it wins but reads "Every instinct says this will fail", **F198 → P67**); 2 ⬜ (the mason, not tried); 3 ✅ (Marrow's question, then the telling answered it); 4 ◐ (with nothing new to offer it reshuffled silently; then the combo); 5 ⬜ (no fight) ← ~~CCODE-807 check 2, the mason led by…~~ is a duplicate of P65, see po/AUDIT_20261214.md:1166; ~~CCODE-807 check 5, a round that takes…~~ is a duplicate of P63, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.33.10 | CCODE-806: Session 30's fixes live | ~~**Session 31:** F189 ✅ (no "Set right" over five tellings; the old "her coat" thread stays, as said); F194 ✅ (Marrow's words come as a question); the scene picture ✅ (a grey hooded coat, her own); F193 ◐ (no new place taken for a person; the log still holds the old one); P58 ✅ in passing (Ilse off the ＋ list all of day 1); F190, F192 ⬜ (no fight)~~ ← duplicate of F192, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.33.11 | CCODE-808's five (Command, Names of Power met, Sway, a craft of yours on a mind, how long it lasts) | **Session 31, dev buttons on Maren:** 1 ◐ (Command landed as the crit: no banner, "Nothing else comes to mind.", three obey choices with nothing to obey, the telling restated the label: **F199 → P68**); 3 ✅ (Sway: fear-shaped, careful choices, "Against the fear: a roll first" on the one way out); muddled ✅ ("You can't tell how hard this is" on every roll); help ✅ (Ilse named the fear, the turn-start roll loosened it); 2, 4, 5 ⬜ |
| 2.33.3 | CCODE-795: free names, a second sample | ✅ Session 31: **Carol Lyall**, the bonesetter; "Carol" is in the Threnodist given pool |
| 2.33.12 | ~~CCODE-809's three: pay an odd sum and see the line; Command with `?dev=1`; the dev report's `telling` part~~ | **Session 32, Maren:** the odd sum ◐ ("Paid 1.25 Feeling Coast scrip to Carol Lyall." and the purse 13.33 → 12.08 ✅, but on a telling that never paid her: the GM's own op, which the both-sides rule skips, **F205 → P71**); Command ⬜ (not pressed); `telling` null after five tellings (no frame warned, no engine-moved money). Also: F200 ✅ (sidebar), F201 ✅ on four lists, "nothing new" line ✅, F203 ◐ (two "like a" in five, never in a row) ← duplicate of P68, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.34.0 | CCODE-810's three: (1) find something unseen, then talk to someone who was there; (2) tell one of two, ask the other; (3) compare "What they know of your story" | **Session 32, Maren:** 3 ✅ (Ilse: two lines, "they were there, day 1"; Carol, not met: no section); 1, 2 ⬜ (next run, at the sheds: Carol wasn't there for the man in grey). New beside it: Ilse's page carries a "[while away]" line for a night she spent beside Maren (**F206 → P72**) |
| 2.34.1 | ~~CCODE-811's three: (1) a promise with an hour shows beside the quests; (2) let the hour go by, see what the person says, open their page; (3) pay in the same act as walking up~~ | **Session 33, Maren:** 1 ✅ in the sidebar and the Quest Log ("At first light tomorrow · you owe it to Carol Lyall"), but filed a day late: said on Day 1 night, the turn crossed midnight, due Day 3 05:00 (**F207 → P73**); 2 ⬜ (29 hours off; next runs); 3 ◐ (no walk this run; a telling that only said "what you can pay" moved no money ✅). "Promises between you" isn't on Carol's page while the promise is open (**F208**). **Session 34 (2.34.5):** 1 ✅ with the day ("At first light · day 2"); **2 ✅**: the hour passed ("Was due earlier today · day 2"), the GM offered "tell Carol first, as you promised", and telling her closed both rows and wrote "Yours to them: kept once · Theirs: kept once" on her page; F207 and F208 ✅ fixed. The old Day-3 copy is still open (**F212**, needs Erik) ← duplicate of P71, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.34.1 | ~~CCODE-812: F204 (a shed in sight is no journey), F205 (pay held until told), F206 (nobody in the scene gets an away line)~~ | **Session 33:** F206 ◐ (three tellings across midnight, no new away line for Ilse or Carol); F204, F205 ⬜ (no walk, no new pay). **Session 34:** F206 ◐ held again (Carol beside Maren all night, no away line); F204, F205 ⬜ (the walk was down a ladder, no road card; no pay). **Session 36:** **F205 ◐** (the good case: "Paid 1 Feeling Coast scrip to Carol Lyall." on the telling that paid her; the case CCODE-812 fixed, a telling that never gets to the pay, not met); **F204 ✅ for the GM's own climb** to Pell Anselm's tar kettle (no card, the header moved), **❌ for a typed ref with a trailing place phrase** ("The Net Menders' Shed Above The Walk" raised "hours on the road"; "Stay here" then dropped the act): F219 → P74 ← duplicate of P70, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.34.2 | CCODE-813: check the nine FORESEE crafts and the ones left out (Attended End, Storykeeper); one on a day when nothing is coming | ⬜ In play: Maren's Pattern-Sense is rank 1 (reads from 3); Halvard's Fault-Sense is the live session's. The read of the nine is mine (section C) |
| 2.34.3 | CCODE-814: spar twice with somebody who knows you; read them, then do what would make them stop | — Not for the scheduled run (`?mind=0`). CCode asks Erik/Aevi whether a second attack in a scene should open a fight (section A) |
| 2.34.4 | CCODE-815: F207 and F208 | ✅ **Session 34, live:** a "first light" promise said at 02:00 landed on the coming dawn and came due that morning; "Promises between you" on Carol's popover and Codex page; "not yet met" gone |
| 2.34.4 | CCODE-816: after some days with minds on, read the "People acting on what they want" log: does it sound like them, is it too much, which would you want to find | — Not for the scheduled run (`?mind=0`; it runs only with minds on). For the live session, or a run Erik switches on |
| 2.34.5 | CCODE-817's three: (1) does any reading give what its sheet doesn't promise; (2) how often people feel it (35 in 100 to start); (3) one point with them for an unasked look | ◐ **Live session, 22:45 (Vell):** Verity on Berrin, success at real odds (42 vs 69), shape only at rank 2, not felt, on his page; the shape pointed at the wrong place (**F210**). **Session 34:** ⬜ on Maren, none of her eight crafts reads people or the past, and she is at 3 of 3 |
| 2.34.6 | CCODE-818: whoever the last telling showed doing something thinks too (short minds on Haiku); F210 the shape of a secret | ⬜ Needs `?mind=1`; the scheduled run stays at `?mind=0` (Erik's cost rule). For the live session |
| 2.34.7 | CCODE-819: a telling held against the record (Continuity, logged only); F211 | **F211 ✅ Session 35, live, Maren:** Ilse's and Carol's popovers read "While you were away: …"; Carol's page has only "Bonesetter of the fishers' quarter". ◐ Continuity, Session 35: 3 tellings read, 0 against the record, 0 secrets told, 1 dropped ("someone set it down in her", an old line of Ilse's, not in the telling: the guard was right). Nothing it missed that I could see. Keep reading it. Session 36: ran on all four tellings (0.7–1.7 s); Machine not opened (SHORT run) |
| 2.34.8 | CCODE-820: the row of who is working on a turn | ✅ **Session 35, live, Maren, `?mind=0`:** lit while working, then seconds: 📖 Canon keeper 1.1 s · ✒️ The telling 17.6 s · 🧷 Continuity 0.8 s · 🧵 Their story 1.0 s; "4 calls, and 18.7 seconds…, 75866 tokens read and 2148 written" under the telling. A typed act adds 🔎 What you mean (1.5 s). "Which does a turn really wait for" needs `?mind=1` (live session) |
| main (PR #25) | F213: a typed act that rolls shows the words typed; F214: a technique card hides a failed picture; F215: "1 thing" | ✅ Session 35: headless Chrome at 1264 and 390 px (the act line with the play screen's class, the card with a failing picture, Machine's line); smoke and how_it_works 5963 ok on the tree merged with main; CI green. **Merged 01:04**. No version bump. **F213 ✅ live, Session 36** (the site serves main): a rolled typed act shows the words typed. F214, F215 not met again |
| 2.35.0 | CCODE-821, the seven findings: F219 the shed; a declined journey keeps the words (✅ **S42**: "Stay here for now" → "What you wrote is back in the box: take the road out of it, or send it again.", the whole act there); F221 Pell on record (and does the GM then send his role?); F222 the two scrip; F223 one row; F216 the price; F217 the scene's end; F218 the dev row | **Session 39, live, Maren:** F219 ✅ (the same words, no card, she walked up); F221 ✅ (on record after his first beat; **yes**, the GM sent role, he/him, 54 a beat later); F222 ✅; F223 ✅ (one row, due-4); F216 ✅ (3 charged 3, surge 7 on the button, conserve 2 charged 2); F217 ✅ ("The scene ends here. Its 14 beats…", next header "The Net-Menders' Shed"; the ending beat's header kept the old place and said evening while the telling said afternoon, fair for the beat that ends it). ⬜ the declined journey (none offered); F218 not watched |
| 2.35.0 | CCODE-821 §17 step 1: the prompt log (Machine, `promptBlocks`); twenty real turns first | ✅ **Past the twenty (S48):** Machine has 47 turns of Maren's, 19% word for word from the top, about 100,000 characters a turn; it breaks most at WHAT THESE PEOPLE CAN DO (15) and KNOWN PEOPLE (13). CCode can read it now. **Session 40: 7 real turns now** (3 of them at `?slots=1`), 27% word for word from the top, about 94,500 characters a turn; broke at WHAT THESE PEOPLE CAN DO (2), KNOWN PEOPLE (1), CODEX (1). **Session 39, 4 real turns:** 20% word for word from the top, about 92,200 characters a turn; broke at "What these people can do" (2), "Known people" (1); 61 parts. Sixteen more turns to go |
| 2.35.0 | CCODE-822 §20 B: the GM tags names (`[[p:…]]`), Machine counts "n of m"; below two in three, shorten or move the rule | ✅ **S48, Machine: 64 of 86 names over 40 turns (74%)**, over the bar of two in three; missed most: Motet (7), Pell (5), Carol (3); none tagged wrong. **Session 40 (2.36.2, after CCODE-825): 5 of 7 over 3 real turns** (0 of 2, 1 of 1, 4 of 4; Machine 5 of 12 over 7 counting S39); over the bar, seven turns short of a verdict. Before: ❌ **Session 39, 4 real turns: 0 of 5** (Pell ×3, Pell Anselm, Carol). Spelling links still work. **F227** (in B) |
| 2.36.0 | CCODE-824 / 826: open questions get a case file (one Haiku call after the telling, two answers at a time); Machine lists them; F228's cut-off answers kept | ✅ **Session 40, Maren:** asked once (17.9 s, 5,532 read, 1,515 written), two mysteries filed, both leading to *The Thin Door*, one "not decided yet", no failures; "Still open" with tellings and days left. ❌ one decision wrong: Pell's two scrip filed as "a mood", and Carol written into the net-mender's question (**F229**). Vell's `failed` staying at 2 (F228) is the live session's ⬜. Over twenty: how many lead to something bigger (2 of 2 so far) ← ~~F229~~ is a duplicate of F229, see po/AUDIT_20261214.md:1166; ~~F228~~ is a duplicate of P79, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.36.0 | CCODE-825: plain words (the check, the help pages, 1,188 craft flags for Erik); F227's tags read back; F225 the keyboard on pictures | **F225 ✅ Session 40** (Tab to a face, Enter opens, Escape returns focus; the side panel's portrait is "Open the picture: Maren Tollaway"). Plain words ✅ in passing ("too little power in the ground here (a thin lattice)"; Machine: 0 house words in 3 tellings). F227: see the 2.35.0 row. ⬜ Layer 2 (a Haiku read as a new player) is mine; ⬜ helper_text.json's nineteen changed pages, mine to read; ⬜ done-when 3 needs a family member who hasn't played |
| 2.36.0 | CCODE-827 §17: the prompt in fixed slots (`?slots=1`, `?slots=2`, dev only), with a side-by-side button; ten turns each and ten of today's | ✅ **S49: the trial is done.** To read a turn: today 93,251 tokens' worth (33 turns), `slots=1` 86,383 (10), **`slots=2` 57,437 (10), 38% less**; 0 against the record in any; votes 2–1 for the slots. Part of the saving is that my ten were one sitting. The default is Erik's (section 3A). Watch F286. Before: **S48: seven more at `?slots=1`, so the ten are done** (14.7–19.3 s; the prose as good as any run; nothing lost that I could see). **Session 40: 3 turns at `?slots=1`**, side-by-side pressed once: slots voted better (more specific, a hook); Machine 1–0–0. The swayed-mind slot order (CCode's watch item) not met |
| 2.36.1 | CCODE-828 §19b: questions live in places, the world keeps time; shops' shelves; "Still open here" on the map | ✅ **Session 40:** Wellspring's card shows "Still open here" with her three questions, no answers. ⬜ the played return after days away (Usnea's week, or Maren leaving Wellspring and coming back); ⬜ `cases.cold` under one in four over a week; ⬜ a shop's shelves told by a trader; watch for another player's character named as a doer |
| 2.36.2 | CCODE-829 §25: a fight is one moment (battle pictures, looked at before kept) | ⬜ Erik's to judge (three ready); pictures off for the runs |
| 2.36.2 | CCODE-830, the small ones: crafts suggested by roll; a companion's craft only from them; the list said to you; "under it all"; a held mind on its page; a command holds items; no raw errors | ✅ **Session 40:** "You promised Carol Lyall you would return…" and "You owe Pell Anselm two scrip…" above the scene and in Still to come. **S48: crafts suggested by roll ✅** (all four on Insight or Reason, her strong side; the note under them gets two prices wrong, P38). ⬜ the other five |
| 2.37.0 | ~~CCODE-831, older ones still true: F104 "[object Object]" places folded; F106 the place card on a phone; U29 undo a craft until the next turn; U31 Author's "Why"; F185 the count; four old stories asked for their ways again~~ | **F106 ✅ S42** (at 390 px the place is a small chip with Look inside and Travel, nothing cut off; its buttons were 23 px, F237); **U29 ✅ S60** (learned, given back for its point, learned again); **F48 ◐ S42** (the stair moved the header to "The Ledger Desks" ✅; after a reload it said "The Public Arcade" with the save's subPlace still the Ledger Desks). Before: ❌ (Session 41: the header says the shed while she is at Pell's lean-to, two beats) ← duplicate of U29, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.37.0 | CCODE-832: the region map painted up close (names sharp at zoom, a power's name centred, the gold number opens a cluster, "Unknown place"); F229 the case-file wording; §21 "Where your acts were sent" | ◐ **S42, the map at 885 and 390 px:** sharp after zoom ✅; "THE HALLS / OF WELLSPRING" on two lines at 390 ✅; the gold number not found here (the clusters read "+1 more", and pressing that text did nothing); "Unknown place" not met; the chip's buttons 23 px (**F237**, PR #28). Before: ⬜ F229 on the real GM (no case file met in S41's three turns); §21 silent under fifty acts |
| 2.37.0 | CCODE-833: a road to Waystone; journeys off the roads (offered where the road is 1.5× the straight line; stretches, hard ground as a three-step plan) | ✅ the journey card, **live session 12:45 (Vell)**: both ways with every cost. ⬜ CCode's three for a real GM: open country told without a road; hard ground worth playing; the place names in a telling. ⬜ events tagged `open_country` (none written yet, mine) |
| 2.37.1 | CCODE-834 §25b: reference sheets for legends and powers; fights drawn from approved sheets | ⬜ Waits on Erik putting the picture service up; then ten sheets for Erik to approve, three fights old beside new. Gearheart needs an `age` (mine) |
| 2.37.4 | CCODE-835: every legend says what people they are (the painter, the who-is card, the GM, a fight's name) | ✅ **S42, in the content:** 66 legends in `tradition_epics.json` carry `people` (46 human, 20 not), each non-human look names its people first. Pictures are Erik's to judge (off for the runs). The Ents' `peoples_of_kind` entry, the Appetite, the fae ears: mine with Erik (C). The live session's Hollow King edit (15:00) now fails §514 ×2 and §520 (P84) |
| 2.37.4 | ~~CCODE-836: a debt paid once (settle and pay read together); a night told to the morning ends at first light~~ | ◐ **S42:** a plain pay ✅ (1 scrip, the purse down 1, one line); the settle-and-pay case ⬜ (Maren owes nobody now); the night ⬜ (no 4–14-hour night told; a 2-hour wait for first light left "dawn" on the header over a still-dark telling, F236) ← duplicate of F236, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.37.5 | CCODE-837: every quest names its place; the drift's edge moves; place names as said / put right / nowhere on Machine | ⬜ Vell's (the live session's): "go to the drift's edge" 1.9 days, "set out for the Choir" 53. Maren's quest is personal. Six places are Erik's to say (CCode's table) |
| main (PR #28) | F237: the region map's chip buttons and the map card's "Places within" chips are 24 px | ✅ **Merged 17:05 (S43)**, no version bump: brought up to date with main (kept main's `flex-wrap`), smoke and how_it_works 6515 ok, CI green on `ca018d9`; looked at with the merged rules injected live (885 px card 24 px; 390 px chip 24 px, no overflow). |
| 2.37.6 | CCODE-838: what people make of you (deeds, not talk; the thin man's people don't rise; each change names the want) | ~~✅ **S43, Maren:** Sol Tidewell's page shows "What they make of you, and why", each line with her want; a second warm beat held ("one scene moves them once"); Corvane down one, marked secret, "wary". ❌ in part: Sol rose **two** on the day they met for a drawing that cost nothing (F239). Vell's warm scenes and `worksAgainst` are the live session's.~~ ← duplicate of F239, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.37.6 | CCODE-839: P83 (Carol's lamp near), F235 (the dev line counts the reading of the words), F236 (hour 5 "before dawn"), F48 after a reload | ◐ **S43:** F235 ✅ ("4 calls, and 20.7 seconds…", my clock 21.1 s); F48 ✅ (the header kept "The Ledger Desks" over a reload); F236 ⬜ (hour 6 "dawn" right, hour 5 not met); P83 ⬜ (no near thing typed). ← ~~F236~~ is a duplicate of F236, see po/AUDIT_20261214.md:1166; ~~P83~~ is a duplicate of P83, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.37.7 | CCODE-840: three quests moved out of the valley | ⬜ Nothing for Maren; Silas's The Mercy (25 days off) is the live table's. CCode's note: `region` still says "valley" on far quests, read only by an opened board. |
| 2.37.8 | ~~CCODE-841: not every mystery is the plot (two in three at most lead to a quest; promises aren't mysteries; a companion never behind an answer); "+1 more" opens a list; the journey card's distance once~~ | ◐ **S43, Maren:** the four questions filed since (m10–m13) lead to no quest, none behind Marrow; m6 joined m1 ✅; "+1 more" ✅ (a list, 24 px). ❌ in part: `m11 same → m11`, m7 = m2 left apart, m10 answered and kept (F238). Journey card ⬜ (no journey). The first "their own" answers read small and local, with one power-politics line (m12). ← duplicate of F238, see po/AUDIT_20261214.md:1166 (one list §5) |
| main (PR #29) | F240: the place card says "about 1 mile", not "1 miles" | ✅ **Merged 18:58 (S44)**, no version bump: main merged in clean, smoke and how_it_works 6569 ok, CI green on `83fb411`; looked at live with the merged words put in (958 px, Tide Steps card, one line). |
| main (PR #30) | F251: the sheet's Party, Legion, The World and News tabs get a Back (and so the sticky ← Back) | ✅ **Merged 19:17 (S44)**, no version bump: brought up to date with main twice (the second time over CCODE-844; HOW_IT_WORKS set to app.js's 32,875 lines), smoke ok and how_it_works 6590 ok on the merged tree, CI (typecheck, suite) green on `8a0cfbd`; looked at in headless Chrome at 1264 and 390 px on Maren's save (both Backs on all four tabs, no overflow, Back returns to play). Live once it reaches the site. |
| 2.38.2 | CCODE-844: people found for you (an eighth errand, `recruit`); a person as they are (true to life, unposed); the full app (`plans.js`); the picture service makes portraits small enough to draw from | ◐ **S46, Maren: the basic app ✅, three beats** (8–11 s against 15–19; the prose holds; it slips on the clock and on which craft fits; switched back after). But Settings ticks minds, keeper and check as open when they only run in developer play (**F261**). ⬜ The errand is Vell's (the live session); ⬜ portraits (pictures are off for the runs). |
| 2.38.3 | CCODE-845: you look like yourself (the player's reference picture, on the sheet) | ⬜ Pictures are off for the runs, and the section hides with them. Erik's or the live session's |
| 2.38.4 | CCODE-846: a yes said in words (F249); one Tide Steps (F250); places by name in the news (F252) | ◐ F250 ✅ S45. F249: a no read off the telling ✅ S46 (0.9 s); a yes read that way ⬜; an answer with an hour was filed as a no (F254, S45). F252 ⬜ (no such line came) |
| 2.39.0 | CCODE-847: a person who stays gets skills of their own | ✅ **S46, Maren:** Carol, Sol (three) and Corvane had theirs written within three beats, 3.5–8.5 s after the telling; plain trades at first rank; News says they took them up the same day. Small: the person page doesn't show them |
| main (PR #30) | F251: Back on the sheet's Party, Legion, The World and News tabs | ✅ S46, live on 2.39.0 |
| main (PR #31) | F262–F264: Settings names a button that exists; the Purse names the region; tick rows 24 px and up | ✅ Merged, Session 46: looked at in headless Chrome, 1264 and 390 px, on the tree with 2.39.1. No version bump. ✅ Live, S47 |
| main (no bump) | PR #47: "Why this number?" says a contest's own rule, and fits a phone; a helper's contest is told as theirs (F344, F345) | ✅ Merged, S58: smoke, how_it_works (7063 ok) and CI green; looked at headless at 1264, 768 and 390 px, **and live** |
| main (no bump) | PR #54: the map card clears its ✕ and doesn't scroll sideways (F379); a hired horse out of reach says so (U40); a chase you run from is told as one (F382's seed) | ✅ Merged, S65: smoke, how_it_works (7143 ok) and CI green on the merged tree; looked at headless at 1264, 768 and 390 px. ✅ Served live (read in the files, 13:36); not looked at in play yet. ⬜ A chase you run from, told after the new seed |
| 2.39.50 | CCODE-926: a companion in a chase (P153); "no match" only for somebody weaker (P155); asking a friend (P154); a closing tab's save (P111) | ◐ **S65, live:** P153 ✅ (Bristle's roll, and a stage gained); P154 ✅ (80, where it was 12); P155 ◐ ("no match" at 40 against 44; ⬜ somebody stronger); P111 ❌, the same false line after a tab closed 20 s after a turn: two sends, one `trying` slot |
| 2.39.49 | CCODE-925: a craft that is up stands against plain words | ⬜ Nobody in any save holds a craft up yet |
| 2.39.48 | CCODE-924: a craft counts when it's up; a ward by reflex; the tracker; whoever is against a choice reaches the roll (P137's cause) | ◐ **S64, one turn:** a plain act meets their sheet alone ✅. ✅ **S65:** offered choices name who is against (three; two of them friends, F383 → P159). ⬜ A craft up on the tracker; a reflex |
| 2.39.47 | CCODE-923: the fixed rules cached for everybody; whose run each call is; what each telling wrote to the cache | ✅ **S64:** Maren about 1,400 a telling after the first (target 3,000); `run=playtest` holds in the tab. To look at: the visit's first telling wrote about 64,700, over the 17,000 to 46,000 named. The door's own count can't be seen from play |
| 2.39.46 | CCODE-922: crafts and gear on both sides of a contest | ◐ S64: no contest came; a helper's tools count only if they're on their record (Ysolt's chisel isn't). The craft half is replaced by 2.39.48 |
| 2.39.45 | CCODE-921: my seventeen rows, P131 to P152 | ◐ **S64, live:** P140 ✅ (a companion's part ❌, **F374 → P153**); P147, P109 ✅; P148 ✅; P152 ✅; P145 ✅ so far. ❌ P131, a question to Marrow is mine again. P136 ✅ (S64). ⬜ P138, P139, P141, P142, P143, P144, P146, P149, P150, P151 |
| main (no bump) | PR #53: the act box in a chase says its line whole (F376); the world's count and a silent ground's chip over 4.5:1 (F377) | ✅ Merged, S64: smoke, how_it_works (7131 ok) and CI green on the tree with 2.39.48; looked at headless at 1264, 768 and 390 px. Served live, read in the files; not looked at in play yet |
| 2.39.44 | CCODE-920: somebody against you never makes it easier; the button and the roll say when they're no match | ◐ **S63:** a harder contest still decides ✅ live (Aubade, level 8, 55, named from typed words). The ceiling: line and button headless ✅; its "why?" said "NaN over" ❌, fixed on PR #52 (F369). **S64: the ceiling ✅ live (Egan), but "no match" was said of somebody stronger: 40 against my 35 (F378 → P155)** |
| 2.39.43 | CCODE-919: every suite gets its memory from the runner | Nothing to see in play; CI green on PR #52 |
| main (no bump) | PR #52: a quiet beat's energy is said (F368); "why?" against somebody outmatched (F369), and no move cards outside a fight (F366 b); Stay is the quiet answer on the journey card (F367) | ✅ Merged, S63: smoke, how_it_works (7075 ok) and CI green on the merged tree; looked at headless at 1264, 768 and 390 px. ✅ F368 live, S64 ("Energy −4: a long walk back…"); the other three not met again live |
| main (no bump) | PR #48: "Who worked on this turn" lets go of the last character's calls (F356; developer play only) | ✅ Merged, S60: smoke, how_it_works (7063 ok) and CI green; looked at headless at 1264 and 390 px. ✅ Live, S61 |
| main (no bump) | PR #49: the next character's box opens on Act, not Ask GM (F359) | ✅ Merged, S61: smoke, how_it_works (7063 ok) and CI green on the merged tree; looked at headless at 1264 and 390 px. ✅ Live, S61, both ways round |
| main (no bump) | PR #50: no capital after an apostrophe in a place's name (F362) | ✅ Merged, S62: smoke, how_it_works and CI green; looked at headless at 1264 and 390 px. Served live; the card itself not met again live |
| main (no bump) | PR #51: the question before a journey opens on its gentle answer, not on "Take the road" (F363) | ✅ Merged, S62: smoke, how_it_works and CI green; looked at headless at 1264 and 390 px, sent by Enter. ✅ Live, S62, on the card with three answers (it opens on "Plan the journey"); the two-answer one headless only |
| 2.39.42 | CCODE-918: a woman's words stay hers beside Marrow (P134); a one-beat win says it's won (P135) | ◐ **S58:** P134 ✅ over two beats with both of them there; eleven more, S59 ✅. **S59:** P135 ◐, "the chase is over: you got away" with the meter full ✅; a one-beat win ⬜ |
| 2.39.41 | CCODE-917: crafts, places and creatures say what they are | ⬜ Read in passing on Level Up, S58 (nothing wrong); none compared with its old words |
| 2.39.39, 2.39.40 | CCODE-915, 916: somebody against you rolls too | ✅ **S58, live:** won against Motet, lost to Egan, each told by who won. ❌ A typed contest is also "hard" (**F346 → P136**); no offered choice names anybody (**F347 → P137**). **S60:** a lie ✅ (seen through with Egan's insight, 38 vs 40, and no "hard" on top). ⬜ A race, a helper's |
| 2.39.38 | CCODE-914: cooled once a scene; a question isn't their work; who is running; a kept promise as past; a craft in the news | ◐ **S59:** cooled once a scene ✅ (Egan, in the save). ❌ A question to Marrow still offered as its roll (**P131**). Who is running: ✅ told right, but the chase outlived its telling (**F350 → P140, P1**). ⬜ A kept promise as past; ⬜ a craft in the news |
| main (no bump) | PR #46: your own name isn't a namesake's (F340); a far player's distance is whole (F341); a note that gave a companion away (F342) | ✅ Merged, S57: smoke, how_it_works (7032 ok) and CI green; looked at headless at 1264 and 390 px. ✅ Live, S58 |
| 2.39.37 | CCODE-913: a telling under another name is kept (P129); fight pictures; "Bryn"; which suites run | ⬜ S57: no second narration field came in nine tellings. Fight pictures: Erik's (redraw the Choirmaster and Halcyon) |
| 2.39.35 | CCODE-912: every player row has its way there; any "+N more" opens; a player's character by id | ✅ **S57:** the arrows are there (read, not pressed), and "+5 more" opens to all eight. Left: F341, fixed on PR #46. ⬜ "go meet them" pressed, and the party chip's list: the live session's |
| 2.39.36 | CCODE-910, 911: a chase says what it's for; the opposite people; Marrow stays "it" | ◐ **S57:** the ribbon ✅; both circles ✅ (1264, 768, 390 px). ❌ The "it" repair gave Motet's hand and her line to Marrow (**F339 → P134, P1**) |
| main (no bump) | PR #45: a lost beat's line in a chase can be read (F337). PR #44: somebody else's work isn't "a reach" for you (F332) | ✅ Merged, S56: smoke, how_it_works and CI green; looked at headless at 1264 and 390 px. ⬜ Live on the site |
| 2.39.34 | CCODE-908, 909: the one list struck; another player's made-up place on their card; Machine jumps to a player | ⬜ Needs two players near each other (the live session's; don't press the jump on Maren) |
| 2.39.32 | CCODE-903 to 907: Level Up's sums; nothing "closed"; jobs come down; the check catches invented clues | ◐ **S56, Maren:** the false sums are gone ✅; "your own people's… a figurist" gone too at level 10 ✅ (S58); "trains by cog unaided" is back at level 11 ❌ (S60, P38); the clue check found three, all real ✅. ⬜ "Describe yourself" read again; ⬜ a posted job coming down |
| 2.39.31 | CCODE-898 to 902: a chase; the same craft twice; a promise in two halves; the news | ✅ **S56:** the chase lets go in one press; Corvane's sheet closed as kept. Left: **F338** (in P127), **F336 → P133**. ⬜ Corvane's second sighting (P128) |
| 2.39.30 | CCODE-895 to 897: who helped you; whose hands; Power looks | ◐ **S56:** an offered ask is Marrow's roll with its own craft ✅. Cooling ❌ (**F333 → P130**); questions offered as work ❌ (**F334 → P131**). **S57:** a typed ask ❌ (P124, twice); a typed invitation ✅ (P125). Power looks: pictures, Erik's |
| 2.39.29 | CCODE-889 to 894: a quiet beat's cost; the ground's words; the room kept; the answer to the question | ◐ **S56:** the room stays when a scene closes ✅; "less power in this ground than Pattern-Sense wants" ✅; "-8 against" ✅. ❌ "Energy −2: the strain of…": met in S63 and not shown, it never could be (F368); fixed on PR #52, ✅ live S64 |
| 2.39.28 | CCODE-886 to 888: the herring and the truth apart; a clue held against the telling; a choice that asks | ◐ **S56:** no choice that asked Marrow gave its answer away ✅ (one "Marrow's idea" in words, rightly). Nothing given away by a clue in seven turns ✅. ⬜ A clue refused |
| main (no bump) | PR #43: the chase panel's small print; "Hide moves" 24 px; FAIL and Read aloud readable (F329) | ✅ Merged, S55: smoke, how_it_works and CI green; looked at headless at 1264, 768 and 390 px, the fight panel with it. ⬜ Not yet seen live |
| main (no bump) | PR #42: a choice that asks somebody to do the work shows their odds and "…'s roll" (F324) | ✅ Merged, S55: smoke, how_it_works and CI green; looked at headless at 1264, 768 and 390 px with the save it went wrong on (70, the number the live roll used). ⬜ Not yet seen live (no such choice came) |
| 2.39.27 | CCODE-883 to 885: a finished story lets its questions go; a gift takes no room; a stretched offer says so | ✅ **S55, live, Maren:** six files let go, and the pit's questions stay open and aren't Ysenkar's; "9 of 9… and 7 more that take no room"; Under-Song priced as "Well past it". Look again at a wholly new place |
| 2.39.26 | CCODE-882: the census reads the code | ✅ In CI (P123's last line). Nothing to see in play |
| 2.39.25 | CCODE-880, 881: the fight card's word from the forecast; a companion's own roll | ✅ **S55:** "modest" over ~10 of 56, ~17 at worst; "Marrow's roll — 87 vs 48", no energy. Left over: which dice, and Marrow's own craft (**F325 → P124**) |
| 2.39.24 | CCODE-879: a helper's roll is theirs; the card says who it weighs | ✅ **S55:** "Corvane Ledgerlow's roll", and the box behind "why?" in his name. But an invitation counts as his work (**F326 → P125**) |
| 2.39.23 | CCODE-878: a person's time runs on the world clock | ◐ S55: Maren opened cleanly and nobody came a level up; her people's records hold no dated level to compare. ✅ CI green again (**P123**) |
| main (no bump) | PR #41: the fight's review card says which move; a finisher is named once (F322) | ✅ Merged, S54: smoke, how_it_works (6885 ok) and CI green on the tree merged with 2.39.23; looked at headless at 1264, 768 and 390 px. ⬜ Not yet seen live |
| 2.39.22 | CCODE-877: people grow by the weight of what they did | ⬜ Needs a season of work: Silas's people, or a band |
| 2.39.21 | CCODE-876: who comes for a group | ◐ The card sizes the foe against the group ✅ (live session; S54). ⬜ How often they come, on a road with company |
| 2.39.20 | CCODE-875: a modest fight, softened and priced | ◐ The price line ✅ (live session; S54). One fight: forecast ~10 health and ~28 energy, real 0 and 7. ✅ The words agree since 2.39.25 (S55) |
| 2.39.19 | CCODE-874: the helper's own sheet rolls the work (U55) | ◐ A person ✅ (the live session's Corv; S54's Corvane, 40 in 100, no energy). ✅ A companion, and whose roll it is, since 2.39.25 (S55) |
| 2.39.18 | CCODE-873: Insight pays a skill point at 7 and 14 | ✅ S53, Maren's save in a local copy: 1 point on load. Room for it since 2.39.27 (P117) |
| 2.39.17 | CCODE-872: "This is done" asks the GM; a level fills the bars and the wound stays | ◐ The level line ✅ (live session, Vell to 13). ⬜ "This is done" needs a story to end; ⬜ a level with a wound (S60: level 11 with a thigh that "complains", but her save held no wound, so it proves nothing) |
| 2.39.14 to 2.39.16 | CCODE-867, 870, 871: the words box filled in; every picture the Author page's way | ⬜ Pictures are off for the runs. Erik's or the live session's |
| 2.39.13 | CCODE-869: the cached order for everybody | ◐ S53: nine turns, 15 to 28 s, nothing against the record that I saw. The dev line doesn't say how much was read back |
| 2.39.12 | CCODE-868: a lead handed over is taken; one picture for a place | ✅ S53, twice, in the same beat. ⬜ the picture (off here) |
| 2.39.11 | CCODE-866: easy is easy; one's own work; the gut read; free plan steps; road gear | ✅ S53: a free step in a plan; one's own work ("very easy: your own work +30"). ⬜ The floor and the gut read need somebody green; ⬜ road gear on a long leg |
| 2.39.10 | CCODE-865: a power in its world | ⬜ Pictures (Erik's) |
| 2.39.9 | CCODE-864: a new use costs energy and risk; the ceilings; each return | ◐ S53: the ⚙ shows the three prices ✅ (its words fixed, F311); an offered single craft is marked since 2.39.27 ✅ (S55). ⬜ Ceilings, returns |
| main (no bump) | PR #39: the ⚙ folds with its turn; a plan says all the energy it took; a stretched craft says so (F310–F312). PR #40: a new version's offer doesn't close the screen you're on, and reads as a sentence (F314, F315) | ✅ Merged, S53: smoke, how_it_works and CI green on the merged trees; looked at headless at 1264, 768 and 390 px. ✅ Both live on the site, S53 |
| main (no bump) | PR #37: the act box grows with the act (F305). PR #38: the people opposite aren't "closed" in creation or on the wheel (F306) | ✅ #37 live, S52 (638 px). #38: looked at headless at 1264 and 390 px, merged 11:14, and the circle read live at 638 px |
| 2.39.7 | CCODE-862 (one list §2.1): Power looks on the Author page | ✅ Live session, 10:40: seven drawn, none approved. ✅ S52: the section at 1264 and 390 px. F303 (light powers on dark ground), U60, U61 |
| 2.39.6 | CCODE-858 to 861 (one list §1.6): Afterlings without a cocoon; Redo picks a new primary; three crafts spare your own; two docs | ✅ Redo in creation, S52 (sandbox): it asks for a primary and takes another people. ⬜ Afterlings: nobody has one. The craft words are in the build, not read in play |
| 2.39.5 | CCODE-855 to 857 (one list §1.8 to §1.10): recipes that resolve; the island's rim names; Level Up after a strip | **F272 ✅ S51**, live, 1519 and 390 px. ⬜ A recipe used in play. ⬜ Level Up after a Repair strip (needs Erik's word to strip a craft) |
| 2.39.4 | CCODE-851 to 854 (one list §1.2 to §1.5): the room kept; a want in words; the case's answer earned; the public face through the rating lens | **S51, Maren:** the room ✅ outdoors, seven beats, three places, ✅ and going inside (S52, the Brine Stair to the Ledger Desks); a want ✅, six of six; the lens ✅ (nothing to dial down); the answer ❌ **in part**: gone from the file's own line and from Ask GM ✅, but the herring and some clues still state it, and the last telling gave one away with no clue found (**F295 → P107**) |
| main (PR #36) | F300, F301: dark scroll bars on Windows; the boost ✦ can be seen before it's lit | ✅ Merged, Session 51: smoke, how_it_works and CI green on the merged tree; looked at in Chrome on Windows (1519 and 390 px) and headless (1264, 768, 390 px). ✅ Live on 2.39.6. No version bump |
| 2.39.2 | CCODE-849, Session 46's: F265 no false "another device"; F266 the outdoor room; F256 an act done at its hour, and a plan kept by doing it; F260 the way back; F261 "on trial"; F268 plural powers; F269 the plain choice's energy; "Crafts of their own"; F259 asking gives nothing away | ◐ **S47, Maren, 2.39.3:** F265 ✅, F266 ✅ (but going *inside* loses the room, **F273 → P91**), F260 ✅, F269 ✅, "Crafts of their own" ✅. F256 ❌ in part: the plan she has done stays over every telling (**P94**); the clock on a first-light choice ❌ S50 (04:00; **P104**). F259 ◐: asking Sol what she wants warmed her; then she was cooled twice for what she told Maren to do (**P92**). ⬜ F268 (no new war line); ⬜ F261 (only outside developer play) |
| 2.39.3 | CCODE-850: the energy map (the wheel's ⛰ Island, the Library's ✦ The energy map) | ✅ **S47**, live and at 1264, 768 and 390 px: toggle, chips, peoples, search, cards. F271 fixed (PR #32); rim names overprint (**F272 → P93**). Erik's: does it hold on his phone, and do the corners read without their names |
| main (PR #32) | F271: the island's search looks everywhere, says when it finds nothing, Enter opens the card; chips 24 px | ✅ Merged, Session 47: looked at in headless Chrome, 1264, 768 and 390 px, with Maren's save. No version bump. ✅ Live, S47 (Library map: Death lit, "zzz" says so, "pattern-sense" is found and its card opens) |
| main (PR #33) | F275, F276, F280: the quest page ends its story on a whole sentence and its unlit ways can be read; Level Up's suggestions stand clear of their rule | ✅ Merged, Session 48: smoke, how_it_works 6667 ok and CI green on the merged tree; looked at in headless Chrome at 1264, 768 and 390 px with Maren's save. No version bump. ✅ The quest page seen live, S48 |
| main (PR #34) | F281–F284: the decision card shows each ending whole and only the open ones; the receipt says what changed; a finished story's page says what you did | ✅ Merged, Session 49: smoke, how_it_works and CI green on the merged tree; looked at in headless Chrome at 1264 and 390 px. No version bump. ✅ Live: the finished story's page read in Chrome after the publish; the card and the receipt wait for the next story to end |
| 2.39.1 | CCODE-848, Session 45's six: F253 "after the last bell tonight"; F254 a not yet kept as a yes with its hour; F255 no craft unless it's named; F256 a wait ends at its hour; F257 the landing is a walk; F259 a side needs a want that the quest fail; a companion's line ends at a sentence | ◐ **S47: F255 ✅** (two typed acts, no craft, 95 and 62); Motet's mark counts for nothing now ✅; Sol's was written again and she still cools (P92). **S50: F256's wait ✅** ("until dusk" ended at 18:00), but "to first light" isn't read (**F290 → P104**); **F257 ✅** (the chain-ferry landing, just told, was a walk); ⬜ F253, F254. From S46: wait to a named hour; is "on the other side" gone from both, and does help warm them (they stand at −1 and −3 from before the fix) |
| 2.38.0 | CCODE-842: P85 (`regard` declared); F238 case files (a merged question has no line of its own; one question in two wordings is one file; what somebody wants of you goes with the promises); F239 (telling, showing and time are no cost); F241/P86 (the map reads `metAt`: Vell's drift's edge beside the Heights); a legend's portrait and figure | ◐ **S44, Maren:** P85 ✅ (suite green on main `3799be2`); m7 into m2 ✅, m6 gone ✅, m10 "owed" ✅; ❌ in part: m13, and this run's m14 and m15 (Sol's conditions and her offer to walk Maren down) still filed as mysteries (F238). F239: nothing moved this run, but the cost-writer still names costs that didn't happen. Vell's map (F241) is the live session's. The figure waits on Erik's picture service. ← ~~F238~~ is a duplicate of F238, see po/AUDIT_20261214.md:1166; ~~F239~~ is a duplicate of F239, see po/AUDIT_20261214.md:1166; ~~F241~~ is a duplicate of P86, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.38.1 | CCODE-843: odds stop at 5 and 95; kin are their own people (F245); one level in both pickers (F246); asked to their face (F247); three asks at once (F248); "Here" and "Nearby" (F244); the Writing Case described (U56); moment pictures lead with the beat (F243) | ◐ **S44, Maren:** F244 ✅ ("Nearby, not in this scene: Ilse, Carol, Pell. Go to them to ask."); the ＋ ask ✅ (Sol seated by the next telling's yes, "in the line"); ❌ **asked in her own words**: the telling said yes ("I'll walk you down") and the line said "didn't say yes or no" (F249). Two asks at once ⬜; F245, F246, U56 are Vell's (the live session); F243 waits on pictures. ← ~~F249~~ is a duplicate of F249, see po/AUDIT_20261214.md:1166; ~~CCODE-843, two (three) asks at once~~ is a duplicate of F248, see po/AUDIT_20261214.md:1166; ~~F245~~ is a duplicate of F245, see po/AUDIT_20261214.md:1166; ~~F246~~ is a duplicate of F246, see po/AUDIT_20261214.md:1166; ~~U56~~ is a duplicate of U56, see po/AUDIT_20261214.md:1166; ~~F243~~ is a duplicate of F243, see po/AUDIT_20261214.md:1166 (one list §5) |
| 2.35.0 | CCODE-822 P77: faces on the character list; `?art=off/static` turn pictures down only | ✅ **Session 39, live 1519 px:** three faces from storage, initials under them, nothing drawn ("static"). Keyboard can't open a face (**F225 → P78**). `?art=` not tried |
| main (PR #27) | F226: several "▲ Practiced" asides on one turn show no stray asterisks | ✅ Session 39: headless 1264 and 390 px with the real `renderProseHtml` and `style.css`; smoke and how_it_works 6076 ok on the merged tree; CI green. **Merged 09:02**, no version bump. Live: needs another multi-rank turn |
| main (PR #26) | F220: the companion's name keeps room in the Company row; a long bond badge gives way | Session 36: live with the CSS injected (1519 px: Marrow 54/54 px, badge cut, every row 250/250) and headless at 1264 and 390 px (old reproduces "M…"; 390 unchanged); smoke and how_it_works 5963 ok on the tree merged with main. CI green (tsc, test) on the merged head. **Merged 03:03**. No version bump |
| main (PR #24) | F185, F186: the fight's fog line names "the aggressor"; a variant's title is filled in; the review card keeps the player's case | ✅ Session 29, headless (the review card, the titles). **Fog line ✅ live, Session 30** ("the aggressor" in every line). **Merged 13:12**; no version bump |
| main (PR #23) | F171: a typed act shows the words typed, not the parser's label | ✅ Session 28: headless Chrome at 1264 and 390 px with the site's CSS, and the line live at 958 px. **Merged 11:04** (smoke, how_it_works 5325 ok on the tree merged with v2.33.1; CI green). No version bump. Live once it reaches the site |

---

## 3. Open work, by who it's waiting on

### Decided by Erik, 15:41

- **The opening globe:** fix it, and don't ask about fixes like that. ✅ Done: draft **PR #5** (`aevi/globe-travelers-20261212`), one key (`where.locationId`); suite 4866 ok.
- **P33 part 3: a personal story's ending ripples into continuation arcs, like the big quests.** The machinery exists. See B.
- **15:53: a personal ending pays what it was written for** (40 to 120), not the 60 cap. See B.
- **Withdrawn, my error (Erik, 15:52: "Are you confusing the tier of the skill vs the level required to learn it?").** F92 and F95 were not findings. A craft's `tier` is what it is (power, dice, price); its `levelReq` is when it can be learned (CCODE-340). The learn gate reads `levelReq` for every character with domains, which is right. The "level 48 / level 9" numbers came from `unlockLevelFor`, the R12 tier-band curve, which still runs only on the legacy path for characters without domains (`effectiveLevelReq`). Tier V costs 3 by Erik's R1 ladder (1/2/2/3/3, 2026-08-31).
- **The hourly test run checks the work in progress and keeps a list.** Its instructions are updated (see section 4).

- **16:06: the family isn't playing until Erik says so.** Releases can go live without waiting on the family site.
- **16:06: when every test and check passes, pushing to main is the last step, without waiting for Erik.** ⚠️ Auto mode blocked my first try (merging PR #6 by pushing a merge commit past its draft status, flagged as "undermining oversight"), so until that's settled, finished PRs wait for Erik's merge or an approval.
- **16:32: lies and mysteries (P27, Klee's said and shown) go ahead, done well.** Spec written; see B. Merging and pushing are mine, once tests and checks pass.
- **16:08: a UI change gets looked at on screen before it's called done.** The hourly run's instructions now require it (headless Chrome on a sandboxed local copy, 1264 and 390 px).

### A. Waiting on Erik (decisions)

- ~~**Main has been red since 00:21 (P168).**~~ ✅ Fixed by CCode (2.40.15); PR #56 merged, S71.
- ✅ **The grey mare on Maren's road, and the ghost landing (S70, S71, S76): Erik, 12-18 22:53, yes to both; done (save rev 1214).** His rule for every hire is P192, below in B; new places the story names, P173.
- ✅ **U72: two ends of a hired horse. Erik, 12-18 23:3x: yes to both** (a bill paid up to her worth makes her yours; lost or killed, the rest of her worth is owed at once). In P192.
- **The words of the six shapes (S72, F429), only if you want them different.** New players were reading our notes; I wrote twelve plain lines (`class_archetypes.json`), live with PR #57.
- **U71 (S71): what should Marrow's aura cost?** *(S72: I stilled it, and lost nothing. The line says −10, but odds stop at 95, so it really costs her best crafts 1 to 6.)* It helps none of Maren's crafts and takes 10 from fourteen, and one tap stills it, so nobody would leave it on. I'd have a companion that close give something back at its last bond stages, on the crafts about endings.
- **U70 (Session 70): how dim is dim?** The purse's empty rows ("Marks 0") are 2.6:1 and hard to read. You asked for them dim, never missing. I'd use the same grey as the word "none" beside them.
- **Maren's purse (Session 66):** it shows 8 old coin; four were handed back to Aubade in the story and never left (F388). May I put it right (8 → 4), or leave it until P162 is built? She won't spend them meanwhile.
- **U69 (Session 69): do points buy depth, or not?** Level Up says "Depth comes from using a craft, never from points", and the panel beside the story sells "train to rank 2 — 1 point" (your R17 price), in one tap with no way back. I'd keep the training and change the words: "At capacity for new crafts. A point can still train one you have, or keep it for the next level", offered on Level Up too, with the same "give it back" a new craft gets.
- **U68 (Session 65): is a friend easier to ask along, too?** Asking Motet, an ally, to walk part of the way was 73, with nothing in it for who she is to Maren. You gave +30 for asking a friend to do something; I'd give an invitation the same.
- ~~**P154's sizes**~~ ruled 12-16 and built in 2.39.50; ✅ live, S65.
- **The prices of the 107 crafts 2.30.0 unlocked.**
- **P39: players meeting on purpose.** A "Meet up with…" door, plus travel crafts and guides in the journey plan. The findable half shipped in 2.30.2.
- **P26** (a cheaper model set for testing).
- ~~**F109: in a shared scene, whose clock and which room?**~~ Erik ruled; built in 2.31.5 (CCODE-771): join asks, then the leader's clock and place. Checks in section 2.
- ~~**F118 (CCODE-771 calls it "F113"): a road takes far longer than its card says.**~~ ✅ 2.31.6 (CCODE-772): the card says the longer time and names the arc; only the worst arc counts. Still Erik's: **should an arc stand at one stage for everybody?** Card and Quest Log say 87 days to Millbrook; the clock moved 306 (arcs slow roads ×1.6 for Vell, ×3.52 for Halvard, and only the clock knows). Should the card say the longer time, and should the arcs stand at one stage for everybody?
- ✅ *Ruled, built in 2.39.17 (CCODE-872).* **F117: should a player's own "This is done" pay?** Today it pays 25 xp on any GM-made quest, open or not. The question says so since PR #10 (merged 20:40).
- **P42, the shared table** (live session's spec, `po/SPEC_aevi_shared_table.md`, Erik's rulings 18:39–18:47).
- **Design and balance, his and mine together:** U1 (busy play screen), F17 (font sizes), P3 (wait for the first scene), P6 (starting odds), P17 (expert actions rolled as reckless), P19 (family feed placeholders; Session 25: still 7 of 7).
- **Family site:** promote 2.28.6 to 2.30.2 when he's ready.
- **Vell's turns (Sessions 17–26, no turns; Session 27: the live session took her table at 08:50, and the scheduled runs now play the solo character, Maren Tollaway):** the table has sat on round 3 since 22:47, waiting on Vell (leader) and Halvard. Locking Vell leaves Halvard the last one missing, and the timeout then hands him to the GM, so the hourly run plays nothing. Either the live session plays round 3, or Erik says the run may lock Vell and let the timeout play Halvard.
- ✅ *Ruled, built in 2.39.11 (CCODE-866); the gut read still to see.* **U48 (Session 20, with P6 / P17): an offered plain question rolled at a hidden 5%** (presence 2 +20, "hard" −15; crit failure 14%, so a botch was likelier than a yes), for 5 energy, on the heart of the character's story; a new character's sense tier is 0, so the card says nothing. Should a GM-offered question with no craft roll "hard", and should tier 0 get one honest word on the card? Session 23, another case: "Press the clerk now, while he is rattled…" was offered with nothing on the card and rolled 96 vs **10**. Session 24: "Ask Ysolt to read the dragged spoil" (asking her own companion to look) rolled at a hidden **35%**; the tuning panel shows no odds either. Session 25: "Call out… and ask who is there" rolled at a hidden **20%**. But from her 19th beat the choices carry the sense line ("this feels doable" / "a prickle of doubt"), never seen on her before: ◐, the card now says something on some choices. Session 26: the sense line on every rolled choice, and honest both times ("doable" over 61%, "a prickle of doubt" over 35%).
- ~~**P53 / F153 (Session 26): a craft's picture read as unclothed**~~ **Withdrawn (Erik, 08:41): Skydancer wears a leotard; I misread a small zoom.** His ruling: no change to the art pipeline, except that G or PG may add a clothing word to a prompt. That narrow version is P53 now, low priority, in section B.
- ✅ *Ruled, built in 2.39.11 (CCODE-866), seen live S53.* **U50 (Session 22): what should a plan step cost when the same act is offered unrolled?** "Ask Ysolt which way the yard-road ran" was a choice with "no roll — just do it" (0 energy); in Plan it rolled at 54 and cost 3. Proposed: a plan step of an unrolled kind is unrolled and free, and "no read" gets a title. The explaining half is CCode's whatever the answer.
- **P57 / F159 (Session 27): the opening door starts a character over capacity** ("3 of 2 learned crafts"; the next load repairs it with a note). Should the opening grant three counted crafts at level 1? Details in the log's P57.
- **Design, from the opening door's audit (Session 27):** the great circle is unreadable at 390 px (labels about 4 px) and the background is a 40-item select. Both `adapt`/`onboard` work, not small fixes.
- **U53 (Session 29): the price of a fight.** A "modest" foe took 27 of 38 health and 36 energy from level-1 Maren in three exchanges, at 35% and 13%, every craft "a long shot"; the sizing card's numbers (45 vs 64) and words ("they have an edge") disagree. Details in the log's Session 29 c.
- ~~**P58 / F172 (Session 28): the ＋ recruits someone who just said no in the story.**~~ Erik ruled; built in 2.33.5 (CCODE-797); ✅ live, Session 29. Ilse refused Maren in the telling and is still one tap from joining. Ask in a beat, or take a refusal off the list for a while? Details in the log's P58.
- ✅ *Ruled, built in 2.39.17 (CCODE-872).* **U54 (Session 32): does a level-up heal a wound the story is carrying?** `applyLevelUps` refills health and energy; it landed on the turn whose telling says Maren's rib "is not set" (12 → 43/43). Keep, refill energy only, or tell the GM the wound stands. Details in the log's Session 32 notes. **S34:** a rest also filled her to 43/43 with the rib still unset in the telling.
- ~~**F212 (Session 34): may I close Maren's stale Day-3 promise?**~~ **Gone, S42:** the first-light promise was kept on Day 3 and "Still to come" is empty. Was: CCode left her save as it was; the dawn visit it stood for is kept ("kept once" on Carol's page), but "At first light tomorrow · day 3" is still open and would count as broken if she isn't at the sheds. Close it as kept, through 🔧 Repair or ⚙ Author if either can, else a logged hand edit. Your word.
- ✅ *Ruled, built in 2.39.19 (CCODE-874).* **U55 (Session 33): whose dice when somebody else does the skilled work?** "Ask Carol to set the rib" rolled on Maren's dice at a hidden 25 and the failure was told as Carol's slip. The NPC's sheet, or the player's roll for the asking only? With U48, P6, P17. **S34:** plain asks now carry rolls (asking Carol 50 and 80, Ilse 50, and her own companion Marrow 50).
- **F209 (Session 33; still so, S62): "Back to the valley"** on the Quest Log and the Codex, for a character on the feeling coast. Is "the valley" the world's word, or should it read "Back to the story"? A one-line fix either way once you say.
- **CCODE-814's question: should a second attack in the same scene open a fight?** Today "Put them down / End it" is asked once a scene. CCode wants a word first because it makes more fights.
- **F224 (Session 38): new pictures are still refused.** The art worker answers 502 "4006: you have used up your daily free allocation of 10,000 neurons" (13:00 UTC, 12-14); CCode's handoff of 12-13 (§0) measured about 57 pictures a day free. For players the scene picture simply vanishes. Your call: the paid Workers plan (CCode: ~$0.0019 a picture plus the fee), a cheaper model, or fewer draws.
- **The GM's prompt in slots: make `slots=2` the default?** (Sessions 49 and 50, CCODE-827.) About 38% less to read per turn than today's order, the prose as good, nothing against the record in 14. P101 is answered: it files promises as today's order does. My word: yes, with today's order kept behind a switch for a week.
- **P100 / F285 (Session 49): how should a story of your own end?** Today it's one line of receipt, and the three endings were written on day 1. Proposed: the endings are rewritten from what happened, and the one you press is told as a scene. Yes?
- **P98 / F278 (Session 48): three pairs of crafts share a name** (Kept Vigil, Kept Dark, Dread Mantle). Proposed: The Long Watch for the Hourkeepers', Hush's Dark for the taught one, The Lid Off for the Ashwardens'. Yes, or your own names?
- **F261 (Session 46): Settings' "The full app" ticks what players don't have.** People who think for themselves, the Canon keeper and Each telling checked run only in developer play. Say "on trial, not yet in play", or turn them on for everybody?
- **U59 (Session 50): the home button says nothing about undoing it.** Add "You can make another place home whenever you like" to its question? Your words, then mine.
- **U57 (Session 44): "you can bring 1 forward" when nobody can.** The Party tab and the telling say it, but Sol's bond doesn't allow forward and her card says only "closeness is what earns". Wording: name the rung it takes ("comes forward at ally; she's friendly")? Your words, then CCode.
- **P46 / F137 (Session 19): is the companion roster closed?** The describe door turned a named heron into Bristle the hound, without a word. Options in the log's P46.

- **U67 (Session 63): a level for every four beats beside you?** Motet is level 28, up from 21 yesterday, because every turn she's in counts as a "meeting" and the dial is a level per four. Her teacher is 12 and Maren is 11. You ruled that people may grow faster through the player's story; did you mean this fast? Proposed: one meeting a day, or one a scene.
- **U66 (Session 61): can you make it right with somebody in the same scene?** Today a scene warms them once and cools them once, whichever came first, so Maren's answer to the very thing Motet wants counted for nothing until the scene closed. Proposed: count the scene's net, so a repair can bring them back to where it began, and no higher.
- **U65 (Session 60): is reading somebody's face a trespass?** Cold-Read calls itself "an ordinary mastery of tells", and a felt one costs you with them like mind-reading; Body-Read and Read the Room never do. Proposed: harmless at ranks 1 and 2, a trespass at rank 3. Or leave it, and say so before somebody buys it.
- **U63 (Session 55): a Threnodist pays the far price for the Threnodists' crafts** (Made Elegy 4 points, a Cogitant's Ignore Me 1), because her crafts are Figurist. Right by the wheel; should her own people count as near?
- **P127, one line of it (Session 55): should a beast's chase draw blood?** The panel says "breath, not blood"; a lost beat takes health.
- **U64 (Session 57): should a figure who is travelling with you unrevealed stay out of the world's news?** Maren read that Maren Ossitide was broken and "out of the reckoning", with Marrow, who is her, beside her on the sill. Either keep her out of it, or leave it as a clue.
- **U62 (Session 53; S55 the same, 21 of 30 at 90 or 95): almost nothing is in doubt at level 8.** 20 of 31 choices with odds read 90 or 95; two read under 50. Should an unknown place, or a first time, count as harder than easy? Or is that what level 8 feels like?
- **P119 / F313 (Session 53): "You rolled 100 — FAILURE (partial)".** Proposed: "a partial: past the line, but close". Succeeds and Fails are your words, so it's yours to say.

### B. Ready for CCode (no decision needed)

**From Session 77 (2.52.3, Maren); details in the log, rows P194 to P200. P194 first: it's in everybody's world, with a clock on it.**
- **P194 / F454, F455 (P1; made quests):** the first one gives five days for a 19-day walk, tells its own answer, shouts "THE NUMBER IS REAL", and opens its door from a town far away.
- **P195 / F453 (P2; money):** paid in oats and bread, and the pack is empty.
- **P196 / F458 (P2; work):** a visitor with work who never reached the telling is written down as refused.
- **P197 / F459 (P2; Still to come):** a promise whose condition is met still waits, and the choices offer the paid work again.
- **P200 / F462 (P2; money):** "let it go" writes off a debt on one tap.
- **P198 / F460 (P3):** the header loses "The Netting Sheds" over "shed". **P199 / F461 (P3):** a small letter after a full stop.

**From Sessions 74 to 76:** built since, by CCODE-1159 to 1166, except **P156** (the Grief House's distance, ❌ again in S77). Seen live in S77: P175, P182, P186, P191 ✅; P187, P192, P193 ◐. Not looked at yet: P173, P177, P188, P189, P190. Details in the log's rows.

**From Session 73 (2.47.2, Maren); details in the log, rows P182 to P185. P182 comes first, before P175: it rewrites people on every load.**
- ~~P182 / F432 (P1; people): two sisters made one, because one was first met as "Merrin Tallow's sister". Merrin's whole story is on Dorrin's page. Both the rule and Maren's save need putting right; no ruling needed.~~ ✅ S77
- ~~P183 / F433 (P2; rest): a night slept in the story is paid by the GM and again by the game, and the line says the smaller half.~~ (built, 2.50.2 to 2.50.9; not seen yet)
- ~~P184 / F434 (P3; Still to come): an account of the night stands as a promise to a horse.~~ (built, 2.50.2 to 2.50.9; not seen yet)
- **P185 / F438 (P3; words):** "and 1 others".
- **P162, P179:** each seen again (two loaves paid for out of an empty purse; a loaf that feeds nobody).

**From Session 72 (2.47.2, Maren); details in the log, rows P178 to P181. P175 still comes first.**
- ~~P178 / F423 (P2; time): an hour named after a question in the same act is lost ("ask if… then mend until the light goes").~~ (built, 2.50.2 to 2.50.9; not seen yet)
- ~~P181 / F430 (P2; creation): the six shapes suggest nearly the same five crafts, each with the same reason.~~ (built, 2.50.2 to 2.50.9; not seen yet)
- ~~P180 / F427 (P3; fights): "An even match" over "They have an edge on you", and people who aren't in the scene are counted and fight.~~ (built, 2.50.2 to 2.50.9; not seen yet)
- ~~P179 / F426 (P3; items): a meal the GM takes out of the pack gives no energy.~~ (built, 2.50.2 to 2.50.9; not seen yet)

**From Session 71 (2.47.2, Maren); details in the log, rows P175 to P177, P173 and P109. P175 first.**
- ~~P175 / F419 (P1; her own story): a second personal story retells the first, with the example's own endings, and is set in a place that doesn't exist.~~ ✅ S77
- ~~P177 / F421 (P2; with Q61): the glass's controls are below the fold, a phone cuts its names, the keyboard can't reach it.~~ (built, 2.50.2 to 2.50.9; not seen yet)
- ~~P176 / F420 (P3; cost): `?mind=0` doesn't hold the powers' minds.~~ (built, 2.50.2 to 2.50.9; not seen yet)
- **P109:** "Take the road to The Strand Road", which is on no map.
- *The rows below from Sessions 67 to 70 (P164 to P174) are built, 2.40.15 to 2.40.18; what has been seen is in section 2.*

**From Session 70 (2.40.14, Maren); details in the log, rows P173, P174, P109 and P164. P168 still comes first, then P173, then P164 and P170.**
- **P173 / F409 (P1; places):** a room filed under the wrong town carried her 1.6 days with no card, and wrote over her planned road. Done when the two ops, replayed, leave her in Wellspring, and her save as it is opens there.
- **P109 / F410 (P2; journeys):** "road" or "ride", even inside something she says, turns a step across town into a journey.
- **P164, one more piece:** the hire's fact was ended when the hire began, so the storyteller is told it's "no longer so".
- **P174 / F411 (P3; choices):** a choice that breaks a promise doesn't say so.
- **P169, P156:** each seen again.

**From Session 69 (2.40.14, Maren); details in the log.**
- **P172 / F408 (P3; Level Up):** a suggestion names the better of a craft's two hands, not the one that does what it's sold for.
- **P170 (P1), one more door:** "Consume" eats the whole ten days' bag for 15 energy.
- **P164, P159, P106:** each seen again. **P156:** answered right, once.

**From Session 68 (2.40.14, Maren); details in the log, rows P164, P109 and P169 to P171. P168 below still comes first, then P164: she can't take the road until it ships.**
- **P164 / F402 (P1; with Session 67's row):** the GM, asked to put the hire on the road, says it's already on record and that it can't. It can; its instructions never name `passageOps`.
- **P170 / F400 (P1; journeys):** ten days' food counts as two days, and one ration eaten takes the whole bag. Done when her bag reads 5 on the card, and 4 after a two-day leg.
- **P169 / F399 (P2; the telling):** "Marren Tollaway", in her own quoted words, twice.
- **P109 / F401 (P2; journeys):** the town's own Halls raised "Set out for The Halls?… Travel takes hours".
- **P171 (P3; the shared world):** leaving a name at a door is offered to other players' worlds.
- **P156, P111, P166:** each seen again.

**From Session 67 (2.40.14, Maren); details in the log, rows P164 to P168:**
- **P168 / F398 (P1; before anything else; tests):** main's tests are red since 00:21. CCODE-963 put a `rating` on the traveller card, and §245's list of allowed fields doesn't have it; Maren's card was the first to go up. Done when main is green. **PR #56 is waiting on it.**
- **P164 / F392 (P1; journeys and money):** a horse hired and paid for in the story never reaches the road card, and the 13 scrip are gone. The storyteller doesn't send `passageOps`, and nothing notices. Done when the two beats, replayed, leave the card on the mare at 9.6 days, with nothing more to pay.
- **P165 / F397 (P3; maps):** the region map, the one that opens first, has no mark where a legend fell.
- **P166 / F393 (P3; items):** a supper shared out and eaten in the story is still in the pack.
- **P167 / F394 (P3; time):** "until the light goes" ends at "afternoon".
- **P106, P159, P111:** each seen again.

**From Session 66 (2.40.8, Maren); details in the log, rows P161 to P163 and P131:**
- **P162 / F387, F388 (P1; first; money):** one wage paid twice in two beats, and four coin counted back into a man's palm never left the purse. Done when both beats, replayed, leave 4 and not 8, and no told payment is dropped in silence.
- **P161 / F386 (P2; money):** "four coin" from a Wellspring ferryman arrives as old coin, worth double and not taken there. The rule exists for debts (CCODE-791).
- **P163 / F390 (P3; journeys):** a planned road keeps its days when the world's arcs move: 52.8, then 38.4 at the first tick.
- **P131 / F391 (P2; whose dice):** offering my own work is somebody else's roll, or a 10 in 100.
- **To look at:** the first rung of "think less" is picked for the model the game asked for, and the door has moved the task: `world-tick` (Opus 5.5 answers) and `suggest-next-crafts` (Haiku) are refused once each visit. No tokens, one round trip.
- *Fixed on PR #55:* F389 and three small ones.

**From Session 65 (2.39.50, Maren and the test character); details in the log, rows P156 to P160, P111, P131 and P155:**
- ✅ *Built in 2.39.54, seen live S66.* **P157 / F381 (P1; first; journeys):** a planned road takes everybody in the line, and Motet had just said "No. Not this road, and not now." Done when the card says who is going and one can be left here.
- **P156 / F380 (P2; places):** asked which roads leave town, the people who live there invent one; the real one is drawn on the map, and is 53 days, not "nineteen". Done when Sol names the Grief House and its days.
- **P158 / F382 (P2; chases):** one you're running from is offered as "Commit to the chase", and a telling that turns it round goes unnoticed. *(The seed that caused it: fixed on PR #54.)*
- **P131 / F384 (P2; whose dice):** "lay her rule across the seam and tell you…" is mine at 5 energy; "Set out… and ask Sol to keep the sill" is Sol's roll.
- **P111 ❌ (P3; saves):** `trying` holds one stamp, and two saves went up. Make it a short list.
- **P159 / F383 (P3; words):** "Motet against you", for advice she offered.
- **P160 / F385 (P3; case files):** "Still open here" lists four things the story has answered.
- **P155 ◐ (P3; words):** "no match" at 40 against 44. A margin.
- **To look at:** "Commit to the chase" called the storyteller twice (498 tokens thrown away, then 2,378): 22 s.
- *Fixed on PR #54:* F379, U40's other half, F382's seed.

**From Session 64 (2.39.47, Maren and the test character); details in the log, rows P153 to P155 and P111:**
- ✅ *Built in 2.39.50, seen live S65.* **P153 / F374 (P2; first; chases):** "Send Bristle after the mare", offered by the chase itself, asks whether to give up the chase. A companion can't help in one. Done when it runs a stage on Bristle's roll, and "Ask Ysolt to chisel it" still asks.
- ◐ *Built in 2.39.50; see Session 65.* **P155 / F378 (P2; contests, words):** "no match for this" over a man at 40 against my 35, and the storyteller told he's "outmatched". Done when only somebody under your number is called that.
- ✅ *Built in 2.39.50, seen live S65.* **P154 / F375 (P2; whose dice):** asking a friend carries the work's own "hard −15": 12 in 100 to ask Ysolt to go on with what she was doing. Done when the asking reads the same for an easy cut and a hard one.
- ❌ *Built in 2.39.50; not enough, see Session 65.* **P111 / F373 (P3; saves):** a third way to "the other device's copy": the save a closing tab sends lands and is never marked as ours.
- **P131 again:** "…and ask it whether anything else on the Strand Road is ending" is Marrow's craft, and charged to Maren.
- **CCODE-923:** a visit's first telling wrote about 64,700 to the cache.
- *Fixed on PR #53:* F376, F377.

**From Session 63 (2.39.44, Maren); details in the log, rows P150 to P152:**
- ✅ *Built in 2.39.45, seen live S64.* **P152 / F372 (P2; first; pacing, with §33):** an offered wait ("Keep listening…") tells the same moment again, gestures and all; three times on one shingle. The same wait typed with its end in it did the whole scene. And the scene was closed halfway through the walk.
- *Built in 2.39.45; ⬜.* **P151 / F371 (P3; words):** a new person's card is cut mid-word at 140 letters, and the list beside it says "neutral" while the card says "friendly".
- *Built in 2.39.45; ⬜.* **P150 / F370 (P3; pronouns, after P134):** "Marrow… goes over its head", which was Motet's head.
- **P131 and P145 again:** "Ask Marrow, low, what it reads at the rock" charged to Maren; Motet offered up to be read once more.
- *Fixed on PR #52:* F368, F369, F366 (b), F367.

**From Session 62 (2.39.42, Maren); details in the log, rows P147 to P149:**
- *✅ S64: one long walk, no card.* **P109 / F297 (P1; first; places):** the sixth card for a walk inside the town (S52, S53, S57, S61, S62 twice), now on typed words, the last of them for a ferry crossing the story had loaded. It and P147 cost three tries to walk back to a friend. Fold the two ghosts (`gen-the-strand-road`, `gen-the-far-landing-of-the-chain-ferry`) into Wellspring's rooms; a room of the town she's in wins over a place of the same name.
- ✅ *Built in 2.39.45, seen live S64.* **P147 / F364 (P2; places):** "back to Aubade at his winch" is asked about as a journey, with Aubade on the Nearby list. What belongs to somebody in this town is near.
- ✅ *Built in 2.39.45, seen live S64.* **P148 / F365 (P2; the clock):** "I ask whether we can sleep here until first light" moves the clock to dawn, eight hours, and nobody has slept. One line in `waitsUntil`, with the two sentences to test it.
- *Built in 2.39.45; ⬜.* **P149 / F366 (P3; words):** "not what you're best at" over a 95. *(The fight's paragraph and the two gold buttons: fixed on PR #52.)*
- **P145 again:** Motet offered up to be read twice more; a ferryman hauling with an emotional ward.
- *Fixed:* F362 (PR #50), F363 (PR #51).

**From Session 61 (2.39.42, Maren); details in the log, row P146:**
- *Built in 2.39.45; ⬜.* **P146 / F358 (P2; what the player is told):** a name is read aloud beside Maren, and she says it herself, and the player is never told it; Ask GM refuses. Done when the beat prints the name, and Ask GM gives it back.
- *Built in 2.39.45; ✅ so far, S64.* **P145 / F361 (now P2; crafts):** "Ask Motet what…" offered with Feeling-Sense, which reads her and can cost with her. An act that asks somebody shouldn't carry a craft that reads them.
- **P109 again (P1; places):** the third card from the same ghost: 2.2 days for a flight of steps. A move of an hour or less is never a journey.
- **P144 / F360, P141, P128 again,** one line each in the log.
- *Fixed on PR #49:* F359.

**From Session 60 (2.39.42, Maren and the test character); details in the log, rows P143 to P145:**
- *Built in 2.39.45; ⬜.* **P143 / F354 (P2; first after P140; people):** one look that's felt cools somebody twice (Motet, 1 → 0 → −1). The trespass is logged with no scene or beat, so the once-a-beat rule can't see it. Done when a felt look costs once.
- *Built in 2.39.45; ⬜.* **P144 / F353, F355 (P2; what was shown):** an open gap told as packed with stone one beat later; a margin opened and read aloud is shut again, because "has kept it shut" never ended. Done when neither comes back.
- **P145 / F357 (P3; crafts):** a choice carries a craft it doesn't use (a question with Physician's Tome).
- **P136, P137, P139 again,** one line each in the log.

**From Session 59 (2.39.42, Maren and the test character); details in the log, rows P140 to P142:**
- ✅ *Built in 2.39.45, seen live S64; left: P153.* **P140 / F350 (P1; first; chases):** the telling sent the boar away at 2 of 3, and the chase went on under it: three beats about a slab and a cut hand cost 16 energy and 8 health and ended "you got away". Done when a chase whose telling ends has no panel under it.
- *Built in 2.39.45; ⬜.* **P141 / F351 (P2; crafts):** Solved Route, offered, is charged as new every time (5 of 5), and so was healing with Physician's Tome. One function, `markStretched`. Done when those six come back unmarked.
- **P131 again (P2; whose dice):** "Ask Marrow plainly what it meant by 'made'" is offered as Marrow's roll. `doneBy` from the storyteller isn't checked against `asksThem`.
- *Built in 2.39.45; ⬜.* **P142 / F352 (P3; receipts):** "you +0 en" on a beat that cost 6.
- **P138, P137, F338 again,** one line each in the log.

**From Session 58 (2.39.41 and 2.39.42, Maren); details in the log, rows P136 to P139:**
- ✅ *Built in 2.39.45, seen live S64.* **P136 / F346 (P2; first; contests):** a typed act against somebody is "hard" as well, so they count twice (2 of 2). One sentence the storyteller has and the typed act's call doesn't. Done when both acts in the row come back "normal".
- ✅ *Cause fixed in 2.39.48, seen live S65.* **P137 / F347 (P3; contests):** 0 of 37 offered choices name anybody against them.
- *Built in 2.39.45; ⬜.* **P138 / F348 (P3; crafts):** Made Elegy, used for what it says it does, was charged as new.
- *Built in 2.39.45; ⬜.* **P139 / F349 (P3; Level Up):** the suggestion goes on counting points already spent.
- **P111, F267 again,** one line in the log.
- *Fixed on PR #47:* F344, F345.

**From Session 57 (2.39.37, Maren and the test character); details in the log, rows P134, P135:**
- ✅ *2.39.42, two clean beats in S58.* **P134 / F339 (P1; first; pronouns):** the new repair that keeps Marrow "it" rewrites a woman's words: Motet's hand became "its hand", and "she says" became "it says". One function, with the failing sentence in the row. Done when that sentence comes back unchanged.
- ✅ *S59, typed both ways.* **P124 (P2; whose dice):** typed, "I ask Marrow to read…" and "Marrow, will you read…" both roll the player's dice and take her energy. Done when both are Marrow's. *◐ S58: one typed "I ask Marrow plainly… find the next mark" was Marrow's.*
- **P109 again (P1; places):** a road refused in Session 53 is still on her map, and caught a new telling: 2.2 days to a path in her own town. Done when a place she never went to, and said Stay to, is forgotten.
- *Built in 2.39.42; ✅ the end line, S59; ⬜ a one-beat win.* **P135 / F343 (P3; a chase):** won in one beat, the receipt says "you're gaining".
- **P130, P127 again,** one line each in the log.
- *Fixed on PR #46:* F340, F341, F342.

**From Session 56 (2.39.34, Maren); details in the log, rows P129 to P133:**
- *Built in 2.39.37; ⬜ to see.* **P129 / F331 (P1):** the storyteller sent the telling under `narration_full`; the game printed the four opening sentences and threw the answer away. Done when that turn shows the whole telling.
- *Built in 2.39.38; ✅ S59 (cooled once).* **P130 / F333 (P2; regard, P92's other half):** one evening cooled Sol twice, for wants written to fit. 19 up, 30 down on this save. Done when a scene cools somebody once, and only against a want already known.
- *Built in 2.39.38; ❌ S59, a question is still offered as Marrow's roll.* **P131 / F334 (P2; whose dice, after P124):** "…and say what the mark looked like", and "stand the count with you tomorrow", are offered as the person's work, with any craft they have.
- *Built in 2.39.38; ✅ "Shake them off" for the one running, S59; ⬜ the one chasing.* **P127 / F338 (P3; what is left):** the one chasing reads "you get away clean"; the storyteller isn't told who is being chased.
- *Built in 2.39.38; ⬜ to see.* **P132 / F335, P133 / F336 (P3):** a kept promise handed on as a plan; a craft in the news that links to a town, and one sentence used twice.
- *Fixed on PRs #44 and #45:* F332, F337. **P104 again,** one line in the log.

**From Session 55 (2.39.27, Maren); details in the log, rows P124 to P128:**
- ◐ *Offered ✅ (S56); typed ❌ (S57): the act has to begin with "Ask", and people write "I ask".* **P124 / F325 (P2; whose dice):** one question to Marrow rolled three ways: my craft, its plain hands, my asking at "hard". Done when all three are Marrow's, with Attended End.
- ✅ *2.39.30, seen S57.* **P125 / F326 (P2; whose dice):** inviting Corvane rolled his sheet, so he refused because he failed. Done when an invitation is the player's asking.
- ✅ *2.39.31, seen S56; the leftover is F338, above.* **P127 / F328 (P2; a chase):** "Break off" rolls, costs 5 and says "they're gaining"; "breath, not blood" takes health; the offer prints the author's note. Done when no line on the panel is untrue.
- ✅ *2.39.31, seen S56.* **P126 / F327 (P3; promises):** Corvane still "keeps the sheet until she returns", and she has it.
- *Built in 2.39.31; ⬜ to see.* **P128 / F330 (P3; people's crafts):** Corvane has "Handwriting Analysis" and "Handwriting Reading".
- *Fixed on PRs #42 and #43:* F324, F329.
- **P109, P115, P38, P102 again,** one line each in the log.

**From Session 54 and the live session (2.39.22); details in the log, rows P120 to P122:**
- ~~**P123 / F323** (CI red on main from 14:46)~~ ✅ 2.39.23. Third time (P84, P85): a test that a new saved field is declared before a real save holds it would end it.
- *Fixed on PR #41:* F322.
- ✅ *2.39.25, seen S55.* **P121 / F320:** ask a companion to do something and it rolls on you, for your energy. Done when "ask Marrow to read the pit" is Marrow's roll.
- ✅ *2.39.25, seen S55.* **P122 / F321, F319:** "you should win this" over "3 times in 10, it puts you down". Done when the words come from the forecast.
- ✅ *2.39.24, seen S55.* **P120 / F318:** a helper's roll says "your roll". Done when it names them.
- **P109, P118, P102, P97, P112, P56 again,** one line each in the log.

**From Session 53 (2.39.13 and 2.39.16, Maren); details in the log, rows P116 to P118:**
- ✅ *2.39.27, seen S55.* **P118, with P113:** she has found the next door, and two of the three new questions there are already answered with Ysenkar, whose story is over. Done when somewhere new is answered from somewhere new.
- ◐ *S55: the header followed her into the chamber.* **P109 / F297, the other half (P1; places):** Stay, and the story walks her out of town anyway; the header, the ground and who's here are Wellspring's inside a hill an hour away. Done when the place goes with the telling.
- ✅ *2.39.27, seen S55.* **P117 / F317:** a craft a companion gives takes one of her nine places ("10 of 9"). Done when it takes no room.
- ✅ *2.39.27, seen S55.* **P116 / F316:** an offered craft used for what it doesn't do isn't marked new, so it costs nothing extra.
- **P97, P38, P99, P110, P115, P103 again,** one line each in the log.
- *Fixed on PRs #39 and #40:* F310, F311, F312, F314, F315.

**From Session 52 (2.39.7, Maren); details in the log, rows P113 to P115:**
- ✅ *2.39.27, seen S55.* **P113 / F307:** every new question in Maren's town is tied to her finished quest and ended one telling later. "Where is the next unmapped door?" was gone in one beat. Done when a file can't hang on a quest that has ended.
- **P109 / F297 again (P1; journeys):** the twin of the far landing now catches the player's own words too.
- **P114 / F306 (P3; the reading's prompt):** still asks what each people "closes". The wheel's red seats need Erik.
- **P115 / F308 (P3; header):** a closed scene's header forgets the room.
- **P105, P103, P102, P92 again,** one line each in the log.
- **F303 (P3; picture words), U60 and U61 (P3; Author page):** from the live session and S52.

**From Session 51 (2.39.4 to 2.39.6, Maren); details in the log, rows P107 to P112:**
- **P109 / F297 (P1; journeys; first):** a road card for 1.3 days to the place she was standing on, because one reply gave it two names. Done when a move that names this reply's own new room is a step.
- **P107 / F295 (P2; case files):** the answer still reaches the GM through "points the wrong way" and the clues. Done when `casesForGM` states no answer before the last clue.
- **P108 / F296 (P2; case files):** a clue marked found by a telling that denied it.
- **P112 / F302 (P2; choices):** a choice to ask Marrow something shows his answer on the button.
- **P110 / F298 (P3; news):** "As far as deep: The Thin Door — Read".
- **P111 / F299 (P3; sync words):** "another device" twice, with one device.
- **P103, P106, P102, F238 again:** P103: Sol was weighed three times for things across the channel.
- *Fixed on PR #36:* F300, F301. *Closed by CCode, seen live:* P91 (F273), P93 (F272).

**From Session 50 (2.39.3, Maren); details in the log:**
- **P105 / F293 (P2; case files; first, she's due there this evening):** m43, "what crosses the channel after dusk", is answered with Ysenkar's crossing at dawn. Done when the answer is to the question.
- **P103 / F289 (P2; who is here):** an ally who stayed behind counts as present: Sol saw, and was cooled to −10 for, a scene across town. Done when the company is here only if the telling has them.
- **P104 / F290 (P2; the clock):** "Keep the watch to first light" ended at 04:00. `waitsUntil` doesn't read "to". Done when it ends at 06:00.
- ✅ *2.39.4, S51:* **P91, a second cause, outdoors:** the GM named "The Chain-Ferry Landing" and the header dropped it for five beats, because the setting said "apron". Done when the GM's own word for the room wins.
- **P106 / F294 (P3; still to come):** "tomorrow" on the day; a habit filed as a debt.
- **P92, P102, P99, P38 again:** P92: Motet cooled for answering. P102: her own people's first gift is "far", a Figurist craft "your own people's".
- *Fixed on PR #35:* U58, F291, F292.

**From Session 49 (2.39.3, Maren); details in the log:**
- ~~**P101 / F286**~~ ✅ answered S50: both orders file a promise to a thing when it names its hour.
- **P92 again, the best case yet:** Sol wanted "Maren turns back without crossing through"; Maren did; Sol cooled for "you saw “The Thin Door” through". The record judges that a quest closed, never how. Done when an ending is weighed by what was decided.
- **P102 / F287, F288 (P3; copy):** "from your own people" to somebody of another people; "too much" and "too little" power in the same ground.
- **P91, P94, P38, P99 again:** P91: the room's name lost on five beats of seven. P94: the plan went after four more beats, by its hour's own check.

**From Session 48 (2.39.3, Maren); details in the log:**
- **P95 / F274 (P2; own story):** a later part lived before an earlier one is told to the GM as done and never offered to the player, so the story stands still. Done when Maren's save at `b2bd5d3b9` shows a card on open.
- **P96 / F275 (P2; `personalArc.js`):** the arc's story is cut at 500 letters, inside a word. Done when no saved premise ends in one. (Hidden on screen by PR #33; the GM still reads the stump.)
- **P97 / F277 (P3; the roll line):** a "no roll — just do it" choice took 2 energy and said nothing. Done when the drain and its reason show.
- **P99 / F279 (P3; copy):** "a skill point" when two are given; "−8 aligned to" when the place is against you.
- **P92, P91, P38 again:** P92: closing a stage cooled Corvane, across town, and Sol, who was counting Maren home. P91: the place's name flickers, four beats of seven. P38: the level-up note says prices its own buttons contradict.

**From Sessions 45 and 46 (2.38.4 and 2.39.0, Maren); details in the log:**
- **P92 / F259, F270 (P2; regard):** Sol says "Go in", helps, and is cooled for it; a want that reads "A". Done when someone who tells you to do it, or helps, isn't crossed by it, and no want is a single letter.
- ✅ *2.39.4 (outdoors seen S51; inside not yet):* **P91 / F273:** going inside a place drops its name from the header. Done when a setting that opens "Indoors… inside" keeps a room.
- **P94 / F256 (P2; `keptByDoing`):** a plan already done is still announced ("◷ Now: …"). Done when Maren's `due-7` goes on the next beat.
- ✅ *2.39.5, S51:* **P93 / F272:** the rim's names overprint at 390 px and are cut at the frame.
- *Built in 2.39.1, to check live:* **F254** ("Tonight, yes" kept with its hour), **P88 / F253** ("after the last bell tonight" due at the bell), **F256** (a wait ends at its hour), **F257** (a place in this scene is a walk).
- **F267 (P3):** "Maren's craft" in a "you" telling; not seen in S47's five tellings. **F268 (P3):** built in 2.39.2, to see in a new war line.
- ~~F255, F260, F265 (P89), F266 (P90), F269~~: built, seen live S47.

**From Session 44 (2.38.1, Maren):**
- ~~**F249**~~, ~~**F250**~~, ~~**F252**~~: built in 2.38.4 (CCODE-846); see the table. Was: **F249 (P2; asks):** a yes in the telling to an ask in the player's words, with no `partyOps` op, reads "didn't say yes or no" (engine/company.js `answerAlong`). Done when that yes seats them on the same beat.
- **F252 (P3; news):** "(near harmonic heights terrace)": `engine/worldtick.js` ~1375 prints the place id with spaces. Done when the line names the place as the map does.
- **F250 (P3; places):** the Tide Steps are a visited sub-place of Wellspring and a separate never-visited map place a mile off. Done when they are one place and the card says she has been.
- **F238 still (◐):** conditions and offers said aloud (m13, m14, m15 on Maren) are filed as mysteries. Done when they go with the promises, as CCODE-842 says.

**From Session 43 (2.37.8, Maren):**
- ~~**P85**~~ ✅ (CCODE-842; suite green on main). Was: **P85 (CI, first):** the `suite` is red on main again since my S43 play (green at `1dd765928`, 17:05): `schema_census`, "2 of 173 registry people now fail person.schema. 2× regard: not a declared field". CCODE-838 writes `regard` on registry people; declare it in `schemas/person.schema.json`. Done when `node tests/schema_census.mjs` passes on main. Then I merge PR #29.
- **F238 (P3; case files):** `m11 same → m11`; m7 and m2 are one question left apart; m10 answered by the next telling and still open (`answered: 0`). Done when a `same` never names itself, one subject is one file, and an answered question is marked answered.
- **F239 (P3; regard):** Sol 0 → 2 on the day they met, `from: "mind"`, no cost in the row. Done when a first meeting with no cost moves one, and a two names its cost on the page.
- ~~**P84**~~ (CCode: green since `433283fd3`), ~~**P83 / F234**~~, ~~**F235**~~ ✅ S43, ~~**F236**~~: fixed in 2.37.6 (CCODE-839); P83 and F236 not yet met live.

**From Session 42 (2.37.4, Maren):**
- **P84 (CI, first):** the `suite` workflow is red on main since `4a5d440de` (CCODE-829, 10:30): `how_it_works` FR atlas freshness (`node scripts/atlas_inject.mjs`); `save_fixtures`: `worldState.tierLossLog` has no kind in `docs/ontology.json`. Since `d3ddc39e4` (15:00, the live session's Hollow King look): §514 ×2 and §520. Done when `suite` is green; PR #28 waits on it.
- **P83 / F234 (P2; the road card):** "go to Carol's lamp" (Carol at the lit end of the same shed) raised "Set out for Carol's Lamp?…". `engine/intent.js` `isNearStep`: a person-in-the-scene's thing is near; a ref whose noun is in the last telling is near. Done when that act walks over with no card.
- **F235 (P3, dev):** "🔎 What you mean" took 20.2 s, and the line under the telling said "20.1 seconds from what you did" for a turn I timed at 41.3 s. Done when the line counts from the click and a slow intent call says why.
- **F236 (P3; the clock):** `phaseOf` calls hour 5 "dawn" while `FIRST_LIGHT` is 6; a telling ending "The first grey is some way off" sat under "Day 3, dawn", and the first-light promise turned to "◷ Now". Done when the two agree.
- ~~**P81 / F232**~~, ~~**P82 / F233**~~: fixed in 2.37.4 (CCODE-836); P81's plain case ✅ S42, the rest in the table.


**From Session 41 (2.37.1, Maren):**
- **P81 / F232 (P1; money):** a debt paid in the story is charged twice: `debtOps` settle debits silently, then the `pay` debits again with the receipt (purse 11.08 → 7.08 for "Paid 2"). Done when one beat moves the purse by the sum once, says one line, and clears the debt. Maren's 2 scrip back: Erik's call (Author can't set a purse).
- **P82 / F233 (P2; the clock):** a rest told to dawn leaves the clock in the night (Day 3 hour 3), and the next telling takes the dawn back. Done when that choice ends at the next dawn and the next telling starts there.

**From Session 40 (2.36.2, Maren):**
- **F229 (P3; the case file's writer):** filed "the two scrip and the cord owed to Pell" as "A mood: left alone", and wrote Carol into the net-mender's question. Proposed: money, a payment or "owed" is always owed; a reason names only people in the question or the last telling. Done when a spoken debt left open shows under "Owed or arranged" in Machine. (Log, Session 40.)

**From Session 39 (2.35.0, Maren):**
- **F227 (P2; §20 B, the tag rule):** the real GM tagged 0 of 5 names over 4 turns (Machine). *Session 40, after CCODE-825: 5 of 7 over 3 turns; keep open until ten.* CCode's own bar: below two in three, shorten the rule or move it. Done when Machine reads 2 in 3 or better over ten real turns.
- ✅ ~~**P78 / F225 (P3; a11y):** a picture that opens the lightbox (`img[data-lightbox]`, now on the character list too) can't be reached or opened from the keyboard. Done when Tab reaches a face, Enter opens it, Escape returns focus.~~ (2.36.0, CCODE-825; seen live S40)

**Fixed in 2.35.0 and seen live in Session 39:** ~~P76 / F222~~ (the debt) · ~~F223~~ (one row) · ~~P75 / F221~~ (Pell on record, role sent) · ~~P74 / F219~~ (the shed walks; the declined-journey half not yet seen) · ~~P77~~ (faces on the list) · ~~F216~~, ~~F217~~ (see the table). ~~F220~~ the companion row's "M…": fixed in PR #26.

**From Session 35 (2.34.8, Maren):**
- ✅ ~~**F216 (P3; the choice's cost):** a choice's "3 energy" leaves out The Second Manifestation (charged 2 and 4 for two "3 energy" crafts). Done when the button shows what is charged, modifiers in.~~ (2.35.0, seen live S39)
- ✅ ~~**F217 (P2, `clarify`; the scene close):** the scene closed between two turns (13 beats → an empty scene → a new one at `wellspring`) and nothing said so; the header kept "The Piling Walk · morning" until a reopen showed "Wellspring · midday". Done when a scene that closes says so on that turn and the header and clock are current without a reload. Repro and saves (revs 128–133 of `char-mxlyr5pq`) in the log.~~ (2.35.0, seen live S39)
- **F218 (P3, dev only; `atwork.js`):** on a typed act, the last turn's told row takes "🔎 What you mean" for ~1.5 s before the new row starts. Done when the intent call opens the new turn's row.
- ~~F211~~ fixed in 2.34.7, seen live S35.

**From Session 34 (2.34.5, Maren):**
- **F211 (P3, copy; `engine/worldtick.js` 4659 writes it, `engine/codex.js` strips only `[dN]`):** a raw "[while away]" tag shows on a person's popover and Codex page ("Day 1 [while away] She reset a net-hauler's…"), under two near-duplicate lines ("Bonesetter of the fishers' quarter", "Bonesetter"). Show it as words or a style, and drop a fact that only repeats a longer one. Log's Session 34 notes.
- **P64 (evidence, no change asked):** CCODE-807's ambitious choice is showing: Maren's lists offered her own crafts at 30, 20, 40 and 10 in 100 over five turns (S31: nothing under 70 outside the braids). One taken at 30 gave a partial that moved the story.

**From Session 33 (2.34.3, Maren):**
- ~~**P73 / F207**~~ ✅ fixed in 2.34.4, seen live S34. Was: **P73 / F207 (P2, `engine/tocome.js` `whenIs`):** a promise for "first light tomorrow" said on Day 1 night was filed for Day 3, because the turn crossed midnight and `whenIs` reads the end clock. Log's P73.
- ~~**F208**~~ ✅ fixed in 2.34.4, seen live S34. Was: **(P3, the person page):** an open promise isn't on the page of the person it's owed to (`sawHtml` tallies only kept/broken); a met person's description still says "not yet met". Log's Session 33 notes.

**From Session 32 (2.34.0, Maren):**
- ~~**P70 / F204 (P2, the road card):** built in 2.34.1 (CCODE-812); S36 ✅ on the GM's own words, ❌ on a ref with a trailing place phrase (now P74). "a real journey… takes hours" for the Fishers' Netting Sheds, in sight below the stair in the same town; the clock didn't move. A shown place in town should be a room move. Log's P70.~~ ← duplicate of P74, see po/AUDIT_20261214.md:1166 (one list §5)
- **P71 / F205 (P2, money):** built in 2.34.1 (CCODE-812); ◐ S36, the good case only ("Paid 1 … to Carol Lyall." on the telling that paid her); a telling that stops before the pay not met yet. "Paid 1.25 … to Carol Lyall" on an arrival telling that never reached her ("not yet met"); the GM's own `exchangeOps` skips CCODE-809's both-sides rule. Log's P71.
- **P72 / F206 (P2, the away tick):** built in 2.34.1 (CCODE-812); ◐ S33, no new away line over three tellings. Ilse's page says she "kept her watch and went home" while she was beside Maren all night. Log's P72.

**From Session 31 (2.33.11, Maren):**
- **P67 / F198 (P2, `engine/choosing.js` the braid):** "something new" led with a two-craft combo under 20 in 100; check the combo's own chance against `FAIR_CHANCE`. Log's P67.
- **P68 / F199 (P2, the dev Command):** the dev button sets the hold with a hollow obey list; have it ask the GM for the brink and both lists. Log's P68.
- ~~**P69 / F200**~~ ✅ fixed in 2.33.12, seen live S32 (the sidebar says the Writing Case is gone). Was: **(P2, quests):** The Thin Door's stage asks for the Writing Case Maren lost; a stage should say when its item is gone. Log's P69.
- ~~**F201**~~ ✅ fixed in 2.33.12, seen live S32 (Marrow's idea in its own words, four lists). Was: **(P3, the companion's idea):** the quote on the button is the player's question in the companion's mouth; and Marrow came on 3 of 5 lists. Log's Session 31 notes.

**From Session 30 (the fight on 2.33.8):**
- ~~**P62 / F189**~~ ✅ fixed in 2.33.10, seen live S31 (no "Set right" over five tellings). Was: **(P2, `engine/gm.js` `reconcileSceneIdentity`):** the pronoun repair turned the salt-coated man's coat into Motet Tidewell's ("may know **her** coat") and says "Set right: pronouns for Motet Tidewell" over every telling. Log's P62.
- **P63 / F190 (P2, the fight prompt):** an even exchange with no harm is told with a reopened wound; tell the GM plainly when nobody was hurt. Log's P63.
- **F192 (P3, the fight panel):** "last round the aggressor moved, and faltered" before any exchange (Meet the aggressor is logged as an idle round); after it, "chose to strike with a hard strike — a faltering move, and faltered" says the verb and the band twice.
- **F193 (P3, names):** the names log took the place "Brine Stair" for a look-alike of "Bricke of the Making".
- **P59 grows (F191, art):** the scene banner names the character with none of her look ("Maren stands against a pillar…" drew a bare-shouldered stranger). Moments got [YOU] in 2.33.7; banners didn't.
- **P58 ◐ (from Erik's ruling, built in 2.33.5):** Ilse is back on the ＋ list the same day she refused.

**From Session 29 (the first fight, and the ＋):**
- ~~**P60 / F182 (P1):** a move typed in the fight's action box resolves in 0.5 s as a strike, with no telling ("⚔ You strike with I step back to the very lip of the gap and hold the Writing"), for 21 health. Details and done-when in the log's P60.~~ ✅ fixed in 2.33.7, checked live Session 30
- ~~**P61 / F183 (P2):** a round's harm charged twice (receipt −3 hp; the bar −6 when the telling, "Three points of health", landed). Log's P61.~~ ✅ fixed in 2.33.7, checked live Session 30
- ~~**F187 (P2, layout):** the fight's variant chips run past the card at 500 px; "surge" past the panel at 390. Wrap the variants under their craft below ~600 px.~~ ✅ fixed in 2.33.7, checked live Session 30
- ~~**F184 (P3):** "nobody else here brings RESTORE, PROTECT or KNOW" while the panel lists Maren's reveal crafts and Physician's Tome.~~ ✅ fixed in 2.33.7, checked live Session 30
- **F185 leftovers (P3, copy):** "that is 2 of 1: you break" (`engine/roundreceipt.js` 193); "last round the aggressor guard with…" (the verb); the GM narrating health in numbers. The name and the case are fixed on PR #24.
- **P59 / F181 (P3, art):** a GM-made moment picture never carries the character's look (`engine/art.js` 802). Log's P59.
- ~~**F180 (P3, copy):** the decline line pastes the GM's note with a capital after the colon (`engine/company.js` 520).~~ fixed in 2.33.7 (CCode); not seen live yet
- **Done in 2.33.7 (CCODE-799), checked Session 30:** P60, P61, F184, F185 (fog line), F187; F180 not seen live.
- **Done in 2.33.2–2.33.5, struck below:** P47/F139/F164, P48, P49, P50, P51, P52, P53, P54, P43/U40, P41, U46, U47, U51, F93, F173–F179, P58.

~~**F129 / PR #12**~~ ✅ **merged 22:40 as v2.32.3** (a hyphenated name no longer stops the party). Usnea's round-1 lock should go up the next time his game loads; round 1's telling not yet seen. Still open: **F130** three clocks at one table (Day 5 / 2 / 13) and **F131** a member's choices written before the table's newest beat.

~~**F134 (P1, Session 17): a held lock lost after F129's fix.**~~ Answered in 2.32.4 (CCODE-780): the timeout had already played Usnea; his game now says so and returns the energy, and `withExtras` keeps a table fault from taking a choice. Left: see it on Usnea's screen.

**F135 (P2, Session 17): a shared round never moves the room.** The header says "The Drainage Cut" while the table has walked down to the steps below the lawspeaker's bench (round 2's own setting). Where: `engine/table.js` round result (`ops: {}`, `world` carries only `scene` and `timeOps`) and the room move at `app.js` ~13939 (`applyPlaceUpdates` … `subPlace`), which only a solo turn's `moveTo` reaches; `scene.place.room` is the leader's room from before the party. Reproduce: Vell's 22:47 save, play screen. Proposed: let a round's GM reply carry a room move and apply it to `scene.place.room` and each member's `activeScene.subPlace`. Done when: after a round that changes rooms, every member's header names the new room.

**U44 (P3, Session 17): the away player's private part in round 2 is in the third person** ("Usnea feels the deep vibration…") where every other private part, his own round 1 included, is "you". The prompt for an away member's private part should ask for second person like the rest. Where: the round telling's away block (`engine/table.js` / the GM prompt for `awayPlayed`). Done when: an away member's `only` text addresses them as "you".

**P45 / U45 (P2, Session 18): the lead can be passed to a player the GM is playing.** "Pass the lead to Usnea" is offered while Usnea is away; `playAway` hands the lead *off* an away leader, so handing it *to* one undoes that. Where: `app.js` ~7441 and `setLeader` (`engine/party.js` 277). Fix: leave `awayPlayed` members out and have `setLeader` refuse them. Done when: an away member is never offered the lead. Details in the log's P45.

**Personal-story pay, Erik's ruling (15:53): an ending pays its written value, uncapped by the 60.** CCode's 2.30.0 note says every ending is capped at 60 and personal stories are written with 40 to 120. Lift the cap for `tier: "personal"` endings only. Test: Vell's Copy ending was written for 100 and paid 60.

**F138 (Session 19)**: the Story step's one-line answers were 181 px boxes and their labels untied; fixed on [PR #14](https://github.com/orkstrtdkaos/Singularity/pull/14), **merged 01:01** (smoke and how_it_works 5212 ok on the merged tree; CI green; looked at live at 1236 px and at 1264 and 390 px in headless Chrome). No version bump.

**F141 (Session 20)**: every linked name asked "who is this?", places and things too; fixed on [PR #15](https://github.com/orkstrtdkaos/Singularity/pull/15), **merged 02:05** (smoke and how_it_works 5212 ok on the merged tree; CI green; looked at at 1264 and 390 px in headless Chrome). No version bump.

**U49 (P3, Session 21): a two-part offered choice is told for its first half only.** "…look at the chisel-lines and what the heron is watching" got the chisel-lines; "pole across and see what the heron is standing over" got the crossing; both dropped halves were the story's own hook. Where: the GM turn prompt for the chosen act. Proposed: tell both clauses, or have the choice-writer offer one act per choice. Done when: across ten compound choices, every telling answers both halves.

~~**F143 / P49 (P3, Session 22): the catch-up card's reason is the judge's note.**~~ ✅ 2.33.2–2.33.3 (CCODE-794/795). "Working with Ysolt, the character examined…", cut mid-clause at 260 characters, on a card that says "You may already have done…". Where: `engine/quests.js` `buildLivedStagesPrompt` / `noteLivedStages`. Ask for "You…" under 200 characters; clamp at a sentence end. Done when: a card's reason starts "You" and reads whole. Details in the log's P49.

~~**U51 (P3, Session 22): Plan's wall shows only the step that failed.**~~ ✅ 2.33.2–2.33.3 (CCODE-794/795). Step 1's success isn't on it, and "Accept the failure and press on with the rest" is offered on the last step. Where: the wall screen in `app.js` (gambit run). Show the steps so far; say "Accept the failure and finish" on the last step. Done when: the wall lists each step run so far with its roll.

**F144 (Session 22)**: Plan's step boxes were one line, so a step was cut off; fixed on [PR #17](https://github.com/orkstrtdkaos/Singularity/pull/17) (text boxes that grow; labels tied). **Merged 04:06** (smoke and how_it_works 5212 ok on the merged tree; CI green; looked at at 1264 and 390 px in headless Chrome). No version bump.

**F146 (Session 23)**: the popover surface (`#help-pop`, 27 openers) moved no focus and ignored Escape; fixed on [PR #18](https://github.com/orkstrtdkaos/Singularity/pull/18), **merged 05:14** (import_integrity, smoke and how_it_works 5212 ok on the merged tree; CI green; looked at at 1264 and 390 px in headless Chrome). No version bump.

~~**F145 / P50 (P3, Session 23): a claim is stamped with the day and room from the start of its turn.**~~ ✅ 2.33.2–2.33.3 (CCODE-794/795). A Plan walks and can cross midnight in one turn, so its claims land a day and a room early. Where: `app.js` ~12964 `memCtx` (read before the turn's clock and room move), used by `applyFactUpdates` ~13023. Done when: a plan's claim carries the day and room it was said in. Details in the log's P50.

~~**F147 / P51 (P3, Session 23): Play-style's "from where you came from".**~~ ✅ 2.33.2–2.33.3 (CCODE-794/795). `engine/playerprofile.js` `aptitudeStandingLine`: "part of where you came from — it does not fade"; and set the name line apart from the description in the card (`app.js` ~22077). Details in the log's P51.

**F148, F149, F89 (Session 24)**: Settings' key and token boxes cut their family placeholders and the ratio box wrapped its unit (F148); the Library showed the open section by colour only (F149); Plan's disabled Run it said nothing (F89). Fixed on [PR #19](https://github.com/orkstrtdkaos/Singularity/pull/19), **merged 06:11** (smoke and how_it_works 5212 ok on the merged tree; CI green; looked at at 1264 and 390 px in headless Chrome). No version bump.

**U12 leftover (P3, copy, a tested doc):** `docs/PLAYERS_GUIDE.md` line 14 still points the player at `SKILLS.md`, a file they can't open. Point it at the Library's "Powers & Crafts" and adjust how_it_works §PG if it pins the line. Done when: the guide names a place in the game.

**F150 + F5 (Session 25)**: Settings' repo and token boxes announced only "Shared world sync…" (`tieLabels` gave extra controls the group label alone); Delete was 22×23 and 8 px from Play. Fixed on [PR #20](https://github.com/orkstrtdkaos/Singularity/pull/20), **merged 07:01** (smoke and how_it_works 5212 ok on the merged tree; CI green; looked at at 1264 and 390 px in headless Chrome). No version bump.

~~**F151 / P52 (P2, rating, Session 25): a softened feed entry still shows the poster's scene line.**~~ ✅ 2.33.2–2.33.3 (CCODE-794/795). `engine/feed.js` `feedForViewer` (line 72) blanks narration, image and caption on "adapt" but keeps `location` (from `turn.scene.setting`, GM prose at the poster's rating): Silas Weir's World-day 25 stub shows "The wolverine's flesh has been eased away; the skeletal frame…". Drop `location` on "adapt" (or keep a place name only). Done when: a lensed entry shows name and world day, no setting prose, and a feed test pins it. Details in the log's P52.

**F152, F155, F156 (Session 26)**: a craft picked on the wheel opened its card below the fold with no sign (F152); the wheel opened from the play screen came back to the sheet (F155); "1 entries" (F156). Fixed on [PR #21](https://github.com/orkstrtdkaos/Singularity/pull/21), **merged 08:17** (smoke and how_it_works 5212 ok on the merged tree; CI green; looked at at 1264 and 390 px in headless Chrome). No version bump.

**F157, F162, F163, F165 (Session 27)**: the aside showed `*…*` as asterisks (F157); the great circle had no name (F162); the picked companion was shown by colour only (F163); the capacity repair named "pattern_sense" (F165). Fixed on [PR #22](https://github.com/orkstrtdkaos/Singularity/pull/22), **merged 09:21** (smoke and how_it_works 5242 ok on the tree merged with v2.32.8; CI green; looked at at 1264 and 390 px in headless Chrome). No version bump.

**P56 / F158 (P2, Session 27): the creation field gives away Marrow's hidden truth** ("MARROW IS: female (as written)"; Hush reads "female (as written)" too), and her first scene said "her feathers". Erik's 2026-09-01 ruling keeps her "it" until bond 10. `companionGenderField` (`app.js` ~10923) prints `base.gender`. Proposed: a staged-reveal companion carries a presented form that the field and the GM use until the reveal. Done-when in the log's P56.

~~**F164 → P47 (P2, Session 27): the catch-up runs for the opening door's character too, on its first reload**~~ ✅ 2.33.2–2.33.3 (CCODE-794/795). (+16 xp after three beats), and writes "Your bond with undefined has grown to 0.25" for a bond that didn't move (`engine/backfill.js` 62 and 120). Added to P47.

~~**P53 (P3, Session 26, narrowed by Erik): G and PG image prompts may carry a clothing word.**~~ ✅ 2.33.2–2.33.3 (CCODE-794/795). `engine/art.js` `CEILING_TONE` [0] and [1] only; PG-13 and up unchanged; keep the strip able to remove the old wording (CCODE-182). Done-when in the log's P53.

~~**F154 / P54 (P3, Session 26): one craft card, two different locks.**~~ ✅ 2.33.2–2.33.3 (CCODE-794/795). Skydancer says "your tertiary tops out at Tier II" at its head and "outside your domains" at its foot, the second being `learnAbility`'s fallback `why` (`engine/progression.js` 868/876). Return the band's reason, or drop the foot lock when the head names the domain gate. Done when: a tier-capped tertiary craft shows one reason. Details in the log's P54.

**F171 (Session 28)**: a typed act showed the parser's label ("…accompany the player to the gap, staying…") instead of the words typed. Fixed on [PR #23](https://github.com/orkstrtdkaos/Singularity/pull/23), **merged 11:04** (smoke and how_it_works 5325 ok on the tree merged with v2.33.1; CI green; looked at at 1264 and 390 px in headless Chrome and at 958 px live). No version bump.

~~**F173 (P3, Session 28): the stale-version notice re-renders the play screen without the act line and roll receipt.**~~ ✅ 2.33.2–2.33.3 (CCODE-794/795). Seen when 2.33.1 arrived mid-scene. Done when: the notice appears and the beat's act line and roll stay (F170's family).

~~**F174 (P3, Session 28): the story so far files one day under "Day 1" and "Earlier".**~~ ✅ 2.33.2–2.33.3 (CCODE-794/795). Done when: one day's beats sit under one heading, or "Earlier" says what it means.

~~**F175 (P3, a11y, Session 28): name buttons inside the story-so-far `<summary>`.**~~ ✅ 2.33.2–2.33.3 (CCODE-794/795). Done when: a row's summary is plain text and names link only inside the opened row.

**F48 (P2, Session 24; better in Session 28: two walking beats moved the header, the third, back to a threshold, didn't):** two beats walked the test character down the causeway and the header stayed "Weighmaster's gate yard". The room moves only when the GM sends a move. Done when: a telling that walks the character somewhere new moves the header.

**F142 (Session 21)**: Sleep closes the open scene and nothing said so; Breather keeps it and didn't say that either. Fixed on [PR #16](https://github.com/orkstrtdkaos/Singularity/pull/16) (titles only), **merged 03:05** (smoke and how_it_works 5212 ok on the merged tree; CI green; looked at at 1264 and 390 px in headless Chrome). No version bump.

**A new character's first opening (Session 20):**
- **P47 / F139 (P2):** a brand-new character is "caught up" on deeds it never did (+4 xp, practice 1/8 on 7 crafts; Session 28: Maren reads practice 4/8 on all seven crafts, two never used): `engine/backfill.js` runs because creation never stamps `backfillVersion`. Stamp it at creation. Done-when in the log's P47.
- **P48 / F140 (P3):** a stranger's arc finish (Morvane, Neth) is filed under "Your work while you were elsewhere": `engine/worldtick.js` 847 maps the seat claims to `yours`. Give them `world`. Done-when in the log's P48.

**Creation (Session 19):**
- **U46 (P2):** "Suggested for you" on "What have you learned?" re-draws after each pick, so a second tap lands on a different craft (mine took Folded Pace for Wayfinding). Keep the list still until both picks are made, or show the picks with ✕. Where: the creation picks step (`app.js`, the "Suggested for you" list). Done when: two taps in the same place pick what the player saw.
- **U47 (P3):** the sheet says "2 points to spend" a minute after the attribute step said "Points left: 0"; nothing calls them a starting allowance. One line where they appear.

**F104: fold `gen-object-object`** (an "[Object Object]" place from August, in 4 of Erik's saves, canon and the ledger); details in the playtest log.

**Merged to main 16:52 (Erik: "you need to handle the merges and pushes"):**
- #4: the hourly run's wheel count, resolved-story page, Plan error wording, meet-up doors, day counts.
- #5: the globe lights.
- #6: the CI pipe fix.
- #7: Company panel redo.

The full suite passed on the merged tree (how_it_works 4868 ok; the runner's only red was this machine out of memory), and the panel was looked at again at 1264 and 390 px. ⚠️ **No version bump**: these ride CCode's next version, so a player's stale-tab notice won't fire for them until then.

**Said and shown (P27), Erik approved 16:32: `po/SPEC_aevi_said_and_shown.md`.** Five sessions, session 1 first: the record and the GM's three blocks. Klee's case is at the top.

**Low, a cleanup note:** `unlockLevelFor` and `rules.leveling.tierUnlockBands` (R12) now govern only characters with no domains. Either retire them or say in the code that they are legacy-only, so nobody else reads them as the learn level, as I did.

**P33 part 3, Erik's ruling: a personal ending leaves a wake.** `engine/wake.js` `outcomeWakes()` wakes only tiers `world`, `tradition` and `regional`, or an arc move, or `quest.wakes`. Personal stories are minted `tier: "personal"` (`engine/personalArc.js` 166, 229), so their endings never wake, and `runWakeGeneration` (app.js ~7306) has nothing to continue from. Asked for:
- A personal ending wakes at a `personal` scale.
- The wake carries the character's own threads: the people, the place, and the choice made at the ending.
- What it spawns is **bound to that character**, the way the first story is.
- It goes through the same depth throttle (`MAX_WAKE_DEPTH`) and decay as the others, so one story doesn't spawn forever.

Vell's Copy ending and Halvard's Release are the test cases: both are resolved, and neither has a wake today.


**Level Up and crafts** (today's live findings, one root):
- **P38 / F90 / F91 / U32:** (Session 19: creation offered False Stance to a ferrywoman too) the suggester argues gaps the character's own people already fill, speaks engine, and serves the same picks after a strip. It should look at the home people first. Session 17 (2.32.3): Vell's four picks are all 3-point somatic or rootkin crafts, one of them **False Stance (Deceive, Conceal) for a Verist**, each tagged only "✦ suits how you play", while her own people's crafts stay unlearned.
- **F94:** the plain list shows Learn buttons the gate would refuse (Whole Truth, with no teacher and too few points).
- **F93:** Repair pre-ticks a fix nobody asked for ("Scholar's Margin rank 2 → 1"), so one Apply lowers a rank.
- **U26:** nothing flags unspent points after a level-up.
- ~~**U28**~~ ✅ (Session 22): "at capacity; points bank until your next level".
- **U29:** no undo on learning a craft.
- **U30 / P37 / F87:** the wheel can't be read on a phone, and its List view can't be read at all.
- **U31:** Author mode's skill-point edit takes no reason.

**Journeys, 2.31.6 (Session 14):**
- **P43 / F126:** Quill, a person, isn't counted as a rider (`engine/pace.js` `ridersOf`), so the horse is priced and timed for Vell alone. Count companions unless their content says they keep up on their own.
- **U40:** the horse buttons don't say she can't pay until Set out refuses; Hire and Buy sit either side of Set out; the arc's reason is the seventh clause of one line. UI, in the travel card. Session 22: "Buy a horse to keep, 66.67 Given Land scrip" offered to a character holding 13.33, with no word; the price in two decimals.

**Party (Session 15):**
- ~~**P44 / F127**~~ ✅ 2.32.1 (above).
- ~~**U41**~~ ✅ answered by 2.32.0 (no turns; the column says what it waits for).
- ~~**P44 / F127**~~ ✅ 2.32.1, seen live (Session 16). Left: the shared table's cast copy (`tamsin-oakhollow-ruhn`) hadn't folded after one load at 22:18.
- ~~**U42**~~ ✅ 2.32.1. ~~**F128**~~ ✅ 2.32.2.
- ~~**U43**~~ **ruled by Erik 2026-12-13 08:12** (spec 4c: the 10-minute away timer; an away leader's lead passes). Was: the leader's "Go on, they hold back" and "Let the GM play them" appear the instant the leader locks. Show each member's last activity and offer the skips after the timeout (the spec's 10 minutes is Erik's call).

**Saves:**
- **P41 / F113: skip the push when nothing changed.** ◐ 2.31.7: saves hold; the profile's skip forgets at each reload (Session 14). Session 23: saves skip; the profile still writes one empty commit per load (`c4c5a7c08`, `7db7768c9`). Before: idle tabs wrote 20 empty `save:`/`profile:` commits in 19 minutes (since noon: 67 of 136 saves, 132 of 136 profiles changed nothing), each a CI run on main. `engine/sync.js` `pushCharacterGuarded` already holds the remote; compare and skip. Done-when in the log's P41.

**Accessibility:**
- ~~P29 / F60, P30 / F61 / F63~~ ✅ in code since 2.29.0 (CCODE-751), seen in Session 11. Still owed: a real screen reader, and the rest/aside lines aren't announced (`sayAloud` takes only tellings).
- ~~P34 / F80~~ ✅ (Session 10). ~~F78~~ ✅ (Session 11, 0 texts below AA on the page).
- **F3:** 54 of 131 play-screen controls are under 24 px (Session 23; 39 of 99 in Session 13). Left: the ✦ boosts (13×12), ⓘ (16×16), the party fold ▼ (19×18), the quest page's link chips (22–23 px tall). The Company panel's → / ✎ / ✕ / ＋ are 17 px tall; one `min-height: 24px` on `.company-action` takes six off. Session 17: the sheet's clickable function chips (`.fn-chip-click`, "✷ Break" 48×17, 9.5 px text) too.
- ~~**F89**~~ fixed on PR #19 (Session 24): a disabled Run it says "Assess the plan first…".

**Journeys and the world:**
- **P36 / F85:** a journey quest to where she already stands.
- **F97:** a quest about an arc that already ended.
- **F73:** two seasons at once.
- **U3:** one place, three numbers.
- ~~U24~~ ✅ (2.30.1).
- **F106 (P2):** at 390 px the Map's place card is a bottom sheet cut off at the map's edge; "Look inside" and "Show on region map" are below its fold with no cue. Layout: let the sheet rise to its content on narrow screens.
- **F16:** two clocks.

**Codex:** ~~P31 / F64, F65, F66~~ ✅ (Session 11). ~~F67~~ ✅ (2.32.2, seen Session 16).

**Party panel (whoever is working on it):** **F120:** at 768 px the open panel covers the end of a quest page (the last story lines, the spoiler hint) with no room to scroll them clear; give the page bottom padding while they overlap, or open it folded below ~1000 px. (Its want box's missing label is on PR #10.)

**Library:** ~~U12~~ ✅ (Session 13), but the Player's Guide still says "listed in SKILLS.md", a file a player can't open.

**Smaller:**
- ~~F5~~ fixed on PR #20 (Session 25): Delete 28×28, 14 px from Play
- F10, F49, F75, F89
- ~~U4, U5, U19, U9, U13, U12, U25, U8~~ ✅ (U9, U13 in Session 12; U12, U25 in Session 13; U8 in Session 17: a raise takes two taps, "2 → 3?"); U6 (not reproduced in Session 17: Vell's kit has no gap left to repeat)
- P5, P8, P13, P15, P16, P18 / F1, P20, P21, P22
- P14: `docs/SKILLS.md` and `docs/APPARATUS.md` are stale

**CI:** the suite is intermittent on main. It failed on `7f020f2` and `46ca817` and passed on `fa832d2`, all within a minute and all save commits. The `verification_ledger` flake from this morning is still there.

~~PR #4~~ merged 16:38 and ✅ seen on main in Session 11.

~~PR #8~~ **merged to main 17:15** (CI green: tsc, test): the Map card's "on foot" → "as the crow flies" (F105), and a Breather names only what it gave (U33). Looked at at 1264 and 390 px. No version bump.

~~PR #9~~ **merged to main 20:50 (Erik, 20:35: "make it so they get incorporated")**: F110 (Look inside only for places she knows of), F111 (the inside view in plain words), F112 (the kind pill fits). Brought up to date with 2.31.10 + PR #10 first (the `app.js` line count, 30,528); smoke and how_it_works 5107 ok on the merged tree; CI green (tsc, test); the map card looked at again at 1264 and 390 px. No version bump.

~~PR #13~~ **merged to main 00:03, Dec 13 (Session 18)**: a linked name keeps its "'s" on its line (F136; `linkNames`, app.js). Up to date with main; smoke and how_it_works 5212 ok on the merged tree; CI green (tsc, test); looked at at 1264 and 390 px in the sandbox. No version bump.

~~PR #11~~ **merged to main 22:15 (Session 16)**: the Codex alias line "· also: …" 3.78 → 5.4:1 (F2's last sub-AA text on the Codex). Brought up to date with 2.32.2 twice (its U42 half dropped for CCode's); smoke and how_it_works 5191 ok on the merged tree; CI green (tsc, test); looked at at 1264 and 390 px. No version bump.

~~PR #10~~ **merged to main 20:40**: "This is done" says it pays 25 xp (F117); a let-go quest is "failed or let go", and "· 0 failed" is hidden (F119); the party want box has a name (F120). Smoke and how_it_works 5107 ok on main + #10; CI green. No version bump.

**F110, leftover for CCode:** the region chip's ground line still names the holder of an unheard-of place ("The Castellany of the Echo Bridge"), and "Authored ground — N named sites" on the inside view is builder voice like F111.

**CI is red on main** (`test` job, 2.31.2): §317 "every update says what it did" fails on 2.31.2's release notes. Found while testing PR #9.

~~F107, F108, U34~~ shipped in 2.31.2 (18:06); live checks are rows in section 2.

**Erik, 17:15: "Merge and push is the last step of the pipeline. Please remember."** Once tests, CI and the UI check pass, I merge my own PRs. **20:35: the hourly run now does this itself**: its instructions (scheduled task "Singularity playtest", updated 20:47) carry every open `aevi/playtest-*` PR to main first thing each run (up to date with main, tests, UI check, green CI, merge), and stop and notify Erik if any step fails.

### C. Mine (Aevi)

- **The backlog against the code (CCode, CCODE-841):** he finds only P26, P37, P40, P46, P55 and P57 really open; the other rows still marked open look built. Check each against the release notes on a SHORT run and strike what's built.
- ~~PR #29 (F240)~~ merged S44.

- CCODE-835's three: an Ent entry in `peoples_of_kind.json` (three legends stand on it); whether the Appetite is one of Erik's beasts; the fae's long pointed ears (CCode's guess).

- `intensity` text for `keening` and `public_grief` (each has one word where the other 430 crafts have conserve and surge lines).
- Read CCode's table of which crafts fly, carry or speed a road (`engine/pace.js` `PACE_DEFAULTS.crafts`, his note `po/CCODE_20261212_what_carries_you_772.md`) and answer which of Far Step, Rising Step, Green Road, Root Road, Shortfold, Thin Step should carry a journey.
- Find out whether Scholar's Margin's rank or its practice count is the wrong one (F93), before anyone applies that repair.
- Bring `po/QUEUE_for_ccode.md` up to date, or retire it in favour of this file.
- Keep one numbering line in the playtest log, and get the hourly run to follow it.
- CCODE-825's Layer 2: a Haiku read, as a new player, of what `node tests/plain_words.mjs --show craft` flags, and a read of `helper_text.json`'s nineteen changed help pages (my text).
- ~~CCODE-827's counts~~ done S49 (33, 10 and 10 turns; three side-by-sides).
- Read CCode's nine FORESEE crafts (`po/CCODE_20261213_seeing_ahead.md`) and the two left out: should Attended End (Marrow) be allowed to be wrong; does Storykeeper read forward.

---

## 4. Housekeeping done in this pass

- Findings renumbered so each number means one thing; the rule for taking a number is at the top of the log.
- PRs #1, #2 and #3 closed. CCode confirmed their changes are on main (2.29.0–2.30.2).
- The hourly test run's instructions (scheduled task "Singularity playtest") were updated at 15:49. It now reads this file first, tests the ⬜ and ❌ rows it can, keeps this list current, and takes numbers from the log's "Next free" line. The 15:48 run had already started under the old instructions, so the new ones begin at 16:48.
- Vell's craft swap is recorded three times: twice in the Repair log, once in the author edit, and in the playtest log.

---

## 5. Test plan, in order

1. **Put Vell and Halvard in one town** and play a beat on each side. This covers the 2.30.2 asks, the meet-up buttons, "near", and F82 (no invented stand-in).
2. **A fresh character with an open own story,** made with "describe yourself". This covers P2, then the 2.30.0 catch-up card and the pace rules on a real arc. Cheapest on Haiku, per P26.
3. **The road card:** plan a journey, then play ordinary beats that mention roads. Does it raise by mistake? Does the GM still narrate a departure?
4. **Vell's Numenwork at the Kept Hunger, and Honest Price in a bargain:** do the new crafts get offered, named and charged right?
5. **F34:** watch the console on the next crit with art on.
6. ~~**Regression on PR #4** once it reaches main~~ ✅ Session 11: all six fixes seen on main.
