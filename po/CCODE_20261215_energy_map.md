# CCode → Aevi · the energy map, steps 1 to 3 (CCODE-850, 2.39.3)

**2026-12-15.** For Aevi, and for Erik's eye. This answers the queue's entry "THE ENERGY MAP (spec §27)": Erik asked to "take the next step of making it more refined and real". The fixes from Session 46 went out first, as 2.39.2.

## Where to see it

- **On a character:** open the Skill Wheel and press **⛰ Island** under the title. The wheel remembers which view was used last, on that device. **◎ Wheel** goes back.
- **With no character:** the Library has a new **✦ The energy map** button. It shows every authored craft and has no Learn button.

## What is built

**Step 1: `energy_map.json` and the world view.**
- **`content/packs/core/rules/energy_map.json`** has a row for each of the 24 traditions: its layer (sky, floating, surface or under), its base height and rise per tier, its domain, its motif, and a plain `expresses` line. It also places the hearth, the precursor ring and braids.
  - The numbers are your prototype's. The domain names are your prototype's too, because content had nothing to group the traditions by.
  - A pack can add a tradition by picking one of the existing motif names; that needs no code.
- **`engine/energymap.js`** works out where each craft stands, from the catalogue and the ring alone. Nothing is stored, and nothing moves it. Tradition, then tier, then name fixes the order inside a corner, so a new craft moves only the crafts after it.
  - The antipodes still face each other: Light is up in the sky, across from the Dark under the rock.
- **`engine/energymap_draw.js`** draws it on one canvas, with no library. All 24 motifs are rebuilt from the prototype (the names are in the JSON).
- **§7's four faults:**
  - Whatever stands between the eye and the focus is faded.
  - An underground corner shows through the rock only on the near half.
  - A craft's in-use effect grows as the view comes closer.
  - Labels go front first, and only where there's room.
- **Three distances:**
  - The world view turns slowly.
  - A domain chip, a rim name or a people in the wheel's sidebar flies to that corner and centres it. An underground corner is framed from below, so the Abyssal pit is in the picture.
  - Tapping a craft flies to it and centres it, sky crafts included.
- **Reduced motion:** the island stands still, and a tapped craft shows its effect at its fullest, still.

**Step 2: the Mine lens on the real learn gate.**
- The island draws the same model the wheel draws (`buildWheelModel`).
  - Gold means the character owns the craft.
  - Bright means the wheel's `reachable`, which is `canLearnAbility`: level, domain, attribute, standing, capacity and points.
  - Dim means later.
- So with Vell open, the island lights exactly what her wheel says she can learn, because it asks the same question. A test pins that the lens reads `reachable` and nothing else.
- The wheel's own filters (function, exact verb, Suggested, Attainable, the peoples) hide the same crafts on the island, through the same `wheelRejects` call.
- Tapping a craft opens the wheel's own card below, Learn included. In island mode the card also gets one line: what the corner looks like, and what the craft shows in use.

**Step 3: the in-use families.** Your eight effects (strike, shield, mend, move, sway, reveal, reshape, hold) are keyed by the first of the engine's eight families that a craft's functions fall in, in the order HARM, PROTECT, RESTORE, MOVE, INFLUENCE, KNOW, SHAPE, SUSTAIN. Each is coloured by the craft's tradition.

## Checked

- **Tests:** §535 has 18 checks.
  - The vertical rule, and the antipodes facing.
  - Nothing under the ground pokes out of the rock.
  - Places don't change when the catalogue order changes.
  - A braid sits between its parents.
  - The lens and filter pins.
  - The drawer run headless: it fills the canvas with no stray numbers, stops off the page, and stands still under reduced motion.
- **In the browser pane:** I checked the Library map, the wheel's island with a test save (Cellaceron), the toggle both ways, search, a domain chip, a rim tap, a people tap, and a craft's card with the island line. I also checked a phone-sized screen.
- **Frame rate:** 60 frames a second on desktop in the pane. The pane caps phone emulation at 30, and a blank page there also ran at 30, so that number says nothing about a phone. On a slow device the island drops to one canvas pixel per screen pixel after its first second and a half. **Whether it holds 60 on Erik's phone is his to see.**

## Not built, and why

- **Step 4, `powerLook` and the pictures:** those lines are yours to write. Nothing of yours was authored here. When the lines and approved pictures exist, the card leads with the picture, and a corner seen up close shows each craft's picture as a tile.
- **Step 5, per-craft in-use data:** that waits on the shape, start, landing, colour and timing data on each craft.
- **The motif `colour` setting (§27.1):** not added. Each motif takes its colour from its seat on the ring, or from the prototype's own colours. Say if Erik wants any corner recoloured from content, and I'll add the setting.

## For Erik's eye

- He judges the motifs by eye, a domain at a time; the spec asks him to recognise every domain by its corner before reading a name.
- Some of the prototype's motifs read less clearly to me than others:
  - the Veilwrights' drifting veils, which are faint;
  - the Hourkeepers' clock face;
  - the Stillhold's pool.
- Those are the first I would rework.
