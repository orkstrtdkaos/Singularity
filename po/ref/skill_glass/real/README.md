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

`craft_*.jpg` are the four approved power references the shared canon holds for crafts (Answered Motion, Answered Prayer, Forced Bloom, Kindle). No other craft has a picture yet.

