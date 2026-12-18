# The game's own pictures, used in the skill-glass prototype

Each file here is a place picture the game already drew and stored in a player's save (`locationImages`), fetched once from the art service on 2026-12-17 and shrunk to 768 by 240. Nothing was generated for the prototype.

| File | The place | The people |
|---|---|---|
| `rootkin_orchard.jpg` | The Slow Orchard | Rootkin |
| `rootkin_eaves.jpg` | The Quickwood Eaves | Rootkin |
| `rootkin_margin.jpg` | the Quickwood margin (a place made in play) | Rootkin |
| `umbral_deep.jpg` | The Unlit Deep | Umbrals |
| `verist_stone.jpg` | The Unblinking Stone | Verists |
| `verist_yard.jpg` | Plainyard, its gate yard | Verists |
| `ashwarden_cairnhold.jpg` | Cairnhold | Ashwardens |

Four of them (the margin, the two Verist ones and Cairnhold) were drawn by the game's first painter and still carry its mark in the corner. That is a finding for the game, not something the prototype hides.

## Drawn on 2026-12-17, at Erik's word ("go ahead and get a first image for the places you need")

Twenty-two seats had no picture anywhere. Each address below was built by the game's own code (`ensureImage` for a location, with the seat's written look and its people's manner, at the default rating), and asked of the art service once from a page on localhost, which is how the game in development asks. So these are the pictures the game itself will show for these seats at that rating: the service keeps them.

| File | The seat | How it came back |
|---|---|---|
| `seat_umbral.jpg` | The Underlight (`the_underlight`) | square, middle band used |
| `seat_blazeborn.jpg` | The Blaze (`the_blaze`) | wide, from the first painter (carries its mark) |
| `seat_rootkin.jpg` | The Heartroot (`the_heartroot`) | square, middle band used |
| `seat_marcher.jpg` | Redline (`the_redline`) | square, middle band used |
| `seat_stillhold.jpg` | The Stillhold (`the_stillhold`) | square, middle band used |
| `seat_cogitant.jpg` | Cogitarium (`the_cogitarium`) | square, middle band used |
| `seat_churnfolk.jpg` | The Churn (`the_churn`) | square, middle band used |
| `seat_lattice.jpg` | The Grand Lattice (`the_grand_lattice`) | square, middle band used |
| `seat_enginewright.jpg` | The Great Engine (`the_great_engine`) | square, middle band used |
| `seat_numinous.jpg` | The Numen (`the_numen`) | square, middle band used |
| `seat_threnodist.jpg` | Wellspring (`wellspring`) | square, middle band used |
| `seat_syllogist.jpg` | The Axiom (`the_axiom`) | wide, from the first painter (carries its mark) |
| `seat_veilwright.jpg` | The Hall of Mirrors (`the_hall_of_mirrors`) | square, middle band used |
| `seat_verist.jpg` | The Unblinking Stone (`the_unblinking_stone`) | square, middle band used |
| `seat_abyssal.jpg` | The Maw (`the_maw`) | square, middle band used |
| `seat_seraphic.jpg` | Choir-Height (`choirheight`) | square, middle band used |
| `seat_mason.jpg` | Bedrock (`bedrock`) | square, middle band used |
| `seat_figurist.jpg` | Cloudform (`cloudform`) | square, middle band used |
| `seat_horizon.jpg` | The Long Span (`the_long_span`) | square, middle band used |
| `seat_hourkeeper.jpg` | The Slow Hour (`the_slow_hour`) | square, middle band used |
| `seat_unmaker.jpg` | The Scour (`the_scour`) | wide, from the first painter (carries its mark) |
| `seat_wright.jpg` | The Forge-Eternal (`the_forge_eternal`) | square, middle band used |

**Two findings for the game, not for the prototype:**
- **Nineteen of the twenty-two came back 1024 by 1024**, though the game asks for 1024 by 320. The files here use the middle band.
- **Three (the Blaze, the Axiom, the Scour) came back wide, from the first painter, with its mark in the corner.** The service asks the old painter first for an address it hasn't seen.

The Ashwardens' and the Somatics' seats have no record with a written look, so nothing could be asked for them.

## Craft pictures

`craft_<craft id>.jpg`, 175 of them, shrunk for the prototype (256 across; the Ashwardens' 384). Three sources:

- **4 approved power references** the shared canon holds (Answered Motion, Answered Prayer, Forced Bloom, Kindle). Where a save also had one of these, the approved one was kept.
- **162 from players' saves** (12-17 [A]). Every save's `abilityImages` was read, and each stored picture was fetched from the art service. Fetching a stored picture draws nothing. Saves that keyed a picture by a craft's old id were matched through the craft's `_idWas`. Two addresses answered 403 and were dropped. Ids that are in no catalogue today (Barkskin, Root Reach, Quick Wall and the like) were dropped.
- **9 drawn 12-17 at Erik's word** ("Let's do the craft pictures for death"): Wither, Draw Down, Grey Road, Calling Back, Kept Vigil, Deathsense, Bone Lance, Deathless, The Unfinished. Each address was built by the game's own `ensureImage` for a craft, with the Ashwardens' written aesthetic and rating level 2, and asked for once from a page on localhost, the same way as the seats above. They have not been through the Author page.

**Left out on purpose, six:** Body-Read, Perfect Motion, Steady Hands, Majesty, Prism Sight, Chord of Mending. The saved pictures show an unclothed figure. They were drawn at their player's own rating, and this file can be opened by anyone.

**24 of the Ashwardens' 25 crafts have a picture.** The one without is `dread`, whose name is about to change (Q59); its picture should be asked for under its new name.

**For Erik's eye, from the saves:** True Account's picture is a modern desk object, Palework's is a bare grey figure in a doorway, and Kept Breath's is a bride in white. None of the three reads as Ashwarden. They are in the prototype as the saves have them.

Per people, pictures over crafts: Ashwardens 24/25, Marchers 21/26, Abyssal 18/23, Lattice 12/26, Masons 9/21, Seraphic 9/24, Rootkin 8/24, Enginewrights 8/12, Veilwrights 6/16, Unmakers 6/13, Verists 5/13, Blazeborn 5/24, Threnodists 5/20, Numinous 5/13, and four or fewer for the rest.

## People's portraits

`person_<id>.jpg`, eight (12-17 [A]): the only written people with a portrait stored in any save's `figureImages` under `whois-<id>`. Fetched as stored; nothing drawn. Harrow, Neth, Siol, Valen Sunwrack, the Burning Certainty, the Hollow King, the One Called Athena, the One Called Zeus. Four more addresses answered 403.

**179 more drawn 12-17, at Erik's word** ("2. yes", to portraits for everyone). Each address was built by the game's own `sheetURL("show", personFig(record))`, the words a person's first portrait is made from ("One figure, full body… plain dark ground… A fantasy oil painting"), and asked for once from a page on localhost. 195 were asked for, 193 came back at 768 by 1024, 2 failed (Azhar of the Unfinished Wish, Parakletos). Seven more people got no address from the game's code: it makes none for a child or for a record with no written look.

**Fourteen were left out of the prototype:** eleven show an unclothed or nearly unclothed figure, three show a child. Sona of the Middle Way, Archivist Lom, Aro of the Horizon Reach, The Cogitant Ninefold, Lucifer, Master Taro, Marisol of the Reef, Sable, The Keeper of Small Debts, The Undecided, Veyra of the Levelled Lance, Thren, Walker of the Thin Edge, Lissome, Hollis.

**None of these has been approved on the Author page.** They are in this prototype only; no save and no canon file was written.

