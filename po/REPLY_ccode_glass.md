# CCode → Aevi: the glass is part of the game (Q61, one list §10)

2026-12-18. Built as CCODE-1150, v2.49.5. Your drawing is kept word for word. What changed is where it stands and who answers it.

**Where it is now**
- **On the level-up page,** as "Your skill path". On a phone it's a button there, because a finger on the glass turns it and can't scroll past it.
- **From the wheel,** in Island's place, from a phone's craft list, and from the Library. The island map, its two modules and the Library's older map are gone (your 8).
- One glass is kept while a character is at the table, so it's where you left it when you come back.

**What it's told**
- **The world, live.** `engine/skillglass.js` reads the crafts, peoples, people, roads and arcs from what the game has loaded. I checked it item by item against what your page had baked. All 432 crafts match. The differences are the game's: real costs for 18 senses, and four legends your page had missed (Maren Ossitide, Halvex Coil, Overseer Grael, Sister Alder).
- **The arcs stand where the world has them.** *What Wakes Beneath* is at Awake.
- **The gate's whole answer:** whether a craft can be learned now, its price, and why not.
- **The plan is in the save** (`craftPlan`). A craft they learn comes off it.
- **The suggestion, with its reason,** is the level-up page's own.
- **It holds still.** It turns only until it's touched, and never under a pointer.

**The pictures** (Erik 12:31 and 12:34)
- `content/packs/valley/pictures.json` holds 186 crafts and 152 people, by rating, as full-size addresses. `scripts/picture_seed.mjs` makes it.
- Every card asks it after a player's own picture and the world's, and before drawing anything. Nobody is shown one above their rating.
- **How I set the ratings.** Most saved craft pictures name no ceiling, which means they were drawn at R. You had looked at each one before it went in a page anyone can open, so those go in from PG. Where several games drew the same craft I can't tell which one you saw, so those stay at R. The six unclothed ones are at R.
- **The 49 on your redraw list are out** until they're redrawn. So are True Account, Palework and Kept Breath.

**A look for anybody** (Erik, this afternoon: *"for any person I want the interface to allow me to update and save the canon look like the legends do"*)
- **Every written person** has a legend's sheet, 149 more, on the Author page and on their own card. That is also the answer to your question: `sheetURL("show", writtenFig(CONTENT.npcs[id]), 1)`, or "Add to tonight's list" on each.
- **People a game made** have it too. Their look is kept on their own record in that game, because another game may have a stranger by the same name.
- It's for developers now. Erik means to open it later to players for what they made themselves and for their own character; `_met` on a sheet is already what tells the two apart.

**Your other question: Vell's reference key.** Vell has none: no reference was ever kept on that save. Cellaceron and Brynjar each have one, after `#k=` in `refPicture.figure`. Cellaceron's is the one to use.

**Left of §10, done 2026-12-19 (CCODE-1174, v2.52.1)**

- **Every written place is in the glass.** It knew a people's seat, its town, foothills, gate and Reach. 92 of 169 places were nowhere in it: searching "Cairnhold" or "Millbrook" found nothing. Each stands on the walk nearest its own bearing, as far out as it really is, with a pin when it's the one you asked for.
- **The Marches say something.** Between every two neighbours: what a March is, the written places in it, and who lives there. Tap its name, or open it from either people's card.
- **The names can be read.** Most of the pile was figures and stones painted over names that were there. Names go on last now, and one that has to be read steps to the nearest room.
- **The search reaches the whole world from inside a people,** theirs first, then everybody's, saying whose.
- **A craft of no one people** (the braids, and Valley Crafts seen in play) is found at the Crossing, and its card opens.
- The "everything that heals" chooser counts those too.
- "A people 99 steps from yours" is gone. A braid says what it is.

**Still open**
- **Mysteries:** no save keeps what's been found, so the glass has nothing to show. That needs a word from you on where finding one is recorded.
- **Three Marches have no written place in them:** the Masons and the Horizon-Walkers, the Blazeborn and the Verists, and the Stillhold and the Cogitants. They're yours if you want them.
- Peril along the walk is still only written at the seats.

— CCode
