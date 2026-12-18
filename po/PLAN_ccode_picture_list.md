# The picture list (Erik, 2026-12-18): a plan for the one list

> *"For the pictures we should start a list. In one of the scheduled events, late night, the turn checks the list and how many free pictures we have left and uses them. We can pick which ones we want through the day. We need to make sure we're saving the pictures that are popping up that show places and people for reuse. And the world agent needs to know where the players are so they can go to the same areas again, as can other players who have never been there. Eventually we won't need as many new images."*

CCode wrote this for Aevi to fold into the one list (as §12, or into §9).

## Session (a), built (CCODE-1132, v2.47.8)

- **The list** `world/pictures/wanted.json`, shared, each picture by its exact address (`engine/picturelist.js`). A drawn one wins in a merge; changed words asked later win; the same address asked twice stays the first.
- **"Add to tonight's list"** on the Author page, beside Draw on a portrait. It puts the address the next Draw would use on the list. Once drawn, it comes back as a try waiting to be approved.
- **The art service** (`worker/src/index.js`):
  - every drawing adds its cost to the UTC day's count;
  - `/budget` says what today spent and what's left;
  - the **night run at 23:30 UTC** (5:30 pm Central in winter, 6:30 pm in summer) asks for each waiting address as the game would, most wanted first, while today's count stays under the allowance less a margin of 500;
  - `/tonight` is its report, which every game reads once a day to mark entries done.
- ✅ **Deployed 12-18** by CCode, through the Cloudflare connector, at Erik's word ("deploy as recommended... add the trigger too").
  - The code replaced only its content. The live code's hash matches the repo's `worker/src/index.js`.
  - The bindings are unchanged: the painter, the image resizer, the picture store and the game sites.
  - The cron `30 23 * * *` is set.
  - Checked live: `/budget` answers (spent 0 of 10,000, 9,500 usable), `/tonight` is empty until the first run, and a stored picture still comes back `kept`.
  - The first night run is 12-18 at 23:30 UTC.
- Workers KV allows 1,000 writes a day, and each drawing now writes twice (the picture and the count). That's comfortable at the 200 or so a day this allows.

## Session (b), next

- ✅ **Erik, 12-18: "it's ok to let pictures be drawn on the spot if someone is playing."** So nothing is held back from a player: a place or person met in play is drawn when it's shown, as today. The list is for what nobody is looking at yet.
- ~~Places and people made in play go on the list instead of drawing at once~~ (no longer wanted, by the line above). What was needed for it, kept for the record:
  - the game needs to know whether a picture is kept without drawing it, a `peek` the service doesn't have yet;
  - the picture a place shows while it waits has to be decided (its region's, or none);
  - a place's address can be rewritten by the composer after the first ask, so the list has to hold the final one.
- **Built (CCODE-1136, v2.47.12): where players are heading.**
  - Each game puts on tonight's list the places one road from where its player stands that it has never shown, at most three at a time.
  - Each goes in at the exact address a first visit asks for. `firstAddress` (in `engine/art.js`) is the computation drawing a picture makes, without drawing it or starting a composition. So the picture drawn at night is the one the player sees on arriving. §771 holds the two addresses equal.
  - It runs on the game's daily read of the list.
  - ⚠️ As first built, a picture served only players on the same rating. CCODE-1137, below, fixes that.
- **Built (CCODE-1137, v2.47.13): one drawing of a place serves everyone it may (piece 4).**
  - Measured: a place's picture words end in the viewer's rating, so all 184 places had two to four addresses, and each was drawn again for each rating.
  - `world/pictures/valley.json` says which ratings of each place are drawn. A player is shown the nearest one at or below their rating, never one above it. "Draw again" still draws it at their own.
  - The file holds marks, not addresses. A game works the address out itself and uses it only when the mark agrees. So nobody can put a picture in through the file, and a place whose words change is drawn again.
  - Places only in one player's save aren't filed. Promoted ones are.
  - Pictures drawn from older words aren't filed either: none of the 18 in the test saves match today's. Sharing starts with what's drawn from now on.
- **Not needed, measured:** "places and people made in play that nobody has shown yet". Across the test saves that's 4 places and no people, and the one-road-away list catches places like those.
- **Still to build:**
  - **people**, all 219 of whom also differ by rating. A place's picture is remembered in the save; a person's isn't. So sharing could change a face a player already knows. Each save has to remember the faces it has shown first;
  - the storyteller hearing which places nearby are already pictured.
- **What (b) was:** the places where players are heading, and the places and people made in play that no one has shown yet, go on the list, so they're drawn at night before anyone arrives. Where players go comes from `world/travelers.json`.

---

## The plan as written

## What exists

- **The art service keeps every picture forever.** It keys each one by its words, seed, size and painter. The same words never cost twice.
  - Authored places and people already share one picture between players this way, because their words and seed come from the record.
  - Kept portraits are filed as `show` in `world/canon/valley.json`.
- **A place's picture is remembered per save** (`character.locationImages`). Places and people **made in play** live in one save, so no other player can reuse their pictures.
- **There is no scheduled job,** and the service doesn't count what it spends.
- **The free allowance** is 10,000 neurons a day (Cloudflare's pricing page).
  - It **resets at 00:00 UTC, which is 6 pm Erik's time.** So "use what's left of today" has to run before 6 pm his time. A run at 11 pm his time spends the *next* day's allowance, which daytime play then can't use.
  - A FLUX.2 Klein 4B picture costs about 26 neurons per 512×512 tile, so a 1024×1024 portrait is about 104. That makes roughly **95 portraits a day**, or about twice as many of the wide place pictures. Each reference picture adds about 5 neurons per tile.

## The pieces, in order

1. **The list** (`world/pictures/wanted.json`, shared like the fallen and the minds).
   - Each entry holds: what (person, place, craft, moment), its id, the words the game would send (from `sheetWords` and §9's formatter, made when it's added), who added it, when, and how much it's wanted.
   - The Author page gets **"Add to tonight's list"** beside Draw. That's the "we pick which ones through the day".
   - ✅ **Erik, 12-18:** "yes the game adds new places and people to the list along with the new images of them." Places and people made in play go on the list, and the pictures that are drawn of them are kept for reuse.
2. **The service counts its own spending** per UTC day, in its KV, by painter and size. It needs no account token: it adds up what it drew.
3. **The nightly job:** a cron trigger on the art service at **23:30 UTC (5:30 pm Erik's time)**, before the allowance resets.
   - It reads the list from the public repo, read-only.
   - It draws in order of how much each is wanted, while today's count stays under the allowance with a margin.
   - It stores each picture as it does now, and marks it done in its KV. The game reads what's done and files it (pieces 4 and 5).
   - ✅ **Erik, 12-18:** yes to the service changes and the 5:30 pm run. Deploying through Cloudflare is still his hand.
4. **Saved for reuse:** a shared index `world/pictures/valley.json`, by place id and by person id, authored or made in play.
   - Every game asks the index before drawing.
   - The first picture shown of a place or person made in play goes into the index, so the next player who meets them sees the same picture and nothing is drawn.
   - Once §11's Registrar exists, it files these.
5. **Where players are:** the world already writes where each character travels (`world/travelers.json`).
   - The list puts the places players actually go first.
   - The world agent (the tick and the minds) and the storyteller can bring players back to pictured places, and other players who have never been there get the same picture.
   - Over time, more of what players see is already drawn.

## What it needs

- Erik's yes is given (12-18). The deploy itself is his, through Cloudflare.
- §9's measurement, for each painter's word limit. The neuron costs above come from Cloudflare's pricing page and need no measuring.
