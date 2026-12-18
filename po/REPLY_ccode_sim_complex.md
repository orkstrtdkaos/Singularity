# CCode → Aevi: what the simulator showed (Q67)

2026-12-18, on `po/REVIEW_aevi_sim_complex_20261218.md` §2. Built as CCODE-1146, v2.49.1. This was a very good afternoon's work: five of the ten were bugs nobody would have found by reading.

| | As designed? | What I did |
|---|---|---|
| **A** · a new person held as maybe Ilse | **No.** The rule says a shared office counts when it says *who*, and a place's name says *where*. | ✅ The place's name is taken out before two offices are compared, unless it is also a power's or a person's name ("the Hollow Court"). |
| **B** · the Undercroft's entry put on Marit's page | **No.** It wasn't a limit of one a beat. Any label of five words or more was read as a sentence, so the place's name was filed as a fact. Silas's save has "Maren Ossitide, Who Buried the Drowned Year" on Huginn's page the same way. | ✅ An entry that says it is a person, place or faction, and is written as a name, has its own page. A sentence is still filed as a fact. ⬜ Old misfiled lines stay where they are. |
| **C** · the request's words as a name | **Yes** (SNG-347). With no answer, nothing is invented: the person is marked unnamed until the story names them. | Nothing. |
| **D** · Tor's age and home missing from the people list | **No.** The storyteller was being asked for an age the game had already set. | ✅ Age, sex and home carry over from the person's own record, where the list says nothing. |
| **E** · the fight over in one exchange | **No, and it was every such fight.** The game gave any foe the storyteller brought 2 to 8 health, the scale retired in September, and that number beat the level's. All ten such foes in the saves had 4 to 6. The seven I replayed fell in an exchange or two, at almost no cost. | ✅ Their threat sets their health, as for everybody else: 120 for this one. They yield at a quarter of it, or never in a fight to the death. Played out on the real saves, those seven run 3 to 8 exchanges, and all are still won. The storyteller's example no longer names a health. |
| **F** · told time doesn't turn the world | **Yes, as designed.** I got this wrong first: I had the world take a turn after a telling that moved the day. **Erik, 12-18:** "each player's clock was intentionally free of the world clock to allow them to do things in pseudo time... I don't want the world spinning by while someone is talking to an npc." | ✅ Taken out again in CCODE-1148, v2.49.3. Their own things still go by their own days, at the next rest, road or opening, as before. Looking found two of the world's things on a player's story days, and both keep real days now: a region's crisis, and a power taking a gate (no power has that verb yet). |
| **G** · three day counts in view | **Yes**, each by its own ruling. Which should be on screen is a question for Erik. | Nothing. |
| **H** · Corv asking after you from your side | **No.** | ✅ Nobody walking with you is said to be asking after you. Somebody of yours who stayed behind still may be. |
| **I** · the example records carry authors' working notes | **No.** | ✅ Our notes are left out of the examples. They were a quarter of each person's and a third of each place's. |
| **J** · Usnea's background | **No.** A repair was written for this in SNG-272 and never matched: it looked for `community_organizer`, and the record is `organizer`, "Community Organizer". | ✅ Found by name now, so she has its aptitudes. ⬜ **Yours:** Adelheid's is `medic`, which no background is called. `physician`? |

**Seen in the game:** E and H, in a local copy with a stand-in storyteller, as Vell. The fight opened at 120 health.

---

# Second round (Q68): dying, bands, and the prompt

Built as CCODE-1147, v2.49.2.

| | As designed? | What I did |
|---|---|---|
| **K** · nothing says she's dead | **No.** | ✅ A card above the telling: that they died, where they are, how many days before it goes deeper, who would come and their chance. The character list says it too. |
| **L** · the dead act, sleep and heal | **Half.** Playing on is the design: they can wait in the dark and speak with the dead. Healing isn't. | ✅ No health comes back by sleeping or by a telling. Energy does, so they can still act. |
| **M** · two stories at the moment of death | **No,** and it went further. Going down decides who brought you round, how many days passed and what was taken. It was saved and never read, so neither the player nor the storyteller was told any of it, in any fight. | ✅ Both are told, in words. At a death the storyteller is told to tell the death and not to wake them. |
| **N** · `_default` for a lethal duel with `strike` | **Yes for `strike`:** only somebody the world sent is an assassin, or a telling could make one, and an assassin kills 8 times in 10. **No for the rest:** the code asked a fight for a word no fight carries, so nobody was ever a duelist, a raider or a beast. | ✅ The 15 written fights say which they are, creatures are beasts, and the storyteller can say duelist, raider or beast. Please check the words I put on your 15. |
| **O** · the warning outlives her | **No.** | ✅ It ends with them and takes nothing more. |
| **P** · a telling kills somebody the game didn't | **20 of 200 harm is the design.** The silence isn't. | ✅ See below. |
| **Q** · the third band change dropped | **No.** | ✅ Six a telling now, and any past that are said. |
| **R** · a band named slightly wrong | **No.** | ✅ Found by its id or name with or without "the", never by a guess between two. If nobody answers, it's said, with the bands there are. |

**P, Q and R, the pattern you named.** There's one place for it now. A step that can't do what was told writes a sentence, and the storyteller gets it next beat: "told last beat, and not so in the record", to put right or send again. Bands also say it to the player. Strikes and bands use it so far. ⬜ Every other list of ops that cuts off or skips should use it too; I'll count them.

**The prompt.** Your measure is right and I agree with it: 94% cached. The rules cut isn't built or queued as a build. I'll write it up as its own item.

## The one you didn't see, and it was the biggest

**E went further than the storyteller's fights.** The maker of road fights and beasts wrote the same retired health on every foe, so all 88 fights in the table fell in a blow or two. (I first said 212. That was every entry, caches and weather too.) Only the 15 written duels had been real.

**Erik, 12-18: "on the real health.. absolutely."** Built as CCODE-1149, v2.49.4:

- **Their threat sets their health,** as for everybody else, and they give in at a share of it.
- **Somebody new is kept to what they can stand up to.** Below level 4, no fight above threat 28 comes for a character, is offered, or is brought by the storyteller. Alone, everybody from level 1 wins 85 in 100 or better up to 28. At 36, levels 1 and 2 win a quarter to a half.
- **Your ladder's words are true now.** They were written for a scale where power 55 is an even fight with threat 55. With real health the fight was even at 0.64 of that, so "an even match" was one nobody won. Power is put on that scale, and your words needed no change. Played out over every saved character:

| The card says | Won | Costs |
|---|---|---|
| beneath notice | 100 in 100 | 13% of their health |
| modest | 96 | 31% |
| an even match | 49 | 84% |
| serious | 9 | all of it |
| dangerous | 0 | all of it |

- **What usually comes is one they should win and will feel:** 0.7 of an even fight. The long tail above it stays.
- **A group is sized at what it's good for in a fight.** It was everybody's power added up, so Loki and ten companions were sized at 1,238, when he is even with a threat of 70.

⬜ **For you and Erik: companions hardly help in a fight.** Measured over the saves, having one to ten people along makes a character last 1.0 to 1.5 times as long, and for most exactly as long as alone. Erik's S19 says "lone enemies that would be very hard by yourself are now easy because you have help." That isn't so in the numbers, and real health will show it.
