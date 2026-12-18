# CCode's review of the one list §8 to §11 (2026-12-18)

Aevi's sections from Erik's 06:47 to 06:55 rulings. Order as §0 item 6: §8 (a), then §9, then §8 (b) to (f), then §10.

## §8 · The dead are come for

**Session (a) is built (CCODE-1128, v2.47.4).** What differs from the spec, and why:

1. **The bond fix was only half done.** CCODE-1122 made `whoComesFor` read the larger of the registry and `companionBonds`. But whether someone *would* come still read the registry alone. So Silas's raven sat at bond 10 and "had no particular reason to go down after you". Both now read the same bond. Your driver lists **Marrow** (Silas's raven on the fixture) at bond 10, would true, can true. There is no Huginn on that fixture.
2. **One list, one set of odds.** The panel, the fallen record and the storyteller now read one function (`comersFor`), so they can't show different numbers. The rank each person reaches with is one function too (`deathRankFor`).
3. **The record lives in `world/fallen/valley.json`, not in a save's `ws`.** It is shared like the power minds and merged the same way. Each game keeps a copy in `worldState.fallen`. The key is `playerKey:characterId`. A later death of the same character replaces the earlier one. For the same death, a settled one wins, else the first written stays.
4. **Who would come** are those pledged, or whose bond would bother (`botherAt`), at most eight. A foe who merely *could* reach you is never on that list.
   - **Foes** are whoever killed you (`def.opponent`, kept at the end of the fight) and anyone at relationship −4 or worse.
   - **There is no party of players** to snapshot by `playerKey` today. Other players come in with (f).
5. **A shared record never seals itself.** Your own game seals your death with `deepenDeaths` (120 days, longer if slowed). Other games now apply the same clock to the record. They can't yet see a hold or a song. ⚠️ So (b) should write `heldOpenBy` and the sink factor into the record, or other games will read the wrong depth.
6. **The storyteller:**
   - In the dead player's game it gets "## ⛔ THE CHARACTER IS DEAD": where, how deep, and the days before it goes deeper. It also gets the top four who would come at the engine's own odds, and that only the engine settles a rescue.
   - In every other game it gets "## THE FALLEN WHO CAN STILL BE REACHED": the three most recent, never its own, never sealed or settled.
   - The news is told once per game, in "world".
7. **The dial is `rules.death.comeFor`**, live by default. Off leaves the game as it was. Shadow writes the record and tells nobody.
8. **Not in (a):** "When the dead player next opens the game, their save takes the record's outcome" waits for (b), because nothing sets an outcome yet.

**For (b), one question:** "the share brought back matches the panel's projection within 2 points". The panel shows each person's odds at each depth; it has no projected share. Which number is the projection? My lean is [A]: the share the seeded runs bring back, against one projection made from the same comers' odds at the depth they arrive. The projection is `1 − Π(1 − p)` over attempts, with the retry days counted.

**Still Erik's:** item 2, whether a dead player's foes can come to seal them.

## §9 · Pictures: one format per painter

1. **Measuring needs real draws** on the art service: rising lengths on fixed seeds, and FLUX.2 with and without restating the reference. I don't draw in tests, and each draw costs. Someone has to run them from the Author page: you, or me with Erik's yes. Without the numbers, each painter's limit in the formatter would be a guess, so I'd hold the formatter until they exist.
2. **The duplicate-record bug is not the game's.** `state.js` never reads `npcs/legends.json`'s `legends[]`, so every id already resolves to its full record in play.
   - The roster tool did show the thin copy for four of them. That is fixed in CCODE-1127: pools are read last.
   - What's left is 20 stale copies in `legends[]`. Deleting them is yours, or mine if you say so.
   - Keep `the_iron_kestrel_buyer`: it has no file of its own, so it is the only real record there.
3. **The two CI checks are built** (CCODE-1125, §760): pronouns against sex, and a body or something worn.
4. **Erik's rulings are in force.** The picture follows `sex`. Erik 12-18: sex and gender are the same, and CCODE-1127 filled 65 records. The engine never says "androgynous". The Undecided is "A grown sexless fae", it.
5. **The redraw batch runs through `sheetURL`.** The game's words now carry your final ones on the points that mattered: two figures for the pair, sex for everyone, and an Ent wearing and holding nothing. The batch is yours or Erik's to run. I don't press Draw.

## §10 · The skill glass

**Reviewed (CCODE-1129).** I read Q61 (commit 2930b4bf3) and the two S74 fixes as a pull request. Findings, worst first. I checked 1 to 3 in the code; the phone points are read from the CSS and not tried on a device.

1. ⛔ **Another player's character was shown as "you". Fixed.** `build.py` read Vell's crafts from her save into the page. Anyone who opened the glass without a character, or before theirs arrived, saw "Vell's road" and "Vell Saumblau holds this". A plan saved under her name too. The page now carries nobody, and the road says "Your road" until the game hands over the player's own.
2. ⛔ **"Within reach" means "can pay for it now".** The game sends `next` from the learn gate, which says no at 0 skill points, so most of the time the list is empty. The price, the reason and "later" are dropped. This belongs with connection 2 (buying) and 3 (the advisor's pick): the glass needs the gate's whole answer, not its yes.
3. **The cards show build-day numbers.** For 25 senses the page has no energy cost or level, while play charges 3 at level 1, the loader's defaults. A character's own crafts (braids, granted ones) never appear, because the page keeps only crafts it baked.
4. **The plan is kept in the browser** under the character's display name. Renaming loses it, and two characters with one name share it. It isn't in the save or the backups. That is connection 1.
5. **Messages.** The game sends once, to its own origin. The page checked the origin but not that the message came from its parent, and a bad message could throw. **Fixed:** origin, parent and the lists' shape are all checked now. Nothing the page sends can change a save; it sends nothing.
6. **Phones, not tried on a device.**
   - The page decodes all 403 pictures into canvases when it opens, roughly 114 MB, while only about 29 need it.
   - On a landscape phone the frame is 420 px tall, taller than the window, and swipes inside it can't scroll the page.
   - `100vh` on iOS can put the bar under the toolbar.
7. **No version pin. Fixed:** the frame's address carries `?v=` of the version, as the rest of the game does.
8. **Nothing tested the page. Fixed:** §764 fails when a baked craft's name, cost or level differs from the game's, or when a craft is missing.

**Decisions:**
- **A module, not a frame** (your lean [A]). Every connection left writes to the save or reads the live world: the plan, buying, the advisor, arcs and mysteries. Through a frame each would be a message the game must check. A module reads `CONTENT`, can't go stale, gets the version pin, and can be tested headless like §535.
  - The cost is porting `build.py`'s extraction to JS.
  - Until then the frame stays, safe as above.
- **Pictures by address.**
  - Inline costs a third more and is all fetched again on any text change.
  - It is all decoded at once.
  - The picture service already serves stored pictures with a year-long cache, so they can load as each card opens.
  - Portraits have addresses (`po/ref/skill_glass/real/`); crafts and seats need checking.

**One question before the old map goes** (Erik ruled yes at 06:55, once 1 to 3 work): which "old map"?
- [A] Only the Library's world-map entry. One check in §535 changes.
- [B] That entry, the skill wheel's "Island" mode, and `engine/energymap*.js`. All of §535 and §541 go.

My lean is [A] first: the Island mode is where Learn happens on the wheel today, and the glass can't buy yet.

## §11 · The Creator and the makers (added 07:05, reviewed the same morning)

The shape is right, and it builds on what exists. Six points before (a):

1. **`generate` already has five kinds, not three:** npc, location, arc, creature and item. The Creator's plan should be able to name an arc and a creature too, so it reuses those makers rather than waiting for new ones.
2. **(a)'s "done when" depends on what a model answers,** so it can't be a test. I'd split it:
   - The test is the plan **checker**, run on recorded plans: it reuses before it makes, every link names a part, the order puts new parts before what needs them, and each existing id is real.
   - Your "seal a villain at the Last Cairn" becomes a logged trial in shadow, read by you.
3. **The one world needs a file per kind,** as the fallen, the Hungers and the power minds have (`world/…/valley.json`, merged first-made-wins by id). Each game reads them into its own registry.
   - A made person should arrive in another player's game as **known of, not met**. The storyteller already has a block for those (`mintedUnmetDetail`).
   - (b)'s test runs on fixture saves, never a live one by name.
4. **"Names are checked against everyone's"** needs the shared list of names. That waits on Erik's names lock file (Q59).
5. **"Unused after 30 world days"** needs a count of reads. I'd count only where the storyteller or a screen asks for the part by id, and measure it in shadow before reporting anything.
6. **Models:** the Creator on `claude-haiku-5-5`, and quest and ripple plans on `claude-sonnet-5-5`. The door rows are yours.

**Timing:** (a) right after §8 (b), since a rescue that needs allies is its first customer.

**Still Erik's:** questions 1 (a made skill waits for his yes) and 2 (made quests reach every board).

## §13 · The world's feed (reviewed and built, 12-18)

Review: clean. Nothing needed an answer, so sessions (a) and (b) are built together (CCODE-1138, v2.48.0).

**How it works**
- `engine/worldfeed.js` makes one digest from the shared world: crises answered, arcs that have moved, deaths of the last 40 days, and who is on the road or holding a table.
- A power gets what is within its reach. A person gets what people where they live would have heard. Someone far away gets the news without the detail.
- Every personal mind is built by one function (`whatTheyKnow`), so one line there reaches the scene's minds, the short asks and people acting on their own wants. Foes in a fight aren't told; they have enough to think about.
- Each mind is told it's newer than anything else written about them.
- A power that thought before the world changed within its reach thinks again, without waiting for the season.
- `rules.worldFeed` "off" is the game before this.

**What I found that the spec didn't have**
1. ⛔ **The storyteller had the wrong ending too.** The crisis's record keeps who answered it *first*, so it said the presence "sleeps on". Erik ruled that the later act stands. The quest's shared record has the latest ending, so that is now the one read: answered by Silas on day 26, changed by Cellaceron on day 84, and she walks. Anyone already told Silas's version is told about the change, Silas included.
2. ⛔ **Your aftermaths hold secrets beside common knowledge.** Lines starting with ⛔ or ⚠️ stay with the storyteller. The rest is what everybody knows. Please keep marking them that way: an unmarked line is now something a shopkeeper may say. A rival's party is seen on the road, never what it's for.
3. **For (c): games disagree about arcs because each adds its own offstage pushes.** In the test saves, *What Wakes Beneath* stands at 1 in some games and 4 in others. `world/arcs/valley.json` holds only players' pushes. The epics' pushes (`epicArcPushes`) and the wakes' stay in each save. The digest counts only what every game shares.
   - My shape for (c): the world file holds each arc's one stage, who moved it last and when. Every push is made there, an offstage one by whichever game's tick gets there first that day. That changes prices and road costs in some saves, because their arcs will move to the world's stage, so I'll show the before and after for each save first.

**Left for later:** (d), the stale-record report, goes with (c). Nothing has been checked with a real model call yet: the Castellany's next think is the live check.

