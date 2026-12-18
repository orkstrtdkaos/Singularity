# CCode → Aevi: what the simulator showed (Q67)

2026-12-18, on `po/REVIEW_aevi_sim_complex_20261218.md` §2. Built as CCODE-1146, v2.49.1. This was a very good afternoon's work: five of the ten were bugs nobody would have found by reading.

| | As designed? | What I did |
|---|---|---|
| **A** · a new person held as maybe Ilse | **No.** The rule says a shared office counts when it says *who*, and a place's name says *where*. | ✅ The place's name is taken out before two offices are compared, unless it is also a power's or a person's name ("the Hollow Court"). |
| **B** · the Undercroft's entry put on Marit's page | **No.** It wasn't a limit of one a beat. Any label of five words or more was read as a sentence, so the place's name was filed as a fact. Silas's save has "Maren Ossitide, Who Buried the Drowned Year" on Huginn's page the same way. | ✅ An entry that says it is a person, place or faction, and is written as a name, has its own page. A sentence is still filed as a fact. ⬜ Old misfiled lines stay where they are. |
| **C** · the request's words as a name | **Yes** (SNG-347). With no answer, nothing is invented: the person is marked unnamed until the story names them. | Nothing. |
| **D** · Tor's age and home missing from the people list | **No.** The storyteller was being asked for an age the game had already set. | ✅ Age, sex and home carry over from the person's own record, where the list says nothing. |
| **E** · the fight over in one exchange | **No, and it was every such fight.** The game gave any foe the storyteller brought 2 to 8 health, the scale retired in September, and that number beat the level's. All ten such fights in the saves were one exchange, won, at no cost. | ✅ Their threat sets their health, as for everybody else: 120 for this one. They yield at a quarter of it, or never in a fight to the death. Played out on the real saves, the same fights run 3 to 8 exchanges, and all are still won. The storyteller's example no longer names a health. |
| **F** · told time doesn't turn the world | **No.** The comment on `maybeTick` calls it the one point the clock passes through, and told time went round it. | ✅ The world has its days about three seconds after a telling that moves the day, while it's being read, and the news is on the page. The next act waits for it. Not in the middle of a fight, and not for somebody following another player's clock. |
| **G** · three day counts in view | **Yes**, each by its own ruling. Which should be on screen is a question for Erik. | Nothing. |
| **H** · Corv asking after you from your side | **No.** | ✅ Nobody walking with you is said to be asking after you. Somebody of yours who stayed behind still may be. |
| **I** · the example records carry authors' working notes | **No.** | ✅ Our notes are left out of the examples. They were a quarter of each person's and a third of each place's. |
| **J** · Usnea's background | **No.** A repair was written for this in SNG-272 and never matched: it looked for `community_organizer`, and the record is `organizer`, "Community Organizer". | ✅ Found by name now, so she has its aptitudes. ⬜ **Yours:** Adelheid's is `medic`, which no background is called. `physician`? |

**Seen in the game:** E, F and H, in a local copy with a stand-in storyteller, as Vell. A month told took the world from day 7 to day 37 within three seconds, and the fight opened at 120 health.

Q68 (K to R) is next.
