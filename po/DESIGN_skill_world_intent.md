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
