# DESIGN INTENT · One way to see and explore the crafts (draft 1, for Erik) [A]

**Aevi (Fable session), 2026-12-17.** Erik, 10:04: *"a big upgrade i'm trying to figure out for how to see and explore skills. I like aspects of the globe layout, but i also love the energy movement and colors of the energy plot version and there's another version with island plate concepts and zoom ins... i like that too, so I want to pull it all together... I want the final result to be beautiful and magical and fun and expressive of the world and its peoples. let's get a good set of design intent done then try another concept prototype."*

**Status:** a draft to argue with. Nothing is built from it and it is not a spec. When Erik has shaped it, I build a concept prototype from it (`po/ref/`), and only what he likes in that goes to a spec and CCode.

**What I looked at** (all three opened and photographed today, 2.43.0): `po/ref/skill_globe_prototype.html`, `po/ref/energy_map_prototype.html`, `po/ref/crossing_skill_map_prototype.html`, and §27 of the agent architecture spec, of which steps 1 to 3 are in the game as the ⛰ Island view.

---

## 1 · What each of the three gets right, and where it stops

| | What it gets right | Where it stops |
|---|---|---|
| **The globe** | It is one thing you hold and turn. The whole catalogue is there at once. Opposites really are on opposite sides. Tiers read as rings. | A craft is a dot, and a people is a colour. Nothing on it says who the Rootkin are. You can't tell the near side from the far side. |
| **The energy map** | Every people's energy looks like itself: trees, pillars, halos, a clock, things coming apart. Up and down mean something (light rises, the dark is under the rock). It moves, and the movement is the point. | It's one crowded diorama. The front hides the back, the underside hides altogether, and there's nowhere to go: you look at it, you don't travel in it. |
| **The Crossing map** | It's the actual world. The Crossing in the middle, twelve roads, each people's seat on its own bearing. Learning is a walk: the first crafts at the city gate, the purest at the seat. You zoom into a people's plate, then into one craft being used by somebody. | It's flat, and the plates are stand-in shapes. It explains well and enchants little. |

**They are the same place seen three ways.** The energy map is already a disc with a sky over it and a bowl under it. The Crossing map is that disc seen from above, drawn as the world. Close the sky and the bowl into one round thing and you have the globe. So this doesn't need a fourth idea. It needs the three joined.

## 2 · The one idea: the world in a glass

**A glass orb you can hold and turn, with the island floating across its middle.**

- **The island is the Crossing map.** The city at the centre, the roads running out, each people's land a plate of its own on its bearing, its seat at the rim.
- **Above the island is the sky half of the glass.** The peoples whose energy rises (the Verists, the Blazeborn, the Seraphic Orders, the Numinous, and the three of the mind floating between) climb into it, higher by tier.
- **Below it is the under half.** The Umbrals, the Veilwrights, the Abyssal Choir, the Ashwardens and the Threnodists go down into it, deeper by tier.
- **So opposites are the two ends of a line through the Crossing.** The Verists' highest craft is at the top of the glass on one side; the Veilwrights' deepest is at the bottom on the other. That's the globe's best quality, kept, and now it means something.
- **Energy runs through it.** Light moves along the roads from the hearth at the Crossing out to each seat, and up or down from there. Each people's current has its own colour and its own way of moving.

Three distances, and it's always the same place, closer:

1. **The orb.** The whole world, turning in your hand. You see peoples, not crafts: twenty-four kinds of weather in one glass.
2. **A plate.** Fly into one people's land and you're standing on it: the walk from the city gate to their seat, as a scene, in their colours and their way of painting, with their energy alive in it. The crafts are places along the walk.
3. **A craft.** Somebody using it, there, on that ground.

## 3 · What it must do (the intent, in order of weight)

1. **Place carries meaning, so the map teaches.** Bearing is the people. Distance from the Crossing is how far into their way you've gone. Height or depth is what kind of energy it is. Opposite is opposed. A player should be able to learn the whole system from the geography without reading a rule.
2. **Every people is recognised before it's read.** By its colour, its motion, its shapes, its creatures and its manner of painting (§28.2: peoples paint like their masters). If the names were switched off, Erik could still point at the Unmakers.
3. **The energy is alive and the motion says something.** Not decoration. A current flowing outward is a path of learning. A craft you hold glows steadily. One you could learn now beckons. One being used plays its effect. Stillness means something too: the Stillhold's land barely moves.
4. **It's a toy before it's a tool.** You want to turn it. Things answer when you touch them. There are small living details to find: hawks over the Verists, the Hourkeepers' clock keeping real time, an Unmaker's tower that's a little more gone each visit. Wonder first, then use.
5. **It's yours.** With a character open, your own crafts are lit as the road you've walked, and your next steps are the lanterns just ahead on it. Everything else is still there, dim and visible, because seeing what you can't have yet is half the pull.
6. **One place, three distances, no modes.** Zooming is travelling. Nothing swaps for a different screen. You can always see where you came from.
7. **It doesn't lie.** A craft's place comes from the catalogue, the same for everyone, every visit. What it says you can learn is the game's real learn gate. A beautiful thing that says something false is a bug.
8. **It's readable at every distance.** The orb shows no craft names at all. A plate shows its crafts' names. Labels never collide. The near side never hides what you're looking at.
9. **It works without pictures and gets richer with them.** Shapes and light alone must be beautiful. A craft's power picture, a plate's painted backdrop and a figure's likeness are added as they're approved.
10. **It runs on a phone**, at a steady frame rate, and with reduced motion on it's a still thing that is still lovely.

## 4 · What I'd leave out

- **The flat wheel is not replaced.** It stays as the plain, fast way to find a craft you already know the name of.
- **No simulation moves anything.** Motion is drawn on top of fixed places.
- **No fourth layout.** If something can't be shown on the orb, a plate or a craft, it probably belongs on the craft's card.

## 5 · What I don't know yet (for the prototype to answer, not for Erik to rule now)

- Whether twenty-four plates around one disc leave each enough room to be a place, or whether a plate needs to unfold when you fly into it.
- How the under half stays visible. The energy map hides it. Glass helps; turning the orb over helps more.
- Whether the plate is a side-on scene (as in the Crossing prototype, which explains tiers well) or stays in three dimensions (which keeps the travel unbroken). I'd try side-on first and make the turn into it part of the flight.
- What the hearth at the centre looks like when all twenty-four currents leave it.

## 6 · The prototype I'd build from this

One self-contained file, real catalogue, no pictures: the glass orb with the island across it and all twenty-four currents moving; turn it any way, the under half included; fly into two plates done properly (one that rises and one that goes under, so the vertical rule is tested) and the rest as honest stand-ins; one craft in use on each. Enough to tell whether the idea is right before anything is drawn well.

---

## 7 · Erik's two additions (12-17 10:17) [E]

*"i'm ok with side on... but I was thinking of a 3d side on view... so you get some depth but most of the benefit of side on. and I like the little animations in the energy map of the skills with the dark skills sucking light into the black hole, and the angelic skill with a halo and feathers dropping from them. we can use these as the skill icons to indicate which tradition they belong in."*

- **A plate is side-on in three dimensions.** The walk runs left to right from the city gate to the seat, and you can turn it a little either way and tip it, so there is near and far. §5's third question is answered.
- **A craft's icon is its people's emblem, alive.** A well of dark drawing motes of light in. A halo with feathers falling from it. Every craft of a people wears the same small living thing, so you know whose it is before you read its name. This is intent 2 and intent 3 done by one device, and it replaces the dot everywhere a craft is large enough to show it.

## 8 · Concept prototype 1: `po/ref/skill_glass_prototype.html` [A, 12-17]

Built from this draft, with the real catalogue (432 crafts, 24 peoples) and no pictures. Source in `po/ref/skill_glass/` (`template.html`, `build.py`; run `python3 po/ref/skill_glass/build.py` from the repo root).

**What's in it**
- **The orb.** The glass, the island across it with the Crossing lit at its centre, twelve roads, and each people's walk running out on its own bearing: flat for the twelve on the ground, climbing into the sky half for seven, going down into the under half for five. Each walk carries a current of that people's light, moving in its own way (the Hourkeepers' ticks, the Churnfolk's writhes, the Unmakers' thins out as it goes, the Stillhold's barely moves). Turn it any way, the underside included.
- **A plate, for all twenty-four.** Tap a people and you fly to their walk, side-on with depth. Their own slab of land comes forward and the rest of the world steps back. Crafts sit along the walk by tier, with more room where a tier has more crafts.
- **Twenty-four living emblems**, one a people, used as every craft's icon and, large, as the mark over the seat.
- **A craft in use.** Tap one: a small figure and what the craft does (strikes, shields, mends, moves, sways, reveals, reshapes, holds steady), in its people's colour with its emblem.
- **"Through the Crossing to…"** flies from a people to its opposite by way of the city, so opposition is something you travel.
- **Vell's road.** Her sixteen crafts ringed in gold and joined in the order of the walk, with what's next beckoning. The "next" rule is a stand-in, not the game's learn gate, and the card says so.
- **Find a craft**, a phone layout, and stillness when reduced motion is on.

**What it is not**
- The plates have no scenery of their own yet beyond the emblem, the slab and a sky. No creatures, no buildings, no painting manner. That's the next thing to try, on two or three peoples.
- Names crowd where a tier is full. The first tier of most peoples has seven or eight crafts.
- Tested in a headless browser at desktop and phone sizes, with real taps. Not on a real phone, and I haven't felt it in the hand.
- Its code is a sketch. If the idea is right, the game's version is a spec for CCode on top of the ⛰ Island view that's already built, not a port of this file.

**Questions the prototype now lets Erik answer by looking** (§5's, restated): is the orb the right whole; does the under half read; is a plate a place yet; do the emblems carry the peoples.

---

## 9 · Erik on prototype 1 (12-17 10:50) [E], and what prototype 2 does about it

*"I want a bit more movement in the poles... the death tradition should [not] just be down... it has a lot of interaction on the surface and perhaps a slight elevation at its foothill due to the celebrations. but it certainly has its darkness and violence which would be below ground level. The Seraphs seem like they would be all upward but they have a hidden darkness throughout that could be represented. the enginewrights dig underground as well but build up too. I want the geometric images to use a set... not all shapes the same, except maybe the lattice cities who would have different lattice structures. But all in all, i love it. Let's do the two or three plates."*

**Added to the intent (after §3):**

11. **No people is only up or only down.** Each walk has its own shape, and a people can have a side it doesn't show. Where a craft sits above or below its people's walk says something true about that craft.
12. **A people's crafts are kin, not copies.** The emblem is a family of forms: the Figurists turn different solids, the Lattice-Cities build order four different ways, the Enginewrights' gears mesh differently craft to craft.

**Prototype 2** (same file, `po/ref/skill_glass_prototype.html`):

- **Every people's walk has a shape of its own** (`PROF` in the template). The Marchers climb to a ridge, the Masons go up in terraces, the Syllogists in steps, the Verists walk level and then go straight up, the Unmakers build up and are scraped away, the Abyssal Choir trades on a slope and then drops into the pit. **These are my proposals, for Erik's eye, one people at a time.** In the game this would be a `profile` on each row of `energy_map.json`.
- **Crafts sit above or below the walk by what they are**, read from the catalogue's own functions:
  - **The Ashwardens:** the walk stays on the ground, rises a little where the wakes are held, then goes down to Greypool. Their crafts that harm (Necrotic Strike, Wither, Grey Hand, Bone Lance and the like) hang below the graves, in the vaults.
  - **The Seraphic Orders:** the stair climbs as before. Their crafts that strike, bind and command (Judged Strike, Burning Ones, Majesty and others) hang under the stair, in its shadow, each on a thread, with a darkened face.
  - **The Enginewrights:** the walk is level. What makes, mends and shields stands on towers above it; what breaks, opens and binds is at the bottom of a shaft below it. Both reach further the further out you go.
- **Sets:** six solids for the Figurists, four lattices for the Lattice-Cities, four gear-works for the Enginewrights, three kinds of stonework for the Masons.
- **Three plates made into places**, drawn at real points in the plate so they have near and far:
  - **Ashwardens:** two rows of grave markers, ward lamps, ash falling, crows, keepers with shovels; on the rise, a wake (poles strung with flags, a fire, a ring of dancers, lanterns let go into the sky); below, the vaults with something red burning low in each; Greypool at the bottom with one slow ripple.
  - **Seraphic Orders:** the mountain under the stair, three shrines, the cloud the Choir-Height stands on, the temple with its turning halo, a winged choir circling, feathers of light falling. **And the hidden side:** a cell on a chain under every shrine, and under the cloud a dark twin of the temple, hanging upside down, its windows lit red.
  - **Enginewrights:** the ground cut away to show three beds of rock; chimneys and smoke; gears on posts; lattice towers and a catwalk joining what's built; shafts with lift cages and a tunnel joining what's dug; brass automata walking the road; the Great Engine at the seat, three gears the size of towns, half in the ground.

**Still true:** it's a sketch in code, tested in a headless browser at desktop and phone sizes and not on a real phone. The other twenty-one plates have their walk, their emblems and a sky, and no scenery. Which crafts count as a people's "hidden side" is read from function words by a rough rule; a real version would want it authored or at least checked, people by people.

---

## 10 · Erik on prototype 2 (12-17 12:14) [E], and prototype 3

*"the somatics... they should have more than a beating heart that looks like a valentines day card. you could put various body parts in there perhaps. like greek statue pieces. It looks like we might not have all the skills listed here, correct? I thought there was a death mantle. i absolutely love the dark side of the seraphic order...wow. The figurists need a tesseract shape. maybe for 'my reality' - the clouds in seraphic need to blow away when the cursor is near them and come back where the cursor isn't. Can you make a couple more detailed with real game imagery?"*

**Prototype 3** (same file):

- **The Somatics' emblem is a set of statue pieces**: an armless torso, an open hand, an eye that blinks, a head on a plinth, a foot on its base, and the heart drawn as an anatomist draws it. All six carry the pulse.
- **My Reality turns a tesseract.** The other Figurist crafts keep the six solids. An emblem can now be chosen by the craft, not only by chance.
- **The Seraphic clouds part for the pointer** and close again behind it. On a phone they part under a finger and return when it lifts.
- **All 432 crafts are in it.** There is no "Death Mantle" in the catalogue. The Ashwardens' one is now called **The Lid Off** (id `dread`); its notes say Erik named it Dread Mantle on 08-23, and its sister craft Deathless still calls it that in its own description. The Abyssal Choir has a separate craft named Dread Mantle. **A finding for the catalogue, left as it is.**
- **Two more plates made into places, and the game's own pictures in four.** The pictures are ones the game already drew and kept in players' saves (`po/ref/skill_glass/real/`, with a note on where each came from). Nothing was generated for this. Each stands far behind its plate, and as a small framed picture on the walk at the place it shows; tap one to see it whole.
  - **Rootkin:** herb gardens at the gate, trees that get bigger the further you walk, stags, an Ent walking the road, roots under the ground with the thorn crafts down among them, the Heartroot at the seat. Pictures: the Quickwood margin, the Slow Orchard, the Quickwood Eaves.
  - **Umbrals:** lanterns that give less light the further down they stand, each one's light leaving it for the nearest well; hooded walkers, shade-hounds; the Underlight at the bottom, with light bending down into it. Picture: the Unlit Deep.
  - **Verists:** pictures only, no scenery yet: Plainyard and the Unblinking Stone.
  - **Ashwardens:** Cairnhold, behind the wake.

**Findings from using real pictures**
- **Only eleven of the twenty-four peoples have any place picture in anybody's save**, and mostly one each. A version of this in the game would need a picture drawn for each seat, gate and foothill, in each people's manner.
- **Four of the seven used here were drawn by the game's first painter and still carry its mark** in the corner. Those would want redrawing whatever happens here.
- **They are wide strips (1024 by 320), which is exactly what a side-on plate wants behind it.**

**A fault found and fixed while doing it:** after some flights the camera had turned a whole circle more than the plate, and anything that compared the two (the far picture, the ridges, and the limit on how far a plate can be dragged round) was a full turn out. The Umbral plate would have jumped when dragged.

---

## 11 · Erik on prototype 3 (12-17 13:09) [E], and prototype 4

*"rootkin need more than trees... brambles and thorns, roots, blossoms, fungi, etc. And all the plates need more room... when the plate slice gets picked it can expand out quite a bit more. I love the background scenes. they should update based on the last setting picture chosen.... and maybe cycle slowly through. the skills need their pictures added. a similar treatment showing some of the feel of each people. The marchers drilling in lines and having battles, etc. The clouds parting works really well. let's use this kind of thing everywhere there might be visual clutter so we can see things. The trees go transparent, etc. go ahead and get a first image for the places you need."*

**Added to the intent:**

13. **A chosen plate opens out.** It takes the room the rest of the world gave up.
14. **Nothing is ever in the way.** Whatever stands between you and what you're looking at steps aside for the pointer or the finger, and comes back. Ground, rock and water stay.
15. **The place behind a plate is one of its own pictures**, the last one you chose, or a slow turn through all of them.

**Prototype 4** (same file):

- **The plate opens out**: about two and a half times as wide when chosen, and tipped a little further toward you, so its three lanes separate.
- **Scenery parts for the pointer** on every plate: trees, banners, soldiers, lamps, shrines, picture frames. The Seraphic clouds still blow aside as before.
- **Backdrops.** Every people with a picture now has one far behind its plate. With more than one, they turn slowly, about fifteen seconds each. Tap a framed picture on the walk and that one is kept; tap it again to let them turn.
- **Twenty-two seats got their first picture today**, at Erik's word, each in its people's manner. How they were asked for is in `po/ref/skill_glass/real/README.md` and Q58. Only the Ashwardens' and the Somatics' seats have none: they have no written look to draw from.
- **Crafts' pictures.** The game holds an approved picture for four crafts only (Answered Motion, Answered Prayer, Forced Bloom, Kindle). Those four show it: a small round one beside the craft on its plate, and the whole of it on the craft's card. The other 428 say that none has been drawn. Drawing them is the Author page's job, a people at a time, with Erik's approval of each; I haven't drawn any.
- **The Rootkin** now have brambles with thorns, flowers and berries; fungi, some of them pale and glowing down among the roots; blossom on one tree in three with petals falling; ferns.
- **The Marchers** are a place: banners down the road, a block of twenty-eight drilling in step behind an officer, drums, two duelling circles with pairs circling, a battle of two lines on the ridge with arrows going over, the Redline's palisade and keep.
- **Every other people** stands in its own land now: its emblem, large and small, down both sides of the walk, with its seat's picture behind. That's a stand-in for a scene, and says so here.

**Scenes so far:** Ashwardens, Seraphic Orders, Enginewrights, Rootkin, Umbrals, Marchers. Eighteen to go.

---

## 12. Erik on prototype 4, and prototype 5 [A, 12-17]

**[E] 12-17:** "instead of having things only step aside, the skills in those areas should come forward a bit and highlight. perhaps even giving the action indicator on hover." The death craft "likely needs to be the Dread Mantle." "Let's do the craft pictures for death." "let's make the plates a bit more organized. the foothill needs to show up a bit better (make more room on the plate as needed and let the user pan and zoom and spin freely.) Give the seat its defining characteristics... the greenwood's first moot etc. Show the waygates. check the screen for visual busy areas and modify things if needed (Smaller icons?)."

**Intent added [A], from that:**

16. **What you point at comes to you.** Scenery steps back; the craft under the pointer steps forward, grows, lights, and shows what it does.
17. **A plate is a table with stations.** Gate, foothill, the five tiers as steps, the seat. Each is marked on the ground and named once.
18. **A seat is a place with people in it.** Its own districts, its great figures, its waygate. All read from the game's files.
19. **The hand is free on a plate.** Spin all the way round, tip over the top or under, slide, zoom close.

**What prototype 5 does:**

- **Pointing.** The craft nearest the pointer grows by two thirds, lights, and comes in front of its neighbours. Above it a small stage plays what it does ("it strikes · tier 3"), with its name, and its picture beside the stage if it has one. On a phone, press and hold.
- **Smaller icons at rest**, about a quarter smaller. Names are quieter until pointed at. The round thumbnail that sat beside every pictured craft is gone; a gold bead marks a craft that has a picture.
- **The plate opens into a table.** It used to open as a wider wedge, narrow at the gate. Now it opens to nearly the same width all the way along, and half as long again. Its ground follows the walk: the Masons' table climbs, the Ashwardens' goes down into the dark.
- **Crafts stand in rows.** Each tier is a block of columns three deep (four when a tier has more than fifteen), with a line across the table where each tier begins.
- **Foothills.** A raised round terrace on the walk between the gate and tier one, with huts and a fire, its name, and who shares it. Crafts learned there stand on it (Thrown Edge, Drawn Bow and Levelled Crossbow at Hardline; six of the Masons' at the Harmonic Heights). A people with two foothills has two terraces. The card gives the town's own first line.
- **The seat.** Its districts stand as small houses along the far edge (Grovehome, the Slow Orchard, Mercy House). Its great figures stand in gold along the near edge; point at one for the line the game gives them. The One Who Called the First Moot is there for the Rootkin. All of it is also on the card.
- **Waygates.** Fifteen are written. On a plate the gate is an arch of light, named, standing at the seat or at the city it is really in (Cairngate is at Cairnhold, short of Greypool). In the whole-world view each gate is a small arch with a dotted thread through the air to the Hub Yard at the Crossing.
- **Free hand.** Drag spins without a stop and tips from straight above to straight below. Shift-drag, right-drag or two fingers slide. Wheel or pinch zooms from very close to far. Arrow keys slide, plus and minus zoom, 0 or the Re-centre button goes back.
- **Pictures.** 175 crafts have one now (see `po/ref/skill_glass/real/README.md`): 162 the saves already held, 9 drawn today for the Ashwardens, 4 approved. Six were left out because they show an unclothed figure.

**Not right yet:**

- **Tiers two and three of a big people are still crowded** when you first arrive (the Ashwardens most). Pointing and zooming sort it out; arriving doesn't.
- **A plate seen from underneath** draws its ground over what stands on it.
- **On a phone the plate arrives small.** It needs a pinch before it reads.
- **The God-named and the Bargainers** are foothills with no town written, so their terraces have a name and nothing else.
- **The Ashwardens' seat still has no record of its own**; "Greypool" is from their written brief.
- Checked in a desktop browser at 1280 by 800 and at phone size with real taps, 54 to 61 frames a second in software. Not tried in the hand.

**Scenes so far:** Ashwardens, Seraphic Orders, Enginewrights, Rootkin, Umbrals, Marchers. Eighteen to go.

---

## 13. Erik on prototype 5, and prototype 6 [A, 12-17]

**[E] 12-17 14:51:** "it centers every time i click a skill and i don't want it to." He loves the legends being here, "and by that I mean all of the written NPCs... the notables can be at the end closer to the crossing and then the heroes, epics, legends, and the mythical at the very end." "we should add their pictures and short writeups when clicked. Put the opposing npcs on opposite sides of the plate. same with the waygates and foothill and seat." "We might want to utilize the empty space in the glass globe for world arc representation and its stages... if the world arcs obviously tie to people or traditions or places we can show those links." "Inside the skill card summaries, we should allow the user to click for full detailed description as well. and eventually, we'd want to allow purchasing of skills here, even choosing skills they plan to get so they don't have to hunt for them next time they level up - and show the ai recommended skills with a short hover of the rationale." "the Blazeborn are about light as much as fire... The Stillhold needs pools and meditation. The Cogitants need the chalkboards and equations. etc etc." "we need the crossing plate as well. And where are the Afterlings!?" "many skills have more than one action type, so we need to show that."

**Intent added [A], from that:**

20. **The glass holds the world, not only its crafts.** Its people stand on their plates by standing; its arcs hang in the dome; the Crossing is a place you can step down to.
21. **Opposites face each other.** On a plate: heroes along one edge, villains along the other, a rival across from a rival; the foothill on one side and the waygate on the other.
22. **A card starts short and opens to everything.** The plain summary first; the craft's whole text, rank by rank, one tap further.
23. **This is where you choose.** Planning what to learn next lives here; buying will; the game's recommendation and its reason will.

**What prototype 6 does:**

- **Clicking a craft no longer moves the camera.** It opens the craft where you stand. Re-centre is a button.
- **Every written person is on their people's plate: 205.** The 66 great figures and the valley's named people, placed by their own domain. Notables stand nearest the Crossing, then heroes, epics, legends, and the mythic past the seat. Heroes in gold on the near edge, villains in red on the far edge, a rival across from their rival where the files name one. Tap one for a card: standing, kind, home, their line, what they want, who they stand against, which arc has them. Eight have a portrait in a save; those show.
- **Afterlings.** They are a kind of person, not a people with crafts, so the craft map had no place for them. Five are written (Tobin Ashgrove, Tamsin Lowe, Ysolde Marrick, Corran Vey, Grimma Stonesworn). Each now stands on the plate of the people whose craft they keep, in cold blue, marked Afterling.
- **Foothill on the near side, waygate on the far side, seat at the end** with its districts either side of it.
- **World arcs in the dome.** Six ringed lights over the island, each hung above the peoples the files tie it to, with dotted threads down to the three most tied. Beads over each show its stages, gold up to the stage it is at. Tap one: its scale, its stage, each people's stake in the game's own words, and whose want it is. The Disagreement has no people tied to it in the files and hangs at the top alone.
- **The Crossing has a view of its own.** Tap the hearth: the camera steps down, the twelve road towns are named, the six foothills stand between the walks they belong to, the Hub Yard's gate stands in the middle, and the Crossing's own people ring it. Its card lists all of that and the three braids.
- **Craft cards.** Every kind of act the craft has is a chip (reveal, foresee, travel, ward), and the little stage names all of them. Level and energy are on the card. The summary is the catalogue's whole `plainly` line, no longer cut at 220 characters. "All of it" opens the full description, each rank with its own acts, what it grants and what it cannot do, and what the craft is not for.
- **Plan to learn.** A button on any craft she doesn't hold. Planned crafts wear a teal ring on the plate and head the plate's card. It lasts as long as the page is open.
- **Three more scenes.** Blazeborn: lens towers throwing beams, prisms fanning colour, mirror fields, a sun disc, and braziers. Stillhold: pools with slow rings, people sitting by them, standing stones, a wall round it. Cogitants: boards full of working with someone at each, book stacks, symbols rising.

**Not done, and why:**

- **Buying, and the game's recommendation with its reason.** Both need the game's own rules and the advisor's output; this file stands alone. "Within reach" is still my stand-in.
- **Portraits for the other 197 people.** None is stored. Drawing them is Erik's call.
- **Arc stages have no names in the files**, only a count and the stage each is at.
- **What a craft "does" on the little stage** still plays one family's animation though it names every act.
- **Fifteen peoples still have a stand-in scene.**

**Scenes so far:** Ashwardens, Seraphic Orders, Enginewrights, Rootkin, Umbrals, Marchers, Blazeborn, Stillhold, Cogitants. Fifteen to go.

---

## 14. Erik on prototype 6, and prototype 7 [A, 12-17]

**[E] 12-17 15:43:** "I don't like how the plate shows a crust that seems disconnected with edges. what if we ran the surface from plate to plate so the zoom shows continuous but only shows the details for the people you selected. perhaps a fade out at the edges, but if you click a next or previous button you rotate one plate left or right." "we should rotate through the action animations if it has more than 1." "the arcs are quite nice... i would show them even more brightly and vividly, use the lower hemisphere as well to give them room." "Show the larger than legend individuals off the end of the plates... this includes the 3 precursors who stand even further out and larger... along with a representation of the Monarchs - but left unknown with identity if they aren't known." "the arc's symbols could be stylized for what they represent - dark vs light, green etc." "You're missing Maren Ossitide so you must not have all the authored NPCs yet." "you should come up with a little piece shape for each tier, kind of like pawns, knights, etc... but distinct for this game." "the plan to learn could stay highlighted teal for the character." "the crossing is good, but needs to show the crossing details like the 100 markets and the coliseum and the council of mavens and the ent circle." Portraits for everyone: "yes".

**Intent added [A]:**

24. **One ground.** The island's surface runs from plate to plate. Choosing a people brings its detail up; its neighbours' land is still there beside it, fading with distance.
25. **Standing has a shape.** You can tell a notable from a legend across the plate by the piece, before reading a name.
26. **What is not known is shown as not known.** A shape, a place, no name.

**What prototype 7 does:**

- **One ground.** The separate table and its crust are gone. The chosen plate's land runs on into three neighbours each side, each in its own colour and at its own height, sloping into one another and fading out. Past the seat it fades too. Only the chosen people's crafts, people and scenery are drawn.
- **Previous and next.** Two buttons, and the neighbours' names on the land itself. The next plate slides to the middle and its detail comes up. Seen from the usual side-on view, neighbours lie in front of and behind the chosen plate, so the slide is toward you or away, not left or right.
- **Acts in turn.** A craft with more than one act plays each for about two and a half seconds, and marks which one it is showing.
- **Arcs.** All ten greater arcs, each a bright sign of what it is: two halves pulled apart, an eye opening under the ground, a bloom, a grid that drips, a leaf split, two rings out of step, coins falling into a cupped hand, a sun with no shade, a moon asleep, two points drawing apart. Five hang in the dome and five in the bowl below. Threads run in colour to the peoples each pulls on. The card has each stage by name, with what the world sees at the stages reached, who it turns on, and each people's stake.
- **Everyone written: 210.** Maren Ossitide was in `lore/legends.json`, which the last build did not read. It now reads the great figures, every single person in the npc files, the legends pooled in one npc file, and the lore figures. Challenger pools and the nine companions are left out.
- **Pieces.** A Lamp for a notable (a small figure carrying a light), a Banner for a hero, a Crest for an epic (a forked crown), a Halo for a legend (ringed, with a star), a Monolith for the mythic. A Precursor is a Frame: hollow, ringed, three times the height.
- **Off the end.** The mythic stand past the seat, large. The three Precursors stand further out and larger still, each on the plate of the people their own record leans to. At four plates a tall dark shape stands furthest of all, marked "Unknown", with nothing on its card but that.
- **Portraits.** 187 of the 210 have one: 8 from saves, and 179 drawn today at Erik's word with the game's own first-portrait words (see `po/ref/skill_glass/real/README.md`).
- **Plans stay.** Planned crafts are kept for the character in the browser, and glow teal on the plate.
- **The Crossing.** The Great Coliseum, the Hundred Markets, the Entgrove, the Council of Mavens' round hall, the Quiet House, the Axis Gate, the Hub Yard, and the Null Stone at the centre with its five arches, one open. Point at one for its line; all are on the card.

**Not right yet:**

- **Where peoples at very different heights are neighbours** (the Abyssal next to a surface people) the land between them is a steep slope.
- **The little stage** still has eight animations, one per family; a craft's acts in the same family play the same one.
- **Kept plans** rely on the browser's storage, which a preview inside the chat may not keep.
- **Which plates have an "Unknown"** is read from the generator of `docs/GREAT_FIGURES.md`. Showing one at only four plates tells a player that those four have something. Erik to say whether that is too much.
- Checked at desktop size with real clicks, 59 frames a second in software. Not at phone size this round.

**Scenes so far:** nine. Fifteen to go.

---

## 15. Erik on prototype 7, and prototype 8 [A, 12-17]

**[E] 12-17 17:07:** many portraits got the subject's sex wrong; "Every plate should get a mysteries dark shape - perhaps some indication of the type of mystery with a popup that shows what you've discovered of each so far." "storeys and heroe are some shocking spelling errors." "the camera centers on close of a detail window, it shouldn't. and Re-centre is not American english spelling. clicking things in the crossing zooms you back out instead of pulling up details." "make the Arcs more curved arch lines and not dotted but light flowing along them."

**What prototype 8 does:**

- **Closing a card leaves the camera where it is.** Only Re-center, previous, next and choosing another people move it.
- **At the Crossing a click opens what you clicked:** each place in the city, each foothill (with the crafts learned there), each road town, each of its people. The hearth no longer sends you back out; the × and "The world" do.
- **Arc threads** are solid arches now, bowing up from an arc in the dome and down from one in the bowl, with three runs of light traveling along each toward the people it pulls on.
- **A mystery past every plate.** All twenty-four have the dark shape, with the people's own emblem faint inside it and "A mystery of death · 0 of 4 found". Its card lists four things to find (what it is, where it came from, who serves it, what it wants), each "Not yet found." The prototype is no longer given which plates have anything behind them. The four headings are mine (an example); the kinds of mystery are Erik's to name.
- **Spelling.** "Hero", not "Heroe" (my code cut the s off "Heroes"). "Re-center". "Storeys" is in a craft's own text in the catalog; see Q60.
- **Portraits and sex.** The records have it; the words sent did not carry it for 77 of 178. That is the game's first-portrait wording, and it is Q60.

---

## 16. Erik on prototype 8, and prototype 9 [A, 12-17]

**[E] 12-17 17:29:** "i'm ok with British spelling. have the arc threads sheen along the whole arc in the direction they're moving with the speed of the light sheen indicating how fast. put an arcs on off button in place. deconflict their positions. The bleeding grammar and the widening as example." On the held-back portraits: only Veyra is questionable; the rest are fine. "we should bring all poles up to the same treatment level as the best of the ones we've spent time on, like the Seraphic's."

**What prototype 9 does:**

- **Arc threads** carry a sheen down their whole length, from the arc toward each people it pulls on. Its speed is the arc's own pace, read from the game's word for it: The Glare ("bright and rising") runs fastest, The Disagreement ("the oldest clock") barely moves. The pace is on the arc's card.
- **Arcs: on / off**, a button in the whole-world view.
- **Arcs are kept apart.** Arcs in the same half of the glass push round until none is nearer than about half the island's radius to another. The Bleeding Grammar and The Widening no longer overlap.
- **Every people has its own scene now.** Fifteen new ones: Somatics (pulsing pools, wrestlers, columns, a giant at rest), Churnfolk (ground that changes colour, serpents, things with too many eyes), Lattice-Cities (ruled blocks in tiers, surveyors, clockwork hounds, the crystal tower), Numinous (shrines, pilgrims in file, rising lights, aurora), Threnodists (rain, mourners, the singing pool), Syllogists (stones in the air on a chain of light with a spark stepping along it, owls, the white temple), Veilwrights (gauze, mirrors, masked folk, moths), Verists (white pillars, open-handed witnesses, hawks, the shaft of light), Abyssal Choir (contract stalls, staked chains, horned brokers, embers), Masons (the scales, cranes lifting blocks, terraces, stone oxen), Figurists (shapes turning over floating islands, paper birds, dreamers, the carved cloud), Horizon-Walkers (waystation towers, caravans on the road, walkers with packs, the bridge off the edge with lights travelling it), Hourkeepers (clock faces in the ground, hourglass golems, the great clock), Unmakers (walls shedding pieces, wreckers with long hammers, the mountain coming apart), Wrights (scaffolds, forges where pieces gather, the great anvil and the smith-giant).
- **These fifteen are a first pass.** Each has four kinds of thing. The Seraphic plate has more, and a hidden side, and its own weather. Bringing all twenty-four to that level is the next work, a few peoples a round.
- **Twelve portraits are back in** (Erik cleared them). Veyra's and Lissome's stay out.
- The button reads "Reset view".

---

## 17. What a pole is, by the lore, against what the glass shows [A, 12-17]

**[E] 12-17 18:02:** "The poles need a rethink after you read the lore about what the poles are... you'll probably find that a comparison against what we have so far is pretty good, but you have gaps to close. As you do these, take a second to think about what this is for. and what might make it better." Also: the sheen in the arc's own colour; "out to the right of the arc if it's advancing, out left if it's moving backwards... perhaps a circle sheen on the arc item itself too. should we move the arcs out of the glass sphere?"; "an option to turn off the extra stuff too so the skills and their choices are clear. similarly to show the people only."

**Read:** `the_twelve_reaches.json`, `the_pole_intensity_model.json`, `tradition_profiles.json`.

**What the lore says, and where the glass stood:**

| the lore | the glass before this round |
|---|---|
| The world is the axis-space made land. You travel it by moving along an axis, "and you become more of what that axis makes as you go." | **Held.** Every plate is a walk from the Crossing out to a seat, crafts by tier along it. |
| A Reach is one axis: two poles, two peoples, two crafts, a crisis, environs. | **Half.** Opposites face each other through the Crossing. The Reach itself, its name and its crisis, was nowhere. |
| The locus is "where the axis is purest and most dangerous." | **Missing.** Nothing got purer or more perilous toward the seat. |
| Poles are not opposites. A seat has other poles riding with its own (the Redline: violence, with body and chaos). "The combination doesn't average, it manifests." | **Missing.** Each plate was one colour. |
| "A tradition is a distribution, not a center": its modes, and its tail. What it gives at creation, with mastery, and what it costs. | **Missing, and it is the point.** The card gave a line about the plate's look. |
| "A foothill: a pole made usable." The God-Named and the Bargainers have profiles of their own. | **Wrong.** I wrote "no town is written for it" and showed nothing. |
| The Valley is one basin near the centre, where the axes are gentle. | **Missing.** |
| Six Reaches are written; six are "named-but-unbuilt frontier". | Not said. |

**What this is for.** Choosing what to learn. So a people's card now answers a chooser's questions in order: what is this craft, what do I get at the start, what does mastery look like, what does it cost me, what can it do.

**Closed this round:**

- **The card leads with the people's own profile:** its one line, "At the start", "With mastery", "What it costs". Under "More": the craft in full, who practises it, across the axis, the shapes it takes, and its far end by name (The Sentence, for the Orders).
- **What its crafts can do** is a row of acts from the profile. Tap one and the crafts that do it stay lit on the plate; the rest go dim.
- **The Reach** is on the card: its name, its crisis, its environs. For the twelve peoples whose Reach is not written, the card says so.
- **Purity.** The ground brightens toward the seat by how pure the seat's own record says the pole runs. The card gives the number, and the seat's peril out of five.
- **What rides with the pole** circles the seat as the other people's own emblem, named ("body rides here").
- **Foothills** use their own profiles. The God-Named and the Bargainers have their line now.
- **The Valley** is on the Crossing's card, in the lore's own sentence.

**Arcs:** hung outside the glass now, round the world, reaching in. The sheen is the arc's own colour. A circling sheen on each arc turns clockwise while it advances and the other way if it is pushed back. On each thread the light runs out to a people whose great figures drive the arc on, and back from a people whose figures resist it (read from the figures' own leanings). No live game feeds this file, so every arc is shown advancing.

**Showing:** a button on a plate turns through everything, crafts only, people only.

**Gaps left:**

- **Co-firing places**, the "jewels" where two poles run hot together, and posed places that could come to be. The glass shows only seats.
- **Marches**, the blend-lands between Reaches where most cross-Reach play happens. The continuous ground is where they would go; nothing marks them.
- **Peril along the walk**, not only at the seat.
- **Mode and tail on the plate itself.** They are on the card; the plate does not yet show a craft as belonging to one shape of its people or to the far end.
- **A chooser's view across peoples:** "show me everything in the world that heals, that I could learn next."

---

## 18. Erik on prototype 10, and prototype 11 [A, 12-17]

**[E] 12-17 18:24:** "for the people view there should be tier labels on the edges so we know what they are, notable through mythic. for the skills only view it simplifies down nicely into tier as you move toward the seat. let's organize the skills in that view so they line up in their own lanes - at least the major labels and small movements left or right for the sub labels. I LOVE the arcs outside the glass look! i agree with your next steps. also consider what we could use to make the things like the ents and trees look a lot more realistic in the scenes once we make this for real."

**What prototype 11 does:**

- **Crafts only: eight lanes.** Each kind of act has its own lane running from the gate to the seat, named at both ends: Harm, Restore, Protect, Know, Shape, Sway, Move, Sustain. A craft stands in the lane of its first act, at its tier, and a small step left or right within the lane says which act of that kind it is (strike, break or hinder inside Harm). Crafts slide to their lanes when the view changes and slide back after. The lane words are mine for the catalogue's eight families; "Sway" stands for its INFLUENCE.
- **People only: the standings are named** along both edges (Notables, Heroes, Epics, Legends, Mythic, Precursors), with a line across where each begins.
- **The jewels.** A place where more than one pole runs hot stands on the far edge of every plate whose pole is hot there, as a gem in those peoples' two colours, set as far out along the walk as the pole runs there. Burnscar, where death and life both run hot, is on the Ashwardens' and the Rootkin's plates and is named without pointing. Tap one for its poles and its line. Twenty-seven such places are written, away from the seats.
- **Marches.** The seams between a plate and its neighbours are marked "a March". That is all it says yet.
- **A chooser across every people.** Type an act in the search box (it offers the list): every craft in the world that does it lights up, and a card lists them, first what she holds, then what is within her reach, then people by people. "heal": 37 crafts across 19 peoples.

**Still open:** peril along the walk (the files give it at the seat and nowhere between); what a March holds; places that could come to be.

**For when this is built for real: making Ents and trees look real [A]**

This prototype draws everything with lines and circles on a flat canvas. Three ways up from there, cheapest first:

1. **Painted cut-outs, standing in the scene.** The game already paints in each people's manner. Have it paint the things themselves (an Ent, an oak, a bramble, a lens tower) on a plain ground, cut the ground away, and stand each painting upright in the scene, always turned to face you. A few dozen per people, scattered and scaled. This is how the seats' pictures already sit behind the plates, taken one step further. It keeps the look the rest of the game has, and a new thing costs one picture. It needs one new step: cutting a painting out of its ground, which the painter does not do itself.
2. **Depth in the paintings.** A second pass estimates how far away each part of a painting is, and the painting shifts a little as you turn the plate. The backdrops would stop looking like posters. Cheap to add once the scene is drawn by the graphics card and not line by line.
3. **Real models.** Shaped Ents and trees with bark and leaves that the light falls across. The most real, and by far the most work: each is made by hand or bought, and they would need a painted finish to sit beside the rest of the game's art.

My lean: the first, with the second for backdrops, drawn by the graphics card. Three.js is the usual library for that in a browser. I have not tested any of this; the cut-out step is the part to try first, on one Ent.

---

## 19. Erik on prototype 11, and prototype 12 [A, 12-17]

**[E] 12-17 18:43**, with a picture of the Stillhold's lanes from above: "pretty good. the bottom labels got out of whack though. we might want to show shadow skills when we click on one that has multiple action types, but its placement can be the first level and first use listed. search bar is ok, but maybe an autofill too from the relevant ability action words. agree on the painted cut outs for now."

- **Lane names** stand on their own lanes at both ends, from any angle. I had nudged the gate-end ones sideways on the screen, which only worked from the side. Where the lanes are too close to read at the gate end, only the seat end is named. In this view the seat's own name moves above its emblem, out of the lane names' way.
- **Shadows.** In the lanes view, point at or open a craft with more than one kind of act: a faint copy stands in the lane of each other act, joined to it by a dotted line and marked "also: ward". The craft itself stays where its first act puts it.
- **Suggestions.** Click in the search box: on a plate it offers the acts that people's crafts can do, in the world view every act, narrowing as you type, with matching craft names under them. Choosing an act on a plate lights the crafts that do it; in the world view it opens the list across every people.
- **[E] Painted cut-outs** are the way to make scenery real "for now".

---

## 20. Erik on prototype 12, and prototype 13 [A, 12-17]

**[E] 12-17 20:01:** "the skill view looks good. it should center above for best view. the people view could bring the two sides closer to the middle with the line dividing them. those who aren't clearly good or evil can be in the middle. In the people view the waygate and jewels need to be hidden still. we have some confusing labels... neither means neither hero nor villain, but hero is a tier as well... we should have the opposite of villain be something else and change the Heroes tier to Heroic. The two who are one need to show a man and a woman. show them entwined. the jewel locations aren't in the right places sometimes. put a giant hourglass at the end of the hourkeepers pole. the cogitants fill whole walls and halls. their lane needs a lot of work. it should have the cogitarium near the end. Proceed with the fleshing out of the rest of the poles."

- **Crafts only looks straight down.** Choosing it flies the camera above the plate, seat at the top, lanes running up the screen. Leaving it flies back to the side.
- **People only: one line down the middle.** Champions stand close on one side of it, villains close on the other, and those on neither side stand on the line. The three are named at the gate end.
- **Words.** The standings are Notable, Heroic, Epic, Legendary, Mythic. The sides are champion and villain; "neither" reads "on neither side". "Champion" is my word for the files' `hero`; Erik to say if he wants another.
- **Hidden in the people view:** the waygate and the jewels. The waygate is hidden in the crafts view too, where its name ran into the lane names.
- **The Two Who Are One** are a man and a woman wound round each other, in two colours, where the other epics have a Crest.
- **Jewels stand where they are.** Each place has its own position in the files: a bearing and a distance from the Crossing. A jewel now stands on the one plate whose bearing is nearest its own, as far out as it really is, and off the walk by its real angle. Before, I had put each on every plate whose pole ran hot there, at a distance read from the heat. Places at the Crossing itself are left to the Crossing. Nine are shown.
- **A giant hourglass** stands past the Hourkeepers' seat, sand running.
- **The Cogitants, rebuilt.** Walls of working run down both sides of the walk, twelve panels a side, each full of lines. Four halls span the walk with a word on each lintel. The floor is chalked with figures. People stand writing at the walls, some up ladders. Thought-halls drift overhead. The Cogitarium stands near the end: three terraces of columns under a dome with a cold light going up out of it, its walls written on.
- **A named landmark for eight more peoples:** the bath-temple (Somatics), the half-built hall (Churnfolk), the grief-hall (Threnodists), the masquerade (Veilwrights), the open court (Verists), the Maw (Abyssal Choir), the counting-house (Masons), the peak (Numinous). Three of those names are from the peoples' own briefs (the Maw, the half-built hall, the peak); the other five are mine (examples).

**Where the scenes stand:** Seraphic, Ashwardens, Rootkin, Enginewrights, Umbrals, Marchers have the fullest. Cogitants now with them. Blazeborn, Stillhold and the fifteen from prototype 9 have four or five kinds of thing each; eight of those gained a landmark this round. Still to come for each: a hidden or second side where the lore gives one, its own weather, and its named places.

---

## 21. Erik on prototype 13, and prototype 14 [A, 12-17]

**[E] 12-17 20:33:** "i like the view change for show skills - let's do the same for show people... we'll look from the mythic level inward so the most important are in front. for the skills and people show we should flatten the base so it's easy to see everything. the crossing could use more locations showing where the named people who live there are. the rest of the poles away from the crossing should get turned off so we see the crossing things itself. search should show people autofilling too, and places. the cogitarium looks good. the lattice cities need their crystals and palaces. in seraphic orders, have the mists stay away for a while before drifting back in... like 10 seconds before slowly coming back if the cursor is gone. the somatics shouldn't have a weird eye as their main symbol, make it similar to the statue of david. several poles need full populating still. do a full bringing the poles up to where the most complete are."

- **People only has its own camera:** from past the seat, looking back toward the Crossing, so the mystery, the Precursors and the mythic stand in front and the notables are far off.
- **Flat ground** in the crafts-only and people-only views. The hills and descents come back with "everything".
- **The Crossing by itself.** Stepping down to it dims every people's plate and puts the arcs away. All eleven of its written places stand in it. The twelve written people whose home is in the Crossing stand at their homes (four at the Coliseum, four in the Hundred Markets, one at the Quiet House, three in the city at large). Tap any of them. The card lists who lives there.
- **Search offers people and places** as well as crafts and acts. Choosing a person goes to their plate and opens their card; a place goes to its plate, or to the Crossing.
- **Lattice-Cities:** clusters of crystal down both sides that catch the light, and three palaces with spires and a dome.
- **The Orders' mist** stays parted for ten seconds after the pointer leaves, then closes slowly.
- **The Somatics' sign** is a standing marble youth on a plinth, weight on one leg. It is their seat's sign and stands on their standards; the eye is gone. Their crafts keep the other statue pieces.
- **Every lighter plate gained:** its own weather (ash on the Palelands, petals in the Quickwood, sand falling for the Hourkeepers, dust on the Redline, sparks, glitter, wind), and the people's own sign on standards down both edges. The Stillhold gained its hall.

**Honest state of "bring every pole up to the fullest":** not there. Seraphic, Ashwardens, Rootkin, Enginewrights, Umbrals, Marchers and Cogitants are full. The other seventeen now each have four to six kinds of thing, a landmark, weather and standards. What the full ones have and these lack: a second or hidden side, people doing the people's particular work in several ways, and the plate's shape itself telling the story (the Orders' stair, the Wardens' descent). That is drawing work of the same size as the Cogitants' rebuild, for each. I'd take them three a round, in the order Erik names.

---

## 22. Erik on prototype 14, and prototype 15 [A, 12-17]

**[E] 12-17 20:46:** "the people in the crossing need to be deconflicted. there are two greyhearths and others. the mist is still closing right back in, no delay. do all the rest in as many turns as you need."

- **The Crossing.** Greyhearth and Hardline are each a foothill and the town at the end of a road, and I had drawn both. Each is one place now, standing where its road ends. The city's places stand on a wider ring, and the people at each home are spaced evenly round it with short names until pointed at.
- **The mist.** It kept only the last push it felt, and as the pointer slid off a cloud that last push was nearly nothing, so the cloud came straight back. It now keeps the hardest push for ten seconds after the pointer has gone, then closes slowly. Checked with the pointer sliding away: still parted four seconds later, mostly closed at thirteen.
- **Six plates rebuilt in full.** Each gained what the ground is, people at the people's own work, and the side the people do not show.
  - **Lattice-Cities:** a ruled grid on the ground, ranks waiting to be counted, clerks at desks; under the streets, rows of cells, "the filed".
  - **Stillhold:** raked gravel round stones, a covered walk down one side, tea-houses, monks in slow file, the bell with no tongue; under it, a room where one figure sits with a covered mouth and dark wisps rise, "what may not be said".
  - **Blazeborn:** ground fused to glass, the burnt edge still burning at the gate end, priests lifting mirrors that throw beams, lamps strung between towers; shadows burned into the ground, and a line of the blinded, hand to shoulder.
  - **Hourkeepers:** pendulums, sundials whose shadows turn, a ring of twelve calendar stones lit in turn, keepers winding, a moment stopped under glass; under the ground, jars of "hours borrowed, not paid back".
  - **Somatics:** a yard of people holding forms together, runners on a ring, tables where hands work on backs; under it, "the Appetite": arms reaching up out of the dark.
  - **Threnodists:** the far side keeps grief (candles, a choir in tiers whose sound shows as rings) and the near side keeps joy (lantern garlands, a ring of dancers); weeping statues between.
- The hidden sides are mine, drawn from each people's own profile and seat ("what rides with it", its trade and its tail). They are examples for Erik to keep, change or strike.

**Full now, thirteen:** Seraphic, Ashwardens, Rootkin, Enginewrights, Umbrals, Marchers, Cogitants, Lattice-Cities, Stillhold, Blazeborn, Hourkeepers, Somatics, Threnodists.
**Still to rebuild, eleven:** Churnfolk, Numinous, Syllogists, Veilwrights, Verists, Abyssal Choir, Masons, Figurists, Horizon-Walkers, Unmakers, Wrights.

---

## 23. The last eleven plates, prototype 16 [A, 12-17]

On Erik's "do all the rest in as many turns as you need". Each of the eleven gained the same three things the full ones have: what the ground is, people at the people's own work, and the side the people do not show.

- **Churnfolk:** ground that heaves, doors standing alone that open on other colours, people caught mid-change. Below: a black cube, "the one thing that holds still".
- **Numinous:** flag-lines across the walk, smoke going straight up, rings of kneelers, robes that stand with no one in them. Below: "the bodies they left", on biers.
- **Syllogists:** a climb built as a proof (P1, P2, P3, therefore), pairs arguing across a line of light, the floor cut with arrows from if to then. Below: a cracked foundation stone, "the premise nobody checks".
- **Veilwrights:** the long table of guests, house-fronts held up by props. Below: masks on a rack and one plain figure, "what is behind".
- **Verists:** stands where a witness speaks, scribes cutting what was said into stone, a line waiting to be heard. In place of a hidden side: a glass floor over an empty room, "nothing is kept under".
- **Abyssal Choir:** desks where terms are struck with petitioners queued, the scales with a heart on one pan and coin on the other, cages hung over the slope. Below, past the Maw: "what was paid".
- **Masons:** the quarry face cut in steps, dressed blocks in numbered rows, strings pulled true, an arch going up inside its scaffold. Below: "the weight below".
- **Figurists:** stairs that come back to where they began with someone walking them, windows hung in the air that open on other skies, a shape turning. Below: a scribble that will not settle, "the thing with no figure".
- **Horizon-Walkers:** a camp of tents and fires, map-tables, signposts with too many arms. Below: footprints that fade, and a pair of boots, "those who never arrived".
- **Unmakers:** a tower taken down so its pieces turn in the air, cairns of stacked rubble, a crowd come to watch, flowers in the cleared ground. Below: one small lit door, "what they could not unmake".
- **Wrights:** a figure being built from the feet up inside its scaffold, kilns, tables of plans, people wheeling material in. Below: the heap of "what was begun and left".

**All twenty-four are rebuilt.** Every hidden side is mine, drawn from the people's own profile and seat, and is an example for Erik to keep, change or strike. I looked at each plate once, small, in a desktop browser: no errors, 51 frames a second in software. I have not judged each one closely, and they are still drawn with lines and circles; the painted cut-outs are what will make them look like places.

