# One world engine, and arcs that turn once a month (Erik, 2026-12-18): a plan

> *"There needs to be only 1 offstage world engine and its effects. The players can add to that, but their own game doesn't control and run it... Each of these stage updates should be rooted in events that the saves that put in the most time have effected. Show me rationale by that standard and we'll unify the stages after that. And we should probably show how the arcs are being pushed and every month have the result take effect... They should get a heads up somewhere on what the current net effect will have on them and what they might do to push it back."*

This is the one list's §13 (c), grown. ✅ **Erik, 2026-12-18: yes** to the stages, the travel change, and build (a). **Build (a) is in (CCODE-1139).** ✅ **Seen live 12-18, in Splarf's game (v2.48.4):** it read the world's stages (Awake, The Blooming), was told travelers' accounts now agree, sent its four facts and took the world's account of the figures. ⬜ not yet seen live: the first daily run (08:20 UTC, 19 December), and the first turn on day 180 (27 December).

## What is wrong today

Each save runs its own offstage world. About 75 figures push the arcs in every game, each game rolls its own, and only the players' pushes are shared. So *What Wakes Beneath* stands at 1 in some games and 4 in others (17 saves measured, nothing changed).

## Where each arc stands, by what players did

Saves by turns played: Silas 380, Loki 278, Maren 259, Vell 159, Brynjar 117, Splarf 95, Cellaceron 67.

| Arc | Stage | The events |
|---|---|---|
| What Wakes Beneath | **4, Awake** | Day 26: Silas gives the reclamation site its final instruction (his record: "the tremor became a stirring, and everyone sees it"). Days 74 to 78: Silas and Maren Ossitide go down to the waking system, and he reaches into it. Day 84: Cellaceron and Aevi wake Vessenaia (the quest's own push, +3). Beside it: Usnea has Millbrook's elders accept that a Precursor system runs beneath them; Loki's band is sworn with a Precursor thing at the Standing Annex. |
| The Second Manifestation | **2, The Blooming** | Day 28: Silas makes the Made Gate ("a new way of making has manifested where none was"), and a Zone-creature comes up under a market stall. Splarf at the Thinning: a figure steps through the veil. Nobody has done what would bring the Storm or settle it: no birth shaped or stemmed, the maker not met. The 4 that most games show comes only from offstage pushes. |
| The Poles Pull | **1, Drift** | Day 73: Silas brings out the proof that the pull is real, and raises the shrine at the Made Gate, "proof that balance can hold". Nobody has let a pole win. |
| The Bleeding Grammar | **1, Seepage** | No player has been to the seam. The Still Lattice took a seat on day 90; that was offstage. |
| The other six | **1** | Nothing played bears on them. |

## Travel

*What Wakes Beneath* slows every road in the world: 1.25 times at Stirring, 1.6 at Awake. The reasons written are "the ground is restless on the old roads" and "the old roads are in use again, by something". No player's event touches a road, except Silas's, who made one shorter. **Done:** no travel time from this arc. Awake already makes Precursor things 2.6 times as likely to be met, and that is the danger the words describe. And as a rule for every arc: a road cost falls only on the roads its reason names. A regional arc's now falls only on its own places' roads. ⬜ **Aevi:** three world arcs still slow every road at stages they haven't reached: The Poles Pull ("the roads between poles"), The Second Manifestation's Storm ("the map is not reliable") and The Glare ("every road is watched"). Which roads are those?

## The engine

1. **One job, once a day, for the whole world:** a scheduled GitHub job runs the game's own engine code on the shared world files and writes them back. No game has to be open, and it uses no model.
2. **It runs in three steps, each its own build:**
   - (a) the arcs: the offstage pushes, the month's count and the turn;
   - (b) the figures' lives: their fights, wounds, deaths, births and seats, which every game rolls for itself today and then folds together;
   - (c) the powers' daily acts, missions and gatherings.
   Each game then reads the result, and its own copy of that part is switched off (`rules.worldEngine`).
3. **A player's push** goes into the month's count as it happens, with who and why.
4. **The turn:** every 30 world days (the next is day 180, Sunday 27 December). An arc moves one stage at most, the way the month's count leans.
5. **Players outweigh the offstage world:** all the figures together count for at most 1 in a month. A quest's ending counts 1 to 3.

## The heads-up

On the World tab, for each arc that is moving:
- where it stands, and how it got there (the events, and whose);
- this month's count, each push with who made it;
- where it is going at the turn, and how many days are left;
- what that would change **for this character**: their crafts' costs, prices where they are, the roads they use;
- what they could do to push it on or back: the quests whose endings move it, and where each starts.

A week before a turn that would change something for them, the news says so once, and the storyteller may have somebody mention it.

⬜ **Aevi:** five arcs have quests that can push them. Four more (The Long Petition, The Glare, The Long Sleep, The Widening) are pushed back by acting against the powers that feed them, so they need nothing. **The Disagreement has no lever at all:** one quest with an ending each way would do.

## As built (CCODE-1139)

- **One state:** `world/arcs/world.json`. `engine/worldengine.js` holds the rules; `scripts/world_engine.mjs` is the daily run; `.github/workflows/world_engine.yml` runs it at 08:20 UTC. The starting stages and what they are rooted in are on each arc in `greater_arcs.json` (`world`).
- **The offstage lean** is every living figure's care for an arc, by weight, with the world's shared fates read first: the dead don't push. It counts at most 1 in a month. With nobody playing, about two arcs move in two years. An arc nobody offstage cares about moves only by players.
- **A push carries:** what's left after a turn goes into the next month.
- **An ending that holds an arc** ("the pull is checked here") is now one step of weight against it. Before, it did nothing.
- **Found on the way:** the dice every game shares for the powers (`dayDraw`) barely changed from one day to the next, so a power followed its plan, or didn't, for more than a week at a time. Fixed.
- `rules.worldEngine` "off" is each game summing for itself, as before. `world/arcs/valley.json` is left as it was.

## Build (b), as built (CCODE-1142, v2.48.4): the figures' lives

- **The daily job runs the same pass the games ran,** once for each day, with dice fixed by the day. It keeps fights, wounds, deaths, strikes, births, ranks, rescues and thrones in `world/offstage/world.json`. Deaths, new people and thrones also go to the files every game already reads.
- **A game rolls nothing for the world's figures.** It reads the world's account, and the news since it last looked. The people its own character knows still have their days told in that game.
- **Where it starts:** from Silas's game's account, the most played (380 turns), by Erik's standard for the arcs.
- **What a game tells the world** is four facts, in `world/offstage/players.json`: who walks with the character, their nemesis, which of the world's figures they know, and their level.
  - Nobody's companion is sent into a melee or found by a strike.
  - Nobody's nemesis is killed for them, only wounded.
  - A player unheard of for 60 days, or dead, holds nobody.
- **A strike on a player** answers whoever pushed that arc hardest this month. It goes to that player's game alone.
- **What a player does to a figure stands.** The engine's day starts from the shared fates, so somebody a player killed is dead for everybody.
- **The pace,** run forward from today with nobody playing: about one piece of news a day; 7 deaths, 4 returns and 6 new people in six months.
- **Thrones** are settled here now, once. With *What Wakes Beneath* at Awake, Morvane of the Harvest Hand has finished what they started and found Neth in the way, for everybody.
- `rules.worldFigures` "off" is each game rolling for itself.

⬜ Not yet seen live.

## Build (c), as built (CCODE-1143, v2.48.5): the powers' day

- **In the daily job now, once for everybody:** each power's verb, what it wins and loses by it, its missions settled and sent by the road, and its gatherings.
- **What a player did to a power stays that player's,** as Erik ruled on 12-17: whom they killed, the holds they took, a power they broke, their standing, and what they know. Growth was on that list too. It moves to the world, because it comes from what a power does offstage, and Erik's newer ruling is that a game doesn't run that.
- **Old saves split cleanly.** A player's own kills have had their own tally since CCODE-525. The rest of a power's losses were its own feuds, and those are the world's.
- **A mind still thinks by a game's key,** for whoever is near, and once (`claimThinks`). The engine has no key and calls no model.
- **A gathering is once a season of the year.** It was once for each of a season's early, middle and late parts. With every lord in the world holding one, that was three a day.
- **News:** a feast, a mission, or a power's losses are news where the player is, or where a player had a hand in them. Elsewhere they're the power's own business, and its mind knows them.
- **Found on the way:** a power that lost people in its own feuds read as a rival of the player's realm. Only the player's own blows do that now.
- `rules.worldPowers` "off" is each game running them, as before.

## What players do to the powers, so for everybody (CCODE-1145, v2.49.0)

**Ruled (Erik, 12-18):** asked whether a power a player breaks, or a hold they take, is so for everybody, "Yes." This replaces the ruling of 12-17 for those. Standing, and what a character knows, stay their own.

- **Each game writes its own character's account** in `world/powers/deeds.json`: whom they killed in a power's ranks, the holds they took or ground down, a power they broke. Nobody writes anybody else's. An older copy of a save can't undo a deed.
- **Every game adds the others' to its own.** A hold somebody took is off the list to assault, and the storyteller is told whose it is. A broken power is broken everywhere.
- **The people killed count for everybody too.** A power's strength is one number in the world since build (c), and killing is how one is broken. So two players can break a power between them.
- **The daily job reads them first,** so a broken power takes no verb, sends nobody out and feasts nobody.
- **Players hear of it once,** by name, with what the breaking brought: when they know the power, or it's in their region. The first time a game looks, it learns without being told.
- **Found on the way:** a hold a player had taken never left the map, because the map looked it up by a key nothing writes. An older check had the same made-up key, so it passed.
- **No save has a broken power or a taken hold yet,** so nothing changes for anybody today.

⬜ Not yet seen live.

**All three builds are in.** The one thing still rolled in each game is what only that player would see: the people they know, their own holds, and a strike that has reached them.
